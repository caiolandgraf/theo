// =============================================================================
// Theo — Local Database Service
// IndexedDB-backed persistence layer (Tauri environment uses SQLite via IPC,
// web/dev environment falls back to IndexedDB for zero-config development)
// =============================================================================

import type {
    Canvas,
    Issue,
    IssueLabel,
    Page,
    Project,
    Snippet,
    ULID,
    Workspace,
} from "@/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DB_NAME = "theo";
const DB_VERSION = 2;

const STORES = {
  WORKSPACES: "workspaces",
  PAGES: "pages",
  ISSUES: "issues",
  LABELS: "labels",
  PROJECTS: "projects",
  SNIPPETS: "snippets",
  CANVASES: "canvases",
  YJS_DOCS: "yjs_docs",
  SETTINGS: "settings",
  FTS_INDEX: "fts_index",
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

// ---------------------------------------------------------------------------
// DB Singleton
// ---------------------------------------------------------------------------

let _db: IDBDatabase | null = null;

function openDB(): Promise<IDBDatabase> {
  if (_db) return Promise.resolve(_db);

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Workspaces
      if (!db.objectStoreNames.contains(STORES.WORKSPACES)) {
        db.createObjectStore(STORES.WORKSPACES, { keyPath: "id" });
      }

      // Pages
      if (!db.objectStoreNames.contains(STORES.PAGES)) {
        const pages = db.createObjectStore(STORES.PAGES, { keyPath: "id" });
        pages.createIndex("workspaceId", "workspaceId", { unique: false });
        pages.createIndex("parentId", "parentId", { unique: false });
        pages.createIndex("type", "type", { unique: false });
        pages.createIndex("updatedAt", "updatedAt", { unique: false });
        pages.createIndex("deletedAt", "deletedAt", { unique: false });
      }

      // Issues
      if (!db.objectStoreNames.contains(STORES.ISSUES)) {
        const issues = db.createObjectStore(STORES.ISSUES, { keyPath: "id" });
        issues.createIndex("workspaceId", "workspaceId", { unique: false });
        issues.createIndex("projectId", "projectId", { unique: false });
        issues.createIndex("status", "status", { unique: false });
        issues.createIndex("priority", "priority", { unique: false });
        issues.createIndex("number", "number", { unique: false });
        issues.createIndex("updatedAt", "updatedAt", { unique: false });
        issues.createIndex("deletedAt", "deletedAt", { unique: false });
      }

      // Labels
      if (!db.objectStoreNames.contains(STORES.LABELS)) {
        const labels = db.createObjectStore(STORES.LABELS, { keyPath: "id" });
        labels.createIndex("workspaceId", "workspaceId", { unique: false });
      }

      // Projects
      if (!db.objectStoreNames.contains(STORES.PROJECTS)) {
        const projects = db.createObjectStore(STORES.PROJECTS, {
          keyPath: "id",
        });
        projects.createIndex("workspaceId", "workspaceId", { unique: false });
        projects.createIndex("status", "status", { unique: false });
        projects.createIndex("deletedAt", "deletedAt", { unique: false });
      }

      // Snippets
      if (!db.objectStoreNames.contains(STORES.SNIPPETS)) {
        const snippets = db.createObjectStore(STORES.SNIPPETS, {
          keyPath: "id",
        });
        snippets.createIndex("workspaceId", "workspaceId", { unique: false });
        snippets.createIndex("language", "language", { unique: false });
        snippets.createIndex("updatedAt", "updatedAt", { unique: false });
        snippets.createIndex("deletedAt", "deletedAt", { unique: false });
      }

      // Canvases
      if (!db.objectStoreNames.contains(STORES.CANVASES)) {
        const canvases = db.createObjectStore(STORES.CANVASES, {
          keyPath: "id",
        });
        canvases.createIndex("workspaceId", "workspaceId", { unique: false });
        canvases.createIndex("pageId", "pageId", { unique: false });
        canvases.createIndex("deletedAt", "deletedAt", { unique: false });
      }

      // Yjs documents (binary state vectors)
      if (!db.objectStoreNames.contains(STORES.YJS_DOCS)) {
        const yjsDocs = db.createObjectStore(STORES.YJS_DOCS, {
          keyPath: "docId",
        });
        yjsDocs.createIndex("entityId", "entityId", { unique: false });
      }

      // App settings (key-value)
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: "key" });
      }

      // Full-text search index (lightweight in-memory style)
      if (!db.objectStoreNames.contains(STORES.FTS_INDEX)) {
        const fts = db.createObjectStore(STORES.FTS_INDEX, { keyPath: "id" });
        fts.createIndex("entityType", "entityType", { unique: false });
        fts.createIndex("workspaceId", "workspaceId", { unique: false });
      }
    };

    request.onsuccess = (event) => {
      _db = (event.target as IDBOpenDBRequest).result;

      _db.onversionchange = () => {
        _db?.close();
        _db = null;
      };

      resolve(_db);
    };

    request.onerror = (event) => {
      reject(
        new Error(
          `Failed to open IndexedDB: ${(event.target as IDBOpenDBRequest).error?.message}`,
        ),
      );
    };

    request.onblocked = () => {
      console.warn(
        "[Theo DB] Database upgrade blocked — close other Theo tabs.",
      );
    };
  });
}

// ---------------------------------------------------------------------------
// Generic CRUD helpers
// ---------------------------------------------------------------------------

async function getDB(): Promise<IDBDatabase> {
  return openDB();
}

function promisify<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = (e) => {
      e.stopPropagation(); // prevent transaction abort from swallowing the error
      const msg =
        request.error?.message ??
        (request.error as unknown as { name?: string })?.name ??
        "IDBRequest failed";
      reject(new Error(`[IDB] ${msg}`));
    };
    // Also catch transaction-level errors (e.g. quota exceeded, abort)
    if (request.transaction) {
      request.transaction.onerror = (e) => {
        e.stopPropagation();
        const txErr = (e.target as IDBTransaction)?.error;
        const msg = txErr?.message ?? txErr?.name ?? "IDB transaction error";
        reject(new Error(`[IDB tx] ${msg}`));
      };
      request.transaction.onabort = () => {
        const txErr = request.transaction?.error;
        const msg = txErr?.message ?? txErr?.name ?? "IDB transaction aborted";
        reject(new Error(`[IDB abort] ${msg}`));
      };
    }
  });
}

async function dbGet<T>(storeName: StoreName, key: string): Promise<T | null> {
  // Open the DB first (async), then create the transaction + request synchronously
  // so the IDB transaction does not auto-commit before the request is enqueued.
  const db = await getDB();
  const store = db.transaction(storeName, "readonly").objectStore(storeName);
  const result = await promisify<T | undefined>(store.get(key));
  return result ?? null;
}

async function dbGetAll<T>(
  storeName: StoreName,
  indexName?: string,
  indexValue?: IDBValidKey,
): Promise<T[]> {
  const db = await getDB();
  const store = db.transaction(storeName, "readonly").objectStore(storeName);
  if (indexName && indexValue !== undefined) {
    const index = store.index(indexName);
    return promisify<T[]>(index.getAll(indexValue));
  }
  return promisify<T[]>(store.getAll());
}

async function dbPut<T>(storeName: StoreName, value: T): Promise<void> {
  const db = await getDB();
  const store = db.transaction(storeName, "readwrite").objectStore(storeName);
  await promisify(store.put(value));
}

async function dbPutMany<T>(storeName: StoreName, values: T[]): Promise<void> {
  if (values.length === 0) return;
  const db = await getDB();
  const tx = db.transaction(storeName, "readwrite");
  const store = tx.objectStore(storeName);
  await Promise.all(values.map((v) => promisify(store.put(v))));
}

async function dbDelete(storeName: StoreName, key: string): Promise<void> {
  const db = await getDB();
  const store = db.transaction(storeName, "readwrite").objectStore(storeName);
  await promisify(store.delete(key));
}

async function dbCount(
  storeName: StoreName,
  indexName?: string,
  indexValue?: IDBValidKey,
): Promise<number> {
  const db = await getDB();
  const store = db.transaction(storeName, "readonly").objectStore(storeName);
  if (indexName && indexValue !== undefined) {
    const index = store.index(indexName);
    return promisify<number>(index.count(indexValue));
  }
  return promisify<number>(store.count());
}

// ---------------------------------------------------------------------------
// FTS Index Entry
// ---------------------------------------------------------------------------

interface FtsEntry {
  id: string; // entityId
  entityType: "page" | "issue" | "snippet" | "canvas";
  workspaceId: string;
  title: string;
  body: string; // searchable text content
  tags: string[];
  updatedAt: number;
}

function buildFtsEntry(
  entity: Page | Issue | Snippet | Canvas,
  entityType: FtsEntry["entityType"],
): FtsEntry {
  switch (entityType) {
    case "page": {
      const p = entity as Page;
      return {
        id: p.id,
        entityType: "page",
        workspaceId: p.workspaceId,
        title: p.title,
        body: p.contentText ?? "",
        tags: p.tags,
        updatedAt: p.updatedAt,
      };
    }
    case "issue": {
      const i = entity as Issue;
      return {
        id: i.id,
        entityType: "issue",
        workspaceId: i.workspaceId,
        title: `${i.identifier} ${i.title}`,
        body: "",
        tags: i.labelIds,
        updatedAt: i.updatedAt,
      };
    }
    case "snippet": {
      const s = entity as Snippet;
      return {
        id: s.id,
        entityType: "snippet",
        workspaceId: s.workspaceId,
        title: s.title,
        body: `${s.description ?? ""} ${s.content}`.trim(),
        tags: s.tags,
        updatedAt: s.updatedAt,
      };
    }
    case "canvas": {
      const c = entity as Canvas;
      return {
        id: c.id,
        entityType: "canvas",
        workspaceId: c.workspaceId,
        title: c.title,
        body: c.description ?? "",
        tags: [],
        updatedAt: c.updatedAt,
      };
    }
  }
}

// ---------------------------------------------------------------------------
// Workspace API
// ---------------------------------------------------------------------------

export const workspaceDb = {
  async getAll(): Promise<Workspace[]> {
    return dbGetAll<Workspace>(STORES.WORKSPACES);
  },

  async get(id: ULID): Promise<Workspace | null> {
    return dbGet<Workspace>(STORES.WORKSPACES, id);
  },

  async save(workspace: Workspace): Promise<void> {
    await dbPut(STORES.WORKSPACES, workspace);
  },

  async delete(id: ULID): Promise<void> {
    await dbDelete(STORES.WORKSPACES, id);
  },
};

// ---------------------------------------------------------------------------
// Page API
// ---------------------------------------------------------------------------

export const pageDb = {
  async getAll(workspaceId: ULID): Promise<Page[]> {
    const pages = await dbGetAll<Page>(
      STORES.PAGES,
      "workspaceId",
      workspaceId,
    );
    return pages.filter((p) => p.deletedAt === null);
  },

  async getAllIncludingDeleted(workspaceId: ULID): Promise<Page[]> {
    return dbGetAll<Page>(STORES.PAGES, "workspaceId", workspaceId);
  },

  async get(id: ULID): Promise<Page | null> {
    return dbGet<Page>(STORES.PAGES, id);
  },

  async getByParent(parentId: ULID): Promise<Page[]> {
    const pages = await dbGetAll<Page>(STORES.PAGES, "parentId", parentId);
    return pages.filter((p) => p.deletedAt === null);
  },

  async save(page: Page): Promise<void> {
    await dbPut(STORES.PAGES, page);
    // Update FTS index — non-fatal: a missing or broken fts_index store
    // must never block a page save (e.g. on schema v1 databases that were
    // created before the fts_index store was added).
    try {
      const ftsEntry = buildFtsEntry(page, "page");
      await dbPut(STORES.FTS_INDEX, ftsEntry);
    } catch (ftsErr) {
      console.warn(
        "[pageDb.save] FTS index update failed (non-fatal):",
        ftsErr,
      );
    }
  },

  async saveMany(pages: Page[]): Promise<void> {
    await dbPutMany(STORES.PAGES, pages);
    try {
      const ftsEntries = pages.map((p) => buildFtsEntry(p, "page"));
      await dbPutMany(STORES.FTS_INDEX, ftsEntries);
    } catch (ftsErr) {
      console.warn(
        "[pageDb.saveMany] FTS index update failed (non-fatal):",
        ftsErr,
      );
    }
  },

  async softDelete(id: ULID, deletedAt: number): Promise<void> {
    const page = await dbGet<Page>(STORES.PAGES, id);
    if (page) {
      await dbPut(STORES.PAGES, { ...page, deletedAt });
      try {
        await dbDelete(STORES.FTS_INDEX, id);
      } catch (ftsErr) {
        console.warn(
          "[pageDb.softDelete] FTS index delete failed (non-fatal):",
          ftsErr,
        );
      }
    }
  },

  async hardDelete(id: ULID): Promise<void> {
    await dbDelete(STORES.PAGES, id);
    try {
      await dbDelete(STORES.FTS_INDEX, id);
    } catch (ftsErr) {
      console.warn(
        "[pageDb.hardDelete] FTS index delete failed (non-fatal):",
        ftsErr,
      );
    }
  },

  async count(workspaceId: ULID): Promise<number> {
    return dbCount(STORES.PAGES, "workspaceId", workspaceId);
  },

  /** Build a tree structure from flat page list */
  buildTree(pages: Page[]): import("@/types").PageTreeNode[] {
    const map = new Map<ULID, import("@/types").PageTreeNode>();
    const roots: import("@/types").PageTreeNode[] = [];

    // First pass: create all nodes
    for (const page of pages) {
      map.set(page.id, { page, children: [] });
    }

    // Second pass: attach children to parents
    for (const page of pages) {
      const node = map.get(page.id)!;
      if (page.parentId && map.has(page.parentId)) {
        map.get(page.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    // Sort by position
    const sortByPosition = (nodes: import("@/types").PageTreeNode[]) => {
      nodes.sort((a, b) => a.page.position - b.page.position);
      for (const node of nodes) sortByPosition(node.children);
    };
    sortByPosition(roots);

    return roots;
  },
};

// ---------------------------------------------------------------------------
// Issue API
// ---------------------------------------------------------------------------

export const issueDb = {
  async getAll(workspaceId: ULID): Promise<Issue[]> {
    const issues = await dbGetAll<Issue>(
      STORES.ISSUES,
      "workspaceId",
      workspaceId,
    );
    return issues.filter((i) => i.deletedAt === null);
  },

  async get(id: ULID): Promise<Issue | null> {
    return dbGet<Issue>(STORES.ISSUES, id);
  },

  async getByProject(projectId: ULID): Promise<Issue[]> {
    const issues = await dbGetAll<Issue>(STORES.ISSUES, "projectId", projectId);
    return issues.filter((i) => i.deletedAt === null);
  },

  async getByStatus(
    workspaceId: ULID,
    status: Issue["status"],
  ): Promise<Issue[]> {
    const all = await this.getAll(workspaceId);
    return all.filter((i) => i.status === status);
  },

  async save(issue: Issue): Promise<void> {
    await dbPut(STORES.ISSUES, issue);
    try {
      const ftsEntry = buildFtsEntry(issue, "issue");
      await dbPut(STORES.FTS_INDEX, ftsEntry);
    } catch (ftsErr) {
      console.warn(
        "[issueDb.save] FTS index update failed (non-fatal):",
        ftsErr,
      );
    }
  },

  async saveMany(issues: Issue[]): Promise<void> {
    await dbPutMany(STORES.ISSUES, issues);
    try {
      const ftsEntries = issues.map((i) => buildFtsEntry(i, "issue"));
      await dbPutMany(STORES.FTS_INDEX, ftsEntries);
    } catch (ftsErr) {
      console.warn(
        "[issueDb.saveMany] FTS index update failed (non-fatal):",
        ftsErr,
      );
    }
  },

  async softDelete(id: ULID, deletedAt: number): Promise<void> {
    const issue = await dbGet<Issue>(STORES.ISSUES, id);
    if (issue) {
      await dbPut(STORES.ISSUES, { ...issue, deletedAt });
      try {
        await dbDelete(STORES.FTS_INDEX, id);
      } catch (ftsErr) {
        console.warn(
          "[issueDb.softDelete] FTS index delete failed (non-fatal):",
          ftsErr,
        );
      }
    }
  },

  async getNextNumber(workspaceId: ULID): Promise<number> {
    const issues = await this.getAll(workspaceId);
    if (issues.length === 0) return 1;
    return Math.max(...issues.map((i) => i.number)) + 1;
  },
};

// ---------------------------------------------------------------------------
// Label API
// ---------------------------------------------------------------------------

export const labelDb = {
  async getAll(workspaceId: ULID): Promise<IssueLabel[]> {
    return dbGetAll<IssueLabel>(STORES.LABELS, "workspaceId", workspaceId);
  },

  async get(id: ULID): Promise<IssueLabel | null> {
    return dbGet<IssueLabel>(STORES.LABELS, id);
  },

  async save(label: IssueLabel): Promise<void> {
    await dbPut(STORES.LABELS, label);
  },

  async saveMany(labels: IssueLabel[]): Promise<void> {
    await dbPutMany(STORES.LABELS, labels);
  },

  async delete(id: ULID): Promise<void> {
    await dbDelete(STORES.LABELS, id);
  },
};

// ---------------------------------------------------------------------------
// Project API
// ---------------------------------------------------------------------------

export const projectDb = {
  async getAll(workspaceId: ULID): Promise<Project[]> {
    const projects = await dbGetAll<Project>(
      STORES.PROJECTS,
      "workspaceId",
      workspaceId,
    );
    return projects.filter((p) => p.deletedAt === null);
  },

  async get(id: ULID): Promise<Project | null> {
    return dbGet<Project>(STORES.PROJECTS, id);
  },

  async save(project: Project): Promise<void> {
    await dbPut(STORES.PROJECTS, project);
  },

  async saveMany(projects: Project[]): Promise<void> {
    await dbPutMany(STORES.PROJECTS, projects);
  },

  async softDelete(id: ULID, deletedAt: number): Promise<void> {
    const project = await dbGet<Project>(STORES.PROJECTS, id);
    if (project) {
      await dbPut(STORES.PROJECTS, { ...project, deletedAt });
    }
  },
};

// ---------------------------------------------------------------------------
// Snippet API
// ---------------------------------------------------------------------------

export const snippetDb = {
  async getAll(workspaceId: ULID): Promise<Snippet[]> {
    const snippets = await dbGetAll<Snippet>(
      STORES.SNIPPETS,
      "workspaceId",
      workspaceId,
    );
    return snippets.filter((s) => s.deletedAt === null);
  },

  async get(id: ULID): Promise<Snippet | null> {
    return dbGet<Snippet>(STORES.SNIPPETS, id);
  },

  async getByLanguage(workspaceId: ULID, language: string): Promise<Snippet[]> {
    const all = await this.getAll(workspaceId);
    return all.filter((s) => s.language === language);
  },

  async save(snippet: Snippet): Promise<void> {
    await dbPut(STORES.SNIPPETS, snippet);
    try {
      const ftsEntry = buildFtsEntry(snippet, "snippet");
      await dbPut(STORES.FTS_INDEX, ftsEntry);
    } catch (ftsErr) {
      console.warn(
        "[snippetDb.save] FTS index update failed (non-fatal):",
        ftsErr,
      );
    }
  },

  async saveMany(snippets: Snippet[]): Promise<void> {
    await dbPutMany(STORES.SNIPPETS, snippets);
    try {
      const ftsEntries = snippets.map((s) => buildFtsEntry(s, "snippet"));
      await dbPutMany(STORES.FTS_INDEX, ftsEntries);
    } catch (ftsErr) {
      console.warn(
        "[snippetDb.saveMany] FTS index update failed (non-fatal):",
        ftsErr,
      );
    }
  },

  async softDelete(id: ULID, deletedAt: number): Promise<void> {
    const snippet = await dbGet<Snippet>(STORES.SNIPPETS, id);
    if (snippet) {
      await dbPut(STORES.SNIPPETS, { ...snippet, deletedAt });
      try {
        await dbDelete(STORES.FTS_INDEX, id);
      } catch (ftsErr) {
        console.warn(
          "[snippetDb.softDelete] FTS index delete failed (non-fatal):",
          ftsErr,
        );
      }
    }
  },

  async incrementUsage(id: ULID): Promise<void> {
    const snippet = await dbGet<Snippet>(STORES.SNIPPETS, id);
    if (snippet) {
      await dbPut(STORES.SNIPPETS, {
        ...snippet,
        usageCount: snippet.usageCount + 1,
      });
    }
  },
};

// ---------------------------------------------------------------------------
// Canvas API
// ---------------------------------------------------------------------------

export const canvasDb = {
  async getAll(workspaceId: ULID): Promise<Canvas[]> {
    const canvases = await dbGetAll<Canvas>(
      STORES.CANVASES,
      "workspaceId",
      workspaceId,
    );
    return canvases.filter((c) => c.deletedAt === null);
  },

  async get(id: ULID): Promise<Canvas | null> {
    return dbGet<Canvas>(STORES.CANVASES, id);
  },

  async getByPage(pageId: ULID): Promise<Canvas[]> {
    const canvases = await dbGetAll<Canvas>(STORES.CANVASES, "pageId", pageId);
    return canvases.filter((c) => c.deletedAt === null);
  },

  async save(canvas: Canvas): Promise<void> {
    await dbPut(STORES.CANVASES, canvas);
    try {
      const ftsEntry = buildFtsEntry(canvas, "canvas");
      await dbPut(STORES.FTS_INDEX, ftsEntry);
    } catch (ftsErr) {
      console.warn(
        "[canvasDb.save] FTS index update failed (non-fatal):",
        ftsErr,
      );
    }
  },

  async softDelete(id: ULID, deletedAt: number): Promise<void> {
    const canvas = await dbGet<Canvas>(STORES.CANVASES, id);
    if (canvas) {
      await dbPut(STORES.CANVASES, { ...canvas, deletedAt });
      try {
        await dbDelete(STORES.FTS_INDEX, id);
      } catch (ftsErr) {
        console.warn(
          "[canvasDb.softDelete] FTS index delete failed (non-fatal):",
          ftsErr,
        );
      }
    }
  },
};

// ---------------------------------------------------------------------------
// Yjs document storage
// ---------------------------------------------------------------------------

interface YjsDocRecord {
  docId: string;
  entityId: string;
  entityType: "page" | "canvas";
  stateVector: Uint8Array;
  updates: Uint8Array[];
  updatedAt: number;
}

export const yjsDb = {
  async get(docId: string): Promise<YjsDocRecord | null> {
    return dbGet<YjsDocRecord>(STORES.YJS_DOCS, docId);
  },

  async save(record: YjsDocRecord): Promise<void> {
    await dbPut(STORES.YJS_DOCS, record);
  },

  async appendUpdate(docId: string, update: Uint8Array): Promise<void> {
    const existing = await this.get(docId);
    if (existing) {
      await dbPut(STORES.YJS_DOCS, {
        ...existing,
        updates: [...existing.updates, update],
        updatedAt: Date.now(),
      });
    } else {
      await dbPut(STORES.YJS_DOCS, {
        docId,
        entityId: docId,
        entityType: "page",
        stateVector: new Uint8Array(),
        updates: [update],
        updatedAt: Date.now(),
      });
    }
  },

  async compactUpdates(
    docId: string,
    newStateVector: Uint8Array,
  ): Promise<void> {
    const existing = await this.get(docId);
    if (existing) {
      await dbPut(STORES.YJS_DOCS, {
        ...existing,
        stateVector: newStateVector,
        updates: [],
        updatedAt: Date.now(),
      });
    }
  },

  async delete(docId: string): Promise<void> {
    await dbDelete(STORES.YJS_DOCS, docId);
  },
};

// ---------------------------------------------------------------------------
// Full-Text Search
// ---------------------------------------------------------------------------

export interface SearchResult {
  id: string;
  entityType: FtsEntry["entityType"];
  workspaceId: string;
  title: string;
  body: string;
  tags: string[];
  score: number;
  updatedAt: number;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function scoreEntry(entry: FtsEntry, queryTokens: string[]): number {
  let score = 0;
  const titleTokens = tokenize(entry.title);
  const bodyTokens = tokenize(entry.body);
  const tagTokens = entry.tags.flatMap((t) => tokenize(t));

  for (const q of queryTokens) {
    // Exact title match = highest score
    if (titleTokens.some((t) => t === q)) score += 10;
    // Title prefix match
    else if (titleTokens.some((t) => t.startsWith(q))) score += 6;
    // Body match
    if (bodyTokens.some((t) => t === q)) score += 3;
    else if (bodyTokens.some((t) => t.startsWith(q))) score += 1;
    // Tag match
    if (tagTokens.some((t) => t === q)) score += 4;
  }

  // Recency bonus (up to 2 points for items updated in last 7 days)
  const ageMs = Date.now() - entry.updatedAt;
  const ageDays = ageMs / (1000 * 60 * 60 * 24);
  if (ageDays < 1) score += 2;
  else if (ageDays < 7) score += 1;

  return score;
}

export const searchDb = {
  async search(
    query: string,
    options: {
      workspaceId?: string;
      entityTypes?: FtsEntry["entityType"][];
      limit?: number;
    } = {},
  ): Promise<SearchResult[]> {
    const { workspaceId, entityTypes, limit = 20 } = options;

    if (!query.trim()) return [];

    const queryTokens = tokenize(query);
    if (queryTokens.length === 0) return [];

    let entries: FtsEntry[];
    if (workspaceId) {
      entries = await dbGetAll<FtsEntry>(
        STORES.FTS_INDEX,
        "workspaceId",
        workspaceId,
      );
    } else {
      entries = await dbGetAll<FtsEntry>(STORES.FTS_INDEX);
    }

    if (entityTypes && entityTypes.length > 0) {
      entries = entries.filter((e) => entityTypes.includes(e.entityType));
    }

    const scored: SearchResult[] = entries
      .map((entry) => ({
        ...entry,
        score: scoreEntry(entry, queryTokens),
      }))
      .filter((e) => e.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return scored;
  },

  async reindex(
    workspaceId: string,
    entities: {
      pages?: Page[];
      issues?: Issue[];
      snippets?: Snippet[];
      canvases?: Canvas[];
    },
  ): Promise<void> {
    const entries: FtsEntry[] = [
      ...(entities.pages ?? []).map((p) => buildFtsEntry(p, "page")),
      ...(entities.issues ?? []).map((i) => buildFtsEntry(i, "issue")),
      ...(entities.snippets ?? []).map((s) => buildFtsEntry(s, "snippet")),
      ...(entities.canvases ?? []).map((c) => buildFtsEntry(c, "canvas")),
    ];

    // Clear existing entries for this workspace
    const existing = await dbGetAll<FtsEntry>(
      STORES.FTS_INDEX,
      "workspaceId",
      workspaceId,
    );
    const db = await openDB();
    const tx = db.transaction(STORES.FTS_INDEX, "readwrite");
    const store = tx.objectStore(STORES.FTS_INDEX);
    await Promise.all(existing.map((e) => promisify(store.delete(e.id))));
    await Promise.all(entries.map((e) => promisify(store.put(e))));
  },
};

// ---------------------------------------------------------------------------
// Settings API
// ---------------------------------------------------------------------------

export const settingsDb = {
  async get<T>(key: string): Promise<T | null> {
    const record = await dbGet<{ key: string; value: T }>(STORES.SETTINGS, key);
    return record?.value ?? null;
  },

  async set<T>(key: string, value: T): Promise<void> {
    await dbPut(STORES.SETTINGS, { key, value });
  },

  async delete(key: string): Promise<void> {
    await dbDelete(STORES.SETTINGS, key);
  },

  async getAll(): Promise<Record<string, unknown>> {
    const records = await dbGetAll<{ key: string; value: unknown }>(
      STORES.SETTINGS,
    );
    return Object.fromEntries(records.map((r) => [r.key, r.value]));
  },
};

// ---------------------------------------------------------------------------
// Database maintenance
// ---------------------------------------------------------------------------

export const dbMaintenance = {
  /** Wipe all data — used for reset/logout */
  async clearAll(): Promise<void> {
    const db = await openDB();
    const storeNames = Array.from(db.objectStoreNames) as StoreName[];
    const tx = db.transaction(storeNames, "readwrite");
    await Promise.all(
      storeNames.map(
        (name) =>
          new Promise<void>((resolve, reject) => {
            const req = tx.objectStore(name).clear();
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
          }),
      ),
    );
  },

  /** Get total entity counts for a workspace */
  async getStats(workspaceId: ULID): Promise<{
    pages: number;
    issues: number;
    snippets: number;
    canvases: number;
  }> {
    const [pages, issues, snippets, canvases] = await Promise.all([
      dbCount(STORES.PAGES, "workspaceId", workspaceId),
      dbCount(STORES.ISSUES, "workspaceId", workspaceId),
      dbCount(STORES.SNIPPETS, "workspaceId", workspaceId),
      dbCount(STORES.CANVASES, "workspaceId", workspaceId),
    ]);
    return { pages, issues, snippets, canvases };
  },

  /** Close the database connection (e.g., before app shutdown) */
  close(): void {
    if (_db) {
      _db.close();
      _db = null;
    }
  },
};

// ---------------------------------------------------------------------------
// Re-export openDB for Yjs adapter usage
// ---------------------------------------------------------------------------

export { openDB };
