"""D2.3 edu: plant profile, learning and collection-stage mockups. MOCKUPS ONLY. Reuses D2.2 branch-B helpers
(page/header/nav/px/tile CSS) and d22-system.css; all plant text is read from src/data (never typed).
Run: python3 tools/build_edu.py   -> html/ and png/ (DPR2)."""
import os, sys, json, re
E = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = E.rsplit('/docs/', 1)[0]
sys.path.insert(0, REPO + '/docs/release/design-direction/d2-2/b/tools')
import build as D
D.B = E; D.SYS = '../../../d2-2/d22-system.css'; D.SHOTS = []
SHOTS = D.SHOTS
H = D.HERBS; page = D.page; px = D.px; dia = D.dia
HJ = json.load(open(REPO + '/src/data/herbs.json'))
GL = {t['term'].lower(): t for t in json.load(open(REPO + '/src/data/glossary.json'))['terms']}
ISSUES = HJ['knownCardIssues']
# --- site cautions, read from the TypeScript source so nothing is retyped ---
src = open(REPO + '/src/lib/card-cautions.ts').read()
blk = src[src.index('export const SITE_CAUTIONS'):]; blk = blk[:blk.index('};')]
CAUT = {}
for m in re.finditer(r"'(\d+)':\s*((?:\s*'(?:[^'\\]|\\.)*'\s*\+?)+)", blk):
    CAUT[int(m.group(1))] = ''.join(re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(2))).replace("\\'", "'")
PUB = D.PUB
STAGE_SPR = {'discovered': ('-sprout', 'Sprout'), 'learned': ('-growing', 'Growing'), 'mastered': ('', 'Flowering')}
ACTION = {None: 'Open Scan', 'discovered': 'Learn this card', 'learned': 'Find it again outdoors', 'mastered': 'View companion'}
STEPS = ('Discovered', 'Learned', 'Mastered')

CSS = r'''
.pf-top{position:relative;background:radial-gradient(120% 70% at 50% 30%,#3b2370,#21113d 55%,#170d2b);padding-top:56px;padding-bottom:6px}
.pf-top{display:flex;justify-content:center;align-items:flex-end;gap:14px;padding-left:16px;padding-right:16px}.pf-top .flip{flex-direction:column;margin:0 0 4px}.pf-top .flip a{min-width:72px}
@media (max-width:340px){.pf-top img.c,.pf-top .art{width:96px!important}.pf-top{gap:10px}}
.pf-top img.c{display:block;margin:0;border-radius:6px;box-shadow:0 10px 22px rgba(0,0,0,.45)}
.pf-top .art{margin:0}
.flip{margin-top:6px}.flip a{min-height:44px;min-width:76px}
.pf-top::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,rgba(242,199,92,0),rgba(242,199,92,.7),rgba(242,199,92,0))}
.fg h2.d2-title{font-size:23px;margin-top:26px;padding-top:14px;border-top:1px solid #d9c79c;position:relative}
.fg h2.d2-title::before{content:"";position:absolute;top:-5px;left:0;width:9px;height:9px;background:var(--d2-ink);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
.fg h2.first{margin-top:20px}
.stg{display:flex;margin-top:12px;border-top:1px solid #d9c79c;border-bottom:1px solid #d9c79c}
.stg span{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;font:500 14px var(--d2-sans);color:var(--d2-ink-2);white-space:nowrap}
.stg span.on{color:var(--d2-ink);font-weight:700}
.stg i{width:11px;height:11px;flex:none;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);background:var(--d2-ink)}
.stg i.e{background:var(--d2-ink-2);position:relative}
.stg i.e::before{content:"";position:absolute;inset:2px;background:var(--d2-ivory);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
.stg span.g i{background:#b8892a}
.kv{display:flex;flex-wrap:wrap;gap:2px 16px;margin-top:10px;font:500 14px var(--d2-sans);color:var(--d2-ink-2)}
.jump{display:inline-flex;align-items:center;min-height:44px;font:500 15px var(--d2-sans);color:var(--d2-ink);text-decoration:underline;text-underline-offset:3px}
.traits{font:500 19px/1.55 var(--d2-serif);color:var(--d2-ink)}
.traits em{font-style:normal;color:#8a6a1c;margin:0 7px;font-size:11px;vertical-align:2px}
.dl{margin-top:14px}.dl dt{font:700 16px var(--d2-serif);color:var(--d2-ink);margin-top:12px}
.dl dd{font:400 15px/1.45 var(--d2-sans);color:var(--d2-ink);margin-top:2px}
.rows{margin-top:6px}.rows div{display:grid;grid-template-columns:104px 1fr;gap:10px;padding:10px 0;border-top:1px solid #e2d3b0;font:400 15px/1.4 var(--d2-sans);color:var(--d2-ink)}
.rows div:first-child{border-top:0}.rows b{font:600 14px var(--d2-sans);color:var(--d2-ink-2)}
.pips{display:inline-flex;gap:3px;vertical-align:middle;margin-right:8px}.pips i{width:10px;height:10px;background:var(--d2-ink)}.pips i.e{background:none;box-shadow:inset 0 0 0 1.5px var(--d2-ink-2)}
.warn{border:2px solid var(--d2-ink);padding:10px 12px;margin-top:16px;font:400 15px/1.45 var(--d2-sans);color:var(--d2-ink)}
.warn b{display:block;font:700 12px var(--d2-sans);letter-spacing:.08em;text-transform:uppercase;margin-bottom:3px}
.note{border-left:4px solid var(--d2-ink);padding:2px 0 2px 12px;margin-top:14px;font:400 15px/1.45 var(--d2-sans);color:var(--d2-ink)}
.note b{font-weight:700}
.comp{display:flex;align-items:center;gap:12px;margin-top:8px;padding:10px 0;border-top:1px solid #e2d3b0}
.comp img{width:56px;height:56px;image-rendering:pixelated;background:#2a1450;padding:4px;border-radius:4px}
.lk2{display:inline-flex;align-items:center;min-height:44px;font:600 15px var(--d2-sans);color:var(--d2-ink);text-decoration:underline;text-underline-offset:3px}
.src{font:400 14px/1.45 var(--d2-sans);color:var(--d2-ink-2);margin-top:6px}
.ln-top{display:flex;gap:12px;align-items:center;padding:10px 0 14px;border-bottom:1px solid #d9c79c}
.ln-top img{width:48px;border-radius:3px;box-shadow:0 2px 6px rgba(42,20,80,.35)}
.qn{font:500 14px var(--d2-sans);color:var(--d2-ink-2)}
.qp{font:600 23px/1.25 var(--d2-serif);color:var(--d2-ink);margin-top:14px}
.qo{display:flex;align-items:center;gap:12px;min-height:56px;margin-top:8px;padding:0 14px;background:#efe3c6;font:500 17px var(--d2-sans);color:var(--d2-ink)}
.qo .k{width:26px;height:26px;display:grid;place-items:center;font:700 14px var(--d2-sans);background:var(--d2-ink);color:var(--d2-ivory);flex:none}
.qo.ok{background:#d9e8c8;box-shadow:inset 0 0 0 2px #2d5a1e;font-weight:700}.qo.ok .k{background:#2d5a1e}
.qo.no{background:#f1d6cf;box-shadow:inset 0 0 0 2px #8a2d1e;font-weight:700}.qo.no .k{background:#8a2d1e}
.qo.dim{opacity:.62}
.qo .tag{margin-left:auto;font:700 13px var(--d2-sans);white-space:nowrap}
.fb{margin-top:16px;padding:12px 14px;background:#fff8e6;box-shadow:inset 4px 0 0 var(--d2-ink);font:400 16px/1.45 var(--d2-sans);color:var(--d2-ink)}
.fb b{display:block;font:700 17px var(--d2-serif);margin-bottom:4px}.fb small{display:block;margin-top:6px;font:400 13px var(--d2-sans);color:var(--d2-ink-2)}
.grow{display:flex;align-items:flex-end;justify-content:center;gap:10px;margin:18px 0 6px}
.grow figure{text-align:center;font:500 13px var(--d2-sans);color:var(--d2-ink-2)}.grow figure img{display:block;width:96px;height:96px;image-rendering:pixelated;margin:0 auto 4px}
.grow figure.on{color:var(--d2-ink);font-weight:700}.grow figure.on img{width:112px;height:112px}
.grow span{align-self:center;color:#8a6a1c;font-size:14px}
.nonav .d2-actions{bottom:var(--d2-safe-b)}
.t-undiscovered .art .seal{background:radial-gradient(circle at 50% 46%,rgba(143,116,196,.14),rgba(0,0,0,0) 46%),repeating-linear-gradient(45deg,rgba(143,116,196,.06) 0 2px,transparent 2px 12px),repeating-linear-gradient(-45deg,rgba(143,116,196,.06) 0 2px,transparent 2px 12px),linear-gradient(170deg,#2c1b52,#1f1140 58%,#190d31);box-shadow:inset 0 0 0 1.5px #5d4690}
.t-undiscovered .seal .num{color:#b9a3de}.t-undiscovered .seal .foot{color:#9d86c9}
.t-learned .art img{box-shadow:0 0 0 2px var(--d2-plum-950),0 0 0 3.5px var(--d2-lav-300)}
@media (max-width:340px){.cap2 .dia{display:none}}
.fm{margin-top:16px;font:400 13px/1.4 var(--d2-sans);color:var(--d2-lav-200)}
'''

def sprite(h, st): return f'{PUB}cards/animated/still/{h["id"]}{STAGE_SPR[st][0]}.png'
def pips(n): return '<span class="pips" aria-hidden="true">' + ''.join('<i></i>' if j < n else '<i class="e"></i>' for j in range(5)) + '</span>'
def orn(items): return '<em aria-hidden="true">&#9670;</em>'.join(f'<span style="white-space:nowrap">{i}</span>' for i in items).replace('</em><span','</em> <span').replace('</span><em','</span> <em')
def stage_strip(st):
    k = D.STAGE_N[st]; cur = STEPS[k - 1] if k else None
    return '<div class="stg" role="img" aria-label="Collection stage: %s">' % (cur or 'Undiscovered') + ''.join(
        f'<span class="{"on" if i == k - 1 else ""}{" g" if st == "mastered" and i == 2 else ""}"><i class="{"" if i < k else "e"}"></i>{s}</span>' for i, s in enumerate(STEPS)) + '</div>'
def glossed(h):
    b = h['back']; seen = []; 
    for w in b['healingTraits'] + b['preparations'] + b['compounds']:
        t = GL.get(w.lower().rstrip('.'))
        if t and t not in seen: seen.append(t)
    return seen

def profile(name, n, st, sizes=((390, 844),), scroll=0, scroll_small=None):
    h = H[n]; b = h['back']; ok = st is not None
    eb = f'Card {n:02d} · Collection 01'
    if ok:
        top = (f'<div class="pf-top"><img class="c" src="{PUB}cards/{h["id"]}.webp" style="width:124px" alt="Card {n:02d}, {h["commonName"]}, front">'
               '<div class="flip" role="group" aria-label="Card side"><a aria-pressed="true">Front</a><a aria-pressed="false">Back</a></div></div>')
    else:
        top = (f'<div class="pf-top"><div class="art t-undiscovered" style="width:124px">{D.seal(n)}</div></div>')
    head = f'<div class="d2-eyebrow">{eb}</div>'
    if ok:
        head += (f'<h1 class="d2-display" style="margin-top:6px">{h["commonName"]}</h1><div class="d2-sci" style="margin-top:4px;color:var(--d2-ink-2)">{h["scientificName"]}</div>'
                 f'<div class="kv"><span>Encounter rate: {h["rarity"]}</span><span>{h["season"].capitalize()}</span><a class="jump" href="#safety" style="min-height:24px">Safety notes</a></div>{stage_strip(st)}')
    else:
        head += ('<h1 class="d2-display" style="margin-top:6px">Not discovered yet</h1>'
                 '<p style="font:400 16px/1.45 var(--d2-sans);margin-top:8px">Find this plant outdoors to unlock its card. Its name and details stay sealed until you do.</p>' + stage_strip(None))
    safe_jump = '<a class="jump" href="#safety">Safety notes</a>'
    notes = ''
    if h.get('warning') and ok:
        notes += f'<div class="warn" role="note"><b>Printed on the card</b>{h["warning"]}</div>'
    if n in CAUT:
        notes += f'<div class="warn" role="note"><b>Not printed on the card</b>{CAUT[n]}</div>'
    if str(n) in ISSUES and ok:
        notes += f'<div class="note"><b>A note about your card.</b> {ISSUES[str(n)]} The card is shown exactly as printed.</div>'
    body_ok = ''
    if ok:
        uses = ', '.join(HJ['useLabels'][u] for u in h['uses'])
        body_ok += (f'<h2 class="d2-title first">Medicinal uses</h2>'
                    '<p class="d2-cap" style="margin:4px 0 10px">Healing Traits, as printed on the card. These are traditional uses, not evidence that a plant works, and not advice to use it.</p>'
                    f'<div class="traits">{orn(b["healingTraits"])}</div>'
                    f'<p class="d2-cap" style="margin-top:10px">Card use icons: {uses}</p>')
        gl = glossed(h)
        if gl:
            body_ok += '<dl class="dl">' + ''.join(f'<dt>{t["term"]}</dt><dd>{t["short"]}</dd>' for t in gl) + '</dl><a class="lk2">Open the glossary</a>'
        body_ok += ('<h2 class="d2-title">Signature compounds</h2><p class="d2-cap" style="margin:4px 0 0">Names as printed on the card.</p>'
                    f'<div class="traits" style="font-size:18px">{orn(b["compounds"])}</div>')
        body_ok += ('<h2 class="d2-title">Taste, aroma and parts</h2><div class="rows">'
                    f'<div><b>Taste</b><span>{", ".join(b["taste"])}</span></div><div><b>Aroma</b><span>{", ".join(b["aromatic"])}</span></div>'
                    f'<div><b>Preparations</b><span>{", ".join(b["preparations"])}</span></div><div><b>Usable parts</b><span>{", ".join(b["usableParts"])}</span></div></div>')
        s = h['stats']
        body_ok += ('<h2 class="d2-title">Where and when</h2><div class="rows">'
                    f'<div><b>Water</b><span>{pips(s["water"])}{s["water"]} of 5</span></div><div><b>Sun</b><span>{pips(s["sun"])}{s["sun"]} of 5</span></div>'
                    f'<div><b>Temperature</b><span>{pips(s["temperature"])}{s["temperature"]} of 5</span></div><div><b>Best season</b><span>{h["season"].capitalize()}</span></div></div>')
        spr = f'<img src="{sprite(h, st)}" alt="" style="width:64px;height:64px;image-rendering:pixelated">'
        steps = ['Discovered: you found this plant outdoors.', 'Learned: you read what its card says.', 'Mastered: you found it again after learning it.']
        k = D.STAGE_N[st]
        trk = '<ol class="trk">' + ''.join(f'<li><span class="mk {"gold" if st == "mastered" else ""}{"" if i < k else " todo"}"></span><p style="margin:0">{steps[i]}</p></li>' for i in range(3)) + '</ol>'
        body_ok += ('<h2 class="d2-title">Your progress</h2>' + trk +
                    f'<div class="comp">{spr}<div><b style="font:600 16px var(--d2-sans)">Your {h["commonName"]} companion: {STAGE_SPR[st][1]}</b><br><a class="lk2">See it in the Garden</a></div></div>'
                    '<div class="row" style="justify-content:space-between;border-top:1px solid #e2d3b0"><a class="lk2">Your sightings and journal notes</a></div>')
        body_ok += (f'<h2 class="d2-title">Sources</h2><p class="src">Everything on this page is transcribed from card #{n:02d}, front and back. '
                    'No independent citations are attached to the traits or compounds.</p>')
    else:
        body_ok = ''
    safety = ('<h2 class="d2-title" id="safety">Safety</h2><div class="safety"><b>Never eat, drink or apply a wild plant on an uncertain identification.</b> '
              'A card describes traditional use only. <a>Read the full safety notice</a></div>')
    if ok:
        act = D.actions(f'<a class="d2-btn d2-btn--primary d2-notch">{ACTION[st]}</a>')
    else:
        act = D.actions(f'<a class="d2-btn d2-btn--primary d2-notch">{ACTION[None]}</a><a class="d2-btn d2-btn--tertiary" style="color:#f6ebfd">Read the card without finding it</a>')
    bar = 1 if ok else 2
    body = (f'{D.header(back="Collection")}<div class="d2-scroll" style="padding-top:0">{top}'
            f'<div class="ed fg gut d2-editorial--deckle" style="padding-top:18px;padding-bottom:var(--d2-clear-b)">{head}{notes}{body_ok}{safety}</div></div>{act}')
    page(name, body, 'cards', sizes=sizes, bar=bar, scroll=scroll, scroll_small=scroll_small, extra_css=CSS)

# ---- plant profile set (fixtures only choose a stage; text is read from data) ----
profile('60a-profile-rich-dandelion', 1, 'learned', D.BOTH)
profile('60b-profile-rich-scrolled', 1, 'learned', D.BOTH, scroll=470, scroll_small=470)
profile('60c-profile-rich-scrolled-low', 1, 'learned', ((390, 844),), scroll=1250)
profile('61a-profile-sparse-horsetail', 28, 'discovered')
profile('62a-profile-printed-warning-yarrow', 33, 'discovered')
profile('62b-profile-site-caution-elderberry', 31, 'discovered')
profile('63a-profile-undiscovered-pine', 41, None)
profile('63b-profile-mastered-plantain', 14, 'mastered')

# ---- learning: real questions from src/lib/knowledge-check.ts (vite-node output, kc.json) ----
KC = json.load(open(E + '/tools/kc.json'))
def lq(name, n, qi, picked, mode, sizes=D.BOTH):
    h = H[n]; q = KC[str(n)][qi]; b = h['back']; right = q['answerIndex']
    ans = q['options'][right]
    facts = {'season': f'The card gives {ans} as the best time to look for {h["commonName"]}.',
             'rarity': f'The card prints its encounter rate as {ans}.',
             'usable-part': f'{h["commonName"]}\'s card lists these usable parts: {", ".join(b["usableParts"])}.',
             'compound': f'{h["commonName"]}\'s card lists these signature compounds: {", ".join(b["compounds"])}.'}[q['id']]
    opts = ''
    for i, o in enumerate(q['options']):
        c = 'qo'; tag = ''
        if mode and i == right: c += ' ok'; tag = '<span class="tag">On the card</span>'
        elif mode and i == picked: c += ' no'; tag = '<span class="tag">Not on the card</span>'
        elif mode: c += ' dim'
        opts += f'<div class="{c}"><span class="k">{"ABCD"[i]}</span>{o}{tag}</div>'
    fb = ''
    if mode == 'ok': fb = f'<div class="fb"><b>That is what the card says.</b>{facts}<small>Printed on: {q["where"]}.</small></div>'
    if mode == 'no': fb = f'<div class="fb"><b>Not quite. Here is what the card says.</b>{facts}<small>Printed on: {q["where"]}. You can look at the card and try again.</small></div>'
    btn = '<a class="d2-btn d2-btn--primary d2-notch">%s</a>' % ('Next question' if qi < len(KC[str(n)]) - 1 else 'See result') if mode else '<a class="d2-btn d2-btn--secondary" style="opacity:.6">Choose an answer</a>'
    body = (f'{D.header(back="Leave card check", light=True)}<div class="d2-scroll sc"><div class="gut">'
            f'<div class="ln-top"><img src="{PUB}cards/thumb/{h["id"]}.webp" alt=""><div><div class="d2-eyebrow">Card {n:02d} · Learn this card</div>'
            f'<div style="font:600 19px var(--d2-serif)">{h["commonName"]}</div><div class="qn">Question {qi+1} of {len(KC[str(n)])}</div></div></div>'
            f'<p class="qp">{q["prompt"]}</p>{opts}{fb}</div></div>{D.actions(btn)}')
    page(name, body, 'none', sizes=sizes, cls='env-learn nonav', light=True, extra_css=CSS + '.d2-scroll.sc{padding-bottom:150px}')
def lsuccess(name, n, sizes=D.BOTH):
    h = H[n]
    body = (f'{D.header(back="Collection", light=True)}<div class="d2-scroll sc"><div class="gut" style="text-align:center">'
            f'<div class="d2-eyebrow" style="margin-top:12px">Card {n:02d} · Learned</div>'
            f'<h1 class="d2-display" style="margin-top:6px">You know your {h["commonName"]} card</h1>'
            f'<div class="grow"><figure><img src="{sprite(h,"discovered")}" alt="">Sprout</figure><span aria-hidden="true">&#9670;</span>'
            f'<figure class="on"><img src="{sprite(h,"learned")}" alt="">Growing</figure></div>'
            f'<p style="font:400 16px/1.45 var(--d2-sans);margin-top:10px">Your {h["commonName"]} companion has grown in the Garden. To master the card, find the plant again outdoors and log a sighting. This check awards no XP.</p>'
            f'<a class="lk2" style="margin-top:6px">Read the card again</a></div></div>'
            + D.actions('<a class="d2-btn d2-btn--primary d2-notch">See it in the Garden</a><a class="d2-btn d2-btn--tertiary" style="color:#f6ebfd">Back to the card</a>'))
    page(name, body, 'none', sizes=sizes, cls='env-learn nonav', light=True, extra_css=CSS)
lq('70a-learn-correct-compound', 1, 3, 2, 'ok')
lq('70b-learn-incorrect-usable-part', 28, 2, 0, 'no')
lsuccess('70c-learn-success-companion', 1)

# ---- collection stage treatments ----
def seal2(n, compact=False):
    em = px(['...XXXX...', '.XX....XX.', '.X..YY..X.', 'X..YYYY..X', 'X.YYYYYY.X', 'X..YYYY..X', 'X...YY...X', '.X..YY..X.', '.XX....XX.', '...XXXX...'], {'X': '#6f58a3', 'Y': '#4a3878'}, 5 if not compact else 3)
    return f'<div class="seal"><span class="num">{n:02d}</span><span class="em">{em}</span><span class="foot">SEALED</span></div>'
D.seal = seal2
def stagepage(name, nums, sizes):
    body = D.collection_top(True) + '<div class="grid g3">' + ''.join(D.tile(n, True) for n in nums) + '</div></div></div>'
    page(name, body, 'cards', sizes=sizes, extra_css=CSS)
stagepage('80a-collection-stages', [4, 3, 1, 2, 5, 7], D.BOTH)

def render():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for name, w, h in SHOTS:
            pg = br.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
            pg.goto(f'file://{E}/html/{name}.html'); pg.wait_for_timeout(250)
            pg.evaluate("()=>{const s=document.querySelector('.d2-screen');const y=innerWidth<340?+s.dataset.scrollSmall:+s.dataset.scroll;if(y){document.querySelector('.d2-scroll').scrollTop=y}}")
            pg.screenshot(path=f'{E}/png/{name}{"" if (w,h)==(390,844) else f"-{w}x{h}"}.png'); pg.close()
        br.close()
render(); print(len(SHOTS), 'shots')
