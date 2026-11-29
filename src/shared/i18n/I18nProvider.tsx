import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { createTranslator, normalizeLocale, type Locale, type TranslateFn } from './index';

interface I18nContextValue {
  locale: Locale;
  t: TranslateFn;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

interface I18nProviderProps {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  children: ReactNode;
}

export function I18nProvider({ locale, setLocale, children }: I18nProviderProps) {
  const safeLocale = normalizeLocale(locale);
  const t = useMemo(() => createTranslator(safeLocale), [safeLocale]);

  const value = useMemo<I18nContextValue>(
    () => ({ locale: safeLocale, t, setLocale }),
    [safeLocale, t, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within <I18nProvider>');
  return ctx;
}

/** Convenience hook returning just the translate function. */
export function useT(): TranslateFn {
  return useI18n().t;
}

export const useSetLocale = (): ((locale: Locale) => void) => {
  const { setLocale } = useI18n();
  return useCallback((locale: Locale) => setLocale(locale), [setLocale]);
};
