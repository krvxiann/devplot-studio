import { resolve, join } from '@tauri-apps/api/path';
import { invoke } from '@tauri-apps/api/core';
import { fsService, readProjectTree } from '@/modules/filesystem/fsService';
import { previewService } from '@/modules/preview/previewService';
import { useDiagnosticsStore } from '@/store/diagnosticsStore';
import { componentService } from '@/modules/components/componentService';
import type { AiToolDef } from '../types';

/** Workspace sandbox: confine every path inside project root. */
export async function assertWithinRoot(root: string, target: string): Promise<string> {
  const rootResolved = (await resolve(root)).replace(/[\\/]+$/, '');
  const t = await resolve(root, target);
  const norm = t.replace(/[\\/]+$/, '');
  // case-insensitive on Windows
  if (norm.toLowerCase() !== rootResolved.toLowerCase() && !norm.toLowerCase().startsWith(rootResolved.toLowerCase() + '\\') && !norm.toLowerCase().startsWith(rootResolved.toLowerCase() + '/')) {
    throw new Error(`Path escapes workspace: ${target}`);
  }
  // reject parent-dir escapes in raw input too
  if (/\.\.[\\/]/.test(target) || target.startsWith('..')) throw new Error(`Path escapes workspace: ${target}`);
  return t;
}

export const AGENT_TOOLS: AiToolDef[] = [
  { name: 'list_files', description: 'List project file tree.', parameters: { type: 'object', properties: { path: { type: 'string' } } } },
  { name: 'read_file', description: 'Read a UTF-8 text file (relative to project root).', parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] } },
  { name: 'create_file', description: 'Create/overwrite a text file.', parameters: { type: 'object', properties: { path: { type: 'string' }, contents: { type: 'string' } }, required: ['path', 'contents'] } },
  { name: 'edit_file', description: 'Replace exact text in a file (oldString -> newString).', parameters: { type: 'object', properties: { path: { type: 'string' }, oldString: { type: 'string' }, newString: { type: 'string' } }, required: ['path', 'oldString', 'newString'] } },
  { name: 'delete_file', description: 'Delete a file or directory. Requires confirm=true for safety.', parameters: { type: 'object', properties: { path: { type: 'string' }, confirm: { type: 'boolean' } }, required: ['path'] } },
  { name: 'rename_file', description: 'Rename/move a path.', parameters: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' } }, required: ['from', 'to'] } },
  { name: 'create_folder', description: 'Create a directory.', parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] } },
  { name: 'search', description: 'Search project text files for a query.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } },
  { name: 'analyze_structure', description: 'Summarize project structure + type.', parameters: { type: 'object', properties: {} } },
  { name: 'create_component', description: 'Save HTML as a reusable component.', parameters: { type: 'object', properties: { name: { type: 'string' }, html: { type: 'string' }, category: { type: 'string' } }, required: ['name', 'html'] } },
  { name: 'start_preview', description: 'Start/restart live preview.', parameters: { type: 'object', properties: {} } },
  { name: 'check_errors', description: 'Return current diagnostics (JS errors, warnings, etc.).', parameters: { type: 'object', properties: {} } },
  { name: 'apply_dom', description: 'Drive the Visual Editor on the real preview DOM.', parameters: { type: 'object', properties: { command: { type: 'string', enum: ['setStyle','setStyles','setAttribute','setText','setInnerHTML','setId','addClass','removeClass','toggleClass','insert','remove','duplicate','move','select','highlight'] }, selector: { type: 'string' }, prop: { type: 'string' }, value: { type: 'string' }, name: { type: 'string' }, html: { type: 'string' }, parentSelector: { type: 'string' }, styles: { type: 'object' }, newParentSelector: { type: 'string' }, beforeSelector: { type: 'string' } }, required: ['command'] } },
  { name: 'reload_preview', description: 'Reload the live preview.', parameters: { type: 'object', properties: {} } },
];

const TEXT_EXT = /\.(html?|css|s[ac]ss|less|js|mjs|cjs|jsx|ts|mts|cts|tsx|json|md|txt|xml|svg|ya?ml|toml)$/i;
const SKIP = new Set(['node_modules', '.git', 'target', 'dist', 'build', '.next', '.devplot']);

/** Create a restore point (snapshot copy) before irreversible/mass changes. */
export async function createRestorePoint(root: string, label = 'restore'): Promise<string> {
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const dest = await join(root, '.devplot', 'restore', `${ts}_${label}`);
  // copy project excluding .devplot itself, node_modules, .git
  await invoke('copy_dir_recursive', { from: root, to: dest }).catch(() => {});
  return dest;
}

export async function executeTool(name: string, argsJson: string, root: string): Promise<string> {
  let args: Record<string, unknown> = {};
  try { args = argsJson ? JSON.parse(argsJson) : {}; } catch { return `ERROR: invalid JSON arguments: ${argsJson}`; }

  try {
    switch (name) {
      case 'list_files': {
        const p = await assertWithinRoot(root, String(args.path ?? '.'));
        const tree = await readProjectTree(p);
        return JSON.stringify(tree).slice(0, 12000);
      }
      case 'read_file': {
        const p = await assertWithinRoot(root, String(args.path));
        return (await fsService.readTextFile(p)).slice(0, 20000);
      }
      case 'create_file': {
        const p = await assertWithinRoot(root, String(args.path));
        await fsService.writeTextFile(p, String(args.contents ?? ''));
        await invoke('reload_preview').catch(() => {});
        return `OK: wrote ${args.path}`;
      }
      case 'edit_file': {
        const p = await assertWithinRoot(root, String(args.path));
        const oldString = String(args.oldString ?? '');
        const newString = String(args.newString ?? '');
        const cur = await fsService.readTextFile(p);
        if (!cur.includes(oldString)) return `ERROR: oldString not found in ${args.path}`;
        const updated = cur.replace(oldString, newString);
        await fsService.writeTextFile(p, updated);
        const { useHistoryStore } = await import('@/modules/history/historyStore');
        useHistoryStore.getState().record({ source: 'ai', kind: 'edit', label: `AI edit ${args.path}`, changes: [{ path: p, before: cur, after: updated }] });
        await invoke('reload_preview').catch(() => {});
        return `OK: edited ${args.path}`;
      }
      case 'delete_file': {
        const p = await assertWithinRoot(root, String(args.path));
        if (p === root) return 'ERROR: refusing to delete project root';
        if (!args.confirm) return 'ERROR: deletion requires confirm=true';
        await fsService.removePath(p);
        return `OK: deleted ${args.path}`;
      }
      case 'rename_file': {
        const from = await assertWithinRoot(root, String(args.from));
        const to = await assertWithinRoot(root, String(args.to));
        await fsService.renamePath(from, to);
        return `OK: renamed ${args.from} -> ${args.to}`;
      }
      case 'create_folder': {
        const p = await assertWithinRoot(root, String(args.path));
        await fsService.ensureDir(p);
        return `OK: created folder ${args.path}`;
      }
      case 'search': {
        return await searchProject(root, String(args.query ?? ''));
      }
      case 'analyze_structure': {
        const tree = await readProjectTree(root);
        const pkg = await safeRead(await join(root, 'package.json'));
        return `Type hints: ${pkg ? 'node project' : 'static'}\nPackage.json:\n${pkg ?? '(none)'}\nTree:\n${JSON.stringify(tree).slice(0, 8000)}`;
      }
      case 'create_component': {
        const c = await componentService.saveComponent(root, { name: String(args.name), html: String(args.html), category: (args.category as 'other') ?? 'other' });
        return `OK: saved component ${c.name}`;
      }
      case 'start_preview': {
        const info = await previewService.start(root);
        return `OK: preview at ${info.url} (${info.mode})`;
      }
      case 'apply_dom': {
        const store = (await import('@/modules/visual/visualEditorStore')).useVisualEditorStore.getState();
        store.apply((args.selector as string) ?? null, { ...args, command: String(args.command) });
        return `OK: apply_dom ${String(args.command)}`;
      }
      case 'reload_preview': {
        await invoke('reload_preview').catch(() => {});
        return 'OK: reload preview';
      }
      case 'check_errors': {
        const items = useDiagnosticsStore.getState().items;
        return items.length ? JSON.stringify(items.slice(-50)) : 'No diagnostics.';
      }
      default:
        return `ERROR: unknown tool ${name}`;
    }
  } catch (e) {
    return `ERROR: ${e instanceof Error ? e.message : String(e)}`;
  }
}

async function safeRead(path: string): Promise<string | null> { try { return await fsService.readTextFile(path); } catch { return null; } }

async function searchProject(root: string, query: string): Promise<string> {
  const hits: string[] = []; const q = query.toLowerCase();
  async function walk(dir: string, rel: string) {
    if (hits.length > 100) return;
    let entries; try { entries = await fsService.readDir(dir); } catch { return; }
    for (const e of entries) {
      if (SKIP.has(e.name)) continue;
      const relPath = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDir) { await walk(e.path, relPath); continue; }
      if (!TEXT_EXT.test(e.name)) continue;
      let text: string; try { text = await fsService.readTextFile(e.path); } catch { continue; }
      const lines = text.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) if (lines[i].toLowerCase().includes(q)) { hits.push(`${relPath}:${i + 1}: ${lines[i].trim()}`); if (hits.length > 100) return; }
    }
  }
  await walk(root, '');
  return hits.length ? hits.join('\n') : 'No matches.';
}
