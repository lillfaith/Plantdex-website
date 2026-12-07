import sys,glob,os
from PIL import Image
files=sys.argv[2:]; out=sys.argv[1]; w=300
ims=[Image.open(f).convert('RGB') for f in files]
ims=[i.resize((w,int(i.height*w/i.width)),Image.LANCZOS) for i in ims]
H=max(i.height for i in ims); sh=Image.new('RGB',(len(ims)*(w+10),H),(60,60,60))
for k,i in enumerate(ims): sh.paste(i,(k*(w+10),0))
sh.save(out)
