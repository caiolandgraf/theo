// =============================================================================
// Theo — Home View
// Beautiful home page with the dog logo, quick actions, and shortcuts
// =============================================================================

import {
    BookOpen,
    Box,
    Calendar,
    CheckCircle2,
    Code2,
    GitBranch,
    Hash,
    Inbox,
    LayoutDashboard,
    Plus,
    Search,
    Settings,
} from "lucide-react";
import { useCallback } from "react";
import { createPage } from "@/lib/page-actions";
import { useWorkspaceStore } from "@/store/workspace.store";

// ---------------------------------------------------------------------------
// Dog logo — the Theo mascot (inline SVG wrapping the PNG asset)
// ---------------------------------------------------------------------------

function TheoLogo({ size = 96 }: { size?: number }) {
  return (
    <img
      src="/theo-logo.png"
      alt="Theo mascot"
      width={size}
      height={size}
      style={{
        borderRadius: "22%",
        boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
        display: "block",
      }}
      draggable={false}
    />
  );
}

// ---------------------------------------------------------------------------
// Quick action card
// ---------------------------------------------------------------------------

function ActionCard({
  icon,
  label,
  shortcut,
  onClick,
  accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  onClick: () => void;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "11px 14px",
        borderRadius: "var(--radius-md)",
        border: `1px solid ${accent ? "var(--color-accent)" : "var(--color-border)"}`,
        background: accent
          ? "color-mix(in srgb, var(--color-accent) 10%, transparent)"
          : "var(--color-bg-secondary)",
        color: accent ? "var(--color-accent)" : "var(--color-text)",
        cursor: "pointer",
        textAlign: "left",
        width: "100%",
        transition: "all var(--duration-fast)",
        fontSize: "13px",
        fontWeight: 500,
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget;
        el.style.background = accent
          ? "color-mix(in srgb, var(--color-accent) 18%, transparent)"
          : "var(--color-bg-elevated)";
        el.style.borderColor = "var(--color-accent)";
        el.style.transform = "translateY(-1px)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget;
        el.style.background = accent
          ? "color-mix(in srgb, var(--color-accent) 10%, transparent)"
          : "var(--color-bg-secondary)";
        el.style.borderColor = accent
          ? "var(--color-accent)"
          : "var(--color-border)";
        el.style.transform = "translateY(0)";
      }}
    >
      <span
        style={{
          color: accent ? "var(--color-accent)" : "var(--color-text-secondary)",
          display: "flex",
          flexShrink: 0,
        }}
      >
        {icon}
      </span>
      <span style={{ flex: 1 }}>{label}</span>
      {shortcut && (
        <span
          style={{
            fontSize: "11px",
            color: "var(--color-text-tertiary)",
            fontFamily: "var(--font-mono)",
          }}
        >
          {shortcut}
        </span>
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Keyboard shortcut pill
// ---------------------------------------------------------------------------

function ShortcutRow({
  keys,
  description,
}: {
  keys: string[];
  description: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "7px 0",
        borderBottom: "1px solid var(--color-border-subtle)",
        gap: "12px",
      }}
    >
      <span
        style={{
          fontSize: "12px",
          color: "var(--color-text-secondary)",
          flex: 1,
        }}
      >
        {description}
      </span>
      <div style={{ display: "flex", gap: "3px", flexShrink: 0 }}>
        {keys.map((k) => (
          <kbd key={k}>{k}</kbd>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section header
// ---------------------------------------------------------------------------

function SectionHeader({ label }: { label: string }) {
  return (
    <div
      style={{
        fontSize: "10px",
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: "var(--color-text-tertiary)",
        marginBottom: "8px",
      }}
    >
      {label}
    </div>
  );
}

// ---------------------------------------------------------------------------
// HomeView
// ---------------------------------------------------------------------------

export function HomeView() {
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const openCommandPalette = useWorkspaceStore((s) => s.openCommandPalette);
  const pages = useWorkspaceStore((s) => s.pages);
  const canvases = useWorkspaceStore((s) => s.canvases);
  const recentPages = useWorkspaceStore((s) => s.recentPages);

  const handleNewPage = useCallback(async () => {
    const page = await createPage({ type: "note", title: "Untitled" });
    useWorkspaceStore.getState().openPanel("page", page.id, page.title);
    useWorkspaceStore.getState().setActivePage(page.id);
  }, []);

  const recentPageItems = recentPages
    .map((id) => pages[id])
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 5);

  const firstCanvas = Object.values(canvases).filter((c) => !c.deletedAt)[0];

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "auto",
        padding: "48px 0 64px",
      }}
    >
      <div
        style={{
          maxWidth: "680px",
          width: "100%",
          margin: "0 auto",
          padding: "0 32px",
          display: "flex",
          flexDirection: "column",
          gap: "40px",
        }}
      >
        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "20px",
            paddingTop: "8px",
          }}
        >
          <TheoLogo size={88} />

          <div style={{ textAlign: "center" }}>
            <h1
              style={{
                fontSize: "32px",
                fontWeight: 700,
                letterSpacing: "-0.03em",
                color: "var(--color-text)",
                margin: 0,
                lineHeight: 1.15,
              }}
            >
              Welcome to Theo
            </h1>
            <p
              style={{
                marginTop: "10px",
                fontSize: "14px",
                color: "var(--color-text-secondary)",
                lineHeight: 1.65,
                maxWidth: "420px",
              }}
            >
              Your local-first, keyboard-native developer workspace.
              <br />
              Notes, issues, diagrams and snippets — all in one place.
            </p>
          </div>
        </div>

        {/* ── Quick actions ─────────────────────────────────────────────── */}
        <div>
          <SectionHeader label="Quick actions" />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
            }}
          >
            <ActionCard
              icon={<Plus size={15} />}
              label="New page"
              shortcut="⌘N"
              onClick={handleNewPage}
              accent
            />
            <ActionCard
              icon={<Search size={15} />}
              label="Search"
              shortcut="⌘P"
              onClick={() => openCommandPalette("search")}
            />
            <ActionCard
              icon={<CheckCircle2 size={15} />}
              label="Issues"
              shortcut="⌘I"
              onClick={() => openPanel("issue-list", undefined, "All Issues")}
            />
            <ActionCard
              icon={<Hash size={15} />}
              label="Kanban board"
              onClick={() => openPanel("kanban", undefined, "Kanban")}
            />
            <ActionCard
              icon={<Box size={15} />}
              label="Canvas"
              onClick={() => {
                if (firstCanvas) {
                  openPanel("canvas", firstCanvas.id, firstCanvas.title);
                }
              }}
            />
            <ActionCard
              icon={<Code2 size={15} />}
              label="Snippets"
              onClick={() => openPanel("snippets", undefined, "Snippets")}
            />
            <ActionCard
              icon={<Calendar size={15} />}
              label="Calendar"
              onClick={() => openPanel("calendar", undefined, "Calendar")}
            />
            <ActionCard
              icon={<Inbox size={15} />}
              label="Inbox"
              onClick={() => openPanel("inbox", undefined, "Inbox")}
            />
          </div>
        </div>

        {/* ── Recent pages ──────────────────────────────────────────────── */}
        {recentPageItems.length > 0 && (
          <div>
            <SectionHeader label="Recent pages" />
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "2px",
              }}
            >
              {recentPageItems.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => openPanel("page", page.id, page.title)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "8px 10px",
                    borderRadius: "var(--radius-sm)",
                    border: "none",
                    background: "transparent",
                    color: "var(--color-text)",
                    cursor: "pointer",
                    textAlign: "left",
                    width: "100%",
                    fontSize: "13px",
                    transition: "background var(--duration-fast)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background =
                      "var(--color-bg-secondary)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <span
                    style={{ fontSize: "15px", lineHeight: 1, flexShrink: 0 }}
                  >
                    {page.emoji ?? <BookOpen size={14} />}
                  </span>
                  <span
                    style={{
                      flex: 1,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {page.title}
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      color: "var(--color-text-tertiary)",
                      flexShrink: 0,
                    }}
                  >
                    {new Date(page.updatedAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Explore ───────────────────────────────────────────────────── */}
        <div>
          <SectionHeader label="Explore" />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
            }}
          >
            <ActionCard
              icon={<GitBranch size={15} />}
              label="Graph view"
              onClick={() => openPanel("graph", undefined, "Graph")}
            />
            <ActionCard
              icon={<LayoutDashboard size={15} />}
              label="Dashboard"
              onClick={() => openCommandPalette("command")}
            />
            <ActionCard
              icon={<BookOpen size={15} />}
              label="All pages"
              onClick={() => openCommandPalette("search")}
            />
            <ActionCard
              icon={<Settings size={15} />}
              label="Settings"
              onClick={() => openPanel("settings", undefined, "Settings")}
            />
          </div>
        </div>

        {/* ── Keyboard shortcuts ────────────────────────────────────────── */}
        <div>
          <SectionHeader label="Keyboard shortcuts" />
          <div
            style={{
              background: "var(--color-bg-secondary)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-lg)",
              padding: "4px 16px",
            }}
          >
            {[
              { keys: ["⌘", "K"], description: "Command palette" },
              { keys: ["⌘", "P"], description: "Search pages" },
              { keys: ["⌘", "I"], description: "Jump to issue" },
              { keys: ["⌘", "N"], description: "New page" },
              { keys: ["⌘", "\\"], description: "Toggle sidebar" },
              { keys: ["⌘", "["], description: "Navigate back" },
              { keys: ["⌘", "]"], description: "Navigate forward" },
              { keys: ["⌘", "⇧", "Space"], description: "Quick capture" },
            ].map((s) => (
              <ShortcutRow
                key={s.description}
                keys={s.keys}
                description={s.description}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
