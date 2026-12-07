import sys
from PIL import Image
out,s=sys.argv[1],float(sys.argv[2]); ims=[Image.open(f) for f in sys.argv[3:]]
ims=[i.resize((int(i.width*s),int(i.height*s)),Image.LANCZOS) for i in ims]
W=sum(i.width for i in ims)+10*(len(ims)+1); H=max(i.height for i in ims)+20
m=Image.new('RGB',(W,H),'#0b0618'); x=10
for i in ims: m.paste(i,(x,10)); x+=i.width+10
m.save(out)
