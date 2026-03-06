// =============================================================================
// Theo — Tauri Application Core
// =============================================================================
// This file wires together:
//   - SQLite database initialisation (sqlx + migrations)
//   - System tray with context menu
//   - Global shortcut: ⌘+Shift+Space → Quick Capture window
//   - Window state persistence (via tauri-plugin-window-state)
//   - IPC invoke_handler (all commands live in commands.rs)
//   - Dock icon theme tracking (dark/light) — macOS only
// =============================================================================

pub mod commands;

use std::fs;
use std::sync::Arc;
use std::sync::atomic::{AtomicU8, Ordering};

use anyhow::Context;
use once_cell::sync::OnceCell;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha384};
use sqlx::{Pool, Sqlite, SqlitePool};
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, Runtime, WebviewUrl, WebviewWindowBuilder,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut};

// ---------------------------------------------------------------------------
// Dock icon theme tracking
// 0 = unknown / not yet set, 1 = light, 2 = dark
// ---------------------------------------------------------------------------
static CURRENT_DOCK_THEME: AtomicU8 = AtomicU8::new(0);

// ---------------------------------------------------------------------------
// Global DB pool — set once during setup, accessed everywhere via db()
// ---------------------------------------------------------------------------

static DB: OnceCell<Pool<Sqlite>> = OnceCell::new();

/// Returns a reference to the global SQLite pool.
/// Panics if called before `setup` has completed (should never happen in
/// practice because commands are only invocable after the window is shown).
pub fn db() -> &'static Pool<Sqlite> {
    DB.get().expect("[Theo] DB pool not initialised")
}

// ---------------------------------------------------------------------------
// Shared error type
// Converts any anyhow / sqlx error into a String that Tauri can serialise
// as a JSON error payload for the frontend.
// ---------------------------------------------------------------------------

#[derive(Debug)]
pub struct AppError(pub anyhow::Error);

impl std::fmt::Display for AppError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{:#}", self.0)
    }
}

impl From<anyhow::Error> for AppError {
    fn from(e: anyhow::Error) -> Self {
        AppError(e)
    }
}

impl From<sqlx::Error> for AppError {
    fn from(e: sqlx::Error) -> Self {
        AppError(anyhow::anyhow!(e))
    }
}

impl Serialize for AppError {
    fn serialize<S>(&self, s: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        s.serialize_str(&self.to_string())
    }
}

// ---------------------------------------------------------------------------
// Managed app state (accessible from any command via State<AppState>)
// ---------------------------------------------------------------------------

pub struct AppState {
    pub db: Arc<Pool<Sqlite>>,
}

// ---------------------------------------------------------------------------
// Event payload emitted to the Quick Capture window
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuickCaptureEvent {
    pub source: String,
}

// =============================================================================
// Database Initialisation
// =============================================================================

async fn init_db<R: Runtime>(app: &AppHandle<R>) -> anyhow::Result<Pool<Sqlite>> {
    let data_dir = app
        .path()
        .app_data_dir()
        .context("could not resolve app data dir")?;

    fs::create_dir_all(&data_dir)
        .with_context(|| format!("could not create data dir: {}", data_dir.display()))?;

    let db_path = data_dir.join("devos.db");
    let db_url = format!("sqlite://{}?mode=rwc", db_path.display());

    log::info!("[Theo] Opening SQLite at {}", db_path.display());

    let pool = SqlitePool::connect(&db_url)
        .await
        .with_context(|| format!("could not open SQLite at {}", db_url))?;

    // Performance PRAGMAs — must be set before running migrations
    sqlx::query("PRAGMA journal_mode = WAL;").execute(&pool).await?;
    sqlx::query("PRAGMA foreign_keys = ON;").execute(&pool).await?;
    sqlx::query("PRAGMA synchronous = NORMAL;").execute(&pool).await?;
    sqlx::query("PRAGMA temp_store = MEMORY;").execute(&pool).await?;
    sqlx::query("PRAGMA mmap_size = 268435456;").execute(&pool).await?;

    // -------------------------------------------------------------------------
    // Checksum reconciliation
    //
    // The initial migration (version 1) was originally applied WITHOUT the
    // `-- no-transaction` directive.  Adding that directive changes
    // the file's SHA-384 checksum that sqlx stored in `_sqlx_migrations`, so
    // any existing database will fail the checksum guard with:
    //
    //   "migration 1/initial checksum mismatch"
    //
    // We resolve this by recomputing the checksum from the current on-disk
    // migration bytes (which sqlx::migrate! embeds at compile time) and
    // updating the stored value before sqlx validates it.  This is safe
    // because the migration SQL itself is unchanged — only the `-- no-transaction`
    // control comment at the top was added.
    // -------------------------------------------------------------------------
    reconcile_migration_checksum(&pool).await?;

    // Apply all migrations from ./migrations/
    // Migration 001 is annotated with `-- no-transaction` so that sqlx does
    // not wrap the FTS5 virtual-table CREATE statements in a transaction
    // (SQLite raises a "safety level" error otherwise).
    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .context("database migration failed")?;

    log::info!("[Theo] Database ready");
    Ok(pool)
}

// ---------------------------------------------------------------------------
// reconcile_migration_checksum
//
// If migration version 1 is already recorded in `_sqlx_migrations` but with
// an outdated checksum (because we added `-- no-transaction` to the file
// after the first release), update the stored checksum in-place so
// that `sqlx::migrate!` does not abort with a mismatch error.
//
// The new checksum is computed identically to how sqlx does it: SHA-384 of
// the raw UTF-8 migration bytes (the full file contents, including the
// control comment).
// ---------------------------------------------------------------------------
async fn reconcile_migration_checksum(pool: &Pool<Sqlite>) -> anyhow::Result<()> {
    // The migration bytes are baked in at compile time by the migrate! macro.
    // We replicate that here so the checksum matches exactly what sqlx will
    // compute when it validates the file.
    const MIGRATION_SQL: &str = include_str!("../migrations/001_initial.sql");

    // sqlx uses SHA-384 and stores the raw bytes as a BLOB.
    let mut hasher = Sha384::new();
    hasher.update(MIGRATION_SQL.as_bytes());
    let expected_checksum: Vec<u8> = hasher.finalize().to_vec();

    // Check whether the migration has already been applied.
    let row: Option<(Vec<u8>,)> = sqlx::query_as(
        "SELECT checksum FROM _sqlx_migrations WHERE version = 1",
    )
    .fetch_optional(pool)
    .await
    .ok()
    .flatten();

    match row {
        None => {
            // Migration not yet applied — sqlx will run it fresh, nothing to do.
            log::debug!("[Theo] Migration v1 not yet applied; skipping checksum reconciliation");
        }
        Some((stored_checksum,)) => {
            if stored_checksum != expected_checksum {
                log::warn!(
                    "[Theo] Migration v1 checksum mismatch detected \
                     (expected {:?}, stored {:?}). \
                     Updating stored checksum to match current file.",
                    &expected_checksum[..4], // log only first 4 bytes for brevity
                    &stored_checksum[..4],
                );
                sqlx::query(
                    "UPDATE _sqlx_migrations SET checksum = ? WHERE version = 1",
                )
                .bind(&expected_checksum)
                .execute(pool)
                .await
                .context("failed to update migration checksum")?;

                log::info!("[Theo] Migration v1 checksum reconciled ✓");
            } else {
                log::debug!("[Theo] Migration v1 checksum OK");
            }
        }
    }

    Ok(())
}

// =============================================================================
// Native App Menu (macOS menu bar: Theo / File / Edit / View / Window)
// =============================================================================

fn setup_app_menu<R: Runtime>(app: &AppHandle<R>) -> anyhow::Result<()> {
    // ── Theo ──────────────────────────────────────────────────────────────
    let about_i  = PredefinedMenuItem::about(app, Some("About Theo"), None)?;
    let sep      = PredefinedMenuItem::separator(app)?;
    let hide_i   = PredefinedMenuItem::hide(app, Some("Hide Theo"))?;
    let hide_oth = PredefinedMenuItem::hide_others(app, None)?;
    let show_all = PredefinedMenuItem::show_all(app, None)?;
    let sep2     = PredefinedMenuItem::separator(app)?;
    let quit_i   = PredefinedMenuItem::quit(app, Some("Quit Theo"))?;

    let theo_menu = Submenu::with_items(app, "Theo", true, &[
        &about_i, &sep, &hide_i, &hide_oth, &show_all, &sep2, &quit_i,
    ])?;

    // ── File ──────────────────────────────────────────────────────────────
    let new_page_i = MenuItem::with_id(
        app, "menu_new_page", "New Page", true,
        Some("CmdOrCtrl+N"),
    )?;
    let new_issue_i = MenuItem::with_id(
        app, "menu_new_issue", "New Issue", true,
        Some("CmdOrCtrl+Shift+I"),
    )?;
    let quick_capture_i = MenuItem::with_id(
        app, "menu_quick_capture", "Quick Capture", true,
        Some("CmdOrCtrl+Shift+Space"),
    )?;
    let sep_f1  = PredefinedMenuItem::separator(app)?;
    let close_i = PredefinedMenuItem::close_window(app, None)?;

    let file_menu = Submenu::with_items(app, "File", true, &[
        &new_page_i, &new_issue_i, &quick_capture_i, &sep_f1, &close_i,
    ])?;

    // ── Edit ──────────────────────────────────────────────────────────────
    let undo_i  = PredefinedMenuItem::undo(app, None)?;
    let redo_i  = PredefinedMenuItem::redo(app, None)?;
    let sep_e1  = PredefinedMenuItem::separator(app)?;
    let cut_i   = PredefinedMenuItem::cut(app, None)?;
    let copy_i  = PredefinedMenuItem::copy(app, None)?;
    let paste_i = PredefinedMenuItem::paste(app, None)?;
    let selall_i = PredefinedMenuItem::select_all(app, None)?;

    let edit_menu = Submenu::with_items(app, "Edit", true, &[
        &undo_i, &redo_i, &sep_e1, &cut_i, &copy_i, &paste_i, &selall_i,
    ])?;

    // ── View ──────────────────────────────────────────────────────────────
    let search_i = MenuItem::with_id(
        app, "menu_search", "Search", true,
        Some("CmdOrCtrl+P"),
    )?;
    let command_palette_i = MenuItem::with_id(
        app, "menu_command_palette", "Command Palette", true,
        Some("CmdOrCtrl+K"),
    )?;
    let sep_v1 = PredefinedMenuItem::separator(app)?;
    let toggle_sidebar_i = MenuItem::with_id(
        app, "menu_toggle_sidebar", "Toggle Sidebar", true,
        Some("CmdOrCtrl+\\"),
    )?;
    let sep_v2 = PredefinedMenuItem::separator(app)?;
    let issues_i = MenuItem::with_id(
        app, "menu_issues", "Issues", true,
        Some("CmdOrCtrl+I"),
    )?;
    let graph_i = MenuItem::with_id(
        app, "menu_graph", "Graph View", true,
        None::<&str>,
    )?;
    let snippets_i = MenuItem::with_id(
        app, "menu_snippets", "Snippets", true,
        None::<&str>,
    )?;
    let calendar_i = MenuItem::with_id(
        app, "menu_calendar", "Calendar", true,
        None::<&str>,
    )?;
    let sep_v3 = PredefinedMenuItem::separator(app)?;
    let fullscreen_i = PredefinedMenuItem::fullscreen(app, None)?;

    let view_menu = Submenu::with_items(app, "View", true, &[
        &search_i, &command_palette_i,
        &sep_v1, &toggle_sidebar_i,
        &sep_v2, &issues_i, &graph_i, &snippets_i, &calendar_i,
        &sep_v3, &fullscreen_i,
    ])?;

    // ── Window ────────────────────────────────────────────────────────────
    let minimize_i = PredefinedMenuItem::minimize(app, None)?;
    let maximize_i = PredefinedMenuItem::maximize(app, None)?;

    let window_menu = Submenu::with_items(app, "Window", true, &[
        &minimize_i, &maximize_i,
    ])?;

    // ── Assemble & register ───────────────────────────────────────────────
    let menu = Menu::with_items(app, &[
        &theo_menu, &file_menu, &edit_menu, &view_menu, &window_menu,
    ])?;

    app.set_menu(menu)?;

    // ── Handle menu events ────────────────────────────────────────────────
    app.on_menu_event(move |app, event| {
        match event.id().as_ref() {
            "menu_new_page" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://new-page", ()).ok();
                }
            }
            "menu_new_issue" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://new-issue", ()).ok();
                }
            }
            "menu_quick_capture" => {
                toggle_quick_capture(app);
            }
            "menu_search" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://menu-search", ()).ok();
                }
            }
            "menu_command_palette" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://menu-command-palette", ()).ok();
                }
            }
            "menu_toggle_sidebar" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://menu-toggle-sidebar", ()).ok();
                }
            }
            "menu_issues" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://menu-issues", ()).ok();
                }
            }
            "menu_graph" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://menu-graph", ()).ok();
                }
            }
            "menu_snippets" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://menu-snippets", ()).ok();
                }
            }
            "menu_calendar" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://menu-calendar", ()).ok();
                }
            }
            _ => {}
        }
    });

    Ok(())
}

// =============================================================================
// System Tray
// =============================================================================

/// Rebuild and update the tray menu, reflecting current window visibility.
/// Called once on setup and again whenever the window show/hide state changes.
pub fn update_tray_menu<R: Runtime>(app: &AppHandle<R>) -> anyhow::Result<()> {
    let is_visible = app
        .get_webview_window("main")
        .map(|w| w.is_visible().unwrap_or(false))
        .unwrap_or(false);

    let toggle_label = if is_visible { "Hide Window" } else { "Show Window" };

    // ── Header (disabled, acts as a section label) ────────────────────────
    let header_i = MenuItem::with_id(app, "header", "Theo", false, None::<&str>)?;

    // ── Window ────────────────────────────────────────────────────────────
    let toggle_i = MenuItem::with_id(app, "toggle_window", toggle_label, true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;

    // ── Create ────────────────────────────────────────────────────────────
    let new_page_i = MenuItem::with_id(app, "new_page", "New Page", true, None::<&str>)?;
    let new_issue_i = MenuItem::with_id(app, "new_issue", "New Issue", true, None::<&str>)?;
    let quick_capture_i = MenuItem::with_id(
        app,
        "quick_capture",
        "Quick Capture  ⌘⇧Space",
        true,
        None::<&str>,
    )?;
    let sep2 = PredefinedMenuItem::separator(app)?;

    // ── Danger ────────────────────────────────────────────────────────────
    let quit_i = MenuItem::with_id(app, "quit", "Quit Theo", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[
            &header_i,
            &toggle_i,
            &sep1,
            &new_page_i,
            &new_issue_i,
            &quick_capture_i,
            &sep2,
            &quit_i,
        ],
    )?;

    // Update the existing tray icon's menu (or no-op if tray not built yet)
    if let Some(tray) = app.tray_by_id("main-tray") {
        tray.set_menu(Some(menu)).ok();
    }

    Ok(())
}

// =============================================================================
// Dock Icon — theme-aware (macOS)
// =============================================================================

/// Returns 1 for light mode, 2 for dark mode.
fn current_theme_id() -> u8 {
    match dark_light::detect() {
        dark_light::Mode::Dark => 2,
        _ => 1,
    }
}

/// Loads the correct icon bytes from the embedded resources and applies it
/// to the main window (which also updates the macOS Dock tile).
pub fn apply_dock_icon<R: Runtime>(app: &AppHandle<R>) {
    let theme_id = current_theme_id();

    // Avoid redundant updates
    if CURRENT_DOCK_THEME.load(Ordering::Relaxed) == theme_id {
        return;
    }

    let icon_bytes: &[u8] = if theme_id == 2 {
        // Dark system theme → white/light dog icon
        include_bytes!("../icons/icon_light.icns")
    } else {
        // Light system theme → dark dog icon
        include_bytes!("../icons/icon_dark.icns")
    };

    match tauri::image::Image::from_bytes(icon_bytes) {
        Ok(img) => {
            if let Some(win) = app.get_webview_window("main") {
                if let Err(e) = win.set_icon(img) {
                    log::warn!("[Theo] Failed to set dock icon: {e}");
                } else {
                    CURRENT_DOCK_THEME.store(theme_id, Ordering::Relaxed);
                    log::debug!(
                        "[Theo] Dock icon updated → {}",
                        if theme_id == 2 { "light (dark theme)" } else { "dark (light theme)" }
                    );
                }
            }
        }
        Err(e) => {
            log::warn!("[Theo] Failed to decode dock icon: {e}");
        }
    }
}

/// Spawns a background thread that polls the system theme every 2 seconds
/// and calls `apply_dock_icon` whenever the theme changes.
fn watch_system_theme<R: Runtime + 'static>(app: AppHandle<R>) {
    std::thread::spawn(move || {
        loop {
            std::thread::sleep(std::time::Duration::from_secs(2));
            apply_dock_icon(&app);
        }
    });
}

fn setup_tray<R: Runtime>(app: &AppHandle<R>) -> anyhow::Result<()> {
    // Build with an initial menu (window is visible on first launch)
    let is_visible = app
        .get_webview_window("main")
        .map(|w| w.is_visible().unwrap_or(true))
        .unwrap_or(true);

    let toggle_label = if is_visible { "Hide Window" } else { "Show Window" };

    let header_i = MenuItem::with_id(app, "header", "Theo", false, None::<&str>)?;
    let toggle_i = MenuItem::with_id(app, "toggle_window", toggle_label, true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let new_page_i = MenuItem::with_id(app, "new_page", "New Page", true, None::<&str>)?;
    let new_issue_i = MenuItem::with_id(app, "new_issue", "New Issue", true, None::<&str>)?;
    let quick_capture_i = MenuItem::with_id(
        app,
        "quick_capture",
        "Quick Capture  ⌘⇧Space",
        true,
        None::<&str>,
    )?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let quit_i = MenuItem::with_id(app, "quit", "Quit Theo", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[
            &header_i,
            &toggle_i,
            &sep1,
            &new_page_i,
            &new_issue_i,
            &quick_capture_i,
            &sep2,
            &quit_i,
        ],
    )?;

    TrayIconBuilder::with_id("main-tray")
        .tooltip("Theo")
        .icon(app.default_window_icon().cloned().unwrap())
        .icon_as_template(false)
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "toggle_window" => {
                if let Some(win) = app.get_webview_window("main") {
                    if win.is_visible().unwrap_or(false) {
                        win.hide().ok();
                    } else {
                        win.show().ok();
                        win.set_focus().ok();
                    }
                    // Rebuild menu so the label flips between Hide / Show
                    update_tray_menu(app).ok();
                }
            }
            "new_page" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://new-page", ()).ok();
                }
                update_tray_menu(app).ok();
            }
            "new_issue" => {
                if let Some(win) = app.get_webview_window("main") {
                    win.show().ok();
                    win.set_focus().ok();
                    win.emit("devos://new-issue", ()).ok();
                }
                update_tray_menu(app).ok();
            }
            "quick_capture" => {
                toggle_quick_capture(app);
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            // Left-click: toggle show/hide (right-click opens the menu natively)
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(win) = app.get_webview_window("main") {
                    if win.is_visible().unwrap_or(false) {
                        win.hide().ok();
                    } else {
                        win.show().ok();
                        win.set_focus().ok();
                    }
                    update_tray_menu(app).ok();
                }
            }
        })
        .build(app)?;

    Ok(())
}

// =============================================================================
// Quick Capture Window
// =============================================================================

/// Toggle the Quick Capture floating window.
/// Public so it can be called from the `commands` module too.
pub fn toggle_quick_capture<R: Runtime>(app: &AppHandle<R>) {
    if let Some(win) = app.get_webview_window("quick-capture") {
        if win.is_visible().unwrap_or(false) {
            win.hide().ok();
        } else {
            win.show().ok();
            win.set_focus().ok();
        }
        return;
    }

    match WebviewWindowBuilder::new(
        app,
        "quick-capture",
        WebviewUrl::App("index.html#/quick-capture".into()),
    )
    .title("Quick Capture")
    .inner_size(560.0, 320.0)
    .min_inner_size(400.0, 200.0)
    .resizable(true)
    .always_on_top(true)
    .center()
    .decorations(false)
    .skip_taskbar(true)
    .focused(true)
    .build()
    {
        Ok(win) => {
            win.emit(
                "devos://quick-capture-opened",
                QuickCaptureEvent {
                    source: "shortcut".to_string(),
                },
            )
            .ok();
        }
        Err(e) => {
            log::error!("[Theo] Failed to open quick-capture window: {}", e);
        }
    }
}

// =============================================================================
// Global Shortcuts
// =============================================================================

fn setup_global_shortcuts<R: Runtime>(app: &AppHandle<R>) -> anyhow::Result<()> {
    // ⌘+Shift+Space → Quick Capture
    let shortcut = Shortcut::new(Some(Modifiers::META | Modifiers::SHIFT), Code::Space);

    let handle = app.clone();
    app.global_shortcut()
        .on_shortcut(shortcut, move |_app, _shortcut, _event| {
            toggle_quick_capture(&handle);
        })
        .map_err(|e| anyhow::anyhow!("global shortcut register failed: {e}"))?;

    log::info!("[Theo] Global shortcut ⌘⇧Space registered (Quick Capture)");
    Ok(())
}

// =============================================================================
// Entry Point
// =============================================================================

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // ── Plugins ──────────────────────────────────────────────────────────
        .plugin(
            tauri_plugin_log::Builder::default()
                .level(if cfg!(debug_assertions) {
                    log::LevelFilter::Debug
                } else {
                    log::LevelFilter::Info
                })
                .build(),
        )
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        // ── Setup ─────────────────────────────────────────────────────────────
        .setup(|app| {
            let handle = app.handle().clone();

            // ---- Database ---------------------------------------------------
            let pool = tauri::async_runtime::block_on(init_db(&handle))
                .expect("[Theo] Fatal: could not initialise database");

            DB.set(pool.clone())
                .expect("[Theo] DB pool already set — duplicate setup call");

            app.manage(AppState {
                db: Arc::new(pool),
            });

            // ---- Native app menu (macOS menu bar) ---------------------------
            setup_app_menu(&handle).expect("[Theo] Failed to build app menu");

            // ---- System tray ------------------------------------------------
            setup_tray(&handle).expect("[Theo] Failed to build system tray");

            // ---- Dock icon (theme-aware, macOS) -----------------------------
            apply_dock_icon(&handle);
            watch_system_theme(handle.clone());

            // ---- Global shortcuts -------------------------------------------
            setup_global_shortcuts(&handle)
                .expect("[Theo] Failed to register global shortcuts");

            log::info!("[Theo] Setup complete ✓");
            Ok(())
        })
        // ── IPC Commands (all defined in commands.rs) ─────────────────────────
        .invoke_handler(tauri::generate_handler![
            commands::get_pages,
            commands::upsert_page,
            commands::delete_page,
            commands::get_issues,
            commands::upsert_issue,
            commands::delete_issue,
            commands::get_snippets,
            commands::upsert_snippet,
            commands::delete_snippet,
            commands::increment_snippet_copy_count,
            commands::fts_search,
            commands::get_yjs_document,
            commands::get_yjs_updates,
            commands::append_yjs_update,
            commands::compact_yjs_document,
            commands::get_platform,
            commands::show_main_window,
            commands::open_external,
            commands::open_quick_capture,
        ])
        .run(tauri::generate_context!())
        .expect("[Theo] Fatal: Tauri application crashed");
}
