/**
 * Plugin System (architecture, minimal v1).
 * No public marketplace; no untrusted code execution. Plugins extend via typed hooks.
 * Skills (DevPlot Skills) are distinct from plugins.
 */

export type PluginContribution =
  | 'component' | 'editor-tool' | 'ai-provider' | 'integration' | 'template' | 'panel';

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  contributes: PluginContribution[];
  /** entry module (reserved; not executed untrusted in v1) */
  entry?: string;
}

export interface Plugin {
  manifest: PluginManifest;
  activate?(): void | Promise<void>;
  deactivate?(): void | Promise<void>;
}

export interface PluginRegistry {
  register(plugin: Plugin): void;
  unregister(id: string): void;
  list(): Plugin[];
  byContribution(kind: PluginContribution): Plugin[];
}

/** In-memory registry; wiring to runtime activation is a follow-up. */
export class SimplePluginRegistry implements PluginRegistry {
  private plugins = new Map<string, Plugin>();
  register(p: Plugin) { this.plugins.set(p.manifest.id, p); }
  unregister(id: string) { this.plugins.delete(id); }
  list() { return [...this.plugins.values()]; }
  byContribution(kind: PluginContribution) { return this.list().filter((p) => p.manifest.contributes.includes(kind)); }
}

export const globalPluginRegistry = new SimplePluginRegistry();
