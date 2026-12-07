"""Garden: empty / discovered (sprout) / learned, plus the mastery-requirements sheet. 390x844 and 320x568."""
from clib import *

G = json.load(open(os.path.join(C, 'assets/garden22.json')))
U = 3   # world: CSS px per art px. Sprites use 4 (+33%), see garden-sprite-scale-comparison.png
# fixture plants (FIXTURE: which species a player holds; stages map 1:1 to mastery via garden.ts)
PLANTS = {'empty': {},
          'sprout': {0: ('taraxacum-officinale', 'sprout', 'Dandelion', 1, 'Found')},
          'learned': {0: ('taraxacum-officinale', 'growing', 'Dandelion', 1, 'Learned'),
                      1: ('plantago-major', 'sprout', 'Broad Leaf Plantain', 14, 'Found'),
                      3: ('achillea-millefolium', '', 'Yarrow', 33, 'Mastered')}}
STAGES = ['Found', 'Learned', 'Mastered']
COPY = {'sprout': ('Next: read its card and pass a short card check.', 'Learn Dandelion'),
        'learned': ('To master it: find it again outdoors and photograph it with Scan.', 'Master Dandelion')}

CSS = '''
.g-title{position:absolute;left:16px;z-index:20}
.g-title h1{font:600 30px/1.05 var(--d2-serif);color:var(--d2-ivory)}
.g-title p{font:400 14px/1.3 var(--d2-sans);color:var(--d2-lav-200);margin-top:4px}
.g-fade{position:absolute;left:0;right:0;height:24px;z-index:12;background:
 linear-gradient(rgba(23,13,43,.35),rgba(23,13,43,.35)) 0 0/100% 8px no-repeat,
 linear-gradient(rgba(23,13,43,.65),rgba(23,13,43,.65)) 0 8px/100% 8px no-repeat,
 linear-gradient(rgba(23,13,43,.88),rgba(23,13,43,.88)) 0 16px/100% 8px no-repeat}
.g-sheet{position:absolute;left:0;right:0;z-index:14;background:var(--d2-plum-950);padding:4px 16px calc(var(--d2-bar-pad) + var(--d2-scan-rise))}
.g-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.g-name{font:600 26px/1.1 var(--d2-serif);color:var(--d2-ivory)}
.g-num{font:500 13px var(--d2-sans);color:var(--d2-lav-300);margin-left:8px}
.g-track{display:flex;align-items:center;gap:0;margin:10px 0 10px;font:500 13px/1 var(--d2-sans);color:var(--d2-lav-300)}
.g-track span{display:inline-flex;align-items:center;gap:6px}
.g-track .done{color:var(--d2-lav-100)}.g-track .cur{color:var(--d2-gold-300);font-weight:700}
.g-track b{flex:0 0 18px;height:2px;margin:0 8px;background:var(--d2-plum-600)}.g-track b.done{background:var(--d2-gold-700)}
.g-next{font:400 15px/1.4 var(--d2-sans);color:var(--d2-lav-100);margin-bottom:12px}
.g-next em{font-style:normal;color:var(--d2-gold-300);font-weight:500}
.g-stake{position:absolute;z-index:11;font:700 11px/1 var(--d2-sans);color:var(--d2-ink);background:var(--d2-ivory);padding:3px 4px 2px;box-shadow:0 3px 0 #8a5a3c}
.g-stake::after{content:"";position:absolute;left:50%;margin-left:-1.5px;top:100%;width:3px;height:10px;background:#5e3a3a;transform:translateY(3px)}
.g-mark{position:absolute;z-index:13;width:21px;height:15px;background:var(--d2-gold-300);clip-path:polygon(0 0,100% 0,100% 33%,86% 33%,86% 60%,71% 60%,71% 80%,57% 80%,57% 100%,43% 100%,43% 80%,29% 80%,29% 60%,14% 60%,14% 33%,0 33%);filter:drop-shadow(0 3px 0 #4a305c)}
.g-hit{position:absolute;z-index:12}
.g-scrim{position:absolute;inset:0;background:rgba(10,6,24,.62);z-index:45}
.g-modal{position:absolute;left:0;right:0;bottom:0;z-index:46;background:var(--d2-plum-900);padding:10px 16px calc(16px + var(--d2-safe-b));box-shadow:0 -1px 0 var(--d2-plum-600)}
.g-grab{width:40px;height:4px;background:var(--d2-plum-600);margin:0 auto 14px}
.g-steps{list-style:none;margin:14px 0 14px}
.g-steps li{display:flex;gap:12px;align-items:flex-start;padding:11px 0}
.g-steps li+li{border-top:1px solid var(--d2-plum-700)}
.g-steps .ic{flex:none;width:26px;height:26px;display:grid;place-items:center;background:var(--d2-plum-700)}
.g-steps .ic.todo{background:none;box-shadow:inset 0 0 0 2px var(--d2-gold-300)}
.g-steps b{display:block;font:500 16px/1.3 var(--d2-sans);color:var(--d2-lav-100)}
.g-steps .todo+div b{color:var(--d2-gold-300);font-weight:700}
.g-steps span{display:block;font:400 14px/1.4 var(--d2-sans);color:var(--d2-lav-200);margin-top:2px}
.g-steps span.d2-fixture{display:inline;margin:0}
'''


def track(stage):
    i = STAGES.index(stage); h = '<div class="g-track" role="img" aria-label="Stage %d of 3: %s">' % (i + 1, stage)
    for k, s in enumerate(STAGES):
        cls = 'cur' if k == i else ('done' if k < i else '')
        h += '<span class="%s">%s%s</span>' % (cls, diamond(k <= i, 11), s)
        if k < 2: h += '<b class="%s"></b>' % ('done' if k < i else '')
    return h + '</div>'


def garden(w, h, k, modal=False):
    small = w == 320; nav_h = 64 + (0 if small else 34)
    top = -110 if small else 50; ox = (w - 390) // 2
    sl = G['slots'][k]; plants = PLANTS[k]
    b = '<div class="d2-abs" style="left:0;right:0;top:0;height:%dpx;background:#2a1a45"></div>' % (max(top, 0) + 3)
    b += '<img class="d2-px d2-abs" src="../assets/garden22-%s.png" style="left:%dpx;top:%dpx;width:390px" alt="">' % (k, ox, top)
    # plants, back to front, at 4 CSS px per art px
    for i in sorted(plants, key=lambda i: sl[i]['foot'][1]):
        herb, st, name, num, stage = plants[i]
        fx = ox + sl[i]['foot'][0] * U; fy = top + sl[i]['foot'][1] * U
        img, ink_top = sprite(herb, st, fx, fy, 4, 'z-index:11')
        b += img
        bx, by = sl[i]['bed_xy']; bw, bh = sl[i]['size']
        sx = ox + (bx + (4 if bx > 60 else bw - 10)) * U; sy = top + (by + bh - 6) * U
        b += '<div class="g-stake" aria-hidden="true" style="left:%dpx;top:%dpx">#%02d</div>' % (sx, sy, num)
        b += '<div class="g-hit" role="button" aria-label="%s, %s" %s style="left:%dpx;top:%dpx;width:%dpx;height:%dpx"></div>' % (
            name, stage, 'aria-pressed="true"' if i == 0 else 'aria-pressed="false"', ox + bx * U, ink_top - 6, bw * U, fy - ink_top + 30)
        if i == 0: b += '<div class="g-mark" aria-hidden="true" style="left:%dpx;top:%dpx"></div>' % (fx - 10, ink_top - 24)
    n = len(plants)
    if small:   # 320: the sky is cropped away, so the title sits on a stepped night band (same bands as the foot fade)
        b += ('<div class="d2-abs" style="left:0;right:0;top:0;height:72px;z-index:20;background:'
              'linear-gradient(rgba(23,13,43,.9),rgba(23,13,43,.9)) 0 0/100% 52px no-repeat,'
              'linear-gradient(rgba(23,13,43,.65),rgba(23,13,43,.65)) 0 52px/100% 10px no-repeat,'
              'linear-gradient(rgba(23,13,43,.35),rgba(23,13,43,.35)) 0 62px/100% 10px no-repeat"></div>')
        b += header('Your Garden').replace('padding:', 'padding:').replace('<header class="d2-header">', '<header class="d2-header" style="padding-top:16px">')
    else:
        b += header()
        b += '<div class="g-title" style="top:64px"><h1>Your Garden</h1><p>%s</p></div>' % (
            ('<span class="d2-fixture" style="font-size:14px">%d</span> plant%s growing' % (n, '' if n == 1 else 's')) if n else 'Every plant you collect grows here')
    # bottom: stepped fade, then open canvas on plum-950 (no bordered panel)
    if n:
        herb, st, name, num, stage = plants[0]; line, act = COPY[k]
        sheet = ('<div class="g-row"><div><span class="g-name">%s</span><span class="g-num">#%02d</span></div>'
                 '<a class="d2-btn d2-btn--tertiary" style="font-size:15px">Open card</a></div>%s'
                 '<p class="g-next">%s</p><a class="d2-btn d2-btn--primary d2-notch">%s%s</a>') % (
            name, num, track(stage), line, act,
            ' <svg aria-hidden="true" width="14" height="10" viewBox="0 0 7 5" shape-rendering="crispEdges"><path fill="#2a1450" d="M3 0h1v1h1v1h1v1h1v1H6V3H5V2H4V1H3v1H2v1H1v1H0V3h1V2h1V1h1z"/></svg>' if k == 'learned' else '')
        sheet_h = (196 if small else 200)
        if small: sheet = sheet.replace('<p class="g-next">', '<p class="g-next" style="font-size:14px;margin-bottom:10px">').replace('margin:10px 0 10px', 'margin:6px 0 8px')
    else:
        sheet = ('<p class="g-next" style="margin-bottom:4px">Your first verified find grows in one of these beds.</p>'
                 '<p class="d2-cap" style="margin-bottom:12px">Seed packets stay on your Seed Shelf; they are not planted here.</p>'
                 '<a class="d2-btn d2-btn--primary d2-notch">Scan a plant</a>')
        sheet_h = 150 if small else 150
        if small: sheet = sheet.replace('Your first verified find grows in one of these beds.', 'Your first verified find grows here.')
    sb = nav_h
    b += '<div class="g-fade" style="bottom:%dpx"></div>' % (sb + sheet_h)
    b += '<div class="g-sheet" style="bottom:%dpx;height:%dpx">%s</div>' % (sb, sheet_h, sheet)
    b += nav('garden')
    if modal:
        b += '<div class="g-scrim"></div><div class="g-modal" role="dialog" aria-modal="true" aria-labelledby="mt">' \
             '<div class="g-grab"></div><p class="d2-eyebrow">How mastery works</p>' \
             '<h2 id="mt" class="d2-title" style="color:var(--d2-ivory);margin-top:4px">Master Dandelion</h2>' \
             '<ol class="g-steps">' \
             '<li><div class="ic">%s</div><div><b>Found outdoors</b><span>Collected with the camera on <span class="d2-fixture" style="font-size:13px">12 Oct</span>.</span></div></li>' \
             '<li><div class="ic">%s</div><div><b>Learned its card</b><span>You passed its card check.</span></div></li>' \
             '<li><div class="ic todo">%s</div><div><b>Find it again outdoors</b><span>After learning it, photograph a Dandelion with Scan. That new sighting masters the card%s</span></div></li></ol>' \
             '<p class="d2-cap" style="margin-bottom:14px">Mastery is recorded once and kept. When it is mastered, Dandelion flowers in your Garden.</p>' \
             '<div style="display:flex;flex-direction:column;gap:8px"><a class="d2-btn d2-btn--primary d2-notch">Open Scan</a>' \
             '<a class="d2-btn d2-btn--secondary d2-notch">Not now</a></div></div>' % (
                 TICK % '#ffd54a', TICK % '#ffd54a', diamond(False, 10), '.' if small else '; nothing else is needed.')
    return b


def build():
    out = []
    for k in ('empty', 'sprout', 'learned'):
        for w, h, suf in ((390, 844, ''), (320, 568, '-320')):
            n = 'garden-%s%s' % (k, suf); write(n, page(garden(w, h, k), CSS, safe=34 if w == 390 else 0, title=n)); out.append((n, w, h, False))
    for w, h, suf in ((390, 844, ''), (320, 568, '-320')):
        n = 'garden-learned-mastery-sheet%s' % suf; write(n, page(garden(w, h, 'learned', True), CSS, safe=34 if w == 390 else 0, title=n)); out.append((n, w, h, False))
    return out


if __name__ == '__main__': render(build())
