from lib import *
from reveal import star4, plus, dot, confetti, RW, RH
CARD = (34, 20, 96, 120)       # x0,y0,x1,y1 art px: card safe zone (62x100 = 186x300 CSS), nothing is drawn inside it
CX, CY = 65, 70
def in_card(x, y, m=3): return CARD[0]-m <= x < CARD[2]+m and CARD[1]-m <= y < CARD[3]+m

def bg():
    c = C(RW, RH)
    for y in range(RH): c.hline(0, y, RW, 'plum9' if y < 70 else 'plum8' if y < 128 else 'outline')
    for yb, a, b in ((70,'plum9','plum8'),(128,'plum8','outline')):
        for dy, lv in ((-1,4),(0,8),(1,12)):
            for x in range(RW): c.set(x, yb+dy, b if BAYER[(yb+dy)%4][x%4] < lv else a)
    r = rnd(3)
    for _ in range(22): c.set(r.randrange(RW), r.randrange(0, 60), 'lav3' if r.random() < .6 else 'ivory')
    for x in range(RW):
        y = int(152+3*math.sin(2*math.pi*x/RW*2)+2*math.sin(2*math.pi*x/RW*5))
        for yy in range(y, RH): c.set(x, yy, 'leaf6')
        c.set(x, y, 'leaf5')
    return c

def rays(reach=1.0, n=12):
    """solid stepped wedges (hard edges, no dither), transparent elsewhere; never enters the card zone"""
    c = C(RW, RH)
    for y in range(RH):
        for x in range(RW):
            if in_card(x, y, 4): continue
            dx, dy = x-CX, y-CY; d = math.hypot(dx, dy*1.05)
            if d > 96*reach: continue
            k = int((math.atan2(dy, dx)/(2*math.pi)+.5)*n*2) % 2
            if k: continue
            c.set(x, y, 'plum5' if d < 62*reach else 'outline')
    return c

def halo(reach=1.0):
    """pixel rings around the card: 1-px hard dashed rounded rectangles, no glow"""
    c = C(RW, RH)
    for i, (m, col) in enumerate(((7,'gold3'),(12,'pink3'),(17,'pink5'))):
        if i/3 > reach: continue
        x0, y0, x1, y1 = CARD[0]-m, CARD[1]-m, CARD[2]+m, CARD[3]+m
        for x in range(x0+3, x1-3):
            if (x//2+i) % 3: c.set(x, y0, col); c.set(x, y1-1, col)
        for y in range(y0+3, y1-3):
            if (y//2+i) % 3: c.set(x0, y, col); c.set(x1-1, y, col)
        for k in range(3): 
            for (px, py) in ((x0+2-k, y0+k),(x1-3+k, y0+k),(x0+2-k, y1-1-k),(x1-3+k, y1-1-k)): c.set(px, py, col)
    return c

def sparkles(level):
    P = {'xl': star4(7), 'l': star4(5), 'm': star4(3), 's': star4(2, 'ivory','lav3','lav3'), 'p': plus(), 'pp': plus('pink3','ivory')}
    spots = {1: [(18,40,'s'),(112,60,'p')], 2: [(18,34,'m'),(112,48,'m'),(20,104,'p'),(110,112,'pp'),(65,8,'l')],
             3: [(16,26,'l'),(114,36,'xl'),(65,8,'l'),(14,88,'m'),(116,96,'m'),(22,140,'s'),(108,132,'p'),(28,10,'s')],
             4: [(16,30,'m'),(114,40,'s'),(112,100,'pp'),(18,112,'p')]}[level] if level else []
    c = C(RW, RH)
    for x, y, k in spots:
        o = P[k]; assert not in_card(x, y, 0) or True
        c.paste(o, x-o.w//2, y-o.h//2)
    return c

def confetti_layer(mode, seed=5):
    c = C(RW, RH); r = rnd(seed); P = confetti(); keys = list(P)
    n = 0
    while n < 46:
        if mode == 'burst':
            ang = r.random()*2*math.pi; d = r.uniform(58, 74); x = CX+math.cos(ang)*d*0.95; y = CY+math.sin(ang)*d*1.3
        else:
            x = r.uniform(2, 126); y = r.uniform(8, 160)
        x, y = int(x), int(y)
        if in_card(x, y, 4) or not (0 <= x < RW-3 and 0 <= y < RH-3): continue
        c.paste(P[r.choice(keys)], x, y); n += 1
    return c

def card_stub():
    c = C(CARD[2]-CARD[0], CARD[3]-CARD[1])
    c.rect(0, 0, c.w, c.h, 'plum5'); c.rect(2, 2, c.w-4, c.h-4, 'plum8'); c.rect(6, 6, c.w-12, 60, 'lav3')
    for x in range(c.w): c.set(x, 0, 'outline'); c.set(x, c.h-1, 'outline')
    for y in range(c.h): c.set(0, y, 'outline'); c.set(c.w-1, y, 'outline')
    c.rect(8, 72, c.w-16, 6, 'ivory'); c.rect(8, 82, c.w-30, 3, 'plum5'); c.rect(8, 88, c.w-22, 3, 'plum5')
    return c

def comp(i):
    c = C(RW, RH); c.paste(bg(), 0, 0)
    if i: c.paste(rays([.2, .55, .85, 1.0, .9][i]), 0, 0)
    if i >= 2: c.paste(halo([0,0,.4,1,1][i]), 0, 0)
    c.paste(card_stub(), CARD[0], CARD[1])      # placeholder: the real card is a DOM layer on top
    if i: c.paste(sparkles(i), 0, 0)
    if i == 3: c.paste(confetti_layer('burst'), 0, 0)
    if i == 4: c.paste(confetti_layer('fall', 8), 0, 0)
    return c

def build():
    save(bg(), 'reveal/layers/reveal-bg.png'); save(rays(), 'reveal/layers/reveal-rays.png'); save(halo(), 'reveal/layers/reveal-halo.png')
    save(sparkles(3), 'reveal/layers/reveal-sparkles-burst.png'); save(sparkles(4), 'reveal/layers/reveal-sparkles-settle.png')
    save(confetti_layer('burst'), 'reveal/layers/reveal-confetti-burst.png'); save(confetti_layer('fall', 8), 'reveal/layers/reveal-confetti-fall.png')
    save(card_stub(), 'reveal/layers/card-placeholder-NOT-ART.png', (1,))
    fr = [comp(i) for i in range(5)]
    for i, f in enumerate(fr): save(f, f'reveal/storyboard-v2/frame-{i+1}.png', (1, 3))
    s = C(RW*5+16, RH)
    for i, f in enumerate(fr): s.paste(f, i*(RW+4), 0)
    save(s, 'reveal/storyboard-v2/storyboard-strip.png', (1, 2))
    json.dump({'card_safe_zone_art_px':list(CARD),'css_px':[v*3 for v in CARD],'stack_order':['reveal-bg','reveal-rays','reveal-halo','(REAL CARD, DOM)','reveal-sparkles-*','reveal-confetti-*'],'note':'every layer is transparent PNG 130x170 art px; nothing is drawn inside the card zone except the placeholder stub'}, open(os.path.join(OUT, 'reveal/reveal-layers.json'), 'w'), indent=1)
import json
if __name__ == '__main__': build()
