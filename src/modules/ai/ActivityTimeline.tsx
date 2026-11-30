import { useActivityStore, type ActivityEvent } from '@/store/activityStore';

const KIND_LABEL: Record<string, string> = {
  thinking: 'think', 'tool-start': 'tool', 'tool-end': 'tool', 'file-read': 'read', 'file-write': 'write', 'file-delete': 'delete',
  dom: 'dom', css: 'css', select: 'select', 'open-file': 'open', preview: 'preview', check: 'check', skill: 'skill', message: 'msg', restore: 'restore', error: 'error',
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
            <span className="shrink-0 w-12 text-[9px] uppercase tracking-wide text-[var(--dp-text-faint)]">{KIND_LABEL[e.kind] ?? 'event'}</span>
            <span className="truncate flex-1 text-[var(--dp-text)]">{e.title}</span>
            {e.status === 'running' && <span className="text-[var(--dp-accent)] text-[9px]">●</span>}
            {e.status === 'error' && <span className="text-[var(--dp-error)] text-[9px]">x</span>}
            {e.status === 'done' && <span className="text-[var(--dp-success)] text-[9px]">ok</span>}
          </div>
          {e.detail && <div className="text-[10px] text-[var(--dp-text-faint)] truncate mt-0.5 dp-font-mono">{e.detail}</div>}
        </div>
      ))}
    </div>
  );
}
