'use client';

import * as React from 'react';

type State = 'idle' | 'copied' | 'manual' | 'shared';

/**
 * Copy a link, honestly.
 *
 * navigator.clipboard only exists in a secure context — over plain http on a
 * LAN address it throws. The previous version swallowed that and reported
 * "Copied" anyway, so people pasted whatever was already on their clipboard
 * and wondered why the link went somewhere else entirely.
 *
 * Now: try the async API, fall back to execCommand (which does work on
 * insecure origins), and if both fail say so and select the text instead of
 * pretending.
 */
export function CopyLink({ url, label }: { url: string; label?: string }) {
  const [state, setState] = React.useState<State>('idle');
  const inputRef = React.useRef<HTMLInputElement>(null);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  function flash(next: State) {
    setState(next);
    setTimeout(() => setState('idle'), 2400);
  }

  async function copy() {
    // 1. The modern API, where the context allows it.
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        flash('copied');
        return;
      }
    } catch {
      // fall through
    }

    // 2. execCommand still works on insecure origins, which is exactly the
    //    case the modern API refuses to handle.
    const input = inputRef.current;
    if (input) {
      input.removeAttribute('readonly');
      input.select();
      input.setSelectionRange(0, url.length);
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      input.setAttribute('readonly', 'true');
      if (ok) {
        flash('copied');
        return;
      }
      // 3. Nothing worked — leave it selected and say so.
      input.select();
    }
    flash('manual');
  }

  async function share() {
    try {
      await navigator.share({ url, title: 'A birthday card for you' });
      flash('shared');
    } catch {
      // Cancelled, or unsupported — no state change needed.
    }
  }

  const label2 =
    state === 'copied' ? 'Copied' : state === 'manual' ? 'Select & copy' : 'Copy';

  return (
    <div className="rounded-tile bg-surface p-4">
      {label && <p className="eyebrow mb-2">{label}</p>}

      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 truncate rounded-inner bg-white px-3 py-2 font-mono text-[12px] text-ink-2 ring-1 ring-hairline"
        />
        <button
          type="button"
          onClick={copy}
          className="shrink-0 rounded-pill bg-ink px-4 py-2 text-[13px] font-semibold text-white transition-transform duration-200 active:scale-95"
        >
          {label2}
        </button>
      </div>

      {canShare && (
        <button
          type="button"
          onClick={share}
          className="mt-2.5 w-full rounded-pill bg-white px-4 py-2.5 text-[13px] font-semibold text-ink ring-1 ring-hairline transition-transform duration-200 active:scale-[0.98]"
        >
          Share…
        </button>
      )}

      {/* The link itself, always tappable — the reliable path when copying
          is blocked by the browser. */}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="mt-2.5 block text-center text-[13px] font-semibold text-ink-2 underline underline-offset-4"
      >
        Open the card ↗
      </a>

      {state === 'manual' && (
        <p className="mt-2 text-[12px] leading-snug text-ink-2">
          Your browser blocked clipboard access. The link above is selected —
          long-press it and choose Copy.
        </p>
      )}
    </div>
  );
}
