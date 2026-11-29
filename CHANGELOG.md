# Changelog

All notable changes to **DevPlot Studio** are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/); versioning follows [Semantic Versioning](https://semver.org/).

## [0.1.0] — 2026-11-30

First stable build. Local-first Visual Web Development Environment.

### Added
- **Phase 1 Foundation**: Tauri 2 + Rust + React 19 + TypeScript + Tailwind v4 + Zustand; routing; AppShell; resizable/collapsible/persisted panels; Settings; dark default; **i18n ru/en**; persistence; Rust FS commands.
- **Phase 2 Project System**: create/open/recent/rename/duplicate/remove projects; safe ZIP import; import existing site; **8 real templates**; local registry; file tree; type detection.
- **Phase 3 Preview Engine**: std-only Rust HTTP server; real site in sandboxed iframe; MIME; SPA fallback; **SSE live reload**; injected error/console agent; diagnostics; responsive; pop-out; reload; Vite spawn.
- **Phase 4 Visual Editor**: real DOM; in-page agent + postMessage; selection; inspector (Layout/Typography/Appearance/Advanced + arbitrary CSS); Layers↔DOM; insert/duplicate/delete/move; style/attr/text/id/class; persist to source.
- **Phase 5 Code Editor**: **Monaco** lazy; real files; tabs; multi-file; save; format; completion; diagnostics; project search; **Visual/Code/Split**; sync.
- **Phase 6 Components & Assets**: component system (built-in + custom + categories + editable + reuse); Assets manager.
- **Phase 7 AI Engine**: provider abstraction; **Rust `ai_http`**; LM Studio + local OpenAI-compatible + OpenAI + Anthropic + Google + OpenRouter + custom; endpoint/key/model/params; connection test; model list; capability detection; offline local; modes; project indexing + relevant-file context; persisted profiles.
- **Phase 8 AI Agent + DevPlot Skills**: agent loop + tool calling + sandbox + restore point + **Activity Timeline**; agent tools; **SKILL.md**; registry/loader/resolver/context-builder/validator/importer/editor; **7 built-ins**; custom + import + enable/disable + progressive loading + priority + no permission escalation + Skills Manager + Skill Activity.
- **Phase 9 Finalization**: **History** (undo/redo, user/AI, restore, revert); **Import/Export** (folder, ZIP, static, original structure); **Plugin System** (typed); security; performance; tests (Vitest + cargo test); build.
- **Russian + English** UI.

### Known limitations
- Visual drag/resize + snapping and drag-reorder are partial.
- Responsive `@media` editing + breakpoint-specific style view are not implemented.
- AI providers are implemented but not runtime-tested against a live model in CI.
- Git/GitHub/Pages integration inside the app is not yet a built-in feature (repo + releases done externally).
- See `docs/ARCHITECTURE.md`.

[0.1.0]: https://github.com/krvxiann/devplot-studio/releases/tag/v0.1.0
