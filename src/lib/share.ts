/**
 * Shareable cards with no server.
 *
 * A card is small — a name, a few sentences, two colours, an emoji, a handful
 * of fun-fact objects and one gift. Deflated and base64url'd that fits in a
 * URL fragment comfortably under the ~8 KB every browser and messaging app
 * handles. So the link carries the card itself, and anyone can open it on any
 * device with nothing hosted anywhere.
 *
 * The payload lives in the fragment (#) rather than the query string, so it is
 * never sent to the server and never lands in an access log.
 *
 * What this cannot do: a guestbook that several people sign, because that needs
 * shared writable storage. The sender's own note travels in the link instead.
 */

import type { BirthdayCard } from './types';

/** Compact wire shape — short keys because every byte is URL length. */
interface Wire {
  n: string; // recipient name
  m: string; // message
  a: string; // colour start
  b: string; // colour end
  e: string; // emoji
  d: Array<[string, string]>; // [fun fact, emoji]
  g?: { n: string; r: string; u?: string }; // gift: name, reason, url
  s?: string; // sender's note
  f?: string; // sender's name
  t: number; // gift reveal delay, seconds
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart])
    .stream()
    .pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const supportsCompression = () => typeof CompressionStream !== 'undefined';

/** Version prefix so an old link can never be misread by a newer decoder. */
const V_ZIP = '1';
const V_RAW = '0';

export async function encodeCard(
  card: BirthdayCard,
  extras: { note?: string | null; from?: string | null } = {},
): Promise<string> {
  const wire: Wire = {
    n: card.recipient_name,
    m: card.message,
    a: card.color_start,
    b: card.color_end,
    e: card.emoji,
    d: (card.decorations ?? [])
      .slice(0, 5)
      .map((deco) => [deco.source, deco.emoji ?? ''] as [string, string]),
    t: card.gift_delay_seconds ?? 9,
  };

  if (card.gift) {
    wire.g = {
      n: card.gift.name,
      r: card.gift.reason,
      ...(card.gift.links?.[0]?.url ? { u: card.gift.links[0].url } : {}),
    };
  }
  if (extras.note?.trim()) wire.s = extras.note.trim();
  if (extras.from?.trim()) wire.f = extras.from.trim();

  const json = new TextEncoder().encode(JSON.stringify(wire));

  if (!supportsCompression()) return V_RAW + toBase64Url(json);
  return V_ZIP + toBase64Url(await deflate(json));
}

export interface SharedCard {
  recipientName: string;
  message: string;
  colorStart: string;
  colorEnd: string;
  emoji: string;
  decorations: Array<{ source: string; emoji: string }>;
  gift: { name: string; reason: string; url?: string } | null;
  note: string | null;
  from: string | null;
  giftDelaySeconds: number;
}

export async function decodeCard(token: string): Promise<SharedCard | null> {
  try {
    const version = token[0];
    const body = fromBase64Url(token.slice(1));

    const json =
      version === V_ZIP ? new TextDecoder().decode(await inflate(body)) : new TextDecoder().decode(body);

    const wire = JSON.parse(json) as Wire;
    if (!wire?.n || !wire?.m) return null;

    return {
      recipientName: wire.n,
      message: wire.m,
      colorStart: wire.a,
      colorEnd: wire.b,
      emoji: wire.e,
      decorations: (wire.d ?? []).map(([source, emoji]) => ({ source, emoji })),
      gift: wire.g ? { name: wire.g.n, reason: wire.g.r, url: wire.g.u } : null,
      note: wire.s ?? null,
      from: wire.f ?? null,
      giftDelaySeconds: wire.t ?? 9,
    };
  } catch {
    // A truncated or hand-edited link — show "card not found" rather than crash.
    return null;
  }
}

export function shareUrl(token: string): string {
  const base =
    typeof window !== 'undefined'
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000');
  return `${base}/c#${token}`;
}
