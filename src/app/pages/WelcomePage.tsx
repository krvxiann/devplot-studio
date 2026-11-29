import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { ArrowRight, FolderOpen, FileArchive, Plus, Settings as SettingsIcon } from 'lucide-react';
import { useT } from '@/shared/i18n/I18nProvider';
import { Button } from '@/shared/ui';
import { useProjectStore } from '@/store/projectStore';
import { projectService } from '@/modules/project/projectService';
import { type Project, type TemplateId } from '@/modules/project/types';
import { TEMPLATE_INFOS } from '@/modules/project/templates';

export function WelcomePage() {
  const t = useT();
  const navigate = useNavigate();

  const projects = useProjectStore((s) => s.projects);
  const refreshProjects = useProjectStore((s) => s.refreshProjects);
  const createProject = useProjectStore((s) => s.createProject);
  const openProjectFolder = useProjectStore((s) => s.openProjectFolder);
  const importZip = useProjectStore((s) => s.importZip);
  const error = useProjectStore((s) => s.error);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [presetTemplate, setPresetTemplate] = useState<TemplateId>('blank');

  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);

  async function onOpenFolder() {
    const dir = await openDialog({ directory: true, multiple: false });
    if (typeof dir === 'string') {
      await openProjectFolder(dir);
      navigate('/editor');
    }
  }

  async function onImportZip() {
    const zip = await openDialog({
      multiple: false,
      filters: [{ name: 'ZIP', extensions: ['zip'] }],
    });
    if (typeof zip !== 'string') return;
    const dest = await openDialog({ directory: true, multiple: false });
    if (typeof dest !== 'string') return;
    await importZip(zip, dest);
    navigate('/editor');
  }

  async function onCreate(input: { name: string; templateId: TemplateId; location: string }) {
    await createProject(input);
    setDialogOpen(false);
    navigate('/editor');
  }

  function openRecent(p: Project) {
    void openProjectFolder(p.rootPath).then(() => navigate('/editor'));
  }

  return (
    <div className="h-full w-full overflow-auto bg-[var(--dp-bg)]">
      <div className="max-w-3xl mx-auto px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">{t('welcome.title')}</h1>
            <p className="text-[13px] text-[var(--dp-text-dim)] mt-1">{t('welcome.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="text-[var(--dp-text-dim)] hover:text-[var(--dp-text)]"
            aria-label={t('common.settings')}
          >
            <SettingsIcon size={18} />
          </button>
        </div>

        {/* primary actions */}
        <div className="grid grid-cols-2 gap-2 mb-8">
          <Button variant="primary" className="h-10 justify-start" onClick={() => { setPresetTemplate('blank'); setDialogOpen(true); }}>
            <Plus size={15} /> {t('welcome.createProject')}
          </Button>
          <Button variant="default" className="h-10 justify-start" onClick={() => void onOpenFolder()}>
            <FolderOpen size={15} /> {t('welcome.openFolder')}
          </Button>
          <Button variant="default" className="h-10 justify-start" onClick={() => void onOpenFolder()}>
            <FolderOpen size={15} /> {t('welcome.openProject')}
          </Button>
          <Button variant="default" className="h-10 justify-start" onClick={() => void onImportZip()}>
            <FileArchive size={15} /> {t('welcome.importZip')}
          </Button>
        </div>

        {error && <p className="text-[12px] text-[var(--dp-error)] mb-4">{error}</p>}

        {/* templates */}
        <section className="mb-8">
          <h2 className="text-[11px] font-medium uppercase tracking-wide text-[var(--dp-text-dim)] mb-2">{t('welcome.templates')}</h2>
          <div className="grid grid-cols-2 gap-2">
            {TEMPLATE_INFOS.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => { setPresetTemplate(tpl.id); setDialogOpen(true); }}
                className="text-left border border-[var(--dp-border)] rounded-[8px] p-3 bg-[var(--dp-bg-1)] hover:border-[var(--dp-border-strong)] hover:bg-[var(--dp-bg-2)] transition-colors"
              >
                <div className="text-[13px] font-medium">{t(tpl.nameKey)}</div>
                <div className="text-[11px] text-[var(--dp-text-dim)] mt-0.5">{t(tpl.descriptionKey)}</div>
              </button>
            ))}
          </div>
        </section>

        {/* recent */}
        <section>
          <h2 className="text-[11px] font-medium uppercase tracking-wide text-[var(--dp-text-dim)] mb-2">{t('welcome.recent')}</h2>
          {projects.length === 0 ? (
            <p className="text-[12px] text-[var(--dp-text-faint)]">—</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {projects.slice(0, 10).map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => openRecent(p)}
                    className="w-full flex items-center gap-2 text-left px-2.5 h-9 rounded-[6px] hover:bg-[var(--dp-bg-2)] transition-colors"
                  >
                    <FolderOpen size={14} className="text-[var(--dp-text-faint)] shrink-0" />
                    <span className="text-[13px] truncate">{p.name}</span>
                    <span className="text-[11px] text-[var(--dp-text-faint)] truncate ml-auto">{p.rootPath}</span>
                    <ArrowRight size={13} className="text-[var(--dp-text-faint)] shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {dialogOpen && (
        <CreateProjectDialog
          t={t}
          presetTemplate={presetTemplate}
          onClose={() => setDialogOpen(false)}
          onCreate={onCreate}
        />
      )}
    </div>
  );
}

function CreateProjectDialog(props: {
  t: (k: string) => string;
  presetTemplate: TemplateId;
  onClose: () => void;
  onCreate: (input: { name: string; templateId: TemplateId; location: string }) => Promise<void>;
}) {
  const { t, presetTemplate, onClose, onCreate } = props;
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState<TemplateId>(presetTemplate);
  const [location, setLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void projectService.defaultProjectsDir().then(setLocation);
  }, []);

  async function chooseLocation() {
    const dir = await openDialog({ directory: true, multiple: false });
    if (typeof dir === 'string') setLocation(dir);
  }

  async function submit() {
    if (!name.trim()) { setErr(t('project.nameRequired')); return; }
    if (!location.trim()) { setErr(t('project.locationRequired')); return; }
    setSubmitting(true);
    setErr(null);
    try {
      await onCreate({ name: name.trim(), templateId, location });
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="w-[460px] rounded-[10px] border border-[var(--dp-border-strong)] bg-[var(--dp-bg-1)] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-[15px] font-medium mb-4">{t('welcome.createProject')}</h2>

        <label className="block text-[12px] text-[var(--dp-text-dim)] mb-1">{t('project.name')}</label>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('project.namePlaceholder')}
          className="w-full h-9 px-2.5 rounded-[6px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] mb-3 text-[13px]"
        />

        <label className="block text-[12px] text-[var(--dp-text-dim)] mb-1">{t('welcome.templates')}</label>
        <select
          value={templateId}
          onChange={(e) => setTemplateId(e.target.value as TemplateId)}
          className="w-full h-9 px-2 rounded-[6px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] mb-3 text-[13px]"
        >
          {TEMPLATE_INFOS.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>{t(tpl.nameKey)}</option>
          ))}
        </select>

        <label className="block text-[12px] text-[var(--dp-text-dim)] mb-1">{t('project.location')}</label>
        <div className="flex gap-1.5 mb-4">
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="flex-1 h-9 px-2.5 rounded-[6px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] text-[13px]"
          />
          <Button variant="default" onClick={() => void chooseLocation()}>{t('common.open')}…</Button>
        </div>

        {err && <p className="text-[12px] text-[var(--dp-error)] mb-3">{err}</p>}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" disabled={submitting} onClick={() => void submit()}>
            {t('common.create')}
          </Button>
        </div>
      </div>
    </div>
  );
}
