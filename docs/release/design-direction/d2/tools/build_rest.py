from d2lib import *
CARD='../../d-hybrid/assets/card/taraxacum-officinale.webp'
HB='../../d-botanical-adventure/assets/scene/'
def scene(top,f='ph-home-scene'):  # PLACEHOLDER backdrop (E's hero art swaps in here)
    return '<img class="d2-px d2-abs" src="%s%s.png" style="left:50%%;margin-left:-195px;top:%dpx;width:390px" alt="">'%(A,f,top)
def home(w,h,returning):
    gy=370 if w==390 else 250
    b=escene(30 if w==390 else 0,'ph-meadow-ground')
    # light pool + shadows: one light, upper-left, shadows fall down-right
    cx=w//2; cw=150 if w==390 else (90 if returning else 100); ch=int(cw*1.62); cardtop=268 if w==390 else (140 if returning else 176); base_=cardtop+ch
    b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:300px;height:110px;border-radius:50%%;background:radial-gradient(closest-side,rgba(255,229,160,.45),rgba(255,229,160,0));"></div>'%(cx-150,base_-60)
    cardx=cx+10
    b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:%dpx;height:16px;background:rgba(42,26,69,.47);border-radius:50%%"></div>'%(cardx-cw//2+14,base_-6,cw)
    b+='<img class="d2-abs" src="%s" style="left:%dpx;top:%dpx;width:%dpx;transform:rotate(3deg);box-shadow:5px 6px 0 rgba(42,26,69,.47)" alt="Dandelion card">'%(CARD,cardx-cw//2,cardtop,cw)
    sw=116 if w==390 else (72 if returning else 80)
    b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:80px;height:12px;background:rgba(42,26,69,.47);border-radius:50%%"></div>'%(14,base_-6)
    b+='<img class="d2-px d2-abs" src="%staraxacum-officinale.png" style="left:%dpx;top:%dpx;width:%dpx" alt="Dandelion sprite">'%(SPR,-6,base_-int(sw*0.69)+8,sw)
    b+='<div class="d2-abs" style="left:0;right:0;top:0;height:230px;background:linear-gradient(rgba(23,13,43,.7),rgba(23,13,43,0))"></div>'
    b+=header()
    if not returning:
        b+='<div class="d2-abs" style="left:16px;right:16px;top:66px"><p class="d2-sci" style="color:#dd9ef6">Your first adventure</p><h1 class="d2-display" style="color:#fbf4ff;margin-top:2px;'+('' if w==390 else 'font-size:28px')+'">Find a plant.<br>Collect its card.</h1>'+('<p class="d2-body" style="margin-top:8px;max-width:300px">Point your camera at a plant growing outside. PlantDex suggests what it is, and you decide.</p>' if w==390 else '')+'</div>'
        under='' if w!=390 else '<div class="d2-abs" style="left:16px;right:16px;top:%dpx"><p class="d2-label d2-gold">Find one: get its card and a garden seedling.</p></div>'%(base_+22)
        b+=under
        b+='<div class="d2-actions"><a class="d2-btn d2-btn--primary d2-notch">Open the camera</a><p class="d2-cap" style="text-align:center">PlantDex only suggests. It never says a plant is safe to eat or touch.</p></div>'
    else:
        b+='<div class="d2-abs" style="left:16px;right:16px;top:66px"><p class="d2-sci" style="color:#dd9ef6">Welcome back, [actual name]</p><h1 class="d2-title" style="color:#fbf4ff;margin-top:2px;'+('' if w==390 else 'font-size:28px')+'">Find a plant.<br>Collect its card.</h1></div>'
        rows=[('Level [actual value]','[actual value] XP to Level [actual value]','bar'),('Today: Field Research','[actual task text] ([actual value]/[actual value])',''),('Last find: Dandelion','Learned. Master it to see it flower.','')]
        y=base_+(24 if w==390 else 14); rows=rows[:2]
        b+='<div class="d2-abs d2-notch" style="left:16px;right:16px;top:%dpx;background:rgba(23,13,43,.92);padding:%dpx 14px">'%(y,10 if w==390 else 2)
        for t,s,k in rows:
            b+='<div style="padding:6px 0;border-bottom:1px solid #42296f"><div class="d2-label">%s</div><div class="d2-cap">%s</div>%s</div>'%(t,s,'<div style="height:8px;margin-top:6px;background:#42296f"><div style="width:38%;height:8px;background:#c9a8ee"></div></div>' if k else '')
        b+='</div>'
        b+='<div class="d2-actions"><a class="d2-btn d2-btn--primary d2-notch">Find a plant</a></div>'
    return b+nav('home')
HAB=[('Meadow','meadow','[actual value] of [actual value] collected','Open fields and sunny edges'),('Wayside','wayside','[actual value] of [actual value] collected','Roadsides, paths and gaps'),('Wetland','wetland','[actual value] of [actual value] collected','Damp ground and water edges'),('Woodland','woodland','[actual value] of [actual value] collected','Shade and forest floor'),('Garden habitat','garden','[actual value] of [actual value] collected','Real-world yards and beds. Not your virtual Garden.')]
def explore(w,h):
    b=header('Explore')
    b+='<div class="d2-abs" style="left:16px;right:16px;top:64px"><h1 class="d2-title" style="color:#fbf4ff">Explore</h1>'
    b+='<div style="display:flex;gap:8px;margin-top:10px">'+''.join('<span class="d2-notch d2-label" style="flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;background:%s;color:%s">%s</span>'%(((('#e6d3fa','#2a1450') if i==0 else ('#2e1a52','#e6d3fa'))+(t,))) for i,t in enumerate(['Atlas','Research','Learn']))+'</div>'
    b+='<p class="d2-cap" style="margin-top:8px">Plants recorded in Georgia. Statewide records, not what is near you.</p></div>'
    y=190; ph=150 if w==390 else 124
    for i,(n,k,c,d) in enumerate(HAB):
        g=(k=='garden')
        b+='<div class="d2-abs" style="left:16px;right:16px;top:%dpx;height:%dpx;background:#2e1a52;border:3px solid %s;overflow:hidden">'%(y,ph,'#dd9ef6' if g else '#42296f')
        b+='<img class="d2-px d2-abs" src="%shab-%s.png" style="left:0;top:0;width:100%%;height:100%%;object-fit:cover;object-position:center bottom" alt="">'%(HB,k)
        b+='<div class="d2-abs" style="left:0;right:0;bottom:0;background:#fbf4e4;color:#2a1450;padding:8px 12px 10px"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="d2-section" style="font-size:19px">%s</span><span class="d2-cap" style="color:#54417a;font-weight:700">%s</span></div><div style="height:8px;margin-top:5px;background:#d9c9a4"><div style="width:%d%%;height:8px;background:#2a1450"></div></div></div>'%(n,c.replace(' collected',''),20+i*13)
        b+='</div>'; y+=ph+14
    b+='<div class="d2-abs" style="left:16px;right:16px;top:%dpx"><p class="d2-cap">Garden habitat is a real-world place plants grow. Your Garden is the tab where your found plants grow.</p></div>'%y
    return b+nav('compass')
def reveal(w,h,stage=9):
    # stage: 0..9 animation progress (9 = final); used by storyboard
    b=''
    stg=lambda n,s:s if stage>=n else 'opacity:0;'
    cx=w//2; ch=int(190*1.62); ct0=84 if w==390 else 60
    b+='<img class="d2-px d2-abs" src="../../d-hybrid/assets/scene/reveal-stage.png" style="left:50%%;margin-left:-195px;top:0;width:390px;height:%dpx;object-fit:cover;object-position:top;%s" alt="">'%(h,'opacity:.55;' if stage<2 else '')
    b+='<div class="d2-abs" style="left:0;right:0;top:0;height:%dpx;background:repeating-conic-gradient(from 0deg at 50%% %dpx,rgba(255,229,160,.14) 0 6deg,rgba(255,229,160,0) 6deg 20deg);-webkit-mask:radial-gradient(closest-side at 50%% %dpx,#000 30%%,transparent 100%%)"></div>'%(h,ct0+120,ct0+120)
    b+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:340px;height:340px;border-radius:50%%;background:radial-gradient(closest-side,rgba(255,229,160,.55),rgba(255,229,160,0));%s"></div>'%(cx-170,70 if w==390 else 56,stg(2,''))
    cw=190 if w==390 else 150; ch=int(cw*1.62)
    ct=84 if w==390 else 60
    b+='<img class="d2-abs" src="%s" style="left:%dpx;top:%dpx;width:%dpx;box-shadow:6px 8px 0 rgba(10,6,24,.6);%s" alt="Dandelion card">'%(CARD,cx-cw//2,ct,cw,('' if stage>=3 else 'opacity:0;')+('transform:scale(%s);'%('.9' if stage<4 else '1')))
    b+='<img class="d2-px d2-abs" src="%staraxacum-officinale-sprout.png" style="left:%dpx;top:%dpx;width:110px;%s" alt="Dandelion sprout">'%(SPR,cx+cw//2-60,ct+ch-60,stg(5,''))
    b+='<div class="d2-abs" style="left:0;right:0;top:%dpx;text-align:center;%s"><p class="d2-sci" style="color:#dd9ef6">New card</p><h1 class="d2-title" style="color:#fbf4ff">Dandelion</h1></div>'%(ct+ch+14,stg(4,''))
    rows=['Card added to your Collection','+[actual value] XP','Garden: sprout planted']
    ry=ct+ch+82
    b+='<div class="d2-abs d2-notch" style="left:16px;right:16px;top:%dpx;background:rgba(23,13,43,.92);padding:6px 14px;%s">'%(ry,stg(6,''))
    for r in rows: b+='<div class="d2-label" style="padding:6px 0;display:flex;gap:8px;align-items:center"><i style="width:10px;height:10px;background:#ffd54a;clip-path:polygon(50%% 0,100%% 50%%,50%% 100%%,0 50%%)"></i>%s</div>'%r
    b+='</div>'
    if w==390 or True:
        b+='<div class="d2-actions" style="%s"><a class="d2-btn d2-btn--primary d2-notch">View in garden</a><a class="d2-btn d2-btn--secondary d2-notch">Scan another</a></div>'%stg(8,'')
    b+='<a class="d2-abs d2-btn d2-btn--tertiary" style="right:12px;top:48px;z-index:60;min-width:64px;justify-content:center;font-size:15px;%s">Skip</a>'%('' if stage<8 else 'opacity:0;')
    return b
def build():
    out=[]
    for w,h,s in ((390,844,''),(320,568,'-320')):
        for r,nm in ((0,'home-new'),(1,'home-returning')):
            n=nm+s; write(n,page(home(w,h,r),title=n,safe=34 if w==390 else 0)); out.append((n,w,h,False))
        n='reveal'+s; write(n,page(reveal(w,h),title=n,safe=34 if w==390 else 0)); out.append((n,w,h,False))
    write('explore',page(explore(390,844),title='explore')); out.append(('explore',390,844,False))
    return out
if __name__=='__main__': render(build())
