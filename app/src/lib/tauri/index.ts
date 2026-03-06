// =============================================================================
// Theo — Tauri IPC Bridge
// Typed wrappers around every Rust command exposed via tauri::generate_handler!
// Falls back gracefully when running in the browser (pnpm dev without Tauri).
// =============================================================================

import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { openUrl as openerOpen } from "@tauri-apps/plugin-opener";

// ---------------------------------------------------------------------------
// Environment detection
// ---------------------------------------------------------------------------

/**
 * True when the code is running inside a real Tauri webview.
 * False in plain browser / Vite dev server without `pnpm tauri dev`.
 */
export const IS_TAURI: boolean =
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

// ---------------------------------------------------------------------------
// Shared result types (mirror the Rust structs in lib.rs)
// ---------------------------------------------------------------------------

export interface SearchResult {
  id: string;
  entity_type: "page" | "issue" | "snippet";
  title: string;
  snippet: string;
  rank: number;
}

export interface PageRow {
  id: string;
  workspace_id: string;
  project_id: string | null;
  parent_id: string | null;
  title: string;
  slug: string;
  page_type: string;
  status: string | null;
  icon: string | null;
  metadata: string;
  is_archived: boolean;
  sort_order: number;
  text_content: string;
  word_count: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

export interface UpsertPagePayload {
  id: string;
  workspace_id: string;
  project_id?: string | null;
  parent_id?: string | null;
  title: string;
  slug: string;
  page_type: string;
  status?: string | null;
  icon?: string | null;
  metadata?: string;
  is_archived?: boolean;
  sort_order?: number;
  text_content?: string;
  word_count?: number;
  created_by: string;
  created_at: number;
  updated_at: number;
}

export interface IssueRow {
  id: string;
  project_id: string;
  sequence_number: number;
  title: string;
  status: string;
  priority: string;
  assignee_id: string | null;
  reporter_id: string;
  epic_id: string | null;
  sprint_id: string | null;
  parent_id: string | null;
  estimate: number | null;
  due_date: number | null;
  completed_at: number | null;
  sort_order: number;
  text_content: string;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

export interface UpsertIssuePayload {
  id: string;
  project_id: string;
  title: string;
  status?: string;
  priority?: string;
  assignee_id?: string | null;
  reporter_id: string;
  epic_id?: string | null;
  sprint_id?: string | null;
  parent_id?: string | null;
  estimate?: number | null;
  due_date?: number | null;
  sort_order?: number;
  text_content?: string;
  created_at: number;
  updated_at: number;
}

export interface SnippetRow {
  id: string;
  workspace_id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  language: string;
  content: string;
  run_command: string | null;
  is_pinned: boolean;
  copy_count: number;
  created_by: string;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

export interface UpsertSnippetPayload {
  id: string;
  workspace_id: string;
  project_id?: string | null;
  title: string;
  description?: string | null;
  language: string;
  content: string;
  run_command?: string | null;
  is_pinned?: boolean;
  created_by: string;
  created_at: number;
  updated_at: number;
}

export interface YjsSnapshotRow {
  doc_id: string;
  snapshot: number[] | null; // Vec<u8> serialised as array of bytes
  snapshot_clock: number;
  updated_at: number;
}

export interface YjsUpdateRow {
  id: number;
  doc_id: string;
  update_data: number[]; // Vec<u8> serialised as array of bytes
  client_id: string;
  sequence: number;
  created_at: number;
}

// ---------------------------------------------------------------------------
// Devos event names emitted from Rust → frontend
// ---------------------------------------------------------------------------

export const DEVOS_EVENTS = {
  NEW_PAGE: "devos://new-page",
  NEW_ISSUE: "devos://new-issue",
  QUICK_CAPTURE_OPENED: "devos://quick-capture-opened",
  // Native macOS menu bar events
  MENU_SEARCH: "devos://menu-search",
  MENU_COMMAND_PALETTE: "devos://menu-command-palette",
  MENU_TOGGLE_SIDEBAR: "devos://menu-toggle-sidebar",
  MENU_ISSUES: "devos://menu-issues",
  MENU_GRAPH: "devos://menu-graph",
  MENU_SNIPPETS: "devos://menu-snippets",
  MENU_CALENDAR: "devos://menu-calendar",
} as const;

export type DevOsEventName = (typeof DEVOS_EVENTS)[keyof typeof DEVOS_EVENTS];

// =============================================================================
// IPC — Pages
// =============================================================================

export async function sqlGetPages(workspaceId: string): Promise<PageRow[]> {
  if (!IS_TAURI) return [];
  return invoke<PageRow[]>("get_pages", { workspaceId });
}

export async function sqlUpsertPage(payload: UpsertPagePayload): Promise<void> {
  if (!IS_TAURI) return;
  return invoke<void>("upsert_page", { payload });
}

export async function sqlDeletePage(pageId: string): Promise<void> {
  if (!IS_TAURI) return;
  return invoke<void>("delete_page", { pageId });
}

// =============================================================================
// IPC — Issues
// =============================================================================

export async function sqlGetIssues(projectId: string): Promise<IssueRow[]> {
  if (!IS_TAURI) return [];
  return invoke<IssueRow[]>("get_issues", { projectId });
}

export async function sqlUpsertIssue(
  payload: UpsertIssuePayload,
): Promise<void> {
  if (!IS_TAURI) return;
  return invoke<void>("upsert_issue", { payload });
}

export async function sqlDeleteIssue(issueId: string): Promise<void> {
  if (!IS_TAURI) return;
  return invoke<void>("delete_issue", { issueId });
}

// =============================================================================
// IPC — Snippets
// =============================================================================

export async function sqlGetSnippets(
  workspaceId: string,
): Promise<SnippetRow[]> {
  if (!IS_TAURI) return [];
  return invoke<SnippetRow[]>("get_snippets", { workspaceId });
}

export async function sqlUpsertSnippet(
  payload: UpsertSnippetPayload,
): Promise<void> {
  if (!IS_TAURI) return;
  return invoke<void>("upsert_snippet", { payload });
}

export async function sqlDeleteSnippet(snippetId: string): Promise<void> {
  if (!IS_TAURI) return;
  return invoke<void>("delete_snippet", { snippetId });
}

export async function sqlIncrementSnippetCopyCount(
  snippetId: string,
): Promise<void> {
  if (!IS_TAURI) return;
  return invoke<void>("increment_snippet_copy_count", { snippetId });
}

// =============================================================================
// IPC — Full-Text Search (SQLite FTS5)
// =============================================================================

export async function sqlFtsSearch(
  workspaceId: string,
  query: string,
  limit = 20,
): Promise<SearchResult[]> {
  if (!IS_TAURI) return [];
  return invoke<SearchResult[]>("fts_search", { workspaceId, query, limit });
}

// =============================================================================
// IPC — Yjs Documents
// =============================================================================

export async function sqlGetYjsDocument(
  docId: string,
): Promise<YjsSnapshotRow | null> {
  if (!IS_TAURI) return null;
  return invoke<YjsSnapshotRow | null>("get_yjs_document", { docId });
}

export async function sqlGetYjsUpdates(
  docId: string,
  afterId?: number,
): Promise<YjsUpdateRow[]> {
  if (!IS_TAURI) return [];
  return invoke<YjsUpdateRow[]>("get_yjs_updates", { docId, afterId });
}

export async function sqlAppendYjsUpdate(
  docId: string,
  updateData: Uint8Array,
  clientId: string,
): Promise<number> {
  if (!IS_TAURI) return 0;
  // Convert Uint8Array → plain number[] so serde can deserialise it as Vec<u8>
  const updateDataArr = Array.from(updateData);
  return invoke<number>("append_yjs_update", {
    docId,
    updateData: updateDataArr,
    clientId,
  });
}

export async function sqlCompactYjsDocument(
  docId: string,
  snapshot: Uint8Array,
  newClock: number,
): Promise<void> {
  if (!IS_TAURI) return;
  const snapshotArr = Array.from(snapshot);
  return invoke<void>("compact_yjs_document", {
    docId,
    snapshot: snapshotArr,
    newClock,
  });
}

// =============================================================================
// IPC — App / Window
// =============================================================================

export async function getPlatform(): Promise<string> {
  if (!IS_TAURI) return "browser";
  return invoke<string>("get_platform");
}

export async function showMainWindow(): Promise<void> {
  if (!IS_TAURI) return;
  return invoke<void>("show_main_window");
}

export async function openExternal(url: string): Promise<void> {
  if (!IS_TAURI) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  // Use the opener plugin (replaces deprecated shell.open in Tauri 2)
  try {
    await openerOpen(url);
  } catch {
    // Fallback to Rust command if the plugin call fails
    await invoke<void>("open_external", { url });
  }
}

// =============================================================================
// Event Listeners
// =============================================================================

/**
 * Listen for "devos://new-page" events emitted from the system tray or
 * Rust side. Returns an unlisten function — call it on component unmount.
 */
export async function onNewPageEvent(handler: () => void): Promise<UnlistenFn> {
  if (!IS_TAURI) return () => {};
  return listen<void>(DEVOS_EVENTS.NEW_PAGE, handler);
}

/**
 * Listen for "devos://new-issue" events from the system tray.
 */
export async function onNewIssueEvent(
  handler: () => void,
): Promise<UnlistenFn> {
  if (!IS_TAURI) return () => {};
  return listen<void>(DEVOS_EVENTS.NEW_ISSUE, handler);
}

/**
 * Listen for "devos://quick-capture-opened" events.
 */
export async function onQuickCaptureOpened(
  handler: (payload: { source: string }) => void,
): Promise<UnlistenFn> {
  if (!IS_TAURI) return () => {};
  return listen<{ source: string }>(
    DEVOS_EVENTS.QUICK_CAPTURE_OPENED,
    (event) => handler(event.payload),
  );
}

/** Listen for native menu → Search */
export async function onMenuSearch(handler: () => void): Promise<UnlistenFn> {
  if (!IS_TAURI) return () => {};
  return listen<void>(DEVOS_EVENTS.MENU_SEARCH, handler);
}

/** Listen for native menu → Command Palette */
export async function onMenuCommandPalette(
  handler: () => void,
): Promise<UnlistenFn> {
  if (!IS_TAURI) return () => {};
  return listen<void>(DEVOS_EVENTS.MENU_COMMAND_PALETTE, handler);
}

/** Listen for native menu → Toggle Sidebar */
export async function onMenuToggleSidebar(
  handler: () => void,
): Promise<UnlistenFn> {
  if (!IS_TAURI) return () => {};
  return listen<void>(DEVOS_EVENTS.MENU_TOGGLE_SIDEBAR, handler);
}

/** Listen for native menu → Issues */
export async function onMenuIssues(handler: () => void): Promise<UnlistenFn> {
  if (!IS_TAURI) return () => {};
  return listen<void>(DEVOS_EVENTS.MENU_ISSUES, handler);
}

/** Listen for native menu → Graph View */
export async function onMenuGraph(handler: () => void): Promise<UnlistenFn> {
  if (!IS_TAURI) return () => {};
  return listen<void>(DEVOS_EVENTS.MENU_GRAPH, handler);
}

/** Listen for native menu → Snippets */
export async function onMenuSnippets(handler: () => void): Promise<UnlistenFn> {
  if (!IS_TAURI) return () => {};
  return listen<void>(DEVOS_EVENTS.MENU_SNIPPETS, handler);
}

/** Listen for native menu → Calendar */
export async function onMenuCalendar(handler: () => void): Promise<UnlistenFn> {
  if (!IS_TAURI) return () => {};
  return listen<void>(DEVOS_EVENTS.MENU_CALENDAR, handler);
}

// =============================================================================
// Helpers
// =============================================================================

/**
 * Convert a Vec<u8> received from Rust (serialised as number[]) back to
 * a proper Uint8Array for use with Yjs.
 */
export function bytesToUint8Array(bytes: number[]): Uint8Array {
  return new Uint8Array(bytes);
}

/**
 * Human-readable label for the current runtime environment.
 */
export function runtimeLabel(): string {
  return IS_TAURI ? "tauri" : "browser";
}
