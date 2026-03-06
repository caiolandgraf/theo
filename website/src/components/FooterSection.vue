<template>
  <footer class="footer">
    <div class="container footer-inner">
      <div class="footer-top">
        <div class="footer-brand">
          <a href="#" class="footer-logo">
            <span class="logo-icon">⚡</span>
            <span class="logo-name">Theo</span>
          </a>
          <p class="footer-tagline">
            The workspace that thinks like you do.<br />
            Local-first. Keyboard-native. Open source.
          </p>
          <div class="footer-social">
            <a
              href="https://github.com/caiolandgraf/theo"
              target="_blank"
              rel="noopener"
              class="social-link"
              title="GitHub"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.605-3.369-1.342-3.369-1.342-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844a9.59 9.59 0 012.504.337c1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z"/>
              </svg>
            </a>
          </div>
        </div>

        <div class="footer-links-grid">
          <div class="footer-col">
            <h4 class="footer-col-title">Product</h4>
            <ul>
              <li><a href="#features">Features</a></li>
              <li><a href="#differentiators">Why Theo</a></li>
              <li><a href="#stack">Tech Stack</a></li>
              <li><a href="#roadmap">Roadmap</a></li>
              <li>
                <a href="https://github.com/caiolandgraf/theo/releases/latest" target="_blank" rel="noopener">
                  Download
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
                </a>
              </li>
            </ul>
          </div>

          <div class="footer-col">
            <h4 class="footer-col-title">Developers</h4>
            <ul>
              <li>
                <a href="https://github.com/caiolandgraf/theo" target="_blank" rel="noopener">
                  GitHub
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
                </a>
              </li>
              <li>
                <a href="https://github.com/caiolandgraf/theo/issues" target="_blank" rel="noopener">
                  Issues
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
                </a>
              </li>
              <li>
                <a href="https://github.com/caiolandgraf/theo/pulls" target="_blank" rel="noopener">
                  Pull Requests
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
                </a>
              </li>
              <li>
                <a href="https://github.com/caiolandgraf/theo/blob/main/README.md" target="_blank" rel="noopener">
                  Docs
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
                </a>
              </li>
              <li>
                <a href="https://github.com/caiolandgraf/theo/blob/main/LICENSE" target="_blank" rel="noopener">
                  MIT License
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
                </a>
              </li>
            </ul>
          </div>

          <div class="footer-col">
            <h4 class="footer-col-title">Replaces</h4>
            <ul class="replaces-list">
              <li v-for="app in replaces" :key="app">
                <span class="replace-tag">{{ app }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div class="footer-divider" />

      <div class="footer-bottom">
        <span class="footer-copy">
          © {{ year }} Theo — MIT License. Built by
          <a href="https://github.com/caiolandgraf" target="_blank" rel="noopener">caiolandgraf</a>
          and contributors.
        </span>

        <div class="footer-stack-pills">
          <span v-for="pill in stackPills" :key="pill" class="stack-pill">{{ pill }}</span>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
const year = new Date().getFullYear()

const replaces = ['Notion', 'Linear', 'Obsidian', 'Excalidraw', 'GitHub Gist']

const stackPills = ['Tauri 2', 'React 19', 'TypeScript', 'SQLite', 'Yjs', 'Vite 6']
</script>

<style scoped>
.footer {
  border-top: 1px solid var(--border-subtle);
  padding: 64px 0 32px;
  background: var(--bg);
}

.footer-inner {
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* ── Top row ── */
.footer-top {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 64px;
  margin-bottom: 48px;
  align-items: start;
}

/* ── Brand ── */
.footer-brand {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.footer-logo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 16px;
  color: var(--text);
  text-decoration: none;
  width: fit-content;
}

.logo-icon {
  width: 28px;
  height: 28px;
  background: var(--accent);
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
}

.logo-name {
  font-size: 16px;
}

.footer-tagline {
  font-size: 13px;
  color: var(--text-tertiary);
  line-height: 1.7;
}

.footer-social {
  display: flex;
  align-items: center;
  gap: 8px;
}

.social-link {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-tertiary);
  text-decoration: none;
  transition: color 150ms, background 150ms, border-color 150ms;
}

.social-link:hover {
  color: var(--text);
  background: var(--bg-overlay);
  border-color: var(--border);
}

/* ── Links grid ── */
.footer-links-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 40px;
}

.footer-col-title {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-tertiary);
  margin-bottom: 16px;
}

.footer-col ul {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.footer-col a {
  font-size: 13px;
  color: var(--text-secondary);
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: color 150ms;
}

.footer-col a:hover {
  color: var(--text);
}

.footer-col a svg {
  opacity: 0;
  transition: opacity 150ms;
}

.footer-col a:hover svg {
  opacity: 1;
}

/* ── Replaces list ── */
.replaces-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.replace-tag {
  display: inline-flex;
  font-size: 12px;
  color: var(--text-tertiary);
  text-decoration: line-through;
  text-decoration-color: rgba(245, 158, 11, 0.4);
}

/* ── Divider ── */
.footer-divider {
  height: 1px;
  background: var(--border-subtle);
  margin-bottom: 24px;
}

/* ── Bottom row ── */
.footer-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.footer-copy {
  font-size: 12px;
  color: var(--text-tertiary);
  line-height: 1.5;
}

.footer-copy a {
  color: var(--text-secondary);
  text-decoration: none;
  transition: color 150ms;
}

.footer-copy a:hover {
  color: var(--accent);
}

/* ── Stack pills ── */
.footer-stack-pills {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.stack-pill {
  display: inline-flex;
  padding: 3px 9px;
  border-radius: 99px;
  font-size: 11px;
  font-weight: 500;
  font-family: var(--font-mono);
  color: var(--text-tertiary);
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  white-space: nowrap;
}

/* ── Responsive ── */
@media (max-width: 900px) {
  .footer-top {
    grid-template-columns: 1fr;
    gap: 40px;
  }
}

@media (max-width: 640px) {
  .footer-links-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 32px;
  }

  .footer-bottom {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .footer-stack-pills {
    justify-content: flex-start;
  }
}

@media (max-width: 400px) {
  .footer-links-grid {
    grid-template-columns: 1fr;
  }
}
</style>
