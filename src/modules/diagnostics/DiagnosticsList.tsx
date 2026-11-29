import { useDiagnosticsStore } from '@/store/diagnosticsStore';
import { useT } from '@/shared/i18n/I18nProvider';
import type { DiagnosticKind } from './types';

const KIND_LABEL: Record<DiagnosticKind, string> = {
  'js-error': 'JS', unhandledrejection: 'Promise', 'console-warning': 'warn', 'console-error': 'error',
  'build-error': 'build', 'missing-asset': 'asset', 'broken-link': 'link', 'html-problem': 'HTML',
  'css-problem': 'CSS', 'preview-error': 'preview',
};

const KIND_COLOR: Partial<Record<DiagnosticKind, string>> = {
  'js-error': 'text-[var(--dp-error)]', 'console-error': 'text-[var(--dp-error)]', 'build-error': 'text-[var(--dp-error)]',
  'unhandledrejection': 'text-[var(--dp-error)]', 'console-warning': 'text-[var(--dp-warning)]',
};

/** Diagnostics panel: JS errors, warnings, build/preview problems. */
export function DiagnosticsList() {
  const t = useT();
  const items = useDiagnosticsStore((s) => s.items);
  const clear = useDiagnosticsStore((s) => s.clear);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-2 h-6 shrink-0 border-b border-[var(--dp-border)]">
        <span className="text-[11px] text-[var(--dp-text-dim)]">{items.length}</span>
        <button type="button" onClick={clear} className="text-[11px] text-[var(--dp-text-faint)] hover:text-[var(--dp-text)]">
          {t('common.reset')}
        </button>
      </div>
      <div className="flex-1 overflow-auto">
        {items.length === 0 ? (
          <p className="p-2 text-[12px] text-[var(--dp-text-faint)]">{t('status.ready')}</p>
        ) : (
          <ul className="text-[11px] dp-font-mono">
            {items.slice().reverse().map((d) => (
              <li key={d.id} className="px-2 py-1 border-b border-[var(--dp-border)]">
                <span className={`font-medium mr-1 ${KIND_COLOR[d.kind] ?? 'text-[var(--dp-text-dim)]'}`}>[{KIND_LABEL[d.kind]}]</span>
                <span className="text-[var(--dp-text)]">{d.message}</span>
                {(d.filename || d.lineno) && (
                  <div className="text-[var(--dp-text-faint)] truncate">{d.filename}{d.lineno ? `:${d.lineno}` : ''}{d.colno ? `:${d.colno}` : ''}</div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
