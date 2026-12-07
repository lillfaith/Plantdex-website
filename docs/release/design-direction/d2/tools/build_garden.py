from d2lib import *
PX=[(14,128),(70,128),(14,176),(70,176),(14,224),(70,224)]
def garden(w,h,dandelion):
    off=0 if w==390 else -150    # 320x568: scroll the scene so rows 1-2 are in view
    b='<img class="d2-px d2-abs" src="%sph-garden-scene.png" style="left:50%%;margin-left:-195px;top:%dpx;width:390px" alt="">'%(A,off)
    if dandelion:
        x,y=PX[0]; cx=(x+23)*3; by=(y+14)*3+off
        b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:60px;height:14px;border-radius:50%%;background:rgba(42,26,69,.47);margin-left:-26px;margin-top:-2px;transform:translateX(4px)"></div>'%(cx-(0 if w==390 else 0)-(0 if w==390 else 0),by-10) if False else ''
        # shadow is one flat plum shape on the soil, down-right of the plant
        sx=(cx-195)+w//2
        b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:66px;height:12px;background:rgba(42,26,69,.47);border-radius:50%%"></div>'%(sx-27,by-8)
        b+='<img class="d2-px d2-abs" src="%staraxacum-officinale-growing.png" style="left:%dpx;top:%dpx;width:138px" alt="Dandelion, learned">'%(SPR,sx-69,by-78)
    else:
        x,y=PX[0]; sx=(x+23)*3-195+w//2; by=(y+13)*3+off
        # ready marker: a notched gold diamond hovering over the first plot, with a plain-language label
        b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:18px;height:18px;background:#ffd54a;clip-path:polygon(50%% 0,100%% 50%%,50%% 100%%,0 50%%)"></div>'%(sx-9,by-44)
        b+='<div class="d2-abs d2-notch" style="left:%dpx;top:%dpx;width:128px;padding:8px 10px;background:rgba(23,13,43,.9);text-align:center"><span class="d2-label">First plot</span><div class="d2-cap">Waiting for your first find</div></div>'%(sx-64,by-110) if False else ''
    b+=header('Garden')
    t=('Your Garden' if True else '')
    b+='<div class="d2-abs" style="left:16px;right:16px;top:66px"><h1 class="d2-title" style="color:#fbf4ff">%s</h1><p class="d2-body" style="margin-top:6px;max-width:300px;color:#f6ebfd">%s</p></div>'%(t,
      'Each plant you find grows here as you learn it.' if not dandelion else 'Dandelion is growing. It reached this stage when you learned its card.')
    if dandelion:
        pass
    else:
        b+=plate('Find a plant to start','Sprout when found, growing when learned, flowering when mastered.',top=(PX[0][1]+34)*3+off if w==390 else (PX[0][1]+34)*3+off,left=16,right=16) if False else ''
        b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;border:3px dashed #ffd54a"></div>'%(14*3-195+w//2-3,128*3+off-3,46*3+6,26*3+6)
        b+='<div class="d2-abs d2-notch" style="left:16px;right:16px;top:%dpx;background:rgba(23,13,43,.9);padding:10px 14px"><div class="d2-label d2-gold">Your first plot</div><div class="d2-cap">Sprout when found, growing when learned, flowering when mastered.</div></div>'%((128+26)*3+off+14)
    b+='<div class="d2-actions">'+('<div class="d2-label" style="align-self:flex-start">Dandelion <span style="font-weight:500">%s Learned. Master it to see it flower.</span></div>'%stage_diamonds(2) if dandelion else '')+'<a class="d2-btn d2-btn--primary d2-notch">Find a plant</a></div>'+nav('garden')
    return b
def build():
    out=[]
    for dand,nm in ((0,'garden-empty'),(1,'garden-dandelion')):
        for w,h,suf in ((390,844,''),(320,568,'-320')):
            n=nm+suf; write(n,page(garden(w,h,dand),title=n,safe=34 if w==390 else 0)); out.append((n,w,h,False))
    return out
if __name__=='__main__': render(build())
