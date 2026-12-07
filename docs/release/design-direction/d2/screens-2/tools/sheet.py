import os
from PIL import Image, ImageDraw, ImageFont
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));P=R+'/png/'
F=lambda n,s:ImageFont.truetype(R+'/../../d-hybrid/assets/fonts/'+n,s)
def sheet(items,out,cols,title,note=None,tw=390):
    th=int(tw*844/390);pad=30;lab=44;top=90
    rows=(len(items)+cols-1)//cols
    W=cols*(tw+pad)+pad;H=top+rows*(th+lab+pad)+(60 if note else 0)
    s=Image.new('RGB',(W,H),'#170d2b');d=ImageDraw.Draw(s)
    d.text((pad,24),title,font=F('outfit-800.ttf',34),fill='#f6ebfd')
    d.text((W-pad-420,34),'MOCKUP: design exploration, not the app',font=F('outfit-normal-500.ttf',20),fill='#e3d3f3')
    for i,(f,l) in enumerate(items):
        im=Image.open(P+f+'.png');im=im.resize((tw,int(tw*im.height/im.width)))
        x=pad+(i%cols)*(tw+pad);y=top+(i//cols)*(th+lab+pad)
        s.paste(im,(x,y));d.text((x,y+th+10),l,font=F('outfit-700.ttf',20),fill='#e6d3fa')
    if note: d.text((pad,H-50),note,font=F('outfit-normal-500.ttf',22),fill='#ffd54a')
    s.save(R+'/'+out)
sheet([('01-collection-2col','Collection 2-col (recommended)'),('01-collection-3col','Collection 3-col (compact option)'),('01-collection-2col-320x568','2-col at 320'),('01-collection-3col-320x568','3-col at 320')],'collection-compare.png',4,'Collection: 2 vs 3 columns','Recommendation: 2-col default, 3-col as a "compact" toggle. Card text is only readable at 2-col.')
A=[('01-collection-2col','1 Collection'),('02a-plant-detail-top','2a Detail'),('02b-plant-detail-scrolled','2b Detail scrolled'),('02c-plant-detail-back','2c Card back'),('02d-plant-detail-locked','2d Detail locked'),('03a-field-pass','3a Field Pass'),('03b-frames-and-titles','3b Frames, titles'),
('04-scan-photo-review','4a Photo review'),('04-scan-likely','4b Likely'),('04-scan-ambiguous','4c Ambiguous'),('04-scan-weak','4d Weak'),('04-scan-none','4e No match'),('04-scan-library','4f Library: identify only'),
('05a-consent','5a Consent'),('05b-account-gate','5b Account gate'),('05c-create-account','5c Create account'),('05d-sign-in','5d Sign in'),('06-field-board','6a Field Board'),('06b-field-board-join','6b Join board')]
sheet(A,'contact-sheet.png',7,'D2 Screens-2: contact sheet',tw=300)
