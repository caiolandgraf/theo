// =============================================================================
// Theo — Issue Detail
// Full-page view of an issue with inline editing, status/priority controls,
// and a rich-text description editor (TipTap).
// =============================================================================

import Blockquote from "@tiptap/extension-blockquote";
import Bold from "@tiptap/extension-bold";
import BulletList from "@tiptap/extension-bullet-list";
import Code from "@tiptap/extension-code";
import CodeBlock from "@tiptap/extension-code-block";
import Document from "@tiptap/extension-document";
import HardBreak from "@tiptap/extension-hard-break";
import Heading from "@tiptap/extension-heading";
import HorizontalRule from "@tiptap/extension-horizontal-rule";
import Italic from "@tiptap/extension-italic";
import Link from "@tiptap/extension-link";
import ListItem from "@tiptap/extension-list-item";
import OrderedList from "@tiptap/extension-ordered-list";
import Paragraph from "@tiptap/extension-paragraph";
import Placeholder from "@tiptap/extension-placeholder";
import Strike from "@tiptap/extension-strike";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import Text from "@tiptap/extension-text";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import {
    AlertCircle,
    ArrowDown,
    ArrowRight,
    ArrowUp,
    Calendar,
    CheckCircle2,
    Circle,
    CircleDashed,
    CircleDot,
    Clock,
    Copy,
    Hash,
    MinusCircle,
    Star,
    Tag,
    X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { issueDb } from "@/lib/db";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Issue, IssueLabel, IssuePriority, IssueStatus } from "@/types";

// ---------------------------------------------------------------------------
// Constants — mirrored from IssueList for standalone use
// ---------------------------------------------------------------------------

const STATUS_CONFIG: Record<
  IssueStatus,
  { label: string; icon: React.ReactNode; color: string }
> = {
  backlog: {
    label: "Backlog",
    icon: <CircleDashed size={14} />,
    color: "var(--color-status-backlog, #6B7280)",
  },
  todo: {
    label: "Todo",
    icon: <Circle size={14} />,
    color: "var(--color-status-todo, #9CA3AF)",
  },
  "in-progress": {
    label: "In Progress",
    icon: <CircleDot size={14} />,
    color: "var(--color-status-in-progress, #3B82F6)",
  },
  "in-review": {
    label: "In Review",
    icon: <Clock size={14} />,
    color: "var(--color-status-in-review, #8B5CF6)",
  },
  done: {
    label: "Done",
    icon: <CheckCircle2 size={14} />,
    color: "var(--color-status-done, #10B981)",
  },
  cancelled: {
    label: "Cancelled",
    icon: <MinusCircle size={14} />,
    color: "var(--color-status-cancelled, #6B7280)",
  },
};

const PRIORITY_CONFIG: Record<
  IssuePriority,
  { label: string; icon: React.ReactNode; color: string }
> = {
  urgent: {
    label: "Urgent",
    icon: <AlertCircle size={14} />,
    color: "var(--color-priority-urgent, #EF4444)",
  },
  high: {
    label: "High",
    icon: <ArrowUp size={14} />,
    color: "var(--color-priority-high, #F97316)",
  },
  medium: {
    label: "Medium",
    icon: <ArrowRight size={14} />,
    color: "var(--color-priority-medium, #EAB308)",
  },
  low: {
    label: "Low",
    icon: <ArrowDown size={14} />,
    color: "var(--color-priority-low, #6B7280)",
  },
  none: {
    label: "No priority",
    icon: <MinusCircle size={14} />,
    color: "var(--color-priority-none, #4B5563)",
  },
};

// ---------------------------------------------------------------------------
// Inline-dropdown helper
// ---------------------------------------------------------------------------

function FieldDropdown<T extends string>({
  value,
  options,
  onChange,
  renderTrigger,
  renderOption,
}: {
  value: T;
  options: T[];
  onChange: (v: T) => void;
  renderTrigger: (v: T) => React.ReactNode;
  renderOption: (v: T) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} style={{ position: "relative", display: "inline-flex" }}>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => setOpen((o) => !o)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          fontSize: "var(--text-sm)",
          padding: "4px 8px",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--color-border-subtle)",
          background: open ? "var(--color-bg-overlay)" : "transparent",
        }}
      >
        {renderTrigger(value)}
      </button>

      {open && (
        <div
          className="menu"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            zIndex: 200,
            minWidth: "160px",
          }}
        >
          {options.map((opt) => (
            <div
              key={opt}
              className={`menu-item ${opt === value ? "selected" : ""}`}
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
            >
              {renderOption(opt)}
              {opt === value && (
                <CheckCircle2
                  size={12}
                  style={{
                    marginLeft: "auto",
                    color: "var(--color-accent)",
                    flexShrink: 0,
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Title input (auto-resize textarea)
// ---------------------------------------------------------------------------

function TitleInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  // Auto-resize
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={1}
      style={{
        width: "100%",
        resize: "none",
        overflow: "hidden",
        background: "transparent",
        border: "none",
        outline: "none",
        fontSize: "22px",
        fontWeight: 700,
        color: "var(--color-text)",
        fontFamily: "inherit",
        letterSpacing: "-0.02em",
        lineHeight: 1.3,
        caretColor: "var(--color-accent)",
        padding: 0,
      }}
      placeholder="Issue title"
      spellCheck={false}
    />
  );
}

// ---------------------------------------------------------------------------
// Label pills
// ---------------------------------------------------------------------------

function LabelPills({
  labelIds,
  labelsMap,
}: {
  labelIds: string[];
  labelsMap: Record<string, IssueLabel>;
}) {
  if (labelIds.length === 0) return null;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
      {labelIds.map((id) => {
        const lbl = labelsMap[id];
        if (!lbl) return null;
        return (
          <span
            key={id}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "var(--text-xs)",
              fontWeight: 500,
              color: lbl.color,
              background: `${lbl.color}22`,
              border: `1px solid ${lbl.color}44`,
              borderRadius: "var(--radius-full)",
              padding: "2px 8px",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: lbl.color,
                flexShrink: 0,
              }}
            />
            {lbl.name}
          </span>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Metadata sidebar row
// ---------------------------------------------------------------------------

function MetaRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        minHeight: "32px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          width: "110px",
          flexShrink: 0,
          color: "var(--color-text-tertiary)",
          fontSize: "var(--text-sm)",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
          {icon}
        </span>
        {label}
      </div>
      <div
        style={{
          flex: 1,
          fontSize: "var(--text-sm)",
          color: "var(--color-text-secondary)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main IssueDetail component
// ---------------------------------------------------------------------------

interface IssueDetailProps {
  issueId?: string;
}

export function IssueDetail({ issueId }: IssueDetailProps) {
  const issues = useWorkspaceStore((s) => s.issues);
  const labels = useWorkspaceStore((s) => s.labels);
  const projects = useWorkspaceStore((s) => s.projects);
  const upsertIssue = useWorkspaceStore((s) => s.upsertIssue);
  const addToast = useWorkspaceStore((s) => s.addToast);

  const issue = issueId ? issues[issueId] : null;

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // ---- Description editor ----

  const editor = useEditor({
    extensions: [
      Document,
      Paragraph,
      Text,
      Bold,
      Italic,
      Underline,
      Strike,
      Code,
      CodeBlock,
      Heading.configure({ levels: [1, 2, 3] }),
      BulletList,
      OrderedList,
      ListItem,
      TaskList,
      TaskItem.configure({ nested: true }),
      Blockquote,
      HorizontalRule,
      HardBreak,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
      }),
      Placeholder.configure({
        placeholder: "Add a description…",
      }),
    ],
    content: issue?.metadata?.description as string | undefined ?? "",
    editable: true,
    autofocus: false,
    onUpdate: ({ editor }) => {
      if (!issue) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveDescription(editor.getHTML());
      }, 1500);
    },
  });

  // Sync editor content when issue changes
  useEffect(() => {
    if (!editor || !issue) return;
    const desc = (issue.metadata?.description as string) ?? "";
    const current = editor.getHTML();
    if (current !== desc) {
      editor.commands.setContent(desc, false);
    }
  }, [issueId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Save helpers ----

  const saveDescription = useCallback(
    async (html: string) => {
      if (!issue) return;
      setIsSaving(true);
      try {
        const updated: Issue = {
          ...issue,
          metadata: { ...issue.metadata, description: html },
          updatedAt: Date.now(),
        };
        upsertIssue(updated);
        await issueDb.save(updated);
        setLastSaved(new Date());
      } catch (err) {
        console.error("[IssueDetail] Save description failed:", err);
        addToast({ type: "error", title: "Failed to save description" });
      } finally {
        setIsSaving(false);
      }
    },
    [issue, upsertIssue, addToast],
  );

  const saveField = useCallback(
    async (patch: Partial<Issue>) => {
      if (!issue) return;
      setIsSaving(true);
      try {
        const updated: Issue = { ...issue, ...patch, updatedAt: Date.now() };
        upsertIssue(updated);
        await issueDb.save(updated);
        setLastSaved(new Date());
      } catch (err) {
        console.error("[IssueDetail] Save field failed:", err);
        addToast({ type: "error", title: "Failed to save" });
      } finally {
        setIsSaving(false);
      }
    },
    [issue, upsertIssue, addToast],
  );

  const handleTitleChange = useCallback(
    (title: string) => {
      if (!issue) return;
      const updated: Issue = { ...issue, title, updatedAt: Date.now() };
      upsertIssue(updated);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        try {
          await issueDb.save(updated);
          setLastSaved(new Date());
        } catch (err) {
          console.error("[IssueDetail] Save title failed:", err);
        }
      }, 800);
    },
    [issue, upsertIssue],
  );

  // ---- Cleanup ----

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  // ---- ⌘S shortcut ----

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        if (editor) {
          if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
          saveDescription(editor.getHTML());
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [editor, saveDescription]);

  // ---- Empty state ----

  if (!issue) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">🎯</div>
        <h3 className="empty-state-title">Issue not found</h3>
        <p className="empty-state-description">
          This issue may have been deleted or does not exist.
        </p>
      </div>
    );
  }

  const project = issue.projectId ? projects[issue.projectId] : null;
  const statusCfg = STATUS_CONFIG[issue.status];
  const priorityCfg = PRIORITY_CONFIG[issue.priority];
  const isDone = issue.status === "done" || issue.status === "cancelled";

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Save indicator */}
      <div
        style={{
          position: "absolute",
          top: "12px",
          right: "20px",
          fontSize: "var(--text-xs)",
          color: "var(--color-text-tertiary)",
          display: "flex",
          alignItems: "center",
          gap: "4px",
          zIndex: 10,
          pointerEvents: "none",
        }}
      >
        {isSaving ? (
          <>
            <div className="spinner" style={{ width: "10px", height: "10px" }} />
            Saving…
          </>
        ) : lastSaved ? (
          <>
            <Star size={10} />
            Saved
          </>
        ) : null}
      </div>

      {/* Scrollable content */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
          padding: "40px 0",
        }}
      >
        <div
          style={{
            maxWidth: "760px",
            margin: "0 auto",
            padding: "0 48px",
            width: "100%",
          }}
        >
          {/* Breadcrumb */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              marginBottom: "24px",
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
            }}
          >
            {project && (
              <>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <span
                    style={{
                      width: "10px",
                      height: "10px",
                      borderRadius: "2px",
                      background: project.color ?? "var(--color-accent)",
                      flexShrink: 0,
                      display: "inline-block",
                    }}
                  />
                  {project.name}
                </span>
                <span style={{ opacity: 0.4 }}>/</span>
              </>
            )}
            <span
              style={{
                fontFamily: "var(--font-mono)",
                color: "var(--color-text-secondary)",
              }}
            >
              {issue.identifier}
            </span>
          </div>

          {/* Title */}
          <div style={{ marginBottom: "24px" }}>
            <TitleInput value={issue.title} onChange={handleTitleChange} />
          </div>

          {/* Quick status row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "32px",
              flexWrap: "wrap",
            }}
          >
            {/* Status */}
            <FieldDropdown<IssueStatus>
              value={issue.status}
              options={[
                "backlog",
                "todo",
                "in-progress",
                "in-review",
                "done",
                "cancelled",
              ]}
              onChange={(s) =>
                saveField({
                  status: s,
                  completedAt:
                    s === "done" || s === "cancelled" ? Date.now() : undefined,
                })
              }
              renderTrigger={(s) => {
                const cfg = STATUS_CONFIG[s];
                return (
                  <>
                    <span style={{ color: cfg.color, display: "flex" }}>
                      {cfg.icon}
                    </span>
                    <span>{cfg.label}</span>
                  </>
                );
              }}
              renderOption={(s) => {
                const cfg = STATUS_CONFIG[s];
                return (
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span style={{ color: cfg.color, display: "flex" }}>
                      {cfg.icon}
                    </span>
                    {cfg.label}
                  </span>
                );
              }}
            />

            {/* Priority */}
            <FieldDropdown<IssuePriority>
              value={issue.priority}
              options={["urgent", "high", "medium", "low", "none"]}
              onChange={(p) => saveField({ priority: p })}
              renderTrigger={(p) => {
                const cfg = PRIORITY_CONFIG[p];
                return (
                  <>
                    <span style={{ color: cfg.color, display: "flex" }}>
                      {cfg.icon}
                    </span>
                    <span>{cfg.label}</span>
                  </>
                );
              }}
              renderOption={(p) => {
                const cfg = PRIORITY_CONFIG[p];
                return (
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span style={{ color: cfg.color, display: "flex" }}>
                      {cfg.icon}
                    </span>
                    {cfg.label}
                  </span>
                );
              }}
            />

            {/* Labels */}
            {issue.labelIds.length > 0 && (
              <LabelPills labelIds={issue.labelIds} labelsMap={labels} />
            )}

            {/* Estimate badge */}
            {issue.estimate != null && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "var(--text-xs)",
                  fontWeight: 600,
                  color: "var(--color-text-secondary)",
                  background: "var(--color-bg-overlay)",
                  borderRadius: "var(--radius-full)",
                  padding: "3px 8px",
                  border: "1px solid var(--color-border-subtle)",
                }}
              >
                <Hash size={10} />
                {issue.estimate} pts
              </span>
            )}

            {/* Copy identifier */}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "var(--text-xs)",
                color: "var(--color-text-tertiary)",
                marginLeft: "auto",
              }}
              onClick={() => {
                navigator.clipboard.writeText(issue.identifier);
                addToast({
                  type: "success",
                  title: "Copied!",
                  description: issue.identifier,
                });
              }}
              title="Copy identifier"
            >
              <Copy size={12} />
              {issue.identifier}
            </button>
          </div>

          {/* Divider */}
          <div
            style={{
              height: "1px",
              background: "var(--color-border-subtle)",
              marginBottom: "32px",
            }}
          />

          {/* Two-column layout: description + metadata */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 220px",
              gap: "48px",
              alignItems: "start",
            }}
          >
            {/* Left: Description editor */}
            <div>
              <div
                style={{
                  fontSize: "var(--text-xs)",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--color-text-tertiary)",
                  marginBottom: "12px",
                }}
              >
                Description
              </div>

              <div
                style={{
                  minHeight: "200px",
                  cursor: "text",
                }}
                onClick={() => editor?.commands.focus()}
              >
                <EditorContent
                  editor={editor}
                  className="selectable"
                  style={{
                    fontSize: "var(--text-sm)",
                    lineHeight: 1.7,
                    color: isDone
                      ? "var(--color-text-tertiary)"
                      : "var(--color-text)",
                  }}
                />
              </div>
            </div>

            {/* Right: Metadata sidebar */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                paddingTop: "24px",
              }}
            >
              <MetaRow icon={<CircleDot size={13} />} label="Status">
                <span
                  style={{
                    color: statusCfg.color,
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  {statusCfg.icon}
                  {statusCfg.label}
                </span>
              </MetaRow>

              <MetaRow icon={<ArrowRight size={13} />} label="Priority">
                <span
                  style={{
                    color: priorityCfg.color,
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  {priorityCfg.icon}
                  {priorityCfg.label}
                </span>
              </MetaRow>

              {issue.labelIds.length > 0 && (
                <MetaRow icon={<Tag size={13} />} label="Labels">
                  <LabelPills
                    labelIds={issue.labelIds}
                    labelsMap={labels}
                  />
                </MetaRow>
              )}

              {project && (
                <MetaRow icon={<X size={13} />} label="Project">
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span
                      style={{
                        width: "10px",
                        height: "10px",
                        borderRadius: "2px",
                        background: project.color ?? "var(--color-accent)",
                        flexShrink: 0,
                        display: "inline-block",
                      }}
                    />
                    {project.name}
                  </span>
                </MetaRow>
              )}

              {issue.estimate != null && (
                <MetaRow icon={<Hash size={13} />} label="Estimate">
                  {issue.estimate} pts
                </MetaRow>
              )}

              {issue.dueDate && (
                <MetaRow icon={<Calendar size={13} />} label="Due">
                  <span
                    style={{
                      color:
                        !isDone && issue.dueDate < Date.now()
                          ? "var(--color-error)"
                          : "var(--color-text-secondary)",
                    }}
                  >
                    {new Date(issue.dueDate).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </MetaRow>
              )}

              {issue.completedAt && (
                <MetaRow icon={<CheckCircle2 size={13} />} label="Completed">
                  {new Date(issue.completedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </MetaRow>
              )}

              {/* Timestamps */}
              <div
                style={{
                  marginTop: "16px",
                  paddingTop: "16px",
                  borderTop: "1px solid var(--color-border-subtle)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                }}
              >
                <MetaRow icon={<Clock size={13} />} label="Created">
                  {new Date(issue.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </MetaRow>
                <MetaRow icon={<Clock size={13} />} label="Updated">
                  {new Date(issue.updatedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </MetaRow>
              </div>
            </div>
          </div>

          {/* Bottom padding */}
          <div style={{ height: "80px" }} />
        </div>
      </div>
    </div>
  );
}
