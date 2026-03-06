// =============================================================================
// Theo — Graph View
// Interactive knowledge graph showing page relationships / backlinks
// using a canvas-based force-directed layout (no external graph lib needed)
// =============================================================================

import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Page, ULID } from "@/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface GraphNode {
  id: ULID;
  label: string;
  emoji?: string;
  type: Page["type"];
  // Physics
  x: number;
  y: number;
  vx: number;
  vy: number;
  // Visual
  radius: number;
  pinned: boolean;
}

interface GraphEdge {
  source: ULID;
  target: ULID;
}

interface ViewState {
  x: number;
  y: number;
  zoom: number;
}

// ---------------------------------------------------------------------------
// Color map per page type
// ---------------------------------------------------------------------------

const TYPE_COLORS: Record<Page["type"] | "default", string> = {
  note: "#6366F1",
  adr: "#F59E0B",
  rfc: "#3B82F6",
  runbook: "#EF4444",
  "api-doc": "#10B981",
  "db-schema": "#8B5CF6",
  "system-design": "#06B6D4",
  meeting: "#F97316",
  daily: "#84CC16",
  "snippet-page": "#EC4899",
  default: "#6B7280",
};

function nodeColor(type: Page["type"]): string {
  return TYPE_COLORS[type] ?? TYPE_COLORS.default;
}

// ---------------------------------------------------------------------------
// Extract internal [[page]] links from content (Markdown-style wikilinks)
// ---------------------------------------------------------------------------

function extractLinks(content: string, allPages: Page[]): ULID[] {
  const targets: ULID[] = [];

  // Match [[page title]] style wikilinks
  const wikiLinkRe = /\[\[([^\]]+)\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = wikiLinkRe.exec(content)) !== null) {
    const title = m[1]!.trim().toLowerCase();
    const found = allPages.find(
      (p) => p.title.toLowerCase() === title || p.slug === title,
    );
    if (found) targets.push(found.id);
  }

  // Also treat parent–child relationships as edges
  // (handled in buildGraph, not here)

  return targets;
}

// ---------------------------------------------------------------------------
// Build graph data from pages
// ---------------------------------------------------------------------------

function buildGraph(pages: Page[]): {
  nodes: Map<ULID, GraphNode>;
  edges: GraphEdge[];
} {
  const pageList = pages.filter((p) => !p.deletedAt && !p.isArchived);
  const nodes = new Map<ULID, GraphNode>();
  const edges: GraphEdge[] = [];
  const edgeSet = new Set<string>();

  // Create nodes
  for (const page of pageList) {
    nodes.set(page.id, {
      id: page.id,
      label: page.title,
      emoji: page.emoji,
      type: page.type,
      x: (Math.random() - 0.5) * 600,
      y: (Math.random() - 0.5) * 400,
      vx: 0,
      vy: 0,
      radius: page.isPinned ? 18 : 12,
      pinned: false,
    });
  }

  // Create edges from parent-child relationships
  for (const page of pageList) {
    if (page.parentId && nodes.has(page.parentId)) {
      const key = [page.parentId, page.id].sort().join("--");
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push({ source: page.parentId, target: page.id });
      }
    }
  }

  // Create edges from wikilinks in content
  for (const page of pageList) {
    const links = extractLinks(page.content ?? "", pageList);
    for (const targetId of links) {
      if (targetId !== page.id && nodes.has(targetId)) {
        const key = [page.id, targetId].sort().join("--");
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push({ source: page.id, target: targetId });
        }
      }
    }
  }

  return { nodes, edges };
}

// ---------------------------------------------------------------------------
// Force simulation (tick-based, runs per animation frame)
// ---------------------------------------------------------------------------

const REPULSION = 4000;
const LINK_STRENGTH = 0.06;
const LINK_DISTANCE = 120;
const CENTER_GRAVITY = 0.008;
const DAMPING = 0.88;
const MIN_VELOCITY = 0.01;

function simulateTick(
  nodes: Map<ULID, GraphNode>,
  edges: GraphEdge[],
): boolean {
  let totalKE = 0;

  // Repulsion between all node pairs (Barnes-Hut approximation skipped —
  // acceptable since graphs are typically < 300 nodes)
  const nodeList = Array.from(nodes.values());
  for (let i = 0; i < nodeList.length; i++) {
    const a = nodeList[i]!;
    if (a.pinned) continue;
    for (let j = i + 1; j < nodeList.length; j++) {
      const b = nodeList[j]!;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const distSq = Math.max(dx * dx + dy * dy, 1);
      const dist = Math.sqrt(distSq);
      const force = REPULSION / distSq;
      const fx = (force * dx) / dist;
      const fy = (force * dy) / dist;
      a.vx += fx;
      a.vy += fy;
      if (!b.pinned) {
        b.vx -= fx;
        b.vy -= fy;
      }
    }
  }

  // Attraction along edges
  for (const edge of edges) {
    const a = nodes.get(edge.source);
    const b = nodes.get(edge.target);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
    const displacement = dist - LINK_DISTANCE;
    const fx = LINK_STRENGTH * displacement * (dx / dist);
    const fy = LINK_STRENGTH * displacement * (dy / dist);
    if (!a.pinned) {
      a.vx += fx;
      a.vy += fy;
    }
    if (!b.pinned) {
      b.vx -= fx;
      b.vy -= fy;
    }
  }

  // Center gravity
  for (const node of nodeList) {
    if (node.pinned) continue;
    node.vx -= node.x * CENTER_GRAVITY;
    node.vy -= node.y * CENTER_GRAVITY;
  }

  // Integrate velocities
  for (const node of nodeList) {
    if (node.pinned) continue;
    node.vx *= DAMPING;
    node.vy *= DAMPING;
    node.x += node.vx;
    node.y += node.vy;
    totalKE += node.vx * node.vx + node.vy * node.vy;
  }

  // Return true if simulation has not yet settled
  return totalKE > MIN_VELOCITY * nodeList.length;
}

// ---------------------------------------------------------------------------
// Canvas renderer
// ---------------------------------------------------------------------------

function renderGraph(
  ctx: CanvasRenderingContext2D,
  nodes: Map<ULID, GraphNode>,
  edges: GraphEdge[],
  view: ViewState,
  hoveredId: ULID | null,
  selectedId: ULID | null,
  w: number,
  h: number,
) {
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w / 2 + view.x, h / 2 + view.y);
  ctx.scale(view.zoom, view.zoom);

  const accentColor = "#6366F1";
  const edgeColor = "rgba(99,102,241,0.25)";
  const edgeHighlight = "rgba(99,102,241,0.65)";
  const labelColor = "#9CA3AF";
  const labelHighlight = "#E8E8E8";

  // ---- Edges ----
  for (const edge of edges) {
    const a = nodes.get(edge.source);
    const b = nodes.get(edge.target);
    if (!a || !b) continue;

    const isHighlighted =
      a.id === hoveredId ||
      b.id === hoveredId ||
      a.id === selectedId ||
      b.id === selectedId;

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = isHighlighted ? edgeHighlight : edgeColor;
    ctx.lineWidth = isHighlighted ? 1.5 : 1;
    ctx.stroke();
  }

  // ---- Nodes ----
  for (const node of nodes.values()) {
    const isHovered = node.id === hoveredId;
    const isSelected = node.id === selectedId;

    const color = nodeColor(node.type);
    const r = node.radius;

    // Glow for selected/hovered
    if (isHovered || isSelected) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, r + 6, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(
        node.x,
        node.y,
        r,
        node.x,
        node.y,
        r + 8,
      );
      grad.addColorStop(0, `${color}55`);
      grad.addColorStop(1, `${color}00`);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Circle body
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
    ctx.fillStyle = isSelected ? accentColor : color;
    ctx.fill();

    // Border
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = isSelected
      ? "#fff"
      : isHovered
        ? "rgba(255,255,255,0.6)"
        : "rgba(255,255,255,0.15)";
    ctx.lineWidth = isSelected ? 2 : 1;
    ctx.stroke();

    // Emoji / label inside node (only if zoom allows)
    if (view.zoom > 0.5) {
      const fontSize = Math.max(8, Math.min(r * 0.9, 13));
      ctx.font = node.emoji
        ? `${Math.floor(r * 1.0)}px serif`
        : `bold ${fontSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      if (node.emoji) {
        ctx.fillText(node.emoji, node.x, node.y);
      } else {
        const initials = node.label
          .split(" ")
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() ?? "")
          .join("");
        ctx.fillText(initials, node.x, node.y);
      }
    }

    // Label below node (only if zoom > 0.6)
    if (view.zoom > 0.6) {
      const labelFontSize = Math.max(9, 11 / view.zoom);
      ctx.font = `${labelFontSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = isHovered || isSelected ? labelHighlight : labelColor;

      const maxLen = 20;
      const text =
        node.label.length > maxLen
          ? node.label.slice(0, maxLen - 1) + "…"
          : node.label;
      ctx.fillText(text, node.x, node.y + r + 4);
    }
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Coordinate helpers
// ---------------------------------------------------------------------------

function canvasToGraph(
  cx: number,
  cy: number,
  w: number,
  h: number,
  view: ViewState,
): { x: number; y: number } {
  return {
    x: (cx - w / 2 - view.x) / view.zoom,
    y: (cy - h / 2 - view.y) / view.zoom,
  };
}

function hitTest(
  nodes: Map<ULID, GraphNode>,
  gx: number,
  gy: number,
): ULID | null {
  let best: ULID | null = null;
  let bestDist = Infinity;
  for (const node of nodes.values()) {
    const dx = node.x - gx;
    const dy = node.y - gy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < node.radius + 4 && dist < bestDist) {
      best = node.id;
      bestDist = dist;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Legend
// ---------------------------------------------------------------------------

function Legend() {
  const types: { type: Page["type"]; label: string }[] = [
    { type: "note", label: "Note" },
    { type: "adr", label: "ADR" },
    { type: "rfc", label: "RFC" },
    { type: "runbook", label: "Runbook" },
    { type: "api-doc", label: "API Doc" },
    { type: "system-design", label: "System Design" },
    { type: "meeting", label: "Meeting" },
  ];

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "6px",
        padding: "8px 12px",
        background: "var(--color-bg-elevated)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        maxWidth: "320px",
      }}
    >
      {types.map(({ type, label }) => (
        <div
          key={type}
          style={{ display: "flex", alignItems: "center", gap: "4px" }}
        >
          <div
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: nodeColor(type),
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: "10px",
              color: "var(--color-text-tertiary)",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Node detail panel (shown on click)
// ---------------------------------------------------------------------------

function NodeDetail({
  node,
  connectedCount,
  onNavigate,
  onClose,
}: {
  node: GraphNode;
  connectedCount: number;
  onNavigate: (id: ULID) => void;
  onClose: () => void;
}) {
  return (
    <div
      style={{
        position: "absolute",
        top: "16px",
        right: "16px",
        width: "220px",
        background: "var(--color-bg-elevated)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-lg)",
        overflow: "hidden",
        zIndex: 10,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "12px 14px 10px",
          borderBottom: "1px solid var(--color-border-subtle)",
        }}
      >
        <div
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            background: nodeColor(node.type),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "13px",
            flexShrink: 0,
          }}
        >
          {node.emoji ?? "📄"}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: "var(--text-sm)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {node.label}
          </div>
          <div
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
              textTransform: "capitalize",
            }}
          >
            {node.type.replace("-", " ")}
          </div>
        </div>
        <button
          className="btn btn-ghost btn-icon btn-sm"
          onClick={onClose}
          style={{ flexShrink: 0 }}
        >
          ×
        </button>
      </div>

      {/* Stats */}
      <div
        style={{
          padding: "10px 14px",
          display: "flex",
          gap: "16px",
          borderBottom: "1px solid var(--color-border-subtle)",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "var(--text-xl)",
              fontWeight: "var(--font-bold)",
              color: "var(--color-text)",
            }}
          >
            {connectedCount}
          </div>
          <div
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
            }}
          >
            connection{connectedCount !== 1 ? "s" : ""}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ padding: "8px" }}>
        <button
          className="btn btn-primary"
          onClick={() => onNavigate(node.id)}
          style={{ width: "100%", fontSize: "var(--text-xs)" }}
        >
          Open Page →
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

function EmptyState() {
  const openCommandPalette = useWorkspaceStore((s) => s.openCommandPalette);
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
        padding: "48px",
        textAlign: "center",
      }}
    >
      <span style={{ fontSize: "40px" }}>🕸️</span>
      <h3
        style={{
          fontSize: "var(--text-lg)",
          fontWeight: "var(--font-semibold)",
          color: "var(--color-text)",
        }}
      >
        No pages to graph yet
      </h3>
      <p
        style={{
          fontSize: "var(--text-sm)",
          color: "var(--color-text-secondary)",
          maxWidth: "320px",
          lineHeight: "var(--leading-relaxed)",
        }}
      >
        Create some pages and link them together using{" "}
        <code>[[page title]]</code> syntax. Connections will appear here as an
        interactive graph.
      </p>
      <button
        className="btn btn-primary"
        onClick={() => openCommandPalette("command")}
      >
        Create a page
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main GraphView component
// ---------------------------------------------------------------------------

export function GraphView() {
  const pages = useWorkspaceStore((s) => s.pages);
  const openPanel = useWorkspaceStore((s) => s.openPanel);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });

  // Graph state
  const nodesRef = useRef<Map<ULID, GraphNode>>(new Map());
  const edgesRef = useRef<GraphEdge[]>([]);
  const [graphReady, setGraphReady] = useState(false);

  // View / interaction state
  const viewRef = useRef<ViewState>({ x: 0, y: 0, zoom: 1 });
  const [, forceRender] = useState(0);
  const [hoveredId, setHoveredId] = useState<ULID | null>(null);
  const [selectedId, setSelectedId] = useState<ULID | null>(null);

  // Drag / pan state
  const dragRef = useRef<{
    type: "pan" | "node";
    startX: number;
    startY: number;
    nodeId?: ULID;
    nodeStartX?: number;
    nodeStartY?: number;
  } | null>(null);

  // Simulation loop
  const rafRef = useRef<number | null>(null);
  const simulationActiveRef = useRef(true);

  const pageList = useMemo(() => Object.values(pages), [pages]);

  // Build / rebuild graph when pages change
  useEffect(() => {
    if (pageList.length === 0) {
      setGraphReady(false);
      return;
    }
    const { nodes, edges } = buildGraph(pageList);
    nodesRef.current = nodes;
    edgesRef.current = edges;
    simulationActiveRef.current = true;
    setGraphReady(true);
  }, [pageList]);

  // Container resize observer
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const obs = new ResizeObserver((entries) => {
      const e = entries[0];
      if (!e) return;
      setSize({
        w: Math.floor(e.contentRect.width),
        h: Math.floor(e.contentRect.height),
      });
    });
    obs.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => obs.disconnect();
  }, []);

  // Animation loop
  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (simulationActiveRef.current) {
      const stillMoving = simulateTick(nodesRef.current, edgesRef.current);
      if (!stillMoving) simulationActiveRef.current = false;
    }

    renderGraph(
      ctx,
      nodesRef.current,
      edgesRef.current,
      viewRef.current,
      hoveredId,
      selectedId,
      size.w,
      size.h,
    );

    rafRef.current = requestAnimationFrame(drawFrame);
  }, [hoveredId, selectedId, size]);

  useEffect(() => {
    if (!graphReady) return;
    rafRef.current = requestAnimationFrame(drawFrame);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [graphReady, drawFrame]);

  // ---- Input handlers ----

  const getPos = (e: React.MouseEvent | MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { cx: 0, cy: 0 };
    const rect = canvas.getBoundingClientRect();
    return { cx: e.clientX - rect.left, cy: e.clientY - rect.top };
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const { cx, cy } = getPos(e);
      const { x: gx, y: gy } = canvasToGraph(
        cx,
        cy,
        size.w,
        size.h,
        viewRef.current,
      );

      const drag = dragRef.current;
      if (drag) {
        if (drag.type === "pan") {
          viewRef.current = {
            ...viewRef.current,
            x: viewRef.current.x + (e.clientX - drag.startX),
            y: viewRef.current.y + (e.clientY - drag.startY),
          };
          drag.startX = e.clientX;
          drag.startY = e.clientY;
          forceRender((v) => v + 1);
        } else if (drag.type === "node" && drag.nodeId) {
          const node = nodesRef.current.get(drag.nodeId);
          if (node) {
            node.x = gx;
            node.y = gy;
            node.vx = 0;
            node.vy = 0;
          }
        }
        return;
      }

      // Hover detection
      const hit = hitTest(nodesRef.current, gx, gy);
      setHoveredId(hit);

      if (canvasRef.current) {
        canvasRef.current.style.cursor = hit ? "pointer" : "grab";
      }
    },
    [size],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const { cx, cy } = getPos(e);
      const { x: gx, y: gy } = canvasToGraph(
        cx,
        cy,
        size.w,
        size.h,
        viewRef.current,
      );

      const hit = hitTest(nodesRef.current, gx, gy);
      if (hit) {
        const node = nodesRef.current.get(hit)!;
        node.pinned = true;
        dragRef.current = {
          type: "node",
          startX: e.clientX,
          startY: e.clientY,
          nodeId: hit,
          nodeStartX: node.x,
          nodeStartY: node.y,
        };
        simulationActiveRef.current = true;
      } else {
        dragRef.current = {
          type: "pan",
          startX: e.clientX,
          startY: e.clientY,
        };
        if (canvasRef.current) canvasRef.current.style.cursor = "grabbing";
      }
    },
    [size],
  );

  const handleMouseUp = useCallback((e: MouseEvent) => {
    const drag = dragRef.current;

    if (drag?.type === "node" && drag.nodeId) {
      const node = nodesRef.current.get(drag.nodeId);
      if (node) {
        node.pinned = false;
        // If barely moved, treat as click → select
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) {
          setSelectedId((prev) => (prev === drag.nodeId ? null : drag.nodeId!));
        }
      }
    }

    if (drag?.type === "pan" && canvasRef.current) {
      canvasRef.current.style.cursor = "grab";
    }

    dragRef.current = null;
  }, []);

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const { cx, cy } = getPos(e as unknown as MouseEvent);
      const delta = e.deltaY < 0 ? 1.1 : 0.91;
      const oldZoom = viewRef.current.zoom;
      const newZoom = Math.max(0.15, Math.min(3, oldZoom * delta));
      const scale = newZoom / oldZoom;
      const mouseGX = cx - size.w / 2 - viewRef.current.x;
      const mouseGY = cy - size.h / 2 - viewRef.current.y;
      viewRef.current = {
        zoom: newZoom,
        x: viewRef.current.x - mouseGX * (scale - 1),
        y: viewRef.current.y - mouseGY * (scale - 1),
      };
      forceRender((v) => v + 1);
    },
    [size],
  );

  // Double-click → navigate to page
  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      const { cx, cy } = getPos(e);
      const { x: gx, y: gy } = canvasToGraph(
        cx,
        cy,
        size.w,
        size.h,
        viewRef.current,
      );
      const hit = hitTest(nodesRef.current, gx, gy);
      if (hit) {
        const node = nodesRef.current.get(hit);
        if (node) {
          openPanel("page", hit, node.label);
        }
      }
    },
    [size, openPanel],
  );

  // Attach global mouse events
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      canvas.removeEventListener("wheel", handleWheel);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleWheel, handleMouseMove, handleMouseUp]);

  // Reactivate simulation on page list change
  useEffect(() => {
    simulationActiveRef.current = true;
  }, [pageList.length]);

  // Zoom controls
  const zoomIn = () => {
    viewRef.current = {
      ...viewRef.current,
      zoom: Math.min(3, viewRef.current.zoom * 1.2),
    };
    forceRender((v) => v + 1);
  };
  const zoomOut = () => {
    viewRef.current = {
      ...viewRef.current,
      zoom: Math.max(0.15, viewRef.current.zoom / 1.2),
    };
    forceRender((v) => v + 1);
  };
  const resetView = () => {
    viewRef.current = { x: 0, y: 0, zoom: 1 };
    forceRender((v) => v + 1);
  };

  // Reheat simulation
  const reheat = () => {
    for (const node of nodesRef.current.values()) {
      node.vx = (Math.random() - 0.5) * 4;
      node.vy = (Math.random() - 0.5) * 4;
    }
    simulationActiveRef.current = true;
  };

  // Selected node info
  const selectedNode = selectedId
    ? (nodesRef.current.get(selectedId) ?? null)
    : null;

  const connectedCount = selectedId
    ? edgesRef.current.filter(
        (e) => e.source === selectedId || e.target === selectedId,
      ).length
    : 0;

  if (pageList.filter((p) => !p.deletedAt).length === 0) {
    return <EmptyState />;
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
      {/* Toolbar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 16px",
          borderBottom: "1px solid var(--color-border-subtle)",
          flexShrink: 0,
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "16px" }}>🕸️</span>
          <span
            style={{
              fontSize: "var(--text-md)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text)",
            }}
          >
            Knowledge Graph
          </span>
          <span
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
              background: "var(--color-bg-overlay)",
              borderRadius: "var(--radius-full)",
              padding: "1px 7px",
              fontFamily: "var(--font-mono)",
            }}
          >
            {nodesRef.current.size} nodes · {edgesRef.current.length} edges
          </span>
        </div>

        {/* Zoom controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={reheat}
            title="Reheat simulation"
          >
            🔀
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={zoomOut}
            title="Zoom out"
            style={{ minWidth: "28px" }}
          >
            −
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={resetView}
            style={{
              minWidth: "52px",
              fontFamily: "var(--font-mono)",
              fontSize: "var(--text-xs)",
            }}
          >
            {Math.round(viewRef.current.zoom * 100)}%
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={zoomIn}
            title="Zoom in"
            style={{ minWidth: "28px" }}
          >
            +
          </button>
        </div>
      </div>

      {/* Canvas area */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          position: "relative",
          overflow: "hidden",
          background: "var(--color-bg)",
        }}
      >
        <canvas
          ref={canvasRef}
          width={size.w}
          height={size.h}
          onMouseDown={handleMouseDown}
          onDoubleClick={handleDoubleClick}
          style={{
            display: "block",
            cursor: "grab",
            width: size.w,
            height: size.h,
          }}
        />

        {/* Legend (bottom-left) */}
        <div
          style={{
            position: "absolute",
            bottom: "16px",
            left: "16px",
            pointerEvents: "none",
          }}
        >
          <Legend />
        </div>

        {/* Hint (bottom-center) */}
        <div
          style={{
            position: "absolute",
            bottom: "16px",
            left: "50%",
            transform: "translateX(-50%)",
            fontSize: "var(--text-xs)",
            color: "var(--color-text-tertiary)",
            pointerEvents: "none",
            display: "flex",
            gap: "12px",
          }}
        >
          <span>Drag to pan</span>
          <span>·</span>
          <span>Scroll to zoom</span>
          <span>·</span>
          <span>Click node to select</span>
          <span>·</span>
          <span>Double-click to open</span>
        </div>

        {/* Node detail panel */}
        {selectedNode && (
          <NodeDetail
            node={selectedNode}
            connectedCount={connectedCount}
            onNavigate={(id) => {
              openPanel("page", id, selectedNode.label);
            }}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>
    </div>
  );
}
