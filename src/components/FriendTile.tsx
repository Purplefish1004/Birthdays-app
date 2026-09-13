'use client';

import { Stage } from '@/components/ui/Stage';
import { ClientOnly } from '@/components/ui/ClientOnly';
import { factObjects } from '@/lib/fun-facts';
import { countdownLabel, daysUntil, formatDate, nextBirthday, cn } from '@/lib/utils';
import type { Decoration, Friend } from '@/lib/types';

/** Tile colours rotate so a grid never shows two neighbours in the same shade. */
const SKINS = [
  'bg-hue-1 text-ink',
  'bg-hue-2 text-white',
  'bg-hue-3 text-white',
  'bg-hue-4 text-white',
  'bg-surface text-ink',
  'bg-hue-6 text-white',
];

export function friendSkin(index: number) {
  return SKINS[index % SKINS.length];
}

/**
 * A friend, as a tile.
 *
 * Deliberately NOT one big <button>: making a card is the headline action of
 * the whole product, and burying it behind "click the tile, then find it in a
 * modal" made it undiscoverable. So the tile is a plain container with a
 * full-bleed button underneath for "open details", and the real actions layered
 * above it — which is also the only way to nest buttons legally.
 */
export function FriendTile({
  friend,
  index = 0,
  decorations,
  onOpen,
  onMakeCard,
  className,
}: {
  friend: Friend;
  index?: number;
  /** Real illustrations from this friend's latest card, when one exists. */
  decorations?: Decoration[];
  onOpen?: () => void;
  onMakeCard?: () => void;
  className?: string;
}) {
  const days = daysUntil(friend.birthday);
  const soon = days <= 14;

  const objects = decorations?.length
    ? decorations.slice(0, 5).map((d) => ({
        imageUrl: d.image_url,
        emoji: d.emoji,
        label: d.source,
      }))
    : factObjects(friend.fun_facts).map((f) => ({ emoji: f.emoji, label: f.source }));

  return (
    <div
      className={cn(
        'tile group aspect-[1/1.16] w-full',
        'transition-transform duration-[550ms] ease-ease hover:-translate-y-[5px]',
        friendSkin(index),
        className,
      )}
    >
      {/* Full-bleed hit area for opening the friend. Sits under everything. */}
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${friend.name}`}
        className="absolute inset-0 z-0"
      />

      {/* The countdown depends on today, which differs between server and
          browser timezones — so it mounts client-side. */}
      <ClientOnly
        fallback={<span className="absolute left-5 top-5 z-10 h-[31px] w-32 rounded-pill bg-white/40" />}
      >
        <span
          className={cn(
            'pointer-events-none absolute left-5 top-5 z-10 inline-flex h-[31px] items-center gap-1.5 rounded-pill px-3.5 text-[12.5px] font-medium',
            soon ? 'bg-ink text-white' : 'bg-white/80 text-ink',
          )}
        >
          {countdownLabel(days)}
          <span className="opacity-45">·</span>
          <span className="font-normal opacity-75">{formatDate(nextBirthday(friend.birthday))}</span>
        </span>
      </ClientOnly>

      {/* Bounded to the area above the text block rather than the whole tile —
          otherwise the lower orbit positions land on top of the name. The
          stage is a size container, so the face and objects scale to this
          region and the composition stays identical. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[34%] top-0">
        <Stage
          face="🙂"
          faceImage={friend.avatar_url}
          objects={objects}
          faceSize="52cqh"
          objectSize="17cqh"
        />
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 p-6">
        <p className="pointer-events-none text-[19px] font-semibold tracking-tighter">
          {friend.name}
        </p>
        <p className="pointer-events-none mt-0.5 text-[13.5px] opacity-60">
          {friend.category}
          {friend.mbti ? ` · ${friend.mbti}` : ''}
        </p>

        {/* The headline action, on the tile rather than two clicks away.
            Always visible on touch; lifts into full opacity on hover. */}
        {onMakeCard && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMakeCard();
            }}
            className={cn(
              'relative z-20 mt-4 inline-flex h-9 items-center rounded-pill px-4',
              'text-[13.5px] font-medium transition-all duration-300 ease-ease',
              'bg-white/85 text-ink opacity-100 hover:bg-white',
              'md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100',
            )}
          >
            Make a card →
          </button>
        )}
      </div>
    </div>
  );
}
