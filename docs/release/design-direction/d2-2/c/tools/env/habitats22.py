"""D2.2 (c) targeted habitat fix: Woodland light shafts and floor pools as solid palette relights (one ramp step,
hard edges) instead of ordered dither, which read as screen-door haze at full width (E's own self-critique).
Everything else is E's woodland() unchanged. Output: assets/habitat-woodland-22.png (+@3x)."""
import os, sys
from habitats import *
from garden22 import relight, UP

UP.update({'teal5': 'teal3', 'teal3': 'sky3'})


def woodland22():
    c = C(W, H); r = rnd(31)
    band_fill(c, [('leaf6', 0), ('teal5', 26), ('leaf5', 44)], H)
    for x in (6, 24, 48, 70, 92, 114):
        for y in range(0, 46):
            c.set(x, y, 'teal5'); c.set(x + 1, y, 'leaf5'); c.set(x + 2, y, 'teal5' if y % 2 else 'leaf6')
    for x in range(-4, W + 8, 9): sphere(c, x + r.randint(-2, 2), 1, 10, 9, ['leaf6', 'leaf6', 'leaf5', 'leaf4'])
    for y in range(44, H):
        for x in range(W): c.set(x, y, 'earth4' if y < 66 else 'earth5')
    for x in range(W): c.set(x, 44, 'leaf5' if x % 3 else 'earth4')
    for _ in range(90): c.set(r.randrange(W), r.randint(46, H - 1), r.choice(['earth3', 'earth3', 'earth2', 'leaf4', 'earth5', 'gold5']))
    # shafts: every pixel inside the beam moves one step up its own ramp (solid band, no dither)
    for x0 in (24, 66, 98):
        for y in range(6, 62):
            half = 1 + y // 14
            for dx in range(-half, half + 1):
                x = x0 + (y * 5) // 8 + dx; px = c.get(x, y)
                inv = {rgb(k): k for k in UP}
                k = inv.get(px)
                if k in UP: c.set(x, y, UP[k])
    for (cx, cy) in ((44, 60), (88, 66), (110, 58)):
        relight(c, cx, cy, 10, 3, steps=((0.4, 2), (1.0, 1)))
    put(c, broadleaf(62, 14, 2, (['leaf6', 'leaf5', 'leaf4', 'leaf3'], ['leaf5', 'leaf4', 'leaf3', 'leaf2'], ['leaf4', 'leaf3', 'leaf2', 'leaf1'], 'leaf6'), ('earth3', 'earth4', 'earth5'), tw=7, moss=True), 24, 66)
    put(c, broadleaf(66, 15, 3, (['leaf6', 'leaf5', 'leaf4', 'leaf4'], ['leaf5', 'leaf4', 'leaf3', 'leaf3'], ['leaf4', 'leaf3', 'leaf3', 'leaf2'], 'leaf6'), ('earth3', 'earth4', 'earth5'), tw=8, moss=True), 104, 68)
    shadow(c, 32, 68, 14, 2.4); shadow(c, 112, 70, 14, 2.4)
    put(c, logpile(), 70, 66)
    put(c, ol(objs.rock(16, 10, 5), 'ink', (10, 10, 9, 2)), 52, 72)
    for x, y, h in ((46, 72, 12), (84, 74, 14), (10, 84, 22), (122, 84, 24)): put(c, F.fern_l(x, h), x, y)
    for x, y in ((58, 80), (96, 80), (30, 81), (72, 83)): put(c, ol(trillium(), 'ink', (6, 10, 4, 1.5)), x, y)
    return c


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../assets')
    c = woodland22(); im = c.img(); im.save(os.path.join(out, 'habitat-woodland-22.png'))
    im.resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(out, 'habitat-woodland-22@3x.png')); print('ok')
