// Goodbye Goth V11.42 - Fire Goth (Level 3's Main Club fight): her art, attacks, AI and drawing.
// She runs on Level 1's fight screen exactly like Devil's Fingers: level1.js hands her `api` (positions, damage, rings, sounds) and she does the rest.
// Art (Scarlett, 17 Dec): her walk and Ring of Fire are green-screen videos turned into transparent frame sheets by tools/build_firegoth_assets.py
// (assets/characters/firegoth/); the standing "claw" pose is her still picture (firegoth-pose.webp). Numbers marked PROVISIONAL are for Scarlett to tune.

import { createPoseBlend } from '../engine/pose-blend.js?v=12330';
import { ZOMBIE_COUNTDOWN_PHASE_MS } from './zombie-goth.js?v=12330';   // V11.95: the shared countdown beat
const DIR = 'assets/characters/firegoth';
const atlases = {};
let requested = false;
const pose = new Image();
export function preloadFireGoth() {
    if (requested) return;
    requested = true;
    pose.src = `${DIR}/firegoth-pose.webp?v=12330`;
    fetch(`${DIR}/atlas_data.json?v=12330`).then(r => r.json()).then(data => {
        for (const name of ['walk', 'ring', 'bomb', 'hurt', 'claw', 'death', 'count']) {
            const d = data[name]; if (!d) continue;
            const img = new Image(); img.src = `${DIR}/atlas/${name}.webp?v=12330`;
            atlases[name] = { img, frames: d.frames, scale: d.scale };
        }
    }).catch(() => {});
}
// Rows are [atlasX, atlasY, w, h, offX, offY] in original video pixels from her boots. The videos face RIGHT.
function drawAtlas(c, name, index, x, floorY, face, rs, alpha = 1, filter = '', sx = 1, sy = 1) {
    const pack = atlases[name];
    if (!pack?.img?.complete || !pack.img.naturalWidth || !pack.frames?.length) return false;
    const n = pack.frames.length, f = pack.frames[Math.max(0, Math.min(n - 1, Math.floor(index)))];
    const k = rs / pack.scale;
    c.save();
    c.globalAlpha *= Math.max(0, Math.min(1, alpha));
    if (filter) c.filter = filter;
    c.translate(Math.round(x), Math.round(floorY));
    c.scale((face === 'right' ? 1 : -1) * sx, sy);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(pack.img, f[0], f[1], f[2], f[3], Math.round(f[4] * rs), Math.round(f[5] * rs), Math.round(f[2] * k), Math.round(f[3] * k));
    c.restore();
    return true;
}

// Same as drawAtlas, but she CROUCHES: everything above the hips is drawn `drop` px lower while the legs squash to fill the gap, so her boots stay on the floor.
// (Used by the fire bomb: in the clip the jet leaves her chest at head height for Olly, so she sinks until it lines up with his body.)
function drawAtlasCrouch(c, name, index, x, floorY, face, rs, drop, hipUp = 170, sx = 1, sy = 1) {
    const pack = atlases[name];
    if (!pack?.img?.complete || !pack.img.naturalWidth || !pack.frames?.length) return false;
    if (drop < 1) return drawAtlas(c, name, index, x, floorY, face, rs, 1, '', sx, sy);
    const n = pack.frames.length, f = pack.frames[Math.max(0, Math.min(n - 1, Math.floor(index)))];
    const k = rs / pack.scale, top = f[5] * rs, dh = f[3] * k, bottom = top + dh, hip = -hipUp;   // y values are relative to her boots (negative = up)
    c.save();
    c.translate(Math.round(x), Math.round(floorY));
    c.scale((face === 'right' ? 1 : -1) * sx, sy);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    const dx = Math.round(f[4] * rs), dw = Math.round(f[2] * k);
    if (bottom <= hip) c.drawImage(pack.img, f[0], f[1], f[2], f[3], dx, Math.round(top + drop), dw, Math.round(dh));   // frame ends above the hips (nothing to squash)
    else {
        const split = Math.max(0, Math.min(f[3], (hip - top) / k));   // source rows above the hips
        if (split > 0) c.drawImage(pack.img, f[0], f[1], f[2], split, dx, Math.round(top + drop), dw, Math.round(split * k));
        c.drawImage(pack.img, f[0], f[1] + split, f[2], f[3] - split, dx, Math.round(hip + drop), dw, Math.round(bottom - hip - drop));
    }
    c.restore();
    return true;
}

export function createFireGoth(api) {
    preloadFireGoth();
    const RS = .66;                       // V11.78: her size next to Olly (about 455 px tall, Olly is 300; was 310 and looked too small) PROVISIONAL
    const WALK_MS = 1000 / 12, RING_SPD = 1.25, RING_MS = 1000 / 12 / RING_SPD;   // her Ring of Fire plays 25% faster than the video
    const RING_FRAMES = 61, WALK_FRAMES = 49;
    // Ring of Fire (Scarlett's video): she raises her arms, a ring of flame spreads along the floor in front of her (and a little behind), holds, then dies down.
    const FIRE_ON = 28, FIRE_OFF = 43;                // frame numbers (12 fps frames of the video) between which the flames are fully burning
    const RING_DMG = 14, BURN_DMG = 5, BURN_TICK = 450;
    const ZONE_BACK = 105, ZONE_FRONT = 400;           // how far the flames reach behind / ahead of her at their widest (px, matches the video)
    // Claw (her still picture): she crouches back, lunges and swipes. A standard pink attack: can be interrupted.
    const CLAW_WIND = 800, CLAW_HIT = 960, CLAW_END = 1500, CLAW_DMG = 12, CLAW_REACH = 300;
    // Fire bomb (Scarlett's clip, 23 Dec): she holds a fireball, swings round and a jet of flame shoots out in front of her (and a burst behind). A yellow ranged attack:
    // jump or dodge it, and she cannot be hurt while she does it. The clip plays 25% faster, like the Ring of Fire. PROVISIONAL numbers for Scarlett to tune.
    const BOMB_FRAMES = 49, BOMB_SPD = 1.25, BOMB_MS = 1000 / 12 / BOMB_SPD, BEAM_ON = 31, BEAM_OFF = 38, BOMB_DMG = 12;   // frames 31-38 of the 49 = the jet is out
    const BOMB_DROP = 80;   // how far (px) she sinks into a crouch while she fires, so the jet comes out at Olly's body height and not over his head
    const BOMB_BACK = 200, BOMB_FRONT = 440;   // how far the flames reach behind / ahead of her (px)
    // Her new clips (Scarlett, 23 Dec). Claw: 37 frames, the swipe lands on frame 20 - frames before it are stretched over CLAW_HIT, frames after over the rest, so the timing above is unchanged.
    // Hurt: 37 frames played over HURT_MS (1.8 s, slow enough to read) whenever she is hit while standing about; she staggers in place and cannot attack until it ends. Death: 61 frames, then she stays on the floor.
    // Count: the 3-2-1 clip (she lights a flame), 49 frames over the countdown.
    const CLAW_FRAMES = 37, CLAW_HIT_IDX = 20, HURT_MS = 1800, HURT_FRAMES = 37, DEATH_FRAME_MS = 65, DEATH_FRAMES = 61, COUNT_MS = 3300, COUNT_FRAMES = 49;
    const join = createPoseBlend();       // any change of clip: the old pose moves into the new one (js/engine/pose-blend.js)
    let cdElapsed = -1, cdSeen = -1e9;
    const POOL = ['claw', 'ring', 'bomb'];
    let state = 'idle', start = 0, nextAt = 0, hitDone = false, last = null, face = 'left', walking = false;
    let hurtAt = 0, hitAt = 0, holdUntil = 0, hits = [], deathStart = 0, burnAt = 0, askedPink = false, askedYellow = false, embers = [];
    let act = null, actSafe = false;   // the Fire + Ice fight (fire-ice-goth.js) can hand her a joint move: act(ms) says which picture she is on
    let clawHit = CLAW_HIT, clawHurt = false, clawAgain = false;   // V12.00: this claw's own wind-up (sometimes held), whether it caught him, and whether it is already a second swipe
    const clampX = v => Math.max(200, Math.min(api.W - 200, v));
    function set(s, now) { state = s; start = now; hitDone = false; burnAt = 0; }
    // V12.16: SHE HAS A TEMPER. Hitting her, slipping her attacks and running away from her all heat her up; time cools her, and so does letting it out in one of her two
    // big fires (they keep the same opening afterwards). The hotter she is, the faster she comes after him, the less she waits and the more she swipes twice. At boiling
    // point her next move is always a big fire. More sparks rise off her as she heats up, so he can see it coming.
    let heat = 0, hotFrom = 0;   // 0 = calm, 1 = boiling; hotFrom = the calmest she can get (raised if Ice Goth is knocked out next to her)
    const warm = by => { heat = Math.max(hotFrom, Math.min(1, heat + by)); };
    function toIdle(now, wait = 800) { set('idle', now); nextAt = now + wait * (1 - .35 * heat); }
    function pick(d, now) {
        // she reads the fight: close up she claws, at range she throws the bomb, and if Olly mashes her (3 hits in 4 s) she blasts him off with the Ring of Fire. Never the same attack twice in a row.
        const dist = Math.abs(d), w = { claw: 1, ring: 1, bomb: 1 };
        if (dist < 260) { w.claw = 3; w.bomb = .3; } else if (dist > 330) { w.claw = .3; w.bomb = 2.5; }
        if (hits.filter(t => now - t < 4000).length >= 3) { w.ring = 6; w.claw = .5; }
        // V12.00: and she reads Olly's habits (js/engine/olly-reader.js)
        const o = api.olly;
        if (o.stillFor() > 1300) { w.bomb *= 1.8; w.ring *= 1.5; }             // rooted to the spot: burn the spot
        if (o.jumps(5000) + o.dodges(5000) >= 3) w.ring *= 2;                  // hopping and rolling early: the ring burns for longer than one hop
        if (dist > 340) w.claw = 0;                                            // never swipes at thin air
        if (heat >= .7) w.claw = 0;                                           // V12.16: boiling: it has to come out
        if (last) w[last] = 0;
        const id = o.choose(w);
        last = id; return id;
    }
    function begin(id, now) {
        if (id === 'ring') { if (!askedYellow) { askedYellow = true; api.queueRingTutorial('yellow'); } api.status('She raises her arms... FLAMES! Get out of the yellow ring, or jump over it!'); api.sfx('olly-heavy-attack', .3, 1.4); }
        else if (id === 'bomb') { if (!askedYellow) { askedYellow = true; api.queueRingTutorial('yellow'); } api.status('She cups a fireball... FIRE BOMB! Jump the flames (or dodge), then get her.'); api.sfx('olly-heavy-attack', .3, 1.2); }
        else { if (!askedPink) { askedPink = true; api.queueRingTutorial('pink'); } api.status('Fire Goth crouches back... DODGE or hit her first!'); }
        if (id === 'claw') { clawHit = CLAW_HIT + api.olly.hold(300); clawHurt = false; clawAgain = false; }   // V12.00: if he always rolls at the first flash she holds the swipe a moment longer (the pink ring stretches with it)
        api.olly.expectHit(id === 'claw' ? clawHit : id === 'ring' ? FIRE_ON * RING_MS : BEAM_ON * BOMB_MS);
        set(id, now);
    }
    // where the flames are right now: x range in front of / behind her (from the real frame so the damage matches what you see)
    function fireZone(idx) {
        const dir = face === 'right' ? 1 : -1, x = api.getX();
        const a = x - dir * ZONE_BACK, b = x + dir * ZONE_FRONT;
        return { lo: Math.min(a, b), hi: Math.max(a, b), cx: (a + b) / 2, r: (ZONE_BACK + ZONE_FRONT) / 2 };
    }
    function bombZone() {
        const dir = face === 'right' ? 1 : -1, x = api.getX(), a = x - dir * BOMB_BACK, b = x + dir * BOMB_FRONT;
        return { lo: Math.min(a, b), hi: Math.max(a, b), cx: (a + b) / 2, r: (BOMB_BACK + BOMB_FRONT) / 2 };
    }
    return {
        name: 'FIRE GOTH',
        hitRange: 300,
        bodyGap: 140,
        background: null,   // Level 3's own fight background (Scarlett's Fire Goth arena)
        hurtRate: 1,
        hidesOlly: () => false,
        untargetable: () => state === 'death' || state === 'bomb' || state === 'ring' || state === 'act' && actSafe,   // yellow = ranged: she takes no damage while she throws it (the Ring of Fire is yellow too)
        // ---- hooks for the Fire + Ice fight; on her own nobody calls these
        state: () => state,
        free: now => state === 'idle' && now >= holdUntil && now - hurtAt >= HURT_MS,
        act(fn, now, o = {}) { set('act', now); act = fn; actSafe = !!o.safe; walking = false; if (o.face) face = o.face; },
        look(f) { face = f; },
        go(id, now) { last = id; begin(id, now); },
        rest(now, hold, wait) { toIdle(now, wait); holdUntil = now + hold; },
        pose: (c, name, index, x, f, alpha, sx, sy) => drawAtlas(c, name, index, x, api.floorY, f, RS, alpha, '', sx, sy),
        onDodge() { if (state !== 'idle') warm(.16); },   // V12.16: he slipped it
        rile() { hotFrom = .45; warm(.45); },             // V12.16: the Fire + Ice fight, when Ice Goth goes down
        onHit(now) {
            warm(.2); hitAt = now; hits.push(now); hits = hits.filter(t => now - t < 4000);   // no flash (Scarlett's rule): the rock-back, squash and hurt clip are the whole reaction
            if (state === 'claw' && !hitDone && now - start < clawHit) { api.status('Interrupted!'); hurtAt = now; toIdle(now, HURT_MS + 200); return; }   // pink attacks can be interrupted
            if (state === 'idle') {
                // the first hit staggers her for the whole hurt clip; hits during it just carry on; she then has half a second of poise so a combo cannot stun-lock her
                if (now - hurtAt > HURT_MS + 500) { hurtAt = now; nextAt = Math.max(nextAt, now + HURT_MS + 200); api.setX(clampX(api.getX() + (api.getX() >= api.playerX() ? 1 : -1) * 22)); }
            }
        },
        start(now) { toIdle(now, 1000); api.setX(api.W - 320); face = 'left'; },
        ready(now) { toIdle(now, 600); },
        // the 3-2-1 before the fight: the fight screen tells her where the count is; she lights a flame (clip), FIGHT lands as the flame is big
        // V11.95: no countdown timing of her own - she uses the shared 3-2-1-FIGHT. Her flame clip plays at its normal speed and finishes as FIGHT! lands (she holds her first pose until then).
        countdownTick(now, elapsedMs) { cdSeen = now; cdElapsed = elapsedMs; },
        die(now) { set('death', now); deathStart = now; api.status('Fire Goth goes out in a hiss of smoke.'); return atlases.death ? DEATH_FRAMES * DEATH_FRAME_MS + 400 : 2200; },
        update(dt, now) {
            const x = api.getX(), px = api.playerX(), elapsed = now - start;
            if (state === 'idle' || state === 'claw') face = px < x ? 'left' : 'right';
            embers = embers.filter(e => now - e.born < e.life);
            for (const e of embers) { e.x += e.vx * dt; e.y += e.vy * dt; }
            if (state === 'death') { if (!atlases.death && Math.random() < dt * 60) embers.push({ x: x + (Math.random() - .5) * 120, y: api.floorY - Math.random() * 300, vx: (Math.random() - .5) * 40, vy: -60 - Math.random() * 120, born: now, life: 700 + Math.random() * 600, r: 2 + Math.random() * 3 }); return; }
            if (state === 'act') return;
            if (state === 'idle') {
                if (now < holdUntil || now - hurtAt < HURT_MS) { walking = false; return; }   // staggered, or catching her breath after a big attack: she stands still so you can see the opening
                // she walks up to striking distance (220-300 px) - you cannot hide at the far wall
                const [near, far] = api.lane?.() || [220, 300];   // the Fire + Ice fight keeps whoever is waiting further back
                warm((Math.abs(px - x) > 430 && !api.lane ? .09 : -.02) * dt);   // V12.16: keeping away from her winds her up
                if (heat > .5 && Math.random() < dt * 26 * (heat - .4)) embers.push({ x: x + (Math.random() - .5) * 110, y: api.floorY - 120 - Math.random() * 260, vx: (Math.random() - .5) * 30, vy: -50 - Math.random() * 80, born: now, life: 500 + Math.random() * 500, r: 1.5 + Math.random() * 2 });
                const d = px - x, want = Math.abs(d) > far ? Math.sign(d) : Math.abs(d) < near ? -Math.sign(d) : 0;
                walking = want !== 0;
                api.setX(clampX(x + want * ((Math.abs(d) > 500 ? 240 : 170) + (want === Math.sign(d) ? 130 * heat : 0)) * dt));
                const range = last === 'bomb' ? 330 : 430;   // V12.00: the bomb's flames reach 440 px, so she no longer has to walk right up to him to throw it
                if (now >= nextAt && (!api.mayAttack || api.mayAttack()) && (Math.abs(d) <= range || now >= nextAt + 1500)) begin(pick(d, now), now);
                return;
            }
            walking = false;
            if (state === 'claw') {
                if (elapsed >= clawHit && !hitDone) {
                    hitDone = true;
                    api.setX(clampX(x + (face === 'right' ? 1 : -1) * 70));   // she lunges forward as she swipes
                    clawHurt = api.hurt(CLAW_DMG, CLAW_REACH, 'FLAME CLAW', { push: 40 });
                    api.shake?.(.2);
                }
                if (elapsed >= clawHit + CLAW_END - CLAW_HIT) {
                    // V12.00: he slipped the swipe and is still in reach: under half health she sometimes swipes straight back (its own full pink warning, never a third)
                    if (!clawHurt && !clawAgain && (api.hpFrac() < .5 || heat > .55) && Math.abs(px - x) < 330 && Math.random() < .35 + .4 * heat) { clawAgain = true; clawHit = CLAW_HIT; api.olly.expectHit(clawHit); set('claw', now); return; }
                    toIdle(now, api.olly.tired() ? 550 : api.hpFrac() < .5 ? 700 : 900);   // she presses him while he is out of breath
                }
                return;
            }
            if (state === 'bomb') {
                const idx = elapsed / BOMB_MS;
                if (idx >= BEAM_ON && idx <= BEAM_OFF) {
                    const z = bombZone(), inZone = px >= z.lo && px <= z.hi, safe = api.isAirborne?.() || api.isDodging(now);
                    if (!hitDone) { hitDone = true; api.shake?.(.35); if (inZone && !safe) api.hurtDirect(BOMB_DMG, 'FIRE BOMB'); }
                    if (Math.random() < dt * 40) embers.push({ x: z.lo + Math.random() * (z.hi - z.lo), y: api.floorY - 40 - Math.random() * 160, vx: (Math.random() - .5) * 30, vy: -60 - Math.random() * 100, born: now, life: 500 + Math.random() * 400, r: 2 + Math.random() * 3 });
                }
                if (idx >= BOMB_FRAMES - 1) { warm(-.5); set('idle', now); nextAt = now + 1500; holdUntil = now + 1100; }
                return;
            }
            if (state === 'ring') {
                const idx = elapsed / RING_MS;
                if (idx >= FIRE_ON && idx <= FIRE_OFF) {
                    const z = fireZone(idx), inZone = px >= z.lo && px <= z.hi;
                    const safe = api.isAirborne?.() || api.isDodging(now);
                    if (!hitDone) { hitDone = true; burnAt = now; api.shake?.(.35); if (inZone && !safe) api.hurtDirect(RING_DMG, 'RING OF FIRE'); }
                    else if (now - burnAt >= BURN_TICK) { burnAt = now; if (inZone && !safe) api.hurtDirect(BURN_DMG, 'BURNING'); }
                    if (Math.random() < dt * 40) embers.push({ x: z.lo + Math.random() * (z.hi - z.lo), y: api.floorY - 10, vx: (Math.random() - .5) * 30, vy: -80 - Math.random() * 120, born: now, life: 600 + Math.random() * 400, r: 2 + Math.random() * 3 });
                }
                if (idx >= RING_FRAMES - 1) { warm(-.5); set('idle', now); nextAt = now + 1500; holdUntil = now + 1100; }
            }
        },
        draw(c, now) {
            const elapsed = now - start, x = api.getX(), floorY = api.floorY;
            // warnings: a yellow ring over the flames' zone before the Ring of Fire; a pink ring in front of her before the claw
            if (state === 'ring') {
                const idx = elapsed / RING_MS;
                if (idx < FIRE_ON) { const z = fireZone(idx); api.ring(c, z.cx, z.r, 'yellow', Math.min(1, idx / FIRE_ON), false, now, FIRE_ON * RING_MS); }
            }
            if (state === 'bomb') {
                const idx = elapsed / BOMB_MS;
                if (idx < BEAM_ON) { const z = bombZone(); api.ring(c, z.cx, z.r, 'yellow', Math.min(1, idx / BEAM_ON), false, now, BEAM_ON * BOMB_MS); }
            }
            if (state === 'claw' && !hitDone) {
                const p = Math.min(1, elapsed / clawHit), dir = face === 'right' ? 1 : -1;
                api.ring(c, x + dir * 130, 190, 'pink', p, false, now, clawHit);
            }
            const hp_ = Math.max(0, Math.min(1, (now - hitAt) / 340)), hurtOn = hitAt && hp_ < 1 && state !== 'death';
            const away = x >= api.playerX() ? 1 : -1;
            const jolt = hurtOn ? away * 16 * Math.pow(1 - hp_, 2) : 0;
            const sqx = hurtOn ? 1 + .09 * Math.sin(Math.PI * Math.min(1, hp_ * 1.6)) : 1, sqy = hurtOn ? 1 - .1 * Math.sin(Math.PI * Math.min(1, hp_ * 1.6)) : 1;
            const hurtClip = state === 'idle' && hurtAt && now - hurtAt < HURT_MS && atlases.hurt?.img?.complete;   // while she stands about, a hit plays her hurt clip
            const countClip = state === 'idle' && now - cdSeen < 150 && atlases.count?.img?.complete;
            const filter = '';
            let ok = true, alpha = 1;
            const bob = state === 'idle' && !walking ? Math.sin(now / 380) * 3 : 0;
            const pic = state !== 'idle' ? state + (state === 'claw' ? start : '') : countClip ? 'count' : hurtClip ? 'hurt' + hurtAt : walking ? 'walk' : 'stand';
            ok = join.draw(c, now, pic + face, x, floorY, c => {
                if (state === 'act') { const p = act(elapsed, now); if (p) ok = drawAtlas(c, p.name, p.index, x + jolt, floorY, face, RS, 1, filter, sqx, sqy); }
                else if (state === 'bomb') {
                    const idx = elapsed / BOMB_MS, ss = t => t * t * (3 - 2 * t);
                    const drop = BOMB_DROP * (idx < BEAM_ON ? ss(Math.max(0, Math.min(1, (idx - 22) / 8))) : ss(Math.max(0, Math.min(1, (BEAM_OFF + 8 - idx) / 8))));   // sinks over frames 22-30, holds through the jet, rises again by 46
                    ok = drawAtlasCrouch(c, 'bomb', idx, x + jolt, floorY, face === 'right' ? 'right' : 'left', RS, drop, 170, sqx, sqy);
                }
                else if (state === 'ring') ok = drawAtlas(c, 'ring', elapsed / RING_MS, x + jolt, floorY, face === 'right' ? 'right' : 'left', RS, 1, filter, sqx, sqy);
                else if (state === 'claw' && atlases.claw?.img?.complete && (() => {   // her claw clip: crouches back, swipes with flame claws on frame 20 (= CLAW_HIT), recovers
                    const t = elapsed, idx = t < clawHit ? t / clawHit * CLAW_HIT_IDX : CLAW_HIT_IDX + Math.min(1, (t - clawHit) / (CLAW_END - CLAW_HIT)) * (CLAW_FRAMES - 1 - CLAW_HIT_IDX);
                    return drawAtlas(c, 'claw', idx, x + jolt, floorY, face === 'right' ? 'right' : 'left', RS, 1, filter, sqx, sqy);
                })()) ok = true;
                else if (state === 'claw') {   // her still picture (stand-in if the clip is missing): crouches back, then lunges
                    const t = elapsed - (clawHit - CLAW_HIT), lean = t < CLAW_WIND ? -Math.sin(Math.min(1, t / CLAW_WIND) * Math.PI / 2) * 26 : -26 + Math.min(1, (t - CLAW_WIND) / 160) * 70;
                    const dir = face === 'right' ? 1 : -1;
                    ok = drawPose(c, x + dir * lean + jolt, floorY, face, filter, sqx, sqy, 1);
                    if (t >= CLAW_HIT - 40 && t < CLAW_HIT + 240) {   // flame swipe arc
                        const q = (t - CLAW_HIT + 40) / 280; c.save(); c.globalAlpha = Math.max(0, 1 - q);
                        c.translate(x + dir * 200, floorY - 150); c.scale(dir, 1);
                        const g = c.createRadialGradient(0, 0, 20, 0, 0, 170); g.addColorStop(0, 'rgba(255,230,140,.9)'); g.addColorStop(.5, 'rgba(255,110,30,.6)'); g.addColorStop(1, 'rgba(255,40,10,0)');
                        c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 170, 120, -.5 + q, 0, Math.PI * 2); c.fill(); c.restore();
                    }
                } else if (state === 'death' && atlases.death?.img?.complete) {
                    ok = drawAtlas(c, 'death', Math.min(DEATH_FRAMES - 1, (now - deathStart) / DEATH_FRAME_MS), x, floorY, face === 'right' ? 'right' : 'left', RS);
                } else if (state === 'death') {
                    alpha = 1 - Math.max(0, (now - deathStart - 500) / 1500);
                    ok = drawAtlas(c, 'ring', 0, x, floorY, face, RS, alpha, 'brightness(1.4) sepia(1) saturate(4) hue-rotate(-20deg)');
                } else if (countClip) ok = drawAtlas(c, 'count', Math.min(COUNT_FRAMES - 1, Math.max(0, cdElapsed - (4 * ZOMBIE_COUNTDOWN_PHASE_MS - COUNT_MS)) / COUNT_MS * COUNT_FRAMES), x, floorY, face === 'right' ? 'right' : 'left', RS);
                else if (hurtClip) ok = drawAtlas(c, 'hurt', Math.min(HURT_FRAMES - 1, (now - hurtAt) / HURT_MS * HURT_FRAMES), x, floorY, face === 'right' ? 'right' : 'left', RS);
                else if (walking) ok = drawAtlas(c, 'walk', now / WALK_MS % WALK_FRAMES, x + jolt, floorY + bob, face, RS, 1, filter, sqx, sqy);
                else ok = drawAtlas(c, 'ring', 0, x + jolt, floorY + bob, face, RS, 1, filter, sqx, sqy);   // standing: the first frame of her Ring of Fire clip
                return ok;
            });
            if (!ok && state !== 'death') { c.fillStyle = 'rgba(255,110,40,.4)'; c.beginPath(); c.ellipse(x, floorY - 150, 90, 150, 0, 0, Math.PI * 2); c.fill(); }
            c.save(); c.globalCompositeOperation = 'lighter';
            for (const e of embers) { const t = Math.max(0, Math.min(1, (now - e.born) / e.life)); c.fillStyle = `rgba(255,${150 + 80 * (1 - t) | 0},60,${.9 * (1 - t)})`; c.beginPath(); c.arc(e.x, e.y, e.r * (1 - t * .5), 0, Math.PI * 2); c.fill(); }
            c.restore();
        },
        playerSpeedMul: () => 1,
        drawOver() {}
    };
    function drawPose(c, x, floorY, face, filter, sx, sy, alpha) {   // the still picture faces LEFT; its boots sit near the bottom edge
        if (!pose.complete || !pose.naturalWidth) return false;
        const h = 484, w = h * pose.naturalWidth / pose.naturalHeight;
        c.save(); c.globalAlpha = alpha; if (filter) c.filter = filter;
        c.translate(Math.round(x), Math.round(floorY + 8)); c.scale((face === 'left' ? 1 : -1) * sx, sy);
        c.imageSmoothingQuality = 'high'; c.drawImage(pose, -w / 2, -h, w, h); c.restore();
        return true;
    }
}
