import { describe, it, expect } from 'vitest';
import { languageFor, isBinaryExt } from './language';

describe('languageFor', () => {
  it('maps common web formats', () => {
    expect(languageFor('index.html')).toBe('html');
    expect(languageFor('style.css')).toBe('css');
    expect(languageFor('app.js')).toBe('javascript');
    expect(languageFor('main.ts')).toBe('typescript');
    expect(languageFor('component.tsx')).toBe('typescript');
    expect(languageFor('data.json')).toBe('json');
    expect(languageFor('readme.md')).toBe('markdown');
    expect(languageFor('Dockerfile')).toBe('dockerfile');
    expect(languageFor('unknown.xyz')).toBe('plaintext');
  });
});

describe('isBinaryExt', () => {
  it('detects binary', () => {
    expect(isBinaryExt('a.png')).toBe(true);
    expect(isBinaryExt('a.woff2')).toBe(true);
    expect(isBinaryExt('a.html')).toBe(false);
  });
});
