import { invoke } from '@tauri-apps/api/core';

/** Mirrors Rust `DirEntry`. */
export interface DirEntry {
  name: string;
  path: string;
  isDir: boolean;
}

export interface FileNode {
  name: string;
  path: string;
  isDir: boolean;
  children?: FileNode[];
}

/** Directories never shown in project trees / not scanned. */
export const DEFAULT_IGNORE = new Set([
  'node_modules',
  '.git',
  '.svn',
  '.hg',
  'target',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.cache',
  '.turbo',
  'coverage',
  '.vite',
  '.devplot',
  '__pycache__',
]);

export const fsService = {
  readTextFile: (path: string) => invoke<string>('read_text_file', { path }),
  writeTextFile: (path: string, contents: string) => invoke<void>('write_text_file', { path, contents }),
  pathExists: (path: string) => invoke<boolean>('path_exists', { path }),
  removePath: (path: string) => invoke<void>('remove_path', { path }),
  ensureDir: (path: string) => invoke<void>('ensure_dir', { path }),
  createDir: (path: string) => invoke<void>('create_dir', { path }),
  readDir: (path: string) => invoke<DirEntry[]>('read_dir', { path }),
  renamePath: (from: string, to: string) => invoke<void>('rename_path', { from, to }),
  copyPath: (from: string, to: string) => invoke<void>('copy_path', { from, to }),
  copyDirRecursive: (from: string, to: string) => invoke<void>('copy_dir_recursive', { from, to }),
  importZip: (zipPath: string, dest: string) => invoke<string[]>('import_zip', { zipPath, dest }),
};

/** Build a recursive project tree, skipping ignored dirs and (optionally) hidden files. */
export async function readProjectTree(
  root: string,
  opts: { ignore?: Set<string>; showHidden?: boolean; maxDepth?: number } = {},
): Promise<FileNode> {
  const ignore = opts.ignore ?? DEFAULT_IGNORE;
  const showHidden = opts.showHidden ?? true;
  const maxDepth = opts.maxDepth ?? 12;

  async function build(dir: string, name: string, depth: number): Promise<FileNode> {
    const node: FileNode = { name, path: dir, isDir: true, children: [] };
    if (depth >= maxDepth) return node;
    let entries: DirEntry[] = [];
    try {
      entries = await fsService.readDir(dir);
    } catch {
      return node;
    }
    for (const e of entries) {
      if (!showHidden && e.name.startsWith('.')) continue;
      if (e.isDir && ignore.has(e.name)) continue;
      if (e.isDir) {
        node.children!.push(await build(e.path, e.name, depth + 1));
      } else {
        node.children!.push({ name: e.name, path: e.path, isDir: false });
      }
    }
    return node;
  }

  const base = root.split(/[\\/]/).filter(Boolean).pop() ?? root;
  return build(root, base, 0);
}
