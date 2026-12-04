export type PlanId = 'free' | 'plus' | 'studio';

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  priceMonthly: number;
  priceYearly: number;
  /** null = unlimited */
  cardsPerMonth: number | null;
  friendLimit: number | null;
  aiArt: boolean;
  features: string[];
  cta: string;
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: 'free',
    name: 'Free',
    tagline: 'Enough to make one person cry happy tears.',
    priceMonthly: 0,
    priceYearly: 0,
    cardsPerMonth: 3,
    friendLimit: 10,
    aiArt: false,
    features: [
      'Up to 10 friends',
      '3 AI birthday cards a month',
      'Gift ideas with real buy-links',
      'Shareable card links + guestbook',
      'Your gift gallery',
    ],
    cta: 'Start free',
  },
  plus: {
    id: 'plus',
    name: 'Plus',
    tagline: 'For the person who is always the one who remembers.',
    priceMonthly: 4,
    priceYearly: 36,
    cardsPerMonth: null,
    friendLimit: null,
    aiArt: true,
    features: [
      'Unlimited friends and cards',
      'AI-illustrated cards and gallery art',
      'Fun-fact decorations around every card',
      'Birthday reminders by email',
      'Download cards as high-res images',
      'No HBDgifter badge on shared cards',
    ],
    cta: 'Go Plus',
  },
  studio: {
    id: 'studio',
    name: 'Studio',
    tagline: 'Teams, clubs, and anyone celebrating at volume.',
    priceMonthly: 12,
    priceYearly: 108,
    cardsPerMonth: null,
    friendLimit: null,
    aiArt: true,
    features: [
      'Everything in Plus',
      'Shared team roster and calendar',
      'Group cards — everyone signs one link',
      'Your logo and colors on shared cards',
      'CSV import and Slack reminders',
      'Priority generation queue',
    ],
    cta: 'Talk to us',
  },
};

export const PLAN_ORDER: PlanId[] = ['free', 'plus', 'studio'];
