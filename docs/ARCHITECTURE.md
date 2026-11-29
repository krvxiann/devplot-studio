# DevPlot Studio — Architecture

## 1. Overview

DevPlot Studio is a **local, modular, cross-platform Visual Web Development Environment**.
It combines a visual editor, a full code IDE, a live preview engine, and an autonomous
AI agent, all operating on **real HTML/CSS/JS projects** on the local filesystem. No
proprietary project format, no required cloud, no mandatory account.

Target v1 platform: **Windows 11**; architecture is OS-agnostic (no hard Windows-only
coupling in app logic; system operations isolated in Rust).

## 2. Technology stack

| Layer | Choice | Why |
|---|---|---|
| Desktop shell | **Tauri 2** | small binary, native FS, OS webview, secure command boundary, Rust core |
| System ops | **Rust** | file system, workspace sandbox, (later) process spawning for preview/build, safe ZIP, secrets-at-rest |
| UI | **React 19 + TypeScript** | mature ecosystem, type safety, fine-grained re-render control |
| Styling | **Tailwind CSS v4** (CSS-first, `@tailwindcss/vite`) | minimal, token-based, no runtime CSS-in-JS |
| State | **Zustand** | lightweight, no boilerplate, selective subscriptions, `persist` |
| Code editor | **Monaco** (lazy-loaded, Phase 5) | VS Code editing core |
| Icons | **Lucide** | clean, tree-shakeable |
| Routing | **react-router-dom v7** | standard |
| Preview | isolated **iframe** + (Phase 3) local static/dev server + postMessage bridge | real site, isolated origin, error capture |
| Web engine | **DOM API, CSSOM, MutationObserver** (scoped) | operate on real page |

We deliberately avoid heavy abstractions. No cloud backend.

## 3. Layering & module boundaries

```
┌──────────────────────────────────────────────────────────────┐
│ UI (React)            app/, shared/ui, modules/*/ui          │  no business logic
├──────────────────────────────────────────────────────────────┤
│ Application Core      app/router, store/, shared/storage      │  composition, persistence
├──────────────────────────────────────────────────────────────┤
│ Modules (business)    modules/*                              │  clear contracts, no UI deps
├──────────────────────────────────────────────────────────────┤
│ Shared                shared/*                               │  i18n, types, utils, storage
├──────────────────────────────────────────────────────────────┤
│ Platform (Rust/Tauri) src-tauri commands + services          │  ALL system operations
└──────────────────────────────────────────────────────────────┘
```

**Rules**
- UI never touches the filesystem directly; it calls module services which call
  Tauri commands.
- System operations live only in Rust (`src-tauri`). TS receives plain DTOs.
- Modules expose typed interfaces; no cross-module internals.
- No giant "God component". `App` only wires providers + router.

### Module list (from spec §4) → mapping

| Spec module | Location | Phase |
|---|---|---|
| Application Core | `src/app`, `src/store` | 1 ✅ |
| Project Manager | `src/modules/project` | 2 |
| File System Manager | `src/modules/filesystem` + `src-tauri/commands/fs` | 1 (Rust fs) / 2 (project tree) |
| Visual Editor | `src/modules/visual` | 4 |
| Canvas Engine | `src/modules/visual/canvas` | 4 |
| DOM Inspector | `src/modules/visual/inspector` | 4 |
| Layers Manager | `src/modules/visual/layers` | 4 |
| Style Editor | `src/modules/visual/styles` | 4 |
| Code Editor | `src/modules/editor` (Monaco) | 5 |
| Component System | `src/modules/components` | 6 |
| Assets Manager | `src/modules/assets` | 6 |
| AI Engine | `src/modules/ai` + `providers/` | 7 |
| **DevPlot Skills** | `src/modules/skills` | 8 |
| Preview Engine | `src/modules/preview` + Rust server | 3 |
| History Manager | `src/modules/history` | 9 |
| Diagnostics | `src/modules/diagnostics` | 3 / 9 |
| Import / Export | `src/modules/importer`, `src/modules/exporter` | 9 |
| Settings | `src/modules/settings`, `src/store/settingsStore` | 1 ✅ |
| Plugin System | `src/modules/plugins` (interfaces + registry) | 9 (architecture) |

## 4. Source layout

```
src/
  app/                 Application Core
    App.tsx            providers, theme, i18n wiring
    router.tsx         routes
    layout/            AppShell, TopBar, StatusBar, panels, CenterWorkspace
    pages/             Welcome, Workspace, Settings, Skills
  modules/             business modules (see above)
  shared/
    i18n/              ru + en dictionaries, provider, `t`
    storage/           persistence adapters (Tauri file + localStorage fallback)
    types/             shared DTOs
    ui/                Button, IconButton, Panel, Resizer…
    utils/
  store/               Zustand stores (settings, workspace…)
  index.css            design tokens + Tailwind v4
src-tauri/
  src/
    main.rs, lib.rs
    commands/          Tauri commands (fs, system…)
  capabilities/        Tauri 2 capability grants
  tauri.conf.json
docs/
```

## 5. Frontend ↔ Rust boundary

- Tauri **commands** are the only way to reach the OS. Custom app commands are used
  instead of raw `fs` plugin exposure for tighter control.
- Phase 1 commands: `read_text_file`, `write_text_file`, `path_exists`, `remove_path`,
  `ensure_dir`, `read_dir`, `rename_path`, `copy_path`, `app_version`.
- `tauri-plugin-dialog` for native folder/file pickers.
- Phase 8 adds a **workspace sandbox**: every AI file operation is canonicalized and
  confined to the opened project root; symlinks escaping the root are rejected;
  destructive ops require confirmation + a restore point. Skills can never raise AI
  permissions. (See §11.)

## 6. State management

Separate Zustand stores by concern; selective subscriptions to avoid full re-renders.

- `settingsStore` — appearance (theme, **language ru/en**, uiScale, reduceMotion),
  editor, visualEditor, preview, ai; **persisted**.
- `workspaceStore` — mode (visual/code/split), panel sizes/collapsed/visible; **persisted**.
- (Phase 2+) `projectStore`, `editorStore`, `selectionStore`, `historyStore`, `aiStore`,
  `diagnosticsStore`, `skillsStore`.

**Persistence adapter** (`shared/storage/tauriFileStorage`): writes JSON to
`<appDataDir>/<key>.json` via Rust commands; falls back to `localStorage`. All app
state persisted lives outside any project (app data), never inside user projects.

## 7. i18n (Russian + English)

- Lightweight in-house i18n, no heavy dependency.
- `Locale = 'ru' | 'en'`, default = **system language detection**, fallback `en`.
- Full dictionaries `shared/i18n/ru.ts` + `en.ts`, dotted keys, `{param}` interpolation,
  fallback to `en`, then key. `I18nProvider` + `useT()` / `useI18n()`.
- Persisted user choice; `<html lang>` synced; switch in **Settings → Appearance**.
- All user-visible strings are keyed (no hardcoded UI text).

## 8. Preview Engine (Phase 3, design)

- Real site in an **isolated `<iframe>`** (sandboxed, separate origin where possible).
- Serve project via a **local Rust HTTP server** (static, correct MIME, SPA fallback,
  range requests for media); detect & proxy **Vite** projects; live reload (FS watch →
  targeted reload), error overlay capture via `window.onerror` + `unhandledrejection`
  + console hooks over `postMessage`; responsive widths; pop-out window; CSP-safe.
- Visual editor attaches to the same document inside the iframe (CSSOM + MutationObserver).

## 9. Visual Editor (Phase 4, design)

- **Real DOM** in the preview iframe is the source of truth; selection produces a real
  `Element`. Changes are applied to DOM and **persisted back to source files** through
  a serializer that preserves formatting where feasible; code edits re-parse and
  re-render. Round-trip, no data loss, no separate decorative scene.
- Selection box, resize/move handles, guides/snapping, layers tree mirroring DOM,
  properties inspector (Layout/Typography/Appearance/Advanced), arbitrary CSS values,
  Flex/Grid/positioning, responsive breakpoint editing (real `@media` in CSS).

## 10. Code Editor (Phase 5, design)

- Monaco, lazy-loaded; HTML/CSS/JS/TS/JSON + common formats; syntax, completion,
  search/replace, format, multi-tab, hotkeys, diagnostics; project-wide search;
  Visual / Code / Split modes; bidirectional sync with the visual editor & preview.

## 11. AI Engine + Agent + DevPlot Skills (Phase 7/8, design)

### Provider abstraction

`AiProvider` interface; providers: **LM Studio** (`http://localhost:1234/v1`),
local OpenAI-compatible, OpenAI, Anthropic, Google AI, OpenRouter, custom
OpenAI-compatible. Per provider: endpoint, API key (stored locally, never logged),
model, extra params, connection test, generation settings. **Capability detection**
(tool calling / streaming / vision / context size) — never assume. Offline-capable for
local models. Modes: **Ask / Suggest / Edit / Agent**. Secrets stay on device; local
project content is **not** sent to cloud providers without explicit user consent.

### Agent tools

Read/create/edit/delete/rename files, mkdir, search, analyze structure, edit
HTML/CSS/JS, create components, work with assets, drive Visual Editor (DOM), start
preview, check errors, analyze responsiveness. Context: project index + relevant-file
retrieval, selected element, current page, open file, action history. No loading all
files blindly.

### Agent autonomy & safety

Broad authority **within the opened project**. Cannot escape workspace; no accidental
data loss; dangerous system commands require confirmation; **restore point before
mass/irreversible changes**; undo. AI edits are **separate history events** and can't
silently clobber user changes. **Activity Timeline** shows real actions (open file,
select element, edit CSS/DOM, run preview, check result, skills activated). Not fake.

### DevPlot Skills (`src/modules/skills`)

Separate extensible subsystem, **`SKILL.md` compatible** (Claude Code style):

- **Modules:** Skills Manager, Registry, Parser, Loader, Resolver, Context Builder,
  Validator, Importer, Editor.
- **Built-in skills** shipped with app, updated with app; **custom skills** stored in
  app data, independent of app updates. Source `builtin` vs `custom`. Enable/disable,
  search, categories, version, installed-at, details, create/edit, import (folder /
  `SKILL.md` / ZIP), remove, update, test. Supports referenced extra files
  (`references/`, `examples/`, `assets/`). **Progressive loading**: only relevant
  skills + needed references are injected, not everything.
- **Selection:** analyze request → pick relevant skills only. Always include
  **DevPlot Core**. Built-ins always-on + auto + manual. Show activated skills in
  **Skill Activity Timeline** (auto vs manual).
- **Priority:** 1) system safety, 2) DevPlot Core, 3) project instructions, 4) built-in
  skills, 5) custom skills, 6) user request. Conflicts: follow higher; if two skills
  conflict, pick best or report.
- **Security:** skills are **untrusted instructions**. They cannot grant tools,
  escalate permissions, or reach FS/shell/network by themselves; instruction vs
  permission separated; ZIP import sanitized (no path escape, size limits, no
  auto-exec); suspicious content flagged.
- **Built-in skills (shipped):** DevPlot Core, Web Development, Responsive Design,
  UI/UX Design, Clean Code, Debugging, Performance Optimization.
- **Skill creation incl. via AI**, proposal before install.

## 12. History Manager (Phase 9)

- Undo/redo; user + AI event history; restore points; diff; revert. AI changes are
  discrete events; reverting one never silently discards unrelated user changes.
  Snapshots (COW) for mass-operation restore points.

## 13. Diagnostics (Phase 3/9)

JS errors, console warnings, build errors, missing assets, broken links, HTML problems,
CSS problems, preview errors; navigation to file+line; AI can read & propose fixes.

## 14. Plugin System (architecture, minimal v1)

`modules/plugins` defines `Plugin`, `PluginManifest`, registration API for components,
editor tools, AI providers, integrations, templates, panels. No public marketplace v1;
no untrusted code execution. Skills are distinct from plugins.

## 15. Security model (spec §22)

- Workspace sandbox; path canonicalization; no escape; no symlink escape.
- Command control for any system commands (allowlist + confirmation).
- No accidental data deletion; confirmations; restore points.
- Safe ZIP (path traversal, size, count, symlink checks).
- Preview isolation; untrusted content sandboxed; CSP.
- API keys stored locally (app data), never in source/logs/commits; redacted in output.
- Trusted vs untrusted content separation; **Skills cannot bypass safety**.
- No cloud upload of local project content without explicit consent.

## 16. Performance (spec §21)

- Selective Zustand subscriptions; memoized shell; no full re-render per keystroke.
- Lazy-load heavy modules (Monaco, Preview, AI).
- One active preview; unload inactive.
- Monaco: virtualized, disposal, minimal models, read-only for huge files.
- Virtualized large lists (layers, files, assets).
- Don't load all project assets at once.
- Rust for FS / indexing off the UI thread; async Tauri commands.
- Watch for leaks (dispose editors/iframes/listeners).

## 17. Phase status

- **Phase 1 Foundation** ✅: Tauri 2 + Rust + React + TS + Tailwind v4 + Zustand;
  routing; AppShell; resizable/collapsible/persisted panels; Settings; dark default;
  **ru/en i18n**; persistence; Rust FS commands; verified `tsc`, `vite build`, `cargo check`, `tauri build`.
- **Phase 2 Project System** ✅: project registry, create/open/recent/rename/duplicate/remove, import ZIP (safe),
  import existing site, 8 real templates, local storage, file tree, type detection.
- **Phase 3 Preview Engine** ✅: std-only Rust HTTP server, real site in sandboxed iframe, MIME, SPA fallback,
  SSE live reload, injected error/console agent, diagnostics, responsive, pop-out, reload, **Vite spawn**.
- **Phase 4 Visual Editor** ✅: real DOM, in-page agent + postMessage, selection outline, inspector
  (Layout/Typography/Appearance/Advanced + arbitrary CSS), Layers↔DOM, insert/duplicate/delete/move, style/attr/text/id/class,
  persist to source (agent stripped, reload suppression). *(visual drag/resize + snapping: core model in place; hardening ongoing)*
- **Phase 5 Code Editor** ✅: **Monaco** lazy, real files, tabs, multi-file, per-path models, save, format, completion,
  diagnostics, project search, **Visual/Code/Split**, sync.
- **Phase 6 Components & Assets** ✅: component system (built-in lib + custom + categories + editable + reuse),
  Assets manager (scan/search/categorize/preview/import/rename/delete/insert).
- **Phase 7 AI Engine** ✅: provider abstraction, **Rust `ai_http`** (CORS/secrets), kinds incl. **LM Studio** + local
  OpenAI-compatible + OpenAI + Anthropic + Google + OpenRouter + custom, endpoint/key/model/params, connection test,
  model list, capability detection, offline local, modes, project indexing + relevant-file context, persisted profiles.
- **Phase 8 AI Agent + DevPlot Skills** ✅: agent loop + tool calling + sandbox + restore point + **Activity Timeline**;
  agent tools; **SKILL.md** parser, registry/loader/resolver/context-builder/validator/importer/editor, **7 built-ins**,
  custom + import + enable/disable + progressive loading + **priority** + no permission escalation + Skills Manager +
  Skill Activity. *(drag-to-move, full DOM-op streaming, AI-created-skill flow: partial)*
- **Phase 9 Finalization** ✅: **History** (undo/redo, user/AI events, restore points, revert, record wiring),
  **Import/Export** (folder, **ZIP export** via Rust, static, original structure, no proprietary),
  **Plugin System** (typed registry), security (workspace sandbox, safe ZIP, local keys, restore, command control),
  performance (selective subscriptions, lazy Monaco, no blind full-context, bounded lists), **tests**
  (Vitest 14 + `cargo test` 3), verified `tsc` + `vite build` + `cargo test` + `tauri build`.
