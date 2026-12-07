"""Shared helpers for D2.2 branch C mockups (Garden, Reveal, Explore). MOCKUP ONLY, static HTML -> PNG."""
import json, os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); C = os.path.dirname(HERE)
ROOT = os.path.abspath(os.path.join(C, '../../../../..'))
MOCK = 'MOCKUP: design exploration, not the app'
DD = '../../../'                                   # src -> design-direction
SC = DD + 'd-botanical-adventure/assets/scene/'
PUB = '../../../../../../public/'                 # src -> repo root/public
STILL = PUB + 'cards/animated/still/'
SPRITES = json.load(open(os.path.join(ROOT, 'src/data/sprites.json')))
TABS = [('home', 'Home'), ('cards', 'Collection'), ('scan', 'Scan'), ('garden', 'Garden'), ('compass', 'Explore')]


def nav(active=None):
    h = '<nav class="d2-nav" aria-label="Main">'
    for k, l in TABS:
        cur = ' aria-current="page"' if active == k else ''
        if k == 'scan':
            h += '<div class="d2-tab scan"%s><span class="key"><img src="%sg-scan-ink.png" alt=""></span><span>%s</span></div>' % (cur, SC, l)
        else:
            h += '<div class="d2-tab"%s><img src="%sg-%s-lilac.png" alt=""><span>%s</span></div>' % (cur, SC, k, l)
    return h + '</nav>'


def header(title=None):
    left = ('<h1 class="d2-section" style="color:var(--d2-lav-100)">%s</h1>' % title) if title else \
        '<img src="%sd-hybrid/assets/plantdex-logo.png" style="height:36px;width:auto" alt="PlantDex">' % DD
    return ('<header class="d2-header">%s<div class="d2-avatar" role="button" aria-label="Profile">'
            '<img src="%staraxacum-officinale.png" alt=""></div></header>') % (left, STILL)


def page(body, css='', safe=34, title='d22c'):
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>%s</title><link rel="stylesheet" href="../../d22-system.css"><style>:root{--d2-safe-b:%dpx}%s</style></head>'
            '<body><div class="d2-screen"><div class="d2-mock">%s</div>%s</div></body></html>') % (title, safe, css, MOCK, body)


def write(name, html):
    p = os.path.join(C, 'src', name + '.html'); open(p, 'w').write(html); return p


def render(items):
    """items: (name, w, h, full_page)"""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        for n, w, h, full in items:
            pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=3)
            pg.goto('file://' + os.path.join(C, 'src', n + '.html')); pg.wait_for_timeout(350)
            pg.screenshot(path=os.path.join(C, 'png', n + '.png'), full_page=full); pg.close()
        b.close()


def sprite(herb, stage, foot_x, foot_y, unit=4, extra='', cls=''):
    """real still placed by its measured ink box (sprites.json `content`) so the ink's bottom-centre sits on the foot.
    unit = CSS px per art px (4 = +33%). Still files are 5 file px per art px."""
    m = SPRITES[herb] if not stage else SPRITES[herb]['stages'][stage]
    aw, ah = m['frameWidth'] / 5, m['frameHeight'] / 5
    c = m['content']; W, H = aw * unit, ah * unit
    left = foot_x - (c['left'] + c['right']) / 2 * W; top = foot_y - c['bottom'] * H
    name = herb + ('-' + stage if stage else '')
    return ('<img class="d2-px d2-abs %s" src="%s%s.png" style="left:%dpx;top:%dpx;width:%dpx;%s" alt="">'
            % (cls, STILL, name, round(left), round(top), round(W), extra), (round(foot_y - (c['bottom'] - c['top']) * H)))


def diamond(filled, size=10, col='var(--d2-gold-300)'):
    if filled:
        return '<i aria-hidden="true" style="display:inline-block;width:%dpx;height:%dpx;background:%s;clip-path:polygon(50%% 0,100%% 50%%,50%% 100%%,0 50%%)"></i>' % (size, size, col)
    return ('<i aria-hidden="true" style="display:inline-block;width:%dpx;height:%dpx;background:var(--d2-lav-300);'
            'clip-path:polygon(50%% 0,100%% 50%%,50%% 100%%,0 50%%,50%% 0,50%% 22%%,22%% 50%%,50%% 78%%,78%% 50%%,50%% 22%%)"></i>') % (size, size)


TICK = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 6 6" shape-rendering="crispEdges"><path fill="%s" d="M5 1h1v1H5zM4 2h1v1H4zM3 3h1v1H3zM2 4h1v1H2zM1 3h1v1H1zM0 2h1v1H0z"/></svg>'
