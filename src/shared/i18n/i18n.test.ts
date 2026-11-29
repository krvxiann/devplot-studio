import { describe, it, expect } from 'vitest';
import { translate, detectSystemLocale, normalizeLocale } from './index';

describe('i18n', () => {
  it('translates nested keys in ru and en', () => {
    expect(translate('en', 'app.name')).toBe('DevPlot Studio');
    expect(translate('ru', 'common.settings')).toBe('Настройки');
    expect(translate('en', 'templates.blank')).toBe('Blank Project');
    expect(translate('ru', 'templates.blank')).toBe('Пустой проект');
  });

  it('falls back to English then key', () => {
    expect(translate('ru', 'nonexistent.key')).toBe('nonexistent.key');
  });

  it('interpolates params', () => {
    // no param keys in dict; ensure template passthrough doesn't break
    expect(translate('en', 'app.name', { x: 1 })).toBe('DevPlot Studio');
  });

  it('normalizeLocale', () => {
    expect(normalizeLocale('ru')).toBe('ru');
    expect(normalizeLocale('xx')).toBe('en');
    expect(normalizeLocale(undefined)).toBe('en');
  });

  it('detectSystemLocale returns supported', () => {
    expect(['ru', 'en']).toContain(detectSystemLocale());
  });
});
