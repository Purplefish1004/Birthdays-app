'use client';

import * as React from 'react';

import { CardView } from '@/components/CardView';
import { GiftList } from '@/components/GiftList';
import { Button } from '@/components/ui/Button';
import { CopyLink } from '@/components/ui/CopyLink';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Stage } from '@/components/ui/Stage';
import { getProvider } from '@/lib/data';
import { factObjects } from '@/lib/fun-facts';
import { composeLocalCard, composeLocalSuggestions } from '@/lib/fallback-card';
import { encodeCard, shareUrl } from '@/lib/share';
import { countdownLabel, daysUntil, formatDate, makeSlug, nextBirthday } from '@/lib/utils';
import type { BirthdayCard, CelebrationIdea, Decoration, Friend, GiftIdea } from '@/lib/types';

type Suggestions = { giftIdeas: GiftIdea[]; celebrationIdeas: CelebrationIdea[] };

interface CardDraft {
  message: string;
  colorStart: string;
  colorEnd: string;
  emoji: string;
  decorations: Array<{ source: string; subject: string }>;
  gift: GiftIdea | null;
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong.');
  return data as T;
}

export function FriendDetail({
  friend,
  autoCardToken = 0,
  onChanged,
  onEdit,
  onDelete,
}: {
  friend: Friend;
  /**
   * Bumped every time the tile's "Make a card" is pressed. A counter rather
   * than a boolean because the panel can be reopened for the same friend,
   * and a mount-scoped guard would silently skip the second request.
   */
  autoCardToken?: number;
  onChanged: () => void | Promise<void>;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [suggestions, setSuggestions] = React.useState<Suggestions | null>(null);
  const [card, setCard] = React.useState<BirthdayCard | null>(null);
  const [note, setNote] = React.useState('');
  const [from, setFrom] = React.useState('');
  const [link, setLink] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<null | 'gifts' | 'card' | 'link'>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const facts = factObjects(friend.fun_facts);

  // Pre-fill the signature from the profile so most people never touch it.
  React.useEffect(() => {
    void getProvider()
      .getProfile()
      .then((p) => setFrom((current) => current || p.display_name))
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    if (!autoCardToken) return;
    void makeCard();
    // makeCard closes over `friend`, which is fixed for this panel instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoCardToken]);

  const payload = {
    name: friend.name,
    mbti: friend.mbti,
    funFacts: friend.fun_facts,
    category: friend.category,
    budget: friend.budget,
  };

  async function findGifts() {
    setBusy('gifts');
    setError(null);
    try {
      setSuggestions(await post<Suggestions>('/api/ai/suggest', payload));
    } catch (aiError) {
      // Gift ideas are the point of the screen — derive them from the fun
      // facts rather than showing an error and nothing else.
      setSuggestions(composeLocalSuggestions(friend));
      setNotice(
        aiError instanceof Error && /key/i.test(aiError.message)
          ? 'Suggested without AI — add GEMINI_API_KEY for sharper ideas.'
          : 'The model was unreachable, so these were worked out locally.',
      );
    } finally {
      setBusy(null);
    }
  }

  async function makeCard() {
    setBusy('card');
    setError(null);
    setLink(null);
    try {
      let message: string;
      let colorStart: string;
      let colorEnd: string;
      let emoji: string;
      let decorations: Decoration[];
      let gift: GiftIdea | null;

      try {
        const draft = await post<CardDraft>('/api/ai/card', payload);
        message = draft.message;
        colorStart = draft.colorStart;
        colorEnd = draft.colorEnd;
        emoji = draft.emoji;
        gift = draft.gift;
        // Decorations carry an emoji so the card is complete without images.
        decorations = (draft.decorations ?? []).map((d, i) => ({
          source: d.source,
          subject: d.subject,
          emoji: facts[i]?.emoji ?? null,
          image_url: null,
          x: 0,
          y: 0,
          scale: 1,
          rotate: 0,
        }));
      } catch (aiError) {
        // Making a card is the point of the app — compose one locally rather
        // than fail because a model was unreachable.
        const local = composeLocalCard(friend);
        message = local.message;
        colorStart = local.colorStart;
        colorEnd = local.colorEnd;
        emoji = local.emoji;
        decorations = local.decorations;
        gift = local.gift;
        setNotice(
          aiError instanceof Error && /key/i.test(aiError.message)
            ? 'Written without AI — add GEMINI_API_KEY for a personalised message.'
            : 'The model was unreachable, so this one was written locally.',
        );
      }

      const saved = await getProvider().saveCard({
        friend_id: friend.id,
        slug: makeSlug(),
        recipient_name: friend.name,
        message,
        color_start: colorStart,
        color_end: colorEnd,
        emoji,
        avatar_url: friend.avatar_url,
        hero_image_url: null,
        decorations,
        gift,
        gift_delay_seconds: 9,
      });

      setCard(saved);
      await onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the card.');
    } finally {
      setBusy(null);
    }
  }

  async function makeLink() {
    if (!card) return;
    setBusy('link');
    setError(null);
    try {
      // The card travels inside the URL, so the link works with nothing hosted.
      setLink(shareUrl(await encodeCard(card, { note, from })));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not build the link.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <header className="flex items-start gap-5">
        <span className="grid size-[76px] shrink-0 place-items-center">
          <Stage face="🙂" faceImage={friend.avatar_url} faceSize="72px" />
        </span>
        <div className="min-w-0 pt-1">
          <h2 className="text-[21px] font-semibold tracking-tighter">{friend.name}</h2>
          <p className="mt-1 text-[14px] text-ink-2">
            {friend.category}
            {friend.mbti ? ` · ${friend.mbti}` : ''}
            {friend.budget ? ` · $${friend.budget} budget` : ''}
          </p>
          <p className="text-[14px] text-ink-3">
            {formatDate(nextBirthday(friend.birthday))} · {countdownLabel(daysUntil(friend.birthday))}
          </p>
        </div>
      </header>

      {friend.photos?.length ? (
        <div className="mt-5 grid grid-cols-4 gap-2">
          {friend.photos.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={src} alt="" className="aspect-square rounded-inner object-cover" />
          ))}
        </div>
      ) : null}

      {facts.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {facts.map((fact) => (
            <span
              key={fact.source}
              className="inline-flex items-center gap-1.5 rounded-pill bg-surface px-3 py-1.5 text-[13px] text-ink-2"
            >
              <span>{fact.emoji}</span>
              {fact.source}
            </span>
          ))}
        </div>
      )}

      <div className="mt-7 flex flex-wrap gap-2.5">
        <Button size="sm" onClick={makeCard} loading={busy === 'card'}>
          {card ? 'Rewrite the card' : 'Make a card'}
        </Button>
        <Button size="sm" variant="ghost" onClick={findGifts} loading={busy === 'gifts'}>
          Find gifts
        </Button>
        <Button size="sm" variant="ghost" onClick={onEdit}>
          Edit
        </Button>
      </div>

      {error && <p className="mt-4 text-[14px] text-danger">{error}</p>}
      {notice && <p className="mt-4 text-[13.5px] text-ink-3">{notice}</p>}

      {card && (
        <div className="mt-8 animate-fade-up">
          <CardView
            card={{
              recipientName: card.recipient_name,
              message: card.message,
              colorStart: card.color_start,
              colorEnd: card.color_end,
              emoji: card.emoji,
              avatarUrl: card.avatar_url,
              decorations: card.decorations,
            }}
            className="max-w-[300px]"
          />

          <div className="mt-7 space-y-4">
            <p className="eyebrow">Say anything</p>
            <Field label="Your note" hint="travels with the link">
              <Textarea
                value={note}
                maxLength={400}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Write the thing you'd say out loud."
              />
            </Field>
            <Field label="Signed">
              <Input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Sam" />
            </Field>

            <Button onClick={makeLink} loading={busy === 'link'}>
              Create share link
            </Button>

            {link && (
              <div className="animate-fade-up">
                <CopyLink url={link} label="Send this to anyone — it opens on any device" />
              </div>
            )}
          </div>
        </div>
      )}

      {suggestions && (
        <div className="mt-10">
          <GiftList gifts={suggestions.giftIdeas} celebrations={suggestions.celebrationIdeas} />
        </div>
      )}

      <div className="mt-10 border-t border-hairline pt-5">
        {confirmDelete ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[14px] text-ink-2">Remove {friend.name} and their cards?</p>
            <Button size="sm" onClick={onDelete}>
              Remove
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
              Keep
            </Button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            className="text-[13px] text-ink-3 underline underline-offset-4 hover:text-ink"
          >
            Remove this friend
          </button>
        )}
      </div>
    </div>
  );
}
