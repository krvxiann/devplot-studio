import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { tauriFileStorage } from '@/shared/storage';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface AiChatState {
  messages: ChatMessageItem[];
  add: (role: ChatMessageItem['role'], content: string) => void;
  clear: () => void;
}

let seq = 0;

export const useAiChatStore = create<AiChatState>()(
  persist(
    (set) => ({
      messages: [],
      add: (role, content) =>
        set((s) => ({ messages: [...s.messages, { id: `m_${Date.now()}_${seq++}`, role, content, timestamp: Date.now() }] })),
      clear: () => set({ messages: [] }),
    }),
    {
      name: 'devplot-ai-chat',
      version: 1,
      storage: createJSONStorage(() => tauriFileStorage),
      partialize: (s) => ({ messages: s.messages }),
    },
  ),
);
