/**
 * Fun facts → objects, without a round trip.
 *
 * A friend card should look furnished the moment you save someone, before any
 * card has been generated. These emoji stand in for the AI illustrations and
 * get replaced by them as soon as a card exists.
 */
const KEYWORDS: Array<[RegExp, string]> = [
  [/vinyl|record|album|music|spotify|playlist|concert|guitar|piano|sing/i, '🎧'],
  [/plant|garden|succulent|monstera|flower|botan/i, '🪴'],
  [/book|read|novel|poetry|library|bookstore/i, '📚'],
  [/coffee|espresso|latte|barista|cafe|café/i, '☕'],
  [/tea|matcha|boba|bubble tea/i, '🍵'],
  [/hike|hiking|camp|mountain|trail|outdoor|climb/i, '🥾'],
  [/run|running|marathon|gym|lift|workout|yoga|pilates/i, '👟'],
  [/cook|bake|baking|kitchen|recipe|chef|pastry/i, '🥐'],
  [/cat|kitten|feline/i, '🐱'],
  [/dog|puppy|corgi|shiba/i, '🐕'],
  [/film|movie|cinema|letterboxd|director/i, '🎬'],
  [/photo|camera|film photography|polaroid|lens/i, '📷'],
  [/game|gaming|nintendo|playstation|steam|board game|chess/i, '🎮'],
  [/paint|draw|art|sketch|illustrat|ceramic|pottery/i, '🎨'],
  [/travel|trip|flight|backpack|passport|airport/i, '✈️'],
  [/write|writer|journal|notebook|poem|blog/i, '📓'],
  [/code|coding|program|developer|engineer|hack/i, '💻'],
  [/wine|cocktail|whisky|whiskey|beer|bar/i, '🍷'],
  [/skate|surf|snowboard|ski|bike|cycling/i, '🛹'],
  [/candle|skincare|spa|bath|self.?care/i, '🕯️'],
  [/fashion|sneaker|thrift|vintage|style|jewel/i, '👜'],
  [/star|astro|space|planet|zodiac|tarot|crystal/i, '🔮'],
  [/sleep|nap|cozy|blanket|pillow/i, '🛋️'],
  [/crossword|puzzle|sudoku|lego/i, '🧩'],
];

const FALLBACKS = ['✨', '🎁', '🌿', '🕯️', '🍊'];

export interface FactObject {
  source: string;
  emoji: string;
}

/** Best emoji for one phrase, or null when nothing matches. */
export function emojiForText(text: string | null | undefined): string | null {
  if (!text?.trim()) return null;
  return KEYWORDS.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}

/** Splits fun facts into individual objects, capped at `limit`. */
export function factObjects(funFacts: string | null | undefined, limit = 5): FactObject[] {
  if (!funFacts?.trim()) return [];

  const fragments = funFacts
    .split(/[,;.\n·、，。]+/)
    .map((f) => f.trim())
    .filter((f) => f.length > 1)
    .slice(0, limit);

  const used = new Set<string>();

  return fragments.map((fragment, i) => {
    const hit = KEYWORDS.find(([pattern]) => pattern.test(fragment));
    let emoji = hit?.[1];

    // Two identical icons side by side look like a bug, so fall through.
    if (!emoji || used.has(emoji)) {
      emoji = FALLBACKS.find((f) => !used.has(f)) ?? FALLBACKS[i % FALLBACKS.length];
    }
    used.add(emoji);

    return { source: fragment, emoji };
  });
}
