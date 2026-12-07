"""Writes html/*.html and renders png/*.png (390x844 and 320x568 @3x). Run: python3 build.py"""
import os, sys
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(H+'/html',exist_ok=True); os.makedirs(H+'/png',exist_ok=True)
A='../assets/'
def nav(on):
    items=[('home','Home'),('cards','Cards'),('scan','Scan'),('garden','Garden'),('me','You')]
    o=''
    for k,l in items:
        cls=('on ' if k==on else '')+('scan' if k=='scan' else '')
        o+=f'<div class="{cls.strip()}"><img src="{A}scene/nav-{k}{"-on" if k==on else ""}.png" alt=""><span>{l}</span></div>'
    return f'<nav class="dx-nav" aria-label="Main">{o}</nav>'
def page(name,ground,body,css='',navon='scan',shownav=True,label='MOCKUP: design exploration, not the app'):
    html=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{name}</title>
<link rel="stylesheet" href="../dx.css"><style>{css}</style></head><body><div class="dx-screen is-{ground}"><div class="dx-mock">{label}</div>{body}{nav(navon) if shownav else ''}</div></body></html>'''
    open(f'{H}/html/{name}.html','w').write(html)
def img(src,cls='',st=''): return f'<img class="{cls}" src="{A}{src}" style="{st}" alt="">'
def sprite(n,left,top,scale,extra=''):
    return f'<img class="dx-px dx-abs" src="{A}sprite/{n}.png" style="left:{left}px;top:{top}px;width:{230*scale}px;height:auto;{extra}" alt="">'
PH='[actual value]'
ICON_LIB='<svg width="26" height="26" viewBox="0 0 13 13" shape-rendering="crispEdges"><path fill="#2a1450" d="M1 2h11v9H1z"/><path fill="#e6d3fa" d="M2 3h9v7H2z"/><path fill="#2a1450" d="M3 4h2v2H3zM2 10l3-3 2 2 2-3 2 4z"/></svg>'
ICON_CAM='<svg width="64" height="64" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#54417a" d="M1 4h4l1-2h4l1 2h4v10H1z"/><path fill="#efe8f8" d="M2 5h12v8H2z"/><path fill="#54417a" d="M5 6h6v6H5z"/><path fill="#efe8f8" d="M6 7h4v4H6z"/><path fill="#b3417c" d="M13 1h2v2h-2zM12 3h2v2h-2zM9 6h2v2H9zM7 8h2v2H7zM5 10h2v2H5zM3 12h2v2H3z"/></svg>'
ICON_PLUS='<svg width="22" height="22" viewBox="0 0 11 11" shape-rendering="crispEdges"><path fill="currentColor" d="M4 1h3v3h3v3H7v3H4V7H1V4h3z"/></svg>'
# ---------------- 01 Home new (world: dusk meadow, uncontained text left, card stack right)
page('01-home-new','world',f'''
<div class="dx-abs" style="inset:0">
{img('scene/sky.png','dx-layer','top:30px')}{img('scene/hills-far.png','dx-layer','top:470px')}{img('scene/hills-mid.png','dx-layer','top:522px')}{img('scene/meadow.png','dx-layer','top:580px')}{img('scene/foreground.png','dx-layer','top:790px')}</div>
{img('plantdex-logo.png','dx-abs','left:var(--dx-gutter);top:26px;height:46px;width:auto')}
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:84px">
<p class="dx-eyebrow">Your first adventure</p>
<h1 class="dx-display" style="margin-top:4px">Find a plant.<br>Collect its card.</h1>
<p class="dx-body dx-soft" style="margin-top:12px;max-width:290px">Point your camera at a plant growing outside. PlantDex suggests what it is, and you decide.</p></div>
<div class="dx-abs" style="left:0;right:0;top:322px;height:260px">
 <div class="dx-abs" style="left:150px;top:18px;width:150px;height:243px;background:#1d1238;box-shadow:8px 10px 0 #0b0618;transform:rotate(-7deg)"><span class="dx-display dx-gold" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:.9">?</span></div>
 {img('card/taraxacum-officinale.webp','dx-abs','left:196px;top:0;width:162px;height:auto;box-shadow:9px 12px 0 #0b0618;transform:rotate(3deg)')}
 {sprite('taraxacum-officinale',-14,80,1)}
</div>
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:596px"><p class="dx-reward dx-meta" style="font-size:15px;background:#170d2b;padding:4px 10px"><i></i>Find one: get its card and a garden seedling.</p></div>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Open the camera</a>
<p class="dx-meta" style="color:#f6ebfd;text-align:center;max-width:330px;background:#170d2b;padding:4px 10px">PlantDex only suggests. It never says a plant is safe to eat or touch.</p></div>
''',navon='home')
# ---------------- 02 Home returning (dawn scene top, copy on dark foreground)
page('02-home-returning','world',f'''
{img('scene/dawn-bed.png','dx-layer','top:0')}
{sprite('taraxacum-officinale-sprout',-35,150,2)}
{img('plantdex-logo.png','dx-abs','right:var(--dx-gutter);top:26px;height:40px;width:auto')}
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:474px">
<p class="dx-eyebrow">Welcome back</p>
<h1 class="dx-h1" style="margin-top:2px">Dandelion has<br>sprouted.</h1>
<p class="dx-body dx-soft" style="margin-top:8px">Learn its card to help it grow.</p></div>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Learn Dandelion</a>
<div style="display:flex;gap:16px;align-items:center;justify-content:space-between;width:100%"><a class="dx-btn dx-btn--secondary dx-notch" style="width:58%">Scan a plant</a><a class="dx-btn dx-btn--tertiary" style="color:#f6ebfd">See what is in season</a></div></div>
''',navon='home')
# ---------------- 03 Scan capture (camera dominates)
page('03-scan-capture','world',f'''
<div class="dx-abs" style="left:var(--dx-gutter);top:26px;right:var(--dx-gutter);display:flex;justify-content:space-between;align-items:baseline"><h1 class="dx-h2" style="font-size:24px">Scan a plant</h1><span class="dx-meta dx-soft">Camera</span></div>
<div class="dx-abs" style="left:0;right:0;top:70px;bottom:calc(var(--dx-nav-h) + 156px);overflow:hidden;background:#000">
 {img('photo/dandelion-flower-head.webp','','width:100%;height:100%;object-fit:cover')}
 <i class="br tl"></i><i class="br tr"></i><i class="br bl"></i><i class="br bb"></i>
 <p class="dx-label dx-notch" style="position:absolute;left:50%;transform:translateX(-50%);bottom:18px;background:#fbf4e4;color:#2a1450;padding:9px 16px;white-space:nowrap;font-size:15px">Fit one plant in the frame</p></div>
<div class="dx-abs" style="left:0;right:0;bottom:var(--dx-nav-h);height:156px;background:#170d2b">
 <div class="dx-abs" style="left:calc(var(--dx-gutter) + 6px);top:58px;text-align:center"><div class="dx-notch" style="width:52px;height:52px;background:#e6d3fa;display:flex;align-items:center;justify-content:center;margin:0 auto">{ICON_LIB}</div><div class="dx-meta dx-soft" style="margin-top:6px">Identify only</div></div>
 <div class="dx-abs" style="left:50%;top:46px;margin-left:-39px;width:78px;height:78px;background:#ffd54a;clip-path:polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%);display:flex;align-items:center;justify-content:center" role="img" aria-label="Take photo"><div style="width:58px;height:58px;background:#f2c75c;border:5px solid #2a1450;clip-path:polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)"></div></div>
 <p class="dx-meta dx-soft dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:8px;text-align:center">Camera photos can add a card. Library photos only identify.</p></div>
''',css='.br{position:absolute;width:30px;height:30px;border:0 solid #fff}.tl{left:22px;top:22px;border-width:5px 0 0 5px}.tr{right:22px;top:22px;border-width:5px 5px 0 0}.bl{left:22px;bottom:70px;border-width:0 0 5px 5px}.bb{right:22px;bottom:70px;border-width:0 5px 5px 0}',navon='scan')
# ---------------- 04 Camera blocked (plain)
page('04-camera-blocked','plain',f'''
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:64px">
{ICON_CAM}
<h1 class="dx-h1" style="margin-top:16px;font-size:clamp(30px,9vw,36px)">The camera is turned off.</h1>
<p class="dx-body" style="margin-top:12px">PlantDex needs it to collect a plant. You can still identify a plant from a photo in your library.</p>
<ol style="list-style:none;margin-top:28px;display:grid;gap:16px">
<li style="display:flex;gap:16px;align-items:baseline"><span class="dx-h1" style="color:#b3417c;width:22px">1</span><span class="dx-body">Open this site's or app's settings</span></li>
<li style="display:flex;gap:16px;align-items:baseline"><span class="dx-h1" style="color:#b3417c;width:22px">2</span><span class="dx-body">Set Camera to <b>Allow</b></span></li>
<li style="display:flex;gap:16px;align-items:baseline"><span class="dx-h1" style="color:#b3417c;width:22px">3</span><span class="dx-body">Come back and try again</span></li></ol></div>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Try the camera again</a>
<a class="dx-btn dx-btn--tertiary">Identify from my library</a><p class="dx-meta dx-soft" style="text-align:center">Library photos identify a plant but cannot add a card.</p></div>
''',navon='scan')
# ---------------- 05 Photo review (paper): mounted-print collage
page('05-photo-review','paper',f'''
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:30px"><p class="dx-eyebrow">Check your photos</p><h1 class="dx-h1">Is the plant clear?</h1></div>
<div class="dx-abs" style="left:var(--dx-gutter);top:112px;width:72%;background:#fffaf0;padding:8px 8px 34px;box-shadow:6px 8px 0 #d9c9a4"><img src="{A}photo/dandelion-flower-head.webp" style="display:block;width:100%;height:250px;object-fit:cover" alt=""><p class="dx-meta" style="position:absolute;left:12px;bottom:8px;color:#54417a">Taken with your camera</p></div>
<div class="dx-abs" style="right:var(--dx-gutter);top:300px;width:44%;background:#fffaf0;padding:6px 6px 28px;box-shadow:5px 7px 0 #d9c9a4;transform:rotate(2deg)"><img src="{A}photo/dandelion-rosette-leaf.webp" style="display:block;width:100%;height:120px;object-fit:cover" alt=""><p class="dx-meta" style="position:absolute;left:10px;bottom:5px;color:#54417a">Leaves</p></div>
<div class="dx-abs" style="left:var(--dx-gutter);top:440px;width:42%;height:92px;border:2px dashed #54417a;display:flex;align-items:center;justify-content:center;gap:8px;color:#2a1450" class="dx-label"><span style="display:flex;gap:8px;align-items:center;font-weight:700;font-size:15px">{ICON_PLUS}Add another angle</span></div>
<p class="dx-meta dx-soft dx-abs" style="left:var(--dx-gutter);top:538px;width:46%">Optional. A second angle can sharpen the suggestion.</p>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Identify this plant</a><a class="dx-btn dx-btn--tertiary">Retake</a></div>
''',navon='scan')
# ---------------- 06 Consent (plain)
page('06-consent','plain',f'''
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:70px">
<div style="display:flex;gap:8px">{img('photo/dandelion-flower-head.webp','','width:64px;height:64px;object-fit:cover;box-shadow:3px 4px 0 #c9a8ee')}{img('photo/dandelion-rosette-leaf.webp','','width:64px;height:64px;object-fit:cover;box-shadow:3px 4px 0 #c9a8ee')}</div>
<p class="dx-meta dx-soft" style="margin-top:14px">2 photos selected</p>
<h1 class="dx-h1" style="margin-top:20px;font-size:clamp(28px,8.4vw,34px)">Send your photos to identify?</h1>
<p class="dx-body" style="margin-top:16px">PlantDex sends your selected photos to Pl@ntNet or Plant.id (by Kindwise) to suggest which plant you photographed.</p>
<p class="dx-body" style="margin-top:12px">Nothing is sent until you choose.</p>
<a class="dx-btn dx-btn--tertiary" style="margin-top:6px;display:inline-flex;padding:0">Privacy details</a></div>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Send photos</a><a class="dx-btn dx-btn--secondary dx-notch">Not now</a></div>
''',navon='scan')
# ---------------- 07 Identifying (world: night meadow)
page('07-identifying','world',f'''
<div class="dx-abs" style="inset:0;background:#0f0820"></div>{img('scene/night-meadow.png','dx-layer','bottom:-110px')}
<div class="dx-abs" style="left:50%;top:60px;margin-left:-105px;width:210px"><div style="position:relative;background:#fffaf0;padding:7px;box-shadow:8px 10px 0 #0b0618">{img('photo/dandelion-flower-head.webp','','display:block;width:100%;height:210px;object-fit:cover')}<i class="sc a"></i><i class="sc b"></i></div></div>
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:340px;text-align:center"><h1 class="dx-h1" style="font-style:italic">Looking closely...</h1>
<div style="display:flex;gap:6px;margin:18px auto 0;max-width:260px"><span style="flex:1;height:8px;background:#ffd54a"></span><span style="flex:1;height:8px;background:#ffd54a;opacity:.5"></span></div>
<p class="dx-label" style="margin-top:12px" role="status">Photo prepared. Identifying now.</p><p class="dx-meta dx-soft" style="margin-top:6px">This can take a few seconds. Nothing is collected yet.</p></div>
''',css='.sc{position:absolute;width:26px;height:26px;border:0 solid #ffd54a}.sc.a{left:-6px;top:-6px;border-width:4px 0 0 4px}.sc.b{right:-6px;bottom:-6px;border-width:0 4px 4px 0}',navon='scan')
# shared result bits
def photostrip(h='150px'):
    return f'<div class="dx-abs" style="left:0;right:0;top:22px;height:{h};display:flex;gap:4px;background:#fbf4e4"><div style="flex:1;position:relative;overflow:hidden">{img("photo/dandelion-flower-head.webp","","width:100%;height:100%;object-fit:cover")}<span class="dx-meta dx-notch" style="position:absolute;left:8px;bottom:8px;background:#fbf4e4;color:#2a1450;padding:2px 8px;font-weight:600">Your photo</span></div><div style="flex:1;position:relative;overflow:hidden">{img("ref/dandelion-flower-stalk.webp" if False else "photo/dandelion-flower-stalk.webp","","width:100%;height:100%;object-fit:cover")}<span class="dx-meta dx-notch" style="position:absolute;left:8px;bottom:8px;background:#fbf4e4;color:#2a1450;padding:2px 8px;font-weight:600">Reference</span></div></div>'
# ---------------- 08 Result likely (paper)
page('08-result-likely','paper',f'''
{photostrip('clamp(88px,calc(100vh - 560px),200px)')}
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:calc(clamp(88px,calc(100vh - 560px),200px) + 36px);padding-right:0">
<div class="dx-abs" style="right:0;top:4px">{img('card/thumb-taraxacum-officinale.webp','r8c','display:block;width:clamp(78px,24vw,104px);height:auto;box-shadow:5px 7px 0 #d9c9a4;transform:rotate(3deg)')}</div><div style="padding-right:calc(clamp(78px,24vw,104px) + 14px)"><p class="dx-eyebrow">A likely match</p><h1 class="dx-name">Dandelion</h1><p class="dx-sci" style="margin-top:2px">Taraxacum officinale</p>
<p class="dx-label" style="margin-top:8px"><span class="dx-pips"><i class="f"></i><i class="f"></i><i class="f"></i><i></i></span>&nbsp; Likely, not certain</p></div>
<p class="dx-body r8b" style="margin-top:14px;font-size:16px">Compare the flower head and leaves with the reference. Look-alikes exist.</p>
<p class="dx-meta" style="margin-top:8px;border-left:4px solid #b3417c;padding-left:10px">A suggestion only. Never eat or use a plant because an app named it.</p></div>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Collect Dandelion</a><a class="dx-btn dx-btn--tertiary">Not this plant</a></div>
''',css='@media (max-height:600px){.r8c{width:60px!important}.r8b{font-size:15px!important;margin-top:8px!important}.dx-name{font-size:26px}.dx-eyebrow{font-size:16px}}',navon='scan')
# ---------------- 09 Result ambiguous
def cand(img_,name,sci,word,sel,note):
    bg='background:#e6d3fa;' if sel else ''
    return f'<div class="dx-notch" style="{bg}display:flex;gap:12px;padding:10px;align-items:center">{img(img_,"","width:78px;height:78px;object-fit:cover;flex:none")}<div><div class="dx-h2" style="font-size:21px">{name}</div><div class="dx-sci" style="font-size:16px">{sci}</div><div class="dx-meta" style="margin-top:2px">{word}. {note}</div></div></div>'
page('09-result-ambiguous','paper',f'''
<div class="dx-abs" style="left:0;right:0;top:22px;height:112px;overflow:hidden">{img('photo/dandelion-flower-head.webp','','width:100%;height:100%;object-fit:cover')}</div>
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:148px"><p class="dx-eyebrow">Two close matches</p><h1 class="dx-h1" style="font-size:clamp(25px,7.4vw,30px)">Which looks more like your plant?</h1>
<div style="display:grid;gap:8px;margin:16px -10px 0">{cand('photo/dandelion-flower-stalk.webp','Dandelion','Taraxacum officinale','Possible','1','Has a card')}{cand('photo/hypochaeris-branched-stalks.webp',"Cat's-ear",'Hypochaeris radicata','Possible',0,'No card yet')}</div>
<p class="dx-meta dx-soft" style="margin-top:12px">These two can look alike in photos. If neither fits, say so.</p></div>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Continue with Dandelion</a><a class="dx-btn dx-btn--tertiary">Neither of these</a></div>
''',navon='scan')
# ---------------- 10 weak
page('10-result-weak','paper',f'''
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:44px;display:flex;gap:16px;align-items:flex-end">{img('photo/dandelion-rosette-leaf.webp','','width:104px;height:104px;object-fit:cover;flex:none;box-shadow:5px 6px 0 #d9c9a4;filter:saturate(.6)')}<div><p class="dx-eyebrow">Not sure yet</p></div></div>
<h1 class="dx-h1 dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:176px;font-size:clamp(30px,9vw,36px)">We could not tell what this is.</h1>
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:300px"><p class="dx-label" style="margin-bottom:12px">A better photo usually helps</p>
<ul style="list-style:none;display:grid;gap:10px"><li class="dx-body">Fill the frame with one plant</li><li class="dx-body">Show a flower, a leaf, or both</li><li class="dx-body">Use daylight and hold still</li></ul>
<p class="dx-meta dx-soft" style="margin-top:20px;border-left:4px solid #c9a8ee;padding-left:10px">Nothing was added to your collection.</p></div>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Take a new photo</a><a class="dx-btn dx-btn--tertiary">Identify from library (identify only)</a></div>
''',navon='scan')
# ---------------- 11 refusal/expired (plain)
page('11-scan-expired','plain',f'''
{sprite('taraxacum-officinale-sprout',-40,70,1,'opacity:.9')}
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:250px"><h1 class="dx-h1" style="font-size:clamp(30px,9vw,36px)">This scan has expired.</h1>
<p class="dx-body" style="margin-top:12px">It can no longer be used to collect a card. Take a new photo to try again.</p>
<p class="dx-note dx-note--warn" style="margin-top:20px"><b>Nothing was added</b> to your collection.</p></div>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Take a new photo</a><a class="dx-btn dx-btn--tertiary">Back to Home</a></div>
''',navon='scan')
# ---------------- 12a/12b account
page('12a-account-gate','plain',f'''
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:64px"><div style="display:flex;gap:12px;align-items:center">{img('photo/dandelion-flower-head.webp','','width:72px;height:72px;object-fit:cover;box-shadow:3px 4px 0 #c9a8ee')}<div><div class="dx-label">Your scan is waiting</div><div class="dx-meta dx-soft">Dandelion, likely</div></div></div>
<h1 class="dx-h1" style="margin-top:28px;font-size:clamp(28px,8.4vw,34px)">Collecting needs an account.</h1>
<p class="dx-body" style="margin-top:12px">Your cards and garden are saved to it. You will come straight back to this scan afterwards.</p></div>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Start collecting</a><a class="dx-btn dx-btn--secondary dx-notch">I already have an account</a><a class="dx-btn dx-btn--tertiary">Not now (identify only)</a></div>
''',navon='scan')
fld=lambda l,v,t='':f'<label class="dx-label" style="display:block;margin-top:16px">{l}<div class="dx-body" style="margin-top:6px;background:#fffaf0;border:2px solid #54417a;padding:12px 14px;min-height:50px;{t}">{v}</div></label>'
page('12b-create-account','plain',f'''
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:58px"><p class="dx-eyebrow">Then back to your scan</p><h1 class="dx-h1" style="font-size:clamp(28px,8.4vw,34px)">Create your account</h1>
{fld('Email','you@example.com','color:#54417a')}{fld('Password','&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;')}
<p class="dx-meta dx-soft" style="margin-top:12px">By continuing you agree to the Terms and Privacy notice.</p></div>
<div class="dx-actions"><a class="dx-btn dx-btn--primary dx-notch">Create account and return</a><a class="dx-btn dx-btn--tertiary">Back</a></div>
''',navon='scan')
# ---------------- 13 reveal
page('13-reveal','world',f'''
<div class="dx-abs" style="inset:0;background:#0b0618">{img('scene/reveal-stage.png','dx-layer','top:0')}</div>
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:30px;text-align:center"><p class="dx-eyebrow dx-gold" style="font-size:17px;margin-bottom:4px">New card</p><h1 class="dx-h1" style="font-size:clamp(25px,7.6vw,32px)">You found a Dandelion</h1></div>
<div class="dx-abs" style="left:50%;top:clamp(88px,12vw,104px);width:var(--cw);margin-left:calc(var(--cw) / -2)">{img('card/taraxacum-officinale.webp','','display:block;width:100%;height:auto;box-shadow:9px 12px 0 #0b0618;transform:rotate(-2deg)')}</div>
<div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:calc(clamp(88px,12vw,104px) + var(--cw) * 1.62 + 20px)"><ul style="list-style:none;display:grid;gap:3px;max-width:300px;margin:0 auto">
<li class="dx-reward"><i></i><span><span class="dx-placeholder">{PH}</span> XP earned</span></li>
<li class="dx-label" style="display:flex;gap:8px;align-items:center"><i style="width:10px;height:10px;background:#dd9ef6;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)"></i>Added to your cards</li>
<li class="dx-label" style="display:flex;gap:8px;align-items:center"><i style="width:10px;height:10px;background:#dd9ef6;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)"></i>Planted in your garden</li></ul></div>
<div class="dx-actions no-nav" style="padding-bottom:14px"><a class="dx-btn dx-btn--reward dx-notch">See Dandelion grow</a><a class="dx-btn dx-btn--tertiary" style="color:#f6ebfd;min-height:40px">Scan another plant</a></div>
''',css='.dx-screen{--cw:clamp(150px,calc((100vh - 400px) / 1.62),min(70vw,272px))}',shownav=False)
# ---------------- 14 garden (+14b first find only)
def garden(name,full):
    sc='garden-world' if full else 'garden-first'
    others=(sprite('achillea-millefolium-sprout',78-57,234-136*.5*0+0-40,.5)+sprite('prunella-vulgaris-growing',300-57,228-132*.5*0-40,.5)+sprite('trifolium-pratense',90-115,444-142,1)+sprite('plantago-major-growing',300-115,466-142,1)) if full else ''
    page(name,'world',f'''
{img(f'scene/{sc}.png','dx-layer','top:-150px')}
<div class="dx-abs" style="left:0;right:0;top:0;height:84px;background:linear-gradient(#170d2b 0 44px,#21113d 44px 68px,#34205e 68px 84px)"></div><div class="dx-abs" style="left:var(--dx-gutter);right:var(--dx-gutter);top:28px"><h1 class="dx-h1" style="font-size:clamp(28px,8.4vw,34px)">Your meadow</h1></div>
{others}
{sprite('taraxacum-officinale-sprout',198-230,648-0.875*320,2)}
<div class="dx-abs" style="left:calc(50% - 8px);top:488px;width:16px;height:16px;background:#ffd54a;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)"></div>
<div class="dx-abs dx-notch" style="left:var(--dx-gutter);right:var(--dx-gutter);bottom:calc(var(--dx-nav-h) + 12px);background:#21113dee;padding:12px 14px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px"><div><div class="dx-h2" style="font-size:22px">Dandelion</div><div class="dx-meta dx-soft">Sprout. Next: learn its card.</div></div><a class="dx-btn dx-btn--secondary dx-notch" style="width:auto;min-height:44px;font-size:16px">Learn</a></div>
''',navon='garden')
garden('14-garden-after-award',True); garden('14b-garden-first-find',False)
# ---------------- render
def render():
    with sync_playwright() as p:
        import glob;ex=(glob.glob('/opt/pw-browsers/chromium_headless_shell-1243/*/chrome-headless-shell')+[None])[0];b=p.chromium.launch(executable_path=ex,args=['--no-sandbox'])
        for f in sorted(os.listdir(H+'/html')):
            n=f[:-5]
            sizes=[(390,844,'')]+([(320,568,'-320x568')] if n.split('-',1)[0] in ('13','03','08') else [])
            for w,h,suf in sizes:
                pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=3)
                pg.goto('file://'+H+'/html/'+f); pg.wait_for_timeout(250)
                pg.screenshot(path=f'{H}/png/{n}{suf}.png'); pg.close()
        b.close()
render()
