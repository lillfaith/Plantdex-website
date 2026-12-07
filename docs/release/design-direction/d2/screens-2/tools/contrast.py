def L(h):
    h=h.lstrip('#');r=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    r=[c/12.92 if c<=.03928 else ((c+.055)/1.055)**2.4 for c in r];return .2126*r[0]+.7152*r[1]+.0722*r[2]
def cr(a,b):
    x,y=sorted([L(a),L(b)],reverse=True);return (x+.05)/(y+.05)
P=[('Ink on ivory (body, detail sheet, scan)','#2a1450','#fbf4e4'),('Ink-2 caption on ivory','#54417a','#fbf4e4'),('Ink-2 caption on lavender utility ground','#54417a','#efe8f8'),
('World text on plum-950','#f6ebfd','#170d2b'),('Caption lav-200 on plum-950','#e6d3fa','#170d2b'),('Undiscovered caption on plum-950','#e3d3f3','#170d2b'),
('Search placeholder lav-300 on plum-800','#c9a8ee','#2e1a52'),('Discovered glyph lav-400 on plum-950','#dd9ef6','#170d2b'),('Learned glyph lav-300 on plum-950','#c9a8ee','#170d2b'),('Mastered glyph gold-300 on plum-950','#ffd54a','#170d2b'),
('Primary button ink on gold-500','#2a1450','#f2c75c'),('Active chip ink on lav-200','#2a1450','#e6d3fa'),('Light-ground chip: white on ink','#ffffff','#2a1450'),('Nav label lav-200 on plum-900','#e6d3fa','#21113d'),('Nav active gold on plum-900','#ffd54a','#21113d'),
('Rarity plate white on plum-900','#ffffff','#21113d'),('Title gold-100 on pass plum-800','#ffe5a0','#2e1a52'),('Disabled button label on plum-700','#d9ccf0','#42296f'),('Board note lav on plum-900','#e3d3f3','#21113d'),
('Locked ghost sprite (non-text, 3:1 target) #9d7be0 locked frame on plum-900','#9d7be0','#21113d'),('Confidence seg filled vs empty (non-text) ink on d9c9a4','#2a1450','#d9c9a4'),('Dashed frame vs ivory (non-text) #7c6a3f on #fffaf0','#7c6a3f','#fffaf0')]
for n,a,b in P: print(f'{cr(a,b):.2f}:1  {n}  ({a} on {b})')
