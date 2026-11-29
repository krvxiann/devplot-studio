import { invoke } from '@tauri-apps/api/core';
import { appDataDir, join } from '@tauri-apps/api/path';
import type { StateStorage } from 'zustand/middleware';

/**
 * Zustand `persist` storage adapter.
 * Persists JSON to a file inside the app data directory via Tauri commands,
 * with a `localStorage` fallback when running outside Tauri (e.g. `vite` in a browser)
 * or if any filesystem operation fails.
 */

let inTauriCache: boolean | null = null;
function inTauri(): boolean {
  if (inTauriCache !== null) return inTauriCache;
  inTauriCache =
    typeof window !== 'undefined' &&
    (('__TAURI_INTERNALS__' in window) || ('__TAURI__' in window));
  return inTauriCache;
}

let appDataDirCache: string | null = null;
async function baseDir(): Promise<string> {
  if (appDataDirCache) return appDataDirCache;
  appDataDirCache = await appDataDir();
  return appDataDirCache;
}

function fileNameFor(key: string): string {
  return `${key.replace(/[^a-zA-Z0-9._-]/g, '_')}.json`;
}

async function filePathFor(key: string): Promise<string> {
  return join(await baseDir(), fileNameFor(key));
}

const localStorageSafe = {
  get(key: string): string | null {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      /* ignore */
    }
  },
  remove(key: string): void {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

export const tauriFileStorage: StateStorage = {
  async getItem(key: string): Promise<string | null> {
    if (inTauri()) {
      try {
        const path = await filePathFor(key);
        const exists = await invoke<boolean>('path_exists', { path });
        if (exists) return await invoke<string>('read_text_file', { path });
        return null;
      } catch {
        /* fall through to localStorage */
      }
    }
    return localStorageSafe.get(key);
  },

  async setItem(key: string, value: string): Promise<void> {
    if (inTauri()) {
      try {
        const path = await filePathFor(key);
        await invoke<void>('write_text_file', { path, contents: value });
        return;
      } catch {
        /* fall through to localStorage */
      }
    }
    localStorageSafe.set(key, value);
  },

  async removeItem(key: string): Promise<void> {
    if (inTauri()) {
      try {
        const path = await filePathFor(key);
        await invoke<void>('remove_path', { path });
        return;
      } catch {
        /* fall through to localStorage */
      }
    }
    localStorageSafe.remove(key);
  },
};
