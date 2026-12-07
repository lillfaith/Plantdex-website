from d2lib import *
from playwright.sync_api import sync_playwright
from PIL import Image
import io
def L(c):
    c=[x/255 for x in c[:3]];c=[x/12.92 if x<=.03928 else ((x+.055)/1.055)**2.4 for x in c];return .2126*c[0]+.7152*c[1]+.0722*c[2]
def cr(a,b):
    a,b=max(a,b),min(a,b);return (a+.05)/(b+.05)
targets=[('home-new',390,844,'h1,p.d2-sci,p.d2-body',(251,244,255)),('home-new-320',320,568,'h1,p.d2-sci',(251,244,255)),('home-new',390,844,'.d2-actions .d2-label.d2-gold',(255,213,74)),('reveal',390,844,'.d2-section',(251,244,255))]
rows=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    for n,w,h,sel,col in targets:
        pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
        pg.goto('file://'+os.path.join(D2,'src',n+'.html'));pg.wait_for_timeout(200)
        boxes=pg.evaluate("s=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})",sel)
        pg.add_style_tag(content=sel+'{visibility:hidden !important}')
        im=Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
        worst=0;p95=0;allL=[]
        for x0,y0,x1,y1 in boxes:
            c=im.crop((int(x0),int(y0),int(x1),int(y1)))
            allL+=[L(px) for px in c.getdata()]
        allL.sort();mx=allL[-1];q=allL[int(len(allL)*.99)]
        rows.append((n,sel,'%.2f'%cr(L(col),mx),'%.2f'%cr(L(col),q)))
        pg.close()
    b.close()
t='| screen | text | worst-pixel ratio | 99th-percentile ratio |\n|---|---|---|---|\n'+'\n'.join('| %s | `%s` | %s | %s |'%r for r in rows)
open(os.path.join(D2,'contrast-over-scenery.md'),'w').write('# Text directly on scenery, measured per pixel (text hidden, background sampled under its box)\nWCAG AA large text 3.0, normal text 4.5.\n\n'+t+'\n')
print(t)
