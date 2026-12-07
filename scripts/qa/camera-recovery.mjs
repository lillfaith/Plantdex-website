#!/usr/bin/env node
/**
 * Real-Chromium check of camera recovery (Deny -> Allow -> Try again). OFFLINE and TEST only: Supabase
 * requests are answered locally, no identifier call is made.
 *
 *   node scripts/qa/camera-recovery.mjs <path-to-out> [port]
 *
 * 1. Camera permission DENIED via context permissions (not a launch flag): load /scan, open the camera,
 *    assert the blocked state shows.
 * 2. grantPermissions(['camera']) with Chromium's fake device (--use-fake-device-for-media-stream),
 *    fire visibilitychange/pageshow/focus, assert the blocked UI clears and a live <video> starts.
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright'));
const OUT = process.argv[2];
const PORT = Number(process.argv[3] ?? 8798);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, ORIGIN).pathname)).replace(/^(\.\.[/\\])+/, '');
  let f = join(OUT, p);
  try {
    if ((await stat(f)).isDirectory()) f = join(f, 'index.html');
    res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' });
    res.end(await readFile(f));
  } catch { res.writeHead(404); res.end('nf'); }
}).listen(PORT, '127.0.0.1');

let failed = 0;
const check = (n, ok, x = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${x ? ' :: ' + x : ''}`); };

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--use-fake-device-for-media-stream'], // NOT --use-fake-ui-for-media-stream: that would auto-allow
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: [] });
await ctx.addInitScript(() => { try { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); } catch {} });
await ctx.route('https://*.supabase.co/**', (r) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' }, body: '[]' }));
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('  pageerror', e.message.slice(0, 160)));
await page.goto(ORIGIN + '/scan/', { waitUntil: 'load' });
await page.waitForTimeout(1500);

// Explicitly deny camera for this origin.
// Context created with permissions: [] already refuses camera; clearPermissions() would reset to 'prompt', which headless Chromium cannot answer (getUserMedia hangs).
const open = page.getByRole('button', { name: /take a photo|add photo|open camera|start camera|use camera/i }).first();
check('an open-camera control exists', (await open.count()) > 0);
if (await open.count()) await open.click();
await page.waitForTimeout(1500);
const blockedText = /blocked|denied|allow .*camera|settings/i;
const body1 = (await page.locator('main').innerText()).slice(0, 4000);
check('denied: blocked/denied state is shown', blockedText.test(body1));
check('denied: no live video', (await page.locator('video').evaluateAll((vs) => vs.filter((v) => v.srcObject).length)) === 0);
check('denied: a Try again control is offered', (await page.getByRole('button', { name: /try again/i }).count()) > 0);

// Allow it (what the person does in Settings), then return to the page.
await ctx.grantPermissions(['camera'], { origin: ORIGIN });
await page.evaluate(() => {
  document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(new Event('focus'));
  window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
});
await page.waitForTimeout(1200);
const retry = page.getByRole('button', { name: /try again|open camera/i }).first(); // after recovery the panel re-arms to a quiet 'Open camera' (no silent auto-start)
if (await retry.count()) { await retry.click(); await page.waitForTimeout(2000); }
const live = await page.locator('video').evaluateAll((vs) => vs.filter((v) => v.srcObject && v.srcObject.getTracks().some((t) => t.readyState === 'live')).length);
check('allowed: a live camera stream starts', live > 0, `live videos=${live}`);
const body2 = (await page.locator('main').innerText()).slice(0, 4000);
check('allowed: the blocked message is gone', !/permission (was )?(denied|blocked)|camera is blocked/i.test(body2));

await browser.close();
server.close();
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
