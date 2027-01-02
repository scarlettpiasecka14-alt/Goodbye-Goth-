// Goodbye Goth - The TikTok Goth (the E-Girl), Level 5's boss (moves agreed with Scarlett, 31 Dec).
// She runs on Level 1's fight screen like Ginger: level1.js hands her `api` (positions, damage, rings, sounds) and she does the rest.
// Moves: PHONE SMACK (pink: left, right, left. Punch her to stop it at any point, or roll away; if the last one lands his face is posted), FLASH (purple: turn his back or be blinded), THE GOTHIES (purple: her followers. They film him and their likes heal her; one punch each),
// BLOCKED (purple: one of his buttons stops working), and after half health CHAT DECIDES (purple: a poll picks her next move).
// HALF HEALTH, once: her phone dies, she plugs it in and floats while her health climbs. Olly breaks the charger, and the number it reached is the health she carries on with.
//
// ART: Scarlett's clips so far are standing, hurt (light hits), heavy (heavy hits, and when she is unplugged), walk, scroll (followers, blocked, chat decides) and smack (first version, 1 Jan: the code adds the lunge,
// the lean and the three hits, because in the clip she only flicks her wrist once; a three-smack clip is on its way). Everything else is a STAND-IN: the standing picture leaning, jumping and floating. A real clip is used by itself as soon as its sheet is in atlas_data.json
// under one of the names in CLIPS (pose() below says which move looks for which name). Build the sheets with tools/build_tiktok_clips.py. All her sheets face LEFT.
import { actionHint } from '../controls.js?v=12330';

// ---- SIZE AND PLACE (PROVISIONAL: Scarlett has not seen her in the game yet)
const TALL = 440;            // hair to sole, in px. Olly is 300
const FLOOR_DOWN = 102, OLLY_DOWN = 9;                            // how much lower than the usual line they both stand, the same as in Ginger's fight
const HALF_LINE = { text: 'Don\u2019t worry, gothies, I\u2019ll be back. I just need to charge my phone.', ms: 3000 };   // Scarlett's line (31 Dec), working version. Her followers are called the gothies

const DIR = 'assets/characters/tiktok', V = '?v=12330';
const CLIPS = ['idle', 'walk', 'hurt', 'heavy', 'smack', 'flash', 'scroll', 'walkdead', 'plug', 'charge', 'count'];   // walkdead = the walk with her phone switched off; plug = shock, plugging in, her half-health line; charge = floating
const atlases = {}, followerArt = [new Image(), new Image(), new Image()], arena = new Image(), dock = { on: new Image(), off: new Image(), broken: new Image() }, faces = [2, 3, 4].map(n => ({ n, img: new Image() }));
const FOLLOWER_FACES = [1, -1, -1];                              // which way each follower's phone points in their picture (1 = right)
const FACE_CROP = { 2: [118, 0, 196], 3: [138, 18, 194], 4: [132, 18, 206] };   // Olly's face in his own hurt pictures: x, y, size
let requested = false;
export function preloadTiktokGoth() {
    if (requested) return;
    requested = true;
    arena.src = 'assets/arenas/vip-lounge.webp' + V;   // the VIP lounge at the top of the lift (Scarlett's picture, 1 Jan)
    for (const k in dock) dock[k].src = `${DIR}/charger-${k}.webp${V}`;   // her charger (Scarlett's pictures, 1 Jan): lights on, lights off, smashed
    followerArt.forEach((im, i) => { im.src = `${DIR}/follower-${i + 1}.webp${V}`; });
    faces.forEach(f => { f.img.src = `assets/characters/combat/olly-hurt-${f.n}.webp${V}`; });
    fetch(`${DIR}/atlas_data.json${V}`).then(r => r.json()).then(data => {
        for (const name of CLIPS) {
            const d = data[name]; if (!d) continue;
            const img = new Image(); img.src = `${DIR}/atlas/${name}.webp${V}`;
            atlases[name] = { img, frames: d.frames, scale: d.scale };
        }
    }).catch(() => {});
}
const ready = im => !!im && im.complete && im.naturalWidth > 0, has = n => ready(atlases[n]?.img) && atlases[n].frames.length > 0;
const RS = TALL / 674;                                           // 674 = her height in the clip's own pixels
const PHONE = [-126 * RS, -597 * RS];                            // the lens of her phone in the standing picture, from the middle of her shoes
const clamp01 = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
// key frames: along(t, [[ms, value], ...]) glides from one value to the next. A third entry of 1 means it speeds up into that value (for a blow)
function along(t, k) {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const p = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (k[i][2] ? p * p : ease(p)); }
    return k[k.length - 1][1];
}
// Rows are [atlasX, atlasY, w, h, offX, offY] from the middle of her shoes
function drawFrame(c, name, index) {
    const pack = atlases[name]; if (!has(name)) return false;
    const f = pack.frames[Math.max(0, Math.min(pack.frames.length - 1, Math.floor(index)))], k = RS / pack.scale;
    c.drawImage(pack.img, f[0], f[1], f[2], f[3], f[4] * RS, f[5] * RS, f[2] * k, f[3] * k);
    return true;
}
// The stand-in bends like a person (as Ginger's does): shoes flat on the floor, the bend between the knees and the waist, everything above it turning as one piece. tilt in degrees, + = towards Olly
const BEND_LO = .14 * TALL, BEND_HI = .46 * TALL;
function bend(x, y, tilt) {
    const h = -y, t = -tilt * Math.PI / 180, n = Math.max(1, Math.ceil((Math.min(h, BEND_HI) - BEND_LO) / 4)); let cx = 0, cy = -Math.min(h, BEND_LO), a = 0;
    if (h > BEND_LO) { const step = (Math.min(h, BEND_HI) - BEND_LO) / n; for (let i = 0; i < n; i++) { a = t * (i + .5) * step / (BEND_HI - BEND_LO); cx += Math.sin(a) * step; cy -= Math.cos(a) * step; } a = t * clamp01((h - BEND_LO) / (BEND_HI - BEND_LO)); }
    if (h > BEND_HI) { cx += Math.sin(t) * (h - BEND_HI); cy -= Math.cos(t) * (h - BEND_HI); }
    return [cx + x * Math.cos(a), cy + x * Math.sin(a), a];
}
function drawBent(c, name, index, t) {
    const pack = atlases[name]; if (!has(name)) return false;
    if (Math.abs(t) < .3) return drawFrame(c, name, index);
    const f = pack.frames[Math.max(0, Math.min(pack.frames.length - 1, Math.floor(index)))], k = RS / pack.scale, top = f[5] * RS, bot = top + f[3] * k;
    const slice = (y0, y1, over) => { const [x, y, a] = bend(0, y0, t), s0 = (y0 - top) / k, sh = Math.min((y1 - y0 + over) / k, f[3] - s0); c.save(); c.translate(x, y); c.rotate(a); c.drawImage(pack.img, f[0], f[1] + s0, f[2], sh, f[4] * RS, 0, f[2] * k, sh * k); c.restore(); };
    slice(-BEND_LO, bot, 0);
    const n = 44, st = (BEND_HI - BEND_LO) / n; for (let i = 0; i < n; i++) slice(-BEND_LO - (i + 1) * st, -BEND_LO - i * st, 4);
    slice(top, -BEND_HI, 2);
    return true;
}
function heartPath(c, r) { c.beginPath(); c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.5, -r * .1, -r * .85, -r * 1.15, 0, -r * .4); c.bezierCurveTo(r * .85, -r * 1.15, r * 1.5, -r * .1, 0, r * .9); c.closePath(); }
function drawHeart(c, x, y, r, alpha = 1) { c.save(); c.globalAlpha *= clamp01(alpha); c.translate(x, y); heartPath(c, r); c.fillStyle = '#ff3f8e'; c.fill(); c.lineWidth = Math.max(2, r * .16); c.lineJoin = 'round'; c.strokeStyle = '#1c0a1a'; c.stroke(); c.restore(); }
function label(c, text, x, y, size, color) { c.save(); c.textAlign = 'center'; c.font = `700 ${size}px system-ui, sans-serif`; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(10,6,14,.88)'; c.fillStyle = color; c.strokeText(text, x, y); c.fillText(text, x, y); c.restore(); }
const count = n => n >= 1000 ? (n / 1000).toFixed(1) + 'K' : String(Math.floor(n));
// ALL PLACEHOLDER wording from here down: Scarlett has not approved any of it.
const BUTTONS = { punch: 'Punch', dodge: 'Dodge', jump: 'Jump', heavy: 'Heavy' };
const POLL = { smack2: 'Smack him silly', flash: 'Flash him', summon: 'Send in the gothies', block: 'Block him' };

export function createTiktokGoth(api) {
    preloadTiktokGoth();
    // ---- numbers. All PROVISIONAL, for Scarlett to tune
    const WALK_SPEED = 215, WALK_FPS = 23.3, WALK_JOIN = 11, TURN_MS = 260, NEAR = 300, FAR = 520;
    const SMACK_WIND = 820, SMACK_HIT = 150, SMACK_GAP = 370, SMACK_AFTER = 520, SMACK_REACH = 300, SMACK_LUNGE = 170, SMACK_STEP = 60, SMACK_DMG = 4, LAST_DMG = 8;   // GAP = time from one smack to the next, STEP = how far she follows him between them
    const FLASH_WIND = 1500, FLASH_AFTER = 420, FLASH_DMG = 5, BLIND_MS = 3400, HUFF_MS = 1500;
    const SUMMON_WIND = 950, LIKE_EVERY = 1500, LIKE_HEAL = 2, FILM_MS = 10000, RUN_SPEED = 560, FOLLOWER_H = 268, FOLLOWER_REACH = 185;
    const BLOCK_WIND = 950, BLOCK_MS = 5000, BLOCK_DMG = 3, POLL_MS = 2700;
    const DIE_MS = 1000, PLUG_MS = 1500, CLIMB = .023, CHARGER_HP = 10, CHARGER_HEAVY = 4, CHARGER_REACH = 200, GUARD_EVERY = 2100, GUARD_MAX = 3, DROP_MS = 1700, JACK_MS = 300, PLUGGED_MS = 1250;   // CLIMB = share of her whole health per second while she charges
    const HURT_MS = 520, HEAVY_MS = 1050, FADE_MS = 110;

    const COUNT_AT = [[0, 0], [620, 14], [1500, 22], [2050, 31], [3300, 40], [3850, 48], [5350, 68], [6250, 78], [7200, 87]];   // the countdown: [ms, picture of her selfies clip]. One selfie on each number (0, 1800, 3600), arm down on FIGHT (5400)
    let cdSeen = -1e9, cdElapsed = 0;
    let state = 'idle', start = 0, nextAt = Infinity, last = null, face = 'left', enraged = false, deathAt = 0;
    let turn = null, walking = 0, hurtAt = -1e9, hurtBad = false, hitAt = -1e9, wind = 0, struck = false, fromX = 0, toX = 0, smacks = 3, landed = 0;
    let followers = [], likes = [], puffs = [], post = null, flashAt = -1e9, dazzled = false, blindUntil = 0;
    let blocked = null, blockEnd = 0, denied = -1e9, poll = null, polledAt = -1e9, summonedAt = -1e9;
    let hold = false, spoke = 0, charger = null, guardAt = 0, frac = 0, low = null, cur = null, prev = null, prevAt = 0, flashFrom = null;
    const asked = {};
    const dir = () => face === 'right' ? 1 : -1, clampX = v => Math.max(180, Math.min(api.W - 180, v)), quick = () => enraged ? .86 : 1;
    const hurtMs = () => hurtBad ? HEAVY_MS : HURT_MS, blind = now => now < blindUntil, blockOn = now => blocked && now < blockEnd ? blocked : null;
    function set(s, now) { state = s; start = now; turn = null; walking = 0; struck = false; }
    function rest(now, wait) { set('idle', now); nextAt = now + wait * (enraged ? .62 : 1); }
    function teach(kind) { if (!asked[kind]) { asked[kind] = true; api.queueRingTutorial(kind); } }
    function look() { face = api.playerX() >= api.getX() ? 'right' : 'left'; }
    function puff(x, y, n, spread, now, kind) { for (let i = 0; i < n; i++) { const a = -Math.PI * Math.random(), v = spread * (.35 + Math.random() * .8); puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, born: now, life: 480 + Math.random() * 420, r: 5 + Math.random() * 7, kind }); } }
    function pick(dist, now) {
        // she fights like the algorithm: she watches what he does most (js/engine/olly-reader.js), then serves him more of whatever beats it. Never the same move twice running
        const o = api.olly, w = { smack: 1.6, flash: 1.1, summon: 1.1, block: .8, poll: 0 }, off = blockOn(now);
        if (dist > SMACK_REACH + SMACK_LUNGE) { w.smack = .2; w.flash = 1.3; w.summon = 1.6; }
        if (o.punches(4000) >= 3) { w.block *= 1.7; w.flash *= 1.5; }           // always swinging = always looking at her
        if (o.dodges(6000) + o.jumps(6000) >= 3) w.block *= 1.7;
        if (o.tired()) w.smack *= 1.5;
        if (o.farFor() > 2500) { w.summon *= 1.6; w.flash *= 1.3; }
        if (blind(now)) { w.smack *= 3; w.flash = 0; w.block = 0; w.poll = 0; }
        if (followers.length || off === 'punch' || now - summonedAt < 13000) w.summon = 0;   // never followers he is not allowed to punch
        if (off) { w.block = 0; w.poll = 0; w.smack *= 1.4; }
        if (enraged && now - polledAt > 12000) w.poll = 1.7;
        if (last) w[last] = 0;
        return o.choose(w);
    }
    function begin(id, now) {
        last = id; look();
        if (id === 'smack' || id === 'smack2') {
            last = 'smack'; set('smack', now); smacks = id === 'smack2' ? 5 : 3; landed = 0; wind = SMACK_WIND * quick() + api.olly.hold(240); fromX = toX = api.getX();
            api.olly.expectHit(wind); teach('pink'); api.status('She poses. This selfie is going to hurt.');
        }
        else if (id === 'flash') { set('flash', now); wind = FLASH_WIND * quick(); teach('purple'); api.status('Flash on. Turn your back on her.'); }
        else if (id === 'summon') { set('summon', now); wind = SUMMON_WIND; teach('purple'); api.status('She has told the gothies where he is.'); }
        else if (id === 'block') { set('block', now); wind = BLOCK_WIND; teach('purple'); api.status('She is about to block you. Dodge it.'); }
        else {
            set('poll', now); polledAt = now; teach('purple');
            const opts = ['smack2', 'flash', 'summon', 'block'].filter(k => k !== 'summon' || !followers.length).sort(() => Math.random() - .5).slice(0, 3), win = Math.floor(Math.random() * opts.length);
            poll = { at: now, opts, win, seed: opts.map(() => Math.random()), viewers: 8000 + Math.random() * 30000 }; api.status('She has gone live. Chat decides what happens to you.');
        }
        api.sfx('interact', .4, 1.4);
    }
    const votes = (now, i) => {                                   // each bar's share: a muddle at first, then the winner pulls clear for the last second
        const p = clamp01((now - poll.at) / POLL_MS), raw = poll.opts.map((_, j) => .6 + .5 * Math.sin(p * 9 + poll.seed[j] * 20) * (1 - p) + (j === poll.win ? 2.1 * ease((p - .35) / .35) : 0)), sum = raw.reduce((a, b) => a + b, 0);
        return raw[i] / sum;
    };
    // ---- followers: they run in, stand about filming, and each one sends her a like now and then. In the half-health scene they come to stand in front of the charger
    function addFollower(goal, now, side) { const s = side || (goal > api.W / 2 ? 1 : -1); followers.push({ k: followers.length ? (followers[followers.length - 1].k + 1) % 3 : Math.floor(Math.random() * 3), x: s > 0 ? api.W + 90 : -90, goal, st: 'in', at: now, like: 0, seed: Math.random() * 9 }); }
    function guard(now, s) { const off = s || (Math.random() < .5 ? -1 : 1), out = Math.sign(api.W / 2 - charger.x) || 1; addFollower(charger.x + out * (off > 0 ? 95 : 20) + (Math.random() - .5) * 30, now, out > 0 ? -1 : 1); followers[followers.length - 1].guard = true; }   // from Olly's side of the room, to stand between him and the charger
    function spread(now) {
        const px = api.playerX(), x = api.getX(), spots = [];
        for (let tries = 0; spots.length < 3 && tries < 300; tries++) { const s = 180 + Math.random() * (api.W - 360), room = 1 - tries / 300; if (Math.abs(s - px) > 190 * room && Math.abs(s - x) > 150 * room && spots.every(q => Math.abs(q - s) > 230 * room)) spots.push(s); }
        spots.forEach((s, i) => addFollower(s, now, i === 0 ? 1 : i === 1 ? -1 : 0));
    }
    function updateFollowers(dt, now) {
        for (const f of followers) {
            if (f.st === 'in') { const d = f.goal - f.x, s = Math.sign(d); f.x += s * Math.min(Math.abs(d), RUN_SPEED * dt); if (Math.abs(d) < 3) { f.st = 'film'; f.at = now; f.like = now + 600 + Math.random() * 700; } }
            else if (f.st === 'film') {
                if (now >= f.like && state !== 'charge') { f.like = now + LIKE_EVERY; likes.push({ x: f.x, y: api.floorY - FOLLOWER_H * .8, x0: f.x, y0: api.floorY - FOLLOWER_H * .8, at: now }); }
                if (!f.guard && now - f.at > FILM_MS) { f.st = 'out'; f.at = now; }
            }
            else if (f.st === 'out') { f.x += (f.x > api.W / 2 ? 1 : -1) * RUN_SPEED * dt; if (f.x < -120 || f.x > api.W + 120) f.gone = true; }
            else if (now - f.at > 380) f.gone = true;            // popped
        }
        followers = followers.filter(f => !f.gone);
        for (const l of likes) { const p = (now - l.at) / 950, tx = api.getX(), ty = api.floorY - TALL * .62; l.x = l.x0 + (tx - l.x0) * ease(p); l.y = l.y0 + (ty - l.y0) * p - Math.sin(clamp01(p) * Math.PI) * 110; if (p >= 1) { l.gone = true; api.heal(LIKE_HEAL); puff(tx, ty, 2, 120, now, 'heart'); } }
        likes = likes.filter(l => !l.gone);
    }
    const standing = f => f.st === 'in' || f.st === 'film';
    // who his next punch would reach: a follower if one is nearer than she is, otherwise the charger. null = an ordinary punch at her
    function reach() {
        const px = api.playerX(), near = followers.filter(f => standing(f) && Math.abs(f.x - px) < FOLLOWER_REACH).sort((a, b) => Math.abs(a.x - px) - Math.abs(b.x - px))[0];
        if (state === 'charge' && charger && !charger.broken) { const d = Math.abs(charger.x - px); if (near && Math.abs(near.x - px) < d + 60) return { f: near, x: near.x }; return d < CHARGER_REACH ? { charger, x: charger.x } : null; }
        return near && (Math.abs(near.x - px) < Math.abs(api.getX() - px) || Math.abs(api.getX() - px) > 260) ? { f: near, x: near.x } : null;
    }
    function pop(f, now) { f.st = 'pop'; f.at = now; puff(f.x, api.floorY - FOLLOWER_H * .55, 7, 260, now, 'heart'); api.sfx('punch-2', .7, 1.3); api.status(['Unfollowed.', 'One fewer gothie.', 'Their footage is ruined.'][Math.floor(Math.random() * 3)]); }
    function hitCharger(n, now) {
        charger.hp -= n; charger.hit = now; puff(charger.x, api.floorY - 120, 4 + n, 300, now, 'spark'); api.sfx('chain-impact', .5, 1.3); api.shake?.(.12 * n);
        if (charger.hp <= 0) unplug(now, true); else api.status('The charger is cracking.');
    }
    // ---- half health: her phone dies, she plugs it in
    function plugIn(now, fresh) {
        followers.forEach(f => { if (standing(f)) { f.st = 'out'; f.at = now; } }); likes = []; blocked = poll = null; blindUntil = 0;
        const side = api.playerX() < api.W / 2 ? 1 : -1; set('dying', now); if (!fresh) start = now - DIE_MS; hold = true; spoke = 0; fromX = api.getX(); toX = side > 0 ? api.W - 210 : 210;
        charger = { x: toX - side * 175, hp: CHARGER_HP, hit: -1e9, at: now, broken: false }; frac = .5; api.setHpFrac(.5); api.status('');
    }
    function unplug(now, broken) {
        api.hudClass('charging', false); charger.broken = broken ? now : false; followers.forEach(f => { f.guard = false; if (standing(f)) { f.st = 'out'; f.at = now; } });
        if (broken) { set('drop', now); puff(charger.x, api.floorY - 110, 18, 460, now, 'spark'); api.shake?.(.7); api.warnSfx?.('slam', .8); api.status(`Unplugged at ${Math.round(frac * 100)} percent. HIT HER!`); }
        else { charger.left = now; api.status('Fully charged. That is not ideal.'); rest(now, 900); }
    }
    function cleanUp() { followers = []; likes = []; blocked = poll = post = charger = null; blindUntil = 0; flashAt = -1e9; hold = false; }
    // ---- standing about
    function updateIdle(dt, now) {
        const x = api.getX(), d = api.playerX() - x, dist = Math.abs(d), to = d >= 0 ? 'right' : 'left', due = now >= nextAt;
        if (now - hurtAt < hurtMs()) { walking = 0; if (hurtBad && now - hurtAt < 260) api.setX(clampX(x + (d >= 0 ? -1 : 1) * 460 * dt)); return; }
        if (turn) { if (now - turn.at >= TURN_MS / 2) face = turn.to; if (now - turn.at >= TURN_MS) turn = null; return; }
        if (face !== to) { turn = { at: now, to }; walking = 0; return; }
        if (due && dist < 900) { begin(pick(dist, now), now); return; }
        const step = walking ? ((now - walking) / 1000 * WALK_FPS) % 15 : 0, go = dist > (walking ? NEAR + 40 : FAR) || has('walk') && step > 1.5 && dist > NEAR - 60; if (go) { if (!walking) walking = now; api.setX(clampX(x + dir() * WALK_SPEED * Math.min(1, (now - walking) / 200) * dt)); } else walking = 0;
    }
    // ---- the picture she is on: a real clip if it has arrived (played through over ms), otherwise her stand-in pose
    const real = (name, t, ms, more) => has(name) ? { clip: name, index: clamp01(t / ms) * (atlases[name].frames.length - .01), ...more } : null;
    const marks = (name, t, k, more) => has(name) ? { clip: name, index: along(t, k), ...more } : null;   // k = [[ms, picture number in that sheet], ...]
    const loop = (name, t, fps, more) => has(name) ? { clip: name, index: t / 1000 * fps % atlases[name].frames.length, ...more } : null;
    function pose(now, e) {
        const doll = o => { const n = 10, t = now / 95 % (n * 2 - 2); return { tilt: 0, lift: 0, sq: Math.sin(now / 430) * .3, index: t < n ? t : n * 2 - 2 - t, ...o }; };
        if (deathAt) { const q = ease((now - deathAt) / 700); return doll({ tilt: 13 * q, sq: 1.6 * q }); }
        if (now - cdSeen < 150 && has('count')) return marks('count', cdElapsed, COUNT_AT);   // 3-2-1: peace sign, hand behind her head, tongue out with a hand on her hip
        if (state === 'smack') {                                  // wind up by her cheek, then the phone goes across and back, across and back, with her whole body behind it
            const t0 = smackAt(0), end = smackAt(smacks - 1) + SMACK_HIT + SMACK_AFTER, pic = [[0, 0], [wind * .55, 7], [wind * .9, 10.5], [wind, 11]], lean = [[0, 0], [wind * .5, -8], [wind * .88, -14]];
            for (let i = 0; i < smacks; i++) { const t = smackAt(i), out = i % 2 === 0; pic.push([t - 70, out ? 13 : 19], [t, out ? 16 : 14], [t + 130, out ? 20 : 10]); lean.push(...(out ? [[t, 29, 1], [t + 130, 25]] : [[t, 23], [t + 130, 13]])); }
            pic.push([end, 28]); lean.push([end, 0]); const more = { tilt: along(e, lean), lift: along(e, [[wind * .7, 0], [wind * .9, 26], [t0, 0, 1]]) }; return marks('smack', e, pic, more) || doll(more);
        }
        if (state === 'flash' && has('count')) return marks('count', e, [[0, 0], [420, 11], [wind, 19], [wind + 130, 19], [wind + FLASH_AFTER, 2]], { tilt: along(e, [[0, 0], [300, -5], [wind * .55, -6], [wind - 120, 12], [wind + 120, 12], [wind + FLASH_AFTER, 0]]) });   // TRIAL (2 Jan): the peace sign from her 3-2-1. She leans back to frame him, then pushes the phone at him as it goes off
        if (state === 'flash') return real('flash', e, wind + FLASH_AFTER) || doll({ tilt: along(e, [[0, 0], [wind * .7, 7], [wind, 9], [wind + 80, 4], [wind + FLASH_AFTER, 0]]) });
        if (state === 'huff') return marks('hurt', e, [[0, 15], [HUFF_MS * .7, 10], [HUFF_MS, 15]], { rock: Math.sin(e / 70) * .8 * (1 - clamp01(e / 600)) }) || doll({ tilt: -5 + Math.sin(e / 70) * 1.6 * (1 - clamp01(e / 500)), sq: .5 });
        if (state === 'summon' || state === 'block' || state === 'poll') return scrolling(e, state === 'poll' ? POLL_MS : wind + 350) || doll({ tilt: -4 + Math.sin(now / 120) * 1.2 });
        if (state === 'dying' && has('plug')) {
            if (e >= DIE_MS && has('walkdead')) { const q = clamp01((e - DIE_MS) / PLUG_MS); return { clip: 'walkdead', index: (5.5 + Math.round(Math.abs(toX - fromX) / 138) * 7.5 * ease(q)) % 15 }; }   // she scurries to the socket, feet keeping up with the floor
            return marks('plug', e, [[0, 0], [420, 5]], { rock: e > 300 ? Math.sin(e / 38) * .5 * (1 - clamp01((e - 300) / 500)) : 0 });
        }
        if (state === 'line' && has('plug')) return e < PLUGGED_MS ? marks('plug', e, [[0, 5], [JACK_MS, 10.6], [JACK_MS + 1, 11], [850, 16], [PLUGGED_MS, 23]]) : { clip: 'plug', index: 23 + there((e - PLUGGED_MS) / 125, 19) };
        if (state === 'charge' && has('charge')) { const up = ease(e / 900); return { clip: 'charge', index: there(e / 120, atlases.charge.frames.length), lift: 78 * up + Math.sin(e / 520) * 9 * up }; }
        if (state === 'dying') { const q = e - DIE_MS; return doll({ dead: true, tilt: q < 0 ? along(e, [[0, 0], [250, 12], [DIE_MS, 9]]) + (e < 600 ? Math.sin(e / 40) * 2 : 0) : 12 * Math.sin(clamp01(q / PLUG_MS) * Math.PI), lift: q > 0 ? Math.abs(Math.sin(q / 150)) * 12 * (1 - clamp01(q / PLUG_MS)) : 0 }); }
        if (state === 'line' || state === 'charge') { const up = ease(e / 700) * (state === 'line' ? .35 : 1) + (state === 'charge' ? .35 * (1 - ease(e / 700)) : 0), o = { lift: 78 * up + Math.sin(now / 520) * 9 * up, tilt: -5 * up + Math.sin(now / 700) * 2 }; return doll(o); }
        if (state === 'drop') return e < 200 && has('heavy') && has('charge') ? { clip: 'charge', index: 5, lift: 78 * (1 - (e / 200) * (e / 200)) } : marks('heavy', e, [[200, 0], [290, 1.5], [900, 7], [1250, 12], [DROP_MS, 14.9]], { sq: 0 }) || doll({ lift: along(e, [[0, 78], [260, 0, 1]]), tilt: along(e, [[0, -5], [260, 22], [600, 17], [DROP_MS - 300, 15], [DROP_MS, 0]]) + Math.sin(e / 180) * 2, sq: along(e, [[240, 0], [300, 2.4], [560, .6]]) });
        const hu = now - hurtAt; if (hu < hurtMs()) return (hurtBad ? marks('heavy', hu, [[0, 0], [110, 2], [480, 7], [800, 11.5], [HEAVY_MS, 14.9]]) : marks('hurt', hu, [[0, 0], [90, 3], [260, 6], [HURT_MS, 15]])) || doll({ tilt: (hurtBad ? -27 : -15) * Math.pow(1 - hu / hurtMs(), 1.3), lift: hurtBad ? 34 * Math.sin(clamp01(hu / 380) * Math.PI) : 0, sq: 1.1 * Math.sin(Math.PI * clamp01(hu / 260)) });
        if (turn) return doll({ thin: Math.max(.45, Math.abs(1 - 2 * clamp01((now - turn.at) / TURN_MS))) });
        if (walking) return loop('walk', now - walking + WALK_JOIN / WALK_FPS * 1000, WALK_FPS) || doll({ tilt: 6 + Math.sin((now - walking) / 105) * 2, lift: Math.abs(Math.sin((now - walking) / 210)) * 11 });
        return doll({});
    }
    function scrolling(t, ms) {                                    // phone closer, finger up, tap tap tap, then a glance at Olly as it takes effect
        if (!has('scroll')) return null;
        const a = 300, b = ms - 330; return { clip: 'scroll', phone: t > 200 && t < b + 100, index: t < a ? t / a * 9 : t < b ? 10 + (t - a) / 1000 * 14 % 17 : 27 + clamp01((t - b) / 330) * 6.9 };
    }
    const lineAt = () => has('plug') ? PLUGGED_MS : 0;             // she plugs in first (the cable goes in at JACK_MS), then says her line
    const there = (t, n) => { t %= n * 2 - 2; return t < n ? t : n * 2 - 2 - t; };   // forwards then backwards through n pictures, so a loop never jumps
    const smackAt = i => wind + SMACK_HIT * .5 + i * SMACK_GAP;   // when smack number i lands
    const phoneAt = p => { const f = p?.clip && atlases[p.clip]?.frames[Math.floor(p.index)], [x, y] = f?.length > 6 ? [f[6] * RS, f[7] * RS] : p?.clip === 'count' ? bend(PHONE[0], PHONE[1], p.tilt || 0) : p?.clip ? [PHONE[0] - (p.phone ? 16 * RS : 0), PHONE[1] + (p.phone ? 47 * RS : 0)] : bend(PHONE[0], PHONE[1], p?.tilt || 0); return [api.getX() + x * -dir(), api.floorY + y - (p?.lift || 0)]; };
    // ---- drawing
    function ring(c, ...a) { c.save(); c.translate(0, -18); api.ring(c, ...a); api.ring(c, ...a); c.restore(); }   // drawn twice: her carpet is purple and pink too
    function shadowAt(c, x, y, w, a) { c.save(); c.translate(x, y); c.scale(1, .17); const g = c.createRadialGradient(0, 0, w * .3, 0, 0, w); g.addColorStop(0, `rgba(10,3,20,${.85 * a})`); g.addColorStop(.55, `rgba(10,3,20,${.5 * a})`); g.addColorStop(1, 'rgba(10,3,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, w, 0, 7); c.fill(); c.restore(); }
    function drawBubble(c, x, y, text) {                          // the same bubble Ginger and Arabella use
        c.save(); c.font = '600 20px "Cormorant Garamond", Georgia, serif'; const w = c.measureText(text).width + 34, h = 42; x = Math.max(w / 2 + 20, Math.min(api.W - w / 2 - 20, x));
        c.fillStyle = 'rgba(24,14,28,.88)'; c.strokeStyle = 'rgba(239,183,201,.7)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 12); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 4, y + 12); c.lineTo(x + 10, y); c.fill(); c.fillStyle = '#fbeef6'; c.textAlign = 'center'; c.fillText(text, x, y - h / 2 + 7); c.restore();
    }
    function drawIcon(c, kind, x, y, k) {                         // what she is about to do, floating off her phone, so the purple moves can be told apart
        c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = 'rgba(26,10,34,.92)'; c.strokeStyle = '#d9a6ff'; c.lineWidth = 3; c.beginPath(); c.roundRect(-27, -27, 54, 54, 15); c.fill(); c.stroke(); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = c.fillStyle = '#f6e6ff'; c.beginPath();
        if (kind === 'flash') { c.moveTo(5, -17); c.lineTo(-10, 3); c.lineTo(0, 3); c.lineTo(-5, 17); c.lineTo(10, -4); c.lineTo(0, -4); c.closePath(); c.fill(); }
        else if (kind === 'summon') { c.arc(-5, -7, 7, 0, 7); c.fill(); c.beginPath(); c.arc(-5, 14, 12, Math.PI, 0); c.fill(); c.beginPath(); c.moveTo(14, -12); c.lineTo(14, 2); c.moveTo(7, -5); c.lineTo(21, -5); c.stroke(); }
        else if (kind === 'dead') { c.lineWidth = 4; c.roundRect(-18, -10, 32, 20, 4); c.stroke(); c.fillRect(17, -4, 4, 8); c.fillStyle = '#ff5470'; c.fillRect(-14, -6, 4, 12); }
        else if (kind === 'block') { c.arc(0, 0, 15, 0, 7); c.moveTo(-10, -10); c.lineTo(10, 10); c.stroke(); }
        else { c.arc(0, 0, 6, 0, 7); c.fill(); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 14, -.8, .8); c.stroke(); c.beginPath(); c.arc(0, 0, 14, Math.PI - .8, Math.PI + .8); c.stroke(); }
        c.restore();
    }
    function drawFollower(c, f, now) {
        const im = followerArt[f.k]; if (!ready(im)) return;
        const run = f.st === 'in' || f.st === 'out', h = FOLLOWER_H, w = im.naturalWidth * h / im.naturalHeight, q = f.st === 'pop' ? (now - f.at) / 380 : 0, away = f.st === 'in' ? Math.sign(f.goal - f.x) : f.st === 'out' ? (f.x > api.W / 2 ? 1 : -1) : Math.sign(api.playerX() - f.x) || 1;
        c.save(); c.globalAlpha *= clamp01(1 - q); c.translate(f.x + (q ? Math.sign(f.x - api.playerX()) * 60 * q : 0), api.floorY + 6 - (run ? Math.abs(Math.sin((now + f.seed * 90) / 85)) * 16 : 0));
        c.rotate((run ? .09 * away : Math.sin(now / 300 + f.seed) * .018) + q * .7 * Math.sign(f.x - api.playerX())); c.scale(away * FOLLOWER_FACES[f.k], 1); c.drawImage(im, -w / 2, -h, w, h); c.restore();
    }
    const DOCK = 320 / 616, SOCKET = 428 * DOCK;                  // the charger is 320 tall in the fight; SOCKET = how high up its socket is
    const CRACKS = [[28, -272, 44, -300, 40, -330, 46, -352], [28, -272, -2, -290, -30, -296, -44, -306], [28, -272, 10, -236, -18, -220, -40, -214], [28, -272, 20, -320, -2, -348, -8, -384], [28, -272, 40, -240, 34, -214, 42, -196], [-2, -290, -14, -258, -40, -250], [-62, -330, -70, -300, -60, -262], [66, -210, 58, -176, 68, -140]];
    function drawCharger(c, now) {
        const g = charger, on = state === 'charge' || state === 'line' && (now - start >= JACK_MS || !has('plug')), rise = ease((now - g.at - 200) / 400), gone = g.left ? 1 - clamp01((now - g.left) / 500) : g.broken ? 1 - clamp01((now - g.broken - 2400) / 600) : 1; if (gone <= 0 || rise <= 0) return;
        const j = Math.max(0, 1 - (now - g.hit) / 220), dmg = 1 - Math.max(0, g.hp) / CHARGER_HP, put = im => { if (ready(im)) c.drawImage(im, -150, -628, 300, 640); };
        c.save(); c.globalAlpha *= gone; c.translate(g.x + Math.sin(now / 14) * 7 * j, api.floorY + 6); c.rotate(g.broken ? .04 : dmg * .03); c.scale(DOCK * rise, DOCK * rise); c.imageSmoothingQuality = 'high';
        if (g.broken) { put(dock.broken); c.restore(); return; }
        if (on) { c.shadowColor = `rgba(70,190,255,${.9 - dmg * .5})`; c.shadowBlur = 26; } put(dock.off); c.shadowBlur = 0; if (on) { c.save(); c.globalAlpha *= (.82 + .18 * Math.sin(now / 260)) * (1 - dmg * .35); put(dock.on); c.restore(); }   // the blue lights breathe slowly, and get weaker as it cracks
        if (dmg > 0) { c.lineCap = c.lineJoin = 'round'; const n = Math.ceil(dmg * CRACKS.length); for (const [w, col] of [[9, 'rgba(8,10,24,.9)'], [3.5, '#dfe6ff']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (const q of CRACKS.slice(0, n)) for (let i = 0; i < q.length; i += 2) c[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]); c.stroke(); } }
        c.restore();
    }
    function drawCable(c, now, p) {
        if (!charger || charger.broken || charger.left || (state !== 'line' && state !== 'charge')) return;
        const inn = state === 'line' && has('plug') ? ease((now - start) / JACK_MS) : 1, [fx, fy] = phoneAt(p), x0 = charger.x, y0 = api.floorY + 6 - SOCKET, x1 = x0 + (fx - x0) * inn, y1 = y0 + (fy + 62 * RS - y0) * inn, mx = (x0 + x1) / 2, my = Math.max(y0, y1) + 90, at = t => [(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * my + t * t * y1];
        c.save(); c.lineCap = 'round'; for (const [w, col] of [[11, '#150a1c'], [6, '#ff7cc0']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); }
        if (state === 'charge') for (let i = 0; i < 3; i++) { const [x, y] = at((now / 900 + i / 3) % 1); c.fillStyle = '#b6ffcd'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } c.restore();
    }
    function drawPost(c, now) {                                   // the photo her phone took as it hit him
        const t = now - post.at; if (t > 3600) { post = null; return; }
        const up = ease(t / 260) * (1 - ease((t - 3200) / 400)), w = 236, h = 306, face_ = faces[post.f], x = api.W / 2 + post.side * 300, y = 40 - FLOOR_DOWN + h / 2 + (1 - up) * -60;
        c.save(); c.globalAlpha *= up; c.translate(x, y); c.rotate(post.side * .05); c.scale(.8 + .2 * up, .8 + .2 * up); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 22; c.fillStyle = '#17101d'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 16); c.fill(); c.shadowBlur = 0; c.lineWidth = 3; c.strokeStyle = '#ff6db6'; c.stroke();
        c.textAlign = 'left'; c.font = '700 15px system-ui, sans-serif'; c.fillStyle = '#fbeef6'; c.fillText('@gothica.tiktokica', -w / 2 + 14, -h / 2 + 25);
        c.save(); c.beginPath(); c.roundRect(-w / 2 + 12, -h / 2 + 36, w - 24, w - 24, 8); c.clip(); c.fillStyle = '#5b2b72'; c.fillRect(-w / 2, -h / 2, w, h); if (ready(face_.img)) { const [sx, sy, s] = FACE_CROP[face_.n]; c.drawImage(face_.img, sx, sy, s, s, -w / 2 + 12, -h / 2 + 36, w - 24, w - 24); } c.restore();
        const n = post.likes * ease((t - 250) / 2600), beat = 1 + .18 * Math.max(0, Math.sin(t / 90)) * (t < 2800 ? 1 : 0); drawHeart(c, -w / 2 + 28, h / 2 - 22, 11 * beat); c.font = '700 17px system-ui, sans-serif'; c.fillText(`${count(n)} likes`, -w / 2 + 48, h / 2 - 16); c.restore();
        if (t > 200 && t < 3000) for (let i = 0; i < 9; i++) { const q = (t / 1100 + i * .37) % 1; drawHeart(c, x + w * .42 + Math.sin(i * 9 + t / 200) * 16, y + h / 2 - 20 - q * 270, 7 + i % 3 * 3, up * Math.sin(q * Math.PI)); }
    }
    function drawPoll(c, now) {
        const t = now - poll.at, up = ease(t / 220), w = 400, h = 176, x = api.W / 2, y = 34 - FLOOR_DOWN, sure = t > POLL_MS * .7;
        c.save(); c.globalAlpha *= up; c.translate(x, y); c.fillStyle = 'rgba(20,10,28,.94)'; c.strokeStyle = '#c86bff'; c.lineWidth = 3; c.beginPath(); c.roundRect(-w / 2, 0, w, h, 16); c.fill(); c.stroke();
        c.fillStyle = '#ff3f6e'; c.beginPath(); c.roundRect(-w / 2 + 14, 12, 52, 22, 6); c.fill(); c.textAlign = 'center'; c.font = '800 14px system-ui, sans-serif'; c.fillStyle = '#fff'; c.fillText('LIVE', -w / 2 + 40, 28);
        c.textAlign = 'left'; c.font = '700 16px system-ui, sans-serif'; c.fillText('What should I do to him?', -w / 2 + 78, 28); c.textAlign = 'right'; c.font = '600 13px system-ui, sans-serif'; c.fillStyle = '#cbb7d6'; c.fillText(`${count(poll.viewers + t)} watching`, w / 2 - 14, 28);
        poll.opts.forEach((k, i) => { const v = votes(now, i), yy = 46 + i * 41, win = sure && i === poll.win; c.fillStyle = '#34203f'; c.beginPath(); c.roundRect(-w / 2 + 14, yy, w - 28, 33, 9); c.fill(); c.fillStyle = win ? '#e0529f' : '#74479a'; c.beginPath(); c.roundRect(-w / 2 + 14, yy, Math.max(18, (w - 28) * v), 33, 9); c.fill(); c.textAlign = 'left'; c.font = `${win ? 800 : 600} 17px system-ui, sans-serif`; c.fillStyle = '#fff'; c.fillText(POLL[k], -w / 2 + 26, yy + 23); c.textAlign = 'right'; c.fillText(`${Math.round(v * 100)}%`, w / 2 - 26, yy + 23); });
        c.restore();
    }
    return {
        name: 'THE TIKTOK GOTH',
        hitRange: 270, bodyGap: 145, hurtRate: 1.2,               // hurt sounds are borrowed until hers exist
        background: arena, backdropDim: .12,
        floorShift: FLOOR_DOWN, ollyNudge: OLLY_DOWN, batteryBar: true,
        countdownAt: [api.W / 2, api.H / 2 - 50 - FLOOR_DOWN],
        hidesOlly: () => false, solid: () => false,
        untargetable: () => !!deathAt || ['dying', 'line', 'charge'].includes(state),
        stunned: () => state === 'drop' || state === 'huff',      // unplugged, or annoyed that he looked away: his hits do extra
        bowBusy: () => ['dying', 'line', 'charge'].includes(state),
        holdsFight: () => hold,
        blocks: (act, now) => { if (blockOn(now) !== act) return false; denied = now; api.status(`${BUTTONS[act]} is blocked. She has blocked you.`); return true; },
        freePunch: () => { const r = reach(); return r ? (r.x < api.playerX() ? 'left' : 'right') : state === 'charge'; },   // punches on followers and the charger do not use up his combo
        ollyTimer: now => { const b = blockOn(now); return b ? { text: `${BUTTONS[b]} blocked ${((blockEnd - now) / 1000).toFixed(1)}s`, color: now - denied < 350 ? '#ff8fa8' : '#e2b8ff' } : null; },
        onDodge() {},
        onPunch(now) { const r = reach(); if (!r) return; if (r.f) pop(r.f, now); else hitCharger(1, now); },
        shieldHit(now, heavy) { if (state !== 'charge' || !charger || !heavy) return false; followers.filter(f => standing(f) && Math.abs(f.x - api.playerX()) < FOLLOWER_REACH).forEach(f => pop(f, now)); hitCharger(CHARGER_HEAVY, now); return true; },   // a heavy hit clears the followers in front of it too
        onHit(now, heavy) {
            hitAt = now;
            if (state === 'smack' && landed < smacks) { hurtBad = !!heavy; hurtAt = now; rest(now, heavy ? 1300 : 950); api.status('Interrupted! Terrible angle anyway.'); return; }
            if (state === 'idle') { if (!(hurtBad && now - hurtAt < 500)) { hurtBad = !!heavy; hurtAt = now; } turn = null; nextAt = Math.max(nextAt, hurtAt + hurtMs() + 40); api.setX(clampX(api.getX() + (api.getX() >= api.playerX() ? 1 : -1) * 16)); }
        },
        onHalf(now) { enraged = true; look(); plugIn(now, true); },
        resumeHalf() { enraged = true; },
        countdownTick(now, ms) { cdSeen = now; cdElapsed = ms; },
        start(now) { cleanUp(); set('idle', now); nextAt = Infinity; api.setX(api.W - 330); face = 'left'; },
        ready(now) { nextAt = now + 700; if (enraged) plugIn(now, false); },   // Try Again after half health starts from the moment she plugs in
        die(now) { cleanUp(); deathAt = now; api.status(''); return 1500; },   // a boss has no death clip: her defeat cutscene (still to come) takes over here
        stop() { cleanUp(); },
        update(dt, now) {
            if (deathAt) return;
            const e = now - start, x = api.getX(), px = api.playerX();
            updateFollowers(dt, now);
            for (const q of puffs) { q.vy += (q.kind === 'heart' ? 90 : 900) * dt; q.x += q.vx * dt; q.y = Math.min(api.floorY + 4, q.y + q.vy * dt); } puffs = puffs.filter(q => now - q.born < q.life);
            const lo = api.hpFrac() <= .2; if (lo !== low) { low = lo; api.hudClass('low', lo); }   // the battery goes red for the last fifth
            if (blocked && now >= blockEnd) { blocked = null; api.status('Unblocked.'); }
            if (state === 'idle') return updateIdle(dt, now);
            if (state === 'smack') {
                if (!landed && e < wind * .75) { look(); const gap = Math.abs(px - x); toX = clampX(x + dir() * Math.max(0, Math.min(SMACK_LUNGE, gap - 190))); fromX = x; }   // she steps in as she swings
                else if (e < wind) api.setX(fromX + (toX - fromX) * ease((e / wind - .75) / .25));
                else if (landed && landed < smacks && Math.abs(px - x) > 190) api.setX(clampX(x + dir() * SMACK_STEP / SMACK_GAP * 1000 * dt));   // and keeps coming a little between them, so walking backwards is not enough on its own but a roll is
                if (landed < smacks && e >= smackAt(landed)) {
                    const n = ++landed, final = n === smacks, was = api.getX(); struck = true; api.sfx('olly-heavy-attack', .6, n % 2 ? 1.3 : 1.5);
                    const inFront = (px - was) * dir() > -40, hit = inFront && api.hurt(final ? LAST_DMG : SMACK_DMG, SMACK_REACH, 'PHONE SMACK', { push: final ? 70 : 12 });   // rolled behind her = the rest miss
                    if (hit) { api.shake?.(final ? .35 : .15); api.status(final ? 'Smile. It is already online.' : n % 2 ? 'Left.' : 'Right.'); }
                    if (hit && final) post = { at: now, f: Math.floor(Math.random() * 3), likes: 9000 + Math.random() * 80000, side: x > px ? -1 : 1 };
                }
                if (e >= smackAt(smacks - 1) + SMACK_HIT + SMACK_AFTER) rest(now, 800);
            } else if (state === 'flash') {
                if (!struck) look();
                if (!struck && e >= wind) {
                    struck = true; flashAt = now; dazzled = (api.facing() === 'right') === (x >= px); api.sfx('interact', .7, 1.8);
                    if (dazzled) { api.hurtDirect(FLASH_DMG, 'FLASH'); blindUntil = now + BLIND_MS; api.status('He looked. He can see nothing but regret.'); }
                    else api.status('He looked away. She hates that. HIT HER!');
                }
                if (struck && e >= wind + FLASH_AFTER) { if (dazzled) rest(now, 420); else { set('huff', now); } }
            } else if (state === 'huff') { look(); if (e >= HUFF_MS) rest(now, 500); }
            else if (state === 'summon') { look(); if (!struck && e >= wind) { struck = true; summonedAt = now; spread(now); api.status(`The gothies are filming. Every like heals her. Punch them (${actionHint('attack')}).`); } if (e >= wind + 350) rest(now, 900); }
            else if (state === 'block') {
                look();
                if (!struck && e >= wind) {
                    struck = true;
                    if (api.isDodging(now)) api.status('He rolled out of shot. Not blocked.');
                    else { const o = api.olly, n = { punch: followers.length ? 0 : .6 + o.punches(9000) * .8, dodge: .6 + o.dodges(9000), jump: .3 + o.jumps(9000), heavy: .35 }; blocked = o.choose(n); blockEnd = now + BLOCK_MS; api.hurtDirect(BLOCK_DMG, 'BLOCKED'); api.status(`Blocked: ${BUTTONS[blocked].toLowerCase()}.${n[blocked] > 2 ? ' It was his favourite.' : ''}`); }
                }
                if (e >= wind + 350) rest(now, 550);
            } else if (state === 'poll') { look(); if (e >= POLL_MS) { const id = poll.opts[poll.win]; poll = null; begin(id, now); } }
            else if (state === 'dying') {
                if (e >= DIE_MS) { const q = clamp01((e - DIE_MS) / PLUG_MS); if (spoke === 0) { spoke = 1; face = toX > fromX ? 'right' : 'left'; } api.setX(fromX + (toX - fromX) * ease(q)); if (q >= 1) { look(); set('line', now); } }
            } else if (state === 'line') { look(); if (!struck && e >= JACK_MS && has('plug')) { struck = true; const [fx, fy] = phoneAt(cur); puff(fx, fy + 40, 8, 260, now, 'spark'); } if (e >= lineAt() + HALF_LINE.ms + 250) { hold = false; set('charge', now); api.hudClass('charging', true); teach('purple'); guardAt = now + 1100; api.status(`She is charging. Break the charger (${actionHint('attack')}).`); [-1, 1].forEach(s => guard(now, s)); } }
            else if (state === 'charge') {
                look(); frac = Math.min(1, frac + CLIMB * dt); api.setHpFrac(frac);
                if (now >= guardAt) { guardAt = now + GUARD_EVERY; if (followers.filter(standing).length < GUARD_MAX) guard(now, 0); }
                if (frac >= 1) unplug(now, false);
            } else if (state === 'drop') { if (e >= DROP_MS) rest(now, 500); }
        },
        drawUnder(c, now) {
            const fy = api.floorY, up = clamp01(Math.abs(api.playerLift?.() || 0) / 160), on = 1 - .55 * up;
            shadowAt(c, api.playerX() - 24, fy + 4, 40, on); shadowAt(c, api.playerX() + 26, fy + 4, 40, on);
            const lift = clamp01((cur?.lift || 0) / 130); shadowAt(c, api.getX(), fy + 1, 84 - 24 * lift, 1 - .5 * lift);
            for (const f of followers) shadowAt(c, f.x, fy + 4, 56, f.st === 'pop' ? .3 : .85);
            if (charger) { shadowAt(c, charger.x, fy + 5, 80, charger.left || charger.broken ? .4 : 1); drawCharger(c, now); }
            for (const f of followers) if (!f.guard) drawFollower(c, f, now);
        },
        draw(c, now) {
            const e = now - start, x = api.getX(), fy = api.floorY, px = api.playerX();
            if (state === 'smack' && !struck) ring(c, px, 125, 'pink', e / smackAt(0), false, now, wind);
            if (['flash', 'summon', 'block'].includes(state) && !struck) ring(c, state === 'summon' ? x : px, 120, 'purple', e / wind, false, now, wind);
            if (state === 'poll') ring(c, x, 120, 'purple', e / POLL_MS, false, now, POLL_MS);
            const p = pose(now, e), h = clamp01((now - hitAt) / 300), jolt = h < 1 && !deathAt ? (x >= px ? 1 : -1) * 13 * Math.pow(1 - h, 2) : 0, was = cur; cur = { ...p, face };
            const at = (q, f, alpha) => {
                c.save(); c.globalAlpha *= alpha; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.translate(x + jolt, fy - (q.lift || 0)); c.scale((f === 'left' ? 1 : -1) * (q.thin || 1), 1); if (q.rock) c.rotate(q.rock * Math.PI / 180);
                if (state === 'charge') { c.shadowColor = 'rgba(125,255,168,.85)'; c.shadowBlur = 20 + 8 * Math.sin(now / 330); }
                if (q.sq) c.scale(1 + .045 * q.sq, 1 - .05 * q.sq); const ok = drawBent(c, q.clip || 'idle', q.index, q.tilt || 0); c.restore(); return ok;
            };
            if (was && was.clip !== p.clip && was.face === face && !p.thin && p.clip !== 'hurt' && p.clip !== 'heavy') { prev = was; prevAt = now; } const mix = prev ? (now - prevAt) / FADE_MS : 1; if (mix >= 1 || mix < 0) prev = null;
            drawCable(c, now, p); const ok = at(p, face, 1); if (prev) at(prev, prev.face, 1 - mix);   // one clip melts into the next
            if (!ok) { c.save(); c.translate(x, fy); c.fillStyle = 'rgba(190,120,255,.4)'; c.beginPath(); c.ellipse(0, -TALL / 2, 70, TALL / 2, 0, 0, 7); c.fill(); c.restore(); }   // her art has not arrived yet
            for (const f of followers) if (f.guard) drawFollower(c, f, now);
            const [fx, fy2] = phoneAt(p);
            if (['flash', 'summon', 'block', 'poll'].includes(state) && !(struck && e > wind + 150)) drawIcon(c, state, fx - dir() * -34, fy2 - 62 - Math.sin(now / 200) * 4, ease(e / 200));
            if (state === 'dying' && e > 200 || state === 'line' && has('plug') && e < JACK_MS) drawIcon(c, 'dead', fx + dir() * 34, fy2 - 62, ease((e - 200) / 200));   // her battery is empty
            if (state === 'flash' && !struck) { const q = clamp01(e / wind), r = 14 + 46 * q * q; const g = c.createRadialGradient(fx, fy2, 0, fx, fy2, r); g.addColorStop(0, `rgba(255,236,250,${.35 + .45 * q})`); g.addColorStop(1, 'rgba(226,170,240,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(fx, fy2, r, 0, 7); c.fill(); c.restore(); }   // it only ever grows: nothing flickers
            for (const l of likes) drawHeart(c, l.x, l.y, 13);
            for (const q of puffs) { const t = (now - q.born) / q.life; if (q.kind === 'heart') drawHeart(c, q.x, q.y, q.r * 1.2, 1 - t); else { c.save(); c.globalAlpha = 1 - t; c.strokeStyle = '#a8ffc4'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .035, q.y - q.vy * .035); c.stroke(); c.restore(); } }
        },
        drawOver(c, now) {
            const px = api.playerX(), fy = api.floorY, x = api.getX(), e = now - start;
            if (state === 'flash' && !struck && (!asked.back || asked.back === start)) { asked.back = start; const safe = (api.facing() === 'right') !== (x >= px); label(c, safe ? 'STAY LIKE THAT' : 'TURN YOUR BACK', px, fy - 345, 25, safe ? '#bff5cf' : '#ffd1ea'); }   // only for the first flash of the fight
            // one soft bloom of light from her phone: up in a quarter of a second, then away. Lilac and never full white. If he looked, a haze stays on his eyes and thins out
            const t = now - flashAt; if (t >= 0 && t < BLIND_MS + 300) {
                const [ax, ay] = flashFrom || (flashFrom = phoneAt(cur)), top = dazzled ? .84 : .2, a = top * ease(t / 250) * (dazzled ? 1 - ease((t - 1700) / (BLIND_MS - 1700)) : 1 - ease((t - 250) / 550));
                if (a > .004) { const g = c.createRadialGradient(ax, ay, 0, ax, ay, 1500); g.addColorStop(0, `rgba(236,214,238,${a})`); g.addColorStop(1, `rgba(196,160,212,${a * .93})`); c.fillStyle = g; c.fillRect(-40, -FLOOR_DOWN - 40, api.W + 80, api.H + 80); }
            } else flashFrom = null;
            if (state === 'line' && e >= lineAt() && e < lineAt() + HALF_LINE.ms) drawBubble(c, x, fy - TALL - 96, HALF_LINE.text);
            if (state === 'charge') {
                label(c, `${Math.floor(frac * 100)}%`, x, fy - TALL - 112, 46, '#a6ffc3');
                if (e < 6000) label(c, `${actionHint('attack')}: BREAK THE CHARGER`, Math.max(230, Math.min(api.W - 230, charger.x)), fy - 345, 22, '#ffd1ea');
            }
            if (post) drawPost(c, now);
            if (poll) drawPoll(c, now);
        }
    };
}
