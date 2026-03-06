// =============================================================================
// Theo — Page Editor
// Full-featured TipTap block editor with toolbar, markdown support, and more
// =============================================================================

import Blockquote from "@tiptap/extension-blockquote";
import Bold from "@tiptap/extension-bold";
import BulletList from "@tiptap/extension-bullet-list";
import Code from "@tiptap/extension-code";
import CodeBlock from "@tiptap/extension-code-block";
import Document from "@tiptap/extension-document";
import Dropcursor from "@tiptap/extension-dropcursor";
import Gapcursor from "@tiptap/extension-gapcursor";
import HardBreak from "@tiptap/extension-hard-break";
import Heading from "@tiptap/extension-heading";
import Highlight from "@tiptap/extension-highlight";
import HorizontalRule from "@tiptap/extension-horizontal-rule";
import Image from "@tiptap/extension-image";
import Italic from "@tiptap/extension-italic";
import Link from "@tiptap/extension-link";
import ListItem from "@tiptap/extension-list-item";
import OrderedList from "@tiptap/extension-ordered-list";
import Paragraph from "@tiptap/extension-paragraph";
import Placeholder from "@tiptap/extension-placeholder";
import Strike from "@tiptap/extension-strike";
import Table from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import Text from "@tiptap/extension-text";
import Typography from "@tiptap/extension-typography";
import Underline from "@tiptap/extension-underline";
import { BubbleMenu, EditorContent, useEditor } from "@tiptap/react";
import {
    AlignLeft,
    Bold as BoldIcon,
    BookOpen,
    Calendar,
    CheckSquare,
    ChevronDown,
    Clock,
    Code as CodeIcon,
    FileCode,
    GitBranch,
    Globe,
    Hash,
    Heading1,
    Heading2,
    Heading3,
    Highlighter,
    Italic as ItalicIcon,
    Layers,
    Lightbulb,
    Link as LinkIcon,
    List,
    ListOrdered,
    Minus,
    Quote,
    Star,
    StarOff,
    Strikethrough,
    Table as TableIcon,
    Tag,
    Type,
    Underline as UnderlineIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { pageDb } from "@/lib/db";
import {
    isMarkdown,
    markdownToHtml,
    normalizePageContent,
} from "@/lib/markdown";
import { toggleFavorite } from "@/lib/page-actions";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Page, PageStatus, PageType } from "@/types";

// Page type metadata
// ---------------------------------------------------------------------------

const PAGE_TYPE_META: Record<
  PageType,
  { label: string; icon: React.ReactNode; color: string }
> = {
  note: {
    label: "Note",
    icon: <AlignLeft size={13} />,
    color: "var(--color-text-tertiary)",
  },
  adr: {
    label: "ADR",
    icon: <GitBranch size={13} />,
    color: "#A78BFA",
  },
  rfc: {
    label: "RFC",
    icon: <Lightbulb size={13} />,
    color: "#818CF8",
  },
  runbook: {
    label: "Runbook",
    icon: <BookOpen size={13} />,
    color: "#FCD34D",
  },
  "api-doc": {
    label: "API Doc",
    icon: <Globe size={13} />,
    color: "#6EE7B7",
  },
  "db-schema": {
    label: "DB Schema",
    icon: <Layers size={13} />,
    color: "#FCA5A5",
  },
  "system-design": {
    label: "System Design",
    icon: <Hash size={13} />,
    color: "#93C5FD",
  },
  meeting: {
    label: "Meeting",
    icon: <Calendar size={13} />,
    color: "#93C5FD",
  },
  "snippet-page": {
    label: "Snippet",
    icon: <FileCode size={13} />,
    color: "#6EE7B7",
  },
  daily: {
    label: "Daily",
    icon: <Clock size={13} />,
    color: "var(--color-text-tertiary)",
  },
};

const PAGE_STATUS_META: Record<PageStatus, { label: string; color: string }> = {
  draft: { label: "Draft", color: "var(--color-text-tertiary)" },
  review: { label: "In Review", color: "var(--color-warning)" },
  final: { label: "Final", color: "var(--color-success)" },
  accepted: { label: "Accepted", color: "var(--color-success)" },
  rejected: { label: "Rejected", color: "var(--color-error)" },
  deprecated: { label: "Deprecated", color: "var(--color-text-disabled)" },
};

// ---------------------------------------------------------------------------
// Toolbar button
// ---------------------------------------------------------------------------

interface ToolbarButtonProps {
  icon: React.ReactNode;
  title: string;
  isActive?: boolean;
  onClick: () => void;
  disabled?: boolean;
}

function ToolbarButton({
  icon,
  title,
  isActive,
  onClick,
  disabled,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className={`btn btn-ghost btn-icon ${isActive ? "active" : ""}`}
      title={title}
      onClick={onClick}
      disabled={disabled}
      style={
        isActive
          ? {
              background: "var(--color-accent-subtle)",
              color: "var(--color-accent)",
            }
          : undefined
      }
    >
      {icon}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Bubble Menu (inline formatting)
// ---------------------------------------------------------------------------

function InlineBubbleMenu({
  editor,
}: {
  editor: ReturnType<typeof useEditor>;
}) {
  if (!editor) return null;

  return (
    <BubbleMenu
      editor={editor}
      tippyOptions={{ duration: 80, placement: "top" }}
      shouldShow={({ editor, from, to }) => {
        // Only show for non-empty text selections
        return !editor.isActive("codeBlock") && from !== to;
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "2px",
          background: "var(--color-bg-elevated)",
          border: "1px solid var(--color-border-strong)",
          borderRadius: "var(--radius-lg)",
          padding: "4px",
          boxShadow: "var(--shadow-lg)",
        }}
      >
        <ToolbarButton
          icon={<BoldIcon size={14} />}
          title="Bold (⌘B)"
          isActive={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <ToolbarButton
          icon={<ItalicIcon size={14} />}
          title="Italic (⌘I)"
          isActive={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <ToolbarButton
          icon={<UnderlineIcon size={14} />}
          title="Underline (⌘U)"
          isActive={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        />
        <ToolbarButton
          icon={<Strikethrough size={14} />}
          title="Strikethrough"
          isActive={editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        />
        <ToolbarButton
          icon={<CodeIcon size={14} />}
          title="Inline code"
          isActive={editor.isActive("code")}
          onClick={() => editor.chain().focus().toggleCode().run()}
        />
        <ToolbarButton
          icon={<Highlighter size={14} />}
          title="Highlight"
          isActive={editor.isActive("highlight")}
          onClick={() => editor.chain().focus().toggleHighlight().run()}
        />
        <div
          style={{
            width: "1px",
            height: "16px",
            background: "var(--color-border)",
            margin: "0 2px",
          }}
        />
        <ToolbarButton
          icon={<LinkIcon size={14} />}
          title="Add link"
          isActive={editor.isActive("link")}
          onClick={() => {
            const url = window.prompt("Enter URL:");
            if (url) {
              editor
                .chain()
                .focus()
                .setLink({ href: url, target: "_blank" })
                .run();
            }
          }}
        />
        <ToolbarButton
          icon={<Heading1 size={14} />}
          title="Heading 1"
          isActive={editor.isActive("heading", { level: 1 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
        />
        <ToolbarButton
          icon={<Heading2 size={14} />}
          title="Heading 2"
          isActive={editor.isActive("heading", { level: 2 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        />
      </div>
    </BubbleMenu>
  );
}

// ---------------------------------------------------------------------------
// Editor Toolbar
// ---------------------------------------------------------------------------

interface EditorToolbarProps {
  editor: ReturnType<typeof useEditor>;
}

function EditorToolbar({ editor }: EditorToolbarProps) {
  const [showHeadingMenu, setShowHeadingMenu] = useState(false);

  if (!editor) return null;

  const getActiveFormat = () => {
    if (editor.isActive("heading", { level: 1 })) return "H1";
    if (editor.isActive("heading", { level: 2 })) return "H2";
    if (editor.isActive("heading", { level: 3 })) return "H3";
    if (editor.isActive("codeBlock")) return "Code";
    if (editor.isActive("blockquote")) return "Quote";
    return "Text";
  };

  return (
    <div className="editor-toolbar">
      {/* Block format selector */}
      <div style={{ position: "relative" }}>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{
            gap: "4px",
            minWidth: "80px",
            color: "var(--color-text-secondary)",
          }}
          onClick={() => setShowHeadingMenu((v) => !v)}
        >
          <Type size={13} />
          {getActiveFormat()}
          <ChevronDown size={11} />
        </button>

        {showHeadingMenu && (
          <div
            className="menu"
            style={{
              position: "absolute",
              top: "calc(100% + 4px)",
              left: 0,
              zIndex: "var(--z-dropdown)",
              minWidth: "160px",
            }}
          >
            {[
              {
                label: "Text",
                action: () => editor.chain().focus().setParagraph().run(),
                icon: <AlignLeft size={14} />,
              },
              {
                label: "Heading 1",
                action: () =>
                  editor.chain().focus().toggleHeading({ level: 1 }).run(),
                icon: <Heading1 size={14} />,
              },
              {
                label: "Heading 2",
                action: () =>
                  editor.chain().focus().toggleHeading({ level: 2 }).run(),
                icon: <Heading2 size={14} />,
              },
              {
                label: "Heading 3",
                action: () =>
                  editor.chain().focus().toggleHeading({ level: 3 }).run(),
                icon: <Heading3 size={14} />,
              },
              {
                label: "Code Block",
                action: () => editor.chain().focus().toggleCodeBlock().run(),
                icon: <CodeIcon size={14} />,
              },
              {
                label: "Quote",
                action: () => editor.chain().focus().toggleBlockquote().run(),
                icon: <Quote size={14} />,
              },
            ].map(({ label, action, icon }) => (
              <button
                key={label}
                type="button"
                className="menu-item"
                onClick={() => {
                  action();
                  setShowHeadingMenu(false);
                }}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="editor-toolbar-divider" />

      {/* Inline formatting */}
      <ToolbarButton
        icon={<BoldIcon size={15} />}
        title="Bold (⌘B)"
        isActive={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      />
      <ToolbarButton
        icon={<ItalicIcon size={15} />}
        title="Italic (⌘I)"
        isActive={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />
      <ToolbarButton
        icon={<UnderlineIcon size={15} />}
        title="Underline (⌘U)"
        isActive={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      />
      <ToolbarButton
        icon={<Strikethrough size={15} />}
        title="Strikethrough"
        isActive={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      />
      <ToolbarButton
        icon={<CodeIcon size={15} />}
        title="Inline code"
        isActive={editor.isActive("code")}
        onClick={() => editor.chain().focus().toggleCode().run()}
      />
      <ToolbarButton
        icon={<Highlighter size={15} />}
        title="Highlight"
        isActive={editor.isActive("highlight")}
        onClick={() => editor.chain().focus().toggleHighlight().run()}
      />

      <div className="editor-toolbar-divider" />

      {/* Lists */}
      <ToolbarButton
        icon={<List size={15} />}
        title="Bullet list"
        isActive={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <ToolbarButton
        icon={<ListOrdered size={15} />}
        title="Numbered list"
        isActive={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      />
      <ToolbarButton
        icon={<CheckSquare size={15} />}
        title="Task list"
        isActive={editor.isActive("taskList")}
        onClick={() => editor.chain().focus().toggleTaskList().run()}
      />

      <div className="editor-toolbar-divider" />

      {/* Block elements */}
      <ToolbarButton
        icon={<Quote size={15} />}
        title="Blockquote"
        isActive={editor.isActive("blockquote")}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      />
      <ToolbarButton
        icon={<Minus size={15} />}
        title="Divider"
        isActive={false}
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
      />
      <ToolbarButton
        icon={<TableIcon size={15} />}
        title="Insert table"
        isActive={editor.isActive("table")}
        onClick={() =>
          editor
            .chain()
            .focus()
            .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
            .run()
        }
      />
      <ToolbarButton
        icon={<LinkIcon size={15} />}
        title="Insert link (⌘K)"
        isActive={editor.isActive("link")}
        onClick={() => {
          const url = window.prompt("Enter URL:");
          if (url) {
            editor
              .chain()
              .focus()
              .setLink({ href: url, target: "_blank" })
              .run();
          }
        }}
      />

      {/* Spacer + word count */}
      <div style={{ flex: 1 }} />
      <span
        style={{
          fontSize: "var(--text-xs)",
          color: "var(--color-text-tertiary)",
          paddingRight: "4px",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {editor.storage.characterCount?.words?.() ?? 0} words
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page header (emoji, title, metadata)
// ---------------------------------------------------------------------------

interface PageHeaderProps {
  page: Page;
  onTitleChange: (title: string) => void;
  onEmojiChange: (emoji: string) => void;
  onTypeChange: (type: PageType) => void;
  onStatusChange: (status: PageStatus | undefined) => void;
  onTagsChange: (tags: string[]) => void;
}

// Small inline dropdown used by type + status badges
function BadgeDropdown<T extends string>({
  value,
  options,
  onSelect,
  renderTrigger,
}: {
  value: T | undefined;
  options: { value: T; label: string; color: string; icon?: React.ReactNode }[];
  onSelect: (v: T | undefined) => void;
  renderTrigger: (open: boolean) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
        onClick={() => setOpen((v) => !v)}
        style={{
          background: "none",
          border: "none",
          padding: 0,
          cursor: "pointer",
        }}
      >
        {renderTrigger(open)}
      </button>

      {open && (
        <div
          role="listbox"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            zIndex: 200,
            background: "var(--color-bg-elevated)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-md)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
            minWidth: "150px",
            overflow: "hidden",
          }}
        >
          {value !== undefined && (
            <button
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => {
                onSelect(undefined);
                setOpen(false);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                width: "100%",
                padding: "6px 10px",
                background: "none",
                border: "none",
                borderBottom: "1px solid var(--color-border-subtle)",
                color: "var(--color-text-tertiary)",
                fontSize: "11px",
                cursor: "pointer",
                fontFamily: "var(--font-sans)",
              }}
            >
              ✕ Clear
            </button>
          )}
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={opt.value === value}
              onClick={() => {
                onSelect(opt.value);
                setOpen(false);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                width: "100%",
                padding: "6px 10px",
                background:
                  opt.value === value ? "var(--color-bg-overlay)" : "none",
                border: "none",
                color: opt.color,
                fontSize: "11px",
                cursor: "pointer",
                fontFamily: "var(--font-sans)",
                fontWeight: opt.value === value ? 600 : 400,
              }}
            >
              {opt.icon}
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Inline tag editor
function TagEditor({
  tags,
  onChange,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const addTag = (raw: string) => {
    const tag = raw.trim().toLowerCase().replace(/\s+/g, "-");
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setInput("");
  };

  const removeTag = (tag: string) => onChange(tags.filter((t) => t !== tag));

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "4px",
        flexWrap: "wrap",
      }}
    >
      {tags.map((tag) => (
        <span
          key={tag}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "3px",
            fontSize: "10px",
            fontWeight: 500,
            color: "var(--color-text-tertiary)",
            background: "var(--color-bg-overlay)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-full)",
            padding: "1px 6px",
          }}
        >
          <Tag size={9} />
          {tag}
          <button
            type="button"
            onClick={() => removeTag(tag)}
            aria-label={`Remove tag ${tag}`}
            style={{
              background: "none",
              border: "none",
              padding: "0 0 0 2px",
              cursor: "pointer",
              color: "var(--color-text-disabled)",
              lineHeight: 1,
              fontSize: "10px",
            }}
          >
            ✕
          </button>
        </span>
      ))}

      {editing ? (
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addTag(input);
            } else if (e.key === "Escape") {
              setEditing(false);
              setInput("");
            } else if (
              e.key === "Backspace" &&
              input === "" &&
              tags.length > 0
            ) {
              removeTag(tags[tags.length - 1]!);
            }
          }}
          onBlur={() => {
            if (input.trim()) addTag(input);
            setEditing(false);
          }}
          placeholder="Add tag…"
          style={{
            background: "none",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-full)",
            padding: "1px 8px",
            fontSize: "10px",
            color: "var(--color-text)",
            outline: "none",
            width: "80px",
            fontFamily: "var(--font-sans)",
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          title="Add tag"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "3px",
            fontSize: "10px",
            color: "var(--color-text-disabled)",
            background: "none",
            border: "1px dashed var(--color-border)",
            borderRadius: "var(--radius-full)",
            padding: "1px 6px",
            cursor: "pointer",
          }}
        >
          <Tag size={9} />
          Add tag
        </button>
      )}
    </div>
  );
}

function PageHeader({
  page,
  onTitleChange,
  onEmojiChange,
  onTypeChange,
  onStatusChange,
  onTagsChange,
}: PageHeaderProps) {
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const typeMeta = PAGE_TYPE_META[page.type];
  const statusMeta = page.status ? PAGE_STATUS_META[page.status] : null;

  // Auto-resize title textarea
  useEffect(() => {
    if (titleRef.current) {
      titleRef.current.style.height = "auto";
      titleRef.current.style.height = `${titleRef.current.scrollHeight}px`;
    }
  }, [page.title]);

  const handleEmojiClick = () => {
    const emojis = [
      "📄",
      "📝",
      "📋",
      "📌",
      "📎",
      "🗒️",
      "📁",
      "🗂️",
      "⚡",
      "🔥",
      "💡",
      "🎯",
      "🔐",
      "🌐",
      "🏗️",
      "🔧",
      "📊",
      "📈",
      "🗓️",
      "📖",
      "🔑",
      "🌟",
      "⚙️",
      "🚀",
      "🏠",
      "💻",
      "🛠️",
      "📡",
      "🔍",
      "🎨",
      "🧩",
      "🔄",
    ];
    const current = emojis.indexOf(page.emoji ?? "📄");
    const next = emojis[(current + 1) % emojis.length];
    onEmojiChange(next ?? "📄");
  };

  const typeOptions = (Object.keys(PAGE_TYPE_META) as PageType[]).map((t) => ({
    value: t,
    label: PAGE_TYPE_META[t].label,
    color: PAGE_TYPE_META[t].color,
    icon: PAGE_TYPE_META[t].icon,
  }));

  const statusOptions = (Object.keys(PAGE_STATUS_META) as PageStatus[]).map(
    (s) => ({
      value: s,
      label: PAGE_STATUS_META[s].label,
      color: PAGE_STATUS_META[s].color,
    }),
  );

  return (
    <div
      style={{
        paddingBottom: "var(--space-6)",
        marginBottom: "var(--space-4)",
        borderBottom: "1px solid var(--color-border-subtle)",
      }}
    >
      {/* Page type + status badges */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          marginBottom: "16px",
          flexWrap: "wrap",
        }}
      >
        {/* Type badge — always shown, clickable */}
        <BadgeDropdown<PageType>
          value={page.type}
          options={typeOptions}
          onSelect={(v) => v && onTypeChange(v)}
          renderTrigger={(open) => (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "11px",
                fontWeight: 500,
                color: typeMeta.color,
                background: open
                  ? `${typeMeta.color}28`
                  : `${typeMeta.color}18`,
                borderRadius: "var(--radius-sm)",
                padding: "2px 6px",
                cursor: "pointer",
                transition: "background var(--duration-fast)",
              }}
            >
              {typeMeta.icon}
              {typeMeta.label}
              <ChevronDown size={9} style={{ opacity: 0.6 }} />
            </span>
          )}
        />

        {/* Status badge — shown when set, clickable; shows "+ Status" when unset */}
        <BadgeDropdown<PageStatus>
          value={page.status}
          options={statusOptions}
          onSelect={onStatusChange}
          renderTrigger={(open) =>
            statusMeta ? (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "11px",
                  fontWeight: 500,
                  color: statusMeta.color,
                  background: open
                    ? `${statusMeta.color}28`
                    : `${statusMeta.color}18`,
                  borderRadius: "var(--radius-sm)",
                  padding: "2px 6px",
                  cursor: "pointer",
                  transition: "background var(--duration-fast)",
                }}
              >
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: statusMeta.color,
                    display: "inline-block",
                    flexShrink: 0,
                  }}
                />
                {statusMeta.label}
                <ChevronDown size={9} style={{ opacity: 0.6 }} />
              </span>
            ) : (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "3px",
                  fontSize: "10px",
                  color: "var(--color-text-disabled)",
                  border: "1px dashed var(--color-border)",
                  borderRadius: "var(--radius-sm)",
                  padding: "1px 6px",
                  cursor: "pointer",
                  opacity: open ? 1 : 0.7,
                  transition: "opacity var(--duration-fast)",
                }}
              >
                + Status
              </span>
            )
          }
        />

        {/* Tag editor */}
        <TagEditor tags={page.tags} onChange={onTagsChange} />

        <span
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexShrink: 0,
          }}
        >
          {/* Favorite button */}
          <button
            type="button"
            title={
              page.isFavorite ? "Remove from favorites" : "Add to favorites"
            }
            onClick={async () => {
              try {
                await toggleFavorite(page.id);
              } catch {
                /* handled inside toggleFavorite */
              }
            }}
            style={{
              background: "none",
              border: "none",
              padding: "2px",
              cursor: "pointer",
              color: page.isFavorite
                ? "var(--color-warning)"
                : "var(--color-text-disabled)",
              display: "flex",
              alignItems: "center",
              transition: "color var(--duration-fast)",
            }}
            onMouseEnter={(e) => {
              if (!page.isFavorite)
                (e.currentTarget as HTMLButtonElement).style.color =
                  "var(--color-text-tertiary)";
            }}
            onMouseLeave={(e) => {
              if (!page.isFavorite)
                (e.currentTarget as HTMLButtonElement).style.color =
                  "var(--color-text-disabled)";
            }}
          >
            {page.isFavorite ? <StarOff size={13} /> : <Star size={13} />}
          </button>

          {/* Last updated */}
          <span
            style={{
              fontSize: "11px",
              color: "var(--color-text-tertiary)",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <Clock size={11} />
            {new Date(page.updatedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </span>
      </div>

      {/* Emoji picker */}
      <button
        type="button"
        onClick={handleEmojiClick}
        title="Click to change emoji"
        style={{
          fontSize: "48px",
          lineHeight: 1,
          marginBottom: "12px",
          background: "none",
          border: "none",
          cursor: "pointer",
          padding: "4px",
          borderRadius: "var(--radius)",
          transition: "transform var(--duration-fast)",
          display: "block",
          userSelect: "none",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.1)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
        }}
      >
        {page.emoji ?? "📄"}
      </button>

      {/* Title */}
      <textarea
        ref={titleRef}
        className="selectable"
        value={page.title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder="Untitled"
        rows={1}
        style={{
          width: "100%",
          resize: "none",
          overflow: "hidden",
          background: "transparent",
          border: "none",
          outline: "none",
          fontSize: "var(--text-4xl)",
          fontWeight: "var(--font-bold)",
          color: "var(--color-text)",
          fontFamily: "var(--font-sans)",
          letterSpacing: "var(--tracking-tight)",
          lineHeight: "var(--leading-tight)",
          caretColor: "var(--color-accent)",
          padding: "0",
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            document.querySelector<HTMLElement>(".ProseMirror")?.focus();
          }
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main PageEditor
// ---------------------------------------------------------------------------

interface PageEditorProps {
  pageId?: string;
}

export function PageEditor({ pageId }: PageEditorProps) {
  const pages = useWorkspaceStore((s) => s.pages);
  const upsertPage = useWorkspaceStore((s) => s.upsertPage);
  const addToast = useWorkspaceStore((s) => s.addToast);

  const page = pageId ? pages[pageId] : null;
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // ---- Editor setup ----

  const editor = useEditor({
    extensions: [
      Document,
      Paragraph,
      Text,
      Bold,
      Italic,
      Underline,
      Strike,
      Code.configure({ HTMLAttributes: { spellcheck: "false" } }),
      CodeBlock.configure({ HTMLAttributes: { spellcheck: "false" } }),
      Heading.configure({ levels: [1, 2, 3, 4] }),
      BulletList,
      OrderedList,
      ListItem,
      Blockquote,
      HorizontalRule,
      HardBreak,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
      }),
      Image.configure({ allowBase64: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight.configure({ multicolor: false }),
      Typography,
      Table.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
      Dropcursor,
      Gapcursor,
      Placeholder.configure({
        placeholder: ({ node }) => {
          if (node.type.name === "heading") {
            return "Heading";
          }
          return "Write something, or press '/' for commands…";
        },
      }),
    ],
    content: page ? normalizePageContent(page.content) : "",
    editable: true,
    autofocus: false,
    onUpdate: ({ editor }) => {
      if (!page) return;
      // Debounced save
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        savePage(editor.getHTML());
      }, 1500);
    },
  });

  // ---- Update editor when page changes ----

  useEffect(() => {
    if (!editor || !page) return;

    const normalized = normalizePageContent(page.content);
    const currentContent = editor.getHTML();

    if (page.content && currentContent !== normalized) {
      editor.commands.setContent(normalized, false);
    }

    // If the stored content is Markdown, silently re-save it as HTML so
    // subsequent loads come straight from the DB as HTML.
    if (page.content && isMarkdown(page.content)) {
      const html = markdownToHtml(page.content);
      const updated = {
        ...page,
        content: html,
        contentText: html.replace(/<[^>]+>/g, " ").trim(),
        updatedAt: Date.now(),
      };
      upsertPage(updated);
      pageDb
        .save(updated)
        .catch((err) =>
          console.error("[PageEditor] Markdown migration save failed:", err),
        );
    }
  }, [pageId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Focus editor on page open ----

  useEffect(() => {
    if (!editor || !page) return;
    // Small delay to let the component mount
    const t = setTimeout(() => {
      if (document.activeElement?.tagName !== "TEXTAREA") {
        editor.commands.focus("end");
      }
    }, 100);
    return () => clearTimeout(t);
  }, [pageId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Cleanup save timer ----

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  // ---- Save handler ----

  // ---- Meta change handler (type / status / tags) ----

  const handleMetaChange = useCallback(
    async (patch: Partial<Pick<Page, "type" | "status" | "tags">>) => {
      if (!page) return;
      const updated: Page = { ...page, ...patch, updatedAt: Date.now() };
      upsertPage(updated);
      try {
        await pageDb.save(updated);
      } catch (err) {
        console.error("[PageEditor] Meta save failed:", err);
        addToast({ type: "error", title: "Could not save changes" });
      }
    },
    [page, upsertPage, addToast],
  );

  const savePage = useCallback(
    async (htmlContent: string) => {
      if (!page) return;

      setIsSaving(true);
      try {
        const updated: Page = {
          ...page,
          content: htmlContent,
          contentText: htmlContent.replace(/<[^>]+>/g, " ").trim(),
          updatedAt: Date.now(),
        };

        upsertPage(updated);
        await pageDb.save(updated);
        setLastSaved(new Date());
      } catch (err) {
        console.error("[PageEditor] Save failed:", err);
        addToast({
          type: "error",
          title: "Save failed",
          description: "Could not save changes. Will retry.",
        });
      } finally {
        setIsSaving(false);
      }
    },
    [page, upsertPage, addToast],
  );

  // ---- Title change handler ----

  const handleTitleChange = useCallback(
    async (title: string) => {
      if (!page) return;

      const updated: Page = {
        ...page,
        title,
        updatedAt: Date.now(),
      };

      upsertPage(updated);

      // Debounced save
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        try {
          await pageDb.save(updated);
          setLastSaved(new Date());
        } catch (err) {
          console.error("[PageEditor] Title save failed:", err);
        }
      }, 800);
    },
    [page, upsertPage],
  );

  // ---- Emoji change handler ----

  const handleEmojiChange = useCallback(
    async (emoji: string) => {
      if (!page) return;

      const updated: Page = { ...page, emoji, updatedAt: Date.now() };
      upsertPage(updated);

      try {
        await pageDb.save(updated);
      } catch (err) {
        console.error("[PageEditor] Emoji save failed:", err);
      }
    },
    [page, upsertPage],
  );

  // ---- Keyboard shortcuts ----

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!editor) return;

      // ⌘S — force save
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        savePage(editor.getHTML());
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editor, savePage]);

  // ---- No page state ----

  if (!page) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📄</div>
        <h3 className="empty-state-title">No page selected</h3>
        <p className="empty-state-description">
          Select a page from the sidebar or create a new one with <kbd>⌘K</kbd>
        </p>
      </div>
    );
  }

  return (
    <div className="editor-container">
      {/* Toolbar */}
      <EditorToolbar editor={editor} />

      {/* Save indicator */}
      <div
        style={{
          position: "absolute",
          top: "10px",
          right: "16px",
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
            <div
              className="spinner"
              style={{ width: "10px", height: "10px" }}
            />
            Saving…
          </>
        ) : lastSaved ? (
          <>
            <Star size={10} />
            Saved
          </>
        ) : null}
      </div>

      {/* Scrollable editor area */}
      <div className="editor-scroll">
        <div className="editor-content">
          {/* Page header (emoji + title + meta) */}
          <PageHeader
            page={page}
            onTitleChange={handleTitleChange}
            onEmojiChange={handleEmojiChange}
            onTypeChange={(type) => handleMetaChange({ type })}
            onStatusChange={(status) => handleMetaChange({ status })}
            onTagsChange={(tags) => handleMetaChange({ tags })}
          />

          {/* TipTap editor */}
          {editor && <InlineBubbleMenu editor={editor} />}
          <EditorContent editor={editor} className="selectable" />

          {/* Bottom padding */}
          <div style={{ height: "120px" }} />
        </div>
      </div>
    </div>
  );
}
