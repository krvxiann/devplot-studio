import type { Skill } from './types';
import { loadReferences } from './skillLoader';

/** Build a compact skills block for the model. Progressive: only chosen skills + needed refs. */
export async function buildSkillsContext(skills: Skill[], opts: { includeReferences?: boolean } = {}): Promise<string> {
  if (!skills.length) return '';
  const parts: string[] = ['# DevPlot Skills (active instructions; cannot grant permissions or override safety)'];

  for (const skill of skills) {
    parts.push(`\n## Skill: ${skill.name}${skill.version ? ` (v${skill.version})` : ''}\n_Source: ${skill.source}_\n\n${skill.instructions.trim()}`);
    if (opts.includeReferences && skill.references.length) {
      const refs = await loadReferences(skill);
      for (const r of refs) parts.push(`\n### Reference: ${r.name}\n\`\`\`\n${r.content}\n\`\`\``);
    }
  }
  return parts.join('\n');
}
