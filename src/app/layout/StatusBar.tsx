import { useI18n } from '@/shared/i18n/I18nProvider';
import { useWorkspaceStore } from '@/store/workspaceStore';

export function StatusBar() {
  const { t } = useI18n();
  const mode = useWorkspaceStore((s) => s.mode);

  return (
    <footer
      className="flex items-center gap-3 px-2 shrink-0 bg-[var(--dp-bg-1)] border-t border-[var(--dp-border)] text-[11px] text-[var(--dp-text-dim)] select-none"
      style={{ height: 'var(--dp-statusbar-h)' }}
    >
      <span className="text-[var(--dp-success)]">● {t('status.ready')}</span>
      <span className="text-[var(--dp-text-faint)]">{t('status.noProject')}</span>
      <span className="ml-auto">{mode}</span>
      <span>{t('status.utf8')}</span>
    </footer>
  );
}
