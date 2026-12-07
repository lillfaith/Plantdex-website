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

# ---------------- habitats (v2: flora set, three planes, per-habitat light) ----------------
import flora as F
def haze(c, y0, y1, col, lv=6):
    for y in range(y0, y1):
        for x in range(W):
            if c.solid(x, y) and BAYER[y%4][x%4] < lv: c.set(x, y, col)

def broadleaf(h, crown, seed, ramps, trunk=('earth2','earth3','earth4'), tw=5, moss=False, ol_col='ink'):
    r = rnd(seed); c = C(int(crown*2.8), h); cx = c.w//2; th = int(h*.5)
    for y in range(h-th, h):
        wd = tw//2 + (1 if y > h-5 else 0) + (1 if y > h-3 else 0)
        for dx in range(-wd, wd+1):
            col = trunk[0] if dx == -wd else trunk[2] if dx >= wd-1 else trunk[1]
            if (y*3+dx) % 7 == 0 and abs(dx) < wd: col = trunk[2]
            if moss and dx < 0 and (y+dx) % 3 == 0: col = 'leaf3'
            c.set(cx+dx, y, col)
    for k, (dx, dy, sc) in enumerate(((-.55,.62,.75),(.55,.6,.75),(0,.35,.95),(-.3,.16,.8),(.32,.14,.78))):
        sphere(c, cx+dx*crown, crown*(.9+dy*.55)+1, crown*sc, crown*sc*.82, ramps[0], rim=ramps[3])
    for dx, dy, sc in ((-.4,.5,.6),(.45,.45,.6),(0,.2,.7),(-.1,.8,.5)):
        sphere(c, cx+dx*crown, crown*(.9+dy*.5), crown*sc, crown*sc*.8, ramps[1], rim=ramps[3])
    sphere(c, cx-crown*.28, crown*.7, crown*.42, crown*.34, ramps[2])
    c = pad(c, 1); outline(c, ol_col); return c

def birch(h, seed):
    c = C(26, h); cx = 13
    for y in range(h//3, h):
        for dx in (-1, 0, 1): c.set(cx+dx, y, 'ivory' if dx < 1 else 'stone2')
        if (y*5) % 7 < 2: c.set(cx, y, 'outline'); c.set(cx-1, y, 'outline') if y%2 else None
    for dx, dy, rx, ry in ((-6,h//4,6,7),(5,h//4+1,6,7),(0,h//6,7,8)):
        sphere(c, cx+dx, dy+5, rx, ry, ['leaf4','leaf3','leaf2','leaf1'], rim='leaf5')
    c = pad(c, 1); outline(c, 'leaf6'); return c

def willow(h, seed):
    r = rnd(seed); c = C(36, h); cx = 18
    for y in range(h//3, h):
        for dx in range(-2, 3): c.set(cx+dx, y, 'earth3' if dx < 1 else 'earth4')
    for dx, dy, rx, ry in ((-8,8,9,6),(8,8,9,6),(0,5,11,7)): sphere(c, cx+dx, dy+4, rx, ry, ['leaf5','leaf4','leaf3','leaf2'], rim='teal5')
    for i in range(14):
        x = cx-14+i*2+r.randint(0,1); ln = r.randint(h//3, h//2+4)
        for k in range(ln): c.set(x, 14+k, 'leaf3' if k % 3 else 'leaf2' if i%2 else 'leaf4')
    c = pad(c, 1); outline(c, 'teal5'); return c

def logpile():
    c = C(30, 10); 
    for y in range(2, 9):
        for x in range(1, 28): c.set(x, y, 'earth3' if y < 5 else 'earth4')
    c.hline(1, 2, 27, 'earth2'); 
    for x in range(2, 26, 5): c.set(x, 5, 'earth5'); c.set(x+1, 4, 'earth5')
    for x in (4, 12, 21): c.set(x, 2, 'leaf3'); c.set(x+1, 2, 'leaf2'); c.set(x+1, 1, 'leaf3')
    sphere(c, 28, 5, 2, 3.5, ['earth4','earth3','earth2','earth1'])
    c = pad(c, 1); outline(c, 'ink'); shadow(c, 18, 11, 14, 2); return c

def woodland():
    c = C(W, H); r = rnd(31)
    band_fill(c, [('leaf6',0),('teal5',26),('leaf5',44)], H)
    for x in (6, 24, 48, 70, 92, 114):   # hazy far trunks
        for y in range(0, 46):
            c.set(x, y, 'teal5'); c.set(x+1, y, 'leaf5'); c.set(x+2, y, 'teal5' if y%2 else 'leaf6')
    haze(c, 0, 46, 'teal3', 1)
    for x in range(-4, W+8, 9): sphere(c, x+r.randint(-2,2), 1, 10, 9, ['leaf6','leaf6','leaf5','leaf4'])
    # light shafts: three, brighter near the floor, with pools
    for x0, k in ((24, 1), (66, 1), (98, 1)):
        for y in range(6, 62):
            for dx in range(-1-(y//18), 2+(y//9)):
                x = x0+(y*5)//8+dx
                if BAYER[y%4][x%4] < 5 - abs(dx)//2: c.set(x, y, 'gold3' if y > 22 else 'cream2')
    for y in range(44, H):
        for x in range(W): c.set(x, y, 'earth4' if y < 66 else 'earth5')
    for dy, lv in ((-1,4),(0,8),(1,12)):
        for x in range(W): c.set(x, 44+dy, 'earth4' if BAYER[(44+dy)%4][x%4] < lv else 'leaf5')
    for _ in range(90): c.set(r.randrange(W), r.randint(46, H-1), r.choice(['earth3','earth3','earth2','leaf4','earth5','gold5']))
    for (cx, cy) in ((44, 60), (88, 66), (110, 58)):    # light pools on the floor
        for (x, y) in ellipse_mask(cx, cy, 10, 3):
            if BAYER[y%4][x%4] < 6: c.set(x, y, 'gold5' if (x+y)%3 else 'gold3')
    put(c, broadleaf(62, 14, 2, (['leaf6','leaf5','leaf4','leaf3'],['leaf5','leaf4','leaf3','leaf2'],['leaf4','leaf3','leaf2','leaf1'],'leaf6'), ('earth3','earth4','earth5'), tw=7, moss=True), 24, 66)
    put(c, broadleaf(66, 15, 3, (['leaf6','leaf5','leaf4','leaf4'],['leaf5','leaf4','leaf3','leaf3'],['leaf4','leaf3','leaf3','leaf2'],'leaf6'), ('earth3','earth4','earth5'), tw=8, moss=True), 104, 68)
    shadow(c, 32, 68, 14, 2.4); shadow(c, 112, 70, 14, 2.4)
    put(c, logpile(), 70, 66)
    put(c, ol(objs.rock(16, 10, 5), 'ink', (10,10,9,2)), 52, 72)
    for x, y, h in ((46, 72, 12), (84, 74, 14), (10, 84, 22), (122, 84, 24)): put(c, F.fern_l(x, h), x, y)
    for x, y in ((58, 80), (96, 80), (30, 81), (72, 83)): put(c, ol(trillium(), 'ink', (6,10,4,1.5)), x, y)
    return c

def meadow():
    c = C(W, H); r = rnd(41)
    band_fill(c, [('sky3',0),('sky2',10),('ivory',22),('cream2',31)], 36)
    for (cx, cy, sc) in ((22,9,1),(90,6,1.2),(112,18,.8)):
        for dx, dy, rx, ry in ((-6,1,6,2.5),(0,-1,7,3.5),(7,1,6,2.5)):
            for (x,y) in ellipse_mask(cx+dx*sc, cy+dy, rx*sc, ry):
                if y <= cy+2: c.set(x, y, 'ivory' if y <= cy else 'lav3')
    sphere(c, 106, 20, 6, 6, ['gold3','cream2','ivory','ivory'])
    ridge_fill(c, 29, 4, 0.5, 'teal3', 'sky2'); haze(c, 24, 40, 'sky2', 2)
    ridge_fill(c, 35, 3, 2.1, 'leaf3', 'leaf2', harm=(2,5,9)); haze(c, 33, 44, 'teal3', 2)
    for x, h in ((12,9),(30,7),(70,10),(100,8)): put(c, ol(broadleaf(h+6, 4, x, (['leaf5','leaf4','leaf3','leaf3'],['leaf4','leaf3','leaf2','leaf2'],['leaf3','leaf2','leaf2','leaf1'],'leaf5'), tw=1, ol_col='leaf6'), 'leaf6'), x, 42)
    gb = [('leaf3',40),('leaf2',54),('leaf3',68)]
    for y in range(40, H):
        k = max(i for i,(n,y0) in enumerate(gb) if y >= y0); c.hline(0, y, W, gb[k][0])
    for (n0,_),(n1,yb) in zip(gb, gb[1:]):
        for dy, lv in ((-1,4),(0,8),(1,12)):
            for x in range(W): c.set(x, yb+dy, n1 if BAYER[(yb+dy)%4][x%4] < lv else n0)
    grass_tufts(c, r, 42, H-1, 90)
    for _ in range(50):
        x, y = r.randrange(W), r.randint(40, 56); c.set(x, y, r.choice(['gold4','pink3','lav3','ivory']))
    far = [F.goldenrod_l(1, 12), F.aster(1)]
    for x, y in ((14,50),(44,48),(76,50),(106,49),(124,52)): put(c, far[x%2], x, y)
    mid = [(F.rudbeckia_l(2), 30), (F.coneflower_l(3, h=20), 78), (F.aster(6), 54), (F.clover_l(5), 104)]
    for o, x in mid: put(c, o, x, 66 + (x % 5))
    nr = [(F.coneflower_l(7, h=32), 14), (F.coneflower_l(9, ('ivory','lav3','plum5'), 30), 64), (F.goldenrod_l(10, 30), 116), (F.grass_l(3, 22), 38), (F.grass_l(4, 20), 90)]
    for o, x in nr: put(c, o, x, 83)
    return c

def pickerel():
    c = C(14, 20); F.stem(c, 6, 19, 8, 0, 'leaf3'); sphere(c, 4, 14, 4, 3, F.GM); sphere(c, 9, 13, 4, 3, F.GR)
    for i in range(5): c.set(6, 7-i if False else 3+i*1, 'lav3'); c.set(5+(i%2)*2, 3+i, 'lav4'); c.set(6, 3+i, 'plum5' if i%2 else 'lav3')
    c = pad(c, 1); outline(c, 'teal5'); return c

def wetland():
    c = C(W, H); r = rnd(51)
    band_fill(c, [('lav3',0),('pink1',12),('ivory',22),('sky2',30)], 36)
    ridge_fill(c, 28, 2, .3, 'teal3', 'lav3', harm=(2,4,9)); haze(c, 22, 40, 'sky2', 2)
    for y in range(30, 36): c.hline(0, y, W, 'leaf5')
    for x in range(0, W, 3): c.set(x, 29, 'leaf4')
    for x, h in ((12,38),(110,40)): put(c, willow(h, x), x, 36)
    for x, h in ((44,20),(60,17),(80,22)): put(c, ol(broadleaf(h, 5, x, (['teal5','leaf5','teal3','leaf4'],['leaf5','teal3','leaf3','leaf3'],['teal3','leaf3','leaf2','leaf2'],'teal5'), tw=1, ol_col='teal5'), 'teal5'), x, 36)
    for y in range(36, 62): c.hline(0, y, W, 'teal3' if y < 46 else 'teal5')
    for dy, lv in ((-1,4),(0,8),(1,12)):
        for x in range(W): c.set(x, 46+dy, 'teal5' if BAYER[(46+dy)%4][x%4] < lv else 'teal3')
    for x in (12, 110):   # willow reflections: broken vertical strokes
        for y in range(38, 52):
            for dx in range(-8, 9, 2):
                if (y+dx) % 3 == 0: c.set(x+dx, y, 'leaf5' if y > 44 else 'leaf4')
    for _ in range(36): x, y = r.randrange(W), r.randint(38, 60); c.hline(x, y, r.randint(2, 7), 'sky2' if y < 48 else 'teal3')
    for y in range(60, H): c.hline(0, y, W, 'earth3' if y < 68 else 'earth4')
    for dy, lv in ((-1,4),(0,8),(1,12)):
        for x in range(W): c.set(x, 61+dy, 'earth3' if BAYER[(61+dy)%4][x%4] < lv else 'teal5')
    grass_tufts(c, r, 61, 74, 30)
    for _ in range(50): c.set(r.randrange(W), r.randint(62, H-1), r.choice(['earth2','earth5','stone4']))
    for x, y, w in ((26,48,12),(50,54,10),(84,50,13),(106,57,10),(68,45,8),(38,58,9)): put(c, lily(w), x, y)
    for x, y in ((8,66),(20,64),(110,66),(122,68),(98,63)):
        for k in range(2): put(c, ol(cattail(r.randint(22,32), x+k), 'teal5', (4,20,3,1)), x+k*6-3, y+(k%2))
    for x, y in ((64,66),(92,69),(26,70)): put(c, pickerel(), x, y)
    put(c, ol(objs.rock(16, 9, 9), 'ink', (10,9,8,2)), 76, 74); 
    for x, y in ((56,80),(86,82),(30,82),(116,82)): put(c, F.grass_l(x, 18), x, y)
    return c

def pole(h):
    c = C(7, h); c.vline(3, 0, h, 'earth3'); c.vline(2, 0, h, 'earth2'); c.vline(4, 0, h, 'earth4'); c.hline(0, 4, 7, 'earth3'); c.hline(1, 9, 5, 'earth3')
    for x in (0, 6): c.set(x, 3, 'stone2')
    return ol(c, 'ink')

def wayside():
    c = C(W, H); r = rnd(61)
    band_fill(c, [('sky3',0),('sky2',14),('ivory',24)], 32)
    for (cx, cy) in ((28,10),(88,14)):
        for dx, dy, rx, ry in ((-7,1,7,2.5),(0,-1,8,3.5),(8,1,6,2.5)):
            for (x,y) in ellipse_mask(cx+dx, cy+dy, rx, ry):
                if y <= cy+2: c.set(x, y, 'ivory' if y <= cy else 'lav3')
    ridge_fill(c, 27, 3, 1.2, 'teal3', 'sky2'); haze(c, 25, 34, 'sky2', 2)
    for y in range(32, 46): c.hline(0, y, W, 'leaf3' if y > 36 else 'leaf4')
    for x, h in ((10,30),(36,24),(96,32),(122,26)): put(c, broadleaf(h, 7, x, (['leaf5','leaf4','leaf3','leaf3'],['leaf4','leaf3','leaf2','leaf2'],['leaf3','leaf2','leaf1','leaf1'],'leaf5'), tw=3, ol_col='leaf6'), x, 40)
    for x in range(8, W, 20):   # fence
        c.vline(x, 32, 13, 'earth3'); c.vline(x+1, 32, 13, 'earth4'); c.set(x, 32, 'earth2')
    for y in (35, 41): c.hline(0, y, W, 'plum5')
    put(c, pole(40), 70, 46); c.line(73, 28, 120, 30, 'outline') ; c.line(67, 28, 10, 30, 'outline')
    for y in range(46, 62): c.hline(0, y, W, 'stone4' if y < 58 else 'plum5')
    c.hline(0, 46, W, 'stone2'); c.hline(0, 61, W, 'earth2')
    for x in range(W):
        if (x//9)%2==0: c.set(x, 52, 'gold3'); c.set(x, 53, 'gold3') if False else None
    for _ in range(50): c.set(r.randrange(W), r.randint(47, 57), 'plum5' if r.random()<.5 else 'stone2')
    for y in range(62, H): c.hline(0, y, W, 'earth2' if y < 66 else 'leaf3')
    for _ in range(46): c.set(r.randrange(W), r.randint(62, 66), r.choice(['earth1','earth3','stone2','stone4']))
    grass_tufts(c, r, 66, H-1, 60)
    for o, x, y in ((F.goldenrod_l(4, 20), 72, 71), (F.aster(5), 112, 74),
                    (F.qal_l(6, 34), 28, 83), (F.goldenrod_l(7, 34), 62, 83), (F.coneflower_l(8, ('lav3','lav4','plum5'), 34), 96, 83), (F.clover_l(9), 8, 83), (F.grass_l(5, 18), 124, 83)): put(c, o, x, y)
    return c

def arch():
    c = C(34, 40)
    for x in (4, 28):
        c.vline(x, 14, 26, 'earth3'); c.vline(x+1, 14, 26, 'earth4'); c.vline(x-1, 14, 26, 'earth2')
    for x in range(4, 30):
        yy = 8 + int(((x-16)/12)**2*6); c.set(x, yy, 'earth3'); c.set(x, yy+1, 'earth4')
    for x in range(2, 32):
        yy = 7 + int(((x-16)/12)**2*6)
        for k in range(0, 3): c.set(x, yy+k, 'leaf4' if (x+k)%3 else 'leaf3')
    for (x, y) in ((6,10),(11,6),(17,5),(23,7),(28,11),(4,20),(29,22),(7,28),(27,30),(14,8),(20,9),(5,16),(30,17)):
        c.set(x, y, 'pink5'); c.set(x+1, y, 'pink3'); c.set(x, y-1, 'pink1')
    return ol(c, 'leaf6')

def garden_day():
    c = C(W, H); r = rnd(71)
    band_fill(c, [('sky3',0),('sky2',10),('ivory',22)], 30)
    for y in range(20, 40): c.hline(0, y, W, 'leaf5' if y > 28 else 'leaf4')
    for x in range(0, W, 9): sphere(c, x+4, 22, 6, 5, objs.GM, rim='leaf5')
    for x in range(0, W, 12):
        for dy in range(11): c.set(x, 30+dy, 'ivory'); c.set(x+1, 30+dy, 'cream2'); c.set(x+2, 30+dy, 'stone2')
        c.set(x+1, 29, 'ivory'); c.set(x, 30, 'ivory'); c.set(x+2, 30, 'stone2')
    c.hline(0, 33, W, 'cream2'); c.hline(0, 38, W, 'stone2')
    for y in range(42, H): c.hline(0, y, W, 'leaf3' if y < 58 else 'leaf2')
    for dy, lv in ((-1,4),(0,8),(1,12)):
        for x in range(W): c.set(x, 58+dy, 'leaf2' if BAYER[(58+dy)%4][x%4] < lv else 'leaf3')
    grass_tufts(c, r, 44, H-1, 56)
    put(c, arch(), 100, 54)
    # timber-edged raised bed with a mulch top
    bd = C(88, 26)
    for y in range(4, 22):
        for x in range(2, 86): bd.set(x, y, 'earth4' if (x+y*3)%11 else 'earth3')
    bd.hline(1, 3, 86, 'earth1'); bd.hline(1, 4, 86, 'earth2'); 
    for y in range(22, 25):
        for x in range(1, 87): bd.set(x, y, 'earth3' if y < 24 else 'earth5')
    bd.vline(1, 3, 22, 'earth2'); bd.vline(86, 3, 22, 'earth4')
    for x in range(8, 86, 14): bd.set(x, 23, 'earth5'); bd.set(x, 22, 'earth4')
    bd = pad(bd, 1); outline(bd, 'earth5'); shadow(bd, 46, 27, 42, 2.4)
    c.paste(bd, 4, 52)
    for o, x, y in ((F.lavender_l(3, 22), 16, 68), (F.foxglove(4, 30), 30, 68), (F.phlox_l(), 44, 70), (F.rudbeckia_l(5), 60, 70), (F.foxglove(6, 26), 74, 68), (F.lavender_l(7, 24), 84, 69)): put(c, o, x, y)
    put(c, ol(birdbath(), 'outline', (9,22,8,2)), 108, 74)
    for k in range(5):   # flagstone path, front, slightly curving
        x = 8 + k*22 + (k%2)*4; y = 76 + (k%2)*2
        s = C(20, 9); sphere(s, 10, 4.5, 9, 3.6, ['stone4','stone4','stone2','lav3']); s = ol(s, 'stone4', (12,6,9,2.3)); c.paste(s, x, y)
    for o, x, y in ((F.aster(8), 12, 84), (F.clover_l(2), 118, 83), (F.grass_l(7, 14), 64, 84)): put(c, o, x, y)
    return c

HABS = {'woodland': woodland, 'meadow': meadow, 'wetland': wetland, 'wayside': wayside, 'garden': garden_day}
def build():
    for k, f in HABS.items(): save(f(), f'habitats/habitat-{k}.png')
if __name__ == '__main__':
    build()
    sheet = C(W*3+8, H*2+4)
    for i, (k, f) in enumerate(HABS.items()): sheet.paste(f(), (i%3)*(W+4), (i//3)*(H+4))
    save(sheet, 'habitats/_sheet.png', (3,))
