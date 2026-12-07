#!/usr/bin/env python3
"""Static mockup generator for Direction A (Field Guide Plate). Output: ../html/*.html"""
import json, os, random
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'html'); os.makedirs(OUT, exist_ok=True)
SPR = json.load(open(os.path.join(ROOT, '../../../../src/data/sprites.json')))
A = '../assets/'

CSS = open(os.path.join(HERE, 'mock.css')).read()

def sprite(sid, stage='adult', scale=1, extra=''):
    e = SPR[sid]; fw, fh = e['frameWidth'], e['frameHeight']
    c = (e if stage == 'adult' else e['stages'][stage])['content']
    fn = sid if stage == 'adult' else f'{sid}-{stage}'
    w = round((c['right']-c['left'])*fw*scale); h = round((c['bottom']-c['top'])*fh*scale)
    return (f'<span class="sp" style="width:{w}px;height:{h}px;{extra}"><img src="{A}sprite/{fn}.png" '
            f'style="width:{fw*scale}px;left:{-round(c["left"]*fw*scale)}px;top:{-round(c["top"]*fh*scale)}px" alt=""></span>')

def treeline(w, h, seed=3, cols=('#2b2033', '#211827', '#17101c'), px=6):
    rnd = random.Random(seed); out = []
    n = w // px + 1
    for li, col in enumerate(cols):
        base = h - li*0  # all layers share bottom
        x = 0; hh = []
        while x < n:
            tw = rnd.choice([5, 6, 7, 9]); th = rnd.randint(7 + (len(cols)-1-li)*3, 17 + (len(cols)-1-li)*4)
            for i in range(tw):
                if x+i >= n: break
                half = tw/2; hh.append(max(2, round(th*(1-abs(i-half+.5)/half*0.85)) if tw > 4 else th) + (len(cols)-1-li)*0)
            x += tw
        # step outline per column
        for i, v in enumerate(hh[:n]):
            vv = v + (2-li)*3
            out.append(f'<rect x="{i*px}" y="{h-vv*px if vv*px<h else 0}" width="{px}" height="{min(vv*px,h)}" fill="{col}"/>')
    return f'<svg class="tl" width="{w}" height="{h}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges">{"".join(out)}</svg>'

def sunblock(x, y, s=6):
    g = ['..xxxx..', '.xxxxxx.', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', '.xxxxxx.', '..xxxx..']
    r = ''.join(f'<rect x="{x+i*s}" y="{y+j*s}" width="{s}" height="{s}" fill="#ffd54a"/>' for j, row in enumerate(g) for i, c in enumerate(row) if c == 'x')
    return r

def nav(active, dark=False):
    tabs = [('home', 'I', 'Home'), ('cards', 'II', 'Cards'), ('scan', '', 'Scan'), ('garden', 'III', 'Garden'), ('notes', 'IV', 'Notes')]
    h = ''
    for k, r, l in tabs:
        if k == 'scan':
            h += ('<a class="tab seal"><span class="sealring"><svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#211827" stroke-width="2.2">'
                  '<circle cx="13" cy="13" r="10"/><circle cx="13" cy="13" r="3.6" fill="#211827"/></svg></span><b>Scan</b></a>')
        else:
            h += f'<a class="tab{" on" if k == active else ""}"><i>{r}</i><b>{l}</b></a>'
    return f'<nav class="nav{" dk" if dark else ""}">{h}</nav>'

def page(name, body, nav_html='', w=390, h=844, cls='', title=''):
    html = (f'<!doctype html><html><head><meta charset="utf-8"><title>{title or name}</title>'
            f'<meta name="viewport" content="width={w}"><link rel="stylesheet" href="{A}fonts/fonts.css"><style>{CSS}</style></head>'
            f'<body style="width:{w}px;height:{h}px" class="{cls}"><div class="mock">MOCKUP: design exploration, not the app</div>{body}{nav_html}</body></html>')
    open(os.path.join(OUT, name+'.html'), 'w').write(html)

def card(slug, w, cls='', st=''):
    return f'<img class="card {cls}" src="{A}thumb/{slug}.webp" style="width:{w}px;{st}" alt="">'

SAFETY_SHORT = 'A suggestion from your photo, not a confirmation. Never eat or use a plant because an app suggested it.'

# ---------- 01 HOME NEW ----------
page('01-home-new', f'''
<header class="top lt"><img src="{A}logo.png" class="logo" alt=""><span class="folio">Field guide &middot; Folio I</span></header>
<section class="band" style="height:262px">{treeline(390,150,seed=5)}
 <svg class="sky" width="390" height="262" shape-rendering="crispEdges">{sunblock(318,30,6)}</svg>
 <h1 class="hero">Your first plate<br>is blank.</h1></section>
<div class="blank" style="position:absolute;right:26px;top:150px;width:186px;height:302px;transform:rotate(3deg)"><b>01</b><i style="position:absolute;left:0;right:0;top:96px;text-align:center;font:italic 400 110px Fraunces;color:#5b4568;opacity:.55">?</i></div>
<div class="plate-no" style="position:absolute;left:24px;top:286px"><small>PLATE</small><span>01</span><em>not yet found</em></div>
<p class="lede" style="position:absolute;left:24px;top:394px;width:138px">Somewhere close, a plant is waiting to be photographed.</p>
<a class="key" style="position:absolute;left:20px;right:20px;top:470px"><span>Open the camera</span><svg width="22" height="22" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="13" cy="13" r="10"/><circle cx="13" cy="13" r="3.6" fill="currentColor"/></svg></a>
<ol class="steps" style="position:absolute;left:24px;right:24px;top:546px">
 <li><b>1</b><span>Photograph a plant outdoors</span></li>
 <li><b>2</b><span>Plantdex suggests what it might be</span></li>
 <li><b>3</b><span>Confirm it, and the plate is yours</span></li></ol>
<p class="fine" style="position:absolute;left:24px;right:24px;top:680px">Collecting uses the camera only. Photos from your library can identify a plant, not collect it.</p>
''', nav('home'))

# ---------- 02 HOME RETURNING ----------
page('02-home-return', f'''
<header class="top"><span class="folio" style="margin-left:0">Field Naturalist &middot; Level 4</span><span class="folio r">1,625 / 2,200 XP</span></header>
<div class="xprule" style="top:58px"><i style="width:74%"></i><u style="left:100%"></u></div>
<div class="kick" style="position:absolute;left:24px;top:84px">NEXT ON THE PLOT</div>
<h1 class="h2" style="position:absolute;left:24px;top:104px;width:260px">Dandelion has sprouted.</h1>
<div class="ground" style="top:228px;height:236px"><div class="turf"></div>
 <div style="position:absolute;left:30px;bottom:46px">{sprite('taraxacum-officinale','sprout',2)}</div>
 <span class="tag" style="left:262px;width:112px;bottom:120px">01 &middot; Dandelion<br><em>Taraxacum officinale</em></span></div>
<p class="lede" style="position:absolute;left:24px;top:480px;width:300px">Learn its card and watch it grow. It takes a few questions, all from the card itself.</p>
<a class="key" style="position:absolute;left:20px;right:20px;top:548px"><span>Learn the Dandelion card</span><b class="arr">&rarr;</b></a>
<div class="kick" style="position:absolute;left:24px;top:632px">YOUR PLATES &middot; 4 OF 45</div>
<div class="row-plates" style="position:absolute;left:24px;right:24px;top:654px">
 {card('taraxacum-officinale',54,'','')}{card('rumex-obtusifolius',54)}{card('solidago-canadensis',54)}{card('ambrosia-artemisiifolia',54)}
 <span class="slot">05</span><span class="slot">06</span></div>
''', nav('home'))

# ---------- 03 SCAN CAPTURE ----------
page('03-scan-capture', f'''
<img class="feed" src="{A}photo-flower.webp" alt="">
<div class="veil"></div>
<a class="x">&times;</a><span class="count">Photo 1 of 3</span>
<svg class="marks" width="390" height="844" fill="none" stroke="#ffd54a" stroke-width="3"><path d="M52 150v-34h34M338 150v-34h-34M52 438v34h34M338 438v34h-34"/></svg>
<p class="cap" style="top:582px">Fill the frame with one plant.<br><span>Add a leaf or flower from another angle for a better match.</span></p>
<div class="deck" style="top:664px"><div class="shots"><i></i><i></i><i></i></div>
 <a class="shutter"><span></span></a><a class="lib">Library<br><em>identify only</em></a></div>
<p class="fine lt" style="position:absolute;left:24px;right:24px;top:772px;text-align:center">Plants join your collection only from photos taken here.</p>
''', '', cls='dark')

# ---------- 04 SCAN REVIEW ----------
page('04-scan-review', f'''
<header class="top"><a class="back">&larr; Retake</a><span class="folio r">Specimen sheet</span></header>
<h1 class="h2" style="position:absolute;left:24px;top:70px">Three views of<br>one plant.</h1>
<figure class="fig" style="left:24px;top:170px;width:230px;transform:rotate(-1.6deg)"><i class="tape" style="left:-10px;top:-8px"></i><i class="tape" style="right:-10px;top:-8px;transform:rotate(40deg)"></i><img src="{A}photo-flower.webp" style="height:300px"><figcaption>Fig. 1 &mdash; flower</figcaption></figure>
<figure class="fig" style="left:222px;top:196px;width:150px;transform:rotate(2.4deg)"><i class="tape" style="left:50px;top:-9px"></i><img src="{A}photo-rosette.webp" style="height:150px"><figcaption>Fig. 2 &mdash; leaf</figcaption></figure>
<figure class="fig" style="left:196px;top:392px;width:150px;transform:rotate(-2deg)"><i class="tape" style="left:50px;top:-9px"></i><img src="{A}photo-seed.webp" style="height:130px"><figcaption>Fig. 3 &mdash; seed head</figcaption></figure>
<p class="lede" style="position:absolute;left:24px;top:536px;width:150px">All three should show the same plant.</p>
<a class="key" style="position:absolute;left:20px;right:20px;top:618px"><span>Identify this plant</span><b class="arr">&rarr;</b></a>
<p class="fine" style="position:absolute;left:24px;right:24px;top:696px">Photos are resized and stripped of location data before they are sent.</p>
''', nav('home', False))

# ---------- 05 ID RESULTS ----------
def idshell(name, status, statuscls, figs, name_html, avail_html, action, note, extra=''):
    page(name, f'''
<header class="top"><a class="back">&larr; Photos</a><span class="folio r">Identification</span></header>
{figs}
<div class="status {statuscls}" style="top:378px"><span>{status[0]}</span><em>{status[1]}</em></div>
{name_html}
{avail_html}
<a class="key" style="position:absolute;left:20px;right:20px;top:626px"><span>{action}</span><b class="arr">&rarr;</b></a>
{extra}
<p class="fine" style="position:absolute;left:24px;right:24px;top:702px">{note}</p>
''', nav('home'))

disc = '<div class="disc" style="top:{t}px"><span>Scientific name &amp; synonyms</span><b>+</b></div>'
idshell('05a-id-likely', ('Likely match', '&#9679;&#9679;&#9679;&#9679;&#9675;'), 'ok',
  f'<figure class="fig f2" style="left:20px;top:70px;width:170px"><img src="{A}photo-flower.webp" style="height:230px"><figcaption>Fig. A &mdash; your photo</figcaption></figure>'
  f'<figure class="fig f2 ref" style="left:200px;top:98px;width:170px"><img src="{A}ref-flower.webp" style="height:230px"><figcaption>Fig. B &mdash; reference</figcaption></figure>',
  '<h1 class="name" style="top:404px">Dandelion</h1>',
  f'<div class="avail" style="top:466px"><span class="blank mini"><b>01</b></span><p><b>Plate 01 is in the deck.</b><br>Unfound until you collect it.</p></div>' + disc.format(t=560),
  'Collect Plate 01', SAFETY_SHORT)

idshell('05b-id-ambiguous', ('Two close matches', '&#9679;&#9679;&#9679;&#9675;&#9675;'), 'mid',
  f'<figure class="fig f2" style="left:20px;top:66px;width:350px"><img src="{A}photo-flower.webp" style="height:118px;object-position:50% 40%"><figcaption>Fig. A &mdash; your photo</figcaption></figure>'
  f'<figure class="fig f2 ref pick" style="left:20px;top:210px;width:168px"><img src="{A}ref-flower.webp" style="height:104px"><figcaption>B1 &mdash; Dandelion</figcaption></figure>'
  f'<figure class="fig f2 ref" style="left:202px;top:210px;width:168px"><img src="{A}ref-catsear.webp" style="height:104px;object-position:50% 30%"><figcaption>B2 &mdash; Cat&rsquo;s-ear</figcaption></figure>',
  '<h1 class="name sm" style="top:410px">Dandelion or cat&rsquo;s-ear?</h1>',
  '<div class="avail" style="top:456px;display:block"><p><b>Dandelion</b> has a card, Plate 01.<br><b>Cat&rsquo;s-ear</b> has none yet; it can go on your Seed Shelf.</p></div>'
  + disc.format(t=550),
  'Add a photo of the leaf', 'Close lookalikes need another view. This is a suggestion, not a confirmation. Never eat or use a plant because an app suggested it.')

idshell('05c-id-nomatch', ('No match', '&#9675;&#9675;&#9675;&#9675;&#9675;'), 'no',
  f'<figure class="fig f2" style="left:20px;top:70px;width:170px"><img src="{A}photo-rosette.webp" style="height:230px"><figcaption>Fig. A &mdash; your photo</figcaption></figure>'
  '<div class="emptyfig" style="left:200px;top:98px;width:170px;height:230px"><span>?</span><em>Fig. B &mdash; nothing close enough</em></div>',
  '<h1 class="name sm" style="top:410px">No plant suggested.</h1>',
  '<div class="avail" style="top:458px;display:block"><p>No card is suggested. Try again with:</p><ul class="tips"><li>one plant, close up</li><li>a leaf or a flower in focus</li><li>daylight, no shadow across it</li></ul></div>',
  'Try another photo', 'No suggestion does not mean a plant is safe or unsafe. Never eat or use an unidentified plant.')

# ---------- 06 COLLECTION ----------
cells = [
 ('taraxacum-officinale', '01', 'Dandelion', 'new'), ('rumex-obtusifolius', '02', 'Dock', 'mastered'),
 ('solidago-canadensis', '03', 'Goldenrod', 'learned'), ('ambrosia-artemisiifolia', '04', 'Ragweed', 'found'),
 ('chenopodium-album', '05', 'Lamb&rsquo;s Quarters', 'un'), ('portulaca-oleracea', '06', 'Purslane', 'un'),
 ('alliaria-petiolata', '07', 'Garlic Mustard', 'un'), ('urtica-dioica', '08', 'Stinging Nettle', 'un'), ('oxalis-stricta', '09', 'Wood Sorrel', 'un')]
lab = {'new': 'New', 'mastered': 'Mastered', 'learned': 'Learned', 'found': 'Found', 'un': 'Not found'}
g = ''
for i, (s, n, nm, st) in enumerate(cells):
    r, c = divmod(i, 3)
    x = 24 + c*118; y = 164 + r*214
    tag = {'new': '<i class="rib">NEW</i>', 'mastered': '<i class="star"></i>', 'learned': '', 'found': '', 'un': f'<i class="unn">{n}</i>'}[st]
    g += f'<div class="cell {st}" style="left:{x}px;top:{y}px">{card(s,104,"c-"+st) if st!='un' else '<span class="blank" style="width:104px;height:168px;display:block"></span>'}{tag}<p><b>{n}</b> {nm if st!="un" else "&nbsp;"}<br><em>{lab[st]}</em></p></div>'
    if c == 0: g += f'<hr class="shelf" style="top:{y+168}px">'
ticks = ''.join(f'<i class="{"f" if k<4 else ""}"></i>' for k in range(45))
page('06-collection', f'''
<header class="top"><span class="folio" style="margin-left:0">The Herbarium &middot; Collection 01</span></header>
<h1 class="h2" style="position:absolute;left:24px;top:56px">4 of 45 plates<br>found.</h1>
<div class="ticks" style="top:132px">{ticks}</div>
{g}
''', nav('cards'))

# ---------- 07 GARDEN ----------
def garden(name, inhabitants, headline, sub, empty=False):
    spots = ''
    page(name, f'''
<header class="top lt"><span class="folio" style="margin-left:0">The Garden</span><span class="folio r">{sub}</span></header>
<section class="scene" style="height:470px">
 <svg class="sky" width="390" height="470" shape-rendering="crispEdges"><rect width="390" height="470" fill="#211827"/>{sunblock(300,70,6)}</svg>
 <div style="position:absolute;left:0;top:210px">{treeline(390,170,seed=11,cols=('#362941','#2b2033','#211827'))}</div>
 <h1 class="gtitle">{headline}</h1>
 <div class="soil"><div class="turf"></div></div>
 {inhabitants}
</section>
''' + ('' if empty else '') + GARDEN_TAIL.get(name, ''), nav('garden'))

def spot(x, n, ghost=''):
    return f'<div class="spot" style="left:{x}px"><span class="oval"></span><b>{n}</b>{ghost}</div>'

GARDEN_TAIL = {
 '08-garden-empty': '''
<p class="lede" style="position:absolute;left:24px;top:496px;width:300px">The plot is ready. Find a plant outdoors and it will grow here, a stage at a time.</p>
<div class="plot" style="top:572px"><span style="left:16px">01</span><span style="left:112px">02</span><span style="left:208px">03</span><span style="left:304px">04</span></div>
<a class="key sm" style="position:absolute;left:20px;right:20px;top:640px"><span>Go find a plant</span><b class="arr">&rarr;</b></a>''',
 '09-garden-dandelion': '''
<div class="plot" style="top:496px"><span style="left:10px">02</span><span style="left:150px">01</span><span style="left:290px">04</span><span style="left:338px">03</span></div>
<ul class="legend" style="top:528px"><li><b>01</b> Dandelion <em>sprouting &middot; learn the card to grow it</em></li><li><b>02</b> Broadleaf Dock <em>flowering &middot; mastered</em></li><li><b>03</b> Goldenrod <em>growing &middot; learned</em></li><li><b>04</b> Ragweed <em>sprouting &middot; found</em></li></ul>'''}

garden('08-garden-empty',
  spot(40, '01', sprite('taraxacum-officinale', 'sprout', 1, 'opacity:.3;filter:brightness(0) invert(1);left:-26px')) + spot(136, '02') + spot(232, '03') + spot(328, '04'),
  'Waiting for<br>its first plant.', '0 plants', True)
garden('09-garden-dandelion',
  f'<div class="inh" style="left:-34px;bottom:104px">{sprite("rumex-obtusifolius","adult",1)}</div>'
  f'<div class="ledge"><i></i></div><div class="inh" style="left:292px;bottom:236px">{sprite("ambrosia-artemisiifolia","sprout",1)}</div>'
  f'<div class="inh" style="left:286px;bottom:104px">{sprite("solidago-canadensis","growing",1)}</div>'
  f'<div class="inh" style="left:70px;bottom:104px">{sprite("taraxacum-officinale","sprout",2)}</div>',
  'Four plants,<br>one small plot.', '4 plants')

# ---------- 10 REVEAL ----------
def reveal(name, w, h, cw, small=False):
    f = (lambda a, b: b if small else a)
    top = f(30, 18)
    body = f'''
<div class="rv" style="width:{w}px;height:{h}px">
 <div class="kick gold" style="position:absolute;left:0;right:0;top:{f(40,30)}px;text-align:center">FIRST FIND</div>
 <div class="paperplate" style="width:{cw+34}px;height:{round(cw*1.62)+52}px;left:{(w-cw-34)//2}px;top:{f(66,52)}px"><span class="stamp">PLATE 01 &middot; FOUND</span></div>
 {card('taraxacum-officinale', cw, '', f'position:absolute;left:{(w-cw)//2+6}px;top:{f(80,62)}px;transform:rotate(2deg);box-shadow:5px 5px 0 #17101c')}
 <h1 class="rname" style="top:{f(66,52)+round(cw*1.62)+f(64,58)}px;font-size:{f(36,28)}px">Dandelion</h1>
 <p class="rsci" style="top:{f(66,52)+round(cw*1.62)+f(108,86)}px">Taraxacum officinale</p>
 <div class="ledger" style="top:{f(66,52)+round(cw*1.62)+f(140,110)}px"><div><b>+100 XP</b><span>Discovery</span></div><div><b>First Find</b><span>Achievement</span></div></div>
 <a class="key" style="position:absolute;left:{f(20,14)}px;right:{f(20,14)}px;bottom:{f(54,38)}px;height:{f(56,46)}px"><span>Plant it in your garden</span><b class="arr">&rarr;</b></a>
 <p class="fine lt" style="position:absolute;left:20px;right:20px;bottom:{f(14,8)}px;text-align:center;font-size:{f(12,11)}px">Found with your camera. {'A match is a suggestion.' if small else 'A match is a suggestion, not a promise.'}</p>
</div>'''
    page(name, body, '', w=w, h=h, cls='dark')
reveal('10a-reveal-390', 390, 844, 232)
reveal('10b-reveal-320', 320, 568, 138, True)

# ---------- 11 NAV SHEET ----------
def navbar(active, dk=False, label=''):
    return f'<div class="navdemo"><small>{label}</small><div class="stage {"dk" if dk else ""}"><div class="pg"></div>{nav(active, dk)}</div></div>'
cur = '<div class="navdemo"><small>Today: seven equal labels, lavender slab</small><div class="stage"><div class="old">' + ''.join(f'<span>{x}</span>' for x in ['Home','Scan','Collection','Garden','Quests','Journal','Learn']) + '</div></div></div>'
page('11-nav-concept', f'''
<h1 class="h2" style="position:absolute;left:28px;top:34px">Navigation: the plate and<br>its bookmark tabs</h1>
<p class="lede" style="position:absolute;left:28px;top:112px;width:520px">The page is the plate. The nav is a plum binding strip along its foot, and the open section is a paper tab that stays attached to the page above it. Scan is a gold seal, the one thing you press outdoors.</p>
<div style="position:absolute;left:28px;top:200px;width:390px">{cur}{navbar('home',label='Proposed: Home')}{navbar('cards',label='Cards open')}{navbar('garden',label='Garden open')}</div>
<div style="position:absolute;left:446px;top:200px;width:390px">{navbar('notes',label='Notes open: Journal, Quests and Learn live inside it')}
 <div class="notes"><span class="nt on">Journal</span><span class="nt">Quests</span><span class="nt">Learn</span><span class="nt">Shelf</span></div>
 {navbar('home',True,'Immersive screens (Scan, Reveal): same strip on plum, active tab turns gold')}
 <ul class="anat"><li><b>Roman numerals</b> index the four sections the way plates are numbered.</li><li><b>Seal</b> breaks the strip upward; it is the only filled gold element in the nav.</li><li><b>Five slots</b> not seven: 78px each at 390px, labels stay 13px.</li></ul></div>
''', '', w=864, h=844)
