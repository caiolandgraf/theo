# DevOS — UX Flows & Keyboard Reference

> Version 1.0 · Living Document · Dark mode by default · Keyboard always first

---

## Table of Contents

1. [Design Principles in Practice](#1-design-principles-in-practice)
2. [Layout & Navigation Model](#2-layout--navigation-model)
3. [Command Palette Deep Dive](#3-command-palette-deep-dive)
4. [Core UX Flows](#4-core-ux-flows)
5. [Editor UX](#5-editor-ux)
6. [Issue Board UX](#6-issue-board-ux)
7. [Canvas UX](#7-canvas-ux)
8. [Snippet Library UX](#8-snippet-library-ux)
9. [Knowledge Graph UX](#9-knowledge-graph-ux)
10. [Quick Capture UX](#10-quick-capture-ux)
11. [Split View UX](#11-split-view-ux)
12. [Full Keyboard Shortcut Reference](#12-full-keyboard-shortcut-reference)
13. [Interaction Patterns & Micro-UX](#13-interaction-patterns--micro-ux)
14. [Accessibility Model](#14-accessibility-model)
15. [Error States & Edge Cases](#15-error-states--edge-cases)

---

## 1. Design Principles in Practice

These are not aspirational values. They are design constraints that veto features
and implementation approaches when violated.

### Principle 1: Zero Mode Switching
There is no "view mode" vs "edit mode." Clicking text starts editing it. Pressing
Escape returns focus to the page container without losing any state. The user is
always either reading or editing — never locked in a modal state they cannot escape.

### Principle 2: The 2-Keystroke Rule
Any primary action must be reachable in at most 2 keystrokes from anywhere in the
application. Getting to a specific page: ⌘K → type name → Enter (2 actions after
⌘K). Creating an issue: ⌘⇧N (1 keystroke). Running a command: ⌘K → >command.
If a feature requires more than 2 intentional keystrokes from any context, the
information architecture is wrong and must be reconsidered — not the feature.

### Principle 3: No Dead Ends
Every empty state is an invitation. An empty project shows: "⌘N to write your first
note" and "⌘⇧N to add your first issue." An empty search shows: "No results for
'x'. Press N to create a page named 'x'." The user should never feel lost or stopped.

### Principle 4: Instant Feedback, Deferred Confirmation
Actions happen immediately (optimistic updates). Confirmations appear after,
non-intrusively. Destructive actions (delete) show an undo toast, not a confirm
dialog. Confirm dialogs exist only for irreversible workspace-level operations
(delete workspace, revoke all sessions).

### Principle 5: The Interface Disappears
At full productivity, the user should not see the application — only their content.
Chrome (sidebars, tabs, toolbars) collapses, fades, and gets out of the way. The
editor is full-bleed. The kanban board fills the window. The canvas has no visible
boundaries. UI surfaces only on intent (hover, keypress, focus).

---

## 2. Layout & Navigation Model

### Anatomy of the Window

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           WINDOW CHROME (32px)                              │
│  [⬤ ⬤ ⬤]  devos  ·  backend-api          [⌘K Search...]     [@caio ▾]    │
├─────────┬───────────────────────────────────────────────────────────────────┤
│         │                     TAB BAR (36px)                                │
│         │  [📄 RFC-021 ×]  [🎯 PRJ-142 ×]  [▣ Sprint 14]  [+]             │
│         ├───────────────────────────────────────────┬─────────────────────  │
│SIDEBAR  │                                           │                       │
│         │                                           │  CONTEXTUAL           │
│(220px,  │            MAIN CONTENT AREA              │  PANEL                │
│collapsed│                                           │                       │
│to 48px  │  (editor / kanban / canvas / graph)       │  (backlinks,          │
│icon rail│                                           │   details,            │
│on ⌘\)   │                                           │   smart context)      │
│         │                                           │                       │
│         │                                           │  (280px, hidden       │
│         │                                           │   on ⌘/)              │
├─────────┴───────────────────────────────────────────┴─────────────────────  │
│                           STATUS BAR (24px)                                 │
│  backend-api  ·  In Progress  ·  5 backlinks  ·  RFC       Saved  ·  Sync ✓│
└─────────────────────────────────────────────────────────────────────────────┘
```

**Total chrome height:** 92px (window) + 0px when sidebar and panels are collapsed.
**Content area:** Everything else. This is the product.

---

### Sidebar Anatomy

The sidebar is persistent and contextual. It does not slide in and out — it is
always at the same x-position. Its content adapts to the active context.

```
┌──────────────────────┐
│ ⌘\ to collapse →    │  ← tooltip on hover, only visible if not obvious
├──────────────────────┤
│ 📥  Inbox      (3)   │  ← badge: unsorted quick-captures
│ ★   Starred          │  ← manually starred pages/issues/snippets
│ 🕐  Recent           │  ← last 5 opened items
├──────────────────────┤
│ PROJECTS             │  ← non-clickable section header
│                      │
│ ▾ backend-api        │  ← click to expand, right-click for context menu
│   ▾ Auth             │     drag to reorder
│     📄 RFC-021       │     ← page icon + page type indicator
│     📄 ADR-008       │
│     📋 Issues  (12)  │     ← shortcut to issue list
│   ▸ Payments         │
│   ▸ Infrastructure   │
│                      │
│ ▸ frontend-web       │
│ ▸ devops-scripts     │
│                      │
│ + New Project        │  ← ghost button, only visible on hover of section
├──────────────────────┤
│ TAGS                 │
│ #auth    #perf       │  ← clickable tag pills, filtered view
│ #security  #api      │
├──────────────────────┤
│ ─────────────────── │
│ ⚙  Settings          │
│ ⌨  Shortcuts         │
└──────────────────────┘
```

**Collapsed state (⌘\ to toggle):**

```
┌────┐
│ 📥 │  ← Inbox (badge if items)
│ ★  │  ← Starred
│ 🕐 │  ← Recent
│────│
│ P1 │  ← First letter of project (color-coded dot)
│ P2 │
│ P3 │
│────│
│ ⚙  │
└────┘
```

Hovering any icon in collapsed state shows a popout with the full section content.
Clicking a project icon in collapsed state expands the sidebar to that project.

---

### Tab Bar

Tabs are persistent across sessions (restored on app restart). They behave like
browser tabs but with developer conventions:

- Middle-click closes a tab.
- Right-click shows: Close, Close Others, Close to the Right, Pin, Copy Link.
- Pinned tabs cannot be closed without unpinning and show at the left, narrower.
- Drag tabs to reorder within a pane.
- Drag a tab to the divider between split panes to move it to the other pane.
- Unsaved in-memory state: tabs with pending (unsynced) Yjs changes show a subtle
  pulse dot. Saved (SQLite committed): clean. Online synced: checkmark.
- ⌘T opens a new tab. ⌘W closes the current tab. ⌘⇧[ and ⌘⇧] cycle tabs.
- Dragging a tab out of the window creates a new DevOS window with that tab.

**Tab indicator anatomy:**
```
[📄 RFC-021  ×]       ← normal
[📄 RFC-021 · ×]      ← locally modified (dot = Yjs changes pending SQLite flush)
[📄 RFC-021 ⟳ ×]      ← syncing to server
[📄 RFC-021 🔒 ×]     ← pinned (× replaced by pin icon)
```

---

### Status Bar

The status bar is a read-only information strip. No interactive controls except the
sync indicator (click to see sync status detail panel).

```
[project · page-type · backlink-count · word-count]    [save-status · sync-status]
```

Examples:
```
backend-api  ·  RFC  ·  7 backlinks  ·  1,240 words       Saved  ·  ✓ Synced
backend-api  ·  Issue  ·  In Progress  ·  High priority    Saving…
backend-api  ·  Canvas  ·  23 objects                      ✓ Synced
                                                            ⚠ Offline (3 pending)
```

---

## 3. Command Palette Deep Dive

The command palette is opened with ⌘K from anywhere. It is a universal input
surface — not just a search box, not just a command runner. It is both, and more.

### States

```
STATE 1: Fresh open (no query)
┌─────────────────────────────────────────────────────┐
│  🔍  ________________________________________________ │
├─────────────────────────────────────────────────────┤
│  RECENT                                             │
│  📄  RFC-021: JWT Token Strategy      backend-api   │
│  🎯  PRJ-142: Implement refresh rotation  In Prog.  │
│  📄  ADR-008: Auth Library Selection  backend-api   │
│  ▣   Sprint 14 Board                  backend-api   │
│  ✂️   jwt-refresh-handler             Snippet        │
│                                                     │
│  QUICK ACTIONS                                      │
│  ⌘N     New Page in backend-api                     │
│  ⌘⇧N    New Issue in backend-api                    │
│  ⌘⇧S    New Snippet                                 │
│  ⌘⇧W    New Canvas                                  │
└─────────────────────────────────────────────────────┘

STATE 2: Text query (fuzzy search across all types)
┌─────────────────────────────────────────────────────┐
│  🔍  jwt refresh                                    │
├─────────────────────────────────────────────────────┤
│  PAGES                                              │
│  📄  RFC-021: JWT Token Rotation Strategy           │
│      backend-api  ·  RFC  ·  Final                  │
│  📄  ADR-008: Authentication Library                │
│      backend-api  ·  ADR  ·  Accepted               │
│                                                     │
│  ISSUES                                             │
│  🎯  PRJ-142: Implement JWT refresh token rotation  │
│      backend-api  ·  In Progress  ·  High           │
│  🎯  PRJ-89: Fix token expiry edge case             │
│      backend-api  ·  Done                           │
│                                                     │
│  SNIPPETS                                           │
│  ✂️   jwt-refresh-handler  ·  TypeScript            │
│                                                     │
│  ─── Press Tab to filter by type ─────────────────  │
└─────────────────────────────────────────────────────┘

STATE 3: Command mode (prefix >)
┌─────────────────────────────────────────────────────┐
│  🔍  > _____________________________________________  │
├─────────────────────────────────────────────────────┤
│  COMMANDS                                           │
│  > Change theme                                     │
│  > Toggle sidebar                                   │
│  > Open knowledge graph                             │
│  > Export current page as Markdown                  │
│  > Copy page link                                   │
│  > Archive current page                             │
│  > Move page to project…                            │
│  > Create named version                             │
│  > View version history                             │
│  > Open settings                                    │
│  > Open plugin manager                              │
└─────────────────────────────────────────────────────┘

STATE 4: Tag filter (prefix #)
┌─────────────────────────────────────────────────────┐
│  🔍  #auth                                          │
├─────────────────────────────────────────────────────┤
│  TAGGED #auth                                       │
│  📄  RFC-021  ·  RFC  ·  Final                      │
│  📄  ADR-008  ·  ADR  ·  Accepted                   │
│  🎯  PRJ-142  ·  In Progress  ·  High               │
│  🎯  PRJ-156  ·  Todo  ·  Medium                    │
│  ✂️   jwt-decode-helper  ·  TypeScript              │
└─────────────────────────────────────────────────────┘

STATE 5: Natural language issue creation (prefix !)
┌─────────────────────────────────────────────────────┐
│  🔍  ! Fix JWT expiry not triggering on mobile      │
├─────────────────────────────────────────────────────┤
│  CREATE ISSUE                                       │
│                                                     │
│  Title:     Fix JWT expiry not triggering on mobile │
│  Project:   backend-api  (current)                  │
│  Status:    Todo                                    │
│  Priority:  Medium (default)                        │
│                                                     │
│  Type modifiers after title:                        │
│   p:high  l:auth  assign:@me  sprint:current        │
│                                                     │
│  Press Enter to create  ·  Tab to adjust fields     │
└─────────────────────────────────────────────────────┘
```

### Modifier Syntax for Issue Creation

Natural language parsing for `!` mode. These modifiers are parsed from the end
of the input string:

```
Modifier        Examples              Parsed as
────────────────────────────────────────────────────────────────────
p:<priority>    p:urgent p:high       Priority
                p:medium p:low p:none
l:<label>       l:auth l:security     Labels (multiple allowed)
assign:<user>   assign:@me            Assignee
                assign:@jsmith
sprint:<id>     sprint:current        Sprint
                sprint:14
epic:<id>       epic:auth-v2          Epic
m:<milestone>   m:q1-release          Milestone
due:<date>      due:friday due:2d     Due date
                due:2025-03-01
```

Example full input:
```
! Implement passkey registration flow p:high l:auth l:security assign:@me sprint:current
```
Parses to: title="Implement passkey registration flow", priority=high,
labels=[auth, security], assignee=current user, sprint=active sprint.

### Navigation within the Palette

```
Key             Action
────────────────────────────────────────────────────────────────────
↑ / ↓           Navigate results
Enter           Open selected item / execute selected command
⌘Enter          Open in new tab
⌘⇧Enter         Open in split view
Tab             Cycle result type filter (All → Pages → Issues → …)
⇧Tab            Cycle type filter backwards
Escape          Close palette (restores focus to previous element)
⌘K              Close palette (toggle)
→               When result is selected: expand preview inline
⌘⌫             Clear query
```

---

## 4. Core UX Flows

### Flow 1: Starting a New Day (Morning Standup Prep)
**Scenario:** Developer opens DevOS, reviews their issues, makes notes for standup.

```
Step 1: Open DevOS
  Action:  Click dock icon or ⌘Space → "devos"
  Result:  App opens to last active tab (< 300ms cold start)

Step 2: See what's on your plate
  Action:  ⌘K → type "my issues" → Enter
           OR: Click "My Issues" in sidebar under project
  Result:  Filtered issue list: assignee = me, status ≠ done/cancelled
           Sorted by: priority desc, updated_at desc

Step 3: Check yesterday's progress
  Action:  Press J/K to navigate issues
           Press Space to open issue preview (inline, no navigation)
  Result:  Preview panel shows title, status, last comment, linked docs

Step 4: Add a standup note
  Action:  From issue preview: press N to open linked notes
           OR: ⌘K → "standup" → "New Page: Daily Standup YYYY-MM-DD"
  Result:  New page opens with checklist template

Step 5: Link the standup note to relevant issues
  Action:  Type [[PRJ-142 in the note → wikilink picker appears
  Result:  Issues are linked. Backlink appears in PRJ-142's sidebar.

Total time: ~2 minutes. Zero mouse required.
```

---

### Flow 2: Writing an RFC
**Scenario:** Engineer wants to propose a new caching strategy.

```
Step 1: Create the RFC
  Action:  ⌘K → "new rfc" → select "New RFC Page"
           OR: Navigate to project → right-click → New Page → RFC template
  Result:  RFC template loads with frontmatter + sections:
           Summary, Motivation, Detailed Design, Drawbacks,
           Alternatives, Unresolved Questions
           Cursor is on the title field.

Step 2: Fill in the title
  Action:  Type "Redis Cache Invalidation Strategy"
           Press Tab (or ↓) to move to next field
  Result:  Cursor moves to Summary section first block

Step 3: Write the RFC
  Action:  Type normally. Use / for block menu.
           Use ``` for code blocks (language auto-detected or selectable).
           Use [[wikilink for cross-references to other pages.
  Result:  RFC body builds up as normal editing

Step 4: Add metadata
  Action:  ⌘K → "> Set RFC status" → select "Draft"
           ⌘K → "> Add tag" → type "caching" → Enter
  Result:  Frontmatter updated. Tag appears on page and in sidebar.

Step 5: Link to a related issue
  Action:  In the RFC body, type [[PRJ-167
           OR: Select text → ⌘⇧L → search for issue → Enter
  Result:  Wikilink inserted. Backlink appears in PRJ-167.

Step 6: Create a canvas diagram alongside
  Action:  ⌘⇧E (split view) → ⌘⇧W (new canvas in right pane)
  Result:  RFC on left, fresh canvas on right. Both are live.

Step 7: Link the canvas to the RFC
  Action:  In canvas (right pane): ⌘K → "link to page" → "RFC-022"
  Result:  Canvas appears in RFC's backlinks panel.
           RFC icon appears on canvas thumbnail in sidebar.

Total keystrokes to RFC with diagram + issue link: ~15. Mouse optional.
```

---

### Flow 3: Keyboard-Only Issue Triage
**Scenario:** Sprint planning — developer needs to triage 20 backlog items.

```
Step 1: Open the backlog
  Action:  ⌘K → "backlog" → Enter
           OR: Sidebar → project → Backlog
  Result:  Backlog list view loads. First issue is focused.

Step 2: Navigate and triage (repeat for each issue)
  Action:
    J          → next issue
    K          → previous issue
    Space      → toggle inline preview (read description)
    S          → open status picker (↑↓ to select, Enter to confirm)
    P          → open priority picker
    A          → open assignee picker
    L          → open label editor (type to filter, Enter to add)
    M          → move to sprint (↑↓ to pick sprint, Enter to confirm)
    E          → open epic picker
    X          → select issue (for bulk operations)
    D          → duplicate issue
    ⌫         → delete issue (with undo toast, 5s window)

  Bulk operations (after selecting multiple with X):
    ⌘A         → select all visible
    S          → change status for all selected
    P          → change priority for all selected
    M          → move all selected to sprint
    ⌫         → delete all selected (confirm dialog for bulk delete only)

Step 3: Review sprint composition
  Action:  G then S → go to sprint board
  Result:  Sprint board shows all added issues in kanban columns

Total time for 20 issues: ~5 minutes keyboard-only.
```

---

### Flow 4: Debugging Session Documentation
**Scenario:** Developer is debugging a production incident and wants to capture findings.

```
Step 1: Quick capture a symptom while in the terminal
  Action:  ⌃⌘Space (global shortcut, works outside DevOS)
  Result:  Quick Capture overlay appears at cursor position (400px wide)

Step 2: Capture the symptom
  Action:  Type: "Redis connection pool exhausted under load, see logs 02:14 UTC"
           ⌘Enter to save
  Result:  Captured to Inbox. Overlay disappears. Focus returns to terminal.

Step 3: Repeat as more findings emerge
  Action:  ⌃⌘Space → type → ⌘Enter (takes ~3 seconds per capture)
  Result:  Multiple items in Inbox

Step 4: After incident, open DevOS and consolidate
  Action:  Click DevOS in dock (or ⌘Tab)
           Sidebar shows Inbox badge (3)
           Click Inbox
  Result:  3 captured items shown as a list

Step 5: Create a Runbook from the findings
  Action:  ⌘K → "new runbook" → "Runbook: Redis Pool Exhaustion"
  Result:  Runbook template with sections:
           Prerequisites, Steps, Rollback, Verification

Step 6: Drag inbox items into the runbook
  Action:  Drag items from Inbox into the runbook page
           OR: Open both in split view (⌘⇧E) and copy-paste
  Result:  Items become blocks in the runbook

Step 7: Link to the incident issue
  Action:  ⌘⇧N → create issue "Redis pool exhaustion incident 2025-03-01"
           In the runbook: [[PRJ-188
  Result:  Runbook linked to incident issue bidirectionally.

Total time from capture to documented runbook: ~10 minutes.
```

---

### Flow 5: Code Snippet Workflow
**Scenario:** Developer wants to save a useful JWT verification function.

```
Step 1: Save a snippet
  Action:  ⌘⇧S → new snippet form opens in command palette
           OR: Select code in editor → right-click → "Save as Snippet"
  Result:  Snippet form:
           Name:        [jwt-verify-with-rotation    ]
           Language:    [TypeScript                  ]
           Tags:        [auth] [security]
           Description: [JWT verification with refresh rotation support]
           Content:     [selected code, syntax highlighted]

Step 2: Save it
  Action:  ⌘Enter
  Result:  Snippet saved. Toast: "Snippet saved · Open →"

Step 3: Find and use a snippet later
  Action:  ⌘K → type "jwt verify" → Tab to filter to Snippets
           OR: Module 4 (⌘4) → snippet library → type to filter
  Result:  Snippet appears with syntax-highlighted preview

Step 4: Copy snippet
  Action:  Press C (or Enter → then C from snippet detail)
  Result:  Code copied to clipboard. Toast: "Copied to clipboard"
           copy_count incremented.

Step 5: Insert snippet into current page
  Action:  From snippet search: press I instead of C
  Result:  Snippet inserted as a code block at cursor position in editor.

Step 6: Embed snippet in a note with live context
  Action:  In note editor: type /snippet
           Block menu shows "Embed Snippet" option
           Type to search snippets
  Result:  Snippet embedded as a transcluded block — always shows latest version.
```

---

### Flow 6: Architecture Review Session
**Scenario:** Two engineers (one remote) reviewing a system design.

```
Step 1: Engineer A opens the system design doc
  Action:  ⌘K → "system design auth" → Enter
  Result:  System design page opens with embedded canvas

Step 2: Open canvas in split view for diagramming
  Action:  Hover over embedded canvas → click "Open full canvas" button
           OR: ⌘⇧E to split, navigate to canvas in second pane
  Result:  Doc on left, canvas on right

Step 3: Engineer B joins (online, shared workspace)
  Action:  Engineer B opens same canvas from their DevOS
  Result:  Engineer A sees a colored cursor labeled "jsmith" on the canvas
           Engineer B sees "caio" cursor

Step 4: Annotate the canvas together
  Action:  Both engineers draw, add shapes, add text simultaneously
  Result:  Yjs CRDT handles all conflicts. No flicker, no lock, no "someone
           is editing" blocks. Operations merge transparently.

Step 5: Add a decision to the doc
  Action:  Engineer A switches to left pane (⌘⌥P or click)
           Types in the "Decision" section of the doc
  Result:  Engineer B sees the text appear in real-time (Yjs awareness)
           Cursor labeled "caio" visible in Engineer B's editor view

Step 6: Create an issue from a TODO in the doc
  Action:  Engineer A selects "TODO: benchmark new auth flow under 10k req/s"
           ⌘⇧I → issue created with selection as description
  Result:  Inline chip [PRJ-201] appears in the doc.
           PRJ-201 backlinks to the system design page.
           Engineer B sees the new issue chip appear immediately.
```

---

## 5. Editor UX

### Block Insertion

The `/` command menu is the primary way to insert new block types. It appears
on a new line when `/` is typed at the start of a block.

```
/
│
▼
┌──────────────────────────────────────────────────────┐
│  🔍  Search blocks...                                │
├──────────────────────────────────────────────────────┤
│  COMMON                                              │
│  ¶  Paragraph        # Heading 1     ## Heading 2    │
│  •  Bullet list      1. Numbered     ☑ Checklist     │
│  ❝  Quote            ─  Divider      💡 Callout       │
│                                                      │
│  CODE                                                │
│  <> Code block       `  Inline code                  │
│  ▶  Live code block  (runs in sandbox)               │
│                                                      │
│  MEDIA & EMBEDS                                      │
│  🖼  Image            📎 File         🔗 Embed URL    │
│  [[  Wiki link       ⊕  Transclusion                 │
│  ✂️   Insert snippet   ▣  Embed issue                 │
│                                                      │
│  STRUCTURE                                           │
│  ▶  Toggle/Collapse  ≡  Table        ···  More…      │
└──────────────────────────────────────────────────────┘
```

Typing after `/` filters the list. Pressing ↑↓ navigates. Enter inserts.
Escape closes without inserting.

---

### Inline Formatting

Selecting text reveals a floating toolbar (bubble menu):

```
Selected text → ┌──────────────────────────────────────────┐
                │ B  I  U  ~~  `  Link  [[  Color  More… │
                └──────────────────────────────────────────┘
```

Keyboard shortcuts for inline formatting (cursor in editor):
```
⌘B           Bold
⌘I           Italic
⌘U           Underline
⌘⇧X          Strikethrough
⌘E           Inline code
⌘K           Insert link (or open palette if no selection)
[[           WikiLink picker (no selection needed — triggers mid-sentence)
⌘⇧H          Highlight (cycles through 4 colors)
⌘⇧M          Inline comment (adds a threaded comment anchor)
```

---

### Block Operations

```
Selected block(s) → ┌────────────────────────────────────┐
(click left gutter │ ⠿ drag  · Turn into ▾  · + below  │
 or Ctrl+click     │ ✂ cut  · ⧉ copy ref  · 🗑 delete   │
 to select)        └────────────────────────────────────┘
```

Block drag handle appears on hover of the left gutter (⠿ icon, 8px left of
block edge). Dragging reorders blocks. Holding Alt while dragging duplicates.

```
Key (block selected)     Action
──────────────────────────────────────────────────────────────
⌘⌥↑                     Move block up
⌘⌥↓                     Move block down
⌘D                      Duplicate block
⌘⌫                     Delete block
⌘⌥T                     Add tag to current page
⌘⇧C                     Copy block reference (devos:// link to this block)
⌘⇧V                     Paste as block reference (transclusion)
Tab                      Indent block (creates child page or nested list item)
⇧Tab                    Unindent block
```

---

### WikiLink Picker

Typing `[[` anywhere in the editor (not just start of line) triggers the wikilink
picker:

```
Typing: [[jwt
│
▼
┌────────────────────────────────────────────────────────┐
│  🔍  jwt                                               │
│                                                        │
│  PAGES                                                 │
│  📄  RFC-021: JWT Token Strategy        backend-api    │
│  📄  ADR-008: Auth Library              backend-api    │
│                                                        │
│  ISSUES                                                │
│  🎯  PRJ-142: Implement JWT refresh     In Progress    │
│                                                        │
│  Create new page "jwt"    ⌘Enter                       │
└────────────────────────────────────────────────────────┘
```

Selecting an item inserts `[[RFC-021]]` which renders as an inline chip:
`📄 RFC-021: JWT Token Strategy →`. Hovering shows a preview popover.

Clicking the chip navigates to the linked page.
⌘-clicking opens in a new tab.
⌘⇧-clicking opens in split view.

---

### Callout Variants

```
💡 Info callout      (blue border)
⚠️  Warning callout   (yellow border)
🔴 Danger callout    (red border)
✅ Success callout   (green border)
📝 Note callout      (gray border)
```

Type `/callout` to insert. Tab through variants in the block type picker.
Or type `/info`, `/warning`, `/danger`, `/success` directly.

---

## 6. Issue Board UX

### View Modes

```
Issue views, switchable via toolbar or keyboard shortcut:

  [≡ List]  [▣ Kanban]  [⊟ Timeline]  [⚡ My Issues]

  ≡  G then L   List view (default, most dense)
  ▣  G then K   Kanban board (by status)
  ⊟  G then T   Timeline / Gantt (requires milestones or sprint dates)
  ⚡  G then M   My Issues (filtered to current user)
```

---

### Kanban Board Layout

```
┌──────────────┬─────────────────┬──────────────┬──────────┬──────────────┐
│  TODO        │  IN PROGRESS    │  IN REVIEW   │  DONE    │  CANCELLED   │
│  (8)         │  (3)            │  (2)         │  (14)    │  (1)         │
├──────────────┼─────────────────┼──────────────┼──────────┼──────────────┤
│ ● PRJ-156    │ ● PRJ-142       │ ● PRJ-139    │ ● PRJ-10 │ ● PRJ-88     │
│ Implement    │ JWT refresh     │ Auth rate    │ ...      │ ...          │
│ passkey reg  │ token rotation  │ limiting     │          │              │
│ High · Auth  │ High · @caio    │ Med · @jay   │          │              │
│              │                 │              │          │              │
│ ● PRJ-157    │ ● PRJ-143       │ ● PRJ-140    │          │              │
│ ...          │ ...             │ ...          │          │              │
│              │                 │              │          │              │
│ + New issue  │                 │              │          │              │
└──────────────┴─────────────────┴──────────────┴──────────┴──────────────┘
```

Issues are draggable between columns. Dragging changes status.
Cards are keyboard-navigable (J/K within column, H/L between columns).

**Issue card anatomy:**
```
┌──────────────────────────────────┐
│ ● PRJ-142                    [📄]│  ← ● = priority dot (red=urgent, orange=high,
│ JWT refresh token rotation       │    yellow=medium, gray=low/none)
│                                  │    [📄] = has linked docs
│ [auth] [security]                │
│ @caio  ·  Est: 3pts  ·  Due: Fri │
└──────────────────────────────────┘
```

Hovering a card shows action buttons:
```
[S: Status ▾]  [P: Priority ▾]  [A: Assignee ▾]  [→ Open]
```

---

### Issue Detail Page

When an issue is opened (Enter or click), it occupies the main content area with
a full block-based description editor:

```
┌─────────────────────────────────────────────────────────────┐
│  🎯 PRJ-142                                          [⋯ ⊞ ×] │
│                                                             │
│  JWT refresh token rotation                                 │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  Status: [In Progress ▾]    Priority: [High ▾]             │
│  Assignee: [@caio ▾]        Epic: [Auth v2 ▾]              │
│  Sprint: [Sprint 14 ▾]      Labels: [auth] [security] [+]  │
│  Estimate: [3 pts ▾]        Due: [Mar 15 ▾]                │
│                                                             │
│  ─ Description ───────────────────────────────────────────  │
│                                                             │
│  [full block editor — same as page editor]                  │
│  Implement rotating refresh tokens as described in          │
│  [[RFC-021: JWT Token Strategy]].                           │
│                                                             │
│  Acceptance criteria:                                       │
│  ☑  Refresh token is single-use                            │
│  ☑  New refresh token issued on each use                   │
│  ☐  Old refresh token revoked immediately                  │
│  ☐  Revocation propagates within 30s                       │
│                                                             │
│  ─ Linked Resources ──────────────────────────────────────  │
│  📄  RFC-021: JWT Token Strategy           backend-api      │
│  📄  ADR-008: Auth Library Selection       backend-api      │
│  🔗  github.com/org/repo/pull/441   PR #441 (Open)         │
│  [+ Link resource]                                          │
│                                                             │
│  ─ Sub-issues ────────────────────────────────────────────  │
│  ● PRJ-143  Write unit tests for refresh logic   Todo       │
│  ● PRJ-144  Load test refresh endpoint           Todo       │
│  [+ Add sub-issue]                                          │
│                                                             │
│  ─ Activity ──────────────────────────────────────────────  │
│  @caio  changed status  Todo → In Progress   2h ago         │
│  @jsmith  commented                          3h ago         │
│  │  "Should we also handle concurrent refresh requests?"    │
│    @caio  replied                            1h ago          │
│    │  "Yes, see the concurrency section in RFC-021"         │
│  @caio  linked RFC-021                       5h ago         │
└─────────────────────────────────────────────────────────────┘
```

---

## 7. Canvas UX

### Tool Rail

The canvas tool rail floats at the bottom center of the canvas when the canvas
is focused. It does not exist in the sidebar or toolbar.

```
┌─────────────────────────────────────────────────────────────┐
│                      CANVAS AREA                            │
│                                                             │
│   (infinite, pan with Space+drag or middle-click+drag)      │
│                                                             │
│                 ┌───────────────────────────────────────┐   │
│                 │  V    H    R    E    D    A    T    P  │   │
│                 │ sel  pan  rect  elp  dmd  arr  txt  pen│   │
│                 └───────────────────────────────────────┘   │
│                          floating tool rail                 │
└─────────────────────────────────────────────────────────────┘
```

Tool rail only visible when canvas is focused. Disappears when typing in the
editor. Keyboard shortcuts work without the rail being visible.

### Canvas Keyboard Navigation

```
Tool selection:
  V               Select / pointer tool (default)
  H               Hand / pan tool (hold Space for temporary)
  R               Rectangle
  E               Ellipse
  D               Diamond (for decision nodes)
  A               Arrow / connector
  T               Text
  P               Pencil / freehand
  L               Line (straight)
  S               Sticky note

Selection operations:
  ⌘A              Select all
  Escape          Deselect all / cancel tool
  ⌫ / Delete     Delete selected
  ⌘D              Duplicate selected (places copy offset +20px,+20px)
  ⌘G              Group selected objects
  ⌘⇧G            Ungroup selected group
  ⌘L              Lock selected (prevents accidental moves)
  ⌘⇧L            Unlock selected

Arrangement (selected objects):
  ⌘]              Bring forward
  ⌘[              Send backward
  ⌘⇧]            Bring to front
  ⌘⇧[            Send to back
  ⌘⇧H            Align horizontal center
  ⌘⇧V            Align vertical center

Canvas navigation:
  ⌘+              Zoom in (10% steps)
  ⌘-              Zoom out (10% steps)
  ⌘0              Fit selection (or fit all if nothing selected)
  ⌘⇧0            Reset zoom to 100%
  ⌘1              Zoom to 50%
  ⌘2              Zoom to 100%
  ⌘3              Zoom to 200%
  Space + drag    Pan (temporary hand tool)
  ⌘Z              Undo
  ⌘⇧Z            Redo (or ⌘Y)
  ⌘E              Export (opens SVG/PNG dialog)
  F               Focus selected (zoom + pan to selection)
  ⌘F              Find object (search by label)
```

### Embedding Live Entities in Canvas

Any canvas node can be converted to an "embed" that shows live data from the
workspace. Right-click any text/rect node → "Embed DevOS entity" → search for
a page, issue, or snippet.

```
Embedded page card on canvas:
┌──────────────────────────────────┐
│ 📄 RFC-021                       │
│ JWT Token Strategy               │
│ Status: Final  ·  7 backlinks    │
│ Updated: 2h ago                  │
│ ─────────────────────────────── │
│  [Open →]    [Unlink]            │
└──────────────────────────────────┘

Embedded issue card on canvas:
┌──────────────────────────────────┐
│ 🎯 PRJ-142                  High │
│ JWT refresh token rotation       │
│ In Progress  ·  @caio            │
│ Sprint 14  ·  Est: 3pts          │
│ ─────────────────────────────── │
│  [Open →]    [Unlink]            │
└──────────────────────────────────┘
```

Double-clicking an embedded card navigates to that entity.
⌘-double-clicking opens in a new tab.
The embed live-updates: if PRJ-142 status changes to Done, the card on the
canvas updates within 500ms.

---

### Connector Behavior

Connectors (arrows) are "smart" — they:
- Snap to the center or edges of shapes when drawing near them
- Reattach automatically when a connected shape is moved
- Support labels (double-click connector to add text)
- Can be orthogonal (right angles, default), curved, or straight
- Right-click to change connector style

```
Connector types (right-click → Style):
  ─────→   Straight
  ──┐      Orthogonal (default for architecture diagrams)
    └───→
  ~~→      Curved
  - - →    Dashed (for optional/conditional flow)
  ◁─────   Bidirectional
```

---

## 8. Snippet Library UX

### Snippet Library View (⌘4)

```
┌────────────────────────────────────────────────────────────────┐
│  ✂️  Snippets                                [+ New Snippet]    │
│  🔍  Search snippets...                                        │
│  Filter: [All ▾]  [Language ▾]  [Tag ▾]  [Project ▾]          │
├──────────────────────────────────────────────────────────────  │
│  ★ jwt-verify-with-rotation                TypeScript          │
│    JWT verification with refresh rotation support              │
│    [auth] [security]  ·  copied 47 times  ·  2d ago            │
│                                                                │
│  ★ docker-compose-dev-stack                YAML                │
│    Standard dev stack: postgres, redis, mailhog                │
│    [infra] [local-dev]  ·  copied 31 times  ·  1w ago          │
│                                                                │
│  postgresql-connection-pool                TypeScript          │
│    pgx connection pool with health check                       │
│    [database] [backend]  ·  copied 12 times  ·  3d ago         │
│                                                                │
│  redis-cache-with-ttl                      TypeScript          │
│    Redis get/set with typed generics and TTL                   │
│    [caching] [backend]  ·  copied 8 times  ·  5d ago           │
└────────────────────────────────────────────────────────────────┘
```

**Snippet actions (keyboard-first):**
```
Key             Action
────────────────────────────────────────────────────────────────
J / K           Navigate snippets
C               Copy code to clipboard
I               Insert at current editor cursor (if editor is open)
Enter           Open snippet detail / editor
E               Edit snippet inline
⌘D              Duplicate snippet
⌘⌫            Delete snippet (with undo toast)
★               Toggle pin (pinned snippets appear at top)
T               Add/edit tags
```

**Snippet detail / editor:**

```
┌───────────────────────────────────────────────────────────────┐
│  jwt-verify-with-rotation                         [Edit] [C]  │
│  JWT verification with refresh rotation support               │
│  TypeScript  ·  [auth] [security]                             │
│  Created by @caio  ·  3d ago  ·  Copied 47×                   │
├───────────────────────────────────────────────────────────────┤
│                                                               │
│  1  │ export async function verifyJWT(                        │
│  2  │   token: string,                                        │
│  3  │   options: JWTVerifyOptions = {}                        │
│  4  │ ): Promise<JWTPayload> {                                │
│  5  │   const { payload } = await jose.jwtVerify(            │
│  6  │     token,                                              │
│  7  │     await getPublicKey(),                               │
│  8  │     { issuer: config.jwt.issuer, ...options }          │
│  9  │   )                                                     │
│ 10  │   return payload as JWTPayload                          │
│ 11  │ }                                                       │
│     │                                                         │
├───────────────────────────────────────────────────────────────┤
│  Used in:  📄 RFC-021 (3×)  ·  📄 Runbook: Auth  ·  PRJ-142  │
└───────────────────────────────────────────────────────────────┘
```

---

## 9. Knowledge Graph UX

### Graph View (⌘5)

The knowledge graph is accessed via ⌘5 or the sidebar icon. It opens as a
full-screen overlay (or in a tab, depending on preference).

```
┌──────────────────────────────────────────────────────────────────┐
│  Knowledge Graph  ·  backend-api                  [Filter ▾] [⌘5]│
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│                    ●─────────────●                               │
│                   RFC-021      ADR-008                           │
│                  /    \           |                              │
│                /        \         |                              │
│       ●─────●            ●─────── ●                              │
│     PRJ-142  ADR-009  PRJ-156   System                           │
│         \                        Design                          │
│           \─────────────────────●                               │
│                              Runbook:                            │
│                              Auth Ops                            │
│                                                                  │
│  Node colors:  📄 Page  🎯 Issue  ✂️ Snippet  ▣ Canvas          │
│  Node size = backlink count (more links = larger node)          │
│                                                                  │
│  ─ Hover node: highlight all connections                        │
│  ─ Click node: open entity preview (right panel)               │
│  ─ ⌘-click: open entity in new tab                             │
│  ─ Drag: reposition node (layout saved per workspace)           │
│  ─ Scroll: zoom in/out                                          │
│  ─ ⌘0: fit to screen                                            │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

**Graph controls:**
```
Filter button expands to:
┌─────────────────────────────────────────┐
│  Show:  [✓] Pages  [✓] Issues  [✓] Snippets  [✓] Canvases     │
│  Tags:  [auth] [security] [─ all tags]                          │
│  Depth: [●──────○──────○]  1  2  3  (hops from selected node)  │
│  Orphans: [✓] Show pages with no links                         │
└─────────────────────────────────────────┘
```

---

## 10. Quick Capture UX

### Overlay Design

The Quick Capture overlay is a global OS-level shortcut (⌃⌘Space). It appears
on top of any application, not just DevOS.

```
Activated from any app → appears at current cursor position:
┌──────────────────────────────────────────────────┐
│  DevOS · Quick Capture                      [Esc]│
├──────────────────────────────────────────────────┤
│                                                  │
│  _______________________________________________  │
│  What's on your mind?                            │
│                                                  │
│  ─────────────────────────────────────────────  │
│  Project:  [auto-detected or pick ▾]             │
│  Type:     [Note ▾]  (Note / Issue / Snippet)    │
│                                                  │
│  ⌘Enter  Save to Inbox                           │
│  ⌘⇧Enter  Save + open in DevOS                  │
│  Escape    Discard                               │
└──────────────────────────────────────────────────┘
```

**Behaviors:**
- Auto-detects active project based on which DevOS tab was last focused.
- If the active macOS app is a terminal with a git repo, auto-suggests that
  project (via CLI socket: DevOS asks the `devos` CLI for the current git repo's
  linked project).
- Type: Note (default), or prefix `!` for Issue, `>` for Snippet.
- Overlay is semi-transparent (92% opacity) to see the context underneath.
- Saves to Inbox by default. User files inbox items deliberately later.
- ⌘Enter saves and dismisses. ⌘⇧Enter saves and opens DevOS at the new item.

### Inbox Management

Inbox items accumulate until filed. The badge on the sidebar Inbox icon shows
the count. The Inbox view:

```
┌──────────────────────────────────────────────────────────────────┐
│  📥 Inbox  (4)                            [File all ▾]  [Clear] │
├──────────────────────────────────────────────────────────────────┤
│  Captured 10 min ago                                             │
│  Redis connection pool exhausted under load, see logs 02:14 UTC  │
│  [File to: backend-api ▾]  [Convert to: Note · Issue ▾]  [🗑]   │
│                                                                  │
│  Captured 23 min ago                                             │
│  remember to benchmark the new query before merging              │
│  [File to: backend-api ▾]  [Convert to: Note · Issue ▾]  [🗑]   │
│                                                                  │
│  Captured 1h ago                                                 │
│  explore using pgBouncer for connection pooling                  │
│  [File to: ─── ▾]          [Convert to: Note · Issue ▾]  [🗑]   │
│                                                                  │
│  Captured 2h ago                                                 │
│  check if refresh token revocation propagation is < 30s          │
│  [File to: ─── ▾]          [Convert to: Note · Issue ▾]  [🗑]   │
├──────────────────────────────────────────────────────────────────┤
│  Items older than 7 days without a project will be highlighted.  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 11. Split View UX

### Activation and Behavior

Split view is activated with ⌘⇧E. It divides the main content area into two
independent panes, each with its own tab bar.

```
⌘⇧E → splits current content:

Before:
┌────────────────────────────────────────────────┐
│  [📄 RFC-021 ×]  [+]                           │
│                                                │
│  RFC content here...                           │
└────────────────────────────────────────────────┘

After:
┌──────────────────────┬─────────────────────────┐
│  [📄 RFC-021 ×] [+]  │  [📄 RFC-021 ×] [+]     │
│                      │                         │
│  RFC content here... │  (same doc in both panes│
│                      │   by default; navigate  │
│  (LEFT PANE)         │   to different content) │
│                      │  (RIGHT PANE)           │
└──────────────────────┴─────────────────────────┘
     ⌘⌥← focus left        ⌘⌥→ focus right
```

The divider is draggable. Double-click the divider to reset to 50/50.
⌘⇧E again closes the right pane (right pane's active tab merges into left).

**Cross-pane actions:**
```
⌘⌥→         Move current tab to right pane
⌘⌥←         Move current tab to left pane
Drag tab    Drag across the divider to move tab to other pane
⌘⌥⇧N       Open new page in opposite pane
```

**Split view use cases:**
```
Combination              How to open
──────────────────────────────────────────────────────────────────────
RFC + Canvas             Open RFC → ⌘⇧E → ⌘⇧W in right pane
Issue + Doc              Open issue → ⌘-click a linked doc
Note + Note              Open note → ⌘⇧E → ⌘K second note → ⌘⇧Enter
Issue + Kanban           Open board → ⌘-click issue (preview in split)
Snippet + Note           Open snippet → ⌘⇧E → navigate to note
```

---

## 12. Full Keyboard Shortcut Reference

### Global (work from any context)

```
Shortcut         Action
─────────────────────────────────────────────────────────────────────
⌘K               Open command palette
⌃⌘Space          Quick Capture overlay (OS-level global)
⌘⇧F             Global full-text search
⌘\               Toggle sidebar (collapse/expand)
⌘/               Toggle contextual panel (backlinks, details)
⌘⇧E             Toggle split view
⌘[               Navigate back (history)
⌘]               Navigate forward (history)

⌘1               Go to Notes module
⌘2               Go to Issues module
⌘3               Go to Canvas module
⌘4               Go to Snippets module
⌘5               Go to Knowledge Graph

⌘T               New tab
⌘W               Close current tab
⌘⇧[             Previous tab
⌘⇧]             Next tab
⌘⌥[             Move tab left
⌘⌥]             Move tab right
⌘⌥→             Move current tab to right pane (split view)
⌘⌥←             Move current tab to left pane (split view)

⌘N               New page (in current project context)
⌘⇧N             New issue (in current project context)
⌘⇧S             New snippet
⌘⇧W             New canvas
⌘⇧I             Create issue from selection (editor context)
⌘⇧L             Create wikilink from selection (editor context)

⌘⌥S             Focus sidebar
⌘⌥P             Focus contextual panel
⌘⌥M             Focus main content area

⌘,               Open preferences
⌘?               Open keyboard shortcuts reference
⌘R               Reload (development only)
```

### Editor

```
Shortcut         Action
─────────────────────────────────────────────────────────────────────
⌘B               Bold
⌘I               Italic
⌘U               Underline
⌘⇧X             Strikethrough
⌘E               Inline code
⌘⇧H             Highlight (cycle colors)
⌘⇧M             Inline comment
⌘K               Insert/edit link (with selection) or open palette
[[               WikiLink picker

/                Block insert menu (at start of line)
⌘Enter           Confirm inline action / create new block below
⌘⇧Enter         Confirm and stay / create new block above

⌘⌥↑             Move block up
⌘⌥↓             Move block down
⌘D               Duplicate block
⌘⌫             Delete block
Tab              Indent / nest block
⇧Tab            Unindent / unnest block

⌘⇧C             Copy block reference (devos:// URI)
⌘⇧V             Paste as transclusion (embed reference)
⌘⌥T             Add tag to current page

⌘Z               Undo
⌘⇧Z             Redo

⌘A               Select all in current block → select all blocks
Escape           Blur current block → select parent → blur page
```

### Issue Board (board focused)

```
Shortcut         Action
─────────────────────────────────────────────────────────────────────
J                Next issue (down)
K                Previous issue (up)
H                Previous column (kanban)
L                Next column (kanban)
Space            Toggle issue preview inline
Enter            Open issue (full page, in current tab)
⌘Enter           Open issue in new tab
⌘⇧Enter         Open issue in split view

N                New issue (in current column/context)
E                Edit issue title inline
S                Change status (opens status picker)
P                Change priority (opens priority picker)
A                Change assignee (opens assignee picker)
L                Edit labels
M                Move to sprint (opens sprint picker)
C                Copy issue link
X                Toggle select (for bulk operations)
⌘A               Select all visible issues
D                Duplicate issue
⌫               Delete issue (undo toast, 5s)

G then L         Go to list view
G then K         Go to kanban view
G then T         Go to timeline view
G then B         Go to backlog
G then S         Go to current sprint board
G then M         Go to my issues
```

### Canvas (canvas focused)

```
Shortcut         Action
─────────────────────────────────────────────────────────────────────
V                Select tool
H                Hand/pan tool
R                Rectangle
E                Ellipse
D                Diamond
A                Arrow / connector
T                Text
P                Pencil / freehand draw
L                Line (straight)
S                Sticky note
Space + drag     Pan (temporary hand, works in any tool)

⌘A               Select all
Escape           Deselect / cancel
⌫ / Del         Delete selected
⌘D               Duplicate selected
⌘G               Group selected
⌘⇧G             Ungroup
⌘L               Lock selected
⌘⇧L             Unlock selected

⌘]               Bring forward
⌘[               Send backward
⌘⇧]             Bring to front
⌘⇧[             Send to back

⌘+               Zoom in
⌘-               Zoom out
⌘0               Fit all (or fit selection)
⌘⇧0             Reset zoom to 100%

⌘Z               Undo
⌘⇧Z             Redo
⌘E               Export (SVG/PNG)
⌘F               Find object by label

F                Focus / zoom to selection
```

### Snippet Library (snippet view focused)

```
Shortcut         Action
─────────────────────────────────────────────────────────────────────
J / K            Navigate snippets
C                Copy snippet to clipboard
I                Insert snippet at editor cursor
Enter            Open snippet detail
E                Edit snippet
D                Duplicate snippet
★ / F            Toggle pin (starred)
T                Edit tags
⌘⌫             Delete snippet
```

### Command Palette (palette open)

```
Shortcut         Action
─────────────────────────────────────────────────────────────────────
↑ / ↓            Navigate results
Enter            Open / execute selected
⌘Enter           Open in new tab
⌘⇧Enter         Open in split view
Tab              Filter by next type (All → Pages → Issues → …)
⇧Tab            Filter by previous type
→                Expand inline preview of selected item
Escape           Close palette
⌘K               Close palette (toggle)
⌘⌫             Clear query
```

---

## 13. Interaction Patterns & Micro-UX

### Optimistic Updates

All mutations update the UI instantly. The sequence is:
1. User performs action (e.g., changes issue status to Done).
2. UI updates immediately (kanban card moves, status badge changes).
3. Rust IPC call dispatches in background.
4. If IPC succeeds: Zustand confirmed. No visual change (already correct).
5. If IPC fails: Zustand rolls back. Toast appears: "Couldn't save change. Retry?"

**There is never a loading spinner for user-initiated mutations.**

---

### Toast System

Toasts appear bottom-right. Stacked if multiple. Auto-dismiss after 4 seconds.
Hover pauses auto-dismiss.

```
Types:
  ✅ Success     "Issue created  ·  Open →"
  ℹ️  Info        "Copied to clipboard"
  ⚠️  Warning     "3 changes pending sync (offline)"
  ❌ Error       "Couldn't save  ·  Retry →"
  ↩ Undo        "Issue deleted  ·  Undo  (4s remaining)"
```

Rules:
- Never show a toast for an action the user explicitly requested with immediate
  visual feedback (e.g., don't toast "Saved" on every autosave — the status bar
  shows save state).
- Always show a toast for background operations completing (sync, export, import).
- Always show a toast with an Undo action for any destructive operation.
- Stack limit: 3 toasts visible at once. Oldest dismissed first when limit reached.

---

### Hover Previews

Hovering any wikilink `[[RFC-021]]` or issue chip `[PRJ-142]` shows a preview
popover after a 400ms delay:

```
Hovering [[RFC-021]]:
┌──────────────────────────────────────────────────────┐
│  📄 RFC-021: JWT Token Strategy                      │
│  Status: Final  ·  backend-api                       │
│  Updated 2 days ago by @caio                         │
│  ─────────────────────────────────────────────────  │
│  JWT tokens should use rotation-based refresh to     │
│  minimize the attack surface of long-lived tokens... │
│  ─────────────────────────────────────────────────  │
│  7 backlinks  ·  [Open →]  [Open in split →]        │
└──────────────────────────────────────────────────────┘
```

Hovering delays:
- WikiLinks / chips: 400ms (intentional — avoid popover spam while reading)
- Sidebar items: 600ms
- Canvas embedded cards: 300ms (user expects more interactivity on canvas)

---

### Drag and Drop

**Supported drag targets:**
```
Source                 Target                      Result
────────────────────────────────────────────────────────────────────────
Sidebar page           Sidebar project             Move page to project
Sidebar page           Another sidebar page        Nest as child page
Kanban card            Kanban column               Change issue status
Kanban card            Sprint in sidebar           Move to sprint
Issue list row         Sprint in sidebar           Move to sprint
Block in editor        Another position            Reorder block
Tab                    Tab bar                     Reorder tab
Tab                    Split divider               Move to other pane
Attachment             Editor                      Insert as image/file block
Canvas object          Canvas                      Reposition (native)
```

**Drag feedback:**
- Ghost preview follows cursor during drag.
- Valid drop targets highlight in indigo.
- Invalid drop targets show no highlight (drop is ignored, no error).
- Keyboard alternative always exists for every drag operation.

---

### Inline Editing

Everything in DevOS is inline editable with a single click or focus. Rules:

- **No Edit button anywhere in the application.** If something looks like text,
  clicking it starts editing it.
- **Page title**: Click to edit. Enter or blur to commit.
- **Issue title**: Click to edit. Enter or blur to commit.
- **Issue metadata fields** (status, priority, etc.): Click to open a picker.
  Selection commits immediately.
- **Tags**: Click a tag chip to remove it. Click the `+` to add.
- **Snippet title**: Click to edit inline.

The rule: **affordance is visual proximity to a cursor, not a button.**

---

### Empty States

Every empty state is actionable and helpful:

```
Empty project (no pages):
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│              📄  No pages yet                               │
│                                                              │
│     Start with a note, an RFC, or a runbook.                │
│                                                              │
│     [⌘N  Write a note]   [New RFC]   [New Runbook]          │
│                                                              │
│     Or press ⌘K to jump to anything in your workspace.     │
│                                                              │
└──────────────────────────────────────────────────────────────┘

Empty backlog:
┌──────────────────────────────────────────────────────────────┐
│              ✅  Backlog is empty                            │
│     Everything is either in a sprint or done.               │
│     [⌘⇧N  Add issue]                                       │
└──────────────────────────────────────────────────────────────┘

Empty search:
┌──────────────────────────────────────────────────────────────┐
│  No results for "redis pool"                                 │
│                                                              │
│  [N  Create page "redis pool"]                              │
│  [!  Create issue "redis pool"]                             │
│  [⌘⇧S  Create snippet "redis pool"]                       │
└──────────────────────────────────────────────────────────────┘
```

---

### Focus Ring

DevOS uses a custom focus ring: 2px solid #6366F1 (indigo accent) with 2px offset.
Visible on all focusable elements (keyboard navigation). Hidden when using mouse
(`:focus-visible` CSS pseudo-class used throughout).

---

### Scroll Behavior

- **Editor**: Smooth scroll, cursor always centered ±2 lines.
- **Issue list**: Virtual scrolling for 1000+ items. Scroll position preserved on
  tab switch.
- **Sidebar**: Standard scroll. Sidebar tree auto-scrolls to reveal active page.
- **Canvas**: Pan (not scroll). Scroll wheel = zoom.
- **Command palette**: Custom scroll (no scrollbar visible, but still scrollable).

---

## 14. Accessibility Model

DevOS targets WCAG 2.1 AA compliance for keyboard navigation. Visual-only users
(mouse, touch) are supported but not the primary optimization target.

### Keyboard Navigation Map

Every part of the application is reachable via keyboard:

```
Region                  Focus entry shortcut     Internal navigation
──────────────────────────────────────────────────────────────────────
Sidebar                 ⌘⌥S                     ↑↓ to navigate, → to expand,
                                                 ← to collapse, Enter to open
Main content            ⌘⌥M                     Depends on module (editor/board/canvas)
Contextual panel        ⌘⌥P                     ↑↓ through backlinks
Tab bar                 ⌘⌥T (undocumented)      ←→ to switch tabs, ⌫ to close
Status bar              (not focusable — read-only)
Command palette         ⌘K                      ↑↓ to navigate results
```

### Screen Reader Support

ARIA live regions are used for:
- Toast notifications (`role="status"`, `aria-live="polite"`)
- Save state changes (`aria-live="polite"`)
- Sync state changes (`aria-live="polite"`)
- Error messages (`role="alert"`, `aria-live="assertive"`)

Editor content uses ProseMirror's built-in ARIA support (contenteditable with
appropriate role="textbox" and aria-label on the editor container).

Issue board columns use `role="group"` with `aria-label="In Progress (3 issues)"`.
Kanban cards use `role="article"` with a complete `aria-label` including
title, status, priority, and assignee.

---

## 15. Error States & Edge Cases

### Sync Conflict (metadata)

If two devices change the same issue's status simultaneously:
- Yjs LWW (Last-Write-Wins) resolves automatically based on logical clock.
- No user-visible conflict. The "most recent" write wins.
- The losing change is logged in `issue_history` with a `conflict_resolved` verb.
- Status bar shows no error. This is silent and correct by design.

### Sync Conflict (document content)

Yjs CRDT handles all document content conflicts. Two users editing the same
paragraph simultaneously results in merged text — both edits preserved, interleaved
by character position. This is the same behavior as Google Docs.

There are no "merge conflicts" in document content. This is the core value of Yjs.

### Offline with pending changes

```
Status bar: ⚠ Offline (23 pending)

Behavior:
- All reads and writes continue normally.
- The sync_queue accumulates operations.
- On reconnection: queue flushes in order (FIFO).
- If a queued operation fails (e.g., entity was deleted remotely):
  - A toast appears: "3 operations couldn't sync. Review →"
  - Clicking "Review" shows a simple diff of conflicting operations.
  - User can choose: keep local / keep remote / keep both.
```

### App Crash Recovery

On next launch after a crash:
- Rust detects the last session was not cleanly closed (via a heartbeat file).
- A recovery prompt appears: "DevOS didn't close cleanly. Some recent changes
  may not have been saved. Review recovered changes?"
- Any Yjs updates that were in-memory but not committed to SQLite are shown
  as recoverable (if the WAL journal survived, which is almost always the case).
- User can accept all recovered changes (default) or discard.

### Database Corruption

If SQLite detects corruption on open:
- Rust shows a native OS dialog (before the WebView loads):
  "DevOS database appears to be damaged. We can attempt repair or restore from
  backup. [Attempt repair] [Restore from backup] [Open in safe mode]"
- Safe mode: read-only access to the Markdown files (which are the ground truth).
- Repair: runs SQLite's built-in integrity check and attempts WAL recovery.
- Backup restore: list of cloud sync snapshots (if sync is enabled).

---

*This document covers the complete UX interaction model for DevOS v1.0 through v1.5.
For system architecture, see ARCHITECTURE.md. For the full product concept, see PRODUCT_CONCEPT.md.*