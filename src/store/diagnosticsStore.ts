import { create } from 'zustand';
import type { Diagnostic, DiagnosticKind } from '@/modules/diagnostics/types';

interface DiagnosticsState {
  items: Diagnostic[];
  add: (d: Omit<Diagnostic, 'id' | 'timestamp'>) => void;
  clear: () => void;
  clearPreview: () => void;
}

let seq = 0;

export const useDiagnosticsStore = create<DiagnosticsState>((set) => ({
  items: [],
  add: (d) =>
    set((s) => ({
      items: [
        ...s.items,
        { ...d, id: `diag_${Date.now()}_${seq++}`, timestamp: Date.now() },
      ].slice(-500),
    })),
  clear: () => set({ items: [] }),
  clearPreview: () => set((s) => ({ items: s.items.filter((i) => i.source !== 'preview') })),
}));

/** Map injected preview message types to diagnostics. */
export function mapPreviewMessage(msg: {
  type: string;
  message?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  stack?: string;
}): Omit<Diagnostic, 'id' | 'timestamp'> | null {
  const message = msg.message ?? '';
  switch (msg.type) {
    case 'js-error':
      return { kind: 'js-error', message, filename: msg.filename, lineno: msg.lineno, colno: msg.colno, stack: msg.stack, source: 'preview' };
    case 'unhandledrejection':
      return { kind: 'unhandledrejection', message, source: 'preview' };
    case 'console-warning':
      return { kind: 'console-warning', message, source: 'preview' };
    case 'console-error':
      return { kind: 'console-error', message, source: 'preview' };
    default:
      return null;
  }
}

export function makeDiagnostic(kind: DiagnosticKind, message: string, source: Diagnostic['source']): Omit<Diagnostic, 'id' | 'timestamp'> {
  return { kind, message, source };
}
