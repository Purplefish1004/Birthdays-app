'use client';

import { localProvider } from './local';
import type { DataProvider } from './types';

export type { AppProfile, CardInput, DataProvider, FriendInput, GalleryInput } from './types';

/**
 * Storage lives entirely in this browser — no account, no server, nothing to
 * configure. `supabase/migrations/0001_init.sql` and the README describe the
 * Postgres schema if this ever needs to become multi-device.
 */
export function getProvider(): DataProvider {
  return localProvider;
}
