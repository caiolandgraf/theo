// =============================================================================
// Theo — Page Actions
// Shared helpers for creating, updating, and deleting pages
// =============================================================================

import { pageDb } from "@/lib/db";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Page, PageType, ULID } from "@/types";
import { ulid } from "ulid";

// ---------------------------------------------------------------------------
// Create a new page and persist it to DB
// ---------------------------------------------------------------------------

export interface CreatePageOptions {
  type?: PageType;
  title?: string;
  parentId?: ULID | null;
  emoji?: string;
  workspaceId?: ULID;
  metadata?: Record<string, unknown>;
}

export async function createPage(
  options: CreatePageOptions = {},
): Promise<Page> {
  const state = useWorkspaceStore.getState();

  // Resolve workspaceId — never fall through to a bare "default" string
  const workspaceId =
    options.workspaceId ?? state.activeWorkspaceId ?? state.workspaces[0]?.id;

  if (!workspaceId) {
    throw new Error(
      "[createPage] No active workspace found. Boot may not have completed.",
    );
  }

  const {
    type = "note",
    title = "Untitled",
    parentId = null,
    emoji,
    metadata: extraMetadata = {},
  } = options;

  // ---- Resolve parent depth -----------------------------------------------
  let depth = 0;
  if (parentId) {
    // Try in-memory store first
    const parentPage = state.pages[parentId];
    if (parentPage) {
      depth = parentPage.depth + 1;
    } else {
      // Fall back to DB if the store hasn't caught up yet
      try {
        const dbParent = await pageDb.get(parentId);
        depth = dbParent ? dbParent.depth + 1 : 1;
      } catch {
        depth = 1; // safe default for first subpage level
      }
    }
  }

  // ---- Compute sibling position --------------------------------------------
  const siblings = Object.values(state.pages).filter(
    (p) =>
      p.workspaceId === workspaceId && p.parentId === parentId && !p.deletedAt,
  );
  const position =
    siblings.length > 0 ? Math.max(...siblings.map((p) => p.position)) + 1 : 0;

  // ---- Build slug ----------------------------------------------------------
  const slugBase =
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "untitled";

  const now = Date.now();
  const id = ulid();

  const page: Page = {
    id,
    workspaceId,
    parentId,
    type,
    title,
    slug: `${slugBase}-${id.slice(-6).toLowerCase()}`,
    emoji,
    content: "",
    contentText: "",
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    position,
    depth,
    tags: [],
    metadata: extraMetadata,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  // ---- Persist to IndexedDB ------------------------------------------------
  try {
    await pageDb.save(page);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[createPage] DB save failed — full error:", err);
    console.error(
      "[createPage] Page that failed to save:",
      JSON.stringify(page, null, 2),
    );
    throw new Error(`[createPage] DB save failed: ${msg}`);
  }

  // ---- Update in-memory store and rebuild tree ----------------------------
  state.upsertPage(page);

  const allPages = Object.values({ ...state.pages, [page.id]: page }).filter(
    (p) => !p.deletedAt && !p.isArchived,
  );
  const tree = pageDb.buildTree(allPages);
  state.setPageTree(tree);

  return page;
}

// ---------------------------------------------------------------------------
// Soft-delete a page (marks deletedAt, leaves data intact for recovery)
// ---------------------------------------------------------------------------

export async function deletePage(pageId: ULID): Promise<void> {
  const state = useWorkspaceStore.getState();

  try {
    await pageDb.softDelete(pageId, Date.now());
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`[deletePage] DB soft-delete failed: ${msg}`);
  }

  state.removePage(pageId);

  // Rebuild tree without the deleted page
  const remaining = Object.values(state.pages).filter(
    (p) => p.id !== pageId && !p.deletedAt && !p.isArchived,
  );
  const tree = pageDb.buildTree(remaining);
  state.setPageTree(tree);
}

// ---------------------------------------------------------------------------
// Toggle isFavorite on a page and persist
// ---------------------------------------------------------------------------

export async function toggleFavorite(pageId: ULID): Promise<void> {
  const state = useWorkspaceStore.getState();
  const page = state.pages[pageId];
  if (!page) {
    throw new Error(`[toggleFavorite] Page ${pageId} not found in store.`);
  }

  const updated: Page = {
    ...page,
    isFavorite: !page.isFavorite,
    updatedAt: Date.now(),
  };

  state.upsertPage(updated);

  try {
    await pageDb.save(updated);
  } catch (err) {
    // Roll back optimistic update
    state.upsertPage(page);
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`[toggleFavorite] DB save failed: ${msg}`);
  }
}

// ---------------------------------------------------------------------------
// movePage — reparent and/or reorder a page among its siblings.
//
// The strategy is always:
//   1. Build the ordered list of siblings at the destination level.
//   2. Splice the dragged page into the desired index position.
//   3. Renumber every page in that list with clean integers (0, 1, 2 …).
//   4. Persist all changed pages to IndexedDB.
//
// This avoids floating-point drift and ensures the in-memory tree and DB
// are always perfectly consistent.
//
// Call signatures
// ───────────────
//   movePage(id, { parentId: null })
//     → move to root, appended at the end
//
//   movePage(id, { parentId: null, beforeId: "abc" })
//     → move to root, inserted immediately before page "abc"
//
//   movePage(id, { parentId: "xyz" })
//     → nest under page "xyz", appended at the end
//
//   movePage(id, { direction: "before" | "after" })
//     → reorder within the current parent
// ---------------------------------------------------------------------------

export interface MovePageOptions {
  /** New parent. Pass `null` explicitly to move to root. Omit to keep current parent. */
  parentId?: ULID | null;
  /** Insert the page immediately before this sibling ID at the destination level. */
  beforeId?: ULID;
  /** Insert the page immediately after this sibling ID at the destination level. */
  afterId?: ULID;
  /** Convenience: move one slot up or down within the current parent. */
  direction?: "before" | "after";
}

export async function movePage(
  pageId: ULID,
  options: MovePageOptions = {},
): Promise<void> {
  const state = useWorkspaceStore.getState();
  const page = state.pages[pageId];
  if (!page) {
    throw new Error(`[movePage] Page ${pageId} not found in store.`);
  }

  const now = Date.now();

  // ── 1. Resolve destination parent ─────────────────────────────────────────
  // `options.parentId !== undefined` means the caller explicitly set it
  // (including `null` for root).
  const newParentId: ULID | null =
    options.parentId !== undefined ? options.parentId : page.parentId;

  // ── 2. Build the sibling list at the destination level ────────────────────
  // Include every non-deleted page at that level, INCLUDING the page being
  // moved if it was already there (we'll remove it and re-splice below).
  const destSiblings = Object.values(state.pages)
    .filter(
      (p) =>
        p.workspaceId === page.workspaceId &&
        p.parentId === newParentId &&
        !p.deletedAt,
    )
    .sort((a, b) => a.position - b.position);

  // Remove the page being moved from wherever it currently sits in the list
  const withoutSelf = destSiblings.filter((p) => p.id !== pageId);

  // ── 3. Find the splice index ───────────────────────────────────────────────
  let insertAt: number;

  if (options.direction) {
    // Reordering within the same parent
    if (newParentId !== page.parentId) {
      // direction only makes sense within the same parent — ignore it
      insertAt = withoutSelf.length; // append
    } else {
      const currentIdx = destSiblings.findIndex((p) => p.id === pageId);
      if (options.direction === "before") {
        insertAt = Math.max(0, currentIdx - 1);
      } else {
        insertAt = Math.min(withoutSelf.length, currentIdx + 1);
      }
    }
  } else if (options.beforeId) {
    const idx = withoutSelf.findIndex((p) => p.id === options.beforeId);
    insertAt = idx === -1 ? withoutSelf.length : idx;
  } else if (options.afterId) {
    const idx = withoutSelf.findIndex((p) => p.id === options.afterId);
    insertAt = idx === -1 ? withoutSelf.length : idx + 1;
  } else {
    // Default: append at the end
    insertAt = withoutSelf.length;
  }

  // ── 4. Build the new ordered list with the page spliced in ─────────────────
  const reordered = [
    ...withoutSelf.slice(0, insertAt),
    page,
    ...withoutSelf.slice(insertAt),
  ];

  // ── 5. Compute new depth for the moved page ────────────────────────────────
  let newDepth = 0;
  if (newParentId) {
    const newParent = state.pages[newParentId];
    newDepth = newParent ? newParent.depth + 1 : 1;
  }

  // ── 6. Assign clean integer positions to every sibling ─────────────────────
  // Only pages whose position actually changed get a new updatedAt so we
  // minimise unnecessary DB writes.
  const toSave: Page[] = [];

  reordered.forEach((p, idx) => {
    const isMovedPage = p.id === pageId;
    const positionChanged = p.position !== idx;
    const parentChanged = isMovedPage && newParentId !== page.parentId;
    const depthChanged = isMovedPage && newDepth !== page.depth;

    if (positionChanged || parentChanged || depthChanged) {
      const updated: Page = {
        ...p,
        position: idx,
        parentId: isMovedPage ? newParentId : p.parentId,
        depth: isMovedPage ? newDepth : p.depth,
        updatedAt: now,
      };
      toSave.push(updated);
      // NOTE: each upsertPage call mutates Zustand state — we must NOT read
      // `state.pages` after this point because `state` is a stale snapshot.
      state.upsertPage(updated);
    }
  });

  // If nothing actually changed (e.g. dropped on itself) bail early
  if (toSave.length === 0) return;

  // ── 7. Rebuild tree optimistically ────────────────────────────────────────
  // Re-read fresh state here — `state` captured above is stale after upserts.
  const freshPages = Object.values(useWorkspaceStore.getState().pages).filter(
    (p) => !p.deletedAt && !p.isArchived,
  );
  useWorkspaceStore.getState().setPageTree(pageDb.buildTree(freshPages));

  // ── 8. Persist all changed pages ──────────────────────────────────────────
  // Keep a snapshot of originals (from the stale `state`) for rollback only —
  // that is fine because we captured them before any mutations happened.
  const originalPages = toSave.map((p) => {
    const orig = state.pages[p.id];
    return orig ?? p;
  });

  try {
    await Promise.all(toSave.map((p) => pageDb.save(p)));
  } catch (err) {
    // Rollback optimistic updates
    for (const orig of originalPages) {
      useWorkspaceStore.getState().upsertPage(orig);
    }
    useWorkspaceStore
      .getState()
      .setPageTree(
        pageDb.buildTree(
          Object.values(useWorkspaceStore.getState().pages).filter(
            (p) => !p.deletedAt && !p.isArchived,
          ),
        ),
      );
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`[movePage] DB save failed: ${msg}`);
  }
}

// ---------------------------------------------------------------------------
// Rename a page title and persist
// ---------------------------------------------------------------------------

export async function renamePage(pageId: ULID, title: string): Promise<void> {
  const state = useWorkspaceStore.getState();
  const page = state.pages[pageId];
  if (!page) {
    throw new Error(`[renamePage] Page ${pageId} not found in store.`);
  }

  const updated: Page = { ...page, title, updatedAt: Date.now() };
  state.upsertPage(updated);

  try {
    await pageDb.save(updated);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`[renamePage] DB save failed: ${msg}`);
  }
}
