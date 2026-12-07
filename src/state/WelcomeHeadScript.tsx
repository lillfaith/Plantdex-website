'use client';

import { welcomeHeadScript } from '@/lib/first-run';

/**
 * First-frame bridge. A client module wrapper because `first-run.ts` carries React hooks and a
 * server component (`layout.tsx`) may not import it directly. Reads localStorage only, writes
 * nothing, never decides to show the welcome.
 */
export function WelcomeHeadScript() {
  return (
    <script
      dangerouslySetInnerHTML={{ __html: welcomeHeadScript(process.env.NEXT_PUBLIC_BASE_PATH ?? '') }}
    />
  );
}
