# DevPlot Studio

Visual Web Development Environment — local, modular, AI-augmented.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Develop

```powershell
npm install
npm run tauri:dev      # Windows: wraps MSVC env automatically
```

## Verify

```powershell
npm run typecheck     # tsc -b
npm run build         # tsc -b && vite build
# cargo check / tauri build must run inside the MSVC environment (Windows):
cmd /c 'C:\Temp\opencode\tauri-msvc.cmd build'
```

## Stack

Tauri 2 · Rust · React 19 · TypeScript · Tailwind CSS v4 · Zustand · Monaco (Phase 5) · Lucide.
Local-first; no required cloud. UI languages: **Русский + English**.
