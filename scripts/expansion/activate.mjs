#!/usr/bin/env node
// Writes src/data/active-expansion.json from a REVIEWED list of card ids (one per line in the file
// named by --list), copying those cards' data out of src/data/herbs-expansion.json. The list is
// owner-signed after qualified review; it is EMPTY for every public build today.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const i = process.argv.indexOf('--list');
const ids = i > 0 ? readFileSync(process.argv[i + 1], 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : [];
const draft = JSON.parse(readFileSync(join(root, 'src/data/herbs-expansion.json'), 'utf8')).herbs;
const known = new Set(draft.map((h) => h.id));
for (const id of ids) if (!known.has(id)) throw new Error(`unknown expansion card id: ${id}`);
const out = {
  $comment: JSON.parse(readFileSync(join(root, 'src/data/active-expansion.json'), 'utf8')).$comment,
  ids,
  herbs: draft.filter((h) => ids.includes(h.id)),
};
writeFileSync(join(root, 'src/data/active-expansion.json'), JSON.stringify(out, null, 2) + '\n');
console.log(`Activated ${ids.length} expansion cards.`);
