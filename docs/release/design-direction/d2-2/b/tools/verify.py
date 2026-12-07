"""Measure every render (MOCKUP measurements in Chrome, not device evidence). Writes ../verify.md and ../contrast.txt."""
import os, json
from playwright.sync_api import sync_playwright
B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = json.load(open(B + '/tools/shots.json'))
JS = r'''() => {
 const W = innerWidth, H = innerHeight, out = {};
 const nav = document.querySelector('.d2-nav'), bar = document.querySelector('.d2-actions'), sc = document.querySelector('.d2-scroll');
 const navTop = nav ? nav.getBoundingClientRect().top : H;
 const rise = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--d2-scan-rise')) || 14;
 const ceiling = bar ? bar.getBoundingClientRect().top : navTop - (nav ? rise : 0);
 out.ceiling = Math.round(ceiling);
 let ov = 0; document.querySelectorAll('.d2-screen *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.right > W + 0.5 && !e.closest('.d2-kbd')) ov++; });
 out.overflow = ov + (document.scrollingElement.scrollWidth > W ? 1 : 0);
 let small = []; document.querySelectorAll('.d2-screen *').forEach(e => {
   if (e.closest('.d2-mock,.mock-fx,.d2-fixture,svg,.d2-kbd,.seal,.d2-tab')) return;
   const t = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!t) return;
   const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > H) return;
   const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 12.5) small.push(fs + ':' + e.textContent.trim().slice(0, 18)); });
 out.small = small.slice(0, 4);
 let taps = []; document.querySelectorAll('.d2-btn,.ibtn,.opt,.ctabs a,.flip a,.acc,.backbtn,.d2-avatar,.d2-tab').forEach(e => {
   const r = e.getBoundingClientRect(); if (!r.width || r.top > H || r.bottom < 0) return; if (r.height < 43.5 || (r.width < 43.5 && !e.classList.contains('d2-tab'))) taps.push(e.textContent.trim().slice(0, 16) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
 out.taps = taps;
 const t = document.querySelector('.grid .tile');
 if (t) { const row = [...document.querySelectorAll('.grid')[0].children].filter(x => Math.abs(x.getBoundingClientRect().top - t.getBoundingClientRect().top) < 2);
   out.firstRowBottom = Math.round(Math.max(...row.map(x => x.getBoundingClientRect().bottom))); out.firstRowFits = out.firstRowBottom <= ceiling; }
 if (sc) { sc.scrollTop = 1e6; const kids = sc.querySelectorAll('.d2-scroll > * , .d2-scroll > * > *:last-child');
   let last = 0; sc.querySelectorAll('*').forEach(e => { const r = e.getBoundingClientRect(); if (r.height && e.offsetParent !== null && !e.closest('.seal')) last = Math.max(last, r.bottom); });
   out.lastBottomAtEnd = Math.round(last); out.lastClear = last <= ceiling + 0.5; }
 return out; }'''

def lum(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
def cr(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True); return (la + .05) / (lb + .05)
PAIRS = [
 ('Stage word Mastered (gold-300) on plum-950', '#ffd54a', '#170d2b'), ('Stage word Learned (lav-200) on plum-950', '#e6d3fa', '#170d2b'),
 ('Stage word Discovered (#e4b4f7) on plum-950', '#e4b4f7', '#170d2b'), ('Stage word Undiscovered (lav-300) on plum-950', '#c9a8ee', '#170d2b'),
 ('Card number on caption (lav-300) on plum-950', '#c9a8ee', '#170d2b'), ('Search placeholder #cdb9ea on plum-800', '#cdb9ea', '#2e1a52'),
 ('Sealed card number lav-200 on #3a2466', '#e6d3fa', '#3a2466'), ('Sealed card edge #8f74c4 vs plum-950 (non-text)', '#8f74c4', '#170d2b'),
 ('Learned ring lav-300 vs plum-950 (non-text)', '#c9a8ee', '#170d2b'), ('Mastered ring gold-500 vs plum-950 (non-text)', '#f2c75c', '#170d2b'),
 ('Filter, view, Front/Back and no-card outlines #8f74c4 vs plum-950 (non-text)', '#8f74c4', '#170d2b'),
 ('Sheet option text ink on white', '#2a1450', '#ffffff'), ('Sheet caption ink-2 on util', '#54417a', '#efe8f8'), ('Sheet option text ink on unselected tint #e2d7f1', '#2a1450', '#e2d7f1'), ('Selected sheet option white on ink', '#ffffff', '#2a1450'),
 ('Ivory body ink on ivory', '#2a1450', '#fbf4e4'), ('Ivory caption ink-2 on ivory', '#54417a', '#fbf4e4'), ('"What remains" ink on #efe3c6', '#2a1450', '#efe3c6'),
 ('Pass caption ink-2 on paper #f6ecd6', '#54417a', '#f6ecd6'), ('Pass title plate gold-100 on ink', '#ffe5a0', '#2a1450'),
 ('Stamp orchid-ink #6b2c8f on paper', '#6b2c8f', '#f6ecd6'), ('Stamp green #1c3527 on paper', '#1c3527', '#f6ecd6'),
 ('Scan photo tag lav-100 on scrim (approx #251640)', '#f6ebfd', '#251640'), ('Confidence filled seg lav-200 vs plum-600 empty (non-text)', '#e6d3fa', '#5a3f8c'),
 ('Safety line lav-100 on plum-950', '#f6ebfd', '#170d2b'), ('Gold primary label ink on gold-500', '#2a1450', '#f2c75c'),
 ('Shelf note lav-400 #dd9ef6 on wood-700 #402a22', '#dd9ef6', '#402a22'), ('Packet label #35251a on #f4ecdb', '#35251a', '#f4ecdb'),
 ('Board name lav-100 on plum-950', '#f6ebfd', '#170d2b'), ('Board detail lav-300 on plum-950', '#c9a8ee', '#170d2b'), ('Tied 1st ink on gold-500', '#2a1450', '#f2c75c'),
 ('Fixture label lav-300 on nav plum-900', '#c9a8ee', '#21113d'), ('Selected nav label lav-100 on plum-800 cell', '#f6ebfd', '#2e1a52'),
]

if __name__ == '__main__':
    rows = []
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for name, w, h in SHOTS:
            pg = br.new_page(viewport={'width': w, 'height': h}); pg.goto(f'file://{B}/html/{name}.html'); pg.wait_for_timeout(150)
            rows.append((name, w, h, pg.evaluate(JS))); pg.close()
        br.close()
    L = ['# Verification (MOCKUP measurements in desktop Chrome via Playwright; NOT device or Safari evidence)', '',
         '`ceiling` = top of the sticky action bar, else nav top minus the raised Scan key (14px). `firstRow` = bottom of the first grid row incl. captions. '
         '`lastClear` = after scrolling to the end, the lowest rendered element sits above the ceiling. Small text excludes the mock label, fixture marks, the sealed-card art and the nav labels (12px, owned by d22-system; flagged in README).', '',
         '| screen | size | overflow | first row bottom / ceiling | last item clear at end | text < 12.5px | taps < 44px |', '|---|---|---|---|---|---|---|']
    for n, w, h, o in rows:
        fr = f"{o.get('firstRowBottom')} / {o['ceiling']} {'OK' if o.get('firstRowFits') else 'NO'}" if 'firstRowBottom' in o else '-'
        lc = ('yes' if o.get('lastClear') else f"NO ({o.get('lastBottomAtEnd')} vs {o['ceiling']})") if 'lastClear' in o else '-'
        L.append(f"| {n} | {w}x{h} | {o['overflow']} | {fr} | {lc} | {', '.join(o['small']) or 0} | {', '.join(o['taps']) or 0} |")
    open(B + '/verify.md', 'w').write('\n'.join(L) + '\n')
    C = ['WCAG contrast of key pairs (computed from hex; composited backgrounds approximated where noted). Text needs 4.5 (3.0 for >=18.66px bold / 24px), non-text 3.0.', '']
    for t, a, b in PAIRS: C.append(f'{cr(a, b):5.2f}  {t}')
    open(B + '/contrast.txt', 'w').write('\n'.join(C) + '\n')
    print('\n'.join(L[5:])); print('\n'.join(C))
