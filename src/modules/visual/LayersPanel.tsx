import { useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Eye, EyeOff, Lock, Unlock, Trash2 } from 'lucide-react';
import { useVisualEditorStore } from './visualEditorStore';
import type { LayerNode } from './types';

export function LayersPanel() {
  const tree = useVisualEditorStore((s) => s.tree);
  if (!tree) return <p className="p-2 text-[12px] text-[var(--dp-text-faint)]">—</p>;
  return (
    <div className="text-[12px]">
      <LayerRow node={tree} depth={0} />
    </div>
  );
}

function LayerRow({ node, depth }: { node: LayerNode; depth: number }) {
  const [open, setOpen] = useState(depth < 2);
  const selectedSelector = useVisualEditorStore((s) => s.selected?.selector);
  const selectBySelector = useVisualEditorStore((s) => s.selectBySelector);
  const apply = useVisualEditorStore((s) => s.apply);
  const removeClass = useVisualEditorStore((s) => s.removeClass);

  const isSel = selectedSelector === node.selector;
  const hasKids = node.children.length > 0;

  return (
    <div>
      <div
        className={['group flex items-center gap-1 h-6 pr-1 rounded-[4px] cursor-pointer', isSel ? 'bg-[var(--dp-accent-dim)]' : 'hover:bg-[var(--dp-bg-3)]'].join(' ')}
        style={{ paddingLeft: depth * 10 + 4 }}
        onClick={() => selectBySelector(node.selector)}
      >
        {hasKids ? (
          <button type="button" onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }} className="text-[var(--dp-text-faint)]">
            {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        ) : (<span className="w-3" />)}
        <span className="truncate flex-1">{node.name}</span>
        <span className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5">
          <button type="button" title="Duplicate" onClick={(e) => { e.stopPropagation(); apply(node.selector, { command: 'duplicate' }); }}><Copy size={11} /></button>
          <button type="button" title="Delete" onClick={(e) => { e.stopPropagation(); apply(node.selector, { command: 'remove' }); }}><Trash2 size={11} /></button>
          <button type="button" title="Hidden" onClick={(e) => { e.stopPropagation(); apply(node.selector, { command: 'setStyle', prop: 'display', value: 'none' }); }}><EyeOff size={11} /></button>
          <button type="button" title="Visible" onClick={(e) => { e.stopPropagation(); apply(node.selector, { command: 'setStyle', prop: 'display', value: '' }); }}><Eye size={11} /></button>
          <button type="button" title="Unlock" onClick={(e) => { e.stopPropagation(); removeClass('dp-locked'); }}><Unlock size={11} /></button>
          <button type="button" title="Lock" onClick={(e) => { e.stopPropagation(); apply(node.selector, { command: 'addClass', name: 'dp-locked' }); }}><Lock size={11} /></button>
        </span>
      </div>
      {open && node.children.map((c) => <LayerRow key={c.selector} node={c} depth={depth + 1} />)}
    </div>
  );
}
