import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const M = '/tmp/wt-media/out/_next/static/media/';
const FONT = `@font-face{font-family:Fraunces;font-weight:100 900;src:url(file://${M}03bda585a99c6450-s.p.3wmv5ne0imlbe.woff2)}@font-face{font-family:Outfit;font-weight:100 900;src:url(file://${M}1b99372b3eaef0c8-s.p.1gsd1jahc5dg_.woff2)}`;
const SPARK = [[80,60,'g',22],[1190,70,'p',18],[1000,40,'l',14],[250,580,'g',16],[1100,590,'p',20],[60,720,'l',16],[1240,800,'g',18],[40,1300,'p',14],[1255,1500,'l',16],[55,2100,'g',20],[1235,2250,'p',16]];
const sp = SPARK.map(([x,y,c,s])=>`<i class="sp ${c}" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px"></i>`).join('');
const CSS = `${FONT}
*{box-sizing:border-box;margin:0}
body{width:1320px;height:2868px;overflow:hidden;background:#170D2B;position:relative;font-family:Outfit,sans-serif}
.bg{position:absolute;inset:0;background:radial-gradient(ellipse 900px 700px at 50% 22%,#3a1f66 0%,rgba(58,31,102,0) 70%),radial-gradient(ellipse 800px 600px at 80% 95%,#4a2358 0%,rgba(74,35,88,0) 70%)}
.sp{position:absolute;display:block}.sp.g{background:#E8CF8E}.sp.p{background:#D9A0B8}.sp.l{background:#C7B2F2}
h1{position:absolute;top:130px;left:90px;right:90px;text-align:center;font-family:Fraunces,serif;font-weight:800;font-size:128px;line-height:1.04;color:#F6EEFF;letter-spacing:-1px}
h1 em{font-style:normal;color:#E8CF8E}
.sub{position:absolute;top:490px;left:0;right:0;text-align:center;font-weight:600;font-size:44px;color:#D9A0B8;letter-spacing:6px;text-transform:uppercase}
.scr{position:absolute;left:110px;top:650px;width:1100px;height:2300px;border-radius:70px 70px 0 0;overflow:hidden;border:7px solid #C7B2F2;border-bottom:0;box-shadow:0 0 0 14px rgba(199,178,242,.14),0 40px 120px rgba(0,0,0,.6),0 0 160px rgba(217,160,184,.25)}
.scr img{display:block;width:100%}
`;
const posters = [
 ['01-home','Turn nature into your <em>collection</em>','home-c','Your PlantDex'],
 ['02-discover','Discover real <em>medicinal</em> plants','celebration-c','Scan. Identify. Collect.'],
 ['03-collection','Collect <em>125</em> botanical cards','collection-c','45 deck cards + 80 expansion'],
 ['04-garden','Grow your <em>magical</em> garden','garden-c','Every card grows a companion'],
 ['05-learn','Learn, rediscover and <em>master</em>','card-stage-c','Three stages per card'],
 ['06-daily','A new <em>adventure</em> every day','home-cotd-c','Card of the Day + coins'],
];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--allow-file-access-from-files'] });
for (const [id,h,img,sub] of posters) {
  const html = `<!doctype html><meta charset=utf-8><style>${CSS}</style><div class=bg></div>${sp}<h1>${h}</h1><div class=sub>${sub}</div><div class=scr><img src="file:///tmp/mk/raw/${img}.png"></div>`;
  writeFileSync(`/tmp/mk/out/${id}.html`, html);
  const p = await b.newPage({ viewport: { width: 1320, height: 2868 }, deviceScaleFactor: 1 });
  await p.goto(`file:///tmp/mk/out/${id}.html`); await p.waitForTimeout(600);
  await p.screenshot({ path: `/tmp/mk/out/${id}.png` }); await p.close();
}
await b.close();
