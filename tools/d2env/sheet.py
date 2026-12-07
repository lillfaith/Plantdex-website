import json, glob
from PIL import Image, ImageDraw, ImageFont
from lib import *
import objs
PC, PH, NA = 'PRODUCTION-CANDIDATE', 'PLACEHOLDER', 'STILL NEEDS AN ARTIST'
# (file, name, status, note)
A = [
 ('scenery/layer-sky.png','Sky (stars, moon, clouds)',PC,'tiles in x; dither only at band joins'),
 ('scenery/layer-hills.png','Far hills + pine silhouettes',PC,'tiles in x'),
 ('scenery/layer-treeline.png','Mid tree line',PC,'tiles in x; crowns a little uniform'),
 ('scenery/layer-meadow.png','Near meadow',PH,'tufts/flowers sparse and samey'),
 ('scenery/layer-foreground.png','Foreground grass + flowers',PH,'blade silhouettes repetitive'),
 ('garden/scene-garden-empty.png','Garden scene, empty beds',PC,'composition; art quality = parts below'),
 ('garden/scene-garden-dandelion.png','Garden scene with real sprites',PC,'sprites untouched, same pixel grid'),
 ('garden/tiles/tileset-atlas.png','Tileset: grass x6, dirt path x16, stone path x16',PH,'stone path not yet seen in a scene; tile seams unreviewed'),
 ('garden/beds/bed-oval.png','Soil bed oval',PC,''),
 ('garden/beds/bed-kidney.png','Soil bed kidney',PC,''),
 ('garden/beds/bed-long.png','Soil bed long',PC,''),
 ('garden/beds/bed-bean.png','Soil bed bean',PC,''),
 ('garden/beds/bed-round.png','Soil bed round',PC,''),
 ('garden/objects/oak.png','Oak (trunk + 3-layer canopy)',PC,'canopy lobes slightly bubbly'),
 ('garden/objects/pine.png','Pine',PC,''),
 ('garden/objects/shrub-green.png','Shrub',PC,''),
 ('garden/objects/shrub-blossom.png','Blossom shrub',PC,''),
 ('garden/objects/lavender.png','Lavender',PH,'too small/thin to read at 3x'),
 ('garden/objects/phlox-pink.png','Pink phlox',PH,'reads as dots on a bush'),
 ('garden/objects/rudbeckia.png','Rudbeckia',PH,'reads close to sunflower'),
 ('garden/objects/lamp-post.png','Lamp post',PC,''),
 ('garden/objects/lamp-light-pool.png','Lamp light pool (dither)',PH,'checker noise on path'),
 ('garden/objects/signpost.png','Signpost (no text, DOM overlays)',PC,''),
 ('garden/objects/rock-large.png','Rock large',PC,''),
 ('garden/objects/rock-small.png','Rock small',PC,''),
 ('garden/objects/stepping-stones.png','Stepping stones',PC,'flat, low contrast'),
 ('garden/objects/hedge-segment.png','Hedge segment (tiles in x)',PH,'not used in a scene yet'),
 ('garden/objects/fence-segment.png','Fence segment (tiles in x)',PC,''),
 ('garden/objects/sprout-generic.png','Generic sprout',PH,'use the real sprout sprites instead'),
 ('habitats/habitat-woodland.png','Habitat: Woodland',PH,'floor stripes, canopy flat'),
 ('habitats/habitat-meadow.png','Habitat: Meadow',PH,'best of the five; flowers repeat'),
 ('habitats/habitat-wetland.png','Habitat: Wetland',PH,'water flat, trees stamped'),
 ('habitats/habitat-wayside.png','Habitat: Wayside',PH,'road/verge crude'),
 ('habitats/habitat-garden.png','Habitat: Garden (daylight)',PH,'bed shape clumsy'),
 ('hero/hero-scene.png','Home hero scene (+real sprite)',PC,'card is a DOM layer; see hero-composite-3x'),
 ('hero/card-shelf-prop.png','Card platform / shelf',PC,''),
 ('hero/hero-foreground-overlay.png','Hero foreground overlay',PH,''),
 ('reveal/reveal-backdrop.png','Reveal backdrop',PH,'dither dense; reads busy'),
 ('reveal/ground-mound.png','Reveal ground mound',PH,'reads as a disc'),
 ('reveal/storyboard/storyboard-strip.png','Reveal storyboard, 5 frames',PC,'sparkles/confetti/rays; motion = frame swap'),
]
def sheet():
    f = ImageFont.load_default(); cols = 3; cw = 420; items = []
    for fn, nm, st, nt in A:
        im = Image.open(os.path.join(OUT, fn)).convert('RGBA'); items.append((im, fn, nm, st, nt))
    y = 8; rows = [items[i:i+cols] for i in range(0, len(items), cols)]
    H = 8; ims = []
    for row in rows:
        rh = 0
        for im, *_ in row:
            s = min(2, (cw-8)//im.width) or 1; s = max(1, s) ; h = im.height*s; rh = max(rh, h)
        H += rh + 44
    out = Image.new('RGBA', (cols*cw+8, H), (26, 16, 48, 255)); d = ImageDraw.Draw(out); y = 8
    colr = {PC: (204,225,100), PH: (222,166,81), NA: (217,112,154)}
    for row in rows:
        rh = 0
        for k, (im, fn, nm, st, nt) in enumerate(row):
            s = max(1, min(2, (cw-8)//im.width)); big = im.resize((im.width*s, im.height*s), Image.NEAREST)
            x = 8+k*cw; bg = Image.new('RGBA', big.size, (61,39,96,255)); bg.alpha_composite(big); out.paste(bg, (x, y+34))
            d.text((x, y), nm, fill=(255,247,224), font=f); d.text((x, y+11), f'{im.width}x{im.height} art px  |  {fn.split("/")[-1]}', fill=(201,179,224), font=f)
            d.text((x, y+22), st + ('  - '+nt if nt else ''), fill=colr[st], font=f)
            rh = max(rh, big.height)
        y += rh + 44
    out.save(os.path.join(OUT, 'environment-asset-sheet.png'))

def proof():
    """real sprites vs. new scenery at the same 3x: the honesty check"""
    c = C(250, 70); c.rect(0, 0, 250, 70, 'leaf3')
    for x in range(0, 250, 16):
        c.paste(objs.grass((x//16)%4), x, 40); c.paste(objs.grass((x//16+2)%4), x, 56)
    x = 2
    for st in ('sprout', 'growing', ''):
        sp = sprite('taraxacum-officinale', st); b = sp.bbox(); c.paste(sp, x-b[0], 62-b[3]); x += b[2]-b[0]+4
    sp = sprite('plantago-major', 'growing'); b = sp.bbox(); c.paste(sp, x-b[0], 62-b[3]); x += b[2]-b[0]+4
    for o in (objs.oak(), objs.shrub(True), objs.lavender(), objs.rock(18,12,3)):
        c.paste(o, x, 64-o.h); x += o.w+2
    save(c, 'proof/side-by-side-real-sprites.png', (1, 3))
if __name__ == '__main__': proof(); sheet()
json_status = None
