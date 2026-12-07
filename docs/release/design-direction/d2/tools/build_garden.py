from d2lib import *
from PIL import Image
TOPC='#%02x%02x%02x'%Image.open(os.path.join(D2,'assets/e-garden-base.png')).convert('RGB').getpixel((2,0))
SLOT0=dict(foot=(29,125),bed=(4,106),size=(50,35))
def garden(w,h,dandelion):
    top=96 if w==390 else -70
    b='<div class="d2-abs" style="left:0;right:0;top:0;height:%dpx;background:%s"></div>'%(top+4,TOPC)
    b+='<img class="d2-px d2-abs" src="%se-garden-base.png" style="left:50%%;margin-left:-195px;top:%dpx;width:390px" alt="">'%(A,top)
    fx=SLOT0['foot'][0]*3-195+w//2; fy=SLOT0['foot'][1]*3+top
    bx=SLOT0['bed'][0]*3-195+w//2; by=SLOT0['bed'][1]*3+top
    if dandelion:
        b+='<img class="d2-px d2-abs" src="%staraxacum-officinale-growing.png" style="left:%dpx;top:%dpx;width:138px" alt="Dandelion, learned">'%(SPR,fx-69,fy-96+12)
    else:
        b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;border:3px dashed #ffd54a"></div>'%(bx-3,by-3,50*3+6,35*3+6)
        b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:18px;height:18px;background:#ffd54a;clip-path:polygon(50%% 0,100%% 50%%,50%% 100%%,0 50%%)"></div>'%(fx-9,by-30)
    b+='<div class="d2-abs" style="left:0;right:0;top:0;height:170px;background:linear-gradient(rgba(23,13,43,.75),rgba(23,13,43,0))"></div>'
    b+=header('Garden')
    b+='<div class="d2-abs" style="left:16px;right:16px;top:64px"><h1 class="d2-title" style="color:#fbf4ff">Your Garden</h1><p class="d2-body" style="margin-top:4px;max-width:320px">%s</p></div>'%('Dandelion grows here. It reached this stage when you learned its card.' if dandelion else 'Each plant you find grows here as you learn it.')
    if not dandelion and w==390:
        b+='<div class="d2-abs d2-notch" style="left:16px;right:16px;top:%dpx;background:rgba(23,13,43,.92);padding:10px 14px"><div class="d2-label d2-gold">Your first plot</div><div class="d2-cap">Sprout when found, growing when learned, flowering when mastered.</div></div>'%(by+35*3+14 if w==390 else by+35*3+10)
    b+='<div class="d2-actions">'+('<div class="d2-label" style="align-self:flex-start">Dandelion <span style="font-weight:500">%s Learned. Master it to see it flower.</span></div>'%stage_diamonds(2) if dandelion else '')+'<a class="d2-btn d2-btn--primary d2-notch">Find a plant</a></div>'+nav('garden')
    return b
def build():
    out=[]
    for dand,nm in ((0,'garden-empty'),(1,'garden-dandelion')):
        for w,h,suf in ((390,844,''),(320,568,'-320')):
            n=nm+suf; write(n,page(garden(w,h,dand),title=n,safe=34 if w==390 else 0)); out.append((n,w,h,False))
    return out
if __name__=='__main__': render(build())
