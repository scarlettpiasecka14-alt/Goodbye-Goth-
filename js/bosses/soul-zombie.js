// Goodbye Goth V11.69 - the Soul Vault Zombie Goth (Level 3 side quest fight): a HARDER Zombie Goth.
// Same girl, same art as the Level 1 Zombie Goth (walk, claw, ankle-biter, death frames are re-used from assets/characters/combat/), plus Scarlett's new
// "scratch projectile" clip (assets/characters/soulzombie/, made by tools/build_soulzombie_assets.py).
// She plugs into Level 1's fight screen exactly like Fire Goth: level1.js hands her `api` (positions, damage, rings, sounds) and she does the rest.
// Ring colours (Scarlett's rule): pink = standard (can be interrupted), red = heavy (cannot), yellow = ranged / floor zone to get out of, purple = special.
// Numbers marked PROVISIONAL are for Scarlett to tune after she plays it.

const DIR = 'assets/characters/combat';
const SDIR = 'assets/characters/soulzombie';
const V = '?v=12290';
function loadSet(n, path) { return Array.from({ length: n }, (_, i) => { const im = new Image(); im.src = path(i + 1) + V; return im; }); }
let walkF, clawF, biteF, deathF, vaultBg, started = false;
const scratch = { img: null, frames: null, scale: .6, t: [] };
export function preloadSoulZombie() {
    if (started) return;
    started = true;   // loaded only when this fight is first started (nothing else in the game needs these extra pictures)
    vaultBg = new Image(); vaultBg.src = `assets/level3/vault-antechamber.webp${V}`;   // V11.78: she is fought in the golden vault antechamber (Scarlett)
    walkF = loadSet(34, i => `${DIR}/zombie-walk3-${String(i).padStart(2, '0')}.webp`);
    clawF = loadSet(5, i => `${DIR}/zombie-claw-${i}.webp`);
    biteF = loadSet(8, i => `${DIR}/zombie-ankle-biter-${String(i).padStart(2, '0')}.webp`);
    deathF = loadSet(68, i => `${DIR}/zombie-v2/death2-${String(i).padStart(3, '0')}.webp`);
    fetch(`${SDIR}/atlas_data.json${V}`).then(r => r.json()).then(d => {
        const s = d.scratch; scratch.frames = s.frames; scratch.scale = s.scale; scratch.t = s.t;
        scratch.img = new Image(); scratch.img.src = `${SDIR}/atlas/scratch.webp${V}`;
    }).catch(() => {});
}

// ---- how her pictures line up (all her art faces LEFT; "body x" = where her torso/legs sit in each picture, measured from the art) ----
const WALK_S = .5, WALK_BX = 40.9, CLAW_S = .655, CLAW_BX = [4.6, 11.6, 59.6, 94.1, 14.4], BITE_S = .593, BITE_BX = 11.6, DEATH_S = 1 / 1.5;
const SC_S = .48, SC_BODY = 142;   // new clip: drawn at 0.48 so she is as tall as in her walk; her body sits 142 video-pixels right of her boots at the start of the clip
// death clip: how long each of the 68 pictures shows (ms), same timing as the Level 1 Zombie Goth's fall
const DEATH_MS = [...Array(18).fill(64), ...Array(25).fill(56), ...Array(17).fill(38), ...Array(7).fill(125), 400];
const DEATH_TOTAL = DEATH_MS.reduce((a, b) => a + b, 0);

export function createSoulZombie(api) {
    preloadSoulZombie();
    const R = 115;                                    // lava patch radius (px); the yellow ring is the same size
    // ---- PROVISIONAL numbers (Level 1 Zombie Goth: claw 7, bite 10, 100 HP) ----
    const CLAW_WIND = 520, CLAW_SWING = 420, CLAW_HIT_AT = .45, CLAW_DMG = 9, CLAW2_WIND = 280, CLAW2_DMG = 7;
    const BITE_WIND = 850, BITE_LUNGE = 300, BITE_DMG = 14, BITE_REACH = 240;
    const SC_FROM = 12, SC_MS = 1000 / 24 / 1.15;       // the scratch clip starts at its 12th frame (skips the slow shuffle) and plays 15% faster
    const SC_LOCK = 380, SC_FIRE = 760, SC_FLY = 330;   // ms: ring stops following Olly / the red slash leaves her claw / it takes this long to land
    const LAVA_HIT = 8, LAVA_TICK = 4, LAVA_TICK_MS = 600, LAVA_LIFE = 4500, STUCK_MAX = 2600, FREE_GRACE = 800;
    let state = 'idle', start = 0, nextAt = 0, last = null, face = 'left', walking = false, walkT = 0;
    let hurtAt = 0, deathStart = 0, dying = false, hitDone = [false, false], bag = [];
    let askedPink = false, askedRed = false, askedYellow = false, askedPurple = false;
    let sc = null;                                    // the scratch attack in progress: { targets:[x..], shots:[{x, at, fired, landed}] }
    let lava = [];                                    // lava patches on the floor: { cx, born }
    let stuckUntil = 0, freeUntil = 0, burnAt = 0, embers = [];
    const dirOf = () => (face === 'right' ? 1 : -1);
    const clampX = v => Math.max(200, Math.min(api.W - 200, v));
    let clawWind = CLAW_WIND, claw2Wind = CLAW2_WIND;   // V11.99: this swipe's own wind-ups (see begin)
    const phase2 = () => api.hpFrac() <= .5;
    function set(s, now) { state = s; start = now; hitDone = [false, false]; }
    function toIdle(now, wait) { set('idle', now); nextAt = now + (wait ?? (phase2() ? 450 : 750) * (api.olly.tired() ? .65 : 1)); }   // V11.99: she gives him less peace while he is out of breath
    // a shuffled "bag" of attacks so she never repeats one straight away; the second phase (under half HP) adds the purple Soul Rain
    // V11.99: she still works through a shuffled bag (so every attack turns up), but reads Olly to decide WHICH of what is left comes next:
    // far away or on the move = scratches and Soul Rain, in her face or punching = claws, standing still or rolling a lot = the bite.
    function pick() {
        const o = api.olly, gap = Math.abs(api.playerX() - api.getX());
        if (!bag.length) {
            bag = ['claw', 'claw', 'scratch', 'scratch', 'bite', 'bite'].concat(phase2() ? ['rain', 'rain'] : []);
            for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
        }
        const w = {};
        for (const a of bag) if (a !== last) w[a] = a === 'claw' ? (gap > 300 ? .3 : 2 + (o.punches(2500) >= 2 ? 2 : 0))
            : a === 'bite' ? (gap > 420 ? .2 : 1.5 + (o.stillFor() > 1400 ? 2 : 0) + (o.dodges(6000) >= 2 ? 1 : 0))
                : 1.5 + (gap > 300 ? 2.5 : 0) + (Math.abs(o.speed()) > 200 ? 1 : 0);
        let k = Object.keys(w).length ? bag.indexOf(o.choose(w)) : 0;
        const id = bag.splice(k, 1)[0];
        // if Olly is stuck in lava, she pounces: claw or bite, never another scratch while he cannot move
        if (stuckUntil > 0 && (id === 'scratch' || id === 'rain')) { bag.push(id); return Math.random() < .5 ? 'claw' : 'bite'; }
        return id;
    }
    // V12.16: HER SECOND MOVE DEPENDS ON HIS ANSWER TO THE FIRST. After the first swipe she looks at what he did: he rolled away = she drops and goes for his ankles
    // (the bite's own full red ring); he jumped = she holds the second swipe until he has landed; he stood there = the plain second swipe.
    // And a punch at thin air in front of her gets the bite straight back.
    let mixed = false;
    function mixUp(now, dist) {
        mixed = true;
        if (dist > 235 && Math.random() < .75) { begin('bite', now); return true; }
        if (api.isAirborne?.()) claw2Wind = CLAW2_WIND + 260;
        api.olly.expectHit(claw2Wind + CLAW_SWING * CLAW_HIT_AT);
        return false;
    }
    function begin(id, now) {
        last = id; mixed = false;
        clawWind = CLAW_WIND + (id === 'claw' ? api.olly.hold(300) : 0); claw2Wind = CLAW2_WIND + (id === 'claw' && Math.random() < .4 ? 220 : 0);   // V11.99: the two swipes no longer come at one fixed beat
        if (id !== 'scratch' && id !== 'rain') api.olly.expectHit(id === 'claw' ? clawWind + CLAW_SWING * CLAW_HIT_AT : BITE_WIND + BITE_LUNGE);
        if (id === 'claw') { if (!askedPink) { askedPink = true; api.queueRingTutorial('pink'); } api.status('Claws up... DODGE or hit her first! (There may be two swipes.)'); }
        else if (id === 'bite') { if (!askedRed) { askedRed = true; api.queueRingTutorial('red'); } api.status('She drops low... a RED ring. Get away or JUMP! You cannot interrupt this.'); }
        else {
            if (!askedYellow && id === 'scratch') { askedYellow = true; api.queueRingTutorial('yellow'); }
            if (!askedPurple && id === 'rain') { askedPurple = true; api.queueRingTutorial('purple'); }
            api.status(id === 'rain' ? 'SOUL RAIN! Three slashes: find the gaps between the rings.' : 'She scratches the air... a YELLOW ring marks where it lands. Move out of it!');
            api.sfx('olly-heavy-attack', .3, 1.5);
            const px = api.playerX(), d = Math.sign(api.getX() - px) || 1;
            sc = { rain: id === 'rain', shots: id === 'rain' ? [{ off: 0 }, { off: d * 330 }, { off: -d * 330 }] : [{ off: 0 }] };
            sc.shots.forEach((s, i) => { s.x = px + s.off; s.fireAt = SC_FIRE + i * 260; s.fired = false; s.landed = false; });
        }
        set(id === 'rain' ? 'scratch' : id, now);
    }
    // ---- lava and getting stuck ----
    const safe = now => api.isAirborne?.() || api.isDodging(now);
    function updateLava(dt, now) {
        lava = lava.filter(p => now - p.born < LAVA_LIFE + 700);
        const px = api.playerX();
        const live = lava.filter(p => now - p.born > 200 && now - p.born < LAVA_LIFE && Math.abs(px - p.cx) < R);
        if (stuckUntil > 0) {   // stuck: a dodge-roll or a jump breaks the goo; otherwise it lets go on its own
            if (safe(now)) { stuckUntil = 0; freeUntil = now + FREE_GRACE; api.status('You tear free of the lava!'); }
            else if (now >= stuckUntil) { stuckUntil = 0; freeUntil = now + FREE_GRACE; }
        }
        if (live.length && !safe(now)) {
            if (!stuckUntil && now >= freeUntil) { stuckUntil = now + STUCK_MAX; burnAt = now; api.status('STUCK in the lava! DODGE-ROLL or JUMP to break free!'); api.sfx('chain-impact', .35, .6); }
            if (stuckUntil && now - burnAt >= LAVA_TICK_MS) { burnAt = now; api.hurtDirect(LAVA_TICK, 'LAVA'); }
        }
        for (const e of embers) { e.x += e.vx * dt; e.y += e.vy * dt; }
        embers = embers.filter(e => now - e.born < e.life);
        for (const p of lava) if (now - p.born < LAVA_LIFE && Math.random() < dt * 14) embers.push({ x: p.cx + (Math.random() - .5) * R * 1.6, y: api.floorY - 6, vx: (Math.random() - .5) * 24, vy: -50 - Math.random() * 90, born: now, life: 500 + Math.random() * 400, r: 1.5 + Math.random() * 2.5 });
    }
    return {
        name: 'ZOMBIE GOTH • SOUL VAULT',
        hitRange: 300,
        bodyGap: 140,
        get background() { return vaultBg && vaultBg.complete && vaultBg.naturalWidth > 0 ? vaultBg : null; },   // V11.78: the antechamber; until it has loaded (or if missing) the fight uses Level 3's usual arena, never a blank screen
        hurtRate: 1,
        hidesOlly: () => false,
        untargetable: () => dying,
        onDodge() {},
        playerSpeedMul: () => (stuckUntil > 0 ? 0 : 1),   // stuck in lava: Olly cannot walk
        onHit(now) {
            hurtAt = now;   // no flash: she just rocks back a little (see draw)
            const el = now - start, wind1 = el < clawWind, wind2 = el > clawWind + CLAW_SWING && el < clawWind + CLAW_SWING + claw2Wind;
            if (state === 'claw' && (wind1 || wind2)) { api.status('Interrupted!'); toIdle(now, 1000); return; }   // only the pink claw can be interrupted, and only during a wind-up (not mid-swipe)
            if (state === 'idle') { nextAt = api.olly.punches(2200) >= 1 ? Math.min(nextAt, now + 160) : Math.max(nextAt, now + 380);   // V11.99: one hit rocks her, but keep punching and she answers
                api.setX(clampX(api.getX() + (api.getX() >= api.playerX() ? 1 : -1) * 20)); }
        },
        start(now) { toIdle(now, 1000); api.setX(api.W - 320); face = 'left'; },
        ready(now) { toIdle(now, 700); },
        die(now) {
            dying = true; set('death', now); deathStart = now; stuckUntil = 0; lava = [];
            api.sfx('zombie-death', .9, 1);
            setTimeout(() => { api.sfx('olly-thud', .55, .8); api.shake?.(.3); }, 18 * 64);
            setTimeout(() => { api.sfx('olly-thud', .85, .7); api.shake?.(.5); }, 60 * 50);
            api.status('The Soul Vault Zombie Goth collapses for good.');
            return DEATH_TOTAL + 900;
        },
        update(dt, now) {
            const x = api.getX(), px = api.playerX(), el = now - start;
            if (state === 'death') return;
            if (state === 'idle' || state === 'claw') face = px < x ? 'left' : 'right';
            updateLava(dt, now);
            if (state === 'idle') {
                // she shuffles up to striking distance (170-260 px); faster than the Level 1 Zombie Goth, and faster again under half HP
                const d = px - x, want = Math.abs(d) > 260 ? Math.sign(d) : Math.abs(d) < 170 ? -Math.sign(d) : 0;
                walking = want !== 0; if (walking) walkT += dt;
                api.setX(clampX(x + want * (phase2() ? 250 : 200) * dt));
                if (api.olly.punches(180) > 0 && now - hurtAt > 400 && Math.abs(d) > 300 && Math.abs(d) < 420 && now - start > 250 && last !== 'bite') { begin('bite', now); return; }   // V12.16: he swung and missed
                if (now >= nextAt && (Math.abs(d) <= 300 || now >= nextAt + 1200)) begin(pick(), now);
                return;
            }
            walking = false;
            if (state === 'claw') {
                const dir = dirOf();
                if (!hitDone[0] && el >= clawWind + CLAW_SWING * CLAW_HIT_AT) { hitDone[0] = true; api.hurt(CLAW_DMG, 190, 'CLAW SWIPE', { push: 30 }); api.shake?.(.15); }
                if (!mixed && el >= clawWind + CLAW_SWING && mixUp(now, Math.abs(px - x))) return;   // V12.16
                const t2 = clawWind + CLAW_SWING + claw2Wind;   // the second swipe starts only after a short second wind-up (also pink)
                if (el >= t2 + CLAW_SWING * CLAW_HIT_AT && !hitDone[1]) { hitDone[1] = true; api.setX(clampX(x + dir * 50)); api.hurt(CLAW2_DMG, 190, 'SECOND SWIPE', { push: 30 }); api.shake?.(.15); }
                if (el >= t2 + CLAW_SWING) toIdle(now);
                return;
            }
            if (state === 'bite') {
                const dir = dirOf();
                if (el >= BITE_WIND && el < BITE_WIND + BITE_LUNGE) api.setX(clampX(x + dir * 600 * dt));   // the lunge: she crawls forward about 180 px in 0.3 s
                if (el >= BITE_WIND + BITE_LUNGE && !hitDone[0]) { hitDone[0] = true; api.hurt(BITE_DMG, BITE_REACH, 'ANKLE BITE', { push: 0 }); api.shake?.(.3); }
                if (el >= BITE_WIND + BITE_LUNGE + 600) toIdle(now, phase2() ? 700 : 1000);
                return;
            }
            if (state === 'scratch') {
                // the yellow (or purple) ring follows Olly until SC_LOCK, then stays put so he can walk out of it
                for (const s of sc.shots) {
                    if (!s.fired && el >= s.fireAt) { s.fired = true; api.sfx('olly-heavy-attack', .25, 1.9); s.fromX = x + dirOf() * 70; }
                    if (s.fired && !s.landed && el >= s.fireAt + SC_FLY) { s.landed = true; lava.push({ cx: s.x, born: now }); api.shake?.(.25); api.sfx('chain-impact', .5, .7); if (Math.abs(px - s.x) < R && !safe(now)) api.hurtDirect(LAVA_HIT, 'LAVA SCRATCH'); }
                }
                if (el < SC_LOCK) sc.shots.forEach(s => { s.x = clampX(px + s.off + (sc.rain ? 0 : Math.max(-110, Math.min(110, api.olly.speed() * .3)))); });   // V11.99: a single scratch is aimed a little ahead of him if he is running (the ring shows exactly where)
                if (el >= (scratch.t.length ? (scratch.t[scratch.t.length - 1] - SC_FROM + 1) * SC_MS : 2200)) toIdle(now, phase2() ? 600 : 900);
            }
        },
        draw(c, now) {
            const x = api.getX(), floorY = api.floorY, el = now - start;
            drawLava(c, now, floorY);
            // warnings
            if (state === 'claw') {
                if (el < clawWind) api.ring(c, x, 175, 'pink', el / clawWind, false, now, clawWind);   // first swipe's warning
                else if (el > clawWind + CLAW_SWING && el < clawWind + CLAW_SWING + claw2Wind) api.ring(c, x, 175, 'pink', (el - clawWind - CLAW_SWING) / claw2Wind, false, now, claw2Wind);   // second swipe's warning
            }
            if (state === 'bite' && el < BITE_WIND) api.ring(c, x, 235, 'red', el / BITE_WIND, false, now, BITE_WIND);
            if (state === 'scratch') for (const s of sc.shots) if (!s.landed) api.ring(c, s.x, R, sc.rain ? 'purple' : 'yellow', Math.min(1, el / (s.fireAt + SC_FLY)), false, now, s.fireAt + SC_FLY);
            // body
            const hp_ = Math.max(0, Math.min(1, (now - hurtAt) / 300)), hurtOn = hurtAt && hp_ < 1 && state !== 'death';
            const jolt = hurtOn ? (x >= api.playerX() ? 1 : -1) * 14 * Math.pow(1 - hp_, 2) : 0;
            const shake = (state === 'claw' && el < clawWind) || (state === 'bite' && el < BITE_WIND) ? Math.sin(now / 26) * (1.5 + 4.5 * Math.min(1, el / (state === 'bite' ? BITE_WIND : clawWind))) : 0;
            const X = x + jolt + shake;
            let ok = true;
            if (state === 'death') ok = drawDeath(c, x, floorY, now - deathStart);
            else if (state === 'claw') {
                const w2 = el > clawWind + CLAW_SWING, base = w2 ? clawWind + CLAW_SWING + claw2Wind : clawWind;
                const inSwing = (el >= clawWind && el < clawWind + CLAW_SWING) || el >= base;
                if (!inSwing) ok = drawScratchFrame(c, 0, X, floorY);   // winding up: she crouches in her stand-by pose
                else { const t = (el - (el >= base ? base : clawWind)) / CLAW_SWING; const i = Math.min(4, Math.floor(t * 5)); ok = drawSet(c, clawF, i, CLAW_S, CLAW_BX[i], X, floorY); }
            } else if (state === 'bite') {
                if (el < BITE_WIND) ok = drawSet(c, biteF, 0, BITE_S, BITE_BX, X, floorY);
                else if (el < BITE_WIND + BITE_LUNGE) ok = drawSet(c, biteF, 1 + Math.min(4, Math.floor((el - BITE_WIND) / BITE_LUNGE * 5)), BITE_S, BITE_BX, X, floorY);
                else ok = drawSet(c, biteF, el < BITE_WIND + BITE_LUNGE + 250 ? 5 : el < BITE_WIND + BITE_LUNGE + 450 ? 6 : 7, BITE_S, BITE_BX, X, floorY);
            } else if (state === 'scratch') {
                const vf = SC_FROM + el / SC_MS;
                ok = drawScratchFrame(c, vf, X, floorY);
                for (const s of sc.shots) if (s.fired && !s.landed) drawSlash(c, s, el - s.fireAt, floorY);
            } else if (walking) { const i = Math.floor(walkT / .032) % 34; ok = drawSet(c, walkF, i, WALK_S, WALK_BX, X, floorY); }
            else ok = drawScratchFrame(c, 0, X, floorY + (state === 'idle' ? Math.sin(now / 380) * 3 : 0));   // standing: first frame of the new clip, gentle sway
            if (!ok && state !== 'death') { c.fillStyle = 'rgba(180,40,60,.35)'; c.beginPath(); c.ellipse(x, floorY - 150, 80, 150, 0, 0, Math.PI * 2); c.fill(); }
            drawStuck(c, now, floorY);
            c.save(); c.globalCompositeOperation = 'lighter';
            for (const e of embers) { const t = (now - e.born) / e.life; c.fillStyle = `rgba(255,${130 + 90 * (1 - t) | 0},50,${.9 * (1 - t)})`; c.beginPath(); c.arc(e.x, e.y, e.r * (1 - t * .5), 0, Math.PI * 2); c.fill(); }
            c.restore();
        },
        drawOver() {}
    };

    // ---- drawing helpers ----
    function drawSet(c, set, i, s, bx, x, floorY, alpha = 1) {   // one picture of her old art, standing on the floor with her body on x
        const img = set?.[i]; if (!img?.complete || !img.naturalWidth) return false;
        const w = img.naturalWidth * s, h = img.naturalHeight * s, f = face === 'left' ? 1 : -1;
        c.save(); c.globalAlpha = alpha; c.translate(Math.round(x - f * bx * s), Math.round(floorY)); c.scale(f, 1);
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(img, -w / 2, -h, w, h); c.restore();
        return true;
    }
    function drawScratchFrame(c, vf, x, floorY) {   // a picture of the new clip: vf = video frame number; the atlas keeps some frames out, so we show the latest one at or before vf
        if (!scratch.img?.complete || !scratch.img.naturalWidth || !scratch.frames) return false;
        let k = 0; for (let i = 0; i < scratch.t.length; i++) { if (scratch.t[i] <= vf) k = i; else break; }
        const r = scratch.frames[k], f = face === 'left' ? 1 : -1, s = SC_S, q = s / scratch.scale;
        c.save(); c.translate(Math.round(x - f * SC_BODY * s), Math.round(floorY)); c.scale(f, 1);
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(scratch.img, r[0], r[1], r[2], r[3], Math.round(r[4] * s), Math.round(r[5] * s), Math.round(r[2] * q), Math.round(r[3] * q));
        c.restore(); return true;
    }
    function drawDeath(c, x, floorY, t) {
        let acc = 0, i = DEATH_MS.length - 1;
        for (let k = 0; k < DEATH_MS.length; k++) { acc += DEATH_MS[k]; if (t < acc) { i = k; break; } }
        const fade = Math.max(0, Math.min(1, (DEATH_TOTAL + 900 - t) / 650));
        return drawSet(c, deathF, i, DEATH_S, 0, x, floorY - 8.6, fade);
    }
    // the red slash that flies from her claw to the marked spot (code-drawn; the clip's own streak is part of her swipe)
    function drawSlash(c, s, t, floorY) {
        const p = Math.min(1, t / SC_FLY), e = p * p * (3 - 2 * p);
        const x0 = s.fromX, y0 = floorY - 150, x1 = s.x, y1 = floorY - 6;
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (let k = 6; k >= 0; k--) {   // a fading trail of slashes behind the front
            const q = Math.max(0, e - k * .035), x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q - Math.sin(q * Math.PI) * 60, a = (1 - k / 7);
            const ang = Math.atan2(y1 - y0, x1 - x0) + .5;
            c.strokeStyle = `rgba(255,${40 + 30 * a | 0},40,${.55 * a})`; c.lineWidth = 22 * a + 4;
            c.beginPath(); c.arc(x, y, 50, ang - 1.1, ang + 1.1); c.stroke();
        }
        c.restore();
    }
    function drawLava(c, now, floorY) {
        for (const p of lava) {
            const age = now - p.born, grow = Math.min(1, age / 260), fade = age > LAVA_LIFE ? Math.max(0, 1 - (age - LAVA_LIFE) / 700) : 1;
            if (fade <= 0) continue;
            const rx = R * grow, ry = R * .3 * grow;
            c.save(); c.globalAlpha = fade; c.translate(p.cx, floorY - 3);
            c.fillStyle = 'rgba(30,6,6,.85)'; c.beginPath(); c.ellipse(0, 0, rx * 1.06, ry * 1.1, 0, 0, Math.PI * 2); c.fill();   // dark crust
            const g = c.createRadialGradient(0, 0, 4, 0, 0, rx); g.addColorStop(0, 'rgba(255,230,120,.95)'); g.addColorStop(.45, 'rgba(255,120,30,.85)'); g.addColorStop(1, 'rgba(160,20,10,.55)');
            c.save(); c.scale(1, .3); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx * .96, 0, Math.PI * 2); c.fill(); c.restore();
            c.globalCompositeOperation = 'lighter';   // bubbles
            for (let i = 0; i < 7; i++) { const a = (now / 700 + i * 1.7), bx = Math.cos(i * 2.4) * rx * .7, by = Math.sin(a) * ry * .4, r = 3 + 3 * Math.abs(Math.sin(a * 1.3)); c.fillStyle = 'rgba(255,200,80,.55)'; c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2); c.fill(); }
            c.restore();
        }
    }
    function drawStuck(c, now, floorY) {   // glowing goo strands round Olly's boots while he is stuck
        if (stuckUntil <= 0) return;
        const px = api.playerX(); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
            const a = (i - 2) * 16, h = 26 + 10 * Math.sin(now / 160 + i * 2);
            c.strokeStyle = `rgba(255,${110 + 40 * Math.sin(now / 120 + i) | 0},30,.8)`; c.lineWidth = 6;
            c.beginPath(); c.moveTo(px + a, floorY - 3); c.quadraticCurveTo(px + a * 1.4, floorY - 3 - h * .6, px + a * .6, floorY - 3 - h); c.stroke();
        }
        const left = Math.max(0, (stuckUntil - now) / STUCK_MAX);
        c.fillStyle = 'rgba(255,200,90,.9)'; c.fillRect(px - 28, floorY - 330 - 0, 56 * left, 5);   // tiny bar: how long until it lets go by itself
        c.restore();
    }
}
