import { cn } from '@/lib/utils';

/**
 * The mark: a line-drawn birthday cake with a lit candle.
 *
 * The cake strokes use `currentColor` so the mark inverts with the theme —
 * dark on the white themes, light on the purple one. Only the flame is a fixed
 * colour, because an amber flame is the one part that has to stay amber.
 */
export function CakeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden focusable="false">
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Sparkle rays around the candle */}
        <path d="M13.5 13.5 15.8 15.8M9.5 20.5h3.2M15 9.5l1.3 2.6" />
        <path d="M34.5 13.5 32.2 15.8M38.5 20.5h-3.2M33 9.5l-1.3 2.6" />

        {/* Candle */}
        <rect x="21.6" y="14.6" width="4.8" height="5.4" rx="1.3" />

        {/* Cake body */}
        <rect x="9" y="20" width="30" height="19" rx="5.5" />

        {/* Frosting drip across the top */}
        <path d="M11.5 24.6c2.1-1.6 4-1.6 6.2 0s4.1 1.6 6.3 0 4.1-1.6 6.3 0 4 1.6 6.2 0" />

        {/* Band the ribbon sits in */}
        <path d="M9 31h30" />

        {/* Ribbon bow */}
        <path d="M24 34.6c-1.5-1.9-4.6-1.6-4.6.5 0 1.6 2.6 2.2 4.6.4Z" />
        <path d="M24 34.6c1.5-1.9 4.6-1.6 4.6.5 0 1.6-2.6 2.2-4.6.4Z" />
      </g>

      {/* Flame */}
      <path
        d="M24 6.2c2.5 2.4 3.5 3.9 3.5 5.4a3.5 3.5 0 1 1-7 0c0-1.5 1-3 3.5-5.4Z"
        fill="#FFC13D"
      />
    </svg>
  );
}

export function Logo({
  className,
  showWord = true,
  markClass,
  wordClass,
}: {
  className?: string;
  showWord?: boolean;
  markClass?: string;
  wordClass?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <CakeMark className={cn('size-9 shrink-0', markClass)} />
      {showWord && (
        <b className={cn('font-extrabold tracking-tight', wordClass ?? 'text-[25px]')}>
          HBD<span className="font-bold">gifter</span>
        </b>
      )}
    </span>
  );
}
