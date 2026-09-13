'use client';

export type Theme = 'purple' | 'chill' | 'editorial';

const KEY = 'giftloop:theme';

export const THEMES: Array<{ id: Theme; label: string; hint: string }> = [
  { id: 'purple', label: 'Purple', hint: 'Purple page, blue tiles' },
  { id: 'chill', label: 'Light', hint: 'White page, violet and blue tiles' },
  { id: 'editorial', label: 'Editorial', hint: 'Serif, flat colour, tight grid' },
];

export function readTheme(): Theme {
  if (typeof document === 'undefined') return 'purple';
  const attr = document.documentElement.getAttribute('data-theme');
  return attr === 'editorial' || attr === 'chill' ? attr : 'purple';
}

export function applyTheme(theme: Theme) {
  // Purple is the CSS default, so it is the absence of the attribute — which
  // is what lets the app render correctly with no blocking script.
  if (theme === 'purple') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', theme);

  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Private mode — the theme just won't persist between visits.
  }
}
