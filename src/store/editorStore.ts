import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import { languageFor, isBinaryExt } from '@/modules/editor/language';

export interface OpenFile {
  path: string;
  name: string;
  language: string;
  content: string;
  savedContent: string;
  dirty: boolean;
  readOnly?: boolean;
}

interface EditorState {
  openFiles: OpenFile[];
  activePath: string | null;
  openFile: (path: string) => Promise<void>;
  closeFile: (path: string) => void;
  setActive: (path: string) => void;
  updateContent: (path: string, content: string) => void;
  save: (path: string) => Promise<void>;
  saveActive: () => Promise<void>;
  revert: (path: string) => void;
}

function nameOf(path: string): string { return path.split(/[\\/]/).pop() ?? path; }

export const useEditorStore = create<EditorState>((set, get) => ({
  openFiles: [],
  activePath: null,

  openFile: async (path: string) => {
    const existing = get().openFiles.find((f) => f.path === path);
    if (existing) { set({ activePath: path }); return; }
    if (isBinaryExt(path)) return; // binary not editable in Monaco
    let content = '';
    try { content = await invoke<string>('read_text_file', { path }); } catch { content = ''; }
    const file: OpenFile = {
      path,
      name: nameOf(path),
      language: languageFor(path),
      content,
      savedContent: content,
      dirty: false,
    };
    set((s) => ({ openFiles: [...s.openFiles, file], activePath: path }));
  },

  closeFile: (path) =>
    set((s) => {
      const openFiles = s.openFiles.filter((f) => f.path !== path);
      const activePath = s.activePath === path ? (openFiles[openFiles.length - 1]?.path ?? null) : s.activePath;
      return { openFiles, activePath };
    }),

  setActive: (path) => set({ activePath: path }),

  updateContent: (path, content) =>
    set((s) => ({
      openFiles: s.openFiles.map((f) => (f.path === path ? { ...f, content, dirty: content !== f.savedContent } : f)),
    })),

  save: async (path) => {
    const file = get().openFiles.find((f) => f.path === path);
    if (!file) return;
    const before = file.savedContent;
    try {
      await invoke('write_text_file', { path, contents: file.content });
      set((s) => ({ openFiles: s.openFiles.map((f) => (f.path === path ? { ...f, savedContent: f.content, dirty: false } : f)) }));
      if (before !== file.content) {
        const { useHistoryStore } = await import('@/modules/history/historyStore');
        useHistoryStore.getState().record({ source: 'user', kind: 'edit', label: `Edit ${file.name}`, changes: [{ path, before, after: file.content }] });
      }
    } catch { /* surfaced by caller */ }
  },

  saveActive: async () => { const p = get().activePath; if (p) await get().save(p); },

  revert: (path) => set((s) => ({ openFiles: s.openFiles.map((f) => (f.path === path ? { ...f, content: f.savedContent, dirty: false } : f)) })),
}));
