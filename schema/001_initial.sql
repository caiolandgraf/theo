-- =============================================================================
-- DevOS — Developer Workspace OS
-- Schema: 001_initial.sql
-- Database: SQLite 3.45+ (SQLCipher encrypted at rest)
-- =============================================================================
-- Conventions:
--   - All IDs are ULIDs stored as TEXT
--   - All timestamps are Unix milliseconds stored as INTEGER
--   - JSON blobs are TEXT columns named `*_json` or `metadata` / `settings`
--   - Soft deletes via `deleted_at` (NULL = alive)
--   - Yjs CRDT binary state is stored in `yjs_documents` / `yjs_updates`
-- =============================================================================

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA synchronous = NORMAL;
PRAGMA temp_store = MEMORY;
PRAGMA mmap_size = 268435456; -- 256 MB

-- =============================================================================
-- SCHEMA VERSIONING
-- =============================================================================

CREATE TABLE schema_migrations (
    version     INTEGER PRIMARY KEY,
    name        TEXT    NOT NULL,
    applied_at  INTEGER NOT NULL
);

INSERT INTO schema_migrations (version, name, applied_at)
VALUES (1, '001_initial', unixepoch() * 1000);

-- =============================================================================
-- IDENTITY & AUTH
-- =============================================================================

CREATE TABLE users (
    id              TEXT    PRIMARY KEY,                 -- ULID
    email           TEXT    NOT NULL,
    display_name    TEXT    NOT NULL,
    avatar_url      TEXT,
    -- WebAuthn / E2EE public key (PEM-encoded ECDSA P-256)
    public_key      TEXT,
    -- Opaque handle used for WebAuthn credential lookup
    webauthn_handle TEXT,
    -- Preferences blob: theme, keymap, density, etc.
    preferences     TEXT    NOT NULL DEFAULT '{}',
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    deleted_at      INTEGER,
    UNIQUE (email)
);

CREATE TABLE webauthn_credentials (
    id              TEXT    PRIMARY KEY,                 -- ULID
    user_id         TEXT    NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    credential_id   TEXT    NOT NULL,                   -- base64url
    public_key_cbor BLOB    NOT NULL,
    sign_count      INTEGER NOT NULL DEFAULT 0,
    transports      TEXT    NOT NULL DEFAULT '[]',       -- JSON array
    device_name     TEXT,
    created_at      INTEGER NOT NULL,
    last_used_at    INTEGER,
    UNIQUE (credential_id)
);

CREATE TABLE refresh_tokens (
    id              TEXT    PRIMARY KEY,                 -- ULID
    user_id         TEXT    NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash      TEXT    NOT NULL,                   -- SHA-256 of the raw token
    device_name     TEXT,
    ip_address      TEXT,
    expires_at      INTEGER NOT NULL,
    created_at      INTEGER NOT NULL,
    revoked_at      INTEGER,
    UNIQUE (token_hash)
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);

-- =============================================================================
-- WORKSPACES
-- =============================================================================

CREATE TABLE workspaces (
    id              TEXT    PRIMARY KEY,
    slug            TEXT    NOT NULL,
    name            TEXT    NOT NULL,
    description     TEXT,
    icon            TEXT,                               -- emoji char
    owner_id        TEXT    NOT NULL REFERENCES users (id),
    -- Encrypted symmetric key (per member, see workspace_keys)
    -- Workspace-level settings: default timezone, sprint length, etc.
    settings        TEXT    NOT NULL DEFAULT '{}',
    is_personal     INTEGER NOT NULL DEFAULT 1,         -- 0 = team workspace
    plan            TEXT    NOT NULL DEFAULT 'free',    -- free | pro | team | enterprise
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    deleted_at      INTEGER,
    UNIQUE (slug)
);

CREATE TABLE workspace_members (
    workspace_id    TEXT    NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    user_id         TEXT    NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role            TEXT    NOT NULL DEFAULT 'member',  -- owner | admin | member | viewer
    -- Encrypted workspace key, sealed to this member's public_key
    encrypted_key   TEXT,
    invited_by      TEXT    REFERENCES users (id),
    joined_at       INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    PRIMARY KEY (workspace_id, user_id)
);

CREATE INDEX idx_workspace_members_user ON workspace_members (user_id);

-- =============================================================================
-- PROJECTS
-- =============================================================================

CREATE TABLE projects (
    id              TEXT    PRIMARY KEY,
    workspace_id    TEXT    NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    slug            TEXT    NOT NULL,
    name            TEXT    NOT NULL,
    description     TEXT,
    icon            TEXT,                               -- emoji or icon-id
    color           TEXT,                               -- hex e.g. #6366F1
    -- Optional: path to a git repo on disk (enables git-provider mode)
    git_repo_path   TEXT,
    -- JSON: {github: {owner, repo, token_ref}, gitlab: {...}}
    integrations    TEXT    NOT NULL DEFAULT '{}',
    -- JSON: custom issue statuses, workflow config
    workflow_config TEXT    NOT NULL DEFAULT '{}',
    is_archived     INTEGER NOT NULL DEFAULT 0,
    sort_order      REAL    NOT NULL DEFAULT 0,
    created_by      TEXT    NOT NULL REFERENCES users (id),
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    deleted_at      INTEGER,
    UNIQUE (workspace_id, slug)
);

CREATE INDEX idx_projects_workspace ON projects (workspace_id, is_archived, sort_order);

-- =============================================================================
-- YJS CRDT STORAGE
-- Every collaborative entity (pages, issues, canvases) has a Yjs doc.
-- =============================================================================

CREATE TABLE yjs_documents (
    doc_id          TEXT    PRIMARY KEY,                -- matches entity's yjs_doc_id
    -- Latest compacted snapshot (binary Yjs state vector)
    snapshot        BLOB,
    -- Logical clock at snapshot time (used to determine which updates to apply)
    snapshot_clock  INTEGER NOT NULL DEFAULT 0,
    updated_at      INTEGER NOT NULL
);

CREATE TABLE yjs_updates (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    doc_id          TEXT    NOT NULL REFERENCES yjs_documents (doc_id) ON DELETE CASCADE,
    -- Binary Yjs incremental update
    update_data     BLOB    NOT NULL,
    -- The Yjs client ID that produced this update
    client_id       TEXT    NOT NULL,
    -- Sequence number for ordering within a client
    sequence        INTEGER NOT NULL DEFAULT 0,
    created_at      INTEGER NOT NULL
);

CREATE INDEX idx_yjs_updates_doc   ON yjs_updates (doc_id, id);
CREATE INDEX idx_yjs_updates_clock ON yjs_updates (doc_id, sequence);

-- =============================================================================
-- PAGES (Notes, Docs, ADRs, RFCs, Runbooks, API Docs, …)
-- =============================================================================

CREATE TABLE pages (
    id              TEXT    PRIMARY KEY,
    workspace_id    TEXT    NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    project_id      TEXT    REFERENCES projects (id) ON DELETE CASCADE,
    -- Self-referential parent for infinite nesting
    parent_id       TEXT    REFERENCES pages (id) ON DELETE SET NULL,
    title           TEXT    NOT NULL DEFAULT 'Untitled',
    slug            TEXT    NOT NULL,
    -- Discriminator for template rendering and metadata schema
    page_type       TEXT    NOT NULL DEFAULT 'note',
    -- note | adr | rfc | runbook | api-doc | system-design | db-schema | inbox
    --
    -- Type-specific status (e.g. ADR: proposed|accepted|deprecated|superseded)
    -- RFC: draft|review|final|withdrawn
    status          TEXT,
    icon            TEXT,
    cover_url       TEXT,
    -- YAML-compatible frontmatter stored as JSON
    -- Includes: tags (inline), custom fields, template-specific fields
    metadata        TEXT    NOT NULL DEFAULT '{}',
    is_archived     INTEGER NOT NULL DEFAULT 0,
    is_in_inbox     INTEGER NOT NULL DEFAULT 0,
    -- Fractional indexing for sidebar ordering
    sort_order      REAL    NOT NULL DEFAULT 0,
    -- Reference to the Yjs document that holds the block tree
    yjs_doc_id      TEXT    NOT NULL UNIQUE REFERENCES yjs_documents (doc_id),
    -- Denormalized plain-text snapshot for search (rebuilt from Yjs)
    text_content    TEXT    NOT NULL DEFAULT '',
    word_count      INTEGER NOT NULL DEFAULT 0,
    created_by      TEXT    NOT NULL REFERENCES users (id),
    updated_by      TEXT    REFERENCES users (id),
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    deleted_at      INTEGER,
    UNIQUE (project_id, slug)
);

CREATE INDEX idx_pages_workspace   ON pages (workspace_id, is_archived, deleted_at);
CREATE INDEX idx_pages_project     ON pages (project_id, is_archived, sort_order);
CREATE INDEX idx_pages_parent      ON pages (parent_id);
CREATE INDEX idx_pages_type        ON pages (page_type, workspace_id);
CREATE INDEX idx_pages_inbox       ON pages (workspace_id, is_in_inbox) WHERE is_in_inbox = 1;

-- Full-text search over pages (title + body)
CREATE VIRTUAL TABLE pages_fts USING fts5 (
    page_id  UNINDEXED,
    title,
    body,
    tokenize = 'porter unicode61'
);

-- =============================================================================
-- TAGS (global per workspace, applied to any entity type)
-- =============================================================================

CREATE TABLE tags (
    id              TEXT    PRIMARY KEY,
    workspace_id    TEXT    NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    name            TEXT    NOT NULL,
    color           TEXT    NOT NULL DEFAULT '#6366F1',
    created_at      INTEGER NOT NULL,
    UNIQUE (workspace_id, name)
);

CREATE INDEX idx_tags_workspace ON tags (workspace_id);

CREATE TABLE entity_tags (
    tag_id          TEXT    NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
    -- page | issue | snippet | canvas
    entity_type     TEXT    NOT NULL,
    entity_id       TEXT    NOT NULL,
    tagged_at       INTEGER NOT NULL,
    PRIMARY KEY (tag_id, entity_type, entity_id)
);

CREATE INDEX idx_entity_tags_entity ON entity_tags (entity_type, entity_id);

-- =============================================================================
-- ISSUES
-- =============================================================================

CREATE TABLE epics (
    id              TEXT    PRIMARY KEY,
    project_id      TEXT    NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    title           TEXT    NOT NULL,
    description     TEXT,
    status          TEXT    NOT NULL DEFAULT 'active',  -- active | completed | cancelled
    color           TEXT,
    start_date      INTEGER,
    end_date        INTEGER,
    sort_order      REAL    NOT NULL DEFAULT 0,
    created_by      TEXT    NOT NULL REFERENCES users (id),
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    deleted_at      INTEGER
);

CREATE INDEX idx_epics_project ON epics (project_id, status);

CREATE TABLE milestones (
    id              TEXT    PRIMARY KEY,
    project_id      TEXT    NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    title           TEXT    NOT NULL,
    description     TEXT,
    due_date        INTEGER,
    status          TEXT    NOT NULL DEFAULT 'open',    -- open | closed
    created_by      TEXT    NOT NULL REFERENCES users (id),
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    deleted_at      INTEGER
);

CREATE INDEX idx_milestones_project ON milestones (project_id, status);

CREATE TABLE sprints (
    id              TEXT    PRIMARY KEY,
    project_id      TEXT    NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    name            TEXT    NOT NULL,
    goal            TEXT,
    start_date      INTEGER NOT NULL,
    end_date        INTEGER NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'planned', -- planned | active | completed
    -- JSON: velocity, completed points, etc. (set on completion)
    retrospective   TEXT    NOT NULL DEFAULT '{}',
    created_by      TEXT    NOT NULL REFERENCES users (id),
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL
);

CREATE INDEX idx_sprints_project ON sprints (project_id, status);

CREATE TABLE issues (
    id              TEXT    PRIMARY KEY,
    project_id      TEXT    NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    -- Human-readable sequential number: PRJ-142
    sequence_number INTEGER NOT NULL,
    title           TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'todo',
    -- todo | in_progress | in_review | blocked | done | cancelled
    priority        TEXT    NOT NULL DEFAULT 'medium',
    -- urgent | high | medium | low | none
    assignee_id     TEXT    REFERENCES users (id) ON DELETE SET NULL,
    reporter_id     TEXT    NOT NULL REFERENCES users (id),
    epic_id         TEXT    REFERENCES epics (id) ON DELETE SET NULL,
    sprint_id       TEXT    REFERENCES sprints (id) ON DELETE SET NULL,
    milestone_id    TEXT    REFERENCES milestones (id) ON DELETE SET NULL,
    -- Self-referential: sub-issues
    parent_id       TEXT    REFERENCES issues (id) ON DELETE SET NULL,
    -- Story points / t-shirt size stored as integer (XS=1,S=2,M=3,L=5,XL=8,XXL=13)
    estimate        INTEGER,
    due_date        INTEGER,
    completed_at    INTEGER,
    -- Fractional indexing within a status column (kanban)
    sort_order      REAL    NOT NULL DEFAULT 0,
    -- Reference to the Yjs document that holds the issue description (full block editor)
    yjs_doc_id      TEXT    NOT NULL UNIQUE REFERENCES yjs_documents (doc_id),
    -- Denormalized plain-text for search
    text_content    TEXT    NOT NULL DEFAULT '',
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    deleted_at      INTEGER,
    UNIQUE (project_id, sequence_number)
);

CREATE INDEX idx_issues_project    ON issues (project_id, status, priority);
CREATE INDEX idx_issues_assignee   ON issues (assignee_id) WHERE assignee_id IS NOT NULL;
CREATE INDEX idx_issues_sprint     ON issues (sprint_id) WHERE sprint_id IS NOT NULL;
CREATE INDEX idx_issues_epic       ON issues (epic_id) WHERE epic_id IS NOT NULL;
CREATE INDEX idx_issues_milestone  ON issues (milestone_id) WHERE milestone_id IS NOT NULL;
CREATE INDEX idx_issues_parent     ON issues (parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX idx_issues_status     ON issues (project_id, status, sort_order);

-- Sequence counter per project (to avoid race conditions on sequence_number)
CREATE TABLE issue_sequences (
    project_id      TEXT    PRIMARY KEY REFERENCES projects (id) ON DELETE CASCADE,
    last_value      INTEGER NOT NULL DEFAULT 0
);

CREATE VIRTUAL TABLE issues_fts USING fts5 (
    issue_id UNINDEXED,
    title,
    body,
    tokenize = 'porter unicode61'
);

-- Many-to-many: issues ↔ tags (labels)
CREATE TABLE issue_labels (
    issue_id        TEXT    NOT NULL REFERENCES issues (id) ON DELETE CASCADE,
    tag_id          TEXT    NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
    added_at        INTEGER NOT NULL,
    PRIMARY KEY (issue_id, tag_id)
);

CREATE INDEX idx_issue_labels_tag ON issue_labels (tag_id);

-- Threaded comments on issues
CREATE TABLE issue_comments (
    id              TEXT    PRIMARY KEY,
    issue_id        TEXT    NOT NULL REFERENCES issues (id) ON DELETE CASCADE,
    author_id       TEXT    NOT NULL REFERENCES users (id),
    -- Parent comment for threading (NULL = top-level)
    parent_id       TEXT    REFERENCES issue_comments (id) ON DELETE SET NULL,
    yjs_doc_id      TEXT    NOT NULL UNIQUE REFERENCES yjs_documents (doc_id),
    text_content    TEXT    NOT NULL DEFAULT '',
    is_resolved     INTEGER NOT NULL DEFAULT 0,
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    deleted_at      INTEGER
);

CREATE INDEX idx_issue_comments_issue  ON issue_comments (issue_id, created_at);
CREATE INDEX idx_issue_comments_parent ON issue_comments (parent_id) WHERE parent_id IS NOT NULL;

-- Issue state transition audit log
CREATE TABLE issue_history (
    id              TEXT    PRIMARY KEY,
    issue_id        TEXT    NOT NULL REFERENCES issues (id) ON DELETE CASCADE,
    changed_by      TEXT    NOT NULL REFERENCES users (id),
    -- JSON object: {field: "status", from: "todo", to: "in_progress"}
    change          TEXT    NOT NULL,
    changed_at      INTEGER NOT NULL
);

CREATE INDEX idx_issue_history_issue ON issue_history (issue_id, changed_at);

-- =============================================================================
-- SNIPPETS
-- =============================================================================

CREATE TABLE snippets (
    id              TEXT    PRIMARY KEY,
    workspace_id    TEXT    NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    project_id      TEXT    REFERENCES projects (id) ON DELETE SET NULL,
    title           TEXT    NOT NULL,
    description     TEXT,
    language        TEXT    NOT NULL DEFAULT 'plaintext',
    -- Raw code content (not a Yjs doc — snippets are atomic, not collaborative)
    content         TEXT    NOT NULL,
    -- Optional: shell command to execute this snippet
    run_command     TEXT,
    is_pinned       INTEGER NOT NULL DEFAULT 0,
    copy_count      INTEGER NOT NULL DEFAULT 0,
    created_by      TEXT    NOT NULL REFERENCES users (id),
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    deleted_at      INTEGER
);

CREATE INDEX idx_snippets_workspace ON snippets (workspace_id, is_pinned, deleted_at);
CREATE INDEX idx_snippets_project   ON snippets (project_id) WHERE project_id IS NOT NULL;

CREATE VIRTUAL TABLE snippets_fts USING fts5 (
    snippet_id  UNINDEXED,
    title,
    description,
    content,
    tokenize = 'porter unicode61'
);

-- =============================================================================
-- CANVASES (Whiteboards)
-- =============================================================================

CREATE TABLE canvases (
    id              TEXT    PRIMARY KEY,
    workspace_id    TEXT    NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    project_id      TEXT    REFERENCES projects (id) ON DELETE SET NULL,
    title           TEXT    NOT NULL DEFAULT 'Untitled Canvas',
    -- Base64-encoded PNG thumbnail (small, ~200px wide, for sidebar previews)
    thumbnail       TEXT,
    -- Reference to Yjs document: stores canvas state as Y.Array<Y.Map>
    yjs_doc_id      TEXT    NOT NULL UNIQUE REFERENCES yjs_documents (doc_id),
    -- JSON: {zoom, panX, panY} — last known viewport for restoration
    viewport        TEXT    NOT NULL DEFAULT '{"zoom":1,"panX":0,"panY":0}',
    created_by      TEXT    NOT NULL REFERENCES users (id),
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    deleted_at      INTEGER
);

CREATE INDEX idx_canvases_workspace ON canvases (workspace_id, deleted_at);
CREATE INDEX idx_canvases_project   ON canvases (project_id) WHERE project_id IS NOT NULL;

-- Denormalized index of canvas objects for backlink resolution and search.
-- The authoritative state lives in the Yjs doc; this is rebuilt on sync.
CREATE TABLE canvas_objects (
    id              TEXT    PRIMARY KEY,                -- matches Y.Map id field
    canvas_id       TEXT    NOT NULL REFERENCES canvases (id) ON DELETE CASCADE,
    object_type     TEXT    NOT NULL,
    -- rect | ellipse | diamond | arrow | line | text | sticky | image | embed-page
    -- | embed-issue | embed-snippet | freehand | group
    label           TEXT,
    -- For embed objects: which entity is linked
    linked_type     TEXT,                               -- page | issue | snippet
    linked_id       TEXT,
    x               REAL    NOT NULL DEFAULT 0,
    y               REAL    NOT NULL DEFAULT 0,
    width           REAL,
    height          REAL,
    updated_at      INTEGER NOT NULL
);

CREATE INDEX idx_canvas_objects_canvas ON canvas_objects (canvas_id);
CREATE INDEX idx_canvas_objects_linked ON canvas_objects (linked_type, linked_id)
    WHERE linked_type IS NOT NULL;

-- =============================================================================
-- UNIVERSAL LINKS & BACKLINKS
-- =============================================================================

-- Every wikilink [[target]] or explicit link between entities is recorded here.
-- This table is the foundation of the knowledge graph.
CREATE TABLE links (
    id              TEXT    PRIMARY KEY,
    -- Source entity
    source_type     TEXT    NOT NULL,                   -- page | issue | snippet | canvas
    source_id       TEXT    NOT NULL,
    -- Target entity (may not exist yet — "dangling" links are allowed)
    target_type     TEXT    NOT NULL,
    target_id       TEXT    NOT NULL,
    -- Surrounding text captured at link-creation time (for backlink previews)
    context_snippet TEXT,
    -- How the link was created: wikilink | manual | auto (from issue creation)
    link_kind       TEXT    NOT NULL DEFAULT 'wikilink',
    created_at      INTEGER NOT NULL,
    UNIQUE (source_type, source_id, target_type, target_id)
);

CREATE INDEX idx_links_source ON links (source_type, source_id);
CREATE INDEX idx_links_target ON links (target_type, target_id);

-- External resource links (GitHub PRs, commits, branches, arbitrary URLs)
CREATE TABLE external_links (
    id              TEXT    PRIMARY KEY,
    entity_type     TEXT    NOT NULL,
    entity_id       TEXT    NOT NULL,
    url             TEXT    NOT NULL,
    link_type       TEXT    NOT NULL DEFAULT 'reference',
    -- pr | commit | branch | ci-run | reference | deployment
    title           TEXT,
    -- Cached metadata from external source (PR status, commit message, etc.)
    -- Refreshed periodically when online
    ext_metadata    TEXT    NOT NULL DEFAULT '{}',
    last_fetched_at INTEGER,
    created_by      TEXT    NOT NULL REFERENCES users (id),
    created_at      INTEGER NOT NULL,
    UNIQUE (entity_type, entity_id, url)
);

CREATE INDEX idx_external_links_entity ON external_links (entity_type, entity_id);

-- =============================================================================
-- ATTACHMENTS
-- =============================================================================

CREATE TABLE attachments (
    id              TEXT    PRIMARY KEY,
    workspace_id    TEXT    NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    entity_type     TEXT    NOT NULL,
    entity_id       TEXT    NOT NULL,
    file_name       TEXT    NOT NULL,
    -- Path relative to the workspace attachments directory
    -- e.g. "attachments/pages/01HX.../screenshot.png"
    file_path       TEXT    NOT NULL,
    file_size       INTEGER NOT NULL,
    mime_type       TEXT    NOT NULL,
    -- SHA-256 hex digest for deduplication
    checksum        TEXT    NOT NULL,
    -- For images: stored as JSON {width, height}
    dimensions      TEXT,
    uploaded_by     TEXT    NOT NULL REFERENCES users (id),
    created_at      INTEGER NOT NULL,
    deleted_at      INTEGER
);

CREATE INDEX idx_attachments_entity   ON attachments (entity_type, entity_id);
CREATE INDEX idx_attachments_checksum ON attachments (workspace_id, checksum);

-- =============================================================================
-- VERSION HISTORY (named snapshots)
-- Full history is implicit in yjs_updates; named versions are explicit bookmarks.
-- =============================================================================

CREATE TABLE named_versions (
    id              TEXT    PRIMARY KEY,
    entity_type     TEXT    NOT NULL,                   -- page | issue | canvas
    entity_id       TEXT    NOT NULL,
    name            TEXT    NOT NULL,                   -- e.g. "Before auth refactor"
    -- Binary Yjs snapshot at the moment this version was saved
    yjs_snapshot    BLOB    NOT NULL,
    -- Clock value from yjs_documents.snapshot_clock at capture time
    clock           INTEGER NOT NULL,
    created_by      TEXT    NOT NULL REFERENCES users (id),
    created_at      INTEGER NOT NULL
);

CREATE INDEX idx_named_versions_entity ON named_versions (entity_type, entity_id, created_at);

-- =============================================================================
-- SYNC STATE (tracks what has been pushed to / pulled from the cloud)
-- =============================================================================

CREATE TABLE sync_state (
    doc_id          TEXT    PRIMARY KEY REFERENCES yjs_documents (doc_id) ON DELETE CASCADE,
    -- Highest yjs_updates.id that has been confirmed synced to server
    last_synced_update_id INTEGER NOT NULL DEFAULT 0,
    -- Server-side sequence number (for ordering remote updates)
    server_sequence INTEGER NOT NULL DEFAULT 0,
    synced_at       INTEGER
);

-- Outbound queue for non-Yjs mutations (metadata changes, deletes, etc.)
-- Used to replay operations when coming back online after offline edits.
CREATE TABLE sync_queue (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    operation       TEXT    NOT NULL,                   -- JSON: {type, payload}
    entity_type     TEXT    NOT NULL,
    entity_id       TEXT    NOT NULL,
    -- Retry tracking
    attempts        INTEGER NOT NULL DEFAULT 0,
    last_error      TEXT,
    created_at      INTEGER NOT NULL,
    processed_at    INTEGER
);

CREATE INDEX idx_sync_queue_pending ON sync_queue (processed_at) WHERE processed_at IS NULL;

-- =============================================================================
-- SETTINGS & PREFERENCES
-- =============================================================================

CREATE TABLE workspace_settings (
    workspace_id    TEXT    PRIMARY KEY REFERENCES workspaces (id) ON DELETE CASCADE,
    -- Issue settings
    default_priority    TEXT    NOT NULL DEFAULT 'medium',
    default_assignee_id TEXT    REFERENCES users (id),
    sprint_length_days  INTEGER NOT NULL DEFAULT 14,
    -- Feature flags (JSON): {"sprints": true, "timeline": false}
    features            TEXT    NOT NULL DEFAULT '{}',
    updated_at          INTEGER NOT NULL
);

CREATE TABLE user_preferences (
    user_id         TEXT    PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    -- Appearance
    theme               TEXT    NOT NULL DEFAULT 'dark',    -- dark | light | system
    font_size           INTEGER NOT NULL DEFAULT 14,
    editor_font         TEXT    NOT NULL DEFAULT 'JetBrains Mono',
    ui_density          TEXT    NOT NULL DEFAULT 'compact', -- compact | comfortable
    -- Behaviour
    quick_capture_shortcut  TEXT NOT NULL DEFAULT 'Ctrl+Meta+Space',
    auto_save_interval_ms   INTEGER NOT NULL DEFAULT 500,
    -- Sidebar
    sidebar_width           INTEGER NOT NULL DEFAULT 220,
    sidebar_collapsed       INTEGER NOT NULL DEFAULT 0,
    -- Recent items (JSON array of {type, id, title, opened_at})
    recent_items            TEXT    NOT NULL DEFAULT '[]',
    -- Pinned sidebar items (JSON array of {type, id})
    pinned_items            TEXT    NOT NULL DEFAULT '[]',
    updated_at              INTEGER NOT NULL
);

-- Per-user, per-workspace tab state — restores open tabs across sessions
CREATE TABLE session_tabs (
    id              TEXT    PRIMARY KEY,
    user_id         TEXT    NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    workspace_id    TEXT    NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    -- Which pane (for split view): 0 = left/main, 1 = right
    pane_index      INTEGER NOT NULL DEFAULT 0,
    entity_type     TEXT    NOT NULL,                   -- page | issue | canvas | snippet | board
    entity_id       TEXT    NOT NULL,
    title           TEXT    NOT NULL,
    is_active       INTEGER NOT NULL DEFAULT 0,
    sort_order      REAL    NOT NULL DEFAULT 0,
    opened_at       INTEGER NOT NULL
);

CREATE INDEX idx_session_tabs_user ON session_tabs (user_id, workspace_id, pane_index, sort_order);

-- =============================================================================
-- PLUGIN REGISTRY
-- =============================================================================

CREATE TABLE plugins (
    id              TEXT    PRIMARY KEY,                -- reverse-domain: com.example.foo
    workspace_id    TEXT    NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    name            TEXT    NOT NULL,
    version         TEXT    NOT NULL,
    -- Declared permissions (JSON array of permission strings)
    permissions     TEXT    NOT NULL DEFAULT '[]',
    -- Full plugin manifest (JSON)
    manifest        TEXT    NOT NULL,
    -- Relative path to the plugin entry point JS file in the plugins directory
    entry_path      TEXT    NOT NULL,
    is_enabled      INTEGER NOT NULL DEFAULT 1,
    installed_by    TEXT    NOT NULL REFERENCES users (id),
    installed_at    INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    UNIQUE (workspace_id, id)
);

CREATE INDEX idx_plugins_workspace ON plugins (workspace_id, is_enabled);

-- =============================================================================
-- ACTIVITY LOG (local audit trail)
-- =============================================================================

CREATE TABLE activity_log (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id    TEXT    NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
    user_id         TEXT    REFERENCES users (id) ON DELETE SET NULL,
    -- Verb: created | updated | deleted | linked | status_changed | commented | etc.
    verb            TEXT    NOT NULL,
    entity_type     TEXT    NOT NULL,
    entity_id       TEXT    NOT NULL,
    -- JSON: any additional context (old/new values, etc.)
    payload         TEXT    NOT NULL DEFAULT '{}',
    created_at      INTEGER NOT NULL
);

CREATE INDEX idx_activity_log_workspace ON activity_log (workspace_id, created_at DESC);
CREATE INDEX idx_activity_log_entity    ON activity_log (entity_type, entity_id, created_at DESC);

-- Trim activity log to last 90 days via a scheduled VACUUM-style cleanup
-- (implemented in application layer, not a DB trigger)

-- =============================================================================
-- GRAPH CACHE (derived, rebuildable)
-- Materializes the knowledge graph for fast rendering.
-- Rebuilt from `links` on demand or at sync time.
-- =============================================================================

CREATE TABLE graph_nodes (
    id              TEXT    PRIMARY KEY,                -- entity_type + ':' + entity_id
    entity_type     TEXT    NOT NULL,
    entity_id       TEXT    NOT NULL,
    label           TEXT    NOT NULL,
    -- Precomputed layout position (can be overridden by user drag)
    x               REAL,
    y               REAL,
    -- Degree centrality (number of links)
    degree          INTEGER NOT NULL DEFAULT 0,
    updated_at      INTEGER NOT NULL,
    UNIQUE (entity_type, entity_id)
);

CREATE INDEX idx_graph_nodes_type ON graph_nodes (entity_type);

CREATE TABLE graph_edges (
    source_node_id  TEXT    NOT NULL REFERENCES graph_nodes (id) ON DELETE CASCADE,
    target_node_id  TEXT    NOT NULL REFERENCES graph_nodes (id) ON DELETE CASCADE,
    link_id         TEXT    NOT NULL REFERENCES links (id) ON DELETE CASCADE,
    PRIMARY KEY (source_node_id, target_node_id, link_id)
);

CREATE INDEX idx_graph_edges_source ON graph_edges (source_node_id);
CREATE INDEX idx_graph_edges_target ON graph_edges (target_node_id);

-- =============================================================================
-- TRIGGERS
-- =============================================================================

-- Automatically initialize issue sequence counter when a project is created
CREATE TRIGGER trg_project_sequence_init
AFTER INSERT ON projects
BEGIN
    INSERT INTO issue_sequences (project_id, last_value)
    VALUES (NEW.id, 0);
END;

-- Automatically assign sequence_number to new issues (atomic increment)
CREATE TRIGGER trg_issue_sequence_assign
BEFORE INSERT ON issues
WHEN NEW.sequence_number = 0
BEGIN
    UPDATE issue_sequences
    SET last_value = last_value + 1
    WHERE project_id = NEW.project_id;

    -- SQLite doesn't allow SELECT in BEFORE triggers for assignment,
    -- so sequence_number must be set by the application using:
    --   SELECT last_value FROM issue_sequences WHERE project_id = ?
    -- immediately after the UPDATE above, within the same transaction.
    SELECT RAISE(IGNORE);
END;

-- Keep pages_fts in sync when text_content is updated
CREATE TRIGGER trg_pages_fts_insert
AFTER INSERT ON pages
BEGIN
    INSERT INTO pages_fts (page_id, title, body)
    VALUES (NEW.id, NEW.title, NEW.text_content);
END;

CREATE TRIGGER trg_pages_fts_update
AFTER UPDATE OF title, text_content ON pages
BEGIN
    UPDATE pages_fts
    SET title = NEW.title,
        body  = NEW.text_content
    WHERE page_id = NEW.id;
END;

CREATE TRIGGER trg_pages_fts_delete
AFTER DELETE ON pages
BEGIN
    DELETE FROM pages_fts WHERE page_id = OLD.id;
END;

-- Keep issues_fts in sync
CREATE TRIGGER trg_issues_fts_insert
AFTER INSERT ON issues
BEGIN
    INSERT INTO issues_fts (issue_id, title, body)
    VALUES (NEW.id, NEW.title, NEW.text_content);
END;

CREATE TRIGGER trg_issues_fts_update
AFTER UPDATE OF title, text_content ON issues
BEGIN
    UPDATE issues_fts
    SET title = NEW.title,
        body  = NEW.text_content
    WHERE issue_id = NEW.id;
END;

CREATE TRIGGER trg_issues_fts_delete
AFTER DELETE ON issues
BEGIN
    DELETE FROM issues_fts WHERE issue_id = OLD.id;
END;

-- Keep snippets_fts in sync
CREATE TRIGGER trg_snippets_fts_insert
AFTER INSERT ON snippets
BEGIN
    INSERT INTO snippets_fts (snippet_id, title, description, content)
    VALUES (NEW.id, NEW.title, COALESCE(NEW.description, ''), NEW.content);
END;

CREATE TRIGGER trg_snippets_fts_update
AFTER UPDATE OF title, description, content ON snippets
BEGIN
    UPDATE snippets_fts
    SET title       = NEW.title,
        description = COALESCE(NEW.description, ''),
        content     = NEW.content
    WHERE snippet_id = NEW.id;
END;

CREATE TRIGGER trg_snippets_fts_delete
AFTER DELETE ON snippets
BEGIN
    DELETE FROM snippets_fts WHERE snippet_id = OLD.id;
END;

-- Update updated_at automatically for key tables
CREATE TRIGGER trg_pages_updated_at
AFTER UPDATE ON pages
BEGIN
    UPDATE pages SET updated_at = unixepoch() * 1000 WHERE id = NEW.id;
END;

CREATE TRIGGER trg_issues_updated_at
AFTER UPDATE ON issues
BEGIN
    UPDATE issues SET updated_at = unixepoch() * 1000 WHERE id = NEW.id;
END;

CREATE TRIGGER trg_canvases_updated_at
AFTER UPDATE ON canvases
BEGIN
    UPDATE canvases SET updated_at = unixepoch() * 1000 WHERE id = NEW.id;
END;

-- =============================================================================
-- VIEWS (convenience queries used frequently by the application)
-- =============================================================================

-- All issues for a project with denormalized display fields
CREATE VIEW v_issues_display AS
SELECT
    i.id,
    i.project_id,
    p.slug        AS project_slug,
    p.name        AS project_name,
    i.sequence_number,
    p.slug || '-' || i.sequence_number AS issue_key,
    i.title,
    i.status,
    i.priority,
    i.estimate,
    i.due_date,
    i.completed_at,
    i.sort_order,
    i.created_at,
    i.updated_at,
    -- Assignee
    u_a.id           AS assignee_id,
    u_a.display_name AS assignee_name,
    u_a.avatar_url   AS assignee_avatar,
    -- Reporter
    u_r.id           AS reporter_id,
    u_r.display_name AS reporter_name,
    -- Epic
    e.id             AS epic_id,
    e.title          AS epic_title,
    e.color          AS epic_color,
    -- Sprint
    s.id             AS sprint_id,
    s.name           AS sprint_name,
    s.status         AS sprint_status,
    -- Milestone
    m.id             AS milestone_id,
    m.title          AS milestone_title,
    -- Sub-issue count
    (SELECT COUNT(*) FROM issues si WHERE si.parent_id = i.id AND si.deleted_at IS NULL)
                     AS sub_issue_count,
    -- Comment count
    (SELECT COUNT(*) FROM issue_comments ic WHERE ic.issue_id = i.id AND ic.deleted_at IS NULL)
                     AS comment_count,
    -- Linked page count
    (SELECT COUNT(*) FROM links l WHERE l.source_type = 'issue' AND l.source_id = i.id)
                     AS link_count
FROM issues i
JOIN projects      p   ON p.id = i.project_id
LEFT JOIN users    u_a ON u_a.id = i.assignee_id
LEFT JOIN users    u_r ON u_r.id = i.reporter_id
LEFT JOIN epics    e   ON e.id = i.epic_id
LEFT JOIN sprints  s   ON s.id = i.sprint_id
LEFT JOIN milestones m ON m.id = i.milestone_id
WHERE i.deleted_at IS NULL;

-- Pages with backlink counts (used for knowledge graph node sizing)
CREATE VIEW v_pages_with_backlink_count AS
SELECT
    pg.id,
    pg.workspace_id,
    pg.project_id,
    pg.title,
    pg.page_type,
    pg.status,
    pg.icon,
    pg.slug,
    pg.parent_id,
    pg.is_archived,
    pg.is_in_inbox,
    pg.sort_order,
    pg.created_by,
    pg.created_at,
    pg.updated_at,
    COALESCE(bl.backlink_count, 0) AS backlink_count,
    COALESCE(ol.outlink_count,  0) AS outlink_count
FROM pages pg
LEFT JOIN (
    SELECT target_id AS page_id, COUNT(*) AS backlink_count
    FROM links
    WHERE target_type = 'page'
    GROUP BY target_id
) bl ON bl.page_id = pg.id
LEFT JOIN (
    SELECT source_id AS page_id, COUNT(*) AS outlink_count
    FROM links
    WHERE source_type = 'page'
    GROUP BY source_id
) ol ON ol.page_id = pg.id
WHERE pg.deleted_at IS NULL;

-- Sprint progress summary
CREATE VIEW v_sprint_progress AS
SELECT
    s.id             AS sprint_id,
    s.project_id,
    s.name,
    s.status,
    s.start_date,
    s.end_date,
    COUNT(i.id)      AS total_issues,
    SUM(CASE WHEN i.status = 'done'      THEN 1 ELSE 0 END) AS done_count,
    SUM(CASE WHEN i.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
    SUM(CASE WHEN i.status NOT IN ('done','cancelled') THEN 1 ELSE 0 END) AS open_count,
    COALESCE(SUM(i.estimate), 0)         AS total_points,
    COALESCE(SUM(CASE WHEN i.status = 'done' THEN i.estimate ELSE 0 END), 0)
                                         AS completed_points
FROM sprints s
LEFT JOIN issues i ON i.sprint_id = s.id AND i.deleted_at IS NULL
GROUP BY s.id;

-- =============================================================================
-- END OF INITIAL MIGRATION
-- =============================================================================
