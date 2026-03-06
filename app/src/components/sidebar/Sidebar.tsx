// =============================================================================
// Theo — Sidebar Component
// Page tree, projects, quick navigation, favorites, workspace header
// New: drag-and-drop page reordering + "Move to" context menu actions
// =============================================================================

import {
    BookOpen,
    Box,
    Calendar,
    ChevronDown,
    ChevronRight,
    Code2,
    FileCode,
    FileText,
    GitBranch,
    GripVertical,
    Hash,
    Home,
    Inbox,
    Kanban,
    Layers,
    LayoutDashboard,
    Lightbulb,
    ListTodo,
    MoreHorizontal,
    Pencil,
    Plus,
    Settings,
    Star,
    StarOff,
    Workflow,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
    createPage,
    deletePage,
    movePage,
    toggleFavorite,
} from "@/lib/page-actions";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Page, PageTreeNode, Project } from "@/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PAGE_TYPE_ICONS: Record<string, React.ReactNode> = {
  note: <FileText size={14} />,
  adr: <GitBranch size={14} />,
  rfc: <Lightbulb size={14} />,
  runbook: <BookOpen size={14} />,
  "api-doc": <Code2 size={14} />,
  "db-schema": <Layers size={14} />,
  "system-design": <Workflow size={14} />,
  meeting: <Hash size={14} />,
  "snippet-page": <FileCode size={14} />,
};

const PAGE_TYPE_LABELS: Record<string, string> = {
  note: "",
  adr: "ADR",
  rfc: "RFC",
  runbook: "RB",
  "api-doc": "API",
  "db-schema": "DB",
  "system-design": "SD",
  meeting: "MTG",
};

const STATUS_COLORS: Record<string, string> = {
  planning: "var(--color-text-tertiary)",
  active: "var(--color-success)",
  paused: "var(--color-warning)",
  completed: "var(--color-info)",
  archived: "var(--color-text-disabled)",
};

// ---------------------------------------------------------------------------
// SidebarNavItem
// ---------------------------------------------------------------------------

interface SidebarNavItemProps {
  icon: React.ReactNode;
  label: string;
  isActive?: boolean;
  onClick: () => void;
  badge?: number | string;
  indent?: number;
}

function SidebarNavItem({
  icon,
  label,
  isActive,
  onClick,
  badge,
  indent = 0,
}: SidebarNavItemProps) {
  return (
    <div
      className={`sidebar-item ${isActive ? "active" : ""}`}
      style={{ paddingLeft: `${12 + indent * 16}px` }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
    >
      <span className="sidebar-item-icon">{icon}</span>
      <span className="sidebar-item-label">{label}</span>
      {badge !== undefined && (
        <span
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-text-tertiary)",
            background: "var(--color-bg-overlay)",
            borderRadius: "var(--radius-full)",
            padding: "1px 5px",
            flexShrink: 0,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {badge}
        </span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pointer-event drag manager
//
// HTML5 drag-and-drop is unreliable in Tauri's WKWebView on macOS — dragstart
// often never fires and drop targets never receive events.  We implement drag
// entirely with pointer events so it works identically in the browser and
// inside the Tauri app.
//
// Architecture
// ────────────
//  • One module-level singleton tracks the in-progress drag.
//  • Each PageTreeItem registers itself as a potential drop target by storing
//    a ref + callback in `_dropTargets`.
//  • On pointerdown (with a small move threshold) we activate the drag.
//  • On pointermove we hit-test all registered targets and update the hovered
//    one's drop-zone indicator.
//  • On pointerup we commit the drop on the currently-hovered target.
// ---------------------------------------------------------------------------

type DropZone = "before" | "inside" | "after";

interface DropTarget {
  pageId: string;
  parentId: string | null;
  el: HTMLDivElement;
  setDropZone: (z: DropZone | null) => void;
  onDrop: (dragId: string, zone: DropZone) => void;
}

interface DragState {
  pageId: string;
  setIsDragging: (v: boolean) => void;
  startX: number;
  startY: number;
  active: boolean;
}

let _drag: DragState | null = null;
const _dropTargets = new Map<string, DropTarget>();
let _hoveredTargetId: string | null = null;

/** Last drop-zone computed during the current drag, so pointerup can commit it. */
let _lastZone: DropZone | null = null;

/** Called by each target's wrapped setDropZone so _onPointerUp can read the zone. */
function _recordZone(zone: DropZone | null) {
  _lastZone = zone;
}

function _onPointerMove(e: PointerEvent) {
  if (!_drag) return;

  // Activate only after a 4 px movement threshold so normal clicks aren't lost
  if (!_drag.active) {
    const dx = e.clientX - _drag.startX;
    const dy = e.clientY - _drag.startY;
    if (Math.hypot(dx, dy) < 4) return;
    _drag.active = true;
    _drag.setIsDragging(true);
    document.body.classList.add("is-dragging-page");
  }

  // Hit-test all registered drop targets to find the one under the pointer
  let bestId: string | null = null;
  for (const [id, target] of _dropTargets) {
    if (id === _drag.pageId) continue;
    // Guard: never allow dropping a parent onto its own descendant
    const pages = useWorkspaceStore.getState().pages;
    if (isAncestor(pages, id, _drag.pageId)) continue;

    const rect = target.el.getBoundingClientRect();
    if (
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom
    ) {
      bestId = id;
      break;
    }
  }

  // Clear the previous target's highlight if the pointer moved to a new target
  if (bestId !== _hoveredTargetId) {
    if (_hoveredTargetId) {
      _dropTargets.get(_hoveredTargetId)?.setDropZone(null);
    }
    _hoveredTargetId = bestId;
  }

  // Show the zone indicator on the current target
  if (bestId) {
    const target = _dropTargets.get(bestId)!;
    const rect = target.el.getBoundingClientRect();
    const rel = (e.clientY - rect.top) / rect.height;
    const zone: DropZone =
      rel < 0.28 ? "before" : rel > 0.72 ? "after" : "inside";
    target.setDropZone(zone); // also calls _recordZone via the wrapper
  }
}

/** Commit or cancel the current drag on pointer release. */
function _onPointerUp() {
  if (!_drag) return;

  if (_drag.active && _hoveredTargetId && _lastZone) {
    const target = _dropTargets.get(_hoveredTargetId);
    if (target) {
      // Deliver the drop — zone was recorded during the last pointermove
      target.onDrop(_drag.pageId, _lastZone);
    }
  }

  // Clean up all visual state and global listeners
  if (_hoveredTargetId) {
    _dropTargets.get(_hoveredTargetId)?.setDropZone(null);
  }
  const wasDragging = _drag.active;
  _drag.setIsDragging(false);
  document.body.classList.remove("is-dragging-page");
  _drag = null;
  _hoveredTargetId = null;
  _lastZone = null;

  if (wasDragging) {
    // Suppress the spurious synthetic `click` that browsers fire after
    // pointerup when pointer capture was active during a real drag.
    window.addEventListener(
      "click",
      (e) => {
        e.stopPropagation();
        e.preventDefault();
      },
      { capture: true, once: true },
    );
  }

  window.removeEventListener("pointermove", _onPointerMove);
  window.removeEventListener("pointerup", _onPointerUp);
  window.removeEventListener("pointercancel", _onPointerUp);
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

/** Returns true if `ancestorId` is an ancestor of `pageId` in the store. */
function isAncestor(
  pages: Record<string, { parentId: string | null }>,
  pageId: string,
  ancestorId: string,
): boolean {
  let cur: string | null = pageId;
  const visited = new Set<string>();
  while (cur) {
    if (visited.has(cur)) break; // cycle guard
    visited.add(cur);
    if (cur === ancestorId) return true;
    cur = pages[cur]?.parentId ?? null;
  }
  return false;
}

// ---------------------------------------------------------------------------
// PageTreeItem — drag-and-drop reordering + nest-as-child
// ---------------------------------------------------------------------------

interface PageTreeItemProps {
  node: PageTreeNode;
  depth: number;
}

function PageTreeItem({ node, depth }: PageTreeItemProps) {
  const { page, children } = node;

  const activePageId = useWorkspaceStore((s) => s.activePageId);
  const expandedPageIds = useWorkspaceStore((s) => s.expandedPageIds);
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const togglePageExpanded = useWorkspaceStore((s) => s.togglePageExpanded);
  const addToast = useWorkspaceStore((s) => s.addToast);
  const pages = useWorkspaceStore(useShallow((s) => s.pages));

  const isActive = activePageId === page.id;
  const isExpanded = expandedPageIds.has(page.id);
  const hasChildren = children.length > 0;
  const paddingLeft = 12 + depth * 16;

  const [dropZone, setDropZone] = useState<DropZone | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);

  // ── Register / unregister as a drop target ────────────────────────────────
  // We keep a stable callback ref so the drop-target entry is never stale.
  const onDropRef = useRef<(dragId: string, zone: DropZone) => void>(() => {});

  useEffect(() => {
    onDropRef.current = async (dragId: string, zone: DropZone) => {
      if (!dragId || dragId === page.id) return;
      if (isAncestor(useWorkspaceStore.getState().pages, page.id, dragId))
        return;
      setDropZone(null);
      try {
        if (zone === "inside") {
          await movePage(dragId, { parentId: page.id });
          useWorkspaceStore.getState().setPageExpanded(page.id, true);
        } else if (zone === "before") {
          await movePage(dragId, {
            parentId: page.parentId,
            beforeId: page.id,
          });
        } else {
          await movePage(dragId, {
            parentId: page.parentId,
            afterId: page.id,
          });
        }
      } catch (err) {
        console.error("[Sidebar] drop move failed:", err);
        addToast({ type: "error", title: "Failed to move page" });
      }
    };
  });

  // Wrap setDropZone so _recordZone is updated at the same time
  const setDropZoneAndRecord = useCallback((z: DropZone | null) => {
    _recordZone(z);
    setDropZone(z);
  }, []);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    _dropTargets.set(page.id, {
      pageId: page.id,
      parentId: page.parentId,
      el,
      setDropZone: setDropZoneAndRecord,
      onDrop: (dragId, zone) => onDropRef.current(dragId, zone),
    });
    return () => {
      _dropTargets.delete(page.id);
    };
  }, [page.id, page.parentId, setDropZoneAndRecord]);

  // ── Navigation ────────────────────────────────────────────────────────────
  const handleClick = useCallback(() => {
    openPanel("page", page.id, page.title);
    useWorkspaceStore.getState().setActivePage(page.id);
  }, [page.id, page.title, openPanel]);

  const handleToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      togglePageExpanded(page.id);
    },
    [page.id, togglePageExpanded],
  );

  // ── Pointer drag source ───────────────────────────────────────────────────
  // We use pointer events instead of HTML5 drag-and-drop so this works
  // reliably inside Tauri's WKWebView (where dragstart often never fires).
  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      // Only respond to primary button (left click / touch)
      if (e.button !== 0) return;
      // Don't initiate drag from the expand toggle or the actions button.
      // The grip handle (data-drag-handle) is explicitly allowed — everything
      // else on the row is also allowed except the two named exceptions.
      const target = e.target as HTMLElement;
      if (
        target.closest(".sidebar-item-actions") ||
        target.closest("[data-no-drag]")
      )
        return;

      // Cancel any previously captured drag (e.g. rapid successive drags)
      if (_drag) {
        _drag.setIsDragging(false);
        if (_hoveredTargetId) {
          _dropTargets.get(_hoveredTargetId)?.setDropZone(null);
        }
        _drag = null;
        _hoveredTargetId = null;
        _lastZone = null;
        window.removeEventListener("pointermove", _onPointerMove);
        window.removeEventListener("pointerup", _onPointerUp);
        window.removeEventListener("pointercancel", _onPointerUp);
      }

      e.currentTarget.setPointerCapture(e.pointerId);

      _drag = {
        pageId: page.id,
        setIsDragging,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
      };

      window.addEventListener("pointermove", _onPointerMove);
      window.addEventListener("pointerup", _onPointerUp);
      window.addEventListener("pointercancel", _onPointerUp);
    },
    [page.id],
  );

  // ── Context menu ──────────────────────────────────────────────────────────
  const handleMoreClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // Siblings at the same level (sorted by position)
      const allPages = Object.values(pages)
        .filter(
          (p) =>
            p.workspaceId === page.workspaceId &&
            p.parentId === page.parentId &&
            !p.deletedAt,
        )
        .sort((a, b) => a.position - b.position);

      const selfIdx = allPages.findIndex((p) => p.id === page.id);
      const canMoveUp = selfIdx > 0;
      const canMoveDown = selfIdx < allPages.length - 1;
      const canMoveOut = page.parentId !== null;

      // Root pages available as "Move into" targets (exclude self + own descendants)
      const rootPages = Object.values(pages)
        .filter(
          (p) =>
            p.workspaceId === page.workspaceId &&
            p.parentId === null &&
            p.id !== page.id &&
            !p.deletedAt &&
            !isAncestor(pages, p.id, page.id),
        )
        .slice(0, 8);

      useWorkspaceStore.getState().showContextMenu({
        x: e.clientX,
        y: e.clientY,
        items: [
          // ---- Create ----
          {
            id: "new-subpage",
            label: "New subpage",
            icon: "Plus",
            action: async () => {
              try {
                const subpage = await createPage({
                  type: "note",
                  title: "Untitled",
                  parentId: page.id,
                });
                useWorkspaceStore.getState().setPageExpanded(page.id, true);
                openPanel("page", subpage.id, subpage.title);
                useWorkspaceStore.getState().setActivePage(subpage.id);
              } catch (err) {
                console.error("[Sidebar] Create subpage failed:", err);
                addToast({ type: "error", title: "Failed to create subpage" });
              }
            },
          },

          // ---- Reorder ----
          { id: "sep-reorder", label: "", separator: true },
          {
            id: "move-up",
            label: "Move up",
            icon: "ArrowUp",
            disabled: !canMoveUp,
            action: async () => {
              if (!canMoveUp) return;
              try {
                const prev = allPages[selfIdx - 1]!;
                await movePage(page.id, {
                  parentId: page.parentId,
                  beforeId: prev.id,
                });
              } catch {
                addToast({ type: "error", title: "Failed to move page up" });
              }
            },
          },
          {
            id: "move-down",
            label: "Move down",
            icon: "ArrowDown",
            disabled: !canMoveDown,
            action: async () => {
              if (!canMoveDown) return;
              try {
                const next = allPages[selfIdx + 1]!;
                await movePage(page.id, {
                  parentId: page.parentId,
                  afterId: next.id,
                });
              } catch {
                addToast({ type: "error", title: "Failed to move page down" });
              }
            },
          },
          ...(canMoveOut
            ? [
                {
                  id: "move-out",
                  label: "Move out (unindent)",
                  icon: "CornerLeftUp",
                  action: async () => {
                    try {
                      const parent = page.parentId
                        ? pages[page.parentId]
                        : null;
                      const grandParentId = parent?.parentId ?? null;
                      // Insert after the current parent in grandparent's list
                      await movePage(page.id, {
                        parentId: grandParentId,
                        afterId: page.parentId ?? undefined,
                      });
                    } catch {
                      addToast({ type: "error", title: "Failed to move page" });
                    }
                  },
                },
              ]
            : []),

          // ---- Move into another page (submenu) ----
          ...(rootPages.length > 0
            ? [
                { id: "sep-move-into", label: "", separator: true },
                {
                  id: "move-to",
                  label: "Move to…",
                  icon: "FolderInput",
                  submenu: rootPages.map((target) => ({
                    id: `move-into-${target.id}`,
                    label: target.emoji
                      ? `${target.emoji}  ${target.title}`
                      : target.title,
                    icon: "FolderOpen",
                    action: async () => {
                      try {
                        await movePage(page.id, { parentId: target.id });
                        useWorkspaceStore
                          .getState()
                          .setPageExpanded(target.id, true);
                      } catch {
                        addToast({
                          type: "error",
                          title: "Failed to move page",
                        });
                      }
                    },
                  })),
                },
              ]
            : []),

          // ---- Metadata ----
          { id: "sep-meta", label: "", separator: true },
          {
            id: "favorite",
            label: page.isFavorite
              ? "Remove from favorites"
              : "Add to favorites",
            icon: page.isFavorite ? "StarOff" : "Star",
            action: async () => {
              try {
                await toggleFavorite(page.id);
                addToast({
                  type: "success",
                  title: page.isFavorite
                    ? `Removed "${page.title}" from favorites`
                    : `Added "${page.title}" to favorites`,
                });
              } catch {
                addToast({
                  type: "error",
                  title: "Failed to update favorites",
                });
              }
            },
          },
          {
            id: "copy-link",
            label: "Copy link",
            icon: "Link",
            action: () => {
              navigator.clipboard.writeText(`devos://page/${page.id}`);
              addToast({ type: "success", title: "Link copied" });
            },
          },

          // ---- Danger ----
          { id: "sep-danger", label: "", separator: true },
          {
            id: "delete",
            label: "Delete",
            icon: "Trash2",
            danger: true,
            action: async () => {
              try {
                const state = useWorkspaceStore.getState();
                if (state.activePageId === page.id) {
                  state.setActivePage(null);
                }
                await deletePage(page.id);
                addToast({ type: "success", title: `"${page.title}" deleted` });
              } catch (err) {
                console.error("[Sidebar] Delete page failed:", err);
                addToast({ type: "error", title: "Failed to delete page" });
              }
            },
          },
        ],
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, pages, openPanel, addToast],
  );

  // ── Render ────────────────────────────────────────────────────────────────
  const typeLabel = PAGE_TYPE_LABELS[page.type];
  const pageIcon = PAGE_TYPE_ICONS[page.type];

  return (
    <div style={{ position: "relative" }}>
      {/* ── "before" drop indicator line ── */}
      {dropZone === "before" && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: `${paddingLeft}px`,
            right: 0,
            height: "2px",
            background: "var(--color-accent)",
            borderRadius: "1px",
            zIndex: 10,
            pointerEvents: "none",
          }}
        />
      )}

      <div
        ref={rowRef}
        className={`sidebar-item ${isActive ? "active" : ""}`}
        style={{
          paddingLeft: `${paddingLeft}px`,
          paddingRight: "4px",
          opacity: isDragging ? 0.35 : 1,
          background:
            dropZone === "inside"
              ? "var(--color-accent)1A"
              : isActive
                ? undefined
                : "transparent",
          outline:
            dropZone === "inside" ? "1px solid var(--color-accent)55" : "none",
          outlineOffset: "-1px",
          cursor: "grab",
          transition: "background 80ms, outline 80ms",
        }}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onContextMenu={handleMoreClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && handleClick()}
        title={page.title}
      >
        {/* Drag handle (visible on hover via CSS) */}
        <span
          className="sidebar-drag-handle"
          data-drag-handle="true"
          style={{
            width: "12px",
            height: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            color: "var(--color-text-disabled)",
            marginRight: "-2px",
            opacity: 0,
            transition: "opacity var(--duration-fast)",
            cursor: "grab",
          }}
          onClick={(e) => {
            // Clicking the grip handle should never navigate — drag only.
            e.stopPropagation();
            e.preventDefault();
          }}
        >
          <GripVertical size={10} />
        </span>

        {/* Expand / collapse toggle */}
        <span
          data-no-drag="true"
          style={{
            width: "16px",
            height: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            color: "var(--color-text-tertiary)",
            marginRight: "-2px",
          }}
          onClick={hasChildren ? handleToggle : undefined}
        >
          {hasChildren ? (
            isExpanded ? (
              <ChevronDown size={12} />
            ) : (
              <ChevronRight size={12} />
            )
          ) : (
            <span style={{ width: 12 }} />
          )}
        </span>

        {/* Emoji / type icon */}
        <span style={{ fontSize: "13px", flexShrink: 0, lineHeight: 1 }}>
          {page.emoji ?? pageIcon}
        </span>

        {/* Title */}
        <span
          className="sidebar-item-label"
          style={{ fontSize: "var(--text-sm)" }}
        >
          {page.title}
        </span>

        {/* Type badge */}
        {typeLabel && (
          <span
            style={{
              fontSize: "9px",
              fontWeight: 600,
              letterSpacing: "0.05em",
              color: "var(--color-text-tertiary)",
              background: "var(--color-bg-overlay)",
              borderRadius: "2px",
              padding: "1px 3px",
              flexShrink: 0,
            }}
          >
            {typeLabel}
          </span>
        )}

        {/* More actions — revealed on hover by CSS */}
        <span
          className="sidebar-item-actions"
          onClick={handleMoreClick}
          style={{ padding: "2px", borderRadius: "var(--radius-sm)" }}
          title="More options"
        >
          <MoreHorizontal size={12} />
        </span>
      </div>

      {/* ── "after" drop indicator line ── */}
      {dropZone === "after" && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: `${paddingLeft}px`,
            right: 0,
            height: "2px",
            background: "var(--color-accent)",
            borderRadius: "1px",
            zIndex: 10,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Children (recursive) */}
      {hasChildren && isExpanded && (
        <div>
          {children.map((child) => (
            <PageTreeItem key={child.page.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Collapsible section group
// ---------------------------------------------------------------------------

interface SidebarSectionProps {
  id: string;
  label: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  actions?: React.ReactNode;
}

function SidebarSectionGroup({
  id: _id,
  label,
  children,
  defaultOpen = true,
  actions,
}: SidebarSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="sidebar-section">
      <div
        className="sidebar-section-header"
        onClick={() => setIsOpen((v) => !v)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && setIsOpen((v) => !v)}
      >
        <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          {isOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
          {label}
        </span>
        {actions && (
          <span
            onClick={(e) => e.stopPropagation()}
            style={{ display: "flex", alignItems: "center" }}
          >
            {actions}
          </span>
        )}
      </div>
      {isOpen && <div>{children}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Project list item
// ---------------------------------------------------------------------------

interface ProjectItemProps {
  project: Project;
}

function ProjectItem({ project }: ProjectItemProps) {
  const activeProjectId = useWorkspaceStore((s) => s.activeProjectId);
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const setActiveProject = useWorkspaceStore((s) => s.setActiveProject);

  const issueCount = useWorkspaceStore(
    (s) =>
      Object.values(s.issues).filter(
        (i) => i.projectId === project.id && !i.deletedAt,
      ).length,
  );

  const openIssueCount = useWorkspaceStore(
    (s) =>
      Object.values(s.issues).filter(
        (i) =>
          i.projectId === project.id &&
          !i.deletedAt &&
          i.status !== "done" &&
          i.status !== "cancelled",
      ).length,
  );

  const isActive = activeProjectId === project.id;

  const handleClick = () => {
    setActiveProject(project.id);
    openPanel("issue-list", project.id, project.name);
  };

  return (
    <div
      className={`sidebar-item ${isActive ? "active" : ""}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && handleClick()}
      title={project.description}
    >
      <span
        style={{
          width: "16px",
          height: "16px",
          borderRadius: "4px",
          background: project.color ?? "var(--color-accent)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "10px",
          flexShrink: 0,
        }}
      >
        {project.iconEmoji ?? "📁"}
      </span>

      <span className="sidebar-item-label">{project.name}</span>

      <span
        style={{
          fontSize: "var(--text-xs)",
          color: STATUS_COLORS[project.status] ?? "var(--color-text-tertiary)",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: "3px",
        }}
      >
        <span
          style={{
            width: "5px",
            height: "5px",
            borderRadius: "50%",
            background:
              STATUS_COLORS[project.status] ?? "var(--color-text-tertiary)",
            flexShrink: 0,
            display: "inline-block",
          }}
        />
        {openIssueCount}/{issueCount}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Workspace Header
// ---------------------------------------------------------------------------

function WorkspaceHeader() {
  const workspace = useWorkspaceStore((s) =>
    s.workspaces.find((w) => w.id === s.activeWorkspaceId),
  );
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const [hovered, setHovered] = useState(false);

  if (!workspace) return null;

  const accentColor = workspace.color ?? "var(--color-accent)";

  return (
    <button
      type="button"
      title="Workspace settings"
      onClick={() => openPanel("settings", undefined, "Settings")}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "12px 14px",
        borderTop: "none",
        borderLeft: "none",
        borderRight: "none",
        borderBottom: "1px solid var(--color-border-subtle)",
        cursor: "pointer",
        flexShrink: 0,
        width: "100%",
        background: hovered ? "var(--color-bg-secondary)" : "transparent",
        transition: "background var(--transition-fast)",
        textAlign: "left",
      }}
    >
      <div
        style={{
          width: "30px",
          height: "30px",
          borderRadius: "8px",
          background: accentColor,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "16px",
          flexShrink: 0,
          transition: "background var(--transition-fast)",
        }}
      >
        {workspace.iconEmoji ?? "⚡"}
      </div>

      <span
        style={{
          fontSize: "var(--text-base)",
          fontWeight:
            "var(--font-semibold)" as React.CSSProperties["fontWeight"],
          color: "var(--color-text)",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          flex: 1,
        }}
      >
        {workspace.name}
      </span>

      {hovered && (
        <Settings
          size={14}
          style={{
            color: "var(--color-text-tertiary)",
            flexShrink: 0,
            opacity: 0.7,
          }}
        />
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Quick Actions
// ---------------------------------------------------------------------------

function QuickActionsSection() {
  const activePanel = useWorkspaceStore((s) => s.activePanel);
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const openCommandPalette = useWorkspaceStore((s) => s.openCommandPalette);
  const handleHomeClick = useCallback(() => {
    openPanel("home", undefined, "Home");
  }, [openPanel]);

  return (
    <div className="sidebar-section">
      <SidebarNavItem
        icon={<Home size={14} />}
        label="Home"
        isActive={activePanel?.type === "home"}
        onClick={handleHomeClick}
      />
      <SidebarNavItem
        icon={<Inbox size={14} />}
        label="Inbox"
        isActive={activePanel?.type === "inbox"}
        onClick={() => openPanel("inbox", undefined, "Inbox")}
      />
      <SidebarNavItem
        icon={<Calendar size={14} />}
        label="Calendar"
        isActive={activePanel?.type === "calendar"}
        onClick={() => openPanel("calendar", undefined, "Calendar")}
      />
      <SidebarNavItem
        icon={<Search size={14} />}
        label="Search"
        isActive={false}
        onClick={() => openCommandPalette("search")}
      />
    </div>
  );
}

// Inline SVG for Search (avoids importing from lucide which has a naming clash)
function Search({ size }: { size: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Pages Section
// ---------------------------------------------------------------------------

function PagesSection() {
  const pageTree = useWorkspaceStore((s) => s.pageTree);
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const addToast = useWorkspaceStore((s) => s.addToast);

  // Root drop zone — lets users drag any page here to un-nest it to root level
  const [rootDropActive, setRootDropActive] = useState(false);

  const handleNewPage = useCallback(async () => {
    try {
      const page = await createPage({ type: "note", title: "Untitled" });
      openPanel("page", page.id, page.title);
      useWorkspaceStore.getState().setActivePage(page.id);
    } catch (err) {
      console.error("[Sidebar] Create page failed:", err);
      addToast({ type: "error", title: "Failed to create page" });
    }
  }, [openPanel, addToast]);

  // Root drop zone — pointer-event based to work in Tauri/WKWebView.
  // We subscribe to the global drag manager's state by polling on pointer move.
  const rootDropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      if (!_drag?.active) {
        setRootDropActive(false);
        return;
      }
      const { pages } = useWorkspaceStore.getState();
      const dragged = pages[_drag.pageId];
      // Only activate when dragging a nested page (parentId !== null)
      if (!dragged || dragged.parentId === null) {
        setRootDropActive(false);
        return;
      }
      const el = rootDropRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const isOver =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      setRootDropActive(isOver);
    }

    async function onPointerUp(e: PointerEvent) {
      if (!_drag?.active) return;
      const el = rootDropRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const isOver =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (!isOver) return;
      // Pointer released over root drop zone — move to root
      const dragId = _drag.pageId;
      const { pages } = useWorkspaceStore.getState();
      const dragged = pages[dragId];
      if (!dragged || dragged.parentId === null) return;
      setRootDropActive(false);
      try {
        await movePage(dragId, { parentId: null });
      } catch (err) {
        console.error("[Sidebar] root drop failed:", err);
        addToast({ type: "error", title: "Failed to move page to root" });
      }
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [addToast]);

  return (
    <SidebarSectionGroup
      id="pages"
      label="Pages"
      defaultOpen
      actions={
        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={handleNewPage}
          title="New page"
          style={{ color: "var(--color-text-tertiary)" }}
        >
          <Plus size={12} />
        </button>
      }
    >
      {/* Root-level drop zone — visible when dragging a nested page */}
      <div
        ref={rootDropRef}
        style={{
          height: rootDropActive ? "30px" : "0px",
          overflow: "hidden",
          transition: "height 120ms ease",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: rootDropActive ? "2px 6px" : "0 6px",
          borderRadius: "var(--radius)",
          background: rootDropActive ? "var(--color-accent)18" : "transparent",
          border: rootDropActive
            ? "1px dashed var(--color-accent)88"
            : "1px dashed transparent",
          fontSize: "var(--text-xs)",
          color: "var(--color-accent)",
          fontWeight: 500,
          pointerEvents: rootDropActive ? "auto" : "none",
        }}
      >
        {rootDropActive && "↑ Drop here to move to root level"}
      </div>

      {pageTree.length === 0 ? (
        <div
          style={{
            padding: "8px 12px",
            fontSize: "var(--text-xs)",
            color: "var(--color-text-disabled)",
          }}
        >
          No pages yet
        </div>
      ) : (
        <div>
          {pageTree.map((node) => (
            <PageTreeItem key={node.page.id} node={node} depth={0} />
          ))}
        </div>
      )}
    </SidebarSectionGroup>
  );
}

// ---------------------------------------------------------------------------
// Projects Section
// ---------------------------------------------------------------------------

function ProjectsSection() {
  const projects = useWorkspaceStore(useShallow((s) => s.projects));
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const openCommandPalette = useWorkspaceStore((s) => s.openCommandPalette);

  const projectList = Object.values(projects)
    .filter((p) => !p.deletedAt)
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <SidebarSectionGroup
      id="projects"
      label="Projects"
      defaultOpen
      actions={
        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={() => openCommandPalette("command")}
          title="New project"
          style={{ color: "var(--color-text-tertiary)" }}
        >
          <Plus size={12} />
        </button>
      }
    >
      <SidebarNavItem
        icon={<ListTodo size={14} />}
        label="All Issues"
        isActive={false}
        onClick={() => openPanel("issue-list", undefined, "All Issues")}
      />
      <SidebarNavItem
        icon={<Kanban size={14} />}
        label="Board"
        isActive={false}
        onClick={() => openPanel("kanban", undefined, "Board")}
      />
      {projectList.map((project) => (
        <ProjectItem key={project.id} project={project} />
      ))}
      {projectList.length === 0 && (
        <div
          style={{
            padding: "4px 12px 8px",
            fontSize: "var(--text-xs)",
            color: "var(--color-text-disabled)",
          }}
        >
          No projects yet
        </div>
      )}
    </SidebarSectionGroup>
  );
}

// ---------------------------------------------------------------------------
// Resources Section (Canvases + Snippets)
// ---------------------------------------------------------------------------

function ResourcesSection() {
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const canvases = useWorkspaceStore(useShallow((s) => s.canvases));
  const snippets = useWorkspaceStore(useShallow((s) => s.snippets));
  const addToast = useWorkspaceStore((s) => s.addToast);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const upsertCanvas = useWorkspaceStore((s) => s.upsertCanvas);
  const setActiveCanvas = useWorkspaceStore((s) => s.setActiveCanvas);

  const canvasList = Object.values(canvases).filter((c) => !c.deletedAt);
  const snippetList = Object.values(snippets).filter((s) => !s.deletedAt);

  // ── Real canvas creation ──────────────────────────────────────────────────
  const handleNewCanvas = useCallback(async () => {
    if (!activeWorkspaceId) {
      addToast({ type: "error", title: "No active workspace" });
      return;
    }
    try {
      const { ulid } = await import("ulid");
      const { canvasDb } = await import("@/lib/db");
      const now = Date.now();
      const id = ulid();
      const newCanvas = {
        id,
        workspaceId: activeWorkspaceId,
        pageId: null,
        title: "Untitled Canvas",
        description: undefined,
        viewportX: 0,
        viewportY: 0,
        viewportZoom: 1,
        nodes: [],
        edges: [],
        thumbnail: undefined,
        metadata: {},
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      await canvasDb.save(newCanvas);
      upsertCanvas(newCanvas);
      setActiveCanvas(id);
      openPanel("canvas", id, newCanvas.title);
    } catch (err) {
      console.error("[Sidebar] Create canvas failed:", err);
      addToast({ type: "error", title: "Failed to create canvas" });
    }
  }, [activeWorkspaceId, upsertCanvas, setActiveCanvas, openPanel, addToast]);

  return (
    <SidebarSectionGroup
      id="resources"
      label="Resources"
      defaultOpen={false}
      actions={
        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={handleNewCanvas}
          title="New canvas"
          style={{ color: "var(--color-text-tertiary)" }}
        >
          <Plus size={12} />
        </button>
      }
    >
      <SidebarNavItem
        icon={<Code2 size={14} />}
        label={`Snippets (${snippetList.length})`}
        isActive={false}
        onClick={() => openPanel("snippets", undefined, "Snippets")}
      />

      {/* Canvas list */}
      {canvasList.length === 0 ? (
        <div
          style={{
            padding: "4px 12px 6px",
            fontSize: "var(--text-xs)",
            color: "var(--color-text-disabled)",
          }}
        >
          <button
            type="button"
            onClick={handleNewCanvas}
            style={{
              background: "none",
              border: "none",
              color: "var(--color-text-disabled)",
              fontSize: "inherit",
              cursor: "pointer",
              padding: 0,
              fontFamily: "var(--font-sans)",
              textDecoration: "underline",
              textUnderlineOffset: "2px",
            }}
          >
            Create your first canvas
          </button>
        </div>
      ) : (
        canvasList
          .slice(0, 8)
          .map((canvas) => (
            <SidebarNavItem
              key={canvas.id}
              icon={<Box size={14} />}
              label={canvas.title}
              isActive={false}
              onClick={() => openPanel("canvas", canvas.id, canvas.title)}
              indent={1}
            />
          ))
      )}

      {canvasList.length > 8 && (
        <div
          style={{
            padding: "2px 12px 6px 28px",
            fontSize: "var(--text-xs)",
            color: "var(--color-text-disabled)",
          }}
        >
          +{canvasList.length - 8} more…
        </div>
      )}
    </SidebarSectionGroup>
  );
}

// ---------------------------------------------------------------------------
// Favorites Section
// ---------------------------------------------------------------------------

function FavoritesSection() {
  const pages = useWorkspaceStore(useShallow((s) => s.pages));
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const addToast = useWorkspaceStore((s) => s.addToast);

  const favorites = (Object.values(pages) as Page[]).filter(
    (p) => p.isFavorite && !p.deletedAt,
  );

  return (
    <SidebarSectionGroup id="favorites" label="Favorites" defaultOpen>
      {favorites.length === 0 ? (
        <div
          style={{
            padding: "6px 12px 8px",
            fontSize: "var(--text-xs)",
            color: "var(--color-text-disabled)",
            display: "flex",
            alignItems: "center",
            gap: "5px",
          }}
        >
          <Star size={10} />
          Right-click a page to favorite it
        </div>
      ) : (
        favorites.map((page) => (
          <div
            key={page.id}
            className="sidebar-item"
            style={{ paddingLeft: "12px" }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                openPanel("page", page.id, page.title);
                useWorkspaceStore.getState().setActivePage(page.id);
              }
            }}
            onClick={() => {
              openPanel("page", page.id, page.title);
              useWorkspaceStore.getState().setActivePage(page.id);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              useWorkspaceStore.getState().showContextMenu({
                x: e.clientX,
                y: e.clientY,
                items: [
                  {
                    id: "unfavorite",
                    label: "Remove from favorites",
                    icon: "StarOff",
                    action: async () => {
                      try {
                        await toggleFavorite(page.id);
                        addToast({
                          type: "success",
                          title: `Removed "${page.title}" from favorites`,
                        });
                      } catch {
                        addToast({
                          type: "error",
                          title: "Failed to update favorites",
                        });
                      }
                    },
                  },
                ],
              });
            }}
          >
            <span className="sidebar-item-icon">
              {page.emoji ? (
                <span style={{ fontSize: "13px", lineHeight: 1 }}>
                  {page.emoji}
                </span>
              ) : (
                <Star size={14} />
              )}
            </span>
            <span className="sidebar-item-label">{page.title}</span>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              title="Remove from favorites"
              style={{ marginLeft: "auto", opacity: 0.4, flexShrink: 0 }}
              onClick={async (e) => {
                e.stopPropagation();
                try {
                  await toggleFavorite(page.id);
                } catch {
                  addToast({
                    type: "error",
                    title: "Failed to update favorites",
                  });
                }
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.opacity = "1";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.opacity = "0.4";
              }}
            >
              <StarOff size={12} />
            </button>
          </div>
        ))
      )}
    </SidebarSectionGroup>
  );
}

// ---------------------------------------------------------------------------
// Bottom nav
// ---------------------------------------------------------------------------

function BottomNav() {
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const openCommandPalette = useWorkspaceStore((s) => s.openCommandPalette);

  return (
    <div
      style={{
        borderTop: "1px solid var(--color-border-subtle)",
        padding: "4px 0",
        flexShrink: 0,
      }}
    >
      <SidebarNavItem
        icon={<LayoutDashboard size={14} />}
        label="Graph View"
        isActive={false}
        onClick={() => openPanel("graph", undefined, "Knowledge Graph")}
      />
      <SidebarNavItem
        icon={<Pencil size={14} />}
        label="Quick Capture"
        isActive={false}
        onClick={() => openCommandPalette("command")}
      />
      <SidebarNavItem
        icon={<Settings size={14} />}
        label="Settings"
        isActive={false}
        onClick={() => openPanel("settings", undefined, "Settings")}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sidebar (main export)
// ---------------------------------------------------------------------------

export function Sidebar() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
      }}
    >
      <WorkspaceHeader />

      <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
        <QuickActionsSection />
        <FavoritesSection />
        <PagesSection />
        <ProjectsSection />
        <ResourcesSection />
      </div>

      <BottomNav />
    </div>
  );
}
