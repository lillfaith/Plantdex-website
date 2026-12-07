import json
from lib import *
import objs, scenery, flora as F
from garden import SW, SH, GY
from PIL import Image, ImageDraw, ImageFont

def scurve(plants, markers=False):
    c = C(SW, SH)
    c.paste(scenery.sky(), 0, 0); c.paste(scenery.hills(), 0, 14); c.paste(scenery.treeline(), 0, 26)
    r = rnd(43)
    for ty in range(9):
        for tx in range(9): c.paste(objs.grass(r.choice([0,0,1,1,2,3,3,5,4])), tx*16, GY+ty*16)
    for x in range(SW): c.set(x, GY-1, 'leaf5'); c.set(x, GY, 'leaf4' if x % 3 else 'leaf3')
    cells = {(4,0),(4,1),(4,2),(4,3),(3,3),(3,4),(3,5),(3,6),(4,6),(4,7),(4,8)}
    for (col, row) in cells:
        bits = sum(b for (dc, dr, b) in ((0,-1,1),(1,0,2),(0,1,4),(-1,0,8)) if (col+dc, row+dr) in cells)
        if row == 0: bits |= 1
        if row == 8: bits |= 4
        c.paste(objs.path_tile(bits, 'dirt', (col+row) % 4), col*16, GY+row*16)
    items = []
    def put(o, x, yb, ax=None): items.append((yb, o, x-(o.w//2 if ax is None else ax), yb-o.h+2))
    f = objs.fence_seg()
    for tx in range(0, 130, 16):
        if 56 <= tx <= 72: continue
        items.append((GY+6, f.crop(0,0,16,22), tx, GY+6-20))
    post = f.crop(0, 0, 3, 22); items.append((GY+6, post, 60, GY+6-20)); items.append((GY+6, post, 77, GY+6-20))
    put(objs.oak(), 14, GY+22); put(objs.pine(), 118, GY+20); put(objs.shrub(True), 46, GY+15); put(objs.shrub(False, 18), 98, GY+14)
    specs = [('oval',(40,22,'oval',5),(4,GY+34)),('kidney',(36,22,'kidney',3),(84,GY+28)),
             ('round',(30,22,'round',9),(2,GY+70)),('bean',(46,22,'bean',12),(76,GY+62)),
             ('oval',(40,22,'oval',7),(6,GY+108)),('oval',(36,22,'oval',14),(84,GY+98))]
    slots = []
    for i, (n, a, (bx, by)) in enumerate(specs):
        b = objs.bed(*a); items.append((by+b.h-6, b, bx, by))
        slots.append({'id': i, 'shape': n, 'foot': [bx+b.surface[0], by+b.surface[1]+4], 'bed_xy': [bx, by], 'size': [b.w, b.h]})
    st = objs.flagstones()
    items += [(GY+66, st, 34, GY+66)]
    put(objs.sign(), 56, GY+34); put(objs.lamp(), 84, GY+60); items.append((GY+55, objs.lamp_pool(), 60, GY+45))
    put(objs.rock(18,12,3), 100, GY+134); put(objs.rock(9,6,8,False), 58, GY+82); put(objs.rock(9,6,4,False), 40, GY+100)
    for o, x, y in ((F.lavender_l(1, 24), 70, GY+134), (F.foxglove(2, 28), 52, GY+132), (F.phlox_l(), 24, GY+133), (F.rudbeckia_l(3), 122, GY+68),
                    (F.aster(4), 8, GY+66), (F.coneflower_l(5, h=22), 118, GY+134), (F.clover_l(6), 60, GY+128), (F.grass_l(7, 14), 100, GY+100)): put(o, x, y)
    for i, (herb, stage) in plants.items():
        sp = sprite(herb, stage); bb = sp.bbox(); fx, fy = slots[i]['foot']
        g = C(30, 8); shadow(g, 15, 4, 11 if stage != 'sprout' else 7, 2.5)
        k = slots[i]['bed_xy'][1]+slots[i]['size'][1]; items.append((k+1, g, fx-15+2, fy-4)); items.append((k+2, sp, fx-(bb[0]+bb[2])//2, fy-bb[3]))
    items.sort(key=lambda t: t[0])
    for _, o, x, y in items: c.paste(o, x, y)
    return c, slots

def scale_reference():
    """real dandelion (all 3 stages) on each bed shape at 3x with a 16-art-px grid ruler"""
    W3 = 130*3; im = Image.new('RGBA', (W3, 3*86), (61,39,96,255)); d = ImageDraw.Draw(im); fnt = ImageFont.load_default()
    c = C(130, 86); c.rect(0, 0, 130, 86, 'leaf3')
    for x in range(0, 130, 16): c.paste(objs.grass((x//16)%4), x, 60); c.paste(objs.grass((x//16+1)%4), x, 44)
    x0 = 2
    for nm, a, st in (('oval',(40,22,'oval',5),''),('bean',(46,22,'bean',12),'growing'),('round',(30,22,'round',9),'sprout')):
        b = objs.bed(*a); c.paste(b, x0, 30)
        sp = sprite('taraxacum-officinale', st); bb = sp.bbox(); fx, fy = x0+b.surface[0], 30+b.surface[1]+4
        g = C(30, 8); shadow(g, 15, 4, 11 if st != 'sprout' else 7, 2.5); c.paste(g, fx-13, fy-4); c.paste(sp, fx-(bb[0]+bb[2])//2, fy-bb[3])
        x0 += b.w+2
    big = c.img().resize((W3, 86*3), Image.NEAREST); im.alpha_composite(big, (0, 0)); d = ImageDraw.Draw(im)
    for x in range(0, 130, 16): d.line([(x*3, 0), (x*3, 6)], fill=(255,247,224,255)); d.text((x*3+2, 6), f'{x}', fill=(255,247,224,255), font=fnt)
    d.text((4, 86*3-24), 'REAL sprite stills, lossless /5 then x3. Bed art: 40-46 art px wide for a 31-px-wide Dandelion. 1 art px = 3 CSS px. Ticks = 16 art px (one tile).', fill=(255,247,224,255), font=fnt)
    im.convert('RGBA').save(os.path.join(OUT, 'garden/sprite-scale-reference.png'))

def build():
    ce, slots = scurve({0:('taraxacum-officinale','sprout'), 3:('plantago-major','sprout')}); save(ce, 'garden/scene-garden-scurve-empty.png')
    cd, _ = scurve({0:('taraxacum-officinale',''), 1:('plantago-major','growing'), 3:('achillea-millefolium','sprout'), 4:('oxalis-stricta','sprout'), 5:('taraxacum-officinale','sprout')}); save(cd, 'garden/scene-garden-scurve-dandelion.png')
    scale_reference()
    json.dump({'template':'s-curve cottage','size':[SW,SH],'ground_top':GY,'path_cells(col,row,16px)':[[4,0],[4,1],[4,2],[4,3],[3,3],[3,4],[3,5],[3,6],[4,6],[4,7],[4,8]],'sprite_slots':slots,'note':'foot = sprite bbox-bottom/centre anchor in art px'}, open(os.path.join(OUT, 'garden/template-scurve.json'), 'w'), indent=1)
if __name__ == '__main__': build()
