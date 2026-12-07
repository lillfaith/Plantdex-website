from PIL import Image,ImageDraw,ImageFont
import os
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F=lambda s:ImageFont.truetype(H+'/assets/fonts/outfit-700.ttf',s)
FAM={'world':(23,13,43),'paper':(251,244,228),'plain':(239,232,248)}
def tile(n,w): 
    i=Image.open(f'{H}/png/{n}.png').convert('RGB'); return i.resize((w,int(i.height*w/i.width)),Image.LANCZOS)
def strip(items,out,w,title,sub):
    gap=44; hh=60; ims=[tile(n,w) for n,_,_ in items]; Ht=ims[0].height
    sh=Image.new('RGB',(len(items)*(w+gap)+gap,Ht+hh+90),(34,26,52)); d=ImageDraw.Draw(sh)
    d.text((gap,14),title,font=F(26),fill=(246,235,253)); d.text((gap,48),sub,font=ImageFont.truetype(H+'/assets/fonts/outfit-normal-500.ttf',16),fill=(227,211,243))
    for k,(n,cap,fam) in enumerate(items):
        x=gap+k*(w+gap); y=hh+40; sh.paste(ims[k],(x,y))
        d.rectangle([x,y+Ht+8,x+w,y+Ht+14],fill=FAM[fam] if fam!='paper' else (217,201,164))
        d.text((x,y+Ht+22),cap,font=F(17),fill=(246,235,253))
        if k<len(items)-1:
            ax=x+w+8; ay=y+Ht//2; d.polygon([(ax,ay-10),(ax+24,ay),(ax,ay+10)],fill=(255,213,74))
    sh.save(out)
strip([('01-home-new','1 Home','world'),('03-scan-capture','2 Camera','world'),('05-photo-review','3 Review','paper'),('06-consent','4 Consent','plain'),('07-identifying','5 Identifying','world'),('08-result-likely','6 Result','paper'),('12a-account-gate','7 Account','plain'),('13-reveal','8 Reveal','world'),('14-garden-after-award','9 Garden','world')],H+'/png/journey-strip.png',250,'MOCKUP: design exploration, not the app. First-find journey','World = plum/dusk scenery, paper = ivory reading, plain = calm utility. Bar under each screen shows its ground.')
def board():
    groups=[('Play: world','world',['01-home-new','14-garden-after-award']),('Learn: paper','paper',['08-result-likely','05-photo-review']),('Trust: plain','plain',['06-consent','12a-account-gate'])]
    w=250; gap=18; gg=60
    ims={n:tile(n,w) for g in groups for n in g[2]}; Ht=ims['01-home-new'].height
    W=gg*2+sum(len(g[2])*(w+gap) for g in groups)+gg; sh=Image.new('RGB',(W,Ht+130),(34,26,52)); d=ImageDraw.Draw(sh)
    d.text((gg,14),'MOCKUP: design exploration, not the app. One product, three jobs',font=F(26),fill=(246,235,253))
    x=gg
    for t,fam,ns in groups:
        d.text((x,70),t,font=F(22),fill=(255,213,74))
        for n in ns: sh.paste(ims[n],(x,112)); x+=w+gap
        x+=gg
    sh.save(H+'/png/one-product-sheet.png')
board()
