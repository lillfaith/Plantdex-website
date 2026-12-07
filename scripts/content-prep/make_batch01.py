#!/usr/bin/env python3
"""Writes docs/expansion/content-prep/records/batch-01.json (STAGING, not src/data).
The TRANSCRIPTION table below was read by eye from each card's assembled front.png/back.png
(draft branch @ 26e9deaf), NOT copied from profile-draft.json; validate.py diffs the two.
Learning previews mirror src/lib/knowledge-check.ts (same prompts and 'where' strings, distractors
from the printed deck only); the runtime builder regenerates its own, so these are a preview."""
import json, hashlib, random, sys
REPO = sys.argv[1] if len(sys.argv) > 1 else '.'
DECK = json.load(open(f'{REPO}/src/data/herbs.json'))['herbs']
BR = 'origin/claude/plantdex-v0-3-supabase-verify-iic8pz'
T = {
 57: dict(slug='eupatorium-perfoliatum', common='Boneset', printed_sci='Eupatorium Perfoliatum', icons=['shield with cross', 'cup'], uses=['immune','tea'], season='summer', season_icon='wavy heat lines', pips=(5,4,3),
   back=dict(healingTraits=['Fever aid','Sweat-inducing','Cold support','Digestive aid'], compounds=['Sesquiterpenes','Flavonoids','Tannins'], taste=['Bitter','Sharp','Harsh'], aromatic=['Herbal','Grassy','Faint'], preparations=['Dried Herb','Infusion','Tincture'], usableParts=['Leaf','Flower','Stem'])),
 58: dict(slug='eutrochium-fistulosum', common='Hollow Joe-Pye Weed', printed_sci='Eutrochium Fistulosum', icons=['kidneys','open hand'], uses=['urinary','topical'], season='summer', season_icon='wavy heat lines', pips=(5,4,3),
   back=dict(healingTraits=['Urinary support','Kidney aid','Liver aid','Diuretic'], compounds=['Flavonoids','Tannins','Terpenoids'], taste=['Pungent','Bitter','Strong'], aromatic=['Earthy','Herbaceous','Faint'], preparations=['Decoction','Poultice','Dye'], usableParts=['Root','Rhizome','Leaf','Flower'])),
 59: dict(slug='ceanothus-americanus', common='New Jersey Tea', printed_sci='Ceanothus Americanus', icons=['cup','open hand'], uses=['tea','topical'], season='spring', season_icon='flower', pips=(2,4,3),
   back=dict(healingTraits=['Astringent','Fever aid','Gum soothing','Expectorant','Sore throat aid'], compounds=['Ceanothine','Ceanothic acid','Catechins'], taste=['Mild','Gentle','Tea-like'], aromatic=['Mild','Leafy','Earthy'], preparations=['Tea','Gargle','Wash','Dye'], usableParts=['Leaf','Root Bark','Flower'])),
 60: dict(slug='rudbeckia-hirta', common='Black-Eyed Susan', printed_sci='Rudbeckia Hirta', icons=['bandage','open hand'], uses=['wound','topical'], season='summer', season_icon='wavy heat lines', pips=(2,5,3),
   back=dict(healingTraits=['Wound support','Skin soothing','Cold support','Fever aid','Immune aid','Snakebite aid'], compounds=['Flavonoids','Tannins','Phenolic acid'], taste=['Bitter','Green','Earthy'], aromatic=['Green','Grassy','Mild'], preparations=['Wash','Poultice','Dye'], usableParts=['Root','Flower','Leaf'])),
 61: dict(slug='pycnanthemum-tenuifolium', common='Narrowleaf Mountain Mint', printed_sci='Pycnanthemum Tenuifolium', icons=['stomach','cup'], uses=['digestive','tea'], season='summer', season_icon='wavy heat lines', pips=(3,5,3),
   back=dict(healingTraits=['Digestive aid','Breath freshening','Decongestant','Insect repellent'], compounds=['Pulegone','Isomenthone','Cineole'], taste=['Minty','Pungent','Cooling'], aromatic=['Minty','Fresh','Pungent'], preparations=['Tea','Seasoning','Syrup','Sachet'], usableParts=['Leaf','Flower','Stem'])),
}
RARITY, XP = 'Common', 100   # "Encounter Rate: Common" read on all five fronts
SEASON_LABEL = {'spring':'Spring','summer':'Summer','autumn':'Autumn','winter':'Winter'}
def rng(key): return random.Random(int(hashlib.sha1(key.encode()).hexdigest()[:8], 16))
def question(qid, prompt, where, answer, pool, key):
    r = rng(key + qid); d = [x for x in dict.fromkeys(pool) if x != answer]; r.shuffle(d); d = d[:3]
    opts = [answer] + d; r.shuffle(opts)
    return dict(id=qid, prompt=prompt, options=opts, answerIndex=opts.index(answer), where=where)
def learning(slug, rec):
    name, b = rec['commonName'], rec['back']; r = rng(slug)
    own = lambda k: set(b[k])
    pool = lambda k: [x for h in DECK for x in h['back'][k] if x not in own(k)]
    return [
      question('season', f'Which season does the card give as the best time to find {name}?', 'the season icon on the card front', SEASON_LABEL[rec['season']], [v for k, v in SEASON_LABEL.items() if k != rec['season']], slug),
      question('rarity', f'How often does the deck say you are likely to come across {name}?', 'the encounter rate on the card front', RARITY, ['Uncommon','Rare','Epic'], slug),
      question('usable-part', f"Which of these does {name}'s card list under Usable Parts?", 'Usable Parts, on the card back', r.choice(b['usableParts']), pool('usableParts'), slug),
      question('compound', f"Which signature compound does {name}'s card list?", 'Signature Compounds, on the card back', r.choice(b['compounds']), pool('compounds'), slug),
    ]
cards = []
for n, t in T.items():
    folder = f"expansion/cards/{n:03d}_{t['slug']}"
    rec = dict(id=t['slug'], cardNumber=n, commonName=t['common'], scientificName=t['printed_sci'].capitalize() if False else t['printed_sci'].split()[0] + ' ' + t['printed_sci'].split()[1].lower(),
               rarity=RARITY, xp=XP, season=t['season'], uses=t['uses'],
               stats=dict(water=t['pips'][0], sun=t['pips'][1], temperature=t['pips'][2]), back=t['back'],
               sources=[dict(sourceId='plantdex-expansion-draft', detail=f'Card #{n}, front and back (assembled art, draft branch)')])
    cards.append(dict(
      record=rec,
      printed=dict(scientificName=t['printed_sci'], frontUseIcons=t['icons'], seasonIcon=t['season_icon'], encounterRate='Common',
                   pips=dict(water=t['pips'][0], sun=t['pips'][1], temperature=t['pips'][2]), warningPrintedOnArt=False,
                   conflicts=[], missing=['identification features','look-alikes','habitat','citations']),
      assets=dict(sourceBranch=BR, sourceCommit='26e9deaf', front=f'{folder}/front.png', back=f'{folder}/back.png', pdf=f'{folder}/{t["slug"]}_{n}.pdf',
                  main=f'expansion/assets/{t["slug"]}/main.png', tall=f'expansion/assets/{t["slug"]}/tall.png', pixel=f'expansion/assets/{t["slug"]}/pixel.png',
                  sprite=f'expansion/sprites/_build/{t["slug"]}-sheet.png', webpDerivatives='NOT BUILT (800/400/112px)', copiedIntoRepo=False),
      learning=dict(note='Preview of buildKnowledgeCheck output rules: answers from printed fields only; no identification, edibility or safety questions.', questions=learning(t['slug'], rec)),
      contentPrepStatus='COMPLETE',
      contentPrepReasons='printed fields transcribed from front.png/back.png; assets mapped; learning prepared; validator passes',
      releaseStatus='BLOCKED',
      releaseBlockers=['final botanical/safety review pending (editorial caution is not printed on the card)', 'no direct citations confirmed for claims' if n in (58,59,60,61) else 'citations need claim matching (3 direct references, none matched to claims)', 'no look-alike, identification or habitat content', 'compounds not in compounds.ts (render as plain names)', 'collection id undeclared; source id unregistered', 'web derivatives not built', 'owner approval to publish']))
cards[0]['printed']['conflicts'].append('Nomenclature: one source heads this species Eutrochium perfoliatum; card prints Eupatorium (botanist question)')
cards[4]['printed']['conflicts'].append('"Breath freshening" is printed in a smaller font than its neighbours (layout only, text unambiguous)')
json.dump(dict(stage='STAGING - not src/data, not herbs.json, not build_deck.py DECK; nothing activated', batch=1, cards=cards), open(f'{REPO}/docs/expansion/content-prep/records/batch-01.json', 'w'), indent=1, ensure_ascii=False)
print('wrote', len(cards))
