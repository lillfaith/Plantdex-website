"""Generate screen / print / card FIXTURES for src/lib/screen-signal.test.ts.

These are SYNTHETIC photographing-like transforms of the repo's own field photos (field/*.jpg) and card art
(public/cards/*.webp). They are NOT real photographs of screens: the report says so, and real-device numbers
come from docs/release/integrity/real-device-checklist.md. Deterministic (fixed seeds).

    python3 scripts/build_screen_fixtures.py
"""
import glob, os
import numpy as np
from PIL import Image, ImageFilter

OUT = "src/lib/fixtures/screen-signal"
os.makedirs(OUT, exist_ok=True)
W = 1024  # work at the size prepareImage emits, then store at 512
rng = np.random.default_rng(7)
photos = sorted(glob.glob("field/spec-*/*.jpg"))
SRC = [photos[i] for i in (0, 4, 7, 10, 13, 16, 19, 22)]

def load(path, box):
    im = Image.open(path).convert("RGB"); im.thumbnail(box); return im

def finish(arr, name, noise=3.0, blur=0.7):
    im = Image.fromarray(np.clip(arr + rng.normal(0, noise, arr.shape), 0, 255).astype(np.uint8))
    im = im.filter(ImageFilter.GaussianBlur(blur))
    im.thumbnail((512, 512), Image.LANCZOS)
    im.save(f"{OUT}/{name}.jpg", quality=80)

def grid(h, w, period, tilt):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u = x * np.cos(tilt) + y * np.sin(tilt)
    v = -x * np.sin(tilt) + y * np.cos(tilt)
    ch = [0.78 + 0.22 * np.cos(2 * np.pi * (u / period + k / 3.0)) for k in range(3)]
    row = 0.9 + 0.1 * np.cos(2 * np.pi * v / (period * 3))
    return np.stack(ch, -1) * row[..., None]

def glare(h, w, cx, cy, r, strength):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    g = np.clip(1 - np.hypot((x - cx) / r, (y - cy) / (r * 0.6)), 0, 1) ** 1.2
    return g[..., None] * strength

def screen(i, path, kind):
    h, w = 768, W
    src = load(path, (int(w * (0.72 if kind == "laptop" else 1.0)), int(h * (0.72 if kind == "laptop" else 1.0))))
    canvas = np.full((h, w, 3), 14.0 if kind == "laptop" else 0.0, np.float32)
    sw, sh = src.size
    if kind == "phone":
        src = src.resize((w, h)); sw, sh = w, h
    x0, y0 = (w - sw) // 2, (h - sh) // 2
    canvas[y0:y0 + sh, x0:x0 + sw] = np.asarray(src, np.float32) * 0.92
    period = [2.4, 2.9, 3.3, 3.7][i % 4]
    g = grid(h, w, period, 0.05 * (i % 3 - 1))
    mask = np.zeros((h, w, 1), np.float32); mask[y0:y0 + sh, x0:x0 + sw] = 1
    canvas = canvas * (1 - mask) + canvas * g * mask * 1.1
    canvas += glare(h, w, w * (0.2 + 0.15 * (i % 4)), h * 0.3, w * 0.22, 150 if i % 2 else 95)
    finish(canvas, f"screen-{kind}-{i}", noise=3.5, blur=0.8)

def halftone(i, path):
    h, w = 768, W
    src = load(path, (int(w * 0.9), int(h * 0.9)))
    g = np.asarray(src.convert("L"), np.float32) / 255
    sw, sh = src.size
    cell = [5.0, 6.0, 7.0][i % 3]
    y, x = np.mgrid[0:sh, 0:sw].astype(np.float32)
    a = np.pi / 4
    u = (x * np.cos(a) + y * np.sin(a)) / cell
    v = (-x * np.sin(a) + y * np.cos(a)) / cell
    screen_pat = (np.cos(2 * np.pi * u) + np.cos(2 * np.pi * v)) / 4 + 0.5
    ink = (g < screen_pat * 0.95 + 0.02).astype(np.float32)
    col = np.asarray(src, np.float32)
    dots = 245 - (1 - ink)[..., None] * 0 - ink[..., None] * 0
    page = np.where(ink[..., None] > 0.5, col * 0.55, 238.0 * np.ones_like(col))
    canvas = np.full((h, w, 3), [226, 222, 205], np.float32)
    x0, y0 = (w - sw) // 2, (h - sh) // 2
    canvas[y0:y0 + sh, x0:x0 + sw] = page
    shade = np.linspace(0.85, 1.0, w)[None, :, None]
    finish(canvas * shade, f"print-{i}", noise=4.0, blur=1.0)

def card(i, path):
    h, w = 768, W
    art = Image.open(path).convert("RGB")
    ch = int(h * [0.82, 0.9, 0.7, 0.78][i % 4]); cw = int(art.width * ch / art.height)
    art = art.resize((cw, ch), Image.LANCZOS).rotate([-5, 4, 0, 7][i % 4], expand=True, fillcolor=(0, 0, 0))
    bg = [(150, 120, 90), (205, 205, 205), (60, 70, 60), (235, 230, 220)][i % 4]
    canvas = np.full((h, w, 3), bg, np.float32)
    ax, ay = (w - art.width) // 2, (h - art.height) // 2
    a = np.asarray(art, np.float32)
    region = canvas[ay:ay + art.height, ax:ax + art.width]
    m = (a.sum(-1, keepdims=True) > 0).astype(np.float32)[: region.shape[0], : region.shape[1]]
    canvas[ay:ay + art.height, ax:ax + art.width] = region * (1 - m) + a[: region.shape[0], : region.shape[1]] * m * 0.93
    finish(canvas, f"card-{i}", noise=3.0, blur=0.8)

for i, p in enumerate(SRC):
    screen(i, p, "laptop" if i % 2 == 0 else "phone")
    halftone(i, p)
for i, p in enumerate(sorted(glob.glob("public/cards/*.webp"))[3:50:6][:8]):
    card(i, p)
print(len(os.listdir(OUT)), "fixtures")
