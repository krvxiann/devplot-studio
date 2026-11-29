import { SkillPriority, type Skill, type SkillActivation } from './types';
import { CORE_SKILL_ID } from './builtinSkills';

/** Map a request to relevant skills. Only relevant skills; always include DevPlot Core. */
const KEYWORDS: Record<string, string[]> = {
  'responsive-design': ['responsive', 'mobile', 'tablet', 'media query', 'breakpoint', 'адаптив', 'мобильн', 'responsive'],
  'ui-ux-design': ['design', 'ui', 'ux', 'style', 'color', 'typography', 'layout', 'hero', 'дизайн', 'стил', 'цвет', 'типограф'],
  'web-development': ['html', 'css', 'javascript', 'typescript', 'frontend', 'component', 'markup', 'вёрстк', 'верстка'],
  'debugging': ['bug', 'error', 'fix', 'debug', 'broken', 'not working', 'ошибк', 'баг', 'не работает', 'исправ'],
  'performance-optimization': ['performance', 'speed', 'optimize', 'loading', 'memory', 'fast', 'производительн', 'оптимиз', 'скорость'],
  'clean-code': ['refactor', 'cleanup', 'readable', 'modular', 'duplicate', 'рефактор', 'дубл'],
};

/** Built-in always-on + always relevant for a task. */
export function resolveSkills(query: string, available: Skill[], manualIds: string[] = []): SkillActivation[] {
  const q = query.toLowerCase();
  const byId = new Map(available.map((s) => [s.id, s]));
  const chosen = new Map<string, SkillActivation>();

  function add(id: string, reason: string, manual: boolean, priority: SkillPriority) {
    const skill = byId.get(id);
    if (!skill || !skill.enabled) return;
    const existing = chosen.get(id);
    if (existing) return;
    chosen.set(id, { skillId: id, name: skill.name, source: skill.source, reason, manual, activatedAt: Date.now(), priority } as SkillActivation & { priority: number });
  }

  // 1) always DevPlot Core
  add(CORE_SKILL_ID, 'always active', false, SkillPriority.DevPlotCore);

  // 2) keyword matching for relevant built-ins + custom
  for (const skill of available) {
    if (!skill.enabled || chosen.has(skill.id)) continue;
    const kws = KEYWORDS[skill.id];
    let reason = '';
    if (kws && kws.some((k) => q.includes(k.toLowerCase()))) reason = 'relevant to request';
    else {
      // custom skill relevance: name/description overlap
      const hay = `${skill.name} ${skill.description}`.toLowerCase();
      const words = q.split(/\s+/).filter((w) => w.length > 3);
      if (words.some((w) => hay.includes(w))) reason = 'matches request';
      else if (skill.source === 'custom' && matchesCustom(q, skill)) reason = 'custom skill matches';
    }
    if (reason) add(skill.id, reason, false, skill.source === 'builtin' ? SkillPriority.Builtin : SkillPriority.Custom);
  }

  // 3) manual selections (highest among skills, still below system/core)
  for (const id of manualIds) add(id, 'selected by user', true, SkillPriority.Custom);

  // order by priority then name
  return Array.from(chosen.values()).sort((a, b) => {
    const pa = (a as SkillActivation & { priority?: number }).priority ?? SkillPriority.Custom;
    const pb = (b as SkillActivation & { priority?: number }).priority ?? SkillPriority.Custom;
    return pa - pb || a.name.localeCompare(b.name);
  });
}

function matchesCustom(q: string, skill: Skill): boolean {
  const words = `${skill.name} ${skill.description}`.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  return words.some((w) => q.includes(w));
}

/** Ordered list of skills by priority for context building. */
export function orderByPriority(skills: Skill[]): Skill[] {
  return [...skills].sort((a, b) => priorityOf(a) - priorityOf(b));
}

function priorityOf(s: Skill): number {
  if (s.id === CORE_SKILL_ID) return SkillPriority.DevPlotCore;
  return s.source === 'builtin' ? SkillPriority.Builtin : SkillPriority.Custom;
}
