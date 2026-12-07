"""D2.2 (c) garden: E's s-curve composition with FLAT beds, solid-band light pools, and no baked sprites.

Same conventions as tools/d2env (palette keys only, 1 art px = 3 CSS px, light upper-left, one alpha
shadow). Real sprites are NOT drawn here: the screens place them as DOM <img> at 4 CSS px per art px
(+33%), so the scene only carries their grounded shadows and the bed state.

Changes against garden2.scurve (targeted fixes, noted in c/README.md):
  * flatbed(): a soil patch cut into the lawn (1-px lip, no 3-px wall, no plum outline all round),
    two distinct states: EMPTY = pale raked soil; OCCUPIED = dark tilled soil + mulch ring.
  * relight(): light pools are a one-step palette shift inside an ellipse (solid bands, no dither).
    Used for the lamp (replaces the checker-noise placeholder) and for the SELECTED bed.
  * beds sized for a 4-px sprite grid (flowering Dandelion = 31 art px = 124 CSS px).
"""
import json, math, os, sys
from lib import *
import objs, scenery, flora as F
from pal import rgb

SW, SH, GY = 130, 206, 72
UP = {'earth5': 'earth4', 'earth4': 'earth3', 'earth3': 'earth2', 'earth2': 'earth1', 'leaf6': 'leaf5', 'leaf5': 'leaf4',
      'leaf4': 'leaf3', 'leaf3': 'leaf2', 'leaf2': 'leaf1', 'stone4': 'stone2', 'plum5': 'lav4', 'outline': 'plum5'}


DOWN = {v: k for k, v in UP.items() if k not in ('earth5', 'leaf6', 'outline')}
DOWN.update({'leaf1': 'leaf2', 'gold3': 'gold4', 'ivory': 'cream2', 'lav3': 'lav4'})


def relight(c, cx, cy, rx, ry, steps=((0.45, 2), (1.0, 1)), ramp=None, skip=None):
    """light pool: inside an ellipse every palette colour moves `n` steps up its own ramp (hard bands).
    ramp=DOWN turns the same call into a grounded shadow; skip = pixels left untouched (e.g. the bed)."""
    ramp = ramp or UP
    inv = {rgb(k): k for k in set(ramp) | set(ramp.values())}
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            d = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2
            if d > 1 or (skip and (x, y) in skip): continue
            n = next(k for lim, k in steps if d <= lim)
            px = c.get(x, y)
            key = inv.get(px)
            for _ in range(n):
                if key in ramp: key = ramp[key]
            if key and key != inv.get(px): c.set(x, y, key)


def flatbed(w, h, shape, seed, occupied):
    """soil patch nearly flush with the lawn. Occupied beds are darker and mulched; empty beds pale and raked."""
    top = objs.bed_mask(w, h, shape, seed)
    c = C(w + 4, h + 4); ox, oy = 2, 1
    base, furrow, rim_hi, rim_lo = (('earth3', 'earth4', 'earth2', 'earth5') if occupied else ('earth2', 'earth3', 'earth1', 'earth4'))
    for (x, y) in top:
        col = base
        if y % 3 == 1 and 2 < x < w - 3: col = furrow                      # raked rows run across (perspective)
        c.set(ox + x, oy + y, col)
    for (x, y) in top:
        up = (x, y - 1) not in top; dn = (x, y + 1) not in top; lf = (x - 1, y) not in top; rt = (x + 1, y) not in top
        if dn: c.set(ox + x, oy + y + 1, rim_lo)                             # 1-px lip: the only "wall"
        elif up: c.set(ox + x, oy + y, rim_lo if occupied else 'earth3')       # far edge cut into the turf (shade)
        elif rt: c.set(ox + x, oy + y, furrow)
        elif lf: c.set(ox + x, oy + y, rim_hi)
    if occupied:                                                            # mulch ring where the plant stands
        cx, cy = ox + w / 2, oy + h / 2 + 1
        for (x, y) in ellipse_mask(cx, cy, w * .26, h * .22):
            if (x * 7 + y * 3) % 5 == 0: c.set(x, y, 'earth5')
            elif (x + y) % 4 == 0: c.set(x, y, 'earth2')
    r = rnd(seed + 9)
    for (x, y) in top:                                                      # lawn creeping over the near rim
        if (x, y + 1) not in top and r.random() < .22: c.set(ox + x, oy + y, 'leaf3'); c.set(ox + x, oy + y + 1, 'leaf4')
    c.surface = (ox + w // 2, oy + h // 2 + 2)
    return c


SPECS = [('oval', (46, 18, 'oval', 5), (2, GY + 36)), ('kidney', (44, 18, 'kidney', 3), (82, GY + 30)),
         ('round', (40, 18, 'round', 9), (2, GY + 76)), ('bean', (48, 18, 'bean', 12), (78, GY + 70)),
         ('oval', (46, 18, 'oval', 7), (4, GY + 116)), ('oval', (44, 18, 'oval', 14), (82, GY + 108))]


def scene(occupied=(), selected=None, shadows=None):
    """occupied: slot ids with a verified discovery; shadows: {slot: rx in art px}."""
    shadows = shadows or {}
    c = C(SW, SH)
    c.paste(scenery.sky(), 0, 0); c.paste(scenery.hills(), 0, 14); c.paste(scenery.treeline(), 0, 26)
    r = rnd(43)
    for ty in range(9):
        for tx in range(9): c.paste(objs.grass(r.choice([0, 0, 1, 1, 2, 3, 3, 5, 4])), tx * 16, GY + ty * 16)
    for x in range(SW): c.set(x, GY - 1, 'leaf5'); c.set(x, GY, 'leaf4' if x % 3 else 'leaf3')
    cells = {(4, 0), (4, 1), (4, 2), (4, 3), (3, 3), (3, 4), (3, 5), (3, 6), (4, 6), (4, 7), (4, 8)}
    for (col, row) in cells:
        bits = sum(b for (dc, dr, b) in ((0, -1, 1), (1, 0, 2), (0, 1, 4), (-1, 0, 8)) if (col + dc, row + dr) in cells)
        if row == 0: bits |= 1
        if row == 8: bits |= 4
        c.paste(objs.path_tile(bits, 'dirt', (col + row) % 4), col * 16, GY + row * 16)
    beds = []; slots = []
    for i, (n, a, (bx, by)) in enumerate(SPECS):
        b = flatbed(*a, occupied=i in occupied); c.paste(b, bx, by)
        beds.append({(bx + x, by + y) for y in range(b.h) for x in range(b.w) if b.p[y][x][3]})
        fx, fy = bx + b.surface[0], by + b.surface[1]
        slots.append({'id': i, 'shape': n, 'foot': [fx, fy], 'bed_xy': [bx, by], 'size': [b.w, b.h], 'occupied': i in occupied})
    relight(c, 92, GY + 63, 16, 7)                                            # lamp pool, solid bands
    if selected is not None:
        s = slots[selected]; bx, by = s['bed_xy']; bw, bh = s['size']
        relight(c, bx + bw / 2, by + bh / 2 + 1, bw / 2 + 7, bh / 2 + 6, steps=((1.0, 1),), skip=beds[selected])
    for i, rx in shadows.items():                                             # grounded contact shadow of each plant
        fx, fy = slots[i]['foot']; relight(c, fx + 2, fy, rx, 2.6, steps=((1.0, 1),), ramp=DOWN)
    items = []
    def put(o, x, yb, ax=None): items.append((yb, o, x - (o.w // 2 if ax is None else ax), yb - o.h + 2))
    f = objs.fence_seg()
    for tx in range(0, 130, 16):
        if 56 <= tx <= 72: continue
        items.append((GY + 6, f.crop(0, 0, 16, 22), tx, GY + 6 - 20))
    post = f.crop(0, 0, 3, 22); items.append((GY + 6, post, 60, GY + 6 - 20)); items.append((GY + 6, post, 77, GY + 6 - 20))
    put(objs.oak(), 14, GY + 22); put(objs.pine(), 118, GY + 20); put(objs.shrub(True), 46, GY + 15); put(objs.shrub(False, 18), 98, GY + 14)
    put(objs.sign(), 56, GY + 30); put(objs.lamp(), 90, GY + 60)
    put(objs.rock(9, 6, 8, False), 54, GY + 66); put(objs.rock(9, 6, 4, False), 50, GY + 104)
    # flora only at the margins so a 4-px sprite never stands behind it
    for o, x, y in ((F.lavender_l(1, 24), 66, GY + 134), (F.foxglove(2, 28), 52, GY + 134), 
                    (F.coneflower_l(5, h=22), 124, GY + 134), (F.clover_l(6), 60, GY + 92)):
        put(o, x, y)
    items.sort(key=lambda t: t[0])
    for _, o, x, y in items: c.paste(o, x, y)
    return c, slots


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../env')
    os.makedirs(out, exist_ok=True)
    variants = {'empty': ((), None, {}),
                'sprout': ((0,), 0, {0: 9}),
                'learned': ((0, 1, 3), 0, {0: 10, 1: 9, 3: 12})}
    meta = {}
    for k, (occ, sel, sh) in variants.items():
        c, slots = scene(occ, sel, sh)
        im = c.img(); im.save(os.path.join(out, f'garden22-{k}.png'))
        im.resize((SW * 3, SH * 3), Image.NEAREST).save(os.path.join(out, f'garden22-{k}@3x.png'))
        meta[k] = slots
    json.dump({'size': [SW, SH], 'ground_top': GY, 'art_px_css': 3, 'sprite_art_px_css': 4, 'slots': meta}, open(os.path.join(out, 'garden22.json'), 'w'), indent=1)
    print('ok', out)
