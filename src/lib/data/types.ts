import type { BirthdayCard, Friend, GalleryItem } from '@/lib/types';

export interface AppProfile {
  display_name: string;
  avatar_url: string | null;
  email: string | null;
}

export type FriendInput = Omit<Friend, 'id' | 'owner_id' | 'created_at'>;
export type CardInput = Omit<BirthdayCard, 'id' | 'owner_id' | 'created_at'>;
export type GalleryInput = Omit<GalleryItem, 'id' | 'owner_id' | 'created_at'>;

/**
 * The one interface every page reads and writes through.
 *
 * Two implementations: `local` keeps everything in this browser and needs no
 * setup at all; `cloud` is Supabase. Pages never know which one they have —
 * they branch on `mode` only to explain why sharing is unavailable.
 */
export interface DataProvider {
  mode: 'local' | 'cloud';

  getProfile(): Promise<AppProfile>;
  updateProfile(patch: Partial<AppProfile>): Promise<AppProfile>;

  listFriends(): Promise<Friend[]>;
  createFriend(input: FriendInput): Promise<Friend>;
  updateFriend(id: string, patch: Partial<FriendInput>): Promise<Friend>;
  deleteFriend(id: string): Promise<void>;

  listCards(): Promise<BirthdayCard[]>;
  saveCard(input: CardInput): Promise<BirthdayCard>;

  getAnnualBudget(): Promise<number>;
  setAnnualBudget(value: number): Promise<void>;

  listGallery(): Promise<GalleryItem[]>;
  addGalleryItem(input: GalleryInput): Promise<GalleryItem>;
  removeGalleryItem(id: string): Promise<void>;
}
