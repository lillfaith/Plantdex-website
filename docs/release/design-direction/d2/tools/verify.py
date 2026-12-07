# Playwright emulation: touch + mobile viewport, DPR3. Measures chrome geometry on every screen.
from d2lib import *
from playwright.sync_api import sync_playwright
import json,glob
JS='''()=>{const r=e=>{const b=e.getBoundingClientRect();return {t:b.top,b:b.bottom,l:b.left,r:b.right,w:b.width,h:b.height}};
const o={};const nav=document.querySelector('.d2-nav'),act=document.querySelector('.d2-actions'),kb=document.querySelector('.d2-kbd');
o.vh=innerHeight;o.hscroll=document.documentElement.scrollWidth>innerWidth;
if(nav){const n=r(nav);o.nav={top:n.t,h:n.h};o.navBottomGap=Math.round(innerHeight-n.b);const tabs=[...nav.querySelectorAll('.d2-tab')].map(r);o.tabMin=[Math.min(...tabs.map(x=>x.w)),Math.min(...tabs.map(x=>x.h))].map(Math.round);
 const on=[...nav.querySelectorAll('.d2-tab.on')].map(e=>e.innerText.trim());o.navSelected=on;}
if(act){const a=r(act);o.act={top:Math.round(a.t),bottom:Math.round(a.b),h:Math.round(a.h)};o.actToNav=nav?Math.round(nav.getBoundingClientRect().top-a.b):null;o.actToKbd=kb?Math.round(kb.getBoundingClientRect().top-a.b):null;
 // text elements hidden under the action bar
 const hid=[...document.querySelectorAll('.d2-label,.d2-cap,.d2-body,.d2-section,.d2-title,.d2-plate')].filter(e=>!act.contains(e)&&getComputedStyle(e).opacity!='0').filter(e=>{const b=e.getBoundingClientRect();return b.height>0&&b.top<a.b-2&&b.bottom>a.t+2&&!(e.closest('.d2-actions'))}).map(e=>(e.innerText||'').trim().slice(0,28));o.underBar=hid;}
const small=[...document.querySelectorAll('.d2-btn,.d2-avatar,.d2-seg>*')].filter(e=>getComputedStyle(e).opacity!='0').map(e=>({e,b:r(e)})).filter(x=>x.b.h<43.5||x.b.w<43.5).map(x=>(x.e.innerText||x.e.className).trim().slice(0,20)+' '+Math.round(x.b.w)+'x'+Math.round(x.b.h));o.under44=small;
const ov=[...document.querySelectorAll('.d2-label,.d2-body,.d2-cap,.d2-section,.d2-title')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.innerText.trim().slice(0,24));o.overflowText=ov;
return o}'''
res={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    for f in sorted(glob.glob(os.path.join(D2,'src','*.html'))):
        n=os.path.basename(f)[:-5]
        if n.startswith('reveal-f') or n in ('d2-system-sheet','d21-system-sheet','destination-mapping','reveal-storyboard','explore','home-returning','home-returning-320','reveal-320') and False: continue
        if n.startswith(('reveal-f','d2-','d21-','destination','reveal-story')): continue
        w,h=(320,568) if n.endswith('-320') else (390,844)
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=3,is_mobile=True,has_touch=True)
        pg=c.new_page();pg.goto('file://'+f);pg.wait_for_timeout(200);res[n]=pg.evaluate(JS);c.close()
    b.close()
json.dump(res,open(os.path.join(D2,'verification.json'),'w'),indent=1)
L=['| screen | vp | nav h | nav bottom gap | tabs min WxH | selected | action bar top-bottom | bar to nav/kbd gap | text under bar | targets <44 | text overflow | h-scroll |','|---|---|---|---|---|---|---|---|---|---|---|---|']
for n,o in res.items():
    L.append('| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |'%(n,'320x568' if n.endswith('-320') else '390x844',round(o['nav']['h']) if 'nav' in o else '-',o.get('navBottomGap','-'),'x'.join(map(str,o['tabMin'])) if 'tabMin' in o else '-',','.join(o.get('navSelected',[])) or '-','%s-%s'%(o['act']['top'],o['act']['bottom']) if 'act' in o else '-',o['act'] and (o.get('actToNav') if o.get('actToNav') is not None else o.get('actToKbd')) if 'act' in o else '-','; '.join(o.get('underBar',[])) or 'none','; '.join(o['under44']) or 'none','; '.join(o['overflowText']) or 'none','yes' if o['hscroll'] else 'no'))
open(os.path.join(D2,'verification.md'),'w').write('# Verification (Playwright, Chrome, mobile + touch emulation, DPR3)\nMeasured from the rendered HTML mockups, not a working build. Gap = px between bar bottom and nav top (0 = flush). Safe-area: 34px bottom inset emulated at 390 (nav bottom gap is 0 because the inset is padding inside the nav); 0 at 320.\n\n'+'\n'.join(L)+'\n')
print('\n'.join(L))
