// =============================================================================
// Theo — Canvas View  (powered by Excalidraw)
// Features:
//   • Full Excalidraw whiteboard experience (infinite canvas, hand-drawn style)
//   • Dark / Light theme sync with Theo settings
//   • Auto-save with debounce — persists to IndexedDB via canvasDb
//   • Viewport (scroll + zoom) restored on open
//   • Export to PNG / SVG
//   • Title bar with canvas name + unsaved indicator
//   • Cmd+S to save manually
// =============================================================================

import {
    Excalidraw,
    exportToBlob,
    exportToSvg,
    getSceneVersion,
    restoreElements,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useCallback, useEffect, useRef, useState } from "react";
import { canvasDb } from "@/lib/db";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Canvas } from "@/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// These are inferred from the Excalidraw package's onChange signature
type ExcalidrawChangeHandler = NonNullable<
  React.ComponentProps<typeof Excalidraw>["onChange"]
>;
type ExcalidrawElement = Parameters<ExcalidrawChangeHandler>[0][number];
type AppState = Parameters<ExcalidrawChangeHandler>[1];
type BinaryFiles = Parameters<ExcalidrawChangeHandler>[2];

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const AUTOSAVE_DEBOUNCE_MS = 1500;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sceneToCanvasData(
  elements: readonly ExcalidrawElement[],
  appState: AppState,
  files: BinaryFiles,
  canvas: Canvas,
): Canvas {
  return {
    ...canvas,
    viewportX: appState.scrollX,
    viewportY: appState.scrollY,
    viewportZoom: appState.zoom.value,
    nodes: canvas.nodes,
    edges: canvas.edges,
    metadata: {
      ...canvas.metadata,
      excalidrawElements: elements as unknown as Record<string, unknown>[],
      excalidrawAppState: {
        scrollX: appState.scrollX,
        scrollY: appState.scrollY,
        zoom: appState.zoom,
      },
      excalidrawFiles: files as unknown as Record<string, unknown>,
    },
    updatedAt: Date.now(),
  };
}

function restoreFromCanvas(canvas: Canvas): {
  elements: ExcalidrawElement[];
  appState: Partial<AppState>;
  files: BinaryFiles;
} {
  const meta = canvas.metadata as Record<string, unknown>;
  const rawElements = Array.isArray(meta?.excalidrawElements)
    ? (meta.excalidrawElements as ExcalidrawElement[])
    : [];
  const rawFiles = (meta?.excalidrawFiles ?? {}) as BinaryFiles;

  const elements = restoreElements(rawElements, null) as ExcalidrawElement[];

  const appState: Partial<AppState> = {
    scrollX: canvas.viewportX ?? 0,
    scrollY: canvas.viewportY ?? 0,
    zoom: { value: (canvas.viewportZoom ?? 1) as AppState["zoom"]["value"] },
  };

  return { elements, appState, files: rawFiles };
}

// ---------------------------------------------------------------------------
// ExportMenu
// ---------------------------------------------------------------------------

function ExportMenu({
  onExportPng,
  onExportSvg,
}: {
  onExportPng: () => void;
  onExportSvg: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "5px",
          padding: "4px 10px",
          background: "var(--color-bg-secondary)",
          color: "var(--color-text-secondary)",
          border: "1px solid var(--color-border)",
          borderRadius: "6px",
          cursor: "pointer",
          fontSize: "12px",
          fontFamily: "Inter, system-ui, sans-serif",
          fontWeight: 500,
        }}
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        Export
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close export menu"
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 98,
              background: "transparent",
              border: "none",
              cursor: "default",
            }}
            onClick={() => setOpen(false)}
          />
          <div
            role="menu"
            style={{
              position: "absolute",
              top: "calc(100% + 6px)",
              right: 0,
              background: "var(--color-bg-elevated)",
              border: "1px solid var(--color-border)",
              borderRadius: "8px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
              zIndex: 99,
              overflow: "hidden",
              minWidth: "140px",
            }}
          >
            {[
              { label: "Export as PNG", action: onExportPng },
              { label: "Export as SVG", action: onExportSvg },
            ].map((item) => (
              <button
                type="button"
                role="menuitem"
                key={item.label}
                onClick={() => {
                  setOpen(false);
                  item.action();
                }}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  padding: "8px 14px",
                  background: "none",
                  border: "none",
                  color: "var(--color-text-primary)",
                  fontSize: "12px",
                  fontFamily: "Inter, system-ui, sans-serif",
                  cursor: "pointer",
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

function EmptyState() {
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "16px",
        color: "var(--color-text-secondary)",
        fontFamily: "Inter, system-ui, sans-serif",
        userSelect: "none",
      }}
    >
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        style={{ opacity: 0.3 }}
      >
        <rect
          x="8"
          y="8"
          width="48"
          height="48"
          rx="6"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M20 32 L28 24 L36 32 L44 20"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="44" cy="20" r="3" fill="currentColor" />
      </svg>
      <div style={{ textAlign: "center" }}>
        <p
          style={{
            fontSize: "15px",
            fontWeight: 600,
            color: "var(--color-text-primary)",
            marginBottom: "6px",
          }}
        >
          No canvas selected
        </p>
        <p style={{ fontSize: "13px", maxWidth: "280px", lineHeight: 1.5 }}>
          Select a canvas from the sidebar or create a new one to start drawing.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main CanvasView
// ---------------------------------------------------------------------------

export function CanvasView({ canvasId }: { canvasId?: string }) {
  const canvases = useWorkspaceStore((s) => s.canvases);
  const activeCanvasId = useWorkspaceStore((s) => s.activeCanvasId);
  const setActiveCanvas = useWorkspaceStore((s) => s.setActiveCanvas);
  const upsertCanvas = useWorkspaceStore((s) => s.upsertCanvas);
  const addToast = useWorkspaceStore((s) => s.addToast);
  const theme = useWorkspaceStore((s) => s.settings.theme);

  // Sync prop -> store
  useEffect(() => {
    if (canvasId && canvasId !== activeCanvasId) {
      setActiveCanvas(canvasId);
    }
  }, [canvasId, activeCanvasId, setActiveCanvas]);

  const resolvedId = canvasId ?? activeCanvasId;
  const canvas = resolvedId ? (canvases[resolvedId] ?? null) : null;

  const excalidrawApiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedVersionRef = useRef<number>(-1);

  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [canvasKey, setCanvasKey] = useState<string>("");
  const prevCanvasIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!canvas) return;
    // Only reset when the canvas *identity* changes, not on every render
    if (canvas.id === prevCanvasIdRef.current) return;
    prevCanvasIdRef.current = canvas.id;
    setCanvasKey(canvas.id);
    setLastSaved(null);
    lastSavedVersionRef.current = -1;
  }, [canvas]);

  // Resolve Excalidraw theme from Theo settings
  const excalidrawTheme: "dark" | "light" =
    theme === "auto"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : theme === "dark"
        ? "dark"
        : "light";

  // ---------------------------------------------------------------------------
  // Persist
  // ---------------------------------------------------------------------------

  const persist = useCallback(
    async (
      elements: readonly ExcalidrawElement[],
      appState: AppState,
      files: BinaryFiles,
    ) => {
      if (!canvas) return;
      setIsSaving(true);
      try {
        const updated = sceneToCanvasData(elements, appState, files, canvas);
        await canvasDb.save(updated);
        upsertCanvas(updated);
        lastSavedVersionRef.current = getSceneVersion(elements);
        setLastSaved(new Date());
      } catch (err) {
        console.error("[CanvasView] Save failed:", err);
        addToast({
          type: "error",
          title: "Canvas save failed",
          description: err instanceof Error ? err.message : "Unknown error",
        });
      } finally {
        setIsSaving(false);
      }
    },
    [canvas, upsertCanvas, addToast],
  );

  const debouncedPersist = useCallback(
    (
      elements: readonly ExcalidrawElement[],
      appState: AppState,
      files: BinaryFiles,
    ) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(
        () => persist(elements, appState, files),
        AUTOSAVE_DEBOUNCE_MS,
      );
    },
    [persist],
  );

  useEffect(
    () => () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // onChange
  // ---------------------------------------------------------------------------

  const handleChange = useCallback(
    (
      elements: readonly ExcalidrawElement[],
      appState: AppState,
      files: BinaryFiles,
    ) => {
      const version = getSceneVersion(elements);
      if (version === lastSavedVersionRef.current) return;
      debouncedPersist(elements, appState, files);
    },
    [debouncedPersist],
  );

  // ---------------------------------------------------------------------------
  // Manual save — Cmd+S
  // ---------------------------------------------------------------------------

  const handleSave = useCallback(() => {
    const api = excalidrawApiRef.current;
    if (!api || !canvas) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    void persist(api.getSceneElements(), api.getAppState(), api.getFiles());
  }, [canvas, persist]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", handler, { capture: true });
    return () =>
      window.removeEventListener("keydown", handler, { capture: true });
  }, [handleSave]);

  // ---------------------------------------------------------------------------
  // Export
  // ---------------------------------------------------------------------------

  const handleExportPng = useCallback(async () => {
    const api = excalidrawApiRef.current;
    if (!api) return;
    try {
      const blob = await exportToBlob({
        elements: api.getSceneElements(),
        appState: api.getAppState(),
        files: api.getFiles(),
        mimeType: "image/png",
        quality: 1,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${canvas?.title ?? "canvas"}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      addToast({
        type: "error",
        title: "PNG export failed",
        description: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }, [canvas, addToast]);

  const handleExportSvg = useCallback(async () => {
    const api = excalidrawApiRef.current;
    if (!api) return;
    try {
      const svgEl = await exportToSvg({
        elements: api.getSceneElements(),
        appState: api.getAppState(),
        files: api.getFiles(),
      });
      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svgEl);
      const blob = new Blob([svgStr], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${canvas?.title ?? "canvas"}.svg`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      addToast({
        type: "error",
        title: "SVG export failed",
        description: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }, [canvas, addToast]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  const initialData = canvas ? restoreFromCanvas(canvas) : null;

  if (!canvas) {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <EmptyState />
      </div>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <div key={canvasKey} style={{ flex: 1, position: "relative" }}>
        <Excalidraw
          excalidrawAPI={(api) => {
            excalidrawApiRef.current = api;
          }}
          initialData={
            initialData
              ? {
                  elements: initialData.elements,
                  appState: {
                    ...initialData.appState,
                    theme: excalidrawTheme,
                  },
                  files: initialData.files,
                }
              : { appState: { theme: excalidrawTheme } }
          }
          theme={excalidrawTheme}
          onChange={handleChange}
          renderTopRightUI={() => (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontFamily: "Inter, system-ui, sans-serif",
              }}
            >
              {/* Autosave status */}
              <span
                style={{
                  fontSize: "11px",
                  color: "var(--color-text-disabled)",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                {isSaving ? (
                  <>
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 10 10"
                      aria-hidden="true"
                      style={{ animation: "spin 1s linear infinite" }}
                    >
                      <circle
                        cx="5"
                        cy="5"
                        r="4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeDasharray="6 6"
                      />
                    </svg>
                    Saving…
                  </>
                ) : lastSaved ? (
                  <>
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 10 10"
                      aria-hidden="true"
                    >
                      <path
                        d="M2 5l2.5 2.5L8 3"
                        stroke="var(--color-success)"
                        strokeWidth="1.5"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Saved
                  </>
                ) : null}
              </span>

              {/* Export dropdown */}
              <ExportMenu
                onExportPng={handleExportPng}
                onExportSvg={handleExportSvg}
              />
            </div>
          )}
          UIOptions={{
            canvasActions: {
              saveToActiveFile: false,
              loadScene: true,
              export: false,
              toggleTheme: false,
            },
          }}
        />
      </div>
    </div>
  );
}

export default CanvasView;
