import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '@/shared/i18n/I18nProvider';
import { Button } from '@/shared/ui';
import { useSettingsStore, type Theme } from '@/store/settingsStore';
import { LOCALES, type Locale } from '@/shared/i18n';
import { AiProvidersSettings } from '@/modules/ai/AiProvidersSettings';

interface Category {
  id: string;
  key: string;
}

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

export function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const [active, setActive] = useState<string>('appearance');

  const theme = useSettingsStore((s) => s.appearance.theme);
  const reduceMotion = useSettingsStore((s) => s.appearance.reduceMotion);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const language = useSettingsStore((s) => s.appearance.language);
  const setLanguageStore = useSettingsStore((s) => s.setLanguage);

  function onSetLanguage(next: Locale) {
    setLanguageStore(next);
    setLocale(next);
  }

  return (
    <div className="h-full w-full flex flex-col bg-[var(--dp-bg)]">
      {/* header */}
      <header className="flex items-center gap-2 h-10 px-3 border-b border-[var(--dp-border)] bg-[var(--dp-bg-1)] shrink-0">
        <Link to="/editor" aria-label={t('common.cancel')} className="text-[var(--dp-text-dim)] hover:text-[var(--dp-text)]">
          <ArrowLeft size={16} />
        </Link>
        <h1 className="text-[13px] font-medium">{t('settings.title')}</h1>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* categories */}
        <nav className="w-56 shrink-0 border-r border-[var(--dp-border)] bg-[var(--dp-bg-1)] overflow-auto p-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActive(c.id)}
              className={[
                'w-full text-left px-2.5 h-8 rounded-[5px] text-[12.5px] transition-colors',
                active === c.id
                  ? 'bg-[var(--dp-bg-active)] text-[var(--dp-text)]'
                  : 'text-[var(--dp-text-dim)] hover:bg-[var(--dp-bg-3)] hover:text-[var(--dp-text)]',
              ].join(' ')}
            >
              {t(c.key)}
            </button>
          ))}
        </nav>

        {/* content */}
        <div className="flex-1 min-h-0 overflow-auto p-5">
          {active === 'appearance' ? (
            <AppearanceSection
              t={t}
              locale={locale}
              language={language}
              onSetLanguage={onSetLanguage}
              theme={theme}
              onSetTheme={setTheme}
              reduceMotion={reduceMotion}
            />
          ) : active === 'aiProviders' ? (
            <AiProvidersSettings />
          ) : (
            <section className="max-w-xl">
              <h2 className="text-[14px] font-medium mb-1">{t(`settings.${active}`)}</h2>
              <p className="text-[12px] text-[var(--dp-text-dim)]">{t('settings.restartHint')}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function AppearanceSection(props: {
  t: (k: string) => string;
  locale: Locale;
  language: Locale;
  onSetLanguage: (l: Locale) => void;
  theme: Theme;
  onSetTheme: (th: Theme) => void;
  reduceMotion: boolean;
}) {
  const { t, language, onSetLanguage, theme, onSetTheme } = props;

  return (
    <section className="max-w-xl flex flex-col gap-5">
      <div>
        <h2 className="text-[14px] font-medium mb-1">{t('settings.appearance')}</h2>
      </div>

      {/* Language */}
      <div className="flex flex-col gap-1.5">
        <label className="text-[12px] font-medium text-[var(--dp-text)]">{t('settings.language')}</label>
        <p className="text-[11px] text-[var(--dp-text-faint)]">{t('settings.languageHint')}</p>
        <div className="flex gap-1.5 mt-1">
          {LOCALES.map((l) => (
            <Button
              key={l}
              variant={language === l ? 'primary' : 'default'}
              onClick={() => onSetLanguage(l)}
            >
              {l === 'ru' ? t('common.russian') : t('common.english')}
            </Button>
          ))}
        </div>
      </div>

      {/* Theme */}
      <div className="flex flex-col gap-1.5">
        <label className="text-[12px] font-medium text-[var(--dp-text)]">{t('settings.theme')}</label>
        <div className="flex gap-1.5 mt-1">
          {THEMES.map((th) => (
            <Button key={th} variant={theme === th ? 'primary' : 'default'} onClick={() => onSetTheme(th)}>
              {t(`common.${th}`)}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
