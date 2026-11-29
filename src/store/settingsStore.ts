import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { tauriFileStorage } from '@/shared/storage';
import { detectSystemLocale, type Locale } from '@/shared/i18n';

export type Theme = 'dark' | 'light' | 'system';

export interface AppearanceSettings {
  theme: Theme;
  language: Locale;
  uiScale: number;
  reduceMotion: boolean;
}

export interface EditorSettings {
  fontSize: number;
  fontFamily: string;
  tabSize: number;
  wordWrap: boolean;
  minimap: boolean;
  formatOnSave: boolean;
}

export interface VisualEditorSettings {
  snapToGrid: boolean;
  gridSize: number;
  showGuides: boolean;
  showRulers: boolean;
}

export interface PreviewSettings {
  autoReload: boolean;
  defaultDevice: 'desktop' | 'tablet' | 'mobile' | 'custom';
  reloadDelayMs: number;
}

export interface AiSettings {
  /** Which provider profile is active. */
  activeProviderId: string | null;
  /** Never store API keys in source control; persisted locally in app data. */
  mode: 'ask' | 'suggest' | 'edit' | 'agent';
}

export interface AppSettings {
  appearance: AppearanceSettings;
  editor: EditorSettings;
  visualEditor: VisualEditorSettings;
  preview: PreviewSettings;
  ai: AiSettings;
}

export interface SettingsState extends AppSettings {
  setLanguage: (locale: Locale) => void;
  setTheme: (theme: Theme) => void;
  setEditor: (patch: Partial<EditorSettings>) => void;
  setVisualEditor: (patch: Partial<VisualEditorSettings>) => void;
  setPreview: (patch: Partial<PreviewSettings>) => void;
  setAi: (patch: Partial<AiSettings>) => void;
  reset: () => void;
}

const DEFAULTS: AppSettings = {
  appearance: {
    theme: 'dark',
    language: detectSystemLocale(),
    uiScale: 1,
    reduceMotion: false,
  },
  editor: {
    fontSize: 13,
    fontFamily: 'Cascadia Code, JetBrains Mono, Consolas, monospace',
    tabSize: 2,
    wordWrap: false,
    minimap: true,
    formatOnSave: false,
  },
  visualEditor: {
    snapToGrid: false,
    gridSize: 8,
    showGuides: true,
    showRulers: false,
  },
  preview: {
    autoReload: true,
    defaultDevice: 'desktop',
    reloadDelayMs: 200,
  },
  ai: {
    activeProviderId: null,
    mode: 'agent',
  },
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...structuredClone(DEFAULTS),

      setLanguage: (locale) =>
        set((s) => ({ appearance: { ...s.appearance, language: locale } })),

      setTheme: (theme) => set((s) => ({ appearance: { ...s.appearance, theme } })),

      setEditor: (patch) => set((s) => ({ editor: { ...s.editor, ...patch } })),
      setVisualEditor: (patch) =>
        set((s) => ({ visualEditor: { ...s.visualEditor, ...patch } })),
      setPreview: (patch) => set((s) => ({ preview: { ...s.preview, ...patch } })),
      setAi: (patch) => set((s) => ({ ai: { ...s.ai, ...patch } })),

      reset: () => set(structuredClone(DEFAULTS)),
    }),
    {
      name: 'devplot-settings',
      version: 1,
      storage: createJSONStorage(() => tauriFileStorage),
      partialize: (s) => ({
        appearance: s.appearance,
        editor: s.editor,
        visualEditor: s.visualEditor,
        preview: s.preview,
        ai: s.ai,
      }),
    },
  ),
);

export function getSettings(): AppSettings {
  const s = useSettingsStore.getState();
  return {
    appearance: s.appearance,
    editor: s.editor,
    visualEditor: s.visualEditor,
    preview: s.preview,
    ai: s.ai,
  };
}
