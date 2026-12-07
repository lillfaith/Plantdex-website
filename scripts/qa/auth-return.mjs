#!/usr/bin/env node
/**
 * Browser check of the First Find auth return. TEST ONLY and OFFLINE: every Supabase request is
 * answered by route interception (no real project, no email, no provider call).
 *
 *   node scripts/qa/auth-return.mjs <path-to-out> [port]
 *
 * `out` must be a static export built with NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co,
 * any anon key, and the camera/consent flags on. Prints one PASS/FAIL line per check and exits
 * non-zero on any FAIL. Playwright is resolved from the global node_modules.
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require(join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright')));
}

const OUT = process.argv[2];
if (!OUT) throw new Error('usage: auth-return.mjs <out-dir> [port]');
const PORT = Number(process.argv[3] ?? 8799);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const REF = process.env.TEST_REF ?? 'vgjehmwcpavflbfhbbrp';
const SB = `https://${REF}.supabase.co`;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.json': 'application/json', '.svg': 'image/svg+xml' };

const server = createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, ORIGIN).pathname)).replace(/^(\.\.[/\\])+/, '');
  let f = join(OUT, p);
  try {
    if ((await stat(f)).isDirectory()) f = join(f, 'index.html');
    res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' });
    res.end(await readFile(f));
  } catch {
    res.writeHead(404);
    res.end('nf');
  }
}).listen(PORT, '127.0.0.1');

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (sub, email) =>
  `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, email, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 36000 })}.sig`;
const userOf = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
const sessionOf = (u) => ({ access_token: jwt(u.id, u.email), refresh_token: 'r-' + u.id, token_type: 'bearer', expires_in: 36000, expires_at: Math.floor(Date.now() / 1000) + 36000, user: userOf(u) });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const json = (route, status, body) => route.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(body) });

/** One mocked Supabase per scenario. */
function backend({ confirm = false } = {}) {
  const users = new Map(); // email -> {id,email,password}
  const calls = { signup: [], recover: [], token: 0, functions: [] };
  let n = 0;
  const add = (email, password) => { const u = { id: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, email, password }; users.set(email, u); return u; };
  const handler = async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const path = url.pathname;
    const body = req.postData() ? JSON.parse(req.postData()) : {};
    if (path === '/auth/v1/token') {
      calls.token++;
      const u = users.get(body.email);
      if (!u || u.password !== body.password) return json(route, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' });
      return json(route, 200, sessionOf(u));
    }
    if (path === '/auth/v1/signup') {
      calls.signup.push(url.searchParams.get('redirect_to'));
      const u = users.get(body.email) ?? add(body.email, body.password);
      return json(route, 200, confirm ? userOf(u) : sessionOf(u));
    }
    if (path === '/auth/v1/recover') { calls.recover.push(url.searchParams.get('redirect_to')); return json(route, 200, {}); }
    if (path === '/auth/v1/user') {
      const tok = (req.headers().authorization ?? '').replace('Bearer ', '');
      const sub = tok.split('.')[1] ? JSON.parse(Buffer.from(tok.split('.')[1], 'base64url').toString()).sub : null;
      const u = [...users.values()].find((x) => x.id === sub);
      if (!u) return json(route, 401, { msg: 'bad jwt' });
      if (req.method() === 'PUT') u.password = body.password ?? u.password;
      return json(route, 200, userOf(u));
    }
    if (path === '/auth/v1/logout') return route.fulfill({ status: 204, headers: CORS });
    if (path.startsWith('/rest/v1/')) {
      if (req.method() === 'GET') return (req.headers().accept ?? '').includes('pgrst.object') ? json(route, 406, { code: 'PGRST116', message: 'none' }) : json(route, 200, []);
      return route.fulfill({ status: 204, headers: CORS });
    }
    if (path.startsWith('/functions/v1/')) { calls.functions.push(path); return json(route, 503, { error: 'mock' }); }
    return json(route, 404, {});
  };
  return { users, calls, add, handler };
}

let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' :: ' + extra : ''}`); };

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
async function fresh(opts = {}, viewport = { width: 390, height: 844 }) {
  const be = backend(opts);
  const ctx = await browser.newContext({ viewport });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('plantdex.welcome.v1:device')) localStorage.setItem('plantdex.welcome.v1:device', 'seen'); } catch {} });
  await ctx.route(`${SB}/**`, be.handler);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  pageerror', e.message.slice(0, 160), process.env.STACK ? (e.stack ?? '').split('\n').slice(1, 4).join(' | ') : ''));
  return { be, ctx, page };
}
const path = (page) => { const u = new URL(page.url()); return u.pathname + u.search; };
const settle = (page, ms = 1500) => page.waitForTimeout(ms);
const hash = (u, type) => `#access_token=${jwt(u.id, u.email)}&refresh_token=r-${u.id}&expires_in=36000&token_type=bearer&type=${type}`;
const storageDump = (page) => page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));

async function signinMode(page) {
  const b = page.getByRole('button', { name: 'I have an account' });
  if (await b.count()) await b.click();
}
async function fill(page, email, password) {
  await page.getByLabel('Email').first().fill(email);
  await page.getByLabel(/^(New p|P)assword$/).first().fill(password);
}

try {
  // 1. Home First Find card (signed out): where does "Sign in to collect" go?
  {
    const { page, ctx } = await fresh();
    await page.goto(ORIGIN + '/', { waitUntil: 'load' });
    await settle(page);
    const link = page.getByRole('link', { name: 'Sign in to collect' }).first();
    const href = await link.getAttribute('href').catch(() => null);
    check('home card sign-in carries returnTo=/scan/', !!href && href.includes('returnTo=%2Fscan%2F'), `href=${href}`);
    await ctx.close();
  }
  // 2. Scan gate -> sign in -> back on /scan with a clean stage
  {
    const { page, be, ctx } = await fresh();
    be.add('a@example.com', 'secret-a1');
    await page.goto(ORIGIN + '/scan/', { waitUntil: 'load' });
    await settle(page);
    const gate = page.locator('[data-scan-collect-gate]').first();
    const href = await gate.getByRole('link').first().getAttribute('href');
    check('scan gate link is /account?returnTo=/scan/', /\/account\/?\?returnTo=%2Fscan%2F/.test(href ?? ''), href);
    await gate.getByRole('link').first().click();
    await page.waitForURL(/\/account\//);
    check('arrives on account with returnTo in URL', path(page).includes('returnTo=%2Fscan%2F'), path(page));
    await signinMode(page);
    await fill(page, 'a@example.com', 'secret-a1');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((u) => u.pathname === '/scan/', { timeout: 8000 }).catch(() => {});
    await settle(page);
    check('sign-in returns to /scan/', new URL(page.url()).pathname === '/scan/', path(page));
    check('returned URL is clean (no returnTo)', !page.url().includes('returnTo'), page.url());
    const gateGone = (await page.locator('[data-scan-collect-gate]').count()) === 0;
    check('scan shows signed-in state (gate gone)', gateGone);
    check('no result/candidates carried over', (await page.locator('[data-scan-outcome], [data-scan-candidate]').count()) === 0);
    const dump = await storageDump(page);
    check('returnTo not persisted to storage', !/returnTo/.test(dump));
    await ctx.close();
  }
  // 3. Sign-up, confirm email ON
  {
    const { page, be, ctx } = await fresh({ confirm: true });
    await page.goto(ORIGIN + '/account/?returnTo=%2Fscan%2F', { waitUntil: 'load' });
    await settle(page);
    // The sign-up form: last Email field in the page
    await page.locator('input[type=email]').first().fill('new@example.com');
    await page.locator('input[type=password]').first().fill('secret-n1');
    await page.getByRole('button', { name: /start collecting/i }).click();
    await settle(page, 800);
    const red = be.calls.signup[0] ?? '';
    check('signup emailRedirectTo carries returnTo', red.includes('returnTo=%2Fscan%2F') || decodeURIComponent(red).includes('returnTo=/scan/'), red);
    check('confirm message shown', (await page.getByText(/check .*confirm/i).count()) > 0);
    // email link in same browser
    const u = be.users.get('new@example.com');
    await page.goto('about:blank');
    await page.goto(ORIGIN + '/account/?returnTo=%2Fscan%2F' + hash(u, 'signup'), { waitUntil: 'load' });
    await page.waitForURL((x) => x.pathname === '/scan/', { timeout: 8000 }).catch(() => {});
    check('confirmation link lands on /scan/', new URL(page.url()).pathname === '/scan/', path(page));
    // link opened without returnTo (other device / stripped by allow-list)
    const c2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await c2.addInitScript(() => { try { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); } catch {} });
    await c2.route(`${SB}/**`, be.handler);
    const p2 = await c2.newPage();
    await p2.goto(ORIGIN + '/account/' + hash(u, 'signup'), { waitUntil: 'load' });
    await p2.waitForTimeout(2000);
    check('confirmation without returnTo stays on /account/ signed in', new URL(p2.url()).pathname === '/account/' && (await p2.getByText('Signed in as').count()) > 0, path(p2));
    await c2.close();
    await ctx.close();
  }
  // 4. Sign-up, confirm OFF
  {
    const { page, ctx } = await fresh({ confirm: false });
    await page.goto(ORIGIN + '/account/?returnTo=%2Fscan%2F', { waitUntil: 'load' });
    await settle(page);
    await page.locator('input[type=email]').first().fill('quick@example.com');
    await page.locator('input[type=password]').first().fill('secret-q1');
    await page.getByRole('button', { name: /start collecting/i }).click();
    await page.waitForURL((x) => x.pathname === '/scan/', { timeout: 8000 }).catch(() => {});
    check('sign-up without confirmation returns to /scan/', new URL(page.url()).pathname === '/scan/', path(page));
    await ctx.close();
  }
  // 5. Password reset
  {
    const { page, be, ctx } = await fresh();
    const u = be.add('r@example.com', 'old-pass-1');
    await page.goto(ORIGIN + '/account/?returnTo=%2Fscan%2F', { waitUntil: 'load' });
    await settle(page);
    await signinMode(page);
    await page.getByRole('button', { name: /forgot/i }).click();
    await page.getByLabel('Email').first().fill('r@example.com');
    await page.getByRole('button', { name: /send reset link/i }).click();
    await settle(page, 800);
    const red = decodeURIComponent(be.calls.recover[0] ?? '');
    check('reset redirectTo is /account/reset/ with returnTo', red.includes('/account/reset/') && red.includes('returnTo=/scan/'), red);
    await page.goto('about:blank');
    await page.goto(ORIGIN + '/account/reset/?returnTo=%2Fscan%2F' + hash(u, 'recovery'), { waitUntil: 'load' });
    await settle(page);
    await page.getByLabel('New password').fill('new-pass-2');
    await page.getByRole('button', { name: /set new password/i }).click();
    await settle(page, 800);
    await page.getByRole('link', { name: /carry on|continue|back to/i }).first().click();
    await page.waitForURL((x) => x.pathname === '/scan/', { timeout: 8000 }).catch(() => {});
    check('reset -> carry on lands on /scan/', new URL(page.url()).pathname === '/scan/', path(page));
    await ctx.close();
  }
  // 6. Cancel / back; 7. refresh mid-flow
  {
    const { page, be, ctx } = await fresh();
    be.add('c@example.com', 'secret-c1');
    await page.goto(ORIGIN + '/scan/', { waitUntil: 'load' });
    await settle(page);
    await page.locator('[data-scan-collect-gate]').first().getByRole('link').first().click();
    await page.waitForURL(/\/account\//);
    await page.goBack();
    await page.waitForURL((x) => x.pathname === '/scan/');
    await settle(page);
    check('back from sign-in returns to a signed-out /scan/', (await page.locator('[data-scan-collect-gate]').count()) > 0);
    await page.goForward();
    await page.waitForURL(/\/account\//);
    await settle(page);
    await page.reload({ waitUntil: 'load' });
    await settle(page);
    check('refresh mid-flow keeps returnTo in the URL', path(page).includes('returnTo=%2Fscan%2F'), path(page));
    await signinMode(page);
    await fill(page, 'c@example.com', 'secret-c1');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((x) => x.pathname === '/scan/', { timeout: 8000 }).catch(() => {});
    check('sign-in after refresh still returns to /scan/', new URL(page.url()).pathname === '/scan/', path(page));
    // 8. per-account isolation: sign out, sign in as someone else with NO returnTo
    be.add('d@example.com', 'secret-d1');
    await page.goto(ORIGIN + '/profile/', { waitUntil: 'load' });
    await settle(page);
    await page.getByRole('button', { name: /sign out/i }).first().click().catch(() => {});
    await settle(page, 800);
    await page.goto(ORIGIN + '/account/', { waitUntil: 'load' });
    await settle(page);
    await signinMode(page);
    await fill(page, 'd@example.com', 'secret-d1');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await settle(page, 2500);
    check('second account without returnTo stays on /account/ (no leaked target)', new URL(page.url()).pathname === '/account/', path(page));
    await ctx.close();
  }
  // 8b. modes: default for a First Find arrival, URL keeps the choice over a refresh, focus moves
  {
    const { page, ctx } = await fresh();
    await page.goto(ORIGIN + '/account/?returnTo=%2Fscan%2F', { waitUntil: 'load' });
    await settle(page);
    check('First Find arrival defaults to create-account with "Start collecting"', (await page.getByRole('button', { name: 'Start collecting' }).count()) === 1 && (await page.locator('[data-auth-mode=create]').count()) === 1);
    await page.getByRole('button', { name: 'I have an account' }).click();
    check('mode switch moves focus into the form', await page.evaluate(() => !!document.activeElement && document.activeElement.closest('[data-auth-mode=signin]') !== null && document.activeElement.tagName !== 'BODY'));
    await page.reload({ waitUntil: 'load' });
    await settle(page);
    check('refresh keeps the chosen mode and returnTo', (await page.locator('[data-auth-mode=signin]').count()) === 1 && path(page).includes('returnTo=%2Fscan%2F'), path(page));
    await page.goto(ORIGIN + '/account/', { waitUntil: 'load' });
    await settle(page);
    check('plain /account defaults to sign-in', (await page.locator('[data-auth-mode=signin]').count()) === 1);
    await ctx.close();
  }
  // 8c. local progress offer: skipping it still carries on to returnTo
  {
    const { page, be, ctx } = await fresh();
    be.add('s@example.com', 'secret-s1');
    await ctx.addInitScript(() => {
      try {
        if (!localStorage.getItem('plantdex.sightings.v1') && !sessionStorage.getItem('seeded')) {
          sessionStorage.setItem('seeded', '1');
          localStorage.setItem('plantdex.sightings.v1', JSON.stringify([{ id: 'sighting_1_a', herbId: 'taraxacum-officinale', date: '2026-12-01', notes: 'x', createdAt: '2026-12-01T00:00:00.000Z' }]));
        }
      } catch {}
    });
    await page.goto(ORIGIN + '/account/?returnTo=%2Fscan%2F', { waitUntil: 'load' });
    await settle(page);
    await signinMode(page);
    await fill(page, 's@example.com', 'secret-s1');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await settle(page, 2500);
    const dlg = page.getByRole('dialog');
    const offered = (await dlg.count()) > 0 && (await dlg.isVisible().catch(() => false));
    if (offered) {
      await dlg.getByRole('button', { name: /skip|not now|no thanks/i }).click();
      await page.waitForURL((x) => x.pathname === '/scan/', { timeout: 6000 }).catch(() => {});
    }
    check('import offer skipped -> still carries on to /scan/', offered && new URL(page.url()).pathname === '/scan/', `offered=${offered} ${path(page)}`);
    await ctx.close();
  }
  // 9. hostile returnTo
  {
    const { page, be, ctx } = await fresh();
    be.add('h@example.com', 'secret-h1');
    for (const bad of ['https%3A%2F%2Fevil.example%2F', '%2F%2Fevil.example', 'javascript%3Aalert(1)', '%2Fadmin%2F']) {
      await page.goto(ORIGIN + '/account/?returnTo=' + bad, { waitUntil: 'load' });
      await settle(page, 700);
      await signinMode(page);
      await fill(page, 'h@example.com', 'secret-h1');
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await settle(page, 1800);
      check(`hostile returnTo ${bad} is ignored`, new URL(page.url()).origin === ORIGIN && new URL(page.url()).pathname === '/account/', page.url());
      await page.evaluate(() => localStorage.clear());
      await page.context().clearCookies();
      await page.evaluate(() => localStorage.setItem('plantdex.welcome.v1:device', 'seen'));
    }
    await ctx.close();
  }
  // 9b. keyboard open (short viewport): the focused field is above the fixed nav
  {
    const { page, ctx } = await fresh({}, { width: 320, height: 300 });
    await page.goto(ORIGIN + '/account/?returnTo=%2Fscan%2F', { waitUntil: 'load' });
    await settle(page);
    await page.locator('input[type=password]').first().focus();
    await settle(page, 400);
    const r = await page.evaluate(() => {
      const el = document.activeElement.getBoundingClientRect();
      const nav = [...document.querySelectorAll('nav')].find((e) => getComputedStyle(e).position === 'fixed' && Math.abs(e.getBoundingClientRect().bottom - window.innerHeight) < 2);
      const n = nav ? nav.getBoundingClientRect() : null;
      return { top: el.top, bottom: el.bottom, navTop: n ? n.top : window.innerHeight, vh: window.innerHeight };
    });
    check('keyboard-open: password field fully visible and clear of the nav', r.top >= 0 && r.bottom <= r.navTop, JSON.stringify(r));
    await ctx.close();
  }
  // 10. small viewport: focus/scroll
  for (const vp of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
    const { page, ctx } = await fresh({}, vp);
    await page.goto(ORIGIN + '/account/?returnTo=%2Fscan%2F', { waitUntil: 'load' });
    await settle(page);
    const noHScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    check(`no horizontal scroll at ${vp.width}x${vp.height}`, noHScroll);
    const input = page.locator('input[type=email]').first();
    await input.focus();
    const vis = await input.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; });
    check(`focused email field is visible at ${vp.width}x${vp.height}`, vis);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
