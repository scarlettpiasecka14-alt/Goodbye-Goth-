"""Evil Olly's possession clip (Scarlett's Vidu clip, 23 Dec): key it and pack it as the 'evil' atlas.
usage: python3 tools/build_arabella_evil.py EVIL_OLLY.mp4 [out_dir]   (the Vidu logo corner is wiped)"""
import sys, os, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arabella_key as K, build_arabella_assets as B

if __name__ == '__main__':
    src = sys.argv[1]; out_dir = sys.argv[2] if len(sys.argv) > 2 else 'assets/level3/arabella'
    fr = np.stack([K.key_frame(f) for f in K.read_frames(src)])
    fr[:, 640:, 1050:] = 0
    anc = B.anchor_of(fr[0]); a = fr[0][..., 3] > 40; ys = np.where(a.any(1))[0]
    print('anchor', anc, 'figure height px', ys[-1] - ys[0], 'frames', len(fr))
    for old in os.listdir(out_dir):
        if old.startswith('evil'): os.remove(os.path.join(out_dir, old))
    d = B.pack('evil', fr, anc, out_dir); d['figureH'] = int(ys[-1] - ys[0])
    atlas = json.load(open(os.path.join(out_dir, 'atlas_data.json'))); atlas['evil'] = d
    json.dump(atlas, open(os.path.join(out_dir, 'atlas_data.json'), 'w'))
