<template>
  <section id="roadmap" class="section roadmap-section">
    <div class="container">
      <div class="section-header">
        <span class="section-label">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          Roadmap
        </span>
        <h2 class="section-title">Built in the open.<br /><span class="gradient-text">Shipped with intention.</span></h2>
        <p class="section-subtitle">
          No fake roadmaps. No vaporware. Each version ships when it's fast, stable, and genuinely better than the alternative.
        </p>
      </div>

      <div class="roadmap-timeline">
        <div
          v-for="(phase, i) in phases"
          :key="phase.version"
          class="roadmap-phase"
          :class="{
            'phase--current': phase.status === 'current',
            'phase--upcoming': phase.status === 'upcoming',
            'phase--future': phase.status === 'future',
          }"
        >
          <!-- Connector line -->
          <div v-if="i < phases.length - 1" class="phase-connector" />

          <div class="phase-header">
            <div class="phase-badge" :class="'phase-badge--' + phase.status">
              <span v-if="phase.status === 'current'" class="phase-pulse" />
              {{ phase.status === 'current' ? 'In Progress' : phase.status === 'upcoming' ? 'Next' : 'Planned' }}
            </div>
            <div class="phase-version">{{ phase.version }}</div>
            <div class="phase-name">{{ phase.name }}</div>
            <div class="phase-tagline">{{ phase.tagline }}</div>
          </div>

          <div class="phase-items">
            <div
              v-for="item in phase.items"
              :key="item.label"
              class="phase-item"
              :class="{ 'phase-item--done': item.done }"
            >
              <svg v-if="item.done" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/></svg>
              <span>{{ item.label }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Open source CTA -->
      <div class="oss-cta">
        <div class="oss-cta-inner">
          <div class="oss-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.605-3.369-1.342-3.369-1.342-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844a9.59 9.59 0 012.504.337c1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z"/>
            </svg>
          </div>
          <div class="oss-content">
            <h3 class="oss-title">100% open source — MIT License</h3>
            <p class="oss-desc">
              Theo is built in the open. Every commit, every decision, every bug. Star the repo, open issues, send PRs — the roadmap is shaped by the people who use it.
            </p>
          </div>
          <div class="oss-actions">
            <a
              href="https://github.com/caiolandgraf/theo"
              target="_blank"
              rel="noopener"
              class="btn btn-primary"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.605-3.369-1.342-3.369-1.342-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844a9.59 9.59 0 012.504.337c1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z"/>
              </svg>
              Star on GitHub
            </a>
            <a
              href="https://github.com/caiolandgraf/theo/issues"
              target="_blank"
              rel="noopener"
              class="btn btn-secondary"
            >
              Open an Issue
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const phases = [
  {
    version: 'v1.0',
    name: '"The Core"',
    tagline: 'Local-first, keyboard-native, macOS — fast, stable, and genuinely better for the core workflow.',
    status: 'current',
    items: [
      { label: 'Block-based editor, nested pages, wikilinks, backlinks', done: true },
      { label: 'ADR, RFC, Runbook, Meeting page templates', done: true },
      { label: 'Issues — status, priority, labels — list + kanban', done: true },
      { label: 'Keyboard-first issue triage (J/K, single-key ops)', done: true },
      { label: 'Issue ↔ page deep linking', done: true },
      { label: 'Snippet library with syntax highlighting (Shiki)', done: true },
      { label: 'Infinite canvas (Excalidraw)', done: true },
      { label: 'Command palette (⌘K) — full navigation & creation', done: true },
      { label: 'Quick capture (⌘⇧Space)', done: true },
      { label: 'Drag & drop page tree reordering', done: true },
      { label: 'Dark mode + customisable accent colour', done: true },
      { label: 'SQLite local storage + Yjs CRDT (offline-first)', done: true },
      { label: 'macOS app via Tauri — distributed on GitHub Releases', done: true },
    ],
  },
  {
    version: 'v1.5',
    name: '"The Network"',
    tagline: 'Optional cloud sync, team workspaces, and GitHub integration — no SaaS lock-in.',
    status: 'upcoming',
    items: [
      { label: 'E2EE cloud sync (Yjs WebSocket relay — opt-in)', done: false },
      { label: 'Team workspaces via Git repo (.theo/ directory)', done: false },
      { label: 'GitHub / GitLab integration — link issues to PRs & commits', done: false },
      { label: 'Knowledge graph visualisation (zoomable, explorable)', done: false },
      { label: 'Sprints, epics, milestones', done: false },
      { label: 'Windows + Linux builds (Tauri cross-compile)', done: false },
      { label: 'Backlink panel on every page', done: false },
      { label: 'Calendar view for pages with date metadata', done: false },
    ],
  },
  {
    version: 'v2.0',
    name: '"The Platform"',
    tagline: 'Plugin system, real-time collaboration, and AI that respects your privacy.',
    status: 'future',
    items: [
      { label: 'Plugin system — extend the editor, sidebar, and commands', done: false },
      { label: 'Real-time collaboration (Yjs awareness protocol)', done: false },
      { label: 'Public REST + WebSocket API', done: false },
      { label: 'AI assistant — local model via Ollama (no data leaves machine)', done: false },
      { label: 'Live, executable code blocks in pages', done: false },
      { label: 'Mobile companion app (read-only → then full edit)', done: false },
    ],
  },
  {
    version: 'v3.0',
    name: '"Intelligence"',
    tagline: 'Semantic search, proactive knowledge connections, and documentation that writes itself.',
    status: 'future',
    items: [
      { label: 'Semantic search over all entities (local embeddings)', done: false },
      { label: 'Proactive knowledge connections — surfaces related pages automatically', done: false },
      { label: 'Automated documentation from code activity', done: false },
      { label: 'Natural language issue creation and triage', done: false },
    ],
  },
]
</script>

<style scoped>
.roadmap-section {
  border-top: 1px solid var(--border-subtle);
}

.section-header {
  text-align: center;
  margin-bottom: 72px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.section-subtitle {
  margin: 0 auto;
}

/* ── Timeline ── */
.roadmap-timeline {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin-bottom: 72px;
  position: relative;
}

.roadmap-phase {
  display: grid;
  grid-template-columns: 260px 1fr;
  gap: 40px;
  padding: 36px 0;
  border-bottom: 1px solid var(--border-subtle);
  position: relative;
  align-items: start;
  transition: background 150ms;
}

.roadmap-phase:last-child {
  border-bottom: none;
}

.roadmap-phase:hover {
  background: transparent;
}

.phase-connector {
  display: none;
}

/* ── Phase header (left column) ── */
.phase-header {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-right: 24px;
  border-right: 1px solid var(--border-subtle);
  min-height: 100%;
}

.phase-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 3px 10px;
  border-radius: 99px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  width: fit-content;
  margin-bottom: 4px;
}

.phase-badge--current {
  background: rgba(245, 158, 11, 0.15);
  color: var(--accent);
  border: 1px solid rgba(245, 158, 11, 0.3);
}

.phase-badge--upcoming {
  background: rgba(99, 102, 241, 0.12);
  color: #818cf8;
  border: 1px solid rgba(99, 102, 241, 0.25);
}

.phase-badge--future {
  background: var(--bg-overlay);
  color: var(--text-tertiary);
  border: 1px solid var(--border);
}

.phase-pulse {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); }
  50%       { opacity: 0.8; box-shadow: 0 0 0 5px rgba(245, 158, 11, 0); }
}

.phase-version {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.03em;
  font-family: var(--font-mono);
  line-height: 1;
}

.phase--current  .phase-version { color: var(--text); }
.phase--upcoming .phase-version { color: var(--text-secondary); }
.phase--future   .phase-version { color: var(--text-tertiary); }

.phase-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  font-style: italic;
}

.phase-tagline {
  font-size: 12px;
  color: var(--text-tertiary);
  line-height: 1.6;
  margin-top: 4px;
}

/* ── Phase items (right column) ── */
.phase-items {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px 24px;
  align-content: start;
}

.phase-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 13px;
  color: var(--text-tertiary);
  line-height: 1.5;
  transition: color 150ms;
}

.phase-item--done {
  color: var(--text-secondary);
}

.phase-item--done svg {
  color: var(--success);
  flex-shrink: 0;
  margin-top: 2px;
}

.phase-item:not(.phase-item--done) svg {
  color: var(--border);
  flex-shrink: 0;
  margin-top: 2px;
}

/* ── OSS CTA ── */
.oss-cta {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: 16px;
  padding: 2px;
  background: linear-gradient(135deg, var(--bg-elevated) 0%, rgba(245,158,11,0.04) 100%);
}

.oss-cta-inner {
  display: flex;
  align-items: center;
  gap: 28px;
  padding: 32px 36px;
  background: var(--bg-elevated);
  border-radius: 14px;
  border: 1px solid rgba(245,158,11,0.1);
}

.oss-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: var(--bg-overlay);
  border: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.oss-content {
  flex: 1;
  min-width: 0;
}

.oss-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text);
  letter-spacing: -0.01em;
  margin-bottom: 6px;
}

.oss-desc {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.65;
  max-width: 520px;
}

.oss-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

@media (max-width: 900px) {
  .roadmap-phase {
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .phase-header {
    border-right: none;
    border-bottom: 1px solid var(--border-subtle);
    padding-right: 0;
    padding-bottom: 20px;
  }

  .oss-cta-inner {
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
    padding: 24px;
  }

  .oss-actions {
    width: 100%;
  }

  .oss-actions .btn {
    flex: 1;
    justify-content: center;
  }
}

@media (max-width: 640px) {
  .phase-items {
    grid-template-columns: 1fr;
  }
}
</style>
