#!/usr/bin/env node
/**
 * restore/final: one readable screenshot per screen/state at 390x844 and 320x568 (and 200% text where marked).
 * REAL build, MOCKED network, MOCKED-BROWSER. node scripts/qa/restore-final-shots.mjs <out> <shotsDir> [port]
 * Seeds localStorage only. env(safe-area-inset-*) is rewritten to 47px top / 34px bottom in the served CSS.
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { createHash } from 'node:crypto';
const { chromium } = createRequire(import.meta.url)(join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright'));
const [OUT, SHOTS, PORT = '8911'] = process.argv.slice(2);
await mkdir(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml' };
createServer(async (req, res) => { let f = join(OUT, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))); try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end('nf'); } }).listen(Number(PORT));
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const seen = new Map();
const T = '2026-11-01T10:00:00.000Z';
const mk = (d, l, m) => ({ version: 3, discoveries: Object.fromEntries(d.map((k) => [k, T])), learned: Object.fromEntries(l.map((k) => [k, T])), mastered: Object.fromEntries(m.map((k) => [k, T])), research: {}, achievements: {} });
const DAN = 'taraxacum-officinale';
const STATES = {
  zero: null,
  six: mk([DAN, 'plantago-major', 'trifolium-pratense', 'achillea-millefolium', 'mentha-spicata', 'sambucus-nigra'], [DAN, 'plantago-major'], [DAN]),
  found: mk([DAN], [], []),
  learned: mk([DAN], [DAN], []),
  mastered: mk([DAN], [DAN], [DAN]),
};
// [name, path, state, text200]
const JOBS = [
  ['home-new', '/', 'zero', 1], ['home-returning', '/', 'six', 1],
  ['home-found', '/', 'found', 0], ['home-learned', '/', 'learned', 0], ['home-mastered', '/', 'mastered', 0],
  ['collection-empty', '/herbdex/', 'zero', 1], ['collection-populated', '/herbdex/', 'six', 1],
  ['profile-discovered', `/herbdex/${DAN}/`, 'found', 0], ['profile-learned', `/herbdex/${DAN}/`, 'learned', 0], ['profile-mastered', `/herbdex/${DAN}/`, 'mastered', 0],
  ['garden-empty', '/garden/', 'zero', 1], ['garden-populated', '/garden/', 'six', 1],
  ['explore', '/learn/', 'six', 1], ['seed-shelf', '/seed-shelf/', 'six', 0], ['journal', '/journal/', 'six', 0],
  ['player-profile', '/profile/', 'six', 0], ['field-board', '/leaderboard/', 'six', 0],
  ['expansion-draft-profile', '/herbdex/eupatorium-perfoliatum/', 'six', 0], ['collections-bar', '/herbdex/', 'six', 0],
];
for (const [w, h] of [[390, 844], [320, 568]]) for (const [name, path, state, t200] of JOBS) for (const zoom of t200 ? [1, 2] : [1]) {
  if (zoom === 2 && w === 390) continue;
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await c.route(/^https?:\/\/(?!127)/, (r) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '[]' }));
  await c.route(/^http:\/\/127\.0\.0\.1.*\.css(\?.*)?$/, async (r) => { const resp = await r.fetch(); let t = await resp.text(); t = t.replace(/env\(safe-area-inset-top(?:,\s*0px)?\)/g, '47px').replace(/env\(safe-area-inset-bottom(?:,\s*0px)?\)/g, '34px'); await r.fulfill({ response: resp, body: t }); });
  await c.addInitScript(([st]) => { try { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); localStorage.setItem('plantdex.walkthrough.v1:device', 'done'); if (st) localStorage.setItem('plantdex.herbdex.v1', JSON.stringify(st)); } catch {} }, [STATES[state]]);
  const p = await c.newPage();
  await p.goto(`http://127.0.0.1:${PORT}${path}`); await p.waitForTimeout(1400);
  if (zoom === 2) await p.addStyleTag({ content: 'html{font-size:200% !important}' });
  // A plant profile's states differ in the character panel (stage ribbon, growth word, next action), which sits below the card; at 320x568 the top of the
  // page is the same card in every state, which is how three different states once produced byte-identical files. Frame the panel instead.
  if (name.startsWith('profile-')) { await p.addStyleTag({ content: '.earned-card{display:none!important}' }); await p.evaluate(() => document.querySelector('section[aria-label$="overview"]')?.scrollIntoView({ block: 'start' })); await p.waitForTimeout(300); }
  let barShown = true;
  if (name === 'collections-bar') { barShown = await p.evaluate(() => { const el = document.querySelector('[data-testid="expansion-section"]'); el?.scrollIntoView({ block: 'start' }); return !!el; }); await p.waitForTimeout(300); }
  const tag = `${name}_${w}${zoom === 2 ? '-200' : ''}`;
  const buf = await p.screenshot({ path: join(SHOTS, `${tag}.png`) });
  const hash = createHash('sha1').update(buf).digest('hex'); const key = `${w}/${zoom}/${hash}`;
  if (name === 'collections-bar' && !barShown) console.log(`NOTE ${tag}: the Collections bar is not rendered in this build (expansion draft gating is off), so this state equals collection-populated by design`);
  else if (seen.has(key)) console.log(`DUP  ${tag} is byte-identical to ${seen.get(key)} (a state was not seeded or not framed)`);
  seen.set(key, tag);
  if (['home-new', 'home-returning', 'collection-populated', 'profile-mastered', 'player-profile', 'garden-populated', 'explore', 'collections-bar'].includes(name) && zoom === 1) await p.screenshot({ path: join(SHOTS, `${tag}-full.png`), fullPage: true });
  if (name.startsWith('home-') && name !== 'home-new') { const r = await p.evaluate(() => { const b = document.querySelector('[data-returning-home] .rh-btn')?.getBoundingClientRect(); const n = document.querySelector('.nav-bar')?.getBoundingClientRect(); return b && n ? { bottom: Math.round(b.bottom), top: Math.round(b.top), nav: Math.round(n.top) } : null; }); console.log(`${r && r.bottom <= r.nav ? 'ACTION-VISIBLE' : 'ACTION-CLIPPED'} ${tag} ${JSON.stringify(r)}`); }
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(`${over > 1 ? 'OVER' : 'ok  '} ${tag} overflow=${over}`);
  await c.close();
}
await b.close(); process.exit(0);
