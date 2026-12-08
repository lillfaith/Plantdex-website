#!/usr/bin/env python3
"""Per-card asset inventory for expansion cards #57-141. READ-ONLY: lists, copies nothing, generates nothing.

Reads the draft branch's file tree with `git ls-tree` (no checkout) and the approval column of
docs/expansion/content-prep/inventory-85.csv, then writes docs/expansion/content-prep/assets-inventory-85.csv.

Status vocabulary: READY | EXISTS-NEEDS APPROVAL | EXISTS-NEEDS PROCESSING | MISSING | CONFLICT.
  Source assets: READY means present AND an approval is recorded in the draft branch history (not re-verified here).
  Derived assets (webp, chips, sprite crop): EXISTS-NEEDS PROCESSING when the source they come from exists, else MISSING.
Usage: python3 scripts/content-prep/build_asset_inventory.py [--commit 26e9deaf] [--repo /path]
"""
import argparse, csv, os, re, subprocess, collections
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = HERE.rsplit('/scripts/', 1)[0]
ap = argparse.ArgumentParser(); ap.add_argument('--commit', default='26e9deaf'); ap.add_argument('--repo', default='/home/user/Plantdex-website')
a = ap.parse_args()
CP = f'{REPO}/docs/expansion/content-prep'
tree = set(subprocess.check_output(['git', '-C', a.repo, 'ls-tree', '-r', '--name-only', a.commit, '--', 'expansion'], text=True).split('\n')) - {''}
inv = {int(r['card']): r for r in csv.DictReader(open(f'{CP}/inventory-85.csv'))}
SPRITE_CONFLICT = {57, 58, 59, 60, 61}  # sprite-brief.json reads "BRIEF ONLY" although sprites exist (schema-map conflict 6)
COLS = ['card', 'id', 'common_name', 'front_png', 'back_png', 'print_pdf', 'main_cutout', 'pixel_icon', 'tall_preview', 'card_base',
        'web_800_front', 'web_800_back', 'thumb_400_collection', 'chip_112', 'garden_sprite_crop',
        'sprite_sheet_idle', 'sprite_sprout', 'sprite_growing', 'sprite_flowering_still', 'sprites_json_entry', 'sprite_authored_module',
        'asset_status', 'blockers', 'existing_script_can_produce']
def src(exists, approved, conflict=False):
    if conflict: return 'CONFLICT'
    if not exists: return 'MISSING'
    return 'READY' if approved else 'EXISTS-NEEDS APPROVAL'
rows = []; stat = collections.Counter(); col_stat = collections.defaultdict(collections.Counter)
for n in range(57, 142):
    i = inv[n]; hid = i['id']; d = f'{n:03d}_{hid}'
    has = lambda *p: any(x in tree for x in p)
    anyunder = lambda pre, suf='': any(t.startswith(pre) and t.endswith(suf) for t in tree)
    appr_card = i['art_status'].startswith('APPROVED')
    front = has(f'expansion/cards/{d}/front.png', f'expansion/cards/{d}/approved_final/front_final.png')
    back = has(f'expansion/cards/{d}/back.png', f'expansion/cards/{d}/approved_final/back_final.png')
    pdf = anyunder(f'expansion/cards/{d}/', '.pdf')
    main = has(f'expansion/assets/{hid}/main.png') or any(re.match(rf'expansion/cards/{d}/approved_final/main_.*\.png$', t) for t in tree)
    pix = has(f'expansion/assets/{hid}/pixel.png', f'expansion/cards/{d}/approved_final/pixel_icon_native_24x24.png')
    tall = has(f'expansion/assets/{hid}/tall.png')
    base = anyunder(f'expansion/card-bases/{d}')
    sheet = has(f'expansion/sprites/_build/{hid}-sheet.png'); spr = has(f'expansion/sprites/_build/{hid}-sprout.png'); gro = has(f'expansion/sprites/_build/{hid}-growing.png')
    fl = has(f'expansion/sprites/_build/still/{hid}.png'); mod = has(f'expansion/sprites/src/{hid.replace("-", "_")}.py')
    sc = n in SPRITE_CONFLICT
    r = {'card': n, 'id': hid, 'common_name': i['common_name'],
         'front_png': src(front, appr_card), 'back_png': src(back, appr_card),
         'print_pdf': 'READY' if pdf and appr_card else ('EXISTS-NEEDS APPROVAL' if pdf else 'MISSING'),
         'main_cutout': src(main, i['main_cutout'] == 'APPROVED'), 'pixel_icon': src(pix, i['pixel_icon'] == 'APPROVED'),
         'tall_preview': src(tall, i['tall_preview'] == 'APPROVED'), 'card_base': src(base, True)}
    proc = lambda ok: 'EXISTS-NEEDS PROCESSING' if ok else 'MISSING'
    r['web_800_front'] = proc(pdf); r['web_800_back'] = proc(pdf); r['thumb_400_collection'] = proc(pdf)
    r['garden_sprite_crop'] = proc(pdf); r['chip_112'] = proc(pdf)  # chip derives from the 800 front, so it follows it
    r['sprite_sheet_idle'] = src(sheet, False, sc); r['sprite_sprout'] = src(spr, False, sc); r['sprite_growing'] = src(gro, False, sc)
    r['sprite_flowering_still'] = src(fl, False, sc); r['sprites_json_entry'] = 'MISSING'; r['sprite_authored_module'] = src(mod, False, sc)
    bl = []
    for k in ('main_cutout', 'tall_preview', 'card_base', 'sprite_sheet_idle'):
        if r[k] == 'MISSING': bl.append(f'{k} missing')
    if sc: bl.append('sprite approval text conflict (BRIEF ONLY vs sprites present)')
    if r['sprite_authored_module'] == 'MISSING': bl.append('no authored sprite module: 3 garden stages not producible by existing scripts')
    if appr_card is False: bl.append('front/back art approval not recorded')
    r['blockers'] = '; '.join(bl)
    r['existing_script_can_produce'] = 'web_800_front,web_800_back,thumb_400,sprite_crop (build_deck.py once a DECK row exists); chip_112 (build_chips.py)' if pdf else 'none'
    worst = 'READY'
    order = ['READY', 'EXISTS-NEEDS PROCESSING', 'EXISTS-NEEDS APPROVAL', 'MISSING', 'CONFLICT']
    present = [r[c] for c in COLS[3:21] if c != 'sprites_json_entry']
    r['asset_status'] = 'CONFLICT' if 'CONFLICT' in present else 'INCOMPLETE (MISSING items)' if 'MISSING' in present else 'NEEDS APPROVAL' if 'EXISTS-NEEDS APPROVAL' in present else 'NEEDS PROCESSING'
    stat[r['asset_status']] += 1
    for c in COLS[3:21]: col_stat[c][r[c]] += 1
    rows.append(r)
with open(f'{CP}/assets-inventory-85.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, COLS); w.writeheader(); w.writerows(rows)
print(f'{len(rows)} cards from {a.commit}'); print(dict(stat))
for c, v in col_stat.items(): print(f'{c:24s}', dict(v))
