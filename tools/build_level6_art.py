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
