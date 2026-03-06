// =============================================================================
// Theo — IPC Commands
// All #[tauri::command] functions exposed to the React frontend via Tauri IPC.
// =============================================================================


use chrono::Utc;
use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::{AppHandle, Manager};

use crate::{db, AppError};

type Result<T, E = AppError> = std::result::Result<T, E>;

// =============================================================================
// DTOs
// =============================================================================

// ── Search ────────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize)]
pub struct SearchResult {
    pub id: String,
    pub entity_type: String,
    pub title: String,
    pub snippet: String,
    pub rank: f64,
}

// ── Pages ─────────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize)]
pub struct PageRow {
    pub id: String,
    pub workspace_id: String,
    pub project_id: Option<String>,
    pub parent_id: Option<String>,
    pub title: String,
    pub slug: String,
    pub page_type: String,
    pub status: Option<String>,
    pub icon: Option<String>,
    pub metadata: String,
    pub is_archived: bool,
    pub sort_order: f64,
    pub text_content: String,
    pub word_count: i64,
    pub created_at: i64,
    pub updated_at: i64,
    pub deleted_at: Option<i64>,
}

#[derive(Debug, Deserialize)]
pub struct UpsertPagePayload {
    pub id: String,
    pub workspace_id: String,
    pub project_id: Option<String>,
    pub parent_id: Option<String>,
    pub title: String,
    pub slug: String,
    pub page_type: String,
    pub status: Option<String>,
    pub icon: Option<String>,
    pub metadata: Option<String>,
    pub is_archived: Option<bool>,
    pub sort_order: Option<f64>,
    pub text_content: Option<String>,
    pub word_count: Option<i64>,
    pub created_by: String,
    pub created_at: i64,
    pub updated_at: i64,
}

// ── Issues ────────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize)]
pub struct IssueRow {
    pub id: String,
    pub project_id: String,
    pub sequence_number: i64,
    pub title: String,
    pub status: String,
    pub priority: String,
    pub assignee_id: Option<String>,
    pub reporter_id: String,
    pub epic_id: Option<String>,
    pub sprint_id: Option<String>,
    pub parent_id: Option<String>,
    pub estimate: Option<i64>,
    pub due_date: Option<i64>,
    pub completed_at: Option<i64>,
    pub sort_order: f64,
    pub text_content: String,
    pub created_at: i64,
    pub updated_at: i64,
    pub deleted_at: Option<i64>,
}

#[derive(Debug, Deserialize)]
pub struct UpsertIssuePayload {
    pub id: String,
    pub project_id: String,
    pub title: String,
    pub status: Option<String>,
    pub priority: Option<String>,
    pub assignee_id: Option<String>,
    pub reporter_id: String,
    pub epic_id: Option<String>,
    pub sprint_id: Option<String>,
    pub parent_id: Option<String>,
    pub estimate: Option<i64>,
    pub due_date: Option<i64>,
    pub sort_order: Option<f64>,
    pub text_content: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
}

// ── Snippets ──────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize)]
pub struct SnippetRow {
    pub id: String,
    pub workspace_id: String,
    pub project_id: Option<String>,
    pub title: String,
    pub description: Option<String>,
    pub language: String,
    pub content: String,
    pub run_command: Option<String>,
    pub is_pinned: bool,
    pub copy_count: i64,
    pub created_by: String,
    pub created_at: i64,
    pub updated_at: i64,
    pub deleted_at: Option<i64>,
}

#[derive(Debug, Deserialize)]
pub struct UpsertSnippetPayload {
    pub id: String,
    pub workspace_id: String,
    pub project_id: Option<String>,
    pub title: String,
    pub description: Option<String>,
    pub language: String,
    pub content: String,
    pub run_command: Option<String>,
    pub is_pinned: Option<bool>,
    pub created_by: String,
    pub created_at: i64,
    pub updated_at: i64,
}

// ── Yjs ───────────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize)]
pub struct YjsSnapshotRow {
    pub doc_id: String,
    pub snapshot: Option<Vec<u8>>,
    pub snapshot_clock: i64,
    pub updated_at: i64,
}

#[derive(Debug, Serialize)]
pub struct YjsUpdateRow {
    pub id: i64,
    pub doc_id: String,
    pub update_data: Vec<u8>,
    pub client_id: String,
    pub sequence: i64,
    pub created_at: i64,
}

// =============================================================================
// Pages
// =============================================================================

#[tauri::command]
pub async fn get_pages(workspace_id: String) -> Result<Vec<PageRow>> {
    let rows = sqlx::query(
        r#"
        SELECT id, workspace_id, project_id, parent_id, title, slug, page_type,
               status, icon, metadata, is_archived, sort_order, text_content,
               word_count, created_at, updated_at, deleted_at
        FROM   pages
        WHERE  workspace_id = ? AND deleted_at IS NULL
        ORDER  BY sort_order ASC, created_at ASC
        "#,
    )
    .bind(&workspace_id)
    .fetch_all(db())
    .await?;

    Ok(rows
        .into_iter()
        .map(|r| PageRow {
            id: r.get("id"),
            workspace_id: r.get("workspace_id"),
            project_id: r.get("project_id"),
            parent_id: r.get("parent_id"),
            title: r.get("title"),
            slug: r.get("slug"),
            page_type: r.get("page_type"),
            status: r.get("status"),
            icon: r.get("icon"),
            metadata: r
                .get::<Option<String>, _>("metadata")
                .unwrap_or_else(|| "{}".to_string()),
            is_archived: r.get::<bool, _>("is_archived"),
            sort_order: r.get("sort_order"),
            text_content: r
                .get::<Option<String>, _>("text_content")
                .unwrap_or_default(),
            word_count: r.get::<Option<i64>, _>("word_count").unwrap_or(0),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
            deleted_at: r.get("deleted_at"),
        })
        .collect())
}

#[tauri::command]
pub async fn upsert_page(payload: UpsertPagePayload) -> Result<()> {
    let metadata = payload.metadata.unwrap_or_else(|| "{}".to_string());
    let text_content = payload.text_content.unwrap_or_default();
    let word_count = payload.word_count.unwrap_or(0);
    let is_archived = payload.is_archived.unwrap_or(false);
    let sort_order = payload.sort_order.unwrap_or(0.0);
    let doc_id = format!("page:{}", payload.id);
    let now_ms = payload.updated_at;

    sqlx::query(
        r#"
        INSERT INTO yjs_documents (doc_id, snapshot, snapshot_clock, updated_at)
        VALUES (?, NULL, 0, ?)
        ON CONFLICT(doc_id) DO NOTHING
        "#,
    )
    .bind(&doc_id)
    .bind(now_ms)
    .execute(db())
    .await?;

    sqlx::query(
        r#"
        INSERT INTO pages
            (id, workspace_id, project_id, parent_id, title, slug, page_type,
             status, icon, metadata, is_archived, sort_order, yjs_doc_id,
             text_content, word_count, created_by, updated_by,
             created_at, updated_at, deleted_at)
        VALUES
            (?, ?, ?, ?, ?, ?, ?,
             ?, ?, ?, ?, ?, ?,
             ?, ?, ?, ?,
             ?, ?, NULL)
        ON CONFLICT(id) DO UPDATE SET
            title        = excluded.title,
            slug         = excluded.slug,
            page_type    = excluded.page_type,
            status       = excluded.status,
            icon         = excluded.icon,
            metadata     = excluded.metadata,
            is_archived  = excluded.is_archived,
            sort_order   = excluded.sort_order,
            text_content = excluded.text_content,
            word_count   = excluded.word_count,
            updated_by   = excluded.updated_by,
            updated_at   = excluded.updated_at
        "#,
    )
    .bind(&payload.id)
    .bind(&payload.workspace_id)
    .bind(&payload.project_id)
    .bind(&payload.parent_id)
    .bind(&payload.title)
    .bind(&payload.slug)
    .bind(&payload.page_type)
    .bind(&payload.status)
    .bind(&payload.icon)
    .bind(&metadata)
    .bind(is_archived)
    .bind(sort_order)
    .bind(&doc_id)
    .bind(&text_content)
    .bind(word_count)
    .bind(&payload.created_by)
    .bind(&payload.created_by) // updated_by = created_by on create
    .bind(payload.created_at)
    .bind(payload.updated_at)
    .execute(db())
    .await?;

    Ok(())
}

#[tauri::command]
pub async fn delete_page(page_id: String) -> Result<()> {
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE pages SET deleted_at = ? WHERE id = ?")
        .bind(now)
        .bind(&page_id)
        .execute(db())
        .await?;
    Ok(())
}

// =============================================================================
// Issues
// =============================================================================

#[tauri::command]
pub async fn get_issues(project_id: String) -> Result<Vec<IssueRow>> {
    let rows = sqlx::query(
        r#"
        SELECT id, project_id, sequence_number, title, status, priority,
               assignee_id, reporter_id, epic_id, sprint_id, parent_id,
               estimate, due_date, completed_at, sort_order, text_content,
               created_at, updated_at, deleted_at
        FROM   issues
        WHERE  project_id = ? AND deleted_at IS NULL
        ORDER  BY sort_order ASC, created_at ASC
        "#,
    )
    .bind(&project_id)
    .fetch_all(db())
    .await?;

    Ok(rows
        .into_iter()
        .map(|r| IssueRow {
            id: r.get("id"),
            project_id: r.get("project_id"),
            sequence_number: r.get("sequence_number"),
            title: r.get("title"),
            status: r.get("status"),
            priority: r.get("priority"),
            assignee_id: r.get("assignee_id"),
            reporter_id: r.get("reporter_id"),
            epic_id: r.get("epic_id"),
            sprint_id: r.get("sprint_id"),
            parent_id: r.get("parent_id"),
            estimate: r.get("estimate"),
            due_date: r.get("due_date"),
            completed_at: r.get("completed_at"),
            sort_order: r.get("sort_order"),
            text_content: r
                .get::<Option<String>, _>("text_content")
                .unwrap_or_default(),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
            deleted_at: r.get("deleted_at"),
        })
        .collect())
}

#[tauri::command]
pub async fn upsert_issue(payload: UpsertIssuePayload) -> Result<()> {
    let doc_id = format!("issue:{}", payload.id);
    let now_ms = payload.updated_at;

    sqlx::query(
        r#"
        INSERT INTO yjs_documents (doc_id, snapshot, snapshot_clock, updated_at)
        VALUES (?, NULL, 0, ?)
        ON CONFLICT(doc_id) DO NOTHING
        "#,
    )
    .bind(&doc_id)
    .bind(now_ms)
    .execute(db())
    .await?;

    let seq: i64 = sqlx::query_scalar(
        "SELECT COALESCE(MAX(sequence_number), 0) + 1 FROM issues WHERE project_id = ?",
    )
    .bind(&payload.project_id)
    .fetch_one(db())
    .await?;

    let status = payload.status.unwrap_or_else(|| "todo".to_string());
    let priority = payload.priority.unwrap_or_else(|| "medium".to_string());
    let sort_order = payload.sort_order.unwrap_or(0.0);
    let text_content = payload.text_content.unwrap_or_default();

    sqlx::query(
        r#"
        INSERT INTO issues
            (id, project_id, sequence_number, title, status, priority,
             assignee_id, reporter_id, epic_id, sprint_id, parent_id,
             estimate, due_date, sort_order, yjs_doc_id, text_content,
             created_at, updated_at, deleted_at)
        VALUES
            (?, ?, ?, ?, ?, ?,
             ?, ?, ?, ?, ?,
             ?, ?, ?, ?, ?,
             ?, ?, NULL)
        ON CONFLICT(id) DO UPDATE SET
            title        = excluded.title,
            status       = excluded.status,
            priority     = excluded.priority,
            assignee_id  = excluded.assignee_id,
            epic_id      = excluded.epic_id,
            sprint_id    = excluded.sprint_id,
            parent_id    = excluded.parent_id,
            estimate     = excluded.estimate,
            due_date     = excluded.due_date,
            sort_order   = excluded.sort_order,
            text_content = excluded.text_content,
            updated_at   = excluded.updated_at
        "#,
    )
    .bind(&payload.id)
    .bind(&payload.project_id)
    .bind(seq)
    .bind(&payload.title)
    .bind(&status)
    .bind(&priority)
    .bind(&payload.assignee_id)
    .bind(&payload.reporter_id)
    .bind(&payload.epic_id)
    .bind(&payload.sprint_id)
    .bind(&payload.parent_id)
    .bind(payload.estimate)
    .bind(payload.due_date)
    .bind(sort_order)
    .bind(&doc_id)
    .bind(&text_content)
    .bind(payload.created_at)
    .bind(payload.updated_at)
    .execute(db())
    .await?;

    Ok(())
}

#[tauri::command]
pub async fn delete_issue(issue_id: String) -> Result<()> {
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE issues SET deleted_at = ? WHERE id = ?")
        .bind(now)
        .bind(&issue_id)
        .execute(db())
        .await?;
    Ok(())
}

// =============================================================================
// Snippets
// =============================================================================

#[tauri::command]
pub async fn get_snippets(workspace_id: String) -> Result<Vec<SnippetRow>> {
    let rows = sqlx::query(
        r#"
        SELECT id, workspace_id, project_id, title, description, language,
               content, run_command, is_pinned, copy_count, created_by,
               created_at, updated_at, deleted_at
        FROM   snippets
        WHERE  workspace_id = ? AND deleted_at IS NULL
        ORDER  BY is_pinned DESC, updated_at DESC
        "#,
    )
    .bind(&workspace_id)
    .fetch_all(db())
    .await?;

    Ok(rows
        .into_iter()
        .map(|r| SnippetRow {
            id: r.get("id"),
            workspace_id: r.get("workspace_id"),
            project_id: r.get("project_id"),
            title: r.get("title"),
            description: r.get("description"),
            language: r.get("language"),
            content: r.get("content"),
            run_command: r.get("run_command"),
            is_pinned: r.get::<bool, _>("is_pinned"),
            copy_count: r.get::<i64, _>("copy_count"),
            created_by: r.get("created_by"),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
            deleted_at: r.get("deleted_at"),
        })
        .collect())
}

#[tauri::command]
pub async fn upsert_snippet(payload: UpsertSnippetPayload) -> Result<()> {
    let is_pinned = payload.is_pinned.unwrap_or(false);

    sqlx::query(
        r#"
        INSERT INTO snippets
            (id, workspace_id, project_id, title, description, language,
             content, run_command, is_pinned, copy_count, created_by,
             created_at, updated_at, deleted_at)
        VALUES
            (?, ?, ?, ?, ?, ?,
             ?, ?, ?, 0, ?,
             ?, ?, NULL)
        ON CONFLICT(id) DO UPDATE SET
            title        = excluded.title,
            description  = excluded.description,
            language     = excluded.language,
            content      = excluded.content,
            run_command  = excluded.run_command,
            is_pinned    = excluded.is_pinned,
            updated_at   = excluded.updated_at
        "#,
    )
    .bind(&payload.id)
    .bind(&payload.workspace_id)
    .bind(&payload.project_id)
    .bind(&payload.title)
    .bind(&payload.description)
    .bind(&payload.language)
    .bind(&payload.content)
    .bind(&payload.run_command)
    .bind(is_pinned)
    .bind(&payload.created_by)
    .bind(payload.created_at)
    .bind(payload.updated_at)
    .execute(db())
    .await?;

    Ok(())
}

#[tauri::command]
pub async fn delete_snippet(snippet_id: String) -> Result<()> {
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE snippets SET deleted_at = ? WHERE id = ?")
        .bind(now)
        .bind(&snippet_id)
        .execute(db())
        .await?;
    Ok(())
}

#[tauri::command]
pub async fn increment_snippet_copy_count(snippet_id: String) -> Result<()> {
    sqlx::query(
        "UPDATE snippets SET copy_count = copy_count + 1, updated_at = ? WHERE id = ?",
    )
    .bind(Utc::now().timestamp_millis())
    .bind(&snippet_id)
    .execute(db())
    .await?;
    Ok(())
}

// =============================================================================
// Full-Text Search (SQLite FTS5)
// =============================================================================

/// Cross-entity full-text search using SQLite FTS5.
/// Searches pages, issues, and snippets in one query and returns
/// merged results ranked by relevance (BM25).
#[tauri::command]
pub async fn fts_search(
    workspace_id: String,
    query: String,
    limit: Option<i64>,
) -> Result<Vec<SearchResult>> {
    if query.trim().is_empty() {
        return Ok(vec![]);
    }

    let limit = limit.unwrap_or(20).min(100);
    let fts_query = sanitise_fts_query(&query);

    // Pages
    let page_rows = sqlx::query(
        r#"
        SELECT p.id, p.title,
               snippet(pages_fts, 1, '<mark>', '</mark>', '…', 20) AS snip,
               bm25(pages_fts) AS rank
        FROM   pages_fts
        JOIN   pages p ON p.id = pages_fts.page_id
        WHERE  pages_fts MATCH ?
          AND  p.workspace_id = ?
          AND  p.deleted_at IS NULL
        ORDER  BY rank
        LIMIT  ?
        "#,
    )
    .bind(&fts_query)
    .bind(&workspace_id)
    .bind(limit)
    .fetch_all(db())
    .await?;

    let mut results: Vec<SearchResult> = page_rows
        .into_iter()
        .map(|r| SearchResult {
            id: r.get("id"),
            entity_type: "page".to_string(),
            title: r.get("title"),
            snippet: r.get::<Option<String>, _>("snip").unwrap_or_default(),
            rank: r.get::<f64, _>("rank"),
        })
        .collect();

    // Issues (join through projects to get workspace filter)
    let issue_rows = sqlx::query(
        r#"
        SELECT i.id, i.title,
               snippet(issues_fts, 1, '<mark>', '</mark>', '…', 20) AS snip,
               bm25(issues_fts) AS rank
        FROM   issues_fts
        JOIN   issues   i ON i.id = issues_fts.issue_id
        JOIN   projects p ON p.id = i.project_id
        WHERE  issues_fts MATCH ?
          AND  p.workspace_id = ?
          AND  i.deleted_at IS NULL
        ORDER  BY rank
        LIMIT  ?
        "#,
    )
    .bind(&fts_query)
    .bind(&workspace_id)
    .bind(limit)
    .fetch_all(db())
    .await?;

    results.extend(issue_rows.into_iter().map(|r| SearchResult {
        id: r.get("id"),
        entity_type: "issue".to_string(),
        title: r.get("title"),
        snippet: r.get::<Option<String>, _>("snip").unwrap_or_default(),
        rank: r.get::<f64, _>("rank"),
    }));

    // Snippets
    let snippet_rows = sqlx::query(
        r#"
        SELECT s.id, s.title,
               snippet(snippets_fts, 1, '<mark>', '</mark>', '…', 20) AS snip,
               bm25(snippets_fts) AS rank
        FROM   snippets_fts
        JOIN   snippets s ON s.id = snippets_fts.snippet_id
        WHERE  snippets_fts MATCH ?
          AND  s.workspace_id = ?
          AND  s.deleted_at IS NULL
        ORDER  BY rank
        LIMIT  ?
        "#,
    )
    .bind(&fts_query)
    .bind(&workspace_id)
    .bind(limit)
    .fetch_all(db())
    .await?;

    results.extend(snippet_rows.into_iter().map(|r| SearchResult {
        id: r.get("id"),
        entity_type: "snippet".to_string(),
        title: r.get("title"),
        snippet: r.get::<Option<String>, _>("snip").unwrap_or_default(),
        rank: r.get::<f64, _>("rank"),
    }));

    // Sort all results by BM25 rank (lower = better in SQLite FTS5)
    results.sort_by(|a, b| {
        a.rank
            .partial_cmp(&b.rank)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    results.truncate(limit as usize);

    Ok(results)
}

/// Sanitise an FTS query: escape special chars, then append `*` to the last
/// token so the user gets prefix-match behaviour while typing.
fn sanitise_fts_query(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return String::new();
    }
    let cleaned = trimmed
        .replace('"', "")
        .replace('(', "")
        .replace(')', "")
        .replace('-', " ")
        .replace('^', "");

    let tokens: Vec<&str> = cleaned.split_whitespace().collect();
    if tokens.is_empty() {
        return String::new();
    }
    let last = tokens.len() - 1;
    tokens
        .iter()
        .enumerate()
        .map(|(i, t)| {
            if i == last {
                format!("\"{}\"*", t)
            } else {
                format!("\"{}\"", t)
            }
        })
        .collect::<Vec<_>>()
        .join(" ")
}

// =============================================================================
// Yjs Documents
// =============================================================================

#[tauri::command]
pub async fn get_yjs_document(doc_id: String) -> Result<Option<YjsSnapshotRow>> {
    let row = sqlx::query(
        "SELECT doc_id, snapshot, snapshot_clock, updated_at FROM yjs_documents WHERE doc_id = ?",
    )
    .bind(&doc_id)
    .fetch_optional(db())
    .await?;

    Ok(row.map(|r| YjsSnapshotRow {
        doc_id: r.get("doc_id"),
        snapshot: r.get("snapshot"),
        snapshot_clock: r.get("snapshot_clock"),
        updated_at: r.get("updated_at"),
    }))
}

#[tauri::command]
pub async fn get_yjs_updates(doc_id: String, after_id: Option<i64>) -> Result<Vec<YjsUpdateRow>> {
    let after = after_id.unwrap_or(0);
    let rows = sqlx::query(
        r#"
        SELECT id, doc_id, update_data, client_id, sequence, created_at
        FROM   yjs_updates
        WHERE  doc_id = ? AND id > ?
        ORDER  BY id ASC
        "#,
    )
    .bind(&doc_id)
    .bind(after)
    .fetch_all(db())
    .await?;

    Ok(rows
        .into_iter()
        .map(|r| YjsUpdateRow {
            id: r.get("id"),
            doc_id: r.get("doc_id"),
            update_data: r.get("update_data"),
            client_id: r.get("client_id"),
            sequence: r.get("sequence"),
            created_at: r.get("created_at"),
        })
        .collect())
}

#[tauri::command]
pub async fn append_yjs_update(
    doc_id: String,
    update_data: Vec<u8>,
    client_id: String,
) -> Result<i64> {
    let now = Utc::now().timestamp_millis();

    sqlx::query(
        r#"
        INSERT INTO yjs_documents (doc_id, snapshot, snapshot_clock, updated_at)
        VALUES (?, NULL, 0, ?)
        ON CONFLICT(doc_id) DO UPDATE SET updated_at = excluded.updated_at
        "#,
    )
    .bind(&doc_id)
    .bind(now)
    .execute(db())
    .await?;

    let seq: i64 = sqlx::query_scalar(
        "SELECT COALESCE(MAX(sequence), 0) + 1 FROM yjs_updates WHERE doc_id = ?",
    )
    .bind(&doc_id)
    .fetch_one(db())
    .await?;

    let id: i64 = sqlx::query_scalar(
        r#"
        INSERT INTO yjs_updates (doc_id, update_data, client_id, sequence, created_at)
        VALUES (?, ?, ?, ?, ?)
        RETURNING id
        "#,
    )
    .bind(&doc_id)
    .bind(&update_data)
    .bind(&client_id)
    .bind(seq)
    .bind(now)
    .fetch_one(db())
    .await?;

    Ok(id)
}

#[tauri::command]
pub async fn compact_yjs_document(
    doc_id: String,
    snapshot: Vec<u8>,
    new_clock: i64,
) -> Result<()> {
    let now = Utc::now().timestamp_millis();

    sqlx::query(
        r#"
        UPDATE yjs_documents
        SET snapshot = ?, snapshot_clock = ?, updated_at = ?
        WHERE doc_id = ?
        "#,
    )
    .bind(&snapshot)
    .bind(new_clock)
    .bind(now)
    .bind(&doc_id)
    .execute(db())
    .await?;

    sqlx::query("DELETE FROM yjs_updates WHERE doc_id = ? AND sequence <= ?")
        .bind(&doc_id)
        .bind(new_clock)
        .execute(db())
        .await?;

    Ok(())
}

// =============================================================================
// App / Window
// =============================================================================

#[tauri::command]
pub fn get_platform() -> String {
    std::env::consts::OS.to_string()
}

#[tauri::command]
pub async fn show_main_window(app: AppHandle) -> Result<()> {
    if let Some(win) = app.get_webview_window("main") {
        win.show().ok();
        win.set_focus().ok();
    }
    Ok(())
}

/// Open a URL in the system default browser via tauri-plugin-opener.
#[tauri::command]
pub async fn open_external(url: String, app: AppHandle) -> Result<()> {
    use tauri_plugin_opener::OpenerExt;
    app.opener()
        .open_url(&url, None::<&str>)
        .map_err(|e| AppError(anyhow::anyhow!(e)))?;
    Ok(())
}

/// Toggle the Quick Capture floating window.
#[tauri::command]
pub async fn open_quick_capture(app: AppHandle) -> Result<()> {
    crate::toggle_quick_capture(&app);
    Ok(())
}
