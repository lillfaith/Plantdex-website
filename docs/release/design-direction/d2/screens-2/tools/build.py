"""Builds html/*.html and renders png/*.png (390x844 and 320x568, DPR3). Run: python3 build.py
MOCKUPS ONLY. Sample data throughout; real values in the app come from the player's records."""
import os, json
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = R.rsplit('/docs/', 1)[0]
HERBS = json.load(open(REPO + '/src/data/herbs.json'))['herbs']
DX = '../../../d-hybrid/'; HA = DX + 'assets/'; CA = '../assets/cards/'
LABEL = 'MOCKUP: design exploration, not the app'
os.makedirs(R + '/html', exist_ok=True); os.makedirs(R + '/png', exist_ok=True)
SHOTS = []  # (name, w, h)

def px(rows, pal, scale=3, extra=''):
    """ASCII pixel art -> inline SVG (crisp)."""
    h = len(rows); w = max(len(r) for r in rows); o = ''
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in pal: o += f'<rect x="{x}" y="{y}" width="1" height="1" fill="{pal[c]}"/>'
    return f'<svg width="{w*scale}" height="{h*scale}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges" style="display:block;{extra}" aria-hidden="true">{o}</svg>'
LOCK = ['..XXXX..', '.X....X.', '.X....X.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX']
GEM = ['..XX..', '.XXXX.', 'XXXXXX', '.XXXX.', '..XX..']
STAR = ['...X...', '...X...', 'XXXXXXX', '.XXXXX.', '..XXX..', '.XX.XX.', '.X...X.']
CHECK = ['......X', '.....XX', 'X...XX.', 'XX.XX..', '.XXX...', '..X....']
COMPASS = ['.....XXXXXXXX.....', '...XXX......XXX...', '..XX....XX....XX..', '.XX....XXXX....XX.', '.X....XXXXXX....X.', 'XX...XXXXXXXX...XX', 'X.....XXXXXX.....X', 'X......XXXX......X', 'XX......XX......XX', '.X..............X.', '.XX............XX.', '..XX..........XX.', '...XXX......XXX...', '.....XXXXXXXX.....']
LEAF_C = ['X.....', 'XX....', 'XXX...', 'X.XX..', 'X..XXX', 'X....X'] 
def lock(c='#e6d3fa', s=3): return px(LOCK, {'X': c}, s)
def gem(c, s=3): return px(GEM, {'X': c}, s)

def nav(on):
    it = [('home', 'Home'), ('cards', 'Collection'), ('scan', 'Scan'), ('garden', 'Garden'), ('explore', 'Explore')]
    o = ''
    for k, l in it:
        cls = ('on ' if k == on else '') + ('scan' if k == 'scan' else '')
        if k == 'explore':
            ic = px(COMPASS, {'X': '#f2c75c' if k == on else '#c9a8ee'}, 3, 'margin:0 auto')
            ic = f'<div style="height:44px;display:flex;align-items:center;justify-content:center;width:auto">{ic}</div>'
        else:
            ic = f'<img src="{HA}scene/nav-{k}{"-on" if k == on else ""}.png" alt="">'
        o += f'<div class="{cls.strip()}">{ic}<span>{l}</span></div>'
    return f'<nav class="s2-nav" aria-label="Main">{o}</nav>'

def avatar(sp='taraxacum-officinale', ring='#f2c75c', size=44):
    return f'<span class="s2-av" style="width:{size}px;height:{size}px;border-color:{ring}"><img src="{HA}sprite/{sp}.png" alt="Profile"></span>'

def hdr(title, left='', av=True):
    return f'<div class="s2-hdr"><div class="s2-row">{left}<h1 class="dx-h2" style="font-size:26px">{title}</h1></div>{avatar() if av else ""}</div>'

def page(name, ground, body, css='', navon=None, sizes=((390, 844),), cls=''):
    html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{name}</title>
<link rel="stylesheet" href="{DX}dx.css"><link rel="stylesheet" href="../s2.css"><style>{css}</style></head><body><div class="dx-screen is-{ground} {cls}"><div class="dx-mock">{LABEL}</div>{body}{nav(navon) if navon else ''}</div></body></html>'''
    open(f'{R}/html/{name}.html', 'w').write(html)
    for w, h in sizes: SHOTS.append((name, w, h))

def card(i): return HERBS[i - 1]
def num(i): return f'{int(card(i)["cardNumber"]):02d}'

# ============ 1 COLLECTION ============
# sample state (illustrative): found 14 of 45
STATE = {1: 'mastered', 2: 'mastered', 3: 'learned', 4: None, 5: None, 6: 'learned', 7: None, 8: 'mastered', 9: 'found', 10: 'learned', 11: None, 12: 'found'}
def stage_pips(s):
    n = {'found': 1, 'learned': 2, 'mastered': 3}[s]
    return f'<span class="s2-stage {"m" if s=="mastered" else ""}">' + ''.join(f'<i class="{"f" if k < n else ""}"></i>' for k in range(3)) + '</span>'
def tile(i, cols):
    c = card(i); s = STATE[i]; nm = num(i); sid = c['id']
    if s is None:
        big = 30 if cols == 2 else 22
        t = f'''<div class="s2-tile"><div class="s2-lock"><div class="glow"></div><img class="sil" src="{CA}{sid}-still.png" alt=""><span class="no" style="font-size:{big}px">{nm}</span>
<span class="st dx-meta" style="font-size:14px">{lock('#e6d3fa',2)}<span>Not found yet</span></span></div></div>'''
        cap = f'<div class="s2-cap dx-meta" style="color:#e3d3f3">Card {nm}<br><span style="font-weight:500">Find it outdoors</span></div>' if cols == 2 else f'<div class="s2-cap dx-meta" style="color:#e3d3f3">Card {nm}</div>'
    else:
        mark = ''
        if s == 'mastered': mark = '<span class="s2-mark">' + px(STAR, {'X': '#2a1450'}, 2, 'margin:7px') .replace('<svg', '<svg') + '</span>'
        t = f'<div class="s2-tile"><img class="art" src="{CA}{sid}.webp" alt="{c["commonName"]} card">{mark}</div>'
        if s == 'mastered': t = t.replace('class="s2-mark"', 'class="s2-mark" style="background:#ffd54a;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)"')
        word = {'found': 'Found', 'learned': 'Learned', 'mastered': 'Mastered'}[s]
        cap = (f'<div class="s2-cap dx-meta">{nm} {c["commonName"]}<br>{stage_pips(s)} <span style="margin-left:4px">{word}</span></div>' if cols == 2
               else f'<div class="s2-cap dx-meta">{nm} {stage_pips(s)}<br>{word}</div>')
    return f'<div>{t}{cap}</div>'

def collection(cols, w, h):
    g = 'var(--dx-gutter)'; gap = 16 if cols == 2 else 10
    body = hdr('Collection') + f'''
<div class="dx-abs" style="left:{g};right:{g};top:76px">
 <div class="s2-row" style="justify-content:space-between;align-items:baseline"><p class="dx-label" style="font-size:18px"><span class="dx-reward" style="font-size:18px;color:#f6ebfd">14 of 45 found</span></p><p class="dx-meta dx-soft">8 learned · 3 mastered</p></div>
 <div class="s2-pit" style="margin-top:8px"><i style="width:31%"></i></div>
 <div class="s2-search" style="margin-top:12px"><svg width="20" height="20" viewBox="0 0 10 10" shape-rendering="crispEdges"><path fill="#c9a8ee" d="M2 0h4v1h1v1h1v4H7v1H6v1H2V7H1V6H0V2h1V1h1zM1 2v4h1v1h4V6h1V2H6V1H2v1zM7 8h1v1h1v1H8V9H7z"/></svg>Search by name or number</div>
 <div style="display:flex;gap:8px;margin:10px -{g} 0 0;overflow:hidden;padding-right:{g}"><span class="s2-chip on">All 45</span><span class="s2-chip">Found 14</span><span class="s2-chip">Learned</span><span class="s2-chip">Mastered</span><span class="s2-chip">Not found 31</span></div>
</div>
<div class="dx-abs" style="left:{g};right:{g};top:236px;bottom:calc(var(--dx-nav-h) + 0px);overflow:hidden;display:grid;grid-template-columns:repeat({cols},1fr);gap:{gap}px {gap}px;align-content:start;padding:4px 6px 0 0">
{''.join(tile(i, cols) for i in range(1, 13))}
</div>
<div class="dx-abs" style="left:0;right:0;bottom:var(--dx-nav-h);height:40px;background:linear-gradient(transparent,#170d2b)"></div>'''
    return body

for cols in (2, 3):
    page(f'01-collection-{cols}col', 'world', collection(cols, 390, 844), navon='cards', sizes=((390, 844), (320, 568)))

# ============ 2 PLANT DETAIL ============
D = card(1); B = D['back']
STEP = 'polygon(' + ','.join(f'{x}px {0 if (x//12)%2==0 else 6}px' for x in range(0, 400, 12)) + ',100% 100%,0 100%)'
def track(state, compact=False):
    if compact:
        return '<div style="display:flex;gap:8px;margin:6px 0">'+''.join(f'<span class="s2-tag" style="background:{"#2a1450" if k==0 else "#efe3c8"};color:{"#ffd54a" if k==0 else "#2a1450"}">{k+1} {n}</span>' for k,n in enumerate(['Found','Learned','Mastered']))+'</div><p class="dx-meta" style="color:#54417a">Step 1: you find this plant outdoors.</p>'
    # state: None, found, learned, mastered. real mechanics only (src/lib/mastery.ts blurbs)
    names = [('Found', 'You found this plant outdoors.'), ('Learned', 'You know what its card says.'), ('Mastered', 'You found it again after learning it.')]
    n = {None: 0, 'found': 1, 'learned': 2, 'mastered': 3}[state]; o = ''
    for k, (a, b) in enumerate(names):
        done = k < n; cur = k == n
        dot = f'<span style="width:28px;height:28px;flex:none;display:flex;align-items:center;justify-content:center;background:{"#2a1450" if done else "#fffaf0"};border:3px solid {"#2a1450" if (done or cur) else "#b9a77c"}">{px(CHECK,{"X":"#ffd54a"},2) if done else (lock("#8b7a55",2) if (state is None and k>0) or (k>n) else "")}</span>'
        o += f'<div style="display:flex;gap:12px;align-items:flex-start;padding:6px 0">{dot}<div><p class="dx-label" style="font-size:16px">{a}{" <span class=s2-tag style=margin-left:6px>Next step</span>" if cur else ""}</p><p class="dx-meta" style="color:#54417a">{b}</p></div></div>'
    return o
def detail(variant, w):
    g = 'var(--dx-gutter)'
    ph = ['Healing Traits', 'Compounds', 'Taste and aroma', 'Preparations and usable parts', 'Growing and season', 'Sources']
    acc = ''.join(f'<div class="s2-acc"><span>{t}</span><span style="font-size:22px;color:#54417a">+</span></div>' for t in ph)
    if variant == 'top':
        return f'''
<div class="dx-abs" style="inset:0 0 auto 0;height:430px;background:radial-gradient(ellipse at 50% 38%,#4b2f80 0%,#2e1a52 55%,#21113d 100%)"></div>
<div class="s2-hdr"><a class="dx-btn dx-btn--tertiary" style="min-height:44px;padding:0 14px 0 8px;color:#f6ebfd;border:2px solid #6b4fa0;background:#2e1a52;display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:16px"><svg width="14" height="20" viewBox="0 0 7 10" shape-rendering="crispEdges"><path fill="#f6ebfd" d="M4 0h2v1H5v1H4v1H3v1H2v2h1v1h1v1h1v1h1v1H4V9H3V8H2V7H1V6H0V4h1V3h1V2h1V1h1z"/></svg>Collection</a>{avatar()}</div>
<div class="dx-abs" style="left:50%;margin-left:-92px;top:84px;width:184px"><img src="{CA}taraxacum-officinale.webp" style="width:184px;display:block;box-shadow:8px 10px 0 #0b0618" alt="Dandelion card front"><span class="s2-rar">{gem('#ffd54a',2)}Common</span></div>
<div class="dx-abs" style="left:0;right:0;top:418px;height:18px;z-index:2;background:#fbf4e4;clip-path:{STEP};-webkit-clip-path:{STEP}"></div>
<div class="dx-abs" style="left:0;right:0;top:436px;bottom:0;background:#fbf4e4"></div>
<div class="dx-abs" style="left:50%;margin-left:-92px;top:84px;width:184px;height:324px;pointer-events:none"></div>
<div class="dx-abs" style="left:0;right:0;top:392px;z-index:3;display:flex;justify-content:center"><div style="display:flex;background:#170d2b;border:3px solid #6b4fa0;padding:3px;gap:3px"><span class="dx-label" style="padding:8px 18px;background:#e6d3fa;color:#2a1450;font-size:15px">Front</span><span class="dx-label" style="padding:8px 18px;color:#e6d3fa;font-size:15px;display:flex;gap:8px;align-items:center">Back <svg width="18" height="14" viewBox="0 0 9 7" shape-rendering="crispEdges"><path fill="#e6d3fa" d="M1 0h5v1H2v1H1zM6 0h1v1h1v1h1v2H8V2H7V1H6zM0 4h1v1h1v1h4v1H2V6H1V5H0z"/></svg></span></div></div>
<div class="dx-abs" style="left:{g};right:{g};top:458px;color:#2a1450;z-index:4"><p class="dx-meta" style="color:#54417a;font-weight:600">Card 01 · Taraxacum officinale</p><h1 class="dx-name" style="font-size:34px">Dandelion</h1>
<div style="margin-top:10px">{track('learned')}</div></div>
<div class="dx-actions" style="background:linear-gradient(transparent,#fbf4e4 30%)"><a class="dx-btn dx-btn--primary dx-notch">Find it again outdoors</a></div>'''
    # scrolled: sticky header + content + sticky action above nav
    return f'''
<div class="dx-abs" style="inset:0;background:#fbf4e4"></div>
<div class="dx-abs" style="left:0;right:0;top:0;height:78px;background:#2e1a52;border-bottom:3px solid #6b4fa0;z-index:30"></div>
<div class="s2-hdr" style="z-index:31"><div class="s2-row"><a style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:#170d2b;border:2px solid #6b4fa0"><svg width="14" height="20" viewBox="0 0 7 10" shape-rendering="crispEdges"><path fill="#f6ebfd" d="M4 0h2v1H5v1H4v1H3v1H2v2h1v1h1v1h1v1h1v1H4V9H3V8H2V7H1V6H0V4h1V3h1V2h1V1h1z"/></svg></a><h1 class="dx-h2" style="font-size:22px;color:#f6ebfd">Dandelion</h1></div><span class="dx-label" style="color:#e6d3fa;font-size:15px;border:2px solid #6b4fa0;padding:9px 12px;background:#170d2b">Show card</span></div>
<div class="dx-abs" style="left:{g};right:{g};top:92px;bottom:calc(var(--dx-nav-h) + 92px);overflow:hidden;color:#2a1450">
<p class="dx-h2" style="font-size:22px">Healing Traits</p>
<p class="dx-meta" style="color:#54417a;margin-top:2px;border-left:4px solid #b3417c;padding-left:10px">Traditional use, printed on the card. Not evidence, and not advice to use any plant.</p>
<div style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0">{''.join(f'<span class="s2-tag" style="background:#efe3c8">{t}</span>' for t in B['healingTraits'])}</div>
<p class="dx-h2" style="font-size:22px;margin-top:14px">Compounds</p>
<div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">{''.join(f'<span class="s2-tag" style="background:#efe3c8">{t}</span>' for t in B['compounds'])}</div>
<div style="margin-top:14px">{acc[acc.find('<div class="s2-acc"><span>Taste'):]}</div></div>
<div class="dx-abs" style="left:0;right:0;bottom:var(--dx-nav-h);height:92px;background:#fbf4e4;border-top:3px solid #d9c9a4;z-index:20;padding:14px var(--dx-gutter) 0"><a class="dx-btn dx-btn--primary dx-notch" style="width:100%">Find it again outdoors</a></div>'''
page('02a-plant-detail-top', 'paper', detail('top', 390), navon='cards', sizes=((390, 844), (320, 568)))
page('02b-plant-detail-scrolled', 'paper', detail('scroll', 390), navon='cards', sizes=((390, 844), (320, 568)))
# flipped (card back)
page('02c-plant-detail-back', 'paper', f'''
<div class="dx-abs" style="inset:0 0 auto 0;height:430px;background:radial-gradient(ellipse at 50% 38%,#4b2f80 0%,#2e1a52 55%,#21113d 100%)"></div>
<div class="s2-hdr"><a class="s2-chip" style="gap:6px">&#8249; Collection</a>{avatar()}</div>
<div class="dx-abs" style="left:50%;margin-left:-92px;top:84px;width:184px"><img src="{CA}taraxacum-officinale-back.webp" style="width:184px;display:block;box-shadow:8px 10px 0 #0b0618" alt="Dandelion card back"></div>
<div class="dx-abs" style="left:0;right:0;top:392px;z-index:3;display:flex;justify-content:center"><div style="display:flex;background:#170d2b;border:3px solid #6b4fa0;padding:3px;gap:3px"><span class="dx-label" style="padding:8px 18px;color:#e6d3fa;font-size:15px">Front</span><span class="dx-label" style="padding:8px 18px;background:#e6d3fa;color:#2a1450;font-size:15px">Back</span></div></div>
<div class="dx-abs" style="left:0;right:0;top:418px;height:18px;z-index:2;background:#fbf4e4;clip-path:{STEP}"></div>
<div class="dx-abs" style="left:0;right:0;top:436px;bottom:0;background:#fbf4e4"></div>
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:458px;color:#2a1450"><p class="dx-meta" style="color:#54417a">The back of the card, as printed. Everything on it is also listed below, as text.</p></div>''', navon='cards', sizes=((390, 844),))
# locked
LK = f'''
<div class="dx-abs" style="inset:0 0 auto 0;height:430px;background:radial-gradient(ellipse at 50% 38%,#4b2f80 0%,#2e1a52 55%,#21113d 100%)"></div>
<div class="s2-hdr"><a class="s2-chip" style="gap:6px">&#8249; Collection</a>{avatar()}</div>
<div class="dx-abs" style="left:50%;margin-left:-92px;top:84px;width:184px"><div class="s2-tile" style="width:184px"><div class="s2-lock" style="box-shadow:8px 10px 0 #0b0618"><div class="glow"></div><img class="sil" src="{CA}taraxacum-officinale-still.png" alt=""><span class="no" style="font-size:40px;left:14px;top:8px">01</span><span class="st dx-label" style="bottom:12px;font-size:16px">{lock('#e6d3fa',3)}<span>Not found yet</span></span></div></div></div>
<div class="dx-abs" style="left:0;right:0;top:392px;z-index:3;display:flex;justify-content:center"><div style="display:flex;background:#170d2b;border:3px solid #6b4fa0;padding:3px;gap:3px"><span class="dx-label" style="padding:8px 18px;background:#e6d3fa;color:#2a1450;font-size:15px">Front</span><span class="dx-label" style="padding:8px 18px;color:#8b7ab0;font-size:15px;display:flex;gap:8px;align-items:center">{lock('#8b7ab0',2)} Back</span></div></div>
<div class="dx-abs" style="left:0;right:0;top:418px;height:18px;z-index:2;background:#fbf4e4;clip-path:{STEP}"></div>
<div class="dx-abs" style="left:0;right:0;top:436px;bottom:0;background:#fbf4e4"></div>
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:458px;color:#2a1450;z-index:4"><p class="dx-meta" style="color:#54417a;font-weight:600">Card 01</p><h1 class="dx-name" style="font-size:30px">Not found yet</h1>
<p class="dx-body" style="font-size:16px;margin-top:4px">Find it outdoors with the camera to unlock this card. A find pays <span class="dx-placeholder">[actual XP]</span>.</p>
<div style="margin-top:8px">{track(None, True)}</div></div>
<div class="dx-actions" style="background:linear-gradient(transparent,#fbf4e4 30%)"><a class="dx-btn dx-btn--primary dx-notch">Scan a plant</a><a class="dx-btn dx-btn--tertiary" style="color:#2a1450">Read this card without finding it</a></div>'''
page('02d-plant-detail-locked', 'paper', LK, navon='cards', sizes=((390, 844), (320, 568)))

# ============ 3 FIELD PASS ============
def corner(rot):
    art = ['X.......', 'XX..X...', 'XXX.XX..', 'X.XXXXX.', 'X..XXXX.', 'X...XX..', 'X....X..']
    return f'<span style="position:absolute;{rot}">{px(art, {"X": "#b8892a"}, 3)}</span>'
RING = {  # approximations of FIELD_FRAMES styles
    'field-notes': ('#7c3fd0', '#2e1a5290', None), 'amber-ring': ('#f2c75cb3', '#f2c75c12', None),
    'laurel': ('#ffd54a', '#f2c75c1a', '#f2c75c66'), 'compass-rose': ('#4fd0e0c0', '#4fd0e017', '#4fd0e059'),
    'bloom': ('#f280b4cc', '#f280b41a', '#f280b459'), 'starlight': ('#ffe58a', '#f2c75c1f', '#c9a8ee8c')}
def ring(fid, size, sprite='taraxacum-officinale', locked=False):
    b, f, o = RING[fid]
    outer = f'<span style="position:absolute;inset:-6px;border:2px solid {o};border-radius:50%"></span>' if o else ''
    inner = f'<img src="{HA}sprite/{sprite}.png" style="width:150%;max-width:none;image-rendering:pixelated;margin-top:{size*.1}px;{"filter:brightness(0) invert(1);opacity:.25" if locked else ""}" alt="">'
    return f'<span style="position:relative;width:{size}px;height:{size}px;display:inline-flex;flex:none">{outer}<span style="width:100%;height:100%;border-radius:50%;border:3px solid {b};background:{f if not locked else "#21113d"};overflow:hidden;display:flex;align-items:center;justify-content:center;background-color:#2e1a52">{inner}</span></span>'
def fieldpass():
    g = 'var(--dx-gutter)'
    return f'''{hdr('Field Pass')}
<div class="dx-abs pas" style="left:{g};right:{g};top:84px;height:392px;background:linear-gradient(165deg,#3a2368,#21113d 70%);border:3px solid #b8892a;box-shadow:inset 0 0 0 3px #170d2b,inset 0 0 0 5px #6b4fa0,8px 10px 0 #0b0618;overflow:hidden">
 {corner('left:9px;top:9px')}{corner('right:9px;top:9px;transform:scaleX(-1)')}{corner('left:9px;bottom:9px;transform:scaleY(-1)')}{corner('right:9px;bottom:9px;transform:scale(-1,-1)')}
 <img src="{CA}trifolium-pratense-still.png" style="position:absolute;right:-70px;bottom:-26px;width:340px;image-rendering:pixelated;filter:brightness(0) invert(1);opacity:.07" alt="">
 <div style="position:absolute;left:0;right:0;top:20px;text-align:center"><p class="dx-eyebrow" style="font-size:17px">PlantDex Field Pass</p></div>
 <div style="position:absolute;left:0;right:0;top:58px;display:flex;justify-content:center" class="pr">{ring('laurel',116)}</div>
 <div class="pn" style="position:absolute;left:0;right:0;top:184px;text-align:center"><h2 class="dx-name" style="font-size:32px">Mara</h2><p class="dx-sci" style="font-size:17px;color:#ffe5a0;font-style:normal;font-family:var(--dx-sans);font-weight:700">Seedling Scholar</p></div>
 <div class="pl" style="position:absolute;left:22px;right:22px;top:262px"><div class="s2-row" style="justify-content:space-between"><p class="dx-label" style="font-size:20px">Level 3</p><p class="dx-meta dx-soft">780 / 1,200 XP</p></div><div class="s2-pit" style="margin-top:6px;height:12px"><i class="g" style="width:65%"></i></div><p class="dx-meta dx-soft" style="margin-top:6px">420 XP to Level 4. A Field Card unlocks there.</p></div>
 <div class="ps" style="position:absolute;left:22px;right:22px;bottom:18px;display:flex;gap:10px;align-items:center;background:#170d2b;padding:8px 12px;border-left:4px solid #dd9ef6"><img src="{HA}sprite/trifolium-pratense-growing.png" style="width:78px;image-rendering:pixelated;margin:-14px 0 -10px -8px" alt=""><p class="dx-meta" style="line-height:1.3"><b style="font-size:15px">Sidekick: Red Clover</b><br>Learn its card to help it grow.</p></div>
</div>
<div class="dx-abs" style="left:{g};right:{g};top:492px"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
{''.join(f'<div style="background:#2e1a52;padding:10px 4px;text-align:center"><p class="dx-label" style="font-size:22px">{a}</p><p class="dx-meta dx-soft">{b}</p></div>' for a,b in [('14 / 45','Found'),('8','Learned'),('3','Mastered')])}</div>
<p class="dx-label" style="margin-top:14px;font-size:16px">Pinned achievements</p>
<div style="display:flex;gap:8px;margin-top:6px"><span class="s2-chip">First Find</span><span class="s2-chip">Backyard Forager</span><span class="s2-chip" style="border-style:dashed;color:#c9a8ee;background:transparent">Empty slot</span></div>
<div class="s2-row" style="margin-top:14px"><a class="dx-btn dx-btn--secondary dx-notch" style="flex:1">Customize</a><a class="dx-btn dx-btn--tertiary" style="flex:1">All frames</a></div>
<p class="dx-meta dx-soft" style="margin-top:10px">Your Field Pass is private to you. If you join the Field Board, only the display name, region and counts you opt in to are shown.</p></div>'''
# the pass page is a profile destination (avatar), so no tab is active: keep nav for orientation
page('03a-field-pass', 'world', fieldpass(), css='@media (max-height:600px){.pas{height:410px!important}.pas .pr{top:34px!important}.pas .pr>span{transform:scale(.75);transform-origin:top center;height:90px!important}.pas .pn{top:130px!important}.pas .pn h2{font-size:26px!important}.pas .pl{top:196px!important}.pas .pl>p{display:none}.pas .ps{bottom:12px!important}.pas>div:first-of-type{display:none}}', navon='profile', sizes=((390, 844), (320, 568)))
FR = [('field-notes', 'Field Notes', 'Yours from the start.', 1, ''), ('amber-ring', 'Amber Ring', 'Discover your first plant.', 1, ''), ('laurel', 'Laurel', 'Discover 10 plants.', 1, 'In use'),
      ('compass-rose', 'Compass Rose', 'Discover a plant from every habitat.', 0, 'Woodland, Meadow, Wetland, Wayside, Garden'), ('bloom', 'Bloom', 'Master 10 cards.', 0, '3 of 10 mastered'), ('starlight', 'Starlight', 'Discover every plant in the deck.', 0, '14 of 45 found')]
TT = [('Seedling Scholar', 'Yours from the start.', 1), ('Rare Finder', 'Discover 5 Rare plants.', 0), ('Field Researcher', 'Complete your first Field Research task.', 0), ('Habitat Specialist', 'Discover 5 plants that share the same primary habitat, any habitat.', 0)]
def frames_page():
    g = 'var(--dx-gutter)'; o = ''
    for fid, nm, cond, ok, extra in FR:
        o += f'''<div style="display:flex;gap:14px;align-items:center;padding:10px 0;border-bottom:2px solid #42296f">{ring(fid, 62, locked=not ok)}<div style="flex:1"><p class="dx-label" style="font-size:17px">{nm}{' <span class="s2-tag" style="margin-left:6px;background:#ffe5a0">In use</span>' if extra=='In use' else ''}</p><p class="dx-meta" style="color:{'#e3d3f3'}">{'' if ok else 'To unlock: '}{cond}</p>{f'<p class="dx-meta" style="color:#c9a8ee">{extra}</p>' if (not ok and extra) else ''}</div>{'' if ok else lock('#c9a8ee',3)}</div>'''
    t = ''.join(f'<div class="s2-row" style="padding:8px 0;border-bottom:2px solid #42296f"><div style="flex:1"><p class="dx-label" style="font-size:16px">{n}</p><p class="dx-meta" style="color:#e3d3f3">{"" if ok else "To unlock: "}{c}</p></div>{"" if ok else lock("#c9a8ee",2)}</div>' for n, c, ok in TT)
    return f'''{hdr('Frames and titles', left='<a class="s2-chip" style="padding:0 12px">&#8249;</a>')}
<div class="dx-abs" style="left:{g};right:{g};top:80px;bottom:calc(var(--dx-nav-h) + 4px);overflow:hidden"><p class="dx-label" style="font-size:18px">Frames <span class="dx-meta dx-soft" style="font-weight:500">3 of 6 earned</span></p>{o}<p class="dx-label" style="font-size:18px;margin-top:14px">Titles</p>{t}</div>
<div class="dx-abs" style="left:0;right:0;bottom:var(--dx-nav-h);height:36px;background:linear-gradient(transparent,#170d2b)"></div>'''
page('03b-frames-and-titles', 'world', frames_page(), navon='profile', sizes=((390, 844),))

# ============ 4 SCAN ============
def photos(label2='Reference card photo', crop='50% 45%'):
    box = lambda src, lab, pos: f'<div style="flex:1;position:relative;aspect-ratio:1;overflow:hidden;border:3px solid #2a1450;background:#000"><img src="{src}" style="width:100%;height:100%;object-fit:cover;object-position:{pos}" alt=""><i style="position:absolute;left:50%;top:0;bottom:0;border-left:1px dashed #fff8"></i><i style="position:absolute;top:50%;left:0;right:0;border-top:1px dashed #fff8"></i><span class="dx-meta dx-notch" style="position:absolute;left:6px;bottom:6px;background:#fbf4e4;color:#2a1450;padding:1px 8px;font-weight:700">{lab}</span></div>'
    return f'<div style="display:flex;gap:8px">{box(HA+"photo/dandelion-flower-head.webp","Your photo",crop)}{box(HA+"photo/dandelion-flower-stalk.webp","Reference","50% 45%")}</div>'
def meter(n, word, sub=''):
    return f'<div class="s2-conf"><svg width="22" height="22" viewBox="0 0 11 11" shape-rendering="crispEdges"><path fill="#2a1450" d="M4 0h3v1h1v1h1v3H8v1H7v1H4V6H3V5H2V2h1V1h1zM3 2v3h1v1h3V5h1V2H7V1H4v1zM7 7h1v1h1v1h1v1H9V9H8V8H7z"/></svg><span class="seg">{''.join(f'<i class="{"f" if k<n else ""}"></i>' for k in range(4))}</span><span class="dx-label">{word}</span></div>{f"<p class=dx-meta style=color:#54417a;margin-top:2px>{sub}</p>" if sub else ""}'
SAFE = '<p class="dx-meta" style="border-left:4px solid #b3417c;padding-left:10px;margin-top:10px">A suggestion only. Never eat or use a plant because an app named it.</p>'
KEY = '<p class="dx-meta" style="color:#54417a;margin-top:8px"><b>Match</b> is how sure the identifier is about this photo. <b>Rarity</b> belongs to the card and says nothing about the match.</p>'
def result(state):
    g = 'var(--dx-gutter)'
    cardimg = lambda: f'<div style="position:relative;width:96px;flex:none"><img src="{CA}taraxacum-officinale.webp" style="width:96px;display:block;box-shadow:5px 7px 0 #d9c9a4;transform:rotate(2deg)" alt="Dandelion card"><span class="s2-rar" style="left:-8px;bottom:-4px;font-size:14px">{gem("#ffd54a",2)}Common</span></div>'
    top = f'<div class="dx-abs" style="left:{g};right:{g};top:30px">{photos()}</div>'
    y = 'top:calc((100vw - 2 * var(--dx-gutter) - 8px)/2 + 52px)'
    if state == 'likely':
        b = f'<div class="s2-row" style="align-items:flex-start;justify-content:space-between"><div><p class="dx-eyebrow">A likely match</p><h1 class="dx-name" style="font-size:30px">Dandelion</h1><p class="dx-sci" style="font-size:17px">Taraxacum officinale</p><div style="margin-top:8px">{meter(3,"Likely, not certain")}</div></div>{cardimg()}</div><p class="dx-body" style="font-size:16px;margin-top:8px">Compare the flower head with the reference. Look-alikes exist.</p>{SAFE}{KEY}'
        act = '<a class="dx-btn dx-btn--primary dx-notch">Collect Dandelion</a><a class="dx-btn dx-btn--tertiary">Not this plant</a>'
    elif state == 'ambiguous':
        c2 = lambda n, s, sel, m: f'<div class="s2-row" style="padding:10px;background:{"#fff" if sel else "transparent"};border:3px solid {"#2a1450" if sel else "#d9c9a4"}"><span style="width:22px;height:22px;border:3px solid #2a1450;border-radius:50%;background:{"#2a1450" if sel else "transparent"};flex:none"></span><div style="flex:1"><p class="dx-label">{n}</p><p class="dx-sci" style="font-size:15px">{s}</p></div><span class="s2-conf"><span class="seg">{"".join(f"<i class=\"{'f' if k<m else ''}\" style=width:12px></i>" for k in range(4))}</span></span></div>'
        b = f'<p class="dx-eyebrow">Two plants fit</p><h1 class="dx-name" style="font-size:28px">Which is closer?</h1><p class="dx-meta" style="margin-top:4px;color:#54417a">Match strength, from the identifier. Compare with the reference photo.</p><div style="display:grid;gap:8px;margin-top:10px">{c2("Dandelion","Taraxacum officinale",0,2)}{c2("Cat\'s ear","Hypochaeris radicata",0,2)}</div>{SAFE}'
        act = '<a class="dx-btn dx-btn--disabled dx-notch" aria-disabled="true">Choose a match to continue</a><a class="dx-btn dx-btn--tertiary">Take another photo</a>'
    elif state == 'weak':
        b = f'<p class="dx-eyebrow">A weak match</p><h1 class="dx-name" style="font-size:28px">Maybe Dandelion</h1><div style="margin-top:8px">{meter(1,"Weak, probably not")}</div><p class="dx-body" style="font-size:16px;margin-top:10px">The photo may be blurry or too far away. A closer, sharper photo of the flower or leaf helps.</p>{SAFE}'
        act = '<a class="dx-btn dx-btn--primary dx-notch">Take another photo</a><a class="dx-btn dx-btn--tertiary">Not this plant</a>'
    elif state == 'none':
        top = f'<div class="dx-abs" style="left:{g};right:{g};top:30px"><div style="aspect-ratio:2/1;border:3px solid #2a1450;overflow:hidden;position:relative"><img src="{HA}photo/dandelion-flower-head.webp" style="width:100%;height:100%;object-fit:cover;filter:grayscale(.8);opacity:.7" alt=""><span class="dx-meta dx-notch" style="position:absolute;left:6px;bottom:6px;background:#fbf4e4;padding:1px 8px;font-weight:700">Your photo</span></div></div>'
        y = 'top:calc((100vw - 2 * var(--dx-gutter))/2 + 52px)'
        b = f'<p class="dx-eyebrow">No match</p><h1 class="dx-name" style="font-size:28px">We could not match this</h1><div style="margin-top:8px">{meter(0,"No match")}</div><p class="dx-body" style="font-size:16px;margin-top:10px">That does not mean the plant is unknown, only that this photo was not enough. Nothing was added to your collection.</p>{SAFE}'
        act = '<a class="dx-btn dx-btn--primary dx-notch">Take another photo</a><a class="dx-btn dx-btn--tertiary">Back to Scan</a>'
    else:  # library identify-only
        b = f'<p class="s2-tag" style="background:#e6d3fa">Identify only</p><p class="dx-eyebrow" style="margin-top:8px">A likely match</p><h1 class="dx-name" style="font-size:28px">Dandelion</h1><p class="dx-sci" style="font-size:17px">Taraxacum officinale</p><div style="margin-top:8px">{meter(3,"Likely, not certain")}</div><p class="dx-body" style="font-size:16px;margin-top:10px">Photos from your library can be identified but cannot be collected. Cards unlock only from photos taken with the camera, outdoors.</p>{SAFE}'
        act = '<a class="dx-btn dx-btn--primary dx-notch">Open the camera</a><a class="dx-btn dx-btn--tertiary">Done</a>'
    return f'{top}<div class="dx-abs" style="left:{g};right:{g};{y}">{b}</div><div class="dx-actions" style="background:linear-gradient(transparent,#fbf4e4 24%)">{act}</div>'
for st in ('likely', 'ambiguous', 'weak', 'none', 'library'):
    page(f'04-scan-{st}', 'paper', result(st), navon='scan', sizes=((390, 844), (320, 568)) if st == 'likely' else ((390, 844),))
# photo review (alignment)
page('04-scan-photo-review', 'paper', f'''<div class="s2-hdr"><h1 class="dx-h2" style="font-size:24px">Check your photos</h1>{avatar()}</div>
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:84px">{photos()}
<p class="dx-meta" style="margin-top:8px;color:#54417a">Dashed lines mark the centre of each picture. Keep the plant on them so photos compare like for like.</p>
<p class="dx-body" style="font-size:16px;margin-top:10px">Photos 1 of 3 added. Two or three photos of <b>one</b> plant help the identifier; they do not prove where you were.</p></div>
<div class="dx-actions" style="background:linear-gradient(transparent,#fbf4e4 24%)"><a class="dx-btn dx-btn--primary dx-notch">Identify this plant</a><div style="display:flex;gap:16px;width:100%"><a class="dx-btn dx-btn--secondary dx-notch" style="flex:1">Add a photo</a><a class="dx-btn dx-btn--tertiary" style="flex:1">Retake</a></div></div>''', navon='scan', sizes=((390, 844),))

# ============ 5 CONSENT AND ACCOUNT ============
def plain(title, body, actions, sub=''):
    return f'<div class="s2-hdr"><h1 class="dx-h2" style="font-size:24px">{title}</h1></div><div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:84px">{body}</div><div class="dx-actions" style="background:linear-gradient(transparent,#efe8f8 24%)">{actions}</div>'
LIST = lambda items: '<ul style="list-style:none;display:grid;gap:10px;margin-top:12px">' + ''.join(f'<li class="dx-body" style="font-size:16px;display:flex;gap:10px"><span style="flex:none;margin-top:5px;width:10px;height:10px;background:#2a1450;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)"></span><span>{t}</span></li>' for t in items) + '</ul>'
page('05a-consent', 'plain', plain('Send photos to identify?', f'<p class="dx-body">To suggest a plant, PlantDex sends your photos to a plant-identification service.</p>{LIST(["Only the photos are sent, resized. Camera location data is not uploaded or stored.","The answer is a suggestion, never a guarantee a plant is safe.","You can say no and still use the rest of PlantDex."])}', '<a class="dx-btn dx-btn--primary dx-notch">Send photos</a><a class="dx-btn dx-btn--tertiary">Not now</a>'), navon=None, sizes=((390, 844), (320, 568)))
page('05b-account-gate', 'plain', plain('Keep your collection', f'<p class="dx-body">An account saves your cards, growth and Field Pass to PlantDex, so they follow you to another phone.</p>{LIST(["Create account: free, with an email and password.","Sign in: if you already have one.","Continue without collecting: identify plants, but nothing is saved to a collection."])}', '<a class="dx-btn dx-btn--primary dx-notch">Create account</a><a class="dx-btn dx-btn--secondary dx-notch">Sign in</a><a class="dx-btn dx-btn--tertiary">Continue without collecting</a>'), sizes=((390, 844), (320, 568)))
def form(kind):
    f = lambda l, t, ph: f'<label class="s2-lbl" for="{l}">{l}</label><div class="s2-field" style="display:flex;align-items:center;color:#54417a">{ph}</div>'
    fields = f('Email', 'e', 'name@example.com') + f('Password', 'p', '••••••••••') + ('<p class="dx-meta" style="margin-top:6px;color:#54417a">At least 8 characters.</p>' if kind == 'create' else '<p class="dx-meta" style="margin-top:8px"><u>Forgot your password?</u></p>')
    note = '<p class="dx-meta" style="margin-top:12px;color:#54417a">PlantDex keeps your email and your collection. Your Field Pass stays private unless you join the Field Board.</p>' if kind == 'create' else ''
    return plain('Create account' if kind == 'create' else 'Sign in', fields + note, f'<a class="dx-btn dx-btn--primary dx-notch">{"Create account" if kind=="create" else "Sign in"}</a><a class="dx-btn dx-btn--tertiary">{"I already have an account" if kind=="create" else "Create account instead"}</a>')
page('05c-create-account', 'plain', form('create'), sizes=((390, 844),))
page('05d-sign-in', 'plain', form('in'), sizes=((390, 844),))

# ============ 6 FIELD BOARD ============
ROWS = [(1, 'Fern & Fox', 'Oregon', 650, 13, 0, 0), (1, 'Mara', 'Oregon', 650, 9, 2, 0), (3, 'Birch Pilgrim', 'Vermont', 600, 12, 0, 0), (4, 'Moss Cartographer', 'Oregon', 450, 9, 0, 0), (5, 'Sorrel', 'Maine', 350, 5, 1, 0)]
def board():
    g = 'var(--dx-gutter)'
    pl = lambda x, h, sp, nm, pts, c, rk: f'<div style="position:absolute;left:{x}px;bottom:0;width:104px;text-align:center"><img src="{HA}sprite/{sp}.png" style="width:100px;image-rendering:pixelated;margin-bottom:-14px;position:relative" alt=""><div style="height:{h}px;background:{c};border-top:4px solid #fff8;box-shadow:inset -8px 0 0 #0004;display:flex;flex-direction:column;align-items:center;padding-top:6px;color:#2a1450"><span class="dx-label" style="font-size:20px">{rk}</span></div></div>'
    rows = ''.join(f'<div class="s2-row" style="padding:10px 0;border-bottom:2px solid #d9c9a4;{"background:#efe3c8;margin:0 -8px;padding:10px 8px" if n=="Mara" else ""}"><span class="dx-label" style="width:46px;font-size:17px">{"Tied " if r==1 else ""}{r}{"st" if r==1 else "rd" if r==3 else "th"}</span><div style="flex:1;min-width:0"><p class="dx-label" style="font-size:16px">{n}{" (you)" if n=="Mara" else ""}</p><p class="dx-meta" style="color:#54417a">{rg} · {s} species · {c} challenge{'s' if c!=1 else ''}</p></div><span class="dx-label" style="font-size:18px;font-variant-numeric:tabular-nums">{p}</span></div>' for r, n, rg, p, s, c, _ in ROWS)
    return f'''<div class="dx-abs" style="left:0;right:0;top:0;height:140px;background:#21113d"></div>{hdr('Field Board', left='<a class="s2-chip" style="padding:0 12px">&#8249;</a>')}
<div class="dx-abs" style="left:{g};right:{g};top:76px"><p class="dx-meta" style="color:#e3d3f3;border-left:4px solid #dd9ef6;padding-left:10px"><b style="color:#f6ebfd">Scores are provisional.</b> PlantDex does not verify that anybody went outside, so they are self-reported.</p></div>
<div class="dx-abs" style="left:0;right:0;top:140px;height:190px;background:linear-gradient(#2e1a52,#21113d)">
 <div style="position:absolute;left:50%;margin-left:-195px;width:390px;height:190px">{pl(40,56,'trifolium-pratense','','', '#c9a8ee','1st')}{pl(143,86,'taraxacum-officinale','','', '#ffd54a','1st')}{pl(246,40,'plantago-major','','', '#f280b4','3rd')}</div></div>
<div class="dx-abs" style="left:0;right:0;top:330px;bottom:var(--dx-nav-h);background:#fbf4e4;color:#2a1450;padding:12px var(--dx-gutter);overflow:hidden">
 <div style="display:flex;gap:8px"><span class="s2-chip on" style="height:36px">Everyone</span><span class="s2-chip" style="height:36px;background:#fff;color:#2a1450;border-color:#d9c9a4">Oregon</span></div>
 <div style="margin-top:6px">{rows}</div>
 <p class="dx-meta" style="color:#54417a;margin-top:10px">Same points, same place: a tie is shown as a tie. A species scores 50, a Field Research challenge 100; journal notes score 0.</p></div>'''
page('06-field-board', 'paper', board(), css='.s2-hdr h1{color:#f6ebfd}.dx-soft{color:#e3d3f3}.dx-mock{color:#e3d3f3!important}', navon='explore', sizes=((390, 844),))
page('06b-field-board-join', 'plain', f'''<div class="s2-hdr"><h1 class="dx-h2" style="font-size:24px">Join the Field Board?</h1></div><div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:84px"><p class="dx-body">Joining is optional. You can leave any time.</p>{LIST(["Shown to others: your display name, your region and your counts.","Never shown: your photos, notes, exact places, dates, or which plants you found.","Not joining changes nothing about your collection or Field Pass."])}</div><div class="dx-actions" style="background:linear-gradient(transparent,#efe8f8 24%)"><a class="dx-btn dx-btn--primary dx-notch">Join the board</a><a class="dx-btn dx-btn--tertiary">Not now</a></div>''', navon=None, sizes=((390, 844),))

# ============ RENDER ============
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, w, h in SHOTS:
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=3)
        pg = ctx.new_page(); pg.goto(f'file://{R}/html/{name}.html'); pg.wait_for_timeout(400)
        pg.screenshot(path=f'{R}/png/{name}{"-320x568" if w == 320 else ""}.png'); ctx.close()
    b.close()
print(len(SHOTS), 'shots')
