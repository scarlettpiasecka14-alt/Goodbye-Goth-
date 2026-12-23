"""Give Arabella's Star Blast (omen) clip its missing lower legs.

The omen video ends at the bottom of the frame, so she is cut off at the boot tops. This takes her clean boots from the first frame of her hurt clip
(same character, same standing pose, legs together) and saves them as one small sprite, assets/level3/arabella/omen-boots.webp. The game draws it
under every omen frame (js/bosses/arabella.js) and lifts her so her feet land on the floor.
usage: python3 tools/build_arabella_boots.py [atlas_dir]
Numbers: the boots are cut from hurt frame 0 at BOOT_BOX (sheet pixels), scaled K to match the omen figure, and placed so their buckled tops overlap the
omen's own boot stubs; LEG_X are the two legs' centres in omen frame 0 (original video pixels from the anchor).
"""
import sys, os, json
from PIL import Image
D = sys.argv[1] if len(sys.argv) > 1 else 'assets/level3/arabella'
BOOT_BOX = (118, 352, 214, 444)     # left, top, right, bottom in hurt frame 0 (sheet pixels, half-size)
K = 1.12                             # hurt figure -> omen figure size
LEG_X = (-33, 41)                    # omen leg centres, original px from the anchor
OVERLAP = 26                         # sheet px of the omen's own boot tops that stay on top
data = json.load(open(os.path.join(D, 'atlas_data.json')))
hc = data['hurt']; f = hc['frames'][0]
sheet = Image.open(os.path.join(D, hc['sheets'][f[0]]['file'])).convert('RGBA')
hurt0 = sheet.crop((f[1], f[2], f[1] + f[3], f[2] + f[4]))
boots = hurt0.crop((BOOT_BOX[0] - 0, BOOT_BOX[1], BOOT_BOX[2], BOOT_BOX[3]))
boots = boots.resize((round(boots.width * K), round(boots.height * K)), Image.LANCZOS)
boots.save(os.path.join(D, 'omen-boots.webp'), quality=92, alpha_quality=100, method=4)
# the pair is centred between the legs; x/y are original video pixels (2 x sheet pixels) from the omen anchor
cx = sum(LEG_X) / 2
data['omen']['boots'] = {'file': 'omen-boots.webp', 'x': int(round(cx - boots.width)), 'y': -OVERLAP * 2, 'w': boots.width, 'h': boots.height}
json.dump(data, open(os.path.join(D, 'atlas_data.json'), 'w'))
print(data['omen']['boots'])
