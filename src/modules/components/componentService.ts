import { join } from '@tauri-apps/api/path';
import { fsService } from '@/modules/filesystem/fsService';

export type ComponentCategory =
  | 'layout' | 'navigation' | 'section' | 'button' | 'card' | 'form' | 'modal'
  | 'hero' | 'pricing' | 'sidebar' | 'widget' | 'typography' | 'media' | 'other';

export interface SavedComponent {
  id: string;
  name: string;
  category: ComponentCategory;
  html: string;
  /** free tags */
  tags?: string[];
  createdAt: number;
  updatedAt: number;
  source: 'user' | 'builtin';
}

export interface BuiltinComponent extends Omit<SavedComponent, 'createdAt' | 'updatedAt' | 'source'> {
  source?: 'builtin';
}

/** Built-in component library (real, editable HTML). */
export const BUILTIN_COMPONENTS: BuiltinComponent[] = [
  { id: 'btn-nav', name: 'Navbar', category: 'navigation', html: '<nav style="display:flex;gap:1rem;align-items:center;padding:1rem"><a href="/">Brand</a><a href="#">Home</a><a href="#">About</a><button>Get started</button></nav>' },
  { id: 'btn-footer', name: 'Footer', category: 'section', html: '<footer style="padding:2rem;border-top:1px solid #e5e5e5;text-align:center">© Site</footer>' },
  { id: 'btn-button', name: 'Button', category: 'button', html: '<button style="padding:.5rem 1rem;border-radius:8px;border:1px solid #3b5bdb;background:#3b5bdb;color:#fff">Button</button>' },
  { id: 'btn-card', name: 'Card', category: 'card', html: '<article style="border:1px solid #e5e5e5;border-radius:12px;padding:1.25rem;max-width:320px"><h3>Title</h3><p>Description text.</p></article>' },
  { id: 'btn-modal', name: 'Modal', category: 'modal', html: '<div role="dialog" aria-modal="true" style="position:fixed;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.4)"><div style="background:#fff;border-radius:12px;padding:1.5rem;min-width:280px"><h3>Title</h3><p>Content</p><button>Close</button></div></div>' },
  { id: 'btn-hero', name: 'Hero Section', category: 'hero', html: '<section style="text-align:center;padding:5rem 1.5rem"><h1>Headline</h1><p>Subheading</p><a href="#" style="display:inline-block;margin-top:1rem;padding:.6rem 1.2rem;background:#3b5bdb;color:#fff;border-radius:8px">Call to action</a></section>' },
  { id: 'btn-pricing', name: 'Pricing Table', category: 'pricing', html: '<section style="display:grid;grid-template-columns:repeat(3,1fr);gap:1rem"><div style="border:1px solid #e5e5e5;border-radius:12px;padding:1.5rem"><h3>Free</h3><p>$0</p></div><div style="border:1px solid #e5e5e5;border-radius:12px;padding:1.5rem"><h3>Pro</h3><p>$9</p></div><div style="border:1px solid #e5e5e5;border-radius:12px;padding:1.5rem"><h3>Team</h3><p>$29</p></div></section>' },
  { id: 'btn-sidebar', name: 'Sidebar', category: 'sidebar', html: '<aside style="width:220px;border-right:1px solid #e5e5e5;padding:1rem;display:flex;flex-direction:column;gap:.5rem"><a href="#">Item 1</a><a href="#">Item 2</a></aside>' },
  { id: 'btn-form', name: 'Form', category: 'form', html: '<form style="display:flex;flex-direction:column;gap:.75rem;max-width:360px"><input placeholder="Email" type="email"/><input placeholder="Password" type="password"/><button type="submit">Submit</button></form>' },
  { id: 'btn-widget', name: 'Dashboard Widget', category: 'widget', html: '<div style="border:1px solid #e5e5e5;border-radius:12px;padding:1rem"><h4>Metric</h4><strong style="font-size:1.5rem">1,240</strong></div>' },
];

const DIR = '.devplot';
const SUB = 'components';

async function componentsDir(root: string): Promise<string> {
  const dir = await join(root, DIR, SUB);
  await fsService.ensureDir(dir);
  return dir;
}

export const componentService = {
  builtins(): BuiltinComponent[] { return BUILTIN_COMPONENTS; },

  async listCustom(root: string): Promise<SavedComponent[]> {
    const dir = await componentsDir(root);
    let entries;
    try { entries = await fsService.readDir(dir); } catch { return []; }
    const out: SavedComponent[] = [];
    for (const e of entries) {
      if (e.isDir || !e.name.endsWith('.json')) continue;
      try { out.push(JSON.parse(await fsService.readTextFile(e.path)) as SavedComponent); } catch { /* skip */ }
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt);
  },

  /** Save selection (or any HTML) as a reusable component. Source stays plain HTML. */
  async saveComponent(root: string, input: { name: string; category?: ComponentCategory; html: string; tags?: string[] }): Promise<SavedComponent> {
    const dir = await componentsDir(root);
    const now = Date.now();
    const id = `cmp_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const comp: SavedComponent = {
      id, name: input.name.trim() || 'Component', category: input.category ?? 'other',
      html: input.html, tags: input.tags, createdAt: now, updatedAt: now, source: 'user',
    };
    await fsService.writeTextFile(await join(dir, `${id}.json`), JSON.stringify(comp, null, 2));
    return comp;
  },

  async removeComponent(root: string, id: string): Promise<void> {
    const dir = await componentsDir(root);
    await fsService.removePath(await join(dir, `${id}.json`));
  },

  async getComponentHtml(root: string, id: string): Promise<string | null> {
    const custom = await this.listCustom(root);
    const found = custom.find((c) => c.id === id) ?? BUILTIN_COMPONENTS.find((c) => c.id === id);
    return found?.html ?? null;
  },
};
