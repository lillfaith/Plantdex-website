#!/usr/bin/env python3
"""Direction B mockup builder. Static HTML -> PNG (Playwright). Not app code.
Run from repo root: python3 docs/release/design-direction/b-pocket-dex/build.py"""
import json, math, shutil, glob, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '../../../..'))
PUB = os.path.join(REPO, 'public')
A = os.path.join(HERE, 'assets')
SP = json.load(open(os.path.join(REPO, 'src/data/sprites.json')))
HB = {h['id']: h for h in json.load(open(os.path.join(REPO, 'src/data/herbs.json')))['herbs']}
IDS = list(HB)

def copy_assets():
    want = {'plantdex-logo.png': 'plantdex-logo.png',
            'cards/taraxacum-officinale.webp': 'card/taraxacum-officinale.webp'}
    for i in IDS[:12]:
        want[f'cards/chip/{i}.webp'] = f'chip/{i}.webp'
        want[f'cards/animated/still/{i}.png'] = f'sprite/{i}.png'
    for s in ('sprout', 'growing'):
        want[f'cards/animated/still/taraxacum-officinale-{s}.png'] = f'sprite/taraxacum-officinale-{s}.png'
    want['cards/thumb/taraxacum-officinale.webp'] = 'thumb/taraxacum-officinale.webp'
    for r in ('dandelion-flower-head', 'dandelion-flower-stalk', 'dandelion-rosette-leaf', 'dandelion-seed-head',
              'hypochaeris-branched-stalks', 'hypochaeris-leaf-hairs'):
        want[f'reference/dandelion/{r}.webp'] = f'photo/{r}.webp'
    for s, d in want.items():
        t = os.path.join(A, d); os.makedirs(os.path.dirname(t), exist_ok=True)
        if not os.path.exists(t): shutil.copy(os.path.join(PUB, s), t)

C = dict(p950='#17101c', p900='#211827', p800='#2b2033', p700='#362941', p600='#43334f',
         v900='#3d0a63', v800='#56108a', v700='#7016b4', v600='#9c21f8', v500='#bf70fb', v400='#dd9ef6',
         v300='#ddd0ef', v200='#ecd4fb', v100='#f6ebfd', g500='#ffd54a', g400='#ffe27a',
         pink='#f280b3', leaf='#a8d04a', idle='#b7a6c6')

CSS = """
@font-face{font-family:Outfit;src:url(../assets/fonts/outfit-400.ttf);font-weight:400}
@font-face{font-family:Outfit;src:url(../assets/fonts/outfit-700.ttf);font-weight:700}
@font-face{font-family:Outfit;src:url(../assets/fonts/outfit-800.ttf);font-weight:800}
@font-face{font-family:Silk;src:url(../assets/fonts/silkscreen-400.ttf);font-weight:400}
@font-face{font-family:Silk;src:url(../assets/fonts/silkscreen-700.ttf);font-weight:700}
:root{@@VARS@@}
*{box-sizing:border-box;margin:0;padding:0}
body{background:#000;font-family:Outfit,sans-serif;color:var(--v100)}
.scr{position:relative;overflow:hidden;background:var(--p950)}
.mock{position:absolute;left:0;right:0;top:0;height:22px;z-index:50;background:var(--p950);color:var(--v400);font:700 9px/22px Silk;letter-spacing:.04em;text-align:center;text-transform:uppercase}
.silk{font-family:Silk;text-transform:uppercase;letter-spacing:.02em}
.abs{position:absolute!important}
img.px,.pxi{image-rendering:pixelated}
/* 4px stepped-corner pixel panel: edge via 4 box-shadows, no radius, no blur */
.pb{background:var(--f,var(--p700));margin:4px;position:relative;box-shadow:0 -4px 0 0 var(--e,var(--p600)),0 4px 0 0 var(--e,var(--p600)),-4px 0 0 0 var(--e,var(--p600)),4px 0 0 0 var(--e,var(--p600)),inset 0 -4px 0 0 var(--s,rgba(0,0,0,.28))}
.gold{--f:var(--g500);--e:var(--p950);--s:#c9962a;color:var(--p950)}
.btn{display:flex;align-items:center;justify-content:center;gap:10px;height:56px;font:700 17px/1 Silk;text-transform:uppercase;letter-spacing:.03em}
.btn svg{width:24px;height:24px}
.link{font:700 12px/1 Silk;color:var(--v400);text-transform:uppercase;text-align:center;letter-spacing:.03em}
.lamp{display:inline-block;width:12px;height:12px;background:var(--p700);box-shadow:0 0 0 2px var(--p950)}
.lamp.on{background:var(--g500)}.lamp.pk{background:var(--pink)}.lamp.lv{background:var(--v400)}
.lamps{display:inline-flex;gap:6px;padding:2px}
.sprite{position:relative;flex:none}
.sprite i{position:absolute;inset:0;background-size:100% 100%;image-rendering:pixelated}
.hdr{position:absolute;left:0;right:0;top:22px;height:48px;display:flex;align-items:center;gap:10px;padding:0 16px}
.hdr b{font:700 15px Silk;color:var(--g500);letter-spacing:.04em;text-transform:uppercase}
.hdr .r{margin-left:auto;display:flex;align-items:center;gap:8px;font:700 12px Silk;color:var(--v300)}
.dlg{display:flex;align-items:flex-end;gap:6px}
.bub{--f:var(--v200);--e:var(--p950);--s:#b9a4d6;color:var(--p950);font:400 15.5px/1.32 Outfit;padding:10px 14px 12px;position:relative;flex:1;margin:4px}
.bub.dk{--f:var(--p800);--e:var(--p600);--s:rgba(0,0,0,.35);color:var(--v100)}
.bub:before{content:"";position:absolute;left:-12px;bottom:14px;width:8px;height:8px;background:var(--f);box-shadow:-4px 0 0 var(--f),-4px 4px 0 var(--e),-8px 4px 0 var(--e),0 -4px 0 var(--e),0 4px 0 var(--e),-4px -4px 0 var(--e)}
.bub b{font-weight:800}
.note{font:400 12.5px/1.35 Outfit;color:var(--v400)}
.nav{position:absolute;left:0;right:0;bottom:0;height:96px;background:var(--p900);border-top:4px solid var(--p600);z-index:20}
.nav .rail{position:absolute;left:10px;right:10px;bottom:12px;top:14px;display:grid;grid-template-columns:1fr 1fr 1.3fr 1fr 1fr;gap:6px;align-items:end}
.cart{height:62px;background:var(--p700);box-shadow:0 -4px 0 0 var(--p600),-4px 0 0 0 var(--p600),4px 0 0 0 var(--p600),inset 0 -18px 0 0 var(--p800);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:8px;color:var(--idle);position:relative}
.cart svg{width:30px;height:30px;fill:currentColor}
.cart span{position:absolute;bottom:3px;font:700 10.5px/12px Silk;letter-spacing:.02em;text-transform:uppercase}
.cart.on{background:var(--g500);color:var(--p950);height:70px;box-shadow:0 -4px 0 0 var(--p950),-4px 0 0 0 var(--p950),4px 0 0 0 var(--p950),inset 0 -18px 0 0 #e0b232}
.cart.scan{height:76px;background:var(--v700);color:var(--v100);box-shadow:0 -4px 0 0 var(--p950),-4px 0 0 0 var(--p950),4px 0 0 0 var(--p950),inset 0 -18px 0 0 var(--v800)}
.cart.scan svg{width:38px;height:38px}
.cart.scan.on{background:var(--g500);color:var(--p950);box-shadow:0 -4px 0 0 var(--p950),-4px 0 0 0 var(--p950),4px 0 0 0 var(--p950),inset 0 -18px 0 0 #e0b232}
.cart.scan:before,.cart:not(.scan):before{content:"";position:absolute;top:-4px;left:50%;margin-left:-12px;width:24px;height:4px;background:transparent}
.brk{position:absolute;width:34px;height:34px;border:0 solid var(--g500)}
.brk.tl{left:0;top:0;border-left-width:6px;border-top-width:6px}.brk.tr{right:0;top:0;border-right-width:6px;border-top-width:6px}
.brk.bl{left:0;bottom:0;border-left-width:6px;border-bottom-width:6px}.brk.br{right:0;bottom:0;border-right-width:6px;border-bottom-width:6px}
.brks{position:absolute}
.ph{background-size:cover;background-position:center;position:absolute;inset:0}
""".replace("@@VARS@@", ';'.join(f'--{k}:{v}' for k, v in C.items()))

ICONS = {
 'home': ["....oo....", "...oooo...", "..oooooo..", ".oooooooo.", "oooooooooo", ".########.", ".###..###.", ".###..###.", ".###..###.", ".########."],
 'dex': [".########.", ".#......#.", ".#..oo..#.", ".#.oooo.#.", ".#..oo..#.", ".#..##..#.", ".#.####.#.", ".#......#.", ".########.", ".........."],
 'scan': ["###....###", "#........#", "#........#", "..........", "....oo....", "....oo....", "..........", "#........#", "#........#", "###....###"],
 'garden': ["...oo.oo..", "..oooooo..", "..oooooo..", "...oooo...", "....##....", "....##....", ".#..##..#.", "..######..", "..........", ".........."],
 'you': ["...####...", "..######..", "..######..", "..######..", "...####...", "..........", ".########.", "##########", "##########", "##########"],
}
def icon(n):
    r = ''.join(f'<rect x="{x}" y="{y}" width="1" height="1"/>' for y, row in enumerate(ICONS[n]) for x, ch in enumerate(row) if ch != '.')
    return f'<svg viewBox="0 0 10 10" shape-rendering="crispEdges">{r}</svg>'

def nav(active):
    items = [('home', 'Home'), ('dex', 'Dex'), ('scan', 'Scan'), ('garden', 'Garden'), ('you', 'You')]
    h = ''.join(f'<div class="cart {"scan" if k=="scan" else ""} {"on" if k==active else ""}">{icon(k)}<span>{l}</span></div>' for k, l in items)
    return f'<nav class="nav"><div class="rail">{h}</div></nav>'

def spr(i, w, shift=True, stage=None, css=''):
    key = i if stage is None else None
    d = SP[i] if stage is None else SP[i]['stages'][stage]
    h = w * d['frameHeight'] / d['frameWidth']
    c = d['content']; cx = (c['left'] + c['right']) / 2
    ml = (0.5 - cx) * w if shift else 0
    path = f"../assets/sprite/{d['herbId']}.png"
    return f'<div class="sprite" style="width:{w}px;height:{h:.0f}px;margin-left:{ml:.0f}px;{css}"><i style="background-image:url({path})"></i></div>'

def lamps(n, total=3, cls=''):
    return '<span class="lamps">' + ''.join(f'<i class="lamp {cls if k<n else ""} {"on" if (k<n and not cls) else ""}"></i>' for k in range(total)) + '</span>'

def hdr(title, right='LV 1'):
    return (f'<div class="hdr"><img src="../assets/plantdex-logo.png" width="30" height="32" class="px"><b>{title}</b>'
            f'<div class="r">{right}</div></div>')

def page(name, body, w=390, h=844, extra=''):
    html = f'<!doctype html><meta charset=utf-8><meta name=viewport content="width={w}"><style>{CSS}{extra}</style><body><div class="scr" style="width:{w}px;height:{h}px"><div class="mock">MOCKUP: design exploration, not the app</div>{body}</div></body>'
    open(os.path.join(HERE, 'src', name + '.html'), 'w').write(html)
    return name, w, h

def pixcircle(r, cell, fill, cx=None, cy=None):
    cx = r if cx is None else cx; cy = r if cy is None else cy
    out = []
    for dy in range(-r, r + 1):
        dx = int(math.sqrt(max(r * r + r * 0.6 - dy * dy, 0)) + 0.0)
        out.append(f'<rect x="{(cx-dx)*cell}" y="{(cy+dy)*cell}" width="{(2*dx+1)*cell}" height="{cell}" fill="{fill}"/>')
    return ''.join(out)

def dial(photos=1):
    cell = 6; R = 12; S = (2 * R + 1) * cell
    s = pixcircle(R, cell, C['p950']) + pixcircle(R - 1, cell, C['p800'], R, R) + pixcircle(R - 3, cell, C['p950'], R, R)
    for k in range(24):
        a = k / 24 * 2 * math.pi - math.pi / 2
        x = round(R + (R - 2) * math.cos(a)); y = round(R + (R - 2) * math.sin(a))
        col = C['g500'] if k < photos * 3 + 1 and k % 1 == 0 and k < 1 + photos * 3 - 0 and k % 3 == 0 else C['idle']
        s += f'<rect x="{x*cell}" y="{y*cell}" width="{cell}" height="{cell}" fill="{col}"/>'
    s += pixcircle(R - 5, cell, C['g500'], R, R) + pixcircle(R - 6, cell, '#e0b232', R, R)
    s += pixcircle(R - 8, cell, C['g500'], R, R)
    return f'<svg width="{S}" height="{S}" viewBox="0 0 {S} {S}" shape-rendering="crispEdges">{s}</svg>'

def scenery(w, h, seed=3):
    """LCD-glass diorama for the Garden: 4 lavender tones, hard 8px steps, 2px dither."""
    import random; rnd = random.Random(seed); s = []
    tones = [C['v200'], C['v300'], C['v400'], C['v500']]
    s.append(f'<rect width="{w}" height="{h}" fill="{tones[0]}"/>')
    for y in range(0, int(h * .5), 16):  # sky bands
        s.append(f'<rect y="{y}" width="{w}" height="8" fill="{C["v100"]}"/>') if y % 32 == 0 else None
    def ridge(base, amp, tone, step=16, sd=1):
        rr = random.Random(sd); y = base; pts = []
        for x in range(0, w + step, step):
            y = max(base - amp, min(base + amp, y + rr.choice([-8, 0, 0, 8]))); pts.append((x, y))
        for x, yy in pts:
            s.append(f'<rect x="{x}" y="{yy}" width="{step}" height="{h-yy}" fill="{tone}"/>')
            for dx in range(0, step, 4):  # dither fringe
                if (dx // 4) % 2 == 0: s.append(f'<rect x="{x+dx}" y="{yy-4}" width="4" height="4" fill="{tone}"/>')
    ridge(int(h * .42), 24, tones[1], sd=2); ridge(int(h * .52), 16, tones[2], sd=5)
    gy = int(h * .60)
    s.append(f'<rect y="{gy}" width="{w}" height="{h-gy}" fill="{C["v600"]}"/>')
    s.append(f'<rect y="{gy}" width="{w}" height="8" fill="{C["v500"]}"/>')
    for k in range(40):  # grass ticks
        x = rnd.randrange(0, w // 4) * 4; y = gy + rnd.randrange(2, (h - gy) // 4) * 4
        s.append(f'<rect x="{x}" y="{y}" width="4" height="8" fill="{C["v700"]}"/>')
    # sun: hard gold square-circle, no glow
    s.append(f'<g transform="translate({w-96},{int(h*.12)})">{pixcircle(3, 8, C["g500"])}</g>')
    return f'<svg class="abs" style="left:0;top:0" width="{w}" height="{h}" shape-rendering="crispEdges">{"".join(x for x in s if x)}</svg>'

def sunburst(w, h, cx, cy):
    s = []; n = 16
    for k in range(n):
        a0 = k / n * 2 * math.pi; a1 = (k + 1) / n * 2 * math.pi; R = 1200
        col = C['p900'] if k % 2 else C['p800']
        s.append(f'<polygon points="{cx},{cy} {cx+R*math.cos(a0):.0f},{cy+R*math.sin(a0):.0f} {cx+R*math.cos(a1):.0f},{cy+R*math.sin(a1):.0f}" fill="{col}"/>')
    return f'<svg class="abs" style="left:0;top:0" width="{w}" height="{h}" shape-rendering="crispEdges">{"".join(s)}</svg>'

def bg(path, cls='ph', css=''):
    return f'<div class="{cls}" style="background-image:url(../assets/photo/{path}.webp);{css}"></div>'

def brackets(x, y, w, h):
    return f'<div class="brks" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px"><i class="brk tl"></i><i class="brk tr"></i><i class="brk bl"></i><i class="brk br"></i></div>'

def chip(i, state, n=None, w=106):
    h = round(w * 181 / 112); num = HB[i]['cardNumber']
    edge = {'und': C['p600'], 'found': C['v400'], 'learned': C['v300'], 'mastered': C['g500'], 'new': C['pink']}[state]
    flt = 'filter:brightness(.16) saturate(0);' if state == 'und' else ''
    nl = {'und': 0, 'found': 1, 'learned': 2, 'mastered': 3, 'new': 1}[state]
    lm = ''.join(f'<i class="lamp {"on" if k<nl else ""}" style="width:10px;height:10px"></i>' for k in range(3))
    flag = f'<div class="abs silk" style="right:-6px;top:-10px;background:{C["pink"]};color:{C["p950"]};font:700 11px/1 Silk;padding:4px 5px;z-index:3;box-shadow:0 0 0 3px {C["p950"]}">NEW</div>' if state == 'new' else ''
    q = f'<div class="abs silk" style="inset:0;display:flex;align-items:center;justify-content:center;font:700 34px Silk;color:{C["p600"]}">?</div>' if state == 'und' else ''
    return (f'<div style="width:{w}px;position:relative"><div class="pb" style="--e:{edge};--f:{C["p900"]};margin:4px;height:{h}px">'
            f'<img class="px" src="../assets/chip/{i}.webp" width="{w}" height="{h}" style="display:block;{flt}">{q}{flag}'
            f'<div class="abs silk" style="left:0;top:0;background:{C["p950"]};color:{C["g500"] if state!="und" else C["idle"]};font:700 12px/1 Silk;padding:4px 5px">#{num:02d}</div></div>'
            f'<div style="display:flex;justify-content:center;gap:5px;margin-top:10px">{lm}</div></div>')

# ------------------------------------------------------------------ screens
SAFE = 'Collect with the camera only. Leave plants where they grow.'
SCANICON = icon('scan')

def home_new():
    b = hdr('Plantdex', 'LV 1') 
    b += ('<div class="abs" style="left:16px;right:16px;top:80px;height:446px">'
          '<div class="pb" style="--e:%(e)s;--f:%(f)s;height:100%%;overflow:hidden">'
          '<div class="abs silk" style="left:0;right:0;top:14px;text-align:center;color:%(g)s;font:700 15px Silk">Card 01 &middot; not found yet</div>'
          '<img class="px" src="../assets/thumb/taraxacum-officinale.webp" style="position:absolute;left:50%%;top:52px;width:236px;margin-left:-118px;filter:brightness(.2) saturate(0)">'
                    '</div>%(br)s</div>') % dict(e=C['p600'], f=C['p900'], g=C['g500'], br=brackets(14, 14, 328, 418))
    b += ('<div class="abs dlg" style="left:12px;right:16px;top:542px">%s<div class="pb bub"><b>Hi, I&rsquo;m Dandelion.</b> Find one growing outdoors and scan it. That&rsquo;s how I join your Dex.</div></div>' % spr('taraxacum-officinale', 112, stage='sprout', css='margin-bottom:-6px;'))
    b += f'<div class="abs" style="left:12px;right:12px;top:650px"><div class="pb gold btn">{SCANICON}Open scanner</div></div>'
    b += f'<div class="abs note" style="left:16px;right:16px;top:722px;text-align:center">{SAFE}</div>'
    return page('01-home-new', b + nav('home'))

def home_ret():
    found = {1: 'mastered', 2: 'learned', 3: 'found', 4: 'found', 5: 'found', 8: 'found'}
    fan = ''
    order = [(1, -22, 0), (2, -8, 54), (4, 8, 108), (5, 22, 162)]
    for idx, (n, rot, x) in enumerate(order):
        fan += f'<img class="px abs" src="../assets/chip/{IDS[n-1]}.webp" style="left:{22+x}px;top:{86+abs(rot)//2}px;width:84px;transform:rotate({rot}deg);box-shadow:0 0 0 4px {C["p600"]}">'
    b = hdr('Plantdex', 'LV 3 <span style="display:inline-flex;gap:2px">' + ''.join(f'<i style="width:7px;height:12px;background:{C["g500"] if k<6 else C["p700"]}"></i>' for k in range(10)) + '</span>')
    b += fan + f'<div class="abs silk" style="right:18px;top:96px;text-align:right;font:700 12px/1.5 Silk;color:{C["v300"]}">Dex<br><span style="font-size:28px;color:{C["g500"]}">6</span>/45</div>'
    b += ('<div class="abs" style="left:56px;right:56px;top:236px;height:330px"><div class="pb" style="--e:%s;--f:%s;height:100%%;overflow:hidden">'
          '<div class="abs silk" style="left:0;right:0;top:10px;text-align:center;color:%s;font:700 13px Silk">Next &middot; card 06</div>'
          '<img class="px" src="../assets/chip/portulaca-oleracea.webp" style="position:absolute;left:50%%;top:38px;width:150px;margin-left:-75px;filter:brightness(.13) saturate(0)">'
          '<div class="abs silk" style="left:0;right:0;top:100px;text-align:center;font:700 64px Silk;color:%s">?</div></div>%s</div>'
          ) % (C['p600'], C['p900'], C['g500'], C['p600'], brackets(8, 8, 242, 314))
    b += ('<div class="abs dlg" style="left:12px;right:16px;top:586px">%s<div class="pb bub dk"><b>Dock is ready to learn.</b> One quick card check and I&rsquo;ll grow.</div></div>' % spr('taraxacum-officinale', 84, stage='growing', css='margin-bottom:-4px'))
    b += f'<div class="abs" style="left:12px;right:12px;top:664px"><div class="pb gold btn">{SCANICON}Find the next plant</div></div>'
    b += f'<div class="abs link" style="left:0;right:0;top:732px;display:none"></div>'
    return page('02-home-returning', b + nav('home'))

def scan_capture():
    b = bg('dandelion-flower-head', css='transform:scale(1.15);background-position:38% 50%')
    b += f'<div class="abs pb" style="left:12px;top:36px;width:44px;height:44px;--f:{C["p950"]};--e:{C["p950"]};display:flex;align-items:center;justify-content:center;color:{C["v100"]};font:700 20px Silk">X</div>'
    b += (f'<div class="abs pb" style="right:12px;top:36px;--f:{C["p950"]};--e:{C["p950"]};padding:6px 10px;display:flex;gap:12px;align-items:center;font:700 11px Silk;color:{C["v300"]}">LIGHT {lamps(3)}</div>')
    b += brackets(45, 190, 300, 300)
    b += f'<div class="abs" style="left:190px;top:336px;width:10px;height:10px;background:{C["g500"]}"></div>'
    b += ('<div class="abs dlg" style="left:12px;right:100px;top:96px">%s<div class="pb bub" style="font-size:14.5px"><b>Fill the frame</b> with the flower.</div></div>' % spr('taraxacum-officinale', 70, stage='sprout', css='margin-bottom:-6px'))
    b += f'<div class="abs" style="left:0;right:0;bottom:0;height:200px;background:{C["p950"]}"></div>'
    b += f'<div class="abs" style="left:121px;top:{844-190}px">{dial(1)}</div>'
    b += f'<div class="abs silk" style="left:121px;width:156px;top:{844-190+60}px;text-align:center;font:700 11px Silk;color:{C["p950"]};display:none"></div>'
    # photo tray
    tray = ''.join(f'<div class="pb" style="width:36px;height:36px;margin:4px;--f:{C["p800"]};--e:{C["g500"] if k==0 else C["p600"]};overflow:hidden">' + (f'<div class="ph" style="background-image:url(../assets/photo/dandelion-flower-head.webp)"></div>' if k == 0 else '') + '</div>' for k in range(3))
    b += f'<div class="abs" style="left:14px;top:{844-186}px;display:flex;flex-direction:column;gap:0">{tray}</div>'
    b += f'<div class="abs pb" style="right:20px;top:{844-146}px;width:60px;height:56px;--f:{C["p800"]};--e:{C["p600"]};display:flex;align-items:center;justify-content:center;font:700 11px Silk;color:{C["v300"]}">ALBUM</div>'
    b += f'<div class="abs note" style="right:12px;width:96px;text-align:center;top:{844-80}px;font-size:11.5px">look-up only</div>'
    b += f'<div class="abs note" style="left:18px;width:120px;top:{844-36}px;font-size:12px;color:{C["v300"]};display:none"></div>'
    b += f'<div class="abs note" style="left:0;right:0;top:{844-34}px;text-align:center;color:{C["v300"]}">Camera photos can be finds. Album photos only identify.</div>'
    return page('03-scan-capture', b)

def scan_review():
    b = hdr('Scan', 'PHOTOS 3/3')
    b += ('<div class="abs" style="left:16px;right:16px;top:84px;height:340px"><div class="pb" style="--e:%s;height:100%%;overflow:hidden">'
          '<div class="ph" style="background-image:url(../assets/photo/dandelion-flower-head.webp)"></div></div>%s</div>') % (C['g500'], brackets(10, 10, 338, 320))
    th = ''
    for k, p in enumerate(['dandelion-flower-head', 'dandelion-rosette-leaf', 'dandelion-flower-stalk']):
        th += (f'<div style="width:112px"><div class="pb" style="--e:{C["g500"] if k==0 else C["p600"]};width:104px;height:104px;overflow:hidden">'
               f'<div class="ph" style="background-image:url(../assets/photo/{p}.webp)"></div></div>'
               f'<div style="text-align:center;margin-top:8px;font:700 11px Silk;color:{C["v300"]}">{["FLOWER","LEAF","WHOLE"][k]}</div></div>')
    b += f'<div class="abs" style="left:14px;right:14px;top:446px;display:flex;justify-content:space-between">{th}</div>'
    b += ('<div class="abs dlg" style="left:12px;right:16px;top:596px">%s<div class="pb bub dk"><b>Three angles, one plant.</b> Same plant in every photo gives the best guess.</div></div>' % spr('taraxacum-officinale', 84, stage='sprout', css='margin-bottom:-4px'))
    b += f'<div class="abs" style="left:12px;right:12px;top:676px"><div class="pb gold btn">Identify</div></div>'
    b += f'<div class="abs link" style="left:0;right:0;top:730px">Retake</div>'
    return page('04-scan-review', b + nav('scan'))

def result(kind):
    names = {'a': '05a-result-likely', 'b': '05b-result-ambiguous', 'c': '05c-result-nomatch'}
    b = hdr('Result', '')
    if kind == 'a':
        status, sc, n = 'LIKELY MATCH', C['g500'], 4
        photo = 'dandelion-flower-stalk'
        b += panes('dandelion-flower-stalk', 'dandelion-flower-head', 'YOUR PHOTO', 'REFERENCE', 82)
        b += (f'<div class="abs pb" style="left:105px;top:272px;width:180px;--f:{C["p950"]};--e:{C["g500"]};text-align:center;padding:8px 0 10px;z-index:5">'
              f'<div style="font:700 12px Silk;color:{C["g500"]}">{status}</div><div style="margin-top:6px">{lamps(n,5)}</div></div>')
        b += f'<div class="abs" style="left:20px;right:20px;top:352px"><div style="font:800 40px/1 Outfit;color:{C["v100"]}">Dandelion</div><div class="silk" style="margin-top:8px;font:700 13px Silk;color:{C["v400"]}">Card 01 &middot; Common</div></div>'
        b += avail(True, 440)
        b += disc(512)
        b += ('<div class="abs dlg" style="left:12px;right:16px;top:562px">%s<div class="pb bub dk" style="font-size:14.5px">Looks like me! This is a <b>suggestion</b> from your photos, not a confirmed ID.</div></div>' % spr('taraxacum-officinale', 74, stage='sprout', css='margin-bottom:-4px'))
        b += f'<div class="abs" style="left:12px;right:12px;top:640px"><div class="pb gold btn">Add to Dex &middot; +100 XP</div></div>'
        b += f'<div class="abs note" style="left:16px;right:16px;top:716px;text-align:center">Never taste or pick a plant to check a match.</div>'
    elif kind == 'b':
        b += f'<div class="abs" style="left:16px;right:16px;top:84px;height:196px"><div class="pb" style="height:100%;--e:{C["p600"]};overflow:hidden"><div class="ph" style="background-image:url(../assets/photo/dandelion-flower-stalk.webp)"></div></div>{brackets(8,8,342,180)}</div>'
        b += f'<div class="abs silk" style="left:20px;top:300px;font:700 12px Silk;color:{C["v400"]}">Your photo is close to two plants</div>'
        for k, (ph, nm, card, n, sel) in enumerate([('dandelion-flower-head', 'Dandelion', 'Card 01', 3, False), ('hypochaeris-leaf-hairs', "Cat&rsquo;s-ear", 'No card yet', 3, False)]):
            x = 16 + k * 184
            b += (f'<div class="abs" style="left:{x}px;top:326px;width:174px"><div class="pb" style="--e:{C["p600"]};height:138px;overflow:hidden;margin:4px"><div class="ph" style="background-image:url(../assets/photo/{ph}.webp)"></div></div>'
                  f'<div style="margin:10px 6px 0"><div style="font:800 22px/1 Outfit">{nm}</div><div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center">{lamps(n,5)}</div>'
                  f'<div class="silk" style="margin-top:8px;font:700 11px Silk;color:{C["g500"] if k==0 else C["pink"]}">{card}</div></div></div>')
        b += f'<div class="abs pb" style="left:151px;top:276px;--f:{C["p950"]};--e:{C["pink"]};padding:6px 10px;font:700 12px Silk;color:{C["pink"]};z-index:6;display:none"></div>'
        b += disc(544, 'Names &amp; synonyms for both')
        b += ('<div class="abs dlg" style="left:12px;right:16px;top:592px">%s<div class="pb bub dk" style="font-size:14.5px"><b>Hard to tell.</b> A clear photo of the leaves would help.</div></div>' % spr('taraxacum-officinale', 74, stage='sprout', css='margin-bottom:-4px'))
        b += f'<div class="abs" style="left:12px;right:12px;top:668px"><div class="pb gold btn">Add a leaf photo</div></div>'
        b += f'<div class="abs note" style="left:16px;right:16px;top:728px;text-align:center">A suggestion, not a confirmed ID.</div>'
        b = b.replace('Result</b>', 'Result</b>')
    else:
        b += panes('dandelion-seed-head', None, 'YOUR PHOTO', 'REFERENCE', 82, blur=True)
        b += (f'<div class="abs pb" style="left:105px;top:272px;width:180px;--f:{C["p950"]};--e:{C["pink"]};text-align:center;padding:8px 0 10px;z-index:5">'
              f'<div style="font:700 12px Silk;color:{C["pink"]}">NO MATCH</div><div style="margin-top:6px">{lamps(0,5)}</div></div>')
        b += f'<div class="abs" style="left:20px;right:20px;top:352px"><div style="font:800 34px/1.05 Outfit;color:{C["v100"]}">Not sure what this is</div><div class="silk" style="margin-top:8px;font:700 13px Silk;color:{C["pink"]}">No card to show</div></div>'
        b += disc(440, 'Why it could not match')
        b += ('<div class="abs dlg" style="left:12px;right:16px;top:530px">%s<div class="pb bub dk" style="font-size:14.5px"><b>Couldn&rsquo;t match this one.</b> The photo is soft. Try a sharper shot of one flower or leaf.</div></div>' % spr('taraxacum-officinale', 74, stage='sprout', css='margin-bottom:-4px'))
        b += f'<div class="abs" style="left:12px;right:12px;top:640px"><div class="pb gold btn">Retake photo</div></div>'
        b += f'<div class="abs note" style="left:16px;right:16px;top:716px;text-align:center">No match is not a verdict on the plant.</div>'
    return page(names[kind], b + nav('scan'))

def panes(left, right, ll, rl, top, blur=False):
    f = 'filter:blur(3px) brightness(.8);' if blur else ''
    s = (f'<div class="abs" style="left:16px;top:{top}px;width:174px;height:226px"><div class="pb" style="--e:{C["p600"]};height:100%;overflow:hidden;margin:4px"><div class="ph" style="background-image:url(../assets/photo/{left}.webp);{f}"></div></div>'
         f'<div class="abs silk" style="left:8px;top:10px;background:{C["p950"]};color:{C["v300"]};font:700 11px Silk;padding:4px 6px">{ll}</div></div>')
    if right:
        s += (f'<div class="abs" style="left:200px;top:{top}px;width:174px;height:226px"><div class="pb" style="--f:{C["v200"]};--e:{C["p600"]};height:100%;overflow:hidden;margin:4px"><div class="ph" style="background-image:url(../assets/photo/{right}.webp)"></div></div>'
              f'<div class="abs silk" style="left:8px;top:10px;background:{C["v200"]};color:{C["p950"]};font:700 11px Silk;padding:4px 6px">{rl}</div></div>')
    else:
        s += (f'<div class="abs" style="left:200px;top:{top}px;width:174px;height:226px"><div class="pb" style="--f:{C["p900"]};--e:{C["p600"]};height:100%;display:flex;align-items:center;justify-content:center;font:700 64px Silk;color:{C["p600"]};margin:4px">?</div>'
              f'<div class="abs silk" style="left:8px;top:10px;background:{C["p600"]};color:{C["v100"]};font:700 11px Silk;padding:4px 6px">{rl}</div></div>')
    return s

def avail(yes, top):
    img = (f'<img class="px" src="../assets/chip/taraxacum-officinale.webp" width="40" height="64" style="box-shadow:0 0 0 3px {C["g500"]}">')
    return (f'<div class="abs" style="left:20px;right:20px;top:{top}px;display:flex;gap:14px;align-items:center">{img}'
            f'<div><div class="silk" style="font:700 12px Silk;color:{C["g500"]}">Card available</div><div style="font:400 14.5px/1.3 Outfit;color:{C["v200"]};margin-top:4px">Saving unlocks card 01 in your Dex.</div></div></div>')

def disc(top, label='Scientific name &amp; synonyms'):
    return (f'<div class="abs" style="left:16px;right:16px;top:{top}px;height:40px;border-top:3px solid {C["p600"]};border-bottom:3px solid {C["p600"]};display:flex;align-items:center;justify-content:space-between;padding:0 4px;font:700 12px Silk;color:{C["v300"]};text-transform:uppercase"><span>{label}</span><span style="color:{C["g500"]}">+</span></div>')

def collection():
    states = ['mastered', 'learned', 'found', 'found', 'new', 'und', 'und', 'found', 'und', 'und', 'und', 'und']
    states[7] = 'learned'
    cells = ''.join(chip(IDS[i], s) for i, s in enumerate(states))
    b = hdr('Dex', '<span style="color:%s;font-size:22px">6</span>/45' % C['g500'])
    key = ''.join(f'<span style="display:inline-flex;align-items:center;gap:6px">{lamps(n,3)}<span>{t}</span></span>' for n, t in [(1, 'Found'), (2, 'Learned'), (3, 'Mastered')])
    b += f'<div class="abs" style="left:14px;right:14px;top:74px;display:flex;justify-content:space-between;font:700 11px Silk;color:{C["v300"]};text-transform:uppercase">{key}</div>'
    b += f'<div class="abs" style="left:10px;top:108px;width:370px;display:grid;grid-template-columns:repeat(3,1fr);row-gap:6px;column-gap:0;justify-items:center">{cells}</div>'
    b += f'<div class="abs" style="left:0;right:0;top:{844-96-30}px;height:30px;background:{C["p950"]};z-index:10;text-align:center;font:400 12px/30px Outfit;color:{C["v400"]}">Cards record plants you found. They say nothing about what is safe.</div>'
    return page('06-collection', b + nav('dex'))

def garden(has):
    GH = 520
    b = scenery(390, GH)
    b = b.replace('class="abs"', 'class="abs" style="top:0"', 1) if False else b
    b += hdr('Garden', '').replace('<b>','<b style="color:var(--p950)">')
    plots = [(75, 360, .8), (195, 360, .8), (315, 360, .8), (75, 462, 1), (195, 462, 1), (315, 462, 1)]
    for k, (x, y, s) in enumerate(plots):
        main = has and k == 4
        pw = int(104 * s)
        b += f'<div class="abs" style="left:{x-pw//2}px;top:{y}px;width:{pw}px;height:{int(22*s)}px;background:{C["p700"]};box-shadow:0 -4px 0 {C["p600"]},inset 0 -6px 0 {C["p800"]}"></div>'
        if not main:
            b += f'<div class="abs silk" style="left:{x-20}px;top:{y-26}px;width:40px;text-align:center;font:700 20px Silk;color:{C["v700"]}">+</div>'
    if has:
        b += f'<div class="abs" style="left:{195-95}px;top:{289}px;width:190px;height:210px;display:flex;justify-content:center">{spr("taraxacum-officinale",300,stage="sprout")}</div>'
        # nameplate stake
        b += (f'<div class="abs pb" style="left:118px;top:{462+34}px;width:154px;--f:{C["p950"]};--e:{C["g500"]};padding:6px 4px;text-align:center;font:700 12px Silk;color:{C["g500"]}">DANDELION &middot; 01</div>')
    # growth rail
    rail = f'<div class="abs" style="left:0;right:0;top:{GH+16}px;display:flex;justify-content:center;gap:10px;align-items:center">'
    steps = [('sprout', 'Found', has), ('growing', 'Learned', False), (None, 'Mastered', False)]
    if has:
        for st, lab, lit in steps:
            filt = '' if lit else 'filter:brightness(.18) saturate(0);'
            img = f"../assets/sprite/taraxacum-officinale{('-'+st) if st else ''}.png" if st else '../assets/sprite/taraxacum-officinale.png'
            rail += (f'<div style="text-align:center;width:104px"><div style="height:62px;background:url({img}) center/auto 100% no-repeat;image-rendering:pixelated;{filt}"></div>'
                     f'<div style="font:700 11px Silk;color:{C["g500"] if lit else C["idle"]};margin-top:2px">{lab}</div></div>')
        rail += '</div>'; b += rail
        b += ('<div class="abs dlg" style="left:12px;right:16px;top:%dpx">%s<div class="pb bub dk" style="font-size:14.5px">Learn my card and I&rsquo;ll grow. <b>No watering, no waiting.</b></div></div>' % (GH + 100, spr('taraxacum-officinale', 70, stage='sprout', css='margin-bottom:-4px')))
        # re-position bubble tail owner is guide: show small sprite
    else:
        b += (f'<div class="abs silk" style="left:0;right:0;top:{GH+18}px;text-align:center;font:700 13px Silk;color:{C["v300"]}">0 of 45 plots planted</div>')
        b += ('<div class="abs dlg" style="left:12px;right:16px;top:%dpx">%s<div class="pb bub dk">Every plant you find grows here. <b>Go find your first.</b></div></div>' % (GH + 52, spr('taraxacum-officinale', 84, stage='sprout', css='margin-bottom:-4px')))
        b += f'<div class="abs" style="left:12px;right:12px;top:{GH+138}px"><div class="pb btn" style="--f:{C["p700"]};--e:{C["p600"]};color:{C["v100"]};height:48px;font-size:14px">Open scanner</div></div>'
    return page('07a-garden-empty' if not has else '07b-garden-dandelion', b + nav('garden'))

def reveal(w, h, small=False):
    s = w / 390; cw = int((268 if not small else 190)); ch = int(cw * 1295 / 800)
    cx = w // 2; cy = int(h * (.40 if not small else .42))
    b = sunburst(w, h, cx, cy)
    top = 30 if small else 58
    b += f'<div class="abs silk" style="left:0;right:0;top:{top}px;text-align:center;font:700 {20 if not small else 15}px Silk;color:{C["g500"]}">New card found</div>'
    cardtop = top + (44 if not small else 30)
    b += (f'<div class="abs pb" style="left:{cx-cw//2}px;top:{cardtop}px;width:{cw}px;height:{ch}px;--e:{C["g500"]};--f:{C["g500"]};margin:0;box-shadow:0 -8px 0 {C["g500"]},0 8px 0 {C["g500"]},-8px 0 0 {C["g500"]},8px 0 0 {C["g500"]},0 0 0 12px {C["p950"]}">'
          f'<img src="../assets/card/taraxacum-officinale.webp" style="display:block;width:100%;height:100%"></div>')
    # guide hops beside card
    gw = 120 if not small else 84
    b += f'<div class="abs" style="left:{w-gw-4}px;top:{cardtop+ch-gw*0.55}px;z-index:4">{spr("taraxacum-officinale", gw, shift=False, stage="sprout")}</div>'
    yy = cardtop + ch + (26 if not small else 18)
    b += (f'<div class="abs" style="left:0;right:0;top:{yy}px;text-align:center;font:800 {26 if not small else 20}px/1 Outfit">Dandelion '
          f'<span style="font:700 {13 if not small else 11}px Silk;color:{C["v400"]};margin-left:6px">#01</span></div>')
    yy += 36 if not small else 28
    b += (f'<div class="abs" style="left:0;right:0;top:{yy}px;display:flex;justify-content:center;align-items:center;gap:14px">'
          f'<span style="font:700 {22 if not small else 17}px Silk;color:{C["g500"]}">+100 XP</span>{lamps(1,3)}'
          f'<span style="font:700 {11 if not small else 10}px Silk;color:{C["v300"]}">FIRST FIND</span></div>')
    yy += 34 if not small else 26
    bt = 56 if not small else 46
    b += f'<div class="abs" style="left:12px;right:12px;top:{h-(150 if not small else 118)}px"><div class="pb gold btn" style="height:{bt}px;font-size:{16 if not small else 14}px">Plant me in the garden</div></div>'
    b += f'<div class="abs link" style="left:0;right:0;top:{h-(66 if not small else 50)}px">Keep scanning</div>'
    b += f'<div class="abs note" style="left:16px;right:16px;top:{h-(40 if not small else 28)}px;text-align:center;font-size:{11.5 if not small else 10.5}px">Saved because you scanned it. A scan is a suggestion.</div>'
    return page('08a-reveal-390' if not small else '08b-reveal-320x568', b, w, h)

def navsheet():
    W = 1200
    def strip(active):
        return f'<div style="position:relative;width:390px;height:104px;background:var(--p950)">{nav(active).replace("position:absolute","position:absolute")}</div>'
    rows = ''
    for a, t in [('home', 'Home active: cartridge lifted 8px, gold body, dark ink'), ('scan', 'Scan active: dial-cartridge, always the tallest'), ('garden', 'Garden active')]:
        rows += f'<div style="margin-bottom:26px"><div class="note" style="margin-bottom:8px;color:var(--v300)">{t}</div><div style="position:relative;width:390px;height:100px;overflow:hidden">{nav(a)}</div></div>'
    kit = (f'<div style="display:flex;gap:30px;align-items:flex-start;flex-wrap:wrap">'
           f'<div style="width:300px"><div class="pb gold btn">{SCANICON}Primary: gold</div><div style="height:12px"></div><div class="pb btn" style="--f:var(--p700);--e:var(--p600);color:var(--v100);height:48px;font-size:14px">Secondary: plum</div><div style="height:14px"></div><div class="link" style="text-align:left">Tertiary: text link</div></div>'
           f'<div><div class="silk" style="font:700 11px Silk;color:var(--v300);margin-bottom:8px">Status lamps</div><div style="display:flex;gap:18px;align-items:center">{lamps(1,3)}{lamps(2,3)}{lamps(3,3)}{lamps(4,5)}</div><div class="note" style="margin-top:8px">found / learned / mastered; 5-lamp match meter</div></div>'
           f'</div>')
    rule = ('<ul style="margin:14px 0 0 18px;font:400 15px/1.55 Outfit;color:var(--v200);max-width:520px"><li>Five cartridges: HOME, DEX, SCAN, GARDEN, YOU (seven is the ceiling)</li><li>SCAN is the dial: tallest, violet, always reachable</li><li>The strip hides inside the immersive capture view; a single X returns</li><li>Active = lifted + gold; idle = seated in the rail, lavender ink</li><li>No badges on tabs; a find shows on the Dex lamps instead</li></ul>')
    flow = ('<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font:700 13px Silk;color:var(--v100)">'
            + ' <span style="color:var(--g500)">&rarr;</span> '.join(f'<span class="pb" style="--f:var(--p700);--e:var(--p600);padding:8px 10px;margin:4px">{t}</span>' for t in ['Home', 'Scan (dial)', 'Review 2-3 photos', 'Result', 'Reveal', 'Garden'])
            + '</div>')
    body = (f'<div style="padding:46px 40px;width:{W}px"><div style="font:800 34px Outfit;color:var(--g500)">Pocket Dex navigation: the cartridge strip</div>'
            f'<div style="display:flex;gap:60px;margin-top:30px"><div>{rows}</div><div style="flex:1"><div class="silk" style="font:700 13px Silk;color:var(--g500)">Rules</div>{rule}'
            f'<div class="silk" style="font:700 13px Silk;color:var(--g500);margin:34px 0 10px">The loop</div>{flow}</div></div>'
            f'<div class="silk" style="font:700 13px Silk;color:var(--g500);margin:30px 0 14px">Chrome kit</div>{kit}</div>')
    return page('09-nav-concept', body, W, 760, extra='.scr{height:auto!important;min-height:760px}')

def build_all():
    copy_assets()
    outs = [home_new(), home_ret(), scan_capture(), scan_review(), result('a'), result('b'), result('c'),
            collection(), garden(False), garden(True), reveal(390, 844), reveal(320, 568, True), navsheet()]
    from playwright.sync_api import sync_playwright
    ex = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=ex if os.path.exists(ex) else None, args=['--no-sandbox'])
        for n, w, h in outs:
            pg = br.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
            pg.goto('file://' + os.path.join(HERE, 'src', n + '.html')); pg.wait_for_timeout(250)
            pg.screenshot(path=os.path.join(HERE, 'png', n + '.png'), full_page=(n == '09-nav-concept'))
            pg.close()
        br.close()
    print('built', len(outs))

if __name__ == '__main__':
    build_all()
