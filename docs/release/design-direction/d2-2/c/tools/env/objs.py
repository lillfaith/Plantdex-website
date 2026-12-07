from lib import *
GR = ['leaf6','leaf5','leaf4','leaf3']          # dark foliage ramp
GM = ['leaf5','leaf4','leaf3','leaf2']
GL = ['leaf4','leaf3','leaf2','leaf1']

def finish(c, shadow_at=None, ol='outline'):
    c = pad(c, 2)
    outline(c, ol)
    if shadow_at:
        cx, cy, rx, ry = shadow_at; shadow(c, cx+2, cy+2, rx, ry)
    return c

# ---------- tiles (16x16, wrap) ----------
def tuft(c, x, y, big=False):
    c.set(x, y, 'leaf5'); c.set(x-1, y-1, 'leaf2'); c.set(x+1, y-1, 'leaf2'); c.set(x+1, y, 'leaf4')
    if big: c.set(x, y-1, 'leaf1'); c.set(x-1, y-2, 'leaf1')

def grass(variant):
    c = C(16, 16, wrap=True); r = rnd(100+variant)
    c.rect(0, 0, 16, 16, 'leaf3')
    for i in range(7):
        x, y = r.randrange(16), r.randrange(16); c.set(x, y, 'leaf2')
        if i % 2: c.set(x+1, y, 'leaf2')
    for i in range(3 + variant % 2): tuft(c, r.randrange(16), r.randrange(2, 16), big=(i == 0))
    for i in range(4): c.set(r.randrange(16), r.randrange(16), 'leaf4')
    if variant == 4:   # flowers
        for col, hi in (('pink3', 'ivory'), ('gold4', 'gold3'), ('ivory', 'cream2')):
            x, y = r.randrange(2, 14), r.randrange(2, 14); c.set(x, y, hi); c.set(x+1, y, col); c.set(x, y+1, col); c.set(x, y+2, 'leaf4')
    if variant == 5:   # clover patch
        for (x, y) in ((4,5),(7,7),(5,9)):
            c.set(x,y,'leaf2'); c.set(x+1,y,'leaf2'); c.set(x,y+1,'leaf4'); c.set(x+1,y+1,'leaf2')
        c.set(11, 11, 'ivory'); c.set(12, 11, 'cream2')
    return c

def hh(n): return (n*2654435761 >> 7) & 3

def path_tile(bits, kind='dirt', gv=0):
    """bits: N=1 E=2 S=4 W=8. Autotile of 16."""
    c = grass(gv).crop(0, 0, 16, 16)
    N, E, S, W = [bool(bits & b) for b in (1, 2, 4, 8)]
    m = set()
    lo, hi = 3, 12
    for y in range(16):
        for x in range(16):
            inn = lo <= x <= hi and lo <= y <= hi
            if inn:
                corner = (x in (lo, hi)) and (y in (lo, hi))
                if corner:
                    vx = N if y == lo else S; hz = W if x == lo else E
                    if not (vx or hz): inn = False
            j = hh(y) - 1 if hh(y) != 3 else 0
            jx = hh(x) - 1 if hh(x) != 3 else 0
            if N and y < lo and lo+j <= x <= hi+j: inn = True
            if S and y > hi and lo+j <= x <= hi+j: inn = True
            if W and x < lo and lo+jx <= y <= hi+jx: inn = True
            if E and x > hi and lo+jx <= y <= hi+jx: inn = True
            if inn: m.add((x, y))
    edge = lambda x, y, dx, dy: (x+dx, y+dy) not in m and 0 <= x+dx < 16 and 0 <= y+dy < 16 or ((x+dx, y+dy) not in m and not (0 <= x+dx < 16 and 0 <= y+dy < 16) and False)
    for (x, y) in m:
        if kind == 'dirt':
            col = 'earth2'
            if hh(x*7+y*3) == 0: col = 'earth1'
            if hh(x*5+y*11) == 3 and (x+y) % 3 == 0: col = 'earth3'
        else:
            row = y // 4; off = (row % 2)*4
            if y % 4 == 3 or (x+off) % 8 == 7: col = 'stone4'
            else:
                col = 'stone2'
                if y % 4 == 0 or (x+off) % 8 == 0: col = 'lav3'
        c.set(x, y, col)
    for (x, y) in m:   # lit lip top/left, shade bottom/right
        if (x, y-1) not in m and y > 0 or (x-1, y) not in m and x > 0:
            c.set(x, y, 'earth1' if kind == 'dirt' else 'lav3')
        elif (x, y+1) not in m and y < 15 or (x+1, y) not in m and x < 15:
            c.set(x, y, 'earth3' if kind == 'dirt' else 'stone4')
    for y in range(16):   # grass-side darkening where path casts (down-right) shade
        for x in range(16):
            if (x, y) not in m and ((x, y-1) in m or (x-1, y) in m):
                c.set(x, y, 'leaf4' if kind == 'dirt' else 'leaf5')
    return c

def bed_mask(w, h, shape, seed=1):
    m = set(); r = rnd(seed)
    ph = [r.random()*6.28 for _ in range(3)]
    for y in range(h):
        for x in range(w):
            nx = (x+.5-w/2)/(w/2); ny = (y+.5-h/2)/(h/2)
            wob = 1+0.05*math.sin(3*math.atan2(ny, nx)+ph[0])+0.04*math.sin(5*math.atan2(ny, nx)+ph[1])
            if shape == 'oval': d = nx**2+ny**2
            elif shape == 'round': d = (nx**2+ny**2)
            elif shape == 'long': d = (abs(nx)**3.0+abs(ny)**2.2)*1.05
            elif shape == 'kidney':
                d = nx**2+ny**2
                d2 = ((nx)**2/0.14+(ny+0.98)**2/0.12)
                if d2 < 1: d = 9
            elif shape == 'rrect': d = abs(nx)**6+abs(ny)**6
            elif shape == 'bean':
                d = abs(nx)**2.4+ (ny+0.12*math.cos(nx*2.2))**2*1.1
            if d*wob*wob <= 1: m.add((x, y))
    return m

def bed(w, h, shape='oval', seed=1, wall=3):
    """Raised soil bed seen 3/4: top surface + front wall. Returns padded outlined sprite w/ shadow."""
    top = bed_mask(w, h, shape, seed)
    c = C(w+8, h+wall+8); ox, oy = 4, 3; r = rnd(seed+50)
    wallpx = set()
    for (x, y) in top:
        for k in range(1, wall+1):
            if (x, y+k) not in top: wallpx.add((x, y+k))
    for (x, y) in wallpx:
        c.set(ox+x, oy+y, 'earth5' if (x, y+1) in wallpx or True else 'earth4')
    for (x, y) in wallpx:
        if (x, y-1) in top: c.set(ox+x, oy+y, 'earth4')       # first wall row, lit-ish
    for (x, y) in top:
        col = 'earth3'
        if (y % 4 == 1) and (x+(y//4)*2) % 8 < 5: col = 'earth4'   # furrows
        if hh((x%16)*13+(y%16)*7) == 0 and (x+y) % 2 == 0: col = 'earth2'    # clods
        c.set(ox+x, oy+y, col)
    for (x, y) in top:
        up = (x, y-1) not in top; lf = (x-1, y) not in top; dn = (x, y+1) not in top; rt = (x+1, y) not in top
        if up or lf: c.set(ox+x, oy+y, 'earth2')
        elif dn or rt: c.set(ox+x, oy+y, 'earth4')
    # grass fringe tufts on lit rim
    cols = [(x, y) for (x, y) in top if (x, y-1) not in top and r.random() < .28]
    for (x, y) in cols[::2]:
        c.set(ox+x, oy+y-1, 'leaf3')
    c = pad(c, 1); outline(c, 'earth5'); 
    # grounded shadow, offset down-right
    shadow(c, c.w/2+4, c.h-3, w/2, 3)
    c.surface = (ox+1+w//2, oy+1+h//2)   # sprite foot target
    return c

def flagstones():
    c = C(36, 18)
    for (x, y, w, h) in ((2,2,10,6),(14,6,10,6),(26,9,9,6)):
        sphere(c, x+w/2, y+h/2, w/2, h/2, ['stone4','stone4','stone2','lav3'])
    c = pad(c, 1); outline(c, 'stone4'); c = pad(c,1)
    for (x, y, w, h) in ((2,2,10,6),(14,6,10,6),(26,9,9,6)): shadow(c, x+w/2+3, y+h/2+3, w/2, h/2)
    return c

def rock(w, h, seed=3, moss=True):
    c = C(w+6, h+6); r = rnd(seed)
    sphere(c, 3+w*0.5, 3+h*0.55, w*0.5, h*0.5, ['outline','plum5','stone4','stone2'], rim=None)
    sphere(c, 3+w*0.32, 3+h*0.45, w*0.32, h*0.38, ['plum5','stone4','stone2','lav3'])
    if moss:
        for i in range(w//2):
            x = 3+r.randrange(int(w*.2), int(w*.8)); y = 3+r.randrange(0, max(2, h//3))
            if c.solid(x, y): c.set(x, y, 'leaf3'); c.set(x+1, y, 'leaf2') if c.solid(x+1,y) else None
    return finish(c, (3+w*.55, 3+h*.9, w*.55, 2.5))

def oak():
    c = C(54, 64); cx = 27
    # trunk
    for y in range(30, 58):
        wd = 3 if y < 44 else 3+(y-44)//3
        for dx in range(-wd, wd+1):
            col = 'earth3'
            if dx <= -wd+1: col = 'earth2'
            elif dx >= wd-1: col = 'earth4'
            if (y*3+dx) % 7 == 0 and abs(dx) < wd-1: col = 'earth4'
            c.set(cx+dx, y, col)
    for y in range(26, 36):   # forks
        c.set(cx-6-(36-y)//4, y, 'earth3'); c.set(cx+6+(36-y)//4, y, 'earth3')
    for lobes, ramp in ((((11,22,10,9),(43,22,10,9),(27,12,13,10),(20,15,10,9),(34,15,10,9)), GR),
                        (((14,26,9,7),(40,26,9,7),(27,20,11,9),(18,13,8,7),(37,13,8,7)), GM)):
        for (x, y, rx, ry) in lobes: sphere(c, x, y, rx, ry, ramp, rim='leaf6' if ramp is GM else None)
    for (x, y, rx, ry) in ((19,13,7,6),(33,12,7,6),(27,22,8,6),(12,24,6,5),(42,24,6,5)):
        sphere(c, x, y, rx, ry, GL, rim='leaf5')
    for x, y in ((14,10),(24,6),(36,9),(28,15)): c.set(x,y,'leaf1'); c.set(x+1,y,'leaf1')
    for y in range(31, 35):   # canopy shade on trunk top
        for dx in range(-3, 4):
            if c.get(cx+dx, y) in (rgb('earth3'), rgb('earth2')): c.set(cx+dx, y, 'earth4' if (dx+y) % 2 else 'earth5')
    return finish(c, (cx+3, 58, 17, 3.5))

def pine():
    c = C(30, 52); cx = 15
    c.rect(cx-1, 44, 3, 6, 'earth4'); c.vline(cx-1, 44, 6, 'earth3')
    for (ytop, hgt, hw) in ((2, 13, 6), (11, 14, 9), (21, 15, 12), (31, 15, 14)):
        for i in range(hgt):
            half = int(hw*(i+1)/hgt)
            for dx in range(-half, half+1):
                col = 'leaf4'
                if dx < -half*0.2: col = 'leaf3'
                if dx < -half*0.65: col = 'leaf2'
                if dx > half*0.35: col = 'leaf5'
                if i > hgt-3: col = 'leaf6' if dx > -half*0.4 else 'leaf5'
                if (i+dx) % 5 == 0 and i < hgt-3 and col == 'leaf4': col = 'leaf3'
                c.set(cx+dx, ytop+i, col)
            if i % 4 == 3 and half > 2: c.set(cx-half, ytop+i, 'leaf1')
    return finish(c, (cx+3, 50, 11, 3))

def shrub(blossom=False, w=22):
    c = C(w+4, 20); 
    for (x, y, rx, ry, ramp) in ((6,10,6,6,GR),(w-5,10,6,6,GR),(w/2,8,8,7,GM),(w/2-3,10,6,5,GL),(w/2+4,11,5,4,GL)):
        sphere(c, x, y, rx, ry, ramp, rim='leaf6')
    if blossom:
        for (x, y) in ((6,8),(10,5),(15,7),(w-4,9),(9,12),(14,11)):
            c.set(x, y, 'pink3'); c.set(x+1, y, 'pink5'); c.set(x, y-1, 'ivory')
    return finish(c, (w/2+2, 17, w/2, 3))

def hedge():
    c = C(16, 22, wrap=True)
    for y in range(8, 20):
        for x in range(16):
            col = 'leaf4' if y < 11 else 'leaf5' if y < 16 else 'leaf6'
            if y in (8, 9, 10) and (x % 8) < 4: col = 'leaf3'
            if hh(x*3+y*5) == 0 and y > 9 and y < 16: col = 'leaf3'
            c.set(x, y, col)
    for x0 in (4, 12): sphere(c, x0, 7, 5.5, 5, GM, rim='leaf5')
    for x0 in (4, 12): sphere(c, x0-1, 6, 3.5, 3, GL)
    for x in range(16): c.set(x, 19, 'leaf6')
    return c   # tiles horizontally; outline/shadow added in scene

def lavender():
    c = C(18, 24)
    for k, (x, top) in enumerate(((4,3),(9,0),(14,5))):
        for y in range(top, 21): c.set(x, y, 'leaf3')
        for i in range(8):
            y = top+i; col = ['plum5', 'lav4', 'lav3', 'lav4'][i % 4]
            c.set(x, y, col); c.set(x+(1 if i % 2 else -1), y, 'lav4' if i % 3 else 'plum5')
    for (x, y, rx, ry) in ((5,20,5,3),(12,20,5,3),(9,19,4,3)): sphere(c, x, y, rx, ry, GM)
    return finish(c, (10, 22, 8, 2.5))

def phlox():
    c = C(24, 18)
    for (x, y, rx, ry, ramp) in ((6,12,6,4,GR),(18,12,6,4,GR),(12,10,8,5,GM)): sphere(c, x, y, rx, ry, ramp)
    for (x, y) in ((6,6),(12,3),(18,6),(9,8),(15,8),(12,9),(4,10),(20,10)):
        c.set(x, y, 'ivory'); c.set(x-1, y, 'pink3'); c.set(x+1, y, 'pink3'); c.set(x, y-1, 'pink3'); c.set(x, y+1, 'pink5')
    return finish(c, (13, 16, 10, 2.5))

def daisy():
    c = C(22, 20)
    for (x, top) in ((5,7),(11,3),(17,8),(8,9)):
        c.vline(x, top+2, 14, 'leaf3')
        for dx, dy in ((-2,0),(2,0),(0,-2),(-1,-1),(1,-1),(-1,1),(1,1),(0,2)): pass
        for dx in (-2,-1,0,1,2):
            for dy in (-2,-1,0,1,2):
                if abs(dx)+abs(dy) in (2,3) and max(abs(dx),abs(dy)) <= 2: c.set(x+dx, top+dy, 'gold4' if dx+dy < 1 else 'gold5')
        c.rect(x-1, top-1, 3, 3, 'earth4'); c.set(x-1, top-1, 'earth3')
    for (x, y, rx, ry) in ((6,17,5,3),(15,17,5,3)): sphere(c, x, y, rx, ry, GM)
    return finish(c, (11, 19, 9, 2))

def fence_seg():
    c = C(16, 22, wrap=True)
    for y in (7, 14):
        c.hline(0, y, 16, 'earth2'); c.hline(0, y+1, 16, 'earth3'); c.hline(0, y+2, 16, 'earth4')
    for y in range(3, 20):   # post at x 0-2
        c.set(0, y, 'earth2'); c.set(1, y, 'earth3'); c.set(2, y, 'earth4')
    c.hline(0, 2, 3, 'earth1'); c.set(0,3,'earth1')
    for x in range(16): c.set(x, 19+0, 'leaf5') if False else None
    for x in range(16): c.set(x, 20, 'leaf5'); 
    return c

def lamp():
    c = C(14, 44); cx = 7
    c.rect(cx-1, 14, 3, 28, 'plum9'); c.vline(cx-1, 14, 28, 'plum5'); 
    c.rect(cx-3, 40, 7, 3, 'plum9'); c.hline(cx-3, 40, 7, 'plum5')
    c.rect(cx-3, 6, 7, 9, 'gold5'); c.rect(cx-2, 7, 5, 7, 'gold3'); c.rect(cx-1, 8, 3, 5, 'ivory'); c.set(cx, 10, 'cream2')
    c.hline(cx-4, 5, 9, 'plum9'); c.hline(cx-3, 4, 7, 'plum9'); c.hline(cx-1, 3, 3, 'plum9'); c.set(cx, 2, 'plum5')
    c.hline(cx-3, 15, 7, 'plum9')
    return finish(c, (cx, 43, 7, 2))

def lamp_pool():
    c = C(48, 22)
    for (x, y) in ellipse_mask(24, 11, 23, 10):
        nx, ny = (x-24)/23, (y-11)/10; d = nx*nx+ny*ny
        lv = 7 if d < .35 else 4 if d < .7 else 2
        if BAYER[y%4][x%4] < lv: c.set(x, y, 'gold3')
    return c

def sign():
    c = C(26, 34)
    c.rect(12, 18, 3, 14, 'earth3'); c.vline(12, 18, 14, 'earth2'); c.vline(14, 18, 14, 'earth4')
    c.rect(2, 4, 22, 14, 'earth2'); c.rect(3, 5, 20, 12, 'ivory'); c.hline(3, 16, 20, 'cream2'); c.hline(2, 17, 22, 'earth4')
    for i in range(7): c.set(5+i*2, 8, 'plum5'); 
    for i in range(5): c.set(7+i*2, 11, 'plum5')
    c.set(20, 8, 'pink5'); c.set(21, 8, 'pink3')
    return finish(c, (13, 31, 7, 2))

def sprout_placeholder():
    c = C(12, 12)
    c.vline(6, 5, 7, 'leaf3'); sphere(c, 3, 4, 3, 2, GL); sphere(c, 9, 3, 3, 2, GM)
    return finish(c)
