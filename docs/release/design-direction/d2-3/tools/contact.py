"""Contact sheets of changed screens. python3 contact.py [extra pngs...] (extra edu screens appended)"""
import sys,os,subprocess
H=os.path.dirname(os.path.abspath(__file__)); P=os.path.join(os.path.dirname(H),'png')
base=['home-1-new','home-2-first-find','home-4-mastery','home-6-collector']
for w,h,s,name,rev in ((390,844,.4,'contact-sheet-390.png','reveal-390x844.png'),(320,568,.5,'contact-sheet-320.png','reveal-320-320x568.png')):
    fs=[os.path.join(P,'%s-%dx%d.png'%(b,w,h)) for b in base]+[os.path.join(P,rev)]
    fs+=[f for f in sys.argv[1:] if ('%dx%d'%(w,h)) in f]
    subprocess.check_call(['python3',os.path.join(H,'montage.py'),os.path.join(P,name),str(s)]+fs)
