'use client';

import * as React from 'react';

import { friendSkin } from '@/components/FriendTile';
import { formatDate, cn } from '@/lib/utils';
import type { GalleryItem } from '@/lib/types';

/**
 * A received gift as a tile that turns over.
 *
 * Front is the gift; back is the note it came with. A real 3D rotation on one
 * preserve-3d container with both faces always in the DOM — backface-visibility
 * hides the one facing away, which is what keeps it smooth rather than
 * cross-fading two copies.
 */
export function GalleryTile({ item, index = 0 }: { item: GalleryItem; index?: number }) {
  const [flipped, setFlipped] = React.useState(false);

  return (
    <div className="animate-fade-up [perspective:1600px]" style={{ animationDelay: `${index * 60}ms` }}>
      <button
        type="button"
        onClick={() => setFlipped((v) => !v)}
        aria-pressed={flipped}
        aria-label={`${item.gift_title} — turn over`}
        className="preserve-3d relative block aspect-[1/1.16] w-full text-left transition-transform duration-[850ms] ease-ease"
        style={{ transform: flipped ? 'rotateY(180deg)' : undefined }}
      >
        <span className={cn('tile backface-hidden absolute inset-0 block', friendSkin(index))}>
          <span className="absolute left-[18px] top-[18px] rounded-pill bg-white/70 px-3 py-1 text-[12.5px] font-medium text-ink">
            {formatDate(item.received_on)}
          </span>
          <span className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 text-[62px] leading-none [filter:drop-shadow(0_14px_12px_rgba(20,14,16,.26))]">
            🎁
          </span>
          <span className="absolute inset-x-0 bottom-[52px] block px-6 text-center">
            <span className="block text-[16px] font-semibold tracking-tight">{item.gift_title}</span>
            <span className="mt-0.5 block text-[13px] opacity-55">from {item.from_name}</span>
          </span>
          <span className="absolute inset-x-0 bottom-[18px] text-center text-[11px] uppercase tracking-[.15em] opacity-40">
            Tap to turn over
          </span>
        </span>

        <span
          className={cn('tile backface-hidden absolute inset-0 block', friendSkin(index + 1))}
          style={{ transform: 'rotateY(180deg)' }}
        >
          <span className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 text-[66px] leading-none [filter:drop-shadow(0_14px_12px_rgba(20,14,16,.26))]">
            {item.gift_note ? '💌' : '✨'}
          </span>
          <span className="absolute inset-x-0 bottom-0 block p-6 text-[13.5px] leading-[1.55] opacity-80">
            {item.gift_note || 'No note came with this one.'}
          </span>
        </span>
      </button>

      {item.gift_url && (
        <a
          href={item.gift_url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="mt-2.5 inline-block text-[13px] text-ink-2 underline underline-offset-4 hover:text-ink"
        >
          Find this gift ↗
        </a>
      )}
    </div>
  );
}
