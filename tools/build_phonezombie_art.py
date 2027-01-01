"""iPhone Zombie Goth (Level 5): gets Scarlett's picture ready for the game. Her drawing is not redrawn or recoloured.
Usage (from the repo folder): python3 tools/build_phonezombie_art.py <original.png> <haunted studio.png> <folder for the Vidu pictures>
The original already has a see-through background, except for a puff of pale light behind the phone. That puff is taken out here (it would turn
green in Vidu and grey on the map) and the game draws the phone's light itself. She is flipped to face LEFT like the other enemies' pictures.
Makes: assets/characters/phonezombie/ body, body-one-slipper and slipper (fight, flipped), pose (map), encounter and defeated (PLACEHOLDER cards), assets/arenas/haunted-studio.webp,
and in the other folder the see-through cut-out and the green 1280 x 720 start picture (her at 60% of the height)."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageOps
from scipy import ndimage as nd

GREEN = (0, 177, 64)
# Her bat slipper, in pixels of the finished (flipped, cropped) cut-out: everything inside this outline goes with the slipper when she kicks it off.
SLIPPER = [(421, 1339), (500, 1339), (509, 1365), (521, 1368), (534, 1364), (544, 1358), (559, 1354), (571, 1343), (582, 1333), (597, 1336), (615, 1339), (629, 1346), (640, 1352), (638, 1305), (741, 1302), (741, 1490), (421, 1490)]
SLIP_BOX = (415, 1295, 734, 1485)
# STAND-IN for the bare foot that was hidden in the slipper (no picture of it exists): a plain foot in her own skin colour.
FOOT = [(556, 1330), (548, 1375), (530, 1425), (522, 1452), (532, 1470), (560, 1476), (600, 1477), (628, 1470), (641, 1448), (640, 1400), (634, 1340)]

def barefoot(im):
    k = 4; big = Image.new('RGBA', (734 * k, 200 * k), (0, 0, 0, 0)); d = ImageDraw.Draw(big)
    pts = [(x * k, (y - 1290) * k) for x, y in FOOT]
    d.polygon(pts, fill=(203, 193, 226, 255))
    d.polygon([(x * k, (y - 1290) * k) for x, y in [(606, 1335), (612, 1400), (622, 1474), (641, 1448), (640, 1400), (634, 1340)]], fill=(150, 138, 186, 255))
    d.line(pts + [pts[0]], fill=(6, 4, 12, 255), width=8 * k, joint='curve')
    for x in (548, 568, 588, 607): d.line([(x * k, (1450 - 1290) * k), ((x - 2) * k, (1474 - 1290) * k)], fill=(6, 4, 12, 255), width=4 * k)
    foot = big.resize((734, 200), Image.LANCZOS); out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste(foot, (0, 1290))
    out.alpha_composite(part(im, SLIPPER, False))
    return out

def cut(src):
    a = np.asarray(Image.open(src).convert('RGBA')).astype(float)
    rgb, al = a[..., :3].copy(), a[..., 3] / 255
    lum = rgb.mean(2)
    # the puff of light: pale and half see-through, to the right of the phone. Anything dark there is her hair and stays.
    box = np.zeros(al.shape, bool); box[250:570, 780:] = True
    solid = nd.binary_opening(al > .93, iterations=2)
    puff = box & ~solid
    al[puff] = np.minimum(al[puff], np.clip((120 - lum[puff]) / 70, 0, 1) * np.clip(al[puff] * 1.6, 0, 1))
    al[al < .06] = 0
    al = np.clip((al - .02) / .96, 0, 1)
    lab, n = nd.label(al > .1, np.ones((3, 3)))   # drop loose specks
    size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
    al[(lab > 0) & (lab != int(np.argmax(size)) + 1)] = 0
    rgb[al == 0] = 0
    return Image.fromarray(np.dstack([rgb, al * 255]).round().astype('uint8'), 'RGBA')

def part(im, pts, keep):
    m = Image.new('L', (im.width * 4, im.height * 4)); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in pts], fill=255)
    m = np.asarray(m.resize(im.size, Image.LANCZOS)).astype(float) / 255
    out = np.asarray(im).copy(); out[..., 3] = (out[..., 3] * (m if keep else 1 - m)).round()
    return Image.fromarray(out, 'RGBA')

if __name__ == '__main__':
    src, studio, out = sys.argv[1], sys.argv[2], sys.argv[3].rstrip('/')
    full = cut(src)
    bb = full.getbbox(); print('box in the original', bb)
    flip = lambda im: ImageOps.mirror(im.crop(bb))
    im = flip(full)
    print('cut-out', im.size)
    im.save(out + '/iphone-zombie-goth-cutout.png')
    game = 'assets/characters/phonezombie/'; os.makedirs(game, exist_ok=True)
    K = .5
    half = lambda p: p.resize((round(p.width * K), round(p.height * K)), Image.LANCZOS)
    half(im).save(game + 'body.webp', quality=94, method=6)
    half(barefoot(im)).save(game + 'body-one-slipper.webp', quality=94, method=6)
    half(part(im, SLIPPER, True).crop(SLIP_BOX)).save(game + 'slipper.webp', quality=94, method=6)
    size = lambda h: im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    size(1000).save(game + 'pose.webp', quality=92, method=6)
    room = Image.open(studio).convert('RGB'); print('studio', room.size)
    room.save('assets/arenas/haunted-studio.webp', quality=92, method=6)
    card = room.convert('RGBA').resize((1672, 941), Image.LANCZOS); her = size(850)
    card.alpha_composite(her, (836 - her.width // 2, 941 - 24 - 850))
    card.convert('RGB').save(game + 'encounter.webp', quality=90, method=6)
    down = size(800).rotate(-84, expand=True, resample=Image.BICUBIC); down = down.crop(down.getbbox())   # PLACEHOLDER: lying down
    card = room.convert('RGBA').resize((1672, 941), Image.LANCZOS); card.alpha_composite(down, (836 - down.width // 2, 925 - down.height))
    card.convert('RGB').save(game + 'defeated.webp', quality=90, method=6)
    green = Image.new('RGBA', (1280, 720), GREEN + (255,)); her = size(432)
    green.alpha_composite(her, (640 - her.width // 2, 144))
    green.convert('RGB').save(out + '/iphone-zombie-goth-START-60.png')
