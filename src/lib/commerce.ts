import type { GiftIdea, ProductLink } from './types';

/**
 * Turning a gift idea into somewhere you can actually buy it.
 *
 * A deliberate design decision: these are SEARCH urls, not deep links to one
 * product page. Language models invent plausible-looking Amazon ASINs, and an
 * invented ASIN is a 404 in a birthday card. A search URL built from the
 * model's query always resolves to real, in-stock, correctly-priced results.
 *
 * If you get approved for the Amazon Product Advertising API later, swap
 * `amazonSearch` for a PA-API ItemSearch and set `exact: true` — the shape of
 * ProductLink is already designed for that upgrade. See BUSINESS.md.
 */

const AMAZON_DOMAIN = process.env.NEXT_PUBLIC_AMAZON_DOMAIN ?? 'amazon.com';
const AMAZON_TAG = process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG ?? '';

function amazonSearch(query: string, maxPrice?: number | null): ProductLink {
  const params = new URLSearchParams({ k: query });
  // Amazon expresses the price ceiling in cents under `rh=p_36:...`.
  if (maxPrice && maxPrice > 0) params.set('rh', `p_36:-${Math.round(maxPrice * 100)}`);
  if (AMAZON_TAG) params.set('tag', AMAZON_TAG);

  return {
    merchant: 'Amazon',
    label: 'Buy on Amazon',
    url: `https://www.${AMAZON_DOMAIN}/s?${params.toString()}`,
    exact: false,
  };
}

function etsySearch(query: string, maxPrice?: number | null): ProductLink {
  const params = new URLSearchParams({ q: query });
  if (maxPrice && maxPrice > 0) params.set('max', String(Math.round(maxPrice)));

  return {
    merchant: 'Etsy',
    label: 'Find it handmade',
    url: `https://www.etsy.com/search?${params.toString()}`,
    exact: false,
  };
}

function googleShopping(query: string): ProductLink {
  return {
    merchant: 'Google Shopping',
    label: 'Compare prices',
    url: `https://www.google.com/search?tbm=shop&${new URLSearchParams({ q: query })}`,
    exact: false,
  };
}

/** Attach buy-links to one gift idea. */
export function withLinks(idea: GiftIdea, budget?: number | null): GiftIdea {
  const query = (idea.searchQuery || idea.name).trim();
  if (!query) return { ...idea, links: [] };

  const ceiling = idea.estimatedPrice ?? budget ?? null;

  return {
    ...idea,
    links: [amazonSearch(query, ceiling), etsySearch(query, ceiling), googleShopping(query)],
  };
}

export function withLinksAll(ideas: GiftIdea[], budget?: number | null): GiftIdea[] {
  return ideas.map((idea) => withLinks(idea, budget));
}
