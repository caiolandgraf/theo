// =============================================================================
// Theo — Kanban Board
// Drag-and-drop kanban board with status columns and inline issue creation
// =============================================================================

import {
    AlertCircle,
    ArrowDown,
    ArrowRight,
    ArrowUp,
    CheckCircle2,
    Circle,
    CircleDashed,
    CircleDot,
    Clock,
    MinusCircle,
    MoreHorizontal,
    Plus,
    X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ulid } from "ulid";
import { issueDb } from "@/lib/db";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Issue, IssueLabel, IssuePriority, IssueStatus } from "@/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STATUS_CONFIG: Record<
  IssueStatus,
  { label: string; icon: React.ReactNode; color: string; bg: string }
> = {
  backlog: {
    label: "Backlog",
    icon: <CircleDashed size={14} />,
    color: "var(--color-status-backlog)",
    bg: "rgba(75, 85, 99, 0.06)",
  },
  todo: {
    label: "Todo",
    icon: <Circle size={14} />,
    color: "var(--color-status-todo)",
    bg: "rgba(107, 114, 128, 0.06)",
  },
  "in-progress": {
    label: "In Progress",
    icon: <CircleDot size={14} />,
    color: "var(--color-status-in-progress)",
    bg: "rgba(99, 102, 241, 0.06)",
  },
  "in-review": {
    label: "In Review",
    icon: <Clock size={14} />,
    color: "var(--color-status-in-review)",
    bg: "rgba(245, 158, 11, 0.06)",
  },
  done: {
    label: "Done",
    icon: <CheckCircle2 size={14} />,
    color: "var(--color-status-done)",
    bg: "rgba(16, 185, 129, 0.06)",
  },
  cancelled: {
    label: "Cancelled",
    icon: <MinusCircle size={14} />,
    color: "var(--color-status-cancelled)",
    bg: "rgba(55, 65, 81, 0.06)",
  },
};

const PRIORITY_CONFIG: Record<
  IssuePriority,
  { color: string; icon: React.ReactNode }
> = {
  urgent: {
    color: "var(--color-priority-urgent)",
    icon: <AlertCircle size={12} />,
  },
  high: { color: "var(--color-priority-high)", icon: <ArrowUp size={12} /> },
  medium: {
    color: "var(--color-priority-medium)",
    icon: <ArrowRight size={12} />,
  },
  low: { color: "var(--color-priority-low)", icon: <ArrowDown size={12} /> },
  none: {
    color: "var(--color-priority-none)",
    icon: <MinusCircle size={12} />,
  },
};

const COLUMN_ORDER: IssueStatus[] = [
  "backlog",
  "todo",
  "in-progress",
  "in-review",
  "done",
  "cancelled",
];

// ---------------------------------------------------------------------------
// Drag state
// ---------------------------------------------------------------------------

interface DragState {
  issueId: string;
  fromStatus: IssueStatus;
  currentStatus: IssueStatus; // updated on every column enter — avoids stale closure in handleMouseUp
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  ghostEl: HTMLElement | null;
}

// ---------------------------------------------------------------------------
// Kanban Card
// ---------------------------------------------------------------------------

interface KanbanCardProps {
  issue: Issue;
  labels: Record<string, IssueLabel>;
  isDragging: boolean;
  onDragStart: (e: React.MouseEvent, issue: Issue) => void;
  onClick: (issue: Issue) => void;
  onStatusChange: (id: string, status: IssueStatus) => void;
}

function KanbanCard({
  issue,
  labels,
  isDragging,
  onDragStart,
  onClick,
  onStatusChange,
}: KanbanCardProps) {
  const showContextMenu = useWorkspaceStore((s) => s.showContextMenu);
  const addToast = useWorkspaceStore((s) => s.addToast);

  const isDone = issue.status === "done" || issue.status === "cancelled";
  const priorityConf = PRIORITY_CONFIG[issue.priority];

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    showContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        {
          id: "open",
          label: "Open issue",
          action: () => onClick(issue),
        },
        { id: "sep0", label: "", separator: true },
        ...COLUMN_ORDER.filter((s) => s !== issue.status).map((s) => ({
          id: `move-${s}`,
          label: `Move to ${STATUS_CONFIG[s].label}`,
          action: () => onStatusChange(issue.id, s),
        })),
        { id: "sep1", label: "", separator: true },
        {
          id: "copy-id",
          label: "Copy identifier",
          action: () => {
            navigator.clipboard.writeText(issue.identifier);
            addToast({
              type: "success",
              title: "Copied!",
              description: issue.identifier,
            });
          },
        },
      ],
    });
  };

  return (
    <div
      className="kanban-card"
      onMouseDown={(e) => onDragStart(e, issue)}
      onClick={() => onClick(issue)}
      onContextMenu={handleContextMenu}
      style={{
        opacity: isDragging ? 0.3 : 1,
        cursor: "grab",
        userSelect: "none",
      }}
    >
      {/* Priority indicator + identifier */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "8px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <span style={{ color: priorityConf.color }}>{priorityConf.icon}</span>
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
            }}
          >
            {issue.identifier}
          </span>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-icon"
          style={{
            width: "20px",
            height: "20px",
            opacity: 0,
            transition: "opacity var(--duration-fast)",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.opacity = "1";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.opacity = "0";
          }}
          onClick={(e) => {
            e.stopPropagation();
            handleContextMenu(e as any);
          }}
        >
          <MoreHorizontal size={12} />
        </button>
      </div>

      {/* Title */}
      <div
        className="kanban-card-title"
        style={
          isDone
            ? {
                textDecoration: "line-through",
                color: "var(--color-text-tertiary)",
              }
            : undefined
        }
      >
        {issue.title}
      </div>

      {/* Footer: labels + estimate + due date */}
      <div className="kanban-card-meta">
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          {issue.labelIds.slice(0, 3).map((lid) => {
            const label = labels[lid];
            if (!label) return null;
            return (
              <span
                key={lid}
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  background: label.color,
                  flexShrink: 0,
                }}
                title={label.name}
              />
            );
          })}

          {issue.labelIds.length > 0 &&
            issue.labelIds
              .slice(0, 3)
              .map((lid) => labels[lid])
              .filter(Boolean).length > 0 && (
              <span
                style={{
                  fontSize: "10px",
                  color: "var(--color-text-tertiary)",
                }}
              >
                {issue.labelIds
                  .slice(0, 2)
                  .map((lid) => labels[lid]?.name)
                  .filter(Boolean)
                  .join(", ")}
              </span>
            )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {issue.dueDate && !isDone && (
            <span
              style={{
                fontSize: "10px",
                color:
                  issue.dueDate < Date.now()
                    ? "var(--color-error)"
                    : "var(--color-text-tertiary)",
                display: "flex",
                alignItems: "center",
                gap: "2px",
              }}
            >
              <Clock size={9} />
              {new Date(issue.dueDate).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </span>
          )}

          {issue.estimate != null && (
            <span
              style={{
                fontSize: "10px",
                color: "var(--color-text-tertiary)",
                background: "var(--color-bg-overlay)",
                borderRadius: "var(--radius-full)",
                padding: "0 5px",
                lineHeight: "16px",
              }}
            >
              {issue.estimate}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Column new issue form
// ---------------------------------------------------------------------------

function ColumnNewIssue({
  status: _status,
  onSubmit,
  onCancel,
}: {
  status: IssueStatus;
  onSubmit: (title: string) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div
      style={{
        background: "var(--color-bg-elevated)",
        border: "1px solid var(--color-border-focus)",
        borderRadius: "var(--radius-md)",
        padding: "10px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <textarea
        ref={inputRef}
        className="selectable"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Issue title…"
        rows={2}
        style={{
          width: "100%",
          resize: "none",
          background: "transparent",
          border: "none",
          outline: "none",
          fontSize: "var(--text-sm)",
          color: "var(--color-text)",
          fontFamily: "var(--font-sans)",
          lineHeight: "var(--leading-normal)",
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (title.trim()) onSubmit(title.trim());
          }
          if (e.key === "Escape") onCancel();
        }}
      />
      <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={onCancel}
        >
          <X size={12} />
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => title.trim() && onSubmit(title.trim())}
          disabled={!title.trim()}
        >
          Create
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Kanban Column
// ---------------------------------------------------------------------------

interface KanbanColumnProps {
  status: IssueStatus;
  issues: Issue[];
  labels: Record<string, IssueLabel>;
  draggingId: string | null;
  dragOverStatus: IssueStatus | null;
  onCardDragStart: (e: React.MouseEvent, issue: Issue) => void;
  onColumnDragEnter: (status: IssueStatus) => void;
  onCardClick: (issue: Issue) => void;
  onStatusChange: (id: string, status: IssueStatus) => void;
  onNewIssue: (status: IssueStatus, title: string) => void;
}

function KanbanColumn({
  status,
  issues,
  labels,
  draggingId,
  dragOverStatus,
  onCardDragStart,
  onColumnDragEnter,
  onCardClick,
  onStatusChange,
  onNewIssue,
}: KanbanColumnProps) {
  const config = STATUS_CONFIG[status];
  const isDropTarget = dragOverStatus === status;
  const [showNewIssue, setShowNewIssue] = useState(false);

  return (
    <div
      className="kanban-column"
      onMouseEnter={() => {
        if (draggingId) onColumnDragEnter(status);
      }}
      style={{
        outline:
          isDropTarget && draggingId ? `2px solid ${config.color}` : "none",
        outlineOffset: "-2px",
        transition: "outline var(--duration-fast)",
      }}
    >
      {/* Column header */}
      <div className="kanban-column-header" style={{ background: config.bg }}>
        <div className="kanban-column-title">
          <span style={{ color: config.color }}>{config.icon}</span>
          {config.label}
          <span className="kanban-column-count">{issues.length}</span>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={() => setShowNewIssue(true)}
          title={`Add issue to ${config.label}`}
          style={{ color: "var(--color-text-tertiary)" }}
        >
          <Plus size={13} />
        </button>
      </div>

      {/* Cards */}
      <div className="kanban-cards">
        {showNewIssue && (
          <ColumnNewIssue
            status={status}
            onSubmit={(title) => {
              onNewIssue(status, title);
              setShowNewIssue(false);
            }}
            onCancel={() => setShowNewIssue(false)}
          />
        )}

        {issues.map((issue) => (
          <KanbanCard
            key={issue.id}
            issue={issue}
            labels={labels}
            isDragging={draggingId === issue.id}
            onDragStart={onCardDragStart}
            onClick={onCardClick}
            onStatusChange={onStatusChange}
          />
        ))}

        {/* Drop zone hint */}
        {isDropTarget &&
          draggingId &&
          issues.every((i) => i.id !== draggingId) && (
            <div
              style={{
                height: "80px",
                border: `2px dashed ${config.color}`,
                borderRadius: "var(--radius-md)",
                opacity: 0.4,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "var(--text-xs)",
                color: config.color,
              }}
            >
              Drop here
            </div>
          )}

        {/* Empty state */}
        {issues.length === 0 && !isDropTarget && !showNewIssue && (
          <div
            style={{
              padding: "16px 8px",
              textAlign: "center",
              fontSize: "var(--text-xs)",
              color: "var(--color-text-disabled)",
            }}
          >
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowNewIssue(true)}
              style={{
                color: "var(--color-text-tertiary)",
                gap: "4px",
                width: "100%",
              }}
            >
              <Plus size={12} />
              Add issue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Drag ghost
// ---------------------------------------------------------------------------

function createDragGhost(issue: Issue): HTMLElement {
  const ghost = document.createElement("div");
  ghost.style.cssText = `
    position: fixed;
    pointer-events: none;
    z-index: 9999;
    width: 240px;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-accent);
    border-radius: 6px;
    padding: 10px 12px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.6);
    font-family: Inter, system-ui, sans-serif;
    font-size: 12px;
    color: #E8E8E8;
    opacity: 0.95;
    transform: rotate(2deg);
    transition: none;
  `;
  ghost.innerHTML = `
    <div style="font-size:10px;color:#6B7280;margin-bottom:4px;font-family:monospace">${issue.identifier}</div>
    <div style="font-weight:500;line-height:1.4">${issue.title}</div>
  `;
  document.body.appendChild(ghost);
  return ghost;
}

// ---------------------------------------------------------------------------
// KanbanBoard (main export)
// ---------------------------------------------------------------------------

interface KanbanBoardProps {
  projectId?: string;
}

export function KanbanBoard({ projectId }: KanbanBoardProps) {
  const issues = useWorkspaceStore((s) => s.issues);
  const labels = useWorkspaceStore((s) => s.labels);
  const projects = useWorkspaceStore((s) => s.projects);
  const upsertIssue = useWorkspaceStore((s) => s.upsertIssue);
  const setActiveIssue = useWorkspaceStore((s) => s.setActiveIssue);
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const addToast = useWorkspaceStore((s) => s.addToast);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);

  const project = projectId ? projects[projectId] : null;

  // ---- Drag state ----
  const dragStateRef = useRef<DragState | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<IssueStatus | null>(
    null,
  );

  // ---- Build columns ----
  const columns = COLUMN_ORDER.reduce<Record<IssueStatus, Issue[]>>(
    (acc, status) => {
      acc[status] = [];
      return acc;
    },
    {} as Record<IssueStatus, Issue[]>,
  );

  const filteredIssues = Object.values(issues).filter(
    (i) => !i.deletedAt && (projectId ? i.projectId === projectId : true),
  );

  for (const issue of filteredIssues) {
    if (columns[issue.status]) {
      columns[issue.status].push(issue);
    }
  }

  // Sort each column by sortOrder
  for (const status of COLUMN_ORDER) {
    columns[status].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  // ---- Drag handlers ----

  const handleCardDragStart = useCallback(
    (e: React.MouseEvent, issue: Issue) => {
      e.preventDefault();
      e.stopPropagation();

      const ghost = createDragGhost(issue);
      ghost.style.left = `${e.clientX - 20}px`;
      ghost.style.top = `${e.clientY - 20}px`;

      dragStateRef.current = {
        issueId: issue.id,
        fromStatus: issue.status,
        currentStatus: issue.status,
        startX: e.clientX,
        startY: e.clientY,
        currentX: e.clientX,
        currentY: e.clientY,
        ghostEl: ghost,
      };

      setDraggingId(issue.id);
      setDragOverStatus(issue.status);

      const handleMouseMove = (e: MouseEvent) => {
        if (!dragStateRef.current) return;
        dragStateRef.current.currentX = e.clientX;
        dragStateRef.current.currentY = e.clientY;

        if (dragStateRef.current.ghostEl) {
          dragStateRef.current.ghostEl.style.left = `${e.clientX - 20}px`;
          dragStateRef.current.ghostEl.style.top = `${e.clientY - 20}px`;
        }
      };

      const handleMouseUp = async () => {
        const state = dragStateRef.current;
        if (!state) return;

        // Clean up ghost
        if (state.ghostEl) {
          state.ghostEl.remove();
        }

        // Read currentStatus from the ref — dragOverStatus from the outer
        // scope would be stale because the closure captures its value at
        // drag-start, before any column-enter events have fired.
        const targetStatus = state.currentStatus;
        if (targetStatus && targetStatus !== state.fromStatus) {
          const issue = issues[state.issueId];
          if (issue) {
            const updated: Issue = {
              ...issue,
              status: targetStatus,
              completedAt: targetStatus === "done" ? Date.now() : undefined,
              updatedAt: Date.now(),
            };
            upsertIssue(updated);
            try {
              await issueDb.save(updated);
            } catch {
              addToast({ type: "error", title: "Failed to move issue" });
            }
          }
        }

        dragStateRef.current = null;
        setDraggingId(null);
        setDragOverStatus(null);

        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };

      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [issues, upsertIssue, addToast],
  );

  const handleColumnDragEnter = useCallback((status: IssueStatus) => {
    // Keep the ref in sync so handleMouseUp always sees the latest column
    if (dragStateRef.current) {
      dragStateRef.current.currentStatus = status;
    }
    setDragOverStatus(status);
  }, []);

  const handleCardClick = useCallback(
    (issue: Issue) => {
      setActiveIssue(issue.id);
      openPanel("issue", issue.id, issue.identifier);
    },
    [setActiveIssue, openPanel],
  );

  const handleStatusChange = useCallback(
    async (id: string, status: IssueStatus) => {
      const issue = issues[id];
      if (!issue) return;

      const updated: Issue = {
        ...issue,
        status,
        completedAt: status === "done" ? Date.now() : undefined,
        updatedAt: Date.now(),
      };

      upsertIssue(updated);
      try {
        await issueDb.save(updated);
      } catch {
        addToast({ type: "error", title: "Failed to update status" });
      }
    },
    [issues, upsertIssue, addToast],
  );

  const handleNewIssue = useCallback(
    async (status: IssueStatus, title: string) => {
      if (!activeWorkspaceId) return;

      const number = await issueDb.getNextNumber(activeWorkspaceId);
      const projIdentifier = project?.identifier ?? "WS";
      const identifier = `${projIdentifier}-${number}`;

      const newIssue: Issue = {
        id: ulid(),
        workspaceId: activeWorkspaceId,
        projectId: projectId ?? null,
        parentId: null,
        number,
        identifier,
        title,
        status,
        priority: "medium",
        assigneeId: null,
        pageId: null,
        labelIds: [],
        sortOrder: columns[status]?.length ?? 0,
        metadata: {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      };

      upsertIssue(newIssue);
      try {
        await issueDb.save(newIssue);
        addToast({ type: "success", title: `Created ${identifier}` });
      } catch {
        addToast({ type: "error", title: "Failed to create issue" });
      }
    },
    [activeWorkspaceId, projectId, project, columns, upsertIssue, addToast],
  );

  // ---- Prevent text selection during drag ----
  useEffect(() => {
    if (draggingId) {
      document.body.style.userSelect = "none";
      document.body.style.cursor = "grabbing";
    } else {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    }
    return () => {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
  }, [draggingId]);

  // ---- Stats ----
  const totalOpen = filteredIssues.filter(
    (i) => i.status !== "done" && i.status !== "cancelled",
  ).length;
  const totalDone = filteredIssues.filter((i) => i.status === "done").length;
  const completionPct =
    filteredIssues.length > 0
      ? Math.round((totalDone / filteredIssues.length) * 100)
      : 0;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
      }}
    >
      {/* Board header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 16px",
          borderBottom: "1px solid var(--color-border)",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <h2
            style={{
              fontSize: "var(--text-lg)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text)",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            {project ? (
              <>
                <span
                  style={{
                    width: "18px",
                    height: "18px",
                    borderRadius: "4px",
                    background: project.color ?? "var(--color-accent)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "11px",
                  }}
                >
                  {project.iconEmoji ?? "📁"}
                </span>
                {project.name} — Board
              </>
            ) : (
              "All Issues — Board"
            )}
          </h2>

          {/* Progress pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "2px 8px",
              background: "var(--color-bg-elevated)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-full)",
              fontSize: "var(--text-xs)",
              color: "var(--color-text-secondary)",
            }}
          >
            <div
              style={{
                width: "40px",
                height: "4px",
                background: "var(--color-border)",
                borderRadius: "2px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${completionPct}%`,
                  height: "100%",
                  background: "var(--color-success)",
                  borderRadius: "2px",
                  transition: "width var(--duration-normal)",
                }}
              />
            </div>
            <span>{completionPct}%</span>
            <span style={{ color: "var(--color-text-tertiary)" }}>
              {totalDone}/{filteredIssues.length}
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "var(--text-xs)",
            color: "var(--color-text-tertiary)",
          }}
        >
          <span>{totalOpen} open</span>
          {draggingId && (
            <span
              style={{
                color: "var(--color-accent)",
                fontWeight: "var(--font-medium)",
              }}
            >
              · Dragging…
            </span>
          )}
        </div>
      </div>

      {/* Board columns */}
      <div className="kanban-board">
        {COLUMN_ORDER.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            issues={columns[status] ?? []}
            labels={labels}
            draggingId={draggingId}
            dragOverStatus={dragOverStatus}
            onCardDragStart={handleCardDragStart}
            onColumnDragEnter={handleColumnDragEnter}
            onCardClick={handleCardClick}
            onStatusChange={handleStatusChange}
            onNewIssue={handleNewIssue}
          />
        ))}
      </div>

      {/* Drag instructions */}
      {filteredIssues.length > 0 && (
        <div
          style={{
            padding: "6px 16px",
            fontSize: "var(--text-xs)",
            color: "var(--color-text-tertiary)",
            borderTop: "1px solid var(--color-border-subtle)",
            flexShrink: 0,
          }}
        >
          Drag cards between columns to update status · Right-click for more
          options
        </div>
      )}
    </div>
  );
}
