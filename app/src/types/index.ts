// =============================================================================
// Theo — Core Domain Types
// =============================================================================

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

export type ULID = string;
export type UnixMs = number;
export type ISODate = string;

// ---------------------------------------------------------------------------
// Workspace
// ---------------------------------------------------------------------------

export interface Workspace {
  id: ULID;
  name: string;
  slug: string;
  description?: string;
  iconEmoji?: string;
  color?: string;
  createdAt: UnixMs;
  updatedAt: UnixMs;
}

// ---------------------------------------------------------------------------
// Pages / Notes
// ---------------------------------------------------------------------------

export type PageType =
  | "note"
  | "adr"
  | "rfc"
  | "runbook"
  | "api-doc"
  | "db-schema"
  | "system-design"
  | "meeting"
  | "daily"
  | "snippet-page";

export type PageStatus =
  | "draft"
  | "review"
  | "final"
  | "accepted"
  | "rejected"
  | "deprecated";

export interface Page {
  id: ULID;
  workspaceId: ULID;
  parentId: ULID | null;
  type: PageType;
  title: string;
  slug: string;
  emoji?: string;
  status?: PageStatus;
  content: string; // Yjs-serialized or raw Markdown
  contentText?: string; // FTS-ready plain text
  isPinned: boolean;
  isFavorite: boolean;
  isArchived: boolean;
  position: number;
  depth: number;
  tags: string[];
  metadata: Record<string, unknown>;
  createdAt: UnixMs;
  updatedAt: UnixMs;
  deletedAt: UnixMs | null;
}

export interface PageTreeNode {
  page: Page;
  children: PageTreeNode[];
}

export interface Backlink {
  sourcePageId: ULID;
  sourcePageTitle: string;
  sourcePageEmoji?: string;
  context: string; // surrounding text snippet
}

// ---------------------------------------------------------------------------
// Issues
// ---------------------------------------------------------------------------

export type IssueStatus =
  | "backlog"
  | "todo"
  | "in-progress"
  | "in-review"
  | "done"
  | "cancelled";

export type IssuePriority = "urgent" | "high" | "medium" | "low" | "none";

export interface IssueLabel {
  id: ULID;
  workspaceId: ULID;
  name: string;
  color: string;
  description?: string;
}

export interface Issue {
  id: ULID;
  workspaceId: ULID;
  projectId: ULID | null;
  parentId: ULID | null; // for sub-issues
  number: number; // human-readable sequential number
  identifier: string; // e.g. "PRJ-42"
  title: string;
  status: IssueStatus;
  priority: IssuePriority;
  assigneeId: ULID | null;
  pageId: ULID | null; // linked full-page description
  labelIds: ULID[];
  estimate?: number; // story points
  dueDate?: UnixMs;
  completedAt?: UnixMs;
  sortOrder: number;
  metadata: Record<string, unknown>;
  createdAt: UnixMs;
  updatedAt: UnixMs;
  deletedAt: UnixMs | null;
}

export interface IssueWithRelations extends Issue {
  labels: IssueLabel[];
  page: Page | null;
  subIssues: Issue[];
  linkedIssues: IssueLink[];
}

export interface IssueLink {
  id: ULID;
  sourceIssueId: ULID;
  targetIssueId: ULID;
  linkType: "blocks" | "is-blocked-by" | "relates-to" | "duplicates";
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export type ProjectStatus =
  | "planning"
  | "active"
  | "paused"
  | "completed"
  | "archived";

export interface Project {
  id: ULID;
  workspaceId: ULID;
  name: string;
  identifier: string; // short key like "PRJ", "AUTH"
  description?: string;
  status: ProjectStatus;
  color?: string;
  iconEmoji?: string;
  pageId: ULID | null; // linked project doc page
  leadId: ULID | null;
  startDate?: UnixMs;
  targetDate?: UnixMs;
  metadata: Record<string, unknown>;
  createdAt: UnixMs;
  updatedAt: UnixMs;
  deletedAt: UnixMs | null;
}

// ---------------------------------------------------------------------------
// Snippets
// ---------------------------------------------------------------------------

export interface Snippet {
  id: ULID;
  workspaceId: ULID;
  title: string;
  description?: string;
  content: string;
  language: string;
  tags: string[];
  isFavorite: boolean;
  usageCount: number;
  createdAt: UnixMs;
  updatedAt: UnixMs;
  deletedAt: UnixMs | null;
}

// ---------------------------------------------------------------------------
// Canvas / Whiteboard
// ---------------------------------------------------------------------------

export type CanvasNodeType =
  | "sticky"
  | "shape"
  | "text"
  | "image"
  | "embed-page"
  | "embed-issue"
  | "embed-snippet"
  | "frame"
  | "arrow";

export type ShapeVariant =
  | "rectangle"
  | "rounded-rectangle"
  | "ellipse"
  | "diamond"
  | "triangle"
  | "hexagon"
  | "parallelogram"
  | "cylinder"
  | "cloud";

export interface CanvasNode {
  id: ULID;
  canvasId: ULID;
  type: CanvasNodeType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  label?: string;
  content?: string;
  style: CanvasNodeStyle;
  linkedEntityId?: ULID;
  linkedEntityType?: "page" | "issue" | "snippet";
  metadata: Record<string, unknown>;
  createdAt: UnixMs;
  updatedAt: UnixMs;
}

export interface CanvasEdge {
  id: ULID;
  canvasId: ULID;
  fromNodeId: ULID;
  toNodeId: ULID;
  fromAnchor: "top" | "right" | "bottom" | "left" | "center";
  toAnchor: "top" | "right" | "bottom" | "left" | "center";
  label?: string;
  style: CanvasEdgeStyle;
  metadata: Record<string, unknown>;
  createdAt: UnixMs;
  updatedAt: UnixMs;
}

export interface CanvasNodeStyle {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDash?: number[];
  opacity?: number;
  fontSize?: number;
  fontColor?: string;
  textAlign?: "left" | "center" | "right";
  shapeVariant?: ShapeVariant;
  cornerRadius?: number;
  shadow?: boolean;
}

export interface CanvasEdgeStyle {
  stroke?: string;
  strokeWidth?: number;
  strokeDash?: number[];
  arrowStart?: "none" | "arrow" | "dot" | "diamond";
  arrowEnd?: "none" | "arrow" | "dot" | "diamond";
  curved?: boolean;
  label?: string;
}

export interface Canvas {
  id: ULID;
  workspaceId: ULID;
  pageId: ULID | null;
  title: string;
  description?: string;
  viewportX: number;
  viewportY: number;
  viewportZoom: number;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  thumbnail?: string; // base64 png
  /** Stores raw Excalidraw scene data (elements, appState, files) */
  metadata: Record<string, unknown>;
  createdAt: UnixMs;
  updatedAt: UnixMs;
  deletedAt: UnixMs | null;
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

export type SearchResultType = "page" | "issue" | "snippet" | "canvas";

export interface SearchResult {
  id: ULID;
  type: SearchResultType;
  title: string;
  subtitle?: string;
  emoji?: string;
  highlight?: string; // matched text excerpt with <mark> tags
  score: number;
  breadcrumb: string[];
  updatedAt: UnixMs;
}

export interface SearchQuery {
  query: string;
  types?: SearchResultType[];
  workspaceId?: ULID;
  limit?: number;
  offset?: number;
}

// ---------------------------------------------------------------------------
// Command Palette
// ---------------------------------------------------------------------------

export type CommandCategory =
  | "navigation"
  | "creation"
  | "action"
  | "search"
  | "settings"
  | "issue-action"
  | "page-action";

export interface Command {
  id: string;
  label: string;
  description?: string;
  icon?: string; // lucide icon name
  category: CommandCategory;
  shortcut?: string[];
  keywords?: string[];
  action: () => void | Promise<void>;
  isEnabled?: () => boolean;
  isVisible?: () => boolean;
}

export interface CommandGroup {
  id: string;
  label: string;
  commands: Command[];
  priority: number;
}

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

export type PanelType =
  | "home"
  | "page"
  | "issue"
  | "issue-list"
  | "kanban"
  | "canvas"
  | "snippets"
  | "graph"
  | "settings"
  | "inbox"
  | "calendar";

export interface NavigationPanel {
  id: string;
  type: PanelType;
  entityId?: ULID;
  title?: string;
}

export interface SidebarSection {
  id: string;
  label: string;
  isExpanded: boolean;
  order: number;
}

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------

export interface Tag {
  id: ULID;
  workspaceId: ULID;
  name: string;
  color: string;
  usageCount: number;
  createdAt: UnixMs;
}

// ---------------------------------------------------------------------------
// ADR / RFC Specific Metadata
// ---------------------------------------------------------------------------

export interface AdrMetadata {
  adrNumber: number; // e.g. 008
  deciders?: string[];
  supersededBy?: ULID;
  supersedes?: ULID;
}

export interface RfcMetadata {
  rfcNumber: number;
  authors: string[];
  champion?: string;
  trackingIssueId?: ULID;
}

export interface RunbookMetadata {
  service: string;
  severity: "P0" | "P1" | "P2" | "P3";
  owner?: string;
  lastTestedAt?: UnixMs;
  estimatedDuration?: number; // minutes
}

// ---------------------------------------------------------------------------
// Yjs / Sync
// ---------------------------------------------------------------------------

export interface YjsDocumentMeta {
  docId: string;
  entityType: "page" | "canvas";
  entityId: ULID;
  clientId: number;
  vector: Record<string, number>;
  pendingUpdates: number;
  lastSyncedAt: UnixMs | null;
}

// ---------------------------------------------------------------------------
// App Settings
// ---------------------------------------------------------------------------

export type ColorTheme = "dark" | "light" | "auto";
export type FontSize = "compact" | "default" | "comfortable";

export interface AppSettings {
  theme: ColorTheme;
  fontSize: FontSize;
  accentColor: string;
  showLineNumbers: boolean;
  tabSize: number;
  vimMode: boolean;
  autoSaveIntervalMs: number;
  spellCheck: boolean;
  reduceMotion: boolean;
  sidebarWidth: number;
  defaultWorkspaceId?: ULID;
}

export interface KeyboardShortcut {
  id: string;
  description: string;
  keys: string[];
  context: "global" | "editor" | "canvas" | "issue-list" | "kanban";
  isCustomizable: boolean;
}

// ---------------------------------------------------------------------------
// Notifications / Inbox
// ---------------------------------------------------------------------------

export type NotificationType =
  | "mention"
  | "issue-assigned"
  | "issue-status-changed"
  | "comment"
  | "linked";

export interface Notification {
  id: ULID;
  type: NotificationType;
  title: string;
  body?: string;
  entityType: "page" | "issue";
  entityId: ULID;
  isRead: boolean;
  createdAt: UnixMs;
}

// ---------------------------------------------------------------------------
// IPC — Tauri Command Payloads
// ---------------------------------------------------------------------------

export interface IpcResult<T> {
  data: T;
  error: null;
}

export interface IpcError {
  data: null;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type IpcResponse<T> = IpcResult<T> | IpcError;

// ---------------------------------------------------------------------------
// UI State
// ---------------------------------------------------------------------------

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "warning" | "info";
  title: string;
  description?: string;
  durationMs?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: string;
  shortcut?: string[];
  danger?: boolean;
  disabled?: boolean;
  separator?: boolean;
  submenu?: ContextMenuItem[];
  action?: () => void;
}

export interface ContextMenu {
  x: number;
  y: number;
  items: ContextMenuItem[];
}

// ---------------------------------------------------------------------------
// Re-exports for convenience
// ---------------------------------------------------------------------------

export type {
    Canvas as DevOsCanvas,
    Issue as DevOsIssue,
    Page as DevOsPage,
    Project as DevOsProject,
    Snippet as DevOsSnippet
};

