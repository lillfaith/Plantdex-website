# PLACEHOLDER garden ground (E's terrain tiles replace). Continues E's meadow layer downward.
from PIL import Image,ImageDraw
import random
random.seed(7)
W,H=130,190
im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im)
G=['#2f6b3a','#327040'];GD='#285c33'
for y in range(H):
    for x in range(W):
        c=G[((x//8)+(y//8))%2]
        if (x*7+y*13)%23==0:c=GD
        d.point((x,y),fill=c)
for y in range(H):
    for x in range(60,70): d.point((x,y),fill='#e3c690' if x==60 else ('#b08e58' if x==69 else '#d2b27a'))
def plot(x,y,w=46,h=26):
    d.rectangle((x+3,y+3,x+w+2,y+h+2),fill=(42,26,69,120))
    d.rectangle((x,y,x+w-1,y+h-1),fill='#8a6a42');d.rectangle((x,y,x+w-1,y),fill='#b08e58')
    d.rectangle((x+2,y+2,x+w-3,y+h-3),fill='#5a3a26')
    for i in range(22): d.point((x+3+random.randrange(w-6),y+3+random.randrange(h-6)),fill='#6e4a30')
PLOTS=[(14,14),(70,14),(14,62),(70,62),(14,110),(70,110)]
for p in PLOTS: plot(*p)
for _ in range(50):
    x=random.randrange(W);y=random.randrange(H)
    if 56<x<74: continue
    d.point((x,y),fill=random.choice(['#f6ebfd','#ffd54a','#f280b4']))
im.save('../assets/ph-garden-ground.png')

im2=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im2)
random.seed(5)
for y in range(H):
    for x in range(W):
        c=G[((x//8)+(y//8))%2]
        if (x*7+y*13)%23==0:c=GD
        d.point((x,y),fill=c)
for _ in range(70):
    d.point((random.randrange(W),random.randrange(H)),fill=random.choice(['#f6ebfd','#ffd54a','#f280b4']))
im2.save('../assets/ph-meadow-ground.png')
