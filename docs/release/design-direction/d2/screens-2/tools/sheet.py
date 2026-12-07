import os, json
from PIL import Image, ImageDraw, ImageFont
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));P=R+'/png/'
FD=R+'/../../d-botanical-adventure/assets/fonts/'
F=lambda n,s:ImageFont.truetype(FD+n,s)
def sheet(items,out,cols,title,note=None,tw=300):
    th=int(tw*844/390);pad=24;lab=40;top=84
    rows=(len(items)+cols-1)//cols;W=cols*(tw+pad)+pad;H=top+rows*(th+lab+pad)+(50 if note else 0)
    s=Image.new('RGB',(W,H),'#170d2b');d=ImageDraw.Draw(s)
    d.text((pad,22),title,font=F('outfit-normal-800.ttf',32),fill='#f6ebfd')
    d.text((W-pad-400,32),'MOCKUP: design exploration, not the app',font=F('outfit-normal-500.ttf',20),fill='#e3d3f3')
    for i,(f,l) in enumerate(items):
        im=Image.open(P+f+'.png');w=tw if '320x568' not in f else int(tw*320/390);im=im.resize((w,int(w*im.height/im.width)))
        x=pad+(i%cols)*(tw+pad);y=top+(i//cols)*(th+lab+pad);s.paste(im,(x,y));d.text((x,y+th+8),l,font=F('outfit-normal-700.ttf',19),fill='#e6d3fa')
    if note: d.text((pad,H-40),note,font=F('outfit-normal-500.ttf',21),fill='#ffd54a')
    s.save(R+'/'+out)
sheet([('01-collection-2col','Collection 2-col (default)'),('01-collection-3col','Collection 3-col (compact)'),('01-collection-2col-320x568','2-col at 320'),('01-collection-3col-320x568','3-col at 320')],'collection-compare.png',4,'Collection: 2 vs 3 columns','Recommendation: 2-col default; 3-col behind a visible Large/Compact toggle (card text is only readable at 2-col).',tw=390)
A=[('01-collection-2col','1 Collection 2-col'),('01-collection-3col','1 Collection 3-col'),('01c-collection-scrolled-45','1c Scrolled, 45 cards'),('01d-collection-empty','1d Empty'),('01e-collection-seed-shelf','1e Seed shelf'),('01f-collection-journal','1f Journal'),
('02a-plant-detail-top','2a Detail'),('02b-plant-detail-scrolled','2b Detail scrolled'),('02c-plant-detail-back','2c Card back'),('02d-plant-detail-locked','2d Locked'),('03a-field-pass','3a Field Pass'),('03b-frames-and-titles','3b Frames, titles'),('03c-customize','3c Customize'),
('04a-scan-photo-review','4a Photo review'),('04b-scan-likely','4b Likely'),('04c-scan-ambiguous','4c Ambiguous'),('04d-scan-weak','4d Weak'),('04e-scan-rejected','4e Rejected'),('04f-scan-library','4f Library: identify only'),('04g-scan-expired','4g Expired'),('04h-scan-failed','4h Failed'),('04i-scan-offline','4i Offline'),('04j-scan-refusal','4j Refusal'),
('05a-consent','5a Consent'),('05b-account-gate','5b Account gate'),('05c-create-account','5c Create account'),('05d-sign-in','5d Sign in'),('05e-sign-in-keyboard','5e Keyboard open'),('06a-field-board','6a Field Board'),('06b-field-board-join','6b Join board')]
sheet(A,'contact-sheet-390.png',8,'D2 Screens-2: contact sheet at 390x844')
B=[(n.replace('.png',''),n[:3]+' 320x568') for n in sorted(os.listdir(P)) if '320x568' in n]
sheet([(f,l) for f,l in [(n.replace('.png',''),n.replace('-320x568.png','')) for n in sorted(os.listdir(P)) if '320x568' in n]],'contact-sheet-320.png',8,'D2 Screens-2: contact sheet at 320x568',tw=300)
