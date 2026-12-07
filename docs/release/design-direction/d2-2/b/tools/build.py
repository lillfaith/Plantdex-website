"""D2.2 branch B: Collection, Field Pass, Plant Detail, Identification, Journal / Seed Shelf / Field Board.
MOCKUPS ONLY, built ON ../../d22-system.css (no competing system). Writes html/*.html and renders png/*.png
at 390x844 and 320x568, DPR3. Run from anywhere: python3 tools/build.py
Fixture player "Mara" (see README "Fixtures"). Card art, sprites and packet recipes are production assets/code."""
import os, json, sys
from playwright.sync_api import sync_playwright

B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = B.rsplit('/docs/', 1)[0]
HERBS = {h['cardNumber']: h for h in json.load(open(REPO + '/src/data/herbs.json'))['herbs']}
PACK = json.load(open(B + '/tools/packets.json'))
SYS = '../../d22-system.css'
PUB = '../../../../../../public/'
SC = '../../../d-botanical-adventure/assets/scene/'
ENV = '../../../d2/environment/'
LOGO = '../../../d-hybrid/assets/plantdex-logo.png'
PH = PUB + 'reference/dandelion/'
MOCK = 'MOCKUP: design exploration, not the app'
BOTH = ((390, 844), (320, 568)); ONE = ((390, 844),)
SHOTS = []

# ---------------- fixture player (README "Fixtures") ----------------
FOUND = [1, 2, 3, 7, 8, 9, 10, 12, 13, 14, 16, 19, 21, 33]
LEARNED = [1, 2, 9, 14]
MASTERED = [2, 9, 14]
DECK = len(HERBS)  # 45, read from herbs.json, never typed
def stage(n): return 'mastered' if n in MASTERED else 'learned' if n in LEARNED else 'discovered' if n in FOUND else None
def nm(n): return HERBS[n]['commonName']
def sci(n): return HERBS[n]['scientificName']
def hid(n): return HERBS[n]['id']
def thumb(n): return PUB + f'cards/thumb/{hid(n)}.webp'
def still(i, st=''): return PUB + f'cards/animated/still/{i}{st}.png'
def fx(t): return f'<span class="d2-fixture" title="fixture">{t}</span>'

CSS = r'''
.mock-fx{position:absolute;left:0;right:0;bottom:8px;z-index:90;text-align:center;font:500 11px var(--d2-sans);color:var(--d2-lav-300);z-index:80;pointer-events:none}
.lt .d2-mock{color:#54417a}.lt .d2-btn--tertiary{color:var(--d2-ink)}
.env-play .d2-header,.env-collect .d2-header{background:var(--d2-plum-950)}.env-trust .d2-header{background:var(--d2-util)}.env-learn .d2-header{background:var(--d2-ivory)}
.sc{padding-top:var(--d2-header-h)}
.gut{padding-left:var(--d2-gutter);padding-right:var(--d2-gutter)}
.ic{display:block;flex:none;image-rendering:pixelated}
.row{display:flex;align-items:center}
.backbtn{display:flex;align-items:center;gap:6px;min-height:44px;padding:0 6px 0 0;font:500 16px var(--d2-sans);color:var(--d2-lav-100);text-decoration:none}
.lt .backbtn{color:var(--d2-ink)}
/* ---------- collection ---------- */
.ctabs{display:flex;gap:22px;height:44px;align-items:stretch}
.ctabs a{min-width:44px;justify-content:center;display:flex;align-items:center;font:500 15px var(--d2-sans);color:var(--d2-lav-300);text-decoration:none;position:relative;white-space:nowrap}
.ctabs a[aria-current]{color:var(--d2-lav-100);font-weight:700}
.ctabs a[aria-current]::after{content:"";position:absolute;left:0;right:0;bottom:6px;height:3px;background:var(--d2-ivory)}
.csum{display:flex;align-items:baseline;gap:6px;font:400 13px/1.3 var(--d2-sans);color:var(--d2-lav-200);white-space:nowrap}
.csum b{font:600 17px var(--d2-serif);color:var(--d2-lav-100)}
.sbar{display:flex;height:4px;background:var(--d2-plum-700);margin-top:6px}
.sbar i{display:block;height:100%}
.ctl{display:flex;gap:8px;margin-top:10px}
.srch{flex:1;min-width:0;display:flex;align-items:center;gap:8px;height:44px;padding:0 12px;background:var(--d2-plum-800);font:400 15px var(--d2-sans);color:#cdb9ea;white-space:nowrap;overflow:hidden}
.ibtn{display:flex;align-items:center;justify-content:center;gap:7px;height:44px;min-width:44px;padding:0 12px;background:transparent;box-shadow:inset 0 0 0 1.5px #8f74c4;font:500 15px var(--d2-sans);color:var(--d2-lav-100);white-space:nowrap}
.ibtn.sq{padding:0;width:44px}
.ibtn .n{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;background:var(--d2-lav-200);color:var(--d2-ink);font:700 12px var(--d2-sans)}
.grid{display:grid;gap:16px 12px;margin-top:14px}
.g2{grid-template-columns:1fr 1fr}.g3{grid-template-columns:1fr 1fr 1fr;gap:14px 9px}
.tile{min-width:0}
.art{position:relative;width:100%;aspect-ratio:400/648}
.art img{width:100%;height:100%;display:block;border-radius:5px}
.t-learned .art img{box-shadow:0 0 0 2px var(--d2-plum-950),0 0 0 4px var(--d2-lav-300)}
.t-mastered .art img{box-shadow:0 0 0 2px var(--d2-plum-950),0 0 0 4px var(--d2-gold-500),0 0 0 6px var(--d2-plum-950),0 0 0 7px var(--d2-gold-700)}
.t-mastered .art::before,.t-mastered .art::after{content:"";position:absolute;width:10px;height:10px;background:var(--d2-gold-300);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);left:50%;margin-left:-5px;top:-12px;z-index:2}
.t-mastered .art::after{top:auto;bottom:-12px}
.cap1{margin-top:10px;font:500 14px/1.25 var(--d2-sans);color:var(--d2-lav-100);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cap1 .no{color:var(--d2-lav-300);font-weight:400;margin-right:4px}
.cap2{display:flex;align-items:center;gap:6px;margin-top:3px;font:500 13px/1.2 var(--d2-sans);white-space:nowrap}
.g3 .cap1{font-size:13px;margin-top:9px}.g3 .cap2{font-size:13px;gap:5px}
.s-mastered{color:var(--d2-gold-300)}.s-learned{color:var(--d2-lav-200)}.s-discovered{color:#e4b4f7}.s-undiscovered{color:var(--d2-lav-300)}
.dia{display:inline-flex;gap:2px}.dia i{width:9px;height:9px;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);background:currentColor}
.dia i.e{background:none;box-shadow:inset 0 0 0 9px transparent;position:relative}
.dia i.e::before{content:"";position:absolute;inset:0;background:currentColor;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%,50% 0,50% 25%,25% 50%,50% 75%,75% 50%,50% 25%)}
/* undiscovered = a sealed card: the collectible object exists, its face is not revealed */
.seal{position:absolute;inset:0;border-radius:5px;overflow:hidden;background:
 radial-gradient(circle at 50% 46%,rgba(201,168,238,.20),rgba(0,0,0,0) 46%),
 repeating-linear-gradient(45deg,rgba(201,168,238,.07) 0 2px,transparent 2px 12px),
 repeating-linear-gradient(-45deg,rgba(201,168,238,.07) 0 2px,transparent 2px 12px),
 linear-gradient(170deg,#3a2466,#25154a 58%,#1c0f38);box-shadow:inset 0 0 0 2px #8f74c4,inset 0 0 0 5px #25154a,inset 0 0 0 6px rgba(201,168,238,.45)}
.seal .num{position:absolute;left:10px;top:9px;font:600 22px var(--d2-serif);color:var(--d2-lav-200)}
.g3 .seal .num{font-size:17px;left:8px;top:7px}
.seal .em{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%)}
.seal .foot{position:absolute;left:0;right:0;bottom:10px;text-align:center;font:500 11px var(--d2-sans);letter-spacing:.14em;color:#bfa6e6}
.g3 .seal .foot{display:none}
.fade-under{position:absolute;left:0;right:0;height:24px;background:linear-gradient(rgba(23,13,43,0),var(--d2-plum-950))}
.grp{display:flex;align-items:baseline;justify-content:space-between;margin:22px 0 2px;gap:12px}
.grp h3{font:600 18px var(--d2-serif)}
.hypo{margin-top:22px;padding:10px 12px;box-shadow:inset 0 0 0 1.5px #a98bd6;background:repeating-linear-gradient(-45deg,rgba(201,168,238,.06) 0 6px,transparent 6px 12px)}
/* sheet */
.scrim{position:absolute;inset:0;background:rgba(11,6,24,.62);z-index:55}
.sheet{position:absolute;left:0;right:0;bottom:0;z-index:58;background:var(--d2-util);color:var(--d2-ink);padding:8px var(--d2-gutter) calc(var(--d2-safe-b) + 12px);--d2-focus:var(--d2-plum-950)}
.sheet .d2-cap{color:var(--d2-ink-2)}.sheet .d2-btn--tertiary{color:var(--d2-ink)}.sheet .bd{max-height:calc(100vh - 210px);overflow:hidden;position:relative}.sheet .bd::after{content:"";position:absolute;left:0;right:0;bottom:0;height:28px;background:linear-gradient(rgba(239,232,248,0),var(--d2-util))}
.sheet .grab{width:40px;height:4px;background:#b9a6d6;margin:0 auto 10px}
.sheet h4{font:600 13px var(--d2-sans);letter-spacing:.08em;text-transform:uppercase;color:var(--d2-ink-2);margin:14px 0 8px}
.opts{display:flex;flex-wrap:wrap;gap:8px}
.opt{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 13px;font:500 15px var(--d2-sans);color:var(--d2-ink);background:#e2d7f1}
.opt[aria-pressed=true]{background:var(--d2-ink);color:#fff;box-shadow:none;font-weight:700}
.opt .k{font-weight:400;opacity:.8}
.opt .dia{color:inherit}
/* ---------- plant detail ---------- */
.pd-top{position:relative;background:radial-gradient(120% 70% at 50% 30%,#3b2370,#21113d 55%,#170d2b)}
.pd-card{display:block;margin:0 auto;border-radius:8px;box-shadow:0 14px 28px rgba(0,0,0,.45)}
.meta{display:flex;justify-content:center;flex-wrap:wrap;gap:6px 14px;margin-top:14px;font:500 13px var(--d2-sans);color:var(--d2-lav-200)}
.meta span{display:inline-flex;align-items:center;gap:6px}
.flip{display:flex;justify-content:center;margin-top:10px;gap:0}
.flip a{min-height:44px;min-width:84px;display:flex;align-items:center;justify-content:center;font:500 15px var(--d2-sans);color:var(--d2-lav-300);box-shadow:inset 0 0 0 1.5px #8f74c4}
.flip a[aria-pressed=true]{background:var(--d2-lav-200);color:var(--d2-ink);font-weight:700;box-shadow:none}
.pd-top::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,rgba(242,199,92,0),rgba(242,199,92,.7),rgba(242,199,92,0))}
.ed{background:var(--d2-ivory);color:var(--d2-ink);--d2-focus:var(--d2-plum-950)}
.ed .d2-cap{color:var(--d2-ink-2)}.ed .d2-eyebrow{color:var(--d2-ink-2)}
.trk{margin-top:14px}
.trk li{list-style:none;display:grid;grid-template-columns:22px 1fr;gap:4px 10px;padding:10px 0;border-top:1px solid var(--d2-ivory-2)}
.trk .mk{width:18px;height:18px;margin-top:2px;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);background:var(--d2-ink)}
.trk .mk.todo{background:none;position:relative}
.trk .mk.todo::before{content:"";position:absolute;inset:0;background:var(--d2-ink-2);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%,50% 0,50% 18%,18% 50%,50% 82%,82% 50%,50% 18%)}
.trk .mk.gold{background:#b8892a}
.trk b{font:600 16px var(--d2-sans)}
.trk p{grid-column:2;font:400 15px/1.4 var(--d2-sans);color:var(--d2-ink-2)}
.trk .now{grid-column:2;margin-top:4px;padding:8px 10px;background:#efe3c6;font:500 15px/1.4 var(--d2-sans);color:var(--d2-ink)}
.acc{display:flex;align-items:center;justify-content:space-between;min-height:52px;border-top:1px solid #e2d3b0;font:600 17px var(--d2-serif);color:var(--d2-ink)}
.acc small{font:400 13px var(--d2-sans);color:var(--d2-ink-2);margin-left:8px}
.pill{display:inline-block;padding:4px 10px;margin:0 6px 6px 0;background:#efe3c6;font:500 14px var(--d2-sans);color:var(--d2-ink)}
.safety{border-left:4px solid var(--d2-ink);padding:2px 0 2px 12px;font:400 14px/1.45 var(--d2-sans);color:var(--d2-ink)}
.safety a,.ed a.lk{color:var(--d2-ink);text-decoration:underline;text-underline-offset:3px;font-weight:500}
/* ---------- field pass ---------- */
.pass{position:relative;margin:4px 12px 0;padding:14px;background:#26134a;
 box-shadow:inset 0 0 0 2px #120a24,inset 0 0 0 4px #b8892a,inset 0 0 0 6px #26134a,inset 0 0 0 7px #6b4fa0,0 10px 24px rgba(0,0,0,.45)}
.pass-pat{position:absolute;inset:7px;background:repeating-linear-gradient(45deg,rgba(201,168,238,.08) 0 2px,transparent 2px 9px),repeating-linear-gradient(-45deg,rgba(201,168,238,.08) 0 2px,transparent 2px 9px);pointer-events:none}
.orn{position:absolute;width:34px;height:34px;z-index:3}
.paper{position:relative;z-index:2;background:linear-gradient(#fbf4e4,#f6ecd6);color:var(--d2-ink);padding:14px 14px 12px;box-shadow:0 0 0 1px #d9c59c}
.paper .d2-cap{color:var(--d2-ink-2)}
.paper::before{content:"";position:absolute;inset:5px;border:1px solid #e3d2ac;pointer-events:none}
.pp-head{display:flex;justify-content:space-between;align-items:center;font:500 13px var(--d2-sans);letter-spacing:.14em;color:var(--d2-ink-2)}
.who{display:flex;gap:14px;align-items:center;margin-top:12px}
.av{position:relative;width:84px;height:84px;flex:none}
.av .in{position:absolute;inset:8px;border-radius:50%;background:#3b2370;overflow:hidden}
.av .in img{position:absolute;left:50%;top:52%;width:92px;transform:translate(-50%,-50%);image-rendering:pixelated}
.titleplate{display:inline-block;margin-top:6px;padding:3px 10px 4px;background:var(--d2-ink);color:var(--d2-gold-100);font:500 14px var(--d2-sans)}
.stagebox{position:relative;margin-top:14px;height:250px;--cw:132px;--sw:102px;background:linear-gradient(#efe2c4,#f4ead2 60%,#e7d6ad);overflow:hidden;box-shadow:inset 0 0 0 1px #dcc79a}
.mount{position:absolute;left:14px;top:16px;width:var(--cw)}
.mount img{width:var(--cw);display:block;border-radius:6px;box-shadow:0 6px 14px rgba(42,20,80,.35)}
.mount i{position:absolute;width:14px;height:14px;border:3px solid #b8892a}
.lbl{font:500 13px var(--d2-sans);letter-spacing:.05em;color:var(--d2-ink-2)}
.stamps{display:flex;gap:10px;justify-content:space-between;margin-top:12px}
.stamp{flex:1;min-width:0;height:64px;border:2px solid;border-radius:50%;display:grid;place-items:center;text-align:center;font:600 12.5px/1.1 var(--d2-sans);letter-spacing:.02em;padding:0 4px}
/* ---------- scan ---------- */
.tracker{display:flex;gap:6px;align-items:center;font:500 13px var(--d2-sans);color:var(--d2-lav-300);white-space:nowrap}
.tracker .on{color:var(--d2-lav-100)}.tracker .dn{color:var(--d2-gold-300)}
.tracker i{width:14px;height:1px;background:var(--d2-plum-600)}
.ph{position:relative;overflow:hidden;background:#000}
.ph img{width:100%;height:100%;object-fit:cover;display:block}
.ph .t{position:absolute;left:8px;bottom:8px;padding:3px 8px;background:rgba(23,13,43,.86);color:var(--d2-lav-100);font:500 13px var(--d2-sans)}
.conf{display:flex;align-items:center;gap:8px;font:500 14px var(--d2-sans)}
.conf .sg{display:flex;gap:3px}.conf .sg i{width:18px;height:8px;background:var(--d2-plum-600)}.conf .sg i.f{background:var(--d2-lav-200)}
.cand{display:grid;grid-template-columns:64px 1fr auto;gap:12px;align-items:center;padding:12px 0;border-top:1px solid var(--d2-plum-700)}
.nocard{display:grid;place-items:center;text-align:center;background:repeating-linear-gradient(-45deg,rgba(201,168,238,.08) 0 5px,transparent 5px 10px);box-shadow:inset 0 0 0 1.5px #8f74c4;color:var(--d2-lav-300);font:500 13px/1.25 var(--d2-sans)}
.warnline{border-left:3px solid var(--d2-gold-300);padding:2px 0 2px 10px;font:400 14px/1.45 var(--d2-sans);color:var(--d2-lav-100)}
/* ---------- journal ---------- */
.nb{background:var(--d2-ivory);color:var(--d2-ink);background-image:repeating-linear-gradient(transparent 0 31px,#e7d8b6 31px 32px);background-position:0 12px}
.nb-entry{display:grid;grid-template-columns:56px 1fr;gap:12px;padding:12px 0}
.ent-date{font:600 13px/1.2 var(--d2-sans);color:var(--d2-ink-2);text-transform:uppercase;letter-spacing:.06em}
/* ---------- seed shelf ---------- */
.wall{background:repeating-linear-gradient(90deg,#402a22 0 37px,#3a261f 37px 39px,#402a22 39px 78px),#402a22}
.plank{height:16px;background:linear-gradient(#8a5c41 0 4px,#6d4833 4px 12px,#543728 12px)}
.pk{display:flex;flex-direction:column;align-items:center}
.pk svg{width:84px;height:auto;display:block;filter:drop-shadow(3px 3px 0 rgba(0,0,0,.35))}
.pk .tg{margin-top:8px;padding:3px 7px;background:#f4ecdb;color:#35251a;font:italic 600 13px var(--d2-serif);text-align:center;max-width:100%}
/* ---------- board ---------- */
.pod{display:flex;align-items:flex-end;justify-content:center;gap:8px}
.step{flex:1;max-width:118px;display:flex;flex-direction:column;align-items:center;text-align:center}
.step .blk{width:100%;display:grid;place-items:center;font:600 22px var(--d2-serif);color:var(--d2-ink)}
.step .nm{font:500 14px/1.2 var(--d2-sans);color:var(--d2-lav-100);margin-top:6px;word-break:break-word;hyphens:auto}
.step .pt{font:400 13px var(--d2-sans);color:var(--d2-lav-200);margin:2px 0 8px}
.brow{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;min-height:56px;border-top:1px solid var(--d2-plum-700)}
.brow .r{font:600 15px var(--d2-sans);color:var(--d2-lav-200)}
.brow .n{font:500 15px/1.25 var(--d2-sans);color:var(--d2-lav-100);min-width:0;overflow-wrap:anywhere}
.brow .s{font:400 13px var(--d2-sans);color:var(--d2-lav-300)}
.brow .p{font:600 16px var(--d2-sans);color:var(--d2-lav-100)}
.you{background:rgba(66,41,111,.45);margin:0 -16px;padding:0 16px}
@media (max-width:340px){.hero2{grid-template-columns:1fr 92px!important}.hero2 .d2-display,.hero2+.d2-eyebrow{margin-top:10px}.stamps{gap:4px}.stamp{transform:none!important;letter-spacing:0}.amb-ph{aspect-ratio:3/1!important}.stamp{height:58px}.stagebox{--cw:104px;--sw:102px;height:236px}.who .av{transform:scale(.86);margin:-6px}.pd-card{width:176px!important}.hide320{display:none!important}.ctabs{gap:16px}.ctabs a{font-size:15px}}
'''

def px(rows, pal, s=2, extra=''):
    h = len(rows); w = max(len(r) for r in rows); o = ''
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in pal: o += f'<rect x="{x}" y="{y}" width="1" height="1" fill="{pal[c]}"/>'
    return f'<svg class="ic" width="{w*s}" height="{h*s}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges" style="{extra}" aria-hidden="true">{o}</svg>'
ART = {
 'search': ['.XXX...', 'X...X..', 'X...X..', 'X...X..', '.XXX...', '....XX.', '.....XX'],
 'filter': ['XXXXXXX', '.XXXXX.', '..XXX..', '..XXX..', '..XXX..', '...X...'],
 'g2': ['XXX.XXX', 'XXX.XXX', 'XXX.XXX', '.......', 'XXX.XXX', 'XXX.XXX', 'XXX.XXX'],
 'g3': ['XX.XX.XX', 'XX.XX.XX', '........', 'XX.XX.XX', 'XX.XX.XX', '........', 'XX.XX.XX'],
 'back': ['...X', '..XX', '.XX.', 'XX..', '.XX.', '..XX', '...X'],
 'lock': ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'XX.XX', 'XXXXX'],
 'leaf': ['....XX', '..XXXX', '.XXX.X', 'XXX.XX', 'XX.XX.', '.XXX..', 'X.....'],
 'chev': ['X...', 'XX..', '.XX.', '..XX', '.XX.', 'XX..', 'X...'],
 'plus': ['..X..', '..X..', 'XXXXX', '..X..', '..X..'],
 'check': ['.....X', '....XX', 'X..XX.', 'XXXX..', '.XX...'],
 'camera': ['.XX....', 'XXXXXXX', 'X..X..X', 'X.XXX.X', 'X..X..X', 'XXXXXXX'],
 'edit': ['....XX', '...XXX', '..XXX.', '.XXX..', 'XXX...', 'XX....'],
}
def ic(n, c='#f6ebfd', s=2, extra=''): return px(ART[n], {'X': c}, s, extra)
def dia(k, cls=''):  # k filled of 3
    return '<span class="dia">' + ''.join('<i></i>' if j < k else '<i class="e"></i>' for j in range(3)) + '</span>'
STAGE_N = {'mastered': 3, 'learned': 2, 'discovered': 1, None: 0}
STAGE_W = {'mastered': 'Mastered', 'learned': 'Learned', 'discovered': 'Discovered', None: 'Undiscovered'}

def nav(active=None):
    T = [('home', 'Home'), ('cards', 'Collection'), ('scan', 'Scan'), ('garden', 'Garden'), ('compass', 'Explore')]
    h = '<nav class="d2-nav" aria-label="Main">'
    for k, l in T:
        cur = ' aria-current="page"' if active == k else ''
        if k == 'scan':
            h += f'<a class="d2-tab scan"{cur}><span class="key"><img src="{SC}g-scan-ink.png" alt=""></span><span>{l}</span></a>'
        else:
            h += f'<a class="d2-tab"{cur}><img src="{SC}g-{k}-lilac.png" alt=""><span>{l}</span></a>'
    return h + '</nav>'

def header(title=None, back=None, av='taraxacum-officinale', av_on=False, light=False, tabs=None):
    if tabs:
        left = '<h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Collection</h1>' + ctabs(tabs)
    elif back:
        c = '#2a1450' if light else '#f6ebfd'
        left = f'<a class="backbtn">{ic("back", c)}{back}</a>'
    elif title: left = f'<h1 class="d2-section">{title}</h1>'
    else: left = f'<img src="{LOGO}" style="height:34px;width:auto" alt="PlantDex">'
    ring = 'box-shadow:0 0 0 2px var(--d2-ivory),0 0 0 4px var(--d2-plum-950)' if av_on else ''
    return (f'<header class="d2-header">{left}<a class="d2-avatar" aria-label="Field Pass (profile)"'
            f'{" aria-current=page" if av_on else ""} style="{ring}"><img src="{still(av)}" alt=""></a></header>')

def page(name, body, active=None, sizes=BOTH, cls='env-play', bar=0, light=False, fixture=None, scroll=0, extra_css='', scroll_small=None):
    barcls = {0: '', 1: ' has-bar-1', 2: ' has-bar-2'}[bar]
    fxl = f'<div class="mock-fx">{fixture}</div>' if fixture else ''
    html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{name}</title><link rel="stylesheet" href="{SYS}"><style>:root{{--d2-safe-b:34px}}{CSS}{extra_css}</style></head>
<body><div class="d2-screen {cls}{barcls}{" lt" if light else ""}" data-scroll="{scroll}" data-scroll-small="{scroll if scroll_small is None else scroll_small}"><div class="d2-mock">{MOCK}</div>{fxl}{body}{nav(active) if active != "none" else ""}</div></body></html>'''
    open(f'{B}/html/{name}.html', 'w').write(html)
    for w, h in sizes: SHOTS.append((name, w, h))

def actions(inner, row=False): return f'<div class="d2-actions{" d2-actions--row" if row else ""}">{inner}</div>'

# =====================================================================================
# 1  COLLECTION
# =====================================================================================
def seal(n, compact=False):
    em = px(['...XXXX...', '.XX....XX.', '.X..YY..X.', 'X..YYYY..X', 'X.YYYYYY.X', 'X..YYYY..X', 'X...YY...X', '.X..YY..X.', '.XX....XX.', '...XXXX...'],
            {'X': '#d8a940', 'Y': '#8f74c4'}, 5 if not compact else 3)
    return (f'<div class="seal"><span class="num">{n:02d}</span><span class="em">{em}</span>'
            f'<span class="foot">SEALED</span></div>')

def tile(n, compact=False):
    st = stage(n)
    if st:
        art = f'<div class="art"><img src="{thumb(n)}" alt="Card {n:02d}, {nm(n)}"></div>'
        c1 = f'<div class="cap1"><span class="no">{n:02d}</span>{nm(n)}</div>'
    else:
        art = f'<div class="art">{seal(n, compact)}</div>'
        c1 = f'<div class="cap1"><span class="no">No. {n:02d}</span></div>'
    cls = st or 'undiscovered'
    glyph = dia(STAGE_N[st])
    if not st and compact: glyph = ''
    c2 = f'<div class="cap2 s-{cls}">{glyph}{STAGE_W[st]}</div>'
    return f'<div class="tile t-{cls}">{art}{c1}{c2}</div>'

def summary():
    f, l, m = len(FOUND), len(LEARNED), len(MASTERED)
    w = lambda k: f'{k / DECK * 100:.2f}%'
    return (f'<div class="csum"><b>{f}</b> of {DECK} discovered <span aria-hidden="true">·</span> {l} learned '
            f'<span aria-hidden="true">·</span> {m} mastered</div>'
            f'<div class="sbar" role="img" aria-label="{f} of {DECK} discovered, {l} learned, {m} mastered">'
            f'<i style="width:{w(m)};background:var(--d2-gold-300)"></i><i style="width:{w(l - m)};background:var(--d2-lav-300)"></i>'
            f'<i style="width:{w(f - l)};background:#b77be0"></i></div>')

def ctabs(on='Cards'):
    return '<nav class="ctabs" aria-label="Collection sections">' + ''.join(
        f'<a{" aria-current=page" if t == on else ""}>{t}</a>' for t in ('Cards', 'Seed Shelf', 'Journal')) + '</nav>'

def controls(compact=False, active_filters=0):
    n = f'<span class="n">{active_filters}</span>' if active_filters else ''
    other = 'g2' if compact else 'g3'
    lab = 'Large cards' if compact else 'Compact cards'
    return (f'<div class="ctl"><div class="srch" role="search">{ic("search", "#c9a8ee")}<span>Search</span></div>'
            f'<a class="ibtn" aria-haspopup="dialog">{ic("filter")}Filter{n}</a>'
            f'<a class="ibtn sq" aria-label="Switch to {lab.lower()}" title="{lab}">{ic(other)}</a></div>')

def collection_top(compact=False, filters=0):
    return (f'{header(tabs="Cards")}<div class="d2-scroll sc"><div class="gut">{summary()}'
            f'{controls(compact, filters)}')

def collection(name, compact, nums, fixture='Fixture player: 14 of 45 discovered'):
    g = 'g3' if compact else 'g2'
    body = collection_top(compact) + f'<div class="grid {g}">' + ''.join(tile(n, compact) for n in nums) + '</div></div></div>'
    page(name, body, 'cards', fixture=fixture)

collection('10a-collection-2col', False, range(1, 11))
collection('10b-collection-3col', True, range(1, 16))

# filter sheet open (over the 2-col view)
def filter_sheet():
    f, l, m = len(FOUND), len(LEARNED), len(MASTERED)
    st = [('All', DECK, None, True), ('Discovered', f, 1, False), ('Learned', l, 2, False), ('Mastered', m, 3, False), ('Undiscovered', DECK - f, 0, False)]
    o = ''.join(f'<a class="opt" aria-pressed="{str(on).lower()}">{dia(k) if k is not None else ""}{t} <span class="k">{c}</span></a>' for t, c, k, on in st)
    rar = ''.join(f'<a class="opt" aria-pressed="false">{r}</a>' for r in ('Common', 'Uncommon', 'Rare', 'Epic'))
    sea = ''.join(f'<a class="opt" aria-pressed="false">{r}</a>' for r in ('Spring', 'Summer', 'Autumn', 'Winter'))
    hab = ''.join(f'<a class="opt" aria-pressed="false">{r}</a>' for r in ('Meadow', 'Wayside', 'Woodland', 'Wetland', 'Garden'))
    return (f'<div class="scrim"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Filter cards"><div class="grab"></div>'
            f'<div class="row" style="justify-content:space-between"><h3 class="d2-section">Filter cards</h3><a class="d2-btn d2-btn--tertiary">Reset</a></div>'
            f'<div class="bd"><h4>Stage</h4><div class="opts">{o}</div>'
            f'<h4>Encounter rate</h4><div class="opts">{rar}</div>'
            f'<h4>Season</h4><div class="opts">{sea}</div><h4>Habitat <span style="text-transform:none;letter-spacing:0;font-weight:400">(primary habitat only)</span></h4><div class="opts">{hab}</div>'
            f'<p class="d2-cap" style="margin-top:12px">Undiscovered cards can be searched by number only.</p></div>'
            f'<a class="d2-btn d2-btn--primary d2-notch" style="margin-top:12px">Show {DECK} cards</a></div>')
page('10c-collection-filter-sheet', collection_top() + '<div class="grid g2">' + ''.join(tile(n) for n in range(1, 5)) + '</div></div></div>' + filter_sheet(),
     'none', fixture='Fixture player: 14 of 45 discovered')

# grouped: real grouping that exists today (printed Collection 01 + digital Field Cards) + a clearly hypothetical larger group
def grouped():
    fc = [('echinacea-purpurea', 48, 'Purple Coneflower'), ('typha-latifolia', 49, 'Broadleaf Cattail'), ('oenothera-biennis', 50, 'Evening Primrose')]
    fct = ''.join(f'<div class="tile t-discovered"><div class="art"><img src="{PUB}cards/thumb/{i}.webp" alt=""></div>'
                  f'<div class="cap1"><span class="no">{n}</span>{c}</div><div class="cap2 s-learned">Unlocked by XP</div></div>' for i, n, c in fc)
    fct += ''.join(f'<div class="tile"><div class="art">{seal(n, True)}</div><div class="cap1"><span class="no">No. {n}</span></div>'
                   f'<div class="cap2 s-undiscovered">Locked</div></div>' for n in (51, 52, 53))
    hyp = ''.join(f'<div class="tile"><div class="art">{seal(n, True)}</div><div class="cap1"><span class="no">No. {n:02d}</span></div></div>' for n in range(1, 7))
    body = (collection_top(True) +
            f'<div class="grp"><h3>Collection 01</h3><span class="d2-cap">{len(FOUND)} of {DECK} · printed deck</span></div>'
            f'<div class="grid g3" style="margin-top:10px">' + ''.join(tile(n, True) for n in (1, 2, 3)) + '</div>'
            f'<p class="d2-cap" style="margin-top:8px">+ {DECK - 3} more in this group</p>'
            f'<div class="grp"><h3>Field Cards</h3><span class="d2-cap">3 of 9 · digital, earned with XP</span></div>'
            f'<div class="grid g3" style="margin-top:10px">{fct}</div>'
            f'<div class="hypo"><div class="grp" style="margin:0"><h3 style="font-size:16px">Hypothetical group</h3><span class="d2-cap">0 of 60</span></div>'
            f'<p class="d2-cap" style="margin:4px 0 10px">FUTURE GROUPING ILLUSTRATION. No second collection exists or is announced; this only shows the grid scales to a larger total read from data.</p>'
            f'<div class="grid g3" style="margin-top:0">{hyp}</div></div></div></div>')
    page('10d-collection-grouped', body, 'cards', fixture='Fixture: 14/45 printed, 3/9 Field Cards (XP 2,275); last group hypothetical')
grouped()

# =====================================================================================
# 2  FIELD PASS
# =====================================================================================
def ornament(pos):
    rows = ['XXXXX.....', 'XGGGX.....', 'XGXXXXX...', 'XGX..GX...', 'XXX.XGX...', '..XXGGX...', '..X.XXXX..', '..XX..XGX.', '.....XXXX.', '..........']
    rot = {'tl': 0, 'tr': 90, 'br': 180, 'bl': 270}[pos]
    place = {'tl': 'left:-6px;top:-6px', 'tr': 'right:-6px;top:-6px', 'br': 'right:-6px;bottom:-6px', 'bl': 'left:-6px;bottom:-6px'}[pos]
    return f'<div class="orn" style="{place};transform:rotate({rot}deg)">' + px(rows, {'X': '#120a24', 'G': '#f2c75c'}, 4) + '</div>'

def laurel_ring():
    # Laurel frame approximated as a pixel wreath (real frame art is still needed; see README)
    import math
    leaves = ''
    for k in range(22):
        a = math.pi * 2 * k / 22
        if 0.35 < (a / (2 * math.pi)) < 0.65 and False: continue
        x = 42 + 38 * math.cos(a) - 4; y = 42 + 38 * math.sin(a) - 3
        rot = math.degrees(a) + 90
        leaves += f'<rect x="{x:.0f}" y="{y:.0f}" width="8" height="5" rx="0" fill="{"#4f9b60" if k % 2 else "#7ea63f"}" transform="rotate({rot:.0f} {x+4:.0f} {y+2.5:.0f})"/>'
    return (f'<svg width="84" height="84" viewBox="0 0 84 84" style="position:absolute;inset:0" aria-hidden="true">'
            f'<circle cx="42" cy="42" r="35" fill="none" stroke="#b8892a" stroke-width="2"/>{leaves}'
            f'<rect x="38" y="76" width="8" height="6" fill="#b8892a"/></svg>')

def field_pass(name, sizes, scroll=0):
    xp, lvl_next = 2275, 3600
    pct = (xp - 2200) / (lvl_next - 2200) * 100
    flora = (f'<img src="{ENV}flora/goldenrod.png" class="d2-px" style="position:absolute;right:6px;bottom:6px;width:60px;opacity:.9">'
             f'<img src="{ENV}flora/clover.png" class="d2-px" style="position:absolute;right:62px;bottom:6px;width:48px">'
             f'<img src="{ENV}flora/tall-grass.png" class="d2-px" style="position:absolute;left:150px;bottom:6px;width:52px;opacity:.85">')
    stampcol = ['#6b2c8f', '#1c3527', '#2a1450']
    stamps = ''.join(f'<div class="stamp" style="color:{c};border-color:{c};transform:rotate({r}deg)">{t}</div>'
                     for t, c, r in zip(('First Find', 'Backyard Forager', 'Field Researcher'), stampcol, (-6, 3, -2)))
    body = f'''{header("Field Pass", av="oxalis-stricta", av_on=True)}
<div class="d2-scroll sc">
<section class="pass" aria-label="Mara's Field Pass">
 <div class="pass-pat"></div>{ornament("tl")}{ornament("tr")}{ornament("br")}{ornament("bl")}
 <div class="paper">
  <div class="pp-head"><span>FIELD PASS</span><span>PLANTDEX</span></div>
  <div class="who">
   <div class="av">{laurel_ring()}<div class="in"><img src="{still("oxalis-stricta")}" alt="Avatar: Wood Sorrel"></div></div>
   <div style="min-width:0">
    <div style="font:600 30px/1.05 var(--d2-serif)">Mara</div>
    <div class="titleplate">Field Researcher</div>
    <div class="d2-cap" style="margin-top:5px">Laurel frame · Avatar: Wood Sorrel</div>
   </div>
  </div>
  <div class="stagebox">
   <div class="mount"><img src="{thumb(1)}" alt="Signature plant card 01, Dandelion"><i style="left:-5px;top:-5px;border-right:0;border-bottom:0"></i><i style="right:-5px;top:-5px;border-left:0;border-bottom:0"></i><i style="left:-5px;bottom:-5px;border-right:0;border-top:0"></i><i style="right:-5px;bottom:-5px;border-left:0;border-top:0"></i></div>
   <div style="position:absolute;left:calc(var(--cw) + 26px);right:6px;top:16px;bottom:10px;display:flex;flex-direction:column">
    <div class="lbl">SIGNATURE PLANT</div><div style="font:600 18px/1.15 var(--d2-serif);margin-top:2px">Dandelion</div><div class="d2-cap">No. 01 · Learned</div>
    <div style="flex:1"></div>
    <div class="lbl">COMPANION</div><div style="font:500 14px/1.2 var(--d2-sans)">Broad Leaf Plantain</div>
    <div style="display:flex;flex-direction:column;align-items:center;margin-top:2px">
     <img src="{still("plantago-major")}" class="d2-px" alt="Companion sprite: Broad Leaf Plantain, mastered" style="width:var(--sw);position:relative;z-index:2;margin-bottom:-8px">
     <img src="{ENV}reveal/ground-mound.png" class="d2-px" style="width:var(--sw)" alt="">
    </div>
   </div>
  </div>
  <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span style="font:600 17px var(--d2-serif)">Level 5 · Plant Collector</span><span class="d2-cap">{fx("2,275 XP")}</span></div>
  <div class="d2-bar" style="margin-top:6px;background:#e3d2ac"><i style="width:{pct:.1f}%;background:var(--d2-ink)"></i></div>
  <div class="d2-cap" style="margin-top:5px">1,325 XP to Field Botanist · {len(FOUND)} discovered · {len(LEARNED)} learned · {len(MASTERED)} mastered of {DECK}</div>
  <div class="stamps" aria-label="Pinned achievements">{stamps}</div>
 </div>
</section>
<div class="gut" style="margin-top:20px">
 <a class="d2-btn d2-btn--secondary d2-notch">{ic("edit")}Customize pass</a>
 <div class="d2-list" style="margin-top:14px">
  <a class="row" style="justify-content:space-between;min-height:52px"><span class="d2-label">Frames <span class="d2-cap">3 of 6 earned</span></span>{ic("chev", "#c9a8ee")}</a>
  <a class="row" style="justify-content:space-between;min-height:52px"><span class="d2-label">Titles <span class="d2-cap">2 of 8 earned</span></span>{ic("chev", "#c9a8ee")}</a>
 </div>
 <p class="d2-cap" style="margin-top:10px">Your Field Pass is private. Nothing on it is bought: frames and titles unlock from what you have discovered, learned and researched.</p>
</div></div>'''
    page(name, body, None, sizes=sizes, fixture='Fixture player "Mara"; XP is derived in the app', scroll=scroll)
field_pass('20a-field-pass', BOTH)
field_pass('20b-field-pass-scrolled', ((320, 568),), scroll=330)

# =====================================================================================
# 3  PLANT DETAIL
# =====================================================================================
def detail(name, n, st, sizes=BOTH, scroll=0, open_acc=False):
    h = HERBS[n]
    w = 214
    meta = (f'<span>{dia(STAGE_N[st])}<b style="font-weight:500">{STAGE_W[st]}</b></span><span>Encounter rate: {h["rarity"]}</span>'
            f'<span>{h["season"].capitalize()}</span>')
    if st == 'mastered':
        steps = [('Discovered', 'You found this plant outdoors.', 'gold', fx('12 May')),
                 ('Learned', 'You know what its card says.', 'gold', fx('14 May')),
                 ('Mastered', 'You found it again after learning it.', 'gold', fx('2 Jun'))]
        now = ''
        cta = ''
    else:
        steps = [('Discovered', 'You found this plant outdoors.', '', fx('12 May')),
                 ('Learned', 'You know what its card says.', '', fx('14 May')),
                 ('Mastered: not yet', None, 'todo', '')]
        now = ('<div class="now"><b style="font:600 15px var(--d2-sans)">What remains:</b> find this plant again outdoors and log the sighting. '
               'That masters the card <span style="white-space:nowrap">(+100 XP).</span>'
               '<a class="d2-btn d2-btn--primary d2-notch" style="margin-top:10px">Log a sighting</a></div>')
        cta = ''
    trk = '<ol class="trk">' + ''.join(
        f'<li><span class="mk {c}"></span><div class="row" style="justify-content:space-between;gap:8px"><b>{t}</b><span class="d2-cap">{d}</span></div>'
        + (f'<p>{p}</p>' if p else now) + '</li>' for t, p, c, d in steps) + '</ol>'
    back = h['back']
    traits = ''.join(f'<span class="pill">{t}</span>' for t in back['healingTraits'])
    accs = [('Compounds', f'{len(back["compounds"])} on the card'), ('Taste and aroma', ''), ('Preparations and usable parts', ''),
            ('Growing and season', ''), ('My sightings', fx('2 logged') if st == 'mastered' else fx('1 logged')), ('Sources', 'card #%02d' % n)]
    acc = ''.join(f'<a class="acc"><span>{t}<small>{s}</small></span>{ic("plus", "#2a1450")}</a>' for t, s in accs)
    warn = ''
    bar = 0; act = ''
    body = f'''{header(back="Collection")}
<div class="d2-scroll" style="padding-top:0">
<div class="pd-top" style="padding-top:62px;padding-bottom:26px">
 <img class="pd-card" src="{PUB}cards/{h["id"]}.webp" style="width:{w}px" alt="Card {n:02d}, {h["commonName"]}, front">
 <div class="flip" role="group" aria-label="Card side"><a aria-pressed="true">Front</a><a aria-pressed="false">Back</a></div>
 <div class="meta gut">{meta}</div>
</div>
<div class="ed d2-editorial--deckle gut" style="padding-top:18px;padding-bottom:var(--d2-clear-b);margin-top:-6px">
 <div class="d2-eyebrow">Card {n:02d} · Collection 01</div>
 <h1 class="d2-display" style="margin-top:6px">{h["commonName"]}</h1>
 <div class="d2-sci" style="margin-top:4px;color:var(--d2-ink-2)">{h["scientificName"]}</div>
 {trk}
 <h2 class="d2-title" style="margin-top:22px;font-size:22px">Healing Traits</h2>
 <p class="d2-cap" style="margin:4px 0 10px">Traditional use, as printed on the card. Not evidence that it works, and not advice to use any plant.</p>
 <div>{traits}</div>
 <div style="margin-top:14px">{acc}</div>
 <div style="margin-top:22px;padding-top:14px;border-top:1px solid #e2d3b0">
  <p style="font:400 15px/1.45 var(--d2-sans)">This card, in your hand, where the plant is.</p>
  <a class="d2-btn d2-btn--tertiary" style="padding:0">See the deck</a>
 </div>
 <div class="safety" style="margin-top:14px"><b>Safety.</b> Never eat, drink or apply a wild plant on an uncertain identification. <a>Read the full safety notice</a></div>
</div></div>{act}'''
    page(name, body, 'cards', sizes=sizes, bar=bar, scroll=scroll,
         fixture=f'Fixture: {h["commonName"]} is {STAGE_W[st]} for this player')
detail('30a-detail-learned', 1, 'learned')
detail('30b-detail-learned-scrolled', 1, 'learned', scroll=470)
detail('30c-detail-long-name-mastered', 14, 'mastered')
detail('30d-detail-long-name-scrolled', 14, 'mastered', sizes=((320, 568),), scroll=520)

# =====================================================================================
# 4  IDENTIFICATION
# =====================================================================================
def tracker(k):  # 0 photographed, 1 suggested, 2 collected
    names = ['Photographed', 'Suggested', 'Collected']
    out = []
    for i, t in enumerate(names):
        c = 'dn' if i < k else 'on' if i == k else ''
        mark = '✓ ' if i < k else ''
        out.append(f'<span class="{c}">{mark}{t}</span>')
    return '<div class="tracker" aria-label="Scan progress">' + '<i></i>'.join(out) + '</div>'

SAFE = '<p class="warnline" style="margin-top:14px">A suggestion only. Never eat, drink or apply a plant because an app named it.</p>'
FX_PH = 'photos are fixture stand-ins'

def photo_review(name, sizes):
    body = f'''{header("Scan")}
<div class="d2-scroll sc"><div class="gut">
 {tracker(0)}
 <h2 class="d2-title" style="margin-top:12px">Your photos</h2>
 <p class="d2-cap" style="margin-top:4px">Only the photos you took are shown. Nothing is sent until you tap Identify this plant.</p>
 <div class="ph" style="margin-top:12px;aspect-ratio:4/3"><img src="{PH}dandelion-flower-head.webp" alt="Your photo 1"><span class="t">1 · Whole plant</span></div>
 <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px">
  <div class="ph" style="aspect-ratio:1;box-shadow:0 0 0 2px var(--d2-ivory)"><img src="{PH}dandelion-flower-head.webp" alt=""><span class="t">1</span></div>
  <div class="ph" style="aspect-ratio:1"><img src="{PH}dandelion-rosette-leaf.webp" alt="Your photo 2"><span class="t">2 · Leaf + stem</span></div>
  <a class="nocard" style="aspect-ratio:1;font-size:13px">{ic("plus", "#c9a8ee")}<span>Add Detail<br>(optional)</span></a>
 </div>
 <p class="d2-cap" style="margin-top:12px;color:var(--d2-lav-100)">Taken with the in-app camera. That makes it eligible to collect; it is not proof of where the plant was.</p>
</div></div>
{actions('<a class="d2-btn d2-btn--primary d2-notch">Identify this plant</a><a class="d2-btn d2-btn--secondary d2-notch">' + ic("camera") + 'Retake a photo</a>')}'''
    page(name, body, 'scan', sizes=sizes, bar=2, fixture='Photos are fixture stand-ins for the player\'s own')
photo_review('40a-scan-photo-review', BOTH)

def likely(name, sizes):
    body = f'''{header("Scan")}
<div class="d2-scroll sc"><div class="gut">
 {tracker(1)}
 <div class="hero2" style="display:grid;grid-template-columns:1.25fr 1fr;gap:8px;margin-top:12px;align-items:stretch">
  <div class="ph"><img src="{PH}dandelion-flower-head.webp" alt="Your photo"><span class="t">Your photo</span></div>
  <div style="position:relative"><img src="{thumb(1)}" alt="The Dandelion card" style="width:100%;display:block;border-radius:5px"><span class="ph-t" style="position:absolute;left:6px;bottom:6px;padding:3px 8px;background:rgba(23,13,43,.86);font:500 13px var(--d2-sans)">The card</span></div>
 </div>
 <div class="d2-eyebrow" style="margin-top:14px">Likely match</div>
 <h2 class="d2-display" style="margin-top:4px">Dandelion</h2>
 <div class="d2-sci" style="color:var(--d2-lav-200)">Taraxacum officinale</div>
 <div class="conf" style="margin-top:10px"><span class="sg"><i class="f"></i><i class="f"></i><i class="f"></i><i></i></span>Likely, not certain</div>
 <p class="d2-body" style="margin-top:10px;color:var(--d2-lav-200)">Card 01 is not in your collection yet. Check its traits against the plant in front of you, then collect it.</p>
 {SAFE}
 <h3 class="d2-label" style="margin-top:18px;color:var(--d2-lav-300)">Other suggestions</h3>
 <div class="cand"><div class="nocard" style="height:64px">No card</div><div><div class="d2-label">Cat’s-ear</div><div class="d2-cap" style="font-style:italic">Hypochaeris radicata</div><div class="d2-cap">Related species · not collectible</div></div><span class="conf"><span class="sg"><i class="f"></i><i></i><i></i><i></i></span></span></div>
</div></div>
{actions('<a class="d2-btn d2-btn--primary d2-notch">Check traits to collect</a><a class="d2-btn d2-btn--tertiary">Not this plant</a>')}'''
    page(name, body, 'scan', sizes=sizes, bar=2, fixture='Fixture: Dandelion undiscovered; ' + FX_PH)
likely('40b-scan-likely', BOTH)

def ambiguous(name, sizes):
    def row(img, title, sci_, conf, sub, cta):
        return (f'<div style="display:grid;grid-template-columns:84px 1fr;gap:12px;padding:12px 0;border-top:1px solid var(--d2-plum-700)">{img}'
                f'<div style="min-width:0"><div class="d2-section" style="font-size:19px">{title}</div><div class="d2-cap" style="font-style:italic">{sci_}</div>'
                f'<div class="conf" style="margin-top:6px;font-size:13px"><span class="sg">{conf}</span>Possible</div><div class="d2-cap" style="margin-top:4px">{sub}</div>'
                f'<a class="d2-btn d2-btn--secondary d2-notch" style="margin-top:8px;font-size:15px;min-height:44px">{cta}</a></div></div>')
    r1 = row(f'<img src="{thumb(1)}" alt="The Dandelion card" style="width:84px;display:block;border-radius:4px">', 'Dandelion', 'Taraxacum officinale',
             '<i class="f"></i><i class="f"></i><i></i><i></i>', 'Card 01 · shown: the card art, not a photo', 'Check traits')
    r2 = row('<div class="nocard" style="width:84px;aspect-ratio:400/648;padding:6px">No card<br><br>No approved reference image</div>',
             'Cat’s-ear', 'Hypochaeris radicata', '<i class="f"></i><i class="f"></i><i></i><i></i>', 'No Plantdex card · can be saved to your Seed Shelf', 'Save to Seed Shelf')
    body = f'''{header("Scan")}
<div class="d2-scroll sc"><div class="gut">
 {tracker(1)}
 <div class="ph amb-ph" style="margin-top:12px;aspect-ratio:2/1"><img src="{PH}dandelion-flower-head.webp" alt="Your photo" style="object-position:50% 40%"><span class="t">Your photo</span></div>
 <div class="d2-eyebrow" style="margin-top:14px">Two plants fit</div>
 <h2 class="d2-title" style="margin-top:4px">Which is closer?</h2>
 <p class="d2-cap" style="margin:4px 0 0">The identifier cannot separate these two. Neither is chosen for you, and having a Plantdex card does not make one more likely.</p>
 <div style="margin-bottom:12px">{SAFE}</div>
 {r1}{r2}
</div></div>
{actions('<a class="d2-btn d2-btn--tertiary">' + ic("camera") + ' Take another photo</a>')}'''
    page(name, body, 'scan', sizes=sizes, bar=1, fixture='Fixture: Dandelion undiscovered; ' + FX_PH)
ambiguous('40c-scan-ambiguous', BOTH)

def held(name, st, sizes):
    if st == 'discovered':
        eb, title = 'Already in your collection', 'Dandelion'
        txt = ('Card 01 was discovered before this scan, so there is nothing new to collect and no XP is paid again. '
               'The next stage is Learned: read the card and pass its knowledge check.')
        prim, sec = 'Open the card', 'Scan something else'
        stg = f'<span class="s-discovered cap2">{dia(1)}Discovered</span>'
    else:
        eb, title = 'Already in your collection', 'Dandelion'
        txt = ('You have learned this card. A scan does not master it by itself: log this sighting on the card to master it '
               '(+100 XP). You can attach a photo there.')
        prim, sec = 'Open the card to log a sighting', 'Scan something else'
        stg = f'<span class="s-learned cap2">{dia(2)}Learned · Mastered is next</span>'
    body = f'''{header("Scan")}
<div class="d2-scroll sc"><div class="gut">
 {tracker(1)}
 <div class="hero2" style="display:grid;grid-template-columns:1.25fr 1fr;gap:8px;margin-top:12px">
  <div class="ph"><img src="{PH}dandelion-flower-head.webp" alt="Your photo"><span class="t">Your photo</span></div>
  <div style="position:relative"><img src="{thumb(1)}" alt="Your Dandelion card" style="width:100%;display:block;border-radius:5px;box-shadow:0 0 0 2px var(--d2-plum-950),0 0 0 4px {"var(--d2-lav-300)" if st == "learned" else "transparent"}"><span style="position:absolute;left:6px;bottom:6px;padding:3px 8px;background:rgba(23,13,43,.86);font:500 13px var(--d2-sans)">Your card</span></div>
 </div>
 <div class="d2-eyebrow" style="margin-top:14px">{eb}</div>
 <h2 class="d2-display" style="margin-top:4px">{title}</h2>
 <div style="margin-top:6px">{stg}</div>
 <p class="d2-body" style="margin-top:10px;color:var(--d2-lav-200)">{txt}</p>
 {SAFE}
</div></div>
{actions(f'<a class="d2-btn d2-btn--primary d2-notch">{prim}</a><a class="d2-btn d2-btn--tertiary">{sec}</a>')}'''
    page(name, body, 'scan', sizes=sizes, bar=2, fixture=f'State fixture: Dandelion already {STAGE_W[st]}; ' + FX_PH)
held('40d-scan-already-discovered', 'discovered', BOTH)
held('40e-scan-mastery-attempt', 'learned', BOTH)

def auth(name, sizes):
    body = f'''{header(back="Scan", light=True)}
<div class="d2-scroll sc"><div class="gut">
 <div class="row" style="gap:12px;padding:10px 12px;background:#e2d6f3;margin-top:4px">
  <div class="ph" style="width:56px;height:56px;flex:none"><img src="{PH}dandelion-flower-head.webp" alt=""></div>
  <div style="min-width:0"><div style="font:500 13px var(--d2-sans);color:var(--d2-ink-2)">You were scanning</div><div style="font:600 17px var(--d2-serif)">Likely Dandelion</div></div>
 </div>
 <p style="font:400 15px/1.45 var(--d2-sans);margin-top:10px">Signed out, a photo can only look a plant up. Sign in, then take the photo again with the camera to collect it. These photos are not carried over.</p>
 <h1 class="d2-title" style="margin-top:18px">Sign in</h1>
 <label class="d2-label" style="display:block;margin:14px 0 6px">Email</label><div class="d2-field">name@example.com</div>
 <label class="d2-label" style="display:block;margin:14px 0 6px">Password</label><div class="d2-field">••••••••••</div>
 <a class="d2-btn d2-btn--tertiary" style="margin-top:4px;padding:0">Forgot your password?</a>
</div></div>
{actions('<a class="d2-btn d2-btn--primary d2-notch">Sign in</a><a class="d2-btn d2-btn--tertiary">Create an account instead</a>')}'''
    page(name, body, 'scan', sizes=sizes, bar=2, cls='env-trust', light=True, fixture='Context strip only: the app keeps no pending discovery across sign-in')
auth('40f-auth-pending-context', BOTH)

# ---- lighter pass: remaining outcome states ----
def outcome(name, eyebrow, title, text, k, prim, sec=None, photo=True, dim=False, tag=None, bar=None):
    ph = ''
    if photo:
        ph = (f'<div class="ph" style="margin-top:12px;aspect-ratio:16/10"><img src="{PH}dandelion-flower-head.webp" alt="Your photo" '
              f'style="{"filter:grayscale(.6) brightness(.7)" if dim else ""}"><span class="t">Your photo</span></div>')
    tg = f'<div class="d2-surface" style="margin-top:12px;font:500 14px/1.4 var(--d2-sans)">{tag}</div>' if tag else ''
    acts = f'<a class="d2-btn d2-btn--primary d2-notch">{prim}</a>' + (f'<a class="d2-btn d2-btn--tertiary">{sec}</a>' if sec else '')
    body = f'''{header("Scan")}<div class="d2-scroll sc"><div class="gut">{tracker(k)}{ph}
 <div class="d2-eyebrow" style="margin-top:14px">{eyebrow}</div><h2 class="d2-title" style="margin-top:4px">{title}</h2>
 <p class="d2-body" style="margin-top:8px;color:var(--d2-lav-200)">{text}</p>{tg}{SAFE}</div></div>{actions(acts)}'''
    page(name, body, 'scan', sizes=ONE, bar=2 if sec else 1, fixture='Photos are fixture stand-ins' if photo else None)

outcome('41a-scan-weak', 'A weak match', 'Maybe Dandelion', 'The photo may be blurry or too far away. This is not a confirmed identification and nothing was collected. Try a closer photo of the whole plant in good light.', 1, 'Take another photo', 'Not this plant')
outcome('41b-scan-rejected', 'Not recognised as a plant', 'This does not look like a plant', 'The identifier did not find a plant in this photo. Nothing was suggested or collected.', 1, 'Take another photo', 'Back to Scan', dim=True)
outcome('41c-scan-library', 'Identification only, not eligible to collect', 'Likely Dandelion', 'This observation includes a photo from your library, so it can tell you what a plant might be but cannot unlock a new card. To collect, take every photo with the in-app camera.', 1, 'Open the camera', 'Done', tag='Library photo · identify only')
outcome('41d-scan-expired', 'The camera session ended', 'Take the photo again to collect', 'Earlier camera tries clear after a short time. Your photos were not sent and nothing was collected. Open the camera and take the photo again to collect, or add another photo of the same plant to look it up.', 0, 'Open the camera', 'Back to Scan')
outcome('41e-scan-failed', 'Identifier unavailable', 'We could not reach the identifier', 'Something went wrong on our side. No suggestion was made and nothing was collected. Your photos are still here; try again in a moment.', 0, 'Try again', 'Back to Scan')
outcome('41f-scan-offline', 'You are offline', 'Identifying needs a connection', 'Your photos stay on this phone and nothing was sent. Connect to the internet, then try again.', 0, 'Try again', 'Back to Scan')
outcome('41g-scan-refusal', 'This photo cannot be used', 'Plantdex cannot read this file', 'This phone could not process the photo, so it was not uploaded or stored. Location data is never uploaded or stored. Take the photo again with the camera.', 0, 'Open the camera', 'Back to Scan', dim=True)

# =====================================================================================
# 5  JOURNAL, SEED SHELF, FIELD BOARD
# =====================================================================================
def journal(name, sizes):
    ents = [(1, '2 Jun', 'Growing in the cracks by the steps, two flowers open.', True), (14, '28 May', 'Trodden flat on the path and springing back.', False),
            (9, '20 May', 'Leaflets folded shut at dusk.', False), (10, '14 May', 'Edge of the mown field. Bees on every head.', True)]
    rows = ''.join(f'''<div class="nb-entry" style="border-top:1px solid #e2d3b0"><div class="ent-date">{d}</div><div style="min-width:0">
      <div class="row" style="justify-content:space-between;gap:8px"><span style="font:600 18px var(--d2-serif)">{nm(n)}</span>{ '<span class="d2-cap">photo</span>' if p else ''}</div>
      <p style="font:400 15px/1.45 var(--d2-sans);margin-top:2px">{t}</p></div></div>''' for n, d, t, p in ents)
    body = f'''{header(tabs="Journal")}
<div class="d2-scroll sc">
<div class="ed gut" style="padding-top:14px;padding-bottom:var(--d2-clear-b);min-height:100%;margin-top:6px">
 <div class="d2-eyebrow">Field Journal</div>
 <h2 class="d2-title" style="margin-top:4px">Mara’s notebook</h2>
 <p class="d2-cap" style="margin:4px 0 10px">Your own notes. Each is self-reported and private unless you join the Field Board.</p>
 {rows}
 <p class="d2-cap" style="margin-top:10px">To add a note, open a plant you have found and log a sighting.</p>
</div></div>'''
    page(name, body, 'cards', sizes=sizes, fixture='Fixture entries')
journal('50a-journal', BOTH)

def journal_edit(name, sizes, scroll=0):
    body = f'''<header class="d2-header" style="background:var(--d2-ivory)"><a class="backbtn" style="color:var(--d2-ink)">{ic('back','#2a1450')}Journal</a><span style="font:600 17px var(--d2-serif);color:var(--d2-ink)">Edit note</span><span style="width:52px"></span></header>
<div class="d2-scroll ed gut" style="padding-top:64px;padding-bottom:400px">
 <div class="row" style="gap:10px"><img src="{still("taraxacum-officinale")}" class="d2-px" style="width:68px" alt=""><div><div style="font:600 18px var(--d2-serif)">Dandelion</div><div class="d2-cap">Sighting · {fx("2 Jun")}</div></div></div>
 <label class="d2-label" style="display:block;margin:14px 0 6px" for="note">Note</label>
 <div class="d2-field d2-focus" id="note" style="min-height:112px;line-height:1.45;outline:3px solid var(--d2-plum-950);outline-offset:3px">Growing in the cracks by the steps, two flowers open. Seed head starting on the left one.<span style="border-left:2px solid var(--d2-ink);margin-left:1px"></span></div>
 <div class="d2-cap" style="margin-top:6px">A personal note, saved to your account. Logging one awards no XP by itself, though repeat sightings are what master a card.</div>
</div>
<div class="d2-actions d2-actions--row" style="bottom:300px;padding-bottom:12px;background:var(--d2-ivory);border-top:1px solid #e2d3b0"><a class="d2-btn d2-btn--tertiary" style="color:var(--d2-ink)">Cancel</a><a class="d2-btn d2-btn--primary d2-notch" style="flex:1">Save note</a></div>
<div class="d2-kbd" aria-hidden="true">simulated keyboard (300px). Not Safari evidence.</div>'''
    page(name, body, 'none', sizes=sizes, cls='env-learn', light=True, fixture='Keyboard is a simulated rectangle', scroll_small=scroll)
journal_edit('50b-journal-edit-keyboard', BOTH, scroll=64)

def packet_svg(sp, w=84):
    p = PACK[sp]; g = p['grid']; f = p['fill']
    o = ''
    for y, r in enumerate(g):
        for x, c in enumerate(r):
            if c in f: o += f'<rect x="{x}" y="{y}" width="1" height="1" fill="{f[c]}"/>'
    return f'<svg viewBox="0 0 {len(g[0])} {len(g)}" shape-rendering="crispEdges" role="img" aria-label="Seed packet for {sp}">{o}</svg>'

def seed_shelf(name, sizes):
    sp = list(PACK.keys())
    def board(items):
        cells = ''.join(f'<div class="pk">{packet_svg(s)}<div class="tg">{s}</div></div>' for s in items)
        cells += ''.join('<div></div>' for _ in range(3 - len(items)))
        return f'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-items:end;padding:0 8px">{cells}</div><div class="plank" style="margin-bottom:20px"></div>'
    body = f'''{header(tabs="Seed Shelf")}
<div class="d2-scroll sc"><div class="gut">
 <p class="d2-body" style="margin-top:4px;color:var(--d2-lav-200)">Real species you photographed that have no Plantdex card. Packets are not cards: saving one pays no XP.</p></div>
 <div class="wall" style="margin-top:12px;padding-top:16px;max-width:420px">{board(sp[:3])}{board(sp[3:])}
  <p class="gut" style="padding-bottom:16px;font:400 13px/1.4 var(--d2-sans);color:var(--d2-lav-400)">A packet records what an identifier suggested. It is not a confirmed identification and says nothing about edibility.</p></div>
</div>'''
    page(name, body, 'cards', sizes=sizes, fixture='Packet art: real generator (seed-packet.ts), local preview recipes')
seed_shelf('51a-seed-shelf', BOTH)

def board(name, rows, sizes, note):
    # rows: (standing, name, species, journal, research, self)
    def pts(r): return r[2] * 50 + r[3] * 15 + r[4] * 100
    top = rows[:3]
    # podium order per board-view.ts podiumOf: second, first, third (all-tied: in order)
    places = [min(3, max(1, r[0])) for r in top]
    order = list(range(len(top)))
    if len(top) == 3 and all(p == 1 for p in places): pass
    elif len(top) >= 2: order = [1, 0] + list(range(2, len(top)))
    H = {1: 88, 2: 64, 3: 48}
    col = {1: 'var(--d2-gold-500)', 2: 'var(--d2-lav-200)', 3: '#d9a77a'}
    sprites = ['taraxacum-officinale', 'trifolium-pratense', 'oxalis-stricta']
    steps = ''
    for j, i in enumerate(order):
        r = top[i]; pl = places[i]
        lab = ('Tied ' if sum(1 for q in places if q == pl) > 1 else '') + {1: '1st', 2: '2nd', 3: '3rd'}[pl]
        steps += (f'<div class="step"><img src="{still(sprites[pl - 1])}" class="d2-px" style="width:68px" alt="">'
                  f'<div class="nm">{r[1]}{" (you)" if r[5] else ""}</div><div class="pt">{pts(r):,} pts</div>'
                  f'<div class="blk" style="height:{H[pl]}px;background:{col[pl]}"><span style="font-size:{17 if "Tied" in lab else 22}px">{lab}</span></div></div>')
    rest = ''.join(f'<div class="brow{" you" if r[5] else ""}"><span class="r">{r[0]}</span><div><div class="n">{r[1]}{" (you)" if r[5] else ""}</div>'
                   f'<div class="s">{r[2]} species · {r[3]} journal · {r[4]} research</div></div><span class="p">{pts(r):,}</span></div>' for r in rows[3:])
    body = f'''{header(back="Explore")}
<div class="d2-scroll sc"><div class="gut">
 <h1 class="d2-title">Field Board</h1>
 <p class="d2-cap" style="margin-top:4px">Georgia · opt-in players only. <b style="font-weight:500;color:var(--d2-lav-100)">All points are provisional:</b> Plantdex cannot verify anyone went outside.</p>
 <div style="margin-top:16px;padding-top:8px;background:linear-gradient(rgba(66,41,111,0),rgba(66,41,111,.5))"><div class="pod">{steps}</div></div>
 <div style="margin-top:4px">{rest}</div>
 <p class="d2-cap" style="margin-top:10px">{note} Species 50 · journal entry 15 per species · research challenge 100. Equal points share a standing; the next standing skips.</p>
</div></div>'''
    page(name, body, 'compass', sizes=sizes, fixture='Fixture standings')
board('52a-field-board-ties', [(1, 'Fern &amp; Fox', 16, 4, 0, False), (1, 'Mara', 14, 4, 1, True),
                              (3, 'Wildflower Wanderer Jo', 12, 4, 0, False), (4, 'Birch Pilgrim', 12, 2, 0, False), (5, 'Moss Cartographer', 11, 1, 0, False)],
      BOTH, '')
board('52b-field-board-partial', [(1, 'Mara', 14, 4, 1, True), (2, 'Bartholomew Fieldsworth', 9, 3, 1, False)], BOTH,
      'Only two players have joined in Georgia so far; the podium shows two steps rather than an empty third.')

# =====================================================================================
def render(only=None):
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for name, w, h in SHOTS:
            if only and not any(o in name for o in only): continue
            pg = br.new_page(viewport={'width': w, 'height': h}, device_scale_factor=3)
            pg.goto(f'file://{B}/html/{name}.html'); pg.wait_for_timeout(250)
            pg.evaluate("()=>{const s=document.querySelector('.d2-screen');const y=innerWidth<340?+s.dataset.scrollSmall:+s.dataset.scroll;if(y){const c=document.querySelector('.d2-scroll');c.scrollTop=y}}")
            suf = '' if (w, h) == (390, 844) else f'-{w}x{h}'
            pg.screenshot(path=f'{B}/png/{name}{suf}.png'); pg.close()
        br.close()
    json.dump(SHOTS, open(f'{B}/tools/shots.json', 'w'))

if __name__ == '__main__':
    render(sys.argv[1:] or None)
    print(len(SHOTS), 'shots')
