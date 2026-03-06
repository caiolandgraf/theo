# Theo — Developer Workspace OS

<div align="center">

<img src="./app/src-tauri/icons/128x128@2x.png" alt="Theo" width="80" height="80" />

**The workspace that thinks like you do.**

A local-first, keyboard-native developer workspace that unifies notes, documentation,
project management, visual thinking, and dev utilities into one blazing-fast desktop app.

[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b.svg)](./LICENSE)
[![Platform: macOS](https://img.shields.io/badge/Platform-macOS-lightgrey.svg)](https://github.com/caiolandgraf/theo/releases)
[![Built with Tauri](https://img.shields.io/badge/Built%20with-Tauri%202-f97316.svg)](https://tauri.app)
[![React 19](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev)

[**Download**](https://github.com/caiolandgraf/theo/releases/latest) · [**Website**](https://caiolandgraf.github.io/theo/) · [**Docs**](./PRODUCT_CONCEPT.md) · [**Issues**](https://github.com/caiolandgraf/theo/issues)

</div>

---

## What Is Theo?

Theo is the intersection of:

```
Notion × Obsidian × Linear × Excalidraw × Raycast
```

But radically simpler, faster, and built from the ground up with **developers as the only target user**.

No cloud account required. No subscriptions. Your data lives in SQLite on your machine — readable as plain `.md` files, grep-able, git-versioned, and accessible from any editor. Forever.

---

## Screenshots

> _Coming soon — app is in active development._

---

## Features

| Module | What it does |
|--------|-------------|
| 📄 **Notes & Knowledge Base** | Block-based editor (TipTap), nested pages, drag & drop tree, `[[wikilinks]]`, backlinks, ADR / RFC / Runbook templates |
| 🎯 **Issue Tracking** | Linear-speed kanban + list view, status, priority, labels — issue descriptions are full block-editor pages, not text boxes |
| 🎨 **Infinite Canvas** | Excalidraw-powered whiteboard — shapes, connectors, freehand drawing, embed live notes and issues as nodes |
| 🔧 **Snippet Library** | Searchable, tagged code snippets with Shiki syntax highlighting |
| ⚡ **Command Palette** | `⌘K` reaches everything — navigation, creation, search — without leaving the keyboard |
| 📅 **Calendar** | Date-aware page and issue timeline view |
| 🔒 **Local-First** | SQLite + Yjs CRDT, fully offline, zero telemetry, `< 75MB` idle RAM |

---

## Why Theo?

### 1. Your data is your files
Every page exists as both a SQLite row **and** a `.md` file in `~/Theo/workspace/`. The database is a derived index — delete it and it rebuilds. `grep`, `git`, and `vim` work on your entire knowledge base right now.

### 2. The terminal is a first-class citizen
```sh
theo note new "JWT Refresh Strategy" --template rfc
theo issue new "Fix token expiry" --priority high --label auth
theo search "redis cache invalidation"
theo open PRJ-042
```
The `theo` CLI shares the same local SQLite database as the GUI via a Unix socket.

### 3. Issue descriptions are full pages
An issue description in Theo is a first-class block-editor page — not a text box. Embed architecture diagrams, transclude RFC sections, add executable code blocks, link related issues. **The issue IS the design doc.**

### 4. Live, executable code blocks _(v2.0)_
````
```js live
const health = await fetch('/api/v1/health').then(r => r.json())
return health
```
````
A `▶ Run` button appears. Output renders as a block below it. Runbooks become self-verifying.

### 5. Zero-config team mode via Git _(v1.5)_
Point Theo at any Git repo and it stores issues as YAML, docs as Markdown, snippets as code — all inside `.theo/`. Team sync is `git push`. No SaaS subscription required.

---

## Quick Start

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | ≥ 22 |
| pnpm | ≥ 10 |
| Rust | latest stable |
| Xcode Command Line Tools | macOS only |

### Install & Run

```sh
# Clone the repo
git clone https://github.com/caiolandgraf/theo.git
cd theo/app

# Install dependencies
pnpm install

# Start in development mode (opens the Tauri window)
pnpm tauri:dev
```

### Build for Production

```sh
# Inside app/
pnpm tauri:build
```

The `.dmg` and `.app` bundle will be output to `app/src-tauri/target/release/bundle/`.

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Desktop shell | **Tauri 2.0** | ~10MB bundle, ~50MB idle RAM, native OS integration, Rust security model |
| Frontend | **React 19 + TypeScript** | Concurrent features, best-in-class ecosystem for rich interactive UI |
| Build | **Vite 6 + SWC** | Sub-second HMR, fastest production builds |
| Editor | **TipTap v2** | First-class Yjs integration, fully extensible block schema |
| Canvas | **Excalidraw** | Battle-tested infinite canvas with collaboration support |
| State | **Zustand + Immer** | Minimal API, excellent TypeScript inference, zero boilerplate |
| CRDT / Sync | **Yjs** | First-class TipTap integration, proven at scale |
| Local DB | **SQLite** | FTS5 full-text search, zero-config, offline forever |
| Type system | **TypeScript 5.7** | Strict mode end-to-end |

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘K` | Command palette |
| `⌘P` | Quick search |
| `⌘N` | New page |
| `⌘⇧N` | New issue |
| `⌘⇧Space` | Quick capture |
| `⌘\` | Toggle sidebar |
| `⌘[` / `⌘]` | Navigate back / forward |
| `J` / `K` | Navigate issues (list focused) |
| `⌘.` | Toggle right panel |

Full keyboard reference → [`docs/UX_FLOWS.md`](./docs/UX_FLOWS.md)

---

## Performance Targets

| Metric | Target |
|--------|--------|
| Cold start to interactive | `< 300ms` on M1 Mac |
| Full-text search (10k entities) | `< 50ms` |
| Block operation (insert/move/delete) | `< 16ms` (1 frame @ 60fps) |
| Idle RAM usage | `< 75MB` |
| App bundle size | `< 12MB` |
| Telemetry events sent | `0` |

---

## Project Structure

```
theo/
├── app/                        ← Tauri + React desktop application
│   ├── src/
│   │   ├── components/         ← UI components (sidebar, editor, canvas…)
│   │   ├── store/              ← Zustand global state
│   │   ├── hooks/              ← Custom React hooks
│   │   ├── lib/                ← DB helpers, utilities
│   │   └── types/              ← TypeScript type definitions
│   ├── src-tauri/              ← Rust core (Tauri commands, SQLite)
│   │   ├── src/                ← Rust source
│   │   ├── migrations/         ← SQLite migration files
│   │   └── tauri.conf.json     ← Tauri configuration
│   ├── package.json
│   └── vite.config.ts
│
├── website/                    ← Vue 3 landing page (GitHub Pages)
│
├── docs/
│   ├── ARCHITECTURE.md         ← Deep technical architecture
│   └── UX_FLOWS.md             ← UX flows + full keyboard reference
│
├── schema/
│   └── 001_initial.sql         ← Production SQLite schema
│
├── PRODUCT_CONCEPT.md          ← Full product vision & spec
└── README.md                   ← You are here
```

---

## Roadmap

```
v1.0  "The Core"      ████████████████████  Local-first, keyboard-native, macOS ✅
v1.5  "The Network"   ░░░░░░░░░░░░░░░░░░░░  Cloud sync, team workspaces, GitHub integration
v2.0  "The Platform"  ░░░░░░░░░░░░░░░░░░░░  Plugin system, real-time collaboration, AI (local)
v3.0  "Intelligence"  ░░░░░░░░░░░░░░░░░░░░  Semantic search, automated documentation
```

Full roadmap → [`PRODUCT_CONCEPT.md`](./PRODUCT_CONCEPT.md#9-roadmap)

---

## Contributing

Contributions are welcome. Theo is built in the open.

```sh
# Fork & clone
git clone https://github.com/YOUR_USERNAME/theo.git

# Create a branch
git checkout -b feat/your-feature

# Make your changes, then
pnpm type-check    # TypeScript
pnpm lint          # ESLint

# Open a pull request
```

Please open an issue before starting large changes so we can discuss the approach first.

---

## Documentation

| Document | Description |
|----------|-------------|
| [`PRODUCT_CONCEPT.md`](./PRODUCT_CONCEPT.md) | Full product vision, UX, architecture, database model, tech stack, MVP scope, roadmap |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Deep technical architecture: system diagrams, data flows, security, performance budgets |
| [`docs/UX_FLOWS.md`](./docs/UX_FLOWS.md) | Complete UX flows + full keyboard shortcut reference |
| [`schema/001_initial.sql`](./schema/001_initial.sql) | Production SQLite schema with FTS5, triggers, and views |

---

## License

MIT © [caiolandgraf](https://github.com/caiolandgraf) and contributors.

---

<div align="center">

**DevOS is the workspace that treats your second brain with the same rigor you apply to your codebase**
— versioned, linkable, searchable, programmable, and fast enough that you never reach for the mouse.

*Built for developers. By developers. From the terminal up.*

</div>