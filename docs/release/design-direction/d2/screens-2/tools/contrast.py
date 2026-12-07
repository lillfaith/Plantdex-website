def L(h):
    h=h.lstrip('#');r=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    r=[c/12.92 if c<=.03928 else ((c+.055)/1.055)**2.4 for c in r];return .2126*r[0]+.7152*r[1]+.0722*r[2]
def cr(a,b):
    x,y=sorted([L(a),L(b)],reverse=True);return (x+.05)/(y+.05)
P=[('Ink on ivory (body, detail sheet)','#2a1450','#fbf4e4'),('Ink-soft on ivory (meta text)','#54417a','#fbf4e4'),('World text on plum-950','#f6ebfd','#170d2b'),('World soft on plum-950','#e3d3f3','#170d2b'),
('Lock caption lav-200 on locked tile','#e6d3fa','#21113d'),('Locked-frame condition on plum-950','#e3d3f3','#170d2b'),('Primary button ink on gold','#2a1450','#f2c75c'),('Gold-100 title on pass','#ffe5a0','#2e1a52'),
('Active chip ink on lav-200','#2a1450','#e6d3fa'),('Nav label on plum-900','#e3d3f3','#21113d'),('Nav active gold on plum-900','#ffd54a','#21113d'),('Rarity plate white on plum-900','#ffffff','#21113d'),('Disabled label ink-soft on lavender','#54417a','#d8cfe6'),('Plain ground meta ink-soft on lav-ground','#54417a','#efe8f8'),('Board note soft on plum','#e3d3f3','#21113d')]
for n,a,b in P: print(f'{cr(a,b):.2f}:1  {n}  ({a} on {b})')
