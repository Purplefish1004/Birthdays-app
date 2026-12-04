'use client';

import { TABS, type TabId } from '@/components/Header';
import { cn } from '@/lib/utils';

/**
 * The bottom tab bar — the thing that makes this read as an app rather than a
 * website on a phone.
 *
 * Same six tabs as the desktop nav, same ids, same order; only the presentation
 * differs. Hidden from lg upward, where the top nav takes over.
 */
const ICONS: Record<TabId, React.ReactNode> = {
  add: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8.5v7M8.5 12h7" />
    </>
  ),
  friends: (
    <>
      <circle cx="9" cy="9" r="3.2" />
      <path d="M3.5 19.5c.6-3 2.9-4.8 5.5-4.8s4.9 1.8 5.5 4.8" />
      <path d="M16 6.2a3 3 0 0 1 0 5.6M17.5 14.9c2 .5 3.4 2.1 3.9 4.6" />
    </>
  ),
  upcoming: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3.5" />
      <path d="M3.5 10h17M8 3.5v3M16 3.5v3" />
    </>
  ),
  gallery: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3.5" />
      <path d="M3.9 16.2l4.2-4a2 2 0 0 1 2.7 0l5.4 5" />
      <circle cx="15.4" cy="9.2" r="1.4" />
    </>
  ),
  budget: (
    <>
      <path d="M3.5 8.5h17v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-9Z" />
      <path d="M6.5 8.5v-2a3 3 0 0 1 3-3h5a3 3 0 0 1 3 3v2" />
      <path d="M12 12.5v3" />
    </>
  ),
  plans: (
    <>
      <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5Z" />
    </>
  ),
};

export function TabBar({ tab, onTab }: { tab: TabId; onTab: (id: TabId) => void }) {
  return (
    <nav
      aria-label="Main"
      className={cn(
        'fixed inset-x-3 z-50 lg:hidden',
        // Floated clear of the screen edge on purpose. Flush against bottom:0,
        // the bar lands inside iOS Safari's own toolbar and home-indicator hit
        // zone: it paints fine but Safari swallows the taps. A margin puts it
        // back in the page's own hit area — and it reads more like an app.
        'bottom-[calc(10px+env(safe-area-inset-bottom))]',
        'rounded-pill bg-[rgb(var(--page))] shadow-[0_8px_30px_-6px_rgb(22_15_46/0.28)]',
        'ring-1 ring-hairline',
      )}
      style={{ touchAction: 'manipulation' }}
    >
      <ul className="flex">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <li key={t.id} className="flex-1">
              {/*
                A real anchor, not a button. Anchors are the most reliably
                tappable thing on iOS, and the hash means tab switching also
                survives as native navigation — plus it gives back/forward.
              */}
              <a
                href={`#${t.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onTab(t.id);
                  // Keep the URL in step without a scroll jump.
                  history.replaceState(null, '', `#${t.id}`);
                }}
                aria-current={active ? 'page' : undefined}
                style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
                className={cn(
                  'flex w-full cursor-pointer flex-col items-center gap-0.5 py-2.5',
                  'transition-transform duration-150',
                  'active:scale-90 active:opacity-50',
                  active ? 'text-ink' : 'text-ink-3',
                )}
              >
                <span
                  className={cn(
                    'grid size-8 place-items-center rounded-pill transition-all duration-300 ease-bounce',
                    active && 'bg-ink text-[rgb(var(--page))]',
                  )}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="pointer-events-none size-[19px] fill-none stroke-current"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    {ICONS[t.id]}
                  </svg>
                </span>
                <span className="pointer-events-none text-[9.5px] font-bold tracking-tight">
                  {t.label}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
