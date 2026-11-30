import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '@/shared/i18n/I18nProvider';
import { Button } from '@/shared/ui';
import { useSettingsStore, type Theme } from '@/store/settingsStore';
import { LOCALES, type Locale } from '@/shared/i18n';
import { AiProvidersSettings } from '@/modules/ai/AiProvidersSettings';
import { useAiProviderStore } from '@/store/aiProviderStore';
import type { AiMode } from '@/modules/ai/types';

interface Category { id: string; key: string }

const CATEGORIES: Category[] = [
  { id: 'appearance', key: 'settings.appearance' },
  { id: 'editor', key: 'settings.editor' },
  { id: 'visualEditor', key: 'settings.visualEditor' },
  { id: 'aiProviders', key: 'settings.aiProviders' },
  { id: 'aiModels', key: 'settings.aiModels' },
  { id: 'aiAgent', key: 'settings.aiAgent' },
  { id: 'preview', key: 'settings.preview' },
  { id: 'projects', key: 'settings.projects' },
  { id: 'fileHandling', key: 'settings.fileHandling' },
  { id: 'keyboardShortcuts', key: 'settings.keyboardShortcuts' },
  { id: 'performance', key: 'settings.performance' },
  { id: 'advanced', key: 'settings.advanced' },
];

const THEMES: Theme[] = ['dark', 'light', 'system'];
const AI_MODES: AiMode[] = ['ask', 'suggest', 'edit', 'agent'];

export function SettingsPage() {
  const { t, setLocale } = useI18n();
  const [active, setActive] = useState<string>('appearance');

  const s = useSettingsStore();
  const language = s.appearance.language;
  const theme = s.appearance.theme;

  function onSetLanguage(next: Locale) { s.setLanguage(next); setLocale(next); }

  return (
    <div className="h-full w-full flex flex-col bg-[var(--dp-bg)]">
      <header className="flex items-center gap-2 h-10 px-3 border-b border-[var(--dp-border)] bg-[var(--dp-bg-1)] shrink-0">
        <Link to="/editor" aria-label={t('common.cancel')} className="text-[var(--dp-text-dim)] hover:text-[var(--dp-text)]"><ArrowLeft size={16} /></Link>
        <h1 className="text-[13px] font-medium">{t('settings.title')}</h1>
      </header>

      <div className="flex flex-1 min-h-0">
        <nav className="w-56 shrink-0 border-r border-[var(--dp-border)] bg-[var(--dp-bg-1)] overflow-auto p-1.5">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" onClick={() => setActive(c.id)}
              className={['w-full text-left px-2.5 h-8 rounded-[5px] text-[12.5px] transition-colors',
                active === c.id ? 'bg-[var(--dp-bg-active)] text-[var(--dp-text)]' : 'text-[var(--dp-text-dim)] hover:bg-[var(--dp-bg-3)] hover:text-[var(--dp-text)]'].join(' ')}>
              {t(c.key)}
            </button>
          ))}
        </nav>

        <div className="flex-1 min-h-0 overflow-auto p-5">
          {active === 'appearance' && (
            <Section title={t('settings.appearance')}>
              <Row label={t('settings.language')} hint={t('settings.languageHint')}>
                <div className="flex gap-1.5">
                  {LOCALES.map((l) => <Button key={l} variant={language === l ? 'primary' : 'default'} onClick={() => onSetLanguage(l)}>{l === 'ru' ? t('common.russian') : t('common.english')}</Button>)}
                </div>
              </Row>
              <Row label={t('settings.theme')}>
                <div className="flex gap-1.5">{THEMES.map((th) => <Button key={th} variant={theme === th ? 'primary' : 'default'} onClick={() => s.setTheme(th)}>{t(`common.${th}`)}</Button>)}</div>
              </Row>
              <Toggle label={t('settings.reduceMotion')} checked={s.appearance.reduceMotion} onChange={(v) => s.setAppearance({ reduceMotion: v })} />
              <NumField label={t('settings.uiScale')} value={s.appearance.uiScale} min={0.8} max={1.5} step={0.05} onChange={(v) => s.setAppearance({ uiScale: v })} />
            </Section>
          )}

          {active === 'editor' && (
            <Section title={t('settings.editor')}>
              <NumField label={t('settings.fontSize')} value={s.editor.fontSize} min={8} max={32} onChange={(v) => s.setEditor({ fontSize: v })} />
              <TextField label={t('settings.fontFamily')} value={s.editor.fontFamily} onChange={(v) => s.setEditor({ fontFamily: v })} />
              <NumField label={t('settings.tabSize')} value={s.editor.tabSize} min={1} max={8} onChange={(v) => s.setEditor({ tabSize: v })} />
              <Toggle label={t('settings.wordWrap')} checked={s.editor.wordWrap} onChange={(v) => s.setEditor({ wordWrap: v })} />
              <Toggle label={t('settings.minimap')} checked={s.editor.minimap} onChange={(v) => s.setEditor({ minimap: v })} />
              <Toggle label={t('settings.formatOnSave')} checked={s.editor.formatOnSave} onChange={(v) => s.setEditor({ formatOnSave: v })} />
            </Section>
          )}

          {active === 'visualEditor' && (
            <Section title={t('settings.visualEditor')}>
              <Toggle label={t('settings.snapToGrid')} checked={s.visualEditor.snapToGrid} onChange={(v) => s.setVisualEditor({ snapToGrid: v })} />
              <NumField label={t('settings.gridSize')} value={s.visualEditor.gridSize} min={1} max={64} onChange={(v) => s.setVisualEditor({ gridSize: v })} />
              <Toggle label={t('settings.showGuides')} checked={s.visualEditor.showGuides} onChange={(v) => s.setVisualEditor({ showGuides: v })} />
              <Toggle label={t('settings.showRulers')} checked={s.visualEditor.showRulers} onChange={(v) => s.setVisualEditor({ showRulers: v })} />
            </Section>
          )}

          {active === 'aiProviders' && <AiProvidersSettings />}
          {active === 'aiModels' && <AiModelsSection />}

          {active === 'aiAgent' && (
            <Section title={t('settings.aiAgent')}>
              <Row label={t('settings.defaultMode')}>
                <select value={s.ai.mode} onChange={(e) => s.setAi({ mode: e.target.value as AiMode })} className="h-7 px-2 text-[12px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]">
                  {AI_MODES.map((m) => <option key={m} value={m}>{t(`ai.${m}`)}</option>)}
                </select>
              </Row>
              <NumField label={t('settings.maxSteps')} value={s.ai.maxSteps} min={1} max={50} onChange={(v) => s.setAi({ maxSteps: v })} />
            </Section>
          )}

          {active === 'preview' && (
            <Section title={t('settings.preview')}>
              <Toggle label={t('settings.autoReload')} checked={s.preview.autoReload} onChange={(v) => s.setPreview({ autoReload: v })} />
              <Row label={t('settings.defaultDevice')}>
                <select value={s.preview.defaultDevice} onChange={(e) => s.setPreview({ defaultDevice: e.target.value as typeof s.preview.defaultDevice })} className="h-7 px-2 text-[12px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]">
                  <option value="desktop">{t('preview.desktop')}</option>
                  <option value="tablet">{t('preview.tablet')}</option>
                  <option value="mobile">{t('preview.mobile')}</option>
                  <option value="custom">{t('preview.custom')}</option>
                </select>
              </Row>
              <NumField label={t('settings.reloadDelayMs')} value={s.preview.reloadDelayMs} min={0} max={5000} step={50} onChange={(v) => s.setPreview({ reloadDelayMs: v })} />
            </Section>
          )}

          {active === 'projects' && (
            <Section title={t('settings.projects')}>
              <TextField label={t('settings.defaultProjectsLocation')} value={s.projects.defaultProjectsLocation} onChange={(v) => s.setProjects({ defaultProjectsLocation: v })} />
              <NumField label={t('settings.recentLimit')} value={s.projects.recentLimit} min={1} max={100} onChange={(v) => s.setProjects({ recentLimit: v })} />
            </Section>
          )}

          {active === 'fileHandling' && (
            <Section title={t('settings.fileHandling')}>
              <Toggle label={t('settings.showHidden')} checked={s.fileHandling.showHidden} onChange={(v) => s.setFileHandling({ showHidden: v })} />
              <Toggle label={t('settings.ignoreNodeModules')} checked={s.fileHandling.ignoreNodeModules} onChange={(v) => s.setFileHandling({ ignoreNodeModules: v })} />
            </Section>
          )}

          {active === 'keyboardShortcuts' && <ShortcutsSection title={t('settings.keyboardShortcuts')} />}

          {active === 'performance' && (
            <Section title={t('settings.performance')}>
              <Toggle label={t('settings.reduceMotion')} checked={s.appearance.reduceMotion} onChange={(v) => s.setAppearance({ reduceMotion: v })} />
              <p className="text-[11px] text-[var(--dp-text-faint)]">{t('settings.performanceHint')}</p>
            </Section>
          )}

          {active === 'advanced' && (
            <Section title={t('settings.advanced')}>
              <div className="flex gap-2"><Button variant="danger" onClick={() => s.reset()}>{t('common.reset')} {t('settings.title')}</Button></div>
              <p className="text-[11px] text-[var(--dp-text-faint)]">{t('settings.restartHint')}</p>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

function AiModelsSection() {
  const { t } = useI18n();
  const providers = useAiProviderStore((x) => x.providers);
  const activeId = useAiProviderStore((x) => x.activeProviderId);
  const updateProvider = useAiProviderStore((x) => x.updateProvider);
  const active = providers.find((p) => p.id === activeId) ?? null;

  return (
    <Section title={t('settings.aiModels')}>
      {!active ? <p className="text-[12px] text-[var(--dp-text-faint)]">{t('aiProviders.configure')}</p> : (
        <>
          <TextField label={t('aiModels.model')} value={active.model} onChange={(v) => updateProvider(active.id, { model: v })} />
          <NumField label={t('aiModels.temperature')} value={active.temperature ?? 0.3} min={0} max={2} step={0.1} onChange={(v) => updateProvider(active.id, { temperature: v })} />
          <NumField label={t('aiModels.maxTokens')} value={active.maxTokens ?? 4096} min={1} max={200000} step={256} onChange={(v) => updateProvider(active.id, { maxTokens: v })} />
        </>
      )}
    </Section>
  );
}

const SHORTCUTS: [string, string][] = [
  ['Ctrl+S', 'save'], ['Ctrl+Z', 'undo'], ['Ctrl+Y', 'redo'], ['Ctrl+F', 'find'], ['Ctrl+K', 'commandPalette'],
  ['F12', 'devTools'], ['Ctrl+Enter', 'send'], ['Ctrl+,', 'settings'],
];

function ShortcutsSection({ title }: { title: string }) {
  return (
    <Section title={title}>
      <div className="flex flex-col gap-1">
        {SHORTCUTS.map(([keys, label]) => (
          <div key={keys} className="flex items-center justify-between text-[12px]"><span className="text-[var(--dp-text-dim)]">{label}</span><kbd className="dp-font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--dp-bg-2)] border border-[var(--dp-border)]">{keys}</kbd></div>
        ))}
      </div>
    </Section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="max-w-xl flex flex-col gap-3"><h2 className="text-[14px] font-medium">{title}</h2>{children}</section>;
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0"><div className="text-[12px] text-[var(--dp-text)]">{label}</div>{hint && <div className="text-[11px] text-[var(--dp-text-faint)] mt-0.5">{hint}</div>}</div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer">
      <span className="text-[12px] text-[var(--dp-text)]">{label}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`w-9 h-5 rounded-full transition-colors relative ${checked ? 'bg-[var(--dp-accent)]' : 'bg-[var(--dp-bg-3)] border border-[var(--dp-border-strong)]'}`}>
        <span className={`absolute top-0.5 size-4 rounded-full bg-white transition-all ${checked ? 'left-4' : 'left-0.5'}`} />
      </button>
    </label>
  );
}

function NumField({ label, value, onChange, min, max, step = 1 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <Row label={label}>
      <input type="number" value={value} min={min} max={max} step={step} onChange={(e) => onChange(Number(e.target.value))}
        className="w-28 h-7 px-2 text-[12px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]" />
    </Row>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Row label={label}>
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)}
        className="w-56 h-7 px-2 text-[12px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]" />
    </Row>
  );
}
