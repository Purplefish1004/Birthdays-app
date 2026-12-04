'use client';

import * as React from 'react';

import { CardView } from '@/components/CardView';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { getProvider } from '@/lib/data';
import { decodeCard, type SharedCard } from '@/lib/share';

type SaveState = 'idle' | 'saving' | 'saved';

/**
 * A shared card.
 *
 * The whole card lives in the URL fragment, so this page needs no database and
 * no network round trip — it decodes what the link carries and renders it.
 * Reading the fragment has to happen after mount, since the server never sees
 * it.
 */
export default function SharedCardPage() {
  const [card, setCard] = React.useState<SharedCard | null>(null);
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'broken'>('loading');

  React.useEffect(() => {
    const token = window.location.hash.slice(1);
    if (!token) {
      setStatus('broken');
      return;
    }
    void decodeCard(token).then((decoded) => {
      setCard(decoded);
      setStatus(decoded ? 'ready' : 'broken');
    });
  }, []);

  if (status === 'loading') {
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <div className="aspect-[3/3.9] w-full max-w-[392px] animate-pulse rounded-tile bg-surface" />
      </main>
    );
  }

  if (status === 'broken' || !card) {
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <div className="tile grid max-w-md place-items-center bg-surface px-6 py-24 text-center">
          <span className="text-[62px] leading-none">🔗</span>
          <p className="mt-7 text-[19px] font-semibold tracking-tighter">This link is incomplete</p>
          <p className="mt-2 max-w-xs text-[14.5px] leading-relaxed text-ink-2">
            The card travels inside the link itself, so it has to be copied whole. Ask for it again
            and paste the entire thing.
          </p>
          <a href="/" className="mt-7">
            <Button variant="ghost">Make your own</Button>
          </a>
        </div>
      </main>
    );
  }

  return <SharedCardView card={card} />;
}

function SharedCardView({ card }: { card: SharedCard }) {
  const [revealed, setRevealed] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);
  const [save, setSave] = React.useState<SaveState>('idle');

  // The gift arrives a beat after the card, once the tab is actually visible —
  // a link opened in a background tab should not burn its reveal unseen.
  React.useEffect(() => {
    if (!card.gift) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const start = () => {
      if (document.visibilityState !== 'visible' || timer) return;
      timer = setTimeout(() => setRevealed(true), card.giftDelaySeconds * 1000);
    };

    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', start);
    };
  }, [card]);

  async function keep() {
    if (!card.gift) return;
    setSave('saving');
    try {
      await getProvider().addGalleryItem({
        card_id: null,
        from_name: card.from ?? 'A friend',
        gift_title: card.gift.name,
        gift_note: card.note ?? card.gift.reason,
        gift_url: card.gift.url ?? null,
        received_on: new Date().toISOString().slice(0, 10),
        back_image_url: null,
        back_prompt: null,
      });
      setSave('saved');
    } catch {
      setSave('idle');
    }
  }

  return (
    <main className="min-h-screen px-5 pb-40 pt-14">
      <div className="mx-auto max-w-[392px]">
        <CardView
          card={{
            recipientName: card.recipientName,
            message: card.message,
            colorStart: card.colorStart,
            colorEnd: card.colorEnd,
            emoji: card.emoji,
            decorations: card.decorations,
          }}
        />

        {card.note && (
          <section className="mt-10 animate-fade-up rounded-tile border border-hairline p-6">
            <p className="eyebrow">A note</p>
            <p className="mt-3 text-pretty text-[15px] leading-[1.62] text-ink-2">{card.note}</p>
            {card.from && (
              <p className="mt-4 text-[14px] font-semibold tracking-tight">— {card.from}</p>
            )}
          </section>
        )}

        <footer className="mt-16 border-t border-hairline pt-8 text-center">
          <Logo markClass="size-7" wordClass="text-[19px]" />
          <p className="mt-2 text-[13px] text-ink-3">
            <a href="/" className="underline underline-offset-4 hover:text-ink">
              Make one for someone
            </a>
          </p>
        </footer>
      </div>

      {card.gift && revealed && !dismissed && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 sm:p-6">
          <div className="w-full max-w-md animate-fade-up rounded-tile bg-hue-2 p-6 text-white">
            <button
              onClick={() => setDismissed(true)}
              aria-label="Dismiss"
              className="absolute right-8 top-8 text-[13px] opacity-60 hover:opacity-100"
            >
              ✕
            </button>

            <div className="flex items-start gap-4">
              <span className="text-[46px] leading-none [filter:drop-shadow(0_12px_10px_rgba(0,0,0,.3))]">
                🎁
              </span>
              <div className="min-w-0 pt-1">
                <p className="eyebrow" style={{ color: 'rgba(241,235,228,.55)' }}>
                  And there is a gift
                </p>
                <p className="mt-1.5 text-[17px] font-semibold leading-snug tracking-tight">
                  {card.gift.name}
                </p>
                <p className="mt-1.5 text-[14px] leading-relaxed opacity-75">{card.gift.reason}</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Button
                size="sm"
                variant="light"
                onClick={keep}
                loading={save === 'saving'}
                disabled={save === 'saved'}
              >
                {save === 'saved' ? 'In your gallery ✓' : 'Keep this in my gallery'}
              </Button>
              {card.gift.url && (
                <a
                  href={card.gift.url}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="text-[14px] underline underline-offset-4 opacity-80 hover:opacity-100"
                >
                  See it ↗
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
