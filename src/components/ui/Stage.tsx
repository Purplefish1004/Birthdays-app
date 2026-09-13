'use client';

import { cn } from '@/lib/utils';

/**
 * The composition every tile shares: one large subject in the middle, fun-fact
 * objects orbiting it, everything resting directly on the flat tile colour with
 * a soft contact shadow — no disc, chip or container behind anything.
 *
 * Sizes come from container-query units, so the arrangement is identical at
 * 340px in a grid and at 900px in the hero.
 */

/** Fixed placements and tilts, so a friend's tile looks the same every visit. */
const SPOTS = [
  { pos: 'left-[15%] top-[19%]', rot: '-12deg' },
  { pos: 'right-[16%] top-[15%]', rot: '14deg' },
  { pos: 'left-[13%] bottom-[24%]', rot: '9deg' },
  { pos: 'right-[14%] bottom-[21%]', rot: '-8deg' },
  { pos: 'left-1/2 bottom-[8%] -translate-x-1/2', rot: '5deg' },
];

export interface StageObject {
  emoji?: string | null;
  imageUrl?: string | null;
  label?: string;
}

export function Stage({
  face,
  faceImage,
  objects = [],
  className,
  faceSize,
  objectSize,
}: {
  /** Emoji fallback, used whenever there is no Memoji image. */
  face: string;
  faceImage?: string | null;
  objects?: StageObject[];
  className?: string;
  /** Container-relative overrides, e.g. '40cqh'. */
  faceSize?: string;
  objectSize?: string;
}) {
  return (
    <div className={cn('stage', className)}>
      {objects.slice(0, 5).map((obj, i) => (
        <span
          key={`${obj.label ?? obj.emoji ?? i}-${i}`}
          title={obj.label}
          className={cn('obj', SPOTS[i].pos)}
          style={{
            ['--rot' as string]: SPOTS[i].rot,
            animationDelay: `${i * 1.1}s`,
            ...(objectSize ? { fontSize: objectSize } : {}),
          }}
        >
          {obj.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={obj.imageUrl} alt={obj.label ?? ''} className="size-[1em] object-contain" />
          ) : (
            (obj.emoji ?? '✦')
          )}
        </span>
      ))}

      <span className="face" style={faceSize ? { fontSize: faceSize } : undefined}>
        {faceImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={faceImage} alt="" className="size-[1em] rounded-full object-cover" />
        ) : (
          face
        )}
      </span>
    </div>
  );
}
