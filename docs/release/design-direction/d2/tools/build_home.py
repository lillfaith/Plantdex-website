from d2lib import *
EH='../environment/hero/'
TH='../../../../../public/cards/thumb/%s.webp'
CARD='../../d-hybrid/assets/card/taraxacum-officinale.webp'
def band(w,top,h,sprite='taraxacum-officinale',card=False,cw=114):
    """E hero layers (bg flat + bench + sprite + fg overlay) cropped to a window [top, top+h) of the 396px scene; placed at screen y=Y by caller."""
    Y=''
    def L(src,x,y,wd,extra=''): return '<img class="d2-px d2-abs" src="%s" style="left:%dpx;top:%dpx;width:%dpx;%s" alt="">'%(src,x,y,wd,extra)
    ox=(w-390)//2
    s=L(EH+'hero-background-layers-flat@3x.png',ox,0,390)+L(EH+'card-shelf-prop@3x.png',ox+18,322,222)
    # flat shadow (one plum shape, down-right), then sprite standing on the ground at the right of the bench
    s+='<div class="d2-abs" style="left:%dpx;top:%dpx;width:92px;height:12px;background:rgba(42,26,69,.47)"></div>'%(ox+270,350)
    if sprite: s+=L(SPR+sprite+'.png',ox+243,262,138)
    if card: s+='<img class="d2-abs" src="%s" style="left:%dpx;top:%dpx;width:%dpx;box-shadow:4px 5px 0 rgba(42,26,69,.47)" alt="Dandelion card">'%(CARD,ox+130-cw//2,322-int(cw*1.62),cw)
    s+=L(EH+'hero-foreground-overlay@3x.png',ox,372,390)
    return '<div class="d2-abs" style="left:0;right:0;top:%dpx;height:%dpx;overflow:hidden"><div class="d2-abs" style="left:0;right:0;top:%dpx;height:396px">%s</div></div>'%(0,h,-top,s)
def chips(names):
    return '<div style="display:flex;gap:10px;margin-top:10px">'+''.join('<div style="text-align:center;width:64px"><img src="%s" style="width:64px;display:block" alt=""><div class="d2-cap" style="margin-top:3px;font-size:13px">%s</div></div>'%(TH%k,n) for k,n in names)+'</div>'
def rowline(t,s,bar=None,gold=False):
    return '<div style="padding:8px 0;border-top:3px solid #42296f"><div style="display:flex;justify-content:space-between"><span class="d2-label">%s</span><span class="d2-cap">%s</span></div>%s</div>'%(t,s,('<div class="d2-bar%s" style="margin-top:6px"><i style="width:%d%%"></i></div>'%(' d2-bar--gold' if gold else '',bar)) if bar is not None else '')
STATES={
 'new':None,
 'first-find':dict(g='Dandelion is in your Garden.',sprite='taraxacum-officinale-sprout',kick='Just found',h='Next: learn Dandelion',p='Read its card, then answer a short check. Learned plants grow in your Garden.',chips=[('taraxacum-officinale','Dandelion')],cta='Learn Dandelion',rows=[('Found','[actual value] of 45',2)],cardthumb=True),
 'learning':dict(g='Welcome back, [actual name]',sprite='taraxacum-officinale-sprout',kick='Found, not yet learned',h='[actual value] cards are waiting',p='Finish learning a card to grow its plant in your Garden.',chips=[('taraxacum-officinale','Dandelion'),('plantago-major','[plant]'),('chenopodium-album','[plant]')],cta='Learn [plant]',rows=[('Found','[actual value] of 45',20),('Learned','[actual value] of 45',8)]),
 'mastery':dict(g='Welcome back, [actual name]',sprite='taraxacum-officinale-growing',kick='Learned, not yet mastered',h='[plant] can be mastered',p='Open its card to see what mastery needs. A mastered plant flowers in your Garden.',chips=[('plantago-major','[plant]'),('oxalis-stricta','[plant]')],cta='Master [plant]',rows=[('Learned','[actual value] of 45',30),('Mastered','[actual value] of 45',12)]),
 'research':dict(g='Welcome back, [actual name]',sprite='taraxacum-officinale-growing',kick='Field Research',h='[actual value] tasks in progress',p=None,chips=None,cta='Continue Field Research',rows=[('[actual task text]','[actual value] of [actual value]',60),('[actual task text]','[actual value] of [actual value]',25),('Today (daily)','[actual value] of [actual value]',0)]),
 'collector':dict(g='Welcome back, [actual name]',sprite='taraxacum-officinale',kick='Your collection',h='Level [actual value]',p=None,chips=None,cta='Find a plant',rows=[('Found','[actual value] of 45',70),('Learned','[actual value] of 45',55),('Mastered','[actual value] of 45',35),('Next Field Card','[actual value] XP to go',60)]),
}
def home(w,h,st):
    small=(w==320)
    b=''
    if st=='new':
        # marketing hero belongs to the first visit only
        b+='<div class="d2-abs" style="left:0;right:0;top:%dpx;height:%dpx;background:#2a1a45"></div>'%(0,200 if not small else 150)
        sy=196 if not small else 150
        b+='<div class="d2-abs" style="left:0;right:0;top:%dpx;height:%dpx;overflow:hidden"><div class="d2-abs" style="left:0;right:0;top:0">%s</div></div>'%(sy,396 if not small else 300,band(w,0,396,card=True,cw=150).replace('top:0;height:396px','top:%dpx;height:396px'%(0 if not small else -96)).replace('overflow:hidden','overflow:hidden'))
        b+=header()
        b+='<div class="d2-abs" style="left:16px;right:16px;top:62px"><p class="d2-sci" style="color:#dd9ef6">Your first adventure</p><h1 class="d2-display" style="color:#fbf4ff;margin-top:2px;%s">Find a plant.<br>Collect its card.</h1>%s</div>'%('font-size:28px' if small else '','' if small else '<p class="d2-body" style="margin-top:6px;max-width:310px">Point your camera at a plant growing outside. PlantDex suggests what it is, and you decide.</p>')
        b+='<div class="d2-actions">'+('' if small else '<p class="d2-label d2-gold" style="align-self:flex-start">Find one: get its card and a garden seedling.</p>')+'<a class="d2-btn d2-btn--primary d2-notch">Open the camera</a><p class="d2-cap" style="text-align:center">PlantDex only suggests. It never says a plant is safe to eat or touch.</p></div>'
        return b+nav('home')
    d=STATES[st]; bh=232 if not small else 150
    b+=band(w,396-bh,bh,sprite=d['sprite']).replace('style="left:0;right:0;top:0px;height:%dpx;overflow:hidden"'%bh,'style="left:0;right:0;top:56px;height:%dpx;overflow:hidden"'%bh,1)
    b+=header()
    y=56+bh+14
    f='<div class="d2-abs" style="left:16px;right:16px;top:%dpx;display:flex;flex-direction:column;gap:%dpx">'%(y,12 if not small else 8)
    f+='<h1 class="d2-section" style="color:#fbf4ff;font-size:%dpx">%s</h1>'%(20 if small else 22,d['g'])
    pl='<div class="d2-plate"><p class="d2-cap" style="color:#dd9ef6;font-weight:700">%s</p><div class="d2-section" style="margin-top:2px;%s">%s</div>'%(d['kick'],'font-size:17px' if small else '',d['h'])
    if d['p'] and not small: pl+='<p class="d2-body" style="margin-top:4px;font-size:15px">%s</p>'%d['p']
    if d['chips'] and not small: pl+=chips(d['chips'])
    if st=='research':
        for t,s_,pc in d['rows'][:2 if small else 3]:
            pl+='<div style="margin-top:8px"><div style="display:flex;justify-content:space-between"><span class="d2-label">%s</span><span class="d2-cap">%s</span></div><div class="d2-bar" style="margin-top:4px"><i style="width:%d%%"></i></div></div>'%(t,s_,pc)
    pl+='</div>'
    f+=pl
    if st!='research':
        rows=d['rows'][:1 if small else (2 if st in ('learning','mastery','first-find') else 4)]
        f+='<div>'+''.join(rowline(t,s_,pc) for t,s_,pc in rows)+'</div>'
    f+='</div>'
    b+=f+'<div class="d2-actions"><a class="d2-btn d2-btn--primary d2-notch">%s</a></div>'%d['cta']
    return b+nav('home')
def build():
    out=[]
    for w,h,s in ((390,844,''),(320,568,'-320')):
        for st in STATES:
            n='home-%s%s'%(st,s); write(n,page(home(w,h,st),title=n,safe=34 if w==390 else 0)); out.append((n,w,h,False))
    return out
if __name__=='__main__': render(build())
