import { fsService } from '@/modules/filesystem/fsService';
import { parseSkillMd, slugify } from './skillParser';
import type { Skill, SkillSource } from './types';

const REF_DIRS = ['references', 'examples', 'assets'];

/** Load a skill from a directory containing SKILL.md. */
export async function loadSkillFromDir(dir: string, source: SkillSource): Promise<Skill | null> {
  const mdPath = `${dir.replace(/[\\/]+$/, '')}${dir.includes('\\') ? '\\' : '/'}SKILL.md`;
  if (!(await fsService.pathExists(mdPath))) return null;
  let text = '';
  try { text = await fsService.readTextFile(mdPath); } catch { return null; }

  const { frontmatter, body } = parseSkillMd(text);
  const name = frontmatter.name || dir.split(/[\\/]/).filter(Boolean).pop() || 'skill';

  // discover referenced extra files
  const references: string[] = [];
  for (const sub of REF_DIRS) {
    try {
      const entries = await fsService.readDir(`${dir}/${sub}`);
      for (const e of entries) references.push(e.path);
    } catch { /* none */ }
  }

  return {
    id: slugify(name),
    name,
    description: frontmatter.description ?? '',
    version: frontmatter.version != null ? String(frontmatter.version) : undefined,
    instructions: body,
    dir,
    source,
    type: source,
    enabled: true,
    references,
    installedAt: source === 'custom' ? Date.now() : undefined,
    category: frontmatter.category != null ? String(frontmatter.category) : undefined,
  };
}

/** Load referenced material for progressive disclosure. */
export async function loadReferences(skill: Skill, limit = 4000): Promise<{ name: string; content: string }[]> {
  const out: { name: string; content: string }[] = [];
  for (const ref of skill.references) {
    try {
      const content = await fsService.readTextFile(ref);
      out.push({ name: ref.split(/[\\/]/).pop() ?? ref, content: content.slice(0, limit) });
    } catch { /* skip binary/missing */ }
  }
  return out;
}
