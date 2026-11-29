import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
  active?: boolean;
  size?: number;
}

/** Accessible square icon button. */
export function IconButton({ label, children, active, size = 28, className = '', ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={[
        'inline-flex items-center justify-center rounded-[5px] text-[var(--dp-text-dim)]',
        'hover:bg-[var(--dp-bg-3)] hover:text-[var(--dp-text)] transition-colors',
        'disabled:opacity-40 disabled:pointer-events-none',
        active ? 'bg-[var(--dp-accent-dim)] text-[var(--dp-text)]' : '',
        className,
      ].join(' ')}
      style={{ width: size, height: size }}
      {...rest}
    >
      {children}
    </button>
  );
}
