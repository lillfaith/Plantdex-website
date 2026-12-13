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


# ---- WEATHER LAYERS -------------------------------------------------------------------------------------------------------------------------
# Small pixel clouds and rain drawn OVER the sky (behind the scenery art), one file per weather and phase, plus one rain-drop tile. Integer-only and
# deterministic: no libm, no random, the same bytes on every machine.
TINT = {
    #            partly cloud, its shade   overcast band, highlight   rain band, highlight
    'dawn':  {'cloud': ((255, 226, 232, 235), (240, 200, 220, 235)), 'over': ((112, 100, 130, 255), (134, 122, 152, 255)), 'rain': ((82, 70, 102, 255), (100, 88, 120, 255))},
    'day':   {'cloud': ((255, 255, 255, 240), (221, 236, 245, 240)), 'over': ((98, 107, 135, 255), (122, 131, 158, 255)), 'rain': ((70, 77, 102, 255), (88, 96, 122, 255))},
    'dusk':  {'cloud': ((214, 180, 224, 235), (176, 140, 200, 235)), 'over': ((104, 88, 128, 255), (126, 110, 150, 255)), 'rain': ((68, 54, 94, 255), (86, 72, 112, 255))},
    'night': {'cloud': ((112, 102, 152, 235), (84, 76, 122, 235)), 'over': ((60, 54, 86, 255), (78, 70, 106, 255)), 'rain': ((42, 36, 66, 255), (58, 50, 84, 255))},
}
DROP = (176, 208, 240, 255)
STRIP = 30  # rows of sky the weather bands may cover; the scenery art draws over everything below the ridge


PUFFS = [(8, 5, 16), (30, 11, 18), (55, 4, 20), (78, 12, 16), (100, 6, 18), (118, 13, 14), (16, 17, 16), (46, 19, 18), (72, 21, 16), (98, 18, 18), (120, 22, 12)]


def band(w, h, base, hi, ragged):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    px = im.load()
    for x in range(w):
        # the band's lower edge sits behind the ridge; a blocky scallop keeps it a cloud rather than a rectangle
        bottom = STRIP - 1 + ((x // 4) % 3 if ragged else 0)
        for y in range(0, bottom + 1):
            px[x, y] = base
    # lighter puffs on a fixed lattice, each a two-row dome, so the band reads as stacked cloud and not as stripes
    for cx, cy, wd in PUFFS:
        for i, (dx, rw) in enumerate([(3, wd - 6), (0, wd)]):
            for x in range(cx + dx, min(w, cx + dx + rw)):
                px[x, cy + i] = hi
    return im


def small_cloud(px, x0, y0, rows, col, shade):
    for i, (dx, wd) in enumerate(rows):
        for x in range(x0 + dx, x0 + dx + wd):
            px[x, y0 + i] = shade if i == len(rows) - 1 else col


def weather_layers() -> None:
    w, h = 130, 206
    for phase, t in TINT.items():
        # PARTLY CLOUDY: one or two small clouds on the right
        im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        px = im.load()
        small_cloud(px, 86, 10, [(3, 6), (0, 12), (-1, 14)], t['cloud'][0], t['cloud'][1])
        small_cloud(px, 108, 4, [(2, 4), (0, 8)], t['cloud'][0], t['cloud'][1])
        im.save(ENV / f'garden22-wx-partly-{phase}.png', optimize=True)
        # OVERCAST: a muted band over the whole sky strip, hiding the sun, moon and stars
        band(w, h, t['over'][0], t['over'][1], False).save(ENV / f'garden22-wx-overcast-{phase}.png', optimize=True)
        # RAIN: a darker band with a ragged underside
        band(w, h, t['rain'][0], t['rain'][1], True).save(ENV / f'garden22-wx-rain-{phase}.png', optimize=True)
    # the rain-drop tile: 13 rows, repeated down the strip and stepped down one tile to loop; a few sparse drops, never a curtain
    tile = Image.new('RGBA', (w, 13), (0, 0, 0, 0))
    tp = tile.load()
    for x, y in [(12, 1), (41, 7), (66, 3), (93, 9), (118, 5)]:
        for dy in range(3):
            tp[x, y + dy] = DROP
    tile.save(ENV / 'garden22-wx-drops.png', optimize=True)


if __name__ == '__main__':
    weather_layers()
    for i, a in enumerate(ART):
        build(a, i == 0)
    sys.exit(0)
