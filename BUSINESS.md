# How GiftLoop makes money

The short version: **subscriptions are the business, affiliate is the bonus, teams are the upside.**
Anything that depends on selling user data is off the table — the product only works
if people are willing to type real, specific things about people they love into it.

---

## 1. Why this product can charge at all

Most "birthday reminder" apps fail commercially because remembering a date is
worth roughly zero dollars — a calendar already does it for free.

What people will actually pay for is the part immediately after remembering:
**the twenty minutes of panic about what to get.** GiftLoop's paid surface sits
exactly there — better gift ideas, unlimited cards, the illustrated card, the
gallery. The free tier deliberately gives away the reminder and keeps the
panic-removal metered.

The second reason it can charge: the payer and the beneficiary are different
people. You pay; your friend gets something nice. That is the same emotional
posture as buying a card in a shop, and people do not price-shop greeting cards.

---

## 2. Revenue line 1 — subscriptions (the main line)

| Plan | Price | Who it is for |
|---|---|---|
| **Free** | $0 | 10 friends, 3 AI cards/month. The reminder + a taste. |
| **Plus** | $4/mo or $36/yr | Unlimited friends and cards, AI-illustrated cards and gallery art, email reminders, no badge on shared cards. |
| **Studio** | $12/mo or $108/yr | Teams and clubs: shared roster, group cards everyone signs, own branding, CSV import, Slack reminders. |

Implemented in [`src/lib/plans.ts`](src/lib/plans.ts) and enforced in
[`src/lib/quota.ts`](src/lib/quota.ts).

**Why $4 and not $9.** The conversion event is one specific birthday. At $9 the
user compares the subscription to the gift; at $4 they compare it to the card
they would have bought at the store, and buy it without deliberating. Annual at
$36 (25% off) is the real target — birthday-driven products have brutal monthly
churn because usage is spiky, and an annual plan converts a spiky user into a
retained one.

**Why the free tier is 3 cards, not 1.** The first card is for a close friend
and proves nothing. The third is when someone realises they are now *the person
who does this*, which is the identity the paid plan sells.

### Unit economics per paying user (monthly, Plus)

| Line | Amount |
|---|---|
| Revenue | $4.00 |
| AI text (≈10 cards + 15 gift lookups, Gemini Flash class) | ≈ $0.02 |
| AI images (≈10 cards × 5 illustrations) | ≈ $0.20 – $0.60 |
| Supabase + Vercel at scale (per user) | ≈ $0.05 |
| **Gross margin** | **≈ 80–85%** |

Image generation is the only cost that scales badly, which is why it is a Plus
feature rather than a free one, and why illustrations are generated once and
stored rather than regenerated on each view.

---

## 3. Revenue line 2 — affiliate commission

Every gift suggestion carries a real buy-link
([`src/lib/commerce.ts`](src/lib/commerce.ts)). With an Amazon Associates tag set
in `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG`, purchases through those links pay a
commission of roughly 1–4% depending on category.

Realistic maths, deliberately unexcited: if 15% of card-senders buy through a
link at an average $45 gift and 3% commission, that is **≈ $0.20 per card sent.**
Real, not transformative. It pays the image-generation bill.

**Three rules that are structural, not promises:**

1. Suggestions are generated **before** any link is attached. The model never
   sees merchant or commission data, so the affiliate layer cannot bias what
   gets recommended. This is enforced by the code shape: `/api/ai/suggest`
   produces ideas, then `withLinks()` decorates them.
2. Links are **searches, not single products.** An AI-invented ASIN is a 404 in
   a birthday card; a search always resolves to real, in-stock inventory at the
   current price.
3. Affiliate use is **disclosed** on the pricing page, in the gift list, and in
   the site footer — which the FTC requires and which costs nothing in trust
   when the first two rules hold.

**Upgrade path:** once approved for the Amazon Product Advertising API, swap
`amazonSearch()` for a PA-API `SearchItems` call and set `exact: true`. The
`ProductLink` type already carries that flag, so the UI needs no changes.

---

## 4. Revenue line 3 — Studio / teams

Offices run birthdays badly and everyone knows it: a spreadsheet, a card passed
around, someone who always ends up buying the cake. Studio sells the group card
(one link, everyone signs) plus a shared roster.

This is the highest-value line per account and the least built — it is priced
and described on the site to test demand before engineering it. **Do not build
Studio until people try to pay for it.**

---

## 5. What is deliberately NOT the model

- **Selling or brokering data.** Never. This is the one thing that would destroy
  the product's core input.
- **Ads.** A birthday card with a banner ad is not a birthday card.
- **Per-card microtransactions.** Charging $1 at the exact moment someone is
  trying to be nice to a friend is the worst possible moment to ask for money.
- **Marking up the gifts themselves.** Becoming a retailer means inventory,
  returns and shipping — a completely different company.

---

## 6. The three numbers to watch

1. **Free → Plus conversion at card #3.** If this is under 4%, the paywall is in
   the wrong place, not priced wrong.
2. **Invite acceptance rate.** Invited friends who fill in their own details and
   Memoji are the growth loop — each one is a warm signup lead who has already
   seen the product work.
3. **Annual share of new subscriptions.** Below 40% and churn will eat the
   business regardless of how good conversion looks.

---

## 7. Turning payments on

Billing ships behind env vars and stays invisible until configured
([`src/lib/stripe.ts`](src/lib/stripe.ts)):

1. Create two recurring prices in Stripe (Plus, Studio).
2. Set `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PRICE_PLUS`,
   `NEXT_PUBLIC_STRIPE_PRICE_STUDIO`.
3. Add a webhook endpoint pointing at `/api/stripe/webhook` subscribed to
   `checkout.session.completed`, `customer.subscription.updated` and
   `customer.subscription.deleted`; put its signing secret in
   `STRIPE_WEBHOOK_SECRET`.

Until then the pricing page renders in preview mode and says checkout is off.
