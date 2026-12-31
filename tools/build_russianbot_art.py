"""Russian Bot Goth (Level 5): cuts Scarlett's picture out of its painted-on checkerboard. Her drawing is not redrawn or recoloured.
Usage (from the repo folder): python3 tools/build_russianbot_art.py <original.png> <folder for the Vidu pictures>
Makes: assets/characters/russianbot/russian-bot-pose.webp (map) and russian-bot-encounter.webp (PLACEHOLDER card: her over the garden),
and in the other folder the see-through cut-out and the green 1920 x 1080 start picture (her at 60% of the height, for Vidu).
The backdrop is every pale grey pixel joined to the picture's edge, plus the closed-in gaps listed in GAPS (a point inside each).
Pixels between backdrop and black outline become part see-through black, so no pale rim is left."""
import os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw
from scipy import ndimage as nd

GAPS = [(787, 520), (779, 634)]   # (x, y) inside each closed-in gap: both between her hair strands on the right
SLIVER = (478, 536, 500, 612)   # the thin gap between her raised sleeve and her hair: the backdrop is tinted cream there, so tint is ignored in this box

def cut(src):
    a = np.asarray(Image.open(src).convert('RGB')).astype(float)
    lo, hi = a.min(2), a.max(2)
    pale = (lo > 175) & (hi - lo < 14)
    x0, y0, x1, y1 = SLIVER
    pale[y0:y1, x0:x1] |= lo[y0:y1, x0:x1] > 165
    lab, n = nd.label(pale)
    edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    keep = edge | {lab[y, x] for x, y in GAPS if lab[y, x]}
    bg = np.isin(lab, list(keep))
    # shades between the backdrop and the outline: within 3 px of the backdrop, neutral, and getting darker
    near = nd.binary_dilation(bg, iterations=3) & ~bg
    lum = a.mean(2)
    alpha = np.ones(lum.shape)
    alpha[bg] = 0
    alpha[near] = np.clip((228 - lum[near]) / (228 - 30), 0, 1)
    tinted = near & (hi - lo > 40)
    tinted[y0:y1, x0:x1] = False
    alpha[tinted] = 1
    rgb = a.copy()
    e = near & (alpha < 1)
    rgb[e] = np.clip((a[e] - (1 - alpha[e])[:, None] * 236) / np.maximum(alpha[e], .05)[:, None], 0, 255)
    rgb[bg] = 0
    # drop loose specks
    l2, m = nd.label(alpha > .1, np.ones((3, 3)))
    size = nd.sum(np.ones_like(l2), l2, range(1, m + 1))
    alpha[~np.isin(l2, [int(np.argmax(size)) + 1])] = 0
    return Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype('uint8'), 'RGBA'), lab, bg

# Her raised arm, cut off at the shoulder joint (points on the 899 x 1522 cut-out). The arm flies about on its own in the fight; the body without it is a STAND-IN until her throw clip exists
# (the hair that was hidden behind the arm is simply missing). HAIR = the scrap of hair the arm's spikes leave behind, tidied off the body only.
ARM = [(0,440),(110,380),(180,396),(256,401),(264,410),(279,424),(300,428),(303,412),(311,408),(311,382),(318,380),(336,392),(352,362),(362,362),(374,390),(395,404),(405,399),(410,404),(408,416),(419,445),(420,462),(406,495),(391,515),(378,525),(367,527),(364,545),(372,590),(386,626),(372,662),(345,705),(150,745),(0,740)]
HAIR = [(236,408),(262,392),(300,374),(345,356),(400,366),(420,410),(300,440)]
def mask(size, pts):
    m = Image.new('L', (size[0] * 4, size[1] * 4)); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in pts], fill=255)
    return m.resize(size, Image.LANCZOS)

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2].rstrip('/')
    im, lab, bg = cut(src)
    im = im.crop(im.getbbox())
    im.save(out + '/russian-bot-goth-cutout.png')
    game = 'assets/characters/russianbot/'
    os.makedirs(game, exist_ok=True)
    a, m, hair = im.getchannel('A'), mask(im.size, ARM), mask(im.size, HAIR)
    K = .5   # the fight pieces are saved at half size (she is about 465 px tall in a fight, and they are 761)
    for name, alpha in [('body', a), ('body-no-arm', ImageChops.multiply(a, ImageChops.invert(ImageChops.lighter(m, hair)))), ('arm', ImageChops.multiply(a, m))]:
        part = im.copy(); part.putalpha(alpha)
        if name == 'arm': part = part.crop((0, 350, 430, 750))
        part.resize((round(part.width * K), round(part.height * K)), Image.LANCZOS).save(game + name + '.webp', quality=94, method=6)
    size = lambda h: im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    size(900).save(game + 'russian-bot-pose.webp', quality=92, method=6)
    card = Image.open('assets/environment/level5/garden.webp').convert('RGBA').resize((1672, 941), Image.LANCZOS)
    her = size(850)
    card.alpha_composite(her, (836 - her.width // 2, 941 - 24 - 850))
    card.convert('RGB').save(game + 'russian-bot-encounter.webp', quality=90, method=6)
    # PLACEHOLDER defeated card: her lying on the garden path
    card = Image.open('assets/environment/level5/garden.webp').convert('RGBA').resize((1672, 941), Image.LANCZOS)
    down = size(760).rotate(-90, expand=True, resample=Image.BICUBIC)
    card.alpha_composite(down, (836 - down.width // 2, 941 - 30 - down.height))
    card.convert('RGB').save(game + 'russian-bot-defeated.webp', quality=90, method=6)
    green = Image.new('RGBA', (1920, 1080), (0, 177, 64, 255))
    her = size(648)
    green.alpha_composite(her, (960 - her.width // 2, 216))
    green.convert('RGB').save(out + '/russian-bot-goth-START-60.png')
