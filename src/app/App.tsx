import { useCallback, useEffect } from 'react';
import { I18nProvider } from '@/shared/i18n/I18nProvider';
import { useSettingsStore, type Theme } from '@/store/settingsStore';
import { AppRouter } from './router';
import { ErrorBoundary } from './ErrorBoundary';
import type { Locale } from '@/shared/i18n';

function resolveTheme(theme: Theme): 'dark' | 'light' {
  if (theme === 'system') {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return theme;
}

export function App() {
  const language = useSettingsStore((s) => s.appearance.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const theme = useSettingsStore((s) => s.appearance.theme);
  const reduceMotion = useSettingsStore((s) => s.appearance.reduceMotion);
  const uiScale = useSettingsStore((s) => s.appearance.uiScale);

  // Keep <html> in sync.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      root.dataset.theme = resolveTheme(theme);
    };
    apply();
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
    return undefined;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = reduceMotion ? 'true' : 'false';
  }, [reduceMotion]);

  // whole-interface scale (accessibility + "bigger UI")
  useEffect(() => {
    document.documentElement.style.zoom = String(uiScale || 1);
  }, [uiScale]);

  const setLocale = useCallback((locale: Locale) => setLanguage(locale), [setLanguage]);

  return (
    <ErrorBoundary>
      <I18nProvider locale={language} setLocale={setLocale}>
        <AppRouter />
      </I18nProvider>
    </ErrorBoundary>
  );
}
