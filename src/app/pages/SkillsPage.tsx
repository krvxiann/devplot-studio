import { useEffect, useState } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Plus, Trash2, Upload, Search } from 'lucide-react';
import { useT } from '@/shared/i18n/I18nProvider';
import { Button } from '@/shared/ui';
import { listSkills, setSkillEnabled } from '@/modules/skills/skillRegistry';
import { importSkillFromFolder, importSkillFromZip, createSkill, removeCustomSkill } from '@/modules/skills/skillImporter';
import type { Skill } from '@/modules/skills/types';

/** DevPlot Skills — Skills Manager. */
export function SkillsPage() {
  const t = useT();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'builtin' | 'custom'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function reload() { setSkills(await listSkills()); }
  useEffect(() => { void reload(); }, []);

  const filtered = skills.filter((s) =>
    (filter === 'all' || s.type === filter) &&
    (!query || s.name.toLowerCase().includes(query.toLowerCase()) || s.description.toLowerCase().includes(query.toLowerCase())),
  );
  const selected = skills.find((s) => s.id === selectedId) ?? null;

  async function onImportFolder() {
    const dir = await openDialog({ directory: true, multiple: false });
    if (typeof dir === 'string') { await importSkillFromFolder(dir); await reload(); }
  }
  async function onImportZip() {
    const zip = await openDialog({ multiple: false, filters: [{ name: 'ZIP', extensions: ['zip'] }] });
    if (typeof zip === 'string') { await importSkillFromZip(zip); await reload(); }
  }
  async function onToggle(s: Skill) { await setSkillEnabled(s.id, !s.enabled); await reload(); }
  async function onRemove(s: Skill) { await removeCustomSkill(s.id); await reload(); }

  return (
    <div className="h-full w-full flex bg-[var(--dp-bg)]">
      {/* list */}
      <div className="w-80 shrink-0 border-r border-[var(--dp-border)] flex flex-col">
        <div className="p-2 border-b border-[var(--dp-border)] flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <h1 className="text-[13px] font-medium flex-1">{t('skills.title')}</h1>
            <Button variant="default" onClick={() => setCreating(true)}><Plus size={12} /></Button>
            <Button variant="default" onClick={() => void onImportFolder()} title={t('skills.importSkill')}><Upload size={12} /></Button>
            <Button variant="default" onClick={() => void onImportZip()} title="ZIP">ZIP</Button>
          </div>
          <div className="relative">
            <Search size={12} className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[var(--dp-text-faint)]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('common.search')} className="w-full h-6 pl-6 pr-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]" />
          </div>
          <div className="flex gap-1">
            {(['all', 'builtin', 'custom'] as const).map((f) => (
              <button key={f} type="button" onClick={() => setFilter(f)} className={`px-2 h-5 rounded text-[10px] ${filter === f ? 'bg-[var(--dp-accent-dim)]' : 'text-[var(--dp-text-faint)] hover:bg-[var(--dp-bg-3)]'}`}>{f}</button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-auto p-1">
          {filtered.map((s) => (
            <button key={s.id + s.source} type="button" onClick={() => setSelectedId(s.id)}
              className={`w-full text-left px-2 py-1.5 rounded-[5px] ${selectedId === s.id ? 'bg-[var(--dp-bg-active)]' : 'hover:bg-[var(--dp-bg-2)]'}`}>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${s.enabled ? 'bg-[var(--dp-success)]' : 'bg-[var(--dp-text-faint)]'}`} />
                <span className="text-[12px] truncate flex-1">{s.name}</span>
                <span className="text-[9px] text-[var(--dp-text-faint)]">{s.type}</span>
              </div>
              <div className="text-[10px] text-[var(--dp-text-faint)] truncate mt-0.5">{s.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* details */}
      <div className="flex-1 min-w-0 overflow-auto p-4">
        {creating ? (
          <CreateSkillForm onDone={async () => { setCreating(false); await reload(); }} onCancel={() => setCreating(false)} />
        ) : selected ? (
          <SkillDetails skill={selected} onToggle={() => void onToggle(selected)} onRemove={() => void onRemove(selected)} />
        ) : (
          <p className="text-[12px] text-[var(--dp-text-faint)]">{t('skills.details')}</p>
        )}
      </div>
    </div>
  );
}

function SkillDetails({ skill, onToggle, onRemove }: { skill: Skill; onToggle: () => void; onRemove: () => void }) {
  return (
    <div className="max-w-2xl flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 className="text-[15px] font-medium flex-1">{skill.name}</h2>
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--dp-bg-2)] border border-[var(--dp-border)]">{skill.type}</span>
        <span className="text-[10px] text-[var(--dp-text-faint)]">{skill.source}</span>
      </div>
      <p className="text-[12px] text-[var(--dp-text-dim)]">{skill.description}</p>
      <div className="flex flex-wrap gap-2 text-[10px] text-[var(--dp-text-faint)]">
        {skill.version && <span>version: {skill.version}</span>}
        {skill.category && <span>category: {skill.category}</span>}
        {skill.installedAt ? <span>installed: {new Date(skill.installedAt).toLocaleString()}</span> : null}
      </div>
      <div className="flex gap-2">
        <Button variant="default" onClick={onToggle}>{skill.enabled ? 'Disable' : 'Enable'}</Button>
        {skill.source === 'custom' && <Button variant="danger" onClick={onRemove}><Trash2 size={12} /> Remove</Button>}
      </div>
      {skill.warnings && skill.warnings.length > 0 && (
        <div className="rounded-[6px] border border-[var(--dp-warning)]/40 bg-[var(--dp-warning)]/10 p-2 text-[11px] text-[var(--dp-warning)]">
          {skill.warnings.map((w, i) => <div key={i}>⚠ {w}</div>)}
        </div>
      )}
      {skill.references.length > 0 && (
        <div className="text-[11px] text-[var(--dp-text-faint)]">references: {skill.references.length} file(s)</div>
      )}
      <div className="border border-[var(--dp-border)] rounded-[6px] p-3 bg-[var(--dp-bg-1)] text-[12px] whitespace-pre-wrap dp-font-mono overflow-auto max-h-[60vh]">{skill.instructions}</div>
      <p className="text-[10px] text-[var(--dp-text-faint)]">Skills are untrusted instructions. They cannot grant permissions or override system safety.</p>
    </div>
  );
}

function CreateSkillForm({ onDone, onCancel }: { onDone: () => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  return (
    <div className="max-w-xl flex flex-col gap-2">
      <h2 className="text-[14px] font-medium">Create Skill</h2>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="h-8 px-2 text-[12px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]" />
      <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="h-8 px-2 text-[12px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]" />
      <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Instructions for AI…" rows={10} className="px-2 py-1.5 text-[12px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] dp-font-mono" />
      <div className="flex gap-2">
        <Button variant="primary" disabled={!name.trim() || !instructions.trim()} onClick={async () => { await createSkill({ name, description, instructions }); await onDone(); }}>Save</Button>
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
