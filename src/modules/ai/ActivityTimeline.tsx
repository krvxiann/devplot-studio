import { useActivityStore, type ActivityEvent } from '@/store/activityStore';

const KIND_ICON: Record<string, string> = {
  thinking: '…', 'tool-start': '▶', 'tool-end': '✓', 'file-read': '📄', 'file-write': '✎', 'file-delete': '🗑',
  dom: '◧', css: '{}', select: '⌖', 'open-file': '📂', preview: '👁', check: '✓', skill: '✦', message: '💬', restore: '↺', error: '⚠',
};

/** Real-time timeline of actual agent actions. */
export function ActivityTimeline() {
  const events = useActivityStore((s) => s.events);
  return (
    <div className="flex flex-col gap-0.5 text-[11px]">
      {events.length === 0 ? <p className="text-[var(--dp-text-faint)] px-1">—</p> : null}
      {events.slice(-200).map((e: ActivityEvent) => (
        <div key={e.id} className="px-1.5 py-1 rounded-[4px] hover:bg-[var(--dp-bg-2)]">
          <div className="flex items-center gap-1.5">
            <span className="shrink-0">{KIND_ICON[e.kind] ?? '•'}</span>
            <span className="truncate flex-1 text-[var(--dp-text)]">{e.title}</span>
            {e.status === 'running' && <span className="text-[var(--dp-accent)]">●</span>}
            {e.status === 'error' && <span className="text-[var(--dp-error)]">✕</span>}
            {e.status === 'done' && <span className="text-[var(--dp-success)]">✓</span>}
          </div>
          {e.detail && <div className="text-[10px] text-[var(--dp-text-faint)] truncate mt-0.5 dp-font-mono">{e.detail}</div>}
        </div>
      ))}
    </div>
  );
}
