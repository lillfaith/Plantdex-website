#!/usr/bin/env node
/**
 * V12 scan journey screenshots. REAL build (NEXT_PUBLIC_CAMERA_CAPTURE=on), MOCKED network, fake camera stream.
 * MOCKED-BROWSER (Chromium, not WKWebView). node scripts/qa/v12-scan-shots.mjs <out> <shotsDir>
 * Insets are simulated by rewriting env(safe-area-inset-*) in served CSS (47 top / 34 bottom).
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)(join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright'));
const [OUT, SHOTS] = process.argv.slice(2);
await mkdir(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml' };
createServer(async (req, res) => { let f = join(OUT, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))); try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end('nf'); } }).listen(8821);
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const CAND = { candidates: [{ scientificName: 'Taraxacum officinale', commonName: 'Dandelion', score: 0.82 }, { scientificName: 'Taraxacum erythrospermum', score: 0.1 }], remaining: 9, limit: 10, signedIn: false, provider: 'plantnet' };
for (const [w, h] of [[390, 844], [320, 568]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, permissions: ['camera'] });
  await c.route(/^https?:\/\/(?!127)/, async (r) => { const u = r.request().url(); if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    if (u.includes('identify-plant')) { await new Promise((ok) => setTimeout(ok, 3500)); return r.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(CAND) }); }
    return r.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: '[]' }); });
  await c.route(/^http:\/\/127\.0\.0\.1.*\.css(\?.*)?$/, async (r) => { const resp = await r.fetch(); let t = await resp.text(); t = t.replace(/env\(safe-area-inset-top(?:,\s*0px)?\)/g, '47px').replace(/env\(safe-area-inset-bottom(?:,\s*0px)?\)/g, '34px'); await r.fulfill({ response: resp, body: t }); });
  await c.addInitScript(() => { try { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); localStorage.setItem('plantdex.walkthrough.v1:device', 'done'); } catch {} });
  const p = await c.newPage();
  const shot = (n) => p.screenshot({ path: join(SHOTS, `v12_scan-${n}_${w}x${h}.png`) });
  await p.goto('http://127.0.0.1:8821/scan/'); await p.waitForTimeout(900);
  await shot('1-capture');
  await p.locator('[data-slot-role=primary]').click(); await p.waitForTimeout(500);
  await shot('1b-camera-panel');
  await p.getByRole('button', { name: /open camera|allow|try again/i }).first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(900);
  await p.getByRole('button', { name: /^take photo$/i }).first().click({ timeout: 3000 }).catch((e) => console.log('noshutter', String(e).slice(0, 60))); await p.waitForTimeout(1200);
  await p.evaluate(() => window.scrollTo(0, 0)); await shot('2-review');
  const m = await p.evaluate(() => { const b = document.querySelector('[data-stage-primary]')?.getBoundingClientRect(); return b ? { top: Math.round(b.top), bottom: Math.round(b.bottom), vh: innerHeight, scrollY } : null; });
  console.log(w, 'identify button', JSON.stringify(m), 'intro hidden', await p.evaluate(() => document.querySelector('[data-scan-intro]')?.hidden));
  await p.getByRole('button', { name: /continue with|identify$/i }).first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(700);
  await shot('3-consent');
  // Library path (identify-only) for the processing/result stages: two files through the hidden inputs.
  await p.goto('http://127.0.0.1:8821/scan/'); await p.waitForTimeout(700);
  const inputs = p.locator('input[type=file]');
  const files = [join(OUT, 'reference/dandelion/dandelion-flower-head.webp'), join(OUT, 'cards/thumb/taraxacum-officinale.webp')];
  for (let i = 0; i < 2; i++) await inputs.nth(i).setInputFiles(files[i]);
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /continue with|identify$/i }).first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(500);
  await shot('3b-consent-library');
  await p.getByRole('button', { name: /^send photo/i }).first().click({ timeout: 4000 }).catch((e) => console.log('nosend', String(e).slice(0, 60)));
  await p.waitForTimeout(900); await shot('4-processing');
  await p.waitForTimeout(4500);
  await p.locator('[data-result-headline]').first().scrollIntoViewIfNeeded().catch(() => {});
  await shot('5-result');
  await p.evaluate(() => window.scrollBy(0, 500)); await shot('5b-result-lower');
  await c.close();
}
await b.close(); process.exit(0);
