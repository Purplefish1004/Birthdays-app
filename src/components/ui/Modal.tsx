'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * A sheet/dialog.
 *
 * Deliberately has NO exit animation and no AnimatePresence. The previous
 * version animated out through Framer Motion, and when that exit animation
 * failed to finish — which it did — the overlay stayed mounted at opacity 0,
 * covering the viewport and swallowing every tap on the page underneath.
 * Opening one modal once left the whole app unusable.
 *
 * A hard unmount cannot get stuck. The entrance is a CSS animation, which the
 * browser owns and which cannot leave anything behind.
 */
export function Modal({
  open,
  onClose,
  children,
  className,
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
  labelledBy?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 animate-[fade-in_.25s_ease-out_both] bg-ink/50"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={cn(
          'relative max-h-[92dvh] w-full max-w-lg overflow-y-auto no-scrollbar',
          'animate-[sheet-in_.4s_cubic-bezier(.22,1,.36,1)_both]',
          'rounded-t-tile bg-[rgb(var(--page))] p-6 pb-[calc(24px+env(safe-area-inset-bottom))]',
          'shadow-2xl sm:rounded-tile sm:p-8 sm:pb-8',
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function ModalClose({ onClose }: { onClose: () => void }) {
  return (
    <button
      onClick={onClose}
      aria-label="Close"
      className="absolute right-5 top-5 z-10 grid size-10 place-items-center rounded-pill bg-surface text-ink-2 transition-all duration-200 hover:rotate-90 hover:text-ink"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}
