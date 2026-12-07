import hashlib,os,sys,re
root=sys.argv[1]
bid=sorted(os.listdir(root+'/_next/static'))
bid=[b for b in bid if b not in('chunks','media','css')][0]
h={}
for d,_,fs in os.walk(root):
  for f in fs:
    p=os.path.join(d,f);b=open(p,'rb').read().replace(bid.encode(),b'BUILDID')
    h[os.path.relpath(p,root).replace(bid,'BUILDID')]=hashlib.sha256(b).hexdigest()
print(bid,len(h));
import json;json.dump(h,open(sys.argv[2],'w'))
