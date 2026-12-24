"""Pack Arabella's Walk and Intro clips (Scarlett's transparent 1440x1440 PNG frame folders) into game-ready sheets.

usage: python3 tools/build_arabella_extra.py ORIGINALS_DIR [out_dir]
  ORIGINALS_DIR holds SGwalk/ and the intro folder ("SG321Intro:Whipsitting", or the colon-free "SG321Intro_Whipsitting").
Writes walk-N.webp, intro-N.webp and adds "walk" and "intro" to atlas_data.json (same row format as omen/whip/hurt).
The frames are already transparent, so no keying is needed. Every 2nd frame (12 fps), half size.
Each clip gets a "groundY" list: where the boots touch the floor in each frame (original pixels from the anchor), so the sitting
part of the intro sits on the floor instead of floating.
"""
import sys, os, json, glob
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_arabella_assets as B

def load(folder, first, last):
    fs = sorted(glob.glob(os.path.join(folder, 'frame_*.png')))[first:last + 1]
    return np.stack([np.array(Image.open(f).convert('RGBA')) for f in fs])

def body_bottom(fr, minw=60):
    a = fr[..., 3] > 128
    rows = np.where(a.sum(1) >= minw)[0]
    return int(rows[-1]) + 1

if __name__ == '__main__':
    src = sys.argv[1]
    out_dir = sys.argv[2] if len(sys.argv) > 2 else 'assets/level3/arabella'
    intro_dir = next(p for p in (os.path.join(src, 'SG321Intro:Whipsitting'), os.path.join(src, 'SG321Intro_Whipsitting')) if os.path.isdir(p))
    atlas_path = os.path.join(out_dir, 'atlas_data.json')
    data = json.load(open(atlas_path))
    B.STEP = 2
    # WALK: frames 0-2 are her getting up from the floor; the loop proper is 3-60 (side view, walks to the RIGHT)
    walk = load(os.path.join(src, 'SGwalk'), 3, 60)
    ys = [body_bottom(f) for f in walk]
    gy = int(np.median(ys))
    xs = []
    for f in walk:
        c = np.where((f[..., 3] > 128).any(0))[0]; xs.append((c[0] + c[-1]) // 2)
    anc = (int(np.median(xs)), gy)
    print('walk anchor', anc, 'frames', len(walk))
    data['walk'] = B.pack('walk', walk, anc, out_dir)
    del walk
    # INTRO: sitting with her whip, stands up, whip raised. Anchor = the last (standing) frame; groundY says where the floor is in earlier frames
    intro = load(intro_dir, 0, 60)
    bots = np.array([body_bottom(f) for f in intro]); k = 5
    sm = np.array([np.median(bots[max(0, i - k):i + k + 1]) for i in range(len(bots))]).astype(int)
    last = intro[-1]; c = np.where((last[..., 3] > 128).any(0))[0]
    anc = (int((c[0] + c[-1]) // 2), int(sm[-1]))
    print('intro anchor', anc)
    d = B.pack('intro', intro, anc, out_dir)
    d['groundY'] = [int(sm[i] - anc[1]) for i in range(0, len(intro), B.STEP)]   # negative = floor is higher than the standing floor
    data['intro'] = d
    json.dump(data, open(atlas_path, 'w'))
