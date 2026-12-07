# Sprite-free base: E's scene-garden-empty with each kit bed re-laid over its slot (clears E's sample sprouts).
from PIL import Image
import json,random
E='../environment/garden/'
sc=Image.open(E+'scene-garden-scurve-empty.png').convert('RGBA')
kit=json.load(open(E+'template-scurve.json'))['sprite_slots']
random.seed(2)
for s in kit:
    bx,by=s['bed_xy'];w,h=s['size']
    bed=Image.open(E+'beds/bed-%s.png'%s['shape']).convert('RGBA'); 
    # clear the old bed area with grass then lay bed
    sc.alpha_composite(bed,(bx,by))
sc.save('../assets/e-garden-scurve-base.png');print('ok')
