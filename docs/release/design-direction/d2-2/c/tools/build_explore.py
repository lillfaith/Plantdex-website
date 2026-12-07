"""Explore (Atlas): full-bleed habitat panoramas, shallower crops, counts with stated meaning. 390 + 320, viewport and
full scroll, plus a comparison against the D2.1 full-width plates."""
from clib import *
from PIL import Image

HAB = DD + 'd2/environment/habitats/habitat-%s.png'
FLORA = DD + 'd2/environment/flora/%s.png'
# REAL counts: deck cards whose habitat class includes X (src/lib/habitat.ts) that are confirmed or likely in Georgia
# (src/lib/region-species.ts, isFindable). Computed by tools/counts.ts at 660c17c4. collected = FIXTURE.
ROWS = [('woodland', 'Woodland', 11, 19, 1, 'Woods, edges, thickets and hedgerows', 14, [('fern', -8, 0), ('foxglove', 44, 0)]),
        ('meadow', 'Meadow', 14, 16, 2, 'Meadows, old fields, pastures and prairie', 22, [('rudbeckia', -6, 0), ('coneflower', 26, 0)]),
        ('wetland', 'Wetland', 3, 6, 0, 'Streambanks, ditches, marsh and pond edges', 16, [('tall-grass', -4, 0), ('tall-grass', 20, 2)]),
        ('wayside', 'Wayside', 26, 29, 4, 'Roadsides, paths, vacant lots and waste ground', 22, [('queen-annes-lace', -4, 0), ('tall-grass', 24, 1)]),
        ('garden', 'Garden', 15, 16, 3, 'Lawns, beds and cultivated ground: real yards, not your Garden tab', 22, [('lavender', -6, 0), ('phlox', 22, 0)])]
STATE = (35, 45, 5)   # 35 of 45 recorded statewide (real); 5 collected among them (fixture, unique species, not a sum)
CROP = 50             # art rows kept of 84 (shallower panorama: 150 CSS px instead of 252)

CSS = '''
.x-tabs{display:flex;gap:22px;border-bottom:1px solid var(--d2-plum-700);margin:6px 16px 0}
.x-tabs a{min-height:44px;display:flex;align-items:center;font:500 16px var(--d2-sans);color:var(--d2-lav-300);position:relative}
.x-tabs a[aria-current]{color:var(--d2-lav-100);font-weight:700}
.x-tabs a[aria-current]::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:3px;background:var(--d2-ivory)}
.x-scope{margin:14px 16px 0}
.x-scope b{font:600 18px/1.2 var(--d2-serif);color:var(--d2-ivory);display:block}
.x-band{position:relative;margin-top:18px}
.x-art{position:relative;overflow:hidden}
.x-art img.pano{display:block;width:100%;image-rendering:pixelated}
.x-fade{position:absolute;left:0;right:0;height:42px;background:
 linear-gradient(rgba(23,13,43,.30),rgba(23,13,43,.30)) 0 0/100% 9px no-repeat,
 linear-gradient(rgba(23,13,43,.6),rgba(23,13,43,.6)) 0 9px/100% 9px no-repeat,
 linear-gradient(rgba(23,13,43,.84),rgba(23,13,43,.84)) 0 18px/100% 9px no-repeat,
 linear-gradient(#170d2b,#170d2b) 0 27px/100% 15px no-repeat}
.x-fade.top{top:0;height:12px;background:linear-gradient(rgba(23,13,43,.6),rgba(23,13,43,.6)) 0 0/100% 6px no-repeat,linear-gradient(rgba(23,13,43,.3),rgba(23,13,43,.3)) 0 6px/100% 6px no-repeat}
.x-name{position:absolute;left:16px;bottom:2px;font:600 28px/1 var(--d2-serif);color:var(--d2-ivory);z-index:3}
.x-flora{position:absolute;bottom:0;z-index:2;image-rendering:pixelated}
.x-txt{padding:8px 16px 0}
.x-txt .c{font:500 15px/1.35 var(--d2-sans);color:var(--d2-lav-100)}
.x-txt .c b{font-weight:700;color:var(--d2-ivory)}
.x-txt .k{font:400 14px/1.35 var(--d2-sans);color:var(--d2-lav-200);margin-top:3px}
.x-txt .k .mine{color:var(--d2-gold-300);font-weight:500}
.x-open{position:absolute;right:16px;bottom:6px;z-index:3;font:500 14px var(--d2-sans);color:var(--d2-lav-100);display:flex;align-items:center;gap:6px;min-height:44px}
.small .x-name{font-size:24px}.small .x-txt .c{font-size:14px}.small .x-txt .k{font-size:13px}
'''
CHEV = '<svg aria-hidden="true" width="8" height="12" viewBox="0 0 4 6" shape-rendering="crispEdges"><path fill="#f6ebfd" d="M0 0h1v1h1v1h1v1h1v1H3v1H2v1H0V5h1V4h1V3H1V2H0z"/></svg>'


def band(r, w):
    hid, name, rec, tot, mine, blurb, y0, fl = r; small = w == 320
    hpx = CROP * 3
    b = '<section class="x-band" aria-labelledby="h-%s">' % hid
    b += '<div class="x-art" style="height:%dpx"><img class="pano" src="%s" alt="" style="width:390px;margin-left:%dpx;margin-top:-%dpx">' % (hpx, '../assets/habitat-woodland-22.png' if hid == 'woodland' else HAB % hid, (w - 390) // 2, y0 * 3)
    b += '<div class="x-fade top"></div><div class="x-fade" style="bottom:0"></div>'
    x = w - 16
    for k, dx, dy in fl[::-1]:
        fw, fh = Image.open(os.path.join(C, '../../d2/environment/flora/%s.png' % k)).size
        b += '<img class="x-flora" src="%s" alt="" style="width:%dpx;left:%dpx;bottom:%dpx">' % (FLORA % k, fw * 3, w - fw * 3 - dx - (0 if small else 4), 12 + dy * 3)
    b += '<h2 class="x-name" id="h-%s">%s</h2></div>' % (hid, name)
    b += '<div class="x-txt"><p class="c"><b>%d of %d</b> %s cards are recorded in Georgia</p>' % (rec, tot, name)
    b += '<p class="k">%s. <span class="mine">%s</span></p></div>' % (
        blurb if not small else blurb.split(':')[0].replace(', thickets and hedgerows', ' and thickets'),
        ('You have collected <span class="d2-fixture" style="font-size:13px">%d</span> of them' % mine) if mine else 'None collected yet')
    return b + '</section>'


def explore(w, h):
    small = w == 320
    b = '<div class="d2-scroll %s" style="padding-top:56px">' % ('small' if small else '')
    b += '<h1 class="d2-display" style="margin:8px 16px 0;color:var(--d2-ivory)">Explore</h1>'
    b += '<nav class="x-tabs" aria-label="Explore sections"><a aria-current="page">Atlas</a><a>Research</a><a>Learn</a></nav>'
    b += ('<div class="x-scope"><b>%d of %d deck plants recorded in Georgia</b>'
          '<p class="d2-cap" style="margin-top:4px">Statewide records, not what grows near you. '
          'You have collected <span class="d2-fixture" style="font-size:13px">%d</span> of these %d.</p></div>') % (STATE[0], STATE[1], STATE[2], STATE[0])
    for r in ROWS: b += band(r, w)
    b += '</div>' + header() + nav('compass')
    return b


def compare():
    css = ('.d2-screen{height:auto;overflow:visible;background:#efe8f8;color:#2a1450;padding:24px;width:948px}.d2-mock{color:#54417a}'
           'h1{font:600 28px var(--d2-serif)}p{font:400 15px/1.45 var(--d2-sans);color:#54417a;margin-top:6px}'
           '.g{display:flex;gap:24px;margin-top:16px}.f{width:390px}.f img{width:390px;display:block;outline:2px solid #42296f}'
           '.f b{display:block;font:700 16px var(--d2-sans);margin:10px 0 2px}.f li{font:400 14px/1.45 var(--d2-sans);color:#54417a;margin-left:18px}')
    b = ('<h1>Explore: D2.1 (superseded) vs D2.2 (final)</h1><p>Same viewport, 390x844. Both are mockups. D2.1 image: d2/png/explore-full.png on design/d2-screens-1.</p><div class="g">'
         '<div class="f"><img src="../../../d2/png/explore-full.png" alt=""><b>D2.1</b><ul><li>Bordered ivory cards: five heavy frames in a column.</li>'
         '<li>"[actual value] of [actual value]" with no stated meaning, plus a bar per habitat.</li><li>Three filled tab buttons dominate the header.</li><li>84-row crops: under two habitats per screen.</li></ul></div>'
         '<div class="f"><img src="../png/explore.png" alt=""><b>D2.2</b><ul><li>Full-bleed panoramas, no frames; each fades into the page.</li>'
         '<li>Counts say what they count, from repo data ("14 of 16 Meadow cards are recorded in Georgia"); the player\'s share is a separate, marked line.</li>'
         '<li>Woodland redrawn: light shafts as solid relights instead of dither (tools/env/habitats22.py).</li><li>No progress bars. Underline tabs. Statewide wording above the list.</li><li>50-row crops (150px): 2.1 habitats per 390 screen, measured (1.0 at 320); each keeps its landmark. D2.1 showed about 2.2 inset plates, so density is unchanged while the art is 17% wider.</li></ul></div></div>')
    return page(b, css, safe=0, title='explore compare')


def build():
    out = []
    for w, h, suf in ((390, 844, ''), (320, 568, '-320')):
        n = 'explore' + suf; write(n, page(explore(w, h), CSS, safe=34 if w == 390 else 0, title=n)); out.append((n, w, h, False))
    # full scroll: viewport tall enough for the whole list; proves the last habitat clears nav + inset
    for w, suf, safe in ((390, '', 34), (320, '-320', 0)):
        n = 'explore-full-scroll' + suf; write(n, page(explore(w, 844), CSS, safe=safe, title=n)); out.append((n, w, 'fit', False))
    write('explore-compare-d21', compare()); out.append(('explore-compare-d21', 948, 900, True))
    return out


def render_fit(items):
    """like clib.render, but 'fit' height = the scroll container's full height, so the whole list and its
    bottom clearance are visible with the nav pinned at the bottom (mockup measurement, not device evidence)."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        for n, w, h, full in items:
            pg = b.new_page(viewport={'width': w, 'height': 844 if h == 'fit' else h}, device_scale_factor=3)
            pg.goto('file://' + os.path.join(C, 'src', n + '.html')); pg.wait_for_timeout(350)
            if h == 'fit':
                sh = pg.evaluate("document.querySelector('.d2-scroll').scrollHeight")
                pg.set_viewport_size({'width': w, 'height': sh}); pg.wait_for_timeout(200)
                last = pg.evaluate("(()=>{const s=[...document.querySelectorAll('.x-band')].pop().getBoundingClientRect();const n=document.querySelector('.d2-nav').getBoundingClientRect();return [Math.round(s.bottom),Math.round(n.top)]})()")
                print(n, 'last band bottom', last[0], 'nav top', last[1], 'gap', last[1] - last[0])
            pg.screenshot(path=os.path.join(C, 'png', n + '.png'), full_page=full); pg.close()
        b.close()


if __name__ == '__main__': render_fit(build())
