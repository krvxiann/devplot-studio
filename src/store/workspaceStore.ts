import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { tauriFileStorage } from '@/shared/storage';

export type WorkspaceMode = 'visual' | 'code' | 'split';
export type PanelId = 'left' | 'right' | 'bottom' | 'ai';

export interface PanelState {
  /** px size along its docking axis */
  size: number;
  /** collapsed to zero-size */
  collapsed: boolean;
  /** hidden entirely */
  visible: boolean;
}

export interface WorkspaceState {
  mode: WorkspaceMode;
  panels: Record<PanelId, PanelState>;
  setMode: (mode: WorkspaceMode) => void;
  setPanelSize: (id: PanelId, size: number | ((current: number) => number)) => void;
  setPanelCollapsed: (id: PanelId, collapsed: boolean) => void;
  togglePanel: (id: PanelId) => void;
  toggleCollapsed: (id: PanelId) => void;
  resetLayout: () => void;
}

const DEFAULT_PANELS: Record<PanelId, PanelState> = {
  left: { size: 260, collapsed: false, visible: true },
  right: { size: 300, collapsed: false, visible: true },
  bottom: { size: 200, collapsed: true, visible: true },
  ai: { size: 340, collapsed: false, visible: true },
};

const DEFAULT_MODE: WorkspaceMode = 'visual';

function clonePanels(): Record<PanelId, PanelState> {
  return {
    left: { ...DEFAULT_PANELS.left },
    right: { ...DEFAULT_PANELS.right },
    bottom: { ...DEFAULT_PANELS.bottom },
    ai: { ...DEFAULT_PANELS.ai },
  };
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      mode: DEFAULT_MODE,
      panels: clonePanels(),

      setMode: (mode) => set({ mode }),

      setPanelSize: (id, size) =>
        set((s) => {
          const current = s.panels[id].size;
          const next = typeof size === 'function' ? size(current) : size;
          const clamped = Math.max(48, Math.min(2000, Math.round(next)));
          return { panels: { ...s.panels, [id]: { ...s.panels[id], size: clamped } } };
        }),

      setPanelCollapsed: (id, collapsed) =>
        set((s) => ({ panels: { ...s.panels, [id]: { ...s.panels[id], collapsed } } })),

      togglePanel: (id) =>
        set((s) => ({
          panels: { ...s.panels, [id]: { ...s.panels[id], visible: !s.panels[id].visible } },
        })),

      toggleCollapsed: (id) =>
        set((s) => ({
          panels: { ...s.panels, [id]: { ...s.panels[id], collapsed: !s.panels[id].collapsed } },
        })),

      resetLayout: () => set({ mode: DEFAULT_MODE, panels: clonePanels() }),
    }),
    {
      name: 'devplot-workspace',
      version: 1,
      storage: createJSONStorage(() => tauriFileStorage),
      partialize: (s) => ({ mode: s.mode, panels: s.panels }),
    },
  ),
);
