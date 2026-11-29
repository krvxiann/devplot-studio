import { FolderOpen, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useT } from '@/shared/i18n/I18nProvider';
import { Button } from '@/shared/ui';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { useProjectStore } from '@/store/projectStore';
import { VisualEditor } from '@/modules/visual/VisualEditor';
import { CodeEditor } from '@/modules/editor/CodeEditor';

/** Central work area: Visual / Code / Split. */
export function CenterWorkspace() {
  const t = useT();
  const mode = useWorkspaceStore((s) => s.mode);
  const project = useProjectStore((s) => s.current);

  if (project) {
    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[var(--dp-bg)]" data-mode={mode}>
        {mode === 'visual' && <VisualEditor />}
        {mode === 'code' && <CodeEditor />}
        {mode === 'split' && (
          <div className="flex-1 min-h-0 flex">
            <div className="flex-1 min-w-0 border-r border-[var(--dp-border)]"><CodeEditor /></div>
            <div className="flex-1 min-w-0"><VisualEditor /></div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[var(--dp-bg)]" data-mode={mode}>
      <div className="flex-1 min-h-0 flex items-center justify-center p-6">
        <div className="max-w-md text-center flex flex-col items-center gap-3">
          <div className="size-10 rounded-[8px] border border-[var(--dp-border-strong)] bg-[var(--dp-bg-1)] flex items-center justify-center">
            <FolderOpen size={18} className="text-[var(--dp-text-faint)]" />
          </div>
          <div>
            <h2 className="text-[14px] font-medium text-[var(--dp-text)]">{t('workspace.noProject')}</h2>
            <p className="text-[12px] text-[var(--dp-text-dim)] mt-1">{t('workspace.noProjectHint')}</p>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Link to="/settings"><Button variant="default"><Settings2 size={13} /> {t('common.settings')}</Button></Link>
          </div>
        </div>
      </div>
    </div>
  );
}
