<script lang="ts">
interface CodePart {
  text: string
  type?: string
}

interface CodeLine {
  parts: CodePart[]
  indent?: number
  prompt?: string
}

interface Differentiator {
  title: string
  desc: string
  quote: string
  code: CodeLine[]
}
</script>

<template>
  <section id="differentiators" class="section diff-section">
    <div class="container">
      <div class="section-header">
        <span class="section-label">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
          >
            <polygon
              points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
            />
          </svg>
          Why Theo
        </span>
        <h2 class="section-title">
          Five decisions that make you<br /><span class="gradient-text"
            >delete five other apps.</span
          >
        </h2>
        <p class="section-subtitle">
          These aren't features — they're architectural commitments that change
          how you relate to your tools.
        </p>
      </div>

      <div class="diff-list">
        <div
          v-for="(diff, i) in differentiators"
          :key="diff.title"
          class="diff-item"
          :class="{ 'diff-item--reverse': i % 2 !== 0 }"
        >
          <div class="diff-content">
            <div class="diff-number">0{{ i + 1 }}</div>
            <h3 class="diff-title">{{ diff.title }}</h3>
            <p class="diff-desc">{{ diff.desc }}</p>
            <div v-if="diff.quote" class="diff-quote">
              <span class="diff-quote-mark">"</span>
              {{ diff.quote }}
            </div>
          </div>

          <div class="diff-visual">
            <div class="diff-card">
              <div class="diff-card-header">
                <span class="diff-card-dot" v-for="n in 3" :key="n" />
              </div>
              <div class="diff-card-body">
                <template v-if="diff.code">
                  <div
                    v-for="line in diff.code"
                    :key="line.parts.map(p => p.text).join('')"
                    class="code-line"
                    :style="{ paddingLeft: (line.indent ?? 0) * 16 + 'px' }"
                  >
                    <span v-if="line.prompt" class="cl-prompt">{{
                      line.prompt
                    }}</span>
                    <span
                      v-for="part in line.parts"
                      :key="part.text"
                      :class="'cl-' + (part.type || 'default')"
                      >{{ part.text }}</span
                    >
                  </div>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Replace table -->
      <div class="replace-section">
        <div class="replace-label">
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
            <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
          </svg>
          Apps you can uninstall after installing Theo
        </div>
        <div class="replace-grid">
          <div v-for="item in replaces" :key="item.app" class="replace-item">
            <span class="replace-app">{{ item.app }}</span>
            <svg
              class="replace-arrow"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
            <span class="replace-reason">{{ item.reason }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const differentiators: Differentiator[] = [
  {
    title: 'Your data is your files',
    desc: 'Every page exists as both a SQLite row AND a .md file in ~/Theo/workspace/. The database is a derived index — delete it and it rebuilds from your files. Your notes are readable in any editor, forever.',
    quote: 'grep, git, and vim work on your entire knowledge base right now.',
    code: [
      {
        parts: [
          { text: '~/Theo/workspace/', type: 'dim' },
          { text: 'jwt-refresh-strategy.md', type: 'accent' }
        ]
      },
      {
        parts: [
          { text: '~/Theo/workspace/', type: 'dim' },
          { text: 'PRJ-042-fix-token-expiry.md', type: 'accent' }
        ]
      },
      { parts: [{ text: '' }] },
      {
        prompt: '$',
        parts: [
          { text: ' grep -r ', type: 'cmd' },
          { text: '"refresh_token"', type: 'str' },
          { text: ' ~/Theo/', type: 'default' }
        ]
      },
      {
        parts: [
          { text: 'jwt-refresh-strategy.md', type: 'accent' },
          { text: ':12: const refresh_token = ...', type: 'dim' }
        ]
      },
      {
        parts: [
          { text: 'PRJ-042-fix-token-expiry.md', type: 'accent' },
          { text: ':3: ## refresh_token expiry', type: 'dim' }
        ]
      },
      { parts: [{ text: '' }] },
      {
        prompt: '$',
        parts: [
          { text: ' git add ', type: 'cmd' },
          { text: '~/Theo/', type: 'default' },
          { text: ' && git commit', type: 'cmd' }
        ]
      },
      {
        parts: [
          { text: '✓ ', type: 'success' },
          {
            text: '3 files changed — notes versioned with your code',
            type: 'dim'
          }
        ]
      }
    ]
  },
  {
    title: 'The terminal is a first-class citizen',
    desc: 'The theo CLI shares the same local SQLite database as the GUI via a Unix socket. Engineers who live in tmux can use Theo entirely from the terminal — create notes, triage issues, and search across everything without ever opening the GUI.',
    quote:
      'If it matters to a developer, it has a keyboard shortcut and a CLI command.',
    code: [
      {
        prompt: '~',
        parts: [
          { text: ' theo note new ', type: 'cmd' },
          { text: '"JWT Strategy"', type: 'str' },
          { text: ' --template rfc', type: 'flag' }
        ]
      },
      {
        parts: [
          { text: '✓ ', type: 'success' },
          { text: 'RFC created — opening in $EDITOR', type: 'dim' }
        ]
      },
      { parts: [{ text: '' }] },
      {
        prompt: '~',
        parts: [
          { text: ' theo issue new ', type: 'cmd' },
          { text: '"Fix token expiry"', type: 'str' }
        ]
      },
      { parts: [{ text: '  --priority high --label auth', type: 'flag' }] },
      {
        parts: [
          { text: '✓ ', type: 'success' },
          { text: 'PRJ-042 created', type: 'dim' }
        ]
      },
      { parts: [{ text: '' }] },
      {
        prompt: '~',
        parts: [
          { text: ' theo search ', type: 'cmd' },
          { text: '"cache invalidation"', type: 'str' }
        ]
      },
      {
        parts: [
          { text: '3 pages · 1 issue · 2 snippets — ', type: 'dim' },
          { text: '48ms', type: 'accent' }
        ]
      },
      { parts: [{ text: '' }] },
      {
        prompt: '~',
        parts: [
          { text: ' theo open ', type: 'cmd' },
          { text: 'PRJ-042', type: 'accent' }
        ]
      },
      {
        parts: [
          { text: '✓ ', type: 'success' },
          { text: 'Focused in GUI', type: 'dim' }
        ]
      }
    ]
  },
  {
    title: 'Issue descriptions are full pages',
    desc: 'An issue description in Theo is a first-class block-editor page — not a text box. Embed architecture diagrams, transclude RFC sections, add code blocks, link related issues directly. The issue IS the design doc.',
    quote: 'No more "see Notion link" comments in your issue tracker.',
    code: [
      {
        parts: [
          { text: '# ', type: 'accent' },
          { text: 'PRJ-042 · Fix token expiry bug', type: 'default' }
        ]
      },
      { parts: [{ text: '' }] },
      {
        parts: [
          { text: '## ', type: 'accent' },
          { text: 'Problem', type: 'default' }
        ]
      },
      {
        parts: [
          {
            text: 'Access tokens are not being invalidated after...',
            type: 'dim'
          }
        ]
      },
      { parts: [{ text: '' }] },
      {
        parts: [
          { text: '![[jwt-refresh-strategy]]', type: 'str' },
          { text: '  ← transcluded RFC', type: 'dim' }
        ]
      },
      { parts: [{ text: '' }] },
      {
        parts: [
          { text: '```', type: 'accent' },
          { text: 'ts live', type: 'flag' }
        ]
      },
      {
        parts: [
          { text: 'const res = await fetch(', type: 'default' },
          { text: '"/api/v1/auth/refresh"', type: 'str' },
          { text: ')', type: 'default' }
        ],
        indent: 1
      },
      { parts: [{ text: 'return res.json()', type: 'default' }], indent: 1 },
      {
        parts: [
          { text: '```', type: 'accent' },
          { text: '  ← executable block', type: 'dim' }
        ]
      },
      { parts: [{ text: '' }] },
      {
        parts: [
          { text: '## ', type: 'accent' },
          { text: 'Related: ', type: 'default' },
          { text: '[[PRJ-039]] [[auth-architecture]]', type: 'str' }
        ]
      }
    ]
  },
  {
    title: 'Live, executable code blocks',
    desc: 'Any code block in a documentation page can be marked live. A Run button appears. Output renders as a block below it. API docs become executable. Runbooks become self-verifying. Documentation becomes alive.',
    quote: 'The best runbook is one that runs itself.',
    code: [
      {
        parts: [
          { text: '# ', type: 'accent' },
          { text: 'Auth Service Runbook', type: 'default' }
        ]
      },
      { parts: [{ text: '' }] },
      {
        parts: [
          { text: '## ', type: 'accent' },
          { text: 'Health Check', type: 'default' }
        ]
      },
      { parts: [{ text: '' }] },
      {
        parts: [
          { text: '```', type: 'accent' },
          { text: 'js live', type: 'flag' }
        ]
      },
      {
        parts: [
          { text: 'const health = await fetch(', type: 'default' },
          { text: '"/api/v1/health"', type: 'str' },
          { text: ')', type: 'default' }
        ],
        indent: 1
      },
      { parts: [{ text: '  .then(r => r.json())', type: 'dim' }] },
      { parts: [{ text: 'return health', type: 'default' }], indent: 1 },
      { parts: [{ text: '```', type: 'accent' }] },
      { parts: [{ text: '' }] },
      {
        parts: [
          { text: '▶ ', type: 'accent' },
          { text: 'Run  ', type: 'cmd' },
          { text: '→ ', type: 'dim' },
          { text: '{ status: "ok", uptime: 99.98 }', type: 'success' }
        ]
      }
    ]
  },
  {
    title: 'Zero-config team mode via Git',
    desc: 'Point Theo at any Git repository and it stores issues as YAML, docs as Markdown, and snippets as code files — all inside a .theo/ directory. Team sync is git push. PRs include doc changes alongside code changes.',
    quote: 'No SaaS subscription required for a team of any size.',
    code: [
      { parts: [{ text: 'your-repo/', type: 'accent' }] },
      { parts: [{ text: '.theo/', type: 'accent' }], indent: 1 },
      { parts: [{ text: 'issues/', type: 'dim' }], indent: 2 },
      {
        parts: [{ text: 'PRJ-042-fix-token-expiry.yaml', type: 'str' }],
        indent: 3
      },
      { parts: [{ text: 'docs/', type: 'dim' }], indent: 2 },
      { parts: [{ text: 'jwt-refresh-strategy.md', type: 'str' }], indent: 3 },
      { parts: [{ text: 'auth-architecture.md', type: 'str' }], indent: 3 },
      { parts: [{ text: 'snippets/', type: 'dim' }], indent: 2 },
      { parts: [{ text: 'refresh-token.ts', type: 'str' }], indent: 3 },
      { parts: [{ text: '' }] },
      { prompt: '$', parts: [{ text: ' git push origin main', type: 'cmd' }] },
      {
        parts: [
          { text: '✓ ', type: 'success' },
          { text: 'Team synced — no SaaS needed', type: 'dim' }
        ]
      }
    ]
  }
]

const replaces = [
  { app: 'Notion', reason: 'Notes, ADRs, RFCs, Runbooks' },
  { app: 'Linear', reason: 'Issue tracking & project management' },
  { app: 'Obsidian', reason: 'Knowledge base & wikilinks' },
  { app: 'Excalidraw', reason: 'Architecture diagrams & canvas' },
  { app: 'GitHub Gist', reason: 'Snippet library' }
]
</script>

<style scoped>
.diff-section {
  border-top: 1px solid var(--border-subtle);
}

.section-header {
  text-align: center;
  margin-bottom: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.section-subtitle {
  margin: 0 auto;
}

/* ── Diff list ── */
.diff-list {
  display: flex;
  flex-direction: column;
  gap: 80px;
  margin-bottom: 80px;
}

.diff-item {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 64px;
  align-items: center;
}

.diff-item--reverse {
  direction: rtl;
}

.diff-item--reverse > * {
  direction: ltr;
}

/* ── Content ── */
.diff-content {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.diff-number {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--accent);
  font-family: var(--font-mono);
  margin-bottom: 14px;
  opacity: 0.8;
}

.diff-title {
  font-size: clamp(20px, 2.5vw, 26px);
  font-weight: 700;
  color: var(--text);
  letter-spacing: -0.02em;
  line-height: 1.25;
  margin-bottom: 16px;
}

.diff-desc {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.75;
  margin-bottom: 20px;
}

.diff-quote {
  position: relative;
  padding: 14px 16px 14px 20px;
  background: var(--accent-muted);
  border-left: 2px solid var(--accent);
  border-radius: 0 6px 6px 0;
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.6;
  font-style: italic;
}

.diff-quote-mark {
  color: var(--accent);
  font-size: 20px;
  line-height: 1;
  margin-right: 2px;
  font-style: normal;
}

/* ── Visual / code card ── */
.diff-visual {
  display: flex;
  align-items: center;
  justify-content: center;
}

.diff-card {
  width: 100%;
  max-width: 480px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.03),
    0 24px 48px rgba(0, 0, 0, 0.5);
}

.diff-card-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 11px 16px;
  background: var(--bg-overlay);
  border-bottom: 1px solid var(--border);
}

.diff-card-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--border);
  flex-shrink: 0;
}

.diff-card-dot:nth-child(1) {
  background: #ef4444;
}
.diff-card-dot:nth-child(2) {
  background: #f59e0b;
}
.diff-card-dot:nth-child(3) {
  background: #10b981;
}

.diff-card-body {
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  overflow-x: auto;
}

/* ── Code line tokens ── */
.code-line {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0;
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.7;
  min-height: 1.7em;
}

.cl-prompt {
  color: var(--accent);
  font-weight: 600;
  margin-right: 4px;
}
.cl-cmd {
  color: var(--text);
}
.cl-str {
  color: #10b981;
}
.cl-flag {
  color: #60a5fa;
}
.cl-accent {
  color: var(--accent);
}
.cl-dim {
  color: var(--text-tertiary);
}
.cl-success {
  color: var(--success);
}
.cl-default {
  color: var(--text-secondary);
}

/* ── Replace table ── */
.replace-section {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 32px 36px;
}

.replace-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 24px;
}

.replace-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
}

.replace-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 16px;
  background: var(--bg-overlay);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  transition:
    border-color 150ms,
    background 150ms;
}

.replace-item:hover {
  border-color: var(--border);
  background: var(--bg);
}

.replace-app {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  text-decoration: line-through;
  text-decoration-color: rgba(245, 158, 11, 0.5);
}

.replace-arrow {
  color: var(--accent);
}

.replace-reason {
  font-size: 11px;
  color: var(--text-tertiary);
  line-height: 1.4;
}

@media (max-width: 900px) {
  .diff-item {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  .diff-item--reverse {
    direction: ltr;
  }

  .replace-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .diff-list {
    gap: 56px;
  }

  .replace-grid {
    grid-template-columns: 1fr 1fr;
  }

  .replace-section {
    padding: 24px 20px;
  }
}
</style>
