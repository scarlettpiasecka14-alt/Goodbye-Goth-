# The Lens of Desire (Level 5 curiosity): turns Scarlett's five pictures into game files in assets/items/lens-of-desire/. Nothing is redrawn.
#   python3 tools/build_lens_art.py <camera.png> <glow.png> <blank.png> <olly.png> <tom.png>
# - The camera arrived with the grey and white checks painted in, so they are cut away here (including the holes inside the strap and its rings).
# - The blank Polaroid is lined up with each photo's frame, so a photo can develop without its edges moving.
import os, sys
import cv2, numpy as np
from PIL import Image
OUT = 'assets/items/lens-of-desire/'
cam, glow, blank, olly, tom = sys.argv[1:6]
os.makedirs(OUT, exist_ok=True)

def save(rgba, name, width):   # shrink with the edge colours weighted by transparency, so no pale fringe appears
    f = rgba.astype(np.float32); a = f[:, :, 3:] / 255
    size = (width, round(rgba.shape[0] * width / rgba.shape[1]))
    pm = cv2.resize(np.dstack([f[:, :, :3] * a, a]), size, interpolation=cv2.INTER_AREA)
    out = np.dstack([pm[:, :, :3] / np.maximum(pm[:, :, 3:], 1e-4), pm[:, :, 3:] * 255])
    Image.fromarray(np.clip(out + .5, 0, 255).astype(np.uint8)).save(OUT + name + '.webp', quality=90, method=6)

def cut_camera(path):
    im = np.array(Image.open(path).convert('RGB'))
    lo, hi = im.min(2).astype(int), im.max(2).astype(int)
    checks = ((hi - lo < 10) & (lo > 215)).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(checks, connectivity=4)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    # holes = big enclosed patches out by the strap; the pale highlights on the lens and gold are smaller or nearer the middle, and stay
    holes = {i for i in range(1, n) if stats[i, 4] > 900 and (stats[i, 0] < 240 or stats[i, 0] > 1290)}
    bg = np.isin(lab, list(edge | holes)).astype(np.uint8)
    # the 3 px next to the cut are the dark outline blended with the checks: work out how much is outline, and make that part dark instead of grey
    near = (cv2.dilate(bg, np.ones((7, 7), np.uint8)) > 0) & (bg == 0)
    alpha = np.where(bg > 0, 0., 1.); dark = np.array([22., 12., 20.])
    lum = im.mean(2); mix = np.clip((240 - lum) / (240 - 45), 0, 1)
    alpha[near] = mix[near]
    rgb = im.astype(np.float32); soft = near & (alpha < .98); rgb[soft] = np.minimum(rgb[soft], 0) + dark
    return np.dstack([rgb, alpha * 255]).astype(np.uint8)

def rgba(path): return np.array(Image.open(path).convert('RGBA'))
def corners(im):
    c = max(cv2.findContours((im[:, :, 3] > 128).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0], key=cv2.contourArea)
    q = cv2.approxPolyDP(cv2.convexHull(c), 25, True).reshape(-1, 2).astype(np.float32)
    assert len(q) == 4
    q = q[np.argsort(q[:, 1])]; top, bottom = q[:2], q[2:]   # top left, top right, bottom right, bottom left
    return np.array([*top[np.argsort(top[:, 0])], *bottom[np.argsort(-bottom[:, 0])]], np.float32)

save(cut_camera(cam), 'camera', 768)
g = rgba(glow).copy(); g[:, :, 3][g[:, :, 3] < 6] = 0   # drop the invisible dust round the glow
save(g, 'glow', 768)
b = rgba(blank)
for path, name in ((olly, 'olly'), (tom, 'tom')):
    p = rgba(path)
    warp = cv2.getPerspectiveTransform(corners(b), corners(p))
    save(p, 'photo-' + name, 900)
    save(cv2.warpPerspective(b, warp, (p.shape[1], p.shape[0]), flags=cv2.INTER_AREA), 'blank-' + name, 900)
