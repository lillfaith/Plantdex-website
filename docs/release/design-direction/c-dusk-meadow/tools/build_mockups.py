#!/usr/bin/env python3
"""Direction C mockups: writes ../*.html (static, relative asset paths) and ../ (PNG via headless Chrome)."""
import json, os, subprocess, sys, html
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..'))
A = 'assets'
SPR = json.load(open(os.path.join(HERE, '../../../../../src/data/sprites.json')))
HERBS = {h['id']: h for h in json.load(open(os.path.join(HERE, '../../../../../src/data/herbs.json')))['herbs']} if isinstance(json.load(open(os.path.join(HERE, '../../../../../src/data/herbs.json'))), dict) else {}

CSS = """
@import url(assets/fonts.css);
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#170d2b}
body{font-family:'Outfit',sans-serif;color:#f6ebfd;-webkit-font-smoothing:antialiased}
.scr{position:relative;overflow:hidden;background:#170d2b}
.ly{position:absolute;left:0;width:100%;height:auto;image-rendering:pixelated;display:block}
.ab{position:absolute}
.mock{position:absolute;left:0;right:0;top:8px;text-align:center;font-size:10px;letter-spacing:.04em;color:#ddd0ef;opacity:.75;z-index:50;font-weight:500}
.eb{font-family:'Fraunces',serif;font-style:italic;font-weight:600;color:#dd9ef6}
.h1{font-weight:800;line-height:1.04;color:#f6ebfd}
.p{font-weight:500;color:#ecd4fb;line-height:1.4}
.gold{color:#ffd54a}
.nt{clip-path:polygon(0 6px,3px 6px,3px 3px,6px 3px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 3px,calc(100% - 3px) 3px,calc(100% - 3px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 3px) calc(100% - 6px),calc(100% - 3px) calc(100% - 3px),calc(100% - 6px) calc(100% - 3px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 3px),3px calc(100% - 3px),3px calc(100% - 6px),0 calc(100% - 6px))}
.go{display:flex;align-items:center;justify-content:center;background:#f2c75c;color:#2a1450;font-weight:800;box-shadow:inset 0 -5px 0 #b8892a,inset 0 3px 0 #ffe5a0;letter-spacing:.01em}
.ln{color:#ddd0ef;font-weight:700;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:2px}
.fr{background:#f2c75c;padding:3px}.fr>.fi{background:#170d2b;padding:3px}.fr img{display:block;width:100%}
.pix{image-rendering:pixelated}
.nav{position:absolute;left:0;right:0;display:flex;justify-content:space-around;align-items:flex-end;z-index:30}
.nav div{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;font-weight:700;color:#ddd0ef}
.nav div.on{color:#ffd54a}.nav img{image-rendering:pixelated;display:block}
.pip{display:inline-block;width:9px;height:9px;background:#3b2f5c;margin-right:3px;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
.pip.f{background:#dd9ef6}.pip.g{background:#ffd54a}
.pip.amb{background:#f280b4}.pip.no{background:#dd9ef6}
.sil{filter:brightness(0);opacity:.55}
.und{filter:brightness(.16) saturate(0) contrast(1.4)}
"""
open(os.path.join(ROOT, 'assets/mock.css'), 'w').write(CSS)

def spr(herb, stage, s, cx, ground, extra=''):
    d = SPR[herb]; v = d['stages'][stage] if stage else d
    c = v['content']; fw, fh = v['frameWidth'], v['frameHeight']
    name = herb + (f'-{stage}' if stage else '')
    w = fw * s
    left = cx - (c['left'] + c['right']) / 2 * w
    top = ground - c['bottom'] * fh * s
    return f'<img class="ab pix" src="{A}/sprites/{name}.png" style="left:{left:.1f}px;top:{top:.1f}px;width:{w:.1f}px;{extra}">'

def scene(W, H, hz, meadow='meadow.png', fg=True, night=0):
    s = W / 130
    o = f'<img class="ly" src="{A}/scene/sky.png" style="top:{hz + 40 * s - 160 * s:.0f}px">'
    if night: o += f'<div class="ab" style="left:0;right:0;top:0;height:{hz+40*s:.0f}px;background:rgba(23,13,43,{night})"></div>'
    o += f'<img class="ly" src="{A}/scene/hills-far.png" style="top:{hz - 18 * s:.0f}px">'
    o += f'<img class="ly" src="{A}/scene/hills-mid.png" style="top:{hz + 2 * s:.0f}px">'
    o += f'<img class="ly" src="{A}/scene/{meadow}" style="top:{hz + 26 * s:.0f}px">'
    o += f'<div class="ab" style="left:0;right:0;top:{hz + 26 * s + 80 * s - 2:.0f}px;bottom:0;background:#1d4a2d"></div>'
    if fg: o += f'<img class="ly" src="{A}/scene/foreground.png" style="bottom:0">'
    return o

def nav(active, W, bottom=14, sc=2):
    items = [('home', 'Home'), ('cards', 'Cards'), ('scan', 'Scan'), ('garden', 'Garden'), ('me', 'You')]
    o = f'<div class="nav" style="bottom:{bottom}px">'
    for k, lab in items:
        on = k == active; suf = '-on' if on else ''
        if k == 'scan': o += f'<div class="{"on" if on else ""}"><img src="{A}/scene/nav-scan{suf}.png" width="{30 * sc}" style="margin-bottom:-2px">{lab}</div>'
        else: o += f'<div class="{"on" if on else ""}"><img src="{A}/scene/nav-{k}{suf}.png" width="{30 * sc}">{lab}</div>'
    return o + '</div>'

def screen(name, body, W=390, H=844, label=True):
    lab = '<div class="mock">MOCKUP: design exploration, not the app</div>' if label else ''
    h = f'<!doctype html><meta charset=utf-8><meta name=viewport content="width={W}"><link rel=stylesheet href="assets/mock.css"><body style="width:{W}px;height:{H}px"><div class="scr" style="width:{W}px;height:{H}px">{body}{lab}</div>'
    open(os.path.join(ROOT, name + '.html'), 'w').write(h)
    return (name, W, H)

def frame(inner, w, extra=''):
    return f'<div class="fr nt" style="width:{w}px;{extra}"><div class="fi nt">{inner}</div></div>'
def thumb(i): return f'{A}/cards/{i}.webp'
def pips(n, cls='f'): return ''.join(f'<i class="pip {cls if k < n else ""}"></i>' for k in range(3))
def safety(text, W=390, y=0, c='#ecd4fb', size=13):
    return f'<div class="ab p" style="left:24px;right:24px;top:{y}px;font-size:{size}px;color:{c};text-align:center">{text}</div>'

OUTS = []
# ---------------- 1 HOME new
b = scene(390, 844, 440)
b += '<img class="ab" src="%s/plantdex-logo.png" style="left:20px;top:30px;width:40px">' % A
b += '<div class="ab eb" style="left:24px;top:92px;font-size:19px">Tonight\'s adventure</div>'
b += '<div class="ab h1" style="left:24px;right:24px;top:122px;font-size:42px">Find your<br>first plant.</div>'
b += '<div class="ab p" style="left:24px;right:70px;top:246px;font-size:17px">Go outside and point your camera at one growing plant. Plantdex will suggest which it is.</div>'
b += spr('taraxacum-officinale', 'growing', 2.1, 270, 578, 'filter:brightness(0) invert(1);opacity:.3')
b += '<div class="ab gold" style="left:252px;top:410px;font-size:44px;font-weight:800">?</div>'
b += '<div class="ab go nt" style="left:24px;right:24px;top:596px;height:62px;font-size:22px">Open the camera</div>'
b += safety('Look, don\'t taste. A plant is never safe to eat because an app suggested its name.', y=672, size=13)
b += nav('home', 390)
OUTS.append(screen('01-home-new', b))

# ---------------- 2 HOME returning
b = scene(390, 844, 420)
b += '<div class="ab p" style="left:24px;top:36px;font-size:15px;font-weight:700;color:#ffd54a">Level 2</div><div class="ab p" style="right:24px;top:36px;font-size:15px">180 / 600 XP</div>'
b += '<div class="ab" style="left:24px;right:24px;top:62px;height:6px;background:#3b2f5c"><div style="width:30%;height:100%;background:#ffd54a"></div></div>'
dots = ''.join(f'<i class="ab" style="left:{(k%9)*11}px;top:{(k//9)*11}px;width:5px;height:5px;background:{"#ffd54a" if k in (0,1,2,3) else "#7a5aa8"}"></i>' for k in range(45))
b += f'<div class="ab" style="right:26px;top:96px;width:100px;height:60px">{dots}<div class="ab p" style="right:0;top:50px;font-size:13px;white-space:nowrap;color:#ddd0ef">4 of 45 found</div></div>'
b += '<div class="ab eb" style="left:24px;top:100px;font-size:19px">Welcome back</div>'
b += '<div class="ab h1" style="left:24px;top:132px;font-size:38px">Learn your<br>Dandelion.</div>'
b += '<div class="ab p" style="left:24px;right:140px;top:250px;font-size:16px">A short card check moves it from Discovered to Learned.</div>'
b += spr('taraxacum-officinale', 'growing', 2.3, 195, 600)
b += '<div class="ab go nt" style="left:24px;right:24px;top:604px;height:62px;font-size:22px">Learn the card</div>'
b += '<div class="ab ln" style="left:0;right:0;top:680px;text-align:center;font-size:15px">Or go and find something new</div>'
b += nav('home', 390)
OUTS.append(screen('02-home-returning', b))

# ---------------- 3 SCAN capture
b = f'<img class="ab" src="{A}/ref/dandelion-flower-head.webp" style="left:-200px;top:0;height:844px;width:auto;max-width:none">'
b += '<div class="ab" style="left:0;right:0;top:0;height:120px;background:#170d2b99"></div>'
b += '<div class="ab p" style="left:24px;top:52px;font-size:20px;font-weight:700;color:#f6ebfd">One plant, filling the frame.</div>'
b += '<div class="ab p" style="left:24px;top:84px;font-size:14px">Photo 1 of up to 3. Add the flower, then a leaf.</div>'
cx = '<i class="ab" style="width:34px;height:34px;border:4px solid #f2c75c;%s"></i>'
for st in ('left:36px;top:150px;border-right:0;border-bottom:0', 'right:36px;top:150px;border-left:0;border-bottom:0', 'left:36px;top:570px;border-right:0;border-top:0', 'right:36px;top:570px;border-left:0;border-top:0'):
    b += '<i class="ab" style="width:34px;height:34px;border:4px solid #f2c75c;%s"></i>' % st
b += f'<img class="ly" src="{A}/scene/foreground.png" style="bottom:0;height:auto;transform:scaleY(1.5);transform-origin:bottom">'
b += '<div class="ab" style="left:0;right:0;bottom:0;height:150px;background:#0f2e1c"></div>'
b += f'<img class="ly" src="{A}/scene/foreground.png" style="bottom:150px">'
b += '<div class="ab" style="left:44px;top:716px;width:66px;height:66px;border:3px solid #7a5aa8;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#ddd0ef;text-align:center;line-height:1.15">Library<br>photo</div>'
b += '<div class="ab" style="left:155px;top:704px;width:80px;height:80px;border-radius:50%;background:#f2c75c;box-shadow:inset 0 -6px 0 #b8892a,0 0 0 5px #170d2b,0 0 0 8px #f2c75c"></div>'
b += ''.join(f'<i class="ab" style="left:{288 + k*22}px;top:732px;width:14px;height:14px;background:{"#ffd54a" if k==0 else "#3b2f5c"};clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)"></i>' for k in range(3))
b += safety('Collecting needs a live camera photo. Library photos can identify, not collect.', y=800, size=12, c='#ddd0ef')
OUTS.append(screen('03-scan-capture', b))

# ---------------- 4 SCAN review
b = scene(390, 844, 560, night=.55)
b += '<div class="ab" style="left:0;right:0;top:0;height:0"></div>'
b += '<svg class="ab" style="left:0;top:150px" width="390" height="70"><path d="M-4 20 Q195 80 394 20" stroke="#c9a36b" stroke-width="3" fill="none"/></svg>'
polas = [('dandelion-flower-head', -5, 22, 190), ('dandelion-rosette-leaf', 3, 142, 214), ('dandelion-flower-stalk', -3, 262, 190)]
for img, rot, x, y in polas:
    b += f'<div class="ab" style="left:{x-8}px;top:{y-40}px;width:116px;background:#f6ebfd;padding:6px 6px 22px;transform:rotate({rot}deg);transform-origin:50% 0;box-shadow:0 6px 0 #0f2e1c55"><i class="ab" style="left:50px;top:-8px;width:10px;height:22px;background:#f2c75c"></i><div style="height:130px;overflow:hidden"><img src="{A}/ref/{img}.webp" style="height:130px;width:auto;max-width:none;margin-left:-20px"></div></div>'
b += '<div class="ab eb" style="left:24px;top:60px;font-size:19px">Your plant, three views</div>'
b += '<div class="ab h1" style="left:24px;top:92px;font-size:32px">Ready to look it up?</div>'
b += '<div class="ab p" style="left:24px;right:24px;top:424px;font-size:16px;text-align:center">All three should show the same plant. Camera location data is removed from every photo.</div>'
b += '<div class="ab go nt" style="left:24px;right:24px;top:600px;height:62px;font-size:22px">Identify this plant</div>'
b += '<div class="ab p" style="left:24px;right:24px;top:676px;text-align:center;font-size:15px"><span class="ln">Add a photo</span> &nbsp;&nbsp;&nbsp; <span class="ln">Start over</span></div>'
b += nav('scan', 390)
OUTS.append(screen('04-scan-review', b))

# ---------------- 5-7 RESULT
def result(name, status, sk, seeds, sname, sub, left_img, right, cardinfo, cta, link, card_img=None, cname='Dandelion'):
    b = scene(390, 844, 610, night=.6)
    b += f'<div class="ab" style="left:0;top:40px;width:194px;height:262px;overflow:hidden"><img src="{A}/ref/{left_img}.webp" style="height:262px;width:auto;max-width:none;margin-left:-40px"></div>'
    b += f'<div class="ab" style="left:197px;top:40px;width:193px;height:262px;overflow:hidden;background:#211a4a">{right}</div>'
    b += '<div class="ab p" style="left:16px;top:306px;font-size:13px;color:#ddd0ef">Your photo</div><div class="ab p" style="right:16px;top:306px;font-size:13px;color:#ddd0ef;text-align:right">%s</div>' % ('Botanical reference' if sk != 'amb' else 'Possible matches')
    if card_img: b += '<div class="ab" style="left:147px;top:206px;transform:rotate(4deg)">' + frame(f'<img src="{thumb(card_img)}" style="width:90px">', 102) + '</div>'
    seedrow = ''.join(f'<i class="pip {sk if k<seeds else ""}" style="width:13px;height:13px;margin-right:4px"></i>' for k in range(5))
    col = {'g': '#ffd54a', 'amb': '#f280b4', 'no': '#dd9ef6'}[sk]
    b += f'<div class="ab eb" style="left:24px;top:338px;font-size:19px;color:{col}">{status}</div><div class="ab" style="right:24px;top:342px">{seedrow}</div>'
    b += f'<div class="ab h1" style="left:24px;right:24px;top:368px;font-size:{40 if len(sname)<14 else 34}px">{sname}</div>'
    b += f'<div class="ab p" style="left:24px;right:24px;top:418px;font-size:16px">{sub}</div>'
    b += f'<div class="ab p" style="left:24px;right:24px;top:480px;font-size:15px;color:#f6ebfd;font-weight:700">{cardinfo}</div>'
    b += '<div class="ab" style="left:24px;right:24px;top:552px;border-top:2px solid #7a5aa8;padding-top:9px;font-size:15px;font-weight:700;color:#ddd0ef;display:flex;justify-content:space-between"><span>Names and synonyms</span><span>+</span></div>'
    b += f'<div class="ab go nt" style="left:24px;right:24px;top:624px;height:58px;font-size:21px">{cta}</div>'
    b += f'<div class="ab p" style="left:24px;right:24px;top:692px;text-align:center;font-size:12px;color:#ddd0ef">{link}</div>'
    b += nav('scan', 390)
    return screen(name, b)
rd = f'<img src="{A}/ref/dandelion-flower-head.webp" style="height:262px;width:auto;max-width:none;margin-left:-120px">'
OUTS.append(result('05-result-likely', 'Likely match', 'g', 4, 'Dandelion', 'It matches your photo well, and your card is waiting.', 'dandelion-flower-head', f'<img src="{A}/cards/taraxacum-officinale.webp" style="width:193px;margin-top:-10px">'.replace('cards/taraxacum', 'cards/taraxacum'), 'Card #01 is in your deck. Taken with the camera, so you can collect it.', 'Collect Dandelion', 'A suggestion from a photo, not a confirmed identification.', card_img=None))
amb = f'<img src="{A}/ref/dandelion-flower-head.webp" style="height:130px;width:193px;object-fit:cover;display:block"><img src="{A}/ref/hypochaeris-branched-stalks.webp" style="height:130px;width:193px;object-fit:cover;display:block;margin-top:2px">'
OUTS.append(result('06-result-ambiguous', 'Could be either', 'amb', 2, 'Dandelion or<br>Cat\'s-ear', '', 'dandelion-flower-head', amb, 'Dandelion has card #01. Cat\'s-ear has no card yet.', 'Add a leaf photo', 'A suggestion from a photo, not a confirmed identification. Leaves help tell these apart.', card_img=None))
q = f'<div style="height:262px;display:flex;align-items:center;justify-content:center;font-size:120px;font-weight:800;color:#ffd54a;background:#211a4a">?</div>'
OUTS.append(result('07-result-nomatch', 'No clear match', 'no', 0, 'Not sure yet.', 'The photo may be too far, too dark or too blurry for a suggestion.', 'dandelion-rosette-leaf', q, 'No card to offer. Nothing is saved from this look-up.', 'Try a closer photo', 'Identification is a suggestion; never rely on it to decide what is safe.'))

# ---------------- 8 COLLECTION
b = f'<img class="ly" src="{A}/scene/sky.png" style="top:-260px;transform:scaleY(1)">'
b += '<div class="ab" style="left:0;right:0;top:0;bottom:0;background:#170d2bcc"></div>'
b += '<div class="ab h1" style="left:24px;top:34px;font-size:34px">Collection</div>'
b += '<div class="ab gold" style="right:24px;top:40px;font-size:26px;font-weight:800">4<span style="font-size:15px;color:#ddd0ef;font-weight:700"> of 45</span></div>'
b += '<div class="ab p" style="left:24px;top:90px;font-size:13px;color:#ddd0ef;display:flex;gap:16px"><span>%s Found</span><span>%s Learned</span><span>%s Mastered</span></div>' % (pips(1), pips(2), pips(3, 'g'))
cards = [('taraxacum-officinale', 'new', 'Dandelion', '01', 1), ('plantago-major', 'm', 'Plantain', '', 3), ('trifolium-pratense', 'l', 'Red clover', '', 2), ('achillea-millefolium', 'd', 'Yarrow', '', 1), ('cichorium-intybus', 'u', '', '', 0), ('hypericum-perforatum', 'u', '', '', 0), ('malva-neglecta', 'u', '', '', 0), ('stellaria-media', 'u', '', '', 0), ('lamium-purpureum', 'u', '', '', 0)]
nums = {h: HERBS[h]['cardNumber'] for h in HERBS} if HERBS else {}
for i, (hid, st, nm, _, pp) in enumerate(cards):
    r, c = divmod(i, 3); x = 20 + c * 124; y = 138 + r * 200
    grass = f'<div class="ab" style="left:0;right:0;top:{y + 140}px;height:48px;background:url({A}/scene/foreground.png) bottom/100% auto no-repeat;image-rendering:pixelated"></div>' if c == 0 else ''
    b += grass
    num = nums.get(hid, '')
    if st == 'u':
        b += f'<div class="ab nt" style="left:{x}px;top:{y}px;width:100px;height:162px;background:#2a1a4a"><div class="nt" style="position:absolute;inset:7px;border:2px solid #4a3a7a"></div></div><div class="ab" style="left:{x}px;top:{y+54}px;width:100px;text-align:center;font-size:36px;font-weight:800;color:#7a5aa8">?</div>'
        b += f'<div class="ab p" style="left:{x}px;top:{y+168}px;width:100px;text-align:center;font-size:13px;font-weight:700;color:#ddd0ef">#{num}</div>'
    else:
        inner = f'<img src="{thumb(hid)}" style="width:100px;display:block">'
        rot = 'transform:rotate(-3deg) translateY(-10px);' if st == 'new' else ''
        if st == 'm': b += f'<div class="ab" style="left:{x-3}px;top:{y-3}px;{rot}">' + frame(inner, 106) + '</div>'
        else: b += f'<div class="ab nt" style="left:{x}px;top:{y}px;width:100px;overflow:hidden;{rot}">{inner}</div>'
        b += f'<div class="ab p" style="left:{x}px;top:{y+166}px;width:100px;text-align:center;font-size:13px;font-weight:700;color:#f6ebfd">{nm}</div><div class="ab" style="left:{x}px;top:{y+184}px;width:100px;text-align:center">{pips(pp, "g" if st=="m" else "f")}</div>'
        if st == 'new': b += f'<div class="ab" style="left:{x+78}px;top:{y-22}px;color:#f280b4;font-size:26px;font-weight:800">*</div><div class="ab eb" style="left:{x+2}px;top:{y-26}px;font-size:14px;color:#f280b4">just found</div>'
b += f'<div class="ab" style="left:0;right:0;top:748px;bottom:0;background:#0f2e1c"></div><img class="ly" src="{A}/scene/foreground.png" style="bottom:0">'
b += nav('cards', 390)
OUTS.append(screen('08-collection', b))

# ---------------- 9/10 GARDEN
def plots(b, dande, hz=330):
    pos = [(70, 520, .8), (195, 505, .75), (320, 520, .8), (68, 640, 1.0), (195, 650, 1.25), (322, 640, 1.0)]
    for i, (x, y, k) in enumerate(pos):
        w = 102 * k
        b += f'<img class="ab pix" src="{A}/scene/plot.png" style="left:{x-w/2:.0f}px;top:{y-w*20/34*0.55:.0f}px;width:{w:.0f}px">'
    return b
def garden(name, filled):
    b = scene(390, 844, 330, 'meadow-flat.png', fg=True, night=.25)
    b = plots(b, filled)
    if filled:
        b += spr('plantago-major', 'sprout', .9, 70, 524)
        b += spr('trifolium-pratense', 'growing', .85, 320, 526)
        b += spr('achillea-millefolium', 'sprout', .9, 195, 509)
        b += spr('taraxacum-officinale', 'growing', 1.45, 195, 662)
        b += '<div class="ab h1" style="left:24px;top:40px;font-size:34px">Your meadow</div><div class="ab p" style="left:24px;top:86px;font-size:15px">Plants grow as you find, learn and master them.</div>'
        b += '<div class="ab" style="left:0;right:0;top:680px;text-align:center"><span style="font-weight:800;font-size:17px;color:#f6ebfd">Dandelion</span> <span class="eb" style="font-size:15px;color:#ffd54a">Learned</span><div class="p" style="font-size:13px;color:#ddd0ef">Next: log a sighting to master it</div></div>'
    else:
        b += '<div class="ab h1" style="left:24px;top:40px;font-size:34px">Your meadow<br>is ready.</div><div class="ab p" style="left:24px;right:50px;top:122px;font-size:16px">Plants appear in these beds as you find, learn and master their cards.</div>'
        b += '<div class="ab gold" style="left:172px;top:560px;font-size:30px;font-weight:800">v</div>'
        b += '<div class="ab eb" style="left:0;right:0;top:690px;text-align:center;font-size:16px;color:#ffd54a">Your first plant grows here</div>'
    b += nav('garden', 390)
    OUTS.append(screen(name, b))
garden('09-garden-empty', False); garden('10-garden-dandelion', True)

# ---------------- 11/12 REVEAL
def reveal(name, W, H, cw, top, hz, tsz, xp_y, a_y, cta_y, cta_h, lk_y, small=False):
    s = W / 130
    b = scene(W, H, hz, fg=False)
    ch = cw * 1295 / 800 + 12
    b += f'<div class="ab" style="left:{(W-cw-12)/2:.0f}px;top:{top}px">' + frame(f'<img src="{A}/cards/dandelion-800.webp" style="width:{cw}px;display:block">', cw + 12) + '</div>'
    b += f'<img class="ly" src="{A}/scene/foreground.png" style="top:{top + ch - 34 * s * 0.55:.0f}px">'
    b += f'<div class="ab" style="left:0;right:0;top:{top + ch - 34 * s * 0.55 + 26 * s - 2:.0f}px;bottom:0;background:#0f2e1c"></div>'
    b += spr('taraxacum-officinale', 'growing', 1.5 if not small else 1.1, W - (68 if not small else 52), top + ch + (14 if not small else 10))
    b += f'<div class="ab eb" style="left:0;right:0;top:{top-62 if not small else top-58}px;text-align:center;font-size:{20 if not small else 17}px;color:#ffd54a">You found one!</div>'
    b += f'<div class="ab h1" style="left:0;right:0;top:{top-38 if not small else top-36}px;text-align:center;font-size:{tsz}px">Dandelion</div>'
    for (sx, sy) in ((.10, .20), (.88, .16), (.18, .46), (.84, .52), (.5, .05)):
        b += f'<i class="ab" style="left:{W*sx:.0f}px;top:{top+ch*sy:.0f}px;width:9px;height:9px;background:#fff0b3;clip-path:polygon(35% 0,65% 0,65% 35%,100% 35%,100% 65%,65% 65%,65% 100%,35% 100%,35% 65%,0 65%,0 35%,35% 35%)"></i>'
    b += f'<div class="ab" style="left:24px;top:{xp_y}px;font-size:{34 if not small else 28}px;font-weight:800;color:#ffd54a">+100 XP</div><div class="ab p" style="right:24px;top:{xp_y+(10 if not small else 6)}px;font-size:{14 if not small else 13}px;text-align:right;color:#f6ebfd">Level 1<br>100 / 250</div>'
    b += f'<div class="ab p" style="left:24px;right:24px;top:{a_y}px;font-size:{15 if not small else 13}px;color:#f6ebfd"><b class="gold">Earned too:</b> First Find badge and the Amber Ring frame</div>'
    b += f'<div class="ab go nt" style="left:24px;right:24px;top:{cta_y}px;height:{cta_h}px;font-size:{22 if not small else 19}px">Plant it in your meadow</div>'
    b += f'<div class="ab ln" style="left:0;right:0;top:{lk_y}px;text-align:center;font-size:{15 if not small else 13}px">Read the card first</div>'
    OUTS.append(screen(name, b, W, H))
reveal('11-reveal-390', 390, 844, 232, 118, 470, 40, 626, 676, 722, 62, 800)
reveal('12-reveal-320', 320, 568, 140, 94, 340, 28, 404, 442, 486, 50, 544, small=True)


# ---------------- 13 NAV concept
b = scene(390, 844, 150, night=.5, fg=False)
b += '<div class="ab h1" style="left:24px;top:36px;font-size:30px">Signposts at the foot of the meadow</div>'
b += '<div class="ab p" style="left:24px;right:24px;top:112px;font-size:15px;color:#f6ebfd">Five stones in the grass. Scan is a lantern post, raised above them: the one place that is about where you are standing.</div>'
vs = [('home', 'Home: the next adventure'), ('cards', 'Cards: the collection'), ('garden', 'Garden: the meadow')]
for i, (k, cap) in enumerate(vs):
    y = 232 + i * 176
    b += f'<div class="ab eb" style="left:24px;top:{y-24}px;font-size:16px">{cap}</div>'
    b += f'<div class="ab" style="left:0;top:{y}px;width:390px;height:150px;overflow:hidden">' + scene(390, 150, 28, fg=True, night=.3) + nav(k, 390, bottom=8, sc=1.7) + '</div>'
b += '<div class="ab p" style="left:24px;right:24px;top:768px;font-size:13px;color:#ddd0ef;line-height:1.35"><b style="color:#ffd54a">Rules.</b> The active stone turns gold. In the camera, the nav gives way to the shutter. Research, Journal, Seed Shelf and Field Board live under You, as signposts on the way to the profile.</div>'
OUTS.append(screen('13-nav-concept', b))

# ---------------- render
if '--render' in sys.argv:
    for name, W, H in OUTS:
        subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=2', f'--window-size={W},{H}', '--virtual-time-budget=3000', f'--screenshot={ROOT}/{name}.png', f'file://{ROOT}/{name}.html'], capture_output=True)
        print(name)
