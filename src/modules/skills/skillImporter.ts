import { join } from '@tauri-apps/api/path';
import { fsService } from '@/modules/filesystem/fsService';
import { customSkillsDir } from './skillRegistry';
import { loadSkillFromDir } from './skillLoader';
import { parseSkillMd, slugify } from './skillParser';
import { validateSkill } from './skillValidator';
import type { Skill, SkillValidationResult } from './types';

function sepFor(p: string): string { return p.includes('\\') ? '\\' : '/'; }

/** Import a skill directory containing SKILL.md. Copies into app data; safe. */
export async function importSkillFromFolder(srcDir: string): Promise<{ skill: Skill | null; validation: SkillValidationResult }> {
  const sep = sepFor(srcDir);
  const mdPath = `${srcDir.replace(/[\\/]+$/, '')}${sep}SKILL.md`;
  if (!(await fsService.pathExists(mdPath))) return { skill: null, validation: { ok: false, errors: ['SKILL.md not found in folder'], warnings: [] } };

  const text = await fsService.readTextFile(mdPath);
  const { frontmatter } = parseSkillMd(text);
  const id = slugify(frontmatter.name || srcDir.split(/[\\/]/).filter(Boolean).pop() || 'skill');

  const targetDir = await join(await customSkillsDir(), id);
  await fsService.ensureDir(targetDir);
  // copy whole skill dir (no symlinks; our copyDirRecursive skips symlinks)
  await fsService.copyDirRecursive(srcDir, targetDir);

  const skill = await loadSkillFromDir(targetDir, 'custom');
  if (!skill) return { skill: null, validation: { ok: false, errors: ['failed to load skill'], warnings: [] } };
  const validation = validateSkill(skill);
  skill.warnings = validation.warnings;
  return { skill, validation };
}

/** Import a ZIP archive safely (path traversal/symlink protection in Rust) then register. */
export async function importSkillFromZip(zipPath: string): Promise<{ skill: Skill | null; validation: SkillValidationResult }> {
  const tmpName = `zip_${Date.now().toString(36)}`;
  const tmpDir = await join(await customSkillsDir(), `_import_${tmpName}`);
  await fsService.ensureDir(tmpDir);
  await fsService.importZip(zipPath, tmpDir); // safe extraction

  // find SKILL.md (root or single nested folder)
  const root = await findSkillRoot(tmpDir);
  if (!root) {
    await fsService.removePath(tmpDir);
    return { skill: null, validation: { ok: false, errors: ['no SKILL.md found in archive'], warnings: [] } };
  }
  const result = await importSkillFromFolder(root);
  await fsService.removePath(tmpDir);
  return result;
}

async function findSkillRoot(dir: string): Promise<string | null> {
  const sep = sepFor(dir);
  if (await fsService.pathExists(`${dir}${sep}SKILL.md`)) return dir;
  try {
    const entries = await fsService.readDir(dir);
    for (const e of entries) if (e.isDir) { const r = await findSkillRoot(e.path); if (r) return r; }
  } catch { /* ignore */ }
  return null;
}

/** Create a custom skill in app data. */
export async function createSkill(input: { name: string; description?: string; instructions: string; category?: string }): Promise<Skill> {
  const id = slugify(input.name);
  const dir = await join(await customSkillsDir(), id);
  await fsService.ensureDir(dir);
  const md = `---\nname: ${input.name}\ndescription: ${input.description ?? ''}${input.category ? `\ncategory: ${input.category}` : ''}\nversion: 1.0.0\n---\n${input.instructions}\n`;
  await fsService.writeTextFile(await join(dir, 'SKILL.md'), md);
  const skill = await loadSkillFromDir(dir, 'custom');
  return skill!;
}

/** Remove a custom skill (built-ins cannot be removed). */
export async function removeCustomSkill(id: string): Promise<void> {
  const dir = await join(await customSkillsDir(), id);
  await fsService.removePath(dir);
}
