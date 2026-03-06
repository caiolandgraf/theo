<template>
  <section id="stack" class="section stack-section">
    <div class="container">
      <div class="section-header">
        <span class="section-label">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
          Tech Stack
        </span>
        <h2 class="section-title">Built on the right tools.<br /><span class="gradient-text">No compromises.</span></h2>
        <p class="section-subtitle">
          Every technology choice has a reason. Speed, correctness, and developer experience — in that order.
        </p>
      </div>

      <!-- Architecture diagram -->
      <div class="arch-diagram">
        <div class="arch-layer" v-for="layer in archLayers" :key="layer.label">
          <div class="arch-layer-label">{{ layer.label }}</div>
          <div class="arch-layer-items">
            <div
              v-for="item in layer.items"
              :key="item.name"
              class="arch-chip"
              :style="{ borderColor: item.color + '44', background: item.color + '0D' }"
            >
              <span class="arch-chip-dot" :style="{ background: item.color }" />
              <span class="arch-chip-name">{{ item.name }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Stack table -->
      <div class="stack-table">
        <div class="stack-row stack-header">
          <span>Layer</span>
          <span>Technology</span>
          <span>Why</span>
        </div>
        <div v-for="row in stackRows" :key="row.layer" class="stack-row">
          <span class="stack-layer">{{ row.layer }}</span>
          <span class="stack-tech">
            <span class="tech-badge" :style="{ background: row.color + '1A', color: row.color, borderColor: row.color + '33' }">
              {{ row.tech }}
            </span>
          </span>
          <span class="stack-why">{{ row.why }}</span>
        </div>
      </div>

      <!-- Performance targets -->
      <div class="perf-section">
        <div class="perf-header">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          Performance targets — v1.0 definition of done
        </div>
        <div class="perf-grid">
          <div v-for="p in perfTargets" :key="p.label" class="perf-card">
            <div class="perf-value">{{ p.value }}</div>
            <div class="perf-label">{{ p.label }}</div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const archLayers = [
  {
    label: 'Frontend',
    items: [
      { name: 'React 19', color: '#61dafb' },
      { name: 'TypeScript', color: '#3178c6' },
      { name: 'Zustand', color: '#f59e0b' },
      { name: 'TipTap', color: '#6366f1' },
      { name: 'Excalidraw', color: '#a78bfa' },
    ],
  },
  {
    label: 'Desktop Shell',
    items: [
      { name: 'Tauri 2.0', color: '#f97316' },
      { name: 'Rust Core', color: '#f97316' },
      { name: 'Vite 6 + SWC', color: '#646cff' },
    ],
  },
  {
    label: 'Data Layer',
    items: [
      { name: 'SQLite', color: '#10b981' },
      { name: 'Yjs CRDT', color: '#10b981' },
      { name: 'IndexedDB', color: '#6b7280' },
    ],
  },
]

const stackRows = [
  { layer: 'Desktop shell',  tech: 'Tauri 2.0',          color: '#f97316', why: '~10MB bundle, ~50MB idle RAM, native OS integration, Rust security model' },
  { layer: 'Frontend',       tech: 'React 19',            color: '#61dafb', why: 'Concurrent features, best-in-class ecosystem for rich interactive UI' },
  { layer: 'Build',          tech: 'Vite 6 + SWC',        color: '#646cff', why: 'Sub-second HMR, fastest production builds in the ecosystem' },
  { layer: 'Editor',         tech: 'TipTap v2',           color: '#6366f1', why: 'First-class Yjs integration, fully extensible block schema via ProseMirror' },
  { layer: 'Canvas',         tech: 'Excalidraw',          color: '#a78bfa', why: 'Battle-tested infinite canvas with collaboration baked in' },
  { layer: 'State',          tech: 'Zustand + Immer',     color: '#f59e0b', why: 'Minimal API, excellent TypeScript inference, zero boilerplate' },
  { layer: 'CRDT / Sync',    tech: 'Yjs',                 color: '#10b981', why: 'First-class TipTap integration, Rust y-crdt impl, proven at scale' },
  { layer: 'Local DB',       tech: 'SQLite',              color: '#10b981', why: 'FTS5 full-text search, zero-config, single file, works offline forever' },
  { layer: 'Type system',    tech: 'TypeScript 5.7',      color: '#3178c6', why: 'Strict mode end-to-end, eliminates entire classes of runtime errors' },
]

const perfTargets = [
  { value: '< 300ms', label: 'Cold start to interactive (M1 Mac)' },
  { value: '< 50ms',  label: 'Full-text search over 10,000 entities' },
  { value: '< 16ms',  label: 'Block insert / move / delete (1 frame)' },
  { value: '< 75MB',  label: 'Idle RAM usage' },
  { value: '< 12MB',  label: 'App bundle size' },
  { value: '0',       label: 'Telemetry events sent' },
]
</script>

<style scoped>
.stack-section {
  border-top: 1px solid var(--border-subtle);
}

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

/* ── Architecture diagram ── */
.arch-diagram {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 48px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  overflow: hidden;
}

.arch-layer {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 18px 24px;
  border-bottom: 1px solid var(--border-subtle);
  transition: background 150ms;
}

.arch-layer:last-child {
  border-bottom: none;
}

.arch-layer:hover {
  background: var(--bg-overlay);
}

.arch-layer-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-tertiary);
  width: 100px;
  flex-shrink: 0;
}

.arch-layer-items {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.arch-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 12px;
  border-radius: 99px;
  border: 1px solid;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
  transition: color 150ms;
}

.arch-chip:hover {
  color: var(--text);
}

.arch-chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.arch-chip-name {
  font-family: var(--font-mono);
}

/* ── Stack table ── */
.stack-table {
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 48px;
}

.stack-row {
  display: grid;
  grid-template-columns: 140px 180px 1fr;
  gap: 0;
  padding: 14px 24px;
  border-bottom: 1px solid var(--border-subtle);
  align-items: center;
  transition: background 150ms;
}

.stack-row:last-child {
  border-bottom: none;
}

.stack-row:not(.stack-header):hover {
  background: var(--bg-elevated);
}

.stack-header {
  background: var(--bg-overlay);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-tertiary);
}

.stack-layer {
  font-size: 12px;
  color: var(--text-tertiary);
  font-family: var(--font-mono);
}

.tech-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 5px;
  border: 1px solid;
  font-size: 12px;
  font-weight: 600;
  font-family: var(--font-mono);
}

.stack-why {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.5;
}

/* ── Performance targets ── */
.perf-section {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 32px 36px;
}

.perf-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 28px;
}

.perf-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}

.perf-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.perf-value {
  font-size: 26px;
  font-weight: 700;
  font-family: var(--font-mono);
  color: var(--accent);
  letter-spacing: -0.02em;
  line-height: 1;
}

.perf-label {
  font-size: 12px;
  color: var(--text-tertiary);
  line-height: 1.5;
}

@media (max-width: 768px) {
  .arch-layer {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .arch-layer-label {
    width: auto;
  }

  .stack-row {
    grid-template-columns: 1fr;
    gap: 6px;
  }

  .stack-header {
    display: none;
  }

  .stack-layer {
    color: var(--text-tertiary);
    font-size: 11px;
  }

  .perf-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .perf-section {
    padding: 24px 20px;
  }
}

@media (max-width: 480px) {
  .perf-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
