"""D2.2 Returning Home: one framework, six centerpieces. MOCKUP ONLY. Run: python3 build_home.py"""
import os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from d22lib import *
SRC=os.path.join(D22,'home','src'); PNG=os.path.join(D22,'home','png')
def fx(v): return '<span class="fx">%s</span>'%v   # mockup fixture value
def card(id,w,extra='',cls=''):
    return '<img class="cardimg %s" src="%s%s.webp" style="width:%s;%s" alt="">'%(cls,THUMB,id,w,extra)
def spr(id,stage,w,extra=''):
    f=id+('' if stage=='flowering' else '-'+stage)
    return '<img class="d2-px spr" src="%s%s.png" style="width:%s;%s" alt="">'%(SPRITE,f,w,extra)
def tuft(extra=''):
    return '<div class="tuft" style="%s"><img class="d2-px" src="%sflora/tall-grass.png" style="width:52px"><img class="d2-px" src="%sflora/clover.png" style="width:48px"><img class="d2-px" src="%sflora/tall-grass.png" style="width:52px;transform:scaleX(-1)"></div>'%(extra,ENV,ENV,ENV)
CSS='''
.fx{text-decoration:underline dotted 1.5px;text-underline-offset:3px;text-decoration-color:var(--d2-lav-300)}
.d2-scroll{padding:22px 0 var(--d2-clear-b)}
.top{display:flex;align-items:center;gap:10px;padding:4px var(--d2-gutter) 0;height:52px}
.top .logo{height:30px;width:auto}.top .lvl{flex:1;min-width:0;font:500 13px/1.2 var(--d2-sans);color:var(--d2-lav-200);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.top .lvl b{font-weight:500;color:var(--d2-lav-100)}
.cp{position:relative;margin:6px 0 0;padding:0 var(--d2-gutter)}
.light{position:absolute;left:50%;top:var(--lt,10px);width:var(--lw,360px);height:var(--lh,300px);transform:translateX(-50%);pointer-events:none;
 background:radial-gradient(closest-side,#3b2468 0 46%,#311d5a 46% 66%,#27154a 66% 84%,transparent 84%)}
.eyebrow{position:relative;font:500 13px/1.2 var(--d2-sans);letter-spacing:.08em;text-transform:uppercase;color:var(--d2-lav-300)}
.eyebrow.g{color:var(--d2-gold-300)}
.h{position:relative;font:600 clamp(24px,7.6vw,30px)/1.1 var(--d2-serif);margin-top:6px}
.sub{position:relative;font:400 15px/1.4 var(--d2-sans);color:var(--d2-lav-200);margin-top:6px}
.cardimg{display:block;box-shadow:0 0 0 2px var(--d2-plum-950),0 6px 0 rgba(0,0,0,.35)}
.spr{display:block}
.tuft{display:flex;justify-content:center;gap:0;align-items:flex-end}
.go{margin:14px var(--d2-gutter) 0;width:auto}
.why{margin:8px var(--d2-gutter) 0;font:400 13px/1.35 var(--d2-sans);color:var(--d2-lav-200);text-align:center}
.also{margin:18px var(--d2-gutter) 0}
.also h3{font:500 13px/1.2 var(--d2-sans);letter-spacing:.08em;text-transform:uppercase;color:var(--d2-lav-300);margin-bottom:2px}
.also a{display:flex;align-items:center;gap:12px;min-height:48px;font:400 15px/1.25 var(--d2-sans)}
.also a img{width:22px;height:22px;image-rendering:pixelated;opacity:.85;flex:none}
.also a span{flex:1;min-width:0;overflow-wrap:anywhere}.also a em{font-style:normal;color:var(--d2-lav-300);font-size:14px}
.also a::after{content:"";width:8px;height:8px;border-right:2px solid var(--d2-lav-300);border-top:2px solid var(--d2-lav-300);transform:rotate(45deg);flex:none}
.prog{margin:16px var(--d2-gutter) 0;padding-top:14px;border-top:1px solid var(--d2-plum-700)}
.prog .row{display:flex;justify-content:space-between;font:400 14px/1.3 var(--d2-sans);color:var(--d2-lav-200)}
.prog .row b{font:600 16px var(--d2-serif);color:var(--d2-lav-100)}
.prog .track{position:relative;margin-top:8px}.prog .track .mk{position:absolute;top:-3px;width:12px;height:12px;margin-left:-6px;background:var(--d2-gold-300);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
.fxnote{margin:14px var(--d2-gutter) 0;font:400 12px/1.3 var(--d2-sans);color:var(--d2-lav-300)}
.stages{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font:500 13px var(--d2-sans);color:var(--d2-lav-200)}
.stages i{width:10px;height:10px;background:#5a4a80;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}.stages i.f{background:var(--d2-gold-300)}
.stages .ln{width:14px;height:2px;background:var(--d2-plum-600)}
@media (max-width:340px){.top .logo{height:26px}.sub{font-size:14px}.also{margin-top:12px}}
@media (max-width:260px){.fan>div:not(.d2-frame){display:none}.ff-spr{display:none}.gr{grid-template-columns:minmax(0,1fr)!important}.gr>div:nth-child(n+2){display:none}.cp img.spr,.cardimg{max-width:100%}.medals{grid-template-columns:repeat(2,minmax(0,1fr))!important}.sig{flex-wrap:wrap}.medal span{overflow-wrap:anywhere}.slots{flex-wrap:wrap}.wp>div:last-child{min-width:0}.top .lvl{display:none}.top{justify-content:space-between}.also a em{display:none}}
@media (max-height:600px){.cp .h{font-size:23px}.hide-s{display:none!important}.why{display:none}
 .ff-card img{width:92px!important}.ff-spr img.spr{width:92px!important}.ff-name .h{font-size:24px}
 .ill{height:76px!important}.slot{width:38px!important}.wp{padding:2px 0}.wp .t{font-size:14px}
 .gr img.spr{width:92px!important}.go{margin-top:10px}.cp .d2-surface{margin-top:10px!important}}
'''
def also(items):
    if not items: return ''
    return '<nav class="also d2-list" aria-label="Also waiting"><h3>Also waiting</h3>'+''.join('<a href="#"><img src="%sg-%s-lilac.png" alt=""><span>%s</span><em>%s</em></a>'%(SC,g,t,c) for g,t,c in items)+'</nav>'
def prog(level,name,xp,lo,hi,found,total=45,mk=None):
    pct=100*(xp-lo)/(hi-lo); m=('<i class="mk" style="left:%.1f%%" title="Field Card"></i>'%(100*(mk-lo)/(hi-lo))) if mk else ''
    return ('<section class="prog" aria-label="Progress"><div class="row"><b>Level %s · %s</b><span>%s XP</span></div>'
      '<div class="track"><div class="d2-bar"><i style="width:%.1f%%"></i></div>%s</div>'
      '<div class="row" style="margin-top:8px"><span>Cards found</span><span>%s of %s</span></div></section>')%(level,name,fx(xp),pct,m,fx(found),total)
def top(level='',name='Explorer'):
    return ('<div class="top"><img class="logo" src="%s" alt="PlantDex"><div class="lvl">Welcome back, <b>%s</b>%s</div>'
      '<a class="d2-avatar" href="#" aria-label="Profile"><img src="%staraxacum-officinale.png" alt=""></a></div>')%(LOGO,fx(name),(' · Lv '+fx(level)) if level else '','../../../d-botanical-adventure/assets/spr/')
NOTE='<p class="fxnote">Dotted values are mockup fixtures, not player data. Rules, XP amounts, names and card art are real.</p>'
def screen(name,body):
    open(os.path.join(SRC,name+'.html'),'w').write(page('<main class="d2-scroll">'+body+'</main>'+nav('home'),CSS,'Home '+name))
    open(os.path.join(SRC,name+'-se.html'),'w').write(page('<main class="d2-scroll">'+body+'</main>'+nav('home'),CSS,'Home '+name,safe=0))

# ---------- 1. NEW PLAYER: the starter objective is the real `first-find` achievement ----------
screen('home-1-new', '''
<div class="top"><img class="logo" src="%s" alt="PlantDex"><div class="lvl">Level 1 · Seedling</div><a class="d2-avatar" href="#" aria-label="Profile" style="display:grid;place-items:center;font:500 18px var(--d2-sans);color:var(--d2-lav-100)">E</a></div>
<section class="cp" style="--lt:-6px;--lw:440px;--lh:330px;text-align:center"><div class="light"></div>
 <div class="eyebrow g">Starter objective · First Find</div>
 <div class="h">Find one plant growing near you</div>
 <div style="position:relative;height:clamp(178px,52vw,214px);margin-top:14px">
  <div class="vf" style="position:absolute;left:50%%;top:0;width:clamp(150px,44vw,176px);height:100%%;transform:translateX(-50%%)">
   <div style="position:absolute;inset:12px 18px;background:#2a1850;box-shadow:inset 0 0 0 2px #4a3180;display:grid;place-items:center">
     <div style="font:600 44px var(--d2-serif);color:#5a3f8c">?</div>
     <div style="position:absolute;bottom:10px;left:0;right:0;font:500 11px var(--d2-sans);letter-spacing:.1em;color:#8a74b8">UNDISCOVERED</div></div>
   <i class="br tl"></i><i class="br tr"></i><i class="br bl"></i><i class="br br2"></i>
  </div>
  <img class="d2-px" src="%sflora/clover.png" style="position:absolute;left:12%%;bottom:0;width:48px"><img class="d2-px" src="%sflora/tall-grass.png" style="position:absolute;right:11%%;bottom:0;width:52px">
 </div>
 <p class="sub" style="max-width:320px;margin:12px auto 0">Photograph it with Scan. If it is one of the %s deck plants, its card unlocks in your Collection.</p>
</section>
<a class="d2-btn d2-btn--primary go" href="#"><img src="%sg-scan-ink.png" style="width:22px;image-rendering:pixelated" alt="">Scan a plant</a>
%s%s%s''' % (LOGO,ENV,ENV,'45',SC,
 also([('learn','How PlantDex works',''),('cards','Look through the deck','')]).replace('Also waiting</h3>','More to explore</h3>'),
 prog(1,'Seedling',0,0,250,0).replace(fx(0)+' XP','0 XP').replace(fx(0)+' of','0 of'),
 '<p class="fxnote">No fixtures on this state: a new account has 0 XP and 0 cards.</p>'))

# ---------- 2. JUST AFTER FIRST DISCOVERY (pending celebration) ----------
screen('home-2-first-find', '''%s
<section class="cp" style="--lt:30px;--lw:460px;--lh:360px"><div class="light"></div>
 <div class="eyebrow g" style="text-align:center">First Find · badge earned</div>
 <div style="position:relative;display:flex;align-items:flex-end;justify-content:center;gap:4px;margin-top:12px">
  <div class="d2-frame ff-card" style="transform:rotate(-3deg);padding:5px">%s</div>
  <div class="ff-spr" style="margin-left:-14px;margin-bottom:-4px;position:relative">%s%s</div>
 </div>
 <div class="ff-name" style="position:relative;text-align:center;margin-top:14px"><div class="h" style="margin:0">Dandelion</div><div class="d2-sci hide-s" style="color:var(--d2-lav-200);margin-top:2px">Taraxacum officinale</div>
 <div style="font:500 15px var(--d2-sans);color:var(--d2-gold-300);margin-top:8px">+100 XP · planted as a sprout in your Garden</div></div>
 <div class="d2-surface d2-notch" style="position:relative;margin-top:14px;display:flex;align-items:center;gap:12px">
  <div class="stages" style="flex:none" aria-label="Stage 1 of 3: Discovered"><i class="f"></i><span class="ln"></span><i></i><span class="ln"></span><i></i></div>
  <div style="font:400 14px/1.35 var(--d2-sans)"><b style="font-weight:500">Next: learn its card.</b> <span class="hide-s">A short check on what the card prints. </span>+50 XP, and the sprout grows.</div></div>
</section>
<a class="d2-btn d2-btn--primary go" href="#">Learn this card</a>
%s%s%s''' % (top(1),card('taraxacum-officinale','clamp(128px,40vw,156px)'),spr('taraxacum-officinale','sprout','clamp(110px,34vw,138px)'),tuft('margin-top:-14px;width:140px'),
 also([('scan','Scan another plant',''),('garden','See the sprout in your Garden','')]),
 prog(1,'Seedling',100,0,250,1),NOTE))

# ---------- 3. LEARNING AVAILABLE: the cards themselves are the centerpiece ----------
screen('home-3-learning', '''%s
<section class="cp" style="--lt:40px;--lw:470px;--lh:320px"><div class="light"></div>
 <div class="eyebrow">Ready to learn</div>
 <div class="h">%s cards are waiting to be learned</div>
 <div class="fan" style="position:relative;height:clamp(214px,64vw,258px);margin-top:12px">
  <div style="position:absolute;left:50%%;top:22px;transform:translateX(-118%%) rotate(-9deg);transform-origin:bottom center;opacity:.92">%s</div>
  <div style="position:absolute;left:50%%;top:22px;transform:translateX(18%%) rotate(9deg);transform-origin:bottom center;opacity:.92">%s</div>
  <div class="d2-frame d2-sel" style="position:absolute;left:50%%;top:0;transform:translateX(-50%%);padding:5px">%s</div>
 </div>
 <p class="sub" style="text-align:center;margin-top:12px">Each card check asks only what the card prints. <span style="color:var(--d2-gold-300)">+50 XP</span> and its plant grows.</p>
</section>
<a class="d2-btn d2-btn--primary go" href="#">Learn Broad Leaf Plantain</a>
%s%s%s''' % (top(2),fx(3),card('chenopodium-album','clamp(104px,32vw,124px)'),card('stellaria-media','clamp(104px,32vw,124px)'),card('plantago-major','clamp(122px,38vw,148px)'),
 also([('compass','Summer Field Research','%s of 3 steps'%fx(1)),('cards','Collection','%s of 45'%fx(4))]),
 prog(2,'Sprout',400,250,600,4,mk=600),NOTE))

# ---------- 4. MASTERY AVAILABLE: current growth -> next growth -> the real requirement ----------
screen('home-4-mastery', '''%s
<section class="cp" style="--lt:46px;--lw:480px;--lh:300px"><div class="light"></div>
 <div class="eyebrow">Ready to master</div>
 <div class="h">Dandelion can flower</div>
 <div class="gr" style="position:relative;display:grid;grid-template-columns:minmax(0,1fr) 34px minmax(0,1fr);align-items:end;margin-top:10px;text-align:center">
  <div>%s%s<div class="cap2">Now · <b>Growing</b></div><div class="cap3">Learned</div></div>
  <div style="align-self:center;margin-bottom:46px;display:flex;gap:4px;justify-content:center"><i class="dot"></i><i class="dot"></i><i class="dot g"></i></div>
  <div>%s%s<div class="cap2">Next · <b>Flowering</b></div><div class="cap3">Mastered</div></div>
 </div>
 <div class="d2-surface d2-notch" style="position:relative;margin-top:14px;display:flex;gap:12px;align-items:center">
  %s
  <div style="font:400 14px/1.4 var(--d2-sans)"><b style="font-weight:500;display:block;font-size:15px">Find a Dandelion again outdoors</b>Photograph it with Scan and save the sighting<span class="hide-s">. Saving it is what records mastery</span>. <span style="color:var(--d2-gold-300)">+100 XP</span></div></div>
</section>
<a class="d2-btn d2-btn--primary go" href="#"><img src="%sg-scan-ink.png" style="width:22px;image-rendering:pixelated" alt="">Find it again</a>
%s%s%s''' % (top(3),
 spr('taraxacum-officinale','growing','clamp(116px,36vw,144px)','margin:0 auto'),tuft('margin:-12px auto 6px'),
 spr('taraxacum-officinale','flowering','clamp(116px,36vw,144px)','margin:0 auto;filter:grayscale(.85) brightness(.8);opacity:.55'),tuft('margin:-12px auto 6px;opacity:.6'),
 card('taraxacum-officinale','46px','flex:none'),SC,
 also([('learn','Learn 2 more cards','Plantain, Chickweed'),('compass','Summer Field Research','%s of 3 steps'%fx(2))]),
 prog(3,'Backyard Forager',850,600,1200,7,mk=1200),NOTE))

# ---------- 5. ACTIVE FIELD RESEARCH: an illustrated objective, not a table ----------
def slot(id=None):
    if id: return '<div class="slot">%s</div>'%card(id,'100%')
    return '<div class="slot empty"><span>?</span></div>'
screen('home-5-research', '''%s
<section class="cp" style="padding:0"><div class="light" style="display:none"></div>
 <div class="d2-editorial d2-editorial--deckle" style="margin:6px var(--d2-gutter) 0;padding:0 0 14px;position:relative">
  <div class="ill" style="position:relative;height:clamp(118px,36vw,150px);overflow:hidden;margin-top:6px">
   <img class="d2-px" src="%shabitats/habitat-meadow.png" style="position:absolute;left:50%%;top:50%%;width:clamp(312px,100vw,390px);transform:translate(-50%%,-50%%)" alt="">
   <div style="position:absolute;left:10px;top:10px;background:rgba(251,244,228,.94);padding:6px 10px"><div class="d2-eyebrow" style="color:var(--d2-ink-2)">Field Research</div><div style="font:600 20px/1.1 var(--d2-serif);color:var(--d2-ink)">Summer</div></div>
  </div>
  <div style="padding:12px 14px 0">
   <div class="trail">
    <div class="wp"><div class="pin">1</div><div><div class="t">Discover 3 summer plants <span>%s of 3</span></div><div class="slots">%s%s%s</div></div></div>
    <div class="wp"><div class="pin">2</div><div><div class="t">Learn 2 summer cards <span>%s of 2</span></div></div></div>
    <div class="wp"><div class="pin">3</div><div><div class="t">Master 1 summer card <span>%s of 1</span></div></div></div>
   </div>
   <div style="font:500 14px var(--d2-sans);color:var(--d2-ink);margin-top:10px;display:flex;align-items:center;gap:8px"><i style="width:10px;height:10px;background:var(--d2-gold-700);clip-path:polygon(50%% 0,100%% 50%%,50%% 100%%,0 50%%)"></i>500 XP when all three are done</div>
  </div>
 </div>
</section>
<a class="d2-btn d2-btn--primary go" href="#"><img src="%sg-scan-ink.png" style="width:22px;image-rendering:pixelated" alt="">Find a summer plant</a>
<p class="why">%s summer cards in the deck. Any of them counts.</p>
%s%s%s''' % (top(4),ENV,fx(2),slot('taraxacum-officinale'),slot('achillea-millefolium'),slot(),fx(1),fx(0),SC,'22',
 also([('learn','Learn Yarrow','1 card ready'),('cards','Backyard Collection','%s of 5'%fx(3))]),
 prog(4,'Field Explorer',1640,1200,2200,12,mk=2200),NOTE))

# ---------- 6. ESTABLISHED COLLECTOR: real achievements + next opportunities ----------
ACH=[('First Find','f'),('Backyard Forager','f'),('Field Explorer','f'),('Field Researcher','f'),('Backyard Collection','f')]
screen('home-6-collector', '''%s
<section class="cp" style="--lt:4px;--lw:470px;--lh:330px"><div class="light"></div>
 <div class="sig" style="position:relative;display:flex;align-items:flex-end;gap:12px">
  <div class="d2-frame" style="padding:5px;flex:none">%s</div>
  <div style="flex:1;min-width:0;padding-bottom:2px">
   <div class="eyebrow">Signature card</div>
   <div style="font:600 22px/1.1 var(--d2-serif);margin-top:4px">Wild Rose</div>
   <div class="stages" style="margin-top:6px"><i class="f"></i><i class="f"></i><i class="f"></i><span style="margin-left:4px">Mastered</span></div>
   %s
  </div>
 </div>
 <div style="position:relative;margin-top:16px"><div class="eyebrow">Achievements · %s earned</div>
  <div class="medals">%s</div></div>
</section>
<section class="also d2-list" aria-label="Next opportunities"><h3>Closest next</h3>
 <a href="#"><img src="%sg-trophy-lilac.png" alt=""><span>Rare Finder<br><em>%s of 5 Rare cards found</em></span></a>
 <a href="#"><img src="%sg-cards-lilac.png" alt=""><span>Field Card: Witch Hazel<br><em>unlocks at 5,500 XP · %s to go</em></span></a>
 <a href="#"><img src="%sg-compass-lilac.png" alt=""><span>Four Seasons<br><em>Autumn Field Research is next</em></span></a>
</section>
%s%s''' % (top(6),card('rosa-spp','clamp(96px,30vw,116px)'),spr('rosa-spp','flowering','clamp(92px,28vw,112px)','margin-top:6px'),fx(5),
 ''.join('<div class="medal"><i></i><span>%s</span></div>'%n for n,_ in ACH),SC,fx(3),SC,fx('1,240'),SC,
 prog(6,'Field Botanist',4260,3600,5500,31,mk=5500),NOTE))

# extra CSS used by several centerpieces (appended so every page shares one framework)
EXTRA='''
.vf .br{position:absolute;width:22px;height:22px;border:4px solid var(--d2-gold-300)}
.vf .tl{left:0;top:0;border-right:0;border-bottom:0}.vf .tr{right:0;top:0;border-left:0;border-bottom:0}
.vf .bl{left:0;bottom:0;border-right:0;border-top:0}.vf .br2{right:0;bottom:0;border-left:0;border-top:0}
.cap2{font:400 14px var(--d2-sans);color:var(--d2-lav-200)}.cap2 b{font-weight:500;color:var(--d2-lav-100)}
.cap3{font:400 13px var(--d2-sans);color:var(--d2-lav-300)}
.dot{width:6px;height:6px;background:var(--d2-plum-600)}.dot.g{background:var(--d2-gold-300);width:8px;height:8px;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
.trail{position:relative}.trail::before{content:"";position:absolute;left:13px;top:14px;bottom:14px;border-left:2px dashed #c9b48a}
.wp{position:relative;display:flex;gap:12px;align-items:flex-start;padding:4px 0}
.pin{flex:none;width:28px;height:28px;display:grid;place-items:center;font:700 14px var(--d2-sans);background:var(--d2-ivory);color:var(--d2-ink);box-shadow:inset 0 0 0 2px var(--d2-ink-2)}
.pin.done{background:var(--d2-ink);color:var(--d2-ivory);box-shadow:none}
.wp .t{font:500 15px/1.3 var(--d2-sans);color:var(--d2-ink);padding-top:4px}.wp .t span{white-space:nowrap;font-weight:400;color:var(--d2-ink-2);margin-left:6px}
.slots{display:flex;gap:8px;margin-top:8px}.slot{width:clamp(48px,15vw,58px);aspect-ratio:400/648}
.slot img{box-shadow:0 0 0 1px var(--d2-ink-2)}.slot.empty{display:grid;place-items:center;box-shadow:inset 0 0 0 2px #c9b48a;background:var(--d2-ivory-2);color:var(--d2-ink-2);font:600 20px var(--d2-serif)}
.medals{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:10px}
.medal{text-align:center;font:400 11px/1.2 var(--d2-sans);color:var(--d2-lav-200)}
.medal i{display:block;width:34px;height:34px;margin:0 auto 6px;background:var(--d2-gold-500);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);box-shadow:inset 0 -4px 0 var(--d2-gold-700)}
'''
for f in os.listdir(SRC):
    p=os.path.join(SRC,f); s=open(p).read(); open(p,'w').write(s.replace('</style>',EXTRA+'</style>',1))
names=sorted(f[:-5] for f in os.listdir(SRC) if f.endswith('.html'))
items=[]
for n in names:
    items.append((n,320,568,False) if n.endswith('-se') else (n,390,844,False))
if '--no-shoot' not in sys.argv: shoot(items,PNG,SRC)
print(len(items))
