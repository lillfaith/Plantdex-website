import { serve, launch, makeBackend, newCtx, CAND } from './mock.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const DIR = process.argv[2]; mkdirSync(DIR, { recursive: true });
const { ORIGIN, close } = serve(8820);
const b = await launch();
const exp = () => new Date(Date.now() + 600000).toISOString();
const rc = (c) => ({ ...c, captureReceipt: { id: 'rcpt-' + c.scientificName.slice(0, 4), rankPosition: 'top', expiresAt: exp() } });
const ans = (cands, extra = {}) => () => ({ status: 200, body: { candidates: cands, capture: { accepted: true }, remaining: 4, limit: 5, signedIn: true, provider: 'plantnet', observationId: 'obs-1', ...extra } });
const manifest = [];
let N = 0;
async function shot(page, name, note, real = 'MOCKED') {
  const file = `${String(++N).padStart(2, '0')}-${name}.png`;
  await page.screenshot({ path: `${DIR}/${file}` });
  manifest.push({ file, name, note, real });
  console.log('shot', file);
}
const dpr = 3;
const sleep = (p, ms) => p.waitForTimeout(ms);
async function mk(opts = {}, st = makeBackend(opts.be ?? {})) {
  const ctx = await newCtx(b, st, { dpr, ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 120)));
  return { ctx, page, st };
}
async function goScan(page) { await page.goto(ORIGIN + '/scan/'); await sleep(page, 1800); }
async function cam(page) {
  await page.getByRole('button', { name: /add photo/i }).first().click(); await sleep(page, 500);
  await page.getByRole('button', { name: /open camera/i }).first().click(); await sleep(page, 1800);
}
async function take(page) { await page.getByRole('button', { name: /^take photo/i }).click(); await sleep(page, 1500); }
async function cont(page) { await page.getByRole('button', { name: /continue with 1 photo/i }).click(); await sleep(page, 1000); }
async function send(page) { await page.getByRole('button', { name: /send photo/i }).click(); }
const toConsent = async (page) => { await goScan(page); await cam(page); await take(page); await cont(page); };
const toResult = async (page) => { await toConsent(page); await send(page); await sleep(page, 2200); };

// 1 Home new player
{ const { ctx, page } = await mk({ signedIn: false });
  await page.goto(ORIGIN + '/'); await sleep(page, 2000); await shot(page, 'home-new-player', 'Signed-out new player, welcome already dismissed, empty collection');
  await ctx.close(); }
// 2-5 camera states
{ const { ctx, page } = await mk({ signedIn: true });
  await goScan(page); await shot(page, 'scan-capture', 'Signed in, Scan capture stage, one-photo camera slot');
  await ctx.close(); }
{ const { ctx, page } = await mk({ signedIn: true, camera: false });
  await goScan(page); await page.getByRole('button', { name: /add photo/i }).first().click(); await sleep(page, 1800);
  await shot(page, 'camera-blocked', 'Camera permission denied (context permission not granted); Try again offered');
  await ctx.grantPermissions(['camera'], { origin: ORIGIN });
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
  await sleep(page, 1200);
  await shot(page, 'camera-recovered-allow', 'After deny then allow: panel re-armed with Open camera (no silent auto-start)');
  await page.getByRole('button', { name: /open camera|try again/i }).first().click(); await sleep(page, 2000);
  await shot(page, 'camera-live', 'After recovery the live preview starts (Chromium fake camera feed, not a real plant)');
  await take(page);
  await shot(page, 'review-1-photo', 'One photo held; Continue with 1 photo is the single primary action');
  await cont(page);
  await shot(page, 'consent', 'Provider consent card before any photo leaves the device');
  const st = (await ctx.pages())[0];
  await ctx.close(); }
// library mode
{ const { ctx, page } = await mk({ signedIn: true });
  await goScan(page);
  const jpg = await page.screenshot({ type: 'jpeg', quality: 60, clip: { x: 0, y: 0, width: 200, height: 200 } });
  const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 4000 }).catch(() => null), page.getByRole('button', { name: /identify from library/i }).click()]);
  if (fc) await fc.setFiles({ name: 'lib.jpg', mimeType: 'image/jpeg', buffer: jpg });
  await sleep(page, 2000);
  await shot(page, 'library-mode', 'Library photo chosen: identify only, not eligible to collect a new card');
  await ctx.close(); }
// identifying
{ const { ctx, page } = await mk({ signedIn: true, be: { identify: async () => { await new Promise((r) => setTimeout(r, 6000)); return { status: 200, body: { candidates: [] } }; } } });
  await toConsent(page); await send(page); await sleep(page, 900);
  await shot(page, 'identifying', 'Identify request in flight (mock delays the answer 6 s)');
  await ctx.close(); }
// results
const results = [
  ['result-likely', [rc(CAND.dandelion)], 'Strong single match (dandelion 0.86)'],
  ['result-ambiguous', [rc({ ...CAND.dandelion, score: 0.36 }), rc(CAND.plantain), rc(CAND.clover)], 'Three close candidates (0.36 / 0.33 / 0.31)'],
  ['result-weak', [rc(CAND.weak)], 'One low-confidence candidate (0.09)'],
  ['result-none', [], 'Provider returned no candidates'],
];
for (const [name, cands, note] of results) {
  const { ctx, page } = await mk({ signedIn: true, be: { identify: ans(cands) } });
  await toResult(page); await shot(page, name, note);
  await ctx.close();
}
// off-deck packet
{ const { ctx, page } = await mk({ signedIn: true, be: { identify: ans([rc(CAND.offdeck)]) } });
  await toResult(page); await shot(page, 'result-offdeck-species', 'Real species with no card (0.70): Seed Shelf route, not a card'); await ctx.close(); }
// auth gate signed out
{ const { ctx, page } = await mk({ signedIn: false, be: { identify: ans([CAND.dandelion], { signedIn: false, capture: undefined }) } });
  await toResult(page); await shot(page, 'auth-gate-signed-out', 'Signed out: identify works, collecting needs an account (Sign in to collect)');
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(page, 400);
  await shot(page, 'auth-gate-signed-out-top', 'Same page, scrolled to the top (collect gate above the stepper)');
  await ctx.close(); }
// auth create account then return
{ const { ctx, page } = await mk({ signedIn: false });
  await page.goto(ORIGIN + '/account/?returnTo=%2Fscan%2F'); await sleep(page, 1500);
  await shot(page, 'auth-create-account', 'First Find arrival defaults to create-account, returnTo=/scan/');
  await page.getByLabel(/email/i).first().fill('player@example.com');
  await page.locator('input[type=password]').first().fill('password123');
  await shot(page, 'auth-create-filled', 'Form filled (mock account, TEST email)');
  await page.locator('form button[type=submit]').first().click(); await sleep(page, 2500);
  await shot(page, 'auth-returned-to-scan', 'After sign-up the player lands back on /scan/ signed in (returned: ' + new URL(page.url()).pathname + ')');
  await ctx.close(); }
// refusal
{ const { ctx, page } = await mk({ signedIn: true, be: { identify: ans([rc(CAND.dandelion)]), claim: { ok: false, code: 'receipt_expired' } } });
  await toResult(page);
  await page.getByRole('button', { name: /check traits/i }).click(); await sleep(page, 1000);
  await page.getByRole('button', { name: /this matches my plant/i }).click(); await sleep(page, 2500);
  await shot(page, 'refusal-expired-scan', 'Server refuses the receipt (receipt_expired): no card, Take a new photo offered');
  await ctx.close(); }
// already owned
{ const seed = { discoveries: [{ herb_id: 'taraxacum-officinale', discovered_at: '2026-11-01T10:00:00Z', user_id: 'u' }] };
  const { ctx, page } = await mk({ signedIn: true, be: { identify: ans([rc(CAND.dandelion)]), tables: seed, claim: { ok: true, status: 'already_held' } } });
  await toResult(page);
  await shot(page, 'already-owned-result', 'Dandelion already in the collection: result view');
  await ctx.close(); }
// reveal 390 + 320 + garden
for (const [w, h] of [[390, 844], [320, 568]]) {
  const { ctx, page } = await mk({ signedIn: true, w, h, be: { identify: ans([rc(CAND.dandelion)]) } });
  await toResult(page);
  await page.getByRole('button', { name: /check traits/i }).click(); await sleep(page, 1000);
  await page.getByRole('button', { name: /this matches my plant/i }).click(); await sleep(page, 7000);
  await shot(page, `reveal-${w}`, `Reveal dialog after award at ${w}x${h} (settled)`);
  if (w === 390) {
    await page.getByRole('link', { name: /see dandelion grow/i }).click(); await sleep(page, 2500);
    await shot(page, 'garden-after-award', 'Deep link /garden#plant-taraxacum-officinale after the award');
  }
  await ctx.close();
}
// returning player home (local save seeded: same shape the app writes)
{ const ids = ['taraxacum-officinale', 'rumex-obtusifolius', 'solidago-canadensis', 'ambrosia-artemisiifolia', 'chenopodium-album', 'portulaca-oleracea', 'plantago-major'];
  const rec = (k) => Object.fromEntries(ids.slice(0, k).map((id, i) => [id, `2026-11-0${i + 1}T10:00:00.000Z`]));
  const state = { version: 3, discoveries: rec(7), learned: rec(4), mastered: rec(2), research: {}, achievements: {} };
  const { ctx, page } = await mk({ signedIn: false, extraInit: `try{localStorage.setItem('plantdex.herbdex.v1', ${JSON.stringify(JSON.stringify(state))})}catch{}` });
  await page.goto(ORIGIN + '/'); await sleep(page, 2500);
  await page.getByRole('button', { name: /^done$/i }).click().catch(() => {}); await sleep(page, 800);
  await shot(page, 'home-returning-player', 'Seeded local save (signed out): 7 found, 4 learned, 2 mastered'); await ctx.close(); }
writeFileSync(DIR + '/manifest.json', JSON.stringify(manifest, null, 1));
await b.close(); close();
