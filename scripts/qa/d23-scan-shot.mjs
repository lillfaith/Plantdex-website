#!/usr/bin/env node
/** Mocked identify result screenshot (library photos, lookup path). REAL build, MOCKED network. node scripts/qa/d23-scan-shot.mjs <out> <shotsDir> */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)(join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright'));
const [OUT, SHOTS] = process.argv.slice(2);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain' };
createServer(async (req, res) => { let f = join(OUT, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))); try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end('nf'); } }).listen(8820);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
for (const [w, h] of [[390, 844], [320, 568]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await c.route(/^https?:\/\/(?!127)/, async (r) => { const u = r.request().url(); if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    if (u.includes('identify-plant')) return r.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify({ candidates: [{ scientificName: 'Taraxacum officinale', commonName: 'Dandelion', score: 0.82 }, { scientificName: 'Taraxacum erythrospermum', score: 0.1 }], remaining: 9, limit: 10, signedIn: false, provider: 'plantnet' }) });
    return r.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: '[]' }); });
  await c.addInitScript(() => { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); });
  const p = await c.newPage(); await p.goto('http://127.0.0.1:8820/scan/'); await p.waitForTimeout(900);
  const inputs = p.locator('input[type=file]'); const n = await inputs.count();
  const files = [join(OUT, 'reference/dandelion/dandelion-flower-head.webp'), join(OUT, 'cards/thumb/taraxacum-officinale.webp')];
  for (let i = 0; i < Math.min(n, 2); i++) await inputs.nth(i).setInputFiles(files[i]);
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: /continue with/i }).first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(600);
  for (const cb of await p.getByRole('checkbox').all()) await cb.check().catch(() => {});
  await p.screenshot({ path: '/tmp/consent.png' });
  await p.getByRole('button', { name: /identify|continue|send/i }).first().click({ timeout: 5000 }).catch((e) => console.log('noidentify', String(e).slice(0, 80)));
  await p.waitForTimeout(2500);
  console.log(w, 'compare', await p.locator('[data-scan-compare]').count(), /Your photo/.test(await p.evaluate(() => document.body.innerText)), /Card artwork/.test(await p.evaluate(() => document.body.innerText)));
  await p.locator('[data-scan-compare], [aria-label*="dentification result"], h4').first().scrollIntoViewIfNeeded().catch(() => {});
  await p.screenshot({ path: join(SHOTS, `real-build-mocked-network_scan-result_${w}x${h}.png`) });
  await c.close();
}
await b.close(); process.exit(0);
