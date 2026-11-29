/** Project domain types. Projects are ordinary folders; no proprietary required format. */

export type TemplateId =
  | 'blank'
  | 'landing-page'
  | 'portfolio'
  | 'dashboard'
  | 'blog'
  | 'documentation'
  | 'store'
  | 'web-application';

export interface Project {
  id: string;
  name: string;
  /** absolute path to project root on disk */
  rootPath: string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt?: number;
  templateId?: TemplateId;
  /** cached, not authoritative */
  type?: ProjectType;
}

export type ProjectType =
  | 'static'      // plain HTML/CSS/JS
  | 'vite'        // Vite project (package.json + vite)
  | 'node'        // Node project
  | 'unknown';

export interface CreateProjectInput {
  name: string;
  /** parent directory where the project folder is created */
  location: string;
  templateId: TemplateId;
}

export interface ProjectRegistry {
  version: 1;
  projects: Project[];
}

export interface TemplateInfo {
  id: TemplateId;
  /** i18n key for name */
  nameKey: string;
  /** i18n key for description */
  descriptionKey: string;
  category: 'basic' | 'marketing' | 'content' | 'app';
}

/** A template produces a real set of project files. */
export interface ProjectTemplate {
  id: TemplateId;
  info: TemplateInfo;
  /** relative path -> file contents */
  files: (name: string) => Record<string, string>;
}
