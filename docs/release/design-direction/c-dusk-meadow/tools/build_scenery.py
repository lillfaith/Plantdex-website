#!/usr/bin/env python3
"""Direction C mockup scenery: generates layered pixel-art PNGs (130 art-px wide, shown at 3x).
New assets for the exploration only. Deterministic (seeded). Run: python3 build_scenery.py"""
import random, os
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'scene')
os.makedirs(OUT, exist_ok=True)
W = 130
def hx(s): s = s.lstrip('#'); return tuple(int(s[i:i+2], 16) for i in (0, 2, 4)) + (255,)
def save(im, n): im.save(os.path.join(OUT, n))

# ---- sky: banded dusk, dithered seams, stars, low sun
bands = ['#170d2b', '#211a4a', '#3d0a63', '#56108a', '#7016b4', '#a8449f', '#d4609a', '#f08c8c', '#ffc27a', '#f2c75c']
BH = 16
sky = Image.new('RGBA', (W, BH * len(bands)))
px = sky.load()
for i, c in enumerate(bands):
    for y in range(BH):
        for x in range(W):
            col = hx(c)
            if i + 1 < len(bands) and y >= BH - 2:           # 2-row ordered dither into the next band
                if (x + y) % 2 == (1 if y == BH - 1 else 0): col = hx(bands[i + 1])
            px[x, i * BH + y] = col
r = random.Random(7)
for _ in range(46):
    x, y = r.randrange(W), r.randrange(0, 88)
    px[x, y] = hx(r.choice(['#f6ebfd', '#ffe27a', '#dd9ef6', '#f6ebfd']))
    if r.random() < .25:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= x + dx < W: px[x + dx, y + dy] = hx('#7a5aa8')
# sun: half disc sitting on the horizon (y ~ 150)
cx, cy, rad = 92, 150, 13
for y in range(cy - rad, cy + 1):
    for x in range(cx - rad, cx + rad + 1):
        d = (x - cx) ** 2 + (y - cy) ** 2
        if d <= rad * rad: px[x, y] = hx('#ffe5a0' if d > (rad - 3) ** 2 else '#fff0b3')
save(sky, 'sky.png')

def hill(h, base, rim, seed, amp, per, flowers=None, tufts=False, fade=None):
    im = Image.new('RGBA', (W, h)); p = im.load(); r = random.Random(seed)
    import math
    ph = r.random() * 6
    top = [int(amp + amp * math.sin(x / per + ph) * .8 + amp * .4 * math.sin(x / (per * .37) + ph * 2)) for x in range(W)]
    for x in range(W):
        for y in range(top[x], h):
            t = (y - top[x]) / max(1, h - top[x])
            c = hx(base)
            if fade: c = hx(fade[0] if t < .5 else fade[1] if t < .8 else fade[2])
            p[x, y] = c
        p[x, top[x]] = hx(rim)
        if tufts and r.random() < .35 and top[x] > 1:
            p[x, top[x] - 1] = hx(rim)
            if r.random() < .4 and top[x] > 2: p[x, top[x] - 2] = hx(rim)
    if flowers:
        for _ in range(flowers):
            x = r.randrange(2, W - 2); y = r.randrange(min(top) + 6, h - 3)
            if y < top[x] + 3: continue
            k = r.choice(['y', 'y', 'w', 'p', 'l'])
            col = {'y': '#ffd54a', 'w': '#fff6f8', 'p': '#f280b4', 'l': '#b48be8'}[k]
            p[x, y] = hx(col)
            if k == 'y': p[x + 1, y] = hx('#ffe27a'); p[x, y + 1] = hx('#c9921a')
            if k == 'w': p[x, y - 1] = hx(col); p[x, y + 1] = hx(col); p[x - 1, y] = hx(col); p[x + 1, y] = hx(col); p[x, y] = hx('#ffd54a')
    return im
save(hill(46, '#3b1f6e', '#7a4fb8', 3, 8, 11), 'hills-far.png')
save(hill(44, '#2c4f63', '#58909a', 5, 7, 8, tufts=True), 'hills-mid.png')
save(hill(80, '#3f9a55', '#7fdc86', 11, 6, 9, flowers=60, tufts=True, fade=('#3f9a55', '#2f7a45', '#1d4a2d')), 'meadow.png')
save(hill(80, '#3f9a55', '#7fdc86', 21, 4, 12, flowers=40, tufts=True, fade=('#3f9a55', '#2f7a45', '#1d4a2d')), 'meadow-flat.png')

# foreground blades (dark silhouettes, transparent top)
fg = Image.new('RGBA', (W, 26)); p = fg.load(); r = random.Random(9)
for x in range(W): p[x, 25] = hx('#0f2e1c'); p[x, 24] = hx('#123a24')
for _ in range(34):
    x = r.randrange(W); hgt = r.randrange(5, 16); lean = r.choice([-1, 0, 0, 1])
    for k in range(hgt):
        xx = x + (lean if k > hgt // 2 else 0)
        if 0 <= xx < W: p[xx, 24 - k] = hx('#123a24' if k % 3 else '#1d4a2d')
for x0 in (14, 63, 111):                                    # lavender bells
    for k in range(10): p[x0, 24 - k] = hx('#123a24')
    for dy, dx in ((0, 0), (1, 0), (1, 1), (2, 0), (2, -1)): p[x0 + dx, 24 - 10 - dy] = hx('#8d6cc4')
save(fg, 'foreground.png')

# plot: soil mound + stake with a blank tag; and a lit variant
def plot(empty_tag=True):
    im = Image.new('RGBA', (34, 20)); p = im.load()
    for y in range(8, 18):
        half = 15 - max(0, (14 - y)) * 1
        for x in range(17 - half, 17 + half):
            p[x, y] = hx('#8a5a3c' if y < 11 else '#6e4528' if y < 15 else '#553419')
    for x in range(4, 30): p[x, 8] = hx('#a77550')
    for x in range(8, 26, 3): p[x, 10] = hx('#553419')
    for x in range(2, 32, 2): p[x, 18] = hx('#2f7a45')
    for y in range(1, 8): p[28, y] = hx('#c9a36b')
    for x in range(26, 31): p[x, 1] = hx('#fff6f8'); p[x, 2] = hx('#ddd0ef')
    return im
save(plot(), 'plot.png')

# nav glyphs and stones
G = {
 'home': ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '..#######..', '..###.###..', '..###.###..', '..###.###..', '..###.###..', '...........'],
 'scan': ['...#####...', '..#######..', '.##.....##.', '##..###..##', '#..##.##..#', '#..#...#..#', '#..##.##..#', '##..###..##', '.##.....##.', '..#######..', '...#####...'],
 'cards': ['..#######..', '.#.....#.#.', '.#.###.#.#.', '.#.#.#.#.#.', '.#.###.#.#.', '.#.....#.#.', '.#######..#', '..#######..', '...........', '...........', '...........'],
 'garden': ['....#.#....', '...###.#...', '..####.##..', '...###.#...', '....#.#....', '....#.#....', '....###....', '....#.#....', '...#####...', '..#######..', '...........'],
 'me': ['...#####...', '..#######..', '..#######..', '..#######..', '...#####...', '....###....', '..#######..', '.#########.', '.#########.', '...........', '...........'],
}
def stone(name, on):
    im = Image.new('RGBA', (30, 22)); p = im.load()
    body, hi, lo = (('#f2c75c', '#ffe5a0', '#b8892a') if on else ('#5a4a82', '#7d6aa8', '#3b2f5c'))
    for y in range(3, 20):
        ins = 3 if y < 6 else 2 if y < 9 else 1 if y > 17 else 0
        for x in range(1 + ins, 29 - ins):
            p[x, y] = hx(body)
    for x in range(5, 25): p[x, 3] = hx(hi)
    for x in range(3, 27): p[x, 19] = hx(lo)
    for y in range(8, 19): p[1, y] = hx(hi) if on else hx(body); p[28, y] = hx(lo)
    g = G[name]; ink = hx('#2a1450' if on else '#ddd0ef')
    for gy, row in enumerate(g):
        for gx, ch in enumerate(row):
            if ch == '#': p[9 + gx, 5 + gy - 1 + 1 if False else 4 + gy] = ink if 4 + gy < 20 else ink
    return im
for n in G:
    if n != 'scan':
        save(stone(n, False), f'nav-{n}.png'); save(stone(n, True), f'nav-{n}-on.png')
def lantern(on):
    im = Image.new('RGBA', (30, 40)); p = im.load()
    for y in range(26, 40):
        for x in range(13, 17): p[x, y] = hx('#8a5a3c' if x < 15 else '#6e4528')
    for x in range(8, 22): p[x, 3] = hx('#3b2f5c'); p[x, 4] = hx('#3b2f5c')
    for x in range(10, 20): p[x, 2] = hx('#3b2f5c')
    for y in range(5, 25):
        for x in range(7, 23):
            edge = x in (7, 22) or y in (5, 24)
            p[x, y] = hx('#3b2f5c') if edge else hx('#f2c75c' if on else '#ffe5a0')
    for y in range(7, 23):
        for x in range(9, 21):
            if (x - 15) ** 2 + (y - 15) ** 2 <= 36: p[x, y] = hx('#fff0b3')
    ink = hx('#2a1450')
    for gy, row in enumerate(G['scan']):
        for gx, ch in enumerate(row):
            if ch == '#': p[10 + gx - 0, 9 + gy] = ink if 0 <= 10 + gx < 30 else ink
    return im
save(lantern(False), 'nav-scan.png'); save(lantern(True), 'nav-scan-on.png')
print('scenery ok')
