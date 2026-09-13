'use client';

import * as React from 'react';
import { normalizeAvatar, srcToBlob } from '@/lib/image';
import { cn } from '@/lib/utils';

/**
 * Memoji capture.
 *
 * Apple exposes no Memoji API and the artwork is proprietary, so the only
 * honest way to put a real Memoji on the page is to let iOS hand us one.
 * There are three routes in, and we listen on all of them so the component
 * degrades instead of dead-ending:
 *
 *   1. iOS keyboard (the one the user actually wants): tapping a Memoji
 *      sticker on the emoji keyboard while a contenteditable is focused makes
 *      iOS insert an <img> into that element. A MutationObserver catches it.
 *      No screenshotting, no exporting, no file picker — one tap.
 *   2. Paste: long-press a Memoji anywhere on iOS → Copy → paste in here.
 *   3. File picker / drag-and-drop: the desktop and Android fallback.
 *
 * Route 1 cannot be verified outside a physical iPhone, which is exactly why
 * routes 2 and 3 exist.
 */
export function MemojiCapture({
  onCapture,
  busy,
  className,
}: {
  onCapture: (png: Blob) => void | Promise<void>;
  busy?: boolean;
  className?: string;
}) {
  const padRef = React.useRef<HTMLDivElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [working, setWorking] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);

  const ingest = React.useCallback(
    async (source: Blob | string) => {
      setError(null);
      setWorking(true);
      try {
        const png = await normalizeAvatar(source);
        await onCapture(png);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'That image could not be read.');
      } finally {
        setWorking(false);
        if (padRef.current) padRef.current.innerHTML = '';
      }
    },
    [onCapture],
  );

  // ---- Route 1: the iOS emoji keyboard drops an <img> into the pad ---------
  React.useEffect(() => {
    const pad = padRef.current;
    if (!pad) return;

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of Array.from(record.addedNodes)) {
          const img =
            node instanceof HTMLImageElement
              ? node
              : node instanceof HTMLElement
                ? node.querySelector('img')
                : null;

          if (img?.src) {
            const src = img.src;
            // Clear synchronously so the sticker never visibly lingers.
            pad.innerHTML = '';
            void srcToBlob(src).then(ingest).catch(() => setError('Could not read that Memoji.'));
            return;
          }
        }
      }
    });

    observer.observe(pad, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [ingest]);

  // ---- Route 2: paste ------------------------------------------------------
  const onPaste = (e: React.ClipboardEvent) => {
    const file = Array.from(e.clipboardData.items).find((i) => i.type.startsWith('image/'))?.getAsFile();
    if (file) {
      e.preventDefault();
      void ingest(file);
    }
  };

  // ---- Route 3: drop / file picker ----------------------------------------
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith('image/'));
    if (file) void ingest(file);
  };

  const disabled = busy || working;

  return (
    <div className={cn('space-y-3', className)}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'relative overflow-hidden rounded-3xl border-2 border-dashed p-6 text-center',
          'transition-all duration-300 ease-silk',
          dragging ? 'border-forest bg-forest-wash' : 'border-ink/15 bg-white/60',
          disabled && 'opacity-60',
        )}
      >
        {/* The capture surface. iOS needs a real focusable contenteditable for
            the keyboard's sticker insertion to have somewhere to land. */}
        <div
          ref={padRef}
          contentEditable={!disabled}
          suppressContentEditableWarning
          role="textbox"
          tabIndex={0}
          aria-label="Tap here, then tap your Memoji on the emoji keyboard"
          onPaste={onPaste}
          // Keep it a sticker drop zone, not a text field: strip typed text.
          onInput={(e) => {
            const el = e.currentTarget;
            if (el.textContent?.trim()) el.textContent = '';
          }}
          className="mx-auto min-h-24 w-full max-w-xs cursor-text rounded-2xl bg-paper-deep/70 p-4 text-4xl leading-tight outline-none ring-1 ring-inset ring-ink/10 focus:ring-2 focus:ring-forest/45"
        />

        <p className="mt-4 text-[0.8rem] leading-relaxed text-ink-mute">
          <span className="font-semibold text-ink-soft">On iPhone:</span> tap the box, switch to the
          emoji keyboard, then tap your Memoji sticker. It uploads itself.
        </p>
        <p className="mt-1 text-[0.75rem] text-ink-mute/80">
          Anywhere else: paste an image, drop one here, or
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={disabled}
            className="ml-1 underline underline-offset-2 hover:text-forest"
          >
            choose a file
          </button>
          .
        </p>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void ingest(file);
            e.target.value = '';
          }}
        />

        {/* Plain conditional render — an animated overlay that fails to exit
            would sit invisibly on top and eat every tap. */}
        {working && (
          <div className="absolute inset-0 grid place-items-center rounded-tile bg-[rgb(var(--page))]/85">
            <span className="text-sm font-semibold text-ink-2">Lifting your Memoji…</span>
          </div>
        )}
      </div>

      {error && <p className="text-[0.8rem] text-danger">{error}</p>}
    </div>
  );
}
