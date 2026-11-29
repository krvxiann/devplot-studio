import { appDataDir, join } from '@tauri-apps/api/path';
import { fsService } from '@/modules/filesystem/fsService';
import { BUILTIN_SKILLS } from './builtinSkills';
import { loadSkillFromDir } from './skillLoader';
import { validateSkill } from './skillValidator';
import type { Skill } from './types';

const CUSTOM_SUBDIR = 'skills';
const STATE_FILE = 'skills-state.json';

interface SkillState { disabled: string[] }

async function appData(): Promise<string> { return appDataDir(); }

export async function customSkillsDir(): Promise<string> {
  const dir = await join(await appData(), CUSTOM_SUBDIR);
  await fsService.ensureDir(dir);
  return dir;
}

async function loadState(): Promise<SkillState> {
  try {
    const p = await join(await appData(), STATE_FILE);
    if (await fsService.pathExists(p)) return JSON.parse(await fsService.readTextFile(p)) as SkillState;
  } catch { /* ignore */ }
  return { disabled: [] };
}

async function saveState(state: SkillState): Promise<void> {
  const p = await join(await appData(), STATE_FILE);
  await fsService.writeTextFile(p, JSON.stringify(state, null, 2));
}

/** All skills: built-ins + custom; applies persisted enable/disable. */
export async function listSkills(): Promise<Skill[]> {
  const state = await loadState();
  const disabled = new Set(state.disabled);

  const builtin = BUILTIN_SKILLS.map((s) => ({ ...s, enabled: !disabled.has(s.id) }));

  const custom: Skill[] = [];
  const dir = await customSkillsDir();
  try {
    const entries = await fsService.readDir(dir);
    for (const e of entries) {
      if (!e.isDir) continue;
      const skill = await loadSkillFromDir(e.path, 'custom');
      if (skill) {
        skill.enabled = !disabled.has(skill.id);
        skill.installedAt = skill.installedAt ?? 0;
        const v = validateSkill(skill);
        skill.warnings = v.warnings;
        custom.push(skill);
      }
    }
  } catch { /* none */ }

  return [...builtin, ...custom.sort((a, b) => (b.installedAt ?? 0) - (a.installedAt ?? 0))];
}

export async function setSkillEnabled(id: string, enabled: boolean): Promise<void> {
  const state = await loadState();
  const disabled = new Set(state.disabled);
  if (enabled) disabled.delete(id); else disabled.add(id);
  await saveState({ disabled: [...disabled] });
}
