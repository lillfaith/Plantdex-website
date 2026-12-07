"""Procedural pixel scenery for the Direction D mockups (130px logical width, shown at 3x)."""
import random, math
from PIL import Image
W=130
def hx(s): s=s.lstrip('#'); return tuple(int(s[i:i+2],16) for i in (0,2,4))+(255,)
class C:
    def __init__(s,h,seed=1): s.im=Image.new('RGBA',(W,h),(0,0,0,0)); s.p=s.im.load(); s.h=h; s.r=random.Random(seed)
    def px(s,x,y,c):
        x=int(x);y=int(y)
        if 0<=x<W and 0<=y<s.h: s.p[x,y]=hx(c) if isinstance(c,str) else c
    def rect(s,x,y,w,h,c):
        for j in range(h):
            for i in range(w): s.px(x+i,y+j,c)
    def bands(s,cols,y0,y1,dither=2):
        n=len(cols); span=(y1-y0)/n
        for y in range(y0,y1):
            k=(y-y0)/span; i=min(n-1,int(k)); f=k-i
            for x in range(W):
                j=i
                if i<n-1 and f>1-dither/span and (x+y)%2==0: j=i+1
                s.px(x,y,cols[j])
    def stars(s,n,ymax,cols,seed=5):
        r=random.Random(seed)
        for _ in range(n):
            x,y=r.randrange(W),r.randrange(ymax); c=r.choice(cols); s.px(x,y,c)
            if r.random()<.12:
                for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): s.px(x+dx,y+dy,c)
    def ridge(s,f,base,fill,top,mid=None,seed=2,dith=True):
        """fill below profile f(x) with fill; top row lighter; optional mid band dithered."""
        for x in range(W):
            y0=int(f(x))
            for y in range(y0,s.h):
                d=y-y0
                c=fill
                if d==0: c=top
                elif mid and d<4 and (x+y)%2==0: c=mid
                s.px(x,y,c)
    def pine(s,x,yb,h,c,hi=None):
        for t in range(3):
            top=yb-h+t*(h//4); w=2+t*2+h//8
            for j in range(h//2+1):
                ww=int(w*j/(h//2+1))
                for i in range(-ww,ww+1): s.px(x+i,top+j,c if not(hi and i<-ww+1 and ww>1) else hi)
        s.rect(x,yb-3,1,4,c)
    def tuft(s,x,y,c,hi):
        for dx,dy in((0,0),(0,-1),(-1,-1),(1,-2),(2,-1)): s.px(x+dx,y+dy,c)
        s.px(x,y-2,hi)
    def flower(s,x,y,pet,core='#ffd54a',stem='#3d7a45'):
        s.px(x,y+1,stem);s.px(x,y+2,stem)
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): s.px(x+dx,y+dy,pet)
        s.px(x,y,core)
    def save(s,p): s.im.save(p)

OUT='../assets/scene/'
# ---- 1. dawn bed (Home returning): warm, soft, sunrise behind pines
def dawn(h=160):
    c=C(h,11)
    c.bands(['#2a1450','#4a2678','#7a3f94','#b4569c','#e8829f','#f7b48a','#fbd9a0'],0,86)
    c.stars(22,30,['#f6ebfd','#e3d3f3'],7)
    for dy,col in((0,'#ffe9b0'),):
        for yy in range(-6,7):
            ww=int(math.sqrt(max(0,36-yy*yy)))
            for xx in range(-ww,ww+1): c.px(92+xx,70+yy,'#fff1c4' if abs(xx)<ww-1 and abs(yy)<5 else '#ffd98a')
    far=lambda x:68+6*math.sin(x/17)+3*math.sin(x/6.3)
    c.ridge(far,0,'#7d4a8e','#9a5a98','#b878a6')
    for x in range(4,126,9): c.pine(x+(x*7%5),int(far(x))+7,14+(x*3%6),'#5b3578','#6f4690')
    mid=lambda x:92+4*math.sin(x/11+1)+2*math.sin(x/4)
    c.ridge(mid,0,'#3c2a66','#4a3578','#5d4a8c')
    for x in range(3,128,6): c.pine(x,int(mid(x))+9,20+(x*5%9),'#2f2057','#3e2c6b')
    gr=lambda x:112+2*math.sin(x/9)
    c.ridge(gr,0,'#436f48','#4d7d4d','#7fae62','#63925a')
    c.rect(0,120,W,h-120,'#355a3c')
    r=random.Random(3)
    for _ in range(90):
        x,y=r.randrange(W),r.randrange(118,h-1); c.px(x,y,r.choice(['#4d7d4d','#2c4a33','#5f9159']))
    for _ in range(26): c.tuft(r.randrange(W),r.randrange(122,h-2),'#2c4a33','#7fae62')
    for _ in range(16): c.flower(r.randrange(W),r.randrange(124,h-6),r.choice(['#ffe27a','#f6ebfd','#f6a6c8']))
    # path
    for y in range(116,h):
        k=(y-116); cx=58+int(5*math.sin(y/9)); w=6+k//4
        for x in range(cx-w,cx+w+1): c.px(x,y,'#b9996a' if abs(x-cx)<w-1 else '#8d714e')
        for x in range(cx-w+2,cx+w-1,5): c.px(x+(y%3),y,'#d9bd8c')
    for x in range(W):
        for y in range(int(150+(x*7%5)-(3 if x%9<3 else 0)),h): c.px(x,y,'#21113d')
    # fence
    for x in range(2,50,10):
        c.rect(x,104,2,11,'#6b4a33'); c.rect(x,104,2,1,'#8f6a48')
    c.rect(2,107,48,1,'#8f6a48'); c.rect(2,111,48,1,'#6b4a33')
    c.save(OUT+'dawn-bed.png')
# ---- 2. night meadow (Identifying): deep, fireflies, tall grass layers
def night(h=190):
    c=C(h,21)
    c.bands(['#0f0820','#170d2b','#21113d','#2e1a52','#3b2468','#4a3080'],0,95)
    c.stars(55,70,['#f6ebfd','#c9a8ee','#dd9ef6'],9)
    # moon
    for yy in range(-7,8):
        ww=int(math.sqrt(max(0,49-yy*yy)))
        for xx in range(-ww,ww+1):
            inside=((xx+3)**2+yy**2)>40
            if inside: c.px(26+xx,28+yy,'#f6ebfd' if xx<ww-2 else '#c9a8ee')
    far=lambda x:90+7*math.sin(x/21+2)+3*math.sin(x/7)
    c.ridge(far,0,'#2a1a4d','#3a2766','#4a3580')
    mid=lambda x:112+5*math.sin(x/13)+2*math.sin(x/5)
    c.ridge(mid,0,'#1d1238','#271a4a','#3a2766')
    for x in range(2,128,7): c.pine(x,int(mid(x))+6,16+(x*3%8),'#150c2a','#1d1238')
    near=lambda x:140+3*math.sin(x/8)
    c.ridge(near,0,'#120a24','#1a1233','#27204a')
    c.rect(0,150,W,h-150,'#120a24')
    r=random.Random(4)
    for _ in range(60):
        x=r.randrange(W);y=r.randrange(142,h-1)
        for k in range(r.randrange(3,8)): c.px(x+(k//3),y-k,'#1f1840' if k<4 else '#2a2358')
    for x in range(0,W,4):
        y=190-int(8+6*abs(math.sin(x/5)));
        for yy in range(y,h): c.px(x,yy,'#0b0618'); c.px(x+1,yy,'#0b0618')
    # fireflies (static; motion is described in README)
    for x,y in((18,120),(44,104),(70,130),(98,112),(110,150),(30,160),(84,168),(60,96)):
        c.px(x,y,'#ffe27a'); 
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): c.px(x+dx,y+dy,'#8a6f2a')
    c.save(OUT+'night-meadow.png')
# ---- 3. reveal stage: dark, stepped rays of light behind the card, falling seeds/petals
def reveal(h=290):
    c=C(h,31)
    c.bands(['#0b0618','#120a24','#170d2b','#21113d','#2e1a52'],0,h,dither=3)
    c.stars(40,130,['#f6ebfd','#c9a8ee'],12)
    cx,cy=65,112
    for y in range(h):
        for x in range(W):
            d=math.hypot((x-cx)*1.0,(y-cy)*1.0); a=math.atan2(y-cy,x-cx)
            ring=int(d//22)
            if d<92 and ring<4:
                ray=int((a+math.pi)/(math.pi/6))%2==0
                if ring==0 or ray:
                    col=['#5a3a92','#42296f','#341f5c','#271643'][ring]
                    c.px(x,y,col)
    # gold seeds drifting (pixel diamonds, static frame)
    r=random.Random(8)
    for _ in range(26):
        x,y=r.randrange(4,W-4),r.randrange(8,h-30); col=r.choice(['#ffd54a','#f6ebfd','#dd9ef6'])
        c.px(x,y,col)
        if r.random()<.5:
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): c.px(x+dx,y+dy,col)
    # ground shelf the card stands on
    for y in range(h-34,h):
        for x in range(W):
            c.px(x,y,'#170d2b' if y>h-30 else '#42296f')
    c.rect(0,h-34,W,1,'#5a3a92')
    c.save(OUT+'reveal-stage.png')
# ---- 4. garden world: sky, far hills, tree line, meadow, fence, path, soil mounds
def garden(h=300,beds=None,name='garden-world'):
    c=C(h,41)
    c.bands(['#1c1038','#34205e','#5a2f84','#9a4a9a','#d86f9e','#f2a08e'],0,78)
    c.stars(18,34,['#f6ebfd','#e3d3f3'],3)
    far=lambda x:74+6*math.sin(x/19+1)+2*math.sin(x/5)
    c.ridge(far,0,'#5b3a86','#7a4f98','#9a6aa8')
    tl=lambda x:92+3*math.sin(x/9)
    c.ridge(tl,0,'#2f2057','#3a2a6b','#4a3880')
    for x in range(1,130,5): c.pine(x,int(tl(x))+8,15+(x*7%9),'#271a4a','#34265f')
    mead=lambda x:104+2*math.sin(x/10)
    c.ridge(mead,0,'#2f5a4a','#3a6a55','#7fae8a','#4f8566')
    c.rect(0,112,W,h-112,'#2d4d44')
    r=random.Random(6)
    for _ in range(260):
        x,y=r.randrange(W),r.randrange(110,h-1); c.px(x,y,r.choice(['#37584c','#2a463e','#4a7a5e','#2a463e']))
    # lighter grass bands for depth
    for y0 in (150,205,260):
        for y in range(y0,y0+3):
            for x in range(W):
                if (x+y)%3==0: c.px(x,y,'#37584c')
    # winding path
    pts=[(70,112),(60,128),(48,150),(52,176),(70,206),(78,240),(66,276),(60,300)]
    def pathx(y):
        for i in range(len(pts)-1):
            (x0,y0),(x1,y1)=pts[i],pts[i+1]
            if y0<=y<=y1: return x0+(x1-x0)*(y-y0)/(y1-y0)
        return pts[-1][0]
    for y in range(112,h):
        cx=pathx(y); w=2+(y-112)//16
        for x in range(int(cx-w),int(cx+w)+1):
            edge=abs(x-cx)>=w-0.5
            c.px(x,y,'#8d714e' if edge else ('#c4a574' if (x+y)%7 else '#d6bb8a'))
    # fence along the back
    for x in range(3,126,9):
        c.rect(x,98,2,10,'#6b4a33'); c.px(x,98,'#9b7650'); c.px(x+1,98,'#9b7650')
    c.rect(0,101,W,1,'#8a6444'); c.rect(0,105,W,1,'#6b4a33')
    # soil mounds: (cx,cy,rx,ry) - only places that hold a plant
    beds=beds or [(26,128,13,4),(100,126,13,4),(30,198,22,6),(100,206,22,6),(66,266,34,9)]
    for cx,cy,rx,ry in beds:
        for y in range(-ry-2,ry+3):
            for x in range(-rx-2,rx+3):
                e=(x/rx)**2+(y/ry)**2
                if e<=1: c.px(cx+x,cy+y,'#6a4630' if e>.6 else ('#7d5538' if (x+y)%4 else '#8c6342'))
                elif e<=1.25: c.px(cx+x,cy+y,'#5a3b29')
        for k in range(rx):
            c.px(cx-rx+2+k*2,cy+ry-1,'#4a2f21')
    # stones + wildflowers + tufts
    for _ in range(40): c.tuft(r.randrange(W),r.randrange(118,h-2),'#223d37','#7fae8a')
    for _ in range(22):
        x,y=r.randrange(W),r.randrange(116,h-8)
        if abs(x-pathx(y))>12: c.flower(x,y,r.choice(['#ffe27a','#f6ebfd','#f6a6c8','#c9a8ee']))
    # lantern post (right, mid)
    c.rect(120,168,2,24,'#4a3328'); c.rect(118,162,6,7,'#ffd54a'); c.rect(119,163,4,5,'#fff1c4'); c.rect(117,161,8,1,'#4a3328'); c.rect(117,169,8,1,'#4a3328')
    c.save(OUT+name+'.png')
if __name__=='__main__':
    dawn();night();reveal();garden();garden(beds=[(66,266,34,9)],name='garden-first')
