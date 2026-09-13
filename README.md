# GiftLoop

Keep every birthday in one place, find a gift worth giving, and send a card
people actually keep.

One page. No accounts, no database, no setup — open it and use it.

Next.js 16 · Tailwind · Gemini (optional)

---

## ⚠️ Revoke the old API key first

The original version hardcoded a Gemini key in client-side JavaScript and it is
still in this repository's git history (commit `fa4d742`) on a public GitHub
remote. **Assume it is compromised.**

1. Revoke it at <https://aistudio.google.com/apikey>
2. Create a new one
3. Put it in `.env.local` as `GEMINI_API_KEY`

Deleting the file does not remove it from history. Revoking is the only fix.

---

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. That is the app — there is no landing page, no
login, and nothing to configure.

Gift ideas and card writing call Gemini. Add one line to `.env.local`:

```
GEMINI_API_KEY=...
```

Get one at <https://aistudio.google.com/apikey> — it starts with `AIzaSy`. A key
beginning `AQ.` is an ephemeral token, not an API key, and will 401. Restart the
dev server afterwards; Next.js only reads `.env.local` at startup.

Without a key everything still works: suggestions and cards are composed
locally from the fun facts instead, and the screen says so.

```bash
npm run check:models   # which model IDs your key can actually reach
```

## Installing it as an app

It is a PWA, so it installs to a home screen and runs without browser chrome.

- **iPhone / iPad** — open it in Safari, tap Share, then **Add to Home Screen**.
  (Safari is the only browser on iOS that can install a PWA.)
- **Android** — Chrome shows an "Install app" prompt, or use the ⋮ menu.
- **Desktop** — Chrome and Edge show an install icon in the address bar.

Installed, it runs full-bleed under the status bar, keeps its own icon, and
works offline: all the data already lives in `localStorage`, and `public/sw.js`
caches the shell. The service worker is registered in production builds only —
it fights the dev server's hot reload otherwise.

Layout follows the device: a bottom tab bar under `lg`, the top nav above it.
Both drive the same six tabs.

Note this installs the *web* app. A real App Store build would need Capacitor or
React Native plus Xcode and an Apple Developer account — that wrapper would
reuse this code as-is, so nothing here is wasted if you go that way later.

## What it does

| | |
|---|---|
| **Add** | Name, relationship, MBTI, fun facts, birthday, budget, phone, email, up to 4 photos, and their Memoji. Saving fetches gift ideas straight away. |
| **Friends** | Every friend as a tile: their Memoji large in the middle, objects drawn from their own fun facts orbiting it. Open one to get gifts, make a card, edit or remove. |
| **Upcoming** | Everyone sorted by how soon their birthday is. |
| **Gallery** | Gifts you were given, as tiles that turn over. |
| **Budget** | Yearly budget against what is allocated across friends. |
| **Plans** | Pricing and how the business works — see [BUSINESS.md](BUSINESS.md). |

### Shareable cards, with no server

Make a card, write a note, and press **Create share link**. The card is
deflated and base64url-encoded into the URL fragment, so the link carries the
card itself — it opens on any device with nothing hosted anywhere. A typical
link is around 500 characters.

The fragment (`#…`) is never sent to a server, so the card never lands in an
access log.

Opening the link shows the card, the note, and — a beat later, once the tab is
actually visible — the gift. "Keep this in my gallery" saves it into the
reader's own gallery.

**The one thing this cannot do** is a guestbook several people sign, because
that needs shared writable storage. The sender's note travels in the link
instead.

### The Memoji capture

Apple exposes no Memoji API and the artwork is proprietary, so the only honest
route is to let iOS hand us one.
[`MemojiCapture`](src/components/memoji/MemojiCapture.tsx) listens on three:

1. **iOS emoji keyboard** — tap the box, switch to the emoji keyboard, tap a
   Memoji sticker. iOS inserts it as an `<img>` and a `MutationObserver` picks
   it up. One tap, no export, no file picker.
2. **Paste** — long-press a Memoji on iOS → Copy → paste here.
3. **File picker / drag-and-drop** — desktop and Android.

Route 1 cannot be verified outside a physical iPhone, which is why 2 and 3
exist. Whatever arrives is trimmed of transparent padding, squared, and stored.

### Why gift links are searches

Language models invent plausible-looking Amazon ASINs, and an invented ASIN is a
404 inside a birthday card. Search URLs built from the model's own query always
resolve to real, in-stock, correctly-priced results. See
[`src/lib/commerce.ts`](src/lib/commerce.ts) and BUSINESS.md §3 for the upgrade
path to the Product Advertising API.

---

## Where the data lives

`localStorage`, in whichever browser you used. No account, nothing to set up,
and nothing leaves the machine except the AI calls.

The trade-offs that come with that: it does not sync between devices, clearing
site data erases it, and images are kept small (Memoji at 256px, photos at
320px) to stay inside the ~5 MB budget.

`supabase/migrations/0001_init.sql` holds a full Postgres schema — tables, row
level security and storage buckets — if this ever needs accounts, multi-device
sync and a multi-person guestbook. Nothing in the app depends on it today.

---

## Layout

```
src/
  app/
    page.tsx        the entire app — tabs, no routing
    c/page.tsx      a shared card, decoded from the URL fragment
    api/ai/suggest  gift ideas → real buy-links
    api/ai/card     card text, colours, decorations
  components/
    Header, FriendTile, FriendForm, FriendDetail,
    CardView, GalleryTile, GiftList, memoji/, ui/
  lib/
    share.ts        URL codec — what makes links work with no server
    fallback-card.ts  a card composed locally when the model is unavailable
    data/           localStorage store behind one interface
    commerce.ts  gemini.ts  fun-facts.ts  plans.ts  utils.ts
```

## Design — three themes, one app

The control in the header cycles through them. All three render **the same
components with the same data and the same layout** — only the tokens under
`<html data-theme>` change, so no component knows which theme it is in.

| | **Chill** (default) | **Purple** | **Editorial** |
|---|---|---|---|
| Page | white | saturated purple | white |
| Tiles | violet / blue / fuchsia | blue family | marigold / cobalt / emerald |
| Type | Nunito, extrabold, oversized | same | Lora serif, measured |
| Radius | 34px | 34px | 18px |

How it works:

- `globals.css` holds the default tokens on `:root` and overrides under
  `[data-theme='purple']` and `[data-theme='editorial']`.
- The default theme lives on plain `:root` on purpose: it then needs **no
  blocking script** to avoid a flash. An earlier version used an inline
  `<script>` for that, and a raw script inside the React tree is a hydration
  error — which aborted hydration and left every button on the page dead.
- `tailwind.config.ts` resolves every colour, radius and tracking token to a
  variable. Colours are `R G B` triplets so opacity modifiers still work.
- Palette tokens are `hue-1`…`hue-6`, not colour names. A token called
  `marigold` that renders blue in another theme is a maintenance trap.

Every colour in every palette, and both ends of every card gradient, clears
WCAG AA against the text colour `readableOn()` picks for it. The purple theme's
muted text had to be lightened to `#C3B8EE` to clear it on a saturated ground,
and one tile blue was swapped out for being too close to the page colour.

### No exit animations

`Modal` unmounts hard and animates only on entry, via CSS.

This is not a style preference. An earlier version animated out through Framer
Motion's `AnimatePresence`, and when that exit animation failed to complete the
overlay stayed mounted at `opacity: 0` — an invisible full-screen sheet that
swallowed every tap on the page beneath it. Opening one modal once left the
entire app dead to touch. A hard unmount cannot get stuck; a missing 200ms fade
is not worth that failure mode. The same reasoning removed the animated overlay
inside `MemojiCapture`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check:models` | List the Gemini models your key can reach |

## Copying the share link

`CopyLink` tries `navigator.clipboard`, falls back to `document.execCommand`,
and if both fail says so and selects the text.

This matters more than it sounds: `navigator.clipboard` only exists in a secure
context, so over plain http on a LAN address it throws. An earlier version
caught that and reported "Copied" anyway — people pasted whatever was already
on their clipboard and landed on the wrong page entirely. The card link itself
was always correct; only the copy was lying. The panel also shows the link as a
plain tappable anchor, which is the one path no browser can block.
