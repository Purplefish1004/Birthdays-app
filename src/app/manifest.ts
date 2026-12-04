import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'HBDgifter',
    short_name: 'HBDgifter',
    description: 'Never show up empty-handed.',
    start_url: '/',
    scope: '/',
    // Standalone is what drops the browser chrome once it is on the home screen.
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#101114',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      // Android crops icons to its own shape; this one has the safe-zone padding.
      { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
