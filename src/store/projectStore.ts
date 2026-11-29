import { create } from 'zustand';
import { projectService } from '@/modules/project/projectService';
import { readProjectTree, type FileNode } from '@/modules/filesystem/fsService';
import type { CreateProjectInput, Project } from '@/modules/project/types';

interface ProjectState {
  current: Project | null;
  projects: Project[];
  tree: FileNode | null;
  selectedPath: string | null;
  loading: boolean;
  error: string | null;
  setSelectedPath: (path: string | null) => void;

  refreshProjects: () => Promise<void>;
  selectProject: (project: Project) => Promise<void>;
  refreshTree: () => Promise<void>;
  createProject: (input: CreateProjectInput) => Promise<Project>;
  openProjectFolder: (rootPath: string) => Promise<Project>;
  renameProject: (id: string, name: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  removeProject: (id: string, deleteFiles: boolean) => Promise<void>;
  importZip: (zipPath: string, location: string, name?: string) => Promise<Project>;
  closeProject: () => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  current: null,
  projects: [],
  tree: null,
  selectedPath: null,
  loading: false,
  error: null,

  setSelectedPath: (path) => set({ selectedPath: path }),

  refreshProjects: async () => {
    try {
      const projects = await projectService.listProjects();
      set({ projects });
    } catch (e) {
      set({ error: errMsg(e) });
    }
  },

  selectProject: async (project) => {
    set({ current: project, error: null });
    await get().refreshTree();
  },

  refreshTree: async () => {
    const cur = get().current;
    if (!cur) {
      set({ tree: null });
      return;
    }
    try {
      const tree = await readProjectTree(cur.rootPath);
      set({ tree });
    } catch (e) {
      set({ error: errMsg(e) });
    }
  },

  createProject: async (input) => {
    set({ loading: true, error: null });
    try {
      const project = await projectService.createProject(input);
      await get().refreshProjects();
      set({ loading: false });
      await get().selectProject(project);
      return project;
    } catch (e) {
      set({ loading: false, error: errMsg(e) });
      throw e;
    }
  },

  openProjectFolder: async (rootPath) => {
    set({ loading: true, error: null });
    try {
      const project = await projectService.openProjectFolder(rootPath);
      await get().refreshProjects();
      set({ loading: false });
      await get().selectProject(project);
      return project;
    } catch (e) {
      set({ loading: false, error: errMsg(e) });
      throw e;
    }
  },

  renameProject: async (id, name) => {
    await projectService.renameProject(id, name);
    await get().refreshProjects();
    const cur = get().current;
    if (cur && cur.id === id) {
      const updated = (await projectService.listProjects()).find((p) => p.id === id) ?? cur;
      await get().selectProject(updated);
    }
  },

  duplicateProject: async (id) => {
    await projectService.duplicateProject(id);
    await get().refreshProjects();
  },

  removeProject: async (id, deleteFiles) => {
    await projectService.removeProject(id, deleteFiles);
    if (get().current?.id === id) set({ current: null, tree: null });
    await get().refreshProjects();
  },

  importZip: async (zipPath, location, name) => {
    set({ loading: true, error: null });
    try {
      const project = await projectService.importZip(zipPath, location, name);
      await get().refreshProjects();
      set({ loading: false });
      await get().selectProject(project);
      return project;
    } catch (e) {
      set({ loading: false, error: errMsg(e) });
      throw e;
    }
  },

  closeProject: () => set({ current: null, tree: null, selectedPath: null }),
}));

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
