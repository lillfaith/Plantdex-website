import { serve, launch, makeBackend, newCtx, CAND } from './mock.mjs';
import { writeFileSync } from 'node:fs';
const { ORIGIN, close } = serve(8830);
const b = await launch();
const exp = () => new Date(Date.now() + 600000).toISOString();
const rc = (c) => ({ ...c, captureReceipt: { id: 'rcpt-x', rankPosition: 'top', expiresAt: exp() } });
const ans = (cands) => () => ({ status: 200, body: { candidates: cands, capture: { accepted: true }, remaining: 4, limit: 5, signedIn: true, provider: 'plantnet', observationId: 'obs-1' } });
const sleep = (p, ms) => p.waitForTimeout(ms);
const VPS = [['390x844', 390, 844], ['320x568', 320, 568], ['390x844 keyboard (vh 508)', 390, 508], ['320x568 keyboard (vh 308)', 320, 308]];
const rows = [];
async function measure(page, stage, vp, controls) {
  const r = await page.evaluate((controls) => {
    const vh = innerHeight;
    let navTop = vh;
    for (const n of document.querySelectorAll('nav')) { const cs = getComputedStyle(n); const rc = n.getBoundingClientRect(); if (cs.position === 'fixed' && rc.height > 0 && rc.top > vh / 3) navTop = Math.min(navTop, rc.top); }
    const out = [];
    for (const [label, rx] of controls) {
      const re = new RegExp(rx, 'i');
      const els = [...document.querySelectorAll('button,a')].filter((e) => re.test((e.innerText || e.getAttribute('aria-label') || '').trim()) && e.offsetParent !== null);
      const e = els[0];
      if (!e) { out.push({ label, found: false }); continue; }
      const rc = e.getBoundingClientRect();
      const cx = rc.left + rc.width / 2, cy = Math.min(rc.top + rc.height / 2, vh - 1);
      const hit = document.elementFromPoint(cx, Math.max(0, cy));
      out.push({ label, found: true, top: Math.round(rc.top), bottom: Math.round(rc.bottom), w: Math.round(rc.width), h: Math.round(rc.height), inView: rc.top >= 0 && rc.bottom <= navTop + 0.5, underNav: rc.bottom > navTop + 0.5 && rc.top < vh, reachable: !!hit && (e === hit || e.contains(hit)) && rc.bottom <= vh && rc.top >= 0 });
    }
    return { vh, navTop: Math.round(navTop), out };
  }, controls);
  for (const o of r.out) rows.push({ stage, vp, navTop: r.navTop, ...o });
}
async function run(vpName, w, h) {
  const mkp = async (be) => { const st = makeBackend(be); const ctx = await newCtx(b, st, { signedIn: true, w, h }); const page = await ctx.newPage(); return { ctx, page }; };
  const goScan = async (page) => { await page.goto(ORIGIN + '/scan/'); await sleep(page, 1500); };
  const cam = async (page) => { await page.getByRole('button', { name: /add photo/i }).first().click(); await sleep(page, 400); await page.getByRole('button', { name: /open camera/i }).first().click(); await sleep(page, 1500); };
  // 1 photo + consent
  let { ctx, page } = await mkp({ identify: ans([rc(CAND.dandelion)]) });
  await goScan(page); await cam(page);
  await page.getByRole('button', { name: /^take photo/i }).click(); await sleep(page, 1200);
  await measure(page, 'Scan, 1 photo held', vpName, [['Continue with 1 photo (Identify)', 'continue with 1 photo']]);
  await page.getByRole('button', { name: /continue with 1 photo/i }).click(); await sleep(page, 900);
  await measure(page, 'Consent', vpName, [['Send photo(s)', '^send photo'], ['Not now', '^not now'], ['Back to photos', 'back to photos']]);
  await page.getByRole('button', { name: /send photo/i }).click(); await sleep(page, 2200);
  await measure(page, 'Results', vpName, [['Check traits', 'check traits'], ['None match', '^none match'], ['Try another angle', 'try another angle'], ['Retry', '^retry']]);
  await page.getByRole('button', { name: /check traits/i }).click(); await sleep(page, 900);
  await measure(page, 'Traits dialog', vpName, [['This matches my plant', 'this matches my plant'], ["I'm not sure yet", 'not sure yet']]);
  await page.getByRole('button', { name: /this matches my plant/i }).click(); await sleep(page, 6500);
  await measure(page, 'Reveal actions', vpName, [['See Dandelion grow', 'see dandelion grow'], ['Scan another', '^scan another']]);
  await ctx.close();
  // refusal
  ({ ctx, page } = await mkp({ identify: ans([rc(CAND.dandelion)]), claim: { ok: false, code: 'receipt_expired' } }));
  await goScan(page); await cam(page); await page.getByRole('button', { name: /^take photo/i }).click(); await sleep(page, 1200);
  await page.getByRole('button', { name: /continue with 1 photo/i }).click(); await sleep(page, 700);
  await page.getByRole('button', { name: /send photo/i }).click(); await sleep(page, 2200);
  await page.getByRole('button', { name: /check traits/i }).click(); await sleep(page, 700);
  await page.getByRole('button', { name: /this matches my plant/i }).click(); await sleep(page, 2500);
  await measure(page, 'Refusal', vpName, [['Take a new photo', 'take a new photo']]);
  await ctx.close();
}
for (const [n, w, h] of VPS) await run(n, w, h);
writeFileSync('/tmp/qa/measure.json', JSON.stringify(rows, null, 1));
for (const r of rows) console.log([r.vp, r.stage, r.label, r.found ? `h${r.h} w${r.w} top${r.top} bot${r.bottom} nav${r.navTop} inView=${r.inView} underNav=${r.underNav} reach=${r.reachable}` : 'NOT FOUND'].join(' | '));
await b.close(); close();
