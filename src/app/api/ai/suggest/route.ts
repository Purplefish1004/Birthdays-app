import { NextResponse } from 'next/server';
import { z } from 'zod';

import { generateJSON, GeminiError, isGeminiConfigured } from '@/lib/gemini';
import { withLinksAll } from '@/lib/commerce';
import type { CelebrationIdea, GiftIdea } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Body = z.object({
  name: z.string().min(1).max(80),
  mbti: z.string().max(8).optional().nullable(),
  funFacts: z.string().max(2000).optional().nullable(),
  category: z.string().max(40).optional().nullable(),
  budget: z.coerce.number().min(0).max(100_000).optional().nullable(),
});

/** Schema handed to Gemini so it returns usable fields, not prose. */
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    giftIdeas: {
      type: 'array',
      items: {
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
    celebrationIdeas: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, reason: { type: 'string' } },
        required: ['name', 'reason'],
      },
    },
  },
  required: ['giftIdeas', 'celebrationIdeas'],
};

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
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
  const { name, mbti, funFacts, category, budget } = parsed.data;

  const prompt = `You are a thoughtful gift concierge. Suggest birthday gifts for one specific person.

Person: ${name}
Relationship: ${category ?? 'friend'}
${mbti ? `MBTI: ${mbti}` : ''}
What they're into: ${funFacts ?? 'not specified'}
Budget: ${budget ? `about $${budget}` : 'flexible'}

Return 4 gift ideas and 3 celebration ideas.

Rules for gift ideas:
- Tie each one to something specific about this person, not a generic category.
- "searchQuery" must be 2-6 words that would find this item on a real retail
  site today. Use generic product language a store would use, never a brand you
  are unsure exists and never a model number.
- "estimatedPrice" is a realistic USD number${budget ? ` at or below ${budget}` : ''}.
- "reason" is one warm sentence, max 22 words, addressed to the gift giver.

Celebration ideas are things to DO, each with a one-sentence reason.`;

  try {
    const result = await generateJSON<{
      giftIdeas: GiftIdea[];
      celebrationIdeas: CelebrationIdea[];
    }>(prompt, RESPONSE_SCHEMA);

    return NextResponse.json({
      giftIdeas: withLinksAll(result.giftIdeas ?? [], budget),
      celebrationIdeas: result.celebrationIdeas ?? [],
    });
  } catch (err) {
    const status = err instanceof GeminiError ? 502 : 500;
    console.error('[ai/suggest]', err);
    return NextResponse.json(
      { error: 'Could not reach the gift model. Try again in a moment.' },
      { status },
    );
  }
}
