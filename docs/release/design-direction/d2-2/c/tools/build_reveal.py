"""Discovery reveal (final + 5 storyboard frames + reduced-motion) at 390x844 and 320x568.
Temporary full-screen presentation: no persistent nav. Runs only after the discovery commit succeeded."""
from clib import *

PART = DD + 'd2/environment/reveal/particles/'
CARD = PUB + 'cards/taraxacum-officinale.webp'
# layout per width: card box, companion (unit, foot), name block, rewards top, backdrop
L = {390: dict(card=(70, 84, 250), unit=5, foot=(88, 570), name=(152, 506), rew=590, bg='reveal22-bg', bgw=390, eb=56,
               spark_burst=[('sparkle-l', 52, 92), ('sparkle-m', 330, 70), ('sparkle-m', 336, 300), ('sparkle-s', 40, 330), ('plus-3', 334, 470), ('plus-3', 50, 214)],
               spark_settle=[('sparkle-m', 330, 70), ('sparkle-s', 40, 330)]),
     320: dict(card=(85, 52, 150), unit=4, foot=(64, 362), name=(118, 306), rew=376, bg='reveal22-bg-320', bgw=321, eb=32,
               spark_burst=[('sparkle-m', 56, 60), ('sparkle-m', 254, 52), ('sparkle-s', 262, 220), ('plus-3', 52, 200)],
               spark_settle=[('sparkle-m', 254, 52)])}
REWARDS = [('Card #01 added to your Collection', ''), ('<b class="d2-gold">+100 XP</b>', ''),
           ('A sprout is planted in your Garden', ''), ('Achievement: <b>First Find</b>', 'fx')]
CSS = '''
.r-top{position:absolute;left:0;right:0;top:0;height:52px;display:flex;justify-content:flex-end;align-items:center;padding:6px 8px 0;z-index:50}
.r-x{width:44px;height:44px;display:grid;place-items:center;background:rgba(23,13,43,.6)}
.r-eb{position:absolute;left:0;right:0;text-align:center;font:500 13px/1 var(--d2-sans);letter-spacing:.1em;text-transform:uppercase;color:var(--d2-gold-300);z-index:5}
.r-card{position:absolute;z-index:4;box-shadow:0 10px 0 -2px rgba(10,6,24,.7),0 0 0 1px rgba(255,247,224,.18)}
.r-name h1{font:600 34px/1.05 var(--d2-serif);color:var(--d2-ivory)}
.r-name p{font:italic 600 15px/1.3 var(--d2-serif);color:var(--d2-lav-300);margin-top:4px}
.r-rew{position:absolute;left:24px;right:24px;list-style:none;z-index:5}
.r-rew li{display:flex;gap:12px;align-items:center;font:500 16px/1.25 var(--d2-sans);color:var(--d2-lav-100);padding:5px 0}
.r-rew li b{font-weight:700}
.r-act{position:absolute;left:16px;right:16px;display:flex;gap:8px;z-index:5}
.r-act .d2-btn{flex:1;padding:0 8px}
.small .r-name h1{font-size:26px}.small .r-name p{font-size:13px}
.small .r-rew li{font-size:14px;padding:3px 0;gap:10px}.small .r-act .d2-btn{font-size:16px}
'''
X = '<svg width="18" height="18" viewBox="0 0 6 6" shape-rendering="crispEdges" aria-hidden="true"><path fill="#f6ebfd" d="M0 0h1v1H0zM1 1h1v1H1zM2 2h2v2H2zM4 1h1v1H4zM5 0h1v1H5zM1 4h1v1H1zM0 5h1v1H0zM4 4h1v1H4zM5 5h1v1H5z"/></svg>'


def reveal(w, h, stage=5, reduced=False):
    s = L[w]; small = w == 320; vis = lambda n: '' if stage >= n else 'opacity:0;'
    b = '<div class="%s" style="position:absolute;inset:0;background:#1a1030">' % ('small' if small else '')
    b += '<img class="d2-px d2-abs" src="../assets/%s.png" style="left:0;top:0;width:%dpx;%s" alt="">' % (s['bg'], s['bgw'], 'opacity:.3;' if stage < 2 else '')
    cx, cy, cw = s['card']
    if stage >= 2:
        sc = 1 if stage >= 3 else .92
        b += ('<img class="r-card" src="%s" alt="Dandelion card, number 1" style="left:%dpx;top:%dpx;width:%dpx;transform:scale(%s);%s">'
              % (CARD, cx, cy, cw, sc, 'opacity:.45;' if stage == 2 else ''))
    parts = s['spark_burst'] if stage == 3 else s['spark_settle'] if stage >= 4 else []
    for k, x, y in parts:
        from PIL import Image as I
        pw = I.open(os.path.join(C, '../../d2/environment/reveal/particles/%s.png' % k)).size[0]
        b += '<img class="d2-px d2-abs" src="%s%s.png" style="left:%dpx;top:%dpx;width:%dpx;z-index:6" alt="">' % (PART, k, x, y, pw * 3)
    b += '<p class="r-eb" style="top:%dpx;%s">New card collected</p>' % (s['eb'], vis(3))
    fx, fy = s['foot']
    img, _ = sprite('taraxacum-officinale', 'sprout', fx, fy, s['unit'], 'z-index:5;' + vis(4))
    b += img
    nx, ny = s['name']
    b += '<div class="r-name d2-abs" style="left:%dpx;top:%dpx;z-index:5;%s"><h1 id="rn">Dandelion</h1><p>Taraxacum officinale</p></div>' % (nx, ny, vis(4))
    b += '<ul class="r-rew" aria-label="What was recorded" style="top:%dpx;%s">' % (s['rew'], vis(5))
    for t, fx_ in REWARDS:
        b += '<li>%s<span>%s%s</span></li>' % (diamond(True, 11), t, ' <span class="d2-fixture">if first</span>' if fx_ else '')
    b += '</ul>'
    by = h - (12 if small else 34 + 12) - 52
    b += ('<div class="r-act" style="top:%dpx;%s"><a class="d2-btn d2-btn--primary d2-notch">View in garden</a>'
          '<a class="d2-btn d2-btn--secondary d2-notch" style="min-height:52px">Scan again</a></div>') % (by, vis(5))
    top = ('<a class="d2-btn d2-btn--tertiary" style="font-size:16px;margin-right:4px">Skip</a>' if stage < 5 else
           '<a class="r-x d2-notch" role="button" aria-label="Close">%s</a>' % X)
    b += '<div class="r-top">%s</div></div>' % top
    return b


FR = [(1, '0 ms', 'Commit has succeeded. Scan screen dims to night; the shaft of light is off. Skip is available from here.'),
      (2, '180 ms', 'Light shaft and horizon come up (one opacity step). Card arrives at 92%, half visible.'),
      (3, '550 ms', 'Card settles to 100%. Six pixel sparkles at its corners, outside the card. Eyebrow appears.'),
      (4, '900 ms', 'Companion sprout pops up from the horizon (2 px rise), beside the name, never on the card. Sparkles settle to two.'),
      (5, '1200 ms', 'Recorded rewards and both actions arrive together. Skip becomes Close. Final state; nothing loops.')]


def storyboard():
    css = ('.d2-screen{height:auto;overflow:visible;background:#efe8f8;color:#2a1450;padding:24px 24px 32px;width:1228px}.d2-mock{color:#54417a}'
           'h1{font:600 30px var(--d2-serif)}h2{font:600 21px var(--d2-serif);margin:26px 0 6px}'
           'p{font:400 15px/1.45 var(--d2-sans);color:#54417a;max-width:1080px;margin-top:6px}.g{display:flex;gap:14px;margin-top:14px}'
           '.f{width:216px}.f img{width:216px;display:block;outline:2px solid #42296f}.f b{display:block;font:700 15px var(--d2-sans);margin-top:8px}'
           '.f span{font:400 13px/1.35 var(--d2-sans);color:#54417a}.sup{display:inline-block;background:#ffe4dd;color:#7a1f17;padding:4px 8px;font:500 13px var(--d2-sans)}')
    b = ('<h1>Discovery reveal: storyboard (D2.2 final)</h1><p><span class="sup">Supersedes the D2 storyboard (d2/png/reveal-f*, 49a8e78e) and the D2.1 storyboard (d2/png/reveal-storyboard.png, environment storyboard-v2).</span></p>'
         '<p>Beats are the existing ones: 180 / 550 / 900 / 1200 ms. One-shot, about 1.2 s, nothing loops. It starts only after the discovery write has succeeded, so a failed or offline commit never shows it. '
         'The reward rows are read from what the commit returned (awarded or not), so replaying, re-opening or skipping can never award twice: a repeat find of a card already held gets no reveal and no XP row.</p><div class="g">')
    for i, t, c in FR: b += '<div class="f"><img src="../png/reveal-f%d.png" alt=""><b>%d. %s</b><span>%s</span></div>' % (i, i, t, c)
    b += ('</div><h2>Reduced motion</h2><p>prefers-reduced-motion: no shaft rise, no scale, no sparkle burst, no pop, no stagger (the two resting sparkles are static). One 150 ms opacity cross-fade from frame 1 straight to the final state, '
          'which is identical (same elements, same positions, same copy, Close instead of Skip). Focus moves to the heading "Dandelion"; the reward list is announced once as a polite live region. '
          'Escape and Close both leave; Skip jumps to the final state and never cancels the commit, which has already happened.</p><div class="g">'
          '<div class="f"><img src="../png/reveal-f1.png" alt=""><b>0 ms</b><span>Same start frame.</span></div>'
          '<div class="f"><img src="../png/reveal-reduced-motion.png" alt=""><b>150 ms: final</b><span>Cross-fade lands here. Pixel-identical to frame 5.</span></div>'
          '<div class="f"><img src="../png/reveal-320.png" alt=""><b>320x568 final</b><span>All four reward rows and both actions visible without scrolling.</span></div></div>')
    return page(b, css, safe=0, title='reveal storyboard')


def build():
    out = []
    for w, h, suf in ((390, 844, ''), (320, 568, '-320')):
        n = 'reveal' + suf; write(n, page(reveal(w, h), CSS, safe=34 if w == 390 else 0, title=n)); out.append((n, w, h, False))
    for i, _, _ in FR:
        n = 'reveal-f%d' % i; write(n, page(reveal(390, 844, i), CSS, title=n)); out.append((n, 390, 844, False))
    write('reveal-reduced-motion', page(reveal(390, 844, 5, True), CSS, title='reduced')); out.append(('reveal-reduced-motion', 390, 844, False))
    write('reveal-storyboard', storyboard()); out.append(('reveal-storyboard', 1228, 900, True))
    return out


if __name__ == '__main__': render(build())
