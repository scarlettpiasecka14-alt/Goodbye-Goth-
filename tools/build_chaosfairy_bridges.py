#!/usr/bin/env python3
"""Goodbye Goth - Sophia's four 'bridge' clips (Vidu 1280x720 green screen) -> atlases in assets/characters/chaosfairy/atlas.

  cfg_br_aim    hover -> side-on aim            (prompt 8)
  cfg_br_aimout aim -> hover after the shot     (prompt 9)
  cfg_br_up     hover -> bow overhead           (prompt 10a; played backwards for 'bow down')
  cfg_br_storm  hover -> storm spin -> hover    (prompt 11)

Same steps as build_chaosfairy_clips.py: crop (the Vidu logo is bottom-right, outside the box), chroma key + despill, every 2nd frame (12 fps in game),
scale so she matches the size of her other clips (NORM, measured by overlaying these clips' hover pose on her hover clip: 0.92), anchor = middle of her boots
on the clip's anchor frame (first frame for clips that START on the hover, last frame for the one that ENDS on it), packed into one WebP and written into atlas_data.json.

usage: build_chaosfairy_bridges.py <repo_root> <name> <mp4>
"""
import sys, os, json, subprocess, tempfile, glob
import numpy as np
from PIL import Image

BOX = (60, 0, 1090, 720)
NORM = 0.92
PACK_SCALE = 0.75   # atlas pixels per normalised px (her idle clips use 0.75 too); keeps the four files small
ALPHA_T = 12
MAX_W = 4096
STEP = 2
ANCHOR_FRAME = {'cfg_br_aim': 'first', 'cfg_br_aimout': 'last', 'cfg_br_up': 'first', 'cfg_br_storm': 'first'}

def key(img):
    a = np.array(img.convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    d = g - np.maximum(r, b)
    alpha = np.clip((62 - d) / 30.0, 0, 1)
    g2 = np.minimum(g, np.maximum(r, b) + 14)
    return Image.fromarray(np.dstack([r, g2, b, (alpha * 255).astype(np.uint8)]).astype(np.uint8), 'RGBA')

def main():
    repo, name, mp4 = sys.argv[1:4]
    tmp = tempfile.mkdtemp()
    subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, os.path.join(tmp, 'f_%03d.png')], check=True)
    files = sorted(glob.glob(os.path.join(tmp, 'f_*.png')))
    sel = files[0::STEP]
    if ANCHOR_FRAME[name] == 'last' and (len(files) - 1) % STEP: sel.append(files[-1])
    frames = [key(Image.open(f).convert('RGB').crop(BOX)) for f in sel]
    boxes = [im.getchannel('A').point(lambda v: 255 if v > ALPHA_T * 4 else 0).getbbox() for im in frames]
    ai = 0 if ANCHOR_FRAME[name] == 'first' else len(frames) - 1
    a0 = np.array(frames[ai].getchannel('A')) > ALPHA_T * 4
    y1 = boxes[ai][3]; ys, xs = np.where(a0[max(0, y1 - 45):y1, :])
    anchor = ((xs.mean() + BOX[0]) * NORM, (y1 + BOX[1]) * NORM)
    tiles = []
    for im, bb in zip(frames, boxes):
        bb = (max(0, bb[0] - 2), max(0, bb[1] - 2), min(im.width, bb[2] + 2), min(im.height, bb[3] + 2))
        c = im.crop(bb).resize((max(1, round((bb[2] - bb[0]) * NORM * PACK_SCALE)), max(1, round((bb[3] - bb[1]) * NORM * PACK_SCALE))), Image.LANCZOS)
        tiles.append((bb, c))
    x = y = rowh = 0; placed = []
    for bb, c in tiles:
        if x + c.width > MAX_W: x = 0; y += rowh; rowh = 0
        placed.append((x, y)); x += c.width + 2; rowh = max(rowh, c.height + 2)
    atlas = Image.new('RGBA', (max(p[0] + t[1].width for p, t in zip(placed, tiles)), y + rowh), (0, 0, 0, 0)); table = []
    for (px, py), (bb, c) in zip(placed, tiles):
        atlas.paste(c, (px, py))
        table.append([px, py, c.width, c.height, round((bb[0] + BOX[0]) * NORM - anchor[0], 2), round((bb[1] + BOX[1]) * NORM - anchor[1], 2)])
    base = os.path.join(repo, 'assets/characters/chaosfairy'); os.makedirs(os.path.join(base, 'atlas'), exist_ok=True)
    out = os.path.join(base, 'atlas', name + '.webp'); atlas.save(out, 'WEBP', quality=82, alpha_quality=100, method=4)
    jp = os.path.join(base, 'atlas_data.json'); res = json.load(open(jp))
    res[name] = {'size': list(atlas.size), 'scale': PACK_SCALE, 'anchor': [round(anchor[0]), round(anchor[1])], 'src_frames': [0, len(files) - 1, STEP], 'frames': table}
    json.dump(res, open(jp, 'w'), separators=(',', ':'))
    print('%s: %d frames, atlas %dx%d, %.0f KB' % (name, len(tiles), atlas.width, atlas.height, os.path.getsize(out) / 1024), file=sys.stderr)

main()
