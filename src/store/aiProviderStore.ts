import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { tauriFileStorage } from '@/shared/storage';
import type { AiProvider, AiProviderConfig } from '@/modules/ai/types';
import { createProvider, defaultConfigForKind } from '@/modules/ai/providerRegistry';

interface AiProviderState {
  providers: AiProviderConfig[];
  activeProviderId: string | null;
  addProvider: (kind: AiProviderConfig['kind']) => AiProviderConfig;
  updateProvider: (id: string, patch: Partial<AiProviderConfig>) => void;
  removeProvider: (id: string) => void;
  setActive: (id: string) => void;
  getProvider: (id: string) => AiProvider | null;
  getActiveProvider: () => AiProvider | null;
}

function newId(): string { return `ai_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`; }

export const useAiProviderStore = create<AiProviderState>()(
  persist(
    (set, get) => ({
      providers: [],
      activeProviderId: null,

      addProvider: (kind) => {
        const cfg = defaultConfigForKind(kind, newId());
        set((s) => ({ providers: [...s.providers, cfg], activeProviderId: s.activeProviderId ?? cfg.id }));
        return cfg;
      },

      updateProvider: (id, patch) =>
        set((s) => ({ providers: s.providers.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),

      removeProvider: (id) =>
        set((s) => ({
          providers: s.providers.filter((p) => p.id !== id),
          activeProviderId: s.activeProviderId === id ? null : s.activeProviderId,
        })),

      setActive: (id) => set({ activeProviderId: id }),

      getProvider: (id) => {
        const cfg = get().providers.find((p) => p.id === id);
        return cfg ? createProvider(cfg) : null;
      },

      getActiveProvider: () => {
        const id = get().activeProviderId;
        return id ? get().getProvider(id) : null;
      },
    }),
    {
      name: 'devplot-ai-providers',
      version: 1,
      storage: createJSONStorage(() => tauriFileStorage),
      partialize: (s) => ({ providers: s.providers, activeProviderId: s.activeProviderId }),
    },
  ),
);
