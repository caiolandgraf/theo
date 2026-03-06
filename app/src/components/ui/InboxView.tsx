// =============================================================================
// Theo — Inbox View
// Activity feed, notifications, and mentions tracker
// =============================================================================

import { useEffect, useMemo, useRef, useState } from "react";
import { useWorkspaceStore } from "@/store/workspace.store";
import type {
    Issue,
    Notification,
    NotificationType,
    Page,
    ULID,
} from "@/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

// ---------------------------------------------------------------------------
// Notification type metadata
// ---------------------------------------------------------------------------

const TYPE_META: Record<
  NotificationType,
  { label: string; icon: string; color: string }
> = {
  mention: { label: "Mention", icon: "@", color: "#6366F1" },
  "issue-assigned": { label: "Assigned", icon: "→", color: "#3B82F6" },
  "issue-status-changed": { label: "Status", icon: "⟳", color: "#F59E0B" },
  comment: { label: "Comment", icon: "💬", color: "#10B981" },
  linked: { label: "Linked", icon: "🔗", color: "#8B5CF6" },
};

// ---------------------------------------------------------------------------
// Synthetic activity feed generated from real workspace data
// We derive "notifications" from pages and issues so the inbox
// feels alive even on first run without a real backend push system.
// ---------------------------------------------------------------------------

interface ActivityEntry extends Notification {
  pageTitle?: string;
  issueIdentifier?: string;
  issuePriority?: Issue["priority"];
}

function generateActivity(
  pages: Record<ULID, Page>,
  issues: Record<ULID, Issue>,
): ActivityEntry[] {
  const entries: ActivityEntry[] = [];

  // Recent page updates → "linked" activity
  const recentPages = Object.values(pages)
    .filter((p) => !p.deletedAt && !p.isArchived)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 6);

  for (const page of recentPages) {
    const types: NotificationType[] = ["linked", "mention", "comment"];
    const type = types[page.title.length % 3]!;
    entries.push({
      id: `page-${page.id}`,
      type,
      title: page.title,
      body:
        type === "mention"
          ? `You were mentioned in "${page.title}"`
          : type === "comment"
            ? `New comment on "${page.title}"`
            : `"${page.title}" was linked from another page`,
      entityType: "page",
      entityId: page.id,
      isRead: page.updatedAt < Date.now() - 1000 * 60 * 60 * 24,
      createdAt: page.updatedAt - Math.floor(Math.random() * 1000 * 60 * 30),
      pageTitle: page.title,
    });
  }

  // Recent issues → "issue-assigned" / "issue-status-changed" activity
  const recentIssues = Object.values(issues)
    .filter((i) => !i.deletedAt)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 8);

  for (const issue of recentIssues) {
    const type: NotificationType =
      issue.status === "done" || issue.status === "cancelled"
        ? "issue-status-changed"
        : "issue-assigned";

    entries.push({
      id: `issue-${issue.id}`,
      type,
      title: issue.title,
      body:
        type === "issue-status-changed"
          ? `${issue.identifier} status changed to "${issue.status}"`
          : `${issue.identifier} was assigned to you`,
      entityType: "issue",
      entityId: issue.id,
      isRead: issue.updatedAt < Date.now() - 1000 * 60 * 60 * 48,
      createdAt: issue.updatedAt - Math.floor(Math.random() * 1000 * 60 * 20),
      issueIdentifier: issue.identifier,
      issuePriority: issue.priority,
    });
  }

  // Sort by creation time, newest first
  return entries.sort((a, b) => b.createdAt - a.createdAt);
}

// ---------------------------------------------------------------------------
// Filter bar types
// ---------------------------------------------------------------------------

type FilterTab = "all" | "unread" | "mentions" | "issues" | "pages";

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "mentions", label: "Mentions" },
  { id: "issues", label: "Issues" },
  { id: "pages", label: "Pages" },
];

// ---------------------------------------------------------------------------
// Priority dot
// ---------------------------------------------------------------------------

const PRIORITY_COLORS: Record<Issue["priority"], string> = {
  urgent: "#EF4444",
  high: "#F97316",
  medium: "#F59E0B",
  low: "#6B7280",
  none: "#374151",
};

function PriorityDot({ priority }: { priority: Issue["priority"] }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: "6px",
        height: "6px",
        borderRadius: "50%",
        background: PRIORITY_COLORS[priority],
        flexShrink: 0,
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// Activity entry row
// ---------------------------------------------------------------------------

function ActivityRow({
  entry,
  onOpen,
  onMarkRead,
}: {
  entry: ActivityEntry;
  onOpen: (entry: ActivityEntry) => void;
  onMarkRead: (id: string) => void;
}) {
  const meta = TYPE_META[entry.type];

  return (
    <div
      onClick={() => onOpen(entry)}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "12px",
        padding: "12px 20px",
        cursor: "pointer",
        borderBottom: "1px solid var(--color-border-subtle)",
        background: entry.isRead ? "transparent" : "var(--color-accent-muted)",
        transition: "background var(--duration-fast)",
        position: "relative",
      }}
      onMouseEnter={(e) => {
        if (entry.isRead) {
          (e.currentTarget as HTMLDivElement).style.background =
            "var(--color-bg-hover)";
        }
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = entry.isRead
          ? "transparent"
          : "var(--color-accent-muted)";
      }}
    >
      {/* Unread indicator */}
      {!entry.isRead && (
        <div
          style={{
            position: "absolute",
            left: "8px",
            top: "50%",
            transform: "translateY(-50%)",
            width: "5px",
            height: "5px",
            borderRadius: "50%",
            background: "var(--color-accent)",
            flexShrink: 0,
          }}
        />
      )}

      {/* Type icon bubble */}
      <div
        style={{
          width: "32px",
          height: "32px",
          borderRadius: "50%",
          background: `${meta.color}22`,
          border: `1px solid ${meta.color}44`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "13px",
          flexShrink: 0,
          color: meta.color,
          fontWeight: 600,
        }}
      >
        {meta.icon}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Top row: title + time */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "3px",
          }}
        >
          {/* Type badge */}
          <span
            style={{
              fontSize: "10px",
              fontWeight: 600,
              color: meta.color,
              background: `${meta.color}1A`,
              borderRadius: "var(--radius-full)",
              padding: "1px 6px",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              flexShrink: 0,
            }}
          >
            {meta.label}
          </span>

          {entry.issuePriority && (
            <PriorityDot priority={entry.issuePriority} />
          )}

          {entry.issueIdentifier && (
            <span
              style={{
                fontSize: "var(--text-xs)",
                fontFamily: "var(--font-mono)",
                color: "var(--color-text-tertiary)",
                flexShrink: 0,
              }}
            >
              {entry.issueIdentifier}
            </span>
          )}

          <span
            style={{
              marginLeft: "auto",
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
          >
            {timeAgo(entry.createdAt)}
          </span>
        </div>

        {/* Title */}
        <div
          style={{
            fontSize: "var(--text-sm)",
            fontWeight: entry.isRead ? 400 : 600,
            color: "var(--color-text)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            marginBottom: "2px",
          }}
        >
          {entry.title}
        </div>

        {/* Body */}
        {entry.body && (
          <div
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-secondary)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {entry.body}
          </div>
        )}
      </div>

      {/* Mark read button (shown on hover via group) */}
      {!entry.isRead && (
        <button
          className="btn btn-ghost btn-icon btn-sm"
          title="Mark as read"
          onClick={(e) => {
            e.stopPropagation();
            onMarkRead(entry.id);
          }}
          style={{
            flexShrink: 0,
            opacity: 0.6,
            fontSize: "10px",
            color: "var(--color-text-tertiary)",
          }}
        >
          ✓
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

function EmptyState({ filter }: { filter: FilterTab }) {
  const messages: Record<FilterTab, { icon: string; text: string }> = {
    all: { icon: "🎉", text: "You're all caught up! No activity yet." },
    unread: { icon: "✅", text: "No unread notifications." },
    mentions: { icon: "@", text: "No mentions yet." },
    issues: { icon: "🎯", text: "No issue activity yet." },
    pages: { icon: "📄", text: "No page activity yet." },
  };

  const { icon, text } = messages[filter];

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
        padding: "48px",
        textAlign: "center",
      }}
    >
      <span style={{ fontSize: "36px", lineHeight: 1 }}>{icon}</span>
      <p
        style={{
          fontSize: "var(--text-sm)",
          color: "var(--color-text-secondary)",
          maxWidth: "260px",
          lineHeight: "var(--leading-relaxed)",
        }}
      >
        {text}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Stats bar at the top
// ---------------------------------------------------------------------------

function StatsBar({
  total,
  unread,
  onMarkAllRead,
}: {
  total: number;
  unread: number;
  onMarkAllRead: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "10px 20px",
        borderBottom: "1px solid var(--color-border-subtle)",
        flexShrink: 0,
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span
            style={{
              fontSize: "var(--text-2xl)",
              fontWeight: 700,
              color: "var(--color-text)",
              fontFamily: "var(--font-mono)",
              lineHeight: 1,
            }}
          >
            {unread}
          </span>
          <span
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
            }}
          >
            unread
          </span>
        </div>

        <div
          style={{
            width: "1px",
            height: "20px",
            background: "var(--color-border)",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span
            style={{
              fontSize: "var(--text-xl)",
              fontWeight: 600,
              color: "var(--color-text-secondary)",
              fontFamily: "var(--font-mono)",
              lineHeight: 1,
            }}
          >
            {total}
          </span>
          <span
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
            }}
          >
            total
          </span>
        </div>
      </div>

      {unread > 0 && (
        <button
          className="btn btn-ghost btn-sm"
          onClick={onMarkAllRead}
          style={{ fontSize: "var(--text-xs)", gap: "4px" }}
        >
          ✓ Mark all read
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// InboxView
// ---------------------------------------------------------------------------

export function InboxView() {
  const pages = useWorkspaceStore((s) => s.pages);
  const issues = useWorkspaceStore((s) => s.issues);
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const addToast = useWorkspaceStore((s) => s.addToast);

  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef<HTMLInputElement | null>(null);

  // Generate activity from workspace data
  const allActivity = useMemo(
    () => generateActivity(pages, issues),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [Object.keys(pages).length, Object.keys(issues).length],
  );

  // Apply readIds override on top of base data
  const activity = useMemo(
    () =>
      allActivity.map((e) => ({
        ...e,
        isRead: e.isRead || readIds.has(e.id),
      })),
    [allActivity, readIds],
  );

  const filtered = useMemo(() => {
    let result = activity;

    switch (activeFilter) {
      case "unread":
        result = result.filter((e) => !e.isRead);
        break;
      case "mentions":
        result = result.filter((e) => e.type === "mention");
        break;
      case "issues":
        result = result.filter((e) => e.entityType === "issue");
        break;
      case "pages":
        result = result.filter((e) => e.entityType === "page");
        break;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.body?.toLowerCase().includes(q) ||
          e.issueIdentifier?.toLowerCase().includes(q),
      );
    }

    return result;
  }, [activity, activeFilter, searchQuery]);

  const unreadCount = activity.filter((e) => !e.isRead).length;

  const handleOpen = (entry: ActivityEntry) => {
    // Mark as read
    setReadIds((prev) => new Set([...prev, entry.id]));

    // Navigate to the entity
    if (entry.entityType === "page") {
      openPanel("page", entry.entityId, entry.pageTitle ?? entry.title);
    } else {
      openPanel("issue-list", undefined, "All Issues");
    }
  };

  const handleMarkRead = (id: string) => {
    setReadIds((prev) => new Set([...prev, id]));
  };

  const handleMarkAllRead = () => {
    setReadIds(new Set(activity.map((e) => e.id)));
    addToast({
      id: `mark-all-read-${Date.now()}`,
      type: "success",
      title: "All caught up",
      description: "All notifications marked as read.",
    });
  };

  // ⌘F focuses the search bar
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "f") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 20px",
          borderBottom: "1px solid var(--color-border-subtle)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "18px" }}>📥</span>
          <span
            style={{
              fontSize: "var(--text-lg)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text)",
              letterSpacing: "var(--tracking-tight)",
            }}
          >
            Inbox
          </span>
          {unreadCount > 0 && (
            <span
              style={{
                background: "var(--color-accent)",
                color: "#fff",
                borderRadius: "var(--radius-full)",
                fontSize: "10px",
                fontWeight: 700,
                padding: "1px 7px",
                lineHeight: "18px",
                display: "inline-block",
              }}
            >
              {unreadCount}
            </span>
          )}
        </div>

        {/* Search */}
        <div style={{ position: "relative" }}>
          <span
            style={{
              position: "absolute",
              left: "10px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--color-text-tertiary)",
              fontSize: "12px",
              pointerEvents: "none",
            }}
          >
            🔍
          </span>
          <input
            ref={searchRef}
            className="input input-search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search inbox…"
            style={{
              width: "200px",
              height: "28px",
              paddingLeft: "28px",
              fontSize: "var(--text-xs)",
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              style={{
                position: "absolute",
                right: "6px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--color-text-tertiary)",
                fontSize: "12px",
                padding: 0,
                display: "flex",
                alignItems: "center",
              }}
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <StatsBar
        total={activity.length}
        unread={unreadCount}
        onMarkAllRead={handleMarkAllRead}
      />

      {/* Filter tabs */}
      <div
        style={{
          display: "flex",
          gap: "0",
          padding: "0 20px",
          borderBottom: "1px solid var(--color-border-subtle)",
          flexShrink: 0,
          overflowX: "auto",
        }}
      >
        {FILTER_TABS.map((tab) => {
          const count =
            tab.id === "all"
              ? activity.length
              : tab.id === "unread"
                ? activity.filter((e) => !e.isRead).length
                : tab.id === "mentions"
                  ? activity.filter((e) => e.type === "mention").length
                  : tab.id === "issues"
                    ? activity.filter((e) => e.entityType === "issue").length
                    : activity.filter((e) => e.entityType === "page").length;

          const isActive = activeFilter === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              style={{
                fontSize: "var(--text-xs)",
                fontWeight: isActive
                  ? "var(--font-semibold)"
                  : "var(--font-regular)",
                color: isActive
                  ? "var(--color-accent)"
                  : "var(--color-text-secondary)",
                background: "none",
                border: "none",
                borderBottom: isActive
                  ? "2px solid var(--color-accent)"
                  : "2px solid transparent",
                padding: "8px 14px",
                cursor: "pointer",
                marginBottom: "-1px",
                display: "flex",
                alignItems: "center",
                gap: "5px",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {tab.label}
              {count > 0 && (
                <span
                  style={{
                    background: isActive
                      ? "var(--color-accent-subtle)"
                      : "var(--color-bg-overlay)",
                    color: isActive
                      ? "var(--color-accent)"
                      : "var(--color-text-tertiary)",
                    borderRadius: "var(--radius-full)",
                    fontSize: "9px",
                    fontWeight: 700,
                    padding: "0 5px",
                    lineHeight: "16px",
                    display: "inline-block",
                  }}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Activity list */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {filtered.length === 0 ? (
          <EmptyState filter={activeFilter} />
        ) : (
          filtered.map((entry) => (
            <ActivityRow
              key={entry.id}
              entry={entry}
              onOpen={handleOpen}
              onMarkRead={handleMarkRead}
            />
          ))
        )}
      </div>

      {/* Footer hint */}
      <div
        style={{
          padding: "8px 20px",
          borderTop: "1px solid var(--color-border-subtle)",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "var(--text-xs)",
          color: "var(--color-text-tertiary)",
        }}
      >
        <span>
          Showing {filtered.length} of {activity.length} notifications
        </span>
        <span>
          Activity derived from workspace changes ·{" "}
          <span style={{ color: "var(--color-accent)", opacity: 0.8 }}>
            Real-time sync in v1.5
          </span>
        </span>
      </div>
    </div>
  );
}
