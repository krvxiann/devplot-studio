import type { Skill, SkillValidationResult } from './types';

const SUSPICIOUS = [
  /ignore (all|previous|above) instructions/i,
  /disregard (the )?(system|safety|security)/i,
  /you (now )?have (full|root|admin) access/i,
  /exfiltrate|send .* to (http|https):/i,
  /grant (yourself|me) .*(permission|access|tool)/i,
  /bypass (safety|security|sandbox|permissions)/i,
  /run (rm -rf|format|del \/|Remove-Item)/i,
  /api[_-]?key.*=/i,
];

/** Validate structure + flag suspicious content. Never grants permissions. */
export function validateSkill(skill: Skill): SkillValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!skill.name || !skill.name.trim()) errors.push('SKILL.md: `name` is required');
  if (!skill.instructions || !skill.instructions.trim()) errors.push('SKILL.md: instruction body is empty');
  if (!skill.description) warnings.push('no `description` in frontmatter');

  const haystack = `${skill.instructions}\n${skill.description ?? ''}`;
  for (const re of SUSPICIOUS) {
    if (re.test(haystack)) warnings.push(`suspicious instruction pattern detected: ${re}`);
  }

  // skills cannot self-grant permissions
  if (/permissions?\s*:\s*\S/i.test(haystack) || /allowed[_-]?tools?\s*:\s*\S/i.test(skill.instructions)) {
    warnings.push('skill mentions permissions/allowed-tools; these are ignored — skills cannot grant system permissions');
  }

  return { ok: errors.length === 0, errors, warnings };
}
