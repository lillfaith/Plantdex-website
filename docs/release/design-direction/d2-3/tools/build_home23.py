"""D2.3 Home: A first-time, B first discovery, D ready-to-master, F collector. MOCKUP ONLY (no provenance chrome in frame).
Reuses d2-2/tools/build_home.py helpers (exec'd, not re-run). python3 build_home23.py [--no-shoot]"""
import os,sys,re,json
H=os.path.dirname(os.path.abspath(__file__)); D23=os.path.dirname(H); DD=os.path.dirname(D23)
sys.path.insert(0,os.path.join(DD,'d2-2','tools'))
from d22lib import *
import d22lib
for k in ('BA','ENV','THUMB','SPRITE','SC','LOGO'):
    v=getattr(d22lib,k).replace('../../../','../../'); setattr(d22lib,k,v); globals()[k]=v
t=open(os.path.join(DD,'d2-2','tools','build_home.py')).read()
g=dict(globals()); exec(t[:t.index('# ---------- 1.')],g)
g['fx']=lambda v:str(v)
CSS=g['CSS']+re.search(r"EXTRA='''(.*?)'''",t,re.S).group(1)
card,spr,also,prog,top,tuft=(g[k] for k in ('card','spr','also','prog','top','tuft'))
SRC=os.path.join(D23,'src'); PNG=os.path.join(D23,'png'); INS='../assets/insignia/'
herbs=json.load(open(os.path.join(DD,'..','..','..','src','data','herbs.json'))); herbs=herbs if isinstance(herbs,list) else herbs['herbs']
dande=[h for h in herbs if h['id']=='taraxacum-officinale'][0]; rose=[h for h in herbs if h['id']=='rosa-spp'][0]
traits=', '.join(dande['back']['healingTraits'][:3])
SCN=DD+'/d2/environment/scenery/'; SCN='../../d2/environment/scenery/'
X='''
:root{--u:calc(100vw/130)}
.scene{position:relative;height:calc(var(--u)*var(--sh,96));overflow:hidden;background:#120a26}
.scene>img{position:absolute;left:0;width:100%;height:auto;image-rendering:pixelated;display:block}
.scene .sky{top:calc(var(--u)*var(--sk,-8))}.scene .hills{bottom:calc(var(--u)*var(--hb,34))}.scene .tree{bottom:calc(var(--u)*var(--tb,16))}.scene .mead{bottom:0}
.scene .dusk{position:absolute;inset:0;background:#2a1850;opacity:.4;mix-blend-mode:multiply;z-index:1}.scene .stand{z-index:2}
.scene .fade{position:absolute;left:0;right:0;bottom:0;height:14px;background:var(--d2-plum-950);clip-path:polygon(0 100%,100% 100%,100% 0,92% 40%,80% 10%,64% 50%,50% 20%,36% 60%,22% 20%,8% 50%,0 10%)}
.scene .stand{position:absolute;left:0;right:0;bottom:calc(var(--u)*var(--gb,6));display:flex;justify-content:center;align-items:flex-end;gap:6px}
.tag{position:absolute;left:var(--d2-gutter);top:10px;z-index:5;background:var(--d2-ivory);color:var(--d2-ink);font:600 12px/1.2 var(--d2-sans);letter-spacing:.06em;text-transform:uppercase;padding:5px 8px;max-width:calc(100% - 32px)}
.copy{padding:0 var(--d2-gutter);text-align:center}.copy .h{margin-top:12px}
.hint{display:flex;gap:8px;align-items:center;justify-content:center;margin-top:10px;font:400 14px/1.35 var(--d2-sans);color:var(--d2-lav-200);text-align:left}
.hint img{width:22px;height:22px;image-rendering:pixelated;flex:none}
.teaser{margin:12px var(--d2-gutter) 0;padding:10px 12px;background:var(--d2-plum-800);box-shadow:inset 3px 0 0 var(--d2-lav-300);font:400 14px/1.4 var(--d2-sans);color:var(--d2-lav-100)}
.teaser b{display:block;font:500 12px/1.2 var(--d2-sans);letter-spacing:.08em;text-transform:uppercase;color:var(--d2-lav-300);margin-bottom:3px}
.ins-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-top:10px}
.ins-row div{text-align:center;font:400 12px/1.2 var(--d2-sans);color:var(--d2-lav-100)}.ins-row img{margin:0 auto 4px}
.ins-row.lk div{color:var(--d2-lav-300)}
.sec{margin:16px var(--d2-gutter) 0}.sec .eyebrow{display:block}
.nx{display:flex;gap:12px;align-items:center;min-height:52px}.nx span{flex:1;min-width:0;font:400 15px/1.25 var(--d2-sans)}.nx em{display:block;font-style:normal;font-size:13px;color:var(--d2-lav-300)}
.cp .light{display:none}
@media (max-width:340px){.scene{--sh:84}.ins-row{grid-template-columns:repeat(3,minmax(0,1fr))}.ins-row div:nth-child(n+4){display:none}.hint{font-size:13px}.copy .h{font-size:23px}}
@media (max-height:600px){.tag{top:auto;bottom:6px}.scene{--sh:70!important}.scene .cardimg{width:84px!important}.scene .spr{width:76px!important}.copy .h{margin-top:8px}.go{margin-top:10px!important}.hide-s{display:none!important}.teaser{display:none}.also{display:none}}
'''
def scene(inner,sh=96,extra=''):
    return ('<div class="scene" style="--sh:%s;%s"><img class="sky" src="%slayer-sky.png" alt=""><img class="hills" src="%slayer-hills.png" alt=""><img class="tree" src="%slayer-treeline.png" alt="">'
      '<img class="mead" src="%slayer-meadow.png" alt=""><div class="dusk"></div><div class="stand">%s</div></div>')%(sh,extra,SCN,SCN,SCN,SCN,inner)
def pg(name,body,active='home'):
    for suffix,safe in (('',34),('-se',0)):
        open(os.path.join(SRC,name+suffix+'.html'),'w').write(
         ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>%s</title>'
          '<link rel="stylesheet" href="../../d2-2/d22-system.css"><link rel="stylesheet" href="../d23-system.css"><style>:root{--d2-safe-b:%dpx}a{color:inherit;text-decoration:none}%s</style></head>'
          '<body><div class="d2-screen env-play d23-screen"><main class="d2-scroll">%s</main>%s</div></body></html>')%(name,safe,CSS+X,body,nav(active)))
def logo_top(lv='Level 1 · Seedling'):
    return '<div class="top"><img class="logo" src="%s" alt="PlantDex"><div class="lvl">%s</div><a class="d2-avatar" href="#" aria-label="Field Pass" style="display:grid;place-items:center;font:500 18px var(--d2-sans);color:var(--d2-lav-100)">E</a></div>'%(LOGO,lv)
def tf(): return tuft('width:1px')
# ---------- A. first-time ----------
pg('home-1-new','''%s
<div style="position:relative">
 <span class="tag">Example: what you could find</span>
 %s
</div>
<div class="copy"><div class="eyebrow g" style="display:none"></div>
 <div class="h">Find a plant. Collect its card.</div>
 <div class="hint"><img src="%sg-learn-lilac.png" alt=""><span>Each card teaches a plant's traditional medicinal uses.</span></div></div>
<a class="d2-btn d2-btn--primary go" href="#" style="margin-top:16px"><img src="%sg-scan-ink.png" style="width:22px;image-rendering:pixelated" alt="">Scan a plant</a>
%s''' % (logo_top(), scene(
 '<div style="display:flex;align-items:flex-end;gap:8px;margin-bottom:6px"><div style="transform:rotate(-3deg);margin-bottom:-2px">%s</div><div style="margin-left:-4px">%s</div></div>'%(
   card('taraxacum-officinale','clamp(96px,31vw,124px)'),spr('taraxacum-officinale','flowering','clamp(88px,27vw,112px)')),96),
 SC,SC,also([('learn','How PlantDex works','')]).replace('Also waiting','New here?')))
# ---------- B. first discovery ----------
pg('home-2-first-find','''%s
<div style="position:relative"><span class="tag" style="background:var(--d2-gold-500)">First Find</span>%s</div>
<div class="copy"><div class="h" style="margin-top:12px">Dandelion</div><div class="d2-sci" style="color:var(--d2-lav-200);margin-top:2px">Taraxacum officinale</div></div>
<div class="teaser"><b>Traditional healing traits on this card</b>%s. Traditional use, not medical advice.</div>
<div class="d2-surface d2-notch" style="margin:12px var(--d2-gutter) 0;display:flex;align-items:center;gap:12px">
 <div class="stages" style="flex:none" aria-label="Stage 1 of 3: Discovered"><i class="f"></i><span class="ln"></span><i></i><span class="ln"></span><i></i></div>
 <div style="font:400 14px/1.35 var(--d2-sans)"><b style="font-weight:500">Discovered.</b> <span class="hide-s">Next, read the card and answer a few questions to learn it.</span></div></div>
<a class="d2-btn d2-btn--primary go" href="#">Learn this card</a>
%s''' % (logo_top('Level 1 · Seedling'), scene(
 '<div style="display:flex;align-items:flex-end;gap:2px;margin-bottom:6px"><div style="transform:rotate(-3deg)">%s</div><div style="margin-left:-8px">%s</div></div>'%(
   card('taraxacum-officinale','clamp(104px,33vw,130px)'),spr('taraxacum-officinale','sprout','clamp(92px,28vw,116px)')),96),
 traits,also([('scan','Scan another plant',''),('garden','See the sprout in your Garden','')])))
# ---------- D. ready to master (stronger future state) ----------
pg('home-4-mastery','''%s
<section class="cp" style="margin-top:0">
 <div class="eyebrow">Ready to master</div><div class="h">Dandelion can flower</div>
 <div class="gr" style="position:relative;display:grid;grid-template-columns:minmax(0,1fr) 34px minmax(0,1fr);align-items:end;margin-top:10px;text-align:center">
  <div>%s%s<div class="cap2">Now · <b>Growing</b></div><div class="cap3">Learned</div></div>
  <div style="align-self:center;margin-bottom:46px;display:flex;gap:4px;justify-content:center"><i class="dot"></i><i class="dot"></i><i class="dot g"></i></div>
  <div>%s%s<div class="cap2" style="color:var(--d2-gold-300)">Next · <b style="color:var(--d2-gold-300)">Flowering</b></div><div class="cap3">Mastered</div></div>
 </div>
 <div class="d2-surface d2-notch" style="position:relative;margin-top:14px;display:flex;gap:12px;align-items:center">%s
  <div style="font:400 14px/1.4 var(--d2-sans)"><b style="font-weight:500;display:block;font-size:15px">Find a Dandelion again outdoors</b>Photograph it with Scan and confirm the sighting<span class="hide-s">. Saving that sighting is what records mastery</span>.</div></div>
</section>
<a class="d2-btn d2-btn--primary go" href="#"><img src="%sg-scan-ink.png" style="width:22px;image-rendering:pixelated" alt="">Find it again</a>
%s''' % (logo_top('Level 3 · Backyard Forager'),
 spr('taraxacum-officinale','growing','clamp(116px,36vw,144px)','margin:0 auto'),tuft('margin:-12px auto 6px'),
 spr('taraxacum-officinale','flowering','clamp(116px,36vw,144px)','margin:0 auto;filter:saturate(.35) brightness(.9);opacity:.92;outline:2px dashed var(--d2-gold-500);outline-offset:4px'),tuft('margin:-12px auto 6px;opacity:.8'),
 card('taraxacum-officinale','46px','flex:none'),SC,
 also([('learn','Learn 2 more cards','Plantain, Chickweed')])))
# ---------- F. collector showcase ----------
def ins(i,n,lk=''): return '<div><img class="ins%s" src="%s%s%s.png" alt=""><span>%s</span></div>'%(' sm' if False else '',INS,i,lk,n)
pg('home-6-collector','''%s
<div style="position:relative"><span class="tag">Signature card</span>%s</div>
<div class="copy" style="text-align:left"><div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:10px"><div class="h" style="margin:0">Wild Rose</div><div class="stages"><i class="f"></i><i class="f"></i><i class="f"></i><span style="margin-left:4px">Mastered</span></div></div>
 <div class="d2-sci" style="color:var(--d2-lav-200);margin-top:2px">Rosa spp.</div>
 <div class="hint" style="justify-content:flex-start;margin-top:6px">%s</div></div>
<section class="sec"><span class="eyebrow">Earned</span><div class="ins-row">%s</div></section>
<section class="sec"><span class="eyebrow">Closest next</span>
 <div class="ins-row lk" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
  <div class="nx" style="text-align:left"><img class="ins" src="%srare-finder-locked.png" alt=""><span>Rare Finder<em>Discover 5 Rare herbs</em></span></div>
  <div class="nx" style="text-align:left"><img class="ins" src="%sseasonal-sweep-locked.png" alt=""><span>Four Seasons<em>Every season of Field Research</em></span></div></div></section>
%s''' % (logo_top('Level 6 · Field Botanist'), scene(
 '<div style="display:flex;align-items:flex-end;gap:6px;margin-bottom:6px"><div class="d2-frame stage-mastered" style="padding:5px">%s</div><div>%s</div></div>'%(
   card('rosa-spp','clamp(100px,31vw,120px)'),spr('rosa-spp','flowering','clamp(96px,30vw,118px)')),92),
 'Traditional healing traits: '+', '.join(rose['back']['healingTraits'][:3]),
 ''.join(ins(i,n) for i,n in (('first-find','First Find'),('forager-10','Backyard Forager'),('explorer-25','Field Explorer'),('first-research','Field Researcher'),('backyard-collection','Backyard Collection'))),
 INS,INS,prog(6,'Field Botanist',4260,3600,5500,31,mk=5500).replace('Cards found','Collection').replace('31 of 45','31 of 45 cards')))
def shoot(items):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
        for n,w,h in items:
            ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
            pg_=ctx.new_page(); pg_.goto('file://'+os.path.join(SRC,n+'.html')); pg_.wait_for_timeout(300)
            pg_.screenshot(path=os.path.join(PNG,'%s-%dx%d.png'%(n[:-3] if n.endswith('-se') else n,w,h))); ctx.close()
        b.close()
if '--no-shoot' not in sys.argv:
    its=[]
    for n in ('home-1-new','home-2-first-find','home-4-mastery','home-6-collector'): its+= [(n,390,844),(n+'-se',320,568)]
    shoot(its)
