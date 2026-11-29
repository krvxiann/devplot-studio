import { useRef } from 'react';

interface ResizerProps {
  orientation: 'vertical' | 'horizontal';
  /** called with incremental pixel deltas while dragging */
  onDrag: (deltaPx: number) => void;
  onDragEnd?: () => void;
  className?: string;
}

/** Thin draggable separator. `vertical` = vertical line you drag horizontally. */
export function Resizer({ orientation, onDrag, onDragEnd, className = '' }: ResizerProps) {
  const lastRef = useRef(0);

  function onPointerDown(e: React.PointerEvent) {
    e.preventDefault();
    const vertical = orientation === 'vertical';
    lastRef.current = vertical ? e.clientX : e.clientY;
    const target = e.target as HTMLElement;
    target.setPointerCapture?.(e.pointerId);

    function move(ev: PointerEvent) {
      const cur = vertical ? ev.clientX : ev.clientY;
      const delta = cur - lastRef.current;
      lastRef.current = cur;
      if (delta !== 0) onDrag(delta);
    }
    function up(ev: PointerEvent) {
      target.releasePointerCapture?.(ev.pointerId);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      onDragEnd?.();
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  const isVertical = orientation === 'vertical';

  return (
    <div
      role="separator"
      aria-orientation={isVertical ? 'vertical' : 'horizontal'}
      onPointerDown={onPointerDown}
      className={[
        'shrink-0 bg-[var(--dp-border)] hover:bg-[var(--dp-accent)] transition-colors',
        'relative',
        isVertical ? 'w-px cursor-col-resize' : 'h-px cursor-row-resize',
        className,
      ].join(' ')}
    >
      {/* enlarge hit area */}
      <span
        className={isVertical ? 'absolute inset-y-0 -left-1 -right-1' : 'absolute inset-x-0 -top-1 -bottom-1'}
      />
    </div>
  );
}
