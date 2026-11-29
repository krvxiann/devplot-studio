import { DEFAULT_LOCALE, isLocale, type Dict, type Locale } from './types';
import en from './en';
import ru from './ru';

export * from './types';
export { en, ru };

const DICTIONARIES: Record<Locale, Dict> = { en, ru };

function getNode(dict: Dict, key: string): string | Dict | undefined {
  const parts = key.split('.');
  let node: string | Dict | undefined = dict;
  for (const part of parts) {
    if (node == null || typeof node === 'string') return undefined;
    node = node[part];
  }
  return node;
}

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_m, name: string) =>
    name in params ? String(params[name]) : `{${name}}`,
  );
}

/** Resolve a dotted key against a locale, falling back to English, then the key itself. */
export function translate(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>,
): string {
  const primary = getNode(DICTIONARIES[locale], key);
  if (typeof primary === 'string') return interpolate(primary, params);

  const fallback = getNode(DICTIONARIES[DEFAULT_LOCALE], key);
  if (typeof fallback === 'string') return interpolate(fallback, params);

  return key;
}

export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export function createTranslator(locale: Locale): TranslateFn {
  return (key, params) => translate(locale, key, params);
}

/** Detect a supported locale from the runtime environment. */
export function detectSystemLocale(): Locale {
  const candidates: string[] = [];
  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages);
    if (navigator.language) candidates.push(navigator.language);
  }
  for (const raw of candidates) {
    const lang = raw.toLowerCase().split('-')[0];
    if (isLocale(lang)) return lang;
  }
  return DEFAULT_LOCALE;
}

export function normalizeLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
