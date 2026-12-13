#!/usr/bin/env python3
"""Garden foliage overlay: a few low tufts, wheat-grass heads and small blossom stems drawn on the 130x206 scene grid.

Deterministic (seeded), integer-only, no clock. Reads public/env/garden22-empty.png and only ever paints on interior
grass pixels, so it cannot land on the fence, path, lamp, sign, rocks, bushes or sky. It also keeps out of every bed
rectangle, plant zone and stake zone from src/lib/garden22.json. Writes src/lib/pixel-garden-foliage.ts.

    python3 scripts/sprite_sources/garden_foliage.py            # write
    python3 scripts/sprite_sources/garden_foliage.py --check    # fail if the committed file is stale
"""
import json, random, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SEED = 22
W, H = 130, 206
GRASS = {(0x71, 0x89, 0x35), (0xa0, 0xba, 0x48), (0x4a, 0x6a, 0x2e), (0xcc, 0xe1, 0x64)}
# Muted, from the references: dark sage, sage, pale sage, dusty pink, lavender, cream, gold.
P = {'d': '#3b5a30', 's': '#5d7d3c', 'p': '#8fae5a', 'k': '#d58fb0', 'l': '#b49ad8', 'c': '#fff1d0', 'g': '#e6b84a', 'D': '#27401f', 'L': '#a9c765'}
BUDGET = 16  # clusters


def shapes():
    """Each shape: list of (dx, dy, colour key); dy 0 is the base row, negative is up."""
    return {
        'tuft':   [(0, 0, 's'), (1, 0, 'd'), (2, 0, 's'), (3, 0, 'd'), (0, -1, 'p'), (2, -1, 's'), (3, -1, 'p'), (2, -2, 'p')],
        'tuft2':  [(0, 0, 'd'), (1, 0, 's'), (2, 0, 'd'), (1, -1, 'p'), (0, -1, 's'), (2, -1, 'p'), (1, -2, 'p')],
        'wheat':  [(0, 0, 'd'), (0, -1, 's'), (0, -2, 's'), (0, -3, 's'), (0, -4, 'g'), (0, -5, 'g'), (1, -4, 'g'), (-1, -3, 'g'), (2, 0, 's'), (2, -1, 'p'), (2, -2, 'p')],
        'pink':   [(0, 0, 'd'), (0, -1, 's'), (0, -2, 's'), (0, -3, 's'), (0, -4, 'k'), (1, -4, 'k'), (0, -5, 'c'), (1, -5, 'k'), (-1, 0, 's'), (1, 0, 's')],
        'lilac':  [(0, 0, 'd'), (0, -1, 's'), (0, -2, 's'), (0, -3, 'l'), (1, -3, 'l'), (0, -4, 'l'), (1, -4, 'c'), (0, -5, 'l'), (1, -1, 'p'), (-1, 0, 's'), (1, 0, 's')],
        'cream':  [(0, 0, 'd'), (0, -1, 's'), (0, -2, 's'), (0, -3, 'c'), (1, -3, 'c'), (0, -4, 'c'), (1, -2, 'p'), (-1, 0, 's'), (1, 0, 's')],
    }


def forbidden(scene):
    """Rectangles (x0, y0, x1, y1 inclusive) foliage must stay out of."""
    zones = [(0, 0, W - 1, scene['ground_top'] + 3)]
    for s in scene['slots']['empty']:
        bx, by = s['bed_xy']; bw, bh = s['size']; fx, fy = s['foot']
        zones.append((bx - 2, by - 2, bx + bw + 1, by + bh + 1))        # the bed plus a margin
        zones.append((fx - 24, fy - 40, fx + 24, fy + 1))               # where its plant stands
        zones.append((fx + 6, fy - 5, fx + 32, fy + 8))                 # its stake label
    return zones


def inside(z, x, y):
    return z[0] <= x <= z[2] and z[1] <= y <= z[3]


def build():
    scene = json.loads((ROOT / 'src/lib/garden22.json').read_text())
    im = Image.open(ROOT / 'public/env/garden22-empty.png').convert('RGB')
    px = im.load()
    zones = forbidden(scene)

    def calm(x, y):  # interior grass: this pixel and its 8 neighbours are all grass
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                xx, yy = x + dx, y + dy
                if not (0 <= xx < W and 0 <= yy < H) or px[xx, yy] not in GRASS:
                    return False
        return True

    rng = random.Random(SEED)
    names = list(shapes())
    beds = [(s['bed_xy'], s['size']) for s in scene['slots']['empty']]

    def edge_dist(x, y):  # distance to the nearest bed edge, so clusters hug the beds' borders
        best = 999
        for (bx, by), (bw, bh) in beds:
            dx = max(bx - x, 0, x - (bx + bw)); dy = max(by - y, 0, y - (by + bh))
            best = min(best, max(dx, dy))
        return best

    cands = []
    for y in range(scene['ground_top'] + 6, H - 1):
        for x in range(2, W - 3):
            if edge_dist(x, y) < 3 or edge_dist(x, y) > 24:
                continue
            cands.append((rng.random() + (0.0 if edge_dist(x, y) <= 8 else 0.4), x, y))
    cands.sort()

    chosen, placed = [], []
    for _, x, y in cands:
        if len(chosen) >= BUDGET:
            break
        if any(abs(x - cx) < 10 and abs(y - cy) < 8 for cx, cy, _ in chosen):
            continue
        # Mix: mostly low tufts, a taller stem now and then, never two tall ones in a row.
        r = rng.random()
        name = names[rng.randrange(2)] if r < 0.45 else names[2 + rng.randrange(4)]
        pts = [(x + dx, y + dy, c) for dx, dy, c in shapes()[name]]
        if all(calm(a, b) and not any(inside(z, a, b) for z in zones) and not any(inside(z, a + ox, b + oy) for z in zones for ox, oy in ((-1, 0), (1, 0), (0, 1))) for a, b, _ in pts):
            chosen.append((x, y, name)); placed.extend(pts)
    return placed, chosen


# Props and structure a planting must never paint over (path, soil, outlines, fence, shadows).
PROTECTED = {(0xb8, 0x84, 0x54), (0xd8, 0xb0, 0x78), (0x8a, 0x5a, 0x3c), (0x4a, 0x30, 0x5c), (0x2a, 0x1a, 0x45), (0x5e, 0x3a, 0x3a), (0x1f, 0x33, 0x24), (0x7a, 0x5a, 0x96)}
PATH_COLOURS = {(0xb8, 0x84, 0x54), (0xd8, 0xb0, 0x78)}


ART = {
    # '.' empty; last row sits on the ground. Stems dark (D), leaves pale (L) and mid (s), blooms cream (c) / dusty pink (k).
    'low': ["..cc.....kk.",
            "..cc..kk.kk.",
            "...D..kk.D..",
            ".L.D.L.D.DL.",
            "LLDsLLLDsDLL",
            ".LsDLsLsDLsL",
            "sDsDsDsDsDss"],
    'low2': [".kk....cc...",
             ".kk.cc.cc.k.",
             "..D.cc..D.kk",
             ".LD..D.LD.D.",
             "LLsDLLsDLLDL",
             ".sLDsLsLDsLs",
             "DsDsDsDsDsDs"],
    'tall': ["....cc.",
             "....cc.",
             "..k..D.",
             ".kk..D.",
             "..D.LD.",
             "..D.DL.",
             "L.DLD..",
             "LLDsDL.",
             ".sLDLsL",
             "DsDsDsD"],
}


def group(kind, flip):
    rows = ART[kind]
    h = len(rows)
    pts = [(x, y - (h - 1), ch) for y, row in enumerate(rows) for x, ch in enumerate(row) if ch != '.']
    w = max(a for a, _, _ in pts)
    return [((w - a) if flip else a, b, c) for a, b, c in pts]


def add_groups(placed, chosen, scene):
    im = Image.open(ROOT / 'public/env/garden22-empty.png').convert('RGB'); px = im.load()
    zones = forbidden(scene)
    beds = [s['bed_xy'] + s['size'] for s in scene['slots']['empty']]

    def is_path(x, y):
        if not (0 <= x < W and 0 <= y < H) or px[x, y] not in PATH_COLOURS:
            return False
        return not any(b[0] - 2 <= x <= b[0] + b[2] + 2 and b[1] - 2 <= y <= b[1] + b[3] + 2 for b in beds)

    def near_path(x, y, r=8):
        return any(is_path(x + dx, y + dy) for dx in range(-r, r + 1) for dy in range(-r, r + 1))

    def lawn_near(a, b):  # the pixel, or a 4-neighbour, is lawn: never floating over fence, props or sky
        return any(0 <= a + dx < W and 0 <= b + dy < H and px[a + dx, b + dy] in GRASS for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)))

    def ok(pts):
        for a, b, _ in pts:
            if not (0 <= a < W and 0 <= b < H) or px[a, b] in PROTECTED or not lawn_near(a, b):
                return False
            if any(inside(z, a, b) for z in zones):
                return False
        return True

    plan = [('low', False, 'fence'), ('tall', True, 'path'), ('low2', False, 'path'), ('low', True, 'path'), ('low2', True, 'path')]
    out, boxes = [], []
    for kind, flip, where in plan:
        best = None
        for y in range(scene['ground_top'] + 4, 150):
            for x in range(1, W - 12):
                if where == 'fence' and not (77 <= y <= 100):
                    continue
                if where == 'path' and not near_path(x + 4, y - 2):
                    continue
                if any(abs(x - bx) < 13 and abs(y - by) < 9 for bx, by in boxes):
                    continue
                pts = [(x + a, y + b, c) for a, b, c in group(kind, flip)]
                if ok(pts):
                    # prefer path edges nearest the path, fence spots nearest the top of the lawn; ties by position
                    score = (0 if where == 'fence' else sum(1 for dx in range(-4, 5) for dy in range(-4, 5) if is_path(x + 4 + dx, y - 2 + dy)) * -1, y, x)
                    if best is None or score < best[0]:
                        best = (score, x, y, pts)
        if best:
            _, x, y, pts = best
            out.extend(pts); boxes.append((x, y)); chosen.append((x, y, 'group-' + kind))
    claimed = {(a, b) for a, b, _ in out}
    keep = [p for p in placed if not any(abs(p[0] - gx) <= 10 and -10 <= p[1] - gy <= 3 for gx, gy in boxes)]
    merged = {(a, b): c for a, b, c in keep}
    merged.update({(a, b): c for a, b, c in out})  # a planting paints over any tuft it overlaps
    return [(a, b, c) for (a, b), c in merged.items()]


def render(placed):
    by = {}
    for x, y, c in placed:
        by.setdefault(c, set()).add((x, y))
    out = ['// GENERATED by scripts/sprite_sources/garden_foliage.py -- do not edit by hand.',
           '// Pixel foliage on the 130x206 garden scene grid: [colour, x, y, run-length] rows, one per horizontal run.',
           f'export const FOLIAGE_W = {W};', f'export const FOLIAGE_H = {H};',
           'export const FOLIAGE_COLOURS: Record<string, string> = {']
    for k in sorted(P):
        out.append(f"  {k}: '{P[k]}',")
    out.append('};')
    out.append('export const FOLIAGE_RUNS: ReadonlyArray<readonly [string, number, number, number]> = [')
    for c in sorted(by):
        for y in sorted({p[1] for p in by[c]}):
            xs = sorted(p[0] for p in by[c] if p[1] == y)
            start = prev = xs[0]
            for x in xs[1:] + [None]:
                if x is not None and x == prev + 1:
                    prev = x; continue
                out.append(f"  ['{c}', {start}, {y}, {prev - start + 1}],")
                if x is not None:
                    start = prev = x
    out.append('];')
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    placed, chosen = build()
    placed = add_groups(placed, chosen, json.loads((ROOT / 'src/lib/garden22.json').read_text()))
    text = render(placed)
    target = ROOT / 'src/lib/pixel-garden-foliage.ts'
    if '--check' in sys.argv:
        sys.exit(0 if target.exists() and target.read_text() == text else 1)
    target.write_text(text)
    print(f'{len(chosen)} clusters, {len(set((x, y) for x, y, _ in placed))} pixels:', ', '.join(f'{n}@{x},{y}' for x, y, n in chosen))
