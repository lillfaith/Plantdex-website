from d2lib import *
from PIL import Image
TOPC='#%02x%02x%02x'%Image.open(os.path.join(D2,'assets/e-garden-scurve-base.png')).convert('RGB').getpixel((2,0))
SLOT0=dict(foot=(29,125),bed=(4,106),size=(50,35)); SLOT1=dict(bed=(84,100),size=(46,35))
CAPT={'empty':None,'sprout':('Dandelion','Found','1','Learn Dandelion','Read its card and answer a short check to grow it.','taraxacum-officinale-sprout'),
      'learned':('Dandelion','Learned','2','Master Dandelion','Open its card to see what mastery needs. Mastered plants flower.','taraxacum-officinale-growing')}
def garden(w,h,k):
    small=w==320; top=96 if not small else -70; c=CAPT[k]
    b='<div class="d2-abs" style="left:0;right:0;top:0;height:%dpx;background:%s"></div>'%(top+4,TOPC)
    b+='<img class="d2-px d2-abs" src="%se-garden-scurve-base.png" style="left:50%%;margin-left:-195px;top:%dpx;width:390px" alt="">'%(A,top)
    ox=w//2-195
    fx=SLOT0['foot'][0]*3+ox; fy=SLOT0['foot'][1]*3+top; bx=SLOT0['bed'][0]*3+ox; by=SLOT0['bed'][1]*3+top
    # future hook (not built): one quiet planting mark on the next bed, 5px plus, plum-on-soil
    hx=(SLOT1['bed'][0]+25)*3+ox; hy=(SLOT1['bed'][1]+17)*3+top
    b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:15px;height:3px;background:#8a6a42"></div><div class="d2-abs" style="left:%dpx;top:%dpx;width:3px;height:15px;background:#8a6a42"></div>'%(hx-6,hy,hx,hy-6)
    if c:
        b+=shadow(fx,fy,66)+spr_px(c[5],fx,fy)
        b+='<div class="d2-abs d2-sel" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx"></div>'%(bx,by,150,105)
    else:
        b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:150px;height:105px;border:3px dashed #ffd54a"></div>'%(bx,by)
    b+=header('Garden')
    b+='<div class="d2-abs d2-plate d2-plate--scrim" style="left:16px;right:16px;top:62px"><h1 class="d2-section" style="color:#fbf4ff">Your Garden</h1><p class="d2-cap" style="margin-top:2px">%s</p></div>'%('Plants you find grow here as you learn and master them.' if not small else 'Found plants grow here.')
    if c:
        bar='<div class="d2-actions"><div style="align-self:stretch;display:flex;justify-content:space-between;align-items:center"><span class="d2-label">%s <span class="d2-stage">%s</span> %s</span></div>%s<a class="d2-btn d2-btn--primary d2-notch">%s</a></div>'%(c[0],''.join('<i class="f"></i>' if i<int(c[2]) else '<i></i>' for i in range(3)),c[1],'' if small else '<p class="d2-cap" style="align-self:flex-start">%s</p>'%c[4],c[3])
    else:
        bar='<div class="d2-actions">%s<a class="d2-btn d2-btn--primary d2-notch">Find a plant</a></div>'%('' if small else '<p class="d2-cap" style="align-self:flex-start">Your first plant will grow in the outlined bed.</p>')
    return b+bar+nav('garden')
def build():
    out=[]
    for k in CAPT:
        for w,h,suf in ((390,844,''),(320,568,'-320')):
            n='garden-%s%s'%(k,suf); write(n,page(garden(w,h,k),title=n,safe=34 if w==390 else 0)); out.append((n,w,h,False))
    return out
if __name__=='__main__': render(build())
