// Reads {user: HerbdexState-ish} JSON on stdin, prints {user: {xp, level}} using the SHARED reducer (src/lib/progression.ts).
// The same module herbdex-action imports (copied to supabase/functions/_shared by sync:edge-shared). Local only.
import { progressFromState } from '../../src/lib/progression';
import { emptyState } from '../../src/lib/herbdex-state';
import { readFileSync } from 'node:fs';

type Rows = Record<string, Record<string, Record<string, string>>>;
const input = JSON.parse(readFileSync(0, 'utf8')) as Rows;
const out: Record<string, { xp: number; level: number; discoveries: number }> = {};
for (const [user, s] of Object.entries(input)) {
  const state = { ...emptyState(), discoveries: s.discoveries ?? {}, learned: s.learned ?? {}, mastered: s.mastered ?? {},
    research: s.research ?? {}, achievements: s.achievements ?? {} };
  const p = progressFromState(state);
  out[user] = { xp: p.xp, level: p.level, discoveries: Object.keys(state.discoveries).length };
}
process.stdout.write(JSON.stringify(out));
