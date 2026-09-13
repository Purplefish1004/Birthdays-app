'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

type Variant = 'solid' | 'light' | 'ghost' | 'onDark';

const VARIANTS: Record<Variant, string> = {
  solid: 'bg-ink text-white hover:bg-black',
  light: 'bg-white text-ink hover:bg-surface',
  ghost: 'border border-hairline text-ink hover:border-ink',
  onDark: 'bg-white/15 text-white hover:bg-white/25',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md';
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'solid', size = 'md', loading, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 rounded-pill',
        'font-medium tracking-tight transition-all duration-300 ease-ease',
        'hover:-translate-y-[2px] active:translate-y-0',
        // Chill gives buttons a chunky offset shadow so they read as stickers.
        '[box-shadow:var(--btn-shadow)]',
        'disabled:pointer-events-none disabled:opacity-45',
        size === 'sm' ? 'h-10 px-5 text-sm' : 'h-[50px] px-7 text-[15px]',
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {loading && (
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70"
        />
      )}
      {children}
    </button>
  );
});
