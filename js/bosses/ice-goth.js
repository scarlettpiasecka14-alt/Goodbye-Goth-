// Goodbye Goth V12.09 - Ice Goth, Level 4's unique regular enemy (Scarlett's moves, 29 and 30 Dec).
// She runs on Level 1's fight screen exactly like Fire Goth: level1.js hands her `api` (positions, damage, rings, sounds) and she does the rest.
// Art: Scarlett's green-screen clips, turned into transparent frame sheets by tools/build_icegoth_clips.py (assets/characters/icegoth/), plus her dagger, wall, wave and shard pictures.
// Her moves: FALLING DAGGERS (purple, always first), BLIZZARD (yellow: duck), STOMP (red: jump the waves), ICE WALL (purple: get clear, then break it).
// None of them is pink, so nothing here can be interrupted by a punch. Numbers marked PROVISIONAL are for Scarlett to tune.

import { ZOMBIE_COUNTDOWN_PHASE_MS } from './zombie-goth.js?v=12300';
import { SH } from '../engine/shared.js?v=12300';
const DIR = 'assets/characters/icegoth', V = '?v=12300';
const atlases = {}, pics = {};
let requested = false;
// To put new art in: replace the picture of the same name in assets/characters/icegoth/. The wall is two layers, one drawn behind her and one in front.
// PLACEHOLDER: both layers are Scarlett's flat wall (the front one squashed low) until the curved back and front pieces exist.
const PICS = ['dagger', 'wave', 'wall-back', 'wall-back-cracked', 'wall-front', 'wall-front-cracked', 'shard-1', 'shard-2', 'shard-3', 'shard-4', 'shard-5'];
export function preloadIceGoth() {
    if (requested) return;
    requested = true;
    for (const n of PICS) { pics[n] = new Image(); pics[n].src = `${DIR}/${n}.webp${V}`; }
    fetch(`${DIR}/atlas_data.json${V}`).then(r => r.json()).then(data => {
        for (const name of ['walk', 'hurt', 'death', 'count', 'spin', 'breath', 'stomp', 'bridge']) {
            const d = data[name]; if (!d) continue;
            const img = new Image(); img.src = `${DIR}/atlas/${name}.webp${V}`;
            atlases[name] = { img, frames: d.frames, scale: d.scale, where: d.where };
        }
    }).catch(() => {});
}
const ready = im => !!im && im.complete && im.naturalWidth > 0;
// Rows are [atlasX, atlasY, w, h, offX, offY] in original video pixels from her boots. All her sheets face RIGHT (the spin clip was flipped when it was built).
function drawAtlas(c, name, index, x, floorY, face, rs, alpha = 1, sx = 1, sy = 1) {
    const pack = atlases[name];
    if (!ready(pack?.img) || !pack.frames?.length) return false;
    const f = pack.frames[Math.max(0, Math.min(pack.frames.length - 1, Math.floor(index)))], k = rs / pack.scale;
    c.save();
    c.globalAlpha *= Math.max(0, Math.min(1, alpha));
    c.translate(Math.round(x), Math.round(floorY));
    c.scale((face === 'right' ? 1 : -1) * sx, sy);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(pack.img, f[0], f[1], f[2], f[3], Math.round(f[4] * rs), Math.round(f[5] * rs), Math.round(f[2] * k), Math.round(f[3] * k));
    c.restore();
    return true;
}
const clamp01 = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp01(v); return v * v * (3 - 2 * v); };

export function createIceGoth(api) {
    preloadIceGoth();
    const SPEED = 1.1, sp = ms => ms / SPEED;         // how fast all of her animations play: 1 = as first built, 1.1 = 10% faster (Scarlett, 30 Dec). Her walking speed goes with it, so her feet still match the floor
    const RS = .66;                                   // same size next to Olly as Fire Goth (about 455 px tall, Olly is 300)
    const WALK_MS = sp(1000 / 30), WALK_FRAMES = 43, HURT_MS = sp(1800), HURT_FRAMES = 31, DEATH_FRAME_MS = sp(75), DEATH_FRAMES = 49, COUNT_MS = sp(4200), COUNT_FRAMES = 37;
    const FADE_MS = 110;                              // the last little bit of any change melts, so she never jumps between poses
    // Changing pose: every move starts from and returns to one standing pose (HUB, in the hurt clip) through a few in-between frames (the 'bridge' sheet, made by the build tool from her own clips).
    const HUB = 27, HUB_LO = 22, HUB_HI = 30, BR_MS = sp(190), TURN_MS = sp(480), TURN_A = 13, TURN_B = 20, OUT_MS = sp(230), WALK_IN = 15, WALK_OUTS = [[0, 37], [15, 52], [23, 60], [31, 68]];   // walk frames she can stop on, and the in-between set for each
    // Falling daggers: arms up, arms sweep down, and daggers rain. Each lands where its purple ring is, sticks in the floor, melts, and goes off if Olly comes near it first. PROVISIONAL
    const ARMS_TOP = 34, ARMS_END = 48, SPIN_LOW = 10, SPIN_SAME = 3.5;   // frames of the spin clip: arms at the top, arms down, arms hanging, and the early frame that matches ARMS_END (so she can carry on from one to the other)
    const RAISE_MS = sp(950), SWEEP_MS = sp(600), LOWER_MS = sp(330), D_FIRST = sp(1050), D_GAP = 300, D_WARN = 1150, D_FALL = 420, D_HIT = 62, D_DMG = 10, D_LEN = 185;
    const D_STICK = 5200, D_MELT = 1500, D_NEAR = 78, D_FUSE = 420, D_BLAST = 120, D_BLAST_DMG = 9, D_SPACE = 215;
    // Blizzard: a breath in, then a stream of snow at head height. Duck under it. She takes no damage while she does it (yellow). PROVISIONAL
    const INHALE_MS = sp(1300), BLOW_MS = 1500, BLOW_OUT = sp(900), B_REACH = 720, B_DMG = 11, B_TICK_DMG = 5, B_TICK = 500, MOUTH_X = 84, MOUTH_Y = 356;
    // Stomp: her boot comes down on frame 28 and waves of ice run along the floor. Jump them. PROVISIONAL
    const S_HIT_FRAME = 28, S_HIT = sp(1200), S_AFTER = sp(1000), W_SPEED = 620, W_GAP = 760, W_DMG = 11, W_HALF = 58, W_H = 96;
    // Ice wall: the full spin. The wall bursts up around her, takes two hits to break (a heavy does it in one), and if nobody breaks it she throws it outwards. PROVISIONAL
    const WALL_AT = sp(1250), WALL_R = 225, WALL_DMG = 11, WALL_LIFE = 5200, WALL_HITS = 2, BURST_WARN = 1200, BURST_R = 330, BURST_DMG = 13;

    let state = 'idle', start = 0, nextAt = 0, last = null, first = true, face = 'left', walking = false, walkT = 0;
    let hurtAt = 0, hitAt = 0, holdUntil = 0, hits = [], deathStart = 0, cdElapsed = -1, cdSeen = -1e9;
    let daggers = [], toDrop = 0, dropped = 0, thrown = null, waves = [], toSend = 0, sent = 0, stompHit = S_HIT, tickAt = 0, blown = false;
    let wall = null, shards = [], flakes = [], prevClip = null, prevAt = 0, curClip = null, tail = null, idleAt = 0, walkIn = 0, walkOut = null, walkDir = 0, turn = null, thrown0 = false;
    const asked = {};
    const actHelp = { br: bridge, hub: () => ({ name: 'hurt', index: HUB }) };
    let act = null, actSafe = false;   // the Fire + Ice fight (fire-ice-goth.js) can hand her a joint move: act(ms) says which picture she is on
    const clampX = v => Math.max(200, Math.min(api.W - 200, v));
    const dir = () => face === 'right' ? 1 : -1;
    const safe = now => api.isDodging(now) || api.isAirborne();
    const half = () => api.hpFrac() < .5;
    function set(s, now) { state = s; start = now; idleAt = now; tail = walkOut = turn = null; tickAt = 0; blown = false; walking = false; }
    function rest(now, hold, wait) { const from = state; set('idle', now); if (from === 'blizzard' || from === 'stomp' || from === 'daggers' || from === 'wall') tail = from; holdUntil = now + hold; nextAt = now + wait; }
    function teach(kind) { if (!asked[kind]) { asked[kind] = true; api.queueRingTutorial(kind); } }
    function chips(x, y, n, spread, now) {
        for (let i = 0; i < n; i++) { const a = -Math.PI * Math.random(), v = spread * (.4 + Math.random() * .8); shards.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, r: Math.random() * 6, w: (Math.random() - .5) * 9, born: now, life: 650 + Math.random() * 450, s: .14 + Math.random() * .2, n: 1 + i % 5 }); }
    }
    // V12.16: SHE BUILDS A CAGE. The daggers that are not meant for him used to land anywhere. Now most of them land one safe gap to either side of him, the side he is
    // running to first, so they fence him in; then she stomps or blows while he is standing between them. The gaps are never tighter than before (D_SPACE).
    function fence(free, lo, hi) {
        const px = api.playerX(), v = api.olly.speed(), s = Math.abs(v) > 120 ? Math.sign(v) : px < api.W / 2 ? 1 : -1;
        for (const [side, n] of [[s, 1], [-s, 1], [s, 2], [-s, 2]]) { const at = px + side * n * (D_SPACE * .75 + Math.random() * 30); if (at >= lo && at <= hi && Math.abs(at - px) > D_NEAR + 40 && free(at)) return at; }
        return null;
    }
    const boxedIn = () => { const px = api.playerX(), near = s => daggers.some(d => (d.x - px) * s > 0 && Math.abs(d.x - px) < 390); return near(1) && near(-1); };
    function pick(d) {
        // she reads the fight: at range she blows and stomps, close up (or when Olly mashes her) the wall goes up, and she likes daggers when he stands still. Never the same move twice in a row.
        const dist = Math.abs(d), o = api.olly, w = { daggers: 1.1, blizzard: 1.2, stomp: 1.3, wall: .8 };
        if (dist < 270) { w.wall = 1.8; w.stomp = .8; }
        if (dist > B_REACH - 120) w.blizzard = 0;
        if (hits.length >= 3) w.wall *= 2.5;
        if (o.tired()) w.wall *= .35;                       // he has no punches left to break it with
        if (o.stillFor() > 1300) w.daggers *= 1.8;
        if (o.ducks(6000) >= 3) w.stomp *= 1.6;             // a croucher has to jump, a jumper has to duck
        if (o.jumps(6000) >= 3) w.blizzard *= 1.6;
        if (boxedIn()) { w.stomp *= 2; w.blizzard *= 2; w.wall *= .4; }   // V12.16: he is between two daggers: something he has to jump or duck right where he is
        if (daggers.length > 2) w.daggers = 0;
        if (last) w[last] = 0;
        return o.choose(w);
    }
    // PLACEHOLDER wording (the small line under the fight): Scarlett has not approved these.
    function begin(id, now) {
        last = id; set(id, now);
        if (id === 'daggers') { toDrop = half() ? 6 : 5; dropped = 0; thrown = first ? { t: now } : null; thrown0 = first; first = false; api.status('Ice Goth throws her arms up.'); api.sfx('olly-heavy-attack', .3, 1.5); }
        else if (id === 'blizzard') { api.status('Ice Goth takes a very deep breath.'); api.warnSfx?.('windup', .6); }
        else if (id === 'stomp') { stompHit = S_HIT + api.olly.hold(300); toSend = half() ? 3 : 2; sent = 0; api.olly.expectHit(stompHit); api.status('Ice Goth lifts one very large boot.'); }
        else { wall = null; api.olly.expectHit(WALL_AT); api.status('Ice Goth starts to spin.'); api.sfx('olly-heavy-attack', .3, 1.3); }
    }
    // the first dagger of the shower (and every other one after it) comes down on Olly; the rest go in the gaps, always far enough apart to stand between them
    function dropDagger(now) {
        const lo = 160, hi = api.W - 160, free = v => Math.abs(v - api.getX()) > 120 && daggers.every(d => Math.abs(d.x - v) >= D_SPACE), px = Math.max(lo, Math.min(hi, api.playerX()));
        let x = dropped % 2 === 0 && free(px) ? px : null;
        if (x === null && Math.random() < .8) x = fence(free, lo, hi);   // V12.16
        for (let i = 0; i < 24 && x === null; i++) { const v = lo + Math.random() * (hi - lo); if (free(v)) x = v; }
        dropped++;
        if (x !== null) daggers.push({ x, born: now, landed: 0, fuse: 0, tilt: (Math.random() - .5) * .22 });
    }
    function updateDaggers(now) {
        const px = api.playerX();
        for (const d of daggers) {
            if (!d.landed) {
                if (now - d.born >= D_WARN) { d.landed = now; chips(d.x, api.floorY - 8, 4, 190, now); api.sfx('chain-impact', .28, 1.9); if (Math.abs(px - d.x) < D_HIT && !api.isDodging(now)) api.hurtDirect(D_DMG, 'ICE DAGGER'); d.armed = now + 350; }
            } else if (d.fuse) {
                if (now - d.fuse >= D_FUSE) { d.gone = true; chips(d.x, api.floorY - 70, 12, 420, now); api.shake?.(.25); api.sfx('chain-impact', .5, 1.5); if (Math.abs(px - d.x) < D_BLAST && !safe(now)) api.hurtDirect(D_BLAST_DMG, 'ICE BLAST'); }
            } else if (now - d.landed >= D_STICK) d.gone = true;
            else if (now >= d.armed && now - d.landed < D_STICK - 500 && Math.abs(px - d.x) < D_NEAR && !api.isAirborne()) d.fuse = now;   // too close: it shivers, then goes off
        }
        daggers = daggers.filter(d => !d.gone);
    }
    function updateWaves(dt, now) {
        const px = api.playerX();
        for (const w of waves) {
            w.x += w.dir * W_SPEED * dt;
            if (!w.hit && Math.abs(w.x - px) < W_HALF && !safe(now)) { w.hit = true; api.hurtDirect(W_DMG, 'WAVE OF ICE'); }
        }
        waves = waves.filter(w => w.x > -160 && w.x < api.W + 160);
    }
    function raiseWall(now) {
        wall = { up: now, hits: 0, hitAt: -1e9 };
        api.shake?.(.4); api.warnSfx?.('slam', .8);
        for (const d of daggers) if (Math.abs(d.x - api.getX()) < 235) { d.gone = true; chips(d.x, api.floorY - 60, 6, 300, now); }   // any dagger in the way is swept up in it
        daggers = daggers.filter(d => !d.gone);
        chips(api.getX(), api.floorY - 30, 10, 380, now);
        if (Math.abs(api.playerX() - api.getX()) < WALL_R && !safe(now)) api.hurt(WALL_DMG, WALL_R, 'ICE WALL', { push: 34 });
        api.status('There is now a wall.');
    }
    function breakWall(now, broken) {
        const x = api.getX(); wall = null;
        for (const s of [-130, -45, 45, 130]) chips(x + s, api.floorY - 110, 8, broken ? 420 : 720, now);
        api.shake?.(.5); api.sfx('chain-impact', .8, 1.3);
        if (broken) { hits = []; rest(now, HURT_MS + 400, HURT_MS + 900); hurtAt = now; tail = null; idleAt = now + HURT_MS; api.status('The wall comes down. So does her mood.'); }
        else { if (Math.abs(api.playerX() - x) < BURST_R && !safe(now)) api.hurtDirect(BURST_DMG, 'FLYING ICE'); rest(now, 1100, 1700); }
    }
    // she never stops mid-step: her feet carry on to the next frame she can stop on, then melt back to standing
    const walkFrame = () => ((walkT / WALK_MS) % WALK_FRAMES + WALK_FRAMES) % WALK_FRAMES;
    function finishStep(dt, now) {
        if (walkOut.key) { if (now - walkOut.at >= BR_MS) { walkOut = null; idleAt = now; } return; }
        const was = walkFrame(), step = dt * 1000 / WALK_MS * 1.3; walkT += step * WALK_MS; api.setX(clampX(api.getX() + walkDir * 90 * SPEED * dt));
        const hit = WALK_OUTS.find(([f]) => { const gap = ((f - was) % WALK_FRAMES + WALK_FRAMES) % WALK_FRAMES; return gap <= step; });
        if (hit) walkOut = { at: now, key: hit[1] };
    }
    return {
        name: 'ICE GOTH',
        hitRange: 300,
        get bodyGap() { return wall ? 235 : 140; },       // he stands outside the wall, not in it
        backdropDim: .18,                                 // Level 4's arena is very bright, so it is turned down a touch behind her (0 = not at all)
        background: null,                                 // Level 4's own arena
        hurtRate: 1.08,
        hidesOlly: () => false,
        solid: () => !!wall,                              // she cannot be hurt behind the wall, but it still blocks the way
        untargetable: () => state === 'death' || state === 'blizzard' || !!wall || state === 'act' && actSafe,
        // a punch, a heavy or an arrow that reaches the wall cracks it instead of hurting her. Returns true when the wall took the hit.
        shieldHit(now, heavy) {
            if (!wall || state !== 'wall') return false;
            wall.hits += heavy ? WALL_HITS : 1; wall.hitAt = now;
            const s = Math.sign(api.playerX() - api.getX()) || 1;
            chips(api.getX() + s * 150, api.floorY - 150, 6, 300, now); api.sfx('chain-impact', .5, 1.7);
            if (wall.hits >= WALL_HITS) breakWall(now, true); else api.status('The wall cracks.');
            return true;
        },
        // ---- hooks for the Fire + Ice fight; on her own nobody calls these
        state: () => state,
        free: now => state === 'idle' && !first && !turn && now >= holdUntil && now - hurtAt >= HURT_MS,
        act(fn, now, o = {}) { set('act', now); act = fn; actSafe = !!o.safe; if (o.face) face = o.face; },
        look(f) { face = f; },
        go(id, now) { begin(id, now); },
        rest(now, hold, wait) { rest(now, hold, wait); },
        daggersOut: () => daggers.length,
        pic: n => ready(pics[n]) ? pics[n] : null,
        chips,
        pose: (c, name, index, x, f, alpha, sx, sy) => drawAtlas(c, name, index, x, api.floorY, f, RS, alpha, sx, sy),
        onDodge() {},
        onHit(now) {
            hitAt = now; hits.push(now); hits = hits.filter(t => now - t < 4000);   // no flash: the rock-back and the hurt clip are the whole reaction
            if (state === 'idle' && now - hurtAt > HURT_MS + 500) { hurtAt = now; if (turn && now - turn.at > TURN_MS / 2) face = turn.to; walking = false; walkOut = tail = turn = null; idleAt = now + HURT_MS; nextAt = Math.max(nextAt, now + HURT_MS + 200); api.setX(clampX(api.getX() + (api.getX() >= api.playerX() ? 1 : -1) * 22)); }
        },
        start(now) { set('idle', now); nextAt = Infinity; api.setX(api.W - 320); face = 'left'; },
        ready(now) { set('idle', now); nextAt = now + 250; },   // FIGHT! lands with the dagger pointed at him, and the shower follows straight away
        countdownTick(now, elapsedMs) { cdSeen = now; cdElapsed = elapsedMs; },
        die(now) { set('death', now); deathStart = now; wall = null; waves = []; thrown = null; for (const d of daggers) if (d.landed) d.landed = Math.min(d.landed, now - (D_STICK - D_MELT)); daggers = daggers.filter(d => d.landed); api.status('Ice Goth goes to pieces.'); return (DEATH_FRAMES - 7) * DEATH_FRAME_MS + BR_MS + 700; },
        update(dt, now) {
            const x = api.getX(), px = api.playerX(), e = now - start, d = px - x;
            hits = hits.filter(t => now - t < 4000);
            for (const s of shards) { s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.w * dt; if (s.y > api.floorY + 6) { s.y = api.floorY + 6; s.vy *= -.3; s.vx *= .5; s.w *= .5; } }
            shards = shards.filter(s => now - s.born < s.life);
            for (const f of flakes) { f.x += f.vx * dt; f.y += f.vy * dt; }
            flakes = flakes.filter(f => now - f.born < f.life);
            if (state === 'death') return;
            updateDaggers(now); updateWaves(dt, now);
            if (state === 'act') return;
            if (state === 'idle') {
                if (turn) { if (now - turn.at < TURN_MS) return; face = turn.to; turn = null; idleAt = now; }
                if (now - hurtAt < HURT_MS) return;             // staggered: this is the opening
                if (first) { if (now >= nextAt) begin('daggers', now); return; }
                if (walkOut) return void finishStep(dt, now);
                const [near, far] = api.lane?.() || [230, 430], may = !api.mayAttack || api.mayAttack();   // the Fire + Ice fight keeps whoever is waiting further back
                const dist = Math.abs(d), to = Math.sign(d) || dir(), go = may && now >= holdUntil && now >= nextAt && (dist < 620 || now >= nextAt + 1500), room = s => clampX(x + s * 5) !== x;
                if (walking) {   // she always walks the way she is facing: up to him, or away from him with her back turned
                    if (!go && room(walkDir) && (walkDir === to ? dist > far - 60 : dist < near + 190)) {
                        const t = now - walkIn, far = dist > 600; if (t > BR_MS) walkT += dt * 1000 * (far ? 1.35 : 1);
                        api.setX(clampX(x + walkDir * (far ? 230 : 150) * SPEED * clamp01(t / BR_MS) * dt));
                    } else { walking = false; walkOut = now - walkIn < BR_MS ? { at: now - (BR_MS - (now - walkIn)), key: 52 } : {}; }
                    return;
                }
                let want = go || now < holdUntil ? 0 : dist > far ? to : dist < near && (!may || nextAt - now > 900) ? -to : 0;   // no point turning her back if she is about to attack
                if (want && !room(want)) want = 0;
                const look = (want || to) > 0 ? 'right' : 'left';
                if (face !== look) { if (!tail || e > LOWER_MS + OUT_MS) turn = { at: now, to: look }; return; }
                if (want) { walking = true; walkDir = want; walkIn = now; walkT = WALK_IN * WALK_MS; } else if (go) begin(pick(d), now);
                return;
            }
            if (e > (state === 'daggers' ? D_FIRST + 200 : 250)) teach(state === 'blizzard' ? 'yellow' : state === 'stomp' ? 'red' : 'purple');   // the ring lesson waits until the ring is really there
            if (state === 'daggers') {
                while (dropped < toDrop && e >= D_FIRST + dropped * D_GAP) dropDagger(now);
                if (e >= D_FIRST + (toDrop - 1) * D_GAP + D_WARN) rest(now, api.olly.tired() ? 700 : 1000, api.olly.tired() ? 1200 : 1600);
                return;
            }
            if (state === 'blizzard') {
                if (e >= INHALE_MS && e < INHALE_MS + BLOW_MS) {
                    if (!blown) { blown = true; api.shake?.(.2); api.sfx('olly-arrow-whoosh', .8, .55); }
                    const ahead = d * dir(), reach = B_REACH * clamp01((e - INHALE_MS) / 260);
                    if (ahead > 40 && ahead < reach && !api.isCrouching() && !api.isDodging(now) && now - tickAt >= B_TICK) { api.hurtDirect(tickAt ? B_TICK_DMG : B_DMG, 'BLIZZARD'); tickAt = now; }
                    if (Math.random() < dt * 45) flakes.push({ x: x + dir() * (120 + Math.random() * reach), y: api.floorY - 300 + Math.random() * 60, vx: dir() * (120 + Math.random() * 160), vy: 40 + Math.random() * 90, born: now, life: 900 + Math.random() * 600, r: 2 + Math.random() * 4 });
                }
                if (e >= INHALE_MS + BLOW_MS + BLOW_OUT) rest(now, 900, 1500);
                return;
            }
            if (state === 'stomp') {
                while (sent < toSend && e >= stompHit + sent * W_GAP) {
                    if (!sent) { api.shake?.(.6); api.warnSfx?.('slam', 1); }
                    sent++; waves.push({ x: x + dir() * 95, dir: dir(), born: now, hit: false });
                }
                if (e >= stompHit + Math.max(S_AFTER, (toSend - 1) * W_GAP + 300)) rest(now, 1000, 1500);
                return;
            }
            if (state === 'wall') {
                if (!wall && e >= WALL_AT) raiseWall(now);
                else if (wall && now - wall.up >= WALL_LIFE) breakWall(now, false);
            }
        },
        draw(c, now) {
            const e = now - start, x = api.getX(), fy = api.floorY, f = face;
            // ---- warning rings
            if (state === 'blizzard' && e < INHALE_MS) api.ring(c, x + dir() * B_REACH / 2, B_REACH / 2, 'yellow', e / INHALE_MS, false, now, INHALE_MS);
            if (state === 'stomp' && e < stompHit) api.ring(c, api.playerX(), 120, 'red', e / stompHit, false, now, stompHit);   // it is coming for wherever he stands
            if (state === 'wall' && !wall && e < WALL_AT) api.ring(c, x, WALL_R, 'purple', e / WALL_AT, false, now, WALL_AT);
            if (wall && now - wall.up > WALL_LIFE - BURST_WARN) api.ring(c, x, BURST_R, 'purple', (now - wall.up - WALL_LIFE + BURST_WARN) / BURST_WARN, false, now, BURST_WARN);
            for (const d of daggers) {
                if (!d.landed) api.ring(c, d.x, 80, 'purple', (now - d.born) / D_WARN, false, now, D_WARN);
                else if (d.fuse) api.ring(c, d.x, D_BLAST, 'purple', (now - d.fuse) / D_FUSE, false, now, D_FUSE);
            }
            drawWall(c, 'back', x, fy, now);
            // ---- her
            const hp_ = clamp01((now - hitAt) / 340), on = hitAt && hp_ < 1 && state !== 'death', away = x >= api.playerX() ? 1 : -1;
            const jolt = on ? away * 16 * Math.pow(1 - hp_, 2) : 0, sq = on ? Math.sin(Math.PI * Math.min(1, hp_ * 1.6)) : 0;
            const actPic = state === 'act' ? act(e, now, actHelp) : null, away_ = state === 'act' && !actPic;   // away_ = the joint move is drawing her itself
            const clip = actPic || clipNow(now, e), drawn = curClip && (curClip.name !== clip.name || clip.name === 'hurt' && Math.abs(curClip.index - clip.index) > 3);
            if (drawn && !(curClip.name === 'bridge' || clip.name === 'bridge') || curClip && curClip.name === 'bridge' && clip.name === 'bridge' && curClip.set !== clip.set) { prevClip = curClip; prevAt = now; } 
            curClip = { ...clip, face: f };
            if (state !== 'death' && !away_) { c.save(); c.fillStyle = SH(.28); c.beginPath(); c.ellipse(x, fy + 2, 105, 13, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
            const ok = away_ || drawAtlas(c, clip.name, clip.index, x + jolt, fy, f, RS, 1, 1 + .07 * sq, 1 - .08 * sq);
            if (away_) prevClip = null;
            if (prevClip) { const q = (now - prevAt) / FADE_MS; if (q >= 1 || q < 0) prevClip = null; else drawAtlas(c, prevClip.name, prevClip.index, x + jolt, fy, prevClip.face, RS, 1 - q); }
            if (!ok) { c.fillStyle = 'rgba(150,200,255,.4)'; c.beginPath(); c.ellipse(x, fy - 150, 90, 150, 0, 0, Math.PI * 2); c.fill(); }   // her art has not arrived yet
            drawWall(c, 'front', x, fy, now);
            if (state === 'blizzard' && e >= INHALE_MS && e < INHALE_MS + BLOW_MS + 200) drawBlizzard(c, x, fy, e - INHALE_MS, now);
            for (const w of waves) drawWave(c, w, fy, now);
            for (const d of daggers) drawDagger(c, d, fy, now);
            if (thrown) drawThrown(c, x, fy, now);
            for (const s of shards) {
                const im = pics['shard-' + s.n]; if (!ready(im)) continue;
                const t = (now - s.born) / s.life, k = s.s;
                c.save(); c.globalAlpha = clamp01((1 - t) * 3); c.translate(s.x, s.y); c.rotate(s.r); c.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); c.restore();
            }
            c.save(); c.fillStyle = '#f4fbff'; c.strokeStyle = 'rgba(70,120,200,.55)'; c.lineWidth = 1.2;
            for (const q of flakes) { c.globalAlpha = clamp01((1 - (now - q.born) / q.life) * 2); c.beginPath(); c.arc(q.x, q.y, q.r, 0, Math.PI * 2); c.fill(); c.stroke(); }
            c.restore();
        },
        playerSpeedMul: () => 1,
        drawOver() {}
    };
    // which picture of which clip she is on right now
    function bridge(set, t) {
        const w = atlases.bridge?.where?.[set]; return w ? { name: 'bridge', set, index: w[0] + Math.min(w[1] - 1, Math.floor(clamp01(t) * w[1])) } : { name: 'hurt', index: HUB };
    }
    function clipNow(now, e) {
        const br = bridge;
        const idle = () => { const n = Math.max(0, now - idleAt) / sp(125), span = HUB_HI - HUB_LO, k = (n + (hurtAt && idleAt === hurtAt + HURT_MS ? span : HUB - HUB_LO)) % (span * 2); return { name: 'hurt', index: HUB_LO + (k < span ? k : span * 2 - k) }; };   // standing: the calm end of her hurt clip, forwards then backwards
        const lower = (t, then) => t < LOWER_MS ? { name: 'spin', index: SPIN_SAME + t / LOWER_MS * (SPIN_LOW - SPIN_SAME) } : t < LOWER_MS + OUT_MS ? br('spin-out', (t - LOWER_MS) / OUT_MS) : then();
        if (state === 'death') { const t = now - deathStart; return t < BR_MS ? br('death-in', t / BR_MS) : { name: 'death', index: 7 + (t - BR_MS) / DEATH_FRAME_MS }; }
        if (state === 'daggers') {   // arms up is the sweep run backwards, arms down is the same sweep forwards, so the two always meet
            if (e < BR_MS) return br(thrown0 ? 'count-out' : 'spin-in', e / BR_MS);
            if (e < RAISE_MS) {
                const low = thrown0 ? 0 : SPIN_LOW - SPIN_SAME, total = low + ARMS_END - ARMS_TOP, k = ease((e - BR_MS) / (RAISE_MS - BR_MS)) * total;
                return { name: 'spin', index: k < low ? SPIN_LOW - k : ARMS_END - (k - low) };
            }
            return { name: 'spin', index: ARMS_TOP + ease((e - RAISE_MS) / SWEEP_MS) * (ARMS_END - ARMS_TOP) };
        }
        if (state === 'blizzard') {
            if (e < BR_MS) return br('breath-in', e / BR_MS);
            if (e < INHALE_MS) return { name: 'breath', index: 2 + (e - BR_MS) / (INHALE_MS - BR_MS) * 13.5 };
            if (e < INHALE_MS + BLOW_MS) return { name: 'breath', index: 15.5 + 1.5 * (1 - Math.cos((e - INHALE_MS) / sp(200))) };   // leaning into it (frames 15 to 18)
            return { name: 'breath', index: 17 + (e - INHALE_MS - BLOW_MS) / BLOW_OUT * 13 };
        }
        if (state === 'stomp') return e < BR_MS ? br('stomp-in', e / BR_MS) : { name: 'stomp', index: e < stompHit ? 6 + (e - BR_MS) / (stompHit - BR_MS) * (S_HIT_FRAME - 6) : S_HIT_FRAME + (e - stompHit) / S_AFTER * 20 };
        if (state === 'wall') return e < BR_MS ? br('spin-in', e / BR_MS) : { name: 'spin', index: Math.min(ARMS_END, SPIN_LOW + (e - BR_MS) / sp(50)) };
        if (now - cdSeen < 150) { const t = cdElapsed - (4 * ZOMBIE_COUNTDOWN_PHASE_MS - COUNT_MS); return { name: 'count', index: Math.max(0, t) / COUNT_MS * COUNT_FRAMES }; }
        if (first) return { name: 'count', index: cdElapsed < 0 ? 0 : COUNT_FRAMES - 1 };   // still pointing the dagger at him
        if (hurtAt && now - hurtAt < HURT_MS) return { name: 'hurt', index: (now - hurtAt) / HURT_MS * HURT_FRAMES };
        if (walking) return now - walkIn < BR_MS ? br('walk-in', (now - walkIn) / BR_MS) : { name: 'walk', index: walkFrame() };
        if (turn) {   // stand, half a spin, stand facing the other way
            const q = clamp01((now - turn.at) / TURN_MS);
            return q < .2 ? br('turn-in', q / .2) : q < .75 ? { name: 'spin', index: TURN_A + (q - .2) / .55 * (TURN_B - TURN_A + 1) } : br('turn-out', (q - .75) / .25);
        }
        if (walkOut) return walkOut.key ? br('walk-out-' + walkOut.key, (now - walkOut.at) / BR_MS) : { name: 'walk', index: walkFrame() };
        const t = now - start;
        if (tail === 'daggers' || tail === 'wall') return lower(t, idle);
        if (tail && t < OUT_MS) return br(tail === 'stomp' ? 'stomp-out' : 'breath-out', t / OUT_MS);
        return idle();
    }
    function drawWall(c, layer, x, fy, now) {
        if (!wall) return;
        const cracked = wall.hits > 0, im = pics[`wall-${layer}${cracked ? '-cracked' : ''}`]; if (!ready(im)) return;
        const up = clamp01((now - wall.up) / 200), rise = up < 1 ? 1 - Math.pow(1 - up, 3) : 1, age = now - wall.hitAt, left = WALL_LIFE - (now - wall.up);
        const shiver = age < 260 ? Math.sin(age / 14) * 6 * (1 - age / 260) : left < BURST_WARN ? Math.sin(now / 18) * 3 : 0;
        const back = layer === 'back', w = back ? 390 : 440, h = back ? 290 : 118, y = fy + (back ? -14 : 24);
        c.save(); c.imageSmoothingQuality = 'high'; c.drawImage(im, x - w / 2 + shiver, y - h * rise, w, h * rise); c.restore();
    }
    function drawWave(c, w, fy, now) {
        const im = pics.wave; if (!ready(im)) return;
        const rise = .25 + .75 * clamp01((now - w.born) / 180), h = W_H * rise * (1 + .05 * Math.sin(now / 45)), wd = W_H * im.naturalWidth / im.naturalHeight;
        c.save(); c.translate(w.x, fy + 14); c.scale(w.dir, 1); c.drawImage(im, -wd * .62, -h, wd, h); c.restore();   // the tall front spikes lead
    }
    function drawDagger(c, d, fy, now) {
        const im = pics.dagger; if (!ready(im)) return;
        const wd = D_LEN * im.naturalWidth / im.naturalHeight; let y = fy + 22, melt = 0, shake = 0;
        if (!d.landed) { const t = (now - d.born - (D_WARN - D_FALL)) / D_FALL; if (t < 0) return; y = -40 + (fy + 62) * t * t; }
        else { melt = clamp01((now - d.landed - (D_STICK - D_MELT)) / D_MELT); if (d.fuse) shake = Math.sin(now / 11) * 5; }
        if (d.landed) {   // the puddle it melts into
            c.save(); c.globalAlpha = .55 * Math.min(1, melt * 2) * (1 - Math.max(0, melt - .8) * 5); c.fillStyle = '#a9d6ff'; c.strokeStyle = '#2b5fae'; c.lineWidth = 2; c.beginPath(); c.ellipse(d.x, fy + 4, 14 + 34 * melt, 4 + 5 * melt, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore();
        }
        c.save();
        if (d.landed) { c.beginPath(); c.rect(d.x - 200, -500, 400, fy + 504); c.clip(); }   // the point is in the floor
        c.globalAlpha = 1 - Math.max(0, melt - .6) * 2.5;
        c.translate(d.x + shake, y + melt * D_LEN * .7); c.rotate(Math.PI + (d.landed ? d.tilt : 0)); c.scale(1 - melt * .35, 1);
        c.imageSmoothingQuality = 'high'; c.drawImage(im, -wd / 2, 0, wd, D_LEN); c.restore();
    }
    // the dagger she made in the 3-2-1 goes straight up, and the shower that comes back down is copies of it
    function drawThrown(c, x, fy, now) {
        const im = pics.dagger, t = (now - thrown.t) / 520; if (t >= 1) { thrown = null; return; } if (!ready(im)) return;
        const wd = D_LEN * im.naturalWidth / im.naturalHeight, k = clamp01(t * 3), hx = x + dir() * (176 - 40 * k), hy = fy - 335 - 620 * t * t;
        c.save(); c.translate(hx, hy); c.rotate(dir() * 1.15 * (1 - k)); c.drawImage(im, -wd / 2, -D_LEN / 2, wd, D_LEN); c.restore();
    }
    // the stream of snow: it leaves her mouth and levels out at head height, its underside 240 px off the floor so a crouching Olly fits below it
    function drawBlizzard(c, x, fy, t, now) {
        const grow = clamp01(t / 260), fade = 1 - clamp01((t - BLOW_MS) / 200), len = (B_REACH - MOUTH_X) * grow;
        const thick = s => 7 + 58 * ease(s / 300) + 30 * s / B_REACH, mid = s => -MOUTH_Y + 7 + (MOUTH_Y - 240) * ease(s / 260) - thick(s);   // it grows upwards, so the underside stays level
        const edge = (s, side) => mid(s) + side * thick(s) + (side > 0 ? -1 : 1) * thick(s) * .16 * (1 + Math.sin(s / 34 - now / 55 + side) + .6 * Math.sin(s / 15 - now / 38));
        c.save(); c.translate(x + dir() * MOUTH_X, fy); c.scale(dir(), 1); c.globalAlpha = fade;
        c.beginPath(); for (let s = 0; s <= len; s += 14) c.lineTo(s, edge(s, -1)); for (let s = len; s >= 0; s -= 14) c.lineTo(s, edge(s, 1)); c.closePath();
        const across = (r, g1, b, a) => { const q = c.createLinearGradient(0, 0, B_REACH - MOUTH_X, 0); q.addColorStop(0, `rgba(${r},${g1},${b},${a})`); q.addColorStop(.8, `rgba(${r},${g1},${b},${a * .9})`); q.addColorStop(1, `rgba(${r},${g1},${b},0)`); return q; };
        c.fillStyle = across(196, 226, 255, .88); c.fill(); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = across(24, 72, 160, .95); c.stroke();   // inked blue edge, like her other ice
        c.beginPath(); for (let s = 0; s <= len; s += 14) c.lineTo(s, mid(s) - thick(s) * .5 * (1 + .3 * Math.sin(s / 30 - now / 50))); for (let s = len; s >= 0; s -= 14) c.lineTo(s, mid(s) + thick(s) * .4 * (1 + .3 * Math.sin(s / 26 - now / 42))); c.closePath(); c.fillStyle = across(255, 255, 255, .7); c.fill();
        c.lineCap = 'round';
        for (let i = 0; i < 34; i++) {   // streaks of wind
            const s = ((i * 97 + now * (.9 + i % 5 * .12)) % (B_REACH - 40)), l = 40 + i % 4 * 22; if (s + l > len) continue; c.globalAlpha = fade * clamp01((B_REACH - MOUTH_X - s - l) / 130);
            const o = ((i * 53) % 100 / 50 - 1) * .8; c.strokeStyle = i % 3 ? 'rgba(255,255,255,.9)' : 'rgba(58,110,196,.6)'; c.lineWidth = i % 3 ? 3 : 2;
            c.beginPath(); c.moveTo(s, mid(s) + o * thick(s)); c.lineTo(s + l, mid(s + l) + o * thick(s + l)); c.stroke();
        }
        for (let i = 0; i < 64; i++) {   // and the snow in it
            const s = ((i * 61 + now * (.7 + i % 7 * .06)) % (B_REACH - MOUTH_X)); if (s > len) continue;
            const o = Math.sin(i * 2.4 + now / 130) * 1.02, r = (2.4 + i % 4 * 1.9) * (.6 + .5 * s / B_REACH), y = mid(s) + o * thick(s), a = now / 160 + i;
            c.globalAlpha = fade * clamp01((B_REACH - MOUTH_X - s) / 110);
            const im = pics['shard-' + (1 + i % 5)];
            if (i % 9 === 0 && ready(im)) { const k = .3; c.save(); c.translate(s, y); c.rotate(a); c.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); c.restore(); }
            else if (i % 4 === 0) { c.strokeStyle = '#2f64b8'; c.lineWidth = 4.5; star(c, s, y, r * 2.4, a); c.strokeStyle = '#fff'; c.lineWidth = 2.2; star(c, s, y, r * 2.4, a); }
            else { c.fillStyle = '#fff'; c.strokeStyle = 'rgba(58,110,196,.7)'; c.lineWidth = 1.3; c.beginPath(); c.arc(s, y, r, 0, Math.PI * 2); c.fill(); c.stroke(); }
        }
        c.restore();
    }
    function star(c, x, y, r, a) { c.beginPath(); for (let k = 0; k < 3; k++) { const q = a + k * Math.PI / 3; c.moveTo(x - Math.cos(q) * r, y - Math.sin(q) * r); c.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } c.stroke(); }
}
