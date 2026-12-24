"""Star Blast clip (Scarlett's Vidu re-do, 23 Dec): key it, finish the cut-off boots with soles, pack as the 'omen' atlas.

usage: python3 tools/build_arabella_omen.py STARBLAST.mp4 [out_dir]
The video ends at the middle of her boots, so each boot is continued downwards (the bottom strip mirrored
and darkened) and given a chunky platform sole. The Vidu logo corner is wiped.
"""
import sys, os, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arabella_key as K, build_arabella_assets as B
from scipy import ndimage as ndi

EXT, SOLE = 34, 16      # px of boot continued, px of sole (video pixels)

def finish_soles(frames):
    n, H, W, _ = frames.shape
    f0 = frames[0].astype(np.float32)
    bottom = f0[H-6:H]
    px = bottom.mean(0)
    red = (px[:, 0] > 1.5 * px[:, 2] + 25) & (px[:, 0] > 70)           # red cape tatters, not boot
    dark = (bottom[..., 3].min(0) > 200) & ~red
    dark = ndi.binary_closing(dark, iterations=5)
    dark = ndi.binary_opening(dark, iterations=3)
    lab, k = ndi.label(dark)
    boots = [np.where(lab == i)[0] for i in range(1, k+1) if (lab == i).sum() > 12]
    print('boots x ranges', [(x.min(), x.max()) for x in boots])
    out = np.zeros((n, H + EXT + SOLE, W, 4), np.uint8); out[:, :H] = frames
    for xs in boots:
        x0, x1 = xs.min() + 3, xs.max() + 1 - 3
        w = x1 - x0
        for i in range(n):
            fr = out[i]
            for r in range(EXT):                      # mirrored continuation, fading to dark
                src = H - 1 - (r % 30)
                row = fr[src, x0:x1].astype(np.float32)
                t = r / EXT
                row[..., :3] *= (1 - .55 * t)
                row[..., 3] = np.where(fr[H-1, x0:x1, 3] > 128, 255, 0)
                fr[H + r, x0:x1] = row.round().astype(np.uint8)
            for r in range(SOLE):                     # platform sole, slightly wider, rounded corners
                inset = int(round(max(0, 5 - r * 1.2))) if r < 4 else (int(round(max(0, (r - SOLE + 5) * 1.4))) if r > SOLE - 5 else 0)
                xa, xb = x0 - 4 + inset, x1 + 4 - inset
                shade = 12 + (10 if r < 2 else 0) - (8 if r > SOLE - 4 else 0)
                fr[H + EXT + r, xa:xb] = (shade + 6, shade, shade + 10, 255)
    return out

if __name__ == '__main__':
    src = sys.argv[1]
    out_dir = sys.argv[2] if len(sys.argv) > 2 else 'assets/level3/arabella'
    fr = np.stack([K.key_frame(f) for f in K.read_frames(src)])
    fr[:, 640:, 1050:] = 0
    fr = finish_soles(fr)
    anc = B.anchor_of(fr[0])
    print('anchor', anc)
    for old in os.listdir(out_dir):
        if old.startswith('omen'): os.remove(os.path.join(out_dir, old))
    d = B.pack('omen', fr, anc, out_dir)
    d['feetCutOffInVideo'] = False
    atlas = json.load(open(os.path.join(out_dir, 'atlas_data.json')))
    atlas['omen'] = d
    json.dump(atlas, open(os.path.join(out_dir, 'atlas_data.json'), 'w'))
    Image.fromarray(fr[0]).save('/tmp/sb/f0.png')
