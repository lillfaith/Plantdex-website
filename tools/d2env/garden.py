import json
from lib import *
import objs, scenery
SW, SH = 130, 206
GY = 72   # ground top; tile rows start here

def export_kit():
    meta = {}
    for v in range(6): save(objs.grass(v), f'garden/tiles/grass-{v}.png'); 
    for kind in ('dirt', 'stone'):
        for b in range(16): save(objs.path_tile(b, kind, b % 4), f'garden/tiles/path-{kind}-{b:02d}.png', (1,))
    # atlas: grass row, then both path sets (autotile index = N1 E2 S4 W8)
    at = C(16*16, 16*3)
    for v in range(6): at.paste(objs.grass(v), v*16, 0)
    for k, kind in enumerate(('dirt', 'stone')):
        for b in range(16): at.paste(objs.path_tile(b, kind, b % 4), b*16, 16+k*16)
    save(at, 'garden/tiles/tileset-atlas.png'); meta['tileset-atlas'] = {'tile': 16, 'rows': ['grass 0-5', 'path-dirt autotile (N1 E2 S4 W8)', 'path-stone autotile']}
    big = objs.bed(64, 40, 'rrect', 2)
    sl = {}
    xs = {'l': 0, 'c': 24, 'r': big.w-16}; ys = {'t': 0, 'm': 14, 'b': big.h-16}
    for a, ya in (('t','t'),('m','m'),('b','b')):
        for bb, xb in (('l','l'),('c','c'),('r','r')):
            save(big.crop(xs[xb], ys[ya], 16, 16), f'garden/tiles/bed-slice-{a}{bb}.png', (1,))
    for name, args in {'oval':(44,24,'oval',5),'kidney':(46,24,'kidney',3),'long':(62,22,'long',8),'round':(32,24,'round',9),'bean':(48,24,'bean',12)}.items():
        b = objs.bed(*args); save(b, f'garden/beds/bed-{name}.png'); meta[f'bed-{name}'] = {'surface_center': b.surface, 'size': (b.w, b.h)}
    o = {'oak':objs.oak(),'pine':objs.pine(),'shrub-green':objs.shrub(False),'shrub-blossom':objs.shrub(True),'lavender':objs.lavender(),
         'phlox-pink':objs.phlox(),'rudbeckia':objs.daisy(),'lamp-post':objs.lamp(),'lamp-light-pool':objs.lamp_pool(),'signpost':objs.sign(),
         'rock-large':objs.rock(18,12,3),'rock-small':objs.rock(9,6,8,False),'stepping-stones':objs.flagstones(),'hedge-segment':objs.hedge(),'fence-segment':objs.fence_seg(),'sprout-generic':objs.sprout_placeholder()}
    for k, v in o.items(): save(v, f'garden/objects/{k}.png'); meta[k] = {'size': (v.w, v.h)}
    return o, meta

def gscene(plants):
    """plants: {slot_index: (herb, stage)} ; returns scene canvas"""
    c = C(SW, SH)
    L = {'sky': scenery.sky(), 'hills': scenery.hills(), 'treeline': scenery.treeline()}
    for k, y in (('sky', 0), ('hills', 14), ('treeline', 26)):
        c.paste(L[k], 0, y)
    # ground fill: grass tiles, natural random variant
    r = rnd(42)
    for ty in range(0, 9):
        for tx in range(0, 9):
            v = r.choice([0,0,1,1,2,3,3,5,4]) 
            c.paste(objs.grass(v), tx*16, GY+ty*16)
    # tuck treeline base under ground: ground top edge softened with leaf4 hedge shadow row
    for x in range(SW): c.set(x, GY-1, 'leaf5'); c.set(x, GY, 'leaf4' if x % 3 else 'leaf3')
    # path: straight with a gentle kink; tiles autotiled
    def pt(col, row, bits, kind='dirt'): c.paste(objs.path_tile(bits, kind, (col+row) % 4), col*16, GY+row*16)
    for row in range(0, 9): pt(4, row, 1 | 4)
    pt(4, 0, 4 | 1)   # gate entry joins fence gap
    pt(4, 8, 1 | 4)
    items = []   # (baseY, fn)
    def put(o, x, y_base, anchor_x=None, tag=''):
        ax = o.w//2 if anchor_x is None else anchor_x
        items.append((y_base, o, x-ax, y_base-o.h+2))
    # fence row behind, with gate gap x 64..80
    f = objs.fence_seg()
    for tx in range(0, 130, 16):
        if 56 <= tx <= 72: continue
        seg = f.crop(0, 0, 16, 22); items.append((GY+6, seg, tx, GY+6-20))
    # fence end posts at gate
    post = f.crop(0, 0, 3, 22); items.append((GY+6, post, 60, GY+6-20)); items.append((GY+6, post, 77, GY+6-20))
    # big trees behind beds
    put(objs.oak(), 14, GY+22); put(objs.pine(), 116, GY+22)
    put(objs.shrub(True), 44, GY+14); put(objs.shrub(False, 18), 95, GY+14)
    # beds: natural, staggered, mixed shapes; foot (sprite) target is surface centre
    specs = [('oval',(40,22,'oval',5),(4,GY+34)),('kidney',(40,22,'kidney',3),(82,GY+30)),
             ('long',(42,20,'long',8),(1,GY+68)),('bean',(40,22,'bean',12),(83,GY+66)),
             ('round',(34,22,'round',9),(8,GY+102)),('oval',(40,22,'oval',7),(82,GY+100))]
    slots = []
    for i, (n, a, (bx, by)) in enumerate(specs):
        b = objs.bed(*a); items.append((by+b.h-6, b, bx, by))
        slots.append({'id': i, 'shape': n, 'foot': (bx+b.surface[0], by+b.surface[1]+4), 'bed_xy': (bx, by), 'size': (b.w, b.h)})
    # stepping stones from path to beds
    st = objs.flagstones()
    items.append((GY+58, st.crop(0,0,36,18), 40, GY+48))
    items.append((GY+90, st, 46, GY+90))
    items.append((GY+60, st, 82, GY+54))
    # furniture
    put(objs.sign(), 56, GY+22+12); put(objs.lamp(), 88, GY+72); items.append((GY+66, objs.lamp_pool(), 88-24, GY+72-14))
    put(objs.rock(18,12,3), 120, GY+138); put(objs.rock(9,6,8,False), 60, GY+122); put(objs.rock(9,6,4,False), 6, GY+66)
    put(objs.lavender(), 52, GY+74); put(objs.lavender(), 59, GY+76)
    put(objs.phlox(), 62, GY+136); put(objs.daisy(), 70, GY+128); put(objs.daisy(), 60, GY+100)
    put(objs.phlox(), 112, GY+66-24)
    # sprites in slots
    for i, (herb, stage) in plants.items():
        sp = sprite(herb, stage); bb = sp.bbox(); fx, fy = slots[i]['foot']
        g = C(30, 8); shadow(g, 15, 4, 11 if stage != 'sprout' else 7, 2.5)
        k = slots[i]['bed_xy'][1]+slots[i]['size'][1]; items.append((k+1, g, fx-15+2, fy-4)); items.append((k+2, sp, fx-(bb[0]+bb[2])//2, fy-bb[3]))
    items.sort(key=lambda t: t[0])
    for _, o, x, y in items: c.paste(o, x, y)
    # lamp light is an overlay: keep above ground items by repasting after sort handled via order (drawn at its base y)
    return c, slots

def build():
    o, meta = export_kit()
    ce, slots = gscene({0: ('taraxacum-officinale','sprout'), 3: ('plantago-major','sprout')})
    save(ce, 'garden/scene-garden-empty.png')
    cd, _ = gscene({0: ('taraxacum-officinale',''), 1: ('plantago-major','growing'), 3: ('achillea-millefolium','sprout'), 4: ('oxalis-stricta','sprout'), 5:('taraxacum-officinale','sprout')})
    save(cd, 'garden/scene-garden-dandelion.png')
    meta['garden-scene'] = {'size': (SW, SH), 'sprite_slots': slots, 'ground_top': GY}
    json.dump(meta, open(os.path.join(OUT, 'garden/garden-kit.json'), 'w'), indent=1, default=list)
if __name__ == '__main__': build()
