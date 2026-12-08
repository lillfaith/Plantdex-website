#!/usr/bin/env node
// Copies the DRAFT expansion card art (expansion-assets/cards) into public/cards for a PRIVATE
// test build only (NEXT_PUBLIC_EXPANSION=test). Never run it for a public build, and never commit
// its output: src/lib/expansion-gate.test.ts fails if a draft image is found under public/.
// `--clean` removes what it staged.
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const from = join(root, 'expansion-assets', 'cards');
const to = join(root, 'public', 'cards');
const clean = process.argv.includes('--clean');
for (const sub of ['', 'thumb', 'back', 'chip', 'sprite']) {
  const dir = join(from, sub);
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.webp'))) {
    const dest = join(to, sub, f);
    if (clean) rmSync(dest, { force: true });
    else cpSync(join(dir, f), dest);
  }
}
console.log(clean ? 'Removed staged draft art from public/cards.' : 'Staged draft art into public/cards (do not commit).');
