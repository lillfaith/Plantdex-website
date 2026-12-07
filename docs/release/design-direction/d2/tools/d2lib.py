import os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); D2=os.path.dirname(HERE)
SC='../../d-botanical-adventure/assets/scene/'
SPR='../../d-botanical-adventure/assets/spr/'
MOCK='MOCKUP: design exploration, not the app'
TABS=[('home','Home'),('cards','Collection'),('scan','Scan'),('garden','Garden'),('compass','Explore')]
def nav(active=None,keyboard=False):
    h='<nav class="d2-nav" aria-label="Main">'
    for k,l in TABS:
        on=' on' if active==k else ''
        ic='<img src="%sg-%s-%s.png" alt="">'%(SC,k,'gold' if (active==k or k=='scan') else 'lilac')
        if k=='scan': h+='<div class="d2-tab scan%s"><span class="key"><img src="%sg-scan-ink.png" alt=""></span><span>%s</span></div>'%(on,SC,l)
        else: h+='<div class="d2-tab%s">%s<span>%s</span></div>'%(on,ic,l)
    return h+'</nav>'
def header(title='',avatar_on=False,logo=True):
    t='<img src="../../d-hybrid/assets/plantdex-logo.png" style="height:36px;width:auto" alt="PlantDex">' if logo else '<span class="d2-section">%s</span>'%title
    return '<header class="d2-header">%s<div class="d2-avatar%s" role="button" aria-label="Profile"><img src="%staraxacum-officinale.png" alt=""></div></header>'%(t,' on' if avatar_on else '',SPR)
def page(body,extra='',safe=34,title='d2'):
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>%s</title>'
     '<link rel="stylesheet" href="%s"><style>:root{--d2-safe-b:%dpx}%s</style></head><body><div class="d2-screen"><div class="d2-mock">%s</div>%s</div></body></html>')%(title,'../system/d21-system.css',safe,extra,MOCK,body)
def write(name,html):
    p=os.path.join(D2,'src',name+'.html'); open(p,'w').write(html); return p
def render(items):
    """items: list of (name,w,h,full)"""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
        for n,w,h,full in items:
            pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=3)
            pg.goto('file://'+os.path.join(D2,'src',n+'.html')); pg.wait_for_timeout(300)
            pg.screenshot(path=os.path.join(D2,'png',n+'.png'),full_page=full); pg.close()
        b.close()
A='../assets/'
def plate(txt,sub='',top=0,left=16,right=16,cls=''):
    return '<div class="d2-abs d2-notch" style="left:%dpx;right:%dpx;top:%dpx;background:rgba(23,13,43,.88);padding:10px 14px;%s"><div class="d2-label">%s</div>%s</div>'%(left,right,top,cls,txt,('<div class="d2-cap" style="margin-top:2px">%s</div>'%sub) if sub else '')
def stage_diamonds(n):
    return ''.join('<i style="display:inline-block;width:9px;height:9px;margin-right:3px;background:%s;clip-path:polygon(50%% 0,100%% 50%%,50%% 100%%,0 50%%)"></i>'%('#ffd54a' if i<n else '#5a4a80') for i in range(3))
EN='../environment/scenery/layer-%s.png'
YS=[('sky',0),('hills',72),('treeline',82),('meadow',106),('foreground',124)]
def escene(top,ground=None):
    """E's 5 seamless layers stacked (130x158 art px at 3x), centred, cropped at 320 by the screen."""
    h=''.join('<img class="d2-px d2-abs" src="%s" style="left:50%%;margin-left:-195px;width:390px;top:%dpx" alt="">'%(EN%k,top+y*3) for k,y in YS)
    return h+'<div class="d2-abs" style="left:0;right:0;top:%dpx;bottom:0;background:#1f3324"></div>'%(top+158*3)+('<img class="d2-px d2-abs" src="../assets/%s.png" style="left:50%%;margin-left:-195px;width:390px;top:%dpx" alt="">'%(ground,top+158*3) if ground else '')
from PIL import Image as _I
def spr_px(name,cx,foot,extra=''):
    """real sprite at the shared grid: 5 file px = 1 art px = 3 CSS px, so css = file*0.6. cx/foot = bottom-centre of the ink."""
    p=os.path.join(D2,'..','d-botanical-adventure','assets','spr',name+'.png'); w,h=_I.open(p).size; W,H=round(w*.6),round(h*.6)
    return '<img class="d2-px d2-abs" src="%s%s.png" style="left:%dpx;top:%dpx;width:%dpx;%s" alt="">'%(SPR,name,cx-W//2,foot-H,W,extra)
def shadow(cx,foot,w=60):
    return '<div class="d2-abs" style="left:%dpx;top:%dpx;width:%dpx;height:9px;background:rgba(42,26,69,.47)"></div>'%(cx-w//2+6,foot-6,w)
