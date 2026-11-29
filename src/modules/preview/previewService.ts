import { invoke } from '@tauri-apps/api/core';

export interface PreviewInfo {
  url: string;
  port: number;
  mode: 'static' | 'vite' | string;
}

export const previewService = {
  start: (root: string) => invoke<PreviewInfo>('start_preview', { root }),
  stop: () => invoke<void>('stop_preview'),
  reload: () => invoke<void>('reload_preview'),
};
