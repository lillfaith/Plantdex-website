"""Sprite scale comparison sheet (device pixels, DPR3). Real Dandelion stills, lossless /5 to art px, then
nearest-neighbour to each candidate scale. Environment (bed + lawn) stays on its own 3-CSS-px grid (9 device px).
Prints the device-pixel width every art pixel gets, which is the crispness test."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); C = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(HERE, 'env'))
from lib import sprite, C as Canvas
import objs
from garden22 import flatbed

FONTS = os.path.join(C, '../../d-botanical-adventure/assets/fonts/')
F = lambda f, s: ImageFont.truetype(FONTS + f, s)
OUT = os.path.join(C, 'png', 'garden-sprite-scale-comparison.png')
ROWS = [('D2.1 baseline', 3.0, '3 CSS px per art px = 9 device px. Plants read as small inhabitants.'),
        ('+25%', 3.75, ''), ('+33%  (CHOSEN)', 4.0, ''), ('+40%', 4.2, '')]
BG = (23, 13, 43); INK = (246, 235, 253); MUT = (201, 168, 238); GOLD = (255, 213, 74); BAD = (255, 143, 122)


def widths(s):
    """device-pixel width of each of 31 consecutive art px at CSS scale s on DPR3 (nearest-neighbour)."""
    d = s * 3; return sorted({int((i + 1) * d) - int(i * d) for i in range(31)})


def art(name):
    sp = sprite('taraxacum-officinale', name); return sp.img()


def lawn_bed(w_dev, h_dev):
    bed = flatbed(46, 18, 'oval', 5, True).img()
    tile = Image.new('RGBA', (56, 30)); c = Canvas(56, 30)
    for tx in range(0, 56, 16):
        for ty in range(0, 30, 16): c.paste(objs.grass((tx + ty) // 16 % 4), tx, ty)
    g = c.img(); g.alpha_composite(bed, (3, 6))
    return g.resize((56 * 9, 30 * 9), Image.NEAREST)


def main():
    W = 1400; RH = 650; H = 200 + RH * len(ROWS) + 120
    im = Image.new('RGBA', (W, H), BG + (255,)); d = ImageDraw.Draw(im)
    d.text((36, 24), 'MOCKUP: design exploration, not the app', font=F('outfit-normal-500.ttf', 30), fill=MUT)
    d.text((36, 70), 'Garden sprite scale: +25% / +33% / +40%', font=F('fraunces-normal-600.ttf', 52), fill=INK)
    d.text((36, 136), 'Real Dandelion stills (sprout, flowering), original art, nearest-neighbour only. Bed + lawn stay on the 3 CSS px world grid.',
           font=F('outfit-normal-400.ttf', 27), fill=MUT)
    for r, (lab, s, note) in enumerate(ROWS):
        y0 = 200 + r * RH
        d.line([(36, y0), (W - 36, y0)], fill=(66, 41, 111), width=3)
        ws = widths(s); crisp = len(ws) == 1
        d.text((36, y0 + 16), lab, font=F('fraunces-normal-600.ttf', 40), fill=GOLD if 'CHOSEN' in lab else INK)
        d.text((36, y0 + 66), '%.2f CSS px per art px = %s device px per art px at DPR3' % (s, '/'.join(map(str, ws))),
               font=F('outfit-normal-500.ttf', 26), fill=INK if crisp else BAD)
        d.text((36, y0 + 98), note or ('CRISP: every art pixel is the same size' if crisp else 'UNEVEN: art pixels alternate widths, so outlines wobble and the face shimmers when animated'),
               font=F('outfit-normal-400.ttf', 24), fill=MUT if crisp else BAD)
        x = 36
        for st in ('sprout', ''):
            g = lawn_bed(0, 0); gx, gy = x, y0 + 360
            im.alpha_composite(g, (gx, gy))
            a = art(st); bb = a.getbbox()
            sc = s * 3; spr = a.resize((round(a.width * sc), round(a.height * sc)), Image.NEAREST)
            fx = gx + (3 + 23) * 9; fy = gy + (6 + 11) * 9
            cx = (bb[0] + bb[2]) / 2 * sc; by = bb[3] * sc
            im.alpha_composite(spr, (int(fx - cx), int(fy - by)))
            x += g.width + 30
        # zoom inset: 6x6 art px of the flowering head at 4x device zoom, so pixel widths are visible
        a = art(''); sc = s * 3; spr = a.resize((round(a.width * sc), round(a.height * sc)), Image.NEAREST)
        crop = spr.crop((int(10 * sc), int(6 * sc), int(10 * sc) + 54, int(6 * sc) + 54)).resize((162, 162), Image.NEAREST)
        ix = W - 290; iy = y0 + 400
        im.alpha_composite(crop, (ix, iy)); d.rectangle([ix - 2, iy - 2, ix + 163, iy + 163], outline=MUT, width=2)
        d.text((ix, iy + 168), '18x18 device px, zoomed', font=F('outfit-normal-400.ttf', 20), fill=MUT)
    y = 200 + RH * len(ROWS) + 20
    d.text((36, y), 'Choice: +33%. 4 CSS px is the only candidate that maps every art pixel to a whole number of device pixels',
           font=F('outfit-normal-500.ttf', 25), fill=INK)
    d.text((36, y + 34), '(12 at DPR3, 8 at DPR2, 4 at DPR1). Trade-off: sprites sit on a 4-px grid over a 3-px world (see README).',
           font=F('outfit-normal-500.ttf', 25), fill=INK)
    im.convert('RGB').save(OUT); print(OUT)


if __name__ == '__main__': main()
