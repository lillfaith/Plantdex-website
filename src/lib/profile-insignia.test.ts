import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from './achievements';

describe('insignia assets', () => {
  it.each(ACHIEVEMENTS.map((a) => a.id))('%s has earned and locked art', (id) => {
    for (const name of [`${id}.png`, `${id}-locked.png`]) {
      expect(existsSync(join(process.cwd(), 'public', 'insignia', name))).toBe(true);
    }
  });
});
