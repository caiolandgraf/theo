# DevOS — Developer Workspace OS
## Complete Product Concept

---

> "The tool that thinks like you do."

---

## Table of Contents

1. [Product Vision](#1-product-vision)
2. [Core Features](#2-core-features)
3. [UX Design](#3-ux-design)
4. [Information Architecture](#4-information-architecture)
5. [System Architecture](#5-system-architecture)
6. [Database Model](#6-database-model)
7. [Tech Stack](#7-tech-stack)
8. [MVP Scope](#8-mvp-scope)
9. [Roadmap](#9-roadmap)
10. [Bold Differentiators](#10-bold-differentiators)

---

## 1. Product Vision

DevOS is a local-first, keyboard-native developer workspace that unifies notes, documentation, project management, visual thinking, and dev utilities into a single opinionated tool — where every piece of knowledge is linked, every action is one keystroke away, and the entire system works at the speed of thought. It is not a Swiss Army knife. It is a scalpel: built exclusively for software engineers who are tired of context-switching between five tools to do one job, who treat their second brain with the same rigor they apply to their codebase, and who believe their workspace should be as fast, composable, and programmable as the software they build.

---

## 2. Core Features

Priority legend: 🔴 MVP (v1.0) · 🟡 v1.5 · 🟢 v2.0+

---

### Module 1: Notes & Knowledge Base

| Priority | Feature |
|----------|---------|
| 🔴 | Block-based editor — Markdown as source of truth |
| 🔴 | Nested pages with infinite depth |
| 🔴 | Bidirectional backlinks + backlink panel |
| 🔴 | Inline code with syntax highlighting (50+ languages) |
| 🔴 | Full-page code blocks (tabs for multi-file) |
| 🔴 | Tags and YAML-style frontmatter metadata |
| 🔴 | Quick Capture overlay (global OS shortcut: ⌃⌘Space) |
| 🔴 | Documentation-mode pages (README, API docs, ADR, RFC) |
| 🔴 | Full-text search with fuzzy matching |
| 🟡 | Knowledge graph view (zoomable node graph) |
| 🟡 | Transclusion — embed a block or entire page inline |
| 🟡 | Page templates (ADR, RFC, Runbook, System Design) |
| 🟡 | Version history (per-block diff) |
| 🟢 | AI-assisted summarization and linking suggestions |
| 🟢 | Publish pages as static sites |

**Block types (MVP):**
- Paragraph, Heading 1-3
- Bullet list, Numbered list, Checklist
- Code block (with language selector)
- Inline code
- Blockquote
- Divider
- Image / attachment
- Callout (info, warning, danger, success)
- Table
- Toggle / collapsible
- `[[WikiLink]]` embed
- `/` command menu to insert any block

---

### Module 2: Dev Project Management

| Priority | Feature |
|----------|---------|
| 🔴 | Issues with status (Todo, In Progress, In Review, Done, Cancelled) |
| 🔴 | Priority levels (Urgent, High, Medium, Low, No Priority) |
| 🔴 | Labels and assignees |
| 🔴 | Keyboard-first issue creation (⌘N from any context) |
| 🔴 | List view + Kanban board view |
| 🔴 | Issue ↔ Doc linking (attach notes, ADRs, RFCs to any issue) |
| 🔴 | Backlog management |
| 🟡 | Epics and milestones |
| 🟡 | Sprints (2-week default, configurable) |
| 🟡 | Timeline / Gantt view |
| 🟡 | GitHub/GitLab integration (link PRs, commits, branches) |
| 🟡 | Cycle metrics (velocity, lead time, cycle time) |
| 🟢 | Auto-triage suggestions via AI |
| 🟢 | Slack/Discord notifications |

**Issue anatomy:**
```
Issue ID:    PRJ-142
Title:       Implement JWT refresh token rotation
Status:      In Progress
Priority:    High
Assignee:    @caiocampos
Labels:      [auth] [security] [backend]
Epic:        Authentication v2
Sprint:      Sprint 14
Linked docs: [[RFC-021: Token Strategy]], [[ADR-008: Auth Library]]
Linked PRs:  github.com/org/repo/pull/441
Description: (block-based editor — full notes support)
Comments:    (threaded, inline)
Sub-issues:  PRJ-143, PRJ-144
```

---

### Module 3: Whiteboard & Visual Thinking

| Priority | Feature |
|----------|---------|
| 🔴 | Infinite canvas |
| 🔴 | Shapes (rect, ellipse, diamond, arrow, line) |
| 🔴 | Freehand drawing (pressure-sensitive on supported hardware) |
| 🔴 | Sticky notes + text blocks |
| 🔴 | Connectors (smart snap, orthogonal, curved) |
| 🔴 | Export to SVG and PNG |
| 🟡 | Embed notes, issues, or snippets as live canvas cards |
| 🟡 | Mind map mode (auto-layout tree) |
| 🟡 | Architecture diagram templates (C4, sequence, ERD) |
| 🟡 | Image import and annotation |
| 🟢 | Real-time collaborative canvas (WebRTC) |
| 🟢 | Mermaid / PlantUML render mode |

---

### Module 4: Developer Utilities

| Priority | Feature |
|----------|---------|
| 🔴 | **Snippet Library** — searchable, tagged, syntax-highlighted, copyable in 1 key |
| 🔴 | **ADR pages** — opinionated template with status (Proposed, Accepted, Deprecated, Superseded) |
| 🔴 | **RFC pages** — template with status lifecycle (Draft → Review → Final → Withdrawn) |
| 🔴 | **Runbooks** — step-by-step with checkboxes, inline commands, alert callouts |
| 🟡 | **API Docs** — structured endpoint pages (method, path, params, request/response, examples) |
| 🟡 | **DB Schema Notes** — visual table diagrams + textual column docs |
| 🟡 | **System Design Docs** — free-form page with diagram embed, decision log, tradeoffs section |
| 🟡 | **Env variable manager** — encrypted local store, per-project, `.env` export |
| 🟢 | **HTTP client** (Postman-lite) embedded in API doc pages |
| 🟢 | **Terminal widget** embedded in runbooks |

---

### Module 5: Universal Linking & Knowledge Graph

| Priority | Feature |
|----------|---------|
| 🔴 | Every entity has a stable `devos://` URI |
| 🔴 | `[[wikilink]]` syntax everywhere — notes, issues, snippets, canvases |
| 🔴 | Backlinks panel on every page |
| 🔴 | In-line link previews (hover to peek) |
| 🟡 | Knowledge graph — zoomable, filterable, color-coded by type |
| 🟡 | "Smart Context" panel — when opening an entity, surfaces related items automatically |
| 🟢 | Graph analytics (orphaned notes, clustering, highly-linked hubs) |
| 🟢 | Semantic similarity links (AI-powered "you might also want to link these") |

---

## 3. UX Design

### Design Language

```
Font:           Inter (UI) + JetBrains Mono (code)
Default theme:  Dark (#0D0D0D background, #E8E8E8 text)
Light theme:    Available, but dark is the product's identity
Accent:         Electric indigo (#6366F1) — single accent color
Radius:         4px (sharp but not brutal)
Motion:         Instant or 80ms max. No decorative animations.
Icon style:     Lucide — consistent 1.5px stroke, 16px/20px grid
Density:        Compact by default. Comfortable mode available.
```

The interface is almost invisible. You should not notice the chrome — only the content.

---

### Layout Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  [DevOS]  [workspace picker ▾]                    [⌘K] [avatar] │  ← Header bar (32px)
├────────┬────────────────────────────────────────────────────────┤
│        │  [Tab 1: RFC-021] [Tab 2: PRJ-142 ×] [+]              │  ← Tab bar (36px)
│        ├──────────────────────────────┬─────────────────────────┤
│Sidebar │                              │                         │
│        │   Main Content Area          │   Contextual Panel      │
│(220px) │   (editor / board / canvas)  │   (backlinks / details) │
│        │                              │   (collapsible, 280px)  │
│        │                              │                         │
│        │                              │                         │
├────────┴──────────────────────────────┴─────────────────────────┤
│  [PRJ-142: In Progress]  [5 backlinks]          [Last saved: now]│  ← Status bar (24px)
└─────────────────────────────────────────────────────────────────┘
```

Total chrome: ~92px. The rest is your work.

---

### Sidebar

The sidebar is **contextual** — its contents adapt to the active module without ever changing position. It is never hidden by default, but collapses to a 48px icon rail on ⌘\.

```
┌──────────────────────┐
│ 📁 Projects          │  ← Section header (non-clickable)
│   ▾ backend-api      │
│     ▾ Auth           │
│       RFC-021        │
│       ADR-008        │
│     ▸ Payments       │
│   ▸ frontend-web     │
│                      │
│ 📋 Issues            │
│   My Issues    (12)  │
│   All Issues         │
│   Backlog       (34) │
│                      │
│ 📌 Pinned            │
│   System Design v3   │
│   Sprint 14 Board    │
│                      │
│ 🏷  Tags             │
│   #auth  #perf  #... │
│                      │
│ ─────────────────── │
│ ⚙  Settings          │
│ ?  Help & Shortcuts  │
└──────────────────────┘
```

Sidebar sections are collapsible. Pages within projects are draggable. Right-click any item for a context menu.

---

### Command Palette (⌘K)

The command palette is **the** primary interface. It is not a feature. It is the shell.

```
┌─────────────────────────────────────────────────────┐
│  🔍  Type a command, search pages, or jump to...    │
├─────────────────────────────────────────────────────┤
│  RECENT                                             │
│  📄  RFC-021: Token Strategy             backend-api│
│  🎯  PRJ-142: JWT refresh rotation      In Progress │
│  ✏️   Sprint 14 Board                   backend-api │
│                                                     │
│  ACTIONS                                            │
│  ⌘N   New Page                                     │
│  ⌘⇧N  New Issue                                    │
│  ⌘⇧S  New Snippet                                  │
│  ⌘⇧W  New Canvas                                   │
│                                                     │
│  TYPE TO SEARCH...                                  │
│  Search notes, issues, snippets, canvases           │
└─────────────────────────────────────────────────────┘
```

**Command palette modes** (triggered by prefix):
| Prefix | Mode |
|--------|------|
| (none) | Universal search + recent |
| `>` | Execute command (e.g. `> change theme`) |
| `#` | Search by tag |
| `@` | Search by assignee / mention |
| `!` | Create new issue quickly (`! Fix auth bug p:high`) |
| `/` | Jump to project or section |
| `?` | Help / shortcut lookup |

The palette supports **natural language issue creation**:
`! Implement refresh token rotation p:high l:auth assign:me`
→ Creates issue with parsed priority, label, and assignee.

---

### Key Flows

#### Flow 1: New RFC in 5 keystrokes
1. `⌘K` → open palette
2. Type `new rfc` → select "New RFC Page"
3. Template loads. Cursor is on the title field.
4. Type title, `Tab` to fill in Context section.
5. `⌘S` — auto-saved. `devos://pages/rfc-022` is now live.

#### Flow 2: Create issue from inside a doc
1. Highlight text in a note.
2. `⌘⇧I` → "Create Issue from Selection"
3. Issue is created with the selection as description.
4. A backlink `→ PRJ-145` appears inline in the note.
5. The issue has a backlink `← RFC-021` in its sidebar.

#### Flow 3: Quick Capture from anywhere
1. `⌃⌘Space` (global, works outside the app)
2. A 400px overlay appears at cursor.
3. Type your thought. It goes to an Inbox.
4. `⌘Enter` to save. `Escape` to discard.
5. Inbox items appear in sidebar under "📥 Inbox" for later filing.

#### Flow 4: Triage the backlog
1. `⌘K` → `sprint board` → Enter
2. Backlog column is visible on the left.
3. `J/K` to navigate issues. `Space` to open preview.
4. `S` to change status, `P` to change priority.
5. Drag or `M` to move to sprint.

#### Flow 5: Link a canvas to an issue
1. Open canvas with a system diagram.
2. `⌘K` → `link to issue`
3. Type issue ID or search.
4. The canvas now appears in PRJ-142's "Linked Resources" panel.
5. The issue card on the kanban board shows a 📐 indicator.

---

### Full Keyboard Shortcut Map

```
GLOBAL
  ⌘K              Command palette
  ⌃⌘Space         Quick Capture (global, OS-level)
  ⌘\              Toggle sidebar
  ⌘/              Toggle contextual panel
  ⌘P              Jump to page (fuzzy)
  ⌘⇧F             Global search
  ⌘[  ⌘]          Navigate back / forward (browser-history style)
  ⌘1-5            Switch module (1=Notes, 2=Issues, 3=Canvas, 4=Snippets, 5=Graph)

EDITOR
  ⌘N              New page (in current project)
  ⌘⇧N             New issue
  ⌘⇧S             New snippet
  ⌘⇧W             New canvas
  ⌘Enter          Save and close (in overlays)
  ⌘D              Duplicate block
  ⌘⌥↑/↓          Move block up/down
  ⌘⌥T             Add tag to current page
  [[              Open wikilink picker
  /               Block insert menu
  ⌘⇧I             Create issue from selection
  ⌘⇧L             Create link from selection
  ⌘⇧C             Copy block reference

NAVIGATION
  ⌘T              New tab
  ⌘W              Close tab
  ⌘⇧[/]           Switch tabs left/right
  ⌘⇧E             Toggle split view
  ⌘⌥S             Focus sidebar
  ⌘⌥P             Focus contextual panel

ISSUE BOARD (when focused)
  J/K             Next/previous issue
  Space           Open issue preview
  Enter           Open issue full page
  N               New issue
  S               Change status
  P               Change priority
  A               Change assignee
  L               Edit labels
  M               Move to sprint
  G then B        Go to backlog
  G then S        Go to sprint board
  G then K        Go to kanban

CANVAS (when focused)
  V               Select tool
  H               Hand/pan tool
  R               Rectangle
  E               Ellipse
  D               Diamond
  A               Arrow
  T               Text
  P               Pencil/draw
  ⌘G              Group selection
  ⌘⇧G             Ungroup
  ⌘Z              Undo
  ⌘⇧Z             Redo
  ⌘+/-            Zoom in/out
  ⌘0              Fit to screen
  ⌘E              Export (SVG/PNG dialog)
```

---

### Split View

Activated with `⌘⇧E`. You can split any two entities:

- Note + Note (write RFC while reading ADR)
- Note + Issue (write implementation notes alongside the ticket)
- Note + Canvas (document while diagramming)
- Issue + Canvas (architecture next to the ticket)
- Snippet + Note (code reference alongside docs)

The split is a first-class citizen. Tabs exist independently in each pane. Drag a tab to the other pane to reorganize.

---

### Inline Editing

There is no "edit mode." Click text — it is immediately editable. Click outside — it auto-saves. `⌘Z` undoes since last focus. There is never a "Save" button in the editor. The status bar shows `Saved` with a subtle pulse on write.

---

## 4. Information Architecture

### Entity Hierarchy

```
Workspace
├── Projects (1..n)
│   ├── Pages (1..n, infinitely nested)
│   │   ├── Blocks (1..n, ordered)
│   │   │   └── Block references (transclusion)
│   │   ├── Backlinks
│   │   ├── Tags
│   │   └── Attachments
│   ├── Issues (1..n)
│   │   ├── Sub-issues
│   │   ├── Comments
│   │   ├── Linked pages
│   │   └── Linked PRs/commits
│   ├── Sprints
│   │   └── Issues
│   ├── Epics
│   │   └── Issues
│   ├── Canvases (1..n)
│   │   └── Canvas objects
│   └── Snippets (1..n)
├── Inbox (global quick capture dump)
├── Tags (global, cross-project)
└── Settings
```

### Navigation Model

**Primary navigation** lives in the sidebar. It is hierarchical and persistent.

**Secondary navigation** is tab-based. Tabs persist across sessions (VSCode-style).

**Tertiary navigation** is the command palette — the shortcut to anything, anywhere.

The **address model** mirrors a filesystem:
```
devos://workspace/project-slug/page-slug
devos://workspace/project-slug/issues/PRJ-142
devos://workspace/project-slug/canvas/system-arch-v3
devos://workspace/snippets/jwt-refresh-handler
```

Every URI is bookmarkable, shareable (if sync is enabled), and deep-linkable from external tools (e.g., a Git commit message can contain a `devos://` link that opens the right page).

### Content Discovery Paths

There are exactly four ways to find anything:
1. **Sidebar tree** — browse by project/hierarchy
2. **⌘K palette** — jump directly by name/ID
3. **⌘⇧F search** — full-text search with filters
4. **Knowledge graph** — visual exploration of links

No other navigation surfaces exist. No dashboards. No activity feeds. No notification centers. DevOS trusts you to know what you're working on.

### Inbox Model

Quick Capture goes to **Inbox** — a flat, unorganized list. The sidebar shows the Inbox count as a badge. The expected workflow is: capture fast, file deliberately. Inbox items that aren't filed within 7 days get a subtle visual warning (not a notification).

---

## 5. System Architecture

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        DESKTOP APP (Tauri)                       │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    React Frontend                         │   │
│  │  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐  │   │
│  │  │ Editor       │  │ Issue Board  │  │ Canvas          │  │   │
│  │  │ (TipTap)     │  │ (custom)     │  │ (custom/Rough)  │  │   │
│  │  └──────┬──────┘  └──────┬───────┘  └───────┬────────┘  │   │
│  │         └────────────────┴──────────────────┘           │   │
│  │                    Zustand Store                          │   │
│  │              (in-memory, derived from DB)                 │   │
│  └──────────────────────────┬───────────────────────────────┘   │
│                             │ Tauri IPC (invoke/event)           │
│  ┌──────────────────────────▼───────────────────────────────┐   │
│  │                   Rust Core (Tauri backend)               │   │
│  │  ┌────────────┐  ┌──────────────┐  ┌────────────────┐   │   │
│  │  │ SQLite      │  │ File Watcher │  │ Yjs CRDT       │   │   │
│  │  │ (local DB)  │  │ (attachments)│  │ (doc state)    │   │   │
│  │  └────────────┘  └──────────────┘  └───────┬────────┘   │   │
│  └──────────────────────────────────────────── │ ───────────┘   │
└────────────────────────────────────────────── │ ────────────────┘
                                                 │ WebSocket (when online)
┌────────────────────────────────────────────────▼────────────────┐
│                        SYNC SERVER (optional)                    │
│  ┌────────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│  │ Hocuspocus     │  │ Go API       │  │ PostgreSQL (cloud DB) │ │
│  │ (Yjs WebSocket)│  │ (Fastify-    │  │ (mirror of local     │ │
│  │                │  │  style Go)   │  │  SQLite schema)       │ │
│  └────────────────┘  └──────────────┘  └──────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

### 1. Frontend Stack

**Framework:** React 19 + TypeScript (strict mode)

Rationale: The React ecosystem is unmatched for the type of rich interactive surfaces DevOS requires. React 19's concurrent features (Suspense, transitions) enable the "no loading spinner" experience — stale data is shown while fresh data loads in the background. TypeScript strict mode is non-negotiable for a tool developers will extend and trust.

**Component library:** Custom design system, zero third-party UI library.

Rationale: Every popular UI library (Shadcn, Radix, MUI) brings visual opinions or accessibility tradeoffs that conflict with DevOS's density requirements. A custom component system is ~6 weeks of work and buys complete control forever. Radix primitives (headless) can be used for accessibility (dialogs, dropdowns) without taking on any visual opinions.

**Editor engine:** TipTap v2 (ProseMirror-based)

Rationale: TipTap offers the best balance of extensibility and developer ergonomics in the ProseMirror ecosystem. BlockNote is a closer Notion clone but less extensible at the schema level. TipTap lets us define custom block types (code, callout, wikilink, transclusion) as ProseMirror nodes with full Yjs CRDT collaboration support via `@tiptap/extension-collaboration`.

**Canvas engine:** Custom WebGL renderer using `@pixi/react` (Pixi.js 8)

Rationale: Excalidraw's canvas is excellent but is not embeddable as a library without significant coupling. A custom renderer with Pixi.js gives hardware-accelerated rendering for canvases with hundreds of nodes at 60fps. SVG-based approaches (e.g., React Flow) degrade at scale.

**State management:** Zustand

Rationale: Zustand's minimal API, excellent TypeScript inference, and middleware support (immer, devtools) make it the right tool here. Jotai is too granular for the cross-module state this app requires. Redux is too ceremonial.

---

### 2. Desktop App: Tauri (not Electron)

**Decision: Tauri 2.0**

| Criterion | Tauri | Electron |
|-----------|-------|----------|
| Bundle size | ~10MB | ~150MB+ |
| Memory usage | ~50MB idle | ~200MB+ idle |
| Startup time | <200ms | ~1-2s |
| Native OS integration | Deep (Rust) | Shallow (Node.js) |
| Security model | Process isolation, capability-based | Shared context, weaker isolation |
| System tray / global shortcuts | Native | Via electron packages |

Tauri's Rust backend handles: SQLite via `sqlx`, file system ops, global keyboard shortcuts (`tauri-plugin-global-shortcut`), system tray, OS notifications, and the Yjs sync engine. The WebView renders the React frontend. IPC between Rust and JS is typed via `tauri-specta` (generates TypeScript types from Rust functions automatically).

The single non-obvious tradeoff: Tauri uses the OS WebView (WebKit on macOS, WebView2 on Windows), which can cause rendering inconsistencies. This is mitigated by targeting macOS-first, then Linux (GTK WebKit), then Windows (WebView2). All three are now mature.

---

### 3. Backend Stack

**Language:** Go 1.22+

Rationale: Go is the right choice for the sync server. It compiles to a single binary, has excellent concurrency primitives (goroutines, channels) for managing WebSocket connections at scale, and has a smaller memory footprint than Node.js for long-lived connection servers. The ecosystem for building HTTP + WebSocket servers is mature (`chi` router, `nhooyr.io/websocket`).

**API layer:** REST + WebSocket hybrid

- REST: CRUD operations, auth, workspace management
- WebSocket: Real-time Yjs document sync (via custom Hocuspocus-compatible protocol implemented in Go)

No GraphQL: overkill for this use case. No tRPC: only works well when frontend and backend share a Node.js runtime. The Tauri/Go split makes tRPC impractical.

**Auth:** Passkeys (WebAuthn) as primary, email magic link as fallback. No passwords. JWT with short-lived access tokens (15 min) + rotating refresh tokens stored in the OS keychain via Tauri's `tauri-plugin-store`.

---

### 4. Local-First Sync: Yjs CRDT

**Every document in DevOS is a Yjs document.**

This includes:
- Note pages (the entire block tree is a `Y.XmlFragment`)
- Issue descriptions and comments (`Y.XmlFragment`)
- Canvas objects (`Y.Array<Y.Map>` — each object is a `Y.Map`)
- Snippet content (`Y.Text`)

**Storage model:**
- Yjs updates are stored as binary blobs in SQLite (`yjs_snapshots` + `yjs_updates` tables)
- On app start, the document is reconstructed from the snapshot + pending updates
- Updates are periodically compacted into a new snapshot (every 100 updates or 1 hour)

**Conflict resolution:** Yjs handles all structural conflicts automatically. For metadata (issue status, priority, labels), we use a Last-Write-Wins register (`Y.Map`) with logical clocks. There are no "merge conflicts" the user ever sees.

**Offline behavior:** All reads and writes work 100% offline. Updates are queued locally and synced when the connection is restored. The sync server stores the full update history and can reconstruct any document at any point in time.

---

### 5. Realtime Collaboration

When online and in a shared workspace:

1. The desktop app establishes a WebSocket to the sync server.
2. The Go server runs a Yjs provider that relays `Y.Update` messages between connected clients.
3. Awareness state (cursor position, user name, color) is synced via Yjs Awareness protocol.
4. For the canvas, cursor positions and active selections are broadcast at 30fps via the same WebSocket.

The collaboration model is **additive** — it only activates when a second user opens the same document. The single-user experience has zero overhead.

---

### 6. Database Design

**Local:** SQLite 3.45+ (via `sqlx` in Rust / `better-sqlite3` as fallback)
**Cloud:** PostgreSQL 16 (schema mirrors SQLite, synced via Yjs)

SQLite is used for all structured data. Yjs binary blobs are stored in SQLite alongside the metadata. The file system is used for attachments (images, files) only — never for page content.

---

### 7. Offline Support

```
Feature                         Offline support
─────────────────────────────────────────────────
Read/write notes                ✅ Full
Create/update issues            ✅ Full
Draw on canvas                  ✅ Full
Manage snippets                 ✅ Full
Full-text search                ✅ Full (SQLite FTS5)
Knowledge graph                 ✅ Full
Sync with cloud                 ❌ Requires connection
Real-time collaboration         ❌ Requires connection
GitHub/GitLab integration       ❌ Requires connection
Publish pages                   ❌ Requires connection
```

The app detects online status and shows a subtle "Offline" indicator in the status bar. No features are degraded or disabled in the UI — actions that require connectivity are queued and executed when connection resumes.

---

### 8. Plugin/Extension System

Plugins are **JavaScript modules** that run in a sandboxed WebWorker context inside Tauri. They communicate with the host via a typed message-passing API.

**Plugin manifest (`devos-plugin.json`):**
```json
{
  "id": "com.example.my-plugin",
  "name": "My Plugin",
  "version": "1.0.0",
  "permissions": ["read:pages", "write:pages", "read:issues"],
  "contributes": {
    "commands": [...],
    "blockTypes": [...],
    "sidebarPanels": [...],
    "statusBarItems": [...]
  }
}
```

**Extension points:**
- **Custom block types** — add new block renderers to the editor
- **Command palette commands** — register new `>` commands
- **Sidebar panels** — add panels to the contextual sidebar
- **Issue integrations** — add custom issue sources (e.g., Jira importer)
- **Status bar widgets** — add small data widgets to the status bar
- **Snippet executors** — add "run" actions to code snippets (e.g., run in terminal)
- **Webhooks** — react to entity events (issue created, page updated)

The plugin API is versioned. Breaking changes trigger a compatibility check on plugin load.

---

### 9. API Design

The **public REST API** follows the OpenAPI 3.1 spec, documented in-product on a `devos://settings/api` page.

```
Base: https://api.devos.app/v1

Authentication: Bearer JWT (from workspace settings)

Endpoints:
  GET    /workspaces
  GET    /workspaces/:id/projects
  GET    /projects/:id/pages
  GET    /projects/:id/pages/:pageId
  POST   /projects/:id/pages
  PATCH  /projects/:id/pages/:pageId
  DELETE /projects/:id/pages/:pageId

  GET    /projects/:id/issues
  POST   /projects/:id/issues
  PATCH  /projects/:id/issues/:issueId
  DELETE /projects/:id/issues/:issueId

  GET    /projects/:id/snippets
  POST   /projects/:id/snippets

  GET    /search?q=&type=page|issue|snippet|canvas&project=

  WebSocket: wss://sync.devos.app/v1/:docId
```

Rate limits: 1000 req/min per token. WebSocket connections: 10 concurrent per workspace.

---

### 10. Security Model

**Encryption at rest (local):**
- SQLite database is encrypted using SQLCipher (AES-256)
- The encryption key is derived from the user's OS keychain (macOS Keychain, libsecret on Linux, Windows Credential Store)
- The key is never written to disk in plaintext
- Attachments directory is encrypted via OS-level folder encryption (or per-file using age encryption)

**Encryption in transit:**
- All sync traffic is TLS 1.3
- Yjs document content is end-to-end encrypted (E2EE) using the user's public key before leaving the client
- The sync server relays encrypted blobs — it cannot read document content
- E2EE key pairs are generated locally and backed up in the OS keychain

**Workspace isolation:**
- Each workspace has its own encryption key
- Shared workspaces use a shared symmetric key, encrypted per-member using their public key
- Member revocation rotates the workspace key and re-encrypts for remaining members

---

## 6. Database Model

### Core Schema (SQLite / PostgreSQL mirror)

```sql
-- ─────────────────────────────────────────────
-- IDENTITY
-- ─────────────────────────────────────────────

CREATE TABLE users (
  id            TEXT PRIMARY KEY,       -- ULID
  email         TEXT UNIQUE NOT NULL,
  display_name  TEXT NOT NULL,
  avatar_url    TEXT,
  public_key    TEXT,                   -- WebAuthn / E2EE public key
  created_at    INTEGER NOT NULL,       -- Unix ms
  updated_at    INTEGER NOT NULL
);

CREATE TABLE workspaces (
  id            TEXT PRIMARY KEY,
  slug          TEXT UNIQUE NOT NULL,
  name          TEXT NOT NULL,
  owner_id      TEXT NOT NULL REFERENCES users(id),
  settings      TEXT NOT NULL DEFAULT '{}', -- JSON blob
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE workspace_members (
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id),
  user_id       TEXT NOT NULL REFERENCES users(id),
  role          TEXT NOT NULL DEFAULT 'member', -- owner | admin | member | viewer
  joined_at     INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, user_id)
);

-- ─────────────────────────────────────────────
-- PROJECTS
-- ─────────────────────────────────────────────

CREATE TABLE projects (
  id            TEXT PRIMARY KEY,
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id),
  slug          TEXT NOT NULL,
  name          TEXT NOT NULL,
  description   TEXT,
  icon          TEXT,                   -- emoji or icon id
  color         TEXT,                   -- hex accent
  is_archived   INTEGER NOT NULL DEFAULT 0,
  created_by    TEXT NOT NULL REFERENCES users(id),
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  UNIQUE(workspace_id, slug)
);

-- ─────────────────────────────────────────────
-- PAGES (Notes, Docs, ADRs, RFCs, Runbooks...)
-- ─────────────────────────────────────────────

CREATE TABLE pages (
  id            TEXT PRIMARY KEY,       -- ULID
  project_id    TEXT REFERENCES projects(id),
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id),
  parent_id     TEXT REFERENCES pages(id),
  title         TEXT NOT NULL DEFAULT 'Untitled',
  slug          TEXT NOT NULL,
  page_type     TEXT NOT NULL DEFAULT 'note', -- note | adr | rfc | runbook | api-doc | system-design | db-schema
  status        TEXT,                   -- type-specific (e.g. ADR: proposed|accepted|deprecated)
  icon          TEXT,
  cover_url     TEXT,
  is_archived   INTEGER NOT NULL DEFAULT 0,
  is_in_inbox   INTEGER NOT NULL DEFAULT 0,
  sort_order    REAL NOT NULL DEFAULT 0,
  yjs_doc_id    TEXT NOT NULL UNIQUE,   -- maps to yjs_documents
  metadata      TEXT NOT NULL DEFAULT '{}', -- JSON: frontmatter, custom fields
  created_by    TEXT NOT NULL REFERENCES users(id),
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  UNIQUE(project_id, slug)
);

-- Yjs documents (stores CRDT binary state)
CREATE TABLE yjs_documents (
  doc_id        TEXT PRIMARY KEY,
  snapshot      BLOB,                   -- latest compacted snapshot
  snapshot_clock INTEGER NOT NULL DEFAULT 0,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE yjs_updates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  doc_id        TEXT NOT NULL REFERENCES yjs_documents(doc_id),
  update_data   BLOB NOT NULL,
  client_id     TEXT NOT NULL,
  created_at    INTEGER NOT NULL
);

-- Full-text search index (rebuilt from Yjs doc content)
CREATE VIRTUAL TABLE pages_fts USING fts5(
  page_id UNINDEXED,
  title,
  content,
  content='pages',
  content_rowid='rowid'
);

-- ─────────────────────────────────────────────
-- TAGS
-- ─────────────────────────────────────────────

CREATE TABLE tags (
  id            TEXT PRIMARY KEY,
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id),
  name          TEXT NOT NULL,
  color         TEXT,
  UNIQUE(workspace_id, name)
);

CREATE TABLE entity_tags (
  tag_id        TEXT NOT NULL REFERENCES tags(id),
  entity_type   TEXT NOT NULL, -- page | issue | snippet | canvas
  entity_id     TEXT NOT NULL,
  PRIMARY KEY (tag_id, entity_type, entity_id)
);

-- ─────────────────────────────────────────────
-- ISSUES
-- ─────────────────────────────────────────────

CREATE TABLE issues (
  id            TEXT PRIMARY KEY,
  project_id    TEXT NOT NULL REFERENCES projects(id),
  sequence_number INTEGER NOT NULL,     -- PRJ-142 → 142
  title         TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'todo', -- todo | in_progress | in_review | done | cancelled
  priority      TEXT NOT NULL DEFAULT 'medium', -- urgent | high | medium | low | none
  assignee_id   TEXT REFERENCES users(id),
  epic_id       TEXT REFERENCES epics(id),
  sprint_id     TEXT REFERENCES sprints(id),
  milestone_id  TEXT REFERENCES milestones(id),
  parent_id     TEXT REFERENCES issues(id),
  sort_order    REAL NOT NULL DEFAULT 0,
  yjs_doc_id    TEXT NOT NULL UNIQUE,   -- description is a Yjs doc
  estimate      INTEGER,                -- story points
  due_date      INTEGER,                -- Unix ms
  completed_at  INTEGER,
  created_by    TEXT NOT NULL REFERENCES users(id),
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  UNIQUE(project_id, sequence_number)
);

CREATE TABLE issue_labels (
  issue_id      TEXT NOT NULL REFERENCES issues(id),
  tag_id        TEXT NOT NULL REFERENCES tags(id),
  PRIMARY KEY (issue_id, tag_id)
);

CREATE TABLE issue_comments (
  id            TEXT PRIMARY KEY,
  issue_id      TEXT NOT NULL REFERENCES issues(id),
  author_id     TEXT NOT NULL REFERENCES users(id),
  yjs_doc_id    TEXT NOT NULL UNIQUE,
  is_resolved   INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE epics (
  id            TEXT PRIMARY KEY,
  project_id    TEXT NOT NULL REFERENCES projects(id),
  title         TEXT NOT NULL,
  description   TEXT,
  status        TEXT NOT NULL DEFAULT 'active',
  start_date    INTEGER,
  end_date      INTEGER,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE milestones (
  id            TEXT PRIMARY KEY,
  project_id    TEXT NOT NULL REFERENCES projects(id),
  title         TEXT NOT NULL,
  description   TEXT,
  due_date      INTEGER,
  status        TEXT NOT NULL DEFAULT 'open', -- open | closed
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE sprints (
  id            TEXT PRIMARY KEY,
  project_id    TEXT NOT NULL REFERENCES projects(id),
  name          TEXT NOT NULL,
  start_date    INTEGER NOT NULL,
  end_date      INTEGER NOT NULL,
  status        TEXT NOT NULL DEFAULT 'planned', -- planned | active | completed
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

-- ─────────────────────────────────────────────
-- SNIPPETS
-- ─────────────────────────────────────────────

CREATE TABLE snippets (
  id            TEXT PRIMARY KEY,
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id),
  project_id    TEXT REFERENCES projects(id),
  title         TEXT NOT NULL,
  description   TEXT,
  language      TEXT NOT NULL DEFAULT 'plaintext',
  content       TEXT NOT NULL,           -- raw code (not Yjs — snippets are atomic)
  is_pinned     INTEGER NOT NULL DEFAULT 0,
  copy_count    INTEGER NOT NULL DEFAULT 0,
  created_by    TEXT NOT NULL REFERENCES users(id),
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE VIRTUAL TABLE snippets_fts USING fts5(
  snippet_id UNINDEXED,
  title,
  content,
  description
);

-- ─────────────────────────────────────────────
-- CANVASES
-- ─────────────────────────────────────────────

CREATE TABLE canvases (
  id            TEXT PRIMARY KEY,
  project_id    TEXT REFERENCES projects(id),
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id),
  title         TEXT NOT NULL DEFAULT 'Untitled Canvas',
  thumbnail_url TEXT,
  yjs_doc_id    TEXT NOT NULL UNIQUE,   -- canvas state as Yjs Y.Array<Y.Map>
  created_by    TEXT NOT NULL REFERENCES users(id),
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

-- Individual canvas objects are stored inside the Yjs doc.
-- This table is a denormalized index for search/backlinks only.
CREATE TABLE canvas_objects (
  id            TEXT PRIMARY KEY,
  canvas_id     TEXT NOT NULL REFERENCES canvases(id),
  object_type   TEXT NOT NULL, -- rect | ellipse | arrow | text | sticky | embed
  label         TEXT,
  linked_entity_type TEXT,     -- page | issue | snippet
  linked_entity_id   TEXT,
  x             REAL,
  y             REAL,
  updated_at    INTEGER NOT NULL
);

-- ─────────────────────────────────────────────
-- LINKS & BACKLINKS
-- ─────────────────────────────────────────────

CREATE TABLE links (
  id              TEXT PRIMARY KEY,
  source_type     TEXT NOT NULL,  -- page | issue | snippet | canvas
  source_id       TEXT NOT NULL,
  target_type     TEXT NOT NULL,
  target_id       TEXT NOT NULL,
  link_context    TEXT,           -- surrounding text for backlink preview
  created_at      INTEGER NOT NULL,
  UNIQUE(source_type, source_id, target_type, target_id)
);

CREATE INDEX idx_links_target ON links(target_type, target_id);
CREATE INDEX idx_links_source ON links(source_type, source_id);

-- External links (GitHub PRs, commits, external URLs)
CREATE TABLE external_links (
  id              TEXT PRIMARY KEY,
  entity_type     TEXT NOT NULL,
  entity_id       TEXT NOT NULL,
  url             TEXT NOT NULL,
  link_type       TEXT NOT NULL DEFAULT 'reference', -- pr | commit | branch | reference
  title           TEXT,
  metadata        TEXT DEFAULT '{}', -- JSON: PR status, commit SHA, etc.
  created_at      INTEGER NOT NULL
);

-- ─────────────────────────────────────────────
-- ATTACHMENTS
-- ─────────────────────────────────────────────

CREATE TABLE attachments (
  id              TEXT PRIMARY KEY,
  entity_type     TEXT NOT NULL,
  entity_id       TEXT NOT NULL,
  file_name       TEXT NOT NULL,
  file_path       TEXT NOT NULL,  -- relative to workspace attachments dir
  file_size       INTEGER NOT NULL,
  mime_type       TEXT NOT NULL,
  uploaded_by     TEXT NOT NULL REFERENCES users(id),
  created_at      INTEGER NOT NULL
);

-- ─────────────────────────────────────────────
-- VERSION HISTORY
-- ─────────────────────────────────────────────

-- Version history is derived from Yjs updates.
-- Named versions (snapshots) are stored here for human reference.
CREATE TABLE named_versions (
  id              TEXT PRIMARY KEY,
  entity_type     TEXT NOT NULL,  -- page | issue | canvas
  entity_id       TEXT NOT NULL,
  name            TEXT NOT NULL,  -- e.g. "Before major refactor"
  yjs_snapshot    BLOB NOT NULL,
  created_by      TEXT NOT NULL REFERENCES users(id),
  created_at      INTEGER NOT NULL
);

-- ─────────────────────────────────────────────
-- INDEXES (performance critical)
-- ─────────────────────────────────────────────

CREATE INDEX idx_pages_project      ON pages(project_id, is_archived, sort_order);
CREATE INDEX idx_pages_parent       ON pages(parent_id);
CREATE INDEX idx_issues_project     ON issues(project_id, status, priority);
CREATE INDEX idx_issues_sprint      ON issues(sprint_id);
CREATE INDEX idx_issues_epic        ON issues(epic_id);
CREATE INDEX idx_issues_assignee    ON issues(assignee_id);
CREATE INDEX idx_entity_tags        ON entity_tags(entity_type, entity_id);
CREATE INDEX idx_snippets_workspace ON snippets(workspace_id);
CREATE INDEX idx_canvases_project   ON canvases(project_id);
```

---

## 7. Tech Stack

### Final Recommended Stack

```
┌──────────────────────┬────────────────────────────────────────────┐
│ Layer                │ Technology                                  │
├──────────────────────┼────────────────────────────────────────────┤
│ Desktop shell        │ Tauri 2.0 (Rust)                           │
│ Frontend framework   │ React 19 + TypeScript (strict)             │
│ Build tool           │ Vite 5 + SWC                               │
│ Editor engine        │ TipTap v2 (ProseMirror)                    │
│ Canvas engine        │ Pixi.js 8 via @pixi/react                  │
│ State management     │ Zustand 4 + Immer middleware                │
│ Styling              │ Vanilla Extract (zero-runtime CSS-in-TS)   │
│ UI primitives        │ Radix UI (headless, for a11y)              │
│ Icons                │ Lucide React                               │
│ CRDT / sync          │ Yjs + y-indexeddb (local) + y-websocket    │
│ Local DB             │ SQLite via sqlx (Rust) + SQLCipher         │
│ Full-text search     │ SQLite FTS5                                │
│ IPC typing           │ tauri-specta (Rust → TypeScript codegen)   │
│ Backend language     │ Go 1.22                                    │
│ HTTP router          │ chi v5                                     │
│ WebSocket            │ nhooyr.io/websocket                        │
│ Cloud DB             │ PostgreSQL 16 + pgx/v5 driver              │
│ Migrations           │ golang-migrate                             │
│ Auth                 │ go-webauthn (Passkeys) + JWT               │
│ Deployment           │ Fly.io (Go server) + Neon.tech (Postgres)  │
│ Testing (frontend)   │ Vitest + Testing Library + Playwright      │
│ Testing (backend)    │ Go testing + testcontainers                │
│ CI/CD                │ GitHub Actions                             │
│ Desktop distribution │ Tauri updater + GitHub Releases            │
│ Monitoring           │ OpenTelemetry → Honeycomb                  │
└──────────────────────┴────────────────────────────────────────────┘
```

### Key Justifications

**Vanilla Extract over Tailwind:** Tailwind's utility classes produce unreadable JSX at the density DevOS requires. Vanilla Extract generates zero-runtime CSS with TypeScript contract — the styles are co-located, type-checked, and statically extracted. It integrates perfectly with Vite and produces smaller CSS bundles than Tailwind in complex UIs.

**Pixi.js over React Flow or Konva:** React Flow is a graph library, not a canvas. Konva is Canvas2D and has frame-rate issues with 200+ objects. Pixi.js 8 uses WebGPU (with WebGL2 fallback) and can render thousands of objects at 60fps. The tradeoff is a larger learning curve, paid back in performance headroom.

**Fly.io over AWS/GCP:** DevOS's sync server is stateful (WebSocket connections) but not massively scaled. Fly.io's VM-per-region model, built-in WebSocket support, and sub-second deploy times are ideal for a team-scale backend. Moving to AWS ECS is a 1-week migration when the time comes.

**ULID over UUID:** ULIDs are time-sortable, URL-safe, and collision-resistant without a coordination step. Every entity ID in DevOS is a ULID — this makes the `sequence_number` on issues (PRJ-142) a display concern only; the canonical ID is always the ULID.

---

## 8. MVP Scope

### What ships in v1.0

v1.0 is ruthlessly scoped. It ships when it is **fast, stable, and genuinely better than alternatives for the core workflow** — not when it has every feature.

**In scope:**

| Module | Shipped in v1.0 |
|--------|----------------|
| Notes | Block-based editor, nested pages, inline code, code blocks, tags, full-text search |
| Notes | `[[wikilinks]]`, backlinks panel, hover previews |
| Notes | Quick Capture (global shortcut) + Inbox |
| Notes | ADR template, RFC template, Runbook template |
| Issues | Create/edit issues with status, priority, labels, assignee |
| Issues | List view + Kanban board |
| Issues | Backlog management |
| Issues | Issue ↔ Page linking |
| Issues | Keyboard-first triage (J/K navigation, single-key status change) |
| Snippets | Create, search, tag, copy snippets |
| Canvas | Infinite canvas, shapes, freehand, connectors, text, export SVG/PNG |
| UX | Command palette (⌘K) with all navigation + actions |
| UX | Sidebar (collapsible), tabs, split view |
| UX | Full keyboard shortcut map |
| UX | Dark mode (only — light mode is v1.5) |
| Sync | Local SQLite + Yjs CRDT (no cloud sync in v1.0) |
| Platform | macOS app (Tauri), distributed via GitHub Releases |

**Explicitly NOT in v1.0:**

- Cloud sync (v1.5)
- Real-time collaboration (v2.0)
- Knowledge graph view (v1.5 — backlinks panel ships, graph viz waits)
- Transclusion (v1.5)
- Epics, milestones, sprints (v1.5 — basic issues only)
- GitHub/GitLab integration (v1.5)
- Plugin system (v2.0)
- Windows / Linux app (v1.5)
- API Docs, DB Schema, System Design page types (v1.5)
- Light mode (v1.5)
- AI features (v2.0+)

### v1.0 Definition of Done

- Cold start to usable editor: < 300ms on M1 Mac
- Search (10,000 pages): < 50ms
- Block operations (insert, move, delete): imperceptible (< 16ms / 1 frame)
- Issue triage flow (keyboard-only, 10 issues): < 30 seconds
- Zero data loss in 30-day soak test with simulated hard quits
- Passes WCAG 2.1 AA for keyboard navigation

---

## 9. Roadmap

### Phase 1: v1.0 — "The Core" (Months 1–6)

**Theme:** Local-first, keyboard-native, blazing fast.

Deliverables:
- Tauri desktop app for macOS
- Block-based editor with full Markdown support
- Notes, nested pages, backlinks, wikilinks, quick capture
- Issues (list + kanban), keyboard triage
- Snippet library
- Canvas (shapes, freehand, connectors, export)
- Command palette
- ADR, RFC, Runbook templates
- SQLite local storage with Yjs CRDT

Success metrics:
- 500 active installs
- Daily retention > 60%
- NPS > 70 among early adopters

---

### Phase 2: v1.5 — "The Network" (Months 7–12)

**Theme:** Connect your second brain. Share with your team.

Deliverables:
- Cloud sync (Yjs WebSocket server, E2EE)
- Knowledge graph visualization
- Transclusion (embed blocks/pages)
- Epics, milestones, sprints, cycle metrics
- GitHub/GitLab integration (PR links, commit references)
- Light mode
- Windows + Linux apps
- API Docs, DB Schema, System Design templates
- Version history UI
- "Smart Context" panel (related items auto-surfacing)
- Web app (Next.js) for lightweight access without desktop

Success metrics:
- 5,000 active installs
- 20% on paid sync plan
- Team workspaces used by > 50 teams

---

### Phase 3: v2.0 — "The Platform" (Months 13–24)

**Theme:** Build on it. Automate it. Extend it.

Deliverables:
- Plugin/extension system (sandboxed JS plugins)
- Real-time collaboration (WebRTC + Yjs Awareness)
- Public REST API + webhook system
- AI assistant (context-aware, local model option via Ollama)
  - Summarize page
  - Draft RFC from bullet points
  - Auto-link related entities
  - Triage suggestions
- HTTP client embedded in API doc pages
- Terminal widget in runbooks
- Mobile companion app (iOS, read-only + quick capture)
- SSO (SAML 2.0 / OIDC)
- Audit log for enterprise workspaces

Success metrics:
- 25,000 active users
- Plugin ecosystem (100+ community plugins)
- Enterprise tier launched (SOC 2 Type II in progress)

---

### Phase 4: v3.0 — "The Intelligence Layer" (Months 25–36)

**Theme:** Your workspace understands your work.

Deliverables:
- Local AI embeddings for semantic search (no cloud required)
- Proactive "you might want to document this" suggestions
- Automated runbook generation from terminal history
- Code review notes auto-linked to relevant ADRs
- Cross-project knowledge discovery
- Custom AI workflows via plugin API
- DevOS for teams dashboard (manager-view, analytics)

---

## 10. Bold Differentiators

These are the five decisions that would make engineers delete Notion, Linear, and Obsidian on the same afternoon.

---

### 1. Markdown-as-database: Your data is your files

Every page in DevOS is stored as both a SQLite row AND a `.md` file on disk in `~/DevOS/workspace-name/`. The SQLite database is a derived index — it can be deleted and fully rebuilt from the Markdown files.

This means:
- Your notes are readable in any text editor, forever
- You can `grep`, `sed`, `awk`, and `git` your entire knowledge base
- You can open your DevOS workspace in Obsidian or VS Code right now
- Version control with Git is trivially supported — just `git init` your workspace folder

The Markdown files use a superset of standard Markdown: standard syntax is preserved, DevOS-specific metadata (issue links, transclusions) uses HTML comments (`<!-- devos:link ... -->`) that are invisible in other editors but parsed by DevOS.

This is a **trust signal**, not just a feature. Engineers will choose a tool that doesn't hold their data hostage.

---

### 2. The Terminal as a first-class citizen

DevOS ships with a CLI (`devos` command) that is a full interface to the entire workspace:

```sh
# Create a new note
devos note new "JWT Refresh Token Strategy" --project backend-api --template rfc

# Create an issue
devos issue new "Fix token expiry bug" --priority high --label auth --assign @me

# Search everything
devos search "redis cache invalidation"

# Open anything by ID or slug
devos open rfc-021
devos open PRJ-142

# Quick capture from terminal
devos capture "remember to benchmark the new query before merging"

# List my issues
devos issues --mine --status in_progress

# Run a snippet
devos snippet run "docker-compose-dev" | bash
```

The CLI uses the same local SQLite database as the GUI — no server required. It communicates directly with the Rust core via a local Unix socket. This means the CLI is **just as fast as the GUI** for everything except rendering.

Engineers who live in the terminal should be able to use DevOS entirely from `tmux` sessions if they choose.

---

### 3. Issue descriptions are full pages

In Jira and Linear, an issue has a text box. In DevOS, **an issue description is a first-class page** — the same block-based editor, with nested headings, code blocks, diagrams, wikilinks, and transclusion.

You can write a full technical specification inside an issue. You can embed a canvas diagram showing the architecture change. You can transclude the relevant section of an RFC. The issue IS the document. The document IS the issue.

This collapses the distinction between "ticket" and "design doc" that every team manages awkwardly today (with "here's the Notion link" comments in every Jira ticket). In DevOS, there is no Notion link. The full context is inline.

---

### 4. Programmable blocks via embedded code evaluation

In documentation pages, any code block can be marked as `live`:

````
```js live
const endpoints = await fetch('/api/v1/health').then(r => r.json())
return endpoints
```
````

A `live` code block has a ▶ Run button. When executed, output renders as a new read-only block below it. This is Jupyter Notebook UX embedded in a note — but scoped to documentation contexts:

- **API docs** with live example calls against a local dev server
- **Runbooks** with commands whose output is captured inline
- **DB Schema docs** with live query examples
- **System Design docs** with mermaid diagrams that re-render on code change

Execution is sandboxed (WebWorker for JS, local shell for bash/zsh via Tauri). Network calls in live blocks go through the user's local environment — no proxying through DevOS servers.

This transforms documentation from static text into **executable, self-verifying knowledge**.

---

### 5. Zero-config team mode: "Workspace over a Git repo"

Most teams synchronize knowledge through a combination of: a shared Notion workspace, a Jira project, a Confluence space, and a GitHub Wiki. These are all the same workspace, split across four products.

DevOS ships with a **Git provider mode**: point DevOS at a Git repository directory, and it automatically:

1. Creates a `.devos/` directory in the repo
2. Issues are stored as structured YAML files (`issues/PRJ-142.yaml`)
3. Pages are stored as Markdown in `docs/`
4. Snippets in `snippets/`

The entire DevOS project data is now a Git repository. Pull requests show diffs that include doc changes, issue status changes, and new ADRs — alongside the code changes they document.

Team sync is just `git push`. Conflict resolution is standard Git merge conflicts on YAML/Markdown files. The sync server is optional — teams already on Git have a free, battle-tested sync layer.

This is the only approach that is simultaneously:
- **Completely free** to host
- **Already version-controlled**
- **Reviewable in PRs**
- **Accessible without DevOS installed** (any team member can read the raw files)

It reframes DevOS not as "another SaaS to convince your manager to pay for" but as **an IDE for your team's knowledge** — as natural as opening VS Code to edit your code.

---

## Appendix: Template Definitions

### ADR Template
```markdown
---
type: adr
id: ADR-008
status: accepted          # proposed | accepted | deprecated | superseded
superseded_by: ~
date: 2024-01-15
deciders: [caiocampos, @jsmith]
---

# ADR-008: Authentication Library Selection

## Status
Accepted

## Context
[What is the issue that we're seeing that is motivating this decision?]

## Decision
[What is the change that we're proposing and/or doing?]

## Consequences
[What becomes easier or more difficult to do because of this change?]

## Alternatives Considered
[What other options were evaluated?]
```

### RFC Template
```markdown
---
type: rfc
id: RFC-021
status: final             # draft | review | final | withdrawn
authors: [caiocampos]
reviewers: [@jsmith, @amartinez]
created: 2024-01-10
updated: 2024-01-20
---

# RFC-021: JWT Token Rotation Strategy

## Summary
[One paragraph. What is this RFC proposing?]

## Motivation
[Why are we doing this? What problem does it solve?]

## Detailed Design
[The technical meat. Code examples, diagrams, pseudocode.]

## Drawbacks
[Why should we NOT do this?]

## Alternatives
[What other designs were considered?]

## Unresolved Questions
[What parts of the design are still TBD?]
```

### Runbook Template
```markdown
---
type: runbook
service: auth-service
severity: P1
last_tested: 2024-01-15
owner: @caiocampos
---

# Runbook: Rotate JWT Signing Keys

## Prerequisites
- [ ] Access to production secrets manager
- [ ] `kubectl` configured for prod cluster
- [ ] Slack channel #incidents open

## Steps

### 1. Generate new key pair
```bash live
openssl genrsa -out /tmp/jwt_new.pem 4096
openssl rsa -in /tmp/jwt_new.pem -pubout -out /tmp/jwt_new.pub
```

### 2. Upload to secrets manager
[instructions with inline commands]

## Rollback
[Step-by-step rollback procedure]

## Verification
[How do you know it worked?]
```

---

*DevOS — Build it where you think it.*