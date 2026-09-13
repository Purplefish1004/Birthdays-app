'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

const CONTROL = cn(
  'w-full rounded-inner border border-hairline bg-white px-4 py-3 text-[15px] text-ink',
  'transition-colors duration-300 ease-ease placeholder:text-ink-3',
  'hover:border-ink-3 focus:border-ink focus:outline-none focus:ring-0',
  'disabled:bg-surface disabled:text-ink-3',
);

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      {label && (
        <span className="mb-2 flex items-baseline justify-between gap-3">
          <span className="text-[13px] font-medium tracking-tight text-ink-2">{label}</span>
          {hint && <span className="text-[12px] text-ink-3">{hint}</span>}
        </span>
      )}
      {children}
    </label>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(CONTROL, className)} {...props} />;
  },
);

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(CONTROL, 'min-h-28 resize-y', className)} {...props} />;
});

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...props }, ref) {
  return (
    <select ref={ref} className={cn(CONTROL, 'appearance-none pr-9', className)} {...props}>
      {children}
    </select>
  );
});
