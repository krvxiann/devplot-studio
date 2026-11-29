import type { ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface PanelProps {
  title: string;
  /** collapsed hides body */
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/** Standard docked panel with a thin header. */
export function Panel({
  title,
  collapsed,
  onToggleCollapsed,
  actions,
  children,
  className = '',
  bodyClassName = '',
}: PanelProps) {
  return (
    <section
      className={['flex flex-col min-h-0 bg-[var(--dp-bg-1)] overflow-hidden', className].join(' ')}
    >
      <header className="flex items-center h-7 shrink-0 px-2 gap-1 border-b border-[var(--dp-border)] select-none">
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expand' : 'Collapse'}
            className="text-[var(--dp-text-faint)] hover:text-[var(--dp-text)] -ml-0.5"
          >
            {collapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
          </button>
        )}
        <span className="text-[11px] font-medium uppercase tracking-wide text-[var(--dp-text-dim)] truncate">
          {title}
        </span>
        <div className="ml-auto flex items-center gap-0.5">{actions}</div>
      </header>
      {!collapsed && <div className={['flex-1 min-h-0 overflow-auto', bodyClassName].join(' ')}>{children}</div>}
    </section>
  );
}
