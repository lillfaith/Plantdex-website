#!/usr/bin/env python3
"""Which of the ten PlantDex regions does each US state overlap, and by how much?

Pure standard library; deterministic; reads only committed inputs:
  scripts/regions/inputs/region-grid-0.1-v2.bin   the proposed EPA-Level-III-to-ten-region lookup grid
                                                  (docs/regions/proposed/v2 on coord/region-boundaries-research)
  scripts/regions/inputs/us-states.geojson        low-resolution state outlines (Census-derived, public domain)
Writes scripts/regions/inputs/state-region-overlap.csv: for every state and every region that land cell
centres of that state fall in, the cell count and the share of the state's land cells. Nothing here reads a
person's location; it is a property of two maps.

THIS IS A MEASUREMENT OF TWO PROPOSALS, NOT A BOUNDARY DEFINITION. The grid is the boundaries research's
proposed mapping and the outlines are coarse, so a share near a threshold is a statement about the maps,
and the generator that consumes it treats only substantial overlaps as "this state speaks for this region".
"""
import csv
import json
import math
import os
import struct
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
INPUTS = os.path.join(HERE, 'inputs')
REGIONS = ['NF', 'NE', 'AP', 'SE', 'GC', 'MW', 'GP', 'RM', 'SW', 'PC']


def decode(buf):
    assert buf[:4] == b'PDRG'
    _ver, _, ru, lon0, lat1, cols, rows, _band = struct.unpack('<BBHiiHHH', buf[4:22])
    p = 22
    flat = []
    while len(flat) < cols * rows:
        w = struct.unpack('<H', buf[p:p + 2])[0]
        p += 2
        n = 0
        shift = 0
        while True:
            b = buf[p]
            p += 1
            n |= (b & 0x7F) << shift
            shift += 7
            if not b & 0x80:
                break
        flat.extend([w] * n)
    return flat, ru, lon0, lat1, cols, rows


def rings(geometry):
    if geometry['type'] == 'Polygon':
        return [geometry['coordinates']]
    return geometry['coordinates']  # MultiPolygon: list of polygons, each a list of rings


def inside(x, y, ring):
    c = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c


def in_polygon(x, y, poly):
    if not inside(x, y, poly[0]):
        return False
    return not any(inside(x, y, hole) for hole in poly[1:])


def main():
    flat, ru, lon0, lat1, cols, rows = decode(open(os.path.join(INPUTS, 'region-grid-0.1-v2.bin'), 'rb').read())
    states = json.load(open(os.path.join(INPUTS, 'us-states.geojson'), encoding='utf-8'))['features']
    out = []
    for feat in sorted(states, key=lambda f: f['properties']['name']):
        name = feat['properties']['name']
        if name in ('Alaska', 'Hawaii', 'Puerto Rico'):
            continue
        polys = rings(feat['geometry'])
        xs = [pt[0] for poly in polys for pt in poly[0]]
        ys = [pt[1] for poly in polys for pt in poly[0]]
        i0 = max(0, math.floor((min(xs) * 1e4 - lon0) / ru))
        i1 = min(cols - 1, math.floor((max(xs) * 1e4 - lon0) / ru))
        j0 = max(0, math.floor((lat1 - max(ys) * 1e4) / ru))
        j1 = min(rows - 1, math.floor((lat1 - min(ys) * 1e4) / ru))
        counts = {}
        total = 0
        for j in range(j0, j1 + 1):
            lat = (lat1 - j * ru - ru // 2) / 1e4
            for i in range(i0, i1 + 1):
                word = flat[j * cols + i]
                region = word & 15
                if region == 0:
                    continue
                lon = (lon0 + i * ru + ru // 2) / 1e4
                if any(in_polygon(lon, lat, poly) for poly in polys):
                    counts[region] = counts.get(region, 0) + 1
                    total += 1
        for region in sorted(counts):
            out.append((name, REGIONS[region - 1], counts[region], total, f'{counts[region] / total:.4f}'))
    with open(os.path.join(INPUTS, 'state-region-overlap.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow(['state', 'region', 'cells', 'state_cells', 'share'])
        w.writerows(out)
    print(f'{len(out)} rows, {len({r[0] for r in out})} states', file=sys.stderr)


if __name__ == '__main__':
    main()
