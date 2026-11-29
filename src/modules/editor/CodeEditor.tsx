import { lazy, Suspense, useState } from 'react';
import { Save, X, Search } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { useT } from '@/shared/i18n/I18nProvider';
import { IconButton } from '@/shared/ui';
import { useProjectStore } from '@/store/projectStore';
import { fsService } from '@/modules/filesystem/fsService';

const MonacoEditor = lazy(() => import('./MonacoEditor'));

export function CodeEditor() {
  const t = useT();
  const openFiles = useEditorStore((s) => s.openFiles);
  const activePath = useEditorStore((s) => s.activePath);
  const setActive = useEditorStore((s) => s.setActive);
  const closeFile = useEditorStore((s) => s.closeFile);
  const updateContent = useEditorStore((s) => s.updateContent);
  const save = useEditorStore((s) => s.save);
  const openFile = useEditorStore((s) => s.openFile);
  const project = useProjectStore((s) => s.current);

  const active = openFiles.find((f) => f.path === activePath) ?? null;
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchHit[]>([]);

  async function runSearch(q: string) {
    if (!project || !q.trim()) { setResults([]); return; }
    const hits = await searchProject(project.rootPath, q.trim());
    setResults(hits);
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[var(--dp-bg)]">
      {/* tabs */}
      <div className="flex items-stretch h-8 border-b border-[var(--dp-border)] bg-[var(--dp-bg-1)] overflow-x-auto shrink-0">
        {openFiles.map((f) => (
          <div
            key={f.path}
            onClick={() => setActive(f.path)}
            className={['group flex items-center gap-1.5 px-2.5 h-full border-r border-[var(--dp-border)] cursor-pointer text-[12px] shrink-0',
              activePath === f.path ? 'bg-[var(--dp-bg)] text-[var(--dp-text)]' : 'text-[var(--dp-text-dim)] hover:bg-[var(--dp-bg-2)]'].join(' ')}
            title={f.path}
          >
            <span className="truncate max-w-[160px]">{f.name}</span>
            {f.dirty && <span className="w-1.5 h-1.5 rounded-full bg-[var(--dp-accent)] shrink-0" />}
            <button type="button" onClick={(e) => { e.stopPropagation(); closeFile(f.path); }} className="opacity-0 group-hover:opacity-100 text-[var(--dp-text-faint)] hover:text-[var(--dp-text)]"><X size={12} /></button>
          </div>
        ))}
        {openFiles.length === 0 && <span className="px-2.5 flex items-center text-[12px] text-[var(--dp-text-faint)]">{t('editor.noFiles')}</span>}
      </div>

      {/* toolbar */}
      <div className="flex items-center gap-1 h-7 px-2 border-b border-[var(--dp-border)] shrink-0 bg-[var(--dp-bg-1)]">
        <IconButton label={t('common.save')} size={22} disabled={!active} onClick={() => active && void save(active.path)}><Save size={13} /></IconButton>
        <IconButton label={t('editor.searchProject')} size={22} active={searchOpen} onClick={() => setSearchOpen((o) => !o)}><Search size={13} /></IconButton>
        {active && <span className="text-[10px] text-[var(--dp-text-faint)] ml-1 dp-font-mono">{active.language}</span>}
      </div>

      {/* project search */}
      {searchOpen && (
        <div className="border-b border-[var(--dp-border)] bg-[var(--dp-bg-1)] p-1.5 shrink-0 max-h-48 overflow-auto">
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); void runSearch(e.target.value); }}
            placeholder={t('editor.searchProject')}
            className="w-full h-6 px-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] mb-1"
          />
          {results.map((h, i) => (
            <button key={i} type="button" onClick={() => void openFile(h.path)} className="w-full text-left px-1.5 py-0.5 text-[11px] hover:bg-[var(--dp-bg-3)] rounded dp-font-mono truncate">
              <span className="text-[var(--dp-text-dim)]">{h.path.split(/[\\/]/).pop()}:{h.line}</span> {h.text.trim()}
            </button>
          ))}
        </div>
      )}

      {/* editor */}
      <div className="flex-1 min-h-0">
        {active ? (
          <Suspense fallback={<div className="p-3 text-[12px] text-[var(--dp-text-faint)]">Loading editor…</div>}>
            <MonacoEditor
              path={active.path}
              language={active.language}
              value={active.content}
              onChange={(v) => updateContent(active.path, v)}
              onSave={() => void save(active.path)}
            />
          </Suspense>
        ) : (
          <div className="h-full flex items-center justify-center text-[12px] text-[var(--dp-text-faint)]">{t('editor.noFiles')}</div>
        )}
      </div>
    </div>
  );
}

interface SearchHit { path: string; line: number; text: string }

const SKIP = new Set(['node_modules', '.git', 'target', 'dist', 'build', '.next']);
const TEXT_EXT = /\.(html?|css|s[ac]ss|less|js|mjs|cjs|jsx|ts|mts|cts|tsx|json|md|txt|xml|svg|ya?ml|toml)$/i;

async function searchProject(root: string, query: string): Promise<SearchHit[]> {
  const hits: SearchHit[] = [];
  const q = query.toLowerCase();

  async function walk(dir: string) {
    if (hits.length > 500) return;
    let entries;
    try { entries = await fsService.readDir(dir); } catch { return; }
    for (const e of entries) {
      if (hits.length > 500) return;
      if (e.isDir) { if (!SKIP.has(e.name)) await walk(e.path); continue; }
      if (!TEXT_EXT.test(e.name)) continue;
      let text: string;
      try { text = await fsService.readTextFile(e.path); } catch { continue; }
      const lines = text.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(q)) { hits.push({ path: e.path, line: i + 1, text: lines[i] }); if (hits.length > 500) return; }
      }
    }
  }

  await walk(root);
  return hits;
}

