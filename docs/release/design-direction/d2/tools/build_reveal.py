from d2lib import *
ER='../environment/reveal/'
CARD='../../d-hybrid/assets/card/taraxacum-officinale.webp'
PART=[('sparkle-l',60,70),('sparkle-m',320,60),('sparkle-s',40,170),('sparkle-m',338,190),('plus-3',100,30),('plus-3-pink',290,120),('dot-gold',20,110),('dot-gold',350,100),('confetti-1-flat',75,215),('confetti-4-tall',310,235),('confetti-6-flat',150,28),('confetti-2-tall',255,38)]
def reveal(w,h,stage=9):
    small=w==320; ox=(w-390)//2
    stg=lambda n:'' if stage>=n else 'opacity:0;'
    sh=230 if small else 300          # stage height
    ST=56                              # below header
    b='<div class="d2-abs" style="left:0;right:0;top:%dpx;height:%dpx;overflow:hidden;background:#2a1a45">'%(ST,sh)
    # E backdrop: sun burst is the lighting; crop so the sun is behind the card
    b+='<img class="d2-px d2-abs" src="%sreveal-backdrop@3x.png" style="left:%dpx;top:%dpx;width:390px;%s" alt="">'%(ER,ox,-(255-sh//2) if True else 0,'opacity:.55;' if stage<2 else '')
    cw=120 if small else 150; ch=int(cw*1.62); cx=(w//2)-(40 if not small else 24); cy=sh//2-ch//2-(6 if not small else 0)
    # mound the card stands on (E asset), wider than the card; sprite shares it
    mw=198; mx=w//2-mw//2+(8 if not small else 0); my=cy+ch-30
    b+='<img class="d2-px d2-abs" src="%sground-mound@3x.png" style="left:%dpx;top:%dpx;width:%dpx;%s" alt="">'%(ER,mx,my,mw,stg(2))
    b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:%dpx;height:9px;background:rgba(10,6,24,.55)"></div>'%(cx-cw//2+8,cy+ch-4,cw)
    b+='<img class="d2-abs" src="%s" style="left:%dpx;top:%dpx;width:%dpx;box-shadow:5px 6px 0 rgba(10,6,24,.6);%s%s" alt="Dandelion card">'%(CARD,cx-cw//2,cy,cw,stg(3),'' if stage>=4 else 'margin-top:6px;')
    sx=cx+cw//2+(40 if not small else 28); 
    b+=shadow(sx,cy+ch-14,50)+('<div style="%s">%s</div>'%(stg(5),spr_px('taraxacum-officinale-sprout',sx,cy+ch-14)))
    if stage>=5:
        for k,x,y in PART:
            if small and x>260: x-=36
            import PIL.Image as I
            wd,hh=I.open(ER+'particles/%s.png'%k).size if False else I.open(os.path.join(D2,'environment/reveal/particles/%s.png'%k)).size
            b+='<img class="d2-px d2-abs" src="%sparticles/%s.png" style="left:%dpx;top:%dpx;width:%dpx" alt="">'%(ER,k,x+ox*0,min(y,sh-20),wd*3)
    b+='</div>'
    y=ST+sh+8
    b+='<div class="d2-abs" style="left:0;right:0;top:%dpx;text-align:center;%s"><span class="d2-sci" style="color:#dd9ef6">New card</span> <span class="d2-section" style="color:#fbf4ff;margin-left:6px">Dandelion</span></div>'%(y,stg(4))
    y+=34
    rows=['Card added to your Collection','+[actual value] XP','Garden: sprout planted']
    b+='<div class="d2-abs d2-plate" style="left:16px;right:16px;top:%dpx;padding:%s;%s">'%(y,'4px 12px' if small else '8px 14px',stg(6))
    for r in rows: b+='<div class="d2-label" style="padding:%dpx 0;display:flex;gap:8px;align-items:center;font-size:%dpx"><i style="width:10px;height:10px;background:#ffd54a;clip-path:polygon(50%% 0,100%% 50%%,50%% 100%%,0 50%%)"></i>%s</div>'%(3 if small else 5,14 if small else 15,r)
    b+='</div>'
    if small: bar='<div class="d2-actions" style="flex-direction:row;%s"><a class="d2-btn d2-btn--primary d2-notch" style="padding:0 8px;font-size:15px">View in garden</a><a class="d2-btn d2-btn--secondary d2-notch" style="padding:0 8px;font-size:15px">Scan another</a></div>'%stg(8)
    else: bar='<div class="d2-actions" style="%s"><a class="d2-btn d2-btn--primary d2-notch">View in garden</a><a class="d2-btn d2-btn--secondary d2-notch">Scan another</a></div>'%stg(8)
    b+=bar+'<header class="d2-header" style="justify-content:flex-end"><a class="d2-btn d2-btn--tertiary" style="min-width:64px;font-size:16px;%s">Skip</a></header>'%('' if stage<8 else 'opacity:0;')
    return b+nav(None)
def build():
    out=[]
    for w,h,s in ((390,844,''),(320,568,'-320')):
        n='reveal'+s; write(n,page(reveal(w,h),title=n,safe=34 if w==390 else 0)); out.append((n,w,h,False))
    return out
if __name__=='__main__': render(build())
