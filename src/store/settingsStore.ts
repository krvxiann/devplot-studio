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
  /** max agent tool-calling steps */
  maxSteps: number;
}

export interface ProjectsSettings {
  defaultProjectsLocation: string;
  recentLimit: number;
}

export interface FileHandlingSettings {
  showHidden: boolean;
  ignoreNodeModules: boolean;
}

export interface AppSettings {
  appearance: AppearanceSettings;
  editor: EditorSettings;
  visualEditor: VisualEditorSettings;
  preview: PreviewSettings;
  ai: AiSettings;
  projects: ProjectsSettings;
  fileHandling: FileHandlingSettings;
}

export interface SettingsState extends AppSettings {
  setLanguage: (locale: Locale) => void;
  setTheme: (theme: Theme) => void;
  setEditor: (patch: Partial<EditorSettings>) => void;
  setVisualEditor: (patch: Partial<VisualEditorSettings>) => void;
  setPreview: (patch: Partial<PreviewSettings>) => void;
  setAi: (patch: Partial<AiSettings>) => void;
  setProjects: (patch: Partial<ProjectsSettings>) => void;
  setFileHandling: (patch: Partial<FileHandlingSettings>) => void;
  setAppearance: (patch: Partial<AppearanceSettings>) => void;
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
  projects: {
    defaultProjectsLocation: '',
    recentLimit: 10,
  },
  fileHandling: {
    showHidden: true,
    ignoreNodeModules: true,
  },
  ai: {
    activeProviderId: null,
    mode: 'agent',
    maxSteps: 12,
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
      setProjects: (patch) => set((s) => ({ projects: { ...s.projects, ...patch } })),
      setFileHandling: (patch) => set((s) => ({ fileHandling: { ...s.fileHandling, ...patch } })),

      setAppearance: (patch) => set((s) => ({ appearance: { ...s.appearance, ...patch } })),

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
        projects: s.projects,
        fileHandling: s.fileHandling,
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
    projects: s.projects,
    fileHandling: s.fileHandling,
  };
}
