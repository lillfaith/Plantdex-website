#!/usr/bin/env python3
"""Cut the baked night sky out of the Garden scene art so a live sky colour can sit behind it.

`public/env/garden22-<art>.png` paints a flat night sky (#2A1A45), stars and a moon above a lilac mountain ridge. This writes, beside each
original (which is left untouched):
  garden22-<art>-sky.png   the same scene with the sky pixels transparent; the ridge, trees, fence and beds are byte-identical
  garden22-skyfx-<phase>.png  the sky's own pixel art for dawn, day, dusk and night (sun, clouds, crescent moon and the original stars), drawn behind the scene

A sky pixel is the sky colour (or a star/moon pixel) that lies ABOVE the ridge. The ridge height is measured per column over a +-4 window, so the dark
spire tops and the dithered ridge edge (which reuse the sky colour) stay opaque. Pixels measured, never positioned by hand.
"""
import sys
from pathlib import Path
from PIL import Image

SKY = (42, 26, 69)
STAR = {(255, 247, 224), (250, 234, 191), (201, 179, 224)}
MOUNTAIN = (122, 90, 150)
ART = ['empty', 'sprout', 'learned']
ENV = Path(__file__).resolve().parent.parent / 'public' / 'env'
CEL_MAX_Y = 27
GOLD = (230, 198, 123)
MOON = (88, 19, 108, 29)  # x0, y0, x1, y1 (inclusive) of the moon's box, measured from the art


def build(art: str, write_stars: bool) -> None:
    im = Image.open(ENV / f'garden22-{art}.png').convert('RGBA')
    w, h = im.size
    px = im.load()
    first = []
    for x in range(w):
        y = 0
        while y < h and (px[x, y][:3] == SKY or (px[x, y][:3] in STAR and y <= CEL_MAX_Y)):
            y += 1
        first.append(y)
    ridge = [min(first[max(0, x - 4): x + 5]) for x in range(w)]
    sky = im.copy()
    stars = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sp, st = sky.load(), stars.load()
    for x in range(w):
        for y in range(h):
            p = px[x, y]
            in_moon = MOON[0] <= x <= MOON[2] and MOON[1] <= y <= MOON[3]
            if (p[:3] in STAR and y <= CEL_MAX_Y) or (in_moon and p[:3] == GOLD):
                st[x, y] = p
                sp[x, y] = (0, 0, 0, 0) if y <= (23 if in_moon else ridge[x]) else MOUNTAIN + (255,)
            elif p[:3] == SKY and y <= ridge[x] + 1 and y < 30:
                sp[x, y] = (0, 0, 0, 0)
    sky.save(ENV / f'garden22-{art}-sky.png', optimize=True)
    if write_stars:
        skyfx(stars)
    print(art, 'ok')


def disc(px, cx, cy, r, col, w, h):
    for y in range(h):
        for x in range(w):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * 0.6:
                px[x, y] = col


def cloud(px, x0, y, widths, col, shade):
    # rows of a flat-bottomed cloud, each (x offset, width); the last row takes the shade colour
    for i, (dx, wd) in enumerate(widths):
        for x in range(x0 + dx, x0 + dx + wd):
            px[x, y + i] = shade if i == len(widths) - 1 else col


def skyfx(stars) -> None:
    w, h = stars.size
    star_px = stars.load()
    old_stars = [(x, y) for y in range(h) for x in range(w) if star_px[x, y][3] and not (MOON[0] <= x <= MOON[2] and MOON[1] <= y <= MOON[3])]
    layers = {p: Image.new('RGBA', (w, h), (0, 0, 0, 0)) for p in ('dawn', 'day', 'dusk', 'night')}
    px = {k: v.load() for k, v in layers.items()}
    # DAY: a high sun with a pale ring, two clouds
    disc(px['day'], 111, 7, 6, (255, 243, 176, 120), w, h)
    disc(px['day'], 111, 7, 4, (255, 243, 176, 255), w, h)
    cloud(px['day'], 74, 10, [(3, 7), (0, 13), (-1, 15)], (255, 255, 255, 255), (221, 236, 245, 255))
    cloud(px['day'], 93, 5, [(2, 4), (0, 8)], (255, 255, 255, 255), (221, 236, 245, 255))
    # DAWN: a low sun rising behind the ridge, a thin wisp
    disc(px['dawn'], 113, 25, 8, (255, 214, 140, 110), w, h)
    disc(px['dawn'], 113, 25, 5, (255, 179, 92, 255), w, h)
    cloud(px['dawn'], 70, 9, [(2, 9), (0, 13)], (255, 232, 238, 220), (240, 200, 220, 220))
    # DUSK: a lower, deeper sun, wisps
    disc(px['dusk'], 108, 25, 8, (255, 190, 120, 100), w, h)
    disc(px['dusk'], 108, 25, 5, (255, 176, 66, 255), w, h)
    cloud(px['dusk'], 72, 10, [(2, 9), (0, 13)], (214, 180, 224, 220), (176, 140, 200, 220))
    # NIGHT: the original stars, a crescent moon and a few more stars
    for x, y in old_stars:
        px['night'][x, y] = (255, 247, 224, 255)
    for x in range(w):
        for y in range(h):
            if (x - 112) ** 2 + (y - 8) ** 2 <= 30 and (x - 115) ** 2 + (y - 7) ** 2 > 20:
                px['night'][x, y] = (255, 241, 184, 255)
    for x, y in [(60, 6), (82, 9), (98, 14), (120, 15), (40, 3), (70, 15)]:
        px['night'][x, y] = (255, 247, 224, 255)
    for k, v in layers.items():
        v.save(ENV / f'garden22-skyfx-{k}.png', optimize=True)


if __name__ == '__main__':
    for i, a in enumerate(ART):
        build(a, i == 0)
    sys.exit(0)
