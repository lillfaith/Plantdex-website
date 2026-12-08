#!/usr/bin/env node
// Copies the pure, browser-free modules that govern mastery and research completion into
// `supabase/functions/_shared/herbdex/`, so the edge function runs the *exact* logic that
// governs local play rather than a hand-maintained second copy. Run this before
// `supabase functions deploy` — see CLAUDE.md's "V0.3 accounts" section.
//
// Two rewrites are applied on the way across, because Deno resolves modules differently
// from the Next.js bundler the app is built with:
//
//  1. RELATIVE IMPORTS GET AN EXPLICIT `.ts`. `src/lib` is compiled with
//     `moduleResolution: bundler`, which lets a module say `from './deck'`. Deno has no
//     such extension guessing and fails the whole bundle with `Module not found ".../deck"`
//     — which is exactly how this broke once: the copy was byte-for-byte, so all 20
//     relative specifiers across these modules arrived extensionless and
//     `supabase functions deploy` died on the first one it reached. The app's own sources
//     must stay extensionless (tsconfig does not set `allowImportingTsExtensions`), so the
//     rewrite belongs here, in the generated copy, and never in `src/lib`.
//  2. `deck.ts`'s JSON import is repointed: the app resolves `@/data/herbs.json` via a
//     bundler path alias Deno doesn't have, so the copy imports the sibling `herbs.json`
//     this script places alongside it, with the `with { type: 'json' }` attribute Deno
//     requires.
//
// Nothing else is altered — no logic is rewritten, dropped or duplicated here.
// `edge-shared.test.ts` pins both rewrites and fails if a generated file drifts from the
// source it mirrors, so a missed re-run surfaces in `npm test` rather than in a failed deploy.

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const PURE_MODULES = [
  'types.ts',
  'herbdex-state.ts',
  // The expansion gate. `deck.ts` imports it, so it travels; the mode comes from the function's
  // PLANTDEX_EXPANSION secret (unset = off). TEST-only 'test'/'active' needs a redeploy with that secret.
  'expansion.ts',
  'deck.ts',
  'habitat.ts',
  'achievements.ts',
  'progression.ts',
  'mastery.ts',
  // Future-dated sightings never count toward mastery or research; the server applies it to its own rows.
  'sighting-dates.ts',
  'rng.ts',
  'research.ts',
  // Boss Form pilot. `challenge-submit` rebuilds and scores a submission with exactly the
  // code vitest tests; the question bank travels with it because the server must hold the
  // answer key to score against. Draft items are unservable until reviewed.
  'boss-form.ts',
  'challenge-bank.ts',
  'mastery-challenges.ts',
  // Added with the Field Cards. `applyDiscovery` resolves an id against the CATALOGUE — a
  // Field Card is a species Plantdex knows, and finding one outdoors is a real discovery —
  // while the AWARD still resolves through the printed deck, so an unlock pays nothing.
  // Both halves have to be the same code on both sides, so both modules travel.
  'field-cards.ts',
  'catalogue.ts',
  // Travels with `plant-match.ts`, which imports it. `seed-packet` applies `isShelfEligible`
  // server-side, and that is defined as "no confirmable match" — so a card the owner widened
  // must widen identically on both sides, or the server would mint a shelf packet for a
  // species the client already resolves to a printed card.
  'card-coverage.ts',
  // Travels with `plant-match.ts` too: `matchScientificName` builds every observed taxon
  // through it, so a server that parsed names differently would disagree with the client
  // about what rank an observation is — and `isShelfEligible` runs on both sides.
  'taxon-name.ts',
  // The provider seam. Pure: a response body in, the neutral shape out, no fetch and no env.
  // They travel so the edge function normalises with exactly the code vitest tested against
  // mocks — the alternative is a second mapping on the server, free to disagree with the one
  // under test, which is the drift `_shared` exists to prevent.
  // Receipt rules (migration 0016). `identify-plant` issues receipts with the SAME function vitest runs,
  // so the five qualifying eligibilities cannot drift between client, server and the SQL check.
  'observation-qualification.ts',
  'observation-capture-receipt.ts',
  'identification-types.ts',
  'plantnet-normalize.ts',
  'plantid-normalize.ts',
  // How many photographs an observation must carry. It travels because the clamp is the one
  // thing standing between a mistyped environment variable and a public endpoint with no
  // minimum at all — so the server runs the function vitest actually executed, rather than a
  // second copy of the same four guards written out by hand in Deno.
  'observation-bounds.ts',
  // `identification-confidence.ts` is deliberately NOT here. Banding a probability is a
  // presentation decision and happens in the browser; the function returns the raw number.
  // Syncing it would put an unreachable module in the bundle, which `edge-shared.test.ts`
  // fails on — correctly, because an unused copy is one free to drift unnoticed.
  'herbdex-reducer.ts',
  // Added with the Seed Shelf. The `seed-packet` function must mint a species' canonical
  // packet with the EXACT generator the app previews with, and must apply the exact
  // eligibility rule the client applies — otherwise the server could mint a packet for a
  // species that has a card, or draw a different bag from the one the player was shown.
  'plant-match.ts',
  'seed-packet.ts',
  'seed-shelf.ts',
  // The registry's input validator. It must be the SAME code on both sides: the client
  // previews a packet with `mintablePacketInput` and the server mints with it, so a copy
  // that drifted would draw one bag and store another.
  'species-identity.ts',
  // The signed-candidate scheme. `identify-plant` signs and `seed-packet` verifies, so both
  // sides must run byte-identical code — a drifted copy would reject every legitimate scan.
  'species-attestation.ts',
];

/** Specifiers that already carry an extension Deno understands are left alone. */
const HAS_EXTENSION = /\.(ts|tsx|js|mjs|cjs|json)$/;

/**
 * Add the explicit `.ts` Deno requires to every relative specifier.
 *
 * Covers `import ... from '...'`, `export ... from '...'` and bare `import '...'` side
 * effect imports. Only `./` and `../` specifiers are touched: `npm:` and `https:`
 * specifiers are Deno's own and must pass through untouched.
 */
export function addExplicitExtensions(source) {
  return source
    .replace(/(\bfrom\s*['"])(\.\.?\/[^'"]*)(['"])/g, (match, open, spec, close) =>
      HAS_EXTENSION.test(spec) ? match : `${open}${spec}.ts${close}`,
    )
    .replace(/(\bimport\s*['"])(\.\.?\/[^'"]*)(['"])/g, (match, open, spec, close) =>
      HAS_EXTENSION.test(spec) ? match : `${open}${spec}.ts${close}`,
    );
}

/** The exact bytes `name` should have inside `_shared/herbdex/`, given its `src/lib` source. */
export function rewriteForDeno(name, source) {
  const repointed =
    name === 'deck.ts'
      ? source.replace(
          "import deckJson from '@/data/herbs.json';",
          "import deckJson from './herbs.json' with { type: 'json' };",
        )
      : source;
  if (name === 'expansion.ts') {
    const staticDraft = repointed
      .replace(
        "import activeJson from '@/data/active-expansion.json';",
        "import activeJson from './active-expansion.json' with { type: 'json' };\nimport draftJson from './herbs-expansion.json' with { type: 'json' };\nimport approvalJson from './expansion-approved.json' with { type: 'json' };\nimport modeJson from './expansion-mode.json' with { type: 'json' };",
      )
      .replace(
        /const DRAFT: DraftFile = process\.env\.NEXT_PUBLIC_EXPANSION === 'test' \|\| process\.env\.NEXT_PUBLIC_EXPANSION === 'active' \? \(require\('\.\.\/data\/herbs-expansion\.json'\) as DraftFile\) : EMPTY_DRAFT;/,
        "const DRAFT: DraftFile = EXPANSION_MODE !== 'off' ? (draftJson as unknown as DraftFile) : EMPTY_DRAFT;",
      )
      .replace(
        /const APPROVAL: ApprovalFile = process\.env\.NEXT_PUBLIC_EXPANSION === 'test' \|\| process\.env\.NEXT_PUBLIC_EXPANSION === 'active' \? \(require\('\.\.\/data\/expansion-approved\.json'\) as ApprovalFile\) : EMPTY_APPROVAL;/,
        "const APPROVAL: ApprovalFile = EXPANSION_MODE !== 'off' ? (approvalJson as unknown as ApprovalFile) : EMPTY_APPROVAL;",
      )
      .replace(
        "  // EDGE-SYNC-MARKER: mode default (Deno only; rewritten to read ./expansion-mode.json, a build-time constant for TEST deploys).\n",
        "  if (!raw) raw = (modeJson as { mode?: string }).mode;\n",
      )
      .replace('// eslint-disable-next-line @typescript-eslint/no-require-imports\n', '');
    return addExplicitExtensions(staticDraft);
  }
  return addExplicitExtensions(repointed);
}

export function syncEdgeShared(root) {
  const srcLib = join(root, 'src', 'lib');
  const destDir = join(root, 'supabase', 'functions', '_shared', 'herbdex');

  mkdirSync(destDir, { recursive: true });

  for (const name of PURE_MODULES) {
    const source = readFileSync(join(srcLib, name), 'utf8');
    writeFileSync(join(destDir, name), rewriteForDeno(name, source));
  }

  copyFileSync(join(root, 'src', 'data', 'herbs.json'), join(destDir, 'herbs.json'));
  copyFileSync(join(root, 'src', 'data', 'herbs-expansion.json'), join(destDir, 'herbs-expansion.json'));
  copyFileSync(join(root, 'src', 'data', 'active-expansion.json'), join(destDir, 'active-expansion.json'));
  copyFileSync(join(root, 'src', 'data', 'expansion-approved.json'), join(destDir, 'expansion-approved.json'));
  // The Deno default mode. ALWAYS written as "off" here; only a TEST deploy rewrites it (deploy-function.yml, after the
  // copy-drift check), so a committed tree can never make a function activate the expansion by itself.
  writeFileSync(join(destDir, 'expansion-mode.json'), JSON.stringify({ mode: 'off' }, null, 2) + '\n');
  return destDir;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const root = dirname(dirname(fileURLToPath(import.meta.url)));
  const destDir = syncEdgeShared(root);
  console.log(`Synced ${PURE_MODULES.length} modules + herbs.json into ${destDir}`);
}
