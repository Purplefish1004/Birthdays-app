'use client';

import * as React from 'react';

import { CardView } from '@/components/CardView';
import { Logo } from '@/components/ui/Logo';
import { FriendDetail } from '@/components/FriendDetail';
import { FriendForm } from '@/components/FriendForm';
import { FriendTile, friendSkin } from '@/components/FriendTile';
import { GalleryTile } from '@/components/GalleryTile';
import { GiftList } from '@/components/GiftList';
import { Header, TABS, type TabId } from '@/components/Header';
import { TabBar } from '@/components/TabBar';
import { MemojiCapture } from '@/components/memoji/MemojiCapture';
import { Button } from '@/components/ui/Button';
import { ClientOnly } from '@/components/ui/ClientOnly';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Modal, ModalClose } from '@/components/ui/Modal';
import { Stage } from '@/components/ui/Stage';
import { getProvider } from '@/lib/data';
import { composeLocalSuggestions } from '@/lib/fallback-card';
import { saveAvatar } from '@/lib/data/avatar';
import { factObjects } from '@/lib/fun-facts';
import { PLANS, PLAN_ORDER } from '@/lib/plans';
import { countdownLabel, daysUntil, formatDate, nextBirthday, cn } from '@/lib/utils';
import type {
  BirthdayCard,
  CelebrationIdea,
  Decoration,
  Friend,
  GalleryItem,
  GiftIdea,
} from '@/lib/types';
import type { AppProfile as Profile } from '@/lib/data';

type Suggestions = { giftIdeas: GiftIdea[]; celebrationIdeas: CelebrationIdea[] };

export default function App() {
  const [tab, setTab] = React.useState<TabId>('add');

  // The tab bar navigates by hash, so the hash is the source of truth. This
  // also means a tap still changes tabs through native navigation even if a
  // React handler never fires, and back/forward works between tabs.
  React.useEffect(() => {
    const valid = new Set(TABS.map((t) => t.id));
    const fromHash = () => {
      const id = window.location.hash.slice(1) as TabId;
      if (valid.has(id)) setTab(id);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);
  const [query, setQuery] = React.useState('');

  const [friends, setFriends] = React.useState<Friend[]>([]);
  const [cards, setCards] = React.useState<BirthdayCard[]>([]);
  const [gallery, setGallery] = React.useState<GalleryItem[]>([]);
  const [budget, setBudget] = React.useState(0);
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [ready, setReady] = React.useState(false);

  const [selected, setSelected] = React.useState<Friend | null>(null);
  // Incremented by the tile's "Make a card", so each press starts a fresh one.
  const [cardToken, setCardToken] = React.useState(0);
  const [editing, setEditing] = React.useState<Friend | null>(null);
  const [showProfile, setShowProfile] = React.useState(false);
  const [addingGift, setAddingGift] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState<Suggestions | null>(null);
  const [suggestFor, setSuggestFor] = React.useState<string | null>(null);
  const [suggestBusy, setSuggestBusy] = React.useState(false);
  const [suggestError, setSuggestError] = React.useState<string | null>(null);

  const reload = React.useCallback(async () => {
    const p = getProvider();
    const [f, c, g, b, pr] = await Promise.all([
      p.listFriends(),
      p.listCards(),
      p.listGallery(),
      p.getAnnualBudget(),
      p.getProfile(),
    ]);
    setFriends(f);
    setCards(c);
    setGallery(g);
    setBudget(b);
    setProfile(pr);
  }, []);

  React.useEffect(() => {
    void reload()
      .catch(() => {})
      .finally(() => setReady(true));
  }, [reload]);

  /** Newest card per friend — the source of any real illustrations. */
  const decorations = React.useMemo(() => {
    const map: Record<string, Decoration[]> = {};
    for (const card of cards) {
      if (card.friend_id && !map[card.friend_id]) {
        map[card.friend_id] = Array.isArray(card.decorations) ? card.decorations : [];
      }
    }
    return map;
  }, [cards]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.fun_facts ?? '').toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q),
    );
  }, [friends, query]);

  const upcoming = React.useMemo(
    () =>
      [...friends]
        .map((friend) => ({ friend, days: daysUntil(friend.birthday) }))
        .sort((a, b) => a.days - b.days),
    [friends],
  );

  async function afterSave(friend: Friend) {
    await reload();
    setEditing(null);
    setSuggestFor(friend.name);
    setSuggestions(null);
    setSuggestError(null);
    setSuggestBusy(true);
    try {
      const res = await fetch('/api/ai/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: friend.name,
          mbti: friend.mbti,
          funFacts: friend.fun_facts,
          category: friend.category,
          budget: friend.budget,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not fetch gift ideas.');
      setSuggestions(data as Suggestions);
    } catch (aiError) {
      // Same fallback as the friend panel: never leave this empty.
      setSuggestions(composeLocalSuggestions(friend));
      setSuggestError(
        aiError instanceof Error && /key/i.test(aiError.message)
          ? 'Suggested without AI — add GEMINI_API_KEY to .env.local for sharper ideas.'
          : 'The model was unreachable, so these were worked out locally.',
      );
    } finally {
      setSuggestBusy(false);
    }
  }

  async function removeFriend(id: string) {
    setSelected(null);
    await getProvider().deleteFriend(id);
    await reload();
  }

  return (
    <div className="min-h-[100dvh] pb-[calc(108px+env(safe-area-inset-bottom))] lg:pb-24">
      <Header
        tab={tab}
        onTab={setTab}
        query={query}
        onQuery={setQuery}
        avatarUrl={profile?.avatar_url ?? null}
        onProfile={() => setShowProfile(true)}
      />

      <main className="mx-auto max-w-[1960px] px-[22px]">
        {tab === 'add' && (
          <Section title="Add a friend" eyebrow="Start here">
            <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
              <div className="max-w-2xl">
                <FriendForm friend={editing} onSaved={afterSave} onCancel={editing ? () => setEditing(null) : undefined} />
              </div>

              <div className="tile aspect-square bg-hue-1 lg:sticky lg:top-28">
                <Stage
                  face="🙂"
                  faceImage={profile?.avatar_url}
                  objects={[
                    { emoji: '🎁', label: 'gift' },
                    { emoji: '🎂', label: 'cake' },
                    { emoji: '💌', label: 'card' },
                    { emoji: '🎈', label: 'balloon' },
                  ]}
                />
              </div>
            </div>

            {(suggestBusy || suggestions || suggestError) && (
              <div className="mt-16 max-w-2xl animate-fade-up">
                <p className="eyebrow">For {suggestFor}</p>
                {suggestBusy && <p className="mt-4 text-[15px] text-ink-2">Thinking about what they would love…</p>}
                {suggestError && <p className="mt-4 text-[13.5px] text-ink-3">{suggestError}</p>}
                {suggestions && (
                  <div className="mt-6">
                    <GiftList gifts={suggestions.giftIdeas} celebrations={suggestions.celebrationIdeas} />
                  </div>
                )}
              </div>
            )}
          </Section>
        )}

        {tab === 'friends' && (
          <Section title="Friends" eyebrow="Your people">
            {!ready ? (
              <Skeletons />
            ) : filtered.length === 0 ? (
              <Empty
                emoji="🎈"
                title={friends.length ? 'Nobody matches that' : 'No one here yet'}
                body="Add someone with their birthday and a few fun facts, and the gift ideas write themselves."
                action={friends.length ? undefined : { label: 'Add your first friend', onClick: () => setTab('add') }}
              />
            ) : (
              <div className="tilt-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.map((friend, i) => (
                  <FriendTile
                    key={friend.id}
                    friend={friend}
                    index={i}
                    decorations={decorations[friend.id]}
                    onOpen={() => setSelected(friend)}
                    onMakeCard={() => {
                      setSelected(friend);
                      setCardToken((n) => n + 1);
                    }}
                  />
                ))}
              </div>
            )}
          </Section>
        )}

        {tab === 'upcoming' && (
          <Section title="Upcoming" eyebrow="Birthdays">
            {!ready ? (
              <Skeletons rows />
            ) : upcoming.length === 0 ? (
              <Empty
                emoji="🗓️"
                title="Nothing on the calendar"
                body="Add the people you never want to forget and they show up here in order."
                action={{ label: 'Add someone', onClick: () => setTab('add') }}
              />
            ) : (
              <ul className="space-y-2.5">
                {upcoming.map(({ friend, days }, i) => (
                  <li key={friend.id}>
                    <button
                      onClick={() => {
                        setSelected(friend);
                      }}
                      className={cn(
                        'flex w-full items-center gap-4 rounded-tile p-4 text-left',
                        'transition-transform duration-300 ease-ease hover:-translate-y-0.5',
                        friendSkin(i),
                      )}
                    >
                      <span className="grid size-14 shrink-0 place-items-center">
                        <Stage face="🙂" faceImage={friend.avatar_url} faceSize="46px" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[16px] font-semibold tracking-tight">{friend.name}</span>
                        <span className="block text-[13px] opacity-60">
                          {formatDate(nextBirthday(friend.birthday))}
                        </span>
                      </span>
                      <ClientOnly>
                        <span className="ml-auto shrink-0 rounded-pill bg-white/75 px-3.5 py-1.5 text-[12.5px] font-semibold text-ink">
                          {countdownLabel(days)}
                        </span>
                      </ClientOnly>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}

        {tab === 'gallery' && (
          <Section
            title="Gallery"
            eyebrow="Everything you have been given"
            action={<Button size="sm" onClick={() => setAddingGift(true)}>Add a gift</Button>}
          >
            {!ready ? (
              <Skeletons />
            ) : gallery.length === 0 ? (
              <Empty
                emoji="🖼️"
                title="Your gallery is empty"
                body="Record something you were given — who from, when, and what it was. Each one becomes a tile you can turn over."
                action={{ label: 'Add your first', onClick: () => setAddingGift(true) }}
              />
            ) : (
              <div className="tilt-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {gallery.map((item, i) => (
                  <GalleryTile key={item.id} item={item} index={i} />
                ))}
              </div>
            )}
          </Section>
        )}

        {tab === 'budget' && (
          <BudgetTab friends={friends} budget={budget} onChange={reload} />
        )}

        {tab === 'plans' && <PlansTab />}
      </main>

      {/* ------------------------------------------------------- modals */}
      <Modal
        open={Boolean(selected)}
        onClose={() => {
          setSelected(null);
        }}
        className="sm:max-w-xl"
      >
        <ModalClose
          onClose={() => {
            setSelected(null);
          }}
        />
        {selected && (
          <FriendDetail
            key={selected.id}
            friend={selected}
            autoCardToken={cardToken}
            onChanged={reload}
            onEdit={() => {
              setEditing(selected);
              setSelected(null);
              setTab('add');
            }}
            onDelete={() => removeFriend(selected.id)}
          />
        )}
      </Modal>

      <Modal open={showProfile} onClose={() => setShowProfile(false)}>
        <ModalClose onClose={() => setShowProfile(false)} />
        <ProfilePanel profile={profile} onChanged={reload} />
      </Modal>

      <Modal open={addingGift} onClose={() => setAddingGift(false)}>
        <ModalClose onClose={() => setAddingGift(false)} />
        <AddGiftForm
          onDone={async () => {
            setAddingGift(false);
            await reload();
          }}
        />
      </Modal>

      <TabBar tab={tab} onTab={setTab} />

      <footer className="mx-auto mt-24 flex max-w-[1960px] items-center gap-5 px-[22px] pt-7 text-[13.5px] text-ink-3">
        <Logo markClass="size-7" wordClass="text-[19px]" />
        <span className="ml-auto">Some gift links are affiliate links.</span>
        <span title="by Ziyu Li">🍆😊</span>
      </footer>
    </div>
  );
}

/* ============================== layout bits ============================== */

function Section({
  title,
  eyebrow,
  action,
  children,
}: {
  title: string;
  eyebrow: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="animate-fade-up pt-8">
      <div className="mb-7 flex flex-wrap items-end gap-4">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="display mt-2">{title}</h1>
        </div>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </section>
  );
}

function Skeletons({ rows = false }: { rows?: boolean }) {
  return (
    <div className={rows ? 'space-y-2.5' : 'grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}>
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={cn('animate-pulse rounded-tile bg-surface', rows ? 'h-[88px]' : 'aspect-[1/1.16]')}
        />
      ))}
    </div>
  );
}

function Empty({
  emoji,
  title,
  body,
  action,
}: {
  emoji: string;
  title: string;
  body: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="tile grid place-items-center bg-surface px-6 py-24 text-center">
      <span className="text-[62px] leading-none [filter:drop-shadow(0_14px_12px_rgba(20,14,16,.22))]">
        {emoji}
      </span>
      <p className="mt-7 text-[19px] font-semibold tracking-tighter">{title}</p>
      <p className="mt-2 max-w-sm text-[14.5px] leading-relaxed text-ink-2">{body}</p>
      {action && (
        <Button className="mt-7" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

/* ================================= tabs ================================= */

function BudgetTab({
  friends,
  budget,
  onChange,
}: {
  friends: Friend[];
  budget: number;
  onChange: () => Promise<void>;
}) {
  const [value, setValue] = React.useState(String(budget || ''));
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => setValue(String(budget || '')), [budget]);

  const allocated = friends.reduce((sum, f) => sum + (f.budget ?? 0), 0);
  const remaining = budget - allocated;

  async function save() {
    await getProvider().setAnnualBudget(Number(value) || 0);
    await onChange();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <Section title="Budget" eyebrow="Annual">
      <div className="grid max-w-3xl gap-3.5 sm:grid-cols-3">
        <Stat label="Yearly budget" value={`$${budget.toFixed(2)}`} skin="bg-hue-1 text-ink" />
        <Stat label="Allocated to friends" value={`$${allocated.toFixed(2)}`} skin="bg-surface text-ink" />
        <Stat
          label={remaining < 0 ? 'Over budget' : 'Remaining'}
          value={`$${Math.abs(remaining).toFixed(2)}`}
          skin={remaining < 0 ? 'bg-hue-4 text-white' : 'bg-hue-3 text-white'}
        />
      </div>

      <div className="mt-8 flex max-w-md items-end gap-3">
        <Field label="Set your yearly gift budget" className="flex-1">
          <Input
            type="number"
            min={0}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="600"
          />
        </Field>
        <Button onClick={save}>{saved ? 'Saved' : 'Save'}</Button>
      </div>
    </Section>
  );
}

function Stat({ label, value, skin }: { label: string; value: string; skin: string }) {
  return (
    <div className={cn('tile p-6', skin)}>
      <p className="text-[30px] font-semibold tracking-tighter">{value}</p>
      <p className="mt-1 text-[13px] opacity-65">{label}</p>
    </div>
  );
}

function PlansTab() {
  const [yearly, setYearly] = React.useState(false);

  return (
    <Section title="Plans" eyebrow="How this makes money">
      <div className="mb-8 inline-flex rounded-pill bg-surface p-1">
        {[
          { label: 'Monthly', value: false },
          { label: 'Yearly · save 25%', value: true },
        ].map((opt) => (
          <button
            key={opt.label}
            onClick={() => setYearly(opt.value)}
            className={cn(
              'rounded-pill px-4 py-2 text-[13.5px] font-medium transition-colors duration-300 ease-ease',
              yearly === opt.value ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink',
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3.5 lg:grid-cols-3">
        {PLAN_ORDER.map((id, i) => {
          const plan = PLANS[id];
          const featured = id === 'plus';
          const price = yearly ? plan.priceYearly : plan.priceMonthly;

          return (
            <div
              key={id}
              className={cn(
                'tile flex flex-col p-8',
                featured ? 'bg-hue-2 text-white' : i === 0 ? 'bg-hue-1 text-ink' : 'bg-surface text-ink',
              )}
            >
              <p className="eyebrow" style={featured ? { color: 'rgba(241,235,228,.55)' } : undefined}>
                {plan.name}
              </p>
              <p className="figure mt-5">
                {price === 0 ? 'Free' : `$${price}`}
                {price > 0 && (
                  <span className="ml-1.5 text-[15px] font-normal opacity-60">
                    /{yearly ? 'year' : 'month'}
                  </span>
                )}
              </p>
              <p className="mt-3 text-[14.5px] leading-relaxed opacity-75">{plan.tagline}</p>
              <ul className="mt-7 space-y-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-2.5 text-[14.5px] leading-relaxed">
                    <span className="mt-[.45rem] size-1.5 shrink-0 rounded-full bg-current opacity-50" />
                    <span className="opacity-85">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-14 max-w-2xl space-y-4 text-[14.5px] leading-relaxed text-ink-2">
        <p>
          <b className="text-ink">Subscriptions</b> are the business. Free covers the occasional
          birthday; people who are the designated rememberer in their friend group pay for unlimited
          cards.
        </p>
        <p>
          <b className="text-ink">Affiliate commission</b> is the bonus. Gift suggestions are
          generated before any link is attached, so the commission cannot bias what gets
          recommended — and it never changes your price.
        </p>
        <p>
          <b className="text-ink">Not the model:</b> selling your data, ads on a birthday card, or
          charging a dollar at the exact moment you are trying to be nice to a friend.
        </p>
      </div>
    </Section>
  );
}

/* ================================ panels ================================ */

function ProfilePanel({
  profile,
  onChanged,
}: {
  profile: Profile | null;
  onChanged: () => Promise<void>;
}) {
  const [name, setName] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    if (profile) setName((c) => c || profile.display_name);
  }, [profile]);

  async function capture(png: Blob) {
    setBusy(true);
    try {
      await getProvider().updateProfile({ avatar_url: await saveAvatar(png) });
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    try {
      await getProvider().updateProfile({ display_name: name.trim() });
      await onChanged();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h2 className="text-[21px] font-semibold tracking-tighter">Your Memoji</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
        It is your avatar here, and the face in the middle of cards you make.
      </p>

      <div className="mt-6 tile grid aspect-[4/3] place-items-center bg-hue-1">
        <Stage face="🙂" faceImage={profile?.avatar_url} faceSize="46cqh" />
      </div>

      <div className="mt-6">
        <MemojiCapture onCapture={capture} busy={busy} />
      </div>

      <div className="mt-6 flex items-end gap-3">
        <Field label="Display name" className="flex-1">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Mei Chen" />
        </Field>
        <Button onClick={save} loading={busy}>
          {saved ? 'Saved' : 'Save'}
        </Button>
      </div>
    </div>
  );
}

function AddGiftForm({ onDone }: { onDone: () => Promise<void> }) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    try {
      await getProvider().addGalleryItem({
        card_id: null,
        from_name: String(form.get('from_name')).trim(),
        gift_title: String(form.get('gift_title')).trim(),
        gift_note: String(form.get('gift_note') ?? '').trim() || null,
        gift_url: null,
        received_on: String(form.get('received_on')),
        back_image_url: null,
        back_prompt: null,
      });
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 className="text-[21px] font-semibold tracking-tighter">Add a gift you were given</h2>

      <Field label="What was it">
        <Input name="gift_title" required placeholder="A record cleaning kit" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Who from">
          <Input name="from_name" required placeholder="Sam" />
        </Field>
        <Field label="When">
          <Input
            type="date"
            name="received_on"
            required
            defaultValue={new Date().toISOString().slice(0, 10)}
          />
        </Field>
      </div>
      <Field label="Anything worth remembering" hint="optional">
        <Textarea name="gift_note" placeholder="He remembered I'd complained about this for a year." />
      </Field>

      {error && <p className="text-[14px] text-danger">{error}</p>}

      <Button type="submit" loading={busy} className="w-full">
        Add to gallery
      </Button>
    </form>
  );
}
