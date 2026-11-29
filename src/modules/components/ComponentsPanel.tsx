import { useEffect, useState } from 'react';
import { componentService, type BuiltinComponent, type SavedComponent } from './componentService';
import { useVisualEditorStore } from '@/modules/visual/visualEditorStore';
import { useProjectStore } from '@/store/projectStore';
import { useT } from '@/shared/i18n/I18nProvider';

export function ComponentsPanel() {
  const t = useT();
  const project = useProjectStore((s) => s.current);
  const insertHtml = useVisualEditorStore((s) => s.insertHtml);
  const selected = useVisualEditorStore((s) => s.selected);
  const [custom, setCustom] = useState<SavedComponent[]>([]);
  const [query, setQuery] = useState('');

  async function reload() { if (project) setCustom(await componentService.listCustom(project.rootPath)); }
  useEffect(() => { void reload(); }, [project]);

  async function saveSelected() {
    if (!project || !selected?.outerHTML) return;
    await componentService.saveComponent(project.rootPath, { name: selected.name || selected.tag, html: selected.outerHTML });
    await reload();
  }

  const builtins = componentService.builtins();
  const filter = (n: string) => !query || n.toLowerCase().includes(query.toLowerCase());

  return (
    <div className="text-[12px] p-1.5">
      <button type="button" onClick={() => void saveSelected()} disabled={!selected} className="w-full h-7 rounded-[5px] border border-[var(--dp-border-strong)] hover:bg-[var(--dp-bg-3)] disabled:opacity-40 mb-1.5 text-[11px]">
        {t('components.saveAsComponent')}
      </button>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('common.search')} className="w-full h-6 px-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] mb-2" />

      <Section title={t('components.builtin')}>
        {builtins.filter((c) => filter(c.name)).map((c: BuiltinComponent) => (
          <Item key={c.id} name={c.name} cat={c.category} onClick={() => insertHtml(c.html)} />
        ))}
      </Section>
      <Section title={t('components.custom')}>
        {custom.filter((c) => filter(c.name)).map((c) => (
          <Item key={c.id} name={c.name} cat={c.category} onClick={() => insertHtml(c.html)} />
        ))}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="mb-2"><div className="text-[10px] uppercase tracking-wide text-[var(--dp-text-faint)] px-1 py-1">{title}</div>{children}</div>;
}

function Item({ name, cat, onClick }: { name: string; cat: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full text-left px-1.5 h-7 rounded-[5px] hover:bg-[var(--dp-bg-3)] flex items-center gap-1.5">
      <span className="truncate flex-1">{name}</span><span className="text-[9px] text-[var(--dp-text-faint)]">{cat}</span>
    </button>
  );
}
