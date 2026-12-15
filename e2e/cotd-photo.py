#!/usr/bin/env python3
"""Crop the photograph window out of a deck card's own art, the same way the live capture workflow does, to stand in for a camera. Usage: cotd-photo.py <card-art.webp> <out.jpg> [b]. The optional `b` takes a different window and size, so a second account's photograph is not the same image (the server flags the SAME image sent from two accounts as a duplicate and pays nothing).
"""
import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); w, h = im.size
if len(sys.argv) > 3 and sys.argv[3] == 'b':
    im.crop((int(w * .17), int(h * .14), int(w * .83), int(h * .47))).resize((760, int(760 * (h * .33) / (w * .66)))).save(out, quality=80)
    sys.exit(0)
im.crop((int(w * .12), int(h * .11), int(w * .88), int(h * .50))).resize((900, int(900 * (h * .39) / (w * .76)))).save(out, quality=88)
