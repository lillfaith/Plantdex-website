import { serve, launch } from './lib.mjs';
export { serve, launch };
export const REF = 'vgjehmwcpavflbfhbbrp';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const json = (route, status, body) => route.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(body) });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
export const USER = { id: '00000000-0000-4000-8000-000000000001', email: 'player@example.com', password: 'password123' };
const jwt = () => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER.id, email: USER.email, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 360000 })}.sig`;
const userObj = () => ({ id: USER.id, aud: 'authenticated', role: 'authenticated', email: USER.email, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
export const session = () => ({ access_token: jwt(), refresh_token: 'r-1', token_type: 'bearer', expires_in: 360000, expires_at: Math.floor(Date.now() / 1000) + 360000, user: userObj() });
export const CAND = {
  dandelion: { scientificName: 'Taraxacum officinale', commonName: 'Common dandelion', score: 0.86, gbifId: '3162360' },
  plantain: { scientificName: 'Plantago major', commonName: 'Greater plantain', score: 0.33, gbifId: '5385041' },
  clover: { scientificName: 'Trifolium repens', commonName: 'White clover', score: 0.31 },
  weak: { scientificName: 'Taraxacum officinale', commonName: 'Common dandelion', score: 0.09 },
  offdeck: { scientificName: 'Capsella rubella', commonName: 'Pink shepherd\'s purse', score: 0.7 },
};
/** state: {identify: ()=>({status,body}), claim: {...}, tables:{}} */
export function makeBackend(opts = {}) {
  const st = { identify: opts.identify ?? (() => ({ status: 200, body: { candidates: [] } })), claim: opts.claim ?? { ok: true, status: 'claimed' }, tables: opts.tables ?? {}, log: [], rules: opts.rules ?? { enforcing: true }, openSession: opts.openSession ?? { ok: true, session_id: 'sess-1', nonce: 'nonce-1', min_capture_ms: 0 } };
  st.handler = async (route) => {
    const req = route.request(); const url = new URL(req.url());
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const p = url.pathname; let body = {}; try { body = req.postData() && !(req.headers()['content-type'] || '').includes('multipart') ? JSON.parse(req.postData()) : {}; } catch {}
    st.log.push(req.method() + ' ' + p);
    if (p === '/auth/v1/token') return json(route, body.password === USER.password ? 200 : 400, body.password === USER.password ? session() : { error: 'invalid_grant', msg: 'Invalid login credentials' });
    if (p === '/auth/v1/signup') return json(route, 200, session());
    if (p === '/auth/v1/user') return json(route, 200, userObj());
    if (p === '/auth/v1/logout') return route.fulfill({ status: 204, headers: CORS });
    if (p.startsWith('/rest/v1/rpc/')) {
      const fn = p.split('/').pop();
      if (fn === 'open_capture_session') return json(route, 200, st.openSession);
      if (fn === 'claim_discovery') { const c = typeof st.claim === 'function' ? st.claim() : st.claim; return json(route, 200, c); }
      if (fn === 'discovery_rules') return json(route, 200, st.rules);
      if (fn === 'confirm_scan') return json(route, 200, true);
      if (fn === 'leaderboard_standings') return json(route, 200, []);
      return json(route, 404, { code: 'PGRST202', message: 'nf' });
    }
    if (p.startsWith('/rest/v1/')) {
      const t = p.split('/').pop();
      if (req.method() === 'GET') { const rows = st.tables[t] ?? []; return (req.headers().accept ?? '').includes('pgrst.object') ? (rows[0] ? json(route, 200, rows[0]) : json(route, 406, { code: 'PGRST116', message: 'none' })) : json(route, 200, rows); }
      if (req.method() === 'POST') { const rows = Array.isArray(body) ? body : [body]; (st.tables[t] ??= []).push(...rows); return route.fulfill({ status: 201, headers: { ...CORS, 'content-type': 'application/json' }, body: '[]' }); }
      return route.fulfill({ status: 204, headers: CORS });
    }
    if (p.startsWith('/functions/v1/identify-plant')) { const r = await st.identify(); return json(route, r.status, r.body); }
    if (p.startsWith('/functions/v1/')) return json(route, 503, { error: 'mock' });
    return json(route, 404, {});
  };
  return st;
}
export async function newCtx(browser, st, { signedIn = false, w = 390, h = 844, dpr = 1, welcome = true, extraInit = null, camera = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, permissions: camera ? ['camera'] : [], isMobile: false, hasTouch: false });
  await ctx.addInitScript(({ signedIn, welcome, sess, ref }) => {
    try { if (welcome) { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); } } catch {}
    try { if (signedIn) localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(sess)); } catch {}
  }, { signedIn, welcome, sess: session(), ref: REF });
  if (extraInit) await ctx.addInitScript({ content: extraInit });
  await ctx.route(`https://${REF}.supabase.co/**`, st.handler);
  return ctx;
}
