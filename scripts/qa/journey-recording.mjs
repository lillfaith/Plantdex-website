#!/usr/bin/env node
/**
 * SIMULATED new-player journey recording. MOCKED-BROWSER (Chromium, not WKWebView), MOCKED network, fake camera, simulated insets (47/34).
 * Real pages and real components throughout, with three labelled exceptions that need a signed-in session this script does not create:
 * the scan-result silhouette, the celebration stages and the mastery moment are the REAL components mounted on temporary harness pages.
 *   node scripts/qa/journey-recording.mjs <out> <videoDir>   (<out> must contain /qa-await, /qa-celebration, /qa-moment)
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)(join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright'));
const [OUT, VID] = process.argv.slice(2);
await mkdir(VID, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml' };
createServer(async (req, res) => { let f = join(OUT, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))); try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end('nf'); } }).listen(8961);
const B = 'http://127.0.0.1:8961';
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const CAND = { candidates: [{ scientificName: 'Taraxacum officinale', commonName: 'Dandelion', score: 0.82 }, { scientificName: 'Taraxacum erythrospermum', score: 0.1 }], remaining: 9, limit: 10, signedIn: false, provider: 'plantnet' };
const T = '2026-11-01T10:00:00.000Z'; const D = 'taraxacum-officinale';
const mk = (d, l, m) => ({ version: 1, discoveries: Object.fromEntries(d.map((k) => [k, T])), learned: Object.fromEntries(l.map((k) => [k, T])), mastered: Object.fromEntries(m.map((k) => [k, T])), research: {}, achievements: {} });
async function setup(c) {
  await c.route(/^https?:\/\/(?!127)/, async (r) => { const u = r.request().url(); if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS }); if (u.includes('identify-plant')) return r.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(CAND) }); return r.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: '[]' }); });
  await c.route(/^http:\/\/127\.0\.0\.1.*\.css(\?.*)?$/, async (r) => { const resp = await r.fetch(); let t = await resp.text(); t = t.replace(/env\(safe-area-inset-top(?:,\s*0px)?\)/g, '47px').replace(/env\(safe-area-inset-bottom(?:,\s*0px)?\)/g, '34px'); await r.fulfill({ response: resp, body: t }); });
}
// 1. Learn the card-check answers in an unrecorded context (prompt -> correct label), so the recording shows a clean pass.
const answers = {};
{
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await setup(c);
  await c.addInitScript((st) => { try { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); localStorage.setItem('plantdex.walkthrough.v1:device', 'done'); localStorage.setItem('plantdex.herbdex.v1', JSON.stringify(st)); } catch {} }, mk([D], [], []));
  const p = await c.newPage();
  for (let attempt = 0; attempt < 40; attempt++) {
    await p.goto(`${B}/herbdex/${D}/?a=${attempt}#mastery-challenges`); await p.waitForTimeout(500);
    await p.locator('button', { hasText: /Take the card check/i }).first().click(); await p.waitForTimeout(250);
    let allKnown = true;
    for (let q = 0; q < 8; q++) {
      const opts = p.locator('dialog[open] .pd-learn__opt'); if (!(await opts.count())) break;
      const prompt = await p.locator('dialog[open] .pd-learn__q').innerText(); const labels = (await opts.allInnerTexts()).map((l) => l.split('\n').filter(Boolean).slice(-1)[0] ?? l);
      const known = answers[prompt]; const idx = known ? labels.findIndex((l) => l.includes(known)) : 0;
      await opts.nth(Math.max(0, idx)).click(); await p.waitForTimeout(150);
      const ok = await p.evaluate(() => !!document.querySelector('.pd-learn__fb[data-correct]'));
      if (ok) { const text = await p.locator('dialog[open] .pd-learn__opt[data-state=answer] .flex-1').innerText(); answers[prompt] = text.trim(); } else { allKnown = false; const text = await p.locator('dialog[open] .pd-learn__opt[data-state=answer] .flex-1').innerText(); answers[prompt] = text.trim(); }
      await p.locator('dialog[open] .pd-learn__foot .d2-btn').click(); await p.waitForTimeout(150);
    }
    if (allKnown) break;
  }
  await c.close();
}
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ['camera'], recordVideo: { dir: VID, size: { width: 390, height: 844 } } });
await setup(c);
await c.addInitScript(() => {
  const draw = () => { try {
    if (document.getElementById('sim-cap')) return;
    const d = document.createElement('div'); d.id = 'sim-cap';
    d.style.cssText = 'position:fixed;left:6px;right:6px;top:50px;z-index:2147483647;pointer-events:none;font:700 11px/1.3 system-ui;color:#fff;background:rgba(160,20,60,.88);padding:3px 8px;border-radius:8px;text-align:center';
    d.textContent = 'SIMULATED (mocked browser) ' + (sessionStorage.getItem('l2cap') || '');
    document.documentElement.appendChild(d);
  } catch {} };
  document.addEventListener('DOMContentLoaded', draw); setInterval(() => { const e = document.getElementById('sim-cap'); if (e) e.textContent = 'SIMULATED (mocked browser) ' + (sessionStorage.getItem('l2cap') || ''); else draw(); }, 300);
  try { localStorage.setItem('plantdex.walkthrough.v1:device', 'done'); } catch {}
});
const p = await c.newPage();
const cap = (t) => p.evaluate((x) => sessionStorage.setItem('l2cap', x), t).catch(() => {});
const seed = (st) => p.evaluate((s) => { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); if (s) localStorage.setItem('plantdex.herbdex.v1', JSON.stringify(s)); else localStorage.removeItem('plantdex.herbdex.v1'); }, st);
await p.goto(`${B}/`); await seed(null); await p.goto(`${B}/`); await cap('1/12 Home, new player'); await p.waitForTimeout(3000);
await p.goto(`${B}/scan/`); await cap('2/12 Scan: camera first'); await p.waitForTimeout(2500);
await p.locator('[data-slot-role=primary]').click(); await p.waitForTimeout(600);
await p.getByRole('button', { name: /open camera|allow|try again/i }).first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(1200);
await p.getByRole('button', { name: /^take photo$/i }).first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(1500);
await cap('3/12 Review: Continue dominates'); await p.waitForTimeout(2200);
await p.getByRole('button', { name: /continue with|identify$/i }).first().click({ timeout: 4000 }).catch(() => {}); await cap('4/12 Consent: providers named'); await p.waitForTimeout(2500);
await p.getByRole('button', { name: /^send photo/i }).first().click({ timeout: 4000 }).catch(() => {}); await cap('5/12 Identifying'); await p.waitForTimeout(3500);
await cap('6/12 Signed-out camera scan: identify-only notice, sign-in is the one action'); await p.waitForTimeout(3500);
await p.goto(`${B}/qa-await/`); await cap('7/12 Signed-in eligible match: Check before you log (harness)'); await p.waitForTimeout(3500);
await seed(mk([D], [], [])); await p.goto(`${B}/qa-celebration/?p=first`); await cap('8/12 First celebration (harness): card'); await p.waitForTimeout(2800);
for (const t of ['companion', 'rewards', 'what it earned and the next step']) { const n = p.locator('[data-celebration-primary=next]'); if (!(await n.count())) break; await n.click(); await cap(`8/12 First celebration: ${t}`); await p.waitForTimeout(2200); }
await p.waitForTimeout(1500);
await seed(mk([D], [], [])); await p.goto(`${B}/herbdex/${D}/#mastery-challenges`); await p.waitForTimeout(900); await cap('9/12 Learn: card check');
await p.locator('button', { hasText: /Take the card check/i }).first().click(); await p.waitForTimeout(800);
for (let q = 0; q < 8; q++) {
  const opts = p.locator('dialog[open] .pd-learn__opt'); if (!(await opts.count())) break;
  const prompt = await p.locator('dialog[open] .pd-learn__q').innerText(); const labels = (await opts.allInnerTexts());
  const want = answers[prompt]; const idx = labels.findIndex((l) => want && l.includes(want));
  await opts.nth(Math.max(0, idx)).click(); await p.waitForTimeout(900);
  await p.locator('dialog[open] .pd-learn__foot .d2-btn').click(); await p.waitForTimeout(500);
}
await cap('10/12 Learned: sprout grows'); await p.waitForTimeout(4200);
await seed(mk([D], [D], [])); await p.goto(`${B}/garden/`); await cap('11/12 Garden: stage and next action'); await p.waitForTimeout(3500);
await p.goto(`${B}/`); await cap('11/12 Home, returning: one objective'); await p.waitForTimeout(3500);
await p.goto(`${B}/qa-moment/`); await cap('12/12 Mastery: final form + next adventure (harness)'); await p.waitForTimeout(4000);
await seed(mk([D], [D], [D])); await p.goto(`${B}/learn/`); await cap('12/12 Explore: habitats'); await p.waitForTimeout(3500);
const vid = p.video(); await c.close(); console.log('video', await vid.path());
await b.close(); process.exit(0);
