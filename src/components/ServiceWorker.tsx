'use client';

import * as React from 'react';

/**
 * Registers the offline shell, which is also what makes the app installable —
 * browsers require a service worker before they offer "Install".
 *
 * Registers immediately when the document has already finished loading. React
 * effects frequently run after the window 'load' event has fired, so waiting on
 * that listener alone means it silently never registers.
 */
export function ServiceWorker() {
  React.useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    // Registering during development fights the dev server's hot reload.
    if (process.env.NODE_ENV !== 'production') return;

    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('[sw] registration failed:', err);
      });
    };

    if (document.readyState === 'complete') {
      register();
      return;
    }

    window.addEventListener('load', register, { once: true });
    return () => window.removeEventListener('load', register);
  }, []);

  return null;
}
