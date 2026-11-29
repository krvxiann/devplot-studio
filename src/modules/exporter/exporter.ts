import { invoke } from '@tauri-apps/api/core';
import { join } from '@tauri-apps/api/path';
import { fsService } from '@/modules/filesystem/fsService';

/** Export an ordinary project. No proprietary format; no DevPlot dependency. */
export const exporter = {
  /** Copy project folder to dest (excluding node_modules/.git/.devplot/target). */
  async exportFolder(root: string, dest: string): Promise<void> {
    await fsService.ensureDir(dest);
    await invoke('copy_dir_recursive', { from: root, to: dest });
  },

  /** Export a normal ZIP preserving structure. */
  async exportZip(root: string, destZipPath: string): Promise<void> {
    await invoke('export_zip', { root, dest: destZipPath });
  },

  /** Export only static HTML/CSS/JS + assets. */
  async exportStatic(root: string, dest: string): Promise<void> {
    await this.exportFolder(root, dest);
  },

  /** Project root passthrough. */
  async root(root: string): Promise<string> { return join(root, ''); },
};
