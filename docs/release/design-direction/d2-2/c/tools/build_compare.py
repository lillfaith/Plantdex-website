"""Before/after sheets: D2 (49a8e78e) vs D2.1 (design/d2-screens-1) vs D2.2 C, for Garden and Reveal."""
from clib import *

CSS = ('.d2-screen{height:auto;overflow:visible;background:#efe8f8;color:#2a1450;padding:24px;width:1344px}.d2-mock{color:#54417a}'
       'h1{font:600 28px var(--d2-serif)}p{font:400 15px/1.45 var(--d2-sans);color:#54417a;margin-top:6px;max-width:1200px}'
       '.g{display:flex;gap:24px;margin-top:16px}.f{width:390px}.f img{width:390px;display:block;outline:2px solid #42296f}'
       '.f b{display:block;font:700 16px var(--d2-sans);margin:10px 0 2px}.f li{font:400 14px/1.45 var(--d2-sans);color:#54417a;margin-left:18px}'
       '.tag{display:inline-block;font:500 12px var(--d2-sans);padding:2px 6px;margin-left:6px;background:#ffe4dd;color:#7a1f17}.tag.ok{background:#e2f2dc;color:#24481c}')


def sheet(title, note, cols):
    b = '<h1>%s</h1><p>%s</p><div class="g">' % (title, note)
    for src, lab, tag, items in cols:
        b += '<div class="f"><img src="%s" alt=""><b>%s<span class="tag%s">%s</span></b><ul>%s</ul></div>' % (
            src, lab, ' ok' if tag == 'FINAL' else '', tag, ''.join('<li>%s</li>' % i for i in items))
    return b + '</div>'


def build():
    g = sheet('Garden: D2 vs D2.1 vs D2.2', 'All three are mockups at 390x844. D2 from commit 49a8e78e; D2.1 from d2/png/garden-learned.png.', [
        ('../assets/before-d2-garden-dandelion.png', 'D2', 'SUPERSEDED', ['Placeholder ground; sprite 1.5x too large (4.45 CSS px per art px, a scale bug found in D2.1).', 'Title sat on the sky with no panel: that is the treatment D2.2 returns to.']),
        ('../../../d2/png/garden-learned.png', 'D2.1', 'SUPERSEDED', ['True scale (3 px) but the plant reads as a speck in a raised tub.', 'Big lavender selection rectangle; bordered title panel.', '"Master Dandelion" with no stated requirement.']),
        ('../png/garden-learned.png', 'D2.2 (C)', 'FINAL', ['Sprites +33% at 4 CSS px per art px: crisp, 12 device px per art px.', 'Flat soil beds; empty = pale raked, occupied = dark tilled + mulch + card-number stake.', 'Selection = lantern light on the lawn round the bed + gold marker; neighbours untouched.', 'Title in the sky; requirement stated before the button, which opens the real steps.'])])
    write('garden-compare-d2-d21', page(g, CSS, safe=0, title='garden compare'))
    r = sheet('Discovery reveal: D2 vs D2.1 vs D2.2', 'All three are mockups at 390x844. D2 from commit 49a8e78e; D2.1 from d2/png/reveal.png.', [
        ('../assets/before-d2-reveal.png', 'D2', 'SUPERSEDED', ['Cinematic: dark sky, starlight, one burst. The quality to recover.', 'Companion overlaps the card art; reward plate bordered; "Scan another".']),
        ('../../../d2/png/reveal.png', 'D2.1', 'SUPERSEDED', ['Pink-purple dither field behind a smaller card; brown mound platform.', 'Persistent nav during a temporary moment; name smaller than the card title.']),
        ('../png/reveal.png', 'D2.2 (C)', 'FINAL', ['Night vignette and one solid-band shaft of light; no dither field, no platform.', 'Card 250px wide (D2.1: 150) and centred; companion on the horizon beside the name.', 'Rewards as an open list, no border; no nav, Close top-right; "View in garden" + "Scan again".'])])
    write('reveal-compare-d2-d21', page(r, CSS, safe=0, title='reveal compare'))
    return [('garden-compare-d2-d21', 1344, 900, True), ('reveal-compare-d2-d21', 1344, 900, True)]


if __name__ == '__main__': render(build())
