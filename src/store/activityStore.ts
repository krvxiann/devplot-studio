import { create } from 'zustand';

export type ActivityKind =
  | 'thinking' | 'tool-start' | 'tool-end' | 'file-read' | 'file-write' | 'file-delete'
  | 'dom' | 'css' | 'select' | 'open-file' | 'preview' | 'check' | 'skill' | 'message' | 'restore' | 'error';

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  /** short label */
  title: string;
  /** optional detail */
  detail?: string;
  /** current operation flag */
  status?: 'running' | 'done' | 'error';
  timestamp: number;
  /** skills active for this event */
  skills?: string[];
}

interface ActivityState {
  events: ActivityEvent[];
  add: (e: Omit<ActivityEvent, 'id' | 'timestamp'>) => string;
  update: (id: string, patch: Partial<ActivityEvent>) => void;
  clear: () => void;
}

let seq = 0;

export const useActivityStore = create<ActivityState>((set) => ({
  events: [],
  add: (e) => {
    const id = `act_${Date.now()}_${seq++}`;
    set((s) => ({ events: [...s.events, { ...e, id, timestamp: Date.now() }].slice(-1000) }));
    return id;
  },
  update: (id, patch) => set((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
  clear: () => set({ events: [] }),
}));
