import { useState } from 'react';
import { ChevronDown, ChevronRight, File, Folder, FolderOpen } from 'lucide-react';
import type { FileNode } from './fsService';

interface ProjectTreeProps {
  node: FileNode;
  selectedPath?: string | null;
  onSelectFile?: (node: FileNode) => void;
  onSelectFolder?: (node: FileNode) => void;
  depth?: number;
}

/** Recursive DOM-style file tree mirroring on-disk structure. */
export function ProjectTree({ node, selectedPath, onSelectFile, onSelectFolder, depth = 0 }: ProjectTreeProps) {
  const [expanded, setExpanded] = useState(depth < 1);

  if (!node.isDir) {
    return (
      <button
        type="button"
        onClick={() => onSelectFile?.(node)}
        className={[
          'flex items-center gap-1.5 w-full text-left px-1.5 h-6 rounded-[4px] text-[12px] truncate',
          selectedPath === node.path ? 'bg-[var(--dp-accent-dim)] text-[var(--dp-text)]' : 'text-[var(--dp-text-dim)] hover:bg-[var(--dp-bg-3)]',
        ].join(' ')}
        style={{ paddingLeft: depth * 10 + 6 }}
        title={node.path}
      >
        <File size={13} className="shrink-0 text-[var(--dp-text-faint)]" />
        <span className="truncate">{node.name}</span>
      </button>
    );
  }

  const children = node.children ?? [];

  return (
    <div>
      <button
        type="button"
        onClick={() => { setExpanded((e) => !e); onSelectFolder?.(node); }}
        className="flex items-center gap-1 w-full text-left px-1.5 h-6 rounded-[4px] text-[12px] font-medium truncate hover:bg-[var(--dp-bg-3)] text-[var(--dp-text)]"
        style={{ paddingLeft: depth * 10 + 4 }}
        title={node.path}
      >
        {children.length > 0 ? (
          expanded ? <ChevronDown size={13} className="shrink-0 text-[var(--dp-text-faint)]" />
                   : <ChevronRight size={13} className="shrink-0 text-[var(--dp-text-faint)]" />
        ) : (
          <span className="w-[13px] shrink-0" />
        )}
        {expanded ? <FolderOpen size={13} className="shrink-0 text-[var(--dp-accent)]" />
                  : <Folder size={13} className="shrink-0 text-[var(--dp-accent)]" />}
        <span className="truncate">{node.name}</span>
      </button>
      {expanded && (
        <div>
          {children.map((child) => (
            <ProjectTree
              key={child.path}
              node={child}
              selectedPath={selectedPath}
              onSelectFile={onSelectFile}
              onSelectFolder={onSelectFolder}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
