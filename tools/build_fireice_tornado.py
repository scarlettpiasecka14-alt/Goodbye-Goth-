# Tornado builder (31 Dec): Scarlett's flat fire and ice picture -> a turning funnel, 24 pictures of its front half and 24 of its back half in one sheet.
# Run: python3 tools/build_fireice_tornado.py swirl.png assets/characters/fireice
# N, WIDE, TALL, the radius line and TILT set how many pictures, how big, how wide at each height and how far we look down into it.
import sys, json, cv2, numpy as np
from PIL import Image
N, COLS, WIDE, TALL, SS, TILT = 24, 9, 448, 570, 2, .17
radius = lambda h: 88 + 120 * np.clip(h, 0, 1) ** 1.6              # h = 0 at the floor, 1 at the top
a = np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32); H, W = a.shape[:2]
# the flames climb across the picture, so its two edges do not meet: slide the right-hand side down until each streak runs into the same streak on the left
xx, yy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
for x0, y0, y1, hw in ((1290, 333, 333, 75), (1400, 431, 431, 45), (1290, 800, 905, 85)):   # three ice streaks have nothing to join: they end in a point instead of a cut
    t = np.clip((xx - x0) / (W - 1 - x0), 0, 1); yc = y0 + (y1 - y0) * t; near = np.abs(yy - yc) < hw * 1.3; blue = a[..., 2] >= a[..., 0] - 12
    a[..., 3] *= np.where(near & blue & (t > 0), np.clip((hw * 1.15 * (1 - t) - np.abs(yy - yc)) / 3, 0, 1), 1)
right = np.interp(yy[:, 0], [0, 439, 635, 760, 1023], [-284, 155, 539, 720, 983]).astype(np.float32)[:, None]; u = xx / (W - 1)
pm = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]]); flat = cv2.remap(pm, xx, yy * (1 - u) + right * u, cv2.INTER_LINEAR, borderValue=0)
m = np.clip((u - .93) / .07, 0, 1)[..., None]; m = m * m * (3 - 2 * m); flat = flat * (1 - m) + flat[:, ::-1] * m      # the last bit melts into a mirror of the first, so there is no line where they meet
rows = np.flatnonzero((flat[..., 3] > 40).sum(1) > 6); flat = flat[rows[0]:rows[-1] + 1]; FH = len(flat); print('strip', flat.shape)
def show(p): k = np.maximum(p[..., 3:], 1); return Image.fromarray(np.dstack([np.where(p[..., 3:] > 1, p[..., :3] * 255 / k, 0), p[..., 3]]).clip(0, 255).astype(np.uint8), 'RGBA')
if len(sys.argv) > 3: show(np.hstack([flat, flat])).save(sys.argv[3])
flat = np.hstack([flat, flat[:, :8]])
gx, gy = np.meshgrid((np.arange(WIDE * SS) + .5) / SS - WIDE / 2, (np.arange(TALL * SS) + .5) / SS); BODY = TALL - 80
def half(front):
    h = (TALL - 40 - gy) / BODY; s = 1 if front else -1
    for _ in range(14): r = radius(h); h = .5 * h + .5 * (TALL - 40 - gy + s * TILT * np.sqrt(np.clip(r * r - gx * gx, 0, None))) / BODY   # the near side of each ring hangs lower than the far side
    r = radius(h); th = np.arcsin(np.clip(gx / r, -1, 1)); ok = (np.abs(gx) < r) & (h > 0) & (h < 1)
    return (th if front else np.pi - th) / (2 * np.pi), (1 - h) * (FH - 1), ok
parts = [half(True), half(False)]; sheet = Image.new('RGBA', (COLS * WIDE, -(-2 * N // COLS) * TALL))
for k in range(2 * N):
    turn, v, ok = parts[k // N]; f = cv2.remap(flat, (((turn - (k % N) / N) % 1) * W).astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR) * ok[..., None]
    if k >= N: f[..., :3] *= (.7, .5, .64)                                   # the far side is in shadow
    f = cv2.resize(f, (WIDE, TALL), interpolation=cv2.INTER_AREA); h = (TALL - 40 - np.arange(TALL)) / BODY; sway = 9 * h * np.sin(2 * np.pi * k / N + 5 * h)      # it leans and snakes a little as it turns
    X, Y = np.meshgrid(np.arange(WIDE, dtype=np.float32), np.arange(TALL, dtype=np.float32)); f = cv2.remap(f, X - sway[:, None].astype(np.float32), Y, cv2.INTER_LINEAR)
    sheet.paste(show(f), (k % COLS * WIDE, k // COLS * TALL))
sheet.save(f'{sys.argv[2]}/tornado.webp', 'WEBP', quality=86, method=5); print(sheet.size, dict(n=N, cols=COLS, w=WIDE, h=TALL, floor=40))
