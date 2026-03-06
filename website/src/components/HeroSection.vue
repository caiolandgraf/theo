<template>
  <section class="hero">
    <!-- Background grid -->
    <div class="hero-grid" aria-hidden="true" />
    <!-- Radial glow -->
    <div class="hero-glow" aria-hidden="true" />

    <div class="container hero-inner">
      <div class="hero-badge fade-up">
        <span class="badge">
          <span>⚡</span>
          v0.1.0 — open source, macOS
        </span>
      </div>

      <h1 class="hero-title fade-up-delay-1">
        The workspace that<br />
        <span class="gradient-text">thinks like you do.</span>
      </h1>

      <p class="hero-subtitle fade-up-delay-2">
        Theo is a local-first, keyboard-native developer workspace that unifies
        notes, issues, canvas, and snippets into one blazing-fast desktop app.
        No cloud required. No subscriptions. Just speed.
      </p>

      <div class="hero-actions fade-up-delay-3">
        <a
          href="https://github.com/caiolandgraf/theo/releases/latest"
          target="_blank"
          rel="noopener"
          class="btn btn-primary btn-lg"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Download for macOS
        </a>
        <a
          href="https://github.com/caiolandgraf/theo"
          target="_blank"
          rel="noopener"
          class="btn btn-secondary btn-lg"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.605-3.369-1.342-3.369-1.342-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844a9.59 9.59 0 012.504.337c1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z"/>
          </svg>
          View on GitHub
        </a>
      </div>

      <div class="hero-meta fade-up-delay-4">
        <span class="meta-item">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          100% local — no cloud
        </span>
        <span class="meta-dot" aria-hidden="true">·</span>
        <span class="meta-item">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          &lt; 300ms cold start
        </span>
        <span class="meta-dot" aria-hidden="true">·</span>
        <span class="meta-item">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          MIT License
        </span>
      </div>

      <!-- Terminal preview -->
      <div class="hero-terminal fade-up-delay-4">
        <div class="terminal-bar">
          <span class="terminal-dot" style="background:#ef4444" />
          <span class="terminal-dot" style="background:#f59e0b" />
          <span class="terminal-dot" style="background:#10b981" />
          <span class="terminal-title">theo — workspace</span>
        </div>
        <div class="terminal-body">
          <div class="terminal-line">
            <span class="t-prompt">~</span>
            <span class="t-cmd"> theo note new </span>
            <span class="t-str">"JWT Refresh Strategy"</span>
            <span class="t-flag"> --template rfc</span>
          </div>
          <div class="terminal-line t-out">
            <span class="t-success">✓</span> Created RFC: JWT Refresh Strategy
          </div>
          <div class="terminal-line" style="margin-top:8px">
            <span class="t-prompt">~</span>
            <span class="t-cmd"> theo issue new </span>
            <span class="t-str">"Fix token expiry"</span>
            <span class="t-flag"> --priority high --label auth</span>
          </div>
          <div class="terminal-line t-out">
            <span class="t-success">✓</span> Created PRJ-042 · Fix token expiry
          </div>
          <div class="terminal-line" style="margin-top:8px">
            <span class="t-prompt">~</span>
            <span class="t-cmd"> theo search </span>
            <span class="t-str">"redis cache invalidation"</span>
          </div>
          <div class="terminal-line t-out">
            <span class="t-dim">3 pages · 1 issue · 2 snippets — </span>
            <span class="t-accent">48ms</span>
          </div>
          <div class="terminal-line terminal-cursor">
            <span class="t-prompt">~</span>
            <span class="cursor">▌</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
// no logic needed — pure presentation
</script>

<style scoped>
.hero {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  padding-top: 80px;
  overflow: hidden;
}

/* Dot-grid background */
.hero-grid {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, rgba(255,255,255,0.04) 1px, transparent 1px);
  background-size: 32px 32px;
  pointer-events: none;
}

/* Amber radial glow */
.hero-glow {
  position: absolute;
  top: -200px;
  left: 50%;
  transform: translateX(-50%);
  width: 900px;
  height: 600px;
  background: radial-gradient(ellipse at center, rgba(245,158,11,0.1) 0%, transparent 70%);
  pointer-events: none;
}

.hero-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding-top: 40px;
  padding-bottom: 80px;
  position: relative;
  z-index: 1;
  gap: 0;
}

.hero-badge {
  margin-bottom: 28px;
}

.hero-title {
  font-size: clamp(38px, 6vw, 72px);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.03em;
  color: var(--text);
  margin-bottom: 24px;
  max-width: 800px;
}

.hero-subtitle {
  font-size: clamp(15px, 2vw, 18px);
  color: var(--text-secondary);
  line-height: 1.75;
  max-width: 600px;
  margin-bottom: 40px;
}

.hero-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
  margin-bottom: 32px;
}

.hero-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
  margin-bottom: 64px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-tertiary);
}

.meta-item svg {
  color: var(--success);
  flex-shrink: 0;
}

.meta-dot {
  color: var(--border);
  font-size: 16px;
}

/* Terminal */
.hero-terminal {
  width: 100%;
  max-width: 620px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow:
    0 0 0 1px rgba(255,255,255,0.04),
    0 32px 64px rgba(0,0,0,0.6),
    0 0 40px rgba(245,158,11,0.08);
}

.terminal-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 16px;
  background: var(--bg-overlay);
  border-bottom: 1px solid var(--border);
}

.terminal-dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  flex-shrink: 0;
}

.terminal-title {
  flex: 1;
  text-align: center;
  font-size: 12px;
  color: var(--text-tertiary);
  font-family: var(--font-mono);
  margin-left: -66px; /* optical center past dots */
}

.terminal-body {
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.terminal-line {
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.6;
  text-align: left;
  display: flex;
  align-items: baseline;
  gap: 0;
  flex-wrap: wrap;
}

.t-prompt { color: var(--accent); font-weight: 600; }
.t-cmd    { color: var(--text); }
.t-str    { color: #10b981; }
.t-flag   { color: #60a5fa; }
.t-out    { padding-left: 16px; color: var(--text-secondary); }
.t-success{ color: var(--success); margin-right: 6px; }
.t-dim    { color: var(--text-tertiary); }
.t-accent { color: var(--accent); }

.cursor {
  color: var(--accent);
  animation: blink 1.1s step-start infinite;
  margin-left: 4px;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50%       { opacity: 0; }
}

@media (max-width: 640px) {
  .hero-actions {
    flex-direction: column;
    width: 100%;
  }
  .hero-actions .btn {
    width: 100%;
    justify-content: center;
  }
  .terminal-title {
    display: none;
  }
}
</style>
