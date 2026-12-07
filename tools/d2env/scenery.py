from lib import *
W = 130
def ridge(x, ph, a, harm):
    return sum(amp*math.sin(2*math.pi*(k*x/W)+ph*k) for k, amp in harm) 

def sky():
    c = C(W, 110, wrap=True)
    bands = [('plum9',0),('plum8',24),('outline',44),('plum5',62),('lav4',78),('pink3',92),('gold3',104)]
    for y in range(110):
        k = max(i for i,(n,y0) in enumerate(bands) if y >= y0); c.hline(0, y, W, bands[k][0])
    for (n0,_),(n1,yb) in zip(bands, bands[1:]):
        for dy, lv in ((-1,4),(0,8),(1,12)):
            y = yb+dy
            for x in range(W): c.set(x, y, n1 if BAYER[y%4][x%4] < lv else n0)
    r = rnd(7)
    for i in range(44):
        x = r.randrange(W); y = int(r.random()**1.6*66)+1
        if i % 9 == 0:
            c.set(x,y,'ivory'); [c.set(x+dx,y+dy,'lav3') for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))]
        else: c.set(x, y, 'ivory' if i%3 else 'lav3')
    # moon: lit sphere, hand craters
    sphere(c, 98, 26, 7, 7, ['gold3','gold3','cream2','ivory'])
    for (x,y) in ((96,23),(100,27),(97,29)): c.set(x,y,'gold3'); c.set(x+1,y,'gold3')
    # clouds: flat-bottomed, lit top rim (pink), shaded base
    def cloud(cx, cy, lobes):
        m = set()
        for dx, dy, rx, ry in lobes: m |= ellipse_mask(cx+dx, cy+dy, rx, ry)
        m = {(x,y) for (x,y) in m if y <= cy+3}
        for (x,y) in m:
            col = 'plum5'
            if (x,y-1) not in m or (x,y-2) not in m and (x-1,y-1) not in m: col = 'pink3'
            if (x,y+1) not in m: col = 'outline'
            elif (x,y+2) not in m and (x+y)%2==0: col = 'outline'
            c.set(x,y,col)
    cloud(30, 52, [(-9,0,8,3),(0,-2,9,5),(10,0,8,3)])
    cloud(80, 64, [(-7,0,7,2),(2,-2,8,4),(11,0,5,2)])
    cloud(112, 46, [(-4,0,6,2),(3,-1,6,3)])
    cloud(6, 70, [(-3,0,6,2),(4,-1,6,3)])
    return c

def hills():
    c = C(W, 40, wrap=True)
    for x in range(W):
        y1 = int(13+4*math.sin(2*math.pi*x/W+1.0)+2.4*math.sin(2*math.pi*3*x/W+.4)+1.2*math.sin(2*math.pi*7*x/W))
        for y in range(y1, 40): c.set(x, y, 'plum5')
        c.set(x, y1, 'lav4')
        if math.sin(2*math.pi*x/W+1.0)*4+2.4*math.sin(2*math.pi*3*x/W+.4) < -1: pass
    for x in range(W):
        y2 = int(24+3.5*math.sin(2*math.pi*2*x/W+2.2)+2*math.sin(2*math.pi*5*x/W+.9)+1.0*math.sin(2*math.pi*11*x/W))
        for y in range(y2, 40): c.set(x, y, 'outline')
        c.set(x, y2, 'plum5')
    # silhouette pines on near ridge (hand placed)
    def pine(x, y, h):
        for i in range(h):
            half = max(0, (i*3)//(h)); 
            for dx in range(-half, half+1): c.set(x+dx, y-h+i+1, 'plum9')
        c.vline(x, y, 2, 'plum9')
    for x, h in ((14,9),(19,6),(47,8),(52,10),(57,6),(91,9),(96,7),(118,8)):
        y2 = max(yy for yy in range(40) if c.get(x, yy)[3] == 0 or True and c.get(x,yy)==rgb('outline') ) if False else None
    for x, h in ((14,9),(19,6),(47,8),(52,10),(57,6),(91,9),(96,7),(118,8)):
        y = min(yy for yy in range(40) if c.get(x,yy) == rgb('outline'))
        pine(x, y+1, h)
    return c

def treeline():
    c = C(W, 44, wrap=True); r = rnd(11)
    for y in range(26, 44): c.hline(0, y, W, 'leaf6')
    def row(n, ybase, rxr, ryr, ramp, rim, step):
        x = 0
        while x < W:
            rx = r.randint(*rxr); ry = r.randint(*ryr)
            sphere(c, x, ybase+r.randint(-2,2), rx, ry, ramp, rim=None)
            x += step + r.randint(-2, 2)
    row(0, 22, (6,8), (7,10), ['leaf6','leaf6','leaf5','leaf5'], None, 12)
    row(1, 29, (5,7), (6,8), ['leaf6','leaf5','leaf4','leaf4'], None, 10)
    for y in range(36, 44): c.hline(0, y, W, 'leaf5')
    # sparse hand-placed light dapples + a few blossoms
    for x, y in ((8,26),(31,24),(58,27),(77,25),(104,26),(121,28)):
        c.set(x,y,'leaf3'); c.set(x+1,y,'leaf3'); c.set(x,y+1,'leaf4')
    for x, y in ((20,35),(66,34),(96,37)): c.set(x,y,'pink5'); c.set(x+1,y,'pink3')
    return c

def meadow():
    c = C(W, 52, wrap=True); r = rnd(23)
    for x in range(W):
        top = 3+int(1.6*math.sin(2*math.pi*2*x/W)+1.1*math.sin(2*math.pi*9*x/W+1))
        for y in range(top, 52):
            col = 'leaf4' if y < 12 else 'leaf3' if y < 26 else 'leaf3'
            c.set(x, y, col)
    # banding via purposeful 3-row dither
    for yb, a, b in ((12,'leaf4','leaf3'),(27,'leaf3','leaf2')):
        for dy, lv in ((-1,4),(0,8),(1,12)):
            y = yb+dy
            for x in range(W):
                if c.solid(x,y): c.set(x,y, b if BAYER[y%4][x%4] < lv else a)
        for y in range(yb+2, 52):
            for x in range(W):
                if c.solid(x,y): c.set(x,y,b)
    # grass tufts: v-shapes, bigger when lower (nearer)
    for i in range(70):
        x = r.randrange(W); y = r.randint(9, 50); s = 1 + (y > 18) + (y > 32)+(y>44)
        base = c.get(x,y)
        for k in range(s+1):
            c.set(x-1-k//2, y-k, 'leaf2' if y>26 else 'leaf3'); c.set(x+1+k//2, y-k, 'leaf4' if y>26 else 'leaf5')
        c.set(x, y, 'leaf5')
    for i in range(26):
        x = r.randrange(W); y = r.randint(10, 48)
        col = r.choice(['pink3','gold4','ivory','lav3'])
        c.set(x,y,col); 
        if y > 22: c.set(x+1,y,col); c.set(x,y+1,'leaf5')
    # distant fence dots / stone
    return c

def foreground():
    c = C(W, 34, wrap=True); r = rnd(5)
    def blade(x, h, lean, col='leaf6', rim='leaf4'):
        for i in range(h):
            xx = x + int(lean*(i/h)**1.6*h*0.35)
            c.set(xx, 33-i, col)
            if i % 2 == 0 and i > 2: c.set(xx-1, 33-i, rim) if col=='leaf6' and False else None
            if i > h//2: c.set(xx+1, 33-i, col)
        if rim: c.set(x-1, 33-h//2, rim)
    for x in range(0, W, 3):
        h = r.randint(7, 17); blade(x+r.randint(0,1), h, r.choice([-1,0,1,1,-1]))
    for y in range(28, 34): c.hline(0, y, W, 'leaf6')
    # tall dark blades
    for x in (3,40,71,101): blade(x, r.randint(24,30), r.choice([-1,1]))
    # featured plants silhouetted against dusk: dandelion, puffball, spike, phlox
    def stalk(x, top, col='leaf5'):
        for y in range(top, 34): c.set(x + (1 if (y-top)//7 % 2 else 0), y, col)
    stalk(24, 9)
    sphere(c, 24, 7, 5, 4, ['gold5','gold4','gold4','gold3'], rim=None)
    for dx in (-3,-1,1,3): c.set(24+dx, 3, 'gold3')
    stalk(88, 11, 'leaf4')
    for (dx,dy) in ((0,-5),(3,-4),(-3,-4),(4,-1),(-4,-1),(0,0),(2,-2),(-2,-2),(3,1),(-3,1)): c.set(88+dx, 8+dy+1, 'ivory')
    c.set(88,8,'cream2'); c.set(87,9,'lav3'); c.set(89,9,'lav3')
    stalk(60, 8, 'leaf4')
    for k in range(7):
        y = 9+k*2; c.set(60+(k%2), y, 'plum5' if k%3 else 'lav4'); c.set(60+(k%2)+1, y, 'lav3'); c.set(59, y, 'plum5')
    stalk(112, 17, 'leaf5')
    for dx, dy in ((0,-1),(-2,0),(2,0),(0,1),(-1,-2),(1,-2)): c.set(112+dx, 15+dy, 'pink5' if dx or dy else 'ivory')
    for dx in (0,): c.set(112,15,'ivory')
    # outline featured silhouettes in plum9 where they touch sky
    for y in range(34):
        for x in range(W):
            if c.p[y][x][3] == 0 and any(c.solid(x+dx,y+dy) for dx,dy in ((1,0),(-1,0),(0,-1),(0,1))): c.p[y][x] = rgb('plum9')
    return c

def build():
    L = {'sky':sky(),'hills':hills(),'treeline':treeline(),'meadow':meadow(),'foreground':foreground()}
    for k, c in L.items(): save(c, f'scenery/layer-{k}.png')
    return L

def stack(L, shifts=(0,0,0,0,0), repeat=1):
    H = 158; c = C(W, H)
    ys = {'sky':0,'hills':72,'treeline':82,'meadow':106,'foreground':124}
    for (k, c2), sh in zip(L.items(), shifts):
        for x in range(W):
            for y in range(c2.h):
                px = c2.p[y][(x+sh) % W]
                if px[3]: c.set(x, ys[k]+y, px)
    return c

if __name__ == '__main__':
    L = build(); s = stack(L); save(s, 'scenery/stack-preview.png')
    # parallax strip: 3 states, widened to 260 via tiling
    save(stack(L,(0,0,0,0,0)), 'scenery/_p0.png', (1,)); 
