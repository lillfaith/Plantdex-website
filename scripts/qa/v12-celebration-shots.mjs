#!/usr/bin/env node
/**
 * V12 celebration stage screenshots against a build that contains the TEMPORARY /qa-celebration harness
 * (the REAL DiscoveryCelebration inside the REAL dialog). Copy scripts/qa/v12-celebration-harness.page.tsx.txt to src/app/qa-celebration/page.tsx for the build, and delete it afterwards: it is never committed.
 * MOCKED-BROWSER. node scripts/qa/v12-celebration-shots.mjs <out> <shotsDir>
 * Also asserts nothing is drawn inside the top inset and that every stage's footer action is on screen.
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)(join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright'));
const [OUT, SHOTS] = process.argv.slice(2);
await mkdir(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml' };
createServer(async (req, res) => { let f = join(OUT, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))); try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end('nf'); } }).listen(8822);
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let failures = 0;
for (const [w, h, zoom] of [[390, 844, 1], [320, 568, 1], [320, 568, 2]]) {
  for (const preset of ['first', 'later', 'heavy', 'field']) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await c.route(/^https?:\/\/(?!127)/, (r) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '[]' }));
    await c.route(/^http:\/\/127\.0\.0\.1.*\.css(\?.*)?$/, async (r) => { const resp = await r.fetch(); let t = await resp.text(); t = t.replace(/env\(safe-area-inset-top(?:,\s*0px)?\)/g, '47px').replace(/env\(safe-area-inset-bottom(?:,\s*0px)?\)/g, '34px'); await r.fulfill({ response: resp, body: t }); });
    // The harness mounts the REAL celebration, so the COMMITTED collection must match what the preset claims was just found (a real confirm commits first).
    const FOUND = { first: ['taraxacum-officinale'], later: ['taraxacum-officinale', 'plantago-major'], heavy: ['taraxacum-officinale', 'plantago-major'], field: ['taraxacum-officinale'] }[preset];
    await c.addInitScript((found) => { try { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); localStorage.setItem('plantdex.walkthrough.v1:device', 'done'); const t = '2026-11-01T10:00:00.000Z'; localStorage.setItem('plantdex.herbdex.v1', JSON.stringify({ version: 1, discoveries: Object.fromEntries(found.map((k) => [k, t])), learned: {}, mastered: {}, research: {}, achievements: {} })); } catch {} }, FOUND);
    const p = await c.newPage();
    await p.goto(`http://127.0.0.1:8822/qa-celebration/?p=${preset}`); await p.waitForTimeout(1800);
    if (zoom === 2) await p.addStyleTag({ content: 'html{font-size:200% !important}' });
    for (let i = 0; i < 6; i++) {
      const step = await p.evaluate(() => document.querySelector('[data-celebration-step]')?.getAttribute('data-celebration-step'));
      await p.waitForTimeout(500);
      const m = await p.evaluate((sat) => {
        const f = document.querySelector('[data-celebration-destinations]')?.getBoundingClientRect();
        const body = document.querySelector('.pd-cel-body');
        const topEls = [];
        for (let y = 1; y < sat; y += 8) for (const x of [8, innerWidth / 2, innerWidth - 8]) { const el = document.elementFromPoint(x, y); if (el && el.closest('.pd-cel') && !el.classList.contains('pd-cel') && !el.classList.contains('d2-spark')) topEls.push(el.className); }
        return { footBottom: f ? Math.round(f.bottom) : null, vh: innerHeight, scroll: body ? body.scrollHeight - body.clientHeight : 0, topEls: topEls.length, wide: document.documentElement.scrollWidth > innerWidth + 1 };
      }, 47);
      const bad = m.footBottom === null || m.footBottom > m.vh - 34 + 1 || m.topEls > 0;
      if (bad && zoom === 1) failures++;
      console.log(`${bad ? (zoom === 1 ? 'FAIL' : 'WARN') : 'ok  '} ${w}x${h}${zoom === 2 ? ' 200%' : ''} ${preset}/${step} foot=${m.footBottom}/${m.vh} bodyScroll=${m.scroll} inTopInset=${m.topEls}`);
      if (zoom === 1 || preset === 'first') await p.screenshot({ path: join(SHOTS, `v12_celebration-${preset}-${step}_${w}x${h}${zoom === 2 ? '-200' : ''}.png`) });
      const next = p.locator('[data-celebration-primary=next]');
      if (await next.count()) await next.click(); else break;
      await p.waitForTimeout(400);
    }
    await c.close();
  }
}
await b.close(); process.exit(failures ? 1 : 0);
