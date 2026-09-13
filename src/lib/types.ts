export type FriendCategory = 'Friend' | 'Close Friend' | 'Family' | 'Colleague' | 'Partner';

export const FRIEND_CATEGORIES: FriendCategory[] = [
  'Friend',
  'Close Friend',
  'Family',
  'Colleague',
  'Partner',
];

export interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  avatar_kind: 'memoji' | 'upload' | null;
  plan: 'free' | 'plus' | 'studio';
  cards_generated_this_month: number;
  created_at: string;
}

export interface Friend {
  id: string;
  owner_id: string;
  name: string;
  category: FriendCategory;
  mbti: string | null;
  fun_facts: string | null;
  birthday: string; // YYYY-MM-DD
  budget: number | null;
  phone: string | null;
  email: string | null;
  avatar_url: string | null;
  /** Up to four photos, as in the original app. Stored as data URLs. */
  photos: string[];
  linked_user_id: string | null;
  created_at: string;
}

/** One AI gift suggestion, enriched with a real place to buy it. */
export interface GiftIdea {
  name: string;
  reason: string;
  searchQuery: string;
  estimatedPrice: number | null;
  links?: ProductLink[];
}

export interface ProductLink {
  merchant: string;
  label: string;
  url: string;
  /** True only when the URL points at a specific product, not a search results page. */
  exact: boolean;
}

export interface CelebrationIdea {
  name: string;
  reason: string;
}

/** A decorative 3D-soft object that floats around the friend card, drawn from a fun fact. */
export interface Decoration {
  /** The fun fact this object came from, e.g. "collects vinyl". */
  source: string;
  /** Short noun the illustration depicts, e.g. "vinyl record". */
  subject: string;
  /** Stand-in used whenever there is no generated illustration. */
  emoji?: string | null;
  image_url: string | null;
  /** Percentage offsets within the card frame. */
  x: number;
  y: number;
  scale: number;
  rotate: number;
}

export interface BirthdayCard {
  id: string;
  owner_id: string;
  friend_id: string | null;
  slug: string;
  recipient_name: string;
  message: string;
  color_start: string;
  color_end: string;
  emoji: string;
  /** The friend's memoji/avatar, snapshotted at generation time. */
  avatar_url: string | null;
  /** AI-generated hero illustration behind the card. */
  hero_image_url: string | null;
  decorations: Decoration[];
  gift: GiftIdea | null;
  /** Seconds after opening before the gift reveal pops. */
  gift_delay_seconds: number;
  created_at: string;
}

/** A "say anything" note left on a shared card. */
export interface CardNote {
  id: string;
  card_id: string;
  author_name: string;
  author_user_id: string | null;
  body: string;
  created_at: string;
}

/** A saved gift in the recipient's gallery. Front = gift, back = AI soft-style art. */
export interface GalleryItem {
  id: string;
  owner_id: string;
  card_id: string | null;
  from_name: string;
  gift_title: string;
  gift_note: string | null;
  gift_url: string | null;
  received_on: string;
  back_image_url: string | null;
  back_prompt: string | null;
  created_at: string;
}

export interface Invite {
  id: string;
  owner_id: string;
  friend_id: string | null;
  token: string;
  status: 'pending' | 'accepted' | 'revoked';
  created_at: string;
  expires_at: string;
}
