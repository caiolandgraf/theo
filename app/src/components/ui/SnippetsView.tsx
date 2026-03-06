// =============================================================================
// Theo — Snippets View
// Browse, search, copy, and manage code snippets
// =============================================================================

import {
    Check,
    Code2,
    Copy,
    Heart,
    HeartOff,
    Plus,
    Search,
    Star,
    Trash2,
    X,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { ulid } from "ulid";
import { snippetDb } from "@/lib/db";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Snippet } from "@/types";

// ---------------------------------------------------------------------------
// Language config
// ---------------------------------------------------------------------------

const LANGUAGE_COLORS: Record<string, string> = {
  go: "#00ADD8",
  typescript: "#3178C6",
  javascript: "#F7DF1E",
  python: "#3776AB",
  rust: "#CE422B",
  sql: "#F29111",
  bash: "#89E051",
  yaml: "#CB171E",
  json: "#6B7280",
  markdown: "#083FA1",
  css: "#264DE4",
  html: "#E34F26",
  dockerfile: "#2496ED",
  terraform: "#7B42BC",
  shell: "#89E051",
};

const SUPPORTED_LANGUAGES = [
  "go",
  "typescript",
  "javascript",
  "python",
  "rust",
  "sql",
  "bash",
  "yaml",
  "json",
  "markdown",
  "css",
  "html",
  "dockerfile",
  "terraform",
  "shell",
  "other",
];

function getLangColor(lang: string): string {
  return LANGUAGE_COLORS[lang.toLowerCase()] ?? "var(--color-text-tertiary)";
}

// ---------------------------------------------------------------------------
// Snippet Card
// ---------------------------------------------------------------------------

interface SnippetCardProps {
  snippet: Snippet;
  isSelected: boolean;
  onSelect: () => void;
  onCopy: () => void;
  onFavorite: () => void;
  onDelete: () => void;
}

function SnippetCard({
  snippet,
  isSelected,
  onSelect,
  onCopy,
  onFavorite,
  onDelete,
}: SnippetCardProps) {
  const [copied, setCopied] = useState(false);
  const langColor = getLangColor(snippet.language);
  const previewLines = snippet.content.split("\n").slice(0, 6).join("\n");

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className="snippet-card"
      onClick={onSelect}
      style={{
        outline: isSelected ? "2px solid var(--color-accent)" : "none",
        outlineOffset: "-1px",
      }}
    >
      {/* Header */}
      <div className="snippet-header">
        <div style={{ flex: 1, overflow: "hidden" }}>
          <div
            className="snippet-title"
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {snippet.isFavorite && (
              <Star
                size={11}
                style={{
                  color: "var(--color-warning)",
                  display: "inline",
                  marginRight: "4px",
                  verticalAlign: "middle",
                  fill: "currentColor",
                }}
              />
            )}
            {snippet.title}
          </div>
          {snippet.description && (
            <div
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-tertiary)",
                marginTop: "2px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {snippet.description}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            flexShrink: 0,
          }}
        >
          <span
            className="snippet-language"
            style={{ color: langColor, background: `${langColor}18` }}
          >
            {snippet.language}
          </span>

          {/* Actions (visible on hover / selected) */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "2px",
              opacity: isSelected ? 1 : 0,
              transition: "opacity var(--duration-fast)",
            }}
            className="snippet-actions"
          >
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={handleCopy}
              title="Copy to clipboard"
              style={{ color: copied ? "var(--color-success)" : undefined }}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={(e) => {
                e.stopPropagation();
                onFavorite();
              }}
              title={
                snippet.isFavorite
                  ? "Remove from favorites"
                  : "Add to favorites"
              }
              style={{
                color: snippet.isFavorite ? "var(--color-warning)" : undefined,
              }}
            >
              {snippet.isFavorite ? (
                <HeartOff size={13} />
              ) : (
                <Heart size={13} />
              )}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title="Delete snippet"
              style={{ color: "var(--color-error)" }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Code preview */}
      <div className="snippet-preview">{previewLines}</div>

      {/* Footer */}
      {(snippet.tags.length > 0 || snippet.usageCount > 0) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "6px 16px",
            borderTop: "1px solid var(--color-border-subtle)",
          }}
        >
          <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
            {snippet.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                style={{
                  fontSize: "10px",
                  color: "var(--color-text-tertiary)",
                  background: "var(--color-bg-overlay)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-full)",
                  padding: "1px 5px",
                }}
              >
                {tag}
              </span>
            ))}
          </div>
          {snippet.usageCount > 0 && (
            <span
              style={{
                fontSize: "10px",
                color: "var(--color-text-tertiary)",
              }}
            >
              Used {snippet.usageCount}×
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Snippet Detail Panel
// ---------------------------------------------------------------------------

interface SnippetDetailProps {
  snippet: Snippet;
  onClose: () => void;
  onSave: (updated: Snippet) => void;
  onCopy: () => void;
}

function SnippetDetail({
  snippet,
  onClose,
  onSave,
  onCopy,
}: SnippetDetailProps) {
  const [title, setTitle] = useState(snippet.title);
  const [description, setDescription] = useState(snippet.description ?? "");
  const [content, setContent] = useState(snippet.content);
  const [language, setLanguage] = useState(snippet.language);
  const [tags, setTags] = useState(snippet.tags.join(", "));
  const [copied, setCopied] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const langColor = getLangColor(language);

  const markDirty = () => setIsDirty(true);

  const handleSave = () => {
    const updated: Snippet = {
      ...snippet,
      title,
      description: description || undefined,
      content,
      language,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      updatedAt: Date.now(),
    };
    onSave(updated);
    setIsDirty(false);
  };

  const handleCopy = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        borderLeft: "1px solid var(--color-border)",
      }}
    >
      {/* Detail header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 16px",
          borderBottom: "1px solid var(--color-border)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Code2 size={15} style={{ color: "var(--color-text-tertiary)" }} />
          <span
            style={{
              fontSize: "var(--text-sm)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text)",
            }}
          >
            Edit Snippet
          </span>
          {isDirty && (
            <span
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-warning)",
              }}
            >
              Unsaved
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleCopy}
            style={{
              gap: "4px",
              color: copied ? "var(--color-success)" : undefined,
            }}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? "Copied!" : "Copy"}
          </button>
          {isDirty && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSave}
            >
              Save
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={onClose}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Detail form */}
      <div
        style={{
          flex: 1,
          overflow: "auto",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        {/* Title */}
        <div>
          <label
            style={{
              display: "block",
              fontSize: "var(--text-xs)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text-tertiary)",
              textTransform: "uppercase",
              letterSpacing: "var(--tracking-wider)",
              marginBottom: "4px",
            }}
          >
            Title
          </label>
          <input
            className="input"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              markDirty();
            }}
            placeholder="Snippet title"
          />
        </div>

        {/* Description */}
        <div>
          <label
            style={{
              display: "block",
              fontSize: "var(--text-xs)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text-tertiary)",
              textTransform: "uppercase",
              letterSpacing: "var(--tracking-wider)",
              marginBottom: "4px",
            }}
          >
            Description
          </label>
          <input
            className="input"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              markDirty();
            }}
            placeholder="Optional description"
          />
        </div>

        {/* Language */}
        <div>
          <label
            style={{
              display: "block",
              fontSize: "var(--text-xs)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text-tertiary)",
              textTransform: "uppercase",
              letterSpacing: "var(--tracking-wider)",
              marginBottom: "4px",
            }}
          >
            Language
          </label>
          <select
            className="input"
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              markDirty();
            }}
            style={{ cursor: "pointer" }}
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        {/* Tags */}
        <div>
          <label
            style={{
              display: "block",
              fontSize: "var(--text-xs)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text-tertiary)",
              textTransform: "uppercase",
              letterSpacing: "var(--tracking-wider)",
              marginBottom: "4px",
            }}
          >
            Tags (comma-separated)
          </label>
          <input
            className="input"
            value={tags}
            onChange={(e) => {
              setTags(e.target.value);
              markDirty();
            }}
            placeholder="auth, jwt, go"
          />
        </div>

        {/* Code */}
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "4px",
            }}
          >
            <label
              style={{
                fontSize: "var(--text-xs)",
                fontWeight: "var(--font-semibold)",
                color: "var(--color-text-tertiary)",
                textTransform: "uppercase",
                letterSpacing: "var(--tracking-wider)",
              }}
            >
              Code
            </label>
            <span
              style={{
                fontSize: "10px",
                color: langColor,
                background: `${langColor}18`,
                borderRadius: "var(--radius-sm)",
                padding: "1px 5px",
                fontFamily: "var(--font-mono)",
              }}
            >
              {language}
            </span>
          </div>
          <textarea
            className="selectable"
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              markDirty();
            }}
            spellCheck={false}
            style={{
              width: "100%",
              minHeight: "300px",
              background: "var(--color-bg-overlay)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              padding: "12px",
              color: "var(--color-text)",
              fontFamily: "var(--font-mono)",
              fontSize: "var(--text-sm)",
              lineHeight: "var(--leading-relaxed)",
              outline: "none",
              resize: "vertical",
              tabSize: 2,
            }}
            onKeyDown={(e) => {
              // Tab inserts spaces
              if (e.key === "Tab") {
                e.preventDefault();
                const start = e.currentTarget.selectionStart;
                const end = e.currentTarget.selectionEnd;
                const newContent =
                  content.substring(0, start) + "  " + content.substring(end);
                setContent(newContent);
                markDirty();
                requestAnimationFrame(() => {
                  e.currentTarget.selectionStart = start + 2;
                  e.currentTarget.selectionEnd = start + 2;
                });
              }
              // ⌘S save
              if ((e.metaKey || e.ctrlKey) && e.key === "s") {
                e.preventDefault();
                handleSave();
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// New Snippet Modal
// ---------------------------------------------------------------------------

function NewSnippetModal({
  workspaceId,
  onSave,
  onClose,
}: {
  workspaceId: string;
  onSave: (snippet: Snippet) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("typescript");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const titleRef = useRef<HTMLInputElement>(null);

  const handleSubmit = () => {
    if (!title.trim() || !content.trim()) return;

    const snippet: Snippet = {
      id: ulid(),
      workspaceId,
      title: title.trim(),
      description: description.trim() || undefined,
      content: content.trim(),
      language,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      isFavorite: false,
      usageCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deletedAt: null,
    };

    onSave(snippet);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal animate-scale-in"
        style={{ maxWidth: "600px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">New Snippet</h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
          >
            <X size={15} />
          </button>
        </div>

        <div
          className="modal-body"
          style={{ display: "flex", flexDirection: "column", gap: "14px" }}
        >
          <div>
            <label
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-tertiary)",
                display: "block",
                marginBottom: "4px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Title *
            </label>
            <input
              ref={titleRef}
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. JWT parse helper"
              autoFocus
            />
          </div>

          <div>
            <label
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-tertiary)",
                display: "block",
                marginBottom: "4px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Language
            </label>
            <select
              className="input"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-tertiary)",
                display: "block",
                marginBottom: "4px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Description
            </label>
            <input
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this snippet do?"
            />
          </div>

          <div>
            <label
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-tertiary)",
                display: "block",
                marginBottom: "4px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Code *
            </label>
            <textarea
              className="selectable"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste your code here…"
              rows={8}
              spellCheck={false}
              style={{
                width: "100%",
                background: "var(--color-bg-overlay)",
                border: "1px solid var(--color-border)",
                borderRadius: "var(--radius-md)",
                padding: "10px 12px",
                color: "var(--color-text)",
                fontFamily: "var(--font-mono)",
                fontSize: "var(--text-sm)",
                lineHeight: "1.6",
                outline: "none",
                resize: "vertical",
              }}
              onKeyDown={(e) => {
                if (e.key === "Tab") {
                  e.preventDefault();
                  const start = e.currentTarget.selectionStart;
                  const end = e.currentTarget.selectionEnd;
                  const newContent =
                    content.substring(0, start) + "  " + content.substring(end);
                  setContent(newContent);
                  requestAnimationFrame(() => {
                    e.currentTarget.selectionStart = start + 2;
                    e.currentTarget.selectionEnd = start + 2;
                  });
                }
              }}
            />
          </div>

          <div>
            <label
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-tertiary)",
                display: "block",
                marginBottom: "4px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Tags (comma-separated)
            </label>
            <input
              className="input"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="auth, jwt, go"
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={!title.trim() || !content.trim()}
          >
            Create Snippet
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SnippetsView (main export)
// ---------------------------------------------------------------------------

export function SnippetsView() {
  const snippets = useWorkspaceStore((s) => s.snippets);
  const upsertSnippet = useWorkspaceStore((s) => s.upsertSnippet);

  const addToast = useWorkspaceStore((s) => s.addToast);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const activeSnippetId = useWorkspaceStore((s) => s.activeSnippetId);
  const setActiveSnippet = useWorkspaceStore((s) => s.setActiveSnippet);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(activeSnippetId);

  // Filtered snippets
  const filteredSnippets = useMemo(() => {
    let result = Object.values(snippets).filter((s) => !s.deletedAt);

    if (showFavoritesOnly) {
      result = result.filter((s) => s.isFavorite);
    }

    if (selectedLanguage) {
      result = result.filter((s) => s.language === selectedLanguage);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q) ||
          s.language.toLowerCase().includes(q) ||
          s.tags.some((t) => t.toLowerCase().includes(q)) ||
          s.content.toLowerCase().includes(q),
      );
    }

    return result.sort((a, b) => {
      // Favorites first, then by usage count, then by update time
      if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
      if (b.usageCount !== a.usageCount) return b.usageCount - a.usageCount;
      return b.updatedAt - a.updatedAt;
    });
  }, [snippets, searchQuery, selectedLanguage, showFavoritesOnly]);

  // Available languages
  const availableLanguages = useMemo(() => {
    const langs = new Set<string>();
    Object.values(snippets)
      .filter((s) => !s.deletedAt)
      .forEach((s) => langs.add(s.language));
    return Array.from(langs).sort();
  }, [snippets]);

  const selectedSnippet = selectedId ? snippets[selectedId] : null;

  const handleCopy = useCallback(
    async (snippet: Snippet) => {
      try {
        await navigator.clipboard.writeText(snippet.content);
        addToast({
          type: "success",
          title: "Copied!",
          description: snippet.title,
        });

        // Increment usage count
        const updated: Snippet = {
          ...snippet,
          usageCount: snippet.usageCount + 1,
          updatedAt: Date.now(),
        };
        upsertSnippet(updated);
        await snippetDb.save(updated);
      } catch {
        addToast({ type: "error", title: "Copy failed" });
      }
    },
    [addToast, upsertSnippet],
  );

  const handleFavorite = useCallback(
    async (snippet: Snippet) => {
      const updated: Snippet = {
        ...snippet,
        isFavorite: !snippet.isFavorite,
        updatedAt: Date.now(),
      };
      upsertSnippet(updated);
      try {
        await snippetDb.save(updated);
      } catch {
        addToast({ type: "error", title: "Failed to update" });
      }
    },
    [upsertSnippet, addToast],
  );

  const handleDelete = useCallback(
    async (snippet: Snippet) => {
      if (!window.confirm(`Delete "${snippet.title}"?`)) return;

      const updated: Snippet = {
        ...snippet,
        deletedAt: Date.now(),
      };
      upsertSnippet(updated);

      if (selectedId === snippet.id) {
        setSelectedId(null);
        setActiveSnippet(null);
      }

      try {
        await snippetDb.softDelete(snippet.id, Date.now());
        addToast({ type: "success", title: "Snippet deleted" });
      } catch {
        addToast({ type: "error", title: "Failed to delete" });
      }
    },
    [upsertSnippet, selectedId, setActiveSnippet, addToast],
  );

  const handleSaveEdit = useCallback(
    async (updated: Snippet) => {
      upsertSnippet(updated);
      try {
        await snippetDb.save(updated);
        addToast({ type: "success", title: "Saved" });
      } catch {
        addToast({ type: "error", title: "Failed to save" });
      }
    },
    [upsertSnippet, addToast],
  );

  const handleCreateSnippet = useCallback(
    async (snippet: Snippet) => {
      upsertSnippet(snippet);
      setSelectedId(snippet.id);
      setActiveSnippet(snippet.id);
      setShowNewModal(false);

      try {
        await snippetDb.save(snippet);
        addToast({ type: "success", title: `Created "${snippet.title}"` });
      } catch {
        addToast({ type: "error", title: "Failed to create snippet" });
      }
    },
    [upsertSnippet, setActiveSnippet, addToast],
  );

  return (
    <div style={{ display: "flex", height: "100%", overflow: "hidden" }}>
      {/* Left panel: list */}
      <div
        style={{
          width: selectedSnippet ? "360px" : "100%",
          maxWidth: selectedSnippet ? "360px" : undefined,
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
          overflow: "hidden",
          borderRight: selectedSnippet
            ? "1px solid var(--color-border)"
            : "none",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 16px",
            borderBottom: "1px solid var(--color-border)",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <h2
              style={{
                fontSize: "var(--text-lg)",
                fontWeight: "var(--font-semibold)",
                color: "var(--color-text)",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Code2 size={18} style={{ color: "var(--color-accent)" }} />
              Snippets
            </h2>
            <span
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-tertiary)",
                background: "var(--color-bg-overlay)",
                borderRadius: "var(--radius-full)",
                padding: "1px 6px",
              }}
            >
              {filteredSnippets.length}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowNewModal(true)}
            style={{ gap: "4px" }}
          >
            <Plus size={13} />
            New
          </button>
        </div>

        {/* Search */}
        <div
          style={{
            padding: "8px 16px",
            borderBottom: "1px solid var(--color-border-subtle)",
            flexShrink: 0,
          }}
        >
          <div style={{ position: "relative" }}>
            <Search
              size={13}
              style={{
                position: "absolute",
                left: "8px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--color-text-tertiary)",
                pointerEvents: "none",
              }}
            />
            <input
              className="input input-search"
              style={{ height: "28px", paddingLeft: "28px" }}
              placeholder="Search snippets…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Filters */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "6px 16px",
            borderBottom: "1px solid var(--color-border-subtle)",
            flexShrink: 0,
            overflowX: "auto",
          }}
        >
          <button
            type="button"
            className="badge"
            onClick={() => setShowFavoritesOnly((v) => !v)}
            style={{
              cursor: "pointer",
              background: showFavoritesOnly
                ? "var(--color-warning-subtle)"
                : "var(--color-bg-overlay)",
              color: showFavoritesOnly
                ? "var(--color-warning)"
                : "var(--color-text-secondary)",
              border: `1px solid ${
                showFavoritesOnly
                  ? "var(--color-warning)"
                  : "var(--color-border)"
              }`,
              flexShrink: 0,
            }}
          >
            <Star size={10} />
            Favorites
          </button>

          {availableLanguages.map((lang) => (
            <button
              key={lang}
              type="button"
              className="badge"
              onClick={() =>
                setSelectedLanguage((v) => (v === lang ? null : lang))
              }
              style={{
                cursor: "pointer",
                flexShrink: 0,
                background:
                  selectedLanguage === lang
                    ? `${getLangColor(lang)}18`
                    : "var(--color-bg-overlay)",
                color:
                  selectedLanguage === lang
                    ? getLangColor(lang)
                    : "var(--color-text-secondary)",
                border: `1px solid ${
                  selectedLanguage === lang
                    ? getLangColor(lang)
                    : "var(--color-border)"
                }`,
              }}
            >
              {lang}
            </button>
          ))}
        </div>

        {/* Snippets grid/list */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "12px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {filteredSnippets.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: "32px", marginBottom: "12px" }}>🔧</div>
              <h3 className="empty-state-title">No snippets found</h3>
              <p className="empty-state-description">
                {searchQuery || selectedLanguage || showFavoritesOnly
                  ? "Try adjusting your filters"
                  : "Create your first snippet to get started"}
              </p>
              {!searchQuery && !selectedLanguage && !showFavoritesOnly && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowNewModal(true)}
                  style={{ gap: "6px" }}
                >
                  <Plus size={14} />
                  New Snippet
                </button>
              )}
            </div>
          ) : (
            filteredSnippets.map((snippet) => (
              <div
                key={snippet.id}
                onMouseEnter={(e) => {
                  const el =
                    e.currentTarget.querySelector<HTMLElement>(
                      ".snippet-actions",
                    );
                  if (el) el.style.opacity = "1";
                }}
                onMouseLeave={(e) => {
                  if (selectedId !== snippet.id) {
                    const el =
                      e.currentTarget.querySelector<HTMLElement>(
                        ".snippet-actions",
                      );
                    if (el) el.style.opacity = "0";
                  }
                }}
              >
                <SnippetCard
                  snippet={snippet}
                  isSelected={selectedId === snippet.id}
                  onSelect={() => {
                    setSelectedId(snippet.id);
                    setActiveSnippet(snippet.id);
                  }}
                  onCopy={() => handleCopy(snippet)}
                  onFavorite={() => handleFavorite(snippet)}
                  onDelete={() => handleDelete(snippet)}
                />
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right panel: detail editor */}
      {selectedSnippet && (
        <SnippetDetail
          key={selectedSnippet.id}
          snippet={selectedSnippet}
          onClose={() => {
            setSelectedId(null);
            setActiveSnippet(null);
          }}
          onSave={handleSaveEdit}
          onCopy={() => handleCopy(selectedSnippet)}
        />
      )}

      {/* New snippet modal */}
      {showNewModal && activeWorkspaceId && (
        <NewSnippetModal
          workspaceId={activeWorkspaceId}
          onSave={handleCreateSnippet}
          onClose={() => setShowNewModal(false)}
        />
      )}
    </div>
  );
}
