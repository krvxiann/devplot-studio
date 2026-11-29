import { useEffect } from 'react';
import { MousePointer2, Plus } from 'lucide-react';
import { PreviewPane } from '@/modules/preview/PreviewPane';
import { useVisualEditorStore } from './visualEditorStore';
import { useProjectStore } from '@/store/projectStore';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { useT } from '@/shared/i18n/I18nProvider';
import { IconButton } from '@/shared/ui';

/** Visual editor: real preview + editing tools. */
export function VisualEditor() {
  const t = useT();
  const project = useProjectStore((s) => s.current);
  const editing = useVisualEditorStore((s) => s.editing);
  const setEditing = useVisualEditorStore((s) => s.setEditing);
  const insertHtml = useVisualEditorStore((s) => s.insertHtml);
  const setCurrentFile = useVisualEditorStore((s) => s.setCurrentFile);
  const mode = useWorkspaceStore((s) => s.mode);

  // default editable file = index.html at project root
  useEffect(() => {
    if (project) setCurrentFile(`${project.rootPath.replace(/[\\/]+$/, '')}${sep(project.rootPath)}index.html`);
  }, [project, setCurrentFile]);

  // enable editing in visual/split modes
  useEffect(() => {
    if (mode !== 'code' && project) setEditing(true);
    else setEditing(false);
  }, [mode, project, setEditing]);

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex items-center gap-1 h-7 px-2 border-b border-[var(--dp-border)] bg-[var(--dp-bg-1)] shrink-0">
        <IconButton label={t('visual.select')} active={editing} size={22} onClick={() => setEditing(!editing)}><MousePointer2 size={13} /></IconButton>
        <span className="w-px h-4 bg-[var(--dp-border)] mx-1" />
        <IconButton label={t('visual.insertHeading')} size={22} onClick={() => insertHtml('<h2>Heading</h2>')}><Plus size={13} /></IconButton>
        <IconButton label={t('visual.insertText')} size={22} onClick={() => insertHtml('<p>Text</p>')}><Plus size={13} /></IconButton>
        <IconButton label={t('visual.insertButton')} size={22} onClick={() => insertHtml('<button>Button</button>')}><Plus size={13} /></IconButton>
        <IconButton label={t('visual.insertImage')} size={22} onClick={() => insertHtml('<img src="" alt="" />')}><Plus size={13} /></IconButton>
        <IconButton label={t('visual.insertContainer')} size={22} onClick={() => insertHtml('<div class="container"></div>')}><Plus size={13} /></IconButton>
      </div>
      <PreviewPane />
    </div>
  );
}

function sep(p: string): string { return p.includes('\\') ? '\\' : '/'; }
