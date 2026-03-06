# DevOS — System Architecture

> Last updated: 2025 · Version: 1.0 · Status: Living Document

---

## Table of Contents

1. [Architectural Philosophy](#1-architectural-philosophy)
2. [High-Level System Diagram](#2-high-level-system-diagram)
3. [Desktop Application Architecture](#3-desktop-application-architecture)
4. [Frontend Layer](#4-frontend-layer)
5. [Rust Core Layer](#5-rust-core-layer)
6. [Sync & Collaboration Layer](#6-sync--collaboration-layer)
7. [Backend Service Architecture](#7-backend-service-architecture)
8. [Data Flow Diagrams](#8-data-flow-diagrams)
9. [Security Architecture](#9-security-architecture)
10. [Performance Architecture](#10-performance-architecture)
11. [Plugin System Architecture](#11-plugin-system-architecture)
12. [Deployment Architecture](#12-deployment-architecture)
13. [Decision Log](#13-decision-log)

---

## 1. Architectural Philosophy

DevOS is built around five non-negotiable architectural constraints. Every design decision below traces back to one or more of these.

### C1 — Local First, Always
The application must be fully functional with zero network connectivity. The network is an enhancement, never a dependency. SQLite is the source of truth locally. The cloud is a mirror.

### C2 — Speed as a Hard Requirement
- Cold start to interactive: **< 300ms** on M1 Mac
- Block operation (insert/move/delete): **< 16ms** (1 frame at 60fps)
- Search over 10,000 entities: **< 50ms**
- IPC round-trip (JS → Rust → JS): **< 2ms**

These are not goals. They are test suite assertions that block merges.

### C3 — Data Sovereignty
User data must be readable without DevOS. Every page exists as a `.md` file. The SQLite database is a derived index. Users own their files.

### C4 — Trust Boundary at the Rust Core
The frontend (React/WebView) is untrusted. All file system access, database writes, cryptographic operations, and system integrations go through the Rust core via typed IPC. The frontend can only request operations; it cannot perform them directly.

### C5 — Zero-Cost Abstractions at Rest
No background polling. No timers that fire when the app is idle. No memory leaks from uncleaned subscriptions. The app must consume < 50MB RAM when idle and leave zero processes running after quit.

---

## 2. High-Level System Diagram

```
╔══════════════════════════════════════════════════════════════════════════╗
║                           USER'S MACHINE                                 ║
║                                                                          ║
║  ┌────────────────────────────────────────────────────────────────────┐  ║
║  │                     DEVOS DESKTOP APP (Tauri 2.0)                  │  ║
║  │                                                                    │  ║
║  │  ┌──────────────────────────────────────────────────────────────┐  │  ║
║  │  │                   WEBVIEW (WebKit / WebView2)                 │  │  ║
║  │  │                                                              │  │  ║
║  │  │   ┌─────────────┐  ┌──────────────┐  ┌───────────────────┐  │  │  ║
║  │  │   │  Editor      │  │  Issue Board │  │  Canvas (WebGL)   │  │  │  ║
║  │  │   │  (TipTap +   │  │  (Zustand +  │  │  (Pixi.js 8)      │  │  │  ║
║  │  │   │   Yjs)       │  │   virtual    │  │                   │  │  │  ║
║  │  │   └──────┬───────┘  │   list)      │  └────────┬──────────┘  │  │  ║
║  │  │          │          └──────┬───────┘           │             │  │  ║
║  │  │          └─────────────────┴───────────────────┘             │  │  ║
║  │  │                            │                                  │  │  ║
║  │  │                    ┌───────▼────────┐                         │  │  ║
║  │  │                    │  Zustand Store  │                         │  │  ║
║  │  │                    │  (UI state)     │                         │  │  ║
║  │  │                    └───────┬────────┘                         │  │  ║
║  │  │                            │                                  │  │  ║
║  │  │               Tauri IPC (invoke / event channels)             │  │  ║
║  │  └────────────────────────────┼─────────────────────────────────┘  │  ║
║  │                               │                                    │  ║
║  │  ┌────────────────────────────▼─────────────────────────────────┐  │  ║
║  │  │                      RUST CORE                               │  │  ║
║  │  │                                                              │  │  ║
║  │  │  ┌─────────────┐  ┌──────────────┐  ┌──────────────────┐    │  │  ║
║  │  │  │  SQLite       │  │  Yjs Engine  │  │  File Manager    │    │  │  ║
║  │  │  │  (sqlx +      │  │  (y-crdt     │  │  (attachments,   │    │  │  ║
║  │  │  │   SQLCipher)  │  │   Rust impl) │  │   .md export)    │    │  │  ║
║  │  │  └─────────────┘  └──────────────┘  └──────────────────┘    │  │  ║
║  │  │                                                              │  │  ║
║  │  │  ┌─────────────┐  ┌──────────────┐  ┌──────────────────┐    │  │  ║
║  │  │  │  Crypto      │  │  Global      │  │  CLI Socket      │    │  │  ║
║  │  │  │  (ring crate)│  │  Shortcuts   │  │  (Unix socket    │    │  │  ║
║  │  │  │              │  │  (OS-level)  │  │   for `devos`    │    │  │  ║
║  │  │  └─────────────┘  └──────────────┘  │   CLI)           │    │  │  ║
║  │  │                                      └──────────────────┘    │  │  ║
║  │  └──────────────────────────────────────────────────────────────┘  │  ║
║  └────────────────────────────────────────────────────────────────────┘  ║
║                                                                          ║
║  ┌──────────────┐   ┌─────────────────────────────────────────────────┐  ║
║  │  devos CLI   │   │  FILESYSTEM                                      │  ║
║  │  (Rust bin)  │   │  ~/DevOS/                                        │  ║
║  │              │   │    workspace-slug/                               │  ║
║  │  Shares same │   │      docs/         ← Markdown files             │  ║
║  │  SQLite DB   │   │      issues/       ← YAML (git-provider mode)   │  ║
║  │  via socket  │   │      snippets/     ← code files                 │  ║
║  └──────────────┘   │      attachments/  ← binary assets              │  ║
║                      │      .devos/       ← DB, Yjs blobs, config     │  ║
║                      └─────────────────────────────────────────────────┘  ║
╚══════════════════════════════════════════════════════════════════════════╝
                               │ WebSocket (TLS 1.3) — optional sync
                               │
╔══════════════════════════════▼═══════════════════════════════════════════╗
║                           SYNC INFRASTRUCTURE (optional)                 ║
║                                                                          ║
║  ┌──────────────────┐  ┌─────────────────┐  ┌──────────────────────┐    ║
║  │  Yjs Sync Server │  │  Go REST API    │  │  PostgreSQL 16       │    ║
║  │  (Go + custom    │  │  (chi router)   │  │  (Neon.tech)         │    ║
║  │   WS protocol)   │  │                 │  │                      │    ║
║  │                  │  │  /v1/auth       │  │  Mirror of SQLite    │    ║
║  │  Relays E2EE     │  │  /v1/workspaces │  │  schema. Encrypted   │    ║
║  │  Yjs updates.    │  │  /v1/projects   │  │  blobs only —        │    ║
║  │  Cannot read     │  │  /v1/issues     │  │  server cannot       │    ║
║  │  plaintext.      │  │  /v1/search     │  │  read content.       │    ║
║  └──────────────────┘  └─────────────────┘  └──────────────────────┘    ║
╚══════════════════════════════════════════════════════════════════════════╝
```

---

## 3. Desktop Application Architecture

### Why Tauri 2.0

The desktop shell is built with Tauri 2.0. The decision versus Electron:

```
Criterion                Tauri 2.0              Electron 31
─────────────────────────────────────────────────────────────
Bundle size              ~8–12 MB               ~150–200 MB
Idle RAM                 ~40–60 MB              ~180–250 MB
Cold start               ~180–220ms             ~900–1400ms
IPC model                Typed, capability-     postMessage,
                         gated Rust commands    less safe
File system access       Rust FS APIs,          Node.js fs,
                         scoped permissions     broad access
Crypto                   ring / rustls,         Node.js crypto,
                         constant-time ops      timing attacks possible
System tray              Native (winit)         Electron nativeImage
Global shortcuts         tauri-plugin-          globalShortcut module
                         global-shortcut        (Node.js)
WebView                  OS WebView             Bundled Chromium
                         (WebKit / WebView2)    (always latest)
WebView consistency      Slight risk on Win     Consistent everywhere
Security model           Capability-based,      Broader Node.js
                         least privilege        context
```

**The single meaningful tradeoff:** Tauri uses the OS WebView. On macOS, this is WebKit (Safari engine). On Windows, WebView2 (Chromium-based, requires WebView2 runtime). On Linux, WebKitGTK.

**Mitigation strategy:**
- macOS is the primary target (v1.0). WebKit on modern macOS is extremely capable.
- Windows ships in v1.5 using WebView2, which is Chromium-based and consistent.
- Linux ships in v1.5 using WebKitGTK — a smaller user segment where this tradeoff is accepted.
- All CSS is written to the lowest common denominator. A visual regression test suite runs on all three WebViews in CI.

### Tauri Process Model

```
┌─────────────────────────────────────────────────────────┐
│  OS Process: devos                                      │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │  Rust Main Process (tauri::Builder)              │   │
│  │                                                  │   │
│  │  • Window management                             │   │
│  │  • IPC command registry                          │   │
│  │  • Plugin host (global shortcuts, tray, etc.)    │   │
│  │  • SQLite connection pool                        │   │
│  │  • Yjs document registry                         │   │
│  │  • Sync WebSocket manager                        │   │
│  │  • Unix socket server (for CLI)                  │   │
│  └──────────────────────┬──────────────────────────┘   │
│                          │ WebView IPC                   │
│  ┌───────────────────────▼──────────────────────────┐   │
│  │  WebView Process (sandboxed)                      │   │
│  │                                                   │   │
│  │  React application                                │   │
│  │  Yjs client-side document bindings                │   │
│  │  Pixi.js canvas renderer                          │   │
│  │  TipTap editor instances                          │   │
│  └───────────────────────────────────────────────────┘   │
│                                                         │
│  ┌──────────────────────────────────────────────────┐   │
│  │  Plugin WebWorker Sandbox (per plugin)            │   │
│  │                                                   │   │
│  │  • Isolated JS execution                          │   │
│  │  • No direct DOM access                           │   │
│  │  • Message-passing only API                       │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### IPC Contract

All communication between the WebView and the Rust core goes through Tauri commands. These are typed end-to-end using `tauri-specta`, which generates TypeScript types directly from Rust function signatures.

```
Rust command definition:
  #[tauri::command]
  #[specta::specta]
  async fn create_issue(
      state: State<'_, AppState>,
      input: CreateIssueInput,
  ) -> Result<Issue, DevOsError>

Auto-generated TypeScript:
  export async function createIssue(
      input: CreateIssueInput
  ): Promise<Issue>

No manual type sync. No runtime type errors across the IPC boundary.
```

**IPC Categories:**

```
Category          Direction        Examples
──────────────────────────────────────────────────────────────
QUERY             JS → Rust        getPage, listIssues, search
MUTATION          JS → Rust        createIssue, updateBlock, deleteSnippet
YJS_UPDATE        JS → Rust        applyYjsUpdate (persists to SQLite)
YJS_SYNC          Rust → JS        yjs_remote_update (from sync server)
EVENT             Rust → JS        fileChanged, syncStatusChanged
GLOBAL_SHORTCUT   Rust → JS        quickCaptureTriggered
```

Events from Rust to JS are typed via a discriminated union:

```
type DevOsEvent =
  | { type: "yjs_remote_update"; docId: string; update: Uint8Array }
  | { type: "sync_status_changed"; status: "online" | "offline" | "syncing" }
  | { type: "quick_capture_triggered" }
  | { type: "file_changed"; path: string }
```

---

## 4. Frontend Layer

### Module Dependency Graph

```
src/
├── app/                    # Tauri entrypoint, router, global providers
├── modules/
│   ├── editor/             # TipTap + block system
│   │   ├── extensions/     # Custom TipTap extensions
│   │   │   ├── WikiLink.ts
│   │   │   ├── CodeBlock.ts
│   │   │   ├── Callout.ts
│   │   │   ├── Transclusion.ts
│   │   │   └── LiveCodeBlock.ts
│   │   ├── blocks/         # React renderers for each block type
│   │   ├── toolbar/        # Slash menu, bubble menu, toolbar
│   │   └── EditorView.tsx
│   ├── issues/             # Issue board, kanban, list, triage
│   │   ├── board/
│   │   ├── list/
│   │   ├── timeline/
│   │   └── IssueDetail.tsx
│   ├── canvas/             # Pixi.js whiteboard
│   │   ├── engine/         # Object types, hit testing, selection
│   │   ├── tools/          # Select, draw, shape, text, connector
│   │   ├── layers/         # Background grid, objects, overlay
│   │   └── CanvasView.tsx
│   ├── snippets/           # Snippet library
│   ├── graph/              # Knowledge graph visualization (D3-force)
│   └── search/             # Command palette + global search
├── store/                  # Zustand slices
│   ├── workspace.store.ts
│   ├── pages.store.ts
│   ├── issues.store.ts
│   ├── canvas.store.ts
│   ├── ui.store.ts         # tabs, sidebar, split state
│   └── sync.store.ts
├── ipc/                    # Generated Tauri command bindings (via tauri-specta)
│   ├── commands.ts         # Auto-generated — DO NOT EDIT
│   └── events.ts           # Auto-generated — DO NOT EDIT
├── yjs/                    # Yjs integration layer
│   ├── provider.ts         # Local persistence + remote sync provider
│   ├── awareness.ts        # User presence / cursor sync
│   └── hooks.ts            # useYDoc, useYText, useYArray
├── design/                 # Vanilla Extract design system
│   ├── tokens.css.ts       # Colors, spacing, typography tokens
│   ├── sprinkles.css.ts    # Atomic utility classes
│   └── components/         # Primitives: Button, Input, Modal, etc.
└── lib/
    ├── ulid.ts
    ├── keyboard.ts         # Shortcut registration
    └── router.ts           # devos:// URL routing
```

### State Architecture

State is divided into two categories:

**1. Server State** — data that lives in SQLite and must survive restarts. Managed by a thin cache layer on top of Tauri IPC calls (similar to TanStack Query but without the HTTP layer).

```
Rust SQLite ←→ IPC ←→ Zustand "server state" slices ←→ React components

Rules:
- All writes go to Rust first, then optimistically update Zustand.
- On IPC error, roll back the optimistic update and show an error toast.
- On app start, hydrate critical slices (sidebar, open tabs) from Rust.
- Non-critical data (issue list, page content) is loaded on demand.
```

**2. UI State** — ephemeral state that does not need to survive restarts (which tab is active, whether the sidebar is open, command palette query, etc.). Pure Zustand, never persisted to SQLite.

**Yjs document state** is a third category: it lives in the Yjs Y.Doc in memory, is persisted to SQLite as binary blobs, and is not represented in Zustand. The TipTap editor binds directly to the Y.Doc. This is intentional — the editor is the source of truth for document content, not a React state tree.

### Rendering Performance Strategy

```
Problem                             Solution
──────────────────────────────────────────────────────────────────
Issue list with 10,000+ items       TanStack Virtual (windowing)
Canvas with 500+ objects            Pixi.js WebGL (not DOM)
Knowledge graph with 1,000+ nodes   D3-force + canvas renderer
Search results (fuzzy, live)        Web Worker for matching logic
Syntax highlighting                 Shiki (runs in Web Worker)
Large pages (100+ blocks)           ProseMirror's internal  virtualization
```

The rule: **nothing that iterates over more than ~50 items runs on the main thread.**

---

## 5. Rust Core Layer

### Crate Structure

```
src-tauri/
├── Cargo.toml
├── src/
│   ├── main.rs             # Tauri builder, plugin registration
│   ├── commands/           # All #[tauri::command] handlers
│   │   ├── pages.rs
│   │   ├── issues.rs
│   │   ├── canvas.rs
│   │   ├── snippets.rs
│   │   ├── search.rs
│   │   ├── sync.rs
│   │   └── workspace.rs
│   ├── db/
│   │   ├── mod.rs          # Connection pool setup (sqlx + SQLCipher)
│   │   ├── migrations.rs   # Embedded migration runner
│   │   ├── queries/        # Type-safe sqlx queries
│   │   └── models/         # Rust structs matching DB rows
│   ├── yjs/
│   │   ├── mod.rs
│   │   ├── document.rs     # Y.Doc wrapper (using y-crdt Rust crate)
│   │   ├── registry.rs     # In-memory document cache (doc_id → Y.Doc)
│   │   └── persistence.rs  # Snapshot + update persistence to SQLite
│   ├── sync/
│   │   ├── mod.rs
│   │   ├── client.rs       # WebSocket client to sync server
│   │   ├── queue.rs        # Offline mutation queue
│   │   └── conflict.rs     # Merge strategy for metadata conflicts
│   ├── crypto/
│   │   ├── mod.rs
│   │   ├── keychain.rs     # OS keychain integration (security-framework)
│   │   ├── e2ee.rs         # ECDH key exchange, document encryption
│   │   └── db_key.rs       # SQLCipher key derivation
│   ├── fs/
│   │   ├── mod.rs
│   │   ├── markdown.rs     # Page ↔ Markdown file sync
│   │   ├── attachments.rs  # Attachment storage and deduplication
│   │   └── watcher.rs      # File system watcher (notify crate)
│   ├── search/
│   │   ├── mod.rs
│   │   └── fts.rs          # SQLite FTS5 query builder + scorer
│   ├── cli_socket.rs       # Unix domain socket for `devos` CLI
│   ├── shortcuts.rs        # Global keyboard shortcut registration
│   └── errors.rs           # DevOsError enum (IPC-serializable)
```

### Database Connection Strategy

```
AppState {
    db: SqlitePool,          // sqlx connection pool
                             // pool_size: min=1, max=5
                             // WAL mode enabled
                             // foreign_keys ON
    yjs_registry: Mutex<HashMap<DocId, Y.Doc>>,
    sync_client: Arc<SyncClient>,
    crypto: Arc<CryptoContext>,
}

Connection lifecycle:
1. On app start: derive encryption key from OS keychain
2. Open SQLCipher database at ~/.devos/workspace.db
3. Run pending migrations (embedded via include_str!)
4. Build sqlx pool
5. Warm the Yjs registry for the user's open tabs (from session_tabs)
```

### Yjs Document Registry

The Yjs registry is a critical performance component. Opening a document must be instant — no disk read on the hot path.

```
Cold load (first open):
  1. Check registry → miss
  2. Read snapshot blob from yjs_documents (SQLite)
  3. Read pending updates from yjs_updates since snapshot
  4. Reconstruct Y.Doc from snapshot + updates
  5. Insert into registry
  6. Return doc ID to frontend (frontend requests doc state via separate IPC call)
  Typical time: 2–8ms for a large document

Warm load (revisit open tab):
  1. Check registry → hit
  2. Return doc ID immediately
  Typical time: <0.1ms

Write (user edits):
  1. Frontend calls applyYjsUpdate(doc_id, binary_update)
  2. Rust applies update to in-memory Y.Doc
  3. Persists binary update to yjs_updates table
  4. Broadcasts to sync server if online (non-blocking, queued)
  Typical time: <1ms
```

Periodic compaction runs as a background task: every 100 updates or 60 minutes, take a snapshot and delete superseded updates.

---

## 6. Sync & Collaboration Layer

### Sync Architecture Overview

```
OFFLINE (default state)
────────────────────────
All operations write to:
  1. In-memory Yjs Y.Doc (instant)
  2. SQLite yjs_updates table (async, within 500ms)
  3. Markdown file on disk (async, within 2s)

Yjs update queue grows indefinitely while offline.
No UI indication unless queue > 1000 items (then: subtle "X changes pending sync").

ONLINE (sync active)
─────────────────────
On connection established:
  1. Send all unsynced yjs_updates to server (oldest first)
  2. Receive any updates from other clients since last sync
  3. Merge via Yjs CRDT (automatic, no conflicts)
  4. Enter real-time relay mode: updates forwarded instantly

Sync granularity: per-document WebSocket subscription.
The client only subscribes to documents that are currently open.
Background sync for all workspace documents runs at a lower priority.
```

### CRDT Strategy

**Yjs** is used for all collaborative content. The key design decisions:

```
Entity Type          Yjs Type          Rationale
──────────────────────────────────────────────────────────────────────
Page block tree      Y.XmlFragment     TipTap's native Yjs integration.
                                       Handles concurrent block
                                       insert/delete/reorder cleanly.

Issue description    Y.XmlFragment     Same as page (it IS a page).

Issue comment        Y.XmlFragment     Each comment is its own Y.Doc.

Canvas objects       Y.Array<Y.Map>    Each canvas object is a Y.Map.
                                       Concurrent object move/resize
                                       resolves via Last-Write-Wins on
                                       the x/y/w/h fields.

Issue metadata       Y.Map             LWW register. If two users change
(status, priority,   (per-field)       the same field simultaneously,
assignee, etc.)                        the higher timestamp wins.
                                       These conflicts are rare and
                                       benign — a status flip is not
                                       a data loss scenario.

Sprint / Epic        Y.Map             LWW, same as issue metadata.
metadata
```

**What Yjs does NOT handle (explicit design choice):**
- Snippet content — snippets are atomic. Last-write-wins on the whole snippet. Rationale: snippets are typically owned by one person. Concurrent edit of a snippet is an edge case not worth the complexity.
- Issue sequence numbers — these are assigned by the Rust core under a SQLite exclusive lock. CRDT cannot express "unique incrementing integer."

### Real-Time Collaboration Protocol

```
Client A                    Sync Server                    Client B
    │                           │                              │
    │  WS connect(doc_id,        │                              │
    │  last_seen_seq=42)         │                              │
    ├──────────────────────────>│                              │
    │                           │                              │
    │  <catchup: updates 43-51> │                              │
    │<──────────────────────────┤                              │
    │                           │                              │
    │  [user types in block]    │                              │
    │  send(yjs_update, seq=52)  │                              │
    ├──────────────────────────>│                              │
    │                           │ relay(yjs_update, seq=52)    │
    │                           ├─────────────────────────────>│
    │                           │                              │ [applies update]
    │                           │                              │
    │  [awareness: cursor at    │                              │
    │   block 7, char 14]       │                              │
    │  send(awareness_update)   │                              │
    ├──────────────────────────>│                              │
    │                           │ relay(awareness_update)      │
    │                           ├─────────────────────────────>│
    │                           │                              │ [renders Client A cursor]
```

**Awareness state** (cursors, user presence) is NOT persisted. It lives only in WebSocket memory on the server and is broadcast to connected clients. It is lost on server restart, which is acceptable — presence is ephemeral.

**Authentication for WebSocket:** The initial WS handshake includes a short-lived WebSocket token (derived from the user's JWT, scoped to a single doc_id, valid for 24h). The Rust client fetches this token from the REST API before opening the WS connection.

---

## 7. Backend Service Architecture

### Go Service Structure

```
cmd/
├── server/
│   └── main.go           # HTTP + WS server entrypoint
└── migrate/
    └── main.go           # Run DB migrations

internal/
├── api/
│   ├── router.go         # chi router, middleware chain
│   ├── auth/
│   │   ├── handler.go    # /v1/auth/* endpoints
│   │   ├── passkey.go    # WebAuthn registration + assertion
│   │   └── jwt.go        # Token issuance + validation
│   ├── workspaces/
│   │   └── handler.go
│   ├── projects/
│   │   └── handler.go
│   ├── pages/
│   │   └── handler.go
│   ├── issues/
│   │   └── handler.go
│   ├── search/
│   │   └── handler.go    # Full-text search against PostgreSQL
│   └── middleware/
│       ├── auth.go       # JWT validation, workspace membership check
│       ├── ratelimit.go  # Per-token rate limiting (token bucket)
│       └── logging.go    # Structured logging (slog)
├── sync/
│   ├── hub.go            # WebSocket connection registry
│   ├── handler.go        # WS upgrade, message routing
│   ├── document.go       # Per-document channel management
│   └── awareness.go      # Presence broadcast
├── db/
│   ├── postgres.go       # pgx/v5 pool setup
│   ├── queries/          # sqlc-generated type-safe queries
│   └── migrations/       # golang-migrate SQL files
├── models/               # Shared domain types
└── config/               # Environment-based config (envconfig)
```

### Request Flow: REST

```
HTTP Request
    │
    ▼
chi Router
    │
    ▼
Middleware chain:
  1. RequestID (inject X-Request-ID)
  2. Logging (structured, req/res)
  3. RateLimit (token bucket, per API key)
  4. Auth (validate JWT, inject workspace member into context)
    │
    ▼
Handler function
  - Parse + validate request body (go-playground/validator)
  - Call service layer
  - Return JSON response
    │
    ▼
Service layer
  - Business logic
  - Database queries (sqlc-generated)
    │
    ▼
PostgreSQL (pgx/v5)
```

### Request Flow: WebSocket (Yjs Sync)

```
WS Upgrade Request (GET /v1/sync/:docId)
    │
    ▼
Auth middleware (validates WS token, checks doc access)
    │
    ▼
Hub.Register(conn, docId)
    │
    ┌────────────────────────────────────────┐
    │  Per-document channel goroutine         │
    │                                        │
    │  Maintains:                            │
    │  - Set of connected clients            │
    │  - Awareness state map                 │
    │  - Latest server-side sequence number  │
    │                                        │
    │  On message received:                  │
    │  1. Validate message type (Yjs binary) │
    │  2. Persist update to PostgreSQL       │
    │  3. Broadcast to all other clients     │
    │  4. Increment sequence number          │
    └────────────────────────────────────────┘
    │
    ▼
PostgreSQL: INSERT INTO yjs_updates
```

**Goroutine budget:** Each connected document has one goroutine for its channel. At 10,000 concurrent document connections, this is 10,000 goroutines ≈ ~80MB of goroutine stack (Go goroutines are ~8KB). Acceptable for initial scale.

---

## 8. Data Flow Diagrams

### Flow 1: User Types in the Editor

```
[User presses key]
        │
        ▼
ProseMirror (TipTap) processes transaction
        │
        ▼
Yjs intercepts transaction → generates Y.Update binary
        │
        ├──> Updates Y.Doc in memory (immediate, ~0.1ms)
        │
        ├──> React re-renders affected blocks (~1–5ms, batched via startTransition)
        │
        └──> Tauri IPC: invoke("apply_yjs_update", {docId, update})
                    │
                    ▼
             Rust receives update
                    │
                    ├──> Applies to in-memory Y.Doc in registry
                    │
                    ├──> INSERT INTO yjs_updates (async, WAL, ~1ms)
                    │
                    └──> If online: enqueue to sync WebSocket (non-blocking)
                                    │
                                    ▼
                             Sync server receives update
                                    │
                                    ├──> INSERT INTO yjs_updates (PostgreSQL)
                                    │
                                    └──> Broadcast to other connected clients
                                                │
                                                ▼
                                         Client B receives update
                                                │
                                                ▼
                                         Rust applies to Y.Doc
                                                │
                                                ▼
                                         Tauri event → frontend
                                                │
                                                ▼
                                         TipTap applies remote update
                                         (cursor preserved, no flicker)
```

### Flow 2: Full-Text Search

```
[User types in ⌘K palette: "jwt refresh"]
        │
        ▼
Debounce 80ms
        │
        ▼
invoke("search", { query: "jwt refresh", types: ["page","issue","snippet"] })
        │
        ▼
Rust: FTS5 query construction
  SELECT ... FROM pages_fts WHERE pages_fts MATCH 'jwt AND refresh' LIMIT 20
  SELECT ... FROM issues_fts WHERE issues_fts MATCH 'jwt AND refresh' LIMIT 20
  SELECT ... FROM snippets_fts WHERE snippets_fts MATCH 'jwt AND refresh' LIMIT 20
  (all three run in parallel via sqlx)
        │
        ▼
Merge + rank results (BM25 score from FTS5 + recency boost)
        │
        ▼
Return Vec<SearchResult> to frontend
        │
        ▼
React renders results list (virtualized, instant)

Total time budget: <50ms for 10,000 entities on M1 Mac
```

### Flow 3: Creating an Issue from Text Selection

```
[User selects text in editor, presses ⌘⇧I]
        │
        ▼
Editor captures selection text + surrounding context
        │
        ▼
Command palette opens pre-filled with selection as issue title
        │
        ▼
User confirms (Enter) or edits then confirms
        │
        ▼
invoke("create_issue", { title, projectId, description: selectionHtml })
        │
        ▼
Rust:
  1. Acquire issue_sequences lock for project → get next sequence_number
  2. Generate ULID for new issue
  3. Create Y.Doc for issue description, apply initial content
  4. INSERT into issues table
  5. INSERT into yjs_documents + yjs_updates
  6. COMMIT transaction
        │
        ▼
Return Issue to frontend
        │
        ├──> Zustand: add issue to project's issue list
        │
        ├──> Editor: replace selected text with inline issue chip: [PRJ-143]
        │    (with devos:// link)
        │
        └──> INSERT INTO links (source=page, target=issue) — backlink established
```

### Flow 4: App Startup

```
[User launches DevOS]
        │
        ▼ t=0ms
Tauri main process starts
        │
        ├──> Check OS keychain for DB encryption key
        │    If not found: derive from biometric/password prompt
        │
        ├──> Open SQLCipher database
        │
        ├──> Run any pending migrations
        │
        ├──> Restore last workspace from user_preferences
        │
        └──> Spawn WebView window
        │
        ▼ t=~80ms
WebView loads (WebKit processes Vite bundle from embedded assets)
        │
        ▼ t=~120ms
React hydrates. Router reads workspace from URL state.
        │
        ├──> invoke("get_session_tabs") → restore open tabs
        │
        ├──> invoke("get_sidebar_state") → render sidebar skeleton
        │
        └──> invoke("hydrate_workspace", { workspaceId }) → load projects
        │
        ▼ t=~180ms
App is interactive. User can type immediately.
        │
        ▼ t=~220ms (background, non-blocking)
        ├──> Open Yjs docs for all restored tabs
        ├──> Establish WebSocket connection to sync server
        └──> Pull any missed updates while offline
```

---

## 9. Security Architecture

### Trust Hierarchy

```
UNTRUSTED                        TRUSTED
──────────────────────────────────────────────────────────────────
WebView (React app)              Rust core (Tauri backend)
Plugin WebWorkers                OS Keychain
Network (always untrusted)       SQLCipher database (at rest)
Sync server                      Local filesystem (user's own machine)
```

The sync server is explicitly **untrusted** — it relays encrypted blobs but cannot read plaintext content. This is enforced architecturally, not just by policy.

### Encryption at Rest

```
SQLCipher Database Encryption:

Key derivation chain:
  OS Biometric/Password
       │
       ▼
  OS Keychain (secure enclave on Apple Silicon)
       │ stores
       ▼
  256-bit random master key
       │ used by
       ▼
  SQLCipher (AES-256-CBC, PBKDF2-HMAC-SHA512, 256000 iterations)
       │ encrypts
       ▼
  ~/.devos/workspace.db (every page encrypted at the SQLite page level)

The master key never touches disk. It lives in the secure enclave
and is retrieved via biometric/password prompt at app launch.
After unlock, it stays in RAM for the session.
```

### End-to-End Encryption (E2EE)

```
Per-workspace E2EE for sync:

1. Workspace creation:
   - Generate ECDH P-256 key pair for the workspace
   - Generate a random 256-bit AES-GCM content encryption key (CEK)
   - Encrypt CEK with workspace private key
   - Store encrypted CEK in workspace_members.encrypted_key

2. Document sync (write path):
   Client:
   - Get CEK from OS Keychain
   - Encrypt Yjs update: AES-256-GCM(CEK, update_binary)
   - Send encrypted blob to sync server

   Sync server:
   - Stores blob as-is (cannot decrypt)
   - Broadcasts to other clients as-is

   Receiving client:
   - Get CEK from OS Keychain
   - Decrypt blob: AES-256-GCM(CEK, encrypted_blob)
   - Apply decrypted Yjs update to local Y.Doc

3. Member invitation:
   - New member's public key is fetched
   - CEK is re-encrypted with new member's public key
   - Stored in their workspace_members.encrypted_key row
   - New member decrypts CEK with their private key on first sync
```

### Permission Model (Tauri Capabilities)

Tauri 2.0's capability system means the WebView is granted only the permissions it explicitly needs. Nothing else is accessible, even if the frontend tries:

```json
{
  "permissions": [
    "core:window:allow-start-dragging",
    "core:window:allow-close",
    "devos:db:allow-query",
    "devos:db:allow-mutate",
    "devos:fs:allow-read-attachments",
    "devos:fs:allow-write-attachments",
    "devos:sync:allow-connect",
    "devos:shortcuts:allow-register"
  ]
}
```

The frontend cannot: read arbitrary files, spawn processes, access the network directly, read environment variables, or execute native code. All of these go through Rust commands that validate the request before execution.

---

## 10. Performance Architecture

### Startup Performance Budget

```
Phase                           Budget      Strategy
──────────────────────────────────────────────────────────────────
OS process launch               ~30ms       Tauri binary size <12MB
Keychain unlock                 ~20ms       Cached session token avoids
                                            biometric re-prompt
SQLite open                     ~15ms       WAL mode, pre-warmed OS
                                            file cache on repeat opens
JS bundle parse + execute       ~60ms       Code-split by module,
                                            only load editor on start
React hydration                 ~30ms       Minimal initial tree,
                                            sidebar + tab bar only
First IPC roundtrip             ~10ms       Pre-fetched in parallel
                                            with bundle parse
─────────────────────────────────────────   ──────────────────────
TOTAL                           <165ms      Target: <300ms with margin
```

### Memory Budget

```
Component                       Budget
──────────────────────────────────────────────────────────────────
Rust process baseline           ~15 MB
SQLite WAL + page cache         ~20 MB
Yjs registry (10 open docs)     ~15 MB
WebView baseline (WebKit)       ~25 MB
React application               ~20 MB
Pixi.js (canvas, even if idle)  ~8 MB
Shiki syntax highlighter        ~12 MB
─────────────────────────────────────   ──────────────────────────
TOTAL (10 docs open)            ~115 MB    Target: <150MB
Idle (no docs open)             ~50 MB     Target: <75MB
```

### Write Performance (Yjs + SQLite)

The critical write path for the editor must complete within one animation frame (16ms at 60fps). The strategy is to decouple the **perceptual write** (Y.Doc in memory + React re-render) from the **durable write** (SQLite INSERT):

```
t=0ms:    User presses key
t=0.1ms:  ProseMirror updates Y.Doc in memory
t=1ms:    React re-renders (startTransition — interruptible)
t=16ms:   Frame painted. User sees their character. ✓

[background, off the critical path]
t=500ms:  SQLite INSERT committed (WAL, batched with other updates)
t=2000ms: Markdown file updated on disk
t=varies: Sync server receives update (if online)
```

If the app is force-quit between t=1ms and t=500ms, the change is lost. This is an intentional tradeoff — the in-memory Y.Doc is the source of truth, SQLite persistence is best-effort within a 500ms window.

To mitigate: a `beforeunload`-equivalent in Tauri flushes pending writes synchronously on graceful shutdown. Only a hard kill (SIGKILL, power loss) can lose the 500ms window.

---

## 11. Plugin System Architecture

### Sandboxing Model

Plugins run in a dedicated **Web Worker** thread, isolated from the main application thread and from the DOM. Communication is strictly message-based.

```
┌──────────────────────────────────────────────────────────────┐
│  Main Thread (React app)                                     │
│                                                              │
│  PluginHost                                                  │
│    ├── load(pluginId, entryPath)                             │
│    ├── send(pluginId, message)                               │
│    └── on(pluginId, messageType, handler)                    │
│           │                                                  │
│           │ postMessage / onmessage                          │
│           │                                                  │
│  ┌────────▼───────────────────────────────────────────────┐  │
│  │  Plugin Web Worker (sandboxed)                         │  │
│  │                                                        │  │
│  │  import { DevOsPlugin } from '@devos/plugin-sdk'       │  │
│  │                                                        │  │
│  │  const plugin = new DevOsPlugin({                      │  │
│  │    onCommand: async (cmd) => { ... },                  │  │
│  │    onPageOpen: async (page) => { ... },                │  │
│  │  })                                                    │  │
│  │                                                        │  │
│  │  All DevOS API calls go through the SDK,               │  │
│  │  which sends messages to the PluginHost.               │  │
│  │  The Worker cannot access the DOM, Tauri IPC,          │  │
│  │  or localStorage directly.                             │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

### Plugin API Surface

```typescript
// @devos/plugin-sdk — the only API plugins can call

interface DevOsPluginAPI {
  // Read operations (always permitted if declared in manifest)
  pages: {
    get(id: string): Promise<Page>
    list(projectId: string): Promise<Page[]>
    search(query: string): Promise<Page[]>
  }
  issues: {
    get(id: string): Promise<Issue>
    list(projectId: string, filters?: IssueFilters): Promise<Issue[]>
  }
  snippets: {
    list(): Promise<Snippet[]>
  }

  // Write operations (require explicit permission in manifest)
  pages: {
    create(input: CreatePageInput): Promise<Page>          // requires write:pages
    update(id: string, input: UpdatePageInput): Promise<Page>
  }
  issues: {
    create(input: CreateIssueInput): Promise<Issue>        // requires write:issues
    update(id: string, input: Partial<Issue>): Promise<Issue>
  }

  // UI extensions (contribute to DevOS UI)
  ui: {
    registerCommand(cmd: CommandDefinition): void
    registerBlockType(block: BlockTypeDefinition): void
    addStatusBarItem(item: StatusBarItemDefinition): void
    showToast(message: string, type: 'info'|'success'|'error'): void
    openModal(component: string, props: object): void
  }

  // Events (subscribe to DevOS events)
  events: {
    on(event: DevOsEventType, handler: (payload: unknown) => void): () => void
  }
}
```

### Extension Points

```
Extension Point          What it enables
──────────────────────────────────────────────────────────────
Custom block types       Render custom content inside the editor
                         (e.g., a Mermaid diagram block, a LaTeX block)

Command palette          Register new "> commands" with custom handlers
commands                 (e.g., "> import from Jira", "> run tests")

Sidebar panels           Add panels to the right contextual panel
                         (e.g., a GitHub PR summary panel)

Status bar widgets       Add small persistent items to the bottom bar
                         (e.g., current Git branch, CI status)

Issue integrations       Import issues from external sources
                         (e.g., pull in Jira backlog as DevOS issues)

Snippet executors        Add "Run in X" actions to code snippets
                         (e.g., "Run in Docker", "Send to Postman")

Webhook receivers        React to external events
                         (e.g., PR merged → close linked issue)
```

---

## 12. Deployment Architecture

### Infrastructure Overview

```
                     ┌─────────────────────────────────────────┐
                     │            Fly.io (Primary Region: iad)  │
                     │                                          │
  DevOS Clients ────>│  ┌──────────────┐   ┌────────────────┐  │
  (WebSocket +       │  │  Go API VM   │   │ Yjs Sync VM    │  │
   REST)             │  │  (2 vCPU,    │   │ (2 vCPU,       │  │
                     │  │   512MB RAM) │   │  1GB RAM)       │  │
                     │  │              │   │                 │  │
                     │  │  Handles:    │   │ Handles:        │  │
                     │  │  auth, REST  │   │ WS connections  │  │
                     │  │  CRUD        │   │ Yjs relay       │  │
                     │  └──────┬───────┘   └────────┬────────┘  │
                     │         │                    │           │
                     │         └──────────┬─────────┘           │
                     │                    │                     │
                     │         ┌──────────▼────────┐           │
                     │         │  Neon.tech         │           │
                     │         │  PostgreSQL 16      │           │
                     │         │  (Serverless,       │           │
                     │         │   auto-scales)      │           │
                     │         └───────────────────┘           │
                     │                                          │
                     │  ┌──────────────────────────────────┐   │
                     │  │  Tigris (S3-compatible)            │   │
                     │  │  Attachment storage               │   │
                     │  │  (for cloud-synced attachments)   │   │
                     │  └──────────────────────────────────┘   │
                     └─────────────────────────────────────────┘
                                       │
                     ┌─────────────────▼─────────────────┐
                     │      Fly.io Edge Regions           │
                     │  lhr (London) · nrt (Tokyo) ·     │
                     │  syd (Sydney)                      │
                     │                                    │
                     │  Stateless HTTP replicas only.     │
                     │  WebSocket connections route to    │
                     │  primary region (iad) for state    │
                     │  consistency.                      │
                     └───────────────────────────────────┘
```

### Desktop Distribution

```
Platform       Distribution method           Update mechanism
──────────────────────────────────────────────────────────────────
macOS          GitHub Releases (DMG +        Tauri updater (checks
               .app + notarized)             GitHub Releases API)
               Homebrew cask (community)

Windows        GitHub Releases (MSI +        Tauri updater
v1.5           NSIS installer)               Windows Store (future)

Linux          GitHub Releases               AppImage auto-update
v1.5           (AppImage + .deb + .rpm)      .deb/rpm via PPA/COPR
               Flathub (community)
```

### CI/CD Pipeline

```
Push to main branch
        │
        ▼
GitHub Actions:
  ┌──────────────────────────────────────────┐
  │  1. Lint + typecheck (Rust + TypeScript)  │
  │  2. Unit tests (Vitest + go test)         │
  │  3. Integration tests (Playwright)        │
  │  4. Visual regression (WebKit snapshot)   │
  └──────────────────────────────────────────┘
        │ (all pass)
        ▼
  ┌──────────────────────────────────────────┐
  │  Build Tauri app (matrix: mac, win, lin)  │
  │  Run schema migration on staging Neon DB  │
  │  Deploy Go API to Fly.io staging          │
  │  Smoke test against staging               │
  └──────────────────────────────────────────┘
        │ (tag release)
        ▼
  ┌──────────────────────────────────────────┐
  │  Codesign + notarize macOS app            │
  │  Upload to GitHub Releases                │
  │  Run Fly.io production deploy             │
  │  Update Homebrew cask PR (auto)           │
  └──────────────────────────────────────────┘
```

---

## 13. Decision Log

| ID | Decision | Alternatives Rejected | Reasoning |
|----|----------|-----------------------|-----------|
| ADR-001 | Tauri over Electron | Electron, Flutter, Qt | Bundle size and memory are first-class features. Tauri's WebKit risk is manageable on macOS-first strategy. |
| ADR-002 | Yjs over Automerge | Automerge 2.0, custom CRDT | Yjs has first-class TipTap integration, mature Rust implementation (y-crdt), and the largest ecosystem. Automerge 2.0 is compelling but TipTap integration requires more custom work. |
| ADR-003 | SQLite over LevelDB/RocksDB | LevelDB, RocksDB, IndexedDB | SQLite FTS5 is critical for <50ms search. LevelDB/RocksDB require building a query layer. IndexedDB is not accessible from Rust. |
| ADR-004 | Go over Node.js (server) | Node.js/Fastify, Rust/Axum | Go's goroutine model is ideal for WebSocket-heavy workloads. Rust/Axum is also excellent but increases Rust expertise requirement for the team. Node.js has worse memory characteristics for long-lived connections. |
| ADR-005 | Vanilla Extract over Tailwind | Tailwind CSS, CSS Modules, styled-components | Type-safe styles co-located with components, zero runtime, and no className collision at the density DevOS requires. Tailwind is too verbose for complex component variants. |
| ADR-006 | TipTap over Slate, Lexical | Slate.js, Lexical (Meta), BlockNote | TipTap's Yjs integration is production-grade. Lexical is newer with less CRDT maturity. Slate requires more custom CRDT work. BlockNote is TipTap-based but less extensible at schema level. |
| ADR-007 | ULIDs over UUIDs | UUID v4, UUID v7, NanoID | Time-sortable, URL-safe, no coordination required. UUID v7 is also time-sortable but ULID has better ecosystem support in Rust (ulid crate) and is already URL-safe without encoding. |
| ADR-008 | Passkeys as primary auth | Password + email, OAuth-only | Developers have high security awareness and modern hardware. Passkeys are phishing-resistant and faster than passwords. Magic link email is the fallback for environments without biometric hardware. |
| ADR-009 | Pixi.js over React Flow / Konva | React Flow, Konva, Fabric.js, tldraw | WebGL rendering at 60fps with 500+ objects. React Flow degrades severely at scale. tldraw is excellent but not embeddable as a library without tight coupling to their state model. |
| ADR-010 | Per-doc WebSocket vs. workspace-level | Single WS per workspace | Per-doc subscriptions minimize message volume — clients only receive updates for open documents. A workspace-level WS would require client-side filtering of all workspace activity. |

---

*This document is the living source of truth for DevOS architectural decisions. All significant deviations from this document require a new ADR entry in section 13.*