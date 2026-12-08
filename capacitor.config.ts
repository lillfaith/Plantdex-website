import type { CapacitorConfig } from '@capacitor/cli';

/**
 * iOS wrapper spike (TEST ONLY). Wraps the existing static export; it changes nothing about the web app.
 *
 * - `appId` is owner-approved if available (Apple activation pending); it becomes the bundle identifier registered with the
 *   Apple Developer Program and cannot be changed after the first App Store submission.
 * - No `server.url`: the app ships its own bundled `out/`, never a remote page (guideline 4.2, and no
 *   remote-code surface). No live-reload URL is committed.
 * - Backend selection is by build-time env only (NEXT_PUBLIC_SUPABASE_*), set by the Mac build runbook
 *   to the TEST project. Nothing here names a project, a key or a secret.
 */
const config: CapacitorConfig = {
  appId: 'online.plantdex.app', // owner-approved if available; Apple activation pending
  appName: 'Plantdex',
  webDir: 'out',
  backgroundColor: '#170d2b',
  ios: {
    contentInset: 'never', // the web layout owns safe areas through env(safe-area-inset-*)
    backgroundColor: '#170d2b', // plum-950: no white flash before the web view paints
  },
  plugins: {
    // No push, no location, no splash plugin: nothing is requested that the product does not use.
  },
};

export default config;
