// =============================================================================
// Theo — Main App Component
// =============================================================================

import { useEffect, useRef, useState } from "react";
import { CommandPalette } from "@/components/command-palette/CommandPalette";
import { AppLayout } from "@/components/layout/AppLayout";
import { ContextMenuOverlay } from "@/components/ui/ContextMenuOverlay";
import { ToastContainer } from "@/components/ui/ToastContainer";
import {
    canvasDb,
    issueDb,
    labelDb,
    pageDb,
    projectDb,
    searchDb,
    settingsDb,
    snippetDb,
    workspaceDb,
} from "@/lib/db";
import { isMarkdown, markdownToHtml } from "@/lib/markdown";
import { createPage } from "@/lib/page-actions";
import { getSeedData } from "@/lib/seed";
import {
    onMenuCalendar,
    onMenuCommandPalette,
    onMenuGraph,
    onMenuIssues,
    onMenuSearch,
    onMenuSnippets,
    onMenuToggleSidebar,
    onNewIssueEvent,
    onNewPageEvent,
} from "@/lib/tauri";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Page } from "@/types";

// ---------------------------------------------------------------------------
// Boot Screen
// ---------------------------------------------------------------------------

function BootScreen({ message }: { message: string }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#0D0D0D",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "16px",
        zIndex: 9999,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          marginBottom: "8px",
        }}
      >
        <img
          src="/theo-logo.png"
          alt="Theo mascot"
          width={52}
          height={52}
          style={{ borderRadius: "14px" }}
          draggable={false}
        />
        <span
          style={{
            fontSize: "20px",
            fontWeight: 600,
            color: "#E8E8E8",
            fontFamily: "Inter, system-ui, sans-serif",
            letterSpacing: "-0.02em",
          }}
        >
          Theo
        </span>
      </div>

      <div className="spinner" />

      <p
        style={{
          fontSize: "12px",
          color: "#6B7280",
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        {message}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

type AppState = "booting" | "ready" | "error";

export default function App() {
  const [appState, setAppState] = useState<AppState>("booting");
  const [bootMessage, setBootMessage] = useState("Initializing workspace…");
  const [bootError, setBootError] = useState<string | null>(null);
  const initRef = useRef(false);

  // Read only scalar / stable values from the store — never pull actions
  // into render via a selector (they are stable refs but the object wrapper
  // would still cause getSnapshot cache misses in React 19).
  const theme = useWorkspaceStore((s) => s.settings.theme);

  // Apply theme on mount and whenever it changes
  const accentColor = useWorkspaceStore((s) => s.settings.accentColor);

  useEffect(() => {
    useWorkspaceStore.getState().setTheme(theme);
  }, [theme]);

  useEffect(() => {
    // applyAccentColor is called inside setAccentColor, but we also need to
    // re-apply on mount (e.g. after a hard reload) since CSS vars are not
    // persisted between sessions — only the color string is stored.
    useWorkspaceStore.getState().setAccentColor(accentColor);
  }, [accentColor]);

  // Initialize DB and load data
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    async function init() {
      // Pull all actions directly from the store instance — never from
      // a selector that would re-subscribe on every render.
      const {
        setWorkspaces,
        setActiveWorkspace,
        setPages,
        setPageTree,
        setIssues,
        setLabels,
        setProjects,
        setSnippets,
        setCanvases,
        upsertWorkspace,
        openPanel,
      } = useWorkspaceStore.getState();

      try {
        setBootMessage("Opening database…");

        const firstRun = await settingsDb.get<boolean>("first_run");

        if (firstRun === null) {
          setBootMessage("Setting up demo workspace…");
          const seed = getSeedData();

          // Convert all seed page content from Markdown to HTML before saving
          const seedPagesHtml: Page[] = seed.pages.map((p) => {
            const html = isMarkdown(p.content)
              ? markdownToHtml(p.content)
              : p.content;
            return {
              ...p,
              content: html,
              contentText: html.replace(/<[^>]+>/g, " ").trim(),
            };
          });

          await workspaceDb.save(seed.workspace);
          await projectDb.saveMany(seed.projects);
          await labelDb.saveMany(seed.labels);
          await issueDb.saveMany(seed.issues);
          await pageDb.saveMany(seedPagesHtml);
          await snippetDb.saveMany(seed.snippets);
          await canvasDb.save(seed.canvas);

          await searchDb.reindex(seed.workspace.id, {
            pages: seedPagesHtml,
            issues: seed.issues,
            snippets: seed.snippets,
            canvases: [seed.canvas],
          });

          await settingsDb.set("first_run", false);
        }

        setBootMessage("Loading workspace…");

        const workspaces = await workspaceDb.getAll();

        if (workspaces.length === 0) {
          const seed = getSeedData();
          await workspaceDb.save(seed.workspace);
          workspaces.push(seed.workspace);
        }

        setWorkspaces(workspaces);

        const storedActiveId = useWorkspaceStore.getState().activeWorkspaceId;
        const activeWorkspace =
          workspaces.find((w) => w.id === storedActiveId) ?? workspaces[0];

        setActiveWorkspace(activeWorkspace.id);
        upsertWorkspace(activeWorkspace);

        setBootMessage("Loading pages…");

        let pages = await pageDb.getAll(activeWorkspace.id);

        // Migrate any pages that still have Markdown content → HTML
        // Use sequential individual saves to avoid IndexedDB transaction issues
        const markdownPages = pages.filter((p) => isMarkdown(p.content));
        if (markdownPages.length > 0) {
          setBootMessage(
            `Migrating ${markdownPages.length} page(s) to rich text…`,
          );
          const migratedPages: Page[] = [];
          for (const p of markdownPages) {
            const html = markdownToHtml(p.content);
            const migrated: Page = {
              ...p,
              content: html,
              contentText: html.replace(/<[^>]+>/g, " ").trim(),
              updatedAt: Date.now(),
            };
            try {
              await pageDb.save(migrated);
              migratedPages.push(migrated);
            } catch (err) {
              console.error(`[Theo] Failed to migrate page "${p.title}":`, err);
            }
          }

          if (migratedPages.length > 0) {
            // Merge migrated content into the pages array in-memory
            // rather than re-fetching from DB to avoid a second round-trip
            const migratedMap = new Map(migratedPages.map((p) => [p.id, p]));
            pages = pages.map((p) => migratedMap.get(p.id) ?? p);
          }
        }

        setPages(pages);
        setPageTree(pageDb.buildTree(pages));

        setBootMessage("Loading issues…");

        const [issues, labels, projects, snippets, canvases] =
          await Promise.all([
            issueDb.getAll(activeWorkspace.id),
            labelDb.getAll(activeWorkspace.id),
            projectDb.getAll(activeWorkspace.id),
            snippetDb.getAll(activeWorkspace.id),
            canvasDb.getAll(activeWorkspace.id),
          ]);

        setIssues(issues);
        setLabels(labels);
        setProjects(projects);
        setSnippets(snippets);
        setCanvases(canvases);

        openPanel("home", undefined, "Home");

        setAppState("ready");
      } catch (err) {
        console.error("[Theo] Boot failed:", err);
        setBootError(
          err instanceof Error ? err.message : "Unknown initialization error",
        );
        setAppState("error");
      }
    }

    init();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Global keyboard shortcuts — all reads through getState() to avoid
  // creating subscriptions that could re-fire the effect.
  useEffect(() => {
    if (appState !== "ready") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const {
        commandPaletteOpen,
        openCommandPalette,
        closeCommandPalette,
        toggleSidebar,
        navigateBack,
        navigateForward,
      } = useWorkspaceStore.getState();

      // ⌘K — command palette
      if ((e.metaKey || e.ctrlKey) && e.key === "k" && !e.shiftKey) {
        e.preventDefault();
        commandPaletteOpen
          ? closeCommandPalette()
          : openCommandPalette("command");
        return;
      }

      // ⌘P — search
      if ((e.metaKey || e.ctrlKey) && e.key === "p") {
        e.preventDefault();
        openCommandPalette("search");
        return;
      }

      // ⌘I — issue search
      if ((e.metaKey || e.ctrlKey) && e.key === "i" && !e.shiftKey) {
        e.preventDefault();
        openCommandPalette("issue");
        return;
      }

      // Escape — close palette
      if (e.key === "Escape" && commandPaletteOpen) {
        closeCommandPalette();
        return;
      }

      // ⌘\ — toggle sidebar
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        toggleSidebar();
        return;
      }

      // ⌘[ — back
      if ((e.metaKey || e.ctrlKey) && e.key === "[") {
        e.preventDefault();
        navigateBack();
        return;
      }

      // ⌘] — forward
      if ((e.metaKey || e.ctrlKey) && e.key === "]") {
        e.preventDefault();
        navigateForward();
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [appState]);

  // Wire Tauri system-tray events → store actions.
  // onNewPageEvent / onNewIssueEvent are no-ops when not running inside Tauri.
  useEffect(() => {
    if (appState !== "ready") return;

    const unlisten: Array<() => void> = [];

    // ── Tray / system events ──────────────────────────────────────────────
    onNewPageEvent(async () => {
      try {
        const store = useWorkspaceStore.getState();
        const page = await createPage({ type: "note", title: "Untitled" });
        store.openPanel("page", page.id, page.title);
        store.setActivePage(page.id);
      } catch (err) {
        console.error("[Theo] tray new-page failed:", err);
        useWorkspaceStore.getState().openCommandPalette("command");
      }
    }).then((fn) => unlisten.push(fn));

    onNewIssueEvent(() => {
      useWorkspaceStore.getState().openCommandPalette("issue");
    }).then((fn) => unlisten.push(fn));

    // ── Native macOS menu bar events ──────────────────────────────────────
    onMenuSearch(() => {
      useWorkspaceStore.getState().openCommandPalette("search");
    }).then((fn) => unlisten.push(fn));

    onMenuCommandPalette(() => {
      useWorkspaceStore.getState().openCommandPalette("command");
    }).then((fn) => unlisten.push(fn));

    onMenuToggleSidebar(() => {
      useWorkspaceStore.getState().toggleSidebar();
    }).then((fn) => unlisten.push(fn));

    onMenuIssues(() => {
      useWorkspaceStore
        .getState()
        .openPanel("issue-list", undefined, "All Issues");
    }).then((fn) => unlisten.push(fn));

    onMenuGraph(() => {
      useWorkspaceStore.getState().openPanel("graph", undefined, "Graph");
    }).then((fn) => unlisten.push(fn));

    onMenuSnippets(() => {
      useWorkspaceStore.getState().openPanel("snippets", undefined, "Snippets");
    }).then((fn) => unlisten.push(fn));

    onMenuCalendar(() => {
      useWorkspaceStore.getState().openPanel("calendar", undefined, "Calendar");
    }).then((fn) => unlisten.push(fn));

    return () => {
      unlisten.forEach((fn) => fn());
    };
  }, [appState]);

  // Context menu dismiss on outside click
  useEffect(() => {
    const handleClick = () => {
      const { contextMenu, hideContextMenu } = useWorkspaceStore.getState();
      if (contextMenu) hideContextMenu();
    };
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, []);

  // ---- Render ----

  if (appState === "booting") {
    return <BootScreen message={bootMessage} />;
  }

  if (appState === "error") {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "#0D0D0D",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px",
          padding: "32px",
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        <div style={{ fontSize: "32px" }}>⚠️</div>
        <h2 style={{ fontSize: "18px", color: "#E8E8E8", fontWeight: 600 }}>
          Failed to start Theo
        </h2>
        <p
          style={{
            fontSize: "13px",
            color: "#9CA3AF",
            maxWidth: "400px",
            textAlign: "center",
            lineHeight: 1.6,
          }}
        >
          {bootError}
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            initRef.current = false;
            setAppState("booting");
            setBootError(null);
            setBootMessage("Retrying…");
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="app-root">
      <AppLayout />
      <CommandPalette />
      <ToastContainer />
      <ContextMenuOverlay />
    </div>
  );
}
