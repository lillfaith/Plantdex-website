from d2lib import *
from build_reveal import reveal
FR=[(0,'0 ms','Stage dims, nothing shown yet. Skip is available from here.'),(2,'180 ms','Sun-burst backdrop (E art) and mound fade in (pixel layers, no CSS glow).'),(3,'350 ms','Card fades in at 90% scale.'),(4,'550 ms','Card settles to 100%; "New card" and the name appear.'),(5,'700 ms','Sprout sprite (beside, never over the card) and pixel particles appear.'),(6,'900 ms','Reward summary rows fade in together: only values that were committed.'),(8,'1200 ms','Buttons arrive: View in garden (primary), Scan another. Skip is removed.')]
def build():
    out=[]
    for i,(s,t,c) in enumerate(FR):
        n='reveal-f%d'%(i+1); write(n,page(reveal(390,844,s),title=n)); out.append((n,390,844,False))
    # sheet
    css='''.d2-screen{height:auto;overflow:visible;background:#efe8f8;color:#2a1450;padding:24px 20px 30px;width:1100px}.d2-mock{color:#54417a}h1{font:600 28px Fraunces}h2{font:600 20px Fraunces;margin:22px 0 6px}
    p{font:500 15px/1.4 Outfit;color:#54417a;max-width:900px}.g{display:flex;gap:14px;flex-wrap:wrap;margin-top:12px}.f{width:190px}.f img{width:190px;display:block;border:2px solid #42296f}.f b{display:block;font:700 15px Outfit;margin-top:6px}.f span{font:500 13px/1.3 Outfit;color:#54417a}
    .rm img{width:190px;border:2px solid #42296f}'''
    b='<h1>Discovery reveal: motion storyboard</h1><p>Frames use the existing beats (180 / 550 / 900 / 1200 ms). Total 1.2s. One-shot; nothing loops. The reveal runs only after the discovery has been successfully committed, and the reward rows list only values that were actually written.</p><div class="g">'
    for i,(s,t,c) in enumerate(FR): b+='<div class="f"><img src="../png/reveal-f%d.png"><b>%d. %s</b><span>%s</span></div>'%(i+1,i+1,t,c)
    b+='</div><h2>Reduced motion alternative</h2><p>With prefers-reduced-motion: no rays, no scale, no pop, no stagger. A single 150 ms opacity cross-fade lands on the identical final state as frame 7 (same elements, same positions, same copy). Skip is not needed because there is no sequence; focus moves to the heading "Dandelion" and the summary is announced as one polite live region.</p><div class="g rm"><div class="f"><img src="../png/reveal.png"><b>Final state (both paths)</b><span>Identical pixels to frame 7 aside from the removed Skip control.</span></div><div class="f"><b style="margin-top:0">Skip control</b><span>Top-right, 44px target, 15px bold underlined text. Pressing Skip jumps to the final state immediately (no animation) and never blocks the commit, which has already happened. Keyboard: Escape also skips.</span></div></div>'
    write('reveal-storyboard',page(b,css,title='storyboard')); out.append(('reveal-storyboard',1140,800,True))
    return out
if __name__=='__main__': render(build())
