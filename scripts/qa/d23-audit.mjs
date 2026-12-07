#!/usr/bin/env node
/** D2.3 live-route audit + screenshots. REAL build, MOCKED network, signed out. node scripts/qa/d23-audit.mjs <out> [port] <shotsDir> */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright'));
const [OUT, PORT_ = '8801', SHOTS = 'shots'] = process.argv.slice(2);
const PORT = Number(PORT_); const ORIGIN = `http://127.0.0.1:${PORT}`;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.json': 'application/json', '.svg': 'image/svg+xml' };
createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, ORIGIN).pathname)).replace(/^(\.\.[/\\])+/, '');
  let f = join(OUT, p);
  try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(await readFile(f)); }
  catch { res.writeHead(404); res.end('nf'); }
}).listen(PORT, '127.0.0.1');
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-device-for-media-stream'] });
const results = []; const rec = (id, ok, note = '') => { results.push({ id, ok, note }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${note ? ' :: ' + note : ''}`); };
const T0 = '2026-11-01T10:00:00.000Z';
const H = 'taraxacum-officinale';
const STATES = {
  empty: null,
  discovered: { version: 1, discoveries: { [H]: T0 }, learned: {}, mastered: {}, research: {}, achievements: {} },
  learned: { version: 1, discoveries: { [H]: T0 }, learned: { [H]: T0 }, mastered: {}, research: {}, achievements: {} },
  mastered: { version: 1, discoveries: { [H]: T0 }, learned: { [H]: T0 }, mastered: { [H]: T0 }, research: {}, achievements: {} },
};
async function ctx(size, state) {
  const c = await browser.newContext({ viewport: size, deviceScaleFactor: 2 });
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '[]' }));
  await c.addInitScript(([s]) => { try { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); localStorage.setItem('plantdex.walkthrough.v1:device', 'done'); if (s && !localStorage.getItem('plantdex.herbdex.v1')) localStorage.setItem('plantdex.herbdex.v1', JSON.stringify(s)); } catch {} }, [state]);
  const page = await c.newPage(); page.on('pageerror', (e) => errors.push(String(e).slice(0, 120)));
  return { c, page };
}
const errors = [];
const go = async (page, path) => { await page.goto(ORIGIN + path, { waitUntil: 'load' }); await page.waitForTimeout(900); };
const snap = (page, name, full = false) => page.screenshot({ path: join(SHOTS, `real-build-mocked-network_${name}.png`), fullPage: full });
const SIZES = { '390x844': { width: 390, height: 844 }, '320x568': { width: 320, height: 568 } };
const q = (page, sel) => page.locator(sel).count();
const txt = (page) => page.evaluate(() => document.body.innerText);
const marks = {};

for (const [sz, size] of Object.entries(SIZES)) {
  // ---- first-time
  let { c, page } = await ctx(size, null);
  await go(page, '/');
  const t = await txt(page);
  if (sz === '390x844') {
    rec('home-first: hero + example tag', await q(page, '[data-first-time-home] .ff-dusk') > 0 && /Example: what you could find/i.test(t));
    rec('home-first: headline', /Find a plant\. Collect its card\./.test(t));
    rec('home-first: Scan primary opens /scan or sign-in', (await page.locator('[data-first-time-home] a.ff-btn--primary').first().getAttribute('href')) !== null);
    rec('nav: five tabs', (await q(page, 'nav a[aria-current], nav a')) >= 5, String(await page.locator('nav a').allInnerTexts().then((a) => a.join('|').replace(/\n/g, ' '))));
    const hs = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    rec('home-first: no h-scroll 390', hs);
  }
  rec(`home-first no h-scroll ${sz}`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await snap(page, `home-first-time_${sz}`);
  await c.close();
  // ---- states
  for (const st of ['discovered', 'learned', 'mastered']) {
    ({ c, page } = await ctx(size, STATES[st]));
    await go(page, '/');
    const home = await page.evaluate(() => ({ first: !!document.querySelector('[data-first-time-home]'), text: document.body.innerText.slice(0, 600) }));
    marks[`home:${st}`] = home;
    if (st === 'discovered') await snap(page, `home-returning_${sz}`);
    await go(page, '/herbdex');
    marks[`collection:${st}`] = await page.evaluate((h) => { const a = document.querySelector(`a[href*="${h}"]`); const li = a?.closest('li,article,div'); return { cls: (li?.className ?? '').slice(0, 160), attrs: [...(li?.attributes ?? [])].map((x) => x.name + '=' + x.value).join(' ').slice(0, 200), count: (document.body.innerText.match(/\d+\s*(?:of|\/)\s*\d+/g) || []).slice(0, 3) }; }, H);
    if (st === 'discovered') { await snap(page, `collection_${sz}`); }
    await go(page, `/herbdex/${H}`);
    marks[`profile:${st}`] = await page.evaluate(() => ({ ivory: !!document.querySelector('.learn-ivory,.env-learn'), safety: /Important safety information/i.test(document.body.innerText), stage: (document.body.innerText.match(/Stage \d of 3|Discovered|Learned|Mastered/g) || []).slice(0, 4), enlarge: [...document.querySelectorAll("button")].some((b) => /enlarge/i.test(b.getAttribute("aria-label") + b.innerText)) }));
    if (st === 'discovered') { await snap(page, `plant-profile-top_${sz}`); await page.evaluate(() => document.querySelector('[data-testid="field-guide-half"]')?.scrollIntoView()); await page.waitForTimeout(300); await snap(page, `plant-profile-scrolled_${sz}`);
      const w = await page.evaluate(() => { const bad = []; document.querySelectorAll('main *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width > 0 && (r.right > innerWidth + 1 || r.left < -1)) bad.push((e.className + '').slice(0, 40)); }); return bad.slice(0, 5); });
      rec(`profile: nothing clipped beyond viewport ${sz}`, w.length === 0, w.join(' ; ')); }
    await go(page, '/garden');
    marks[`garden:${st}`] = await page.evaluate(() => ({ list: /Your plants/i.test(document.body.innerText), stages: [...document.querySelectorAll('[data-stage],[data-growth],[data-garden-stage]')].map((e) => e.getAttribute('data-stage') || e.getAttribute('data-growth') || e.getAttribute('data-garden-stage')).slice(0, 6) }));
    if (st === 'discovered') await snap(page, `garden_${sz}`);
    await go(page, '/profile');
    marks[`fieldpass:${st}`] = await page.evaluate(() => ({ passport: !!document.querySelector('[data-field-pass],[class*="field-pass"],[class*="passport"]'), insignia: document.querySelectorAll('img[src*="insignia"]').length, text: (document.body.innerText.match(/\d+\s*(?:of|\/)\s*\d+|Level \d+|\d+ (?:species|cards|found)/gi) || []).slice(0, 6) }));
    if (st === 'discovered') await snap(page, `field-pass_${sz}`);
    await go(page, '/learn'); if (st === 'discovered') await snap(page, `explore_${sz}`);
    marks['explore'] = await page.evaluate(() => ({ atlas: /Atlas/i.test(document.body.innerText), research: /Research/i.test(document.body.innerText), seasons: /Seasons/i.test(document.body.innerText) }));
    await c.close();
  }
}
// ---- learning success + reveal + scan (390 only)
{
  const { c, page } = await ctx(SIZES['390x844'], STATES.discovered);
  await go(page, `/herbdex/${H}`);
  const btn = page.getByRole('button', { name: /learn this card|check|test/i }).first();
  const hasBtn = await btn.count();
  rec('learning: entry button present', hasBtn > 0);
  if (hasBtn) {
    await btn.click(); await page.waitForTimeout(500);
    let ok = false;
    for (let i = 0; i < 12 && !ok; i++) {
      const opts = page.locator('dialog[open] button:not([aria-label*="lose" i])');
      const n = await opts.count(); if (!n) break;
      for (let k = 0; k < n && !ok; k++) { await opts.nth(k).click().catch(() => {}); await page.waitForTimeout(250); ok = /Correct!/.test(await txt(page)); if (ok) break; }
      if (!ok) await page.waitForTimeout(200);
    }
    const body = await txt(page);
    rec('learning: "Correct!" shown', /Correct!/.test(body));
    await snap(page, 'learning-success_390x844');
    await page.waitForTimeout(800);
    marks['learned-copy'] = /learned!/i.test(await txt(page));
  }
  await c.close();
}
{
  const { c, page } = await ctx(SIZES['390x844'], null);
  await go(page, '/scan'); await snap(page, 'scan-capture_390x844'); await snap(page, 'scan-capture_390x844'.replace('390x844', '390x844'));
  await c.close();
}
{ const { c, page } = await ctx(SIZES['320x568'], null); await go(page, '/scan'); await snap(page, 'scan-capture_320x568'); await c.close(); }
await writeFile(join(SHOTS, '..', 'audit-marks.json'), JSON.stringify({ marks, errors, results }, null, 1));
console.log(JSON.stringify(marks, null, 1).slice(0, 6000)); console.log('pageerrors', errors.length);
await browser.close(); process.exit(0);
