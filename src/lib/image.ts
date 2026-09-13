/** Browser-side image normalisation for captured Memoji / uploaded avatars. */

export async function srcToBlob(src: string): Promise<Blob> {
  // Covers blob:, data: and https: — iOS hands us blob: for keyboard stickers.
  const res = await fetch(src);
  if (!res.ok) throw new Error(`Could not read image (${res.status})`);
  return res.blob();
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to decode'));
    img.src = src;
  });
}

/**
 * Memoji stickers arrive with a lot of transparent padding around the head.
 * Trimming it and re-squaring means the face fills the avatar circle instead of
 * floating as a small blob in the middle of it.
 */
function trimTransparent(canvas: HTMLCanvasElement): { x: number; y: number; w: number; h: number } {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const { width, height } = canvas;
  const { data } = ctx.getImageData(0, 0, width, height);

  let top = height, left = width, right = 0, bottom = 0;
  const ALPHA_FLOOR = 12; // ignore near-invisible antialiasing fringe

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > ALPHA_FLOOR) {
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        if (x < left) left = x;
        if (x > right) right = x;
      }
    }
  }

  // Fully opaque or fully blank image: keep it as-is.
  if (right < left || bottom < top) return { x: 0, y: 0, w: width, h: height };
  return { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}

/**
 * Normalises any captured image into a square transparent PNG at `size`,
 * centred with a little breathing room. Returns a PNG blob ready to upload.
 */
export async function normalizeAvatar(source: Blob | string, size = 512): Promise<Blob> {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source);
  try {
    const img = await loadImage(url);

    const work = document.createElement('canvas');
    work.width = img.naturalWidth;
    work.height = img.naturalHeight;
    work.getContext('2d')!.drawImage(img, 0, 0);

    const box = trimTransparent(work);

    const out = document.createElement('canvas');
    out.width = out.height = size;
    const ctx = out.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';

    // Fit the trimmed content into 88% of the square, centred.
    const pad = size * 0.06;
    const inner = size - pad * 2;
    const scale = Math.min(inner / box.w, inner / box.h);
    const w = box.w * scale;
    const h = box.h * scale;

    ctx.drawImage(work, box.x, box.y, box.w, box.h, (size - w) / 2, (size - h) / 2, w, h);

    return await new Promise<Blob>((resolve, reject) =>
      out.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas export failed'))), 'image/png'),
    );
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url);
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
