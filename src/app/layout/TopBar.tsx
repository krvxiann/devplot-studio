import { Link } from 'react-router-dom';
import { PanelLeft, PanelRight, PanelBottom, PanelTop, Settings as SettingsIcon, Languages, Undo2, Redo2, Download } from 'lucide-react';
import { useI18n } from '@/shared/i18n/I18nProvider';
import { useT } from '@/shared/i18n/I18nProvider';
import { IconButton } from '@/shared/ui';
import { useWorkspaceStore, type WorkspaceMode } from '@/store/workspaceStore';
import { useProjectStore } from '@/store/projectStore';
import { useHistoryStore } from '@/modules/history/historyStore';
import { exporter } from '@/modules/exporter/exporter';
import { save as saveDialog } from '@tauri-apps/plugin-dialog';

const MODES: { id: WorkspaceMode; key: string }[] = [
  { id: 'visual', key: 'panels.visual' },
  { id: 'code', key: 'panels.code' },
  { id: 'split', key: 'panels.split' },
];

export function TopBar() {
  const t = useT();
  const { locale, setLocale } = useI18n();
  const projectRoot = useProjectStore((s) => s.current?.rootPath);
  const undo = useHistoryStore((s) => s.undo);
  const redo = useHistoryStore((s) => s.redo);
  const mode = useWorkspaceStore((s) => s.mode);
  const setMode = useWorkspaceStore((s) => s.setMode);
  const panels = useWorkspaceStore((s) => s.panels);
  const togglePanel = useWorkspaceStore((s) => s.togglePanel);

  return (
    <header
      className="flex items-center gap-2 px-2 shrink-0 bg-[var(--dp-bg-1)] border-b border-[var(--dp-border)] select-none"
      style={{ height: 'var(--dp-topbar-h)' }}
    >
      {/* App identity */}
      <div className="flex items-center gap-2 px-1">
        <span className="font-semibold text-[12.5px] tracking-tight text-[var(--dp-text)]">
          {t('app.name')}
        </span>
      </div>

      {/* Workspace mode */}
      <div className="ml-2 inline-flex items-center rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border)] p-0.5">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={[
              'px-2 h-5 rounded-[4px] text-[11px] transition-colors',
              mode === m.id
                ? 'bg-[var(--dp-bg-active)] text-[var(--dp-text)]'
                : 'text-[var(--dp-text-dim)] hover:text-[var(--dp-text)]',
            ].join(' ')}
          >
            {t(m.key)}
          </button>
        ))}
      </div>

      {/* Right side controls */}
      <div className="ml-auto flex items-center gap-0.5">
        <IconButton
          label={t('export.label')}
          disabled={!projectRoot}
          onClick={async () => {
            if (!projectRoot) return;
            const dest = await saveDialog({ filters: [{ name: 'ZIP', extensions: ['zip'] }], defaultPath: 'export.zip' });
            if (typeof dest === 'string') await exporter.exportZip(projectRoot, dest);
          }}
        >
          <Download size={15} />
        </IconButton>
        <IconButton label={t('menu.undo')} disabled={!projectRoot} onClick={() => projectRoot && void undo(projectRoot)}>
          <Undo2 size={15} />
        </IconButton>
        <IconButton label={t('menu.redo')} disabled={!projectRoot} onClick={() => projectRoot && void redo(projectRoot)}>
          <Redo2 size={15} />
        </IconButton>
        <span className="w-px h-4 bg-[var(--dp-border)] mx-1" />
        <IconButton label={t('panels.toggleLeft')} active={panels.left.visible} onClick={() => togglePanel('left')}>
          <PanelLeft size={15} />
        </IconButton>
        <IconButton label={t('panels.toggleBottom')} active={panels.bottom.visible} onClick={() => togglePanel('bottom')}>
          <PanelBottom size={15} />
        </IconButton>
        <IconButton label={t('panels.toggleRight')} active={panels.right.visible} onClick={() => togglePanel('right')}>
          <PanelRight size={15} />
        </IconButton>
        <IconButton label={t('panels.toggleAi')} active={panels.ai.visible} onClick={() => togglePanel('ai')}>
          <PanelTop size={15} />
        </IconButton>

        <span className="w-px h-4 bg-[var(--dp-border)] mx-1" />

        <IconButton
          label={t('common.language')}
          onClick={() => setLocale(locale === 'ru' ? 'en' : 'ru')}
        >
          <Languages size={15} />
        </IconButton>
        <Link to="/settings" aria-label={t('common.settings')} title={t('common.settings')}>
          <IconButton label={t('common.settings')}>
            <SettingsIcon size={15} />
          </IconButton>
        </Link>
      </div>
    </header>
  );
}
