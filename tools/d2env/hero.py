from lib import *
import objs, scenery
from PIL import Image
HW, HH = 130, 132

def shelf():
    c = C(72, 22)
    c.rect(0, 4, 72, 5, 'earth2'); c.hline(0, 4, 72, 'earth1'); c.rect(0, 9, 72, 4, 'earth3'); c.hline(0, 12, 72, 'earth4')
    for x in range(3, 70, 11): c.set(x, 6, 'earth3'); c.set(x+1, 6, 'earth3')       # grain
    c.rect(0, 4, 2, 9, 'earth3'); c.vline(0, 4, 9, 'earth2')
    for bx in (8, 56):     # brackets
        for k in range(8): c.hline(bx+ (k//2) - (0), 13+k, 4, 'earth4' if k else 'earth3') if k < 7 else None
        c.rect(bx, 13, 3, 6, 'earth4'); c.vline(bx, 13, 6, 'earth3')
    # moss + tiny flowers on lip
    for x in (6, 7, 22, 23, 24, 49, 62): c.set(x, 3, 'leaf3'); c.set(x, 2, 'leaf2') if x % 2 else None
    for x, col in ((23,'pink3'),(63,'gold4')): c.set(x, 1, col)
    c = pad(c, 1); outline(c, 'outline')
    shadow(c, 38, 21, 33, 2.2)
    return c

def hero_bg():
    c = C(HW, HH)
    c.paste(scenery.sky(), 0, -4)
    c.paste(scenery.hills(), 0, 38); c.paste(scenery.treeline(), 0, 52)
    # meadow extended to the bottom
    m = scenery.meadow(); c.paste(m, 0, 78)
    for y in range(130, HH): c.hline(0, y, HW, 'leaf2')
    for y in range(78+52, HH): c.hline(0, y, HW, 'leaf2')
    return c

def fg_overlay():
    f = scenery.foreground(); c = C(HW, HH); c.paste(f.crop(0, 25, HW, 9), 0, HH-9+1); return c

def hero_scene(with_sprite=True):
    c = hero_bg()
    sh = shelf(); sx, sy = 6, 104
    # lamp glow: a few warm dither pixels behind the card, purposeful
    for (x, y) in ellipse_mask(36, 82, 30, 20):
        if BAYER[y%4][x%4] < 2 and 0 <= y < 100: c.set(x, y, 'gold3')
    c.paste(sh, sx, sy)
    if with_sprite:
        sp = sprite('taraxacum-officinale'); b = sp.bbox()
        g = C(40, 8); shadow(g, 20, 4, 14, 3); c.paste(g, 104-20, 120-4)
        c.paste(sp, 104-(b[0]+b[2])//2, 120-b[3])
    c.paste(fg_overlay(), 0, 0)
    return c

def hero_exports():
    save(hero_bg(), 'hero/hero-background-layers-flat.png'); save(shelf(), 'hero/card-shelf-prop.png')
    save(fg_overlay(), 'hero/hero-foreground-overlay.png')
    sc = hero_scene(); save(sc, 'hero/hero-scene.png')
    # composite proof at 3x with the REAL raster card (not pixelated; sits as a DOM image would)
    big = sc.img().resize((HW*3, HH*3), Image.NEAREST)
    card = Image.open(os.path.join(os.path.dirname(__file__), '../../public/cards/thumb/taraxacum-officinale.webp')).convert('RGBA')
    cw = 114; ch = int(card.height*cw/card.width); card = card.resize((cw, ch), Image.LANCZOS)
    cx, cy = (6+37)*3-cw//2, (104+5)*3-ch
    sh = shadow_img = Image.new('RGBA', (cw+8, 12), (0,0,0,0))
    big.alpha_composite(card, (cx, cy))
    big.save(os.path.join(OUT, 'hero/hero-composite-3x.png'))

if __name__ == '__main__': hero_exports()
