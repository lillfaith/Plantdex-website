'use client';

import { useEffect } from 'react';
import { authLinkToPath } from '@/lib/auth-deep-link';

/**
 * Receives `plantdex://auth/...` links (see `auth-deep-link.ts`) and opens the matching page inside the app. Renders nothing. The `if` reads the build flags
 * as literals so a build without them drops the bridge import (and with it every Capacitor string) from the static export, like the other native bridges.
 */
export function AuthLinkHandler() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_NATIVE_WRAPPER !== 'on' || process.env.NEXT_PUBLIC_EMAIL_LINK_SCHEME !== 'on') return;
    let remove: (() => void) | null = null;
    let cancelled = false;
    void import('@/lib/native-wrapper/native-auth-link')
      .then(({ listenForAuthLinks }) =>
        listenForAuthLinks((url) => {
          const path = authLinkToPath(url);
          // A full navigation, so supabase-js starts afresh and reads the token in the fragment.
          if (path) window.location.assign(path);
        }),
      )
      .then((off) => {
        if (cancelled) off();
        else remove = off;
      })
      .catch(() => {
        /* no plugin or no native shell: the link simply does nothing and the player signs in with the password */
      });
    return () => {
      cancelled = true;
      remove?.();
    };
  }, []);
  return null;
}
