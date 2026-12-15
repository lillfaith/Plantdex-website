#!/usr/bin/env python3
"""Crop the photograph window out of a deck card's own art, the same way the live capture workflow does, to stand in for a camera. Usage: cotd-photo.py <card-art.webp> <out.jpg>"""
import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); w, h = im.size
im.crop((int(w * .12), int(h * .11), int(w * .88), int(h * .50))).resize((900, int(900 * (h * .39) / (w * .76)))).save(out, quality=88)
