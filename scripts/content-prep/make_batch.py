#!/usr/bin/env python3
"""Batches 02+: draft-vs-art verification.  Usage:
  make_batch.py montage START SRC OUT   -> writes OUT/fronts.png, OUT/backsA.png, OUT/backsB.png, prints draft values
  make_batch.py build N START SRC [OVERRIDES.json] -> writes records/batch-NN.json
Method (differs from batch-01, which was transcribed blind): the draft values are shown beside the art and every field is
confirmed or overridden by eye. OVERRIDES = {"<card>": {"conflicts": [...], "missing": [...], "set": {"back.compounds": [...], ...},
"warningOnArt": "text or null"}}; anything in `conflicts` or `missing` makes the card UNFINISHED. Nothing is guessed."""
import json, sys, glob, os, hashlib, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
mode = sys.argv[1]
def cards(start, src):
    out = []
    for n in range(start, start + 5):
        if n > 141: break
        d = glob.glob(f'{src}/expansion/cards/{n:03d}_*')[0]
        out.append((n, d, json.load(open(d + '/profile-draft.json'))['herb']))
    return out
if mode == 'montage':
    from PIL import Image
    start, src, out = int(sys.argv[2]), sys.argv[3], sys.argv[4]; cs = cards(start, src)
    f = Image.new('RGB', (560, 5 * 312))
    for i, (n, d, h) in enumerate(cs):
        im = Image.open(d + '/front.png').convert('RGB')
        blk = Image.new('RGB', (800, 445)); blk.paste(im.crop((0, 55, 800, 135)), (0, 0)); blk.paste(im.crop((0, 690, 800, 1000)), (0, 80)); blk.paste(im.crop((0, 1005, 800, 1060)), (0, 390))
        f.paste(blk.resize((560, 312)), (0, i * 312))
    f.crop((0, 0, 560, 312 * len(cs))).save(f'{out}/fronts.png')
    for tag, sub in (('A', cs[:3]), ('B', cs[3:])):
        if not sub: continue
        c = Image.new('RGB', (525 * len(sub), 788))
        for j, (n, d, h) in enumerate(sub):
            c.paste(Image.open(d + '/back.png').convert('RGB').crop((50, 100, 750, 1150)).resize((525, 788)), (j * 525, 0))
        c.save(f'{out}/backs{tag}.png')
    import numpy as np
    def count(im, rows, pred, gap=25):
        a = np.asarray(im)[rows[0]:rows[1], 40:560].astype(int); m = pred(a); cols = np.where(m.sum(axis=0) > 2)[0]
        if not len(cols): return 0
        return 1 + int((np.diff(cols) > gap).sum())
    for n, d, h in cs:
        im = Image.open(d + '/front.png').convert('RGB')
        w = count(im, (760, 840), lambda a: (a[..., 2] > 170) & (a[..., 0] < 130) & (a[..., 1] > 130))
        s_ = count(im, (850, 915), lambda a: (a[..., 0] > 240) & (a[..., 1] > 200) & (a[..., 2] < 110), 6)
        t = count(im, (925, 1000), lambda a: (a[..., 0] > 200) & (a[..., 1] < 60) & (a[..., 2] < 60))
        ok = (w, s_, t) == (h['stats']['water'], h['stats']['sun'], h['stats']['temperature'])
        print(f"#{n} PIPCOUNT art w/s/t={w}/{s_}/{t} draft={h['stats']['water']}/{h['stats']['sun']}/{h['stats']['temperature']} {'OK' if ok else 'MISMATCH'}")
    for n, d, h in cs:
        b = h['back']; print(f"#{n} {h['commonName']} | {h['scientificName']} | {h['rarity']} {h['season']} uses={h['uses']} stats={h['stats']['water']}/{h['stats']['sun']}/{h['stats']['temperature']}")
        for k in ('healingTraits', 'compounds', 'taste', 'aromatic', 'preparations', 'usableParts'): print('   ', k, b[k])
    sys.exit()
N, start, src = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
ov = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else {}
DECK = json.load(open(f'{REPO}/src/data/herbs.json'))['herbs']
BR = 'origin/claude/plantdex-v0-3-supabase-verify-iic8pz'
XP = {'Common': 100, 'Uncommon': 175, 'Rare': 300, 'Epic': 500}
SL = {'spring': 'Spring', 'summer': 'Summer', 'autumn': 'Autumn', 'winter': 'Winter'}
rng = lambda k: random.Random(int(hashlib.sha1(k.encode()).hexdigest()[:8], 16))
def q(qid, prompt, where, ans, pool, key):
    r = rng(key + qid); d = [x for x in dict.fromkeys(pool) if x != ans]; r.shuffle(d); o = [ans] + d[:3]; r.shuffle(o)
    return dict(id=qid, prompt=prompt, options=o, answerIndex=o.index(ans), where=where)
out = []
for n, d, h in cards(start, src):
    o = ov.get(str(n), {}); rec = json.loads(json.dumps({k: h[k] for k in ('id', 'cardNumber', 'commonName', 'scientificName', 'rarity', 'xp', 'season', 'uses', 'stats', 'back')}))
    for path, v in o.get('set', {}).items():
        t = rec
        for p in path.split('.')[:-1]: t = t[p]
        t[path.split('.')[-1]] = v
    rec['xp'] = XP[rec['rarity']]
    rec['sources'] = [dict(sourceId='plantdex-expansion-draft', detail=f'Card #{n}, front and back (assembled art, draft branch)')]
    b, name, slug = rec['back'], rec['commonName'], rec['id']; r = rng(slug)
    pool = lambda k: [x for e in DECK for x in e['back'][k] if x not in b[k]]
    L = [q('season', f'Which season does the card give as the best time to find {name}?', 'the season icon on the card front', SL[rec['season']], [v for k, v in SL.items() if k != rec['season']], slug),
         q('rarity', f'How often does the deck say you are likely to come across {name}?', 'the encounter rate on the card front', rec['rarity'], [x for x in XP if x != rec['rarity']], slug),
         q('usable-part', f"Which of these does {name}'s card list under Usable Parts?", 'Usable Parts, on the card back', r.choice(b['usableParts']), pool('usableParts'), slug),
         q('compound', f"Which signature compound does {name}'s card list?", 'Signature Compounds, on the card back', r.choice(b['compounds']), pool('compounds'), slug)]
    conf, miss = o.get('conflicts', []), o.get('missing', [])
    ok = not conf and not miss
    folder = f"expansion/cards/{n:03d}_{slug}"
    out.append(dict(record=rec,
        printed=dict(scientificName=rec['scientificName'].split()[0] + ' ' + rec['scientificName'].split()[1].title(), encounterRate=rec['rarity'], pips=rec['stats'], warningPrintedOnArt=o.get('warningOnArt'), method='draft values compared with art by eye; overrides applied' if o.get('set') else 'draft values compared with art by eye; all fields matched', conflicts=conf, missing=miss + ['identification features', 'look-alikes', 'habitat', 'citations']),
        assets=dict(sourceBranch=BR, sourceCommit='26e9deaf', front=f'{folder}/front.png', back=f'{folder}/back.png', pdf=glob.glob(f'{d}/*.pdf')[0].split('/expansion/')[1] and 'expansion/' + glob.glob(f'{d}/*.pdf')[0].split('/expansion/')[1], copiedIntoRepo=False),
        learning=dict(note='Preview; answers from printed fields only; no identification, edibility or safety questions.', questions=L),
        contentPrepStatus='COMPLETE' if ok else 'UNFINISHED',
        contentPrepReasons='printed fields verified against art; assets mapped; learning prepared' if ok else 'see printed.conflicts / printed.missing',
        releaseStatus='BLOCKED', releaseBlockers=['final botanical/safety review pending (editorial caution is not printed on the card)', 'no look-alike, identification, habitat or confirmed citations', 'owner approval to publish']))
json.dump(dict(stage='STAGING - not src/data, not herbs.json, not build_deck.py DECK; nothing activated', batch=N, cards=out), open(f'{REPO}/docs/expansion/content-prep/records/batch-{N:02d}.json', 'w'), indent=1, ensure_ascii=False)
print('wrote', len(out))
