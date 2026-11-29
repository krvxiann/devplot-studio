import { join } from '@tauri-apps/api/path';
import { fsService } from '@/modules/filesystem/fsService';

export type AssetCategory = 'image' | 'svg' | 'icon' | 'font' | 'video' | 'audio' | 'other';

export interface Asset {
  name: string;
  path: string;
  relPath: string;
  category: AssetCategory;
  ext: string;
}

const CAT_EXT: Record<string, AssetCategory> = {
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', avif: 'image', bmp: 'image', ico: 'icon',
  svg: 'svg',
  woff: 'font', woff2: 'font', ttf: 'font', otf: 'font', eot: 'font',
  mp4: 'video', webm: 'video', mov: 'video', mkv: 'video', ogv: 'video',
  mp3: 'audio', wav: 'audio', ogg: 'audio', flac: 'audio', m4a: 'audio',
};

function categoryOf(ext: string): AssetCategory { return CAT_EXT[ext] ?? 'other'; }

const SKIP = new Set(['node_modules', '.git', 'target', 'dist', 'build', '.next', '.devplot']);

export const assetService = {
  /** Scan project for asset files in conventional asset roots + anywhere. */
  async list(root: string): Promise<Asset[]> {
    const out: Asset[] = [];
    const seen = new Set<string>();

    async function walk(dir: string, rel: string, depth: number) {
      if (depth > 8) return;
      let entries;
      try { entries = await fsService.readDir(dir); } catch { return; }
      for (const e of entries) {
        if (SKIP.has(e.name)) continue;
        const relPath = rel ? `${rel}/${e.name}` : e.name;
        if (e.isDir) { await walk(e.path, relPath, depth + 1); continue; }
        const ext = e.name.includes('.') ? e.name.split('.').pop()!.toLowerCase() : '';
        const cat = categoryOf(ext);
        if (cat === 'other') continue;
        if (seen.has(e.path)) continue;
        seen.add(e.path);
        out.push({ name: e.name, path: e.path, relPath, category: cat, ext });
      }
    }

    await walk(root, '', 0);
    return out.sort((a, b) => a.name.localeCompare(b.name));
  },

  /** Copy an external file into the project's `assets/` folder. */
  async importAsset(root: string, sourcePath: string): Promise<Asset> {
    const assetsDir = await join(root, 'assets');
    await fsService.ensureDir(assetsDir);
    const name = sourcePath.split(/[\\/]/).pop() ?? 'file';
    const dest = await join(assetsDir, name);
    await fsService.copyPath(sourcePath, dest);
    const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
    return { name, path: dest, relPath: `assets/${name}`, category: categoryOf(ext), ext };
  },

  async rename(asset: Asset, newName: string): Promise<void> {
    const parent = asset.path.split(/[\\/]/).slice(0, -1).join('\\');
    await fsService.renamePath(asset.path, parent ? `${parent}\\${newName}` : newName);
  },

  async remove(asset: Asset): Promise<void> { await fsService.removePath(asset.path); },

  /** HTML snippet to insert. */
  insertSnippet(asset: Asset): string {
    const rel = asset.relPath;
    if (asset.category === 'image' || asset.category === 'svg') return `<img src="${rel}" alt="${asset.name}" />`;
    if (asset.category === 'video') return `<video src="${rel}" controls></video>`;
    if (asset.category === 'audio') return `<audio src="${rel}" controls></audio>`;
    return `<a href="${rel}">${asset.name}</a>`;
  },
};

