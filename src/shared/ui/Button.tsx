import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'default' | 'primary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

const VARIANTS: Record<Variant, string> = {
  default: 'bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] hover:bg-[var(--dp-bg-3)] text-[var(--dp-text)]',
  primary: 'bg-[var(--dp-accent)] hover:bg-[var(--dp-accent-hover)] text-white border border-transparent',
  ghost: 'bg-transparent hover:bg-[var(--dp-bg-3)] text-[var(--dp-text-dim)] hover:text-[var(--dp-text)] border border-transparent',
  danger: 'bg-transparent border border-[var(--dp-border-strong)] hover:bg-[var(--dp-error)]/15 text-[var(--dp-error)]',
};

export function Button({ variant = 'default', className = '', children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={[
        'inline-flex items-center justify-center gap-1.5 rounded-[5px] px-2.5 h-7 text-[12px] font-medium transition-colors',
        'disabled:opacity-40 disabled:pointer-events-none',
        VARIANTS[variant],
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
