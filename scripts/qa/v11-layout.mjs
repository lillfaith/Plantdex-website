#!/usr/bin/env node
/**
 * V1.1 native layout audit. REAL build, MOCKED network, MOCKED-BROWSER (Chromium, not WKWebView).
 * node scripts/qa/v11-layout.mjs <out> [port] [--shots dir]
 * For every exported top-level route at 390x844 and 320x568 (and 320x568 with 200% root text):
 *  - the document may not be wider than the viewport, MEASURED WITH THE ROOT CLIP REMOVED so a hidden
 *    offender still fails (the clip is a safety net, not the fix);
 *  - the bottom nav must end inside the viewport and every nav item must be inside the width.
 * V12: env() safe-area terms are rewritten to fixed pixel insets (47 top / 34 bottom) in served CSS, and the
 * page is scrolled while hit-testing the top inset: only the status-bar scrim may be there. Exit code 1 on any failure.
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat, readdir, mkdir } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright'));
const args = process.argv.slice(2);
const shotsAt = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const [OUT, PORT_ = '8811'] = args.filter((a) => a !== '--shots' && a !== shotsAt);
const PORT = Number(PORT_); const ORIGIN = `http://127.0.0.1:${PORT}`;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.json': 'application/json', '.svg': 'image/svg+xml' };
createServer(async (req, res) => { let f = join(OUT, normalize(decodeURIComponent(new URL(req.url, ORIGIN).pathname))); try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end('nf'); } }).listen(PORT, '127.0.0.1');
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const routes = [];
for (const e of await readdir(OUT, { withFileTypes: true })) if (e.isDirectory() && !e.name.startsWith('_') && !e.name.startsWith('__')) { try { await stat(join(OUT, e.name, 'index.html')); routes.push('/' + e.name + '/'); } catch {} }
routes.unshift('/');
const SAT = 47, SAB = 34; // iPhone 14/15 insets
const sizes = [[390, 844, 1], [320, 568, 1], [320, 568, 2]];
let failures = 0; if (shotsAt) await mkdir(shotsAt, { recursive: true });
for (const [w, h, zoom] of sizes) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '[]' }));
  // V12: Chromium cannot fake env(); rewrite the inset terms in served CSS so the real rules run with real-device insets.
  await c.route(/^http:\/\/127\.0\.0\.1.*\.css(\?.*)?$/, async (r) => { const resp = await r.fetch(); let t = await resp.text(); t = t.replace(/env\(safe-area-inset-top(?:,\s*0px)?\)/g, `${SAT}px`).replace(/env\(safe-area-inset-bottom(?:,\s*0px)?\)/g, `${SAB}px`); await r.fulfill({ response: resp, body: t }); });
  await c.addInitScript(() => { try { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); localStorage.setItem('plantdex.walkthrough.v1:device', 'done'); } catch {} });
  const page = await c.newPage();
  for (const r of routes) {
    await page.goto(ORIGIN + r, { waitUntil: 'load' }); await page.waitForTimeout(500);
    if (zoom === 2) await page.addStyleTag({ content: 'html{font-size:200% !important}' });
    const m = await page.evaluate(() => {
      const root = document.documentElement; const prev = [root.style.overflowX, document.body.style.overflowX];
      root.style.setProperty('overflow-x', 'visible', 'important'); document.body.style.setProperty('overflow-x', 'visible', 'important');
      const vw = root.clientWidth; const sw = Math.max(root.scrollWidth, document.body.scrollWidth);
      const wide = [];
      for (const el of document.querySelectorAll('body *')) {
        if (el.closest('[data-site-decor],[data-scroll-x],.overflow-x-auto,.overflow-x-scroll')) continue;
        const b = el.getBoundingClientRect(); if (b.width && b.right > vw + 1 && getComputedStyle(el).position !== 'fixed') { wide.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} right=${Math.round(b.right)}`); if (wide.length > 3) break; }
      }
      root.style.overflowX = prev[0]; document.body.style.overflowX = prev[1];
      const nav = document.querySelector('.nav-bar'); const nb = nav?.getBoundingClientRect();
      const items = [...document.querySelectorAll('.nav-bar a')].map((a) => a.getBoundingClientRect());
      return { vw, sw, wide, navBottom: nb ? Math.round(nb.bottom) : null, navVisible: !!nb && getComputedStyle(nav).display !== 'none', itemsOut: items.filter((b) => b.right > vw + 1 || b.left < -1).length, vh: innerHeight, top: document.body.getBoundingClientRect().top };
    });
    // V12: scroll down and assert nothing but the scrim (body/html) is hit-testable inside the top inset.
    const under = await page.evaluate(async (sat) => {
      const bad = []; const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      for (const y of [0, 120, 400, 900, max]) {
        window.scrollTo(0, Math.min(y, max)); await new Promise((r) => setTimeout(r, 60));
        for (let py = 1; py < sat; py += 8) for (const px of [8, innerWidth / 2, innerWidth - 8]) {
          const el = document.elementFromPoint(px, py);
          if (el && el !== document.body && el !== document.documentElement) bad.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)}@scroll${Math.round(scrollY)},${Math.round(px)}x${py}`);
        }
      }
      window.scrollTo(0, 0); return bad.slice(0, 3);
    }, SAT);
    if (under.length) { failures++; console.log(`FAIL under-status-bar ${w}x${h} ${r} ${under.join(' | ')}`); }
    const bad = m.sw > m.vw + 1 || (m.navVisible && (m.navBottom > m.vh + 1 || m.itemsOut > 0));
    // 200% root text is ADVISORY (reported, not failing): Capacitor does not scale rem, only Safari text zoom does.
    const advisory = zoom === 2;
    if (bad && !advisory) failures++;
    console.log(`${bad ? (advisory ? 'WARN' : 'FAIL') : 'ok  '} ${w}x${h}${zoom === 2 ? ' 200%' : ''} ${r} scrollW=${m.sw}/${m.vw} nav=${m.navBottom}/${m.vh} out=${m.itemsOut} ${m.wide.join(' | ')}`);
    if (shotsAt && zoom === 1 && w === 390) await page.screenshot({ path: join(shotsAt, `${r.replace(/\//g, '_') || '_home'}.png`) });
  }
  await c.close();
}
await browser.close(); process.exit(failures ? 1 : 0);
