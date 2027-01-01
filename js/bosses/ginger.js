// Goodbye Goth V12.21 - Ginger, The Pink Princess Goth, Level 4's boss (moves agreed with Scarlett, 31 Dec).
// She runs on Level 1's fight screen like Arabella: level1.js hands her `api` (positions, damage, rings, sounds) and she does the rest.
// Moves: HAMMER SWING (pink: punch her to stop it, or dodge), HAMMER SLAM (red: get out of the ring, then hit her while the hammer is stuck), BUBBLE TEA (yellow: duck the high pearls,
// low ones leave sticky puddles), BLOWN KISS (purple: if the heart lands, left and right swap), and after half health the HAMMER RALLY (purple: punch the hammer back until one of them misses).
//
// ART: every move is one of Scarlett's clips (31 Dec), built by tools/build_ginger_clips.py with one clean hammer in all of them. A clip is looked for by name (CLIPS below); if its sheet is missing a STAND-IN plays instead:
// her standing picture with empty hands, plus her hammer as a separate picture, both moved by code. The numbers in pose() are [ms, picture number in that sheet].
import { SH } from '../engine/shared.js?v=12320';
import { preloadSfx } from '../audio.js?v=12320';
import { actionHint } from '../controls.js?v=12320';

// ---- SIZE AND PLACE (version 2 of the test picture, 31 Dec; Scarlett has not said yes yet, so change them here and nowhere else)
const TALL = 465;            // Ginger from hair to sole, in px. Olly is 300
const FLOOR_DOWN = 102;      // how much lower than the usual Level 4 line both of them stand
const OLLY_DOWN = 9;         // and Olly a touch more, so his soles meet the same line

// ---- HER TWO SPOKEN LINES (Scarlett's own words, 31 Dec). To add a voice, save it as assets/audio/sfx/<voice>.mp3: it is found, played and timed by itself.
// Until then the bubble shows in silence for ms.
const INTRO_LINE = { text: 'Bow before your princess, peasant.', voice: 'ginger-intro', ms: 2400, ready: false };       // over her dance, just before the 3-2-1
const HALF_LINE = { text: 'When I kill you, can I keep your head?', voice: 'ginger-half', ms: 2400, ready: false };     // half health
const INTRO_PRE = 500, INTRO_POST = 500;
function findVoice(line) {
    const a = new Audio(); a.preload = 'metadata';
    a.onloadedmetadata = () => { line.ready = true; if (isFinite(a.duration)) line.ms = Math.max(1200, a.duration * 1000); preloadSfx([line.voice]); };
    a.src = `assets/audio/sfx/${line.voice}.mp3${V}`;
}

const DIR = 'assets/characters/ginger', V = '?v=12320';
const CLIPS = ['walk', 'setoff', 'idle', 'bare', 'hurt', 'heavy', 'swing', 'slam', 'tea', 'kiss', 'throw', 'rally', 'half'];
const atlases = {}, hammer = { img: new Image(), hand: [106.4, 72.6], scale: .9 }, arena = new Image(), glow = new Image();
let requested = false;
export function preloadGinger() {
    if (requested) return;
    requested = true;
    findVoice(INTRO_LINE); findVoice(HALF_LINE);
    arena.src = 'assets/arenas/ginger-arena.webp' + V; glow.src = 'assets/arenas/ginger-arena-glow.webp' + V; hammer.img.src = `${DIR}/hammer.webp${V}`;
    fetch(`${DIR}/atlas_data.json${V}`).then(r => r.json()).then(data => {
        if (data.hammer) Object.assign(hammer, data.hammer);
        for (const name of CLIPS) {
            const d = data[name]; if (!d) continue;
            const img = new Image(); img.src = `${DIR}/atlas/${name}.webp${V}`;
            atlases[name] = { img, frames: d.frames, scale: d.scale };
        }
    }).catch(() => {});
}
const ready = im => !!im && im.complete && im.naturalWidth > 0, has = n => ready(atlases[n]?.img) && atlases[n].frames.length > 0;
const RS = TALL / 577;                                           // 577 = her height in the clips' own pixels
const HAND = [86 * RS, -443 * RS], MOUTH = [17 * RS, -511 * RS];  // her raised fist and her lips in the standing picture, from the middle of her boots
const REST = 200, rad = d => d * Math.PI / 180;                  // the angle the hammer rests at on her shoulder (0 = pointing ahead, 90 = down, 180 = behind)
const clamp01 = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
// key frames: along(t, [[ms, value], ...]) glides from one value to the next. A third entry of 1 means it speeds up into that value (for a blow)
function along(t, k) {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const p = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (k[i][2] ? p * p : ease(p)); }
    return k[k.length - 1][1];
}
// Rows are [atlasX, atlasY, w, h, offX, offY] from the middle of her boots. All her sheets face RIGHT.
function drawFrame(c, name, index) {
    const pack = atlases[name]; if (!has(name)) return false;
    const f = pack.frames[Math.max(0, Math.min(pack.frames.length - 1, Math.floor(index)))], k = RS / pack.scale;
    c.drawImage(pack.img, f[0], f[1], f[2], f[3], f[4] * RS, f[5] * RS, f[2] * k, f[3] * k);
    return true;
}
// The stand-in bends like a person: her boots stay flat on the floor, the bend happens between the knees and the waist, and everything above the waist turns as one piece (tilt in degrees).
const BEND_LO = .16 * TALL, BEND_HI = .46 * TALL;
function bend(x, y, tilt) {                                       // where a point of the upright picture ends up, and how far it has turned
    const h = -y, t = rad(tilt), n = Math.max(1, Math.ceil((Math.min(h, BEND_HI) - BEND_LO) / 4)); let cx = 0, cy = -Math.min(h, BEND_LO), a = 0;
    if (h > BEND_LO) { const step = (Math.min(h, BEND_HI) - BEND_LO) / n; for (let i = 0; i < n; i++) { a = t * (i + .5) * step / (BEND_HI - BEND_LO); cx += Math.sin(a) * step; cy -= Math.cos(a) * step; } a = t * clamp01((h - BEND_LO) / (BEND_HI - BEND_LO)); }
    if (h > BEND_HI) { cx += Math.sin(t) * (h - BEND_HI); cy -= Math.cos(t) * (h - BEND_HI); }
    return [cx + x * Math.cos(a), cy + x * Math.sin(a), a];
}
function drawBent(c, t) {
    const pack = atlases.bare; if (!has('bare')) return false;
    if (Math.abs(t) < .3) return drawFrame(c, 'bare', 0);
    const f = pack.frames[0], k = RS / pack.scale, top = f[5] * RS, bot = top + f[3] * k;
    const slice = (y0, y1, over) => { const [x, y, a] = bend(0, y0, t), s0 = (y0 - top) / k, sh = Math.min((y1 - y0 + over) / k, f[3] - s0); c.save(); c.translate(x, y); c.rotate(a); c.drawImage(pack.img, f[0], f[1] + s0, f[2], sh, f[4] * RS, 0, f[2] * k, sh * k); c.restore(); };
    slice(-BEND_LO, bot, 0);
    const n = 44, st = (BEND_HI - BEND_LO) / n; for (let i = 0; i < n; i++) slice(-BEND_LO - (i + 1) * st, -BEND_LO - i * st, 4);
    slice(top, -BEND_HI, 2);
    return true;
}
function drawHammer(c, x, y, angle, centred = false) {           // x, y = where her hand holds it (or its middle, when it is flying)
    if (!ready(hammer.img)) return;
    const k = RS / hammer.scale, a = rad(angle);
    c.save(); c.translate(x, y); c.rotate(a); c.scale(k, Math.cos(a) < 0 ? -k : k);   // turned over when it points behind her, so the ribbon always hangs down
    c.drawImage(hammer.img, centred ? -hammer.img.naturalWidth * .62 : -hammer.hand[0], -hammer.hand[1]); c.restore();
}
function heartPath(c, r) { c.beginPath(); c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.5, -r * .1, -r * .85, -r * 1.15, 0, -r * .4); c.bezierCurveTo(r * .85, -r * 1.15, r * 1.5, -r * .1, 0, r * .9); c.closePath(); }
function drawHeart(c, x, y, r, tilt = 0, alpha = 1) {
    c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.rotate(tilt); heartPath(c, r);
    c.fillStyle = '#ff4fa3'; c.fill(); c.lineWidth = Math.max(2, r * .11); c.lineJoin = 'round'; c.strokeStyle = '#2a0a1e'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-r * .45, -r * .42, r * .2, r * .13, -.7, 0, 7); c.fill(); c.restore();
}

export function createGinger(api) {
    preloadGinger();
    // ---- numbers. All PROVISIONAL, for Scarlett to tune
    const WALK_FPS = 10.5, WALK_SPEED = 23.6 * WALK_FPS * RS / .806, SETOFF_FROM = 3, SETOFF_TO = 15, SETOFF_MS = 500, WALK_JOIN = 8, TURN_MS = 460, FADE_MS = 110;   // 23.6 px = how far one frame of her walk really carries her
    const NEAR = 330, FAR = 560;                                                                       // she likes to stand about this far from him
    const SWING_WIND = 800, SWING_HIT = 170, SWING_AFTER = 620, SWING_REACH = 400, SWING_DMG = 11;
    const SLAM_WIND = 1250, SLAM_DROP = 130, SLAM_LOCK = .68, SLAM_AT = 196, SLAM_R = 135, SLAM_DMG = 16, STUCK_MS = 2500, STUCK_HALF = 1900, PULL_MS = 420;
    const SIP_MS = 950, SHOT_GAP = 880, SHOT_WARN = 720, PEARL_SPEED = 760, PEARL_Y = 268, PEARL_DMG = 8, LOB_MS = 620, LOB_R = 78, PUDDLE_R = 95, PUDDLE_MS = 8000, PUDDLE_SLOW = .42;
    const KISS_WIND = 950, KISS_AFTER = 500, HEART_SPEED = 205, HEART_LIFE = 6500, HEART_DMG = 4, SMITTEN_MS = 3000;
    const THROW_WIND = 1150, FLIGHT_MS = 900, FLIGHT_FASTER = .84, FLIGHT_MIN = 400, RALLY_DMG = 14, BONK_DMG = 22, DAZE_MS = 2900, RALLY_REST = 14000;
    const H_TANTRUM = 1000, H_SILENCE = 540, H_TALK = Math.max(2050, HALF_LINE.ms), H_MS = Math.max(5000, H_TANTRUM + H_SILENCE + H_TALK + 300), STOMPS = [380, 900];   // the clip runs at its own speed: her lips move from 1.54 s to 3.6 s, then she giggles
    const LIGHT_MS = 560, HEAVY_MS = 1050;                                                             // how long her two hurt reactions last

    let introAt = -1e9, introSaid = true;
    let state = 'idle', start = 0, nextAt = Infinity, last = null, face = 'left', enraged = false, darkAt = -1;   // darkAt = when the arena turned (-1 = not yet)
    let walk = null, turn = null, idleAt = 0, hurtAt = -1e9, hurtBad = false, hitAt = -1e9, deathAt = 0;
    let wind = 0, laneX = 0, fromX = 0, toX = 0, struck = false, stuckEnd = 0, drags = 0;
    let shots = [], pearls = [], puddles = [], splats = [], shotNo = 0;
    let heart = null, smittenUntil = 0, puffs = [];
    let rally = null, rallyAt = -1e9, rallies = 0, pick0 = 0, loose = null, hold = false, spoke = false, stomps = 0;   // loose = the hammer lying on the floor after it has hit her
    let prev = null, prevAt = 0, cur = null;
    const asked = {};
    const dir = () => face === 'right' ? 1 : -1, clampX = v => Math.max(190, Math.min(api.W - 190, v)), quick = () => enraged ? .84 : 1;
    const hurtMs = () => hurtBad ? HEAVY_MS : LIGHT_MS;
    const smitten = now => now < smittenUntil;
    function set(s, now) { state = s; start = now; idleAt = now; walk = turn = null; struck = false; }
    function rest(now, wait) { set('idle', now); nextAt = now + wait * (enraged ? .68 : 1); }
    function teach(kind) { if (!asked[kind]) { asked[kind] = true; api.queueRingTutorial(kind); } }
    function look() { face = api.playerX() >= api.getX() ? 'right' : 'left'; }
    function puff(x, y, n, spread, now, kind) { for (let i = 0; i < n; i++) { const a = -Math.PI * Math.random(), v = spread * (.35 + Math.random() * .8); puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, born: now, life: 480 + Math.random() * 420, r: 5 + Math.random() * 8, kind }); } }
    const inPuddle = now => puddles.some(p => now - p.born > 60 && Math.abs(api.playerX() - p.x) < PUDDLE_R * .92);
    function pick(dist, now) {
        // she reads the fight (js/engine/olly-reader.js) and never uses the same move twice running
        const o = api.olly, w = { swing: 1.4, slam: 1.3, tea: 1, kiss: .9, rally: 0 };
        if (dist > SWING_REACH - 20) { w.swing = 0; w.tea = 1.7; w.kiss = 1.3; }
        // she is a spoilt hostess who owns the floor: sticky puddles where he likes to stand, then the hammer once he is in one
        if (inPuddle(now)) { w.slam *= 2.4; w.tea *= .4; }
        if (Math.abs(o.speed()) > 250) w.kiss *= 1.5;          // always running one way: let us see him do it backwards
        if (o.stillFor() > 1300) { w.slam *= 1.8; w.kiss *= 1.3; }
        if (o.ducks(6000) >= 3) w.slam *= 1.7;
        if (o.dodges(5000) + o.jumps(5000) >= 3) { w.tea *= 1.6; w.kiss *= 1.4; }
        if (o.punches(3500) >= 3) w.slam *= 1.5;              // the swing would only be interrupted
        if (heart || smitten(now)) { w.kiss = 0; w.swing *= 1.6; w.slam *= 1.3; }   // while he is confused, the hammer
        if (puddles.length >= 3) w.tea = 0; else if (puddles.length) w.slam *= 1.4;
        if (enraged && now - rallyAt > RALLY_REST) w.rally = 1.8;
        if (last) w[last] = 0;
        return o.choose(w);
    }
    // PLACEHOLDER wording (the small line under the fight): Scarlett has not approved these.
    function begin(id, now) {
        last = id; look();
        if (id === 'swing') { set('swing', now); wind = SWING_WIND * quick() + api.olly.hold(260); api.olly.expectHit(wind); teach('pink'); api.status('Ginger pulls her hammer back. Dodge, or hit her first.'); api.sfx('olly-heavy-attack', .3, 1.25); }
        else if (id === 'slam') { set('slam', now); wind = SLAM_WIND * quick() + api.olly.hold(300); api.olly.expectHit(wind); laneX = api.playerX(); fromX = toX = api.getX(); teach('red'); api.status('The hammer goes up. Do not be under it.'); api.warnSfx?.('windup', .7); }
        else if (id === 'tea') {
            set('tea', now); shotNo = 0; shots = []; const n = enraged ? 5 : 4, o = api.olly, high = o.ducks(6000) > o.jumps(6000) ? .35 : o.jumps(6000) > o.ducks(6000) ? .7 : .5;   // low ones for someone who always ducks, high ones for someone who always jumps
            for (let i = 0; i < n; i++) shots.push(i === 0 ? 'high' : shots.filter(s => s === 'low').length >= 2 ? 'high' : Math.random() < high ? 'high' : 'low'); if (!shots.includes('low')) shots[1 + Math.floor(Math.random() * (n - 1))] = 'low';
            teach('yellow'); api.status('Ginger pauses for bubble tea. Duck the high ones.'); api.sfx('cup-of-tea', .5, 1.3);
        }
        else if (id === 'kiss') { set('kiss', now); teach('purple'); api.status('Ginger blows a kiss. It is not a nice one.'); api.sfx('moth-veil', .5, 1.4); }
        else throwIt(now);
    }
    // ---- the rally
    function throwIt(now) { last = 'rally'; look(); set('throw', now); rally = null; rallyAt = now; teach('purple'); api.status(`She is going to throw it. ${actionHint('attack')} to punch it back.`); api.warnSfx?.('windup', .7); }
    function fly(phase, now, dur, x0, y0) { rally.phase = phase; rally.t0 = now; rally.dur = dur; rally.x0 = x0; rally.y0 = y0; }
    function serve(now) { const n = rally.n; fly('out', now, Math.max(FLIGHT_MIN, FLIGHT_MS * Math.pow(FLIGHT_FASTER, n * 2)), api.getX() + dir() * 170, api.floorY - 355); rally.batAt = now; api.sfx('olly-arrow-whoosh', .8, .55 + n * .07); }
    function endRally(now, wait) { rally = null; rallyAt = now; rest(now, wait); }
    function bonk(now) {
        rally = null; rallyAt = now; look(); set('daze', now); loose = { x: api.getX() - dir() * 165, at: now, from: [api.getX(), api.floorY - TALL - 10] };
        puff(api.getX(), api.floorY - TALL, 9, 260, now, 'heart'); api.shake?.(.5); api.sfx('chain-impact', .6, .7);
        api.status('Straight on the head. HIT HER!'); api.damage?.(BONK_DMG);
    }
    function cleanUp() { heart = null; pearls = []; puddles = []; shots = []; smittenUntil = 0; rally = null; loose = null; hold = false; }
    function goDark(now) { if (darkAt < 0) darkAt = now; }
    function updateRally(now) {
        const r = rally, px = api.playerX(), x = api.getX(), p = (now - r.t0) / r.dur;
        if (r.phase === 'out') {
            r.x = r.x0 + (px - r.x0) * p; r.y = r.y0 + (api.floorY - 190 - r.y0) * p - Math.sin(clamp01(p) * Math.PI) * 26;
            if (p >= 1) {
                if (api.isDodging(now) || api.isAirborne()) { r.side = Math.sign(px - x) || 1; fly('past', now, 420, r.x, r.y); api.status('It sails past him.'); }
                else { api.hurtDirect(RALLY_DMG, 'HAMMER'); fly('home', now, 700, r.x, r.y); }
            }
        } else if (r.phase === 'back') {
            r.x = r.x0 + (x + dir() * 80 - r.x0) * p; r.y = r.y0 + (api.floorY - (r.n >= r.need ? TALL + 5 : 350) - r.y0) * p - Math.sin(clamp01(p) * Math.PI) * 26;
            if (p >= 1) { if (r.n >= r.need) bonk(now); else serve(now); }
        } else if (r.phase === 'past') { r.x = r.x0 + r.side * 420 * p; r.y = r.y0; if (p >= 1) fly('home', now, 620, r.x, r.y); }
        else { r.x = r.x0 + (x - r.x0) * p; r.y = r.y0 + (api.floorY - 350 - r.y0) * p - Math.sin(clamp01(p) * Math.PI) * 130; if (p >= 1) endRally(now, 900); }
    }
    const windowMs = () => Math.min(330, rally.dur * .5);         // how early he may punch it: half the flight, never more than a third of a second
    // ---- pearls, puddles, the heart
    function shoot(kind, x, now) {
        const mx = api.getX() + dir() * (MOUTH[0] + 40), my = api.floorY + MOUTH[1];
        pearls.push(kind === 'high' ? { kind, x: mx, y: my, vx: dir() * PEARL_SPEED, born: now } : { kind, x: mx, y: my, x0: mx, y0: my, x1: x, born: now });
        api.sfx('olly-arrow-whoosh', .5, kind === 'high' ? 1.7 : 1.3);
    }
    function updateBits(dt, now) {
        const px = api.playerX();
        for (const p of pearls) {
            if (p.kind === 'high') {
                p.x += p.vx * dt; p.y += (api.floorY - PEARL_Y - p.y) * Math.min(1, dt * 9);
                if (!p.hit && Math.abs(p.x - px) < 34 && !api.isCrouching() && !api.isDodging(now)) { p.hit = p.gone = true; api.hurtDirect(PEARL_DMG, 'TAPIOCA PEARL'); }
                if (p.x < -60 || p.x > api.W + 60) p.gone = true;
            } else {
                const t = (now - p.born) / LOB_MS; p.x = p.x0 + (p.x1 - p.x0) * t; p.y = p.y0 + (api.floorY - p.y0) * t - Math.sin(clamp01(t) * Math.PI) * 120;
                if (t >= 1) { p.gone = true; puddles.push({ x: p.x1, born: now }); if (puddles.length > 4) puddles.shift(); puff(p.x1, api.floorY - 6, 8, 240, now, 'milk'); api.sfx('olly-land', .6, .7); if (Math.abs(px - p.x1) < LOB_R && !api.isDodging(now)) api.hurtDirect(PEARL_DMG, 'TAPIOCA PEARL'); }
            }
        }
        pearls = pearls.filter(p => !p.gone); puddles = puddles.filter(p => now - p.born < PUDDLE_MS);
        if (heart) {
            const h = heart, t = now - h.born, want = Math.sign(px - h.x); h.v += (want * HEART_SPEED * (enraged ? 1.2 : 1) - h.v) * Math.min(1, dt * 2.2);   // it turns slowly, so a roll straight through it works
            h.x += h.v * dt; h.y += (api.floorY - 175 - h.y) * Math.min(1, dt * 1.6);
            if (Math.abs(h.x - px) < 42 && !api.isDodging(now) && !api.isAirborne() && t > 250) { heart = null; smittenUntil = now + SMITTEN_MS; api.hurtDirect(HEART_DMG, 'SMITTEN'); puff(px, api.floorY - 220, 8, 230, now, 'heart'); api.status('Olly is smitten. Left is right. Right is left.'); api.sfx('moth-veil', .6, 1.8); }
            else if (t > HEART_LIFE) { puff(h.x, h.y, 7, 170, now, 'heart'); heart = null; }
        }
        for (const q of puffs) { q.vy += (q.kind === 'heart' ? 120 : 900) * dt; q.x += q.vx * dt; q.y = Math.min(api.floorY + 4, q.y + q.vy * dt); }
        puffs = puffs.filter(q => now - q.born < q.life);
    }
    // ---- standing about: walk up to him the way she faces, turn round on the spot, then attack
    function updateIdle(dt, now) {
        const x = api.getX(), d = api.playerX() - x, dist = Math.abs(d), to = d >= 0 ? 1 : -1, due = now >= nextAt;
        if (now - hurtAt < hurtMs()) { if (hurtBad && now - hurtAt < 280) api.setX(clampX(api.getX() + (api.getX() >= api.playerX() ? 1 : -1) * 420 * dt)); return; }   // a heavy hit sends her sliding back, so her flying boot clears him
        if (turn) { if (now - turn.at >= TURN_MS / 2 && !turn.done) { face = turn.to; turn.done = true; } if (now - turn.at >= TURN_MS) { turn = null; idleAt = now; } return; }
        if (walk) {
            const t = now - walk.at;
            if (walk.stop) { const q = (now - walk.stop) / (SETOFF_MS * .8); if (q >= 1) { walk = null; idleAt = now; } else api.setX(clampX(x + dir() * WALK_SPEED * .8 * (1 - q) * dt)); return; }
            if (dir() === to && dist < NEAR - 30 && t > 200) { walk = null; idleAt = now; return; }   // he came closer: no need to finish the stride
            const p = clamp01(t / SETOFF_MS); api.setX(clampX(x + dir() * WALK_SPEED * p * p * dt));
            const was = walk.f; if (p >= 1) walk.f += dt * WALK_FPS;
            const enough = dir() !== to || dist < (due ? NEAR - 10 : NEAR + 60) || due && dist < FAR && now > nextAt + 500 || clampX(x + dir() * 5) === x;
            if (p >= 1 && (enough || walk.want)) { walk.want = true; const a = ((WALK_JOIN - was) % 15 + 15) % 15; if (a <= walk.f - was) walk.stop = now; }   // she finishes the step before she stops
            return;
        }
        if (face !== (to > 0 ? 'right' : 'left')) { turn = { at: now, to: to > 0 ? 'right' : 'left' }; return; }
        if (due && dist < FAR + 60) { begin(pick(dist, now), now); return; }
        if (dist > (due ? FAR : NEAR + 130)) walk = { at: now, f: WALK_JOIN };
    }
    // ---- the picture she is on: a real clip if it has arrived (marks = [ms, how far through the clip]), otherwise her stand-in pose
    const real = (name, t, marks, more) => has(name) ? { clip: name, index: along(t, marks), ...more } : null;
    const PLANT = [-128, -258];                                   // where the hammer stands, head down, while her hands are busy
    function pose(now, e) {
        const doll = o => ({ tilt: 0, sq: 0, lift: 0, ham: REST, ...o }), breathe = Math.sin(now / 420) * .35;
        if (deathAt) return doll({ tilt: 9 * ease((now - deathAt) / 700), sq: 1.4 * ease((now - deathAt) / 700) });
        if (state === 'swing') return real('swing', e, [[0, 0], [wind * .6, 9], [wind - 70, 14], [wind + SWING_HIT * .55, 18], [wind + SWING_HIT, 20], [wind + SWING_HIT + SWING_AFTER * .4, 23], [wind + SWING_HIT + SWING_AFTER * .75, 28], [wind + SWING_HIT + SWING_AFTER, 32]]) || doll({
            tilt: along(e, [[0, 0], [wind * .55, -9], [wind, -11], [wind + SWING_HIT, 15, 1], [wind + SWING_HIT + 180, 12], [wind + SWING_HIT + SWING_AFTER, 0]]),
            ham: along(e, [[0, REST], [wind * .6, 226], [wind, 232], [wind + SWING_HIT, -14, 1], [wind + SWING_HIT + 170, -26], [wind + SWING_HIT + SWING_AFTER, REST - 360]]), sq: along(e, [[wind * .5, 0], [wind, .7], [wind + SWING_HIT, 0]]) });
        if (state === 'slam') { const se = stuckEnd || wind + 1, hop = clamp01(Math.abs(toX - fromX) / 90); return real('slam', e, [[0, 0], [wind * .4, 5], [wind - SLAM_DROP, 10], [wind, 14], [se, 52], [se + PULL_MS, 64]], { lift: hop * along(e, [[wind * .3, 0], [wind * .58, 46], [wind - SLAM_DROP, 24], [wind, 0, 1]]) }) || slamDoll(e, doll); }
        if (state === 'tea') { const end = SIP_MS + shots.length * SHOT_GAP; return real('tea', e, [[0, 3], [SIP_MS * .75, 15], [SIP_MS, 17], [end, 30], [end + 500, 42]], e < SIP_MS ? {} : { rock: teaLean(e) * .55 }) || doll({ ham: null, plant: ease(e / 320) * (1 - ease((e - end - 120) / 320)), cup: ease((e - 200) / 260) * (1 - ease((e - end) / 220)), tilt: teaLean(e), sq: teaLean(e) * -.06 }); }
        if (state === 'kiss') return real('kiss', e, [[0, 1], [KISS_WIND, 12], [KISS_WIND + KISS_AFTER, 22]]) || doll({ tilt: along(e, [[0, 0], [KISS_WIND * .6, -6], [KISS_WIND, 9], [KISS_WIND + KISS_AFTER, 0]]), sq: along(e, [[0, 0], [KISS_WIND * .6, .5], [KISS_WIND, -.3], [KISS_WIND + KISS_AFTER, 0]]) });
        if (state === 'throw') return real('throw', e, [[0, 0], [THROW_WIND * quick() * .55, 8], [THROW_WIND * quick() - 60, 13], [THROW_WIND * quick(), 14]]) || doll({ tilt: along(e, [[0, 0], [700, -13], [THROW_WIND * quick() - 130, -15], [THROW_WIND * quick(), 14, 1]]), ham: along(e, [[0, REST], [700, 262], [THROW_WIND * quick() - 130, 268], [THROW_WIND * quick(), 385, 1]]) });
        if (state === 'rally') { const b = rally ? now - rally.batAt : 1e9, near = rally?.phase === 'back' ? clamp01(((now - rally.t0) / rally.dur - .65) / .3) : 0; return real('rally', b, [[0, 0], [420, 8], [1000, 13]], near ? { index: 13 - 11 * near } : {}) || doll({ ham: null, tilt: along(b, [[0, 12], [260, 4], [520, 0]]) + (rally?.phase === 'back' ? -6 * clamp01((now - rally.t0) / rally.dur) : 0), sq: breathe }); }
        if (state === 'daze') { const back = ease((e - DAZE_MS + 300) / 300); return doll({ ham: null, pickUp: back, tilt: (Math.sin(e / 260) * 7 - 3) * (1 - back), sq: along(e, [[0, 2.2], [260, .4], [DAZE_MS, 0]]) }); }
        if (state === 'half') {
            const r = real('half', e, [[0, 0], [1500, 18], [1542, 19], [3583, 68], [3625, 69], [5000, 85]]); if (r) return r;
            if (e < H_TANTRUM) { const k = e / 283 * Math.PI, up = Math.abs(Math.sin(k)); return doll({ lift: up * 26, sq: up < .25 ? 1.1 : -.3, tilt: Math.sin(k) * 5, ham: REST + Math.sin(k) * 14 }); }
            const t = e - H_TANTRUM - H_SILENCE; return doll({ tilt: t > 0 && t < H_TALK ? Math.sin(t / 150) * 1.5 + 2 : 0, sq: t > 0 && t < H_TALK ? .3 * Math.abs(Math.sin(t / 118)) : breathe * .4 });
        }
        const hu = now - hurtAt; if (hu < hurtMs()) return (hurtBad ? real('heavy', hu, [[0, 0], [130, 6], [470, 13], [700, 21], [HEAVY_MS, 29]]) : real('hurt', hu, [[0, 0], [130, 5], [330, 8], [LIGHT_MS, 13]])) || doll({ tilt: -11 * Math.pow(1 - hu / hurtMs(), 1.4), sq: Math.sin(Math.PI * clamp01(hu / 260)) });
        if (walk) {
            const span = SETOFF_TO - SETOFF_FROM;
            if (walk.stop) return { clip: 'setoff', index: SETOFF_TO - (now - walk.stop) / (SETOFF_MS * .8) * span };
            const p = (now - walk.at) / SETOFF_MS; return p < 1 ? { clip: 'setoff', index: SETOFF_FROM + p * span } : { clip: 'walk', index: walk.f % 15 };
        }
        if (turn) { const q = (now - turn.at) / TURN_MS, k = q < .5 ? q * 2 : 2 - q * 2; return { clip: 'setoff', index: SETOFF_FROM + k * 6, thin: 1 - .45 * Math.pow(k, 5) }; }   // she steps towards us, then the other way
        const n = (now - idleAt) / 1000 * 24; return { clip: 'idle', index: n < 50 ? n : 4 + (n - 50) % 46 };     // her dance
    }
    function slamDoll(e, doll) {
        const se = stuckEnd || wind + 1, tug = struck && e < se ? Math.pow(Math.max(0, Math.sin((e - wind - 250) / 150)), 3) * (e > wind + 250 ? 1 : 0) : 0;
        return doll({ lift: along(e, [[wind * .3, 0], [wind * .58, 70], [wind - SLAM_DROP, 34], [wind, 0, 1]]), tilt: along(e, [[0, 0], [wind * .6, -14], [wind - SLAM_DROP, -15], [wind, 40, 1], [se, 40], [se + PULL_MS, 0]]) - tug * 5,
            ham: along(e, [[0, REST], [wind * .6, 272], [wind - SLAM_DROP, 280], [wind, 402, 1], [se, 402], [se + PULL_MS, REST + 360 - 0]]) + tug * 5, sq: e > wind && e < se ? .3 + tug * .7 : along(e, [[0, 0], [wind * .25, 1.3], [wind * .4, -.4], [wind, 0]]) });
    }
    function teaLean(e) { const t = e - SIP_MS; if (t < 0) return -5 * ease(e / SIP_MS); const k = t % SHOT_GAP; return t > shots.length * SHOT_GAP ? 0 : k < SHOT_WARN ? -7 * ease(k / SHOT_WARN) : 7 * (1 - (k - SHOT_WARN) / (SHOT_GAP - SHOT_WARN)); }
    // ---- drawing
    // her floor is busy, pink, and close to the message bar, so her rings sit 18 px higher than usual and are drawn twice to stand out
    function ring(c, ...a) { c.save(); c.translate(0, -18); api.ring(c, ...a); api.ring(c, ...a); c.restore(); }
    function drawCup(c, a) {                                      // PLACEHOLDER bubble tea, drawn by code until her tea clip exists
        const [x, y] = HAND; c.save(); c.globalAlpha *= clamp01(a); c.translate(x - 2, y - 14); c.lineJoin = 'round'; c.strokeStyle = '#2a0a1e'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(2, -26); c.lineTo(MOUTH[0] - x + 8, MOUTH[1] - y + 16); c.lineWidth = 11; c.stroke(); c.strokeStyle = '#ff8cc6'; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#2a0a1e'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(-21, -26); c.lineTo(21, -26); c.lineTo(15, 34); c.lineTo(-15, 34); c.closePath(); c.fillStyle = '#f3c9d9'; c.fill(); c.stroke();
        c.fillStyle = '#3a1a2a'; for (const [a1, b1] of [[-9, 27], [0, 28], [9, 27], [-5, 19], [5, 19], [-10, 13], [2, 11]]) { c.beginPath(); c.arc(a1, b1, 4.6, 0, 7); c.fill(); }
        c.beginPath(); c.roundRect(-24, -33, 48, 9, 4); c.fillStyle = '#ff5fae'; c.fill(); c.stroke(); c.restore();
    }
    function drawPose(c, p, x, fy, f, alpha) {
        c.save(); c.globalAlpha *= alpha; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.translate(x, fy - (p.lift || 0)); c.scale((f === 'right' ? 1 : -1) * (p.thin || 1), 1); if (p.rock) c.rotate(p.rock * Math.PI / 180);
        let ok;
        if (p.clip) ok = drawFrame(c, p.clip, p.index);
        else {
            if (p.plant) { const q = p.plant, w = [HAND[0] + (PLANT[0] - HAND[0]) * q, HAND[1] + (PLANT[1] - HAND[1]) * q]; drawHammer(c, w[0], w[1], REST + (90 - REST) * q); }
            c.scale(1 + .045 * p.sq, 1 - .05 * p.sq);
            const [hx, hy] = bend(HAND[0], HAND[1], p.tilt);
            const a = p.ham == null ? 0 : ((p.ham % 360) + 360) % 360, behind = a > 150 && a < 262;
            if (p.ham != null && behind) drawHammer(c, hx, hy, p.ham + p.tilt);      // on her shoulder it goes behind her
            ok = drawBent(c, p.tilt);
            if (p.ham != null) {
                if (!behind) { drawHammer(c, hx, hy, p.ham + p.tilt); c.save(); c.beginPath(); c.arc(hx, hy - 2, 27, 0, 7); c.clip(); drawBent(c, p.tilt); c.restore(); }   // in front of her, but her fingers stay round the handle
            }
            if (p.cup) { c.translate(hx - HAND[0], hy - HAND[1]); drawCup(c, p.cup); }
        }
        c.restore(); return ok;
    }
    function shadowAt(c, x, y, w, a) { c.save(); c.translate(x, y); c.scale(1, .17); const g = c.createRadialGradient(0, 0, w * .3, 0, 0, w); g.addColorStop(0, `rgba(18,4,30,${.85 * a})`); g.addColorStop(.55, `rgba(18,4,30,${.5 * a})`); g.addColorStop(1, 'rgba(18,4,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, w, 0, 7); c.fill(); c.restore(); }
    function drawPearl(c, x, y, r, now) { c.save(); c.translate(x, y); c.fillStyle = '#2b1420'; c.strokeStyle = '#ffb3d6'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,225,240,.85)'; c.beginPath(); c.ellipse(-r * .35, -r * .4, r * .28, r * .18, -.6, 0, 7); c.fill(); c.restore(); }
    function drawBubble(c, x, y, text) {                          // the same bubble Arabella uses
        c.save(); c.font = '600 20px "Cormorant Garamond", Georgia, serif'; const w = c.measureText(text).width + 34, h = 42;
        c.fillStyle = 'rgba(24,14,28,.88)'; c.strokeStyle = 'rgba(239,183,201,.7)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 12); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 4, y + 12); c.lineTo(x + 10, y); c.fill(); c.fillStyle = '#fbeef6'; c.textAlign = 'center'; c.fillText(text, x, y - h / 2 + 7); c.restore();
    }
    const speak = (c, text) => drawBubble(c, Math.max(260, Math.min(api.W - 260, api.getX())), api.floorY - TALL - 34, text);
    return {
        name: 'THE PINK PRINCESS GOTH',
        hitRange: 300, bodyGap: 150, hurtRate: 1.15,              // hurt sounds are borrowed until hers exist
        background: arena,
        floorShift: FLOOR_DOWN, ollyNudge: OLLY_DOWN,
        countdownAt: [api.W / 2, api.H / 2 - 50 - FLOOR_DOWN],
        hidesOlly: () => false, solid: () => true,
        untargetable: () => !!deathAt || ['tea', 'throw', 'rally', 'half'].includes(state),
        stunned: () => state === 'daze',                          // seeing stars: his hits do extra
        bowBusy: () => state === 'rally' || state === 'half',
        holdsFight: () => hold,                                   // the half-health moment: Olly waits his turn
        swapsControls: now => smitten(now),
        freePunch: () => state === 'rally' || state === 'throw',   // rally punches do not use up his combo
        playerSpeedMul: now => !api.isAirborne() && inPuddle(now) ? PUDDLE_SLOW : 1,
        ollyTimer: now => smitten(now) ? { text: `Smitten ${((smittenUntil - now) / 1000).toFixed(1)}s`, color: '#ff9fd0' } : null,   // PLACEHOLDER wording
        camera(now) {                                             // half health: the picture moves in on her, then eases back out
            if (state !== 'half') return null;
            const e = now - start, k = ease(Math.min(e / 700, (H_MS - e) / 450)); return k > .002 ? { z: 1 + .22 * k, x: api.getX(), y: api.floorY + FLOOR_DOWN - 300 } : null;
        },
        onDodge() {},
        onPunch(now) {
            const r = rally; if (state !== 'rally' || !r || r.phase !== 'out') return;
            if (r.dur - (now - r.t0) > windowMs()) return;        // too early: he swings at nothing
            r.n++; fly('back', now, Math.max(FLIGHT_MIN * .9, r.dur * FLIGHT_FASTER), r.x, r.y); puff(r.x, r.y, 6, 260, now, 'heart'); api.shake?.(.18); api.sfx('chain-impact', .5, 1.2 + r.n * .1);
            api.status(['Back at her!', 'And again!', 'Faster!', 'She looks worried.', 'Very worried.'][Math.min(4, r.n - 1)]);
        },
        onHit(now, heavy) {
            hitAt = now;
            if (state === 'swing' && !struck) { hurtBad = !!heavy; hurtAt = now; rest(now, heavy ? 1500 : 1150); api.status('Interrupted!'); return; }
            if (state === 'idle' && !turn) { if (!(hurtBad && now - hurtAt < 500)) { hurtBad = !!heavy; hurtAt = now; } walk = null; idleAt = hurtAt + hurtMs(); nextAt = Math.max(nextAt, hurtAt + hurtMs() + 60); api.setX(clampX(api.getX() + (api.getX() >= api.playerX() ? 1 : -1) * 20)); }
        },
        onHalf(now) { enraged = true; cleanUp(); hold = true; spoke = false; stomps = 0; look(); set('half', now); api.status(''); },
        resumeHalf(now) { enraged = true; darkAt = now - 5000; },
        start(now) { cleanUp(); set('idle', now); nextAt = Infinity; api.setX(api.W - 330); face = 'left'; },
        get preIntroMs() { return INTRO_PRE + INTRO_LINE.ms + INTRO_POST; },   // she says her line, THEN the 3-2-1 (like Sophia and Arabella)
        beginIntro(now) { introAt = now; introSaid = false; idleAt = now; },
        ready(now) { introAt = -1e9; idleAt = now - 1; nextAt = now + 700; if (enraged) throwIt(now); },
        die(now) { cleanUp(); deathAt = now; api.status(''); return 1500; },   // a boss has no death clip: her defeat cutscene (still to come) takes over here
        stop() { cleanUp(); introAt = -1e9; },
        update(dt, now) {
            if (deathAt) return;
            const e = now - start, x = api.getX(), px = api.playerX(), d = px - x;
            updateBits(dt, now);
            if (state === 'idle') return updateIdle(dt, now);
            if (state === 'swing') {
                if (!struck && e < wind * .7) look();
                if (!struck && e >= wind + SWING_HIT * .55) { struck = true; api.sfx('olly-heavy-attack', .7, .9); api.hurt(SWING_DMG, SWING_REACH, 'HAMMER SWING', { push: 60 }); }
                if (e >= wind + SWING_HIT + SWING_AFTER) rest(now, 850);
            } else if (state === 'slam') {
                if (e < wind * SLAM_LOCK) { look(); laneX = px; toX = clampX(laneX - dir() * SLAM_AT); laneX = toX + dir() * SLAM_AT; }   // the ring follows him, then stays put; she leaps to where the hammer will reach it
                const hop = ease((e / wind - .3) / .5); if (e < wind) api.setX(fromX + (toX - fromX) * hop);
                if (!struck && e >= wind) {
                    struck = true; stuckEnd = wind + (enraged ? STUCK_HALF : STUCK_MS); api.shake?.(.8); api.warnSfx?.('slam', 1); puff(laneX, api.floorY - 6, 14, 420, now, 'dust');
                    const hit = Math.abs(px - laneX) < SLAM_R && !api.isDodging(now); if (hit) api.hurtDirect(SLAM_DMG, 'HAMMER SLAM'); api.status(hit ? 'Flattened. Her hammer is stuck, though.' : 'Her hammer is stuck. HIT HER!');
                }
                if (struck && e >= stuckEnd + PULL_MS) { stuckEnd = 0; rest(now, 700); }
            } else if (state === 'tea') {
                const t = e - SIP_MS;
                while (shotNo < shots.length && t >= shotNo * SHOT_GAP + SHOT_WARN) { shoot(shots[shotNo], laneX, now); shotNo++; }
                if (shotNo < shots.length && t - shotNo * SHOT_GAP < SHOT_WARN * .6) { look(); laneX = Math.max(150, Math.min(api.W - 150, px)); }
                if (t >= shots.length * SHOT_GAP + 500) rest(now, 1000);
            } else if (state === 'kiss') {
                if (!struck) look();
                if (!struck && e >= KISS_WIND) { struck = true; heart = { x: x + dir() * 60, y: api.floorY + MOUTH[1], v: dir() * 120, born: now }; api.sfx('interact', .7, 1.5); }
                if (e >= KISS_WIND + KISS_AFTER) rest(now, 550);
            } else if (state === 'throw') {
                look();
                if (e >= THROW_WIND * quick()) { rallies++; set('rally', now); rally = { n: 0, need: rallies === 1 ? 3 : 3 + Math.floor(Math.random() * 3), x, y: api.floorY - 350 }; serve(now); }
            } else if (state === 'rally') { look(); if (rally) updateRally(now); }
            else if (state === 'daze') { if (e >= DAZE_MS) { loose = null; rest(now, 500); } }
            else if (state === 'half') {
                look();
                if (e >= STOMPS[stomps]) { stomps++; api.shake?.(.35); api.warnSfx?.('slam', .5); puff(x, api.floorY, 5, 240, now, 'dust'); }
                if (e >= H_TANTRUM * .7) goDark(now);
                if (!spoke && e >= H_TANTRUM + H_SILENCE) { spoke = true; if (HALF_LINE.ready) api.voice?.(HALF_LINE.voice, 1); }
                if (e >= H_MS) { hold = false; throwIt(now); }
            }
        },
        // behind everybody: her arena waking up in the second half (the green cracks and candles glow, the sky goes dark)
        drawBackdrop(c, now) {
            if (darkAt < 0) return;
            const k = ease((now - darkAt) / 1500), W = api.W, H = api.H;
            c.save(); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(16,2,38,${.74 * k})`); g.addColorStop(.55, `rgba(24,4,46,${.46 * k})`); g.addColorStop(1, `rgba(24,4,46,${.3 * k})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
            if (ready(glow)) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * (.8 + .2 * Math.sin(now / 380)); c.drawImage(glow, 0, 0, W, H); c.globalAlpha = k * (.25 + .25 * Math.sin(now / 95) * Math.sin(now / 213)); c.drawImage(glow, 0, -3, W, H); }
            c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const t = (now / (2600 + i % 5 * 500) + i * .37) % 1, sx = (i * 197 + 90) % W + Math.sin(now / 700 + i) * 14, sy = H - 40 - t * 420; c.globalAlpha = k * Math.sin(t * Math.PI) * .8; c.fillStyle = '#8dff6a'; c.beginPath(); c.arc(sx, sy, 2 + i % 3, 0, 7); c.fill(); }
            c.restore();
        },
        // on the floor, under both of them
        drawUnder(c, now) {
            const fy = api.floorY, x = api.getX();
            for (const p of puddles) {
                const a = now - p.born, k = Math.min(1, a / 220) * (1 - clamp01((a - PUDDLE_MS + 1200) / 1200)), r = PUDDLE_R * (.5 + .5 * k); c.save(); c.globalAlpha = Math.min(1, k * 1.6); c.translate(p.x, fy + 6); c.lineWidth = 3; c.strokeStyle = '#7a3f56'; c.fillStyle = '#e7b6c6';
                c.beginPath(); for (let i = 0; i <= 26; i++) { const q = i / 26 * Math.PI * 2, w = r * (1 + .1 * Math.sin(q * 5 + p.x) + .03 * Math.sin(now / 300 + q * 3)); c.lineTo(Math.cos(q) * w, Math.sin(q) * w * .17); } c.closePath(); c.fill(); c.stroke();
                c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-r * .3, -r * .06, r * .3, r * .03, 0, 0, 7); c.fill(); for (const [q, w] of [[-.5, .03], [.12, -.06], [.42, .05], [-.1, .09]]) drawPearl(c, q * r, w * r, 6.5, now); c.restore();
            }
            const up = clamp01(Math.abs(api.playerLift?.() || 0) / 160), on = 1 - .55 * up;
            shadowAt(c, api.playerX() - 24, fy + 4, 40, on); shadowAt(c, api.playerX() + 26, fy + 4, 40, on);
            const p = cur, lift = clamp01((p?.lift || 0) / 160);
            if (p?.clip === 'walk') shadowAt(c, x, fy, 115, .7); else { const s = 43 * TALL / 465; shadowAt(c, x - s, fy + 1, 58, 1 - .6 * lift); shadowAt(c, x + s, fy + 1, 58, 1 - .6 * lift); }
            if (rally) shadowAt(c, rally.x, fy + 3, 70, .5);
            if (heart) shadowAt(c, heart.x, fy + 3, 34, .35);
        },
        draw(c, now) {
            if (!introSaid && now - introAt >= INTRO_PRE) { introSaid = true; if (INTRO_LINE.ready) api.voice?.(INTRO_LINE.voice, 1); }
            const e = now - start, x = api.getX(), fy = api.floorY, px = api.playerX();
            // ---- warning rings
            if (state === 'swing' && !struck) ring(c, x + dir() * 215, 185, 'pink', e / (wind + SWING_HIT * .55), false, now, wind);
            if (state === 'slam' && !struck) ring(c, laneX, SLAM_R, 'red', e / wind, false, now, wind);
            if (state === 'tea' && shotNo < shots.length && e >= SIP_MS) { const t = e - SIP_MS - shotNo * SHOT_GAP; if (t >= 0) ring(c, laneX, shots[shotNo] === 'high' ? 105 : LOB_R, 'yellow', t / SHOT_WARN, false, now, SHOT_WARN); }
            if (state === 'kiss' && !struck) ring(c, px, 110, 'purple', e / KISS_WIND, false, now, KISS_WIND);
            if (state === 'throw') ring(c, px, 120, 'purple', e / (THROW_WIND * quick()), false, now, THROW_WIND);
            if (state === 'rally' && rally?.phase === 'out') ring(c, px, 120, 'purple', (now - rally.t0) / rally.dur, false, now, rally.dur);
            // ---- her
            const p = pose(now, e), key = p.clip || 'doll', was = cur && (cur.clip || 'doll');
            if (was && (was !== key && !(was === 'setoff' && key === 'walk') && !(was === 'walk' && key === 'setoff') || cur.face !== face && !p.thin)) { prev = cur; prevAt = now; }
            cur = { ...p, face };
            const hp_ = clamp01((now - hitAt) / 300), jolt = hp_ < 1 && !deathAt ? (x >= px ? 1 : -1) * 14 * Math.pow(1 - hp_, 2) : 0;
            const ok = drawPose(c, p, x + jolt, fy, face, 1);
            if (prev) { const q = (now - prevAt) / FADE_MS; if (q >= 1 || q < 0) prev = null; else drawPose(c, prev, x + jolt, fy, prev.face, 1 - q); }   // any change of picture melts, so she never jumps
            if (!ok) { c.fillStyle = 'rgba(255,120,190,.4)'; c.beginPath(); c.ellipse(x, fy - 190, 90, 190, 0, 0, 7); c.fill(); }   // her art has not arrived yet
            // ---- the hammer when nobody is holding it
            if (rally) drawHammer(c, rally.x, rally.y, (now / 1.15) * (rally.phase === 'out' ? dir() : -dir()) % 360, true);
            if (loose) { const q = clamp01((now - loose.at) / 520), back = state === 'daze' ? ease((e - DAZE_MS + 300) / 300) : 0, hx = loose.from[0] + (loose.x - loose.from[0]) * q, hy = loose.from[1] + (fy - 46 - loose.from[1]) * q * q - Math.sin(q * Math.PI) * 60;
                const tx = x + dir() * HAND[0], ty = fy + HAND[1]; drawHammer(c, hx + (tx - hx) * back, hy + (ty - hy) * back, (face === 'right' ? 180 : 0) + 540 * (1 - q), true); }
            if (state === 'daze' && e < DAZE_MS - 200) for (let i = 0; i < 5; i++) { const a = now / 330 + i * Math.PI * .4; drawHeart(c, x + Math.cos(a) * 88, fy - TALL - 14 + Math.sin(a) * 20, 12 + 3 * Math.sin(a), Math.sin(now / 200 + i) * .3, .75 + .25 * Math.sin(a)); }
            for (const q of pearls) drawPearl(c, q.x, q.y, 17, now);
            for (const q of puffs) { const t = (now - q.born) / q.life; if (q.kind === 'heart') drawHeart(c, q.x, q.y, q.r * 1.3, q.vx / 300, 1 - t); else { c.save(); c.globalAlpha = .75 * (1 - t); c.fillStyle = q.kind === 'milk' ? '#e7b6c6' : '#b79ac0'; c.beginPath(); c.arc(q.x, q.y, q.r * (q.kind === 'milk' ? .7 : 1 + t), 0, 7); c.fill(); c.restore(); } }
        },
        drawOver(c, now) {
            const px = api.playerX(), fy = api.floorY;
            if (heart) { const t = now - heart.born, r = 30 + 3 * Math.sin(now / 130); drawHeart(c, heart.x, heart.y + Math.sin(now / 260) * 9, r * Math.min(1, .35 + t / 500), Math.sin(now / 340) * .16); }
            if (smitten(now)) for (let i = 0; i < 4; i++) { const a = now / 380 + i * Math.PI / 2; drawHeart(c, px + Math.cos(a) * 58, fy - 312 + (api.playerLift?.() || 0) + Math.sin(a) * 14, 10 + 2 * Math.sin(a), Math.sin(now / 200 + i) * .3, .8 + .2 * Math.sin(a)); }
            if (state === 'rally' && rally?.phase === 'out' && rallies === 1 && rally.n < 2) {   // the first rally shows the button, keyboard or controller
                const left = rally.dur - (now - rally.t0), hot = left <= windowMs(), text = `${actionHint('attack')}: PUNCH IT BACK`; c.save(); c.textAlign = 'center'; c.font = `700 ${hot ? 28 : 24}px system-ui, sans-serif`; c.lineWidth = 5; c.strokeStyle = 'rgba(10,6,14,.85)'; c.fillStyle = hot ? '#ffd1ea' : '#cbb7d6'; c.strokeText(text, px, fy - 345); c.fillText(text, px, fy - 345); c.restore();   // PLACEHOLDER wording
            }
            const said = now - introAt - INTRO_PRE; if (said > 0 && said < INTRO_LINE.ms + 250) speak(c, INTRO_LINE.text);
            if (state === 'half') { const t = now - start - H_TANTRUM - H_SILENCE; if (t > 0 && t < H_TALK + 250) speak(c, HALF_LINE.text); }
        }
    };
}
