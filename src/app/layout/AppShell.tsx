import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { StatusBar } from './StatusBar';
import { useWorkspaceStore, type PanelId } from '@/store/workspaceStore';
import { Panel, Resizer } from '@/shared/ui';
import { useT } from '@/shared/i18n/I18nProvider';
import { useProjectStore } from '@/store/projectStore';
import { ProjectTree } from '@/modules/filesystem/ProjectTree';
import type { FileNode } from '@/modules/filesystem/fsService';
import { DiagnosticsList } from '@/modules/diagnostics/DiagnosticsList';
import { PropertiesInspector } from '@/modules/visual/PropertiesInspector';
import { LayersPanel } from '@/modules/visual/LayersPanel';
import { useEditorStore } from '@/store/editorStore';
import { ComponentsPanel } from '@/modules/components/ComponentsPanel';
import { AssetsPanel } from '@/modules/assets/AssetsPanel';
import { AiPanel } from '@/modules/ai/AiPanel';

function usePanel(id: PanelId) {
  const panel = useWorkspaceStore((s) => s.panels[id]);
  const setPanelSize = useWorkspaceStore((s) => s.setPanelSize);
  const setPanelCollapsed = useWorkspaceStore((s) => s.setPanelCollapsed);
  return { panel, setPanelSize, setPanelCollapsed };
}

export function AppShell() {
  const t = useT();
  const tree = useProjectStore((s) => s.tree);
  const currentProject = useProjectStore((s) => s.current);
  const selectedPath = useProjectStore((s) => s.selectedPath);
  const setSelectedPath = useProjectStore((s) => s.setSelectedPath);
  const projectName = currentProject?.name;
  const openEditorFile = useEditorStore((s) => s.openFile);

  const left = usePanel('left');
  const right = usePanel('right');
  const bottom = usePanel('bottom');
  const ai = usePanel('ai');

  const leftSize = left.panel.collapsed ? 36 : left.panel.size;
  const rightSize = right.panel.collapsed ? 36 : right.panel.size;
  const aiSize = ai.panel.collapsed ? 36 : ai.panel.size;
  const bottomSize = bottom.panel.collapsed ? 28 : bottom.panel.size;

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[var(--dp-bg)]">
      <TopBar />

      <div className="flex flex-1 min-h-0">
        {/* LEFT PANEL */}
        {left.panel.visible && (
          <>
            <div className="shrink-0 border-r border-[var(--dp-border)]" style={{ width: leftSize }}>
              <Panel
                title={projectName ?? t('panels.explorer')}
                collapsed={left.panel.collapsed}
                onToggleCollapsed={() => left.setPanelCollapsed('left', !left.panel.collapsed)}
                className="h-full"
              >
                {tree ? (
                  <div className="p-1">
                    <ProjectTree
                      node={tree}
                      selectedPath={selectedPath}
                      onSelectFile={(n: FileNode) => { setSelectedPath(n.path); void openEditorFile(n.path); }}
                      onSelectFolder={(n: FileNode) => setSelectedPath(n.path)}
                    />
                    <div className="mt-2 border-t border-[var(--dp-border)] pt-1">
                      <div className="px-1.5 text-[10px] uppercase tracking-wide text-[var(--dp-text-faint)] py-1">{t('panels.layers')}</div>
                      <LayersPanel />
                    </div>
                    <details className="mt-1 border-t border-[var(--dp-border)]">
                      <summary className="px-1.5 text-[10px] uppercase tracking-wide text-[var(--dp-text-faint)] py-1 cursor-pointer select-none">{t('panels.components')}</summary>
                      <ComponentsPanel />
                    </details>
                    <details className="mt-1 border-t border-[var(--dp-border)]">
                      <summary className="px-1.5 text-[10px] uppercase tracking-wide text-[var(--dp-text-faint)] py-1 cursor-pointer select-none">{t('panels.assets')}</summary>
                      <AssetsPanel />
                    </details>
                  </div>
                ) : (
                  <div className="p-2 text-[12px] text-[var(--dp-text-faint)]">{t('status.noProject')}</div>
                )}
              </Panel>
            </div>
            {!left.panel.collapsed && (
              <Resizer orientation="vertical" onDrag={(d) => left.setPanelSize('left', (cur) => cur + d)} />
            )}
          </>
        )}

        {/* CENTER */}
        <main className="flex-1 min-w-0 flex flex-col min-h-0">
          <div className="flex-1 min-h-0 flex flex-col">
            <Outlet />
          </div>

          {/* BOTTOM PANEL */}
          {bottom.panel.visible && (
            <>
              {!bottom.panel.collapsed && (
                <Resizer orientation="horizontal" onDrag={(d) => bottom.setPanelSize('bottom', (cur) => cur - d)} />
              )}
              <div className="shrink-0 border-t border-[var(--dp-border)]" style={{ height: bottomSize }}>
                <Panel
                  title={t('panels.bottom')}
                  collapsed={bottom.panel.collapsed}
                  onToggleCollapsed={() => bottom.setPanelCollapsed('bottom', !bottom.panel.collapsed)}
                  className="h-full"
                >
                  <DiagnosticsList />
                </Panel>
              </div>
            </>
          )}
        </main>

        {/* RIGHT PANEL */}
        {right.panel.visible && (
          <>
            {!right.panel.collapsed && (
              <Resizer orientation="vertical" onDrag={(d) => right.setPanelSize('right', (cur) => cur - d)} />
            )}
            <div className="shrink-0 border-l border-[var(--dp-border)]" style={{ width: rightSize }}>
              <Panel
                title={t('panels.properties')}
                collapsed={right.panel.collapsed}
                onToggleCollapsed={() => right.setPanelCollapsed('right', !right.panel.collapsed)}
                className="h-full"
              >
                <PropertiesInspector />
              </Panel>
            </div>
          </>
        )}

        {/* AI PANEL */}
        {ai.panel.visible && (
          <>
            {!ai.panel.collapsed && (
              <Resizer orientation="vertical" onDrag={(d) => ai.setPanelSize('ai', (cur) => cur - d)} />
            )}
            <div className="shrink-0 border-l border-[var(--dp-border)]" style={{ width: aiSize }}>
              <Panel
                title={t('panels.aiAgent')}
                collapsed={ai.panel.collapsed}
                onToggleCollapsed={() => ai.setPanelCollapsed('ai', !ai.panel.collapsed)}
                className="h-full"
              >
                <AiPanel />
              </Panel>
            </div>
          </>
        )}
      </div>

      <StatusBar />
    </div>
  );
}
