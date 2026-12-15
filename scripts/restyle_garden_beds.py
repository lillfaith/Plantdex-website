#!/usr/bin/env python3
"""Repaint the UNTILLED planting beds in the Garden scene art as dark tilled soil instead of tan planks.

The shipped art draws an empty bed as a flat oval of alternating tan and brown planks, which reads as a wooden pancake. This script repaints exactly those pixels (the plank colours, inside
each bed's rectangle from `src/lib/garden22.json`) with the soil look the CSS soil patches already use, plus a 1px dark rim. Beds the variant already draws tilled are left alone, and nothing outside
a bed's rectangle changes. Deterministic and idempotent: running it twice changes nothing the second time.

    python3 scripts/restyle_garden_beds.py
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SLOTS = json.load(open(ROOT / 'src/lib/garden22.json'))['slots']['empty']
DRAWN = {'empty': set(), 'sprout': {0}, 'learned': {0, 1, 3}}  # mirrors DRAWN in src/lib/garden-scene.ts
PLANK = {(0xb8, 0x84, 0x54), (0x8a, 0x5a, 0x3c), (0xd8, 0xb0, 0x78)}
SOIL, HATCH, RIM = (0x4a, 0x2f, 0x35), (0x3b, 0x24, 0x38), (0x2c, 0x1a, 0x24)

for suffix in ('', '-sky'):
    for variant, drawn in DRAWN.items():
        path = ROOT / f'public/env/garden22-{variant}{suffix}.png'
        im = Image.open(path).convert('RGBA')
        px = im.load()
        for bed in SLOTS:
            if bed['id'] in drawn:
                continue
            x0, y0 = bed['bed_xy']
            w, h = bed['size']
            cells = {(x, y) for x in range(x0 - 1, x0 + w + 1) for y in range(y0 - 1, y0 + h + 1)
                     if 0 <= x < im.width and 0 <= y < im.height and px[x, y][:3] in PLANK | {SOIL, HATCH}}
            for (x, y) in cells:
                a = px[x, y][3]
                px[x, y] = ((HATCH if (x + y) % 4 == 0 else SOIL) + (a,))
            for (x, y) in cells:
                if any((x + dx, y + dy) not in cells for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    px[x, y] = RIM + (px[x, y][3],)
        im.save(path)
        print('restyled', path.name)
