// =============================================================================
// Theo — Issue List
// Keyboard-navigable issue list with filters, sorting, and quick actions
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
    Filter,
    MinusCircle,
    MoreHorizontal,
    Plus,
    X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ulid } from "ulid";
import { issueDb } from "@/lib/db";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Issue, IssueLabel, IssuePriority, IssueStatus } from "@/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STATUS_CONFIG: Record<
  IssueStatus,
  { label: string; icon: React.ReactNode; color: string }
> = {
  backlog: {
    label: "Backlog",
    icon: <CircleDashed size={14} />,
    color: "var(--color-status-backlog)",
  },
  todo: {
    label: "Todo",
    icon: <Circle size={14} />,
    color: "var(--color-status-todo)",
  },
  "in-progress": {
    label: "In Progress",
    icon: <CircleDot size={14} />,
    color: "var(--color-status-in-progress)",
  },
  "in-review": {
    label: "In Review",
    icon: <Clock size={14} />,
    color: "var(--color-status-in-review)",
  },
  done: {
    label: "Done",
    icon: <CheckCircle2 size={14} />,
    color: "var(--color-status-done)",
  },
  cancelled: {
    label: "Cancelled",
    icon: <MinusCircle size={14} />,
    color: "var(--color-status-cancelled)",
  },
};

const PRIORITY_CONFIG: Record<
  IssuePriority,
  { label: string; icon: React.ReactNode; color: string }
> = {
  urgent: {
    label: "Urgent",
    icon: <AlertCircle size={14} />,
    color: "var(--color-priority-urgent)",
  },
  high: {
    label: "High",
    icon: <ArrowUp size={14} />,
    color: "var(--color-priority-high)",
  },
  medium: {
    label: "Medium",
    icon: <ArrowRight size={14} />,
    color: "var(--color-priority-medium)",
  },
  low: {
    label: "Low",
    icon: <ArrowDown size={14} />,
    color: "var(--color-priority-low)",
  },
  none: {
    label: "No priority",
    icon: <MinusCircle size={14} />,
    color: "var(--color-priority-none)",
  },
};

const STATUS_ORDER: IssueStatus[] = [
  "backlog",
  "todo",
  "in-progress",
  "in-review",
  "done",
  "cancelled",
];

// ---------------------------------------------------------------------------
// StatusIcon
// ---------------------------------------------------------------------------

export function StatusIcon({
  status,
  size = 14,
}: {
  status: IssueStatus;
  size?: number;
}) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      style={{ color: config.color, display: "flex", alignItems: "center" }}
    >
      {status === "backlog" && <CircleDashed size={size} />}
      {status === "todo" && <Circle size={size} />}
      {status === "in-progress" && <CircleDot size={size} />}
      {status === "in-review" && <Clock size={size} />}
      {status === "done" && <CheckCircle2 size={size} />}
      {status === "cancelled" && <MinusCircle size={size} />}
    </span>
  );
}

// ---------------------------------------------------------------------------
// PriorityIcon
// ---------------------------------------------------------------------------

export function PriorityIcon({
  priority,
  size = 14,
}: {
  priority: IssuePriority;
  size?: number;
}) {
  const config = PRIORITY_CONFIG[priority];
  return (
    <span
      style={{ color: config.color, display: "flex", alignItems: "center" }}
    >
      {priority === "urgent" && <AlertCircle size={size} />}
      {priority === "high" && <ArrowUp size={size} />}
      {priority === "medium" && <ArrowRight size={size} />}
      {priority === "low" && <ArrowDown size={size} />}
      {priority === "none" && <MinusCircle size={size} />}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Status dropdown
// ---------------------------------------------------------------------------

function StatusDropdown({
  current,
  onChange,
}: {
  current: IssueStatus;
  onChange: (s: IssueStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        className="btn btn-ghost btn-icon btn-sm"
        title={`Status: ${STATUS_CONFIG[current].label}`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        style={{ color: STATUS_CONFIG[current].color }}
      >
        <StatusIcon status={current} size={14} />
      </button>

      {open && (
        <div
          className="menu"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            zIndex: "var(--z-dropdown)" as any,
            minWidth: "160px",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {STATUS_ORDER.map((s) => (
            <div
              key={s}
              className="menu-item"
              onClick={() => {
                onChange(s);
                setOpen(false);
              }}
              style={{
                color: s === current ? "var(--color-accent)" : undefined,
              }}
            >
              <StatusIcon status={s} size={14} />
              {STATUS_CONFIG[s].label}
              {s === current && (
                <span
                  style={{ marginLeft: "auto", fontSize: "10px", opacity: 0.6 }}
                >
                  ✓
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Priority dropdown
// ---------------------------------------------------------------------------

function PriorityDropdown({
  current,
  onChange,
}: {
  current: IssuePriority;
  onChange: (p: IssuePriority) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [open]);

  const priorities: IssuePriority[] = [
    "urgent",
    "high",
    "medium",
    "low",
    "none",
  ];

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        className="btn btn-ghost btn-icon btn-sm"
        title={`Priority: ${PRIORITY_CONFIG[current].label}`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        style={{ color: PRIORITY_CONFIG[current].color }}
      >
        <PriorityIcon priority={current} size={14} />
      </button>

      {open && (
        <div
          className="menu"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            zIndex: "var(--z-dropdown)" as any,
            minWidth: "160px",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {priorities.map((p) => (
            <div
              key={p}
              className="menu-item"
              onClick={() => {
                onChange(p);
                setOpen(false);
              }}
              style={{
                color: p === current ? "var(--color-accent)" : undefined,
              }}
            >
              <PriorityIcon priority={p} size={14} />
              {PRIORITY_CONFIG[p].label}
              {p === current && (
                <span
                  style={{ marginLeft: "auto", fontSize: "10px", opacity: 0.6 }}
                >
                  ✓
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Issue Row
// ---------------------------------------------------------------------------

interface IssueRowProps {
  issue: Issue;
  labels: Record<string, IssueLabel>;
  isFocused: boolean;
  isSelected: boolean;
  onFocus: () => void;
  onClick: () => void;
  onStatusChange: (id: string, status: IssueStatus) => void;
  onPriorityChange: (id: string, priority: IssuePriority) => void;
}

function IssueRow({
  issue,
  labels,
  isFocused,
  isSelected,
  onFocus,
  onClick,
  onStatusChange,
  onPriorityChange,
}: IssueRowProps) {
  const showContextMenu = useWorkspaceStore((s) => s.showContextMenu);
  const addToast = useWorkspaceStore((s) => s.addToast);

  const isDone = issue.status === "done" || issue.status === "cancelled";

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    showContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        {
          id: "open",
          label: "Open issue",
          action: onClick,
        },
        { id: "sep0", label: "", separator: true },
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
        {
          id: "copy-link",
          label: "Copy link",
          action: () => {
            navigator.clipboard.writeText(`devos://issue/${issue.id}`);
            addToast({ type: "success", title: "Link copied" });
          },
        },
        { id: "sep1", label: "", separator: true },
        {
          id: "done",
          label: isDone ? "Reopen" : "Mark as done",
          action: () => onStatusChange(issue.id, isDone ? "todo" : "done"),
        },
        {
          id: "cancel",
          label: "Cancel",
          danger: true,
          action: () => onStatusChange(issue.id, "cancelled"),
        },
      ],
    });
  };

  return (
    <div
      className={`issue-row ${isFocused ? "focused" : ""} ${isSelected ? "selected" : ""}`}
      onClick={onClick}
      onMouseEnter={onFocus}
      onContextMenu={handleContextMenu}
      role="row"
      aria-selected={isSelected}
      tabIndex={0}
    >
      {/* Priority */}
      <PriorityDropdown
        current={issue.priority}
        onChange={(p) => onPriorityChange(issue.id, p)}
      />

      {/* Status */}
      <StatusDropdown
        current={issue.status}
        onChange={(s) => onStatusChange(issue.id, s)}
      />

      {/* Identifier */}
      <span className="issue-identifier">{issue.identifier}</span>

      {/* Title */}
      <span className={`issue-title ${isDone ? "done" : ""}`}>
        {issue.title}
      </span>

      {/* Labels */}
      <div className="issue-meta">
        {issue.labelIds.slice(0, 3).map((lid) => {
          const label = labels[lid];
          if (!label) return null;
          return (
            <span
              key={lid}
              className="issue-label-dot"
              style={{ background: label.color }}
              title={label.name}
            />
          );
        })}

        {/* Estimate */}
        {issue.estimate != null && (
          <span
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
              background: "var(--color-bg-overlay)",
              borderRadius: "var(--radius-full)",
              padding: "1px 5px",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {issue.estimate}
          </span>
        )}

        {/* Due date */}
        {issue.dueDate && !isDone && (
          <span
            style={{
              fontSize: "var(--text-xs)",
              color:
                issue.dueDate < Date.now()
                  ? "var(--color-error)"
                  : "var(--color-text-tertiary)",
              display: "flex",
              alignItems: "center",
              gap: "2px",
            }}
          >
            <Clock size={10} />
            {new Date(issue.dueDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </span>
        )}

        {/* More actions */}
        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          style={{ opacity: 0, transition: "opacity var(--duration-fast)" }}
          onClick={(e) => {
            e.stopPropagation();
            handleContextMenu(e as any);
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.opacity = "1";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.opacity = "0";
          }}
          title="More options"
        >
          <MoreHorizontal size={14} />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Group header
// ---------------------------------------------------------------------------

function GroupHeader({
  status,
  count,
  isExpanded,
  onToggle,
}: {
  status: IssueStatus;
  count: number;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const config = STATUS_CONFIG[status];
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "4px 16px",
        cursor: "pointer",
        userSelect: "none",
        borderBottom: "1px solid var(--color-border-subtle)",
        background: "var(--color-bg-secondary)",
        position: "sticky",
        top: 0,
        zIndex: 5,
      }}
      onClick={onToggle}
    >
      <span style={{ color: config.color }}>
        {isExpanded ? <ArrowDown size={12} /> : <ArrowRight size={12} />}
      </span>
      <span style={{ color: config.color }}>
        <StatusIcon status={status} size={13} />
      </span>
      <span
        style={{
          fontSize: "var(--text-xs)",
          fontWeight: "var(--font-semibold)",
          color: "var(--color-text-secondary)",
          textTransform: "uppercase",
          letterSpacing: "var(--tracking-wider)",
        }}
      >
        {config.label}
      </span>
      <span
        style={{
          fontSize: "var(--text-xs)",
          color: "var(--color-text-tertiary)",
          background: "var(--color-bg-overlay)",
          borderRadius: "var(--radius-full)",
          padding: "1px 6px",
        }}
      >
        {count}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// New Issue inline form
// ---------------------------------------------------------------------------

function NewIssueInline({
  projectId: _projectId,
  defaultStatus = "todo",
  onSubmit,
  onCancel,
}: {
  projectId?: string;
  defaultStatus?: IssueStatus;
  onSubmit: (title: string, status: IssueStatus) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<IssueStatus>(defaultStatus);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = () => {
    if (title.trim()) {
      onSubmit(title.trim(), status);
      setTitle("");
    }
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "6px 16px",
        borderBottom: "1px solid var(--color-border-subtle)",
        background: "var(--color-bg-selected)",
      }}
    >
      <StatusDropdown current={status} onChange={setStatus} />

      <input
        ref={inputRef}
        className="input"
        style={{
          flex: 1,
          background: "transparent",
          border: "none",
          height: "28px",
          fontSize: "var(--text-sm)",
          padding: "0",
        }}
        placeholder="Issue title…"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleSubmit();
          if (e.key === "Escape") onCancel();
        }}
      />

      <button
        type="button"
        className="btn btn-primary btn-sm"
        onClick={handleSubmit}
        disabled={!title.trim()}
      >
        Create
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-icon btn-sm"
        onClick={onCancel}
      >
        <X size={13} />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Filter bar
// ---------------------------------------------------------------------------

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedStatuses: IssueStatus[];
  onStatusToggle: (s: IssueStatus) => void;
  selectedPriorities: IssuePriority[];
  onPriorityToggle: (p: IssuePriority) => void;
  onReset: () => void;
}

function FilterBar({
  searchQuery,
  onSearchChange,
  selectedStatuses,
  onStatusToggle,
  selectedPriorities,
  onPriorityToggle,
  onReset,
}: FilterBarProps) {
  const hasFilters =
    searchQuery || selectedStatuses.length > 0 || selectedPriorities.length > 0;

  const [showFilters, setShowFilters] = useState(false);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "8px 16px",
        borderBottom: "1px solid var(--color-border)",
        flexShrink: 0,
      }}
    >
      {/* Search */}
      <div style={{ flex: 1, position: "relative" }}>
        <input
          className="input input-search"
          style={{ height: "28px", paddingLeft: "28px" }}
          placeholder="Filter issues…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <span
          style={{
            position: "absolute",
            left: "8px",
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--color-text-tertiary)",
            pointerEvents: "none",
          }}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </span>
      </div>

      {/* Filter toggle */}
      <button
        type="button"
        className={`btn btn-ghost btn-sm ${hasFilters ? "" : ""}`}
        onClick={() => setShowFilters((v) => !v)}
        style={{
          color: hasFilters
            ? "var(--color-accent)"
            : "var(--color-text-secondary)",
          gap: "4px",
        }}
      >
        <Filter size={13} />
        Filter
        {hasFilters && (
          <span
            style={{
              background: "var(--color-accent)",
              color: "#fff",
              borderRadius: "var(--radius-full)",
              fontSize: "9px",
              fontWeight: 700,
              padding: "0 4px",
              lineHeight: "14px",
              minWidth: "14px",
              textAlign: "center",
            }}
          >
            {selectedStatuses.length + selectedPriorities.length}
          </span>
        )}
      </button>

      {/* Clear filters */}
      {hasFilters && (
        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={onReset}
          title="Clear filters"
        >
          <X size={13} />
        </button>
      )}

      {/* Filter panel */}
      {showFilters && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            right: 0,
            background: "var(--color-bg-elevated)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-lg)",
            boxShadow: "var(--shadow-lg)",
            padding: "12px",
            zIndex: "var(--z-dropdown)" as any,
            minWidth: "280px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          {/* Status filter */}
          <div>
            <div
              style={{
                fontSize: "var(--text-xs)",
                fontWeight: "var(--font-semibold)",
                color: "var(--color-text-tertiary)",
                textTransform: "uppercase",
                letterSpacing: "var(--tracking-wider)",
                marginBottom: "6px",
              }}
            >
              Status
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
              {STATUS_ORDER.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="badge"
                  onClick={() => onStatusToggle(s)}
                  style={{
                    cursor: "pointer",
                    background: selectedStatuses.includes(s)
                      ? "var(--color-accent-subtle)"
                      : "var(--color-bg-overlay)",
                    color: selectedStatuses.includes(s)
                      ? "var(--color-accent)"
                      : STATUS_CONFIG[s].color,
                    border: `1px solid ${
                      selectedStatuses.includes(s)
                        ? "var(--color-accent)"
                        : "var(--color-border)"
                    }`,
                  }}
                >
                  <StatusIcon status={s} size={10} />
                  {STATUS_CONFIG[s].label}
                </button>
              ))}
            </div>
          </div>

          {/* Priority filter */}
          <div>
            <div
              style={{
                fontSize: "var(--text-xs)",
                fontWeight: "var(--font-semibold)",
                color: "var(--color-text-tertiary)",
                textTransform: "uppercase",
                letterSpacing: "var(--tracking-wider)",
                marginBottom: "6px",
              }}
            >
              Priority
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
              {(
                ["urgent", "high", "medium", "low", "none"] as IssuePriority[]
              ).map((p) => (
                <button
                  key={p}
                  type="button"
                  className="badge"
                  onClick={() => onPriorityToggle(p)}
                  style={{
                    cursor: "pointer",
                    background: selectedPriorities.includes(p)
                      ? "var(--color-accent-subtle)"
                      : "var(--color-bg-overlay)",
                    color: selectedPriorities.includes(p)
                      ? "var(--color-accent)"
                      : PRIORITY_CONFIG[p].color,
                    border: `1px solid ${
                      selectedPriorities.includes(p)
                        ? "var(--color-accent)"
                        : "var(--color-border)"
                    }`,
                  }}
                >
                  <PriorityIcon priority={p} size={10} />
                  {PRIORITY_CONFIG[p].label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// IssueList (main export)
// ---------------------------------------------------------------------------

interface IssueListProps {
  projectId?: string;
}

export function IssueList({ projectId }: IssueListProps) {
  const issues = useWorkspaceStore((s) => s.issues);
  const labels = useWorkspaceStore((s) => s.labels);
  const projects = useWorkspaceStore((s) => s.projects);
  const upsertIssue = useWorkspaceStore((s) => s.upsertIssue);
  const setActiveIssue = useWorkspaceStore((s) => s.setActiveIssue);
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const addToast = useWorkspaceStore((s) => s.addToast);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);

  // ---- Local filter state ----
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<IssueStatus[]>([]);
  const [selectedPriorities, setSelectedPriorities] = useState<IssuePriority[]>(
    [],
  );
  const [groupByStatus, setGroupByStatus] = useState(true);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<IssueStatus>>(
    new Set(["done", "cancelled"]),
  );
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [showNewIssue, setShowNewIssue] = useState<IssueStatus | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // ---- Project info ----
  const project = projectId ? projects[projectId] : null;

  // ---- Filtered + sorted issues ----
  const filteredIssues = useMemo(() => {
    let result = Object.values(issues).filter((i) => !i.deletedAt);

    if (projectId) {
      result = result.filter((i) => i.projectId === projectId);
    }

    if (selectedStatuses.length > 0) {
      result = result.filter((i) => selectedStatuses.includes(i.status));
    }
    if (selectedPriorities.length > 0) {
      result = result.filter((i) => selectedPriorities.includes(i.priority));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.identifier.toLowerCase().includes(q),
      );
    }

    return result.sort((a, b) => {
      // Sort by status order first, then sort order
      const statusDiff =
        STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
      if (statusDiff !== 0) return statusDiff;
      return a.sortOrder - b.sortOrder;
    });
  }, [issues, projectId, selectedStatuses, selectedPriorities, searchQuery]);

  // ---- Grouped issues ----
  const groupedIssues = useMemo(() => {
    if (!groupByStatus) return null;

    const groups = new Map<IssueStatus, Issue[]>();
    for (const status of STATUS_ORDER) {
      groups.set(status, []);
    }
    for (const issue of filteredIssues) {
      groups.get(issue.status)?.push(issue);
    }
    return groups;
  }, [filteredIssues, groupByStatus]);

  // Flat list for keyboard nav
  const flatList = useMemo(() => {
    if (!groupByStatus) return filteredIssues;
    const result: Issue[] = [];
    for (const status of STATUS_ORDER) {
      if (collapsedGroups.has(status)) continue;
      const group = groupedIssues?.get(status) ?? [];
      result.push(...group);
    }
    return result;
  }, [filteredIssues, groupByStatus, groupedIssues, collapsedGroups]);

  // ---- Keyboard navigation ----
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle if the list or a child has focus
      if (!listRef.current?.matches(":focus-within")) return;

      switch (e.key) {
        case "j":
        case "ArrowDown": {
          e.preventDefault();
          setFocusedIndex((i) => Math.min(i + 1, flatList.length - 1));
          break;
        }
        case "k":
        case "ArrowUp": {
          e.preventDefault();
          setFocusedIndex((i) => Math.max(i - 1, 0));
          break;
        }
        case "Enter": {
          e.preventDefault();
          const issue = flatList[focusedIndex];
          if (issue) {
            handleOpenIssue(issue);
          }
          break;
        }
        case "c": {
          // Create new issue
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            setShowNewIssue("todo");
          }
          break;
        }
        case "e": {
          // Toggle done
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            const issue = flatList[focusedIndex];
            if (issue) {
              handleStatusChange(
                issue.id,
                issue.status === "done" ? "todo" : "done",
              );
            }
          }
          break;
        }
        case "x": {
          // Cancel issue
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            const issue = flatList[focusedIndex];
            if (issue) {
              handleStatusChange(issue.id, "cancelled");
            }
          }
          break;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [flatList, focusedIndex]);

  // ---- Handlers ----

  const handleOpenIssue = useCallback(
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
      } catch (err) {
        addToast({ type: "error", title: "Failed to update status" });
      }
    },
    [issues, upsertIssue, addToast],
  );

  const handlePriorityChange = useCallback(
    async (id: string, priority: IssuePriority) => {
      const issue = issues[id];
      if (!issue) return;

      const updated: Issue = {
        ...issue,
        priority,
        updatedAt: Date.now(),
      };

      upsertIssue(updated);
      try {
        await issueDb.save(updated);
      } catch (err) {
        addToast({ type: "error", title: "Failed to update priority" });
      }
    },
    [issues, upsertIssue, addToast],
  );

  const handleNewIssue = useCallback(
    async (title: string, status: IssueStatus) => {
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
        sortOrder: flatList.length,
        metadata: {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      };

      upsertIssue(newIssue);
      try {
        await issueDb.save(newIssue);
        addToast({ type: "success", title: `Created ${identifier}` });
      } catch (err) {
        addToast({ type: "error", title: "Failed to create issue" });
      }
      setShowNewIssue(null);
    },
    [
      activeWorkspaceId,
      projectId,
      project,
      flatList.length,
      upsertIssue,
      addToast,
    ],
  );

  const toggleGroupCollapse = (status: IssueStatus) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(status)) {
        next.delete(status);
      } else {
        next.add(status);
      }
      return next;
    });
  };

  // ---- Render ----

  const totalOpen = filteredIssues.filter(
    (i) => i.status !== "done" && i.status !== "cancelled",
  ).length;

  return (
    <div
      ref={listRef}
      className="issue-list"
      tabIndex={-1}
      style={{ outline: "none" }}
    >
      {/* Header */}
      <div className="issue-list-header">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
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
                {project.name}
              </>
            ) : (
              "All Issues"
            )}
          </h2>
          <span
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
              background: "var(--color-bg-overlay)",
              borderRadius: "var(--radius-full)",
              padding: "2px 8px",
            }}
          >
            {totalOpen} open
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setGroupByStatus((v) => !v)}
            style={{
              color: groupByStatus
                ? "var(--color-accent)"
                : "var(--color-text-secondary)",
              gap: "4px",
            }}
          >
            Group by status
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowNewIssue("todo")}
            style={{ gap: "4px" }}
          >
            <Plus size={13} />
            New issue
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div style={{ position: "relative" }}>
        <FilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedStatuses={selectedStatuses}
          onStatusToggle={(s) =>
            setSelectedStatuses((prev) =>
              prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
            )
          }
          selectedPriorities={selectedPriorities}
          onPriorityToggle={(p) =>
            setSelectedPriorities((prev) =>
              prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p],
            )
          }
          onReset={() => {
            setSearchQuery("");
            setSelectedStatuses([]);
            setSelectedPriorities([]);
          }}
        />
      </div>

      {/* Keyboard hints */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          padding: "4px 16px",
          fontSize: "var(--text-xs)",
          color: "var(--color-text-tertiary)",
          borderBottom: "1px solid var(--color-border-subtle)",
          flexShrink: 0,
        }}
      >
        {[
          { keys: ["J", "K"], desc: "navigate" },
          { keys: ["↵"], desc: "open" },
          { keys: ["E"], desc: "done" },
          { keys: ["X"], desc: "cancel" },
          { keys: ["C"], desc: "create" },
        ].map(({ keys, desc }) => (
          <span
            key={desc}
            style={{ display: "flex", alignItems: "center", gap: "4px" }}
          >
            {keys.map((k) => (
              <kbd key={k}>{k}</kbd>
            ))}
            <span>{desc}</span>
          </span>
        ))}
      </div>

      {/* Issue list body */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {filteredIssues.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>🎯</div>
            <h3 className="empty-state-title">No issues found</h3>
            <p className="empty-state-description">
              {searchQuery ||
              selectedStatuses.length ||
              selectedPriorities.length
                ? "Try adjusting your filters"
                : "Create your first issue with the button above or press C"}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowNewIssue("todo")}
            >
              <Plus size={14} />
              New issue
            </button>
          </div>
        ) : groupByStatus && groupedIssues ? (
          // Grouped view
          <>
            {STATUS_ORDER.map((status) => {
              const group = groupedIssues.get(status) ?? [];
              if (
                group.length === 0 &&
                !["todo", "in-progress"].includes(status)
              )
                return null;

              const isCollapsed = collapsedGroups.has(status);

              return (
                <div key={status}>
                  <GroupHeader
                    status={status}
                    count={group.length}
                    isExpanded={!isCollapsed}
                    onToggle={() => toggleGroupCollapse(status)}
                  />

                  {!isCollapsed && (
                    <>
                      {group.map((issue) => {
                        const idx = flatList.indexOf(issue);
                        return (
                          <IssueRow
                            key={issue.id}
                            issue={issue}
                            labels={labels}
                            isFocused={focusedIndex === idx}
                            isSelected={false}
                            onFocus={() => setFocusedIndex(idx)}
                            onClick={() => handleOpenIssue(issue)}
                            onStatusChange={handleStatusChange}
                            onPriorityChange={handlePriorityChange}
                          />
                        );
                      })}

                      {/* Inline new issue for this status */}
                      {showNewIssue === status && (
                        <NewIssueInline
                          projectId={projectId}
                          defaultStatus={status}
                          onSubmit={handleNewIssue}
                          onCancel={() => setShowNewIssue(null)}
                        />
                      )}

                      {/* Add issue button at bottom of group */}
                      {showNewIssue !== status && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setShowNewIssue(status)}
                          style={{
                            width: "100%",
                            justifyContent: "flex-start",
                            padding: "4px 16px",
                            gap: "6px",
                            color: "var(--color-text-tertiary)",
                            borderBottom:
                              "1px solid var(--color-border-subtle)",
                            borderRadius: 0,
                          }}
                        >
                          <Plus size={12} />
                          Add issue
                        </button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </>
        ) : (
          // Flat view
          <>
            {showNewIssue && (
              <NewIssueInline
                projectId={projectId}
                defaultStatus={showNewIssue}
                onSubmit={handleNewIssue}
                onCancel={() => setShowNewIssue(null)}
              />
            )}
            {filteredIssues.map((issue, idx) => (
              <IssueRow
                key={issue.id}
                issue={issue}
                labels={labels}
                isFocused={focusedIndex === idx}
                isSelected={false}
                onFocus={() => setFocusedIndex(idx)}
                onClick={() => handleOpenIssue(issue)}
                onStatusChange={handleStatusChange}
                onPriorityChange={handlePriorityChange}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
