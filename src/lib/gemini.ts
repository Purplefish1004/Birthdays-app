import 'server-only';

const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta/models';

/**
 * Model IDs move fast. Both are env-overridable so you can switch without a
 * code change — run `npm run check:models` to list what your key can actually
 * reach, then set GEMINI_TEXT_MODEL / GEMINI_IMAGE_MODEL in .env.local.
 */
const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL ?? 'gemini-2.5-flash';
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL ?? 'gemini-2.5-flash-image';

function apiKey() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set');
  return key;
}

/** Lets routes give a useful answer instead of a generic "try again". */
export const isGeminiConfigured = () => Boolean(process.env.GEMINI_API_KEY);

export class GeminiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'GeminiError';
  }
}

async function call(model: string, body: unknown) {
  const res = await fetch(`${API_ROOT}/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey() },
    body: JSON.stringify(body),
    // These calls are slow enough to be worth a ceiling.
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new GeminiError(
      `Gemini ${model} returned ${res.status}. ${detail.slice(0, 400)}`,
      res.status,
    );
  }
  return res.json();
}

/**
 * Structured generation. Asks the API for JSON directly rather than parsing it
 * back out of a prose reply, which is what made the old client-side version
 * fragile whenever the model wrapped its answer in a code fence.
 */
export async function generateJSON<T>(prompt: string, schema?: object): Promise<T> {
  const data = await call(TEXT_MODEL, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.9,
      responseMimeType: 'application/json',
      ...(schema ? { responseSchema: schema } : {}),
    },
  });

  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new GeminiError('Gemini returned no text content', 502);

  try {
    return JSON.parse(text.replace(/^```json\s*|\s*```$/g, '').trim()) as T;
  } catch {
    throw new GeminiError(`Gemini returned unparseable JSON: ${text.slice(0, 200)}`, 502);
  }
}

export interface GeneratedImage {
  base64: string;
  mimeType: string;
}

/**
 * Returns null rather than throwing when image generation is unavailable —
 * every caller has a non-AI visual fallback, so a missing illustration should
 * degrade the card, not fail the request.
 */
export async function generateImage(prompt: string): Promise<GeneratedImage | null> {
  try {
    const data = await call(IMAGE_MODEL, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });

    const parts: Array<{ inlineData?: { data: string; mimeType: string } }> =
      data?.candidates?.[0]?.content?.parts ?? [];
    const image = parts.find((p) => p.inlineData?.data)?.inlineData;

    return image ? { base64: image.data, mimeType: image.mimeType || 'image/png' } : null;
  } catch (err) {
    console.error('[gemini] image generation failed:', err);
    return null;
  }
}

/**
 * The single source of truth for how every generated illustration looks.
 * Keeping it in one place is what makes the gallery, the card hero and the
 * floating fun-fact objects read as one set instead of three styles.
 */
export function softStylePrompt(subject: string, opts: { transparent?: boolean } = {}) {
  return [
    `A single ${subject}, rendered as a soft 3D cartoon object.`,
    'Style: chunky rounded forms with no sharp edges, smooth matte surface,',
    'gentle global illumination, soft ambient occlusion, subtle rim light.',
    'Palette: bold and saturated — emerald green, cobalt blue, marigold yellow,',
    'vermilion red, violet, teal. Rich and confident, never washed out.',
    'Absolutely no beige, no brown, no terracotta, no pastel pink.',
    'Composition: one object centered, generous negative space, slight top-down',
    'three-quarter view, soft contact shadow beneath it.',
    opts.transparent
      ? 'Background: plain flat off-white (#FFFDF9), completely empty, no scenery.'
      : 'Background: one flat saturated colour, no scenery, no text.',
    'No text, no letters, no logos, no watermark, no human faces.',
  ].join(' ');
}
