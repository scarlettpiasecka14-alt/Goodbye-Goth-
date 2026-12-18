#!/usr/bin/env python3
"""Goodbye Goth - Sophia's Vidu green-screen clips -> atlases in assets/characters/chaosfairy/atlas.

Clips (name: source mp4, box round her, source frames kept, step):
  cfg_fly          CFfly.mp4                    1280x720  her flight on vanish / reappear
  cfg_hurt         sophia lightly hurt.mp4      1920x1080 light hit stagger
  cfg_hurt_heavy   CFhurtreactionheavy.mp4      1920x1080 heavy hit stagger
  cfg_321          sophia321fight.mp4           1920x1080 her fight countdown (giggle + fairy-dust flick)

Steps (all done here, once, before the game ships; the mp4s themselves are not in the repo):
 1. the chosen frames are cut to a box round her
    (the Vidu logo sits bottom-right, outside the box, so it never reaches the game);
 2. OPTIONAL AI upscale x4 with Real-ESRGAN's small "realesr-animevideov3" network (--sr weights.pth, needs torch).
    This is what sharpens the 720p clip (cfg_fly). The 1080p clips already have more pixels than the game can show, so they skip it;
 3. chroma key on the sharpened frame (green screen -> transparent, edge green removed);
 4. the frames are normalised to the same size as her idle clip, packed into one WebP atlas and written into atlas_data.json
    under 'cfg_fly' (same [x, y, w, h, offX, offY] table as her other clips, anchored on her boots).

usage: build_chaosfairy_clips.py <repo_root> <clip name> <mp4> [--sr /path/realesr-animevideov3.pth]   e.g. ... . cfg_hurt "sophia lightly hurt.mp4"
"""
import sys, os, json, subprocess, tempfile, glob
import numpy as np
from PIL import Image

# name: (box x0,y0,x1,y1 round her, first source frame, last source frame, step, how the size is matched to her idle clip)
CLIPS = {
    'cfg_fly':        ((230, 0, 980, 700),  0, 60, 2, 'median'),    # 31 frames at 12 fps
    'cfg_hurt':       ((320, 0, 1620, 1080), 0, 36, 3, 'first'),    # 13 frames, played at 12 fps = 1.5x speed (a brisk flinch)
    'cfg_hurt_heavy': ((320, 0, 1620, 1080), 0, 54, 3, 'first'),    # 19 frames
    'cfg_321':        ((480, 0, 1720, 1080), 0, 82, 2, 'first'),    # 42 frames = 3.4 s real time
    'cfg_half':       ((640, 0, 1800, 1080), 0, 120, 2, 'first'),   # 61 frames = 5.1 s real time: her half-health moment (her voice line starts 1.85 s in)
}
LOGO = (1640, 980, 1920, 1080)   # where the Vidu logo sits in the 1920x1080 clips; this block is made transparent after keying so it can never show
IDLE_FIG_H = 643                # median height of her idle clip's frames in normalised px (see atlas_data.json)
PACK_SCALE = 1.0                # atlas pixels per normalised px. Her idle atlas uses 0.75; this one is sharper since the source is upscaled
ALPHA_T = 12
MAX_W = 4096

def sr_model(weights):
    import torch
    from torch import nn
    class SRVGGNetCompact(nn.Module):          # Real-ESRGAN's compact video network (4x)
        def __init__(s, nf=64, nc=16, up=4):
            super().__init__(); s.up = up
            s.body = nn.ModuleList([nn.Conv2d(3, nf, 3, 1, 1), nn.PReLU(num_parameters=nf)])
            for _ in range(nc): s.body += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(num_parameters=nf)]
            s.body.append(nn.Conv2d(nf, 3 * up * up, 3, 1, 1)); s.ps = nn.PixelShuffle(up)
        def forward(s, x):
            o = x
            for l in s.body: o = l(o)
            return s.ps(o) + nn.functional.interpolate(x, scale_factor=s.up, mode='nearest')
    m = SRVGGNetCompact(); m.load_state_dict(torch.load(weights, map_location='cpu')['params']); m.eval()
    def run(img):
        x = torch.from_numpy(np.array(img.convert('RGB'))).permute(2, 0, 1).float().div(255)[None]
        with torch.no_grad(): y = m(x)
        return Image.fromarray((y[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255 + .5).astype(np.uint8))
    return run

def key(img):
    """green screen -> RGBA. alpha from how much greener than red/blue a pixel is; edge pixels get the green leak removed."""
    a = np.array(img.convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    d = g - np.maximum(r, b)                                  # about +100 on the screen, near 0 or below on her
    alpha = np.clip((62 - d) / 30.0, 0, 1)
    g2 = np.minimum(g, np.maximum(r, b) + 14)                 # despill: never let green sit far above red/blue
    out = np.dstack([r, g2, b]).astype(np.uint8)
    return Image.fromarray(np.dstack([out, (alpha * 255).astype(np.uint8)]), 'RGBA')

def main():
    repo, name, mp4 = sys.argv[1], sys.argv[2], sys.argv[3]
    BOX, FIRST, LAST, STEP, MATCH = CLIPS[name]
    sr = sr_model(sys.argv[sys.argv.index('--sr') + 1]) if '--sr' in sys.argv else None
    tmp = tempfile.mkdtemp()
    subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, os.path.join(tmp, 'f_%03d.png')], check=True)
    files = sorted(glob.glob(os.path.join(tmp, 'f_*.png')))
    sel = files[FIRST:LAST + 1:STEP]
    k = 4 if sr else 1
    frames = []
    for f in sel:
        im = Image.open(f).convert('RGB').crop(BOX)
        if sr: im = sr(im)
        kf = key(im)
        if im.width // k > 1500 or (BOX[2] - BOX[0]) // 1 > 1000:   # 1080p clips: blank the Vidu logo (it overlaps the box on the right clips)
            ax = np.array(kf); x0, y0 = (LOGO[0] - BOX[0]) * k, (LOGO[1] - BOX[1]) * k
            ax[max(0, y0):, max(0, x0):, 3] = 0; kf = Image.fromarray(ax, 'RGBA')
        frames.append(kf)
    boxes = []
    for im in frames:
        bb = im.getchannel('A').point(lambda v: 255 if v > ALPHA_T * 4 else 0).getbbox()
        boxes.append(bb)
    figh = float(np.median([(bb[3] - bb[1]) / k for bb in boxes])) if MATCH == 'median' else (boxes[0][3] - boxes[0][1]) / k
    norm = IDLE_FIG_H / figh                                  # so she is the same size as in her idle clip
    # anchor = middle of her boots on frame 0 (lowest 45 source px of the figure), in normalised px
    a0 = np.array(frames[0].getchannel('A')) > ALPHA_T * 4
    y1 = boxes[0][3]; ys, xs = np.where(a0[max(0, y1 - 45 * k):y1, :])
    anchor = ((xs.mean() / k + BOX[0]) * norm, (y1 / k + BOX[1]) * norm)
    tiles = []
    for im, bb in zip(frames, boxes):
        bb = (max(0, bb[0] - 2 * k), max(0, bb[1] - 2 * k), min(im.width, bb[2] + 2 * k), min(im.height, bb[3] + 2 * k))
        s = PACK_SCALE * norm / k
        c = im.crop(bb).resize((max(1, round((bb[2] - bb[0]) * s)), max(1, round((bb[3] - bb[1]) * s))), Image.LANCZOS)
        tiles.append((bb, c))
    x = y = rowh = 0; placed = []
    for bb, c in tiles:
        if x + c.width > MAX_W: x = 0; y += rowh; rowh = 0
        placed.append((x, y)); x += c.width + 2; rowh = max(rowh, c.height + 2)
    atlas = Image.new('RGBA', (max(p[0] + t[1].width for p, t in zip(placed, tiles)), y + rowh), (0, 0, 0, 0)); table = []
    for (px, py), (bb, c) in zip(placed, tiles):
        atlas.paste(c, (px, py))
        table.append([px, py, c.width, c.height, round(((bb[0] / k + BOX[0]) * norm) - anchor[0], 2), round(((bb[1] / k + BOX[1]) * norm) - anchor[1], 2)])
    base = os.path.join(repo, 'assets/characters/chaosfairy'); os.makedirs(os.path.join(base, 'atlas'), exist_ok=True)
    out = os.path.join(base, 'atlas', name + '.webp'); atlas.save(out, 'WEBP', quality=88, alpha_quality=100, method=4)
    jp = os.path.join(base, 'atlas_data.json'); res = json.load(open(jp))
    res[name] = {'size': list(atlas.size), 'scale': PACK_SCALE, 'anchor': [round(anchor[0]), round(anchor[1])], 'src_frames': [0, LAST, STEP], 'frames': table}
    json.dump(res, open(jp, 'w'), separators=(',', ':'))
    print('%s: %d frames, norm %.3f, atlas %dx%d, %.0f KB' % (name, len(tiles), norm, atlas.width, atlas.height, os.path.getsize(out) / 1024), file=sys.stderr)

main()
