import type { Metadata, Viewport } from 'next';
import { Lora, Nunito } from 'next/font/google';

import { ServiceWorker } from '@/components/ServiceWorker';

import './globals.css';

// Editorial theme: a bracketed serif with real thick/thin contrast that still
// holds up at 13px form labels.
const serif = Lora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
});

// Chill theme: rounded terminals, soft and friendly rather than editorial.
const round = Nunito({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-round',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'HBDgifter — never show up empty-handed',
  description:
    'Keep every birthday in one place, find a gift worth giving, and send a card people actually keep.',
  applicationName: 'HBDgifter',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'HBDgifter',
    // Lets the page paint under the status bar so the app is truly full-bleed.
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#101114',
  // viewport-fit=cover is what makes env(safe-area-inset-*) report real values.
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
  // Stops iOS zooming the whole app when a form field is focused.
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${round.variable}`} suppressHydrationWarning>
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
