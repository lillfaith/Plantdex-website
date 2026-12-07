"""Before/after sheets: D2 | D2.1 | D2.2 (FINAL). Paths relative to design-direction/. Missing inputs are skipped and reported."""
import os,sys
from PIL import Image,ImageDraw,ImageFont
DD=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
OUT=os.path.join(DD,'d2-2','compare','png')
F=os.path.join(DD,'d-botanical-adventure','assets','fonts','outfit-normal-700.ttf')
def font(n): return ImageFont.truetype(F,n)
C=lambda p:'d2-2/compare/src-d2/'+p
SETS=[
 # name, title, [(label, path)]
 ('home-new','Home: new player',[('D2',C('home-new.png')),('D2.1','d2/png/home-new.png'),('D2.2 FINAL','d2-2/home/png/home-1-new-390x844.png')]),
 ('home-first-find','Home: just after first discovery',[('D2 (one returning layout)',C('home-returning.png')),('D2.1','d2/png/home-first-find.png'),('D2.2 FINAL','d2-2/home/png/home-2-first-find-390x844.png')]),
 ('home-learning','Home: learning available',[('D2 (one returning layout)',C('home-returning.png')),('D2.1','d2/png/home-learning.png'),('D2.2 FINAL','d2-2/home/png/home-3-learning-390x844.png')]),
 ('home-mastery','Home: mastery available',[('D2 (one returning layout)',C('home-returning.png')),('D2.1','d2/png/home-mastery.png'),('D2.2 FINAL','d2-2/home/png/home-4-mastery-390x844.png')]),
 ('home-research','Home: active Field Research',[('D2 (one returning layout)',C('home-returning.png')),('D2.1','d2/png/home-research.png'),('D2.2 FINAL','d2-2/home/png/home-5-research-390x844.png')]),
 ('home-collector','Home: established collector',[('D2 (one returning layout)',C('home-returning.png')),('D2.1','d2/png/home-collector.png'),('D2.2 FINAL','d2-2/home/png/home-6-collector-390x844.png')]),
 ('home-learning-320','Home: learning available, 320x568',[('D2',C('home-returning-320.png')),('D2.1','d2/png/home-learning-320.png'),('D2.2 FINAL','d2-2/home/png/home-3-learning-320x568.png')]),
 ('home-mastery-320','Home: mastery available, 320x568',[('D2',C('home-returning-320.png')),('D2.1','d2/png/home-mastery-320.png'),('D2.2 FINAL','d2-2/home/png/home-4-mastery-320x568.png')]),
]
EXTRA=[
 ('garden-empty','Garden: empty',[('D2',C('garden-empty.png')),('D2.1','d2/png/garden-empty.png'),('D2.2 FINAL','d2-2/c/png/garden-empty.png')]),
 ('garden-discovered','Garden: discovered (sprout)',[('D2',C('garden-dandelion.png')),('D2.1','d2/png/garden-sprout.png'),('D2.2 FINAL','d2-2/c/png/garden-sprout.png')]),
 ('garden-learned','Garden: learned (growing)',[('D2.1','d2/png/garden-learned.png'),('D2.2 FINAL','d2-2/c/png/garden-learned.png'),('D2.2 mastery sheet','d2-2/c/png/garden-learned-mastery-sheet.png')]),
 ('garden-320','Garden: discovered, 320x568',[('D2',C('garden-dandelion-320.png')),('D2.1','d2/png/garden-sprout-320.png'),('D2.2 FINAL','d2-2/c/png/garden-sprout-320.png')]),
 ('reveal','Discovery reveal: final frame',[('D2',C('reveal.png')),('D2.1','d2/png/reveal.png'),('D2.2 FINAL','d2-2/c/png/reveal.png')]),
 ('reveal-320','Discovery reveal: 320x568',[('D2',C('reveal-320.png')),('D2.1','d2/png/reveal-320.png'),('D2.2 FINAL','d2-2/c/png/reveal-320.png')]),
 ('reveal-storyboard','Reveal storyboard (D2 and D2.1 SUPERSEDED)',[('D2',C('reveal-storyboard.png')),('D2.1','d2/png/reveal-storyboard.png'),('D2.2 FINAL','d2-2/c/png/reveal-storyboard.png')]),
 ('explore','Explore',[('D2',C('explore.png')),('D2.1','d2/png/explore-full.png'),('D2.2 FINAL','d2-2/c/png/explore.png')]),
 ('explore-320','Explore, 320x568',[('D2.1','d2/png/explore-full-320.png'),('D2.2 FINAL','d2-2/c/png/explore-320.png')]),
]
B=[
 ('collection','Collection (2-column default)',[('D2',C('s2-01-collection-2col.png')),('D2.1','d2/screens-2/png/01-collection-2col.png'),('D2.2 FINAL','d2-2/b/png/10a-collection-2col.png')]),
 ('collection-320','Collection, 320x568',[('D2',C('s2-01-collection-2col-320x568.png')),('D2.1','d2/screens-2/png/01-collection-2col-320x568.png'),('D2.2 FINAL','d2-2/b/png/10a-collection-2col-320x568.png')]),
 ('field-pass','Field Pass',[('D2',C('s2-03a-field-pass.png')),('D2.1','d2/screens-2/png/03a-field-pass.png'),('D2.2 FINAL','d2-2/b/png/20a-field-pass.png')]),
 ('field-pass-320','Field Pass, 320x568',[('D2',C('s2-03a-field-pass-320x568.png')),('D2.1','d2/screens-2/png/03a-field-pass-320x568.png'),('D2.2 FINAL','d2-2/b/png/20a-field-pass-320x568.png')]),
 ('plant-detail','Plant Detail (polish)',[('D2',C('s2-02a-plant-detail-top.png')),('D2.1','d2/screens-2/png/02a-plant-detail-top.png'),('D2.2 FINAL','d2-2/b/png/30a-detail-learned.png')]),
 ('id-photo-review','Identification: photo review (player photos only)',[('D2',C('s2-04-scan-photo-review.png')),('D2.1','d2/screens-2/png/04a-scan-photo-review.png'),('D2.2 FINAL','d2-2/b/png/40a-scan-photo-review.png')]),
 ('id-likely','Identification: likely result',[('D2',C('s2-04-scan-likely.png')),('D2.1','d2/screens-2/png/04b-scan-likely.png'),('D2.2 FINAL','d2-2/b/png/40b-scan-likely.png')]),
 ('id-likely-320','Identification: likely result, 320x568',[('D2',C('s2-04-scan-likely-320x568.png')),('D2.1','d2/screens-2/png/04b-scan-likely-320x568.png'),('D2.2 FINAL','d2-2/b/png/40b-scan-likely-320x568.png')]),
 ('id-ambiguous','Identification: ambiguous result',[('D2',C('s2-04-scan-ambiguous.png')),('D2.1','d2/screens-2/png/04c-scan-ambiguous.png'),('D2.2 FINAL','d2-2/b/png/40c-scan-ambiguous.png')]),
 ('field-board','Field Board (selective)',[('D2.1','d2/screens-2/png/06a-field-board.png'),('D2.2 FINAL','d2-2/b/png/52a-field-board-ties.png')]),
]
def sheet(name,title,panels,H=1266):
    ims=[];missing=[]
    for lab,p in panels:
        fp=os.path.join(DD,p)
        if not os.path.exists(fp): missing.append(p);continue
        im=Image.open(fp).convert('RGB');im=im.resize((round(im.width*H/im.height),H));ims.append((lab,im))
    if len(ims)<2: return missing
    pad=36;top=196;W=sum(i.width for _,i in ims)+pad*(len(ims)+1)
    S=Image.new('RGB',(W,H+top+pad),(14,8,26));d=ImageDraw.Draw(S)
    d.text((pad,28),title,font=font(46),fill=(246,235,253))
    d.text((pad,86),'MOCKUPS: design exploration, not the app. Left to right = older to newer.',font=font(28),fill=(201,168,238))
    x=pad
    for lab,im in ims:
        S.paste(im,(x,top));col=(255,213,74) if 'FINAL' in lab else (201,168,238)
        d.rectangle([x,top-46,x+im.width,top-6],fill=(33,17,61));d.text((x+12,top-42),lab,font=font(30),fill=col);x+=im.width+pad
    S.save(os.path.join(OUT,'compare-'+name+'.png'),optimize=True);return missing
if __name__=='__main__':
    allsets=SETS+EXTRA+B
    for n,t,p in allsets:
        m=sheet(n,t,p)
        if m: print('missing',n,m)
    print('done',len(allsets))
