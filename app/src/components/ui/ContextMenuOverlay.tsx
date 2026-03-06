// =============================================================================
// Theo — Context Menu Overlay
// Renders context menus triggered by right-click across the app
// =============================================================================

import {
    Archive,
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    BookOpen,
    Box,
    Calendar,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Circle,
    Clock,
    Code2,
    Copy,
    CornerLeftUp,
    Edit,
    ExternalLink,
    Eye,
    EyeOff,
    File,
    FileCode,
    FileText,
    Flag,
    FolderInput,
    FolderOpen,
    GitBranch,
    Globe,
    Hash,
    Inbox,
    Info,
    Kanban,
    Layers,
    Link,
    List,
    ListTodo,
    type LucideIcon,
    Minus,
    MoreHorizontal,
    Move,
    Pencil,
    Pin,
    Plus,
    RefreshCw,
    RotateCcw,
    Search,
    Settings,
    Share,
    Star,
    StarOff,
    Tag,
    Trash,
    Trash2,
    Type,
    Unlink,
    User,
    Workflow,
    X,
    ZoomIn,
    ZoomOut,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { ContextMenuItem } from "@/types";

// ---------------------------------------------------------------------------
// Icon resolver — maps string icon names to Lucide components
// ---------------------------------------------------------------------------

const ICON_MAP: Record<string, LucideIcon> = {
  // Navigation
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CornerLeftUp,
  Move,

  // Actions
  Plus,
  Pencil,
  Edit,
  Copy,
  Share,
  RefreshCw,
  RotateCcw,
  Pin,
  Archive,

  // Delete / danger
  Trash,
  Trash2,
  X,
  Unlink,

  // Links & files
  Link,
  ExternalLink,
  File,
  FileText,
  FileCode,
  FolderOpen,
  FolderInput,

  // Visibility
  Eye,
  EyeOff,

  // Metadata / labels
  Star,
  StarOff,
  Tag,
  Flag,
  Type,
  Hash,
  Clock,
  Calendar,
  Globe,
  User,

  // Structure
  List,
  ListTodo,
  Kanban,
  Inbox,
  GitBranch,
  BookOpen,
  Code2,
  Layers,
  Workflow,
  Box,

  // UI / misc
  Settings,
  Search,
  Info,
  Check,
  CheckCircle2,
  Minus,
  ZoomIn,
  ZoomOut,
  MoreHorizontal,
  Circle,
};

function resolveIcon(icon: string, size = 14): React.ReactNode {
  const IconComponent = ICON_MAP[icon];
  if (IconComponent) {
    return <IconComponent size={size} />;
  }
  // Fallback: render as emoji or plain text
  return <span style={{ fontSize: "12px", lineHeight: 1 }}>{icon}</span>;
}

// ---------------------------------------------------------------------------
// Recursive menu item renderer
// ---------------------------------------------------------------------------

function MenuItem({
  item,
  onClose,
  depth = 0,
}: {
  item: ContextMenuItem;
  onClose: () => void;
  depth?: number;
}) {
  const submenuRef = useRef<HTMLDivElement | null>(null);
  const itemRef = useRef<HTMLDivElement | null>(null);

  if (item.separator) {
    return <div className="menu-separator" />;
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.disabled) return;
    if (item.submenu) return; // submenu handled on hover

    const result = item.action?.() as void | Promise<void> | undefined;

    // If the action returns a Promise, wait for it before closing so async
    // handlers (e.g. createPage) finish before the menu unmounts.
    if (
      result !== null &&
      result !== undefined &&
      typeof (result as Promise<void>).then === "function"
    ) {
      (result as Promise<void>)
        .catch((err: unknown) => {
          console.error("[ContextMenu] Action failed:", err);
        })
        .finally(() => {
          onClose();
        });
    } else {
      onClose();
    }
  };

  const handleMouseEnter = () => {
    if (!item.submenu || !submenuRef.current || !itemRef.current) return;

    const itemRect = itemRef.current.getBoundingClientRect();
    const menuEl = submenuRef.current;
    menuEl.style.display = "block";

    // Position the submenu to the right by default
    const spaceRight = window.innerWidth - itemRect.right;
    const spaceLeft = itemRect.left;

    if (spaceRight >= 200 || spaceRight >= spaceLeft) {
      menuEl.style.left = "100%";
      menuEl.style.right = "auto";
    } else {
      menuEl.style.right = "100%";
      menuEl.style.left = "auto";
    }

    // Clamp vertically
    const spaceBelow = window.innerHeight - itemRect.top;
    if (spaceBelow < 180) {
      menuEl.style.bottom = "0";
      menuEl.style.top = "auto";
    } else {
      menuEl.style.top = "0";
      menuEl.style.bottom = "auto";
    }
  };

  const handleMouseLeave = () => {
    if (!item.submenu || !submenuRef.current) return;
    submenuRef.current.style.display = "none";
  };

  return (
    <div
      ref={itemRef}
      className={`menu-item${item.danger ? " danger" : ""}${item.disabled ? " disabled" : ""}`}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        position: item.submenu ? "relative" : undefined,
        cursor: item.disabled ? "not-allowed" : "pointer",
        opacity: item.disabled ? 0.4 : 1,
      }}
    >
      {/* Icon */}
      {item.icon && (
        <span
          style={{
            display: "flex",
            alignItems: "center",
            width: "16px",
            height: "16px",
            flexShrink: 0,
            fontSize: "14px",
            color: item.danger
              ? "var(--color-error)"
              : "var(--color-text-secondary)",
          }}
        >
          {typeof item.icon === "string" ? resolveIcon(item.icon) : item.icon}
        </span>
      )}

      {/* Label */}
      <span
        style={{
          flex: 1,
          fontSize: "var(--text-sm)",
          color: item.danger
            ? "var(--color-error)"
            : item.disabled
              ? "var(--color-text-disabled)"
              : "var(--color-text)",
        }}
      >
        {item.label}
      </span>

      {/* Shortcut */}
      {item.shortcut && item.shortcut.length > 0 && (
        <div className="menu-item-shortcut">
          {item.shortcut.map((key) => (
            <kbd key={key}>{key}</kbd>
          ))}
        </div>
      )}

      {/* Submenu chevron */}
      {item.submenu && (
        <span
          style={{
            marginLeft: "auto",
            color: "var(--color-text-tertiary)",
            fontSize: "10px",
          }}
        >
          ›
        </span>
      )}

      {/* Submenu panel */}
      {item.submenu && (
        <div
          ref={submenuRef}
          className="menu"
          style={{
            display: "none",
            position: "absolute",
            top: 0,
            left: "100%",
            zIndex: "var(--z-dropdown)" as unknown as number,
            minWidth: "160px",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {item.submenu.map((sub) => (
            <MenuItem
              key={sub.id}
              item={sub}
              onClose={onClose}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Context Menu Panel
// ---------------------------------------------------------------------------

interface ContextMenuPanelProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

function ContextMenuPanel({ x, y, items, onClose }: ContextMenuPanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Clamp position so the menu stays within the viewport
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    let left = x;
    let top = y;

    if (left + rect.width > window.innerWidth - 8) {
      left = window.innerWidth - rect.width - 8;
    }
    if (top + rect.height > window.innerHeight - 8) {
      top = window.innerHeight - rect.height - 8;
    }
    if (left < 8) left = 8;
    if (top < 8) top = 8;

    el.style.left = `${left}px`;
    el.style.top = `${top}px`;

    // Animate in
    el.style.opacity = "0";
    el.style.transform = "scale(0.95)";
    el.style.transformOrigin = "top left";

    requestAnimationFrame(() => {
      el.style.transition =
        "opacity 100ms ease, transform 100ms cubic-bezier(0.34,1.56,0.64,1)";
      el.style.opacity = "1";
      el.style.transform = "scale(1)";
    });
  }, [x, y]);

  return (
    <div
      ref={panelRef}
      className="menu"
      style={{
        position: "fixed",
        left: x,
        top: y,
        zIndex: 9998,
        minWidth: "180px",
        maxWidth: "280px",
        willChange: "transform, opacity",
      }}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {items.map((item) => (
        <MenuItem key={item.id} item={item} onClose={onClose} />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Context Menu Overlay (root-level mount)
// ---------------------------------------------------------------------------

export function ContextMenuOverlay() {
  const contextMenu = useWorkspaceStore((s) => s.contextMenu);
  const hideContextMenu = useWorkspaceStore((s) => s.hideContextMenu);

  // Close on Escape key
  useEffect(() => {
    if (!contextMenu) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        hideContextMenu();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [contextMenu, hideContextMenu]);

  if (!contextMenu) return null;

  return (
    <>
      {/* Invisible backdrop to capture clicks outside the menu */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9997,
          cursor: "default",
        }}
        onClick={hideContextMenu}
        onContextMenu={(e) => {
          e.preventDefault();
          hideContextMenu();
        }}
      />

      <ContextMenuPanel
        x={contextMenu.x}
        y={contextMenu.y}
        items={contextMenu.items}
        onClose={hideContextMenu}
      />
    </>
  );
}
