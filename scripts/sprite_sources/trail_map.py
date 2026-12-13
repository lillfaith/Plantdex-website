#!/usr/bin/env python3
"""Georgia Habitat Trail map: one original 192x144 pixel scene, five connected habitat scenes around one winding path.

Deterministic (seeded), integer-only, no clock. Colours come from public/env/garden22-empty.png (outlines, stepped plum shadows,
pink and cream accents, tan path) with the surrounding grass shifted toward deep moss and sage so the pond, the flower patches and the
path stand out. The artwork carries NO labels, rings or checkmarks; the page draws those from quest state.

Writes:
  public/quests/georgia-trail-map.png              the base artwork
  public/quests/georgia-trail-life-<name>.png      transparent idle-animation overlays, each the size of the map so they align by construction
  public/quests/georgia-trail-outline-<habitat>.png  a transparent 1px gold outline following that scene's silhouette (separate layer)
  src/lib/trail-map-art.ts                         landmark hit boxes, circle crop centres, label anchors

    python3 scripts/sprite_sources/trail_map.py            # write
    python3 scripts/sprite_sources/trail_map.py --check    # fail if the committed files are stale
    python3 scripts/sprite_sources/trail_map.py --preview  # write a 5x preview to /tmp/trail-map-5x.png
"""
import random, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
W, H = 192, 144
HABITATS = ('woodland', 'meadow', 'wetland', 'wayside', 'garden')
C = {
    'O': '#1f3324', 'D': '#2f4a2a', 'M0': '#2c4527', 'M1': '#3a5a2d', 'M2': '#4a6a2e', 'G1': '#718935', 'G2': '#a0ba48', 'G3': '#cce164',
    'sage': '#5d7d3c', 'sage2': '#8fae5a',
    'P0': '#6e4c58', 'P1': '#a07e78', 'P2': '#c4a38e', 'R0': '#2b2140', 'R1': '#43385a', 'R2': '#5d4f76', 'line': '#c9b8a0', 'S': '#2a1a45', 'cream': '#fff7e0', 'pink': '#d9709a', 'pink2': '#f0a8b4',
    'vio': '#a58bc8', 'vio0': '#7a5a96', 'gold': '#e6c67b', 'gold2': '#cd8027', 'wood': '#8a5a3c', 'wood2': '#b88454', 'wood0': '#5e3a3a',
    'w00': '#2c4a5a', 'w0': '#3f6b78', 'w1': '#5f8da0', 'w2': '#9cc3c8', 'shore': '#a9c765', 'lamp': '#faeabf',
    'yel': '#f2c63a', 'brn': '#3a2018', 'org': '#e8832a', 'lemon': '#b6e048', 'rock': '#7a5a96', 'rock2': '#a58bc8', 'rock0': '#4a305c',
}
RGB = {k: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) for k, v in C.items()}
rng = random.Random(7)
grid = {}
REC = None  # when a set, every put() is recorded: that is how each scene's silhouette is measured rather than assumed


def put(x, y, k):
    if 0 <= x < W and 0 <= y < H:
        grid[(x, y)] = k
        if REC is not None:
            REC.add((x, y))


def get(x, y):
    return grid.get((x, y))


def disc(cx, cy, r):
    return {(x, y) for y in range(int(cy - r) - 1, int(cy + r) + 2) for x in range(int(cx - r) - 1, int(cx + r) + 2)
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5}


def ell(cx, cy, rx, ry):
    return {(x, y) for y in range(int(cy - ry) - 1, int(cy + ry) + 2) for x in range(int(cx - rx) - 1, int(cx + rx) + 2)
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0}


def dilate(cells, n=1):
    out = set(cells)
    for _ in range(n):
        out |= {(x + dx, y + dy) for (x, y) in out for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))}
    return out


def erode(cells, n=1):
    out = set(cells)
    for _ in range(n):
        out = {(x, y) for (x, y) in out if all((x + dx, y + dy) in out for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    return out


def smooth(cells):
    """Close small gaps so an outline follows the scene's silhouette instead of every leaf."""
    return erode(dilate(cells, 3), 2)


def edge(cells):
    return {(x, y) for (x, y) in cells if any((x + dx, y + dy) not in cells for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}


def outline(cells, k='O'):
    for p in dilate(cells, 1) - cells:
        put(*p, k)


def shadow(cells, dx=2, dy=2):
    """Stepped plum drop shadow, like the Garden's."""
    for (x, y) in cells:
        if get(x + dx, y + dy) in ('M0', 'M1', 'M2', 'D', 'G1', 'G2', 'G3', 'sage', 'P0', 'P1', 'P2', 'shore') or get(x + dx, y + dy) is None:
            put(x + dx, y + dy, 'S')


def wobble(cells, amount=1, seed=1):
    """Irregular border: drop or add edge cells at random so a region is never a clean ellipse."""
    r = random.Random(seed)
    e = edge(cells)
    out = set(cells)
    for p in sorted(e):
        if r.random() < 0.35: out.discard(p)
    for p in sorted(dilate(cells, 1) - cells):
        if r.random() < 0.3: out.add(p)
    return out


# ---------------------------------------------------------------- ground: calm, deep moss, very little noise
def ground():
    for y in range(H):
        for x in range(W):
            put(x, y, 'M1')
    # large, soft patches instead of per-pixel speckle
    for _ in range(26):
        cx, cy = rng.randrange(0, W), rng.randrange(0, H)
        for p in ell(cx, cy, rng.randrange(5, 12), rng.randrange(3, 6)):
            put(*p, 'M2' if rng.random() < 0.8 else 'M1')
    for _ in range(14):
        cx, cy = rng.randrange(0, W), rng.randrange(0, H)
        for p in ell(cx, cy, rng.randrange(4, 9), rng.randrange(2, 4)):
            put(*p, 'M0')
    for _ in range(34):
        x, y = rng.randrange(1, W - 2), rng.randrange(1, H - 2)
        put(x, y, 'M2'); put(x + 1, y, 'M2'); put(x, y - 1, 'G1')


def tuft(x, y):
    put(x, y, 'D'); put(x + 1, y, 'M2'); put(x - 1, y, 'M2'); put(x, y - 1, 'G2'); put(x + 1, y - 1, 'G1'); put(x - 1, y - 2, 'G2')


def flower(x, y, petal, mid='gold', stem=True):
    if stem:
        put(x, y + 2, 'D'); put(x, y + 3, 'M2'); put(x - 1, y + 3, 'D'); put(x + 1, y + 2, 'G2')
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            put(x + dx, y + dy, petal)
    put(x, y, mid)
    put(x - 1, y - 1, 'cream' if petal != 'cream' else 'pink2')


def tiny(x, y, c):
    put(x, y, c); put(x + 1, y, c); put(x, y - 1, 'vio0' if c == 'vio' else c); put(x, y + 1, 'D')


def rock(x, y, w=5, h=3):
    cells = ell(x, y, w / 2, h / 2)
    shadow(cells, 2, 1)
    for p in cells: put(*p, 'rock')
    for (cx, cy) in cells:
        if cy <= y - 1 and cx <= x: put(cx, cy, 'rock2')
        if cy >= y + h // 2: put(cx, cy, 'rock0')
    outline(cells)


def bush(cx, cy, r):
    cells = disc(cx, cy, r) | disc(cx - r * 0.7, cy + 1, r * 0.7) | disc(cx + r * 0.7, cy + 1, r * 0.7)
    shadow(cells, 2, 2)
    for p in cells: put(*p, 'M2')
    for p in disc(cx - 1, cy - 1, r * 0.78): put(*p, 'sage')
    for p in disc(cx - 1.8, cy - 2, r * 0.45): put(*p, 'G2')
    put(int(cx - 2.5), int(cy - 3), 'G3')
    outline(cells)
    return cells


def rim(region, jitter_seed, step=9):
    """A band of dark foliage along a region's edge, with bushes and the odd rock, so scenes are separated by plants, not lines."""
    r = random.Random(jitter_seed)
    band = dilate(region, 2) - region
    for p in sorted(band):
        put(*p, 'D' if r.random() < 0.7 else 'M0')
    pts = sorted(edge(dilate(region, 2)))
    r.shuffle(pts)
    placed = []
    for (x, y) in pts:
        if len(placed) > 40: break
        if all((x - a) ** 2 + (y - b) ** 2 > step * step for (a, b) in placed):
            placed.append((x, y))
    return placed


# ---------------------------------------------------------------- path
PATH = [(96, 108), (95, 98), (87, 90), (83, 81), (88, 72), (98, 67), (94, 58), (90, 48), (91, 38), (97, 29), (103, 20), (100, 9), (99, -2)]
SPURS = {
    'woodland': [(91, 40), (80, 42), (70, 47), (64, 49)],
    'meadow': [(100, 24), (112, 28), (124, 32), (131, 33)],
    'wetland': [(84, 82), (74, 84), (64, 86), (58, 87)],
    'wayside': [(98, 67), (110, 68), (122, 68)],
}


def path_cells(points, r):
    cells = set()
    for (a, b) in zip(points, points[1:]):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) * 2 + 1
        for i in range(n + 1):
            t = i / n
            cells |= disc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r)
    return {(x, y) for (x, y) in cells if 0 <= x < W and 0 <= y < H}


def paint_path(cells):
    for (x, y) in sorted(cells):
        k = 'P1'
        if (x, y - 1) not in cells or (x - 1, y) not in cells: k = 'P2'
        if (x, y + 1) not in cells or (x + 1, y) not in cells: k = 'P0'
        elif (x * 7 + y * 13) % 13 == 0: k = 'P0'
        elif (x * 5 + y * 3) % 11 == 0: k = 'P2'
        put(*p_xy(x, y), k)


def p_xy(x, y):
    return x, y


# ---------------------------------------------------------------- shared trees
def canopy(cx, cy, w, h):
    cols = 4
    clusters = []
    for i in range(cols):
        for j in range(2):
            ox = (i - (cols - 1) / 2) * (w / cols) * 0.95 + (3 if j else 0) * (1 if i % 2 else -1)
            oy = (j - 0.2) * h * 0.38 + (2 if i % 2 else 0) - h * 0.1
            clusters.append((cx + ox, cy + oy, w / cols * 0.74 + (1.5 if j == 0 else 0)))
    union = set()
    for (x, y, r) in clusters: union |= disc(x, y, r)
    shadow(union, 3, 3)
    for (x, y, r) in sorted(clusters, key=lambda c: c[1]):
        for p in disc(x, y, r): put(*p, 'M2')
        for p in disc(x - 0.8, y - 1.0, r * 0.82): put(*p, 'sage')
        for p in disc(x - 1.6, y - 2.0, r * 0.52): put(*p, 'G1')
        for p in disc(x - 2.2, y - 2.6, r * 0.24): put(*p, 'G2')
        for p in disc(x, y, r) - disc(x - 0.7, y - 0.7, r * 0.93): put(*p, 'D')
    outline(union)
    return union


def trunk(cx, top, bottom, w=6):
    cells = {(x, y) for y in range(top, bottom) for x in range(cx - w // 2 - (1 if y > bottom - 4 else 0), cx + w // 2 + 1 + (1 if y > bottom - 4 else 0))}
    shadow(cells | ell(cx + 2, bottom, w + 3, 2), 3, 1)
    for (x, y) in cells:
        k = 'wood'
        if x <= cx - w // 2: k = 'wood2'
        if x >= cx + w // 2: k = 'wood0'
        if (x + y * 3) % 7 == 0 and k == 'wood': k = 'wood0'
        put(x, y, k)
    outline(cells)
    return cells


LAND = {}
MASKS = {}
LABEL = {}
CROP = {}


def scene(name):
    global REC
    REC = set()
    MASKS[name] = REC


def end_scene():
    global REC
    REC = None


# ---------------------------------------------------------------- the five scenes
def woodland():
    # forest floor: a deeper, shaded clearing under the trees, with an irregular dark border
    floor = wobble(ell(33, 24, 35, 25) | ell(54, 22, 20, 19), seed=3)
    floor = {(x, y) for (x, y) in floor if y < 58}
    scene('woodland')
    for (x, y) in sorted(floor): put(x, y, 'M0' if (x * 5 + y * 7) % 9 else 'D')
    for (x, y) in sorted(floor):
        if (x // 3 + y // 2) % 4 == 0 and get(x, y) == 'M0': put(x, y, 'M1')
    placed = rim(floor, 11, 10)
    for (x, y) in placed[:9]:
        if y < 62: bush(x, y, 4)
    # two overlapping canopies, back tree first, trunks showing; the entrance to the grove is the gap between them on the right
    sil = set()
    sil |= trunk(52, 34, 50, 5)
    sil |= canopy(52, 21, 28, 22)
    sil |= trunk(24, 33, 52, 6)
    sil |= canopy(24, 20, 32, 25)
    # leaf litter and tiny violets on the floor
    for (x, y) in ((14, 55), (36, 56), (46, 54), (60, 52), (30, 50)): tuft(x, y)
    for (x, y) in ((17, 52), (33, 53), (44, 51), (58, 49), (40, 56), (24, 56)): tiny(x, y, 'vio')
    rock(10, 54); rock(64, 40, 4, 3)
    end_scene()
    MASKS['woodland'] = smooth(sil)
    LAND['woodland'] = (2, 2, 74, 62)
    LABEL['woodland'] = (44, 62)
    CROP['woodland'] = (36, 28)


def meadow():
    cx, cy = 156, 25
    clearing = wobble(ell(cx, cy, 29, 19), seed=5)
    outer = dilate(clearing, 4)
    scene('meadow')
    for p in sorted(outer - clearing): put(*p, 'D' if (p[0] + p[1] * 3) % 5 else 'M0')
    for (x, y) in sorted(clearing): put(x, y, 'G1' if (x * 3 + y * 5) % 7 else 'G2')
    for (x, y) in sorted(clearing):
        if (x * 7 + y * 11) % 29 == 0: put(x, y, 'G3')
    for (x, y) in sorted(edge(clearing)): put(x, y, 'sage')
    for (x, y) in ((134, 20), (143, 13), (156, 10), (168, 12), (178, 18), (183, 28), (176, 36), (162, 40), (148, 39), (138, 33), (150, 22), (167, 26), (158, 30)):
        for dy in range(3): put(x, y + dy, 'M2' if dy else 'D'); put(x + 1, y + dy + 1, 'G1')
        put(x - 1, y + 1, 'G2')
    pal = ('cream', 'vio', 'gold', 'pink2', 'cream', 'vio', 'gold')
    for i, (x, y) in enumerate(((140, 24), (148, 17), (160, 14), (172, 18), (180, 25), (170, 31), (156, 35), (144, 33), (163, 24), (152, 27))):
        c = pal[i % len(pal)]
        flower(x, y, c, 'gold' if c != 'gold' else 'cream')
    for (x, y) in ((123, 12), (129, 44), (180, 46), (187, 12), (118, 26)): bush(x, y, 4)
    rock(186, 40); rock(124, 6, 4, 3)
    end_scene()
    MASKS['meadow'] = smooth(dilate(clearing, 2))
    LAND['meadow'] = (122, 2, 190, 52)
    LABEL['meadow'] = (156, 43)
    CROP['meadow'] = (156, 24)


def wetland():
    cx, cy = 29, 84
    pond = wobble(ell(cx, cy, 21, 10) | ell(cx + 9, cy + 3, 13, 9) | ell(cx - 11, cy + 2, 10, 8), seed=9)
    scene('wetland')
    shore = dilate(pond, 2) - pond
    for p in sorted(shore): put(*p, 'shore' if (p[0] + p[1]) % 3 else 'sage2')
    shadow(dilate(pond, 2), 2, 2)
    for p in sorted(shore): put(*p, 'shore' if (p[0] + p[1]) % 3 else 'sage2')
    for p in sorted(pond): put(*p, 'w0')
    mid = {(x, y) for (x, y) in pond if (x - cx) ** 2 / 14 ** 2 + (y - cy) ** 2 / 6 ** 2 <= 1}
    for p in sorted(mid): put(*p, 'w00')
    for p in sorted(pond - dilate(mid, 2)): put(*p, 'w1' if (p[0] * 3 + p[1] * 7) % 9 else 'w0')
    for (x, y) in ((cx - 12, cy - 5), (cx - 11, cy - 5), (cx - 10, cy - 5), (cx + 8, cy + 5), (cx + 9, cy + 5), (cx - 2, cy - 7), (cx - 1, cy - 7), (cx + 15, cy + 1)): put(x, y, 'w2')
    outline(dilate(pond, 2))
    for (x, y) in ((cx - 6, cy + 3), (cx + 6, cy - 2), (cx + 14, cy + 4)):
        for p in ell(x, y, 3, 1.6): put(*p, 'G1')
        put(x - 1, y - 1, 'G2'); put(x + 1, y, 'D')
    put(cx + 6, cy - 3, 'pink2'); put(cx + 7, cy - 3, 'cream')
    # cattails along the west bank: two-pixel stems, chunky brown heads
    for (x, base, h) in ((6, 90, 16), (12, 82, 19), (17, 76, 14), (4, 80, 12)):
        for i in range(h):
            put(x, base - i, 'M2' if i % 4 else 'D'); put(x + 1, base - i, 'D')
        for i in range(6):
            put(x - 1, base - h - i, 'wood0'); put(x, base - h - i, 'wood'); put(x + 1, base - h - i, 'wood0')
        outline({(x + dx, base - h - i) for dx in (-1, 0, 1) for i in range(6)})
        put(x, base - h - 6, 'D'); put(x, base - h - 7, 'D')
        for i in range(6): put(x - 2 - (i // 3), base - i - 1, 'G2'); put(x + 3 + (i // 3), base - i - 3, 'G1')
    for (x, y) in ((46, 100), (12, 100), (38, 66)): tuft(x, y)
    rock(52, 96); rock(6, 98, 4, 3); bush(60, 70, 4); bush(4, 70, 4)
    end_scene()
    MASKS['wetland'] = smooth(dilate(pond, 3))
    LAND['wetland'] = (2, 62, 62, 104)
    LABEL['wetland'] = (31, 102)
    CROP['wetland'] = (30, 84)


def wayside():
    scene('wayside')
    # a curved lane edge: the path's own colour, widening as it swings off to the east
    lane = path_cells([(122, 68), (136, 64), (150, 66), (164, 72), (178, 80), (192, 82)], 4.6)
    paint_path(lane)
    shadow(lane, 0, 2)
    paint_path(lane)
    # short fence along the lane's outer (north) edge
    fence_cells = set()
    for px in (136, 146, 156, 166):
        py = 64 - (px - 136) // 14
        cells = {(x, y) for x in range(px, px + 3) for y in range(py - 12, py - 1)}
        fence_cells |= cells
        shadow(cells, 2, 1)
        for (x, y) in cells: put(x, y, 'wood2' if x == px else 'wood0' if x == px + 2 else 'wood')
        put(px, py - 13, 'wood2'); put(px + 1, py - 13, 'wood'); put(px + 2, py - 13, 'wood0')
        outline(cells | {(px, py - 13), (px + 1, py - 13), (px + 2, py - 13)})
    for y0 in (-8, -4):
        for x in range(136, 170):
            yy = 64 - (x - 136) // 14 + y0
            put(x, yy, 'wood2'); put(x, yy + 1, 'wood0')
    # a paved road by the lantern: it leaves the lane just east of the pole and runs south off the map, darker than the dirt path
    road_pts = [(168, 78), (171, 90), (171, 104), (175, 120), (176, 146)]
    road = path_cells(road_pts, 5.5)
    shadow(road, 3, 0)
    for (x, y) in sorted(road):
        k = 'R1'
        if (x - 1, y) not in road or (x, y - 1) not in road: k = 'R2'
        if (x + 1, y) not in road or (x, y + 1) not in road: k = 'R0'
        put(x, y, k)
    for (a, b) in zip(road_pts, road_pts[1:]):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1])))
        for i in range(0, n, 1):
            if (i // 3) % 2 == 0 and (a[1] + i) > 84:
                t = i / max(n, 1)
                put(int(a[0] + (b[0] - a[0]) * t), a[1] + i, 'line')
    # one lantern on the south verge, like the Garden's
    lx, ly = 152, 79
    post = {(x, y) for x in range(lx, lx + 3) for y in range(ly + 4, ly + 17)}
    for (x, y) in post: put(x, y, 'S' if x != lx else 'vio0')
    outline(post)
    box = {(x, y) for x in range(lx - 2, lx + 5) for y in range(ly - 4, ly + 4)}
    for p in box: put(*p, 'lamp')
    for x in range(lx - 2, lx + 5): put(x, ly - 4, 'gold2'); put(x, ly + 3, 'gold2')
    put(lx + 1, ly - 5, 'S')
    outline(box | {(lx + 1, ly - 5)})
    for p in ell(lx + 1, ly + 18, 10, 3):
        if get(*p) in ('M1', 'M2', 'M0'): put(*p, 'G2' if (p[0] + p[1]) % 2 == 0 else 'G1')
    # small roadside flowers
    for i, (x, y, c) in enumerate(((128, 80, 'pink2'), (136, 86, 'cream'), (142, 92, 'vio'), (156, 104, 'pink2'), (190, 98, 'gold'), (132, 98, 'pink'), (146, 108, 'cream'))):
        flower(x, y, c, 'gold' if c != 'gold' else 'cream')
    for (x, y) in ((130, 94), (160, 94), (140, 104), (190, 104)): tuft(x, y)
    end_scene()
    MASKS['wayside'] = smooth(lane | fence_cells | post | box | road)
    LAND['wayside'] = (128, 44, 190, 140)
    LABEL['wayside'] = (137, 108)
    CROP['wayside'] = (158, 84)


def garden():
    scene('garden')
    x0, x1, y0, y1 = 78, 114, 112, 138
    inner = {(x, y) for x in range(x0 + 2, x1 - 1) for y in range(y0 + 2, y1 - 1)}
    shadow({(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}, 2, 2)
    for p in inner: put(*p, 'G1' if (p[0] + p[1]) % 4 else 'G2')
    # fence: pickets along the sides and the back, an OPEN entrance at the top-centre where the path arrives
    def picket(x, y, h=6):
        for dy in range(h): put(x, y + dy, 'wood2'); put(x + 1, y + dy, 'wood')
        put(x, y - 1, 'wood2'); put(x + 1, y - 1, 'wood0')
    for x in range(x0, x1, 4):
        if not (92 <= x <= 99): picket(x, y0 - 1, 5)
    for x in range(x0, x1, 4): picket(x, y1 - 4, 5)
    for y in range(y0 + 3, y1 - 4, 4):
        picket(x0, y, 4); picket(x1 - 2, y, 4)
    for x in list(range(x0, 92)) + list(range(100, x1)): put(x, y0 + 3, 'wood0')
    for x in range(x0, x1): put(x, y1 - 1, 'wood0')
    # gate posts either side of the opening
    for px in (89, 100):
        cells = {(x, y) for x in range(px, px + 3) for y in range(y0 - 3, y0 + 6)}
        for (x, y) in cells: put(x, y, 'wood2' if x == px else 'wood0' if x == px + 2 else 'wood')
        outline(cells)
    # two beds with soft pink and cream flowers
    for bi, (bx0, bx1) in enumerate(((83, 94), (98, 109))):
        bed = {(x, y) for x in range(bx0, bx1) for y in range(120, 131)}
        for (x, y) in bed: put(x, y, 'wood' if y > 126 else 'wood0')
        outline(bed)
        for (x, y, c) in ((bx0 + 2, 122, 'pink'), (bx0 + 5, 124, 'cream'), (bx0 + 8, 122, 'pink2'), (bx0 + 3, 127, 'cream'), (bx0 + 7, 127, 'pink')):
            if bi == 1 and (x, y) != (bx0 + 2, 122): continue
            put(x, y, c); put(x + 1, y, c); put(x, y - 1, 'cream' if c != 'cream' else 'pink2'); put(x, y + 1, 'D')
        if bi == 1:
            lemon_balm_plant(bx0 + 6, 128)  # a little cluster of bright green leaves growing in the bed
    # the path leads straight into the opening
    for p in sorted(edge(inner)): pass
    for (x, y) in ((74, 140), (118, 140), (70, 128), (122, 126)): tuft(x, y)
    bush(68, 118, 4); bush(124, 116, 4); rock(70, 136); rock(122, 136, 4, 3)
    end_scene()
    MASKS['garden'] = smooth({(x, y) for x in range(x0 - 1, x1 + 2) for y in range(y0 - 4, y1 + 2)})
    LAND['garden'] = (66, 104, 126, 142)
    LABEL['garden'] = (58, 128)
    CROP['garden'] = (96, 124)


# ---------------------------------------------------------------- five tiny scenery plants (drawn into the artwork; no icons, labels or hit areas)
def violet_plant(x, y):
    """Wild Violet, loosely: a small purple bloom on a short stem between two rounded leaves."""
    for dx in (-1, 0, 1): put(x + dx, y - 4, 'vio')
    put(x - 2, y - 3, 'vio0'); put(x - 1, y - 3, 'vio'); put(x, y - 3, 'cream'); put(x + 1, y - 3, 'vio'); put(x + 2, y - 3, 'vio0')
    put(x, y - 2, 'sage2'); put(x, y - 1, 'sage2')
    for sgn in (-1, 1):
        put(x + sgn * 2, y - 1, 'G3'); put(x + sgn * 3, y - 1, 'G2')
        put(x + sgn * 1, y, 'G2'); put(x + sgn * 2, y, 'G2'); put(x + sgn * 3, y, 'sage')


def jewelweed_plant(x, y):
    """Jewelweed, loosely: a thin green stem arching over, one drooping orange bloom."""
    for i in range(6): put(x, y - i, 'sage2' if i % 2 else 'G2')
    put(x + 1, y - 6, 'G2'); put(x + 2, y - 6, 'sage2')
    put(x + 2, y - 5, 'org'); put(x + 3, y - 5, 'org'); put(x + 2, y - 4, 'org'); put(x + 3, y - 4, 'gold2'); put(x + 3, y - 3, 'gold2'); put(x + 2, y - 5, 'yel')
    put(x - 1, y - 2, 'G3'); put(x - 2, y - 1, 'G2'); put(x + 1, y - 1, 'G3')


def susan_plant(x, y):
    """Black-Eyed Susan, loosely: a yellow bloom with a dark centre on a tall stem."""
    for i in range(2, 7): put(x, y + i, 'sage2' if i % 2 else 'G2')
    put(x - 1, y + 5, 'G3'); put(x + 1, y + 4, 'G2')
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1): put(x + dx, y + dy, 'yel')
    put(x, y, 'brn'); put(x - 1, y - 1, 'gold2'); put(x + 1, y + 1, 'gold2')


def dandelion_plant(x, y):
    """Dandelion, loosely: a low round yellow bloom on jagged leaf pixels."""
    for dx in (-1, 0, 1): put(x + dx, y - 3, 'yel')
    for dx in range(-2, 3): put(x + dx, y - 2, 'yel')
    put(x, y - 2, 'gold'); put(x - 1, y - 3, 'cream')
    for sgn in (-1, 1):
        for i, c in enumerate(('G3', 'G2', 'G3', 'G2')): put(x + sgn * (2 + i), y - 1 + (i % 2), c)
        put(x + sgn * 1, y - 1, 'G2')
    put(x, y - 1, 'G2')


def lemon_balm_plant(x, y):
    """Lemon Balm, loosely: a small cluster of bright green leaves."""
    put(x, y, 'D'); put(x + 1, y, 'D')
    for (dx, dy) in ((-2, -1), (2, -1), (0, -3), (-3, -3), (3, -3), (0, -1)):
        put(x + dx, y + dy, 'G3'); put(x + dx + 1, y + dy, 'lemon'); put(x + dx, y + dy + 1, 'lemon'); put(x + dx + 1, y + dy + 1, 'G2')


def tiny_plants():
    violet_plant(59, 55)          # woodland: under the canopy, beside the path entrance
    jewelweed_plant(41, 74)       # wetland: on the north bank, between the path and the reeds
    susan_plant(176, 33)          # meadow: near the front of the clearing
    susan_plant(182, 29)
    dandelion_plant(130, 57)      # wayside: in the grass beside the first fence post


def edges():
    for (x, y, r) in ((3, 4, 5), (80, 3, 4), (112, 4, 4), (4, 140, 5), (188, 140, 5), (60, 112, 4), (134, 118, 4), (190, 112, 4), (70, 62, 3), (118, 56, 3)):
        bush(x, y, r)
    for (x, y) in ((72, 20), (108, 40), (112, 50), (70, 100), (60, 126), (150, 130), (158, 122), (187, 132)): tuft(x, y)
    for (x, y, c) in ((70, 58, 'cream'), (114, 52, 'pink2'), (66, 108, 'vio'), (62, 130, 'cream'), (154, 128, 'pink2')): put(x, y, c); put(x + 1, y, c)


def build():
    global REC
    grid.clear(); rng.seed(7); REC = None
    MASKS.clear(); LAND.clear(); LABEL.clear(); CROP.clear()
    ground()
    # The five scenes are painted first, then the path over the calm ground between them, so the path always reads as one line.
    woodland(); meadow(); wetland(); wayside(); garden()
    cells = path_cells(PATH, 4.0)
    for sp in SPURS.values(): cells |= path_cells(sp, 3.2)
    # keep the path off the garden's pickets and the lane (the lane is its own scene), but let it reach both
    cells = {(x, y) for (x, y) in cells if get(x, y) in ('M0', 'M1', 'M2', 'D', 'G1', 'G2', 'sage', 'sage2', 'shore', 'S', 'P0', 'P1', 'P2', 'O')}
    paint_path(cells)
    edges()
    tiny_plants()
    img = Image.new('RGB', (W, H), RGB['M1'])
    for (x, y), k in grid.items(): img.putpixel((x, y), RGB[k])
    return img


GOLD = (255, 213, 74, 255)
PLUM = (36, 19, 47, 235)


def outline_layer(habitat):
    """A transparent layer: a gold 1px line following the scene's measured silhouette, with a plum line just outside it for contrast."""
    mask = dilate(MASKS[habitat], 1)
    gold = dilate(mask, 1) - mask
    dark = dilate(mask, 2) - dilate(mask, 1)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for (x, y) in dark:
        if 0 <= x < W and 0 <= y < H: im.putpixel((x, y), PLUM)
    for (x, y) in gold:
        if 0 <= x < W and 0 <= y < H: im.putpixel((x, y), GOLD)
    return im


# ---------------------------------------------------------------- idle animation overlays (transparent, full-map size)
PALE = (191, 224, 228, 255)
LIFE_NAMES = ['ripple-a', 'ripple-b', 'sway-0-a', 'sway-0-b', 'sway-1-a', 'sway-1-b', 'sway-2-a', 'sway-2-b', 'glow']
WATER = ('w0', 'w00', 'w1', 'w2')
RIPPLES = {'ripple-a': (27, 83), 'ripple-b': (37, 86)}
# three taller stems in the meadow clearing: (head x, head y, petal colour)
TALL = [((136, 30, 'pink2')), ((161, 31, 'cream')), ((150, 22, 'vio'))]


def blank():
    return Image.new('RGBA', (W, H), (0, 0, 0, 0))


def dot(im, x, y, rgb, a=255):
    if 0 <= x < W and 0 <= y < H:
        im.putpixel((x, y), (rgb[0], rgb[1], rgb[2], a))


def ripple_layer(cx, cy):
    im = blank()
    cells = [(cx + dx, cy - 1) for dx in (-1, 0, 1)] + [(cx - 3, cy), (cx + 3, cy)] + [(cx + dx, cy + 1) for dx in (-1, 0, 1)]
    for (x, y) in cells:
        assert get(x, y) in WATER, f'ripple pixel {(x, y)} is not on open water ({get(x, y)})'
        dot(im, x, y, PALE[:3])
    return im


def sway_layer(x, y, petal, lean):
    """A taller flower: a fixed lower stem, and a top (head and the stem just under it) that sits one source pixel to the right when leaning."""
    im = blank()
    hx = x + lean
    for dy in range(2, 8):
        sx = hx if dy <= 3 else x
        dot(im, sx, y + dy, RGB['D'] if dy % 2 else RGB['M2'])
    dot(im, x - 1, y + 6, RGB['G2']); dot(im, x + 1, y + 5, RGB['G1'])
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            dot(im, hx + dx, y + dy, RGB[petal])
    dot(im, hx, y, RGB['gold'])
    dot(im, hx - 1, y - 1, RGB['cream'] if petal != 'cream' else RGB['pink2'])
    return im


def glow_layer():
    """A small warm halo round the lantern: dithered gold at three strengths. It never covers the lamp, its post or the dirt path."""
    im = blank()
    lx, ly = 152, 79
    box = {(x, y) for x in range(lx - 2, lx + 5) for y in range(ly - 4, ly + 4)} | {(lx + 1, ly - 5)}
    post = {(x, y) for x in range(lx, lx + 3) for y in range(ly + 4, ly + 17)}
    keep_out = dilate(box | post, 1)
    cx, cy = lx + 1.0, ly - 0.5
    for y in range(ly - 14, ly + 12):
        for x in range(lx - 12, lx + 14):
            if (x, y) in keep_out or get(x, y) in ('P0', 'P1', 'P2', 'wood', 'wood0', 'wood2', 'R0', 'R1', 'R2', 'line', 'O'):
                continue
            d = (((x - cx) / 1.0) ** 2 + ((y - cy) / 0.9) ** 2) ** 0.5
            if d <= 6: a = 96
            elif d <= 8.5 and (x + y) % 2 == 0: a = 70
            elif d <= 11 and (x + y) % 3 == 0 and (x + y) % 2 == 0: a = 44
            else: continue
            dot(im, x, y, (255, 214, 128), a)
    return im


def life_layers():
    layers = {name: ripple_layer(*RIPPLES[name]) for name in ('ripple-a', 'ripple-b')}
    for i, (x, y, petal) in enumerate(TALL):
        layers[f'sway-{i}-a'] = sway_layer(x, y, petal, 0)
        layers[f'sway-{i}-b'] = sway_layer(x, y, petal, 1)
    layers['glow'] = glow_layer()
    return layers


def ts():
    rows = ',\n'.join(
        f"  {h}: {{ x: {LAND[h][0]}, y: {LAND[h][1]}, w: {LAND[h][2] - LAND[h][0]}, h: {LAND[h][3] - LAND[h][1]}, cx: {CROP[h][0]}, cy: {CROP[h][1]}, lx: {LABEL[h][0]}, ly: {LABEL[h][1]} }}"
        for h in HABITATS)
    return ("// GENERATED by scripts/sprite_sources/trail_map.py. Do not edit.\n"
            f"export const TRAIL_MAP = {{ width: {W}, height: {H}, src: '/quests/georgia-trail-map.png' }} as const;\n"
            "export const trailOutlineSrc = (habitat: string) => `/quests/georgia-trail-outline-${habitat}.png`;\n"
            "export const trailLifeSrc = (name: string) => `/quests/georgia-trail-life-${name}.png`;\n"
            "/** Native map pixels: x/y/w/h is the hit box, cx/cy centres the circle crop, lx/ly anchors the name label. */\n"
            f"export const TRAIL_LANDMARKS = {{\n{rows},\n}} as const;\n")


def outputs():
    img = build()
    files = {ROOT / 'public/quests/georgia-trail-map.png': img}
    for h in HABITATS: files[ROOT / f'public/quests/georgia-trail-outline-{h}.png'] = outline_layer(h)
    for name, im in life_layers().items(): files[ROOT / f'public/quests/georgia-trail-life-{name}.png'] = im
    return img, files


if __name__ == '__main__':
    img, files = outputs()
    tsf = ROOT / 'src/lib/trail-map-art.ts'
    if '--preview' in sys.argv:
        img.resize((W * 5, H * 5), Image.NEAREST).save('/tmp/trail-map-5x.png'); print('preview')
    elif '--check' in sys.argv:
        ok = tsf.exists() and tsf.read_text() == ts()
        for p, im in files.items():
            ok = ok and p.exists() and Image.open(p).convert(im.mode).tobytes() == im.tobytes()
        sys.exit(0 if ok else 1)
    else:
        (ROOT / 'public/quests').mkdir(parents=True, exist_ok=True)
        for p, im in files.items(): im.save(p, optimize=True)
        tsf.write_text(ts()); print('wrote', len(files), 'images')
