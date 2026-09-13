'use client';

import * as React from 'react';

/**
 * Renders children only after mount.
 *
 * For values that legitimately differ between the server and the browser —
 * anything derived from "now", which lands on a different calendar day when
 * the server runs in UTC and the reader is in New York. Rendering a fallback
 * during SSR keeps hydration honest instead of papering over the difference
 * with suppressHydrationWarning.
 */
export function ClientOnly({
  children,
  fallback = null,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return <>{mounted ? children : fallback}</>;
}
