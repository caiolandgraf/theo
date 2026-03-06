// =============================================================================
// Theo — App Layout
// Main layout shell: titlebar + sidebar + content + right panel
// =============================================================================

import {
    ChevronLeft,
    ChevronRight,
    Command,
    Layers,
    LayoutDashboard,
    PanelLeft,
    Search,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { MainContent } from "@/components/layout/MainContent";
import { Sidebar } from "@/components/sidebar/Sidebar";
import { useWorkspaceStore } from "@/store/workspace.store";

// ---------------------------------------------------------------------------
// Titlebar
// ---------------------------------------------------------------------------

function Titlebar() {
  const sidebarCollapsed = useWorkspaceStore((s) => s.sidebarCollapsed);
  const activePanel = useWorkspaceStore((s) => s.activePanel);
  const canGoBack = useWorkspaceStore((s) => s.navigationIndex > 0);
  const canGoForward = useWorkspaceStore(
    (s) => s.navigationIndex < s.navigationStack.length - 1,
  );

  const navigateBack = () => useWorkspaceStore.getState().navigateBack();
  const navigateForward = () => useWorkspaceStore.getState().navigateForward();
  const toggleSidebar = () => useWorkspaceStore.getState().toggleSidebar();
  const openCommandPalette = (mode: "command" | "search") =>
    useWorkspaceStore.getState().openCommandPalette(mode);

  return (
    <div
      className="app-titlebar"
      data-tauri-drag-region
      style={{ paddingLeft: "var(--titlebar-traffic-width)" }}
    >
      {/* Buttons sit immediately after the native traffic lights */}
      <div className="titlebar-actions">
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={toggleSidebar}
          title={sidebarCollapsed ? "Show sidebar (⌘\\)" : "Hide sidebar (⌘\\)"}
          style={{
            color: sidebarCollapsed ? "var(--color-accent)" : undefined,
          }}
        >
          <PanelLeft size={13} />
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={navigateBack}
          disabled={!canGoBack}
          title="Go back (⌘[)"
        >
          <ChevronLeft size={13} />
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={navigateForward}
          disabled={!canGoForward}
          title="Go forward (⌘])"
        >
          <ChevronRight size={13} />
        </button>
      </div>

      {/* Page title — centred, pointer-events off so drag still works */}
      <div className="titlebar-title">{activePanel?.title ?? "Theo"}</div>

      {/* Right actions */}
      <div className="titlebar-actions" style={{ marginLeft: "auto" }}>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={() => openCommandPalette("search")}
          title="Search (⌘P)"
        >
          <Search size={13} />
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={() => openCommandPalette("command")}
          title="Command palette (⌘K)"
        >
          <Command size={13} />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Status Bar
// ---------------------------------------------------------------------------

function StatusBar() {
  const activePanel = useWorkspaceStore((s) => s.activePanel);
  const workspaceName = useWorkspaceStore(
    (s) =>
      s.workspaces.find((w) => w.id === s.activeWorkspaceId)?.name ?? "Theo",
  );
  const issueCount = useWorkspaceStore(
    (s) => Object.values(s.issues).filter((i) => !i.deletedAt).length,
  );
  const pageCount = useWorkspaceStore(
    (s) => Object.values(s.pages).filter((p) => !p.deletedAt).length,
  );

  return (
    <div className="app-statusbar">
      <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <span style={{ color: "var(--color-accent)" }}>⚡</span>
        <span>{workspaceName}</span>
      </span>

      <span style={{ margin: "0 8px", opacity: 0.3 }}>·</span>

      <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <Layers size={11} />
        {pageCount} pages
      </span>

      <span style={{ margin: "0 8px", opacity: 0.3 }}>·</span>

      <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <LayoutDashboard size={11} />
        {issueCount} issues
      </span>

      {activePanel && (
        <>
          <span style={{ margin: "0 8px", opacity: 0.3 }}>·</span>
          <span style={{ color: "var(--color-text-tertiary)" }}>
            {activePanel.type}
            {activePanel.title ? ` — ${activePanel.title}` : ""}
          </span>
        </>
      )}

      <span style={{ marginLeft: "auto" }}>
        <kbd>⌘K</kbd> command palette
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Resizable sidebar handle
// ---------------------------------------------------------------------------

function ResizeHandle({ onResize }: { onResize: (dx: number) => void }) {
  const isDragging = useRef(false);
  const lastX = useRef(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    lastX.current = e.clientX;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const dx = e.clientX - lastX.current;
      lastX.current = e.clientX;
      onResize(dx);
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      onMouseDown={handleMouseDown}
      style={{
        width: "4px",
        cursor: "col-resize",
        flexShrink: 0,
        background: "transparent",
        transition: "background var(--duration-fast)",
        position: "relative",
        zIndex: 1,
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.background =
          "var(--color-accent)";
      }}
      onMouseLeave={(e) => {
        if (!isDragging.current) {
          (e.currentTarget as HTMLDivElement).style.background = "transparent";
        }
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// App Layout
// ---------------------------------------------------------------------------

export function AppLayout() {
  const sidebarCollapsed = useWorkspaceStore((s) => s.sidebarCollapsed);
  const sidebarWidth = useWorkspaceStore((s) => s.settings.sidebarWidth);

  // Sync sidebar CSS variable with store
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--sidebar-width",
      `${sidebarWidth}px`,
    );
  }, [sidebarWidth]);

  const handleSidebarResize = (dx: number) => {
    const current = useWorkspaceStore.getState().settings.sidebarWidth;
    useWorkspaceStore.getState().setSidebarWidth(current + dx);
  };

  return (
    <>
      <Titlebar />

      <div className="app-body">
        {/* Sidebar */}
        <div
          className={`app-sidebar ${sidebarCollapsed ? "collapsed" : ""}`}
          style={!sidebarCollapsed ? { width: `${sidebarWidth}px` } : undefined}
        >
          <Sidebar />
        </div>

        {/* Resize handle (only when sidebar is visible) */}
        {!sidebarCollapsed && <ResizeHandle onResize={handleSidebarResize} />}

        {/* Main content */}
        <main className="app-main">
          <MainContent />
        </main>
      </div>

      <StatusBar />
    </>
  );
}
