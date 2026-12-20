'use client';

import { useEffect } from 'react';

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    // In development chunk URLs are not hashed, so a cache-first worker serves
    // stale code after every edit. Only register it in production builds.
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // SW registration failed — ignore silently
      });
    }
  }, []);

  return null;
}
