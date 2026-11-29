export type SkillSource = 'builtin' | 'custom';
export type SkillType = 'builtin' | 'custom';

export interface SkillFrontmatter {
  name: string;
  description?: string;
  version?: string;
  /** free-form; never grants permissions */
  [key: string]: unknown;
}

export interface Skill {
  /** stable id (folder name or slug) */
  id: string;
  name: string;
  description: string;
  version?: string;
  /** markdown body (instructions) */
  instructions: string;
  /** absolute path to skill directory, if on disk */
  dir?: string;
  source: SkillSource;
  type: SkillType;
  enabled: boolean;
  /** paths to referenced extra files (references/, examples/, assets/) */
  references: string[];
  /** auto vs manual activation tracked at runtime */
  installedAt?: number;
  category?: string;
  /** anything suspicious found by validator */
  warnings?: string[];
}

export interface SkillValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

export interface SkillActivation {
  skillId: string;
  name: string;
  source: SkillSource;
  reason: string;
  /** auto-selected vs user-selected */
  manual: boolean;
  activatedAt: number;
}

/** Priority order (lower number = higher priority). */
export enum SkillPriority {
  SystemSafety = 0,
  DevPlotCore = 1,
  ProjectInstructions = 2,
  Builtin = 3,
  Custom = 4,
  UserRequest = 5,
}
