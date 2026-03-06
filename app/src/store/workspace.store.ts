// =============================================================================
// Theo — Workspace Store
// Manages workspace state, navigation, and global UI state
// =============================================================================

import type {
    AppSettings,
    Canvas,
    ColorTheme,
    ContextMenu,
    FontSize,
    Issue,
    IssueLabel,
    IssueStatus,
    NavigationPanel,
    Page,
    PageTreeNode,
    PanelType,
    Project,
    Snippet,
    ToastMessage,
    ULID,
    Workspace,
} from "@/types";
import { ulid } from "ulid";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

// ---------------------------------------------------------------------------
// Default Settings
// ---------------------------------------------------------------------------

const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  fontSize: "default",
  accentColor: "#F59E0B",
  showLineNumbers: true,
  tabSize: 2,
  vimMode: false,
  autoSaveIntervalMs: 2000,
  spellCheck: false,
  reduceMotion: false,
  sidebarWidth: 240,
};

// ---------------------------------------------------------------------------
// Accent color helpers
// ---------------------------------------------------------------------------

/**
 * Given a hex accent color, derive the full set of CSS custom properties
 * needed by the design system and inject them on <html>.
 *
 * We compute lighter/darker variants by parsing the hex and adjusting
 * lightness rather than hard-coding per-palette overrides.
 */
function applyAccentColor(hex: string | undefined | null): void {
  // Guard: fall back to default amber if called with an invalid/missing value.
  // This happens when rehydrating a store snapshot that was saved before
  // accentColor was added to AppSettings.
  if (!hex || typeof hex !== "string" || !/^#[0-9a-fA-F]{3,6}$/.test(hex)) {
    hex = DEFAULT_SETTINGS.accentColor;
  }

  const root = document.documentElement;

  // Parse hex → r, g, b (support both #RGB and #RRGGBB)
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);

  // Lighten by mixing with white
  const lighten = (amount: number) => {
    const lr = Math.round(r + (255 - r) * amount);
    const lg = Math.round(g + (255 - g) * amount);
    const lb = Math.round(b + (255 - b) * amount);
    return `rgb(${lr},${lg},${lb})`;
  };

  // Darken by mixing with black
  const darken = (amount: number) => {
    const dr = Math.round(r * (1 - amount));
    const dg = Math.round(g * (1 - amount));
    const db = Math.round(b * (1 - amount));
    return `rgb(${dr},${dg},${db})`;
  };

  root.style.setProperty("--color-accent", hex);
  root.style.setProperty("--color-accent-hover", lighten(0.12));
  root.style.setProperty("--color-accent-active", darken(0.15));
  root.style.setProperty("--color-accent-subtle", `rgba(${r},${g},${b},0.12)`);
  root.style.setProperty("--color-accent-muted", `rgba(${r},${g},${b},0.06)`);
  root.style.setProperty("--color-border-focus", hex);
  root.style.setProperty(
    "--shadow-focus",
    `0 0 0 2px rgba(${r},${g},${b},0.4)`,
  );
  // status-in-progress follows the accent
  root.style.setProperty("--color-status-in-progress", hex);
  // bg-selected follows the accent
  root.style.setProperty("--color-bg-selected", `rgba(${r},${g},${b},0.12)`);
}

// ---------------------------------------------------------------------------
// Store Shape
// ---------------------------------------------------------------------------

interface WorkspaceState {
  // ---- Workspace ----
  workspaces: Workspace[];
  activeWorkspaceId: ULID | null;

  // ---- Pages ----
  pages: Record<ULID, Page>;
  pageTree: PageTreeNode[];
  activePageId: ULID | null;
  expandedPageIds: Set<ULID>;

  // ---- Issues ----
  issues: Record<ULID, Issue>;
  labels: Record<ULID, IssueLabel>;
  activeIssueId: ULID | null;
  issueFilters: IssueFilters;

  // ---- Projects ----
  projects: Record<ULID, Project>;
  activeProjectId: ULID | null;

  // ---- Snippets ----
  snippets: Record<ULID, Snippet>;
  activeSnippetId: ULID | null;

  // ---- Canvases ----
  canvases: Record<ULID, Canvas>;
  activeCanvasId: ULID | null;

  // ---- Navigation ----
  navigationStack: NavigationPanel[];
  navigationIndex: number;
  activePanel: NavigationPanel | null;
  sidebarCollapsed: boolean;
  rightPanelOpen: boolean;
  rightPanelContent: "backlinks" | "references" | "info" | null;

  // ---- Command Palette ----
  commandPaletteOpen: boolean;
  commandPaletteQuery: string;
  commandPaletteMode: "command" | "search" | "issue" | "page";

  // ---- UI State ----
  toasts: ToastMessage[];
  contextMenu: ContextMenu | null;
  isLoading: boolean;
  loadingMessage?: string;

  // ---- Settings ----
  settings: AppSettings;

  // ---- Search ----
  recentSearches: string[];
  recentPages: ULID[];
  recentIssues: ULID[];
}

interface IssueFilters {
  status: IssueStatus[];
  priority: string[];
  assigneeIds: ULID[];
  labelIds: ULID[];
  projectId: ULID | null;
  searchQuery: string;
}

interface WorkspaceActions {
  // ---- Workspace ----
  setWorkspaces: (workspaces: Workspace[]) => void;
  setActiveWorkspace: (id: ULID) => void;
  upsertWorkspace: (workspace: Workspace) => void;
  removeWorkspace: (id: ULID) => void;

  // ---- Pages ----
  setPages: (pages: Page[]) => void;
  setPageTree: (tree: PageTreeNode[]) => void;
  setActivePage: (id: ULID | null) => void;
  upsertPage: (page: Page) => void;
  removePage: (id: ULID) => void;
  togglePageExpanded: (id: ULID) => void;
  setPageExpanded: (id: ULID, expanded: boolean) => void;

  // ---- Issues ----
  setIssues: (issues: Issue[]) => void;
  setActiveIssue: (id: ULID | null) => void;
  upsertIssue: (issue: Issue) => void;
  removeIssue: (id: ULID) => void;
  setIssueFilters: (filters: Partial<IssueFilters>) => void;
  resetIssueFilters: () => void;
  setLabels: (labels: IssueLabel[]) => void;
  upsertLabel: (label: IssueLabel) => void;

  // ---- Projects ----
  setProjects: (projects: Project[]) => void;
  setActiveProject: (id: ULID | null) => void;
  upsertProject: (project: Project) => void;
  removeProject: (id: ULID) => void;

  // ---- Snippets ----
  setSnippets: (snippets: Snippet[]) => void;
  setActiveSnippet: (id: ULID | null) => void;
  upsertSnippet: (snippet: Snippet) => void;
  removeSnippet: (id: ULID) => void;

  // ---- Canvases ----
  setCanvases: (canvases: Canvas[]) => void;
  setActiveCanvas: (id: ULID | null) => void;
  upsertCanvas: (canvas: Canvas) => void;
  removeCanvas: (id: ULID) => void;

  // ---- Navigation ----
  navigateTo: (panel: NavigationPanel) => void;
  navigateBack: () => void;
  navigateForward: () => void;
  openPanel: (type: PanelType, entityId?: ULID, title?: string) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setRightPanel: (
    open: boolean,
    content?: "backlinks" | "references" | "info" | null,
  ) => void;

  // ---- Command Palette ----
  openCommandPalette: (mode?: WorkspaceState["commandPaletteMode"]) => void;
  closeCommandPalette: () => void;
  setCommandPaletteQuery: (query: string) => void;
  setCommandPaletteMode: (mode: WorkspaceState["commandPaletteMode"]) => void;

  // ---- UI State ----
  addToast: (toast: Omit<ToastMessage, "id"> & { id?: string }) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
  showContextMenu: (menu: ContextMenu) => void;
  hideContextMenu: () => void;
  setLoading: (loading: boolean, message?: string) => void;

  // ---- Settings ----
  updateSettings: (settings: Partial<AppSettings>) => void;
  setTheme: (theme: ColorTheme) => void;
  setFontSize: (fontSize: FontSize) => void;
  setAccentColor: (color: string) => void;
  setSidebarWidth: (width: number) => void;
  resetSettings: () => void;

  // ---- Search / Recents ----
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  addRecentPage: (id: ULID) => void;
  addRecentIssue: (id: ULID) => void;

  // ---- Derived helpers ----
  getActiveWorkspace: () => Workspace | null;
  getActivePage: () => Page | null;
  getActiveIssue: () => Issue | null;
  getActiveProject: () => Project | null;
  getPageById: (id: ULID) => Page | null;
  getIssueById: (id: ULID) => Issue | null;
  getProjectById: (id: ULID) => Project | null;
  getIssuesByProject: (projectId: ULID) => Issue[];
  getFilteredIssues: () => Issue[];
}

type WorkspaceStore = WorkspaceState & WorkspaceActions;

// ---------------------------------------------------------------------------
// Default Issue Filters
// ---------------------------------------------------------------------------

const DEFAULT_ISSUE_FILTERS: IssueFilters = {
  status: [],
  priority: [],
  assigneeIds: [],
  labelIds: [],
  projectId: null,
  searchQuery: "",
};

// ---------------------------------------------------------------------------
// Store Implementation
// ---------------------------------------------------------------------------

export const useWorkspaceStore = create<WorkspaceStore>()(
  persist(
    immer((set, get) => ({
      // ---- Initial State ----
      workspaces: [],
      activeWorkspaceId: null,
      pages: {},
      pageTree: [],
      activePageId: null,
      expandedPageIds: new Set<ULID>(),
      issues: {},
      labels: {},
      activeIssueId: null,
      issueFilters: { ...DEFAULT_ISSUE_FILTERS },
      projects: {},
      activeProjectId: null,
      snippets: {},
      activeSnippetId: null,
      canvases: {},
      activeCanvasId: null,
      navigationStack: [],
      navigationIndex: -1,
      activePanel: null,
      sidebarCollapsed: false,
      rightPanelOpen: false,
      rightPanelContent: null,
      commandPaletteOpen: false,
      commandPaletteQuery: "",
      commandPaletteMode: "command",
      toasts: [],
      contextMenu: null,
      isLoading: false,
      loadingMessage: undefined,
      settings: { ...DEFAULT_SETTINGS },
      recentSearches: [],
      recentPages: [],
      recentIssues: [],

      // ================================================================
      // WORKSPACE ACTIONS
      // ================================================================

      setWorkspaces: (workspaces) =>
        set((state) => {
          state.workspaces = workspaces;
        }),

      setActiveWorkspace: (id) =>
        set((state) => {
          state.activeWorkspaceId = id;
        }),

      upsertWorkspace: (workspace) =>
        set((state) => {
          const idx = state.workspaces.findIndex((w) => w.id === workspace.id);
          if (idx >= 0) {
            state.workspaces[idx] = workspace;
          } else {
            state.workspaces.push(workspace);
          }
        }),

      removeWorkspace: (id) =>
        set((state) => {
          state.workspaces = state.workspaces.filter((w) => w.id !== id);
          if (state.activeWorkspaceId === id) {
            state.activeWorkspaceId = state.workspaces[0]?.id ?? null;
          }
        }),

      // ================================================================
      // PAGE ACTIONS
      // ================================================================

      setPages: (pages) =>
        set((state) => {
          state.pages = {};
          for (const page of pages) {
            state.pages[page.id] = page;
          }
        }),

      setPageTree: (tree) =>
        set((state) => {
          state.pageTree = tree;
        }),

      setActivePage: (id) =>
        set((state) => {
          state.activePageId = id;
          if (id) {
            // Add to recents (front of queue, max 20)
            state.recentPages = [
              id,
              ...state.recentPages.filter((p) => p !== id),
            ].slice(0, 20);
          }
        }),

      upsertPage: (page) =>
        set((state) => {
          state.pages[page.id] = page;
        }),

      removePage: (id) =>
        set((state) => {
          delete state.pages[id];
          if (state.activePageId === id) {
            state.activePageId = null;
          }
          state.recentPages = state.recentPages.filter((p) => p !== id);
        }),

      togglePageExpanded: (id) =>
        set((state) => {
          if (state.expandedPageIds.has(id)) {
            state.expandedPageIds.delete(id);
          } else {
            state.expandedPageIds.add(id);
          }
        }),

      setPageExpanded: (id, expanded) =>
        set((state) => {
          if (expanded) {
            state.expandedPageIds.add(id);
          } else {
            state.expandedPageIds.delete(id);
          }
        }),

      // ================================================================
      // ISSUE ACTIONS
      // ================================================================

      setIssues: (issues) =>
        set((state) => {
          state.issues = {};
          for (const issue of issues) {
            state.issues[issue.id] = issue;
          }
        }),

      setActiveIssue: (id) =>
        set((state) => {
          state.activeIssueId = id;
          if (id) {
            state.recentIssues = [
              id,
              ...state.recentIssues.filter((i) => i !== id),
            ].slice(0, 20);
          }
        }),

      upsertIssue: (issue) =>
        set((state) => {
          state.issues[issue.id] = issue;
        }),

      removeIssue: (id) =>
        set((state) => {
          delete state.issues[id];
          if (state.activeIssueId === id) {
            state.activeIssueId = null;
          }
          state.recentIssues = state.recentIssues.filter((i) => i !== id);
        }),

      setIssueFilters: (filters) =>
        set((state) => {
          state.issueFilters = { ...state.issueFilters, ...filters };
        }),

      resetIssueFilters: () =>
        set((state) => {
          state.issueFilters = { ...DEFAULT_ISSUE_FILTERS };
        }),

      setLabels: (labels) =>
        set((state) => {
          state.labels = {};
          for (const label of labels) {
            state.labels[label.id] = label;
          }
        }),

      upsertLabel: (label) =>
        set((state) => {
          state.labels[label.id] = label;
        }),

      // ================================================================
      // PROJECT ACTIONS
      // ================================================================

      setProjects: (projects) =>
        set((state) => {
          state.projects = {};
          for (const project of projects) {
            state.projects[project.id] = project;
          }
        }),

      setActiveProject: (id) =>
        set((state) => {
          state.activeProjectId = id;
        }),

      upsertProject: (project) =>
        set((state) => {
          state.projects[project.id] = project;
        }),

      removeProject: (id) =>
        set((state) => {
          delete state.projects[id];
          if (state.activeProjectId === id) {
            state.activeProjectId = null;
          }
        }),

      // ================================================================
      // SNIPPET ACTIONS
      // ================================================================

      setSnippets: (snippets) =>
        set((state) => {
          state.snippets = {};
          for (const snippet of snippets) {
            state.snippets[snippet.id] = snippet;
          }
        }),

      setActiveSnippet: (id) =>
        set((state) => {
          state.activeSnippetId = id;
        }),

      upsertSnippet: (snippet) =>
        set((state) => {
          state.snippets[snippet.id] = snippet;
        }),

      removeSnippet: (id) =>
        set((state) => {
          delete state.snippets[id];
          if (state.activeSnippetId === id) {
            state.activeSnippetId = null;
          }
        }),

      // ================================================================
      // CANVAS ACTIONS
      // ================================================================

      setCanvases: (canvases) =>
        set((state) => {
          state.canvases = {};
          for (const canvas of canvases) {
            state.canvases[canvas.id] = canvas;
          }
        }),

      setActiveCanvas: (id) =>
        set((state) => {
          state.activeCanvasId = id;
        }),

      upsertCanvas: (canvas) =>
        set((state) => {
          state.canvases[canvas.id] = canvas;
        }),

      removeCanvas: (id) =>
        set((state) => {
          delete state.canvases[id];
          if (state.activeCanvasId === id) {
            state.activeCanvasId = null;
          }
        }),

      // ================================================================
      // NAVIGATION ACTIONS
      // ================================================================

      navigateTo: (panel) =>
        set((state) => {
          // Truncate forward history
          state.navigationStack = state.navigationStack.slice(
            0,
            state.navigationIndex + 1,
          );
          state.navigationStack.push(panel);
          state.navigationIndex = state.navigationStack.length - 1;
          state.activePanel = panel;
        }),

      navigateBack: () =>
        set((state) => {
          if (state.navigationIndex > 0) {
            state.navigationIndex -= 1;
            const panel = state.navigationStack[state.navigationIndex] ?? null;
            state.activePanel = panel;
            // Sync activePageId with the panel we're navigating back to
            if (panel?.type === "page" && panel.entityId) {
              state.activePageId = panel.entityId;
            } else {
              state.activePageId = null;
            }
          }
        }),

      navigateForward: () =>
        set((state) => {
          if (state.navigationIndex < state.navigationStack.length - 1) {
            state.navigationIndex += 1;
            const panel = state.navigationStack[state.navigationIndex] ?? null;
            state.activePanel = panel;
            // Sync activePageId with the panel we're navigating forward to
            if (panel?.type === "page" && panel.entityId) {
              state.activePageId = panel.entityId;
            } else {
              state.activePageId = null;
            }
          }
        }),

      openPanel: (type, entityId, title) => {
        const panel: NavigationPanel = {
          id: ulid(),
          type,
          entityId,
          title,
        };
        // Clear the active page when navigating away from a page panel so the
        // sidebar never shows two items highlighted simultaneously.
        if (type !== "page") {
          set((state) => {
            state.activePageId = null;
          });
        }
        get().navigateTo(panel);
      },

      setSidebarCollapsed: (collapsed) =>
        set((state) => {
          state.sidebarCollapsed = collapsed;
        }),

      toggleSidebar: () =>
        set((state) => {
          state.sidebarCollapsed = !state.sidebarCollapsed;
        }),

      setRightPanel: (open, content = null) =>
        set((state) => {
          state.rightPanelOpen = open;
          state.rightPanelContent = content ?? null;
        }),

      // ================================================================
      // COMMAND PALETTE ACTIONS
      // ================================================================

      openCommandPalette: (mode = "command") =>
        set((state) => {
          state.commandPaletteOpen = true;
          state.commandPaletteMode = mode;
          state.commandPaletteQuery = "";
        }),

      closeCommandPalette: () =>
        set((state) => {
          state.commandPaletteOpen = false;
          state.commandPaletteQuery = "";
        }),

      setCommandPaletteQuery: (query) =>
        set((state) => {
          state.commandPaletteQuery = query;
        }),

      setCommandPaletteMode: (mode) =>
        set((state) => {
          state.commandPaletteMode = mode;
        }),

      // ================================================================
      // UI STATE ACTIONS
      // ================================================================

      addToast: (toast) =>
        set((state) => {
          const id = toast.id ?? ulid();
          state.toasts.push({ ...toast, id });
          // Cap at 5 toasts
          if (state.toasts.length > 5) {
            state.toasts = state.toasts.slice(-5);
          }
        }),

      removeToast: (id) =>
        set((state) => {
          state.toasts = state.toasts.filter((t) => t.id !== id);
        }),

      clearToasts: () =>
        set((state) => {
          state.toasts = [];
        }),

      showContextMenu: (menu) =>
        set((state) => {
          state.contextMenu = menu;
        }),

      hideContextMenu: () =>
        set((state) => {
          state.contextMenu = null;
        }),

      setLoading: (loading, message) =>
        set((state) => {
          state.isLoading = loading;
          state.loadingMessage = message;
        }),

      // ================================================================
      // SETTINGS ACTIONS
      // ================================================================

      updateSettings: (settings) =>
        set((state) => {
          state.settings = { ...state.settings, ...settings };
        }),

      setTheme: (theme) =>
        set((state) => {
          state.settings.theme = theme;
          // Apply theme to document
          const html = document.documentElement;
          html.classList.remove("dark", "light");
          if (theme !== "auto") {
            html.classList.add(theme);
          } else {
            const prefersDark = window.matchMedia(
              "(prefers-color-scheme: dark)",
            ).matches;
            html.classList.add(prefersDark ? "dark" : "light");
          }
        }),

      setFontSize: (fontSize) =>
        set((state) => {
          state.settings.fontSize = fontSize;
        }),

      setAccentColor: (color) =>
        set((state) => {
          state.settings.accentColor = color;
          applyAccentColor(color);
        }),

      setSidebarWidth: (width) =>
        set((state) => {
          state.settings.sidebarWidth = Math.max(180, Math.min(480, width));
        }),

      resetSettings: () =>
        set((state) => {
          state.settings = { ...DEFAULT_SETTINGS };
          applyAccentColor(DEFAULT_SETTINGS.accentColor);
        }),

      // ================================================================
      // SEARCH / RECENTS ACTIONS
      // ================================================================

      addRecentSearch: (query) =>
        set((state) => {
          state.recentSearches = [
            query,
            ...state.recentSearches.filter((s) => s !== query),
          ].slice(0, 10);
        }),

      clearRecentSearches: () =>
        set((state) => {
          state.recentSearches = [];
        }),

      addRecentPage: (id) =>
        set((state) => {
          state.recentPages = [
            id,
            ...state.recentPages.filter((p) => p !== id),
          ].slice(0, 20);
        }),

      addRecentIssue: (id) =>
        set((state) => {
          state.recentIssues = [
            id,
            ...state.recentIssues.filter((i) => i !== id),
          ].slice(0, 20);
        }),

      // ================================================================
      // DERIVED HELPERS (non-mutating, read from current state)
      // ================================================================

      getActiveWorkspace: () => {
        const { workspaces, activeWorkspaceId } = get();
        if (!activeWorkspaceId) return null;
        return workspaces.find((w) => w.id === activeWorkspaceId) ?? null;
      },

      getActivePage: () => {
        const { pages, activePageId } = get();
        if (!activePageId) return null;
        return pages[activePageId] ?? null;
      },

      getActiveIssue: () => {
        const { issues, activeIssueId } = get();
        if (!activeIssueId) return null;
        return issues[activeIssueId] ?? null;
      },

      getActiveProject: () => {
        const { projects, activeProjectId } = get();
        if (!activeProjectId) return null;
        return projects[activeProjectId] ?? null;
      },

      getPageById: (id) => {
        return get().pages[id] ?? null;
      },

      getIssueById: (id) => {
        return get().issues[id] ?? null;
      },

      getProjectById: (id) => {
        return get().projects[id] ?? null;
      },

      getIssuesByProject: (projectId) => {
        return Object.values(get().issues).filter(
          (i) => i.projectId === projectId && !i.deletedAt,
        );
      },

      getFilteredIssues: () => {
        const { issues, issueFilters } = get();
        let result = Object.values(issues).filter((i) => !i.deletedAt);

        if (issueFilters.status.length > 0) {
          result = result.filter((i) => issueFilters.status.includes(i.status));
        }
        if (issueFilters.priority.length > 0) {
          result = result.filter((i) =>
            issueFilters.priority.includes(i.priority),
          );
        }
        if (issueFilters.assigneeIds.length > 0) {
          result = result.filter(
            (i) =>
              i.assigneeId && issueFilters.assigneeIds.includes(i.assigneeId),
          );
        }
        if (issueFilters.labelIds.length > 0) {
          result = result.filter((i) =>
            issueFilters.labelIds.some((l) => i.labelIds.includes(l)),
          );
        }
        if (issueFilters.projectId) {
          result = result.filter((i) => i.projectId === issueFilters.projectId);
        }
        if (issueFilters.searchQuery) {
          const q = issueFilters.searchQuery.toLowerCase();
          result = result.filter(
            (i) =>
              i.title.toLowerCase().includes(q) ||
              i.identifier.toLowerCase().includes(q),
          );
        }

        return result.sort((a, b) => a.sortOrder - b.sortOrder);
      },
    })),
    {
      name: "theo-workspace-store",
      // Only persist settings and recents — entity data comes from DB
      partialize: (state) => ({
        settings: state.settings,
        activeWorkspaceId: state.activeWorkspaceId,
        activeProjectId: state.activeProjectId,
        expandedPageIds: Array.from(state.expandedPageIds),
        sidebarCollapsed: state.sidebarCollapsed,
        recentSearches: state.recentSearches,
        recentPages: state.recentPages,
        recentIssues: state.recentIssues,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<WorkspaceState> & {
          expandedPageIds?: ULID[];
        };
        return {
          ...current,
          ...p,
          // Always deep-merge settings so new fields added after a user's
          // first run get their default values instead of being undefined.
          settings: {
            ...DEFAULT_SETTINGS,
            ...(p.settings ?? {}),
          },
          // Rehydrate Set from array
          expandedPageIds: new Set<ULID>(p.expandedPageIds ?? []),
        };
      },
    },
  ),
);

// ---------------------------------------------------------------------------
// Selector hooks (optimized — prevent unnecessary re-renders)
// ---------------------------------------------------------------------------

export const useActiveWorkspace = () =>
  useWorkspaceStore(
    (s) => s.workspaces.find((w) => w.id === s.activeWorkspaceId) ?? null,
  );

export const useActivePage = () =>
  useWorkspaceStore((s) =>
    s.activePageId ? (s.pages[s.activePageId] ?? null) : null,
  );

export const useActiveIssue = () =>
  useWorkspaceStore((s) =>
    s.activeIssueId ? (s.issues[s.activeIssueId] ?? null) : null,
  );

export const useActiveProject = () =>
  useWorkspaceStore((s) =>
    s.activeProjectId ? (s.projects[s.activeProjectId] ?? null) : null,
  );

export const useSettings = () => useWorkspaceStore((s) => s.settings);

export const useCommandPalette = () =>
  useWorkspaceStore((s) => ({
    open: s.commandPaletteOpen,
    query: s.commandPaletteQuery,
    mode: s.commandPaletteMode,
  }));

export const useNavigation = () =>
  useWorkspaceStore((s) => ({
    activePanel: s.activePanel,
    canGoBack: s.navigationIndex > 0,
    canGoForward: s.navigationIndex < s.navigationStack.length - 1,
  }));

export const useToasts = () => useWorkspaceStore((s) => s.toasts);

export const useContextMenu = () => useWorkspaceStore((s) => s.contextMenu);
