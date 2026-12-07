from d2lib import *
def phone(w,h,inner,cls=''):
    return '<div style="position:relative;width:%dpx;height:%dpx;overflow:hidden;background:#170d2b;flex:none" %s>%s</div>'%(w,h,cls,inner)
def sheet():
    css='''body{background:#efe8f8;color:#2a1450}.d2-screen{height:auto;overflow:visible;background:#efe8f8;padding:28px 16px 40px}
    h2{font:600 22px/1.2 Fraunces;margin:28px 0 8px;color:#2a1450}.d2-mock{color:#54417a}p.n{font:500 14px/1.4 Outfit;color:#54417a;margin:4px 0 10px}
    .row{display:flex;gap:16px;flex-wrap:wrap}.lab{font:700 13px Outfit;color:#54417a;margin:10px 0 4px}
    .ph{position:relative;overflow:hidden;background:#170d2b;color:#f6ebfd;flex:none}
    .sw{display:inline-block;width:46px;height:46px;margin:0 6px 6px 0;font:600 10px Outfit;color:#000;padding:2px}
    .bx{color:#f6ebfd;background:#170d2b;padding:14px;margin-bottom:8px;display:flex;flex-direction:column;gap:12px;align-items:flex-start}.bx .d2-btn{width:100%}
    table{border-collapse:collapse;font:500 13px/1.3 Outfit;width:100%}td,th{border-bottom:1px solid #d9c9a4;padding:6px 4px;text-align:left;vertical-align:top}th{color:#54417a}'''
    b='<div style="width:358px">'
    b+='<h2 style="margin-top:8px">D2.1 consolidated system</h2><p class="n">Five destinations; Profile is the avatar in every header. Scan is a moderately raised gold key (52px, 12px proud), not a signpost. Flat 9px glyphs at 3x (27px).</p>'
    b+='<div class="lab">Nav at 390 (home-indicator inset 34px) - Collection active</div>'
    b+=phone(358,98,'<div class="d2-abs" style="inset:0">'+nav('cards').replace('class="d2-nav"','class="d2-nav" style="--d2-safe-b:34px"')+'</div>').replace('width:358px','width:358px')
    b+='<div class="lab">Nav at 320 (tab width 64px, labels 12px, no clipping)</div>'
    b+=phone(320,98,'<div class="d2-abs" style="inset:0">'+nav('garden')+'</div>')
    b+='<div class="lab">Header with avatar (Profile), default and active</div>'
    b+='<div class="ph" style="width:358px;height:60px">'+header()+'</div><div class="ph" style="width:358px;height:60px;margin-top:6px">'+header(avatar_on=True)+'</div>'
    b+='<div class="lab">Sticky action bar above nav, 390x300 crop (action bar 52px + 12px pad; nav 64px + 34px inset)</div>'
    b+='<div class="ph" style="width:358px;height:250px"><div class="d2-abs" style="left:16px;top:20px;right:16px" ><p class="d2-body">Scrolling content runs behind the bar; the last item keeps 140px of bottom padding so it can clear it.</p></div><div class="d2-actions"><a class="d2-btn d2-btn--primary d2-notch">Open the camera</a></div>'+nav('home')+'</div>'
    b+='<div class="lab">Keyboard open: nav hides, action bar docks on the keyboard, no inset (320-wide)</div>'
    b+='<div class="ph" style="width:320px;height:300px"><div class="d2-abs" style="left:16px;top:16px;right:16px"><p class="d2-label">Add a note</p><div style="margin-top:8px;height:48px;background:#fff;color:#2a1450;padding:12px;font:500 16px Outfit">Found near the fence|</div></div><div class="d2-abs" style="left:0;right:0;bottom:216px;padding:10px 16px;background:#170d2b"><a class="d2-btn d2-btn--primary d2-notch">Save note</a></div><div class="d2-kbd" style="height:216px;padding-top:90px">system keyboard</div></div>'
    b+='<h2>Four environments, one product</h2><div class="row" style="gap:8px">'+''.join('<div class="%s" style="width:171px;padding:10px;font:600 13px Outfit"><b>%s</b><div class="d2-bar" style="margin:8px 0"><i style="width:60%%"></i></div>%s<div class="d2-seg" style="margin-top:8px"><span class="on" style="min-height:44px;font-size:13px">On</span><span style="min-height:44px;font-size:13px">Off</span></div></div>'%(c,n,t) for c,n,t in (('env-play','Play','Home, Garden, Scan, Reveal'),('env-learn','Learn','Detail text, Journal, Safety'),('env-trust','Trust','Consent, account, delete'),('env-collect','Collection','Card grid, pink only on state')))+'</div><p class="n">Segmented control, progress bar and plate are one component set that re-colours per environment. Selected: lavender fill (never gold). Stage marker: <span class="d2-stage"><i class="f"></i><i class="f"></i><i></i></span> plus a word.</p>'
    b+='<h2>Buttons</h2><div class="bx"><a class="d2-btn d2-btn--primary d2-notch">Primary: one per screen</a><a class="d2-btn d2-btn--secondary d2-notch">Secondary</a><a class="d2-btn d2-btn--tertiary">Tertiary text action</a><a class="d2-btn d2-btn--destructive d2-notch">Delete account</a><a class="d2-btn d2-btn--disabled d2-notch" aria-disabled="true">Disabled</a></div><p class="n">Heights: primary 52, others 44, tertiary 44 tall hit area. Destructive is pink, never gold, and is never placed beside the primary. Focus ring: 3px white, 3px offset.</p>'
    b+='<h2>Type</h2><div class="bx" style="gap:8px"><div class="d2-display">Display 34 serif</div><div class="d2-title">Title 26 serif</div><div class="d2-section">Section 20 serif</div><div class="d2-sci">Taraxacum officinale (italic 16)</div><div class="d2-body">Body 16 / 1.45 Outfit 500</div><div class="d2-label">Label 15 Outfit 700</div><div class="d2-cap">Caption 13 Outfit 500 (floor)</div></div>'
    b+='<h2>Spacing and targets</h2><p class="n">4px base: 4 8 12 16 24 32. Gutter 16 at 390 and 320. Every tappable: min 44x44 (tabs 78x64 at 390, 64x64 at 320; avatar 44). Gap between adjacent targets: 8 minimum.</p>'
    b+='<h2>Terminology (use exactly)</h2><table><tr><th>Term</th><th>Never</th></tr><tr><td>Collection (cards)</td><td>Cards, Herbdex, Deck</td></tr><tr><td>Garden (your plants, grows by learning/mastery)</td><td>Farm, Plot</td></tr><tr><td>Explore (habitats, seasons, learn, research)</td><td>Quests, Map</td></tr><tr><td>Scan / Find</td><td>Identify (as a button)</td></tr><tr><td>Found / Learned / Mastered</td><td>Unlocked (for stages)</td></tr><tr><td>Seed shelf</td><td>Inventory</td></tr><tr><td>Field Journal</td><td>Diary</td></tr><tr><td>Garden habitat (real world, in Explore)</td><td>Garden (alone)</td></tr></table>'
    b+='</div>'
    return page(b,css,safe=34,title='d2 system')
if __name__=='__main__':
    write('d21-system-sheet',sheet()); render([('d21-system-sheet',390,844,True)])
