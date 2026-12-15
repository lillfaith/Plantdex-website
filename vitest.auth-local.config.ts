import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

/**
 * LOCAL auth-email verification against `supabase start` and its Mailpit inbox. Deliberately separate from `vitest.e2e.config.ts`, whose guard refuses
 * everything except the TEST project: this one refuses everything except a loopback address (see the test file). Run with `npm run verify:auth-local`.
 */
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { environment: 'node', include: ['e2e-local/**/*.test.ts'], testTimeout: 90_000, hookTimeout: 60_000, fileParallelism: false },
});
