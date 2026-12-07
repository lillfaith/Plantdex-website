"""Larger, shaded flora (14-36 art px). Each returns a transparent canvas with plum-ish outline and a grounded shadow."""
from lib import *
GR = ['leaf6','leaf5','leaf4','leaf3']; GM = ['leaf5','leaf4','leaf3','leaf2']; GL = ['leaf4','leaf3','leaf2','leaf1']

def stem(c, x, y0, y1, lean=0, col='leaf3', hi='leaf2'):
    n = abs(y1-y0)
    for i in range(n+1):
        t = i/max(1, n); xx = x + round(lean*t*t); yy = y1-i if y1 > y0 else y1+i
        c.set(xx, yy, col)
        if i % 3 == 1: c.set(xx-1, yy, hi)
    return x+round(lean)

def leaf(c, x, y, d=1, ln=4, col='leaf3', hi='leaf2'):
    for i in range(ln):
        c.set(x+d*i, y-(i*i)//(ln+1)*(-1) if False else y+(i//2)*(-1), col)
        c.set(x+d*i, y+(i//2)*(-1)+1 if i > 0 else y, hi if i < ln-1 else col)

def bush_base(c, cx, cy, w, ramp=GM, rim='leaf6'):
    sphere(c, cx-w*.45, cy, w*.5, 3.2, GR, rim=rim); sphere(c, cx+w*.45, cy, w*.5, 3.2, GR, rim=rim); sphere(c, cx, cy-1, w*.55, 3.6, ramp, rim=rim)

def fin(c, ol_col='outline', sh=True, base=None):
    c = pad(c, 2); outline(c, ol_col)
    if sh:
        b = c.bbox(); shadow(c, (b[0]+b[2])/2+2, b[3]-1 if base is None else base, (b[2]-b[0])*.45, 2)
    return c

def lavender_l(seed=1, h=30):
    c = C(26, h+6)
    for x, ht, lean in ((5, h-8, -1), (10, h-2, 0), (15, h-5, 1), (20, h-10, 1), (8, h-14, -1)):
        stem(c, x, h+1, h+1-ht, 0, 'leaf3')
        top = h+1-ht
        for i in range(11):
            y = top+i*2
            w = 0 if i == 0 else 1
            for dx in range(-w, w+1): c.set(x+dx, y, 'lav3' if dx < 0 else 'lav4' if dx == 0 else 'plum5')
            c.set(x, y+1, 'lav4'); c.set(x+1 if i%2 else x-1, y+1, 'plum5' if i%2 else 'lav3')
    sphere(c, 8, h+1, 8, 4, GM, rim='leaf6'); sphere(c, 17, h+1, 8, 4, GM, rim='leaf6')
    return fin(c)

def phlox_l(seed=2):
    c = C(28, 24)
    sphere(c, 14, 15, 13, 7, GM, rim='leaf6'); sphere(c, 9, 14, 7, 5, GL, rim='leaf5')
    for (x, y) in ((6,12),(12,8),(19,10),(9,16),(17,15),(13,13),(23,15),(4,17),(21,19)):
        c.set(x, y, 'ivory'); c.set(x-1, y, 'pink3'); c.set(x+1, y, 'pink5'); c.set(x, y-1, 'pink1'); c.set(x, y+1, 'pink5')
    return fin(c)

def bloom_daisy(c, cx, cy, r, petal=('gold3','gold4','gold5'), centre=('earth3','earth4'), n=10):
    for k in range(n):
        a = 2*math.pi*k/n; 
        for t in range(2, r+1):
            x = cx+round(math.cos(a)*t); y = cy+round(math.sin(a)*t*0.9)
            lit = math.cos(a)*-0.6+math.sin(a)*-0.8
            c.set(x, y, petal[0] if lit > .3 else petal[1] if lit > -.4 else petal[2])
    sphere(c, cx, cy, 2.4, 2.2, [centre[1], centre[1], centre[0], centre[0]])

def rudbeckia_l(seed=3):
    c = C(28, 32)
    for x, ht, ry in ((7, 20, 4), (16, 28, 4), (22, 17, 3), (11, 12, 3)):
        top = 31-ht; stem(c, x, 30, top+3, 0); leaf(c, x+1, 24, 1, 5); leaf(c, x-1, 21, -1, 4)
        bloom_daisy(c, x, top, 5 if ht > 15 else 4)
    bush_base(c, 14, 30, 24)
    return fin(c)

def coneflower_l(seed=4, petal=('pink3','pink5','plum5'), h=30):
    c = C(28, h+4)
    for x, ht in ((8, h-10), (18, h)):
        top = h+2-ht; stem(c, x, h+1, top+3); leaf(c, x+1, h-6, 1, 5); leaf(c, x-1, h-10, -1, 4)
        for k in range(9):
            a = math.radians(-10+ (k-4)*40*0 + k*20 + 0)   # droop fan, lower hemisphere
            ang = math.radians(10 + k*20)
            for t in range(3, 8):
                xx = x+round(math.cos(ang)*t*(1 if k < 9 else 1)); 
                yy = top+round(math.sin(ang)*t*0.55)
                c.set(xx, yy, petal[0] if k < 4 else petal[1] if k < 7 else petal[2])
                c.set(2*x-xx, yy, petal[0] if k < 3 else petal[1])
        sphere(c, x, top-1, 3.6, 3.6, ['earth4','earth3','gold5','gold4'])
        c.set(x-1, top-2, 'gold3')
    bush_base(c, 13, h+1, 22)
    return fin(c)

def foxglove(seed=5, h=34):
    c = C(18, h+4)
    stem(c, 9, h+1, 3, 0, 'leaf3')
    for i, y in enumerate(range(4, h-8, 3)):
        side = 1 if i % 2 else -1; w = 2 if y > 10 else 1
        for dx in range(0, w+1): c.set(9+side*(1+dx), y, 'pink3' if dx == 0 else 'pink5'); 
        c.set(9+side*(1+w), y+1, 'pink5'); c.set(9+side, y, 'pink1'); c.set(9+side, y+1, 'ivory') if w > 1 else None
    for dx, ry in ((-5, 4), (5, 4)): sphere(c, 9+dx, h-1, 5, 3, GM, rim='leaf6')
    leaf(c, 11, h-6, 1, 5); leaf(c, 8, h-9, -1, 4)
    return fin(c)

def aster(seed=6):
    c = C(28, 24)
    sphere(c, 14, 16, 13, 7, GM, rim='leaf6')
    for (x, y) in ((5,13),(10,8),(17,10),(22,14),(8,17),(14,14),(19,18),(13,5),(4,18)):
        c.set(x, y, 'gold3'); c.set(x-1, y, 'lav3'); c.set(x+1, y, 'lav4'); c.set(x, y-1, 'lav3'); c.set(x, y+1, 'lav4'); c.set(x-1,y-1,'ivory'); c.set(x+1,y+1,'plum5')
    return fin(c)

def qal_l(seed=7, h=30):
    c = C(26, h+4)
    for x, ht in ((8, h-8), (18, h)):
        top = h+2-ht; stem(c, x, h+1, top+2, 0, 'leaf3'); leaf(c, x+1, h-5, 1, 5); leaf(c, x-1, h-8, -1, 4)
        sphere(c, x, top, 7, 3.4, ['lav3','ivory','ivory','cream2'])
        for k in range(8): c.set(x-5+k*1+(k%3), top-2+ (k%2)*2, 'ivory' if k%2 else 'cream2')
        c.set(x, top, 'pink3'); c.set(x+1, top, 'pink3')
    bush_base(c, 13, h+1, 20)
    return fin(c)

def goldenrod_l(seed=8, h=32):
    c = C(26, h+4)
    for x, ht, lean in ((8, h-6, -2), (18, h, 2)):
        top = h+2-ht; stem(c, x, h+1, top+3, lean, 'leaf3')
        for i in range(12):
            y = top+i; w = min(1+i//2, 4)
            for dx in range(-w, w+1):
                if (dx+i) % 2 == 0 or abs(dx) < 2: c.set(x+lean+dx+(i//5)*(1 if lean>0 else -1), y, 'gold3' if dx < 0 else 'gold4' if dx == 0 else 'gold5')
        leaf(c, x+1, h-5, 1, 5); leaf(c, x-1, h-8, -1, 4)
    bush_base(c, 13, h+1, 22)
    return fin(c)

def clover_l(seed=9):
    c = C(20, 16)
    bush_base(c, 10, 13, 16, GM)
    for (x, y, col) in ((5,7,'pink3'),(11,4,'pink3'),(15,8,'ivory')):
        stem(c, x, 12, y+2, 0); sphere(c, x, y, 2.6, 2.6, [{'pink3':'pink5','ivory':'cream2'}[col], col, col, 'pink1' if col=='pink3' else 'ivory'])
    return fin(c)

def fern_l(seed=10, h=22):
    c = C(h*2+2, h+3); cx = c.w//2; by = h+1
    for ang in (-75,-52,-28,-8,10,32,55,78):
        a = math.radians(ang); L = h*(1.05-abs(ang)/220)
        for t in range(int(L)):
            u = t/L; x = cx+math.sin(a)*t*1.15+u*u*math.sin(a)*4; y = by-math.cos(a)*t*.85-u*3+u*u*5
            c.set(x, y, 'leaf4' if ang > 0 else 'leaf3'); c.set(x, y-1, 'leaf2' if ang <= 0 else 'leaf3')
            if t > 2 and t % 2 == 0 and t < L-1:
                for d in (-1, 1): c.set(x+d*1, y+1, 'leaf2' if d < 0 else 'leaf4'); c.set(x+d*2, y+2, 'leaf3') if t % 4 == 0 else None
        c.set(cx+math.sin(a)*L*1.15+3*math.sin(a)*1, by-math.cos(a)*L*.85+2, 'leaf1')
    return fin(c)

def grass_l(seed=11, h=18):
    r = rnd(seed); c = C(22, h+3)
    for i in range(9):
        x = 4+i*2+r.randint(-1, 1); ht = r.randint(h//2, h); lean = r.choice([-3,-2,-1,0,1,2,3])
        stem(c, x, h+1, h+1-ht, lean, 'leaf3', 'leaf2'); stem(c, x+1, h+1, h+1-ht+2, lean, 'leaf4', 'leaf4')
        if ht > h*.7: c.set(x+lean, h+1-ht, 'leaf1')
    for i in range(0, 22): c.set(i, h+1, 'leaf4')
    return fin(c)

def poppy_free(): pass

FLORA = {'lavender':lavender_l,'phlox':phlox_l,'rudbeckia':rudbeckia_l,'coneflower':coneflower_l,'foxglove':foxglove,'aster':aster,'queen-annes-lace':qal_l,'goldenrod':goldenrod_l,'clover':clover_l,'fern':fern_l,'tall-grass':grass_l}
def build():
    sheet = C(20+sum(f().w+4 for f in FLORA.values()), 52)
    x = 4
    for k, f in FLORA.items():
        o = f(); save(o, f'flora/{k}.png'); sheet.paste(o, x, 50-o.h); x += o.w+4
    save(sheet, 'flora/flora-sheet.png', (1, 3))
if __name__ == '__main__': build()
