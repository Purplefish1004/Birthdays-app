'use client';

import { Stage } from '@/components/ui/Stage';
import { cn, readableOn } from '@/lib/utils';

export interface CardViewData {
  recipientName: string;
  message: string;
  colorStart: string;
  colorEnd: string;
  emoji: string;
  avatarUrl?: string | null;
  heroImageUrl?: string | null;
  decorations: Array<{ source: string; emoji?: string | null; image_url?: string | null }>;
}

/**
 * The birthday card. One flat tile in the card's own two colours, the Memoji
 * large in the middle, fun-fact objects around it — the same composition as a
 * friend tile, at card proportions.
 */
export function CardView({
  card,
  className,
}: {
  card: CardViewData;
  className?: string;
}) {
  // Card colours are model-chosen, so the text colour has to follow the
  // background rather than be assumed light.
  const ink = readableOn(card.colorEnd || card.colorStart);

  return (
    <div
      className={cn('tile mx-auto aspect-[3/3.9] w-full max-w-[392px]', className)}
      style={{
        background: card.colorStart,
        color: ink.text,
        containerType: 'size',
      }}
    >
      {/* A second colour as a soft floor wash — two flat bands, not a gradient
          sweep, so it stays in the reference's language. */}
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/2"
        style={{ background: `linear-gradient(to bottom, transparent, ${card.colorEnd})` }}
      />

      {card.heroImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={card.heroImageUrl}
          alt=""
          aria-hidden
          className="absolute inset-0 size-full object-cover opacity-30"
        />
      )}

      <div className="relative flex h-full flex-col items-center justify-center px-8 text-center">
        <div className="h-[46%] w-full">
          <Stage
            face={card.emoji || '🙂'}
            faceImage={card.avatarUrl}
            objects={card.decorations.slice(0, 4).map((d) => ({
              emoji: d.emoji,
              imageUrl: d.image_url,
              label: d.source,
            }))}
            faceSize="58cqh"
            objectSize="19cqh"
          />
        </div>

        <p className="mt-7 text-balance text-[25px] font-semibold leading-tight tracking-tighter">
          Happy birthday, {card.recipientName}
        </p>
        <p
          className="mx-auto mt-3.5 max-w-[25ch] text-pretty text-[15px] leading-[1.62]"
          style={{ color: ink.dim }}
        >
          {card.message}
        </p>
      </div>
    </div>
  );
}
