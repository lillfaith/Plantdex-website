# PLACEHOLDER garden terrain (E's art replaces). 130 art px wide, 3/4 oblique ground, tile grid, plots on the grid.
from PIL import Image,ImageDraw
import random
random.seed(7)
src=Image.open('../../d-hybrid/assets/scene/dawn-bed.png').convert('RGBA')
W,H=130,300
im=Image.new('RGBA',(W,H))
im.paste(src.crop((0,0,130,98)),(0,0))        # sky+forest+fence from existing art
d=ImageDraw.Draw(im)
G=['#2f6b3a','#327040'];GD='#285c33'
HOR=98
for y in range(HOR,H):
    for x in range(W):
        t=((x//8)+((y-HOR)//8))%2      # 8px ground tile checker, subtle
        c=G[t]; 
        if (x*7+y*13)%23==0: c=GD
        d.point((x,y),fill=c)
# light haze band at horizon
for y in range(HOR,HOR+4): 
    for x in range(W): d.point((x,y),fill='#4a8a55' if (x+y)%2==0 else '#3d8a49')
# path: straight with gentle curve, widening downward (perspective)
P='#d2b27a';PL='#e3c690';PD='#b08e58'
for y in range(HOR+2,H):
    k=(y-HOR)/(H-HOR); w=10; cx=int(65+4*__import__('math').sin(k*3))
    for x in range(cx-w//2,cx+w//2):
        d.point((x,y),fill=PL if x<cx-w//2+2 else (PD if x>=cx+w//2-2 else P))
# plots: 2 cols x rows, on the tile grid, soil + wood edge + light top / shadow right-down
def plot(x,y,w=46,h=26):
    d.rectangle((x+3,y+3,x+w+2,y+h+2),fill=(42,26,69,120))  # shadow down-right
    d.rectangle((x,y,x+w-1,y+h-1),fill='#8a6a42')            # frame
    d.rectangle((x,y,x+w-1,y),fill='#b08e58')
    d.rectangle((x+2,y+2,x+w-3,y+h-3),fill='#5a3a26')
    for i in range(22): d.point((x+3+random.randrange(w-6),y+3+random.randrange(h-6)),fill='#6e4a30')
PL_=[(14,128),(70,128),(14,176),(70,176),(14,224),(70,224)]
for x,y in PL_: plot(x,y)
# grass tufts, flowers
for _ in range(60):
    x=random.randrange(W);y=random.randrange(HOR+6,H)
    if 40<x<90 and True: continue
    d.point((x,y),fill=random.choice(['#f6ebfd','#ffd54a','#f280b4']))
# lamp post
d.rectangle((118,112,119,134),fill='#1a1030');d.rectangle((116,106,121,111),fill='#ffe5a0')
im.save('../assets/ph-garden-scene.png')
print(PL_)

# home variant: same terrain, no plots, no path; meadow with flowers
im2=Image.open('../assets/ph-garden-scene.png').convert('RGBA')
base=Image.new('RGBA',(W,H));base.paste(src.crop((0,0,130,98)),(0,0))
d2=ImageDraw.Draw(base)
for y in range(HOR,H):
    for x in range(W):
        t=((x//8)+((y-HOR)//8))%2; c=G[t]
        if (x*7+y*13)%23==0: c=GD
        d2.point((x,y),fill=c)
for y in range(HOR,HOR+4):
    for x in range(W): d2.point((x,y),fill='#4a8a55' if (x+y)%2==0 else '#3d8a49')
random.seed(3)
for _ in range(90):
    x=random.randrange(W);y=random.randrange(HOR+6,H)
    d2.point((x,y),fill=random.choice(['#f6ebfd','#ffd54a','#f280b4','#357a41']))
base.save('../assets/ph-home-scene.png')
