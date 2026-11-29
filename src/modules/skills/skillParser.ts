import type { SkillFrontmatter } from './types';

export interface ParsedSkillMd {
  frontmatter: SkillFrontmatter;
  body: string;
}

/**
 * Parse SKILL.md: optional YAML frontmatter (--- ... ---) + markdown body.
 * Minimal YAML subset sufficient for Skills (scalars, inline lists, nested shallow).
 * Compatible with Claude Code `SKILL.md`.
 */
export function parseSkillMd(text: string): ParsedSkillMd {
  const normalized = text.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
  if (normalized.startsWith('---')) {
    const end = normalized.indexOf('\n---', 3);
    if (end !== -1) {
      const fmRaw = normalized.slice(3, end).trim();
      const body = normalized.slice(end + 4).replace(/^\n/, '');
      return { frontmatter: parseYamlSubset(fmRaw), body };
    }
  }
  return { frontmatter: { name: '', description: '' }, body: normalized };
}

function parseYamlSubset(yaml: string): SkillFrontmatter {
  const out: Record<string, unknown> = {};
  const lines = yaml.split('\n');
  let currentKey: string | null = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    // list item under currentKey
    const listMatch = line.match(/^\s+-\s+(.*)$/);
    if (listMatch && currentKey) {
      const arr = (out[currentKey] as unknown[]) ?? [];
      arr.push(scalar(listMatch[1]));
      out[currentKey] = arr;
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) {
      const key = kv[1];
      const value = kv[2];
      currentKey = key;
      if (value === '' ) { out[key] = []; }
      else if (value === '|' || value === '>') { out[key] = ''; }
      else out[key] = scalar(value);
    }
  }
  return { name: String(out.name ?? ''), description: out.description != null ? String(out.description) : undefined, ...out } as SkillFrontmatter;
}

function scalar(s: string): unknown {
  const t = s.trim();
  if (t === '' ) return '';
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (t === 'null' || t === '~') return null;
  if (t.startsWith('[') && t.endsWith(']')) {
    const inner = t.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((x) => scalar(x));
  }
  const n = Number(t);
  if (!Number.isNaN(n) && /^-?\d+(\.\d+)?$/.test(t)) return n;
  return t;
}

export function slugify(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'skill';
}
