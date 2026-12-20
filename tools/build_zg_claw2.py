#!/usr/bin/env python3
"""Zombie Goth claw swipe v2 (V11.69): key Scarlett's green-screen clip (vidu-video-3603724584536322.mp4, 73 frames, 24 fps) into zombie-claw2-NN.webp.
Steps: extract frames (ffmpeg) -> key green by 'green minus the larger of red/blue' (soft edge) -> keep only her (largest shape; drops the 'Vidu AI' watermark) ->
despill (green capped at red/blue) -> ONE shared crop for every frame (so she never jitters between frames) + 12 px margin ->
same tone (x TONE) and glowing eyes as the walk (tools/glow_zg_eyes.py walk). Keeps every 2nd frame from 0 to 44 (23 frames) - the swipe is played in 720 ms in game.
Usage: build_zg_claw2.py <clip.mp4> <out_dir> [tone]     Prints the body-centre number for CLAW_BODY_ART_X in js/bosses/zombie-goth.js."""
import sys, os, glob, subprocess, tempfile, numpy as np
from PIL import Image
from scipy import ndimage as ndi
clip, out = sys.argv[1], sys.argv[2]; TONE = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
KEEP = list(range(0, 45, 2)) + [44]
KEEP = sorted(set(KEEP))
tmp = tempfile.mkdtemp(); subprocess.check_call(['ffmpeg', '-v', 'error', '-i', clip, '-vsync', '0', f'{tmp}/f%03d.png'])
def key(path):
    a = np.array(Image.open(path).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    alpha = 1 - np.clip((g - np.maximum(r, b) - 12) / 36, 0, 1)
    m = alpha > .5; lab, n = ndi.label(m); sz = ndi.sum(m, lab, range(1, n + 1)); k = int(np.argmax(sz)) + 1
    alpha = np.where(ndi.binary_dilation(lab == k, iterations=6), alpha, 0)
    gc = np.minimum(g, np.maximum(r, b) + 4)
    return np.dstack([r, gc, b, alpha * 255]).clip(0, 255).astype(np.uint8)
frames = {i: key(f'{tmp}/f{i + 1:03d}.png') for i in KEEP}
x0 = min(np.where(f[..., 3] > 20)[1].min() for f in frames.values()); x1 = max(np.where(f[..., 3] > 20)[1].max() for f in frames.values()) + 1
y0 = min(np.where(f[..., 3] > 20)[0].min() for f in frames.values()); y1 = max(np.where(f[..., 3] > 20)[0].max() for f in frames.values()) + 1
M = 12; files = []
for n, i in enumerate(KEEP, 1):
    f = frames[i][y0:y1, x0:x1].copy(); f[..., :3] = (f[..., :3].astype(np.float32) * TONE).clip(0, 255).astype(np.uint8)
    cv = Image.new('RGBA', (f.shape[1] + 2 * M, f.shape[0] + 2 * M), (0, 0, 0, 0)); cv.alpha_composite(Image.fromarray(f, 'RGBA'), (M, M))
    p = f'{out}/zombie-claw2-{n:02d}.webp'; cv.save(p, 'WEBP', quality=95, method=4); files.append(p)
subprocess.check_call([sys.executable, 'tools/glow_zg_eyes.py', 'walk'] + files)
cs = []
for p in files:
    b = np.array(Image.open(p).convert('RGBA'))[..., 3].astype(float); H, W = b.shape
    ys, xs = np.where(b > 40); r0 = int(ys.min() + (ys.max() - ys.min()) * .45); sub = b[r0:ys.max() + 1]
    cs.append(float((sub.sum(0) * np.arange(W)).sum() / sub.sum()) - W / 2)
print(len(files), 'frames', Image.open(files[0]).size, 'body centre (mean)', round(float(np.mean(cs)), 1), 'range', round(min(cs), 1), round(max(cs), 1))
