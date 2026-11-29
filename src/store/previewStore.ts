import { create } from 'zustand';
import { previewService, type PreviewInfo } from '@/modules/preview/previewService';

export type Device = 'desktop' | 'tablet' | 'mobile' | 'custom';

export const DEVICE_WIDTHS: Record<Exclude<Device, 'custom'>, number> = {
  desktop: 1280,
  tablet: 768,
  mobile: 390,
};

interface PreviewState {
  url: string | null;
  mode: string;
  loading: boolean;
  error: string | null;
  device: Device;
  customWidth: number;
  reloadNonce: number;
  start: (root: string) => Promise<void>;
  stop: () => Promise<void>;
  reload: () => void;
  setDevice: (d: Device) => void;
  setCustomWidth: (w: number) => void;
  popOut: () => void;
}

export const usePreviewStore = create<PreviewState>((set, get) => ({
  url: null,
  mode: 'static',
  loading: false,
  error: null,
  device: 'desktop',
  customWidth: 1280,
  reloadNonce: 0,

  start: async (root: string) => {
    set({ loading: true, error: null });
    try {
      const info: PreviewInfo = await previewService.start(root);
      set({ url: info.url, mode: info.mode, loading: false });
    } catch (e) {
      set({ loading: false, error: e instanceof Error ? e.message : String(e) });
    }
  },

  stop: async () => {
    try { await previewService.stop(); } catch { /* ignore */ }
    set({ url: null, loading: false });
  },

  reload: () => {
    void previewService.reload().catch(() => {});
    set((s) => ({ reloadNonce: s.reloadNonce + 1 }));
  },

  setDevice: (d) => set({ device: d }),
  setCustomWidth: (w) => set({ customWidth: Math.max(240, Math.round(w)) }),

  popOut: () => {
    const url = get().url;
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  },
}));
