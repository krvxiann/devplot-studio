import { fsService } from '@/modules/filesystem/fsService';

const SKIP = new Set(['node_modules', '.git', 'target', 'dist', 'build', '.next', '.devplot', 'coverage']);
const TEXT_EXT = /\.(html?|css|s[ac]ss|less|js|mjs|cjs|jsx|ts|mts|cts|tsx|json|md|txt|xml|svg|ya?ml|toml|vue)$/i;

export interface ProjectFile { path: string; relPath: string; size: number }

/** Lightweight project index. */
export async function indexProject(root: string, maxFiles = 4000): Promise<ProjectFile[]> {
  const out: ProjectFile[] = [];
  async function walk(dir: string, rel: string, depth: number) {
    if (out.length >= maxFiles || depth > 10) return;
    let entries;
    try { entries = await fsService.readDir(dir); } catch { return; }
    for (const e of entries) {
      if (out.length >= maxFiles) return;
      if (SKIP.has(e.name)) continue;
      const relPath = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDir) { await walk(e.path, relPath, depth + 1); continue; }
      if (!TEXT_EXT.test(e.name)) continue;
      out.push({ path: e.path, relPath, size: 0 });
    }
  }
  await walk(root, '', 0);
  return out;
}

/** Simple relevant-file retrieval by keyword overlap (no full-project context dump). */
export async function findRelevantFiles(root: string, query: string, limit = 8): Promise<{ relPath: string; excerpt: string }[]> {
  const files = await indexProject(root);
  const terms = query.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
  const scored: { relPath: string; excerpt: string; score: number }[] = [];

  for (const f of files) {
    let text = '';
    try { text = await fsService.readTextFile(f.path); } catch { continue; }
    const lower = text.toLowerCase();
    let score = 0;
    for (const t of terms) { if (f.relPath.toLowerCase().includes(t)) score += 5; score += countOccurrences(lower, t); }
    if (score > 0) scored.push({ relPath: f.relPath, excerpt: text.slice(0, 2000), score });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map(({ relPath, excerpt }) => ({ relPath, excerpt }));
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0; let i = 0;
  while ((i = haystack.indexOf(needle, i)) !== -1) { count++; i += needle.length; }
  return count;
}

/** Compose a context block for a query + current selection. */
export async function buildProjectContext(root: string, query: string, opts: { selected?: string; currentFile?: string } = {}): Promise<string> {
  const relevant = await findRelevantFiles(root, query);
  const parts: string[] = [];
  if (opts.currentFile) parts.push(`# Current file: ${opts.currentFile}`);
  if (opts.selected) parts.push(`# Selected element:\n${opts.selected}`);
  if (relevant.length) {
    parts.push('# Relevant project files:');
    for (const r of relevant) parts.push(`\n## ${r.relPath}\n\`\`\`\n${r.excerpt}\n\`\`\``);
  }
  return parts.join('\n');
}
