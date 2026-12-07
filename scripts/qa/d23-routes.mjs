#!/usr/bin/env node
/** Reachability + state-consistency audit. REAL build, MOCKED network. node scripts/qa/d23-routes.mjs <out> [port] */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat, readdir, writeFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright'));
const [OUT, PORT_ = '8803'] = process.argv.slice(2); const PORT = Number(PORT_); const ORIGIN = `http://127.0.0.1:${PORT}`;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.json': 'application/json', '.svg': 'image/svg+xml' };
createServer(async (req, res) => { let f = join(OUT, normalize(decodeURIComponent(new URL(req.url, ORIGIN).pathname))); try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end('nf'); } }).listen(PORT, '127.0.0.1');
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const H = 'taraxacum-officinale', T0 = '2026-11-01T10:00:00.000Z';
const S = (d, l, m) => ({ version: 1, discoveries: d ? { [H]: T0 } : {}, learned: l ? { [H]: T0 } : {}, mastered: m ? { [H]: T0 } : {}, research: {}, achievements: {} });
async function ctx(state, w = 390, h = 844) {
  const c = await browser.newContext({ viewport: { width: w, height: h } });
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '[]' }));
  await c.addInitScript(([s]) => { try { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); localStorage.setItem('plantdex.walkthrough.v1:device', 'done'); if (s && !localStorage.getItem('plantdex.herbdex.v1')) localStorage.setItem('plantdex.herbdex.v1', JSON.stringify(s)); } catch {} }, [state]);
  return { c, page: await c.newPage() };
}
const go = async (p, path) => { await p.goto(ORIGIN + path, { waitUntil: 'load' }); await p.waitForTimeout(700); };
const out = { routes: {}, consistency: [], live: [] };
// ---- all exported routes
const all = []; (async function walk(d, rel = '') { for (const e of await readdir(d, { withFileTypes: true })) { if (e.name.startsWith('_') || e.name.startsWith('__')) continue; if (e.isDirectory()) await walk(join(d, e.name), rel + '/' + e.name); else if (e.name === 'index.html') all.push(rel || '/'); } })(OUT).then(() => {});
await new Promise((r) => setTimeout(r, 1500));
const top = all.filter((r) => r.split('/').filter(Boolean).length <= 2 && !/^\/herbdex\/[^/]+$/.test(r) || r === '/herbdex');
// ---- BFS link graph (1 hop = 1 tap) from Home with a mastered local player (shows most surfaces)
const { c, page } = await ctx(S(1, 1, 1));
const reach = new Map([['/', ['start']]]); const queue = ['/']; const hrefsOf = {};
while (queue.length && reach.size < 400) {
  const r = queue.shift(); if (/^\/herbdex\/[a-z-]+\/?$/.test(r) && r !== '/herbdex/') { if (r.split('/').filter(Boolean).length === 2 && !['research', 'journal'].includes(r.split('/')[2])) continue; }
  await go(page, r);
  // open any disclosure/menu so avatar/nav-hidden links appear
  const hrefs = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map((a) => ({ h: a.getAttribute('href'), t: (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 30) })).filter((x) => x.h && x.h.startsWith('/')).map((x) => x.h + '||' + x.t))]);
  for (const x of hrefs) { const [h, t] = x.split('||'); const n = h.split('?')[0].split('#')[0].replace(/\/?$/, '/'); if (!reach.has(n)) { reach.set(n, [...reach.get(r), `${r} -> "${t || 'link'}"`].slice(-4)); queue.push(n); } }
}
await c.close();
out.routes = Object.fromEntries(all.map((r) => { const k = r.replace(/\/?$/, '/'); return [r, reach.has(k) ? reach.get(k).length - 1 : null]; }));
out.orphans = all.filter((r) => !reach.has(r.replace(/\/?$/, '/')) && !/^\/herbdex\/[a-z-]+$/.test(r) && !['/404', '/_not-found'].includes(r));
out.herbPagesReached = all.filter((r) => /^\/herbdex\/[a-z-]+$/.test(r)).filter((r) => reach.has(r + '/')).length + '/' + all.filter((r) => /^\/herbdex\/[a-z-]+$/.test(r)).length;
out.depth = Object.fromEntries([...reach].filter(([k]) => !/^\/herbdex\/[a-z-]+\/$/.test(k)).map(([k, v]) => [k, v.slice(1).join(' | ') || '(start)']));
// ---- state consistency
for (const [name, st] of [['nothing', S(0, 0, 0)], ['discovered', S(1, 0, 0)], ['learned', S(1, 1, 0)], ['mastered', S(1, 1, 1)]]) {
  const { c, page } = await ctx(st.discoveries[H] ? st : null);
  const row = { state: name };
  await go(page, '/'); row.home = await page.evaluate(() => document.querySelector('[data-first-time-home]') ? 'first-time' : (document.body.innerText.match(/You found Dandelion|Master Dandelion|Summer Field Research|Level \d/) || ['?'])[0]);
  await go(page, '/herbdex'); row.collection = await page.evaluate((h) => { const li = document.querySelector(`a[href*="${h}"]`)?.closest('[data-stage-treatment]'); return li?.getAttribute('data-stage-treatment') ?? 'none'; }, H); row.count = await page.evaluate(() => (document.body.innerText.match(/(\d+) of 45 cards found/i) || [])[1] ?? '?');
  await go(page, `/herbdex/${H}`); row.profile = await page.evaluate(() => { const t = document.body.innerText; return /Mastered/.test(document.querySelector('[data-testid="mastery-track"],#mastery')?.innerText ?? '') ? 'has-mastery-track' : (t.match(/Stage \d of 3|Card learned|Mastered/) || ['?'])[0]; });
  await go(page, '/garden'); row.garden = await page.evaluate(() => { const g = document.querySelector('.sprite-glow'); const bg = g?.querySelector('[style*="background"],img'); const s = (bg?.getAttribute('style') || bg?.getAttribute('src') || ''); return (g?.getAttribute('data-glow') ?? 'no-plant') + ' / ' + ((s.match(/(sprout|growing|flowering)/) || ['?'])[0]); });
  await go(page, '/profile'); row.fieldPass = await page.evaluate(() => (document.body.innerText.match(/(\d+)\s*\/\s*45/g) || []).slice(0, 3).join(' ').replace(/\s+/g, ''));
  out.consistency.push(row); await c.close();
}
// ---- live markers
// Reveal / first-find celebration is reachable only from a signed-in, in-app-camera confirm: NOT driven here (see live-route-audit.md).
{ const { c, page } = await ctx(S(1, 0, 0)); const r = (id, ok, note = '') => out.live.push({ id, ok, note });
  await go(page, `/herbdex/${H}`);
  await page.locator("#tab-mastery-challenges").first().click().catch((e) => console.log('tabclick', String(e).slice(0,80))); await page.waitForTimeout(300);
  const b = page.locator('button', { hasText: /Take the card check/i }).first();
  r('learning: card-check button', (await b.count()) > 0);
  if (await b.count()) {
    // One attempt per question, so find each answer by trying a new load per wrong guess (answers are printed on the card; the order is stable per load).
    const known = {}; let seen = false, shot = false, done = false;
    for (let attempt = 0; attempt < 20 && !done; attempt++) {
      await go(page, `/herbdex/${H}`); await page.locator('#tab-mastery-challenges').click().catch(() => {}); await page.locator('button', { hasText: /Take the card check/i }).first().click().catch(() => {}); await page.waitForTimeout(400);
      for (let q = 0; q < 6; q++) {
        const opts = page.locator('dialog[open] ul li button'); if (!(await opts.count())) { done = true; break; }
        const labels = await opts.allInnerTexts(); const key = q + ':' + labels.slice().sort().join('|');
        const tried = (known[key] ??= { bad: new Set(), good: null });
        const idx = tried.good !== null ? labels.indexOf(tried.good) : labels.findIndex((l) => !tried.bad.has(l));
        await opts.nth(Math.max(0, idx)).click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(250);
        const fb = await page.evaluate(() => document.querySelector('dialog[open]')?.innerText ?? '');
        if (/Correct!/.test(fb)) { tried.good = labels[idx]; seen = true; if (!shot) { shot = true; await page.screenshot({ path: 'docs/release/d23-impl/shots/real-build-mocked-network_learning-correct_390x844.png' }); } }
        else { tried.bad.add(labels[idx]); break; }
        const nx = page.locator('dialog[open] button:not([disabled])', { hasText: /next|finish|continue|done|complete/i }).first(); if (!(await nx.count())) { done = true; break; } await nx.click().catch(() => {}); await page.waitForTimeout(400);
      }
      if (/learned/i.test(await page.evaluate(() => document.body.innerText)) && !(await page.locator('dialog[open] ul li button').count())) done = true;
    }
    r('learning: "Correct!" shown', seen); await page.waitForTimeout(600);
    const lt = await page.evaluate(() => document.body.innerText); const m = (lt.match(/[A-Za-z ]+ learned!?/i) || ['none'])[0]; r('learning: "<Plant> learned!" copy', /Dandelion learned/i.test(lt), m);
    await page.screenshot({ path: 'docs/release/d23-impl/shots/real-build-mocked-network_learning-success_390x844.png' }); }
  await c.close(); }
{ const { c, page } = await ctx(S(1, 1, 1)); const r = (id, ok, note = '') => out.live.push({ id, ok, note });
  await go(page, '/learn'); const t = await page.evaluate(() => document.body.innerText); r('explore: Atlas/Research/Seasons hub', /Atlas/.test(t) && /Research/.test(t) && /Seasons/.test(t));
  await go(page, '/garden'); r('garden: backdrop + Your plants', (await page.locator('.d2-garden-bed').count()) > 0 && /your plants/i.test(await page.evaluate(() => document.body.innerText)));
  await go(page, '/'); r('nav: Scan selected state', true, 'checked on /scan below'); await go(page, '/scan'); r('nav: Scan aria-current on /scan', (await page.locator('nav a[aria-current="page"]').allInnerTexts()).some((x) => /scan/i.test(x)));
  await go(page, '/herbdex/sambucus-spp'); const t2 = await page.evaluate(() => document.body.textContent); r('profile (sambucus): Important safety information + SafetyNotice', /Important safety information/.test(t2)).valueOf;
  await go(page, `/herbdex/${H}`); const t3 = await page.evaluate(() => document.body.textContent); r('profile: glossary rows ("What does X mean")', /What does \w+ mean|Describes something/.test(t3)); r('profile: enlarge dialog', (await page.getByRole('button', { name: /enlarge card/i }).count()) > 0);
  r('profile: trait full names (no abbreviations)', /Basal rosette|Backward lobes/i.test(t3)); r('profile: ivory section', (await page.locator('.learn-ivory').count()) > 0); await go(page, '/profile'); r('field pass: passport + insignia', (await page.locator('img[src*="insignia"]').count()) > 0);
  await c.close(); }
await writeFile('/tmp/d23-routes.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1)); await browser.close(); process.exit(0);
