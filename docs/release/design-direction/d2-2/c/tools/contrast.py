"""Per-pixel contrast of text that sits on scenery. For each element: screenshot its box with the text made
transparent (so we get exactly the pixels behind the glyphs), then WCAG ratio of the text colour against every
background pixel. Reports min / 5th percentile / median. Writes ../contrast-over-scenery.md."""
import os, statistics
from PIL import Image
from clib import C
CASES = [('garden-learned', 390, 844, '.g-title h1', 'title'), ('garden-learned', 390, 844, '.g-title p', 'count line'),
         ('garden-empty', 390, 844, '.g-title p', 'empty-state line'),
         ('garden-learned-320', 320, 568, '.d2-header h1', 'title on night band (320)'),
         ('garden-learned', 390, 844, '.g-stake', 'card-number stake'),
         ('reveal', 390, 844, '.r-name h1', 'plant name'), ('reveal', 390, 844, '.r-name p', 'scientific name'),
         ('reveal', 390, 844, '.r-eb', 'eyebrow'), ('reveal-320', 320, 568, '.r-name p', 'scientific name (320)'),
         ('explore', 390, 844, '.x-name', 'habitat names (all five)'), ('explore-320', 320, 568, '.x-name', 'habitat names (320)')]


def lum(c):
    def ch(v):
        v /= 255; return v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
    return .2126 * ch(c[0]) + .7152 * ch(c[1]) + .0722 * ch(c[2])


def ratio(a, b):
    la, lb = lum(a), lum(b); return (max(la, lb) + .05) / (min(la, lb) + .05)


def main():
    from playwright.sync_api import sync_playwright
    rows = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        for page, w, h, sel, lab in CASES:
            pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
            pg.goto('file://' + os.path.join(C, 'src', page + '.html')); pg.wait_for_timeout(300)
            if page.startswith('explore'):
                pg.set_viewport_size({'width': w, 'height': pg.evaluate("document.querySelector('.d2-scroll').scrollHeight")})
            els = pg.query_selector_all(sel); vals = []
            for el in els:
                col = pg.evaluate("e=>getComputedStyle(e).color", el)
                rgb = tuple(int(x) for x in col[col.find('(') + 1:col.find(')')].split(',')[:3])
                box = el.bounding_box()
                pg.evaluate("e=>{e.dataset.c=e.style.color;e.style.color='transparent';e.querySelectorAll('*').forEach(k=>k.style.color='transparent')}", el)
                tmp = os.path.join(C, 'png', '_c.png'); pg.screenshot(path=tmp, clip=box)
                pg.evaluate("e=>{e.style.color=e.dataset.c;e.querySelectorAll('*').forEach(k=>k.style.color='')}", el)
                im = Image.open(tmp).convert('RGB'); vals += [ratio(rgb, px) for px in im.getdata()]; os.remove(tmp)
            vals.sort()
            rows.append((page, lab, len(els), vals[0], vals[len(vals) // 20], statistics.median(vals)))
            pg.close()
        b.close()
    md = ['# Contrast of text over scenery (branch C, mockup measurement)', '',
          'Method: `tools/contrast.py`. Each text box is screenshotted with its glyphs made transparent, so the sample is exactly the scenery behind the text; the ratio is WCAG 2 contrast of the text colour against every pixel. Large text (24px+ serif) needs 3:1, body text 4.5:1. Minimum is a single worst pixel; p5 is the 5th percentile.', '',
          '| Screen | Text | n | min | p5 | median |', '|---|---|---|---|---|---|']
    for r in rows: md.append('| %s | %s | %d | %.2f | %.2f | %.2f |' % r)
    open(os.path.join(C, 'contrast-over-scenery.md'), 'w').write('\n'.join(md) + '\n'); print('\n'.join(md))


if __name__ == '__main__': main()
