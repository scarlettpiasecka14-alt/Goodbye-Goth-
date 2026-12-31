# Level 6 art: turns Scarlett's pictures into the files the game loads. Nothing is redrawn: rooms are only re-saved as webp, and the moving pieces are cut out of the sheet.
# Run from the repo root: python3 tools/build_level6_art.py <folder with Scarlett's l6-*.png files>
import sys
from PIL import Image, ImageDraw, ImageChops
SRC, OUT = sys.argv[1].rstrip('/') + '/', 'assets/environment/level6/'
for src, name in [('l6-overworld-v1', 'fairground'), ('l6-funhouse-peek-v3-slide', 'dollhouse'), ('l6-room1-tunnel-v1', 'tunnel'),
                  ('l6-room2-clown-v1', 'clowns'), ('l6-room3-mirrors-v1', 'mirrors'), ('l6-room4-seesaw-v1', 'seesaw')]:
    Image.open(SRC + src + '.png').convert('RGB').save(OUT + name + '.webp', quality=92, method=6)
sheet = Image.open(SRC + 'l6-funhouse-pieces-v1.png').convert('RGBA')
# rough box round each piece on the sheet; the exact edge comes from the picture's own transparency. The faint glow round the pieces is dropped.
BOXES = {'plank': (15, 145, 780, 258), 'pivot': (270, 258, 515, 420), 'crate': (785, 115, 1045, 380), 'barrel': (1075, 100, 1510, 405),
         'box-closed': (30, 550, 310, 900), 'box-open': (345, 490, 625, 900), 'jack': (650, 430, 985, 915),
         'rune-1': (1020, 455, 1258, 692), 'rune-2': (1258, 455, 1495, 692), 'rune-3': (1020, 692, 1250, 920), 'rune-4': (1250, 692, 1495, 920)}
for name, box in BOXES.items():
    p = sheet.crop(box); a = p.getchannel('A').point(lambda v: 0 if v < 150 else 255 if v > 235 else v)
    p.putalpha(a); p = p.crop(a.getbbox())
    p.save(OUT + 'pieces/' + name + '.webp', lossless=True, method=6); print(name, p.size, a.getbbox())
# the four pieces pushed together: the finished rune (backpack picture)
rune = Image.new('RGBA', (440, 440), (0, 0, 0, 0))
for i, (x, y) in enumerate([(0, 0), (222, 0), (0, 222), (217, 222)]):
    p = Image.open(OUT + f'pieces/rune-{i + 1}.webp'); rune.alpha_composite(p, (x, y))
rune = rune.crop(rune.getbbox()); rune.save(OUT + 'pieces/rune.webp', lossless=True, method=6); print('rune', rune.size)
# where the glass is in the five mirrors (white = glass), so reflections stay inside the frames
room = Image.open(SRC + 'l6-room3-mirrors-v1.png').convert('RGB'); mask = Image.new('RGBA', room.size, (0, 0, 0, 0))
for x in (390, 628, 866, 1108, 1350):
    im = room.copy(); ImageDraw.floodfill(im, (x, 280), (0, 255, 0), thresh=40)
    r, g, b = im.split(); sel = ImageChops.multiply(ImageChops.multiply(r.point(lambda v: 255 * (v == 0)), g.point(lambda v: 255 * (v == 255))), b.point(lambda v: 255 * (v == 0)))
    mask.paste((255, 255, 255, 255), (0, 0), sel); print('mirror', x, sel.getbbox())
mask.save(OUT + 'mirror-glass.webp', lossless=True, method=6)

# 31 Dec: the arcade hall and the back room (the gate)
rooms2 = {'arcade': 'l6-arcade-v2', 'gate': 'l6-gate-backroom-v1'}
for name, src in rooms2.items(): Image.open(SRC + src + '.png').convert('RGB').save(OUT + name + '.webp', quality=92, method=6)
# STAND-IN picture of the missing joystick, drawn here until Scarlett makes one: same bold outline, pink and gold as the cabinet. Its base is the size of the hole.
from PIL import ImageDraw
K = 4; j = Image.new('RGBA', (240 * K, 330 * K), (0, 0, 0, 0)); d = ImageDraw.Draw(j)
def el(x0, y0, x1, y1, c): d.ellipse([v * K for v in (x0, y0, x1, y1)], fill=c)
def box(x0, y0, x1, y1, c, r=0): d.rounded_rectangle([v * K for v in (x0, y0, x1, y1)], radius=r * K, fill=c)
INK = '#17061f'
el(12, 218, 228, 326, INK); el(22, 226, 218, 314, '#8a3a10'); el(22, 220, 218, 302, '#f08a24'); el(34, 226, 206, 292, '#ffb648'); el(44, 232, 196, 286, '#e07a1c')
el(66, 238, 174, 280, INK); el(74, 240, 166, 274, '#4a1560'); el(84, 243, 150, 264, '#7a2a96')
box(99, 110, 141, 262, INK, 14); box(107, 112, 133, 256, '#d9761c', 9); box(110, 112, 122, 254, '#ffd070', 5)
el(46, 6, 194, 154, INK); el(55, 15, 185, 145, '#b00a5c'); el(55, 13, 180, 134, '#e81e7e'); el(64, 19, 168, 116, '#ff4fa0'); el(82, 32, 122, 64, '#ffd3ea')
j = j.resize((240, 330), Image.LANCZOS); j.save(OUT + 'pieces/joystick.webp', lossless=True, method=6)
