"""Shared helpers for D2.2 mockups (Home + mobile verification). MOCKUP ONLY.
Pages live in d2-2/<area>/src/*.html and link ../../d22-system.css."""
import os
HERE=os.path.dirname(os.path.abspath(__file__)); D22=os.path.dirname(HERE); DD=os.path.dirname(D22)
BA='../../../d-botanical-adventure/assets/'
ENV='../../../d2/environment/'
THUMB=BA+'thumb/'; SPRITE=BA+'sprite/'; SC=BA+'scene/'
LOGO='../../../d-hybrid/assets/plantdex-logo.png'
MOCK='MOCKUP: design exploration, not the app'
TABS=[('home','Home'),('cards','Collection'),('scan','Scan'),('garden','Garden'),('compass','Explore')]
def nav(active='home'):
    h='<nav class="d2-nav" aria-label="Main">'
    for k,l in TABS:
        cur=' aria-current="page"' if active==k else ''
        if k=='scan':
            h+='<a class="d2-tab scan"%s href="#"><span class="key"><img src="%sg-scan-ink.png" alt=""></span><span>%s</span></a>'%(cur,SC,l)
        else:
            h+='<a class="d2-tab"%s href="#"><img src="%sg-%s-lilac.png" alt=""><span>%s</span></a>'%(cur,SC,k,l)
    return h+'</nav>'
def page(body,css='',title='D2.2',safe=34,cls='env-play',depth=2):
    sysh='../'*depth+'d22-system.css'
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      '<title>%s</title><link rel="stylesheet" href="%s"><style>:root{--d2-safe-b:%dpx}a{color:inherit;text-decoration:none}%s</style></head>'
      '<body><div class="d2-screen %s"><div class="d2-mock">%s</div>%s</div></body></html>')%(title,sysh,safe,css,cls,MOCK,body)
def shoot(items,outdir,srcdir):
    """items: (name, w, h, full_page). Chrome + DPR3, mobile + touch emulation."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
        for n,w,h,full in items:
            ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=3,is_mobile=True,has_touch=True)
            pg=ctx.new_page(); pg.goto('file://'+os.path.join(srcdir,n+'.html')); pg.wait_for_timeout(350)
            pg.screenshot(path=os.path.join(outdir,'%s-%dx%d.png'%(n[:-3] if n.endswith('-se') else n,w,h)),full_page=full); ctx.close()
        b.close()
