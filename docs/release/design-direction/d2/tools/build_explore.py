from d2lib import *
HB='../environment/habitats/habitat-%s@3x.png'
H=[('meadow','Meadow','Open fields and sunny edges'),('wayside','Wayside','Roadsides, paths and gaps'),('wetland','Wetland','Damp ground and water edges'),('woodland','Woodland','Shade and forest floor'),('garden','Garden habitat','Real yards and beds. Not your Garden tab.')]
def head(w):
    h=header('Explore')
    h+='<div class="d2-abs" style="left:16px;right:16px;top:60px"><h1 class="d2-title" style="color:#fbf4ff">Explore</h1><div class="d2-seg" style="margin-top:8px"><span class="on">Atlas</span><span>Research</span><span>Learn</span></div><p class="d2-cap" style="margin-top:8px">Recorded in Georgia: statewide records, not what is near you.</p></div>'
    return h
def art(k,w,hh,pos='center bottom'):
    return '<div style="width:%dpx;height:%dpx;overflow:hidden;background:#2a1a45"><img class="d2-px" src="%s" style="width:390px;max-width:none;margin-left:%dpx;display:block;margin-top:%dpx" alt=""></div>'%(w,hh,HB%k,-(390-w)//2,-(252-hh)//2)
def full(w,h):
    pw=w-32; ah=150 if w==390 else 120
    b=head(w)+'<div class="d2-abs" style="left:16px;right:16px;top:%dpx;display:flex;flex-direction:column;gap:14px;padding-bottom:140px">'%(184 if w==390 else 176)
    for i,(k,n,d) in enumerate(H):
        g=k=='garden'
        b+='<div style="border:3px solid %s;background:#fbf4e4;color:#2a1450">%s<div style="padding:8px 12px 10px"><div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:2px 8px"><span class="d2-section">%s</span><span class="d2-label" style="font-size:14px">[actual value] of [actual value]</span></div><div class="d2-bar" style="margin-top:6px;background:#d9c9a4"><i style="width:%d%%;background:#2a1450"></i></div><p class="d2-cap" style="color:#54417a;margin-top:5px">%s</p></div></div>'%('#c9a8ee' if g else '#42296f',art(k,pw-6,ah),n,[18,34,12,26,40][i],d)
    b+='</div>'
    return b+nav('compass')
def two(w,h):
    pw=(w-32-12)//2; ah=96
    b=head(w)+'<div class="d2-abs" style="left:16px;right:16px;top:184px;display:grid;grid-template-columns:1fr 1fr;gap:12px">'
    for i,(k,n,d) in enumerate(H):
        g=k=='garden'
        b+='<div style="border:3px solid %s;background:#fbf4e4;color:#2a1450;%s">%s<div style="padding:6px 8px 8px"><div class="d2-label" style="font-size:15px">%s</div><div class="d2-cap" style="color:#54417a">[actual value] of [actual value]</div><div class="d2-bar" style="margin-top:4px;background:#d9c9a4"><i style="width:%d%%;background:#2a1450"></i></div></div></div>'%('#c9a8ee' if g else '#42296f','grid-column:span 2' if False else '',art(k,pw-6,ah),n,[18,34,12,26,40][i])
    b+='</div><p class="d2-cap d2-abs" style="left:16px;right:16px;top:%dpx">Garden habitat is where plants grow in real yards and beds. Your Garden is a separate tab.</p>'%(184+3*(96+80+12)+8)
    return b+nav('compass')
def build():
    out=[]
    for w,h,s in ((390,844,''),(320,568,'-320')):
        for nm,f in (('explore-full',full),('explore-twocol',two)):
            n=nm+s; write(n,page(f(w,h),title=n,safe=34 if w==390 else 0)); out.append((n,w,h,False))
    return out
if __name__=='__main__': render(build())
