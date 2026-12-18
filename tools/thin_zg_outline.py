#!/usr/bin/env python3
"""Zombie Goth: take the black 'pen line' back off the claw and bite frames (V11.22, Scarlett: "get rid of the black outline").
tools/blacken_zg_edges.py darkened the outer ~3px of her silhouette to 30% brightness. This undoes that darkening on those pixels
(divides by 0.3), leaving her with the same soft edge her walk, hurt and idle frames have. Run ONCE per file (it is not idempotent).
Usage: thin_zg_outline.py [--strength 1.0] <file.webp> [...]"""
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
EDGE, GAP = 7, 13   # same numbers blacken_zg_edges.py used, so we find exactly the same pixels again
def fix(path, strength):
    im = Image.open(path).convert('RGBA'); a = np.asarray(im).astype(np.float32); al = a[..., 3]
    er = np.asarray(im.getchannel('A').filter(ImageFilter.MinFilter(EDGE))).astype(np.float32)
    band = (al > 0) & (er < 250)
    solid = ndi.binary_closing(np.pad(al > 128, GAP), structure=np.ones((GAP, GAP), bool))[GAP:-GAP, GAP:-GAP]
    solid = ndi.binary_fill_holes(solid)
    outer = solid & ~ndi.binary_erosion(solid, iterations=3)
    outer = ndi.binary_dilation(outer, iterations=1) & (al > 0)
    luma = .3 * a[..., 0] + .59 * a[..., 1] + .11 * a[..., 2]
    line = outer & band & (luma < 62)                       # the pen line was only ever painted on pixels that were not bright
    k = np.where(line, 1 + (1 / .3 - 1) * strength, 1.0)
    out = np.dstack([a[..., 0] * k, a[..., 1] * k, a[..., 2] * k, al]).clip(0, 255).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(path, 'WEBP', quality=95, method=4)
if __name__ == '__main__':
    args = sys.argv[1:]; s = 1.0
    if args and args[0] == '--strength': s = float(args[1]); args = args[2:]
    for p in args: fix(p, s)
    print('done', len(args))
