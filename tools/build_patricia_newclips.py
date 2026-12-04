#!/usr/bin/env python3
"""Key + pack the two new Patricia clips (dialogue-intro + re-keyed 3-2-1) into atlases,
using the same table format as tools/build_patricia_assets.py: [atlasX,atlasY,w,h,offX,offY].
"""
import sys, os, json, glob
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_erosion, gaussian_filter

MAX_W = 4096

def estimate_bg(folder, char_x_margin, nframes=6):
    files = sorted(glob.glob(folder + '/frame_*.png'))
    picks = files[::max(1, len(files)//nframes)][:nframes]
    cols = []
    for f in picks:
        arr = np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
        h, w, _ = arr.shape
        mask = np.ones((h, w), bool)
        x0, x1 = char_x_margin
        mask[:, x0:x1] = False
        cols.append(arr[mask])
    allpix = np.concatenate(cols, axis=0)
    return allpix.mean(axis=0)

def key_frame(im_rgb, bg_color, choke=0.42, blur=0.6, core_alpha=140, dilate_r=5, erode_r=1):
    arr = np.asarray(im_rgb).astype(np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    Rb, Gb, Bb = bg_color
    mx = np.maximum(r, b)
    excess = g - mx
    excess_bg = max(1.0, Gb - max(Rb, Bb))
    alpha = np.clip(1.0 - (excess / excess_bg), 0.0, 1.0)
    alpha = np.clip((alpha - choke) / max(1e-3, 1 - choke), 0.0, 1.0)
    if blur > 0:
        alpha = gaussian_filter(alpha, blur)
    eps = 1e-3
    a_safe = np.maximum(alpha, eps)
    fr = np.clip((r - (1 - alpha) * Rb) / a_safe, 0, 255)
    fg_ = np.clip((g - (1 - alpha) * Gb) / a_safe, 0, 255)
    fb = np.clip((b - (1 - alpha) * Bb) / a_safe, 0, 255)
    a255 = alpha * 255.0
    out = np.stack([fr, fg_, fb, a255], axis=-1)
    core = a255 > core_alpha
    core_e = binary_erosion(core, iterations=erode_r) if erode_r > 0 else core
    dilated = binary_dilation(core_e, iterations=dilate_r)
    out[..., 3] = np.where(dilated, out[..., 3], 0.0)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')

def build(raw_folder, anchor, out_name, out_dir, step=1, py_scale=1.0):
    bg = estimate_bg(raw_folder, (350, 1000))
    files = sorted(glob.glob(raw_folder + '/frame_*.png'))[::step]
    tiles = []
    for f in files:
        im = Image.open(f).convert('RGB')
        keyed = key_frame(im, bg)
        a = np.asarray(keyed.getchannel('A'))
        bb = Image.fromarray((a > 8).astype(np.uint8) * 255).getbbox()
        if bb is None:
            bb = (0, 0, 2, 2)
        bb = (max(0, bb[0]-2), max(0, bb[1]-2), min(keyed.width, bb[2]+2), min(keyed.height, bb[3]+2))
        crop = keyed.crop(bb)
        if py_scale != 1.0:
            crop = crop.resize((max(1, round(crop.width*py_scale)), max(1, round(crop.height*py_scale))), Image.LANCZOS)
        tiles.append((bb, crop))
    x = y = rowh = 0
    placed = []
    for bb, crop in tiles:
        if x + crop.width > MAX_W:
            x = 0
            y += rowh
            rowh = 0
        placed.append((x, y))
        x += crop.width + 2
        rowh = max(rowh, crop.height + 2)
    H = y + rowh
    W = max(p[0] + t[1].width for p, t in zip(placed, tiles))
    atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    table = []
    for (px, py), (bb, crop) in zip(placed, tiles):
        atlas.paste(crop, (px, py))
        table.append([px, py, crop.width, crop.height, bb[0]-anchor[0], bb[1]-anchor[1]])
    # store the python resize factor as 'scale' (purely a storage/crispness knob - the game's
    # runtime draw math multiplies offX/offY/width/height by renderScale/pack.scale, so this
    # cancels out for on-screen SIZE; it only changes how many real pixels are stored, same
    # convention as tools/build_patricia_assets.py).
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, 'pat-%s.webp' % out_name)
    atlas.save(out, 'WEBP', quality=92, alpha_quality=100, method=4)
    print('%-12s %3d frames atlas %dx%d (%.1f Mpx) %.0f KB' % (out_name, len(files), W, H, W*H/1e6, os.path.getsize(out)/1024), file=sys.stderr)
    return {'size': [W, H], 'scale': py_scale, 'frames': table}

if __name__ == '__main__':
    out_dir = sys.argv[1] if len(sys.argv) > 1 else '.'
    res = {}
    res['dialogue'] = build('introbackpack_raw', (710, 704), 'dialogue', out_dir, step=2, py_scale=0.85)
    res['intro'] = build('pat321_raw', (620, 685), 'intro', out_dir, step=2, py_scale=0.8)
    # V10.60: her second hurt-reaction clip (1ec652fe-hurtanimation.mp4) - extract raw frames to
    # hurtanim_raw/ first (ffmpeg -i hurtanimation.mp4 hurtanim_raw/frame_%04d.png), same as the
    # other two clips' *_raw/ folders.
    res['hurtm2'] = build('hurtanim_raw', (668, 711), 'hurtm2', out_dir, step=2, py_scale=0.8)
    with open('new_patricia_atlas_data.json', 'w') as fh:
        json.dump(res, fh, separators=(',', ':'))
    print('wrote new_patricia_atlas_data.json', file=sys.stderr)
