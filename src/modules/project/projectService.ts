import { appDataDir, join } from '@tauri-apps/api/path';
import { fsService } from '@/modules/filesystem/fsService';
import { getTemplate } from './templates';
import type {
  CreateProjectInput,
  Project,
  ProjectRegistry,
  ProjectType,
  TemplateId,
} from './types';

const REGISTRY_FILE = 'projects.json';

let appDataCache: string | null = null;
async function appData(): Promise<string> {
  if (appDataCache) return appDataCache;
  appDataCache = await appDataDir();
  return appDataCache;
}

async function registryPath(): Promise<string> {
  return join(await appData(), REGISTRY_FILE);
}

async function defaultProjectsDir(): Promise<string> {
  return join(await appData(), 'projects');
}

async function loadRegistry(): Promise<ProjectRegistry> {
  try {
    const p = await registryPath();
    if (await fsService.pathExists(p)) {
      const raw = await fsService.readTextFile(p);
      const parsed = JSON.parse(raw) as ProjectRegistry;
      if (parsed && Array.isArray(parsed.projects)) return { version: 1, projects: parsed.projects };
    }
  } catch {
    /* corrupt registry -> start empty, don't destroy user files */
  }
  return { version: 1, projects: [] };
}

async function saveRegistry(reg: ProjectRegistry): Promise<void> {
  const p = await registryPath();
  await fsService.writeTextFile(p, JSON.stringify(reg, null, 2));
}

export function sanitizeName(name: string): string {
  return (
    name
      .trim()
      .replace(/[<>:"/\\|?*]+/g, '-')
      .replace(/\s+/g, ' ')
      .replace(/[. ]+$/g, '') || 'project'
  );
}

function newId(): string {
  return `prj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Detect project type from on-disk markers (best-effort). */
export async function detectProjectType(rootPath: string): Promise<ProjectType> {
  try {
    const pkgPath = await join(rootPath, 'package.json');
    if (await fsService.pathExists(pkgPath)) {
      const pkg = JSON.parse(await fsService.readTextFile(pkgPath)) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      if ('vite' in deps || Object.keys(deps).some((k) => k.startsWith('@vitejs/'))) return 'vite';
      return 'node';
    }
  } catch {
    /* ignore */
  }
  try {
    if (await fsService.pathExists(await join(rootPath, 'index.html'))) return 'static';
  } catch {
    /* ignore */
  }
  return 'unknown';
}

export const projectService = {
  async listProjects(): Promise<Project[]> {
    const reg = await loadRegistry();
    return [...reg.projects].sort((a, b) => (b.lastOpenedAt ?? b.updatedAt) - (a.lastOpenedAt ?? a.updatedAt));
  },

  async recentProjects(limit = 10): Promise<Project[]> {
    return (await this.listProjects()).slice(0, limit);
  },

  async defaultProjectsDir(): Promise<string> {
    const dir = await defaultProjectsDir();
    await fsService.ensureDir(dir);
    return dir;
  },

  async createProject(input: CreateProjectInput): Promise<Project> {
    const template = getTemplate(input.templateId as TemplateId);
    if (!template) throw new Error(`Unknown template: ${input.templateId}`);

    const safeName = sanitizeName(input.name);
    const rootPath = await join(input.location, safeName);

    // refuse to clobber an existing non-empty folder
    if (await fsService.pathExists(rootPath)) {
      let empty = true;
      try {
        empty = (await fsService.readDir(rootPath)).length === 0;
      } catch {
        empty = false;
      }
      if (!empty) throw new Error(`Folder already exists and is not empty: ${rootPath}`);
    } else {
      await fsService.ensureDir(rootPath);
    }

    const files = template.files(safeName);
    for (const [rel, contents] of Object.entries(files)) {
      const target = await join(rootPath, rel);
      await fsService.writeTextFile(target, contents);
    }

    const now = Date.now();
    const project: Project = {
      id: newId(),
      name: input.name.trim() || safeName,
      rootPath,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now,
      templateId: input.templateId,
      type: await detectProjectType(rootPath),
    };

    const reg = await loadRegistry();
    reg.projects.push(project);
    await saveRegistry(reg);
    return project;
  },

  /** Open an existing folder as a project (or reuse a known entry). */
  async openProjectFolder(rootPath: string): Promise<Project> {
    if (!(await fsService.pathExists(rootPath))) throw new Error(`Folder not found: ${rootPath}`);
    const reg = await loadRegistry();
    const name = rootPath.split(/[\\/]/).filter(Boolean).pop() ?? rootPath;
    const now = Date.now();

    let project = reg.projects.find((p) => p.rootPath.toLowerCase() === rootPath.toLowerCase());
    if (project) {
      project.lastOpenedAt = now;
      project.updatedAt = now;
      project.type = await detectProjectType(rootPath);
    } else {
      project = {
        id: newId(),
        name,
        rootPath,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: now,
        type: await detectProjectType(rootPath),
      };
      reg.projects.push(project);
    }
    await saveRegistry(reg);
    return project;
  },

  async renameProject(id: string, name: string): Promise<Project> {
    const reg = await loadRegistry();
    const project = reg.projects.find((p) => p.id === id);
    if (!project) throw new Error(`Project not found: ${id}`);

    const safeName = sanitizeName(name);
    const parent = project.rootPath.split(/[\\/]/).slice(0, -1).join('\\');
    const newRoot = parent ? await join(parent, safeName) : safeName;

    if (newRoot.toLowerCase() !== project.rootPath.toLowerCase()) {
      if (await fsService.pathExists(newRoot)) throw new Error(`Target already exists: ${newRoot}`);
      await fsService.renamePath(project.rootPath, newRoot);
      project.rootPath = newRoot;
    }
    project.name = name.trim() || safeName;
    project.updatedAt = Date.now();
    await saveRegistry(reg);
    return project;
  },

  async duplicateProject(id: string): Promise<Project> {
    const reg = await loadRegistry();
    const src = reg.projects.find((p) => p.id === id);
    if (!src) throw new Error(`Project not found: ${id}`);

    const parent = src.rootPath.split(/[\\/]/).slice(0, -1).join('\\');
    const baseName = `${sanitizeName(src.name)} copy`;
    let destName = baseName;
    let dest = parent ? await join(parent, destName) : destName;
    let i = 2;
    while (await fsService.pathExists(dest)) {
      destName = `${baseName} ${i++}`;
      dest = parent ? await join(parent, destName) : destName;
    }

    await fsService.copyDirRecursive(src.rootPath, dest);

    const now = Date.now();
    const copy: Project = {
      ...src,
      id: newId(),
      name: destName,
      rootPath: dest,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now,
    };
    reg.projects.push(copy);
    await saveRegistry(reg);
    return copy;
  },

  /** Remove project from list. Optionally delete files from disk (requires explicit confirmation by caller). */
  async removeProject(id: string, deleteFiles: boolean): Promise<void> {
    const reg = await loadRegistry();
    const idx = reg.projects.findIndex((p) => p.id === id);
    if (idx === -1) return;
    const [project] = reg.projects.splice(idx, 1);
    await saveRegistry(reg);
    if (deleteFiles) {
      // safety: never delete a bare drive root or app data root
      const root = project.rootPath.trim();
      if (root.length > 3 && !root.endsWith(':') && !root.endsWith(':\\')) {
        await fsService.removePath(project.rootPath);
      }
    }
  },

  /** Safe ZIP import into `location`, then register the project. */
  async importZip(zipPath: string, location: string, name?: string): Promise<Project> {
    const base = name?.trim() || zipPath.split(/[\\/]/).pop()?.replace(/\.zip$/i, '') || 'imported';
    const safeName = sanitizeName(base);
    const dest = await join(location, safeName);
    await fsService.ensureDir(dest);
    await fsService.importZip(zipPath, dest);
    return this.openProjectFolder(dest);
  },

  /** Import an existing website/folder (any structure). No files are rewritten. */
  async importExistingSite(rootPath: string): Promise<Project> {
    return this.openProjectFolder(rootPath);
  },
};
