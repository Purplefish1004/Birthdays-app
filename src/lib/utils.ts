import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** URL-safe share token. Short enough to paste into a DM, long enough not to guess. */
export function makeSlug(length = 12) {
  const alphabet = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/**
 * Next occurrence of a MM-DD, ignoring the birth year.
 * Parsed as local-time parts so a "2001-03-14" string never slips a day via UTC.
 */
export function nextBirthday(iso: string, from = new Date()): Date {
  const [, month, day] = iso.split('-').map(Number);
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let next = new Date(from.getFullYear(), month - 1, day);
  if (next < today) next = new Date(from.getFullYear() + 1, month - 1, day);
  return next;
}

export function daysUntil(iso: string, from = new Date()): number {
  const next = nextBirthday(iso, from);
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.round((next.getTime() - today.getTime()) / 86_400_000);
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Deterministic date formatting.
 *
 * Deliberately avoids toLocaleDateString: it resolves against the runtime's
 * locale and timezone, which differ between the Node server and the browser,
 * and that mismatch throws a hydration error in every client component that
 * renders a date. A plain YYYY-MM-DD is also formatted from its own parts —
 * `new Date('2026-10-02')` parses as UTC midnight and renders as Oct 1 for
 * anyone west of Greenwich.
 */
export function formatDate(d: Date | string) {
  if (typeof d === 'string') {
    const dateOnly = d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnly) {
      const [, y, m, day] = dateOnly;
      return `${MONTHS[Number(m) - 1]} ${Number(day)}, ${y}`;
    }
    // Full timestamp: read it in UTC so both runtimes agree.
    const date = new Date(d);
    return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
  }

  // Dates built by nextBirthday() carry local calendar parts by construction.
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function countdownLabel(days: number) {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days <= 30) return `${days} days`;
  return `${Math.round(days / 30)} months`;
}

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
}

export function absoluteUrl(path: string) {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');
  return `${base.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Picks readable text for an arbitrary background.
 *
 * Card colours come from a model (or a palette), and a light card with light
 * text is unreadable. Compares the actual WCAG contrast ratio of both
 * candidates rather than thresholding luminance — a mid-tone like #C4B2A2 sits
 * below 0.5 luminance yet still reads far better with dark text (8.9:1) than
 * light (2.1:1).
 */
function luminance(hex: string): number {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);

  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: number, b: number): number {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

const DARK = '#111214';
const LIGHT = '#F6F1EC';

export function readableOn(hex: string): { text: string; dim: string } {
  const bg = luminance(hex);
  const useDark = contrast(bg, luminance(DARK)) >= contrast(bg, luminance(LIGHT));

  return useDark
    ? { text: DARK, dim: 'rgba(17,18,20,.7)' }
    : { text: LIGHT, dim: 'rgba(246,241,236,.78)' };
}
