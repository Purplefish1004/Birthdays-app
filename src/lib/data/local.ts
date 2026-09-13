'use client';

import type { BirthdayCard, Friend, GalleryItem } from '@/lib/types';
import type { AppProfile, CardInput, DataProvider, FriendInput, GalleryInput } from './types';

/**
 * Zero-setup storage: everything lives in this browser.
 *
 * Deliberately synchronous underneath but async at the surface, so swapping in
 * the Supabase provider is a one-line change rather than a rewrite of every
 * caller.
 *
 * Images are never stored here — localStorage caps out around 5 MB and a
 * handful of generated illustrations would blow through it. That is why AI
 * artwork is a cloud-mode feature; local cards use emoji decorations, which the
 * card renderer already falls back to.
 */

const KEYS = {
  profile: 'giftloop:profile',
  friends: 'giftloop:friends',
  cards: 'giftloop:cards',
  gallery: 'giftloop:gallery',
  budget: 'giftloop:annual-budget',
} as const;

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    // Corrupt JSON or blocked storage — start clean rather than crash the page.
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    // Quota exceeded is the realistic failure. Surface it: silently losing a
    // friend someone just typed in is worse than an error.
    throw new Error(
      err instanceof Error && err.name === 'QuotaExceededError'
        ? 'Your browser storage is full. Remove a few saved items and try again.'
        : 'Could not save to this browser.',
    );
  }
}

const newId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const DEFAULT_PROFILE: AppProfile = {
  display_name: 'You',
  avatar_url: null,
  email: null,
};

export const localProvider: DataProvider = {
  mode: 'local',

  async getProfile() {
    return { ...DEFAULT_PROFILE, ...read<Partial<AppProfile>>(KEYS.profile, {}) };
  },

  async updateProfile(patch) {
    const next = { ...(await this.getProfile()), ...patch };
    write(KEYS.profile, next);
    return next;
  },

  async listFriends() {
    return read<Friend[]>(KEYS.friends, []);
  },

  async createFriend(input: FriendInput) {
    const friends = await this.listFriends();
    const friend: Friend = {
      ...input,
      id: newId(),
      owner_id: 'local',
      created_at: new Date().toISOString(),
    };
    write(KEYS.friends, [friend, ...friends]);
    return friend;
  },

  async updateFriend(id, patch) {
    const friends = await this.listFriends();
    const index = friends.findIndex((f) => f.id === id);
    if (index === -1) throw new Error('That friend no longer exists.');

    const updated = { ...friends[index], ...patch };
    friends[index] = updated;
    write(KEYS.friends, friends);
    return updated;
  },

  async deleteFriend(id) {
    write(KEYS.friends, (await this.listFriends()).filter((f) => f.id !== id));
    // Cards belonging to a removed friend would otherwise linger forever.
    write(KEYS.cards, (await this.listCards()).filter((c) => c.friend_id !== id));
  },

  async listCards() {
    return read<BirthdayCard[]>(KEYS.cards, []);
  },

  async saveCard(input: CardInput) {
    const cards = await this.listCards();
    const card: BirthdayCard = {
      ...input,
      id: newId(),
      owner_id: 'local',
      created_at: new Date().toISOString(),
    };
    write(KEYS.cards, [card, ...cards]);
    return card;
  },

  async getAnnualBudget() {
    return read<number>(KEYS.budget, 0);
  },

  async setAnnualBudget(value: number) {
    write(KEYS.budget, value);
  },

  async listGallery() {
    return read<GalleryItem[]>(KEYS.gallery, []);
  },

  async addGalleryItem(input: GalleryInput) {
    const items = await this.listGallery();

    // Saving the same card twice updates the tile instead of duplicating it.
    const existing = input.card_id ? items.find((i) => i.card_id === input.card_id) : undefined;
    if (existing) {
      const merged = { ...existing, ...input };
      write(KEYS.gallery, items.map((i) => (i.id === existing.id ? merged : i)));
      return merged;
    }

    const item: GalleryItem = {
      ...input,
      id: newId(),
      owner_id: 'local',
      created_at: new Date().toISOString(),
    };
    write(KEYS.gallery, [item, ...items]);
    return item;
  },

  async removeGalleryItem(id) {
    write(KEYS.gallery, (await this.listGallery()).filter((i) => i.id !== id));
  },
};
