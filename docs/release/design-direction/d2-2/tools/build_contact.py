"""One contact sheet per review area (FINAL D2.2 images only). Globs relative to d2-2/."""
import os,glob
from PIL import Image,ImageDraw,ImageFont
D=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
F=os.path.join(D,'..','d-botanical-adventure','assets','fonts','outfit-normal-500.ttf')
AREAS=[
 ('home','Returning Home: six states, 390x844 and 320x568',['home/png/*.png']),
 ('garden','Garden: empty / discovered / learned, sprite scale, mastery sheet',['c/png/garden-*.png']),
 ('reveal','Discovery reveal + storyboard + reduced motion',['c/png/reveal*.png']),
 ('explore','Explore: full-width habitats',['c/png/explore*.png']),
 ('mobile','Mobile investigation (MOCKUP measurements)',['mobile/png/*.png']),
]
B_AREAS=[
 ('collection','Collection: 2-col, 3-col, filter sheet, grouped',['b/png/10*.png']),
 ('field-pass','Field Pass',['b/png/20*.png']),
 ('plant-detail','Plant Detail polish: learned, long name, mastered-incomplete',['b/png/30*.png']),
 ('identification','Identification: review, likely, ambiguous, already found, mastery attempt, auth pending',['b/png/40*.png']),
 ('identification-other','Identification: other outcomes (weak, rejected, library-only, expired, failed, offline, refusal)',['b/png/41*.png']),
 ('journal-shelf-board','Journal, Seed Shelf, Field Board (selective)',['b/png/5*.png']),
]
def sheet(key,title,globs,H=600):
    fs=[f for g in globs for f in sorted(glob.glob(os.path.join(D,g))) if 'compare' not in os.path.basename(f) and 'contact' not in os.path.basename(f)]
    if not fs: return 0
    ims=[]
    for f in fs:
        im=Image.open(f).convert('RGB');hh=min(H*2,round(H*im.height/2532)) if im.width in(960,1170) else H;w=round(im.width*hh/im.height)
        if w>H*2: w=H*2;h=round(im.height*w/im.width)
        else: h=hh
        ims.append((os.path.basename(f)[:-4],im.resize((w,h))))
    W=2400;pad=24;x=y=pad;rows=[];row=[];rw=pad
    for n,im in ims:
        if rw+im.width+pad>W and row: rows.append(row);row=[];rw=pad
        row.append((n,im));rw+=im.width+pad
    rows.append(row)
    Ht=110+sum(max(i.height for _,i in r)+60 for r in rows)
    S=Image.new('RGB',(W,Ht),(14,8,26));d=ImageDraw.Draw(S);fo=ImageFont.truetype(F,40);fs_=ImageFont.truetype(F,17)
    d.text((pad,24),title+'  ·  MOCKUPS, not the app',font=fo,fill=(246,235,253));y=100
    for r in rows:
        x=pad
        for n,im in r: S.paste(im,(x,y));d.text((x,y+im.height+8),n,font=fs_,fill=(201,168,238));x+=im.width+pad
        y+=max(i.height for _,i in r)+60
    S.save(os.path.join(D,'contact','contact-%s.png'%key),optimize=True);return len(ims)
for a in AREAS+B_AREAS: print(a[0],sheet(*a))
