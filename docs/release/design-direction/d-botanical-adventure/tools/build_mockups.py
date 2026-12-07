#!/usr/bin/env python3
"""Direction D2 mockups. `python3 tools/build_scenes.py && python3 tools/build_mockups.py [--render]`.
Writes src/*.html (+ png/*.png with --render, Chrome via Playwright, DPR 3). MOCKUPS ONLY, sample data."""
import os, sys, json
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); os.chdir(R)
os.makedirs('src',exist_ok=True); os.makedirs('png',exist_ok=True); os.makedirs('assets/spr',exist_ok=True)
herbs={h['id']:h for h in json.load(open('../../../../src/data/herbs.json'))['herbs']}
byn={h['cardNumber']:h for h in herbs.values()}
def spr(id,stage=''):
    n=id+('-'+stage if stage else ''); dst='assets/spr/%s.png'%n
    if not os.path.exists(dst):
        im=Image.open('assets/sprite/%s.png'%n).convert('RGBA'); im.crop(im.getbbox()).save(dst)
    return dst
def dims(p): return Image.open(p).size
MOCK='MOCKUP: design exploration, not the app'
def page(body,w=390,h=844,title='',ivory=False,extra=''):
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
    '<title>%s</title><link rel="stylesheet" href="../dx-extra.css"><style>:root{--w:%dpx}%s</style></head><body>'
    '<div class="scr" style="height:%dpx">%s</div></body></html>')%(title,w,extra,h,body)

GL=lambda n,t='lilac':'<img class="px" src="assets/scene/g-%s-%s.png" alt="">'%(n,t)
def nav(active,w=390,items=None):
    items=items or [('home','Home'),('cards','Collection'),('scan','Scan'),('garden','Garden'),('compass','Explore')]
    h=''.join('<div class="%s"><img class="px" src="assets/scene/g-%s-%s.png" alt="">%s</div>'%('on' if k==active else '',g,'gold' if k==active else 'lilac',l) for (g,l),k in zip(items,[i[0] for i in items]))
    return '<nav class="nav%s" aria-label="Primary">%s</nav>'%(' n7' if len(items)>5 else '',h)
def sp_img(id,stage='',w=None,h=None,filt='',cls=''):
    p=spr(id,stage); sw,sh=dims(p); 
    st='width:%dpx;'%w if w else 'height:%dpx;'%h
    return '<img class="px %s" src="%s" alt="" style="%s%s">'%(cls,p,st,filt)

# ---------- 01 collection ----------
STATE={1:'mastered',2:'found',3:'learned',4:'new',14:'found',8:'learned',10:'found',12:'found',17:'found'}
SEL=3
def card(n,sel=False,w=169,cap=True,small=False):
    h=byn[n]; st=STATE.get(n)
    tilt=' style="transform:rotate(-2deg)"' if st=='new' else ''
    if st:
        ring='box-shadow:0 0 0 3px var(--gold);border-radius:8px;' if st=='mastered' else ''
        art='<span class="cardf" style="%s"%s><img class="art" src="assets/thumb/%s.webp" alt="%s card, number %d"></span>'%(ring,'' if not tilt else ' ',h['id'],h['commonName'],n)
        if st=='new': art='<span style="display:block;transform:rotate(-2.5deg)">%s</span>'%art
        pips={'found':1,'learned':2,'mastered':3,'new':1}[st]
        pp=''.join('<i class="pip %s"></i>'%('g' if st=='mastered' else 'f') if i<pips else '<i class="pip"></i>' for i in range(3))
        word={'found':'Found','learned':'Learned','mastered':'Mastered','new':'New'}[st]
        wcol='gold' if st in('new','mastered') else ''
        sub='<span class="%s" style="font-weight:700">%s</span>'%(wcol,word)
    else:
        sz=64 if not small else 44
        art='<span class="cardf silh" style="display:flex"><span class="n">%02d</span>%s<img class="lk px" src="assets/scene/g-lock-lilac.png" alt="" style="width:%dpx;height:%dpx"></span>'%(n,sp_img(h['id'],'',h=sz,cls='sp'),21 if not small else 14,21 if not small else 14)
        pp=''.join('<i class="pip"></i>' for _ in range(3)); sub='<span>Not found</span>'
    if not cap: return '<div style="width:%dpx">%s</div>'%(w,art)
    nm=h['commonName'] if st else '#%02d &middot; %s'%(n,h['season'].capitalize())
    cs='font-size:15px' if not small else 'font-size:13px'
    if sel:
        return ('<div style="width:%dpx;background:var(--lilac-300);color:var(--ink);padding:8px 8px 9px;margin:-8px -8px 0">%s<div style="margin-top:8px;font-family:var(--serif);font-weight:600;%s">%s</div><div class="cap" style="color:var(--ink)">%s %s &middot; #%02d</div></div>'%(w+16,art,cs,nm,pp,sub.replace('class="','class="x '),n))
    return '<div style="width:%dpx">%s<div style="margin-top:9px;font-family:var(--serif);font-weight:600;%s;color:#fbf4ff">%s</div><div class="cap">%s%s%s</div></div>'%(w,art,cs,nm,pp,sub,'' if st else '')
def collection(w=390,cols=2,nums=None,noresults=False,h=844):
    pad=16; gap=14 if cols==2 else 10
    cw=(w-2*pad-gap*(cols-1))//cols
    nums=nums or list(range(1,7))
    if noresults:
        body=('<div class="ab" style="left:%dpx;right:%dpx;top:300px;text-align:center">%s<div class="h1" style="font-size:24px;margin-top:18px">No plant matches &ldquo;lily&rdquo;</div>'
        '<p style="margin-top:10px;color:var(--lilac-100);font-size:16px">Names and numbers on your 45 cards are searched. Try part of a name, or a card number.</p><p style="margin-top:22px"><span class="ln">Clear search</span></p></div>')%(pad,pad,sp_img('oxalis-stricta','sprout',h=64,filt='opacity:.55;'))
        count='0 results'
    else:
        rows=[nums[i:i+cols] for i in range(0,len(nums),cols)]
        body='<div class="ab" style="left:%dpx;right:%dpx;top:%dpx">'%(pad,pad,222 if cols==2 else 214)
        for r in rows:
            body+='<div style="display:flex;gap:%dpx;position:relative;z-index:2">%s</div><div class="shelf" style="margin:-3px -%dpx 18px;position:relative;z-index:1;width:%dpx"></div>'%(gap,''.join(card(n,n==SEL,cw,small=cols==3) for n in r),pad,w)
        body+='</div>'; count='9 of 45'
    return page(
     '<div class="mock">%s</div><img class="px ab" src="assets/scene/night-strip.png" style="left:0;top:0;width:%dpx;opacity:.9" alt="">'%(MOCK,w)+
     '<div class="ab" style="left:%dpx;right:%dpx;top:40px;display:flex;justify-content:space-between;align-items:baseline"><h1 class="h1">Collection</h1><span style="font-size:16px;font-weight:600;color:var(--lilac-100)"><b class="gold" style="font-weight:800">%s</b></span></div>'%(pad,pad,count)+
     '<div class="ab tabs" style="left:%dpx;right:%dpx;top:118px;overflow:hidden"><span class="on">All</span><span>Found</span><span>Learned</span><span>Mastered</span><span>New</span></div>'%(pad,pad)+
     '<div class="ab" style="left:%dpx;right:%dpx;top:158px;height:40px;border-bottom:2px solid var(--lilac-400);display:flex;align-items:center;gap:10px;color:%s;font-size:16px">%s%s</div>'%(pad,pad,'#fbf4ff' if noresults else 'var(--lilac-100)',GL('search','lilac').replace('class="px"','class="px" style="width:21px"'),'lily' if noresults else 'Search plants')+
     body+nav('cards',w),w,h,'Collection')
# ---------- 02 plant detail ----------
SB='<svg width="38" height="38" viewBox="0 0 8 8" shape-rendering="crispEdges"><path d="M2 0h4v1h1v1h1v4h-1v1h-1v1H2V7H1V6H0V2h1V1h1z" fill="%s"/>%s</svg>'
def stepper(done,w,sid='taraxacum-officinale'):
    sts=[('sprout','Found'),('growing','Learned'),('','Mastered')]
    out=''
    for i,(stg,lab) in enumerate(sts):
        on=i<done
        im=sp_img(sid,stg,h=54,filt='' if on else 'filter:brightness(0) opacity(.28);')
        out+='<div style="text-align:center;flex:1">%s<div style="margin-top:6px;font-weight:%d;color:%s;font-size:14px"><i class="pip %s" style="margin-right:5px"></i>%s</div></div>'%(im,700 if on else 500,'var(--ink)' if on else 'var(--ink-2)','g' if (on and i==2) else ('f' if on else ''),lab)
    return '<div class="stepper" style="align-items:flex-end;padding:0 4px">%s</div>'%out
def detail(w=390,locked=False,full=False):
    n=1 if not locked else 5; hb=byn[n]; sid=hb['id']
    cw=min(196,w-110); ch=int(cw*648/400)
    hero_h=ch+96
    if locked:
        art=('<div class="silh" style="width:%dpx;height:%dpx;border-radius:8px;box-shadow:0 7px 0 #0b0617"><span class="n" style="font-size:30px;left:14px;top:12px">%02d</span>%s<img class="lk px" src="assets/scene/g-lock-lilac.png" alt="" style="width:27px;height:27px;right:14px;bottom:14px"></div>')%(cw,ch,n,sp_img(sid,'',h=96,cls='sp'))
        below='<div class="ab" style="left:0;right:0;top:%dpx;text-align:center;color:var(--lilac-100);font-size:15px">Locked &middot; card %d of 45</div>'%(hero_h-20,n)
        name,latin=hb['commonName'],hb['scientificName']
    else:
        art='<img src="assets/card/dandelion-front.webp" alt="Dandelion card, front" style="width:%dpx;display:block;border-radius:8px;box-shadow:0 7px 0 #0b0617;transform:rotate(-2deg)">'%cw
        below='<div class="ab" style="left:0;right:0;top:%dpx;text-align:center"><span class="ln" style="font-size:15px">Turn the card over</span></div>'%(hero_h-22)
        name,latin='Dandelion','Taraxacum officinale'
    top=('<div class="mock">%s</div><img class="px ab" src="assets/scene/sky-dusk.png" style="left:0;top:0;width:%dpx;height:%dpx;object-fit:cover;object-position:bottom" alt="">'%(MOCK,w,hero_h+24)+
     '<div class="ab" style="left:0;right:0;top:34px;display:flex;justify-content:center">%s</div>%s'%(art,below))
    sheet_top=hero_h+8
    done=0 if locked else 1
    cta=('<a class="go" style="margin-top:20px">%s Scan to collect</a><p style="margin-top:12px;font-size:15px;color:var(--ink-2)">Collecting needs a photo taken with the camera here. A photo from your library can identify a plant but will not collect it.</p>'%GL('scan','ink').replace('class="px"','class="px" style="width:24px"') if locked else
         '<a class="go" style="margin-top:20px;width:100%%">Learn this card</a><p style="margin-top:10px;font-size:15px;color:var(--ink-2)">A short check on what the card prints. Nothing outdoors is asked.</p>')
    facts=[('Season',hb['season'].capitalize()),('Rarity',hb['rarity']),('Card','%d of 45'%n)]
    f='<div style="display:flex;gap:22px;margin-top:16px;font-size:15px">%s</div>'%''.join('<div><div style="color:var(--ink-2);font-size:14px">%s</div><div style="font-family:var(--serif);font-weight:600;font-size:18px">%s</div></div>'%x for x in facts)
    b=herbs['taraxacum-officinale']['back']
    def row(l,v): return '<div style="display:grid;grid-template-columns:%dpx 1fr;gap:12px;padding:12px 0;border-top:1px solid var(--rule)"><div style="color:var(--ink-2);font-size:14px;padding-top:2px">%s</div><div style="font-family:var(--serif);font-size:17px;line-height:1.35">%s</div></div>'%(104 if w>340 else 92,l,v)
    if locked:
        more=('<h2 class="h2" style="margin-top:28px;font-family:var(--serif);font-size:22px">What you can read now</h2><p style="margin-top:8px;font-size:16px;line-height:1.5">The rest of the card, including what it prints on the back, opens once you have collected it. Reading is never gated behind being outdoors; collecting is.</p>'
              '<p style="margin-top:18px;font-size:15px;color:var(--ink-2);border-left:3px solid var(--rule);padding-left:12px">Identification from a photo is a suggestion, not a confirmation. Do not eat or use a wild plant on that basis.</p>')
    else:
        more=('<h2 style="margin-top:30px;font-family:var(--serif);font-size:22px;font-weight:600">Traditional use, as printed on the card</h2>'
         '<p style="margin-top:6px;font-size:15px;color:var(--ink-2)">The card records how people have traditionally used this plant. It is not evidence that the plant treats anything.</p>'
         '<div style="margin-top:8px">'+row('Healing Traits',' &middot; '.join(b['healingTraits']))+row('Compounds',' &middot; '.join(b['compounds']))+row('Taste',' &middot; '.join(b['taste']))+row('Preparations',' &middot; '.join(b['preparations']))+row('Usable parts',' &middot; '.join(b['usableParts']))+'</div>'
         '<p style="margin-top:16px;font-size:15px;color:var(--ink);background:var(--ivory-2);padding:12px 14px;border-left:4px solid var(--gold-lo)">Preparations are described here, not recommended. Check any wild plant in person with someone who knows it before it goes near your mouth. <span class="ln">Full safety guidance</span></p>'
         '<div style="margin-top:26px;font-size:15px;color:var(--ink-2)">Add a note to your journal for this plant &middot; <span class="ln">Open journal</span></div>')
    sheet=('<div class="ab ivory" style="left:0;right:0;top:%dpx;padding:26px 20px 100px;min-height:900px">'
      '<div class="ab" style="left:0;right:0;top:-12px;height:12px;background:var(--ivory);clip-path:polygon(0 100%%,0 50%%,4%% 50%%,4%% 0,10%% 0,10%% 50%%,20%% 50%%,20%% 0,34%% 0,34%% 50%%,48%% 50%%,48%% 0,60%% 0,60%% 50%%,76%% 50%%,76%% 0,88%% 0,88%% 50%%,100%% 50%%,100%% 100%%)"></div>'
      '<h1 style="font-family:var(--serif);font-weight:600;font-size:34px;line-height:1.05">%s</h1><div class="lat" style="font-size:19px;margin-top:2px;color:var(--ink-2)">%s</div>%s'
      '<div style="margin-top:26px">%s</div>%s%s</div>')%(sheet_top,name,latin,f,stepper(done,w,sid),cta,more)
    hh=844 if not full else 1900
    return page(top+sheet+nav('cards',w),w,hh,name,extra='.scr{overflow:hidden}')

# ---------- 03 garden empty ----------
def garden(w=390):
    h=844; top=h-708
    beds=''
    for (cx,y,s) in [(30,130,2),(100,130,2),(30,152,2),(100,152,2),(30,172,3),(100,172,3)]:
        bw=30*s; beds+='<img class="px ab" src="assets/scene/bed.png" style="left:%dpx;top:%dpx;width:%dpx" alt="Empty garden bed">'%(cx*3-bw//2,top+y*3,bw)
    sign=('<div class="ab" style="left:126px;top:%dpx;width:138px"><div style="background:#e8dcc2;color:var(--ink);font-family:var(--serif);font-style:italic;font-weight:600;font-size:15px;padding:7px 10px;text-align:center;box-shadow:0 4px 0 #7a5230;line-height:1.2">Your first plant grows here</div><div style="width:6px;height:18px;background:#7a5230;margin:0 0 0 66px"></div></div>')%(top+318)
    return page('<div class="ab" style="left:0;top:0;width:%dpx;height:%dpx;background:#2a1450"></div><img class="px ab" src="assets/scene/garden-tall.png" style="left:0;top:%dpx;width:%dpx" alt="">'%(w,top+6,top,w)+
     '<div class="mock">%s</div>'%MOCK+beds+sign+
     '<div class="ab" style="left:20px;right:20px;top:44px"><h1 class="h1">Garden</h1><p style="margin-top:8px;font-size:17px;color:var(--lilac-100);max-width:290px">Nothing is growing yet. Plants appear in these beds as you find, learn and master their cards.</p></div>'+
     '<div class="ab" style="left:20px;right:20px;bottom:84px;display:flex;align-items:center;gap:18px"><a class="go" style="flex:1">%s Scan a plant</a><span class="ln" style="color:#fff;background:var(--plum-900);padding:8px 10px;font-size:15px">Seed shelf</span></div>'%GL('scan','ink').replace('class="px"','class="px" style="width:24px"')+nav('garden',w),w,h,'Garden')
# ---------- 04 explore ----------
HAB=[('woodland','Woodland','2 of 9 collected'),('meadow','Meadow','5 of 14 collected'),('wetland','Wetland','0 of 6 collected'),('wayside','Wayside','4 of 11 collected'),('garden','Garden','3 of 8 collected')]
def tile(k,x,y,sp=None):
    nm=[h for h in HAB if h[0]==k][0]
    s=('<div class="ab" style="left:%dpx;top:%dpx;width:180px"><img class="px" src="assets/scene/hab-%s.png" style="width:180px" alt="%s habitat">'
       '<div style="margin-top:8px;font-family:var(--serif);font-weight:600;font-size:22px;color:#fbf4ff">%s</div><div class="cap">%s</div></div>')%(x,y,k,nm[1],nm[1],nm[2])
    return s
def explore(w=390):
    trail=('<svg class="ab" width="390" height="760" style="left:0;top:0" viewBox="0 0 390 760"><path d="M105 236 C 160 270, 250 250, 290 300 C 330 360, 200 380, 105 430 C 60 470, 120 520, 290 530 C 340 560, 290 600, 105 640" fill="none" stroke="#a98fd6" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="square"/></svg>')
    return page('<div class="ab" style="left:0;top:0;width:390px;height:844px;background:linear-gradient(0deg,#170d2b,#170d2b)"></div><img class="px ab" src="assets/scene/night-strip.png" style="left:0;top:0;width:390px" alt="">'+
     '<div class="mock">%s</div>'%MOCK+
     '<div class="ab" style="left:20px;right:20px;top:40px;display:flex;justify-content:space-between;align-items:baseline"><h1 class="h1">Explore</h1><span class="ln" style="font-size:15px">Georgia &#9662;</span></div>'+
     '<p class="ab" style="left:20px;right:20px;top:90px;font-size:15px;color:var(--lilac-100)"><b style="color:#fbf4ff;font-weight:600">Recorded in Georgia.</b> Statewide records, not sightings near you.</p>'+
     trail+tile('woodland',14,152)+tile('meadow',196,190)+tile('wetland',14,352)+tile('wayside',196,390)+tile('garden',14,552)+
     '<div class="ab" style="left:210px;top:614px;width:164px"><p style="font-size:15px;color:var(--lilac-100)">Plants usually recorded in two habitats appear in both.</p><p style="margin-top:12px"><span class="ln">View recorded plants</span></p></div>'+nav('compass',w),w,844,'Explore')
# ---------- 05 journal ----------
def journal(entry):
    lines='repeating-linear-gradient(0deg,transparent 0,transparent 33px,#d8c8a8 33px,#d8c8a8 34px)'
    holes=''.join('<i class="ab" style="left:8px;top:%dpx;width:12px;height:12px;background:#d8c8a8;border-radius:50%%"></i>'%(80+i*88) for i in range(8))
    paper='<div class="ab ivory" style="left:0;right:0;top:0;bottom:72px"></div><div class="ab" style="left:44px;top:0;bottom:72px;width:2px;background:#e9a3c4"></div>'+holes
    if entry:
        body=('<div class="ab" style="left:62px;right:20px;top:112px;color:var(--ink)"><div style="font-size:14px;color:var(--ink-2)">Saturday 5 December</div><div style="font-family:var(--serif);font-weight:600;font-size:26px;line-height:34px">Dandelion <span class="lat" style="font-size:16px;color:var(--ink-2)">card 01</span></div>'
         '<div style="position:relative;margin:14px 0 0 -6px;width:256px;transform:rotate(-1.5deg)"><img src="assets/ref/dandelion-flower-head.webp" style="width:256px;display:block;box-shadow:0 5px 0 #d8c8a8" alt="Your photograph"><i class="ab" style="left:-14px;top:-8px;width:56px;height:18px;background:#f2c75c;opacity:.85;transform:rotate(-30deg)"></i><i class="ab" style="right:-14px;top:-8px;width:56px;height:18px;background:#f2c75c;opacity:.85;transform:rotate(30deg)"></i></div>'
         '<p style="margin-top:34px;font-family:var(--serif);font-style:italic;font-size:19px;line-height:34px">Growing out of a crack by the car park. Flowers had closed by four.</p>'
         '<p style="margin-top:34px;font-size:14px;color:var(--ink-2);line-height:22px">Recorded by you, with this photograph. Only you can read your journal.</p></div>')
        
    else:
        body=('<div class="ab" style="left:62px;right:24px;top:150px;color:var(--ink)">%s<div style="font-family:var(--serif);font-weight:600;font-size:26px;line-height:34px;margin-top:14px">Nothing written yet</div>'
          '<p style="margin-top:12px;font-size:17px;line-height:1.5">Notes and photographs you add to a find are kept here, newest first. Open a card you have found and choose Add to journal.</p>'
          '<a class="go" style="margin-top:28px;width:100%%">Open my collection</a></div>')%sp_img('taraxacum-officinale','sprout',h=84)
    rules='<div class="ab" style="left:46px;right:0;top:100px;bottom:72px;background:%s;opacity:.55"></div>'%lines if entry else ''
    return page(paper+rules+'<div class="mock dk">%s</div>'%MOCK+'<div class="ab" style="left:62px;top:40px"><h1 class="h1" style="color:var(--ink)">Journal</h1></div>'+body+nav('cards'),390,844,'Journal')
# ---------- 06 profile ----------
def frame_dot(label,state,sel=False,locked=False):
    col='#ffd54a' if sel else ('#a98fd6' if not locked else '#4a3a72')
    inner='<span style="display:block;width:52px;height:52px;border-radius:50%%;border:3px solid %s;background:%s;display:flex;align-items:center;justify-content:center">%s</span>'%(col,'#2a1450',GL('lock','lilac').replace('class="px"','class="px" style="width:17px"') if locked else sp_img('taraxacum-officinale','sprout',h=26))
    return '<div style="text-align:center;width:66px">%s<div style="font-size:13px;margin-top:5px;color:%s;line-height:1.15">%s</div></div>'%(inner,'var(--lilac-100)',label)
def profile():
    pass_=('<div class="ab ivory" style="left:16px;right:16px;top:118px;padding:20px 18px 22px;clip-path:polygon(0 8px,8px 8px,8px 0,calc(100% - 8px) 0,calc(100% - 8px) 8px,100% 8px,100% calc(100% - 8px),calc(100% - 8px) calc(100% - 8px),calc(100% - 8px) 100%,8px 100%,8px calc(100% - 8px),0 calc(100% - 8px))">'
     '<div style="display:flex;gap:16px;align-items:center"><span style="width:92px;height:92px;border-radius:50%;border:4px solid var(--gold-lo);background:#3d0a63;display:flex;align-items:center;justify-content:center;flex:none">'+sp_img('taraxacum-officinale','growing',h=56)+'</span>'
     '<div><div style="font-family:var(--serif);font-weight:600;font-size:28px;line-height:1.05">Marigold</div><div style="font-size:16px;margin-top:4px">Level 3 &middot; Backyard Forager</div><div style="font-size:14px;color:var(--ink-2);margin-top:2px">Field Notes frame &middot; title: Seedling Scholar</div></div></div>'
     '<div style="margin-top:16px;height:8px;background:#e5d9bd"><div style="width:46%;height:8px;background:var(--ink)"></div></div><div style="font-size:14px;color:var(--ink-2);margin-top:6px">550 XP to Field Explorer</div>'
     '<div style="display:flex;gap:16px;margin-top:20px;align-items:flex-end"><div style="width:120px;flex:none;transform:rotate(-2.5deg)"><img src="assets/thumb/taraxacum-officinale.webp" style="width:120px;display:block;box-shadow:0 5px 0 #c9b88f;border-radius:5px" alt="Signature plant: Dandelion card"></div>'
     '<div style="padding-bottom:4px"><div style="font-size:14px;color:var(--ink-2)">Signature plant</div><div style="font-family:var(--serif);font-weight:600;font-size:20px">Dandelion</div><div class="lat" style="font-size:15px;color:var(--ink-2)">Taraxacum officinale</div>'
     '<div style="margin-top:14px;display:flex;align-items:flex-end;gap:8px">'+sp_img('plantago-major','',h=46)+'<div style="font-size:14px;color:var(--ink-2);line-height:1.25">Sidekick<br><b style="color:var(--ink);font-weight:600">Broad Leaf Plantain</b></div></div></div></div>'
     '<div style="margin-top:20px;border-top:1px solid var(--rule);padding-top:12px;font-size:16px"><b style="font-weight:600">9</b> found &middot; <b style="font-weight:600">3</b> learned &middot; <b style="font-weight:600">1</b> mastered &middot; of 45</div></div>')
    cab=('<div class="ab" style="left:20px;right:20px;top:640px"><div style="font-family:var(--serif);font-weight:600;font-size:20px;color:#fbf4ff">Frames</div>'
      '<div style="display:flex;justify-content:space-between;margin-top:10px">'+frame_dot('Field Notes','',True)+frame_dot('Amber Ring','')+frame_dot('Laurel','',False,True)+frame_dot('Compass Rose','',False,True)+frame_dot('Bloom','',False,True)+'</div>'
      '<p style="margin-top:12px;font-size:14px;color:var(--lilac-100)">Laurel: discover 10 plants. Locked frames are previews; they open only by doing the thing.</p></div>')
    return page('<div class="mock">%s</div><img class="px ab" src="assets/scene/sky-dusk.png" style="left:0;top:0;width:390px" alt="">'%MOCK+
     '<div class="ab" style="left:20px;top:40px;right:20px;display:flex;justify-content:space-between;align-items:baseline"><h1 class="h1" style="font-size:28px">Field pass</h1><span class="ln" style="font-size:15px">Edit</span></div>'+pass_+cab+
     '<p class="ab" style="left:20px;right:20px;top:772px;font-size:13px;color:var(--lilac-100)">Only you can see this page. The Field Board shows only what you choose to join with.</p>'+nav('home'),390,844+0,'Profile')
# ---------- 07 field board ----------
ROWS=[('Alder','Georgia',640,'11 found','4 notes','2 challenges','1'),('Wren','Georgia',640,'10 found','5 notes','2 challenges','1'),('Marigold','Georgia',520,'9 found','2 notes','2 challenges','3'),('Tobias','Georgia',410,'7 found','3 notes','1 challenge','4')]
def board():
    pod=('<img class="px ab" src="assets/scene/podium.png" style="left:0;top:96px;width:390px" alt="">'
      '<div class="ab" style="left:108px;width:174px;top:92px;text-align:center">'+sp_img('taraxacum-officinale','',h=52)+'</div>'
      '<div class="ab" style="left:12px;width:90px;top:130px;text-align:center">'+sp_img('solidago-canadensis','sprout',h=40)+'</div>')
    names=('<div class="ab" style="left:104px;top:216px;width:86px;text-align:center;color:#fff;font-weight:800;font-size:17px;z-index:3">Alder</div><div class="ab" style="left:200px;top:216px;width:86px;text-align:center;color:#fff;font-weight:800;font-size:17px;z-index:3">Wren</div>'
       '<div class="ab" style="left:104px;top:241px;width:182px;text-align:center;color:#ffffff;font-size:14px;font-weight:600;z-index:3">1st, tied &middot; 640 points</div>'
       '<div class="ab" style="left:36px;top:268px;width:72px;text-align:center;font-weight:700;font-size:15px;z-index:3;color:#fff">Marigold</div><div class="ab" style="left:286px;top:274px;width:72px;text-align:center;font-weight:700;font-size:15px;z-index:3;color:#fff">Tobias</div>')
    rows=''
    for r in ROWS:
        rows+=('<div style="display:grid;grid-template-columns:34px 1fr auto;gap:10px;padding:11px 0;border-top:1px solid #3d2a68;align-items:baseline"><span style="font-family:var(--serif);font-weight:600;font-size:20px;color:var(--lilac-100)">%s</span>'
          '<span><b style="font-weight:700;font-size:17px;color:%s">%s</b> <span class="cap">&middot; %s</span><br><span class="cap">%s &middot; %s &middot; %s</span></span><span style="font-weight:800;font-size:17px">%d</span></div>')%(r[6]+('=' if r[6]=='1' else ''),'#ffd54a' if r[0]=='Marigold' else '#fbf4ff',r[0]+(' (you)' if r[0]=='Marigold' else ''),r[1],r[3],r[4],r[5],r[2])
    return page('<div class="mock">%s</div><div class="ab" style="left:20px;top:40px;right:20px"><h1 class="h1" style="font-size:30px">Field Board</h1></div>'%MOCK+pod+names+
     '<div class="ab" style="left:20px;right:20px;top:304px"><p style="font-size:14px;color:var(--lilac-100)">Points come from records players keep themselves, so every score is provisional. Showing display name, region and counts of the players who joined.</p><div style="margin-top:6px">'+rows+'</div>'
     '<div style="margin-top:12px;padding:14px 0 0;border-top:2px solid var(--lilac-400)"><b style="font-weight:700;font-size:16px;color:#fbf4ff">You are listed.</b><div class="cap" style="margin-top:2px">Leave the board any time and your name disappears from it. <span class="ln">Manage listing</span></div></div></div>'+nav('home'),390,844,'Field Board')
# ---------- 08 learn ----------
def learn():
    items=[('book','Plant library','Every plant, field guide first.','#2f7a45'),('magnifier','Glossary','What the words mean.','#7a5ac0'),('mortar','Preparations','How teas, tinctures and salves are made.','#a8602a'),('emblem','Herbal safety','Warnings and how to stay careful.','#8a6a10')]
    out=''
    for i,(o,t,b,col) in enumerate(items):
        out+=('<div style="display:flex;gap:18px;align-items:center;padding:18px 0;border-top:1px solid var(--rule);color:var(--ink);%s"><img class="px" src="assets/scene/obj-%s.png" style="width:84px;height:84px;flex:none;transform:rotate(%ddeg)" alt=""><div><div style="font-family:var(--serif);font-weight:600;font-size:24px;line-height:1.1">%s</div><div style="font-size:16px;color:var(--ink-2);margin-top:4px">%s</div></div></div>')%('flex-direction:row-reverse;text-align:right;' if i%2 else '',o,(-3,3,-2,2)[i],t,b)
    return page('<div class="ab ivory" style="left:0;top:0;right:0;bottom:72px"></div><div class="mock dk">%s</div><div class="ab" style="left:22px;right:22px;top:44px"><h1 class="h1" style="color:var(--ink)">Learn</h1><p style="margin-top:10px;font-family:var(--serif);font-style:italic;font-size:19px;color:var(--ink-2)">Guides and reference for the deck.</p><div style="margin-top:26px">%s</div>'
       '<p style="margin-top:18px;font-size:15px;color:var(--ink-2);border-left:3px solid var(--gold-lo);padding-left:12px">Background reading describes traditions. It is not instruction to eat or use any wild plant.</p></div>'%(MOCK,out)+nav('compass'),390,844,'Learn')
# ---------- 09 navigation ----------
def navpage():
    cur=[('home','Home'),('scan','Scan'),('cards','Collection'),('garden','Garden'),('compass','Quests'),('journal','Journal'),('learn','Learn')]
    pro=[('home','Home'),('cards','Collection'),('scan','Scan'),('garden','Garden'),('compass','Explore')]
    def bar(items,w,active):
        return '<div style="position:relative;width:%dpx;height:72px;margin-bottom:6px">%s</div>'%(w,nav(active,w,items).replace('class="nav','style="width:%dpx" class="nav'%w))
    mp=[('Home','Home tab','unchanged'),('Scan','Scan tab (centre)','unchanged route /scan'),('Collection','Collection tab','unchanged'),('Garden','Garden tab','unchanged'),('Quests','Explore tab (renamed in label only)','habitat atlas, region, quest board'),('Journal','Collection tab, top switch: Cards / Journal / Seed shelf','one extra tap'),('Learn','Explore tab, switch: Atlas / Learn','one extra tap'),('Seed shelf','Collection tab switch; also from a scan result','as today plus switch'),('Field Research','Collection tab, link under progress','as today'),('Seasons','Explore tab, under Atlas','as today'),('Field Board','Home (trophy) and Profile, as today','unchanged'),('Profile','Avatar on every header, as today','unchanged'),('Shop / Safety / legal','Footer of Home and Learn, as today','unchanged')]
    t=''.join('<tr><td>%s</td><td>%s</td><td>%s</td></tr>'%m for m in mp)
    body=('<div class="ab ivory" style="left:0;right:0;top:0;bottom:0"></div><div class="mock dk">%s</div><div style="position:relative;padding:34px 20px 0;color:var(--ink)">'
      '<div style="display:inline-block;background:var(--gold);padding:5px 10px;font-weight:700;font-size:14px">PROPOSAL needing owner approval</div>'
      '<h1 style="font-family:var(--serif);font-weight:600;font-size:30px;margin-top:10px;line-height:1.1">Five destinations, nothing removed</h1>'
      '<p style="margin-top:8px;font-size:15px;color:var(--ink-2)">Proposed bar at 390 and 320 wide, against the seven labels the app has today at 320.</p>'
      '<h2 style="font-family:var(--serif);font-size:19px;margin-top:20px">Proposed, 390</h2><div style="margin:8px -20px 0;background:#1d1036">%s</div>'
      '<h2 style="font-family:var(--serif);font-size:19px;margin-top:18px">Proposed, 320</h2><div style="margin-top:8px;width:320px;background:#1d1036">%s</div>'
      '<h2 style="font-family:var(--serif);font-size:19px;margin-top:18px">Today, seven labels at 320</h2><div style="margin-top:8px;width:320px;background:#1d1036">%s</div>'
      '<h2 style="font-family:var(--serif);font-size:19px;margin-top:22px">Where every destination lives</h2>'
      '<table style="margin-top:8px;font-size:14px;border-collapse:collapse;width:100%%"><tr style="text-align:left;color:var(--ink-2)"><th>Today</th><th>Proposed home</th><th>Change</th></tr>%s</table></div>')%(MOCK,bar(pro,390,'cards'),bar(pro,320,'cards'),bar(cur,320,'cards'),t)
    return page(body,390,1180,'Navigation proposal',extra='td,th{padding:7px 8px 7px 0;border-top:1px solid var(--rule);vertical-align:top;font-weight:500}th{font-weight:600;border:0}')

SCREENS=[
 ('01-collection-2up',collection(),390,844),
 ('01-collection-2up-320',collection(320,2,[1,2,3,4],h=568),320,568),
 ('01-collection-3up',collection(390,3,list(range(1,13)),h=844),390,844),
 ('01-collection-no-results',collection(noresults=True),390,844),
 ('02-detail-found',detail(),390,844),
 ('02-detail-found-full',detail(full=True),390,1900),
 ('02-detail-found-320',detail(320),320,568),
 ('02-detail-locked',detail(locked=True),390,844),
 ('02-detail-locked-320',detail(320,locked=True),320,568),
 ('03-garden-empty',garden(),390,844),
 ('04-explore',explore(),390,844),
 ('05a-journal-empty',journal(False),390,844),
 ('05b-journal-entry',journal(True),390,844),
 ('06-profile',profile(),390,844),
 ('07-field-board',board(),390,844),
 ('08-learn',learn(),390,844),
 ('09-navigation-proposal',navpage(),390,1180),
]
if __name__=='__main__':
    for n,h,w,hh in SCREENS: open('src/%s.html'%n,'w').write(h.replace('assets/','../assets/').replace('"../dx-extra.css"','"../dx-extra.css"'))
    print(len(SCREENS),'html')
    if '--render' in sys.argv:
        from playwright.sync_api import sync_playwright
        only=[a for a in sys.argv if a.startswith('--only=')]
        with sync_playwright() as p:
            b=p.chromium.launch(executable_path='/usr/bin/google-chrome') if os.path.exists('/usr/bin/google-chrome') else p.chromium.launch()
            for n,h,w,hh in SCREENS:
                if only and n not in only[0][7:].split(','): continue
                pg=b.new_page(viewport={'width':w,'height':hh},device_scale_factor=3)
                pg.goto('file://'+os.path.abspath('src/%s.html'%n)); pg.wait_for_timeout(250)
                pg.screenshot(path='png/%s.png'%n); pg.close()
            b.close()

def sheets():
    S='../png/'
    def ph(n,t): return '<figure style="margin:0;width:260px"><img src="%s%s.png" style="width:260px;display:block;box-shadow:0 4px 0 #0b0617"><figcaption style="font-size:15px;margin-top:8px;color:#e6d3fa">%s</figcaption></figure>'%(S,n,t)
    coh=('<!doctype html><meta charset=utf-8><link rel=stylesheet href=../dx-extra.css><style>body{width:1640px;background:#170d2b;padding:28px}</style>'
      '<div style="font-size:14px;color:#e6d3fa">MOCKUP: design exploration, not the app. Whole-app coherence sheet: six screens, one player.</div>'
      '<h1 class="h1" style="margin:8px 0 18px">One product, three grounds</h1><div style="display:flex;gap:28px;align-items:flex-start">'+
      ph('01-collection-2up','Collection: night ground, cards on a shelf')+ph('02-detail-found','Plant detail: card on dusk, ivory sheet')+ph('03-garden-empty','Garden: full-bleed environment')+ph('04-explore','Explore: atlas of destinations')+ph('06-profile','Profile: field pass')+ph('05b-journal-entry','Journal: ivory notebook')+'</div>'
      '<p style="margin-top:22px;font-size:17px;max-width:1100px;color:#e6d3fa">Read left to right as a player would. The world ground (plum, scenery) runs through Collection, Garden, Explore and Profile; ivory takes over only where the player reads (Detail, Journal, Learn). The nav and the Fraunces/Outfit pairing hold it together. Where it breaks is written up in the README.</p>')
    open('src/10-coherence-sheet.html','w').write(coh)
    def box(x,y,w,h,n,l): return '<i style="position:absolute;left:%dpx;top:%dpx;width:%dpx;height:%dpx;border:2px dashed #ffd54a;color:#ffd54a;font-style:normal;font-weight:800;font-size:15px"><b style="background:#170d2b;padding:0 5px;position:absolute;left:-2px;top:-24px">%s %s</b></i>'%(x,y,w,h,n,l)
    def wrap(n,boxes): return '<div style="position:relative;width:260px;height:563px;flex:none"><img src="%s%s.png" style="width:260px;display:block">%s</div>'%(S,n,boxes)
    k=260/390
    need=('<!doctype html><meta charset=utf-8><link rel=stylesheet href=../dx-extra.css><style>body{width:1400px;background:#170d2b;padding:28px 28px 40px}</style>'
     '<div style="font-size:14px;color:#e6d3fa">MOCKUP: design exploration, not the app. Placement of NEW artwork that would materially improve the design (dashed = placeholder; details in README).</div>'
     '<h1 class="h1" style="margin:8px 0 34px">New artwork placement</h1><div style="display:flex;gap:30px">'+
     wrap('03-garden-empty',box(0,int(130*k*3+ (844-708)*k),260,60,'A','')+box(20,int(520*k),220,120,'B',''))+
     wrap('04-explore',box(5,int(552*k),120,95,'C','wide Garden'))+
     wrap('01-collection-2up',box(int(16*k),int(222*k),int(169*k),int(274*k),'D','card shelf lighting'))+
     wrap('06-profile',box(int(16*k),int(118*k),int(358*k),int(290*k),'E','pass art'))+
     wrap('07-field-board',box(0,int(96*k),260,int(216*k),'F','podium scene'))+'</div>')
    open('src/11-artwork-needs.html','w').write(need)
if '--sheets' in sys.argv or True:
    sheets()
