import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import type { DpElement, LayerNode } from './types';

interface VisualEditorState {
  editing: boolean;
  selected: DpElement | null;
  tree: LayerNode | null;
  iframeWindow: Window | null;
  currentFile: string | null;
  dirty: boolean;

  setIframe: (w: Window | null) => void;
  setCurrentFile: (path: string | null) => void;
  setEditing: (on: boolean) => void;
  selectBySelector: (selector: string) => void;
  clearSelection: () => void;
  /** apply a command to a selector (defaults to current selection) */
  apply: (selector: string | null, cmd: { command: string; [key: string]: unknown }) => void;
  setStyle: (prop: string, value: string) => void;
  setAttribute: (name: string, value: string | null) => void;
  setText: (value: string) => void;
  setId: (value: string) => void;
  addClass: (name: string) => void;
  removeClass: (name: string) => void;
  removeSelected: () => void;
  duplicateSelected: () => void;
  insertHtml: (html: string, parentSelector?: string) => void;
}

let listening = false;

export const useVisualEditorStore = create<VisualEditorState>((set, get) => ({
  editing: false,
  selected: null,
  tree: null,
  iframeWindow: null,
  currentFile: null,
  dirty: false,

  setIframe: (w) => { set({ iframeWindow: w }); ensureListening(); },
  setCurrentFile: (path) => set({ currentFile: path }),

  setEditing: (on) => {
    set({ editing: on });
    void invoke('set_reload_enabled', { enabled: !on }).catch(() => {});
    postToPreview(get().iframeWindow, { command: 'setEditing', value: on });
  },

  selectBySelector: (selector) => postToPreview(get().iframeWindow, { command: 'select', selector }),
  clearSelection: () => { set({ selected: null }); postToPreview(get().iframeWindow, { command: 'highlight', selector: '' }); },

  apply: (selector: string | null, cmd) => postToPreview(get().iframeWindow, { ...cmd, selector: selector ?? get().selected?.selector ?? null }),

  setStyle: (prop, value) => {
    const sel = get().selected?.selector;
    if (sel) postToPreview(get().iframeWindow, { command: 'setStyle', selector: sel, prop, value });
  },
  setAttribute: (name, value) => {
    const sel = get().selected?.selector;
    if (sel) postToPreview(get().iframeWindow, { command: 'setAttribute', selector: sel, name, value });
  },
  setText: (value) => {
    const sel = get().selected?.selector;
    if (sel) postToPreview(get().iframeWindow, { command: 'setText', selector: sel, value });
  },
  setId: (value) => {
    const sel = get().selected?.selector;
    if (sel) postToPreview(get().iframeWindow, { command: 'setId', selector: sel, value });
  },
  addClass: (name) => {
    const sel = get().selected?.selector;
    if (sel && name) postToPreview(get().iframeWindow, { command: 'addClass', selector: sel, name });
  },
  removeClass: (name) => {
    const sel = get().selected?.selector;
    if (sel) postToPreview(get().iframeWindow, { command: 'removeClass', selector: sel, name });
  },
  removeSelected: () => {
    const sel = get().selected?.selector;
    if (sel) { postToPreview(get().iframeWindow, { command: 'remove', selector: sel }); set({ selected: null }); }
  },
  duplicateSelected: () => {
    const sel = get().selected?.selector;
    if (sel) postToPreview(get().iframeWindow, { command: 'duplicate', selector: sel });
  },
  insertHtml: (html, parentSelector) => {
    postToPreview(get().iframeWindow, { command: 'insert', parentSelector: parentSelector ?? get().selected?.selector ?? undefined, html });
  },
}));

function postToPreview(w: Window | null, cmd: Record<string, unknown>) {
  if (!w) return;
  w.postMessage({ __devplot: true, type: 'dp-command', ...cmd }, '*');
}

function ensureListening() {
  if (listening) return;
  listening = true;
  window.addEventListener('message', (e: MessageEvent) => {
    const d = e.data as { __devplot?: boolean; type?: string; element?: DpElement; tree?: LayerNode; html?: string } | null;
    if (!d || d.__devplot !== true) return;
    const store = useVisualEditorStore;
    switch (d.type) {
      case 'selected':
        store.setState({ selected: d.element ?? null });
        break;
      case 'tree':
        store.setState({ tree: d.tree ?? null });
        break;
      case 'dom-changed': {
        const dd = d as { tree?: LayerNode; selected?: DpElement | null; html?: string };
        store.setState({
          tree: dd.tree ?? store.getState().tree,
          selected: dd.selected ?? store.getState().selected,
          dirty: true,
        });
        const file = store.getState().currentFile;
        if (dd.html && file) void persist(file, dd.html);
        break;
      }
      default:
        break;
    }
  });
}

async function persist(path: string, html: string) {
  try {
    let before: string | null = null;
    try { before = await invoke<string>('read_text_file', { path }); } catch { before = null; }
    await invoke('write_text_file', { path, contents: html });
    if (before !== html) {
      const { useHistoryStore } = await import('@/modules/history/historyStore');
      useHistoryStore.getState().record({ source: 'user', kind: 'dom', label: 'Visual edit', changes: [{ path, before, after: html }] });
    }
  } catch { /* ignore */ }
}
