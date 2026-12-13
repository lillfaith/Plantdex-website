#!/usr/bin/env python3
"""Georgia Habitat Trail map: one original 192x144 pixel scene in the Garden's own palette.

Deterministic (seeded), integer-only, no clock. Colours are taken from public/env/garden22-empty.png so the map reads as the
same place as the Garden. The artwork carries NO labels, rings or checkmarks; the page draws those from quest state.
Writes public/quests/georgia-trail-map.png and src/lib/trail-map-art.ts (landmark boxes the UI positions markers from).

    python3 scripts/sprite_sources/trail_map.py            # write
    python3 scripts/sprite_sources/trail_map.py --check    # fail if the committed files are stale
    python3 scripts/sprite_sources/trail_map.py --preview  # write a 5x preview to /tmp/trail-map-5x.png
"""
import math, random, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
W, H = 192, 144
C = {
    'O': '#1f3324', 'D': '#2f4a2a', 'G0': '#4a6a2e', 'G1': '#718935', 'G2': '#a0ba48', 'G3': '#cce164',
    'P0': '#8a5a3c', 'P1': '#b88454', 'P2': '#d8b078', 'S': '#2a1a45', 'cream': '#fff7e0', 'pink': '#d9709a', 'pink2': '#f0a8b4',
    'vio': '#a58bc8', 'vio0': '#7a5a96', 'gold': '#e6c67b', 'gold2': '#cd8027', 'wood': '#8a5a3c', 'wood2': '#b88454', 'wood0': '#5e3a3a',
    'w0': '#3f6b78', 'w1': '#5f8da0', 'w2': '#9cc3c8', 'lamp': '#faeabf',
}
RGB = {k: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) for k, v in C.items()}
rng = random.Random(144)
grid = {}


def put(x, y, k):
    if 0 <= x < W and 0 <= y < H:
        grid[(x, y)] = k


def get(x, y):
    return grid.get((x, y))


def disc(cx, cy, r):
    return {(x, y) for y in range(int(cy - r) - 1, int(cy + r) + 2) for x in range(int(cx - r) - 1, int(cx + r) + 2)
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5}


def ell(cx, cy, rx, ry):
    return {(x, y) for y in range(int(cy - ry) - 1, int(cy + ry) + 2) for x in range(int(cx - rx) - 1, int(cx + rx) + 2)
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0}


def outline(cells, k='O', diag=False):
    out = set()
    for (x, y) in cells:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in cells:
                out.add(n)
    for p in out:
        put(*p, k)
    return out


def shadow(cells, dx=2, dy=2):
    """Stepped plum drop shadow, like the Garden's."""
    for (x, y) in cells:
        put(x + dx, y + dy, 'S') if get(x + dx, y + dy) in (None, 'G0', 'G1', 'G2', 'G3', 'P0', 'P1', 'P2') else None


# ---------------------------------------------------------------- ground
def ground():
    for y in range(H):
        for x in range(W):
            r = rng.random()
            put(x, y, 'G2' if r < 0.05 else 'G0' if r < 0.12 else 'G1')
    for _ in range(70):  # little blade tufts
        x, y = rng.randrange(2, W - 3), rng.randrange(2, H - 3)
        put(x, y, 'G0'); put(x + 1, y, 'G0'); put(x, y - 1, 'G2')
    for _ in range(26):  # tiny flowers in the grass
        x, y = rng.randrange(2, W - 3), rng.randrange(2, H - 3)
        put(x, y, rng.choice(('cream', 'pink2', 'cream', 'gold')))


# ---------------------------------------------------------------- path
PATH = [(96, 143), (96, 130), (91, 119), (81, 111), (76, 101), (82, 91), (96, 85), (107, 79), (105, 68), (95, 60), (85, 53),
        (80, 43), (82, 31), (90, 21), (97, 10), (97, -2)]
SPURS = [[(80, 44), (66, 48), (52, 50)], [(88, 24), (106, 26), (124, 32), (136, 34)], [(107, 79), (124, 82), (142, 84), (160, 82)]]


def path_cells(points, r):
    cells = set()
    for (a, b) in zip(points, points[1:]):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) * 2 + 1
        for i in range(n + 1):
            t = i / n
            cells |= disc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r)
    return cells


def draw_path():
    cells = path_cells(PATH, 4.2)
    for sp in SPURS:
        cells |= path_cells(sp, 3.4)
    cells = {(x, y) for (x, y) in cells if 0 <= x < W and 0 <= y < H}
    for (x, y) in cells:
        k = 'P1'
        if (x, y - 1) not in cells or (x - 1, y) not in cells:
            k = 'P2'
        if (x, y + 1) not in cells or (x + 1, y) not in cells:
            k = 'P0'
        elif (x * 7 + y * 13) % 11 == 0:
            k = 'P0'
        elif (x * 5 + y * 3) % 9 == 0:
            k = 'P2'
        put(x, y, k)
    return cells


# ---------------------------------------------------------------- shared pieces
def canopy(cx, cy, w, h):
    """A broad Garden-style leaf canopy: overlapping lit clusters, dark underside, one outline."""
    clusters = []
    cols = 4
    for i in range(cols):
        for j in range(2 if h > 22 else 1):
            ox = (i - (cols - 1) / 2) * (w / cols) * 0.95 + (3 if j else 0) * (1 if i % 2 else -1)
            oy = (j - 0.2) * h * 0.38 + (2 if i % 2 else 0) - h * 0.1
            clusters.append((cx + ox, cy + oy, w / cols * 0.74 + (1.5 if j == 0 else 0)))
    union = set()
    for (x, y, r) in clusters:
        union |= disc(x, y, r)
    shadow(union, 3, 3)
    for (x, y, r) in sorted(clusters, key=lambda c: c[1]):
        for p in disc(x, y, r):
            put(*p, 'G0')
        for p in disc(x - 0.8, y - 1.0, r * 0.82):
            put(*p, 'G1')
        for p in disc(x - 1.6, y - 2.0, r * 0.52):
            put(*p, 'G2')
        for p in disc(x - 2.2, y - 2.6, r * 0.24):
            put(*p, 'G3')
        for p in disc(x, y, r) - disc(x - 0.7, y - 0.7, r * 0.93):
            put(*p, 'D')
    outline(union, 'O')
    return union


def trunk(cx, top, bottom, w=7):
    cells = {(x, y) for y in range(top, bottom) for x in range(cx - w // 2 - (1 if y > bottom - 5 else 0), cx + w // 2 + 1 + (1 if y > bottom - 5 else 0))}
    shadow(cells | ell(cx + 2, bottom, w + 3, 2), 2, 1)
    for (x, y) in cells:
        k = 'wood'
        if x <= cx - w // 2: k = 'wood2'
        if x >= cx + w // 2: k = 'wood0'
        if (x + y * 3) % 7 == 0 and k == 'wood': k = 'wood0'
        put(x, y, k)
    outline(cells, 'O')


def flower(x, y, petal, mid='gold', stem=True):
    if stem:
        put(x, y + 2, 'D'); put(x, y + 3, 'G0'); put(x - 1, y + 3, 'D'); put(x + 1, y + 2, 'G2')
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            put(x + dx, y + dy, petal)
    put(x, y, mid)
    put(x - 1, y - 1, 'cream' if petal != 'cream' else 'pink2')


def tuft(x, y):
    put(x, y, 'D'); put(x + 1, y, 'G0'); put(x - 1, y, 'G0'); put(x, y - 1, 'G2'); put(x + 1, y - 1, 'G1'); put(x - 1, y - 2, 'G2')


def bush(cx, cy, r, tone=1):
    cells = disc(cx, cy, r) | disc(cx - r * 0.7, cy + 1, r * 0.7) | disc(cx + r * 0.7, cy + 1, r * 0.7)
    shadow(cells, 2, 2)
    for p in cells: put(*p, 'G0')
    for p in disc(cx - 1, cy - 1, r * 0.78): put(*p, 'G1')
    for p in disc(cx - 1.8, cy - 2, r * 0.45): put(*p, 'G2')
    put(int(cx - 2.5), int(cy - 3), 'G3')
    outline(cells, 'O')


# ---------------------------------------------------------------- landmarks
LAND = {}
# Where each circle thumbnail is centred: the landmark's own centre of interest, not the centre of its box.
CROP = {'woodland': (30, 30), 'meadow': (154, 26), 'wetland': (30, 86), 'wayside': (148, 70), 'garden': (92, 128)}


def woodland():
    cx = 30
    trunk(cx, 31, 50, 7)
    # roots
    for dx in (-5, 5): put(cx + dx, 49, 'wood0'); put(cx + dx, 50, 'O')
    union = canopy(cx, 22, 38, 28)
    for p in sorted(ell(cx - 14, 52, 9, 3)): pass
    # violets and tufts at the base
    for (x, y) in ((12, 55), (19, 58), (40, 57), (47, 54), (24, 59), (35, 59)):
        tuft(x, y)
    for (x, y) in ((15, 52), (22, 55), (36, 54), (43, 51), (28, 57), (31, 52)):
        for dx in range(3):
            for dy in range(2):
                put(x + dx, y + dy, 'vio' if (dx + dy) % 2 == 0 else 'vio0')
        put(x + 1, y, 'cream'); put(x + 1, y + 2, 'D'); put(x, y + 2, 'G2'); put(x + 2, y + 2, 'G0')
    LAND['woodland'] = (6, 3, 50, 58)


def meadow():
    zone = (120, 4, 188, 56)
    patch = ell(154, 30, 33, 22)
    for (x, y) in sorted(patch):
        if get(x, y) in ('G0', 'G1', 'G2'):
            put(x, y, 'G2' if (x * 3 + y * 5) % 5 else 'G1')
    for (x, y) in sorted(patch):
        if (x * 7 + y * 11) % 23 == 0: put(x, y, 'G3')
    for (x, y) in ((127, 22), (136, 16), (148, 12), (160, 15), (172, 12), (182, 22), (130, 38), (142, 34), (155, 30), (166, 36), (178, 32),
                   (138, 46), (151, 44), (163, 48), (176, 44), (184, 38), (146, 22), (170, 24), (156, 22)):
        for dy in range(3): put(x, y + dy, 'G0' if dy else 'D'); put(x + 1, y + dy + 1, 'G1')
        put(x - 1, y + 1, 'G2')
    pal = ('pink', 'cream', 'gold', 'vio', 'pink2', 'cream', 'pink')
    spots = ((130, 28), (140, 21), (152, 17), (164, 22), (176, 17), (183, 28), (135, 42), (146, 38), (158, 34), (170, 41), (180, 37),
             (147, 28), (163, 30), (125, 17), (155, 47), (172, 49))
    for i, (x, y) in enumerate(spots):
        c = pal[i % len(pal)]
        flower(x, y, c, 'gold' if c != 'gold' else 'cream')
    bush(185, 7, 5); bush(170, 5, 4)
    LAND['meadow'] = zone


def wetland():
    cx, cy = 29, 88
    outer = ell(cx, cy, 24, 14)
    shadow(outer, 2, 2)
    for p in outer: put(*p, 'G0')
    inner = ell(cx - 0.5, cy - 0.5, 21, 11.5)
    for p in inner: put(*p, 'w0')
    for p in ell(cx - 1.5, cy - 1.5, 18, 9): put(*p, 'w1')
    for (x, y) in ((cx - 10, cy - 5), (cx - 9, cy - 5), (cx - 8, cy - 5), (cx + 4, cy + 3), (cx + 5, cy + 3), (cx - 2, cy - 7), (cx - 1, cy - 7)): put(x, y, 'w2')
    outline(outer, 'O')
    # shore rim in lit sage on the top-left, mud on the bottom
    for (x, y) in sorted(outer - inner):
        put(x, y, 'G2' if (x < cx and y < cy) else 'P0' if y > cy else 'G0')
    # lily pads
    for (x, y) in ((24, 92), (36, 85), (19, 86)):
        for p in ell(x, y, 3, 1.6): put(*p, 'G1')
        put(x - 1, y - 1, 'G2'); put(x + 1, y, 'D')
    put(36, 84, 'pink2'); put(37, 84, 'cream')
    # cattails: a stem from the shore up, a brown head on top, a blade beside
    for (x, base, h) in ((9, 92, 22), (14, 88, 26), (47, 90, 21), (52, 94, 17)):
        for i in range(h):
            put(x, base - i, 'G0' if i % 4 else 'D')
        for i in range(5):
            put(x - 0, base - h - i, 'wood0'); put(x + 1, base - h - i, 'wood')
        put(x, base - h - 5, 'O'); put(x + 1, base - h - 5, 'O')
        for i in range(8): put(x - 1 - (i // 4), base - i, 'G2'); put(x + 2 + (i // 4), base - i - 2, 'G1')
    for (x, y) in ((6, 102), (14, 105), (44, 100), (52, 96), (30, 106)):
        tuft(x, y)
    LAND['wetland'] = (4, 70, 58, 108)


def wayside():
    # fence along the spur, north side
    y0 = 60
    posts = [124, 138, 152, 166, 180]
    for y in (y0 + 3, y0 + 8):
        for x in range(122, 188):
            put(x, y, 'wood2' if y == y0 + 3 else 'wood')
        for x in range(122, 188):
            put(x, y + 1, 'wood0')
    for px in posts:
        cells = {(x, y) for x in range(px, px + 3) for y in range(y0 - 2, y0 + 14)}
        shadow(cells, 2, 1)
        for (x, y) in cells:
            put(x, y, 'wood2' if x == px else 'wood0' if x == px + 2 else 'wood')
        put(px, y0 - 3, 'wood2'); put(px + 1, y0 - 3, 'wood'); put(px + 2, y0 - 3, 'wood0')
        outline(cells | {(px, y0 - 3), (px + 1, y0 - 3), (px + 2, y0 - 3)}, 'O')
    # lantern post beside the path, like the Garden's
    lx, ly = 152, 76
    cells = {(x, y) for x in range(lx, lx + 3) for y in range(ly + 4, ly + 20)}
    for (x, y) in cells: put(x, y, 'S' if x != lx else 'vio0')
    outline(cells, 'O')
    box = {(x, y) for x in range(lx - 2, lx + 5) for y in range(ly - 4, ly + 4)}
    for (x, y) in box: put(x, y, 'lamp')
    for x in range(lx - 2, lx + 5): put(x, ly - 4, 'gold2'); put(x, ly + 3, 'gold2')
    put(lx + 1, ly - 5, 'S')
    outline(box | {(lx + 1, ly - 5)}, 'O')
    glow = ell(lx + 1, ly + 22, 11, 3)
    for p in glow:
        if get(*p) in ('G0', 'G1', 'G2'): put(*p, 'G3' if (p[0] + p[1]) % 2 == 0 else 'G2')
    for (x, y) in ((126, 94), (134, 100), (172, 96), (184, 92), (164, 102), (178, 104)): tuft(x, y)
    bush(184, 104, 5)
    LAND['wayside'] = (120, 54, 188, 104)


def garden():
    # tiny raised flower bed
    bed = {(x, y) for x in range(72, 87) for y in range(124, 135)}
    shadow(bed, 2, 2)
    for (x, y) in bed:
        put(x, y, 'P0' if y > 129 else 'wood0')
        if y in (125, 126): put(x, y, 'G1')
    for x in range(72, 87): put(x, 134, 'wood0'); put(x, 133, 'wood')
    outline(bed, 'O')
    for (x, y, c) in ((74, 126, 'pink'), (78, 124, 'cream'), (82, 126, 'pink2'), (85, 124, 'pink')):
        flower(x, y, c, 'gold', stem=False)
        put(x, y + 1, 'D'); put(x, y + 2, 'G0'); put(x - 1, y + 2, 'G2')
    for x in range(73, 86, 2): put(x, 130, 'G2'); put(x + 1, 130, 'G1')
    # gate: two posts, pickets and a little cap, straddling the path's foot
    for px in (87, 105):
        cells = {(x, y) for x in range(px, px + 4) for y in range(122, 143)}
        shadow(cells, 2, 1)
        for (x, y) in cells: put(x, y, 'wood2' if x == px else 'wood0' if x == px + 3 else 'wood')
        cap = {(x, y) for x in range(px - 1, px + 5) for y in (120, 121)}
        for (x, y) in cap: put(x, y, 'wood2' if y == 120 else 'wood0')
        outline(cells | cap, 'O')
    for x0 in range(91, 105, 3):
        for y in range(129, 143):
            put(x0, y, 'wood2'); put(x0 + 1, y, 'wood')
        put(x0, 128, 'wood2'); put(x0 + 1, 128, 'wood')
    for y in (132, 138):
        for x in range(91, 105): put(x, y, 'wood0')
    # small bush on the other side and tufts
    bush(120, 132, 5)
    for (x, y) in ((64, 136), (68, 141), (126, 140), (134, 136), (58, 130), (140, 130), (114, 141)): tuft(x, y)
    for (x, y, c) in ((62, 139, 'cream'), (130, 138, 'pink2'), (138, 141, 'cream')): put(x, y, c)
    LAND['garden'] = (68, 116, 126, 144)


def edges():
    for (x, y, r) in ((4, 4, 6), (66, 4, 5), (112, 3, 5), (4, 140, 6), (188, 140, 6), (5, 118, 5), (186, 124, 5), (60, 66, 4)):
        bush(x, y, r)
    for (x, y) in ((58, 20), (68, 26), (60, 36), (110, 46), (114, 56), (66, 120), (52, 130), (150, 120), (162, 128)): tuft(x, y)


def build():
    grid.clear(); rng.seed(144)
    ground()
    path = draw_path()
    edges()
    wetland(); woodland(); meadow(); wayside(); garden()
    # re-stamp the path foot over the gate region so the gate straddles it
    img = Image.new('RGB', (W, H), RGB['G1'])
    for (x, y), k in grid.items():
        img.putpixel((x, y), RGB[k])
    return img


def ts():
    rows = ',\n'.join(f"  {h}: {{ x: {b[0]}, y: {b[1]}, w: {b[2] - b[0]}, h: {b[3] - b[1]}, cx: {CROP[h][0]}, cy: {CROP[h][1]} }}" for h, b in LAND.items())
    return ("// GENERATED by scripts/sprite_sources/trail_map.py. Do not edit.\n"
            f"export const TRAIL_MAP = {{ width: {W}, height: {H}, src: '/quests/georgia-trail-map.png' }} as const;\n"
            "/** Landmark boxes in native map pixels. The page positions its markers and circle crops from these. */\n"
            f"export const TRAIL_LANDMARKS = {{\n{rows},\n}} as const;\n")


if __name__ == '__main__':
    img = build()
    png = ROOT / 'public/quests/georgia-trail-map.png'
    tsf = ROOT / 'src/lib/trail-map-art.ts'
    if '--preview' in sys.argv:
        img.resize((W * 5, H * 5), Image.NEAREST).save('/tmp/trail-map-5x.png'); print('preview')
    elif '--check' in sys.argv:
        import io
        b = io.BytesIO(); img.save(b, 'PNG', optimize=True)
        ok = png.exists() and Image.open(png).convert('RGB').tobytes() == img.tobytes() and tsf.read_text() == ts()
        sys.exit(0 if ok else 1)
    else:
        png.parent.mkdir(parents=True, exist_ok=True); img.save(png, optimize=True); tsf.write_text(ts()); print('wrote', png)
