'use client';

import * as React from 'react';

import { Logo } from '@/components/ui/Logo';
import { applyTheme, readTheme, THEMES, type Theme } from '@/lib/theme';
import { cn } from '@/lib/utils';

export const TABS = [
  { id: 'add', label: 'Add' },
  { id: 'friends', label: 'Friends' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'budget', label: 'Budget' },
  { id: 'plans', label: 'Plans' },
] as const;

export type TabId = (typeof TABS)[number]['id'];

export function Header({
  tab,
  onTab,
  query,
  onQuery,
  avatarUrl,
  onProfile,
}: {
  tab: TabId;
  onTab: (id: TabId) => void;
  query: string;
  onQuery: (value: string) => void;
  avatarUrl: string | null;
  onProfile: () => void;
}) {
  return (
    <header
      className={cn(
        'sticky top-0 z-40 bg-[rgb(var(--page))] pb-4',
        // Clears the notch / dynamic island when installed to the home screen.
        'pt-[calc(18px+env(safe-area-inset-top))]',
      )}
    >
      <div className="mx-auto flex max-w-[1960px] items-center gap-4 px-[22px] lg:gap-8">
        <button
          onClick={() => onTab('add')}
          className="flex shrink-0 items-center"
          aria-label="HBDgifter — home"
        >
          <Logo />
        </button>

        <span className="ml-1 text-[15px] font-semibold tracking-tight text-ink-2 lg:hidden">
          {TABS.find((t) => t.id === tab)?.label}
        </span>

        <nav className="no-scrollbar -mx-1 hidden min-w-0 flex-1 gap-6 overflow-x-auto px-1 lg:flex lg:flex-none lg:gap-9">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => onTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className="group relative shrink-0 py-1 text-[16px]"
            >
              {t.label}
              {/* Underline grows from the left rather than fading in. */}
              <span
                className={cn(
                  'absolute -bottom-0.5 left-0 right-0 h-[1.5px] origin-left bg-ink',
                  'transition-transform duration-[450ms] ease-ease',
                  tab === t.id ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                )}
              />
            </button>
          ))}
        </nav>

        <label className="ml-auto hidden w-[min(340px,24vw)] items-center gap-3 rounded-pill border border-hairline px-[21px] py-[13px] transition-colors duration-300 ease-ease focus-within:border-ink xl:flex">
          <svg viewBox="0 0 24 24" className="size-[17px] shrink-0 fill-none stroke-ink stroke-[1.8]" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Who are you shopping for?"
            aria-label="Search your friends"
            className="min-w-0 flex-1 border-0 bg-transparent text-[15px] outline-none placeholder:text-ink-3"
          />
        </label>

        <ThemeSwitch />

        <button
          onClick={onProfile}
          aria-label="Your Memoji and profile"
          className="shrink-0 transition-transform duration-300 ease-ease hover:-translate-y-0.5"
        >
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="size-9 rounded-full object-cover" />
          ) : (
            <span className="grid size-9 place-items-center rounded-full bg-surface text-[17px]">
              🙂
            </span>
          )}
        </button>
      </div>
    </header>
  );
}

/**
 * Swaps the design language. Both themes render the same components with the
 * same data — only the tokens under <html data-theme> change.
 */
function ThemeSwitch() {
  const [theme, setTheme] = React.useState<Theme>('purple');

  // Purple renders with no attribute at all, so only an explicit preference
  // needs restoring — and only that choice sees a one-frame flash.
  React.useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('giftloop:theme');
    } catch {
      // Private mode — fall back to the default.
    }
    if (saved === 'editorial' || saved === 'chill') applyTheme(saved);
    setTheme(readTheme());
  }, []);

  // Three themes now, so the control cycles rather than toggles.
  function next() {
    const order = THEMES.map((t) => t.id);
    const upcoming = order[(order.indexOf(theme) + 1) % order.length];
    applyTheme(upcoming);
    setTheme(upcoming);
  }

  const current = THEMES.find((t) => t.id === theme);

  return (
    <button
      onClick={next}
      title={`Theme: ${current?.label} — tap for the next one`}
      aria-label={`Theme: ${current?.label}. Tap to change.`}
      style={{ touchAction: 'manipulation' }}
      className={cn(
        'ml-auto flex shrink-0 items-center gap-2 rounded-pill px-3 py-2',
        'text-[13px] font-semibold ring-1 ring-hairline',
        'transition-transform duration-200 active:scale-90 xl:ml-0',
      )}
    >
      <span className="grid size-4 place-items-center rounded-full bg-hue-1 transition-colors duration-300" />
      <span className="hidden xl:inline">{current?.label}</span>
    </button>
  );
}
