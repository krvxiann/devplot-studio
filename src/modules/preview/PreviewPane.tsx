import { useEffect, useRef } from 'react';
import { RefreshCw, ExternalLink, Monitor, Tablet, Smartphone, Maximize } from 'lucide-react';
import { usePreviewStore, DEVICE_WIDTHS, type Device } from '@/store/previewStore';
import { useProjectStore } from '@/store/projectStore';
import { useDiagnosticsStore, mapPreviewMessage } from '@/store/diagnosticsStore';
import { useVisualEditorStore } from '@/modules/visual/visualEditorStore';
import { useT } from '@/shared/i18n/I18nProvider';
import { IconButton } from '@/shared/ui';

const DEVICES: { id: Device; icon: typeof Monitor; key: string }[] = [
  { id: 'desktop', icon: Monitor, key: 'preview.desktop' },
  { id: 'tablet', icon: Tablet, key: 'preview.tablet' },
  { id: 'mobile', icon: Smartphone, key: 'preview.mobile' },
  { id: 'custom', icon: Maximize, key: 'preview.custom' },
];

/** Real site in an isolated iframe + responsive toolbar. */
export function PreviewPane() {
  const t = useT();
  const project = useProjectStore((s) => s.current);
  const url = usePreviewStore((s) => s.url);
  const loading = usePreviewStore((s) => s.loading);
  const error = usePreviewStore((s) => s.error);
  const device = usePreviewStore((s) => s.device);
  const customWidth = usePreviewStore((s) => s.customWidth);
  const reloadNonce = usePreviewStore((s) => s.reloadNonce);
  const start = usePreviewStore((s) => s.start);
  const reload = usePreviewStore((s) => s.reload);
  const setDevice = usePreviewStore((s) => s.setDevice);
  const setCustomWidth = usePreviewStore((s) => s.setCustomWidth);
  const popOut = usePreviewStore((s) => s.popOut);

  const addDiag = useDiagnosticsStore((s) => s.add);
  const clearPreview = useDiagnosticsStore((s) => s.clearPreview);
  const setIframe = useVisualEditorStore((s) => s.setIframe);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // (re)start preview when project changes
  useEffect(() => {
    if (!project) return;
    clearPreview();
    void start(project.rootPath);
  }, [project, start, clearPreview]);

  // listen to injected preview agent messages
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      const data = e.data as { __devplot?: boolean; type?: string } & Record<string, unknown>;
      if (!data || data.__devplot !== true) return;
      const mapped = mapPreviewMessage(data as Parameters<typeof mapPreviewMessage>[0]);
      if (mapped) addDiag(mapped);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [addDiag]);

  const width = device === 'custom' ? customWidth : DEVICE_WIDTHS[device];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[var(--dp-bg)]">
      {/* toolbar */}
      <div className="flex items-center gap-1 h-8 px-2 border-b border-[var(--dp-border)] bg-[var(--dp-bg-1)] shrink-0">
        {DEVICES.map((d) => {
          const Icon = d.icon;
          return (
            <IconButton key={d.id} label={t(d.key)} active={device === d.id} size={24} onClick={() => setDevice(d.id)}>
              <Icon size={14} />
            </IconButton>
          );
        })}
        {device === 'custom' && (
          <input
            type="number"
            value={customWidth}
            onChange={(e) => setCustomWidth(Number(e.target.value))}
            className="w-20 h-6 px-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]"
            aria-label={t('preview.customWidth')}
          />
        )}
        <span className="text-[10px] text-[var(--dp-text-faint)] tabular-nums ml-1">{width}px</span>
        <div className="ml-auto flex items-center gap-0.5">
          <IconButton label={t('preview.reload')} size={24} onClick={reload}><RefreshCw size={14} /></IconButton>
          <IconButton label={t('preview.popOut')} size={24} onClick={popOut}><ExternalLink size={14} /></IconButton>
        </div>
      </div>

      {/* canvas */}
      <div className="flex-1 min-h-0 overflow-auto bg-[var(--dp-bg)] flex justify-center p-3">
        {error ? (
          <div className="m-auto text-[12px] text-[var(--dp-error)] max-w-md text-center">{error}</div>
        ) : !url ? (
          <div className="m-auto text-[12px] text-[var(--dp-text-faint)]">{loading ? t('preview.loading') : t('workspace.noProject')}</div>
        ) : (
          <div
            className="bg-white border border-[var(--dp-border)] rounded-[6px] overflow-hidden shadow-sm self-start"
            style={{ width, maxWidth: '100%', height: '100%' }}
          >
            <iframe
              key={reloadNonce}
              ref={iframeRef}
              src={url}
              title={t('panels.preview')}
              className="w-full h-full border-0"
              onLoad={() => setIframe(iframeRef.current?.contentWindow ?? null)}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads"
            />
          </div>
        )}
      </div>
    </div>
  );
}
