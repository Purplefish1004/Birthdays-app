'use client';

import type { CelebrationIdea, GiftIdea } from '@/lib/types';

/**
 * Gift ideas with somewhere to actually buy them.
 *
 * The links are searches rather than one product page — see lib/commerce.ts.
 * `rel="sponsored"` is required by the Amazon Associates terms once a tag is
 * configured, and harmless when it is not.
 */
export function GiftList({
  gifts,
  celebrations,
}: {
  gifts: GiftIdea[];
  celebrations?: CelebrationIdea[];
}) {
  return (
    <div className="space-y-10">
      <section>
        <p className="eyebrow">Gift ideas</p>
        <ul className="mt-4 space-y-3">
          {gifts.map((gift, i) => (
            <li
              key={`${gift.name}-${i}`}
              className="animate-fade-up rounded-tile border border-hairline p-5"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[16px] font-semibold tracking-tight">{gift.name}</p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">{gift.reason}</p>
                </div>
                {gift.estimatedPrice ? (
                  <span className="shrink-0 rounded-pill bg-surface px-3 py-1 text-[13px] font-semibold">
                    ~${Math.round(gift.estimatedPrice)}
                  </span>
                ) : null}
              </div>

              {gift.links?.length ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {gift.links.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="rounded-pill border border-hairline px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-300 ease-ease hover:border-ink hover:bg-ink hover:text-white"
                    >
                      {link.label} ↗
                    </a>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[12px] leading-relaxed text-ink-3">
          Links open a live search on each store, so prices and stock are always current. Some are
          affiliate links.
        </p>
      </section>

      {celebrations?.length ? (
        <section>
          <p className="eyebrow">Things to do</p>
          <ul className="mt-4 space-y-2.5">
            {celebrations.map((idea, i) => (
              <li key={`${idea.name}-${i}`} className="rounded-inner bg-surface p-4">
                <p className="text-[15px] font-semibold tracking-tight">{idea.name}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{idea.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
