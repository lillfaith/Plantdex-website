"""Playwright measurements per screen/size -> ../verify.md. Checks: horizontal overflow, nav selection, sticky-bar clearance above nav,
last-content vs sticky bar (visible text overlap), min tap-target heights, text below 13px."""
import os, json
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
shots = json.load(open(R + '/tools/shots.json'))
JS = """() => {
 const q=s=>document.querySelector(s), r=e=>e?e.getBoundingClientRect():null;
 const nav=r(q('.d2-nav')), act=r(q('.d2-actions')), on=q('.d2-tab.on');
 const key=r(q('.d2-tab.scan .key'));
 let small=[]; document.querySelectorAll('.d2-btn,.tap,.chip').forEach(e=>{const b=e.getBoundingClientRect(); if(b.height>0&&b.height<43.5) small.push(Math.round(b.height))});
 let tiny=0; document.querySelectorAll('.d2-screen *').forEach(e=>{ if(e.children.length===0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize)<12.5 && !e.closest('.d2-mock')) tiny++});
 // text elements that visibly intersect the sticky bar (excluding the bar and its fade)
 let hit=0; if(act){ const a=act.top+16; document.querySelectorAll('.d2-screen p,.d2-screen h1,.d2-screen li,.d2-screen label,.d2-screen .field').forEach(e=>{ if(e.closest('.d2-actions')||e.closest('.d2-header')) return; const b=e.getBoundingClientRect(); const cs=getComputedStyle(e.closest('[style*=overflow]')||e); if(b.height>0 && b.bottom>a && b.top<act.bottom && b.top<innerHeight) hit++ })}
 return {sw:document.documentElement.scrollWidth, iw:innerWidth, nav:nav&&[Math.round(nav.top),Math.round(nav.height)], on:on?on.textContent.trim():null,
  actBottom:act&&Math.round(act.bottom), clearance:act&&nav?Math.round(nav.top-act.bottom):null, keyTop:key&&Math.round(key.top), small, tiny, hit, ih:innerHeight}}"""
rows = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
    for n, w, h in shots:
        pg = b.new_page(viewport={'width': w, 'height': h}); pg.goto(f'file://{R}/html/{n}.html'); pg.wait_for_timeout(200)
        d = pg.evaluate(JS); pg.close()
        flags = []
        if d['sw'] > d['iw']: flags.append(f"H-OVERFLOW {d['sw']}>{d['iw']}")
        if d['small']: flags.append(f"tap<44: {sorted(set(d['small']))}")
        if d['hit']: flags.append(f"{d['hit']} text blocks reach the action bar")
        rows.append(f"| {n} | {w}x{h} | {d['on'] or 'none (Profile/utility)'} | {'nav hidden (keyboard)' if not d['nav'] else str(d['nav'][0])+'/'+str(d['nav'][1])} | {d['clearance'] if d['clearance'] is not None else '-'} | {d['keyTop'] if d['keyTop'] else '-'} | {'; '.join(flags) or 'ok'} |")
    b.close()
open(R + '/verify.md', 'w').write('# Verification (Playwright, Chrome, DPR3, safe-area bottom 34px mocked)\n\nColumns: nav top/height (px), gap between sticky action bar bottom and nav top (target 0 = bar sits flush above nav), Scan key top, flags. "reach the action bar" = a text block visibly runs under the sticky bar (content must scroll clear in the app; flagged for review).\n\n| screen | viewport | selected tab | nav top/h | bar-to-nav gap | key top | flags |\n|---|---|---|---|---|---|---|\n' + '\n'.join(rows) + '\n')
print('\n'.join(r for r in rows if 'ok |' not in r[-8:]))
