import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';

export type HistorySource = 'user' | 'ai' | 'system';

export interface FileChange { path: string; before: string | null; after: string | null }

export interface HistoryEvent {
  id: string;
  source: HistorySource;
  kind: string;
  label: string;
  changes: FileChange[];
  timestamp: number;
  /** restore point dir if created */
  restorePoint?: string;
}

interface HistoryState {
  events: HistoryEvent[];
  undoStack: HistoryEvent[];
  redoStack: HistoryEvent[];
  record: (e: Omit<HistoryEvent, 'id' | 'timestamp'>) => HistoryEvent;
  undo: (root: string) => Promise<HistoryEvent | null>;
  redo: (root: string) => Promise<HistoryEvent | null>;
  createRestorePoint: (root: string, label?: string) => Promise<string>;
  revertToRestorePoint: (restorePoint: string, root: string) => Promise<void>;
  clear: () => void;
}

let seq = 0;

async function readOrNull(path: string): Promise<string | null> { try { return await invoke<string>('read_text_file', { path }); } catch { return null; } }

export const useHistoryStore = create<HistoryState>((set, get) => ({
  events: [],
  undoStack: [],
  redoStack: [],

  record: (e) => {
    const ev: HistoryEvent = { ...e, id: `hist_${Date.now()}_${seq++}`, timestamp: Date.now() };
    set((s) => ({
      events: [...s.events, ev].slice(-1000),
      undoStack: [...s.undoStack, ev].slice(-500),
      redoStack: [],
    }));
    return ev;
  },

  undo: async (root: string) => {
    const stack = get().undoStack;
    const ev = stack[stack.length - 1];
    if (!ev) return null;
    // revert changes: write `before` back
    for (const c of ev.changes) {
      const target = abs(root, c.path);
      if (c.before == null) await invoke('remove_path', { path: target }).catch(() => {});
      else await invoke('write_text_file', { path: target, contents: c.before }).catch(() => {});
    }
    set((s) => ({ undoStack: s.undoStack.slice(0, -1), redoStack: [...s.redoStack, ev] }));
    return ev;
  },

  redo: async (root: string) => {
    const stack = get().redoStack;
    const ev = stack[stack.length - 1];
    if (!ev) return null;
    for (const c of ev.changes) {
      const target = abs(root, c.path);
      if (c.after == null) await invoke('remove_path', { path: target }).catch(() => {});
      else await invoke('write_text_file', { path: target, contents: c.after }).catch(() => {});
    }
    set((s) => ({ redoStack: s.redoStack.slice(0, -1), undoStack: [...s.undoStack, ev] }));
    return ev;
  },

  createRestorePoint: async (root: string, label = 'restore') => {
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const dest = `${root.replace(/[\\/]+$/, '')}${root.includes('\\') ? '\\' : '/'}.devplot\\restore\\${ts}_${label}`;
    await invoke('copy_dir_recursive', { from: root, to: dest }).catch(() => {});
    return dest;
  },

  revertToRestorePoint: async (restorePoint: string, root: string) => {
    // restore snapshot files back over project root
    await invoke('copy_dir_recursive', { from: restorePoint, to: root }).catch(() => {});
  },

  clear: () => set({ events: [], undoStack: [], redoStack: [] }),
}));

function abs(root: string, p: string): string {
  if (/^[a-zA-Z]:[\\/]/.test(p) || p.startsWith('/')) return p;
  return `${root.replace(/[\\/]+$/, '')}${root.includes('\\') ? '\\' : '/'}${p}`;
}

/** Record a file edit with before/after content. */
export async function recordFileEdit(opts: { source: HistorySource; label: string; kind?: string; root: string; path: string; before: string | null; after: string | null }): Promise<void> {
  useHistoryStore.getState().record({
    source: opts.source, kind: opts.kind ?? 'edit', label: opts.label,
    changes: [{ path: opts.path, before: opts.before, after: opts.after }],
  });
}

export { readOrNull };
