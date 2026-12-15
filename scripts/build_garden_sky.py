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


# THE TIME-OF-DAY SKY, AS PIXELS. Six flat bands of four rows with a one-row checker dither between them, top to bottom; the phase colour from `garden-sky.ts` is the
# third band. Drawn into the artwork, not left to a smooth CSS gradient, so the sky is made of the same pixels as everything else on the scene.
BANDS = {
    'dawn': ['#b583b6', '#cc9fc4', '#e2bdd3', '#eab9c0', '#f1b7ab', '#f8b697'],
    'day': ['#6aa0ca', '#8dbbd8', '#adcee0', '#bfdbe8', '#cde5ef', '#d4eaf3'],
    'dusk': ['#6a4792', '#8a69ab', '#ab8ac4', '#c98fb5', '#e096aa', '#ec9aa4'],
    'night': ['#211a3a', '#302848', '#40375f', '#4a4070', '#54487b', '#5b4d86'],
}


def _rgb(h):
    return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)


def sky_bands(phase, w, h):
    im = Image.new('RGBA', (w, h), _rgb(BANDS[phase][-1]))
    px = im.load()
    cols = [_rgb(c) for c in BANDS[phase]]
    for y in range(30):
        k, r = divmod(y, 5)
        for x in range(w):
            if r < 4:
                px[x, y] = cols[k]
            else:
                px[x, y] = cols[k + 1] if k + 1 < len(cols) and (x + y) % 2 == 0 else cols[k]
    return im


def skyfx(stars) -> None:
    w, h = stars.size
    star_px = stars.load()
    old_stars = [(x, y) for y in range(h) for x in range(w) if star_px[x, y][3] and not (MOON[0] <= x <= MOON[2] and MOON[1] <= y <= MOON[3])]
    layers = {p: Image.new('RGBA', (w, h), (0, 0, 0, 0)) for p in ('dawn', 'day', 'dusk', 'night')}
    px = {k: v.load() for k, v in layers.items()}
    # DAY: a high sun with a pale ring, two clouds
    disc(px['day'], 111, 7, 6, (255, 243, 176, 120), w, h)
    disc(px['day'], 111, 7, 4, (255, 243, 176, 255), w, h)
    # the day's two decorative clouds live on their own layer, so a real weather report (sunny, windy...) can replace them
    clouds_day = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    cp = clouds_day.load()
    cloud(cp, 74, 10, [(3, 7), (0, 13), (-1, 15)], (255, 255, 255, 255), (221, 236, 245, 255))
    cloud(cp, 93, 5, [(2, 4), (0, 8)], (255, 255, 255, 255), (221, 236, 245, 255))
    clouds_day.save(ENV / 'garden22-skyfx-clouds-day.png', optimize=True)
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
        base = sky_bands(k, w, h)
        base.alpha_composite(v)
        base.save(ENV / f'garden22-skyfx-{k}.png', optimize=True)


# ---- WEATHER LAYERS -------------------------------------------------------------------------------------------------------------------------
# Small pixel clouds and rain drawn OVER the sky (behind the scenery art), one file per weather and phase, plus one rain-drop tile. Integer-only and
# deterministic: no libm, no random, the same bytes on every machine.
TINT = {
    #            partly cloud, its shade   overcast band, highlight   rain band, highlight
    'dawn':  {'cloud': ((255, 226, 232, 235), (240, 200, 220, 235)), 'over': ((150, 160, 184, 255), (180, 188, 208, 255)), 'rain': ((116, 124, 150, 255), (140, 148, 174, 255))},
    'day':   {'cloud': ((255, 255, 255, 240), (221, 236, 245, 240)), 'over': ((141, 158, 181, 255), (178, 194, 212, 255)), 'rain': ((100, 116, 142, 255), (126, 142, 168, 255))},
    'dusk':  {'cloud': ((214, 180, 224, 235), (176, 140, 200, 235)), 'over': ((128, 128, 162, 255), (156, 156, 188, 255)), 'rain': ((92, 92, 124, 255), (116, 116, 148, 255))},
    'night': {'cloud': ((112, 102, 152, 235), (84, 76, 122, 235)), 'over': ((66, 76, 106, 255), (88, 100, 132, 255)), 'rain': ((48, 56, 84, 255), (66, 74, 104, 255))},
}
DROP = (196, 224, 248, 255)
DROP_TAIL = (150, 186, 226, 255)
STRIP = 30  # rows of sky the weather bands may cover; the scenery art draws over everything below the ridge


PUFFS = [(8, 5, 16), (30, 11, 18), (55, 4, 20), (78, 12, 16), (100, 6, 18), (118, 13, 14), (16, 17, 16), (46, 19, 18), (72, 21, 16), (98, 18, 18), (120, 22, 12)]


def band(w, h, base, hi, ragged):
    """An opaque grey-blue cloud bank: flat colour (no gradient), a slightly deeper underside in whole-pixel steps, and lighter dome-topped puffs."""
    lo = tuple(max(0, int(c * 0.91)) for c in base[:3]) + (255,)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    px = im.load()
    for x in range(w):
        # the band's lower edge sits behind the ridge; a blocky scallop keeps it a cloud rather than a rectangle
        bottom = STRIP - 1 + ((x // 4) % 3 if ragged else 0)
        for y in range(0, bottom + 1):
            px[x, y] = lo if y >= STRIP - 6 else base
    # lighter puffs on a fixed lattice, each a three-row dome, so the band reads as stacked cloud and not as stripes
    for cx, cy, wd in PUFFS:
        for i, (dx, rw) in enumerate([(4, wd - 8), (2, wd - 4), (0, wd)]):
            for x in range(cx + dx, min(w, cx + dx + rw)):
                if cy + i < STRIP:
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
    # slanted two-tone streaks (wind-blown), spread over the whole width on a fixed lattice; each is 4 art pixels long, brighter at the head
    for x, y in [(6, 0), (17, 6), (28, 2), (39, 9), (50, 4), (61, 11), (72, 1), (83, 7), (94, 3), (105, 10), (116, 5), (124, 12), (33, 8), (88, 12)]:
        for k in range(4):
            tx, ty = x + 3 - k, (y + k) % 13
            tp[min(w - 1, tx), ty] = DROP if k < 2 else DROP_TAIL
    tile.save(ENV / 'garden22-wx-drops.png', optimize=True)
    extra_layers(w, h)


THUNDER = {'dawn': ((96, 100, 128, 255), (120, 124, 152, 255)), 'day': ((84, 98, 124, 255), (108, 122, 148, 255)), 'dusk': ((78, 76, 108, 255), (100, 98, 130, 255)), 'night': ((40, 46, 72, 255), (56, 64, 92, 255))}
SNOWBAND = {'dawn': ((140, 124, 160, 255), (162, 148, 182, 255)), 'day': ((136, 148, 174, 255), (160, 172, 198, 255)), 'dusk': ((126, 108, 154, 255), (148, 130, 176, 255)), 'night': ((86, 80, 116, 255), (106, 100, 136, 255))}
WINDCLOUD = {'dawn': ((255, 226, 232, 235), (240, 200, 220, 235)), 'day': ((255, 255, 255, 240), (221, 236, 245, 240)), 'dusk': ((214, 180, 224, 235), (176, 140, 200, 235)), 'night': ((112, 102, 152, 235), (84, 76, 122, 235))}


def extra_layers(w, h):
    # SUNNY: pixel rays round the day sun (the sun itself is already in the sky art)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    px = im.load()
    for dx, dy in [(0, -9), (0, 9), (-9, 0), (9, 0), (-7, -7), (7, -7), (-7, 7), (7, 7)]:
        for k in range(3):
            x, y = 111 + dx + (k * (1 if dx > 0 else -1 if dx < 0 else 0)), 7 + dy + (k * (1 if dy > 0 else -1 if dy < 0 else 0))
            if 0 <= x < w and 0 <= y < 30:
                px[x, y] = (255, 233, 150, 255)
    im.save(ENV / 'garden22-wx-clear-day.png', optimize=True)
    # THUNDERSTORM: the darkest band with a ragged underside, then rain, plus a separate bolt layer that flashes
    for phase, (base, hi) in THUNDER.items():
        band(w, h, base, hi, True).save(ENV / f'garden22-wx-thunder-{phase}.png', optimize=True)
    bolt = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    bp = bolt.load()
    pts = [(88, 14), (87, 15), (86, 16), (87, 16), (88, 16), (87, 17), (86, 18), (85, 19), (86, 19), (87, 19), (85, 20), (84, 21), (84, 22), (85, 22)]
    for x, y in pts:
        bp[x, y] = (255, 247, 190, 255)
    for x, y in [(89, 14), (88, 15), (87, 18), (86, 20)]:
        bp[x, y] = (255, 214, 90, 255)
    bolt.save(ENV / 'garden22-wx-bolt.png', optimize=True)
    # SNOW: a pale, muted band; flakes are a drifting tile
    for phase, (base, hi) in SNOWBAND.items():
        band(w, h, base, hi, False).save(ENV / f'garden22-wx-snow-{phase}.png', optimize=True)
    flakes = Image.new('RGBA', (w, 13), (0, 0, 0, 0))
    fp = flakes.load()
    for x, y in [(8, 2), (27, 9), (38, 4), (58, 11), (74, 1), (90, 7), (107, 3), (121, 10)]:
        fp[x, y] = (255, 255, 255, 255)
        if x % 2 == 0:
            for ax, ay in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if 0 <= x + ax < w and 0 <= y + ay < 13:
                    fp[x + ax, y + ay] = (226, 238, 250, 255)
    flakes.save(ENV / 'garden22-wx-flakes.png', optimize=True)
    # WINDY: long thin stretched clouds; the streaks are a wide tile that slides
    for phase, (c, sh) in WINDCLOUD.items():
        wc = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        wp = wc.load()
        small_cloud(wp, 60, 6, [(0, 26), (3, 20)], c, sh)
        small_cloud(wp, 92, 13, [(0, 30), (2, 22)], c, sh)
        wc.save(ENV / f'garden22-wx-windy-{phase}.png', optimize=True)
    streaks = Image.new('RGBA', (w, 26), (0, 0, 0, 0))
    sp = streaks.load()
    for x0, y, ln in [(6, 5, 18), (52, 11, 24), (88, 3, 20), (30, 17, 16), (100, 20, 22)]:
        for x in range(x0, min(w, x0 + ln)):
            sp[x, y] = (236, 244, 255, 255)
        sp[min(w - 1, x0 + ln), y - 1] = (236, 244, 255, 255)  # the curl at the leading end
        sp[min(w - 1, x0 + ln + 1), y - 2] = (236, 244, 255, 255)
    streaks.save(ENV / 'garden22-wx-streaks.png', optimize=True)


if __name__ == '__main__':
    weather_layers()
    for i, a in enumerate(ART):
        build(a, i == 0)
    sys.exit(0)
