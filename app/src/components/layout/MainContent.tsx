// =============================================================================
// Theo — Main Content Router
// Renders the correct panel based on the active navigation state
// =============================================================================

import { lazy, Suspense } from "react";
import { HomeView } from "@/components/ui/HomeView";
import { useWorkspaceStore } from "@/store/workspace.store";

// ---------------------------------------------------------------------------
// Lazy-loaded panel components
// ---------------------------------------------------------------------------

const PageEditor = lazy(() =>
  import("@/components/editor/PageEditor").then((m) => ({
    default: m.PageEditor,
  })),
);

const IssueList = lazy(() =>
  import("@/components/issues/IssueList").then((m) => ({
    default: m.IssueList,
  })),
);

const IssueDetail = lazy(() =>
  import("@/components/issues/IssueDetail").then((m) => ({
    default: m.IssueDetail,
  })),
);

const KanbanBoard = lazy(() =>
  import("@/components/issues/KanbanBoard").then((m) => ({
    default: m.KanbanBoard,
  })),
);

const CanvasView = lazy(() =>
  import("@/components/canvas/CanvasView").then((m) => ({
    default: m.CanvasView,
  })),
);

const SnippetsView = lazy(() =>
  import("@/components/ui/SnippetsView").then((m) => ({
    default: m.SnippetsView,
  })),
);

const SettingsView = lazy(() =>
  import("@/components/ui/SettingsView").then((m) => ({
    default: m.SettingsView,
  })),
);

const GraphView = lazy(() =>
  import("@/components/ui/GraphView").then((m) => ({
    default: m.GraphView,
  })),
);

const InboxView = lazy(() =>
  import("@/components/ui/InboxView").then((m) => ({
    default: m.InboxView,
  })),
);

const CalendarView = lazy(() =>
  import("@/components/calendar/CalendarView").then((m) => ({
    default: m.CalendarView,
  })),
);

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function PanelSkeleton() {
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        padding: "32px 24px",
        gap: "16px",
        maxWidth: "760px",
        margin: "0 auto",
        width: "100%",
      }}
    >
      <div className="skeleton" style={{ height: "36px", width: "60%" }} />
      <div className="skeleton" style={{ height: "16px", width: "100%" }} />
      <div className="skeleton" style={{ height: "16px", width: "90%" }} />
      <div className="skeleton" style={{ height: "16px", width: "75%" }} />
      <div style={{ height: "16px" }} />
      <div className="skeleton" style={{ height: "16px", width: "100%" }} />
      <div className="skeleton" style={{ height: "16px", width: "85%" }} />
      <div className="skeleton" style={{ height: "16px", width: "60%" }} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Welcome / empty state
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// MainContent
// ---------------------------------------------------------------------------

export function MainContent() {
  const activePanel = useWorkspaceStore((s) => s.activePanel);

  if (!activePanel) {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <HomeView />
      </div>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <Suspense fallback={<PanelSkeleton />}>
        {renderPanel(activePanel.type, activePanel.entityId)}
      </Suspense>
    </div>
  );
}

function renderPanel(type: string, entityId?: string) {
  switch (type) {
    case "home":
      return <HomeView />;

    case "page":
      return <PageEditor key={entityId} pageId={entityId} />;

    case "issue":
      return <IssueDetail key={entityId} issueId={entityId} />;

    case "issue-list":
      return <IssueList projectId={entityId} />;

    case "kanban":
      return <KanbanBoard projectId={entityId} />;

    case "canvas":
      return <CanvasView canvasId={entityId} />;

    case "snippets":
      return <SnippetsView />;

    case "settings":
      return <SettingsView />;

    case "graph":
      return <GraphView />;

    case "inbox":
      return <InboxView />;

    case "calendar":
      return <CalendarView />;

    default:
      return (
        <div className="empty-state">
          <p className="empty-state-description">
            Unknown panel type: <code>{type}</code>
          </p>
        </div>
      );
  }
}
