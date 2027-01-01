# TikTok Goth (Level 5 boss): Scarlett's two charger pictures -> assets/characters/tiktok/charger-{on,off,broken}.webp, all the same size with their bases lined up, so swapping them never jumps.
# The broken picture came with a checkerboard painted in instead of see-through, so that is cut away here. "off" is the working one with its blue lights out.
# Run: python3 tools/build_tiktok_charger.py working.png broken.png assets/characters/tiktok
import sys, numpy as np, cv2
from PIL import Image
OUT_H, PAD = 640, 12
def cut(path):
    a = np.array(Image.open(path)); 
    if a.shape[2] == 4: return a
    f = a.astype(np.float32); lo, hi = f.min(2), f.max(2); bg = ((lo > 205) & (hi - lo < 14)).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(bg, connectivity=4)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}; out = np.isin(lab, list(edge))
    near = cv2.dilate(out.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool) & ~out      # the soft edge: a black outline blended into the checks
    alpha = np.where(out, 0, 255).astype(np.float32); alpha[near] = np.clip((236 - lo[near]) / 200, 0, 1) * 255; k = np.maximum(alpha / 255, .02)[..., None]
    rgb = np.where(near[..., None], np.clip((f - 240 * (1 - k)) / k, 0, 255), f); return np.dstack([rgb, alpha]).astype(np.uint8)
def solid(a): ys, xs = np.where(a[..., 3] > 200); return ys.min(), ys.max(), ys, xs
def place(a, size, k=None):
    top, bot, ys, xs = solid(a); base = xs[ys > bot - .05 * (bot - top)]; mid = (base.min() + base.max()) / 2; k = (OUT_H - 2 * PAD) / (bot - top); f = a.astype(np.float32); f[..., :3] *= f[..., 3:] / 255
    f = cv2.warpAffine(f, np.float32([[k, 0, size / 2 - mid * k], [0, k, OUT_H - PAD - bot * k]]), (size, OUT_H), flags=cv2.INTER_AREA); al = f[..., 3:]; return np.dstack([(f[..., :3] * 255 / np.maximum(al, 1)).clip(0, 255), al]).astype(np.uint8)
if __name__ == '__main__':
    on, broken = (place(cut(p), 300) for p in sys.argv[1:3]); f = on.astype(np.float32); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    blue = np.clip((b - r - 55) / 70, 0, 1)[..., None]; dark = np.float32([40, 54, 86]) * (.5 + .5 * (f[..., :3].max(2, keepdims=True) / 255)); off = f.copy(); off[..., :3] = f[..., :3] * (1 - blue) + dark * blue
    for name, a in (('on', on), ('off', off.astype(np.uint8)), ('broken', broken)): Image.fromarray(a).save(f'{sys.argv[3]}/charger-{name}.webp', quality=92, method=6)
