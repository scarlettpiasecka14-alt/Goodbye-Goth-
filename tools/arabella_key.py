"""Soft green-screen keying for Arabella's clips (effects can be semi-transparent).

For each frame:
 1. estimate the local green background (smooth, from pixels that are clearly green),
 2. alpha = green used up OR red/blue light added, compared with the bare background,
 3. un-mix: F = (P - (1-a)*B) / a, so glows keep their true red instead of a green-tinted fringe,
 4. clamp any leftover green (g <= max(r,b)).
Returns float-free uint8 RGBA arrays.
"""
import numpy as np, subprocess
from PIL import Image
from scipy import ndimage as ndi

W, H = 1280, 720

def read_frames(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                       capture_output=True, check=True)
    a = np.frombuffer(p.stdout, np.uint8)
    return a.reshape(-1, H, W, 3)

def bg_estimate(f):
    """Smooth background colour (H,W,3 float) from pixels that look like bare green."""
    x = f.astype(np.float32)
    k = x[..., 1] - np.maximum(x[..., 0], x[..., 2])
    ref = np.percentile(k, 90)
    m = (k > 0.85 * ref).astype(np.float32)
    # erode so glow edges / hair fringes are not treated as background
    m = ndi.binary_erosion(m > 0, iterations=3).astype(np.float32)
    s = 8
    small = x[::s, ::s]; ms = m[::s, ::s]
    num = np.stack([ndi.gaussian_filter(small[..., c] * ms, 5) for c in range(3)], -1)
    den = ndi.gaussian_filter(ms, 5)[..., None]
    glob = (x * m[..., None]).sum((0, 1)) / max(m.sum(), 1)
    bg = np.where(den > 1e-3, num / np.maximum(den, 1e-3), glob)
    # far from any known background: blend toward global colour
    w = np.clip(den / 0.05, 0, 1)
    bg = bg * w + glob * (1 - w)
    up = np.stack([ndi.zoom(bg[..., c], s, order=1)[:H, :W] for c in range(3)], -1)
    return up

def key_frame(f, lo=0.06, hi=0.97):
    x = f.astype(np.float32)
    B = bg_estimate(f)
    # alpha from two clues: the screen's green got used up (dark / red things), or red/blue light
    # was added on top of it (glows, sparks, the white skull). Glows are light, not paint, so the
    # old "greenness only" test left an olive halo.
    a_g = (B[..., 1] - x[..., 1]) / np.maximum(B[..., 1] - 20, 40)
    rise = np.maximum(x[..., 0] - B[..., 0], x[..., 2] - B[..., 2])
    a_d = rise / 150.0
    # solid things (skin, cloth) that are far from the screen colour but not 'darker/redder' enough:
    # the classic greenness test is right for them, but it over-counts faint glow, so it is
    # faded in only once the pixel is clearly different from the background.
    k = x[..., 1] - np.maximum(x[..., 0], x[..., 2])
    kb = np.maximum(B[..., 1] - np.maximum(B[..., 0], B[..., 2]), 20)
    a_k = np.clip(1 - k / kb, 0, 1)
    dist = np.sqrt(((x - B) ** 2).sum(-1))
    s = np.clip((dist - 85) / 25.0, 0, 1)
    # yellow-green pixels are the screen lit up by a red glow, not a solid object (skin is orange/pink)
    yg = (x[..., 1] > 0.72 * x[..., 0]) & (x[..., 2] < 0.75 * x[..., 1])
    s = np.where(yg, 0.0, s)
    a = np.clip(np.maximum(np.maximum(a_g, a_d), a_k * s), 0, 1)
    a = np.clip((a - lo) / (hi - lo), 0, 1)
    ae = a[..., None]
    F = (x - (1 - ae) * B) / np.maximum(ae, 0.03)
    F = np.clip(F, 0, 255)
    mx = np.maximum(F[..., 0], F[..., 2])
    F[..., 1] = np.minimum(F[..., 1], mx)          # kill leftover green
    # semi-transparent bits (sparks, glow) should be red, not orange: pull green down there
    mn = np.minimum(F[..., 0], F[..., 2])
    cap = mn + 0.2 * (mx - mn)
    F[..., 1] = np.where(a < 0.9, np.minimum(F[..., 1], cap), F[..., 1])
    F[a < 0.03] = 0
    return np.dstack([F, a * 255]).round().astype(np.uint8)
