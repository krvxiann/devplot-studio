export type Locale = 'ru' | 'en';

export const LOCALES: readonly Locale[] = ['ru', 'en'] as const;

export const DEFAULT_LOCALE: Locale = 'en';

/** Recursive dictionary shape. Leaves are strings. */
export type Dict = { [key: string]: string | Dict };

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends Dict ? DeepPartial<T[K]> : T[K];
};

export function isLocale(value: unknown): value is Locale {
  return value === 'ru' || value === 'en';
}
