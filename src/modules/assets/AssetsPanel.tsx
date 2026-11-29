import { useEffect, useState } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Image as ImageIcon, Film, Music, Type, Box } from 'lucide-react';
import { assetService, type Asset, type AssetCategory } from './assetService';
import { useProjectStore } from '@/store/projectStore';
import { useVisualEditorStore } from '@/modules/visual/visualEditorStore';
import { useT } from '@/shared/i18n/I18nProvider';

const ICON: Record<AssetCategory, typeof ImageIcon> = { image: ImageIcon, svg: ImageIcon, icon: ImageIcon, font: Type, video: Film, audio: Music, other: Box };

export function AssetsPanel() {
  const t = useT();
  const project = useProjectStore((s) => s.current);
  const insertHtml = useVisualEditorStore((s) => s.insertHtml);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<AssetCategory | 'all'>('all');

  async function reload() { if (project) setAssets(await assetService.list(project.rootPath)); }
  useEffect(() => { void reload(); }, [project]);

  async function onImport() {
    if (!project) return;
    const file = await openDialog({ multiple: false });
    if (typeof file !== 'string') return;
    await assetService.importAsset(project.rootPath, file);
    await reload();
  }

  const filtered = assets.filter((a) => (cat === 'all' || a.category === cat) && (!query || a.name.toLowerCase().includes(query.toLowerCase())));

  return (
    <div className="text-[12px] p-1.5">
      <div className="flex gap-1.5 mb-1.5">
        <button type="button" onClick={() => void onImport()} disabled={!project} className="flex-1 h-7 rounded-[5px] border border-[var(--dp-border-strong)] hover:bg-[var(--dp-bg-3)] disabled:opacity-40 text-[11px]">{t('assets.import')}</button>
      </div>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('common.search')} className="w-full h-6 px-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] mb-1.5" />
      <div className="flex flex-wrap gap-1 mb-2">
        {(['all', 'image', 'svg', 'icon', 'font', 'video', 'audio', 'other'] as const).map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} className={`px-1.5 h-5 rounded text-[9px] ${cat === c ? 'bg-[var(--dp-accent-dim)] text-[var(--dp-text)]' : 'text-[var(--dp-text-faint)] hover:bg-[var(--dp-bg-3)]'}`}>{c}</button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <p className="text-[11px] text-[var(--dp-text-faint)] px-1">{t('assets.empty')}</p>
      ) : (
        <div className="flex flex-col gap-0.5">
          {filtered.map((a) => { const Icon = ICON[a.category]; return (
            <button key={a.path} type="button" title={a.relPath} onClick={() => insertHtml(assetService.insertSnippet(a))} className="w-full text-left px-1.5 h-7 rounded-[5px] hover:bg-[var(--dp-bg-3)] flex items-center gap-1.5">
              <Icon size={13} className="text-[var(--dp-text-faint)] shrink-0" /><span className="truncate flex-1">{a.name}</span><span className="text-[9px] text-[var(--dp-text-faint)]">{a.category}</span>
            </button>
          ); })}
        </div>
      )}
    </div>
  );
}
