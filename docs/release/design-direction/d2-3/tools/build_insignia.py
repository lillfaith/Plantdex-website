"""D2.3 achievement insignia: 20x20 art px, x3 nearest. One medallion silhouette, one border, one palette.
Ids come from src/lib/achievements.ts (16). Run: python3 build_insignia.py"""
import os
from PIL import Image, ImageDraw, ImageFont
H=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(os.path.dirname(H),'assets','insignia')
P={'w':'#fbf4e4','g':'#8fcf72','G':'#3f8a4a','y':'#f5c84c','Y':'#b8860b','p':'#ea94b6','t':'#62c1b8','b':'#9a643f','v':'#cdbdf5','k':'#2a1850','o':'#f09a52'}
# 10x10 glyphs, one per achievement id
G={
'first-find':["....gg....","...gGggg..","..gggGgg..",".ggg.G..gg","gg...G..gg","......G...","......G...","......G...","....bbbbb.","....bbbbb."],
'forager-10':["..g.......","..gG..gg..",".gggg.gGg.",".gGgggggg.","..ggGGGg..","...gGG....","....G..gg.","...gG.gGg.","...G..ggg.","..........".replace('.','.')],
'explorer-25':["...yyyy...","..y.vv.y..",".y..vv..y.",".yv.vkv.vy","yvvvkkkvvy","y.v.kkk.vy",".y..vk..y.",".y..vv..y.","..y.vv.y..","...yyyy..."],
'rare-finder':["....pp....","..pp..pp..",".p..yy..p.","pp.yyyy.pp","p.yyYYyy.p","pp.yyyy.pp",".p..yy..p.","..pp..pp..","....pp....","....G....."],
'epic-finder':["....yy....","....yy....","...yyyy...","yyyyyyyyyy",".yyyYYyyy.","..yyyyyy..","..yyYYyy..",".yyy..yyy.",".yy....yy.","y........y"],
'complete-collection':["..vv..vv..",".vwwv.vwwv","vwggwvwggw","vwgGwvwGgw","vwwwwvwwww","vwppwvwppw","vwwwwvwwww",".vvvv.vvvv","..........",".yy.yy.yy."],
'first-research':[".bbbbbbbb.",".bwwwwwwb.",".bwkkkkwb.",".bwwwwwwb.",".bwkkkwwb.",".bwwwwwwb.",".bwkkkkwb.",".bwwwwwwb.",".bbbbbbbb.","...y..y..."],
'research-10':["...vvvv...","..v....v..",".v......v.",".v......v.",".v......v.","..v....vv.","...vvvvvv.","........vb",".........b","..........".replace('.','.')],
'seasonal-sweep':["....gg....","..gGggGG..",".gggGgggg.","pp...G..yy","ppp..G.yyy","pp.......y","tt...b..oo","ttt..b.ooo",".tt..b.oo.","....bb...."],
'backyard-collection':["..........","y.y.y.y.y.","wwwwwwwww.","wbwbwbwbw.","wbwbwbwbw.","wwwwwwwww.","wbwbwbwbw.","wbwbwbwbw.","GgGgGgGgGg","gGgGgGgGgG"],
'habitat-woodland':["....G.....","...GGG....","...GgG....","..GGgGG...",".GGggGgG..","...GgG....","..GGGgGG..",".GGgGggGG.","....bb....","....bb...."],
'habitat-meadow':["..........",".....p....","....ppp...",".....y....",".y...G....","yyy..G..gg",".y...GGgg.","G.G..G.G.G","GGGGGGGGGG","gGgGgGgGgG"],
'habitat-wetland':[".....b....",".....b..b.",".....b..b.","....bb..b.","....G...G.","...G.G.G.G","..G..G.G..","ttttttttt.",".t.tt.tt.t","tttttttttt"],
'habitat-garden':["..........","...vvvv...","..vwwwwv..","..vwwwwv..","...vvvv...","...bb.....","...bb..g..","..bbbb.gg.","..bbbbggG.","..bbbbbbbb"],
'habitat-wayside':["......yy..","....yyyyy.",".....yyyy.","......b...","......b...","......b..y","..vv..b.yy","vvvvvvbvvv","vwvwvwbwvw","vvvvvvbvvv"],
'habitat-sweep':["...vvvv...","..vtGtgv..",".vtGGgggv.","vtGggvpgpv","vtgggvpppv","vvvvvvvvvv","vygvvgvvyv",".vggggggv.","..vyyyyv..","...vvvv..."],
}
def medal(gid,earned):
    S=20; im=Image.new('RGBA',(S,S),(0,0,0,0)); px=im.load()
    ring,edge,inner=(('#f5c84c','#2a1850','#3a2370') if earned else ('#6a5a90','#1f1340','#2a1850'))
    for y in range(S):
        for x in range(S):
            d=((x-9.5)**2+(y-9.5)**2)**.5
            if d<=9.6: px[x,y]=_c(edge)
            if d<=8.6: px[x,y]=_c(ring)
            if d<=7.6: px[x,y]=_c(inner)
    if earned:
        for (x,y) in ((6,3),(7,3),(5,4)): px[x,y]=_c('#fff0b0')   # rim highlight
        for (x,y) in ((13,16),(14,16),(14,15)): px[x,y]=_c('#b8860b')
    else:
        px[6,3]=px[7,3]=px[5,4]=_c('#8a7ab0')
    for r,row in enumerate(G[gid]):
        row=(row+'..........')[:10]
        for c,k in enumerate(row):
            if k=='.': continue
            col=P[k]
            if not earned: col='#8a7ab0' if k in 'wvyYtp' or k in 'gGobk' and k in 'gGo' and False else ('#8a7ab0' if k in 'wvyYtpgo' else '#5e4f86')
            px[5+c,5+r]=_c(col)
    return im
def _c(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))+(255,)
NAMES={}
import re
src=open(os.path.join(H,'..','..','..','..','..','src','lib','achievements.ts')).read()
for m in re.finditer(r"id: '([a-z0-9-]+)',\s*name: '([^']+)'",src): NAMES[m.group(1)]=m.group(2)
assert set(NAMES)==set(G),(set(NAMES)^set(G))
for gid in G:
    medal(gid,True).resize((60,60),Image.NEAREST).save(os.path.join(OUT,gid+'.png'))
    medal(gid,False).resize((60,60),Image.NEAREST).save(os.path.join(OUT,gid+'-locked.png'))
# sheet
cols=4; ids=list(G); rows=(len(ids)+cols-1)//cols; cw,ch=210,112
sh=Image.new('RGB',(cols*cw,rows*ch+34),'#170d2b'); d=ImageDraw.Draw(sh)
try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12); f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
except Exception: f=f2=ImageFont.load_default()
d.text((10,10),'D2.3 achievement insignia: earned / locked. Ids and names from src/lib/achievements.ts',font=f2,fill='#cdbdf5')
for i,g in enumerate(ids):
    x=(i%cols)*cw; y=34+(i//cols)*ch
    for j,v in enumerate(('','-locked')):
        sh.paste(Image.open(os.path.join(OUT,g+v+'.png')),(x+12+j*70,y+8),Image.open(os.path.join(OUT,g+v+'.png')))
    d.text((x+12,y+74),NAMES[g],font=f,fill='#e8def9'); d.text((x+12,y+90),g,font=f,fill='#8a7ab0')
sh.save(os.path.join(os.path.dirname(H),'png','insignia-sheet.png')); print(len(ids))
