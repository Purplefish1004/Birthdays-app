import { factObjects } from './fun-facts';
import type { CelebrationIdea, Decoration, Friend, GiftIdea } from './types';
import { withLinks } from './commerce';

/**
 * A card composed locally, with no model call.
 *
 * Used when Gemini is unreachable or unconfigured. Making a card is the whole
 * point of the app — it should degrade to something warm and specific rather
 * than fail outright, and the fun facts already carry enough to personalise it.
 */

const OPENERS = [
  (name: string) => `Happy birthday, ${name}.`,
  (name: string) => `Another trip around the sun, ${name}.`,
  (name: string) => `It's your day, ${name}.`,
];

/**
 * Card gradients, per theme. A card made in Chill should look chill.
 *
 * These are baked into the card as hex, not read at render time — a shared
 * card has to look the same to whoever opens it, whatever theme they are on.
 * Every value was checked to clear WCAG AA against the text colour
 * readableOn() picks for it.
 */
const PALETTES: Record<'editorial' | 'chill' | 'purple', Array<[string, string]>> = {
  editorial: [
    ['#0B7A5B', '#075C44'],
    ['#2442D6', '#1A32A6'],
    ['#F5A524', '#D18808'],
    ['#CC2E18', '#A02411'],
    ['#6B36F5', '#5B28D9'],
    ['#0C8FA6', '#096F81'],
  ],
  chill: [
    ['#7C3AED', '#5B21B6'],
    ['#2563EB', '#1D4ED8'],
    ['#0EA5E9', '#0284C7'],
    ['#A21CAF', '#86198F'],
    ['#4F46E5', '#3730A3'],
    ['#9333EA', '#7E22CE'],
  ],
  purple: [
    ['#2563EB', '#1D4ED8'],
    ['#0EA5E9', '#0284C7'],
    ['#06B6D4', '#0891B2'],
    ['#3B82F6', '#2563EB'],
    ['#38BDF8', '#0EA5E9'],
    ['#4F46E5', '#3730A3'],
  ],
};

function activePalette(): Array<[string, string]> {
  if (typeof document === 'undefined') return PALETTES.purple;
  const attr = document.documentElement.getAttribute('data-theme');
  // Purple is the default and carries no attribute.
  if (attr === 'editorial') return PALETTES.editorial;
  if (attr === 'chill') return PALETTES.chill;
  return PALETTES.purple;
}

/** Stable per-friend choice, so the card doesn't change every time. */
function pick<T>(list: T[], seed: string): T {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return list[hash % list.length];
}

export interface LocalCard {
  message: string;
  colorStart: string;
  colorEnd: string;
  emoji: string;
  decorations: Decoration[];
  gift: GiftIdea | null;
}

export function composeLocalCard(friend: Friend): LocalCard {
  const facts = factObjects(friend.fun_facts);
  const [colorStart, colorEnd] = pick(activePalette(), friend.id + friend.name);
  const opener = pick(OPENERS, friend.name)(friend.name);

  const mentioned = facts.slice(0, 2).map((f) => f.source.toLowerCase());
  const middle =
    mentioned.length === 2
      ? `Here's to another year of ${mentioned[0]} and ${mentioned[1]}.`
      : mentioned.length === 1
        ? `Here's to another year of ${mentioned[0]}.`
        : 'Here is to a year that treats you well.';

  const decorations: Decoration[] = facts.map((fact) => ({
    source: fact.source,
    subject: fact.source,
    emoji: fact.emoji,
    image_url: null,
    x: 0,
    y: 0,
    scale: 1,
    rotate: 0,
  }));

  // A gift suggestion straight from their strongest fun fact. Fun facts are
  // typed as phrases ("Collects vinyl"), so strip the leading verb and
  // lowercase before dropping it into a sentence.
  const lead = facts[0]?.source
    ?.replace(/^(collects?|loves?|likes?|keeps?|always|drinks?|reads?|plays?|is|has)\s+/i, '')
    .trim()
    .toLowerCase();

  const gift: GiftIdea | null = lead
    ? withLinks(
        {
          name: `Something for the ${lead}`,
          reason: 'You already know this about them — lean into it.',
          searchQuery: lead,
          estimatedPrice: friend.budget ?? null,
        },
        friend.budget,
      )
    : null;

  return {
    message: `${opener} ${middle} Glad you were born.`,
    colorStart,
    colorEnd,
    // Never reuse a fun-fact emoji here — it already orbits the card.
    emoji: pick(['🎂', '🎁', '🎈', '🥂', '✨'], friend.name),
    decorations,
    gift,
  };
}


/* ------------------------------------------------------------------------ *
 * Gift ideas without a model.
 *
 * Same reasoning as the card: the app should still be useful when Gemini is
 * unconfigured or down. Every idea is built from something the user actually
 * typed about this person, and carries real search links — so the buy-links
 * work exactly as they do with AI suggestions.
 * ------------------------------------------------------------------------ */

/** Strips the leading verb off a typed fun fact: "Collects vinyl" → "vinyl". */
function subject(fact: string): string {
  return fact
    .replace(/^(collects?|loves?|likes?|keeps?|always|drinks?|reads?|plays?|bakes?|runs?|watches|is|has)\s+/i, '')
    .trim()
    .toLowerCase();
}

const ANGLES: Array<{ label: (s: string) => string; why: (s: string) => string }> = [
  {
    label: (s) => `Something for the ${s}`,
    why: (s) => `They already care about ${s} — meeting them there never misses.`,
  },
  {
    label: (s) => `A nicer version of their ${s} gear`,
    why: () => 'Upgrading the thing someone uses constantly is the safest good gift.',
  },
  {
    label: (s) => `A ${s} book`,
    why: (s) => `Cheap, personal, and it says you were paying attention to the ${s} thing.`,
  },
  {
    label: (s) => `A ${s} gift set`,
    why: () => 'Works when you want it to look like more than one present.',
  },
];

export function composeLocalSuggestions(friend: Friend): {
  giftIdeas: GiftIdea[];
  celebrationIdeas: CelebrationIdea[];
} {
  const facts = factObjects(friend.fun_facts);

  const giftIdeas: GiftIdea[] = facts.slice(0, 4).map((fact, i) => {
    const s = subject(fact.source) || 'something they love';
    const angle = ANGLES[i % ANGLES.length];
    return withLinks(
      {
        name: angle.label(s),
        reason: angle.why(s),
        searchQuery: s,
        estimatedPrice: friend.budget ?? null,
      },
      friend.budget,
    );
  });

  const lead = facts[0] ? subject(facts[0].source) : null;

  const celebrationIdeas: CelebrationIdea[] = [
    {
      name: lead ? `An afternoon built around ${lead}` : 'An afternoon that is just theirs',
      reason: 'Time beats objects, and it costs nothing.',
    },
    {
      name: 'Dinner with the people they actually like',
      reason: 'Small and specific beats a big party almost every time.',
    },
    {
      name: 'A handwritten note delivered in person',
      reason: 'The one thing nobody throws away.',
    },
  ];

  return { giftIdeas, celebrationIdeas };
}
