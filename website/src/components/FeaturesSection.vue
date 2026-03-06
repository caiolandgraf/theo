<template>
  <section id="features" class="section">
    <div class="container">
      <div class="section-header">
        <span class="section-label">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          Features
        </span>
        <h2 class="section-title">Everything a developer needs.<br /><span class="gradient-text">Nothing they don't.</span></h2>
        <p class="section-subtitle">
          Five deeply integrated modules that replace five separate tools — all local, all fast, all keyboard-first.
        </p>
      </div>

      <div class="features-grid">
        <div v-for="feature in features" :key="feature.title" class="feature-card">
          <div class="feature-icon" :style="{ background: feature.iconBg }">
            <span>{{ feature.emoji }}</span>
          </div>
          <h3 class="feature-title">{{ feature.title }}</h3>
          <p class="feature-desc">{{ feature.desc }}</p>
          <ul class="feature-list">
            <li v-for="item in feature.items" :key="item">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              {{ item }}
            </li>
          </ul>
        </div>
      </div>

      <!-- Keyboard shortcut spotlight -->
      <div class="shortcuts-spotlight">
        <div class="shortcuts-label">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 2l-4 5-4-5"/></svg>
          Keyboard-native — every action within 2 keystrokes
        </div>
        <div class="shortcuts-list">
          <div v-for="sc in shortcuts" :key="sc.label" class="shortcut-item">
            <div class="shortcut-keys">
              <kbd v-for="k in sc.keys" :key="k">{{ k }}</kbd>
            </div>
            <span class="shortcut-label">{{ sc.label }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const features = [
  {
    emoji: '📄',
    iconBg: 'rgba(245,158,11,0.12)',
    title: 'Notes & Knowledge Base',
    desc: 'Block-based editor with Markdown as source of truth. Nested pages, backlinks, and wikilinks that actually work.',
    items: [
      'TipTap block editor — rich text, code, tables',
      'Nested pages with drag & drop tree',
      'Bidirectional [[wikilinks]] & backlinks',
      'ADR, RFC, Runbook templates built-in',
      'Quick capture from anywhere (⌘⇧Space)',
    ],
  },
  {
    emoji: '🎯',
    iconBg: 'rgba(99,102,241,0.12)',
    title: 'Dev Project Management',
    desc: 'Linear-speed issue tracking deeply integrated with your knowledge layer. Issues are full pages, not text boxes.',
    items: [
      'Status, priority, labels, assignees',
      'Kanban board + list view',
      'J/K keyboard triage — no mouse needed',
      'Issue descriptions are block-editor pages',
      'Link issues to ADRs, RFCs, diagrams',
    ],
  },
  {
    emoji: '🎨',
    iconBg: 'rgba(16,185,129,0.12)',
    title: 'Infinite Canvas',
    desc: 'Visual thinking at 60fps. Draw system architecture, embed live notes and issues directly onto the canvas.',
    items: [
      'Shapes, connectors, freehand drawing',
      'Embed live pages & issues as nodes',
      'Export SVG and PNG',
      'Pan & zoom with trackpad gestures',
      'Powered by Excalidraw',
    ],
  },
  {
    emoji: '🔧',
    iconBg: 'rgba(96,165,250,0.12)',
    title: 'Developer Utilities',
    desc: 'Snippet library, API docs, DB schema notes — the dev-specific tools that general note apps never get right.',
    items: [
      'Snippet library with syntax highlighting',
      'Shiki-powered code rendering',
      'Searchable by language and tags',
      'API doc pages with request/response blocks',
      'DB schema and system design templates',
    ],
  },
  {
    emoji: '⚡',
    iconBg: 'rgba(245,158,11,0.12)',
    title: 'Command Palette',
    desc: 'The soul of Theo. ⌘K reaches everything — navigation, creation, search — without leaving the keyboard.',
    items: [
      '⌘K for commands, ⌘P for search',
      'Fuzzy search over all entities',
      'Instant page & issue creation',
      'Recent pages & pinned shortcuts',
      'Context-aware results',
    ],
  },
  {
    emoji: '🔒',
    iconBg: 'rgba(239,68,68,0.10)',
    title: 'Local-First & Private',
    desc: 'Your data lives on your machine. SQLite + Yjs CRDT. No cloud account needed. Works fully offline, forever.',
    items: [
      'SQLite local database — no server',
      'Yjs CRDT for conflict-free offline edits',
      'Data readable as plain .md files',
      '< 75MB idle RAM, < 12MB bundle',
      'Zero telemetry — your notes stay yours',
    ],
  },
]

const shortcuts = [
  { keys: ['⌘', 'K'], label: 'Command palette' },
  { keys: ['⌘', 'P'], label: 'Quick search' },
  { keys: ['⌘', 'N'], label: 'New page' },
  { keys: ['⌘', '⇧', 'N'], label: 'New issue' },
  { keys: ['⌘', '⇧', 'Space'], label: 'Quick capture' },
  { keys: ['⌘', '\\'], label: 'Toggle sidebar' },
  { keys: ['J', '/','K'], label: 'Navigate issues' },
  { keys: ['⌘', '['], label: 'Go back' },
]
</script>

<style scoped>
.section-header {
  text-align: center;
  margin-bottom: 64px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.section-subtitle {
  margin: 0 auto;
}

/* ── Feature grid ── */
.features-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 64px;
}

.feature-card {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  padding: 28px 24px;
  transition: border-color 200ms, transform 200ms, box-shadow 200ms;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.feature-card:hover {
  border-color: var(--border);
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.feature-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  margin-bottom: 16px;
  flex-shrink: 0;
}

.feature-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
  margin-bottom: 8px;
  letter-spacing: -0.01em;
}

.feature-desc {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.65;
  margin-bottom: 20px;
}

.feature-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: auto;
}

.feature-list li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12px;
  color: var(--text-tertiary);
  line-height: 1.5;
}

.feature-list li svg {
  color: var(--success);
  flex-shrink: 0;
  margin-top: 2px;
}

/* ── Shortcuts spotlight ── */
.shortcuts-spotlight {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 32px 36px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.shortcuts-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
}

.shortcuts-list {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.shortcut-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.shortcut-keys {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  background: var(--bg-overlay);
  border: 1px solid var(--border);
  border-radius: 5px;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-secondary);
  box-shadow: 0 1px 0 var(--border);
}

.shortcut-label {
  font-size: 12px;
  color: var(--text-tertiary);
}

@media (max-width: 1000px) {
  .features-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .features-grid {
    grid-template-columns: 1fr;
  }

  .shortcuts-list {
    grid-template-columns: repeat(2, 1fr);
  }

  .shortcuts-spotlight {
    padding: 24px 20px;
  }
}
</style>
