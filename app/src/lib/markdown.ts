// =============================================================================
// Theo — Markdown Utilities
// Detect and convert Markdown content to HTML for TipTap editor
// =============================================================================

import { marked } from "marked";

// ---------------------------------------------------------------------------
// Configure marked
// ---------------------------------------------------------------------------

marked.setOptions({
  gfm: true, // GitHub Flavored Markdown (tables, strikethrough, etc.)
  breaks: false,
});

// ---------------------------------------------------------------------------
// Detect if a string is Markdown (vs plain text or HTML)
// ---------------------------------------------------------------------------

const MARKDOWN_PATTERNS = [
  /^#{1,6}\s+.+/m,         // Headings: # H1, ## H2, ...
  /^\s*[-*+]\s+.+/m,       // Unordered lists
  /^\s*\d+\.\s+.+/m,       // Ordered lists
  /^\s*>\s+.+/m,           // Blockquotes
  /```[\s\S]*?```/,         // Fenced code blocks
  /`[^`\n]+`/,              // Inline code
  /\*\*[^*\n]+\*\*/,        // Bold
  /\*[^*\n]+\*/,            // Italic
  /^\|.+\|.+\|/m,           // Tables
  /^\s*---+\s*$/m,          // Horizontal rules
  /\[.+\]\(.+\)/,           // Links
  /!\[.+\]\(.+\)/,          // Images
];

export function isMarkdown(content: string): boolean {
  if (!content || typeof content !== "string") return false;

  // If it already looks like HTML, don't treat it as Markdown
  const trimmed = content.trim();
  if (trimmed.startsWith("<") && trimmed.includes(">")) {
    return false;
  }

  // Strip frontmatter before checking
  const withoutFrontmatter = stripFrontmatter(content);

  return MARKDOWN_PATTERNS.some((pattern) => pattern.test(withoutFrontmatter));
}

// ---------------------------------------------------------------------------
// Strip YAML frontmatter (--- ... ---) from content
// ---------------------------------------------------------------------------

export function stripFrontmatter(content: string): string {
  const frontmatterRegex = /^---\n[\s\S]*?\n---\n?/;
  return content.replace(frontmatterRegex, "").trimStart();
}

// ---------------------------------------------------------------------------
// Convert Markdown string to HTML
// ---------------------------------------------------------------------------

export function markdownToHtml(markdown: string): string {
  if (!markdown) return "";

  // Strip frontmatter first
  const cleaned = stripFrontmatter(markdown);

  try {
    const html = marked.parse(cleaned) as string;
    return html;
  } catch (err) {
    console.warn("[markdown] Failed to parse markdown:", err);
    // Fallback: wrap as paragraph
    return `<p>${cleaned.replace(/\n/g, "<br>")}</p>`;
  }
}

// ---------------------------------------------------------------------------
// Normalize content: if Markdown, convert to HTML; otherwise return as-is
// ---------------------------------------------------------------------------

export function normalizePageContent(content: string): string {
  if (!content) return "";

  const trimmed = content.trim();

  // Already HTML
  if (trimmed.startsWith("<") && trimmed.includes(">")) {
    return content;
  }

  // Markdown or plain text — convert
  return markdownToHtml(content);
}
