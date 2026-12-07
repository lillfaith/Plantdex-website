#!/usr/bin/env python3
"""Placeholder pixel scenery for Direction D (exploration only). Art-px canvases, shown at 3x.
Seeded; same bytes every run. NOT production art: it marks composition, palette and depth."""
import random, math, os
from PIL import Image
OUT=os.path.join(os.path.dirname(__file__),'..','assets','scene'); os.makedirs(OUT,exist_ok=True)
def hx(s): s=s.lstrip('#'); return tuple(int(s[i:i+2],16) for i in (0,2,4))+(255,)
B=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]
class C:
    def __init__(s,w,h,seed=1): s.w,s.h=w,h; s.im=Image.new('RGBA',(w,h),(0,0,0,0)); s.p=s.im.load(); s.r=random.Random(seed)
    def px(s,x,y,c):
        x,y=int(x),int(y)
        if 0<=x<s.w and 0<=y<s.h: s.p[x,y]=hx(c) if isinstance(c,str) else c
    def rect(s,x,y,w,h,c):
        for j in range(int(h)):
            for i in range(int(w)): s.px(x+i,y+j,c)
    def grad(s,y0,y1,c0,c1,x0=0,x1=None):
        x1=x1 or s.w; a,b=hx(c0),hx(c1)
        for y in range(y0,y1):
            t=(y-y0)/max(1,y1-y0-1)
            for x in range(x0,x1):
                tt=t+(B[y%4][x%4]/16-0.47)*0.12; tt=min(1,max(0,tt)); tt=round(tt*5)/5
                s.px(x,y,tuple(int(a[i]+(b[i]-a[i])*tt) for i in range(3))+(255,))
    def ridge(s,base,amp,col,seed,per=18,top=None,hi=None):
        r=random.Random(seed); ph=[r.random()*6 for _ in range(3)]
        for x in range(s.w):
            h=base-amp*(0.5*math.sin(x/per+ph[0])+0.3*math.sin(x/(per*.43)+ph[1])+0.2*math.sin(x/(per*.2)+ph[2]))
            for y in range(int(h),s.h): s.px(x,y,col if y>int(h) or not hi else hi)
    def disc(s,cx,cy,rx,ry,c,hi=None,lo=None):
        for y in range(int(cy-ry),int(cy+ry)+1):
            for x in range(int(cx-rx),int(cx+rx)+1):
                d=((x-cx)/rx)**2+((y-cy)/ry)**2
                if d<=1:
                    col=c
                    if hi and ((x-cx)/rx*-.6+(y-cy)/ry*-.8)>.35 and d>.15: col=hi
                    if lo and ((x-cx)/rx*.5+(y-cy)/ry*.8)>.55: col=lo
                    s.px(x,y,col)
    def stars(s,n,ymax,col='#f6ebfd'):
        for _ in range(n): s.px(s.r.randrange(s.w),s.r.randrange(ymax),col if s.r.random()<.6 else '#dd9ef6')
    def tuft(s,x,y,h,cols):
        for dx in (-1,0,1):
            hh=h-(1 if dx else 0)+s.r.randrange(2)
            for k in range(hh): s.px(x+dx+(k//3)*(dx),y-k,cols[0] if k<hh-1 else cols[1])
    def flowers(s,n,x0,x1,y0,y1,cols):
        for _ in range(n):
            x=s.r.randrange(x0,x1); y=s.r.randrange(y0,y1); c=s.r.choice(cols)
            s.px(x,y,c); s.px(x,y+1,'#2f7a45')
    def tree(s,x,y,h,cw,trunk=('#5a3a24','#3c2616'),leaf=('#2f7a45','#3f9a55','#1d4a2d')):
        s.rect(x-1,y-h//2,3,h//2,trunk[0]); s.rect(x+1,y-h//2,1,h//2,trunk[1])
        top=y-h
        for (dx,dy,rx,ry) in [(-cw//3,2,cw//2,h//4+1),(cw//3,3,cw//2,h//4+1),(0,-1,cw//2+1,h//4+2),(0,h//5,cw//2,h//5)]:
            s.disc(x+dx,top+h//3+dy,rx,ry,leaf[0],leaf[1],leaf[2])
    def save(s,name,scale=1): s.im.save(os.path.join(OUT,name+'.png'))

def garden_bg():
    c=C(130,112,3)
    c.grad(0,52,'#2a1450','#c06aa8'); c.stars(14,30)
    c.disc(98,24,5,5,'#ffe6a8','#fff3d0')
    c.ridge(60,9,hx('#4a2a7a'),4,26); c.ridge(68,7,hx('#3b4f86'),5,17)
    c.ridge(78,5,hx('#2f6a6a'),6,12)
    c.grad(80,112,'#4aa85a','#2a7040')
    for x in range(0,130,2):
        if c.r.random()<.5: c.px(x,80+c.r.randrange(2),'#7bd06a')
    c.tree(14,84,34,22); c.tree(116,82,26,16,leaf=('#2f7a45','#4aa85a','#1d4a2d'))
    # fence
    for x in range(30,100,8): c.rect(x,72,2,9,'#7a5230'); c.rect(x,72,1,9,'#a8744a')
    c.rect(30,74,72,1,'#a8744a'); c.rect(30,78,72,1,'#7a5230')
    # winding path stones
    for i,(x,y) in enumerate([(62,86),(58,91),(66,96),(70,101),(64,106),(60,110)]):
        c.disc(x,y,4,2,'#cbb899','#e8dcc2','#9c8a68')
    c.flowers(30,0,130,84,110,['#f280b4','#ffd54a','#f6ebfd','#dd9ef6'])
    for x in (4,28,100,124): c.tuft(x,111,5,('#2f7a45','#7bd06a'))
    c.save('garden-bg')
def bed():
    c=C(30,13,5)
    c.rect(2,3,26,9,'#3c2616'); c.rect(0,5,30,6,'#5a3a24'); c.rect(3,1,24,4,'#6a4630')
    for _ in range(14): c.px(c.r.randrange(4,26),c.r.randrange(3,11),'#3c2616')
    c.rect(0,11,30,1,'#2a1a0e'); c.rect(1,2,2,1,'#7a5230')
    for x in range(3,27,5): c.px(x,1,'#8a6a45')
    c.save('bed')
def hab(name,sky,fn,w=60,h=46):
    c=C(w,h,sum(map(ord,name))%97); c.grad(0,h,*sky); fn(c); c.save('hab-'+name)
def woodland(c):
    c.ridge(22,4,hx('#3a6a5a'),2,10)
    for x,h in [(8,34),(30,40),(52,36)]: c.tree(x,40,h,14,leaf=('#285a38','#3a7a48','#183a28'))
    c.grad(36,46,'#3d7a45','#285a38')
    for x in (5,20,44): c.rect(x,38,2,6,'#4a2f1c')
    for k in range(5): 
        for j in range(20): c.px(18+k+j//3,4+j,'#e8e8b0') if (j+k)%3==0 else None
    c.flowers(14,2,58,38,45,['#f6ebfd','#dd9ef6'])
def meadow(c):
    c.ridge(24,3,hx('#6a9ac0'),3,12); c.ridge(30,3,hx('#4aa05a'),4,9)
    c.disc(48,9,4,4,'#fff0b8'); c.grad(32,46,'#59b85f','#3a8a4a')
    c.flowers(30,0,60,34,45,['#ffd54a','#ffd54a','#c9a4ff','#f280b4','#f6ebfd'])
    for x,y in [(10,40),(26,38),(44,42)]:
        c.rect(x,y-6,1,7,'#2f7a45'); c.disc(x,y-8,2,2,'#ffd54a'); c.px(x,y-8,'#6a4630')
    for x in range(2,58,6): c.tuft(x,45,4,('#2f7a45','#7bd06a'))
def wetland(c):
    c.ridge(18,3,hx('#5a8a7a'),2,10); c.grad(22,46,'#6fb4d8','#2f6a90')
    for y in (28,33,39): 
        for x in range(2+y%5,58,9): c.rect(x,y,4,1,'#a8dcf0')
    for x,h in [(6,18),(10,14),(52,16),(56,20)]:
        c.rect(x,32-h//2,1,h,'#6a8a3a'); c.rect(x-1,32-h//2-3,3,4,'#6a4630')
    c.disc(30,34,6,2,'#3a8a4a','#5ab05a'); c.px(30,32,'#f280b4'); c.px(31,32,'#f6ebfd')
    c.rect(40,24,1,6,'#d8d0e8'); c.rect(40,22,3,2,'#d8d0e8'); c.px(43,22,'#ffd54a')
def wayside(c):
    c.ridge(22,3,hx('#8aa8b8'),2,11); c.grad(27,46,'#8ab85a','#5a8a3a')
    c.ridge(34,0,hx('#5a5a68'),0)
    c.rect(0,34,60,10,'#6a6878'); c.rect(0,34,60,1,'#8a8898'); 
    for x in range(2,58,10): c.rect(x,39,5,1,'#e8dcc2')
    c.grad(0,0,'#000000','#000000') if False else None
    for x in (3,14,47): c.rect(x,22,1,12,'#a8744a')
    c.rect(2,24,52,1,'#a8744a'); c.rect(2,28,52,1,'#7a5230')
    c.flowers(26,0,60,20,28,['#f280b4','#c9a4ff','#ffd54a'])
    for x in range(0,60,5): c.tuft(x,33,5,('#4a8a3a','#8ac85a'))
def garden_h(c):
    c.ridge(22,3,hx('#a8c8a0'),2,10); c.grad(26,46,'#78c070','#4a9058')
    for x in range(4,56,6): c.rect(x,18,1,10,'#e8dcc2'); 
    c.rect(2,18,56,1,'#e8dcc2'); c.rect(2,22,56,1,'#c8bca2')
    c.disc(30,32,6,3,'#cbb899','#e8dcc2'); c.rect(29,26,3,6,'#cbb899'); c.rect(27,25,7,2,'#e8dcc2')
    c.px(31,24,'#4aa0d8')
    for (x,y,col) in [(8,36,'#f280b4'),(12,38,'#f280b4'),(48,36,'#c9a4ff'),(52,38,'#c9a4ff'),(18,40,'#f6ebfd'),(42,41,'#ffd54a')]:
        c.disc(x,y,3,2,col); c.px(x,y-1,'#ffffff')
    c.rect(44,14,1,14,'#7a5230'); c.rect(52,14,1,14,'#7a5230'); c.rect(44,13,9,2,'#a8744a')
def podium():
    c=C(130,72,9)
    c.grad(0,40,'#2a1450','#7a3a98'); c.stars(18,30)
    c.grad(40,72,'#3a2260','#170d2b')
    c.ridge(44,4,hx('#2f2058'),7,20)
    # shared top step (tie): one wide step, two spots; second-place lower; third lower
    c.rect(36,36,58,36,'#8a62c0'); c.rect(36,36,58,2,'#c9a4ff'); c.rect(36,38,58,34,'#6a4a9a')
    c.rect(12,50,24,22,'#5a3e88'); c.rect(12,50,24,2,'#a888e0'); c.rect(94,56,24,16,'#4a3278'); c.rect(94,56,24,2,'#8a68c0')
    c.rect(64,38,2,34,'#8a62c0')
    for x in range(8,122,12): c.px(x,6+(x%7),'#ffd54a')
    for x in range(0,130): c.px(x,71,'#170d2b')
    c.save('podium')
def sky_dusk():
    c=C(130,64,2); c.grad(0,64,'#2a1450','#b85a98'); c.stars(18,30); c.ridge(52,5,hx('#4a2a7a'),3,24); c.ridge(60,4,hx('#2a1a58'),4,15); c.save('sky-dusk')
def night_strip():
    c=C(130,36,4); c.grad(0,36,'#170d2b','#2a1450'); c.stars(14,22); c.ridge(28,3,hx('#2f2058'),5,22); c.ridge(33,2,hx('#1d3a38'),6,13)
    for x in range(0,130,3): 
        if c.r.random()<.6: c.px(x,32+c.r.randrange(3),'#2f7a45')
    c.save('night-strip')
def ground():  # collection shelf ground
    c=C(130,20,6); c.rect(0,0,130,20,'#2a1a0e'); c.rect(0,0,130,3,'#7a5230'); c.rect(0,0,130,1,'#a8744a'); c.rect(0,3,130,17,'#3c2616')
    for _ in range(60): c.px(c.r.randrange(130),c.r.randrange(4,20),'#2a1a0e')
    c.save('shelf')
garden_bg(); bed(); podium(); sky_dusk(); night_strip(); ground()
hab('woodland',('#9fd0c0','#d8ecc8'),woodland); hab('meadow',('#8fc4f0','#e0f0ff'),meadow)
hab('wetland',('#a8d4e8','#e4f2f4'),wetland); hab('wayside',('#f0d8b8','#faecd0'),wayside)
hab('garden',('#bcdcb8','#eef6d8'),garden_h,60,46)
print('ok')

# ---- glyphs and Learn objects ----
G={
'home':["....#....","...###...","..#####..",".#######.","#########",".##...##.",".##.#.##.",".##.#.##.",".#######."],
'scan':["###...###","#.......#","#...#...#","....#....",".#######.","....#....","#...#...#","#.......#","###...###"],
'cards':["..#####..",".#.....#.","#.#####.#","#.#...#.#","#.#...#.#","#.#...#.#","#.#####.#",".#.....#.","..#####.."],
'garden':["....#....","..#.#.#..",".###.###.","..##.##..","....#....","....#....","....#....",".#######.","#########"],
'compass':["..#####..",".#.....#.","#...#...#","#..###..#","#.#####.#","#..###..#","#...#...#",".#.....#.","..#####.."],
'journal':["#########","#.#######","#.#.....#","#.#.###.#","#.#.....#","#.#.###.#","#.#.....#","#.#######","#########"],
'learn':["..##.##..",".####.###","#####.####","#####.####","#####.####","#####.####","#####.####",".####.###","........."],
'lock':["..###..",".#...#.",".#...#.","#######","#######","###.###","#######"],
'trophy':["#######","#.###.#","#.###.#",".#####.","..###..","...#...","..###.."],
'search':["..###....",".#...#...","#.....#..","#.....#..","#.....#..",".#...#...","..###.#..","......##.",".......##"],
'person':["..###..",".#####.",".#####.","..###..","#######","#######","#######"],
}
def glyph(name,col):
    rows=G[name]; c=C(len(rows[0]),len(rows),0)
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch=='#': c.px(x,y,col)
    return c
for n in G:
    for tag,col in (('lilac','#ddd0ef'),('gold','#ffd54a'),('ink','#2a1450'),('dim','#8f78b8')):
        glyph(n,col).im.save(os.path.join(OUT,'g-%s-%s.png'%(n,tag)))
def obj(name,fn):
    c=C(28,28,1); fn(c); c.save('obj-'+name)
def o_book(c):
    c.rect(3,5,22,18,'#3a7a48'); c.rect(3,5,22,2,'#6fcf7e'); c.rect(5,7,18,14,'#f7f0e0'); c.rect(13,7,2,14,'#d8c8a8')
    for y in (10,13,16): c.rect(6,y,6,1,'#9a8a6a'); c.rect(16,y,6,1,'#9a8a6a')
    c.rect(3,22,22,2,'#245a30'); c.px(14,3,'#f280b4'); c.rect(14,2,1,4,'#f280b4')
def o_mag(c):
    c.disc(12,12,8,8,'#c9a4ff','#e8d8ff','#7a5ac0'); c.disc(12,12,6,6,'#eef6ff','#ffffff'); c.disc(10,10,2,2,'#ffffff')
    for i in range(8): c.rect(18+i,18+i,3,3,'#7a5230')
    c.px(12,12,'#3a7a48'); c.rect(11,12,3,1,'#3a7a48'); c.rect(12,11,1,3,'#3a7a48')
def o_mortar(c):
    c.disc(14,17,10,7,'#d8c8b0','#f2e8d6','#a8987a'); c.rect(4,13,20,4,'#d8c8b0'); c.rect(4,13,20,1,'#f2e8d6'); c.rect(8,24,12,2,'#a8987a')
    c.rect(15,3,3,14,'#a8744a'); c.rect(15,3,1,14,'#c8946a'); c.disc(8,12,2,2,'#59b85f'); c.disc(22,12,2,2,'#f0a95a')
def o_emblem(c):
    for y in range(4,24):
        w=min(10,(y-3)) if y<14 else max(2,10-(y-14)//1)
        c.rect(14-w,y,w*2,1,'#ffd45c')
    c.rect(6,5,16,10,'#f2c75c'); c.rect(10,8,8,2,'#2a1450'); c.rect(13,8,2,9,'#2a1450'); c.px(14,19,'#2a1450')
obj('book',o_book); obj('magnifier',o_mag); obj('mortar',o_mortar); obj('emblem',o_emblem)

def garden_tall():
    c=C(130,236,11)
    c.grad(0,110,'#2a1450','#c06aa8'); c.stars(26,70); c.disc(100,40,6,6,'#ffe6a8','#fff3d0')
    c.ridge(104,10,hx('#4a2a7a'),4,26); c.ridge(114,8,hx('#3b4f86'),5,17); c.ridge(122,5,hx('#2f6a6a'),6,12)
    c.grad(126,236,'#4aa85a','#256a3c')
    for x in range(0,130):
        if c.r.random()<.5: c.px(x,126+c.r.randrange(2),'#7bd06a')
    for y in range(130,236,3):
        for x in range(y%5,130,7):
            if c.r.random()<.35: c.px(x,y,'#7bd06a')
    # fence with gate gap
    for x in range(34,100,8):
        if 60<x<74: continue
        c.rect(x,112,2,12,'#7a5230'); c.rect(x,112,1,12,'#a8744a')
    c.rect(34,115,26,1,'#a8744a'); c.rect(76,115,24,1,'#a8744a'); c.rect(34,120,26,1,'#7a5230'); c.rect(76,120,24,1,'#7a5230')
    c.tree(16,136,64,40); c.tree(116,132,40,24,leaf=('#2f7a45','#4aa85a','#1d4a2d'))
    stones=[(66,127),(63,134),(69,141),(64,150),(70,160),(65,172),(62,186),(68,200),(64,216),(60,232)]
    for i,(x,y) in enumerate(stones): c.disc(x,y,3+i//3,2+i//5,'#cbb899','#e8dcc2','#9c8a68')
    c.flowers(70,0,130,130,234,['#f280b4','#ffd54a','#f6ebfd','#dd9ef6'])
    for x,y in [(6,232),(30,234),(96,233),(124,231),(3,200),(126,196)]: c.tuft(x,y,6,('#2f7a45','#7bd06a'))
    # lavender along the fence
    for x in range(90,126,3): c.rect(x,125-c.r.randrange(4),1,6,'#9a7ae0'); 
    c.save('garden-tall')
garden_tall()
