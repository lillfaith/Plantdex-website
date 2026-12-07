from lib import *
import objs
W, H = 130, 84

def band_fill(c, bands, h, x0=0, x1=W):
    """bands: [(colour, ystart)] with 3-row ordered dither on each boundary"""
    for y in range(h):
        k = max(i for i,(n,y0) in enumerate(bands) if y >= y0); c.hline(x0, y, x1-x0, bands[k][0])
    for (n0,_),(n1,yb) in zip(bands, bands[1:]):
        for dy, lv in ((-1,4),(0,8),(1,12)):
            y = yb+dy
            for x in range(x0, x1): c.set(x, y, n1 if BAYER[y%4][x%4] < lv else n0)

def ol(m, col='outline', sh=None):
    m = pad(m, 1); outline(m, col)
    if sh: shadow(m, *sh)
    return m
def put(c, m, x, yb, ax=None):
    c.paste(m, x-(m.w//2 if ax is None else ax), yb-m.h+1)

def ridge_fill(c, y0, amp, ph, colour, rim=None, h=H, harm=(1,3,7)):
    for x in range(W):
        y = int(y0+amp*math.sin(2*math.pi*harm[0]*x/W+ph)+amp*.5*math.sin(2*math.pi*harm[1]*x/W+ph*2)+amp*.25*math.sin(2*math.pi*harm[2]*x/W))
        for yy in range(y, h): c.set(x, yy, colour)
        if rim: c.set(x, y, rim)

def tree(h, crown, ramp, trunk=('earth3','earth4'), rim='leaf6', tw=3, seed=1):
    r = rnd(seed); c = C(int(crown*2.4), h)
    cx = c.w//2; th = int(h*.45)
    for y in range(h-th, h):
        for dx in range(-(tw//2), tw//2+1): c.set(cx+dx, y, trunk[0] if dx < tw//4 else trunk[1])
    for (dx, dy, k) in ((-.5,.55,.8),(.5,.55,.8),(0,.3,1.0),(-.3,.15,.75),(.35,.12,.7)):
        sphere(c, cx+dx*crown, crown*(1+dy*.6)*.8+1, crown*k, crown*k*.85, ramp, rim=rim)
    return c

def fern(h=14, seed=1, big=False):
    r = rnd(seed); c = C(h*2+4, h+3); cx = c.w//2; by = c.h-1
    for ang in (-70,-45,-20,0,20,45,70):
        L = h*(1.0 - abs(ang)/180)
        a = math.radians(ang)
        for t in range(int(L)):
            u = t/L; x = cx + math.sin(a)*t*1.1 + (u*u)*math.sin(a)*3; y = by - math.cos(a)*t*0.9 - u*2 + (u*u)*3
            c.set(x, y, 'leaf3' if ang < 10 else 'leaf4')
            if t % 2 == 1 and t < L-1:
                c.set(x-1, y+1, 'leaf2' if ang <= 0 else 'leaf4'); c.set(x+1, y+1, 'leaf3')
        c.set(cx+math.sin(a)*L*1.1, by-math.cos(a)*L*.9, 'leaf1')
    return c

def trillium():
    c = C(11, 12)
    c.vline(5, 6, 6, 'leaf3')
    for dx, dy in ((-3,5),(3,5),(0,7)): sphere(c, 5+dx, dy+1, 3, 2, ['leaf5','leaf4','leaf3','leaf2'])
    for dx, dy in ((-2,2),(2,2),(0,0)): c.set(5+dx, dy+1, 'ivory'); c.set(5+dx, dy+2, 'ivory'); c.set(5+dx, dy, 'ivory') if dy==0 else None
    c.set(5, 2, 'gold4'); c.set(5, 3, 'pink3')
    return c

def coneflower(h=14, petal=('pink5','pink3')):
    c = C(13, h+4); cx = 6; c.vline(cx, 5, h-1, 'leaf3'); c.set(cx-1, h-4, 'leaf3'); c.set(cx+1, h-6, 'leaf3'); c.set(cx-2,h-5,'leaf2')
    for dx, dy, col in ((-5,3,0),(-4,4,0),(-3,5,0),(5,3,1),(4,4,1),(3,5,1),(-2,4,0),(2,4,1)):
        c.set(cx+dx, dy, petal[col])
    for dx in (-4,-3,3,4): c.set(cx+dx, 3, petal[0] if dx<0 else petal[1])
    sphere(c, cx, 3, 3, 2.5, ['earth4','earth3','gold5','gold4'])
    return c

def rud(h=12):
    c = C(11, h+3); c.vline(5, 4, h-1, 'leaf3'); c.set(4, h-3, 'leaf2'); c.set(6, h-5, 'leaf3')
    for dx, dy in ((-3,1),(-2,0),(0,-1),(2,0),(3,1),(-3,3),(3,3),(-2,4),(2,4),(0,5),(-1,0),(1,0)): c.set(5+dx, 2+dy, 'gold4' if dx <= 0 else 'gold5')
    c.rect(4, 1, 3, 3, 'earth4'); c.set(4, 1, 'earth3'); return c

def cattail(h=24, seed=1):
    c = C(9, h); c.vline(4, 6, h-6, 'leaf3'); c.vline(2, 9, h-9, 'leaf2'); c.vline(6, 11, h-11, 'leaf4')
    c.vline(4, 1, 2, 'earth3'); c.rect(3, 3, 3, 8, 'earth3'); c.vline(3, 3, 8, 'earth2'); c.vline(5, 3, 8, 'earth4'); c.set(4, 0, 'earth4')
    return c

def lily(w=11, flower=True):
    c = C(w+2, 6); sphere(c, w/2+1, 3.2, w/2, 2.2, ['leaf4','leaf3','leaf2','leaf2'])
    for x in range(int(w/2)+1, w+2): 
        if c.get(x,3)[3]: c.set(x, 3, T) ; break
    if flower:
        c.set(w//2, 0, 'ivory'); c.set(w//2+1, 1, 'pink3'); c.set(w//2-1, 1, 'pink3'); c.set(w//2, 1, 'pink5'); c.set(w//2+1,0,'pink1')
    return c

def chicory(h=18):
    c = C(11, h); c.vline(5, 3, h-3, 'leaf3'); c.set(4, h-7, 'leaf3'); c.set(6, h-10, 'leaf3')
    for (x, y) in ((5,1),(3,4),(7,5),(5,8),(2,11),(8,11)):
        c.set(x,y,'ivory'); [c.set(x+dx,y+dy,'sky3') for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))]; c.set(x+1,y+1,'lav4')
    return c

def qal(h=18):
    c = C(15, h); c.vline(7, 6, h-6, 'leaf3'); c.set(6,h-6,'leaf3'); c.set(8,h-9,'leaf3')
    for (cx, cy, r) in ((7,4,6),):
        for (x,y) in ellipse_mask(cx, cy, r, 3.2): 
            if (x+y)%2==0 or (x-cx)**2+(y-cy)**2 < 6: c.set(x,y,'ivory')
    c.set(7,4,'pink3'); c.set(4,5,'cream2'); c.set(10,3,'cream2'); c.set(3,6,'ivory')
    return c

def goldenrod(h=20):
    c = C(15, h); c.vline(7, 5, h-5, 'leaf3'); c.set(6,h-5,'leaf3'); c.set(8,h-8,'leaf3')
    for i in range(10):
        y = 1+i; w = 1 + min(i, 3)
        for dx in range(-w, w+1):
            if (dx+i) % 2 == 0 or abs(dx) < 2: c.set(7+dx+ (i//3 if i>5 else 0), y, 'gold4' if dx <= 0 else 'gold5')
    c.set(5, 2, 'gold3'); c.set(6, 3, 'gold3'); return c

def plantain(h=12):
    c = C(15, h)
    for dx, ang in ((-5,-1),(5,1),(-3,-1),(3,1),(0,0)):
        for t in range(6): c.set(7+dx*0.6+ang*t*0.5, h-1-t*1.2, 'leaf3' if t<4 else 'leaf2')
    c.vline(7, 0, h-3, 'leaf4'); c.rect(6, 0, 3, 6, 'earth3') if False else None
    for y in range(0, 6): c.set(7, y, 'earth3'); c.set(8 if y%2 else 6, y, 'earth2')
    return c

def hollyhock(h=26):
    c = C(11, h); c.vline(5, 2, h-2, 'leaf3')
    for i, y in enumerate(range(2, h-6, 4)):
        for dx, dy in ((-1,0),(1,0),(0,-1),(0,1)): c.set(5+(dx*2 if i%2 else -dx*2) , y+dy, 'pink3')
        c.set(5+(2 if i%2 else -2), y, 'pink5')
        c.set(5+(2 if i%2 else -2)+ (1 if i%2 else -1) , y, 'pink3')
    for dx in (-2,2): sphere(c, 5+dx, h-3, 3, 2.3, ['leaf5','leaf4','leaf3','leaf2'])
    return c

def birdbath():
    c = C(18, 24)
    sphere(c, 9, 7, 8, 3, ['stone4','stone2','lav3','ivory']); c.rect(5, 6, 9, 2, 'sky2'); c.hline(6, 6, 7, 'sky3')
    c.rect(7, 9, 5, 11, 'stone2'); c.vline(7, 9, 11, 'lav3'); c.vline(11, 9, 11, 'stone4')
    sphere(c, 9, 21, 7, 2.4, ['stone4','stone4','stone2','lav3'])
    return c

def grass_tufts(c, r, y0, y1, n, ramp=('leaf5','leaf3','leaf2')):
    for _ in range(n):
        x = r.randrange(W); y = r.randint(y0, y1); s = 1+(y-y0)*3//max(1,(y1-y0))
        for k in range(s+1): c.set(x-k//2-1, y-k, ramp[1]); c.set(x+k//2+1, y-k, ramp[2] if k>1 else ramp[1])
        c.set(x, y, ramp[0]); c.set(x, y-1, ramp[0])

# ---------------- habitats ----------------
def woodland():
    c = C(W, H); r = rnd(31)
    band_fill(c, [('leaf6',0),('teal5',22),('leaf5',40)], H)
    # distant trunks (hazy) 
    for x in (8, 30, 55, 83, 108, 124):
        for y in range(0, 40): c.set(x, y, 'leaf5'); c.set(x+1, y, 'teal5')
    # canopy mass
    for x in range(0, W, 8): sphere(c, x+r.randint(-2,2), 2, 9, 8, ['leaf6','leaf6','leaf5','leaf4'])
    # light shafts: sparse dither diagonals
    for k, x0 in enumerate((26, 62, 95)):
        for y in range(6, 60):
            for dx in range(-2+ (y//30), 3+(y//12)):
                x = x0 + (y*5)//9 + dx
                if (x+y)%2==0 and BAYER[y%4][x%4] < 7-abs(dx): c.set(x, y, 'gold3' if y>30 or True else 'cream2')
    # floor
    for y in range(38, H):
        for x in range(W): c.set(x, y, 'earth3' if ((x//3+y)%7==0 and y>40) else 'earth4' if (y-38) < 18 else 'earth5')
    for x in range(W): 
        if BAYER[38%4][x%4] < 8: c.set(x, 38, 'leaf5')
    for _ in range(60): c.set(r.randrange(W), r.randint(40, H-1), r.choice(['earth3','earth3','earth2','leaf4','earth5']))
    for _ in range(14): x=r.randrange(W); y=r.randint(40, 66); c.set(x,y,'earth2'); c.set(x+1,y,'gold5')
    # mid trees
    put(c, ol(tree(46, 11, ['leaf6','leaf5','leaf4','leaf3'], ('earth3','earth4'), tw=6, seed=2), 'ink', (22, 44, 9, 2.5)), 26, 54)
    put(c, ol(tree(50, 12, ['leaf6','leaf5','leaf4','leaf4'], ('earth3','earth4'), tw=7, seed=3), 'ink', (22, 48, 9, 2.5)), 100, 56)
    put(c, ol(objs.rock(16, 10, 5), 'ink'), 62, 58)
    for x, y, s in ((42, 56, 1), (84, 52, 2), (14, 62, 3), (116, 64, 4)): put(c, ol(fern(12, s), 'ink', (8, 11, 7, 1.6)), x, y)
    for x, y in ((52, 66), (72, 64), (94, 68), (22, 70)): put(c, ol(trillium(), 'ink', (6,10,4,1.5)), x, y)
    put(c, ol(fern(20, 8), 'ink'), 10, 78); put(c, ol(fern(22, 9), 'ink'), 120, 79); put(c, ol(fern(16, 5), 'ink'), 66, 80)
    return c

def meadow():
    c = C(W, H); r = rnd(41)
    band_fill(c, [('sky3',0),('sky2',14),('ivory',27)], 34)
    for (cx, cy) in ((24,9),(88,6),(110,16)):
        for dx, dy, rx, ry in ((-6,1,6,2.5),(0,-1,7,3.5),(7,1,6,2.5)):
            for (x,y) in ellipse_mask(cx+dx, cy+dy, rx, ry):
                if y <= cy+2: c.set(x, y, 'ivory' if y <= cy else 'lav3')
    sphere(c, 106, 7, 5, 5, ['gold3','cream2','ivory','ivory'])
    ridge_fill(c, 28, 4, 0.5, 'teal3', 'sky2'); ridge_fill(c, 34, 3, 2.1, 'leaf3', 'leaf2', harm=(2,5,9))
    for y in range(40, H): c.hline(0, y, W, 'leaf3')
    band_fill_g = [('leaf3',36),('leaf2',50),('leaf3',64)]
    for y in range(36, H):
        k = max(i for i,(n,y0) in enumerate(band_fill_g) if y >= y0); c.hline(0, y, W, band_fill_g[k][0])
    for (n0,_),(n1,yb) in zip(band_fill_g, band_fill_g[1:]):
        for dy, lv in ((-1,4),(0,8),(1,12)):
            for x in range(W): c.set(x, yb+dy, n1 if BAYER[(yb+dy)%4][x%4] < lv else n0)
    grass_tufts(c, r, 38, H-1, 80)
    # distant flower dots
    for _ in range(40):
        x, y = r.randrange(W), r.randint(36, 50); c.set(x, y, r.choice(['gold4','pink3','lav3','ivory']))
    for x, y, h in ((18,52,10),(52,50,9),(92,54,11),(118,50,9)): put(c, ol(rud(h), 'leaf5'), x, y)
    for x, y, h in ((30,62,15),(72,60,14),(106,66,16)): put(c, ol(coneflower(h), 'leaf5', (6, h+2, 4, 1.4)), x, y)
    for x, y in ((8,70),(48,68),(88,72)): put(c, ol(rud(15), 'leaf5'), x, y)
    for x, y, h in ((60,76,20),(14,76,22),(120,76,21)): put(c, ol(coneflower(h, ('pink5','pink3')), 'leaf5'), x, y)
    for x in (4, 40, 78, 112): 
        for k in range(10): c.set(x+k//4, 76-k, 'leaf4'); c.set(x+1+k//4, 76-k, 'leaf5')
    return c

def wetland():
    c = C(W, H); r = rnd(51)
    band_fill(c, [('sky2',0),('ivory',16)], 28)
    ridge_fill(c, 24, 2, .3, 'teal3', 'sky2', harm=(2,4,9))
    for x, h in ((14,26),(46,22),(74,24),(108,27)):   # far willow-ish trees
        t = ol(tree(h, 7, ['teal5','leaf5','teal3','leaf3'], ('earth4','earth5'), rim='teal5', tw=2, seed=x), 'outline'); put(c, t, x, 30)
    for y in range(26, 32): c.hline(0, y, W, 'leaf5')
    for x in range(0, W, 3): c.set(x, 25, 'leaf4')
    # water
    for y in range(32, 60): c.hline(0, y, W, 'teal3' if y < 42 else 'teal5')
    for (n0,n1,yb) in (('teal3','teal5',42),):
        for dy, lv in ((-1,4),(0,8),(1,12)):
            for x in range(W): c.set(x, yb+dy, n1 if BAYER[(yb+dy)%4][x%4] < lv else n0)
    for _ in range(30):   # reflection dashes
        x, y = r.randrange(W), r.randint(30, 58); c.hline(x, y, r.randint(2, 6), 'sky2' if y < 42 else 'teal3')
    for x in range(0, W, 5): pass
    for x in (20, 46, 80, 100):   # tree reflections
        for y in range(32, 40): c.set(x+(y%3)-1, y, 'leaf5')
    # mud + bank
    for y in range(58, H): c.hline(0, y, W, 'earth3' if y < 66 else 'earth4')
    for x in range(W): 
        if BAYER[58%4][x%4] < 8: c.set(x, 58, 'earth3')
    grass_tufts(c, r, 59, 70, 24, ('leaf5','leaf3','leaf2'))
    for _ in range(40): c.set(r.randrange(W), r.randint(60, H-1), r.choice(['earth2','earth5','stone4']))
    for x, y, w in ((30,46,12),(52,52,9),(86,48,12),(104,55,10),(70,43,8)): put(c, lily(w), x, y)
    for x, y, h in ((6,62,34),(14,60,28),(112,62,32),(122,64,36),(104,61,26),(44,60,22)): put(c, ol(cattail(h, x), 'teal5', (4,h-1,3,1)), x, y)
    for x, y in ((64,64),(90,66),(26,68)):
        for k in range(14): c.set(x+(k//5), y-k, 'leaf3'); c.set(x+1+k//5, y-k, 'leaf4')
        for k in range(5): c.set(x+1+k//5, y-14-k, 'plum5' if k%2 else 'lav4'); c.set(x+2+k//5,y-14-k,'lav3')
    put(c, ol(objs.rock(14, 8, 9), 'ink'), 76, 70)
    return c

def wayside():
    c = C(W, H); r = rnd(61)
    band_fill(c, [('sky3',0),('sky2',12),('ivory',22)], 30)
    ridge_fill(c, 25, 3, 1.2, 'teal3', 'sky2'); 
    for x in range(W): 
        for y in range(30, 44): c.set(x, y, 'leaf3')
    for x, h in ((12,24),(96,28),(120,22)): put(c, ol(tree(h, 7, ['leaf5','leaf4','leaf3','leaf2'], seed=x, rim='leaf6'), 'leaf6'), x, 36)
    # fence posts + wire
    for x in range(8, W, 22):
        c.vline(x, 30, 12, 'earth3'); c.vline(x+1, 30, 12, 'earth4'); c.set(x, 30, 'earth2')
    for y in (33, 38): c.hline(0, y, W, 'plum5') 
    # road (asphalt), shoulder
    for y in range(46, 62): c.hline(0, y, W, 'stone4' if y < 58 else 'plum5')
    for y in range(58, 62): c.hline(0, y, W, 'plum5')
    for x in range(W): 
        if (x//10)%2==0: c.hline(x, 52, 1, 'gold3'); 
    for _ in range(40): c.set(r.randrange(W), r.randint(47, 57), 'plum5' if r.random()<.5 else 'stone2')
    c.hline(0, 46, W, 'stone2'); c.hline(0, 61, W, 'earth2')
    # gravel verge + grass
    for y in range(62, H): c.hline(0, y, W, 'earth2' if y < 66 else 'leaf3')
    for _ in range(40): c.set(r.randrange(W), r.randint(62, 66), r.choice(['earth1','earth3','stone2']))
    grass_tufts(c, r, 44, 45, 6); grass_tufts(c, r, 66, H-1, 50)
    for x, y, h in ((10,78,16),(48,80,18),(88,78,17),(118,80,15)): put(c, ol(chicory(h), 'leaf5'), x, y)
    for x, y, h in ((28,80,18),(70,82,20),(104,83,19)): put(c, ol(qal(h), 'leaf5'), x, y)
    for x, y, h in ((38,83,22),(96,79,20),(6,83,18)): put(c, ol(goldenrod(h), 'leaf5'), x, y)
    for x, y in ((58,81),(20,82),(80,83)): put(c, ol(plantain(), 'leaf5'), x, y)
    return c

def garden_day():
    c = C(W, H); r = rnd(71)
    band_fill(c, [('sky3',0),('sky2',12),('ivory',24)], 34)
    # hedge + picket fence at back
    for y in range(22, 40): c.hline(0, y, W, 'leaf5' if y > 28 else 'leaf4')
    for x in range(0, W, 9): sphere(c, x+4, 24, 6, 5, objs.GM, rim='leaf5')
    for x in range(0, W, 13): 
        for dy in range(10): c.set(x, 32+dy, 'ivory'); c.set(x+1, 32+dy, 'cream2'); c.set(x+2,32+dy,'stone2')
        c.set(x+1, 31, 'ivory')
    c.hline(0, 35, W, 'cream2'); c.hline(0, 40, W, 'stone2')
    # lawn
    for y in range(42, H): c.hline(0, y, W, 'leaf3' if y < 56 else 'leaf2')
    for dy, lv in ((-1,4),(0,8),(1,12)):
        for x in range(W): c.set(x, 56+dy, 'leaf2' if BAYER[(56+dy)%4][x%4] < lv else 'leaf3')
    grass_tufts(c, r, 44, H-1, 50)
    # raised mulch bed with planting, left & centre
    bd = objs.bed(84, 22, 'long', 4); c.paste(bd, 4, 44)
    for x, y, f in ((14,57,objs.lavender()),(34,58,objs.phlox()),(98-30,58,objs.daisy())): c.paste(f, x-f.w//2, y-f.h+2)
    for x, y, h in ((12,52,26),(62,52,28),(88,52,24)): put(c, ol(hollyhock(h), 'leaf5'), x, y)
    put(c, ol(birdbath(), 'outline', (9,22,8,2)), 100, 60)
    # flagstone path in fg
    for k in range(4):
        x = 10 + k*28 + (k%2)*6; y = 66 + (k%2)*3
        s = C(18, 8); sphere(s, 9, 4, 8, 3.2, ['stone4','stone4','stone2','lav3']); s = ol(s, 'stone4', (11,6,8,2.2)); c.paste(s, x, y+4)
    for x, y in ((6,68),(76,70),(120,66)): put(c, ol(objs.phlox(), 'leaf5'), x, y+8)
    put(c, ol(objs.lavender(), 'leaf5'), 60, 82); put(c, ol(objs.daisy(), 'leaf5'), 114, 83)
    return c

HABS = {'woodland': woodland, 'meadow': meadow, 'wetland': wetland, 'wayside': wayside, 'garden': garden_day}
def build():
    for k, f in HABS.items(): save(f(), f'habitats/habitat-{k}.png')
if __name__ == '__main__':
    build()
    sheet = C(W*3+8, H*2+4)
    for i, (k, f) in enumerate(HABS.items()): sheet.paste(f(), (i%3)*(W+4), (i//3)*(H+4))
    save(sheet, 'habitats/_sheet.png', (3,))
