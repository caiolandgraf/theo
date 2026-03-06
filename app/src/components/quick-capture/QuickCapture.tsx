// =============================================================================
// Theo — Quick Capture Window
// A minimal floating window for rapid note/issue capture.
// Opened via ⌘⇧Space global shortcut or tray menu. Rendered when the app
// URL hash is #/quick-capture (Tauri opens a dedicated webview for it).
// =============================================================================

import { useCallback, useEffect, useRef, useState } from "react";
import { ulid } from "ulid";
import { issueDb } from "@/lib/db";
import { createPage } from "@/lib/page-actions";
import { onQuickCaptureOpened } from "@/lib/tauri";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { IssuePriority, IssueStatus, PageType } from "@/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type CaptureMode = "page" | "issue";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PAGE_TYPE_OPTIONS: { value: PageType; label: string; icon: string }[] = [
  { value: "note", label: "Note", icon: "📝" },
  { value: "meeting", label: "Meeting", icon: "📅" },
  { value: "adr", label: "ADR", icon: "⚖️" },
  { value: "rfc", label: "RFC", icon: "💡" },
  { value: "runbook", label: "Runbook", icon: "📖" },
  { value: "api-doc", label: "API Doc", icon: "🔌" },
];

const ISSUE_STATUS_OPTIONS: {
  value: IssueStatus;
  label: string;
  color: string;
}[] = [
  { value: "backlog", label: "Backlog", color: "var(--color-text-disabled)" },
  { value: "todo", label: "Todo", color: "var(--color-text-tertiary)" },
  { value: "in-progress", label: "In Progress", color: "var(--color-info)" },
];

const ISSUE_PRIORITY_OPTIONS: {
  value: IssuePriority;
  label: string;
  emoji: string;
}[] = [
  { value: "urgent", label: "Urgent", emoji: "🔴" },
  { value: "high", label: "High", emoji: "🟠" },
  { value: "medium", label: "Medium", emoji: "🟡" },
  { value: "low", label: "Low", emoji: "🔵" },
  { value: "none", label: "None", emoji: "⚪" },
];

// ---------------------------------------------------------------------------
// Utility: hide the Tauri quick-capture window
// ---------------------------------------------------------------------------

function closeWindow(): void {
  if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
    import("@tauri-apps/api/window")
      .then(({ getCurrentWindow }) => {
        getCurrentWindow()
          .hide()
          .catch(() => {});
      })
      .catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function TheoLogo() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="Theo logo"
    >
      <rect width="32" height="32" rx="8" fill="var(--color-accent)" />
      <path d="M8 10h6l4 6-4 6H8l4-6-4-6z" fill="white" fillOpacity="0.9" />
      <path
        d="M16 10h8M16 16h6M16 22h8"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      className="spin"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Feedback banner (success / error, auto-dismisses after 3 s)
// ---------------------------------------------------------------------------

interface FeedbackBannerProps {
  message: string;
  type: "success" | "error";
  onDismiss: () => void;
}

function FeedbackBanner({ message, type, onDismiss }: FeedbackBannerProps) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 3000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  const isSuccess = type === "success";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "8px",
        padding: "8px 12px",
        marginBottom: "10px",
        borderRadius: "var(--radius-md)",
        background: isSuccess
          ? "color-mix(in srgb, var(--color-success) 14%, var(--color-bg-elevated))"
          : "color-mix(in srgb, var(--color-error) 14%, var(--color-bg-elevated))",
        border: `1px solid ${isSuccess ? "var(--color-success)" : "var(--color-error)"}`,
        fontSize: "12px",
        fontWeight: 500,
        color: isSuccess ? "var(--color-success)" : "var(--color-error)",
      }}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "inherit",
          display: "flex",
          padding: 0,
          flexShrink: 0,
        }}
      >
        <CloseIcon />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page capture form
// ---------------------------------------------------------------------------

interface PageCaptureFormProps {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

function PageCaptureForm({ onSuccess, onError }: PageCaptureFormProps) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pageType, setPageType] = useState<PageType>("note");
  const [submitting, setSubmitting] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = title.trim();
      if (!trimmed || submitting) return;

      setSubmitting(true);
      try {
        const page = await createPage({ type: pageType, title: trimmed });

        if (body.trim()) {
          const { pageDb } = await import("@/lib/db");
          const updated = {
            ...page,
            content: `<p>${body.trim()}</p>`,
            contentText: body.trim(),
            updatedAt: Date.now(),
          };
          await pageDb.save(updated);
          useWorkspaceStore.getState().upsertPage(updated);
        }

        onSuccess(`Page "${trimmed}" created`);
        setTitle("");
        setBody("");
      } catch (err) {
        onError(err instanceof Error ? err.message : "Failed to create page");
      } finally {
        setSubmitting(false);
      }
    },
    [title, body, pageType, submitting, onSuccess, onError],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      handleSubmit(e as unknown as React.FormEvent);
    }
    if (e.key === "Escape") closeWindow();
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: "flex", flexDirection: "column", gap: "12px" }}
    >
      {/* Title */}
      <input
        ref={titleRef}
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Page title…"
        autoComplete="off"
        spellCheck
        maxLength={200}
        style={titleInputStyle}
      />

      {/* Body */}
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Add a note… (optional)"
        rows={3}
        style={bodyInputStyle}
      />

      {/* Footer: type pills + submit */}
      <div style={footerRowStyle}>
        {/* Page type selector */}
        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", flex: 1 }}>
          {PAGE_TYPE_OPTIONS.map((opt) => {
            const active = pageType === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPageType(opt.value)}
                title={opt.label}
                style={pillStyle(active)}
              >
                <span style={{ fontSize: "9px" }}>{opt.icon}</span>
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={!title.trim() || submitting}
          style={submitButtonStyle(!title.trim() || submitting)}
        >
          {submitting ? <SpinnerIcon /> : <CheckIcon />}
          {submitting ? "Saving…" : "Create"}
        </button>
      </div>

      <p style={hintStyle}>⌘↵ to create · Esc to close</p>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Issue capture form
// ---------------------------------------------------------------------------

interface IssueCaptureFormProps {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

function IssueCaptureForm({ onSuccess, onError }: IssueCaptureFormProps) {
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<IssueStatus>("todo");
  const [priority, setPriority] = useState<IssuePriority>("medium");
  const [submitting, setSubmitting] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = title.trim();
      if (!trimmed || submitting) return;

      setSubmitting(true);
      try {
        const state = useWorkspaceStore.getState();
        const workspaceId = state.activeWorkspaceId ?? state.workspaces[0]?.id;
        if (!workspaceId) throw new Error("No active workspace");

        const projects = Object.values(state.projects).filter(
          (p) => !p.deletedAt,
        );
        const projectId = projects[0]?.id ?? null;
        const projectIdentifier = projects[0]?.identifier ?? "DEV";

        const existing = Object.values(state.issues);
        const nextNumber =
          existing.length > 0
            ? Math.max(...existing.map((i) => i.number)) + 1
            : 1;

        const now = Date.now();
        const issue = {
          id: ulid(),
          workspaceId,
          projectId,
          parentId: null,
          number: nextNumber,
          identifier: `${projectIdentifier}-${nextNumber}`,
          title: trimmed,
          status,
          priority,
          assigneeId: null,
          pageId: null,
          labelIds: [] as string[],
          sortOrder: nextNumber,
          metadata: {} as Record<string, unknown>,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        };

        await issueDb.save(issue);
        state.upsertIssue(issue);

        onSuccess(`Issue ${issue.identifier} created`);
        setTitle("");
      } catch (err) {
        onError(err instanceof Error ? err.message : "Failed to create issue");
      } finally {
        setSubmitting(false);
      }
    },
    [title, status, priority, submitting, onSuccess, onError],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      handleSubmit(e as unknown as React.FormEvent);
    }
    if (e.key === "Escape") closeWindow();
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: "flex", flexDirection: "column", gap: "12px" }}
    >
      {/* Title */}
      <input
        ref={titleRef}
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Issue title…"
        autoComplete="off"
        spellCheck
        maxLength={200}
        style={titleInputStyle}
      />

      {/* Status pills */}
      <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
        {ISSUE_STATUS_OPTIONS.map((opt) => {
          const active = status === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatus(opt.value)}
              style={{
                ...pillStyle(active),
                color: active ? opt.color : "var(--color-text-secondary)",
                borderColor: active ? opt.color : "var(--color-border-subtle)",
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  background: opt.color,
                  flexShrink: 0,
                  display: "inline-block",
                }}
              />
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Priority + submit */}
      <div style={footerRowStyle}>
        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", flex: 1 }}>
          {ISSUE_PRIORITY_OPTIONS.map((opt) => {
            const active = priority === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPriority(opt.value)}
                title={opt.label}
                style={pillStyle(active)}
              >
                <span style={{ fontSize: "9px" }}>{opt.emoji}</span>
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={!title.trim() || submitting}
          style={submitButtonStyle(!title.trim() || submitting)}
        >
          {submitting ? <SpinnerIcon /> : <CheckIcon />}
          {submitting ? "Saving…" : "Create"}
        </button>
      </div>

      <p style={hintStyle}>⌘↵ to create · Esc to close</p>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Shared inline styles (defined once to avoid repetition)
// ---------------------------------------------------------------------------

const titleInputStyle: React.CSSProperties = {
  width: "100%",
  background: "transparent",
  border: "none",
  outline: "none",
  fontSize: "19px",
  fontWeight: 600,
  color: "var(--color-text)",
  fontFamily: "inherit",
  letterSpacing: "-0.02em",
  padding: 0,
  caretColor: "var(--color-accent)",
};

const bodyInputStyle: React.CSSProperties = {
  width: "100%",
  background: "transparent",
  border: "none",
  outline: "none",
  resize: "none",
  fontSize: "13px",
  color: "var(--color-text-secondary)",
  fontFamily: "inherit",
  lineHeight: 1.6,
  padding: 0,
  caretColor: "var(--color-accent)",
};

const footerRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  borderTop: "1px solid var(--color-border-subtle)",
  paddingTop: "10px",
};

const hintStyle: React.CSSProperties = {
  fontSize: "10px",
  color: "var(--color-text-disabled)",
  textAlign: "right",
  marginTop: "-4px",
};

function pillStyle(active: boolean): React.CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: "3px",
    padding: "3px 8px",
    fontSize: "11px",
    fontWeight: active ? 600 : 400,
    color: active ? "var(--color-accent)" : "var(--color-text-secondary)",
    background: active
      ? "color-mix(in srgb, var(--color-accent) 12%, transparent)"
      : "var(--color-bg-secondary)",
    border: active
      ? "1px solid color-mix(in srgb, var(--color-accent) 40%, transparent)"
      : "1px solid var(--color-border-subtle)",
    borderRadius: "var(--radius-sm)",
    cursor: "pointer",
    transition: "all var(--transition-fast)",
    outline: "none",
    whiteSpace: "nowrap" as const,
  };
}

function submitButtonStyle(disabled: boolean): React.CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    padding: "6px 14px",
    fontSize: "13px",
    fontWeight: 600,
    color: disabled ? "var(--color-text-disabled)" : "white",
    background: disabled ? "var(--color-bg-elevated)" : "var(--color-accent)",
    border: "none",
    borderRadius: "var(--radius-md)",
    cursor: disabled ? "not-allowed" : "pointer",
    transition: "background var(--transition-fast)",
    outline: "none",
    flexShrink: 0,
  };
}

// ---------------------------------------------------------------------------
// Mode tab button
// ---------------------------------------------------------------------------

function ModeTab({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "5px 12px",
        fontSize: "13px",
        fontWeight: active ? 600 : 400,
        color: active ? "var(--color-text)" : "var(--color-text-secondary)",
        background: active ? "var(--color-bg-elevated)" : "transparent",
        border: "none",
        borderRadius: "var(--radius-md)",
        cursor: "pointer",
        transition: "all var(--transition-fast)",
        outline: "none",
      }}
    >
      {icon}
      {label}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Quick Capture root
// ---------------------------------------------------------------------------

export function QuickCapture() {
  const [mode, setMode] = useState<CaptureMode>("page");
  const [feedback, setFeedback] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // Re-focus the title input when the Tauri window is shown again
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    onQuickCaptureOpened(() => {
      setTimeout(() => {
        document.querySelector<HTMLInputElement>("input[type=text]")?.focus();
      }, 80);
    })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {});
    return () => unlisten?.();
  }, []);

  // Auto-focus on first mount
  useEffect(() => {
    const t = setTimeout(() => {
      document.querySelector<HTMLInputElement>("input[type=text]")?.focus();
    }, 60);
    return () => clearTimeout(t);
  }, []);

  const handleSuccess = useCallback((message: string) => {
    setFeedback({ message, type: "success" });
  }, []);

  const handleError = useCallback((message: string) => {
    setFeedback({ message, type: "error" });
  }, []);

  const handleDismissFeedback = useCallback(() => {
    setFeedback(null);
  }, []);

  return (
    <div
      style={{
        height: "100vh",
        width: "100vw",
        background: "var(--color-bg)",
        display: "flex",
        flexDirection: "column",
        fontFamily: "var(--font-sans)",
        overflow: "hidden",
        userSelect: "none",
      }}
    >
      {/* ── Title bar (draggable) ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 12px 6px",
          flexShrink: 0,
          // @ts-expect-error webkit drag region
          WebkitAppRegion: "drag",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
          <TheoLogo />
          <span
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--color-text-secondary)",
              letterSpacing: "-0.01em",
            }}
          >
            Quick Capture
          </span>
        </div>

        {/* Close — not draggable */}
        <div style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}>
          <button
            type="button"
            onClick={closeWindow}
            aria-label="Close quick capture"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--color-text-tertiary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "4px",
              borderRadius: "var(--radius-sm)",
            }}
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      {/* ── Mode tabs (not draggable) ── */}
      <div
        style={
          {
            display: "flex",
            gap: "2px",
            padding: "0 8px 6px",
            flexShrink: 0,
            WebkitAppRegion: "no-drag",
          } as React.CSSProperties
        }
      >
        <ModeTab
          label="Page"
          icon={
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          }
          active={mode === "page"}
          onClick={() => setMode("page")}
        />
        <ModeTab
          label="Issue"
          icon={
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
          }
          active={mode === "issue"}
          onClick={() => setMode("issue")}
        />
      </div>

      {/* Divider */}
      <div
        style={{
          height: "1px",
          background: "var(--color-border-subtle)",
          margin: "0 14px",
          flexShrink: 0,
        }}
      />

      {/* ── Form area (not draggable, scrollable) ── */}
      <div
        style={
          {
            flex: 1,
            padding: "14px 16px 12px",
            overflowY: "auto",
            userSelect: "text",
            WebkitAppRegion: "no-drag",
          } as React.CSSProperties
        }
      >
        {feedback && (
          <FeedbackBanner
            message={feedback.message}
            type={feedback.type}
            onDismiss={handleDismissFeedback}
          />
        )}

        {mode === "page" ? (
          <PageCaptureForm
            key="page"
            onSuccess={handleSuccess}
            onError={handleError}
          />
        ) : (
          <IssueCaptureForm
            key="issue"
            onSuccess={handleSuccess}
            onError={handleError}
          />
        )}
      </div>
    </div>
  );
}
