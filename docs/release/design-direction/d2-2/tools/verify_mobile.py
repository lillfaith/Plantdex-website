"""D2.2 §12 mobile investigation. MOCKUP measurements in headless Chrome with mobile+touch emulation.
NOT Safari, NOT a real device. Writes ../mobile/src/*.html, ../mobile/png/*.png, ../mobile/measurements.json."""
import os,sys,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from d22lib import *
M=os.path.join(D22,'mobile'); SRC=os.path.join(M,'src'); PNG=os.path.join(M,'png')
from playwright.sync_api import sync_playwright

# ---------- 1. clearance test page: params via ?bar=0|1|2&row=1&fixed=140 ----------
rows=''.join('<div class="it" style="min-height:56px;display:flex;align-items:center;padding:0 16px;border-top:1px solid var(--d2-plum-700)">Row %d</div>'%i for i in range(1,19))
CL=page('''<main class="d2-scroll" id="sc"><h1 class="d2-title" style="padding:28px 16px 8px">Clearance test</h1>%s
<div id="last" class="it" style="min-height:56px;display:flex;align-items:center;padding:0 16px;background:#5a3f8c;font-weight:700">LAST ITEM (must clear every persistent control)</div></main>
<div class="d2-actions" id="bar"><a class="d2-btn d2-btn--primary" href="#">Primary action</a><a class="d2-btn d2-btn--secondary" id="b2" href="#">Secondary action</a></div>%s
<script>const q=new URLSearchParams(location.search),n=+q.get('bar')||0,s=document.querySelector('.d2-screen'),b=document.getElementById('bar');
if(n===0)b.remove();else{s.classList.add('has-bar-'+(q.get('row')?1:n));if(n===1)document.getElementById('b2').remove();if(q.get('row')){b.classList.add('d2-actions--row');b.querySelectorAll('.d2-btn').forEach(x=>x.style.flex='1')}}
if(q.get('fixed'))s.style.setProperty('--d2-clear-b',q.get('fixed')+'px');
if(q.get('safe'))document.documentElement.style.setProperty('--d2-safe-b',q.get('safe')+'px');</script>'''%(rows,nav('home')),'',safe=0)
open(os.path.join(SRC,'clearance.html'),'w').write(CL)

MEASURE='''()=>{const sc=document.getElementById('sc');sc.scrollTop=sc.scrollHeight;
const r=e=>e?e.getBoundingClientRect():null,last=r(document.getElementById('last')),bar=r(document.getElementById('bar')),nav=r(document.querySelector('.d2-nav')),key=r(document.querySelector('.key'));
const tops=[nav.top,key.top];if(bar)tops.push(bar.top);const obst=Math.min(...tops);
const btns=[...document.querySelectorAll('#bar .d2-btn')].map(r);const lowestBtn=btns.length?Math.max(...btns.map(b=>b.bottom)):null;
return {clear:getComputedStyle(sc).paddingBottom,lastBottom:last.bottom,obstruction:obst,margin:+(obst-last.bottom).toFixed(1),
 scanRise:+(nav.top-key.top).toFixed(1),barH:bar?+bar.height.toFixed(1):0,navH:+nav.height.toFixed(1),
 keyVsButtons:lowestBtn===null?null:+(key.top-lowestBtn).toFixed(1),hscroll:document.documentElement.scrollWidth>innerWidth}}'''

# ---------- 2. state sheet: selected / disabled / error / focus on dark and light ----------
def tabs_sel(k): return nav(k).replace('class="d2-nav"','class="d2-nav" style="position:relative;margin-top:22px"')
STATES=page('''<main class="d2-scroll" style="padding:24px 16px 40px">
<h2 class="d2-section">Navigation: selected state (Scan key always gold)</h2>
<div style="margin:0 -16px">%s%s%s</div>
<h2 class="d2-section" style="margin-top:22px">Dark ground</h2>
<div style="display:grid;gap:10px;margin-top:10px">
 <a class="d2-btn d2-btn--primary" href="#">Primary</a>
 <a class="d2-btn d2-btn--primary d2-focus" href="#">Primary, keyboard focus</a>
 <a class="d2-btn d2-btn--secondary d2-focus" href="#">Secondary, keyboard focus</a>
 <button class="d2-btn" disabled>Disabled: needs two photos</button>
 <a class="d2-btn d2-btn--danger-quiet" href="#">Delete account</a></div>
<div class="d2-utility" style="margin-top:22px">
 <div class="d2-section">Lavender utility (light)</div>
 <label class="d2-label" style="display:block;margin-top:10px" for="em">Email</label>
 <input class="d2-field" id="em" aria-invalid="true" value="name@example">
 <div class="d2-error" id="er">Enter a full email address, like name@example.com</div>
 <div style="display:grid;gap:10px;margin-top:14px"><a class="d2-btn d2-btn--secondary d2-focus" href="#">Secondary, focus on light</a>
 <button class="d2-btn" disabled>Disabled on light</button></div></div>
<div class="d2-utility" style="margin-top:22px" role="dialog" aria-label="Confirm deletion">
 <div class="d2-section">Delete your account?</div>
 <div class="d2-danger-note" style="margin-top:10px">This deletes your collection, sightings, photos and profile from PlantDex. Cards you own on paper are not affected. This cannot be undone.</div>
 <div style="display:grid;gap:10px;margin-top:14px"><a class="d2-btn d2-btn--secondary" href="#">Cancel</a><a class="d2-btn d2-btn--danger d2-focus" href="#">Delete account permanently</a></div></div>
<div class="d2-editorial" style="margin:22px -16px 0"><div class="d2-section">Ivory editorial</div><p class="d2-body" style="margin-top:6px">Focus flips to a dark ring here.</p>
 <a class="d2-btn d2-btn--secondary d2-focus" style="margin-top:12px" href="#">Secondary, focus on ivory</a></div>
</main>'''%(tabs_sel('home'),tabs_sel('scan'),tabs_sel('garden')),'.d2-screen{height:auto;overflow:visible}.d2-scroll{position:static;padding-bottom:24px!important}',safe=0)
open(os.path.join(SRC,'states.html'),'w').write(STATES)

# ---------- 3. long labels + reduced motion probe ----------
LONG=page('''<main class="d2-scroll"><h1 class="d2-title" style="padding:28px 16px 8px">Long labels</h1>
<div style="padding:0 16px;display:grid;gap:10px"><a class="d2-btn d2-btn--primary" href="#">Learn Broad Leaf Plantain and grow it in your Garden</a>
<div class="d2-section">Queen Anne's Lace, a very long common plant name that wraps</div>
<div id="anim" style="width:40px;height:40px;background:var(--d2-gold-300);animation:spin 1s infinite"></div></div></main>
<style>@keyframes spin{to{transform:rotate(360deg)}}</style>%s'''%nav('cards').replace('<span>Collection</span>','<span>Sammlungen</span>').replace('<span>Explore</span>','<span>Erkunden</span>').replace('<span>Garden</span>','<span>Gartenbeet</span>'),'',safe=0)
open(os.path.join(SRC,'long-labels.html'),'w').write(LONG)

out={'clearance':[],'targets':{},'zoom200':{},'reduced_motion':{},'focus':{}}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    def ctx(w,h,**kw): return b.new_context(viewport={'width':w,'height':h},device_scale_factor=3,is_mobile=True,has_touch=True,**kw)
    for (w,h) in [(390,844),(320,568)]:
        for safe in (0,34):
            for bar,row in [(0,0),(1,0),(2,0),(2,1)]:
                for fixed in (None,140):
                    c=ctx(w,h);pg=c.new_page()
                    qs='?bar=%d&safe=%d'%(bar,safe)+('&row=1' if row else '')+('&fixed=%d'%fixed if fixed else '')
                    pg.goto('file://'+os.path.join(SRC,'clearance.html')+qs);pg.wait_for_timeout(150)
                    m=pg.evaluate(MEASURE);m.update(w=w,h=h,safe=safe,bar=('2 side-by-side' if row else bar),mode='fixed 140' if fixed else 'formula');out['clearance'].append(m)
                    if not fixed and (w,safe,bar,row) in [(390,34,2,0),(320,0,1,0),(390,34,0,0),(320,34,2,0)]:
                        pg.screenshot(path=os.path.join(PNG,'clearance-%dx%d-safe%d-bar%d.png'%(w,h,safe,bar)))
                    if fixed and (w,safe,bar,row)==(390,34,2,0):
                        pg.screenshot(path=os.path.join(PNG,'clearance-%dx%d-safe%d-bar%d-FIXED140-fails.png'%(w,h,safe,bar)))
                    c.close()
    # hit targets on the nav and the state sheet, at both widths
    for (w,h) in [(390,844),(320,568)]:
        c=ctx(w,h);pg=c.new_page();pg.goto('file://'+os.path.join(SRC,'clearance.html')+'?bar=2');pg.wait_for_timeout(150)
        out['targets']['%d'%w]=pg.evaluate('''()=>[...document.querySelectorAll('.d2-tab,.d2-btn,.d2-avatar')].map(e=>{const r=e.getBoundingClientRect();return [e.textContent.trim().slice(0,18)||e.className,Math.round(r.width),Math.round(r.height)]})''');c.close()
        c=ctx(w,h);pg=c.new_page();pg.goto('file://'+os.path.join(SRC,'states.html'));pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(PNG,'states-%dx%d.png'%(w,h)),full_page=True);c.close()
    # focus ring colour per ground (computed)
    c=ctx(390,844);pg=c.new_page();pg.goto('file://'+os.path.join(SRC,'states.html'));pg.wait_for_timeout(150)
    out['focus']=pg.evaluate('''()=>[...document.querySelectorAll('.d2-focus')].map(e=>{let g=e.parentElement;while(g&&getComputedStyle(g).backgroundColor==='rgba(0, 0, 0, 0)')g=g.parentElement;return [e.textContent.trim(),getComputedStyle(e).outlineColor,getComputedStyle(e).outlineWidth,getComputedStyle(e).outlineOffset,g?getComputedStyle(g).backgroundColor:'body']})''');c.close()
    # 200% zoom = 390 viewport at half the CSS width (reflow equivalent); and long labels
    for name,(w,h) in [(n,(195,422)) for n in ('home-1-new','home-2-first-find','home-3-learning','home-4-mastery','home-5-research','home-6-collector')]+[('clearance',(195,422)),('long-labels',(390,844)),('long-labels',(320,568))]:
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=6 if w==195 else 3,is_mobile=True,has_touch=True);pg=c.new_page()
        path=os.path.join(D22,'home','src',name+'.html') if name.startswith('home') else os.path.join(SRC,name+'.html')
        pg.goto('file://'+path+('?bar=2&safe=34' if name=='clearance' else ''));pg.wait_for_timeout(300)
        r=pg.evaluate('''()=>({hscroll:document.documentElement.scrollWidth>innerWidth,clippedContent:[...document.querySelectorAll('.d2-scroll *')].filter(e=>!e.closest('.light,.lvl,.ill')&&!e.classList.contains('light')&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().right>innerWidth+1).length,
          truncated:[...document.querySelectorAll('.d2-tab span:not(.key)')].filter(s=>s.getBoundingClientRect().width>1&&s.scrollWidth>s.clientWidth).map(s=>s.textContent),iconOnlyTabs:[...document.querySelectorAll('.d2-tab span:not(.key)')].filter(s=>s.getBoundingClientRect().width<=1).length,scanKeyVisible:!!document.querySelector('.key')&&document.querySelector('.key').getBoundingClientRect().width>40})''')
        if name=='clearance': r.update(pg.evaluate(MEASURE))
        out['zoom200' if w==195 else 'reduced_motion']['%s@%d'%(name,w)]=r
        pg.screenshot(path=os.path.join(PNG,'%s-%s.png'%(name,'zoom200' if w==195 else '%dx%d'%(w,h))));c.close()
    for rm in ('no-preference','reduce'):
        c=ctx(390,844,reduced_motion=rm);pg=c.new_page();pg.goto('file://'+os.path.join(SRC,'long-labels.html'));pg.wait_for_timeout(100)
        out['reduced_motion'][rm]=pg.evaluate("getComputedStyle(document.getElementById('anim')).animationName");c.close()
    b.close()
json.dump(out,open(os.path.join(M,'measurements.json'),'w'),indent=1)
for m in out['clearance']: print(m['w'],m['safe'],m['bar'],m['mode'],'clear',m['clear'],'margin',m['margin'],'rise',m['scanRise'],'bar',m['barH'],'keyVsBtn',m['keyVsButtons'],'hs',m['hscroll'])
print(json.dumps({k:out[k] for k in ('zoom200','reduced_motion','focus')},indent=0)[:2500])
print([t for w in out['targets'] for t in out['targets'][w] if t[1]<44 or t[2]<44])
