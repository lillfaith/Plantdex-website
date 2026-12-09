import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)(join('/opt/node22/lib/node_modules', 'playwright'));
const OUT = '/tmp/wt-media/out', SH = '/tmp/mk/raw';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
createServer(async (req, res) => { let f = join(OUT, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))); try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end('nf'); } }).listen(8933);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const T = '2026-11-20T10:00:00.000Z', T2 = '2026-12-05T10:00:00.000Z';
const D = ['taraxacum-officinale','plantago-major','trifolium-pratense','achillea-millefolium','mentha-canadensis','sambucus-spp','urtica-dioica','viola-sororia','rosa-spp','monarda-fistulosa','hypericum-perforatum','melissa-officinalis','nepeta-cataria','stellaria-media','prunella-vulgaris','fragaria-virginiana','verbascum-thapsus','cichorium-intybus'];
const L = D.slice(0, 7), M = D.slice(0, 3);
const mk = (d, l, m) => ({ version: 3, discoveries: Object.fromEntries(d.map((k, i) => [k, i % 2 ? T : T2])), learned: Object.fromEntries(l.map((k) => [k, T])), mastered: Object.fromEntries(m.map((k) => [k, T])), research: {}, achievements: {} });
const FULL = mk(D, L, M), LEARNED = mk(D.slice(0, 12), D.slice(0, 5), D.slice(0, 1)), NEW = mk(['taraxacum-officinale'], [], []);
const COTD = { day: '2026-12-09', herb_id: 'plantago-major', reward: 50, completed: false, resets_at: '2026-12-10T00:00:00Z', payouts_enabled: true };
const JOBS = [
 ['home', '/', FULL], ['home-new', '/', NEW], ['collection', '/herbdex/', FULL], ['garden', '/garden/', FULL],
 ['card-learned', '/herbdex/taraxacum-officinale/', LEARNED], ['card-mastered', '/herbdex/taraxacum-officinale/', FULL],
 ['card-stage', '/herbdex/trifolium-pratense/', LEARNED], ['home-cotd', '/', FULL], ['celebration', '/qa-celebration/?p=first', NEW], ['quests', '/quests/', FULL], ['learn', '/learn/', FULL], ['profile', '/profile/', FULL],
];
const only = process.argv.slice(2);
for (const [name, path, st] of JOBS) {
  if (only.length && !only.includes(name)) continue;
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await c.route(/^https?:\/\/(?!127)/, (r) => { const u = r.request().url(); const hdr = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' };
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: hdr });
    if (u.includes('/rpc/card_of_the_day')) return r.fulfill({ status: 200, headers: hdr, body: JSON.stringify(COTD) });
    return r.fulfill({ status: 200, headers: hdr, body: '[]' }); });
  await c.route(/^http:\/\/127\.0\.0\.1.*\.css(\?.*)?$/, async (r) => { const resp = await r.fetch(); let t = await resp.text(); t = t.replace(/env\(safe-area-inset-top(?:,\s*0px)?\)/g, '47px').replace(/env\(safe-area-inset-bottom(?:,\s*0px)?\)/g, '34px'); await r.fulfill({ response: resp, body: t }); });
  await c.addInitScript((s) => { try { localStorage.setItem('plantdex.welcome.v1:device', 'seen'); localStorage.setItem('plantdex.walkthrough.v1:device', 'done'); localStorage.setItem('plantdex.herbdex.v1', JSON.stringify(s)); } catch {} }, st);
  const p = await c.newPage();
  await p.goto(`http://127.0.0.1:8933${path}`); await p.waitForTimeout(2200);
  await p.addStyleTag({content:'.earned-card{display:none!important}'});
  const nn=p.getByRole('button',{name:/not now/i}); if(await nn.count()){await nn.first().click().catch(()=>{});await p.waitForTimeout(500);}
  if (name==='card-stage') { await p.evaluate(()=>{const e=document.querySelector('section[aria-label$="overview"]'); if(e){window.scrollTo(0,e.getBoundingClientRect().top+scrollY-130);}}); await p.waitForTimeout(500); }
  if (name==='home-cotd') { await p.evaluate(()=>{const e=[...document.querySelectorAll('*')].find(x=>x.children.length<6&&/coins/.test(x.textContent||'')&&/Card of the day/i.test(x.parentElement?.textContent||'')); const t=document.body.innerText.indexOf('Card of the Day'); const h=[...document.querySelectorAll('h2,h3,p,span')].find(x=>/card of the day/i.test(x.textContent)&&x.children.length===0); if(h){window.scrollTo(0,h.getBoundingClientRect().top+scrollY-110);}}); await p.waitForTimeout(500); }
  await p.screenshot({ path: `${SH}/${name}.png` });
  await p.screenshot({ path: `${SH}/${name}-full.png`, fullPage: true });
  console.log(name, await p.evaluate(() => document.documentElement.scrollHeight));
  await c.close();
}
await b.close(); process.exit(0);
