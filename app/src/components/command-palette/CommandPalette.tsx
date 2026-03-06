// =============================================================================
// Theo — Command Palette
// Keyboard-first command palette with search, navigation, and quick actions
// =============================================================================

import {
    BookOpen,
    Box,
    CheckCircle2,
    Circle,
    CircleDashed,
    CircleDot,
    Clock,
    Code2,
    FileText,
    GitBranch,
    Hash,
    Kanban,
    LayoutDashboard,
    Lightbulb,
    MinusCircle,
    Plus,
    Search,
    Settings,
    Workflow,
    X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPage } from "@/lib/page-actions";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Issue, IssueStatus, PageType } from "@/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  category: string;
  keywords?: string[];
  shortcut?: string[];
  action: () => void;
  badge?: string;
  badgeColor?: string;
}

interface CommandGroup {
  id: string;
  label: string;
  items: CommandItem[];
}

// ---------------------------------------------------------------------------
// Icons by type
// ---------------------------------------------------------------------------

const PAGE_TYPE_ICONS: Record<PageType, React.ReactNode> = {
  note: <FileText size={14} />,
  adr: <GitBranch size={14} />,
  rfc: <Lightbulb size={14} />,
  runbook: <Hash size={14} />,
  "api-doc": <Code2 size={14} />,
  "db-schema": <LayoutDashboard size={14} />,
  "system-design": <Workflow size={14} />,
  meeting: <Clock size={14} />,
  "snippet-page": <Code2 size={14} />,
  daily: <Clock size={14} />,
};

const STATUS_ICONS: Record<IssueStatus, React.ReactNode> = {
  backlog: <CircleDashed size={14} />,
  todo: <Circle size={14} />,
  "in-progress": <CircleDot size={14} />,
  "in-review": <Clock size={14} />,
  done: <CheckCircle2 size={14} />,
  cancelled: <MinusCircle size={14} />,
};

const STATUS_COLORS: Record<IssueStatus, string> = {
  backlog: "var(--color-status-backlog)",
  todo: "var(--color-status-todo)",
  "in-progress": "var(--color-status-in-progress)",
  "in-review": "var(--color-status-in-review)",
  done: "var(--color-status-done)",
  cancelled: "var(--color-status-cancelled)",
};

// ---------------------------------------------------------------------------
// Keyboard shortcut renderer
// ---------------------------------------------------------------------------

function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="command-item-shortcut">
      {keys.map((k) => (
        <kbd key={k}>{k}</kbd>
      ))}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Command Item Row
// ---------------------------------------------------------------------------

interface CommandItemRowProps {
  item: CommandItem;
  isSelected: boolean;
  onSelect: () => void;
  onHover: () => void;
}

function CommandItemRow({
  item,
  isSelected,
  onSelect,
  onHover,
}: CommandItemRowProps) {
  return (
    <div
      className={`command-item ${isSelected ? "selected" : ""}`}
      onClick={onSelect}
      onMouseEnter={onHover}
      role="option"
      aria-selected={isSelected}
    >
      <div
        className="command-item-icon"
        style={
          item.badgeColor
            ? {
                color: item.badgeColor,
                background: `${item.badgeColor}18`,
              }
            : undefined
        }
      >
        {item.icon}
      </div>

      <div className="command-item-content">
        <div className="command-item-label">{item.label}</div>
        {item.description && (
          <div className="command-item-desc">{item.description}</div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          flexShrink: 0,
        }}
      >
        {item.badge && (
          <span
            style={{
              fontSize: "10px",
              fontWeight: 600,
              color: item.badgeColor ?? "var(--color-text-tertiary)",
              background: item.badgeColor
                ? `${item.badgeColor}18`
                : "var(--color-bg-overlay)",
              borderRadius: "var(--radius-sm)",
              padding: "1px 5px",
            }}
          >
            {item.badge}
          </span>
        )}
        {item.shortcut && <Keys keys={item.shortcut} />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Build static commands
// ---------------------------------------------------------------------------

function useStaticCommands(): CommandGroup[] {
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const pages = useWorkspaceStore((s) => s.pages);
  const projects = useWorkspaceStore((s) => s.projects);
  const canvases = useWorkspaceStore((s) => s.canvases);
  const snippets = useWorkspaceStore((s) => s.snippets);
  const addToast = useWorkspaceStore((s) => s.addToast);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);

  return useMemo((): CommandGroup[] => {
    const groups: CommandGroup[] = [];

    // ---- Navigation ----
    groups.push({
      id: "navigation",
      label: "Navigate",
      items: [
        {
          id: "nav-home",
          label: "Go to Home",
          icon: <FileText size={14} />,
          category: "navigation",
          keywords: ["home", "start"],
          shortcut: ["⌘", "H"],
          action: () => {
            const home = Object.values(pages).find(
              (p) => p.slug === "home" || p.isPinned,
            );
            if (home) {
              openPanel("page", home.id, home.title);
              useWorkspaceStore.getState().setActivePage(home.id);
            }
          },
        },
        {
          id: "nav-issues",
          label: "View All Issues",
          description: "Browse all issues across projects",
          icon: <LayoutDashboard size={14} />,
          category: "navigation",
          keywords: ["issues", "backlog", "todo"],
          action: () => openPanel("issue-list", undefined, "All Issues"),
        },
        {
          id: "nav-board",
          label: "Open Board",
          description: "Kanban view of all issues",
          icon: <Kanban size={14} />,
          category: "navigation",
          keywords: ["kanban", "board", "status"],
          action: () => openPanel("kanban", undefined, "Board"),
        },
        {
          id: "nav-snippets",
          label: "Open Snippets",
          description: "Browse code snippets",
          icon: <Code2 size={14} />,
          category: "navigation",
          keywords: ["snippets", "code", "gist"],
          action: () => openPanel("snippets", undefined, "Snippets"),
        },
        {
          id: "nav-settings",
          label: "Open Settings",
          description: "App preferences and configuration",
          icon: <Settings size={14} />,
          category: "navigation",
          keywords: ["settings", "preferences", "config"],
          shortcut: ["⌘", ","],
          action: () => openPanel("settings", undefined, "Settings"),
        },
      ],
    });

    // ---- Creation ----
    groups.push({
      id: "creation",
      label: "Create",
      items: [
        {
          id: "create-note",
          label: "New Note",
          description: "Create a blank note",
          icon: <Plus size={14} />,
          category: "creation",
          keywords: ["new", "note", "page", "create"],
          badge: "Note",
          action: async () => {
            try {
              const page = await createPage({
                type: "note",
                title: "Untitled",
              });
              openPanel("page", page.id, page.title);
              useWorkspaceStore.getState().setActivePage(page.id);
            } catch (err) {
              console.error("[CommandPalette] Create note failed:", err);
              addToast({ type: "error", title: "Failed to create note" });
            }
          },
        },
        {
          id: "create-adr",
          label: "New ADR",
          description: "Architecture Decision Record",
          icon: <GitBranch size={14} />,
          category: "creation",
          keywords: ["adr", "architecture", "decision", "create"],
          badge: "ADR",
          badgeColor: "#A78BFA",
          action: async () => {
            try {
              const page = await createPage({
                type: "adr",
                title: "ADR: Untitled Decision",
                emoji: "📋",
              });
              openPanel("page", page.id, page.title);
              useWorkspaceStore.getState().setActivePage(page.id);
            } catch (err) {
              console.error("[CommandPalette] Create ADR failed:", err);
              addToast({ type: "error", title: "Failed to create ADR" });
            }
          },
        },
        {
          id: "create-rfc",
          label: "New RFC",
          description: "Request for Comments",
          icon: <Lightbulb size={14} />,
          category: "creation",
          keywords: ["rfc", "proposal", "create"],
          badge: "RFC",
          badgeColor: "#818CF8",
          action: async () => {
            try {
              const page = await createPage({
                type: "rfc",
                title: "RFC: Untitled Proposal",
                emoji: "💡",
              });
              openPanel("page", page.id, page.title);
              useWorkspaceStore.getState().setActivePage(page.id);
            } catch (err) {
              console.error("[CommandPalette] Create RFC failed:", err);
              addToast({ type: "error", title: "Failed to create RFC" });
            }
          },
        },
        {
          id: "create-runbook",
          label: "New Runbook",
          description: "Operational runbook",
          icon: <BookOpen size={14} />,
          category: "creation",
          keywords: ["runbook", "ops", "operations", "create"],
          badge: "Runbook",
          badgeColor: "#FCD34D",
          action: async () => {
            try {
              const page = await createPage({
                type: "runbook",
                title: "Runbook: Untitled",
                emoji: "📖",
              });
              openPanel("page", page.id, page.title);
              useWorkspaceStore.getState().setActivePage(page.id);
            } catch (err) {
              console.error("[CommandPalette] Create Runbook failed:", err);
              addToast({ type: "error", title: "Failed to create Runbook" });
            }
          },
        },
        {
          id: "create-issue",
          label: "New Issue",
          description: "Create a new issue",
          icon: <Plus size={14} />,
          category: "creation",
          keywords: ["issue", "task", "bug", "feature", "create"],
          action: () => {
            openPanel("issue-list", undefined, "All Issues");
            // Small delay to let panel mount, then trigger new issue
            setTimeout(() => {
              addToast({
                type: "info",
                title: "Press C",
                description: "Press C in the issue list to create a new issue",
              });
            }, 200);
          },
        },
        {
          id: "create-canvas",
          label: "New Canvas",
          description: "Create an infinite canvas",
          icon: <Box size={14} />,
          category: "creation",
          keywords: ["canvas", "diagram", "whiteboard", "create"],
          action: () => {
            addToast({
              type: "info",
              title: "Create Canvas",
              description: "Coming soon — canvas creation in progress",
            });
          },
        },
      ],
    });

    // ---- Projects ----
    const projectItems = Object.values(projects)
      .filter((p) => !p.deletedAt)
      .map((project) => ({
        id: `project-${project.id}`,
        label: project.name,
        description: project.description ?? `${project.identifier} project`,
        icon: (
          <span
            style={{
              width: "14px",
              height: "14px",
              borderRadius: "3px",
              background: project.color ?? "var(--color-accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "9px",
            }}
          >
            {project.iconEmoji ?? "📁"}
          </span>
        ),
        category: "navigation",
        keywords: [
          project.name.toLowerCase(),
          project.identifier.toLowerCase(),
        ],
        badge: project.identifier,
        badgeColor: project.color,
        action: () => {
          useWorkspaceStore.getState().setActiveProject(project.id);
          openPanel("issue-list", project.id, project.name);
        },
      }));

    if (projectItems.length > 0) {
      groups.push({
        id: "projects",
        label: "Projects",
        items: projectItems,
      });
    }

    // ---- Canvases ----
    const canvasItems = Object.values(canvases)
      .filter((c) => !c.deletedAt)
      .map((canvas) => ({
        id: `canvas-${canvas.id}`,
        label: canvas.title,
        description: canvas.description ?? "Canvas",
        icon: <Box size={14} />,
        category: "navigation",
        keywords: [canvas.title.toLowerCase()],
        badge: "Canvas",
        action: () => openPanel("canvas", canvas.id, canvas.title),
      }));

    if (canvasItems.length > 0) {
      groups.push({
        id: "canvases",
        label: "Canvases",
        items: canvasItems,
      });
    }

    return groups;
  }, [
    pages,
    projects,
    canvases,
    snippets,
    openPanel,
    addToast,
    activeWorkspaceId,
  ]);
}

// ---------------------------------------------------------------------------
// Search results to command items
// ---------------------------------------------------------------------------

function useSearchResults(
  query: string,
  mode: "command" | "search" | "issue" | "page",
): CommandGroup[] {
  const pages = useWorkspaceStore((s) => s.pages);
  const issues = useWorkspaceStore((s) => s.issues);
  const snippets = useWorkspaceStore((s) => s.snippets);
  const canvases = useWorkspaceStore((s) => s.canvases);
  const labels = useWorkspaceStore((s) => s.labels);
  const openPanel = useWorkspaceStore((s) => s.openPanel);

  const [searchGroups, setSearchGroups] = useState<CommandGroup[]>([]);

  useEffect(() => {
    if (!query.trim()) {
      setSearchGroups([]);
      return;
    }

    const q = query.toLowerCase();

    // Build results from in-memory data for instant response
    const pageResults: CommandItem[] = Object.values(pages)
      .filter(
        (p) =>
          !p.deletedAt &&
          (mode === "search" || mode === "page" || mode === "command") &&
          (p.title.toLowerCase().includes(q) ||
            p.contentText?.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q))),
      )
      .slice(0, mode === "page" ? 15 : 5)
      .map((page) => ({
        id: `page-${page.id}`,
        label: page.title,
        description: page.type !== "note" ? page.type.toUpperCase() : undefined,
        icon: (
          <span style={{ fontSize: "14px" }}>
            {page.emoji ?? PAGE_TYPE_ICONS[page.type]}
          </span>
        ),
        category: "pages",
        badge:
          page.type !== "note"
            ? page.type.toUpperCase().replace("-", " ")
            : undefined,
        action: () => {
          openPanel("page", page.id, page.title);
          useWorkspaceStore.getState().setActivePage(page.id);
        },
      }));

    const issueResults: CommandItem[] = Object.values(issues)
      .filter(
        (i) =>
          !i.deletedAt &&
          (mode === "search" || mode === "issue" || mode === "command") &&
          (i.title.toLowerCase().includes(q) ||
            i.identifier.toLowerCase().includes(q)),
      )
      .slice(0, mode === "issue" ? 15 : 5)
      .map((issue) => ({
        id: `issue-${issue.id}`,
        label: issue.title,
        description: issue.identifier,
        icon: (
          <span style={{ color: STATUS_COLORS[issue.status] }}>
            {STATUS_ICONS[issue.status]}
          </span>
        ),
        category: "issues",
        badge: issue.identifier,
        badgeColor: STATUS_COLORS[issue.status],
        action: () => {
          useWorkspaceStore.getState().setActiveIssue(issue.id);
          openPanel("issue", issue.id, issue.identifier);
        },
      }));

    const snippetResults: CommandItem[] = Object.values(snippets)
      .filter(
        (s) =>
          !s.deletedAt &&
          (mode === "search" || mode === "command") &&
          (s.title.toLowerCase().includes(q) ||
            s.language.toLowerCase().includes(q) ||
            s.description?.toLowerCase().includes(q) ||
            s.tags.some((t) => t.toLowerCase().includes(q))),
      )
      .slice(0, 3)
      .map((snippet) => ({
        id: `snippet-${snippet.id}`,
        label: snippet.title,
        description: snippet.description ?? snippet.language,
        icon: <Code2 size={14} />,
        category: "snippets",
        badge: snippet.language,
        badgeColor: "var(--color-accent)",
        action: () => {
          useWorkspaceStore.getState().setActiveSnippet(snippet.id);
          openPanel("snippets", snippet.id, snippet.title);
        },
      }));

    const groups: CommandGroup[] = [];

    if (pageResults.length > 0) {
      groups.push({ id: "pages", label: "Pages", items: pageResults });
    }
    if (issueResults.length > 0) {
      groups.push({ id: "issues", label: "Issues", items: issueResults });
    }
    if (snippetResults.length > 0) {
      groups.push({ id: "snippets", label: "Snippets", items: snippetResults });
    }

    setSearchGroups(groups);
  }, [query, mode, pages, issues, snippets, canvases, labels, openPanel]);

  return searchGroups;
}

// ---------------------------------------------------------------------------
// Mode indicator
// ---------------------------------------------------------------------------

const MODE_CONFIG = {
  command: {
    label: "Commands",
    placeholder: "Search commands or type to filter…",
    icon: "⌘",
  },
  search: { label: "Search", placeholder: "Search everything…", icon: "🔍" },
  issue: {
    label: "Issues",
    placeholder: "Search issues by title or identifier…",
    icon: "🎯",
  },
  page: {
    label: "Pages",
    placeholder: "Search pages and documents…",
    icon: "📄",
  },
};

// ---------------------------------------------------------------------------
// CommandPalette (main export)
// ---------------------------------------------------------------------------

export function CommandPalette() {
  const commandPaletteOpen = useWorkspaceStore((s) => s.commandPaletteOpen);
  const commandPaletteQuery = useWorkspaceStore((s) => s.commandPaletteQuery);
  const commandPaletteMode = useWorkspaceStore((s) => s.commandPaletteMode);
  const closeCommandPalette = useWorkspaceStore((s) => s.closeCommandPalette);
  const setCommandPaletteQuery = useWorkspaceStore(
    (s) => s.setCommandPaletteQuery,
  );
  const setCommandPaletteMode = useWorkspaceStore(
    (s) => s.setCommandPaletteMode,
  );
  const recentPages = useWorkspaceStore((s) => s.recentPages);
  const recentIssues = useWorkspaceStore((s) => s.recentIssues);
  const pages = useWorkspaceStore((s) => s.pages);
  const issues = useWorkspaceStore((s) => s.issues);
  const openPanel = useWorkspaceStore((s) => s.openPanel);

  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const staticCommands = useStaticCommands();
  const searchResults = useSearchResults(
    commandPaletteQuery,
    commandPaletteMode,
  );

  // ---- Compute visible groups ----
  const visibleGroups = useMemo((): CommandGroup[] => {
    const q = commandPaletteQuery.trim().toLowerCase();

    // If there's a search query, show search results only
    if (q) {
      if (commandPaletteMode === "command") {
        // Filter static commands + search results
        const filtered: CommandGroup[] = staticCommands
          .map((group) => ({
            ...group,
            items: group.items.filter(
              (item) =>
                item.label.toLowerCase().includes(q) ||
                item.description?.toLowerCase().includes(q) ||
                item.keywords?.some((k) => k.includes(q)),
            ),
          }))
          .filter((g) => g.items.length > 0);

        return [...searchResults, ...filtered];
      }

      return searchResults;
    }

    // No query — show mode-appropriate defaults
    if (commandPaletteMode === "command") {
      const groups: CommandGroup[] = [];

      // Recents
      const recentItems: CommandItem[] = [];

      for (const pageId of recentPages.slice(0, 5)) {
        const page = pages[pageId];
        if (!page || page.deletedAt) continue;
        recentItems.push({
          id: `recent-page-${page.id}`,
          label: page.title,
          description: "Recent page",
          icon: (
            <span style={{ fontSize: "14px" }}>
              {page.emoji ?? PAGE_TYPE_ICONS[page.type as PageType]}
            </span>
          ),
          category: "recent",
          action: () => {
            openPanel("page", page.id, page.title);
            useWorkspaceStore.getState().setActivePage(page.id);
          },
        });
      }

      for (const issueId of recentIssues.slice(0, 3)) {
        const issue = issues[issueId];
        if (!issue || issue.deletedAt) continue;
        recentItems.push({
          id: `recent-issue-${issue.id}`,
          label: issue.title,
          description: issue.identifier,
          icon: (
            <span style={{ color: STATUS_COLORS[issue.status] }}>
              {STATUS_ICONS[issue.status]}
            </span>
          ),
          category: "recent",
          badge: issue.identifier,
          badgeColor: STATUS_COLORS[issue.status],
          action: () => {
            useWorkspaceStore.getState().setActiveIssue(issue.id);
            openPanel("issue", issue.id, issue.identifier);
          },
        });
      }

      if (recentItems.length > 0) {
        groups.push({ id: "recent", label: "Recent", items: recentItems });
      }

      return [...groups, ...staticCommands];
    }

    if (commandPaletteMode === "search") {
      return [];
    }

    if (commandPaletteMode === "issue") {
      // Show recent issues when no query
      const recentIssueItems: CommandItem[] = recentIssues
        .slice(0, 10)
        .map((id) => issues[id])
        .filter((i): i is Issue => !!i && !i.deletedAt)
        .map((issue) => ({
          id: `issue-${issue.id}`,
          label: issue.title,
          description: issue.identifier,
          icon: (
            <span style={{ color: STATUS_COLORS[issue.status] }}>
              {STATUS_ICONS[issue.status]}
            </span>
          ),
          category: "issues",
          badge: issue.identifier,
          badgeColor: STATUS_COLORS[issue.status],
          action: () => {
            useWorkspaceStore.getState().setActiveIssue(issue.id);
            openPanel("issue", issue.id, issue.identifier);
          },
        }));

      if (recentIssueItems.length > 0) {
        return [
          {
            id: "recent-issues",
            label: "Recent Issues",
            items: recentIssueItems,
          },
        ];
      }

      // Fall back to all issues
      const allIssues: CommandItem[] = Object.values(issues)
        .filter((i) => !i.deletedAt)
        .slice(0, 20)
        .map((issue) => ({
          id: `issue-${issue.id}`,
          label: issue.title,
          description: issue.identifier,
          icon: (
            <span style={{ color: STATUS_COLORS[issue.status] }}>
              {STATUS_ICONS[issue.status]}
            </span>
          ),
          category: "issues",
          badge: issue.identifier,
          badgeColor: STATUS_COLORS[issue.status],
          action: () => {
            useWorkspaceStore.getState().setActiveIssue(issue.id);
            openPanel("issue", issue.id, issue.identifier);
          },
        }));

      return [{ id: "all-issues", label: "All Issues", items: allIssues }];
    }

    if (commandPaletteMode === "page") {
      // Show all pages
      const allPages: CommandItem[] = Object.values(pages)
        .filter((p) => !p.deletedAt)
        .slice(0, 20)
        .map((page) => ({
          id: `page-${page.id}`,
          label: page.title,
          description: page.type !== "note" ? page.type : undefined,
          icon: (
            <span style={{ fontSize: "14px" }}>
              {page.emoji ?? PAGE_TYPE_ICONS[page.type as PageType]}
            </span>
          ),
          category: "pages",
          action: () => {
            openPanel("page", page.id, page.title);
            useWorkspaceStore.getState().setActivePage(page.id);
          },
        }));

      return [{ id: "all-pages", label: "All Pages", items: allPages }];
    }

    return staticCommands;
  }, [
    commandPaletteQuery,
    commandPaletteMode,
    staticCommands,
    searchResults,
    recentPages,
    recentIssues,
    pages,
    issues,
    openPanel,
  ]);

  // Flat list of all visible items for keyboard nav
  const flatItems = useMemo(
    () => visibleGroups.flatMap((g) => g.items),
    [visibleGroups],
  );

  // Reset selection when groups change
  useEffect(() => {
    setSelectedIndex(0);
  }, [visibleGroups]);

  // Focus input when opened
  useEffect(() => {
    if (commandPaletteOpen) {
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [commandPaletteOpen]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((i) => Math.min(i + 1, flatItems.length - 1));
          break;

        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex((i) => Math.max(i - 1, 0));
          break;

        case "Enter":
          e.preventDefault();
          if (flatItems[selectedIndex]) {
            flatItems[selectedIndex]!.action();
            closeCommandPalette();
          }
          break;

        case "Escape":
          e.preventDefault();
          closeCommandPalette();
          break;

        case "Tab":
          e.preventDefault();
          // Cycle through modes
          {
            const modes: Array<typeof commandPaletteMode> = [
              "command",
              "search",
              "issue",
              "page",
            ];
            const idx = modes.indexOf(commandPaletteMode);
            const next = modes[(idx + 1) % modes.length]!;
            setCommandPaletteMode(next);
            setCommandPaletteQuery("");
          }
          break;
      }
    },
    [
      flatItems,
      selectedIndex,
      closeCommandPalette,
      commandPaletteMode,
      setCommandPaletteMode,
      setCommandPaletteQuery,
    ],
  );

  // Handle query change — detect mode prefixes
  const handleQueryChange = useCallback(
    (value: string) => {
      // Mode triggers via prefix
      if (value.startsWith(">")) {
        setCommandPaletteMode("command");
        setCommandPaletteQuery(value.slice(1));
        return;
      }
      if (value.startsWith("#")) {
        setCommandPaletteMode("issue");
        setCommandPaletteQuery(value.slice(1));
        return;
      }
      if (value.startsWith("@")) {
        setCommandPaletteMode("page");
        setCommandPaletteQuery(value.slice(1));
        return;
      }
      setCommandPaletteQuery(value);
    },
    [setCommandPaletteMode, setCommandPaletteQuery],
  );

  if (!commandPaletteOpen) return null;

  const modeConfig = MODE_CONFIG[commandPaletteMode];

  return (
    <div className="command-palette-backdrop" onClick={closeCommandPalette}>
      <div
        className="command-palette animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Command palette"
        aria-modal="true"
      >
        {/* Input */}
        <div className="command-input-wrapper">
          <Search
            size={16}
            style={{ color: "var(--color-text-tertiary)", flexShrink: 0 }}
          />

          {/* Mode pill */}
          <button
            type="button"
            onClick={() => {
              const modes: Array<typeof commandPaletteMode> = [
                "command",
                "search",
                "issue",
                "page",
              ];
              const idx = modes.indexOf(commandPaletteMode);
              const next = modes[(idx + 1) % modes.length]!;
              setCommandPaletteMode(next);
              setCommandPaletteQuery("");
              inputRef.current?.focus();
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              padding: "2px 8px",
              background: "var(--color-accent-subtle)",
              color: "var(--color-accent)",
              border: "1px solid var(--color-accent-subtle)",
              borderRadius: "var(--radius-full)",
              fontSize: "11px",
              fontWeight: 600,
              cursor: "pointer",
              flexShrink: 0,
              transition: "background var(--duration-fast)",
            }}
            title="Press Tab to cycle modes"
          >
            {modeConfig.icon} {modeConfig.label}
          </button>

          <input
            ref={inputRef}
            className="command-input"
            placeholder={modeConfig.placeholder}
            value={commandPaletteQuery}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />

          {commandPaletteQuery && (
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={() => {
                setCommandPaletteQuery("");
                inputRef.current?.focus();
              }}
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Results */}
        <div
          className="command-results"
          role="listbox"
          aria-label="Command results"
        >
          {visibleGroups.length === 0 && commandPaletteQuery.trim() ? (
            <div
              style={{
                padding: "32px",
                textAlign: "center",
                color: "var(--color-text-tertiary)",
                fontSize: "var(--text-sm)",
              }}
            >
              No results for "{commandPaletteQuery}"
            </div>
          ) : visibleGroups.length === 0 ? (
            <div
              style={{
                padding: "24px",
                textAlign: "center",
                color: "var(--color-text-tertiary)",
                fontSize: "var(--text-sm)",
              }}
            >
              Start typing to search…
            </div>
          ) : (
            visibleGroups.map((group) => {
              if (group.items.length === 0) return null;

              let itemOffset = 0;
              for (const g of visibleGroups) {
                if (g.id === group.id) break;
                itemOffset += g.items.length;
              }

              return (
                <div key={group.id}>
                  <div className="command-group-label">{group.label}</div>
                  {group.items.map((item, idx) => {
                    const globalIdx = itemOffset + idx;
                    return (
                      <CommandItemRow
                        key={item.id}
                        item={item}
                        isSelected={selectedIndex === globalIdx}
                        onSelect={() => {
                          item.action();
                          closeCommandPalette();
                        }}
                        onHover={() => setSelectedIndex(globalIdx)}
                      />
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="command-footer">
          <span className="command-hint">
            <kbd>↑</kbd>
            <kbd>↓</kbd> navigate
          </span>
          <span className="command-hint">
            <kbd>↵</kbd> open
          </span>
          <span className="command-hint">
            <kbd>Tab</kbd> switch mode
          </span>
          <span className="command-hint">
            <kbd>Esc</kbd> close
          </span>
          <span style={{ marginLeft: "auto", opacity: 0.5 }}>
            {flatItems.length} results
          </span>
        </div>
      </div>
    </div>
  );
}
