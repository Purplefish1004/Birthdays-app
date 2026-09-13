import { NextResponse } from 'next/server';
import { z } from 'zod';

import { withLinks } from '@/lib/commerce';
import { generateJSON, GeminiError, isGeminiConfigured } from '@/lib/gemini';
import type { GiftIdea } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Body = z.object({
  name: z.string().min(1).max(80),
  mbti: z.string().max(8).optional().nullable(),
  funFacts: z.string().max(2000).optional().nullable(),
  category: z.string().max(40).optional().nullable(),
  budget: z.coerce.number().min(0).max(100_000).optional().nullable(),
});

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    message: { type: 'string' },
    colorStart: { type: 'string' },
    colorEnd: { type: 'string' },
    emoji: { type: 'string' },
    heroSubject: { type: 'string' },
    decorations: {
      type: 'array',
      items: {
        type: 'object',
        properties: { source: { type: 'string' }, subject: { type: 'string' } },
        required: ['source', 'subject'],
      },
    },
    gift: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        reason: { type: 'string' },
        searchQuery: { type: 'string' },
        estimatedPrice: { type: 'number' },
      },
      required: ['name', 'reason', 'searchQuery', 'estimatedPrice'],
    },
  },
  required: ['message', 'colorStart', 'colorEnd', 'emoji', 'heroSubject', 'decorations', 'gift'],
};

/** Fixed orbit positions, so a card looks identical every time it opens. */
const ORBIT = [
  { x: 8, y: 16, scale: 1, rotate: -9 },
  { x: 80, y: 10, scale: 0.86, rotate: 11 },
  { x: 4, y: 66, scale: 0.78, rotate: 7 },
  { x: 82, y: 62, scale: 0.94, rotate: -6 },
  { x: 44, y: 84, scale: 0.7, rotate: 4 },
];

/**
 * Composes card content and returns it — no database, no persistence, no quota.
 *
 * The caller decides where it goes: localStorage in local mode, or the `cards`
 * table in cloud mode (which is what makes it shareable). Keeping generation
 * separate from storage is what lets one route serve both.
 */
export async function POST(request: Request) {
  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          'No Gemini API key configured. Add GEMINI_API_KEY to .env.local and restart the dev server.',
        code: 'AI_NOT_CONFIGURED',
      },
      { status: 503 },
    );
  }

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });

  const { name, mbti, funFacts, category, budget } = parsed.data;

  const prompt = `Write a birthday card for one specific person.

Name: ${name}
Relationship: ${category ?? 'friend'}
${mbti ? `MBTI: ${mbti}` : ''}
What they're into: ${funFacts ?? 'not specified'}
Gift budget: ${budget ? `$${budget}` : 'flexible'}

Return:
- "message": 2-3 warm sentences addressed directly to ${name}. Specific to them,
  never generic. No emoji inside the message, no greeting line, no signature.
- "colorStart" / "colorEnd": two hex colors for the card. Pick BOLD, SATURATED
  colors — emerald green, cobalt blue, marigold yellow, vermilion red, violet,
  teal, deep magenta. Never beige, never brown, never terracotta, never pastel.
  colorEnd should be a deeper shade of the same hue as colorStart.
- "emoji": one emoji that fits them.
- "heroSubject": a short noun phrase for a single illustrated object that sums
  this person up, e.g. "a stack of worn paperbacks". Object only, never a person.
- "decorations": 3 to 5 items. Each takes one concrete thing from their fun
  facts ("source") and names a single physical object to illustrate it
  ("subject"). Objects only — no people, no faces, no text, no logos.
- "gift": the single best gift idea within budget, with a "searchQuery" of 2-6
  words that would find it on a real retail site today.`;

  try {
    const ai = await generateJSON<{
      message: string;
      colorStart: string;
      colorEnd: string;
      emoji: string;
      heroSubject: string;
      decorations: Array<{ source: string; subject: string }>;
      gift: GiftIdea;
    }>(prompt, RESPONSE_SCHEMA);

    return NextResponse.json({
      message: ai.message,
      colorStart: ai.colorStart,
      colorEnd: ai.colorEnd,
      emoji: ai.emoji,
      heroSubject: ai.heroSubject,
      decorations: (ai.decorations ?? [])
        .slice(0, ORBIT.length)
        .map((d, i) => ({ ...d, image_url: null, ...ORBIT[i] })),
      gift: ai.gift ? withLinks(ai.gift, budget) : null,
    });
  } catch (err) {
    console.error('[ai/card]', err);
    return NextResponse.json(
      { error: 'Could not compose the card. Try again.' },
      { status: err instanceof GeminiError ? 502 : 500 },
    );
  }
}
