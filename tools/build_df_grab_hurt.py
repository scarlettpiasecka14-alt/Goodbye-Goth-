#!/usr/bin/env python3
"""Goodbye Goth - Devil's Fingers: pack the 18 Dec 2026 replacement clips (one-piece grab + hurt reaction).

Sources (from Scarlett, Vidu green-screen videos, 1280x720, 24 fps):
  devildfingersgrabfix.mp4 (145 frames, 6.04s) -> df_grab  (replaces df_grab_catch + df_grab_struggle)
  hurtreactiondf.mp4        (97 frames, 4.04s)  -> df_hurt  (new: she flinches when Olly hits her)
Steps (the raw frames are NOT committed, like the other Devil's Fingers clips):
  1. ffmpeg -i <clip>.mp4 -vsync 0 grab_%04d.png   (same for hurt_%04d.png)
  2. key out the green with distance-from-background-colour (soft edge, background colour un-mixed from edge pixels,
     Olly's green ground shadow dropped, the 'Vidu AI' watermark in the bottom-right corner wiped)
  3. run this script:  build_df_grab_hurt.py <repo_root> <keyed_grab_dir> <keyed_hurt_dir> [<keyed_death_dir> [<keyed_intro_dir>]

df_grab: every 2nd frame (73 packed frames, 12 fps at real speed). Packed index 0-27 = tentacle catches Olly and swings
  him into her, 28-35 = sealed cocoon, 36-72 = spits him out, he lands, sits up and stands. Anchor = (640, 684): x 640 is
  the middle of the 1280-wide video, y 684 is Olly's feet. Scale 0.6.
df_death (19 Dec: dfdeath.mp4, 97 frames): she thrashes, her tentacles droop and she turns to grey stone. Frames to ~78 are kept
  (every 2nd, 12 fps) plus the final still frame (40 packed frames); the code holds the last one.
df_hurt: the clip recoils (frames 1-21), holds a pose for about a second (21-41, nearly static) and relaxes (43-53+).
  Only the recoil, a short hold and the relax are kept (20 packed frames) so the flinch lasts about a second.
"""
import sys, os, json, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_devilsfingers_assets import pack, find_anchor

DEATH_SRC = list(range(0, 78, 2)) + [96]   # 0-based indexes into the keyed death frames: the thrash, droop and turn to stone (to ~frame 78), then the final still frame

HURT_SRC = list(range(0, 21, 2)) + [24, 30, 36] + list(range(42, 54, 2))   # 0-based indexes into the keyed hurt frames

if __name__ == '__main__':
    repo, grab_dir, hurt_dir = sys.argv[1:4]
    death_dir = sys.argv[4] if len(sys.argv) > 4 else None
    intro_dir = sys.argv[5] if len(sys.argv) > 5 else None
    D = os.path.join(repo, 'assets/characters/devilsfingers')
    data = json.load(open(os.path.join(D, 'atlas_data.json')))
    n = len(glob.glob(os.path.join(grab_dir, 'frame_*.png')))
    size, table = pack(grab_dir, list(range(0, n, 2)), 0.6, (640, 684), os.path.join(D, 'atlas/df_grab.webp'))
    data['df_grab'] = {'scale': 0.6, 'frames': table}
    print('df_grab', len(table), 'frames', size, file=sys.stderr)
    anchor = find_anchor(hurt_dir)
    size, table = pack(hurt_dir, HURT_SRC, 0.75, anchor, os.path.join(D, 'atlas/df_hurt.webp'))
    data['df_hurt'] = {'scale': 0.75, 'frames': table}
    print('df_hurt', len(table), 'frames', size, 'anchor', anchor, file=sys.stderr)
    if death_dir:
        anchor = find_anchor(death_dir)
        size, table = pack(death_dir, DEATH_SRC, 0.75, anchor, os.path.join(D, 'atlas/df_death.webp'))
        data['df_death'] = {'scale': 0.75, 'frames': table}
        print('df_death', len(table), 'frames', size, 'anchor', anchor, file=sys.stderr)
    if intro_dir:   # df_intro: devilsfingers321.mp4 (73 frames, 3.04s) = her 3-2-1 fight countdown, every 2nd frame (37 packed frames, 12 fps)
        n = len(glob.glob(os.path.join(intro_dir, 'frame_*.png')))
        anchor = find_anchor(intro_dir)
        size, table = pack(intro_dir, list(range(0, n, 2)), 0.75, anchor, os.path.join(D, 'atlas/df_intro.webp'))
        data['df_intro'] = {'scale': 0.75, 'frames': table}
        print('df_intro', len(table), 'frames', size, 'anchor', anchor, file=sys.stderr)
    for old in ('df_grab_catch', 'df_grab_struggle'):
        data.pop(old, None)
        p = os.path.join(D, 'atlas', old + '.webp')
        if os.path.exists(p): os.remove(p)
    json.dump(data, open(os.path.join(D, 'atlas_data.json'), 'w'), separators=(',', ':'))
