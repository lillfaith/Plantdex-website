"""D2 screens-2 (reconciled onto ../system/d2-system.css). Writes html/*.html, renders png/*.png (390x844 and 320x568, DPR3).
MOCKUPS ONLY. Sample data: player "Mara", 14 of 45 discovered. Run: python3 build.py && python3 verify.py && python3 sheet.py"""
import os, json
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = R.rsplit('/docs/', 1)[0]
HERBS = json.load(open(REPO + '/src/data/herbs.json'))['herbs']
SYS = '../../system/d2-system.css'
SC = '../../../d-botanical-adventure/assets/scene/'; SPR = '../../../d-botanical-adventure/assets/spr/'
ENV = '../../environment/'; OBJ = ENV + 'garden/objects/'; CA = '../assets/cards/'
LOGO = '../../../d-hybrid/assets/plantdex-logo.png'; PH = '../../../d-hybrid/assets/photo/'
MOCK = 'MOCKUP: design exploration, not the app'
os.makedirs(R + '/html', exist_ok=True); os.makedirs(R + '/png', exist_ok=True)
SHOTS = []; BOTH = ((390, 844), (320, 568)); ONE = ((390, 844),)
EXTRA = '''.lt{color:#2a1450}.lt .d2-btn--tertiary{color:#2a1450}.lt .d2-cap,.lt .d2-mock{color:#54417a}.lt .d2-actions{background:linear-gradient(to top,var(--bg) 72%,rgba(0,0,0,0))}
.tap{min-height:44px}.chip{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 14px;font:700 15px var(--d2-sans);background:var(--d2-plum-800);color:var(--d2-lav-100);border:2px solid var(--d2-plum-700);white-space:nowrap}
.chip.on{background:var(--d2-lav-200);color:var(--d2-ink);border-color:var(--d2-lav-200)}
.lt .chip{background:#fff;color:#2a1450;border-color:#d9c9a4}.lt .chip.on{background:#2a1450;color:#fff;border-color:#2a1450}
.seg3{display:flex;background:var(--d2-plum-900);border:2px solid var(--d2-plum-700)}.seg3 span{flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;font:700 15px var(--d2-sans);color:var(--d2-lav-200)}.seg3 span.on{background:var(--d2-lav-200);color:var(--d2-ink)}
.pit{height:10px;background:var(--d2-plum-700);position:relative}.pit i{position:absolute;inset:0 auto 0 0;background:var(--d2-lav-300)}.pit i.g{background:var(--d2-gold-300)}
.tile{position:relative;width:100%;aspect-ratio:400/648}.tile>img.art{width:100%;height:100%;display:block}
.lock{position:absolute;inset:0;background:linear-gradient(170deg,#2e1a52,#21113d 62%,#170d2b);border:3px dashed #9d7be0;overflow:hidden}
.lock .sil{position:absolute;left:50%;top:50%;width:150%;transform:translate(-50%,-50%);image-rendering:pixelated;filter:brightness(0) invert(1);opacity:.28}
.lock .no{position:absolute;left:8px;top:4px;font:600 30px var(--d2-serif);color:var(--d2-lav-200)}
.cap{margin-top:12px;font:600 14px/1.25 var(--d2-sans);color:var(--d2-lav-100);min-height:38px}
.st{display:flex;align-items:center;gap:6px;margin-top:4px;font:700 13px var(--d2-sans)}
.dash{border-bottom:2px dashed currentColor}
.acc{display:flex;align-items:center;justify-content:space-between;min-height:48px;border-top:2px solid #d9c9a4;font:700 17px var(--d2-sans)}
.tag{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;font:700 13px var(--d2-sans);background:#e6d3fa;color:#2a1450}
.field{height:52px;padding:0 14px;display:flex;align-items:center;font:500 17px var(--d2-sans);color:#54417a;background:#fff;border:2px solid #8a77b0}
.lbl{display:block;font:700 16px var(--d2-sans);margin:14px 0 6px}
.conf{display:flex;align-items:center;gap:10px}.conf .seg{display:flex;gap:3px}.conf .seg i{width:22px;height:12px;background:#d9c9a4}.conf .seg i.f{background:#2a1450}
.rar{position:absolute;left:-6px;bottom:10px;display:flex;align-items:center;gap:6px;padding:3px 10px 3px 6px;background:#21113d;color:#fff;font:700 13px var(--d2-sans);box-shadow:3px 3px 0 rgba(11,6,24,.6)}
.row{display:flex;align-items:center;gap:12px}
.trk-chips{display:none}
.hc .d2-label{font-size:13px}
@media (max-height:600px){.hb{height:310px!important}.hc{width:104px!important;margin-left:-52px!important;top:62px!important}.hc img,.hc .tile{width:104px!important}.hg{top:240px!important}.se1{top:298px!important}.se2{top:316px!important}.dt{top:330px!important}.dt h1{font-size:26px!important}.hc svg{display:none}.trk-full{display:none}.trk-chips{display:block}.kbd-email{display:none}}
'''

def px(rows, pal, s=3, extra=''):
    h = len(rows); w = max(len(r) for r in rows); o = ''
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in pal: o += f'<rect x="{x}" y="{y}" width="1" height="1" fill="{pal[c]}"/>'
    return f'<svg width="{w*s}" height="{h*s}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges" style="display:block;flex:none;{extra}" aria-hidden="true">{o}</svg>'
ART = {
 'lock': ['..XXXX..', '.X....X.', '.X....X.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX'],
 'sprout': ['..XX....', '.XXX..XX', 'XXX..XXX', '.XX.XXX.', '...XX...', '...XX...', '...XX...'],
 'book': ['XXXX.XXXX', 'X..XXX..X', 'X..XXX..X', 'X..XXX..X', 'XXXX.XXXX'],
 'star': ['...X...', '...X...', 'XXXXXXX', '.XXXXX.', '..XXX..', '.XX.XX.', '.X...X.'],
 'gem': ['..XX..', '.XXXX.', 'XXXXXX', '.XXXX.', '..XX..'],
 'check': ['......X', '.....XX', 'X...XX.', 'XX.XX..', '.XXX...', '..X....'],
 'back': ['...X', '..XX', '.XX.', 'XX..', '.XX.', '..XX', '...X'],
 'flip': ['.XXXXX..', 'X.....X.', '.....XXX', '......X.', 'XXX.....', '.X.....X', '..XXXXX.'],
 'grid2': ['XXX.XXX', 'XXX.XXX', 'XXX.XXX', '.......', 'XXX.XXX', 'XXX.XXX', 'XXX.XXX'],
 'grid3': ['XX.XX.XX', 'XX.XX.XX', '........', 'XX.XX.XX', 'XX.XX.XX', '........', 'XX.XX.XX'],
}
def ic(n, c='#e6d3fa', s=2): return px(ART[n], {'X': c}, s)
def cardnum(i): return f'{int(HERBS[i-1]["cardNumber"]):02d}'
def nm(i): return HERBS[i-1]['commonName']

def nav(active=None, kbd=False):
    if kbd: return ''
    T = [('home', 'Home'), ('cards', 'Collection'), ('scan', 'Scan'), ('garden', 'Garden'), ('compass', 'Explore')]; h = '<nav class="d2-nav" aria-label="Main">'
    for k, l in T:
        on = ' on' if active == k else ''
        if k == 'scan': h += f'<div class="d2-tab scan{on}"><span class="key"><img src="{SC}g-scan-ink.png" alt=""></span><span>{l}</span></div>'
        else: h += f'<div class="d2-tab{on}"><img src="{SC}g-{k}-{"gold" if active==k else "lilac"}.png" alt=""><span>{l}</span></div>'
    return h + '</nav>'
def header(title=None, back=None, av_on=False, z=''):
    if back: left = f'<a class="tap" style="display:flex;align-items:center;gap:8px;padding:0 12px 0 8px;background:var(--d2-plum-800);border:2px solid var(--d2-plum-700);color:#f6ebfd;font:700 16px var(--d2-sans)">{ic("back","#f6ebfd")}{back}</a>'
    elif title: left = f'<span class="d2-section">{title}</span>'
    else: left = f'<img src="{LOGO}" style="height:36px;width:auto" alt="PlantDex">'
    return f'<header class="d2-header" style="{z}">{left}<div class="d2-avatar{" on" if av_on else ""}" role="button" aria-label="Profile (Field Pass)"><img src="{SPR}taraxacum-officinale.png" alt=""></div></header>'

def page(name, body, active=None, sizes=BOTH, bg='#170d2b', light=False, kbd=False):
    kb = '<div class="d2-kbd" aria-hidden="true">keyboard</div>' if kbd else ''
    html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{name}</title>
<link rel="stylesheet" href="{SYS}"><style>:root{{--d2-safe-b:34px;--bg:{bg}}}{EXTRA}</style></head><body><div class="d2-screen{" lt" if light else ""}" style="background:{bg}"><div class="d2-mock">{MOCK}</div>{body}{nav(active, kbd)}{kb}</div></body></html>'''
    open(f'{R}/html/{name}.html', 'w').write(html)
    for w, h in sizes: SHOTS.append((name, w, h))
def actions(inner, kbd=False): return f'<div class="d2-actions" style="{"bottom:300px" if kbd else ""}">{inner}</div>'
BTN = lambda k, t: f'<a class="d2-btn d2-btn--{k} d2-notch"{" aria-disabled=true" if k=="disabled" else ""}>{t}</a>'
TER = lambda t: f'<a class="d2-btn d2-btn--tertiary tap">{t}</a>'
G = 'left:16px;right:16px'; INK = 'color:#2a1450'

# ===== 1 COLLECTION =====
S = {1: 'mastered', 2: 'mastered', 8: 'mastered', 3: 'learned', 6: 'learned', 10: 'learned', 14: 'learned', 9: 'disc', 12: 'disc', 15: 'disc', 16: 'disc', 19: 'disc', 20: 'disc', 22: 'disc'}
WORD = {'disc': 'Discovered', 'learned': 'Learned', 'mastered': 'Mastered'}
RING = {'disc': 'box-shadow:5px 7px 0 #0b0618', 'learned': 'box-shadow:0 0 0 3px #c9a8ee,5px 7px 0 #0b0618', 'mastered': 'box-shadow:0 0 0 3px #21113d,0 0 0 6px #ffd54a,5px 8px 0 #0b0618'}
def tile(i, cols, state):
    s = state.get(i); n = cardnum(i); big = 30 if cols == 2 else 22
    if s is None:
        t = f'<div class="tile"><div class="lock"><img class="sil" src="{CA}{HERBS[i-1]["id"]}-still.png" alt=""><span class="no" style="font-size:{big}px">{n}</span></div></div>'
        cap = f'<div class="cap" style="color:#e3d3f3">{"Card "+n if cols==2 else ""}<div class="st">{ic("lock")}Undiscovered</div></div>'
    else:
        mk = f'<span style="position:absolute;right:-8px;top:-8px;width:30px;height:30px;background:#ffd54a;display:flex;align-items:center;justify-content:center;z-index:3">{ic("star","#2a1450")}</span>' if s == 'mastered' else ''
        t = f'<div class="tile"><img class="art" src="{CA}{HERBS[i-1]["id"]}.webp" style="{RING[s]}" alt="{nm(i)} card">{mk}</div>'
        glyph = {'disc': ic('sprout', '#dd9ef6'), 'learned': ic('book', '#c9a8ee'), 'mastered': ic('star', '#ffd54a')}[s]
        cap = f'<div class="cap">{n} {nm(i) if cols==2 else ""}<div class="st">{glyph}{WORD[s]}</div></div>'
    return f'<div>{t}{cap}</div>'
def toggle(cols):
    b = lambda c, lab: f'<span class="tap" aria-label="{lab} view" style="display:flex;align-items:center;gap:6px;padding:0 {12 if cols==c else 13}px;background:{"#e6d3fa" if cols==c else "transparent"};color:{"#2a1450" if cols==c else "#e6d3fa"};font:700 15px var(--d2-sans)">{ic("grid"+str(c),"#2a1450" if cols==c else "#e6d3fa")}{lab if cols==c else ""}</span>'
    return f'<div style="display:flex;border:2px solid #42296f;background:#21113d;flex:none">{b(2,"Large")}{b(3,"Compact")}</div>'
def seg(cur): return '<div class="seg3">' + ''.join(f'<span class="{"on" if s==cur else ""}">{s}</span>' for s in ('Cards', 'Seed shelf', 'Journal')) + '</div>'
def collection(cols, ids, scroll=False):
    gap = 16 if cols == 2 else 10
    grid = ''.join(tile(i, cols, S) for i in ids)
    srch = f'<div class="row tap" style="flex:1;min-width:0;padding:0 12px;background:#2e1a52;border:2px solid #42296f;gap:10px"><img src="{SC}g-search-lilac.png" style="width:22px;height:22px;image-rendering:pixelated" alt=""><span class="d2-body" style="color:#c9a8ee">Search</span></div>'
    ctl = '' if scroll else f"""<div class="row" style="justify-content:space-between;align-items:baseline;margin-top:10px;flex-wrap:wrap;gap:2px 12px"><p class="d2-label" style="font-size:18px">14 of 45 discovered</p><p class="d2-cap">4 learned · 3 mastered</p></div>
 <div class="pit" style="margin-top:6px"><i style="width:31%"></i></div>
 <div class="row" style="margin-top:10px;gap:8px">{srch}{toggle(cols)}</div>
 <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px"><span class="chip on">All 45</span><span class="chip">Discovered</span><span class="chip">Learned</span><span class="chip">Mastered</span><span class="chip">Undiscovered</span></div>"""
    mini = f'<div class="row" style="margin-top:8px;justify-content:space-between"><span class="chip on">All 45</span><span class="chip" style="padding:0 12px"><img src="{SC}g-search-lilac.png" style="width:22px;height:22px;image-rendering:pixelated" alt="Search"></span>{toggle(cols)}</div>' if scroll else ''
    rail = '<div class="d2-abs" style="right:3px;top:150px;bottom:110px;width:4px;background:#42296f"></div><div class="d2-abs" style="right:3px;top:215px;height:90px;width:4px;background:#c9a8ee"></div><div class="d2-abs d2-notch" style="left:50%;transform:translateX(-50%);bottom:120px;background:#170d2bee;padding:6px 14px;font:700 14px var(--d2-sans);z-index:5">Cards 13 to 24 of 45</div>' if scroll else ''
    return f"""{header('Collection')}
<div class="d2-abs" style="{G};top:62px;bottom:calc(var(--d2-nav-h) + var(--d2-safe-b));overflow:hidden">{seg('Cards')}{ctl}{mini}
 <div style="display:grid;grid-template-columns:repeat({cols},minmax(0,1fr));gap:{gap}px;align-content:start;padding:14px 8px 0 0">{grid}</div></div>{rail}"""
for cols in (2, 3): page(f'01-collection-{cols}col', collection(cols, range(1, 13)), 'cards')
page('01c-collection-scrolled-45', collection(2, range(13, 25), True), 'cards', sizes=ONE)
page('01d-collection-empty', f'''{header('Collection')}
<div class="d2-abs" style="{G};top:62px">{seg('Cards')}<p class="d2-label" style="font-size:18px;margin-top:10px">0 of 45 discovered</p><div class="pit" style="margin-top:6px"><i style="width:1%"></i></div></div>
<div class="d2-abs d2-notch" style="{G};top:150px;background:#2e1a52;padding:14px;border-left:4px solid #dd9ef6"><p class="d2-label" style="font-size:18px">Your collection starts outdoors</p><p class="d2-body" style="margin-top:4px">Find a plant, photograph it with the camera and its card unlocks here.</p></div>
<div class="d2-abs" style="{G};top:292px;bottom:calc(var(--d2-nav-h) + var(--d2-safe-b));overflow:hidden;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-content:start;padding-right:8px">{''.join(tile(i,2,{}) for i in (1,2,3,4))}</div>
{actions(BTN('primary','Scan a plant'))}''', 'cards')
def pk(sci, c1, c2): return f'<div><div style="aspect-ratio:3/4;background:{c1};border:3px solid #21113d;box-shadow:4px 6px 0 #0b0618;position:relative;overflow:hidden"><div style="position:absolute;left:0;right:0;top:0;height:22%;background:{c2}"></div><div style="position:absolute;left:50%;top:38%;transform:translateX(-50%)">{px(ART["sprout"],{"X":"#2a1450"},6)}</div></div><p class="d2-sci" style="font-size:15px;margin-top:10px">{sci}</p><p class="d2-cap">Saved suggestion, not a card</p></div>'
page('01e-collection-seed-shelf', f'''{header('Collection')}<div class="d2-abs" style="{G};top:62px">{seg('Seed shelf')}<p class="d2-body" style="margin-top:12px">Plants the identifier suggested that have no PlantDex card. Saving one awards no XP and is not a confirmed identification.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px;padding-right:8px">{pk('Capsella rubella','#e6d3fa','#c9a8ee')}{pk('Oxalis corniculata','#f2c75c','#b8892a')}</div></div>''', 'cards')
en = lambda i, t: f'<div class="row" style="padding:12px 0;border-top:2px solid #42296f;align-items:flex-start"><div style="width:56px;height:56px;background:#2e1a52;border:2px solid #42296f;overflow:hidden;flex:none"><img src="{CA}{HERBS[i-1]["id"]}-still.png" style="width:150%;margin:-4px 0 0 -14px;image-rendering:pixelated" alt=""></div><div><p class="d2-label">{nm(i)} <span class="d2-cap" style="font-weight:500">[date]</span></p><p class="d2-body" style="font-size:15px">{t}</p></div></div>'
page('01f-collection-journal', f'''{header('Collection')}<div class="d2-abs" style="{G};top:62px">{seg('Journal')}<p class="d2-cap" style="margin-top:10px">Your own notes. They are self-reported and pay no board points.</p><div style="margin-top:6px">{en(1,'Growing in the cracks by the steps.')}{en(8,'Brushed it on the trail. Left it alone.')}{en(10,'Whole verge in flower.')}</div></div>''', 'cards')

# ===== 2 PLANT DETAIL =====
B = HERBS[0]['back']
STEP = 'polygon(' + ','.join(f'{x}px {0 if (x//12)%2==0 else 6}px' for x in range(0, 400, 12)) + ',100% 100%,0 100%)'
def track(st, compact=False):
    names = [('Discovered', 'You found this plant outdoors.'), ('Learned', 'You know what its card says.'), ('Mastered', 'You found it again after learning it.')]
    n = {None: 0, 'disc': 1, 'learned': 2, 'mastered': 3}[st]
    if compact: return '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">' + ''.join(f'<span class="tag" style="background:{"#2a1450" if k==0 else "#efe3c8"};color:{"#ffd54a" if k==0 else "#2a1450"}">{k+1} {a}</span>' for k, (a, b) in enumerate(names)) + '</div><p class="d2-cap">Next step: discover it outdoors.</p>'
    o = ''
    for k, (a, b) in enumerate(names):
        done = k < n; cur = k == n
        dot = f'<span style="width:28px;height:28px;flex:none;display:flex;align-items:center;justify-content:center;background:{"#2a1450" if done else "#fffaf0"};border:3px {"solid" if (done or cur) else "dashed"} {"#2a1450" if (done or cur) else "#7c6a3f"}">{ic("check","#ffd54a") if done else ""}</span>'
        o += f'<div class="row" style="align-items:flex-start;padding:5px 0">{dot}<div><p class="d2-label">{a}{" <span class=tag style=margin-left:6px>Next</span>" if cur else ""}</p><p class="d2-cap">{b}</p></div></div>'
    return o
def chips(st):
    n = {None: 0, 'disc': 1, 'learned': 2, 'mastered': 3}[st]
    return '<div class="trk-chips" style="display:none"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + ''.join(f'<span class="tag" style="background:{"#2a1450" if k<n else "#efe3c8"};color:{"#ffd54a" if k<n else "#2a1450"}">{ic("check","#ffd54a") if k<n else ""}{a}</span>' for k, a in enumerate(['Discovered', 'Learned', 'Mastered'])) + '</div></div>'
HERO_BG = 'background:radial-gradient(ellipse at 50% 38%,#4b2f80,#2e1a52 55%,#21113d)'
def hinge(front=True, locked=False):
    f = lambda t, on, dis=False: f'<span class="tap" style="display:flex;align-items:center;gap:8px;padding:0 18px;font:700 15px var(--d2-sans);background:{"#e6d3fa" if on else "transparent"};color:{"#2a1450" if on else ("#8b7ab0" if dis else "#e6d3fa")}">{t}</span>'
    back = f('Back ' + ic('lock', '#8b7ab0'), False, True) if locked else f('Back ' + ic('flip', '#e6d3fa' if front else '#2a1450'), not front)
    return f'<div class="d2-abs hg" style="left:0;right:0;top:384px;z-index:3;display:flex;justify-content:center"><div style="display:flex;background:#170d2b;border:3px solid #6b4fa0;padding:3px;gap:3px">{f("Front", front)}{back}</div></div>'
def sheet_edge(): return f'<div class="d2-abs se1" style="left:0;right:0;top:410px;height:18px;z-index:2;background:#fbf4e4;clip-path:{STEP}"></div><div class="d2-abs se2" style="left:0;right:0;top:428px;bottom:0;background:#fbf4e4"></div>'
def hero(kind):
    sh = 'box-shadow:8px 10px 0 #0b0618'
    if kind == 'front': c = f'<img src="{CA}taraxacum-officinale.webp" style="width:184px;display:block;{sh}" alt="Dandelion card front"><span class="rar">{ic("gem","#ffd54a")}Common</span>'
    elif kind == 'back': c = f'<img src="{CA}taraxacum-officinale-back.webp" style="width:184px;display:block;{sh}" alt="Dandelion card back">'
    else: c = f'<div class="tile" style="width:184px"><div class="lock" style="{sh}"><img class="sil" src="{CA}taraxacum-officinale-still.png" alt=""><span class="no" style="font-size:40px;left:12px">01</span><span class="d2-label" style="position:absolute;left:0;right:0;bottom:12px;display:flex;justify-content:center;gap:8px;color:#e6d3fa">{ic("lock","#e6d3fa",3)}Undiscovered</span></div></div>'
    return f'<div class="d2-abs hb" style="{HERO_BG};inset:0 0 auto 0;height:430px"></div>{header(back="Collection")}<div class="d2-abs hc" style="left:50%;margin-left:-92px;top:68px;width:184px">{c}</div>'
page('02a-plant-detail-top', hero('front') + hinge(True) + sheet_edge() + f'''<div class="d2-abs dt" style="{G};top:446px;{INK};z-index:4"><p class="d2-cap">Card 01 · <i>Taraxacum officinale</i></p><h1 class="d2-display" style="font-size:32px">Dandelion</h1><div class="trk-full" style="margin-top:8px">{track('learned')}</div>{chips('learned')}</div>''' + actions(BTN('primary', 'Find it again outdoors')), 'cards', bg='#fbf4e4', light=True)
tags = lambda L: ''.join(f'<span class="tag" style="background:#efe3c8">{t}</span>' for t in L)
acc = ''.join(f'<div class="acc"><span>{t}</span><span style="font-size:22px;color:#54417a">+</span></div>' for t in ['Taste and aroma', 'Preparations and usable parts', 'Growing and season', 'Sources'])
page('02b-plant-detail-scrolled', f'''<div class="d2-abs" style="left:0;right:0;top:0;height:64px;background:#2e1a52;border-bottom:3px solid #6b4fa0;z-index:30"></div>{header(back="Dandelion", z="z-index:31")}
<div class="d2-abs" style="{G};top:78px;bottom:calc(var(--d2-nav-h) + var(--d2-safe-b) + 84px);overflow:hidden;{INK}">
<p class="d2-section">Healing Traits</p><p class="d2-cap" style="border-left:4px solid #b3417c;padding-left:10px;margin:2px 0 8px">Traditional use, printed on the card. Not evidence, and not advice to use any plant.</p>
<div style="display:flex;flex-wrap:wrap;gap:6px">{tags(B['healingTraits'])}</div><p class="d2-section" style="margin-top:14px">Compounds</p><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">{tags(B['compounds'])}</div><div style="margin-top:14px">{acc}</div></div>''' + actions(BTN('primary', 'Find it again outdoors')), 'cards', bg='#fbf4e4', light=True)
page('02c-plant-detail-back', hero('back') + hinge(False) + sheet_edge() + f'<div class="d2-abs" style="{G};top:446px;{INK}"><p class="d2-body">The back of the card, as printed. Everything on it is also listed below as text, and any printed warning appears above the discovery action.</p></div>', 'cards', bg='#fbf4e4', light=True, sizes=ONE)
page('02d-plant-detail-locked', hero('lock') + hinge(True, True) + sheet_edge() + f'''<div class="d2-abs dt" style="{G};top:446px;{INK};z-index:4"><p class="d2-cap">Card 01</p><h1 class="d2-display" style="font-size:28px">Not discovered yet</h1>
<p class="d2-body" style="margin-top:4px">Find it outdoors with the camera to unlock this card. A find pays <span class="dash">[actual XP]</span>.</p>{track(None, True)}<div style="margin-top:6px">{TER('Read this card without discovering it')}</div></div>''' + actions(BTN('primary', 'Scan a plant')), 'cards', bg='#fbf4e4', light=True)

# ===== 3 FIELD PASS (opened from the avatar: no tab is selected) =====
FR = {'field-notes': ('#7c3fd0', None), 'amber-ring': ('#f2c75c', None), 'laurel': ('#ffd54a', '#f2c75c66'), 'compass-rose': ('#4fd0e0', '#4fd0e059'), 'bloom': ('#f280b4', '#f280b459'), 'starlight': ('#ffe58a', '#c9a8ee8c')}
def ring(fid, size, sp='taraxacum-officinale', locked=False):
    b, o = FR[fid]
    out = f'<span style="position:absolute;inset:-6px;border:2px solid {o};border-radius:50%"></span>' if o else ''
    im = f'<img src="{SPR}{sp}.png" style="width:{size*1.5:.0f}px;max-width:none;image-rendering:pixelated;margin-top:{size*.08:.0f}px;{"filter:brightness(0) invert(1);opacity:.28" if locked else ""}" alt="">'
    return f'<span style="position:relative;width:{size}px;height:{size}px;display:inline-flex;flex:none">{out}<span style="width:100%;height:100%;border-radius:50%;border:3px {"dashed" if locked else "solid"} {b};background:#2e1a52;overflow:hidden;display:flex;align-items:center;justify-content:center">{im}</span></span>'
def flora():  # E's garden objects at integer 2x (2 css px per art px) as the pass's base
    o = [('lavender', 22, 28), ('rudbeckia', 26, 24), ('shrub-blossom', 30, 24), ('phlox-pink', 28, 22), ('lavender', 22, 28)]
    return '<div style="position:absolute;left:0;right:0;bottom:0;height:56px;display:flex;justify-content:space-around;align-items:flex-end;overflow:hidden">' + ''.join(f'<img src="{OBJ}{n}@3x.png" style="width:{w*2}px;height:{h*2}px;image-rendering:pixelated" alt="">' for n, w, h in o) + '</div>'
page('03a-field-pass', f'''{header('Field Pass', av_on=True)}
<div class="d2-abs" style="{G};top:64px;height:316px;background:linear-gradient(165deg,#3a2368,#21113d 70%);border:3px solid #b8892a;box-shadow:inset 0 0 0 3px #170d2b,inset 0 0 0 5px #6b4fa0,8px 10px 0 #0b0618;overflow:hidden">
 <img src="{CA}trifolium-pratense-still.png" style="position:absolute;right:-60px;top:60px;width:300px;image-rendering:pixelated;filter:brightness(0) invert(1);opacity:.07" alt="">
 <p class="d2-sci" style="position:absolute;left:0;right:0;top:12px;text-align:center;color:#ffe5a0;font-size:16px">PlantDex Field Pass</p>
 <div style="position:absolute;left:18px;top:46px">{ring('laurel', 92)}</div>
 <div style="position:absolute;left:128px;right:12px;top:44px"><h2 class="d2-title" style="font-size:28px">Mara</h2><p class="d2-label" style="color:#ffe5a0;margin-top:2px">Seedling Scholar</p><p class="d2-cap" style="margin-top:4px">Laurel frame</p></div>
 <div style="position:absolute;left:18px;right:18px;top:146px"><div class="row" style="justify-content:space-between"><p class="d2-label" style="font-size:18px">Level <span class="dash">[n]</span></p><p class="d2-cap"><span class="dash">[actual XP]</span> to next</p></div><div class="pit" style="margin-top:6px;height:12px"><i class="g" style="width:65%"></i></div></div>
 <div style="position:absolute;left:18px;right:18px;top:196px;height:52px;display:flex;gap:10px;align-items:center;background:#170d2b;padding:0 10px;border-left:4px solid #dd9ef6"><img src="{SPR}trifolium-pratense-growing.png" style="width:72px;image-rendering:pixelated;margin:-10px 0 -6px -6px" alt=""><p class="d2-cap" style="color:#f6ebfd;line-height:1.25"><b style="font-size:14px">Sidekick: Red Clover</b><br>Learn its card to help it grow.</p></div>
 {flora()}</div>
<div class="d2-abs" style="{G};top:392px"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">{''.join(f'<div style="background:#2e1a52;padding:4px 2px;text-align:center"><p class="d2-label" style="font-size:18px">{a}</p><p class="d2-cap">{b}</p></div>' for a,b in [('14 / 45','Discovered'),('4','Learned'),('3','Mastered')])}</div>
<div class="row" style="margin-top:12px"><a class="d2-btn d2-btn--secondary d2-notch" style="flex:1">Customize</a><a class="d2-btn d2-btn--tertiary tap" style="flex:1;justify-content:center">All frames</a></div></div>''', None)
FRAMES = [('field-notes', 'Field Notes', 'Yours from the start.', 1, ''), ('amber-ring', 'Amber Ring', 'Discover your first plant.', 1, ''), ('laurel', 'Laurel', 'Discover 10 plants.', 1, 'In use'),
 ('compass-rose', 'Compass Rose', 'Discover a plant from every habitat.', 0, ''), ('bloom', 'Bloom', 'Master 10 cards.', 0, '3 of 10 mastered'), ('starlight', 'Starlight', 'Discover every plant in the deck.', 0, '14 of 45 discovered')]
TITLES = [('Seedling Scholar', 'Yours from the start.', 1), ('Rare Finder', 'Discover 5 Rare plants.', 0), ('Epic Hunter', 'Discover every Epic plant in the deck.', 0), ('Field Researcher', 'Complete your first Field Research task.', 0)]
fr = ''.join(f'<div class="row" style="padding:10px 0;border-bottom:2px solid #42296f">{ring(f,56,locked=not ok)}<div style="flex:1;min-width:0"><p class="d2-label">{n}{" <span class=tag style=margin-left:6px;background:#ffe5a0>In use</span>" if x=="In use" else ""}</p><p class="d2-cap">{"" if ok else "To unlock: "}{c}</p>{f"<p class=d2-cap style=color:#c9a8ee>{x}</p>" if (x and x!="In use") else ""}</div>{"" if ok else ic("lock","#c9a8ee",3)}</div>' for f, n, c, ok, x in FRAMES)
tt = ''.join(f'<div class="row" style="padding:8px 0;border-bottom:2px solid #42296f"><div style="flex:1"><p class="d2-label">{n}</p><p class="d2-cap">{"" if ok else "To unlock: "}{c}</p></div>{"" if ok else ic("lock","#c9a8ee",3)}</div>' for n, c, ok in TITLES)
page('03b-frames-and-titles', f'''{header(back='Field Pass', av_on=True)}<div class="d2-abs" style="{G};top:66px;bottom:calc(var(--d2-nav-h) + var(--d2-safe-b));overflow:hidden"><p class="d2-section">Frames <span class="d2-cap">3 of 6 earned</span></p>{fr}<p class="d2-section" style="margin-top:12px">Titles</p>{tt}</div>''', None)
rr = lambda a, b: f'<div class="row tap" style="min-height:56px;border-bottom:2px solid #42296f;justify-content:space-between"><div><p class="d2-label">{a}</p><p class="d2-cap">{b}</p></div><span style="font-size:22px;color:#c9a8ee">&#8250;</span></div>'
page('03c-customize', f'''{header(back='Field Pass', av_on=True)}<div class="d2-abs" style="{G};top:66px"><p class="d2-section">Customize</p><p class="d2-cap" style="margin-top:2px">Only plants you have discovered, and frames and titles you have earned, can be chosen.</p>
<div style="margin-top:6px">{rr('Display name','Mara')}{rr('Signature plant','Dandelion')}{rr('Sidekick','Red Clover')}{rr('Featured card','Dandelion, card 01')}{rr('Frame','Laurel')}{rr('Title','Seedling Scholar')}{rr('Pinned achievements','First Find, Backyard Forager (up to 3)')}</div>
<p class="d2-cap" style="margin-top:10px">Your Field Pass is private to you. If you join the Field Board, only your display name, region and counts are shown there.</p></div>''', None)

# ===== 4 SCAN / IDENTIFICATION =====
def photos(single=False):
    box = lambda src, lab: f'<div style="flex:1;position:relative;aspect-ratio:1;overflow:hidden;border:3px solid #2a1450;background:#000"><img src="{src}" style="width:100%;height:100%;object-fit:cover;object-position:50% 45%" alt=""><i style="position:absolute;left:50%;top:0;bottom:0;border-left:1px dashed #fff9"></i><i style="position:absolute;top:50%;left:0;right:0;border-top:1px dashed #fff9"></i><span class="tag" style="position:absolute;left:6px;bottom:6px;background:#fbf4e4">{lab}</span></div>'
    if single: return f'<div style="aspect-ratio:2/1;border:3px solid #2a1450;overflow:hidden;position:relative;background:#000"><img src="{PH}dandelion-flower-head.webp" style="width:100%;height:100%;object-fit:cover;filter:grayscale(.85);opacity:.7" alt=""><span class="tag" style="position:absolute;left:6px;bottom:6px;background:#fbf4e4">Your photo</span></div>'
    return f'<div style="display:flex;gap:8px">{box(PH+"dandelion-flower-head.webp","Your photo")}{box(PH+"dandelion-flower-stalk.webp","Reference")}</div>'
def meter(n, word): return f'<div class="conf"><img src="{SC}g-search-ink.png" style="width:22px;height:22px;image-rendering:pixelated" alt=""><span class="seg">' + ''.join(f'<i class="{"f" if k<n else ""}"></i>' for k in range(4)) + f'</span><span class="d2-label">{word}</span></div>'
def tracker(reached):  # scanning != suggesting != collecting
    o = ''
    for k, a in enumerate(['Photographed', 'Suggested', 'Collected']):
        done = k < reached
        o += f'<span class="row" style="gap:6px;flex:1"><span style="width:20px;height:20px;flex:none;display:flex;align-items:center;justify-content:center;background:{"#2a1450" if done else "transparent"};border:2px {"solid" if done else "dashed"} #2a1450">{ic("check","#ffd54a") if done else ""}</span><span class="d2-cap" style="font-weight:{700 if done else 500}">{a}</span></span>'
    return f'<div class="row" style="gap:4px;margin-top:10px">{o}</div>'
SAFE = '<p class="d2-cap" style="border-left:4px solid #b3417c;padding-left:10px;margin-top:10px;color:#2a1450;font-size:14px">A suggestion only. Never eat or use a plant because an app named it.</p>'
KEY = '<p class="d2-cap" style="margin-top:8px"><b>Match</b> is how sure the identifier is about this photo. <b>Rarity</b> belongs to the card only.</p>'
def outcome(name, reached, eyebrow, head, body, primary, secondary, conf=None, extra='', ph='two', sci='', badge='', card=False):
    y = 'top:calc((100vw - 32px - 8px)/2 + 82px)' if ph == 'two' else 'top:calc((100vw - 32px)/2 + 82px)'
    cardh = f'<div style="position:relative;flex:none;width:64px;margin-right:6px"><img src="{CA}taraxacum-officinale.webp" style="width:64px;display:block;box-shadow:5px 7px 0 #d9c9a4;transform:rotate(2deg)" alt="Dandelion card"><span class="rar" style="left:-8px;bottom:-6px">{ic("gem","#ffd54a")}Common</span></div>' if card else ''
    body_ = f'''<div class="d2-abs" style="{G};{y};{INK}">{badge}<div class="row" style="align-items:flex-start;justify-content:space-between"><div><p class="d2-sci" style="color:#54417a;font-size:17px">{eyebrow}</p><h1 class="d2-display" style="font-size:28px">{head}</h1>{f'<p class="d2-sci" style="margin-top:2px">{sci}</p>' if sci else ''}</div>{cardh}</div>{f'<div style="margin-top:8px">{conf}</div>' if conf else ''}{tracker(reached)}<p class="d2-body" style="margin-top:10px">{body}</p>{extra}{SAFE}</div>'''
    page(name, header('Scan') + f'<div class="d2-abs" style="{G};top:62px">{photos(ph=="one")}</div>' + body_ + actions(primary + secondary), 'scan', bg='#fbf4e4', light=True, sizes=BOTH if name.endswith('likely') else ONE)
outcome('04b-scan-likely', 2, 'A likely match', 'Dandelion', 'Not yet collected. Compare the flower head with the reference; look-alikes exist. Collecting is your decision.', BTN('primary', 'Collect Dandelion'), TER('Not this plant'), meter(3, 'Likely, not certain'), KEY, sci='Taraxacum officinale', card=True)
cands = '<div style="display:grid;gap:8px;margin-top:10px">' + ''.join(f'<div class="row" style="padding:8px 10px;border:3px solid #d9c9a4;min-height:56px"><span style="width:22px;height:22px;border:3px solid #2a1450;border-radius:50%;flex:none"></span><div style="flex:1"><p class="d2-label">{a}</p><p class="d2-sci" style="font-size:15px">{b}</p></div><span style="display:flex;gap:3px">{"<i style=width:12px;height:12px;background:#2a1450></i>"*2}{"<i style=width:12px;height:12px;background:#d9c9a4></i>"*2}</span></div>' for a, b in [('Dandelion', 'Taraxacum officinale'), ("Cat's ear", 'Hypochaeris radicata')]) + '</div>'
outcome('04c-scan-ambiguous', 2, 'Two plants fit', 'Which is closer?', 'Pick the one that matches the reference. Nothing is collected until you choose and confirm.', BTN('disabled', 'Choose a match to continue'), TER('Take another photo'), None, cands)
outcome('04d-scan-weak', 2, 'A weak match', 'Maybe Dandelion', 'The photo may be blurry or too far away. This is not a confirmed identification and nothing was collected.', BTN('primary', 'Take another photo'), TER('Not this plant'), meter(1, 'Weak, probably not'))
outcome('04e-scan-rejected', 1, 'Not recognised as a plant', 'This does not look like a plant', 'The identifier did not find a plant in this photo. Nothing was suggested or collected.', BTN('primary', 'Take another photo'), TER('Back to Scan'), meter(0, 'No match'), ph='one')
outcome('04f-scan-library', 2, 'Identify only', 'Dandelion', 'Photos from your library can be identified but never collected. To collect a card, take the photo with the camera, outdoors.', BTN('primary', 'Open the camera'), TER('Done'), meter(3, 'Likely, not certain'), sci='Taraxacum officinale', badge='<p class="tag" style="margin-bottom:8px">Library photo: identify only</p>')
outcome('04g-scan-expired', 1, 'This scan expired', 'The scan timed out', 'Results are only kept for a short time. Your photos were not saved and nothing was collected.', BTN('primary', 'Scan again'), TER('Back to Scan'), ph='one')
outcome('04h-scan-failed', 1, 'Identifier unavailable', 'We could not reach the identifier', 'Something went wrong on our side. No suggestion was made and nothing was collected. Your photos are still on this phone.', BTN('primary', 'Try again'), TER('Back to Scan'), ph='one')
outcome('04i-scan-offline', 1, 'You are offline', 'Identifying needs a connection', 'Your photos stay on this phone and nothing was sent. Connect, then try again. Nothing was collected.', BTN('primary', 'Try again'), TER('Back to Scan'), ph='one')
outcome('04j-scan-refusal', 1, 'This photo cannot be used', 'We cannot use this photo', 'This phone could not process the file, so it was not sent. Location data is never uploaded or stored. Take the photo again with the camera.', BTN('primary', 'Open the camera'), TER('Back to Scan'), ph='one')
page('04a-scan-photo-review', f'''{header('Scan')}<div class="d2-abs" style="{G};top:62px">{photos()}<p class="d2-cap" style="margin-top:8px">Dashed lines mark each picture's centre. Keep the plant on them so photos compare like for like.</p><p class="d2-body" style="margin-top:8px;{INK}">1 of 3 photos added. Two or three photos of <b>one</b> plant help the identifier; they do not prove where you were. Nothing is sent yet.</p></div>''' + actions(BTN('primary', 'Identify this plant') + '<div class="row" style="width:100%;gap:16px"><a class="d2-btn d2-btn--secondary d2-notch" style="flex:1">Add a photo</a><a class="d2-btn d2-btn--tertiary tap" style="flex:1;justify-content:center">Retake</a></div>'), 'scan', bg='#fbf4e4', light=True)

# ===== 5 CONSENT / ACCOUNT (utility ground) =====
LAV = '#efe8f8'
LIST = lambda L: '<ul style="list-style:none;display:grid;gap:10px;margin-top:12px">' + ''.join(f'<li class="d2-body" style="display:flex;gap:10px"><span style="flex:none;margin-top:6px;width:10px;height:10px;background:#2a1450;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)"></span><span>{t}</span></li>' for t in L) + '</ul>'
def plain(name, title, body, acts, sizes=BOTH, kbd=False, active=None):
    page(name, header(title) + f'<div class="d2-abs" style="{G};top:64px;{INK}">{body}</div>' + actions(acts, kbd), active, bg=LAV, light=True, sizes=sizes, kbd=kbd)
plain('05a-consent', 'Send photos to identify?', f'<p class="d2-body">To suggest a plant, PlantDex sends your photos to a plant-identification service.</p>{LIST(["Only the photos are sent, resized. Camera location data is not uploaded or stored.","The answer is a suggestion, never a guarantee a plant is safe.","You can say no and still use the rest of PlantDex."])}', BTN('primary', 'Send photos') + TER('Not now'), active='scan')
plain('05b-account-gate', 'Keep your collection', f'<p class="d2-body">An account saves your cards, growth and Field Pass to PlantDex so they follow you to another phone.</p>{LIST(["Create account: free, with an email and password.","Sign in: if you already have one.","Continue without collecting: identify plants only. Nothing is added to a collection."])}', BTN('primary', 'Create account') + BTN('secondary', 'Sign in') + TER('Continue without collecting'))
def form(kind):
    f = lambda l, ph: f'<label class="lbl">{l}</label><div class="field">{ph}</div>'
    return '<div class="kbd-email">' + f('Email', 'name@example.com') + '</div>' + f('Password', '••••••••••') + ('<p class="d2-cap" style="margin-top:6px">At least 8 characters.</p><p class="d2-cap" style="margin-top:8px">PlantDex keeps your email and your collection. Your Field Pass stays private unless you join the Field Board.</p>' if kind == 'create' else '<p class="d2-cap" style="margin-top:8px"><u>Forgot your password?</u></p>')
plain('05c-create-account', 'Create account', form('create'), BTN('primary', 'Create account') + TER('I already have an account'))
plain('05d-sign-in', 'Sign in', form('in'), BTN('primary', 'Sign in') + TER('Create account instead'), sizes=ONE)
plain('05e-sign-in-keyboard', 'Sign in', form('in'), BTN('primary', 'Sign in'), kbd=True)

# ===== 6 FIELD BOARD =====
ROWS = [(1, 'Fern & Fox', 800, 16, 0), (1, 'Mara', 800, 14, 1), (3, 'Birch Pilgrim', 750, 15, 0), (4, 'Moss Cartographer', 650, 13, 0), (5, 'Sorrel', 450, 9, 0)]
def podium():
    pl = lambda x, h, sp, rk, c: f'<div style="position:absolute;left:{x}px;bottom:0;width:104px;text-align:center"><img src="{SPR}{sp}.png" style="width:104px;image-rendering:pixelated;margin-bottom:-18px;position:relative" alt=""><div style="height:{h}px;background:{c};border-top:4px solid #fff7;box-shadow:inset -8px 0 0 #0004;padding-top:6px;color:#2a1450"><span class="d2-label" style="font-size:20px">{rk}</span></div></div>'
    sc = lambda n, top: f'<img src="{ENV}scenery/layer-{n}.png" style="position:absolute;left:50%;margin-left:-195px;width:390px;top:{top}px;image-rendering:pixelated" alt="">'
    return f'''<div class="d2-abs" style="left:0;right:0;top:122px;height:200px;overflow:hidden;background:#21113d">{sc('sky',-60)}{sc('hills',20)}{sc('treeline',40)}<img src="{OBJ}pine@3x.png" style="position:absolute;left:50%;margin-left:-190px;bottom:0;width:102px;height:168px;image-rendering:pixelated" alt=""><img src="{OBJ}shrub-blossom@3x.png" style="position:absolute;left:50%;margin-left:100px;bottom:0;width:90px;height:72px;image-rendering:pixelated" alt="">
 <div style="position:absolute;left:50%;margin-left:-195px;width:390px;height:200px">{pl(48,56,'trifolium-pratense','1st','#c9a8ee')}{pl(143,56,'taraxacum-officinale','1st','#ffd54a')}{pl(238,36,'plantago-major','3rd','#f280b4')}</div></div>'''
ordn = {1: '1st', 3: '3rd', 4: '4th', 5: '5th'}
rows = ''.join(f'<div class="row" style="padding:10px 8px;border-bottom:2px solid #d9c9a4;{"background:#efe3c8;" if n=="Mara" else ""}min-height:56px"><span class="d2-label" style="width:52px">{"Tied " if r==1 else ""}{ordn[r]}</span><div style="flex:1;min-width:0"><p class="d2-label">{n}{" (you)" if n=="Mara" else ""}</p><p class="d2-cap">Georgia · {s} species · {c} challenge{"s" if c!=1 else ""}</p></div><span class="d2-label" style="font-size:18px;font-variant-numeric:tabular-nums">{p}</span></div>' for r, n, p, s, c in ROWS)
page('06a-field-board', f'''<div class="d2-abs" style="left:0;right:0;top:0;height:124px;background:#21113d"></div><style>.d2-mock{{color:#e3d3f3!important}}</style>{header(back='Explore')}<p class="d2-cap d2-abs" style="{G};top:62px;border-left:4px solid #dd9ef6;padding-left:10px;color:#e3d3f3!important;font-size:14px;right:76px"><b style="color:#f6ebfd">Scores are provisional.</b> PlantDex cannot verify anyone went outside; they are self-reported.</p>{podium()}
<div class="d2-abs" style="left:0;right:0;top:322px;bottom:0;background:#fbf4e4;{INK};padding:10px 16px;overflow:hidden"><div style="display:flex;gap:8px"><span class="chip on">Everyone</span><span class="chip">Georgia</span></div><div style="margin-top:4px">{rows}</div>
<p class="d2-cap" style="margin-top:8px">Ties are shown as ties. A species scores 50, a Field Research challenge 100; journal notes score 0.</p></div>''', 'compass', bg='#fbf4e4', light=True)
page('06b-field-board-join', header(back='Field Pass') + f'<div class="d2-abs" style="{G};top:64px;{INK}"><h1 class="d2-title">Join the Field Board?</h1><p class="d2-body" style="margin-top:6px">Joining is optional. You can leave any time.</p>{LIST(["Shown to others: your display name, your region (Georgia) and your counts.","Never shown: your photos, notes, exact places, dates, or which plants you found.","Not joining changes nothing about your collection or Field Pass."])}</div>' + actions(BTN('primary', 'Join the board') + TER('Not now')), 'compass', bg=LAV, light=True)

if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        for name, w, h in SHOTS:
            pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=3)
            pg.goto(f'file://{R}/html/{name}.html'); pg.wait_for_timeout(350)
            pg.screenshot(path=f'{R}/png/{name}{"-320x568" if w == 320 else ""}.png'); pg.close()
        b.close()
    json.dump(SHOTS, open(R + '/tools/shots.json', 'w'))
    print(len(SHOTS), 'shots')
