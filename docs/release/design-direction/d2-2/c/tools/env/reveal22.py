"""D2.2 (c) reveal backdrop: restrained night, one shaft of light behind the card, a low meadow horizon.
Same conventions as d2env (palette keys only, hard bands, no dither field, light from above). The card and the
companion are DOM layers; nothing is drawn inside the card safe zone except the light itself.
Output: assets/reveal22-bg.png (130x282 art px = 390x846 CSS) and @3x; reveal22-bg-320.png (107x190 = 321x570)."""
import math, os, sys
from lib import *
from pal import rgb


def backdrop(W, H, card, horizon, seed=7):
    """card = (x0, y0, x1, y1) art px; horizon = art y of the meadow line."""
    c = C(W, H); r = rnd(seed)
    # 1. night: four hard bands, darkest at the top
    cx = (card[0] + card[2]) / 2; cy = (card[1] + card[3]) / 2
    for y in range(H):                     # vignette in two hard steps, centred on the card (focus, not a wash)
        for x in range(W):
            d = ((x + .5 - cx) / (W * .5)) ** 2 + ((y + .5 - cy) / (horizon * .66)) ** 2
            c.set(x, y, 'plum9' if d < 1 else 'ink')
    # 2. shaft of light from above, widening down to the horizon (solid bands: plum8 -> outline -> plum5 core)
    for y in range(0, horizon + 2):
        k = y / max(1, horizon)
        for band, half in (('plum8', 15 + 22 * k), ('outline', 6 + 10 * k)):
            for x in range(int(cx - half), int(cx + half) + 1): c.set(x, y, band)
    # 3. halo ring around the card: one ellipse of lav4 pixels broken every few px (a lit edge, not a glow)
    rx, ry = (card[2] - card[0]) / 2 + 9, (card[3] - card[1]) / 2 + 9
    for i in range(0, 360, 2):
        a = math.radians(i); x = cx + rx * math.cos(a); y = cy + ry * math.sin(a)
        if (i // 2) % 7 < 2 and y < horizon: c.set(x, y, 'plum5')
    # 4. sparse stars, never in the shaft
    for _ in range(46):
        x, y = r.randrange(W), r.randrange(int(horizon * .8))
        if abs(x - cx) > 24 + y * .2: c.set(x, y, 'lav3' if r.random() < .7 else 'ivory')
    for (x, y) in ((cx - rx - 6, cy - ry + 8), (cx + rx + 5, cy - 6), (cx - rx - 3, cy + ry - 14)):
        x, y = int(x), int(y)
        if 2 < x < W - 2:
            for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): c.set(x + dx, y + dy, 'gold3' if (dx, dy) == (0, 0) else 'lav3')
    # 5. horizon: a low meadow silhouette, lit where the shaft lands
    for x in range(W):
        h = 3 + int(2 * math.sin(x * .31) + 1.5 * math.sin(x * .11 + 1))
        lit = abs(x - cx) < 16
        for y in range(horizon - h, H):
            c.set(x, y, ('leaf5' if lit else 'leaf6') if y < horizon + 2 else 'leaf6' if y < horizon + 5 else 'ink' if y > horizon + 9 else 'plum9')
        if x % 3 == 0: c.set(x, horizon - h - 1, 'leaf4' if lit else 'leaf5')
    for _ in range(18):                                             # tufts and a few flower heads on the line
        x = r.randrange(W); y = horizon - 4
        c.vline(x, y - 3, 4, 'leaf5');
        if r.random() < .35: c.set(x, y - 4, r.choice(['gold4', 'lav4', 'pink5']))
    for x in range(int(cx - 14), int(cx + 15)):                     # light pool on the ground
        for y in range(horizon - 1, horizon + 3):
            if ((x - cx) / 14) ** 2 + ((y - horizon - 1) / 2.5) ** 2 <= 1: c.set(x, y, 'leaf4')
    return c


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../assets')
    for name, W, H, card, hz in (('reveal22-bg', 130, 282, (23, 28, 107, 163), 189), ('reveal22-bg-320', 107, 190, (28, 17, 78, 98), 120)):
        c = backdrop(W, H, card, hz); im = c.img()
        im.save(os.path.join(out, name + '.png')); im.resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(out, name + '@3x.png'))
    print('ok')
