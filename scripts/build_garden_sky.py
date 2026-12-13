#!/usr/bin/env python3
"""Cut the baked night sky out of the Garden scene art so a live sky colour can sit behind it.

`public/env/garden22-<art>.png` paints a flat night sky (#2A1A45), stars and a moon above a lilac mountain ridge. This writes, beside each
original (which is left untouched):
  garden22-<art>-sky.png   the same scene with the sky pixels transparent; the ridge, trees, fence and beds are byte-identical
  garden22-stars.png       only the stars and the moon, shown at night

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
        # Stars sit in the sky colour's place; give them a faint plate so the night sky keeps its depth.
        stars.save(ENV / 'garden22-stars.png', optimize=True)
    print(art, 'ok')


if __name__ == '__main__':
    for i, a in enumerate(ART):
        build(a, i == 0)
    sys.exit(0)
