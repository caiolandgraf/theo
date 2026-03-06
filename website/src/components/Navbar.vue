<template>
  <header :class="['navbar', { scrolled }]">
    <div class="container navbar-inner">
      <a href="#" class="navbar-logo">
        <span class="logo-icon">⚡</span>
        <span class="logo-name">Theo</span>
      </a>

      <nav class="navbar-links">
        <a href="#features">Features</a>
        <a href="#stack">Stack</a>
        <a href="#differentiators">Why Theo</a>
        <a href="#roadmap">Roadmap</a>
        <a href="https://github.com/caiolandgraf/theo" target="_blank" rel="noopener">Docs</a>
      </nav>

      <div class="navbar-actions">
        <a
          href="https://github.com/caiolandgraf/theo"
          target="_blank"
          rel="noopener"
          class="btn btn-secondary btn-sm"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.605-3.369-1.342-3.369-1.342-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844a9.59 9.59 0 012.504.337c1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z"/>
          </svg>
          GitHub
        </a>
        <a
          href="https://github.com/caiolandgraf/theo/releases/latest"
          target="_blank"
          rel="noopener"
          class="btn btn-primary btn-sm"
        >
          Download
        </a>
      </div>

      <button class="mobile-menu-btn" @click="mobileOpen = !mobileOpen" aria-label="Menu">
        <span />
        <span />
        <span />
      </button>
    </div>

    <div :class="['mobile-menu', { open: mobileOpen }]">
      <a href="#features" @click="mobileOpen = false">Features</a>
      <a href="#stack" @click="mobileOpen = false">Stack</a>
      <a href="#differentiators" @click="mobileOpen = false">Why Theo</a>
      <a href="#roadmap" @click="mobileOpen = false">Roadmap</a>
      <a href="https://github.com/caiolandgraf/theo" target="_blank" rel="noopener">GitHub</a>
      <a
        href="https://github.com/caiolandgraf/theo/releases/latest"
        target="_blank"
        rel="noopener"
        class="btn btn-primary"
        style="margin-top: 8px; justify-content: center;"
      >
        Download for macOS
      </a>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const scrolled = ref(false)
const mobileOpen = ref(false)

function onScroll() {
  scrolled.value = window.scrollY > 20
}

onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<style scoped>
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  transition: background 200ms ease, border-color 200ms ease, backdrop-filter 200ms ease;
  border-bottom: 1px solid transparent;
}

.navbar.scrolled {
  background: rgba(13, 13, 13, 0.85);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom-color: var(--border-subtle);
}

.navbar-inner {
  display: flex;
  align-items: center;
  height: 60px;
  gap: 32px;
}

.navbar-logo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 16px;
  color: var(--text);
  text-decoration: none;
  flex-shrink: 0;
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
}

.navbar-links {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
}

.navbar-links a {
  font-size: 13px;
  color: var(--text-secondary);
  text-decoration: none;
  padding: 6px 10px;
  border-radius: 6px;
  transition: color 120ms, background 120ms;
}

.navbar-links a:hover {
  color: var(--text);
  background: var(--bg-elevated);
}

.navbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.btn-sm {
  padding: 6px 14px;
  font-size: 13px;
  border-radius: 6px;
}

.mobile-menu-btn {
  display: none;
  flex-direction: column;
  gap: 5px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  margin-left: auto;
}

.mobile-menu-btn span {
  display: block;
  width: 20px;
  height: 1.5px;
  background: var(--text-secondary);
  border-radius: 2px;
  transition: background 120ms;
}

.mobile-menu-btn:hover span {
  background: var(--text);
}

.mobile-menu {
  display: none;
  flex-direction: column;
  gap: 2px;
  padding: 12px 16px 16px;
  background: rgba(13, 13, 13, 0.95);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--border-subtle);
}

.mobile-menu a {
  font-size: 14px;
  color: var(--text-secondary);
  padding: 10px 12px;
  border-radius: 6px;
  transition: color 120ms, background 120ms;
}

.mobile-menu a:hover {
  color: var(--text);
  background: var(--bg-elevated);
}

@media (max-width: 768px) {
  .navbar-links,
  .navbar-actions {
    display: none;
  }

  .mobile-menu-btn {
    display: flex;
  }

  .mobile-menu.open {
    display: flex;
  }
}
</style>
