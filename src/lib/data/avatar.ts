'use client';

import { blobToDataUrl, normalizeAvatar } from '@/lib/image';

/**
 * Captured Memoji are stored inline as data URLs, re-encoded at 256px first:
 * localStorage caps out around 5 MB and a full 512px avatar costs ~250 KB,
 * where 256px is closer to 60 KB. That leaves room for a real roster.
 */
export async function saveAvatar(png: Blob): Promise<string> {
  return blobToDataUrl(await normalizeAvatar(png, 256));
}
