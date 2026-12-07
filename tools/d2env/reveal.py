from lib import *
import scenery
RW, RH = 130, 170
def star4(n, core='ivory', arm='gold3', tip='pink3'):
    s = 2*n+1; c = C(s, s); m = n
    c.set(m, m, core)
    for k in range(1, n+1):
        col = core if k <= max(1, n//3) else arm if k < n else tip
        for d in ((k,0),(-k,0),(0,k),(0,-k)): c.set(m+d[0], m+d[1], col)
    if n >= 4:
        for k in (1, 2): [c.set(m+a*k, m+b*k, arm) for a in (-1,1) for b in (-1,1)]
    return c
def dot(col='ivory'): c = C(1,1); c.set(0,0,col); return c
def plus(col='ivory', ctr='gold3'): c = C(3,3); [c.set(1+dx,1+dy,col) for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))]; c.set(1,1,ctr); return c
def confetti():
    cols = ['pink5','pink3','gold4','gold3','leaf1','lav3','ivory','sky3']
    out = {}
    for i, col in enumerate(cols):
        c = C(3, 2); c.rect(0, 0, 3, 2, col); c.set(0, 1, 'ivory' if col not in ('ivory',) else 'cream2'); out[f'confetti-{i}-flat'] = c
        t = C(2, 3); t.rect(0, 0, 2, 3, col); t.set(1, 0, 'ivory' if col != 'ivory' else 'cream2'); out[f'confetti-{i}-tall'] = t
    return out
def ray_backdrop(strength=1.0, rays=14, cx=65, cy=100):
    c = C(RW, RH)
    for y in range(RH):
        for x in range(RW):
            dx, dy = x-cx, y-cy; d = math.hypot(dx, dy)
            base = 'plum9' if y < 60 else 'plum8' if y < 120 else 'outline'
            ang = math.atan2(dy, dx); k = int((ang/(2*math.pi)+.5)*rays*2) % 2
            r = d/130
            col = base
            if k == 0 and d > 10*strength and r < 1.0*strength+0.1:
                lv = int(8*(1-r/(1.1*strength+0.01)))     # ray fades with distance via ordered dither
                if BAYER[y%4][x%4] < lv: col = 'plum5' if r > .4 else 'pink5'
            c.set(x, y, col)
    # glow rings: stepped, hard-edged
    for rad, col, lv in ((44,'plum5',3),(34,'pink5',5),(24,'pink3',9),(15,'gold3',14)):
        for (x, y) in ellipse_mask(cx, cy, rad*strength, rad*strength*.9):
            if BAYER[y%4][x%4] < lv: c.set(x, y, col)
    for (x, y) in ellipse_mask(cx, cy, 11*strength, 10*strength): c.set(x, y, 'cream2')
    return c
def backdrop_final():
    c = ray_backdrop(1.0)
    # night sky stars on top third + hill silhouette base
    r = rnd(3)
    for _ in range(20): c.set(r.randrange(RW), r.randrange(0, 50), 'lav3' if r.random() < .6 else 'ivory')
    for x in range(RW):
        y = int(150+3*math.sin(2*math.pi*x/RW*2)+2*math.sin(2*math.pi*x/RW*5))
        for yy in range(y, RH): c.set(x, yy, 'leaf6')
        c.set(x, y, 'leaf5')
    return c
def mound():
    c = C(64, 18)
    sphere(c, 32, 11, 30, 6, ['earth5','earth4','earth3','earth2']); 
    for x in range(10, 56, 7): c.set(x, 4+(x%3), 'leaf3'); c.set(x+1, 3+(x%3), 'leaf2')
    c = pad(c, 1); outline(c, 'earth5'); shadow(c, 36, 17, 28, 2); return c
def particles(name='sheet'):
    S = {'sparkle-xl': star4(7), 'sparkle-l': star4(5), 'sparkle-m': star4(3), 'sparkle-s': star4(2, 'ivory','lav3','lav3'), 'plus-3': plus(), 'plus-3-pink': plus('pink3','ivory'), 'dot-ivory': dot(), 'dot-gold': dot('gold3'), 'dot-pink': dot('pink3')}
    S.update(confetti()); return S
def frame(i):
    c = ray_backdrop([0.0001, .45, .8, 1.0, 1.0][i]) if i else C(RW, RH)
    if i == 0:
        c = ray_backdrop(0.0001); 
    base = C(RW, RH); base.paste(c, 0, 0)
    P = particles(); r = rnd(90+i)
    def ground(): 
        m = mound(); base.paste(m, 33, 128)
    ground()
    herb = [('sprout',),('sprout',),('growing',),('',),('',)][i][0]
    sp = sprite('taraxacum-officinale', herb); b = sp.bbox()
    g = C(36, 8); shadow(g, 18, 4, 12, 2.5); base.paste(g, 65-18+2, 134-4)
    base.paste(sp, 65-(b[0]+b[2])//2, 134-b[3])
    spots = {1: [(40,60,'sparkle-s'),(92,70,'plus-3')], 2: [(30,50,'sparkle-m'),(100,56,'sparkle-m'),(66,32,'sparkle-l'),(48,100,'plus-3'),(86,96,'plus-3-pink')],
             3: [(24,40,'sparkle-l'),(104,44,'sparkle-xl'),(65,20,'sparkle-l'),(16,90,'sparkle-m'),(114,84,'sparkle-m'),(44,70,'sparkle-s'),(90,64,'plus-3')],
             4: [(30,46,'sparkle-m'),(100,40,'sparkle-s'),(78,74,'plus-3-pink')]}
    for x, y, k in spots.get(i, []): base.paste(P[k], x-P[k].w//2, y-P[k].h//2)
    if i in (3, 4):   # confetti: burst (3) then settling toward the ground (4)
        keys = [k for k in P if k.startswith('confetti')]
        for n in range(34 if i == 3 else 40):
            ang = r.random()*2*math.pi; d = r.uniform(12, 52) if i == 3 else r.uniform(40, 62)
            x = 65+math.cos(ang)*d*1.3; y = (96 if i == 3 else 110)+math.sin(ang)*d*(1 if i == 3 else .6)+(0 if i == 3 else r.uniform(-10,30))
            if i == 4 and y > 150: y = 150 + r.randrange(0, 8)
            k = r.choice(keys); base.paste(P[k], int(x), int(y))
    return base
def build():
    save(backdrop_final(), 'reveal/reveal-backdrop.png'); save(mound(), 'reveal/ground-mound.png')
    for k, v in particles().items(): save(v, f'reveal/particles/{k}.png', (1,))
    fr = [frame(i) for i in range(5)]
    for i, f in enumerate(fr): save(f, f'reveal/storyboard/frame-{i+1}.png', (1, 3))
    s = C(RW*5+16, RH)
    for i, f in enumerate(fr): s.paste(f, i*(RW+4), 0)
    save(s, 'reveal/storyboard/storyboard-strip.png', (1, 2))
if __name__ == '__main__': build()
