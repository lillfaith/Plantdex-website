import math, random, os
from PIL import Image
from pal import P, rgb, SHADOW
OUT = os.environ.get('C_ENV_OUT', os.path.join(os.path.dirname(__file__), '../../assets'))
OUT = os.path.abspath(OUT)
T = (0,0,0,0)
BAYER = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]

class C:
    def __init__(s, w, h, wrap=False):
        s.w, s.h, s.wrap = w, h, wrap
        s.p = [[T]*w for _ in range(h)]
    def set(s, x, y, c):
        x, y = int(x), int(y)
        if s.wrap: x %= s.w
        if 0 <= x < s.w and 0 <= y < s.h:
            s.p[y][x] = rgb(c) if isinstance(c, str) else c
    def get(s, x, y):
        if s.wrap: x %= s.w
        if 0 <= x < s.w and 0 <= y < s.h: return s.p[y][x]
        return T
    def solid(s, x, y): return s.get(x, y)[3] > 0
    def rect(s, x, y, w, h, c):
        for j in range(h):
            for i in range(w): s.set(x+i, y+j, c)
    def hline(s, x, y, n, c):
        for i in range(n): s.set(x+i, y, c)
    def vline(s, x, y, n, c):
        for j in range(n): s.set(x, y+j, c)
    def line(s, x0, y0, x1, y1, c):
        n = max(abs(x1-x0), abs(y1-y0), 1)
        for i in range(n+1): s.set(round(x0+(x1-x0)*i/n), round(y0+(y1-y0)*i/n), c)
    def paste(s, o, x, y, over=True):
        for j in range(o.h):
            for i in range(o.w):
                px = o.p[j][i]
                if px[3]: s.set(x+i, y+j, px)
    def img(s):
        im = Image.new('RGBA', (s.w, s.h))
        im.putdata([px for row in s.p for px in row]); return im
    def crop(s, x, y, w, h):
        o = C(w, h)
        for j in range(h):
            for i in range(w): o.p[j][i] = s.get(x+i, y+j)
        return o
    def bbox(s):
        xs = [i for j in range(s.h) for i in range(s.w) if s.p[j][i][3]]
        ys = [j for j in range(s.h) for i in range(s.w) if s.p[j][i][3]]
        return (min(xs), min(ys), max(xs)+1, max(ys)+1) if xs else None
    def trim(s):
        b = s.bbox(); return s.crop(b[0], b[1], b[2]-b[0], b[3]-b[1])

def from_img(im):
    im = im.convert('RGBA'); c = C(*im.size)
    d = list(im.getdata())
    for j in range(c.h):
        for i in range(c.w): c.p[j][i] = d[j*c.w+i]
    return c

def rnd(seed): return random.Random(seed)

def outline(c, col='outline', diag=False):
    """sprite-style 1px outline on transparent neighbours (4-neighbour)."""
    col = rgb(col) if isinstance(col, str) else col
    add = []
    for y in range(c.h):
        for x in range(c.w):
            if c.p[y][x][3]: continue
            for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                if c.solid(x+dx, y+dy): add.append((x, y)); break
    for x, y in add: c.p[y][x] = col
    return c

def pad(c, n=1):
    o = C(c.w+2*n, c.h+2*n); o.paste(c, n, n); return o

def ellipse_mask(cx, cy, rx, ry):
    m = set()
    for y in range(int(cy-ry-1), int(cy+ry+2)):
        for x in range(int(cx-rx-1), int(cx+rx+2)):
            if ((x+.5-cx)/rx)**2 + ((y+.5-cy)/ry)**2 <= 1: m.add((x, y))
    return m

def sphere(c, cx, cy, rx, ry, ramp, rim=None, light=(-0.55, -0.65), only=None):
    """lobe shaded as a lit sphere; ramp dark->light colour keys; hard bands (no dither)."""
    lx, ly = light; lz = math.sqrt(max(0, 1-lx*lx-ly*ly))
    m = ellipse_mask(cx, cy, rx, ry)
    n = len(ramp)
    for (x, y) in m:
        nx = (x+.5-cx)/rx; ny = (y+.5-cy)/ry; r2 = nx*nx+ny*ny
        nz = math.sqrt(max(0, 1-r2))
        v = nx*lx+ny*ly+nz*lz            # -1..1
        t = min(0.999, max(0, (v-0.05)/0.95))
        c.set(x, y, ramp[int(t*n)])
    if rim:
        for (x, y) in m:
            if any((x+dx, y+dy) not in m for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))) and (x+.5-cx)*0.6+(y+.5-cy)*0.8 > 0:
                c.set(x, y, rim)
    return m

def shadow(c, cx, cy, rx, ry, over_only_empty=True):
    for (x, y) in ellipse_mask(cx, cy, rx, ry):
        if not (over_only_empty and c.solid(x, y)): c.set(x, y, SHADOW)

def dither_fill(c, x0, y0, x1, y1, a, b, level):
    """fill rect with colour a, replacing with b at ordered-dither density level 0..16"""
    for y in range(y0, y1):
        for x in range(x0, x1):
            c.set(x, y, b if BAYER[y%4][x%4] < level else a)

def save(c, rel, scales=(1, 3)):
    paths = []
    for sc in scales:
        d = os.path.join(OUT, os.path.dirname(rel)); os.makedirs(d, exist_ok=True)
        name = rel if sc == 1 else rel.replace('.png', f'@{sc}x.png')
        im = c.img()
        if sc != 1: im = im.resize((c.w*sc, c.h*sc), Image.NEAREST)
        im.save(os.path.join(OUT, name)); paths.append(name)
    return paths

# real sprites on our grid
RS = os.environ.get('C_SPRITES', os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../../../../../public/cards/animated/still')))
def sprite(herb, stage=''):
    fn = f'{RS}/{herb}{("-"+stage) if stage else ""}.png'
    im = Image.open(fn).convert('RGBA')
    small = im.resize((im.width//5, im.height//5), Image.NEAREST)
    # lossless check: upscaling returns the original
    assert list(small.resize(im.size, Image.NEAREST).getdata()) == list(im.getdata()), fn
    return from_img(small)

DUSK = {'leaf1':'leaf3','leaf2':'leaf3','leaf3':'leaf4','leaf4':'leaf5','leaf5':'leaf6','pink1':'pink3','pink3':'pink5','ivory':'lav3','cream2':'lav3','gold3':'gold4','gold4':'gold5','lav3':'lav4','sky3':'lav4','sky2':'lav3','earth1':'earth2','earth2':'earth3'}
def grade(c, m=DUSK):
    """remap palette keys one step darker/cooler for dusk scenery (still palette colours only)"""
    inv = {rgb(k): rgb(v) for k, v in m.items()}
    o = C(c.w, c.h)
    for y in range(c.h):
        for x in range(c.w): o.p[y][x] = inv.get(c.p[y][x], c.p[y][x])
    return o
