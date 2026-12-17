/* Goodbye Goth V10.26 - Level 2's two new enemies, running on Level 1's fight screen.

   Devil's Fingers (map fight) and Sophia the Chaos Fairy Goth (boss) were first built as a
   separate preview fight (level2.js, V9.93). They now plug into level1.js's combat engine
   instead, so they get everything the Level 1 fights have: the 3-2-1 intro, Olly's real
   moves (punch combo, jump, dodge, heavy), the warning rings, the HUD bars, hurt reactions,
   knockout + Try Again. Attacks, timings and art are unchanged from the preview.

   level1.js creates one of these per fight with createFoe(type, api). `api` is the engine's
   side of the deal (positions, damage, rings, sounds); everything here is that enemy's own
   brain + drawing. Numbers marked PROVISIONAL are still for Scarlett to tune. */

// ---------------------------------------------------------------------------------------
// Art (loaded the first time each fight starts)
import { createDevilsFingers, preloadDevilsFingers } from '../bosses/devils-fingers.js?v=11420';
import { createFireGoth } from '../bosses/fire-goth.js?v=11420';   // V11.42: Level 3's Fire Goth
const CFG_CLIPS = ['cfg_idle', 'cfg_shot', 'cfg_heavy', 'cfg_electric', 'cfg_dust', 'cfg_intro'];   // cfg_intro = the hover-on-her-pink-mist clip (V10.96)
const atlases = {};
const requested = {};
function loadAtlasSet(dir, names) {
    if (requested[dir]) return;
    requested[dir] = true;
    fetch(`${dir}/atlas_data.json`).then(r => r.json()).then(data => {
        for (const name of names) {
            const d = data[name];
            if (!d) continue;
            const img = new Image();
            img.src = `${dir}/atlas/${name}.webp`;
            atlases[name] = { img, frames: d.frames, scale: d.scale };
        }
    }).catch(() => {});
}
export function preloadLevel2Foes() {
    preloadDevilsFingers();
    cfgArena.src || (cfgArena.src = 'assets/arenas/cfg-arena.webp');   // V11.02: loaded before the fight, so Level 1's arena never flashes up first
    cfgIdleStill.src || (cfgIdleStill.src = 'assets/characters/chaosfairy/chaosfairy-idle.webp');
    loadAtlasSet('assets/characters/chaosfairy', CFG_CLIPS);
}
const cfgArena = new Image();
// Same drawing maths as level1.js's atlas packs: rows are [atlasX, atlasY, w, h, offX, offY].
// nativeFace = the way the art faces ('left' for Devil's Fingers, 'right' for Sophia).
// clipMinX (source px, in the art's own facing) hides anything left of that line - used to crop the
// bow and quiver Sophia drops a little way off in her glowing-arrow clip.
function drawAtlas(c, name, index, x, floorY, face, nativeFace, rs, alpha = 1, filter = '', clipMinX = null) {
    const pack = atlases[name];
    if (!pack?.img?.complete || !pack.img.naturalWidth || !pack.frames?.length) return false;
    const n = pack.frames.length, f = pack.frames[Math.max(0, Math.min(n - 1, Math.floor(index)))];
    const k = rs / pack.scale;
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (filter) c.filter = filter;
    c.translate(Math.round(x), Math.round(floorY));
    c.scale(face === nativeFace ? 1 : -1, 1);
    if (clipMinX != null) { c.beginPath(); c.rect(clipMinX * rs, -4000, 8000, 8000); c.clip(); }
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(pack.img, f[0], f[1], f[2], f[3], Math.round(f[4] * rs), Math.round(f[5] * rs), Math.round(f[2] * k), Math.round(f[3] * k));
    c.restore();
    return true;
}

export function createFoe(type, api) {
    preloadLevel2Foes();
    return type === 'cfg' ? createChaosFairy(api) : type === 'firegoth' ? createFireGoth(api) : createDevilsFingers(api);
}

// Devil's Fingers lives in js/bosses/devils-fingers.js (V10.71).

// ---------------------------------------------------------------------------------------
// SOPHIA, THE CHAOS FAIRY GOTH
// V10.85 rebuild after Scarlett's playtest. What changed and why:
// - Arrows fly HIGH (crouch under) or LOW (jump over); a dodge-roll still works for both. A small
//   glowing arrow hovers in the lane it's coming in before she shoots. No more guide lines.
// - Arrows are drawn to match her art: dark wooden shaft, dark fletching, glowing amber head.
//   The lightning arrow keeps its blue streak.
// - The vanish is telegraphed: purple ring + twirl, then a glowing circle shows where she'll come
//   back, then she twirls back out there. No more pink smoke left on the other side.
// - The Glitter Storm is its own attack: a yellow ring marks the spot, then a whirlwind of glitter
//   forms there and creeps after Olly.
// - She stands her ground (no more sliding about on the spot) and visibly reacts when hit:
//   white flash, knocked back, a jolt and a puff of glitter. Pink-ring arrows can be interrupted.
// - Sounds: her own files are used as soon as they're in assets/audio/sfx/ (names in SOPHIA_SFX);
//   until then she stays quiet instead of borrowing Zombie Goth's groans.
const cfgIdleStill = new Image();
const lightningImg = new Image(); lightningImg.src = 'assets/items/sophia-arrow-lightning.webp';   // V11.05: Scarlett's lightning arrow
const arrowImg = new Image(); arrowImg.src = 'assets/items/sophia-arrow.webp';   // V11.02: the arrow from Scarlett's archery-set art
const SOPHIA_SFX = ['sophia-bow-draw', 'sophia-arrow-release', 'sophia-arrow-heavy', 'sophia-lightning-charge', 'sophia-lightning-release',
    'sophia-vanish', 'sophia-appear', 'sophia-storm', 'sophia-hurt-1', 'sophia-hurt-2', 'sophia-hurt-3', 'sophia-hurt-heavy', 'sophia-giggle-1', 'sophia-giggle-2', 'sophia-death'];
const sophiaSfxHave = {};
let sophiaSfxChecked = false;
function checkSophiaSfx() {   // which of her sound files exist yet (checked once; missing ones are simply skipped)
    if (sophiaSfxChecked) return;
    sophiaSfxChecked = true;
    for (const n of SOPHIA_SFX) fetch(`assets/audio/sfx/${n}.mp3`, { method: 'HEAD' }).then(r => { sophiaSfxHave[n] = r.ok; }).catch(() => {});
}
// V10.91: Scarlett's recorded lines (assets/audio/sfx/). V10.92: in-fight reactions only, no speech bubbles
// (same as Patricia's fight lines). text is just a note of what she says.
const SOPHIA_LINES = {
    intro: { file: 'sophia-this-is-going-to-be-fun', text: 'This is going to be fun.' },   // V10.97: her ONLY speech-bubble line, said once before the 3-2-1 (never picked at random during the fight)
    behind: { file: 'sophia-behind-you', text: 'Behind you!' },
    behindAgain: { file: 'sophia-oops-behind-you-again-haha', text: 'Oops, behind you again, haha!' },   // V11.10: for the second and later times she lands behind Olly
    ouch: { file: 'sophia-ouch-that-hurt', text: 'Ouch, that hurt!' },
    unfair: { file: 'sophia-hey-thats-no-fair', text: "Hey! That's no fair!" },
    pay: { file: 'sophia-youll-pay-for-that', text: "You'll pay for that!" },
    badBoy: { file: 'sophia-oh-youre-a-bad-boy', text: "Oh, you're a bad boy!" },
    whatever: { file: 'sophia-ugh-whatever', text: 'Ugh, whatever.' }
};
function createChaosFairy(api) {
    cfgArena.src || (cfgArena.src = 'assets/arenas/cfg-arena.webp');
    cfgIdleStill.src || (cfgIdleStill.src = 'assets/characters/chaosfairy/chaosfairy-idle.webp');
    checkSophiaSfx();
    api.preload?.(Object.values(SOPHIA_LINES).map(l => l.file));
    const MS = 1000 / 12;
    const RS = .6;                        // her size next to Olly (PROVISIONAL)
    const BOW_AT = { shot: [140, 255], heavy: [70, 330], electric: [125, 270] };   // where each clip actually holds the arrow: [px in front of her, px above the floor]
    const LANE_Y = { high: 262, low: 42 };   // high = over a crouching Olly's head, low = under a jumping Olly's feet
    const ATTACKS = {                     // PROVISIONAL numbers for Scarlett to tune
        shot: { dmg: 12, fireAt: 1700, end: 2500, speed: 760, label: 'ARROW', ring: null },
        heavy: { dmg: 22, fireAt: 1900, end: 2500, speed: 600, label: 'GLOWING ARROW', ring: 'red' },
        electric: { dmg: 18, fireAt: 3300, end: 3800, speed: 1250, label: 'LIGHTNING ARROW', ring: 'red' }
    };
    const WARN_MS = 1500;                 // how long the lane marker + ring show before an arrow flies
    const VANISH_MS = 1600, GONE_MS = 1400, APPEAR_MS = 1200, BLINK_COOLDOWN = 5500;
    const STORM_WARN = 1900, STORM_CAST_END = 2700, STORM_LIFE = 3200, STORM_R = 115, STORM_TICK = 500, STORM_DMG = 5, STORM_CHASE = 70;
    let state = 'idle', start = 0, nextAt = 0, fired = false, last = null, lane = 'high', laneRun = 0;
    let blinkReadyAt = 0, blinkTo = 0, stormReadyAt = 0, interrupted = false;
    let arrows = [], storm = null, stormMark = 0, sparks = [], deathStart = 0, introLine = null;
    let boltFlash = 0;
    let flinchUntil = 0, flinchHeavy = false, flinchDir = 1, flashUntil = 0, hitStars = [];
    let prevFrame = null, prevAt = -1e9;          // short cross-fade when she changes clip, so clips don't pop
    const seen = {};                              // ring tutorials, once each
    const INTRO_PRE = 500, INTRO_VOICE = 3530, INTRO_POST = 500, INTRO_MS = INTRO_PRE + INTRO_VOICE + INTRO_POST, INTRO_LINE = "This is going to be fun.";
    let introAt = -1e9, half = false, introSaid = true, behindCount = 0;
    let speech = null, lastLineAt = -1e9, saidPay = false, dodgeLine = 0, stormHurt = false;
    // V10.91: say one of her lines. Lines don't pile up: at most one every
    // 4 s unless `force`, and a new one cuts off the last.
    function say(key, now, force = false) {
        const l = SOPHIA_LINES[key];
        if (!l || (!force && now - lastLineAt < 4000)) return;
        lastLineAt = now;
        api.voice?.(l.file, 1);
    }
    function sfx(name, v = .8, r = 1, fallback = null) {
        if (sophiaSfxHave[name]) api.sfx(name, v, r);
        else if (fallback) api.sfx(fallback[0], fallback[1], fallback[2]);
    }
    function tut(kind) { if (!seen[kind]) { seen[kind] = true; api.queueRingTutorial(kind); } }
    function set(s, now) { if (now > 0) { prevFrame = frame(now); prevAt = now; } state = s; start = now; fired = false; interrupted = false; }
    function glitter(x, y, n, now, spread = 60, col = null) {   // sparkle sizes below are in fight-canvas pixels (1440 wide)
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 200;
            sparks.push({ x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread * 1.6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .7 - 40,
                born: now, life: 500 + Math.random() * 600, col: col || (Math.random() < .5 ? '255,214,240' : Math.random() < .5 ? '255,236,170' : '255,255,255') });
        }
    }
    function pickLane() {
        let l = Math.random() < .5 ? 'high' : 'low';
        if (l === lane && laneRun >= 2) l = l === 'high' ? 'low' : 'high';   // never three the same in a row
        laneRun = l === lane ? laneRun + 1 : 1; lane = l;
        return l;
    }
    function begin(id, now) {
        set(id, now); last = id;
        api.witness?.('sophia', id === 'vanish' ? 'twirl' : id);   // Tom's Journal notes each attack the first time
        const x = api.getX(), px = api.playerX();
        if (ATTACKS[id]) {
            pickLane();
            const how = lane === 'high' ? 'aimed HIGH - crouch!' : 'aimed LOW - jump!';
            if (id === 'shot') { api.status(`She draws her bow... ${how}`); sfx('sophia-bow-draw', .7); }
            else if (id === 'heavy') { api.status(`Her arrow is glowing... ${how}`); sfx('sophia-bow-draw', .8, .9); }
            else { api.status(`The air crackles... lightning arrow, ${how}`); sfx('sophia-lightning-charge', .8); }
        } else if (id === 'vanish') {
            tut('purple');
            api.status("She's twirling - she's about to vanish!");
            sfx('sophia-vanish', .8);
            // where she'll come back: the other side of Olly if there's room, otherwise just away from him
            const side = x < px ? 1 : -1;
            const cand = [side, -side].map(sd => px + sd * (340 + Math.random() * 140)).map(v => Math.max(170, Math.min(api.W - 170, v)));
            blinkTo = cand.find(v => Math.abs(v - px) >= 260) ?? cand[0];
        } else if (id === 'storm') {
            tut('yellow');
            stormMark = px;
            api.status('Glitter storm incoming - get out from under it!');
            sfx('sophia-giggle-1', .8);
        }
    }
    function pick(now) {
        const x = api.getX(), d = Math.abs(api.playerX() - x);
        if (now >= blinkReadyAt && (d < 220 || Math.random() < .18)) return 'vanish';
        if (now >= stormReadyAt && !storm && Math.random() < .3) return 'storm';
        const pool = ['shot', 'shot', 'heavy', 'electric'].filter(a => a !== last);
        return pool[Math.floor(Math.random() * pool.length)];
    }
    function frame(now) {
        const e = now - start;
        if (state === 'shot') return ['cfg_shot', Math.min(29, e / MS)];
        if (state === 'heavy') return ['cfg_heavy', Math.min(15, e / MS)];
        if (state === 'electric') return ['cfg_electric', Math.min(30, e / MS)];
        if (state === 'storm') return ['cfg_dust', Math.min(30, e / (STORM_CAST_END / 31))];   // her fairy-dust twirl plays all the way through while she calls the storm
        if (state === 'vanish') return ['cfg_dust', Math.min(20, e / (VANISH_MS / 21))];
        if (state === 'appear') return ['cfg_dust', Math.max(0, 20 - e / (APPEAR_MS / 21))];   // the twirl played backwards
        if (state === 'death') return ['cfg_dust', Math.min(30, (now - deathStart) / 55)];
        if (now - introAt < INTRO_MS && atlases.cfg_intro?.img?.complete && atlases.cfg_intro.img.naturalWidth)   // V10.96: her intro line plays over the hover clip (4 s clip stretched/squeezed to the line's length)
            return ['cfg_intro', Math.min(atlases.cfg_intro.frames.length - 1, (now - introAt) / INTRO_MS * atlases.cfg_intro.frames.length)];
        const pp = (now / MS) % 60;   // forward then back, so the flutter never jumps back to frame 0
        return ['cfg_idle', pp < 30 ? pp : 60 - pp];
    }
    function alphaNow(now) {
        const e = now - start;
        if (state === 'vanish') return e < VANISH_MS - 300 ? 1 : Math.max(0, (VANISH_MS - e) / 300);
        if (state === 'gone') return 0;
        if (state === 'appear') return Math.min(1, e / (APPEAR_MS * .6));
        if (state === 'death') return 1 - Math.min(1, (now - deathStart) / 1700);
        return 1;
    }
    function fireArrow(a, now) {
        const x = api.getX(), dir = api.playerX() < x ? -1 : 1;
        const [bx, by] = BOW_AT[state] || BOW_AT.shot, span = Math.max(300, Math.abs(api.playerX() - x) * .8);   // reaches its lane after 80% of the way to Olly
        arrows.push({ x: x + dir * bx, x0: x + dir * bx, y0: by, span, lane, vx: dir * a.speed, dmg: a.dmg, id: state, label: a.label, born: now, done: false });
        if (state === 'electric') sfx('sophia-lightning-release', .9, 1, ['chain-impact', .5, 1.6]);
        else sfx(state === 'heavy' ? 'sophia-arrow-heavy' : 'sophia-arrow-release', .85);
    }
    function arrowY(ar) {   // starts exactly where she's holding it, then glides in a smooth curve down/up to its lane
        const k = Math.min(1, Math.abs(ar.x - ar.x0) / ar.span), e = k * k * (3 - 2 * k);
        return ar.y0 + (LANE_Y[ar.lane] - ar.y0) * e;
    }
    // -- drawing helpers ------------------------------------------------------------------
    function drawArrowShape(c, x, y, dir, kind, now, alpha = 1, scale = 1, tilt = 0) {
        c.save(); c.globalAlpha = alpha; c.translate(x, y); c.scale(dir * scale, scale); c.rotate(tilt); c.lineCap = 'round';
        if (kind === 'electric' && lightningImg.complete && lightningImg.naturalWidth) {   // her art; it rocks and flips every few frames so the lightning seems to crackle along it
            const w = 330, h = w * lightningImg.naturalHeight / lightningImg.naturalWidth;
            c.rotate(Math.sin(now / 55) * .09); c.scale(1, Math.floor(now / 70) % 2 ? -1 : 1);
            c.shadowColor = '#8fd8ff'; c.shadowBlur = 24;
            c.drawImage(lightningImg, 18 - w, -h / 2, w, h);
            c.restore(); return;
        }
        if (kind === 'electric') {   // the blue lightning arrow Scarlett liked: a crackling streak with a bright head
            c.shadowColor = '#8fd8ff'; c.shadowBlur = 22; c.strokeStyle = 'rgba(190,235,255,.95)'; c.lineWidth = 4;
            c.beginPath(); c.moveTo(-170, Math.sin(now / 20) * 6);
            for (let i = 1; i <= 6; i++) c.lineTo(-170 + i * 28, (i === 6 ? 0 : (Math.random() - .5) * 14));
            c.stroke();
            c.fillStyle = '#eaf8ff'; c.beginPath(); c.moveTo(10, 0); c.lineTo(-14, -9); c.lineTo(-8, 0); c.lineTo(-14, 9); c.closePath(); c.fill();
            c.restore(); return;
        }
        if (arrowImg.complete && arrowImg.naturalWidth) {   // her own arrow art; the heavy one is the same arrow, bigger and glowing amber (until its own art exists)
            const big0 = kind === 'heavy', w = big0 ? 190 : 150, h = w * arrowImg.naturalHeight / arrowImg.naturalWidth;
            if (big0) { c.shadowColor = '#ffb347'; c.shadowBlur = 30; }
            c.drawImage(arrowImg, 16 - w, -h / 2, w, h);
            c.restore(); return;
        }
        const big = kind === 'heavy', L = big ? 118 : 92;
        c.strokeStyle = '#3b2416'; c.lineWidth = big ? 5 : 3.5;                     // dark wooden shaft
        c.beginPath(); c.moveTo(-L, 0); c.lineTo(-6, 0); c.stroke();
        c.strokeStyle = 'rgba(150,100,60,.8)'; c.lineWidth = 1;                     // a little highlight along it
        c.beginPath(); c.moveTo(-L + 4, -1.4); c.lineTo(-10, -1.4); c.stroke();
        c.fillStyle = '#2a1a22';                                                    // dark feather fletching
        for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(-L + 26, 0); c.lineTo(-L + 2, sg * 10); c.lineTo(-L - 4, sg * 9); c.lineTo(-L + 12, 0); c.closePath(); c.fill(); }
        c.shadowColor = big ? '#ffb347' : '#ff9a3c'; c.shadowBlur = big ? 30 : 16;  // glowing amber head, like the one in her art
        c.fillStyle = big ? '#ffe3a0' : '#ffc46b';
        c.beginPath(); c.moveTo(16, 0); c.lineTo(-6, -8); c.lineTo(-2, 0); c.lineTo(-6, 8); c.closePath(); c.fill();
        if (big) { c.fillStyle = 'rgba(255,170,80,.35)'; c.beginPath(); c.arc(4, 0, 22 + Math.sin(now / 70) * 4, 0, Math.PI * 2); c.fill(); }
        c.restore();
    }
    function star(c, x, y, r, col, alpha) {
        c.save(); c.globalAlpha = alpha; c.fillStyle = `rgb(${col})`; c.beginPath();
        for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .35 : r, a = i * Math.PI / 4; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        c.closePath(); c.fill(); c.restore();
    }
    function drawStorm(c, sx, floorY, now, strength) {   // a whirlwind of glitter, wider at the top
        c.save();
        c.globalAlpha = .55 * strength; c.strokeStyle = 'rgba(255,220,150,.9)'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(sx, floorY, STORM_R, 18, 0, 0, Math.PI * 2); c.stroke();
        // translucent swirling bands, so it reads as a solid whirlwind and not loose dots
        for (let b = 0; b < 7; b++) {
            const hb = b / 6, rad = (40 + hb * (STORM_R + 30)) * strength, yb = floorY - 20 - hb * 320;
            const a0 = now / (160 + b * 25) + b * 1.7;
            c.globalAlpha = (.35 + .25 * (1 - hb)) * strength;
            c.strokeStyle = b % 2 ? 'rgba(255,205,235,1)' : 'rgba(255,232,170,1)'; c.lineWidth = 6 - hb * 3;
            c.beginPath(); c.ellipse(sx, yb, rad, rad * .22, 0, a0, a0 + Math.PI * 1.25); c.stroke();
        }
        for (let i = 0; i < 110; i++) {
            const h = (i * 37 % 100) / 100, rise = (h + now / 2000) % 1;
            const rad = (30 + rise * (STORM_R + 30)) * strength, ang = now / (150 + (i % 5) * 30) + i * 2.4;
            const px = sx + Math.cos(ang) * rad, py = floorY - 10 - rise * 330 + Math.sin(ang) * rad * .2;
            const front = Math.sin(ang) > 0;
            star(c, px, py, (front ? 10 : 6) * (.6 + .4 * strength), i % 3 === 0 ? '255,236,170' : i % 3 === 1 ? '255,200,236' : '255,255,255', (front ? 1 : .55) * strength * (1 - rise * .4));
        }
        c.restore();
    }
    function drawBubble(c, x, y, text) {
        c.save(); c.font = '600 20px "Cormorant Garamond", Georgia, serif';
        const w = c.measureText(text).width + 34, h = 42;
        c.fillStyle = 'rgba(24,14,28,.88)'; c.strokeStyle = 'rgba(239,183,201,.7)'; c.lineWidth = 1.5;
        c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - h, w, h, 12) : c.rect(x - w / 2, y - h, w, h); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 4, y + 12); c.lineTo(x + 10, y); c.fill();
        c.fillStyle = '#fbeef6'; c.textAlign = 'center'; c.fillText(text, x, y - h / 2 + 7);
        c.restore();
    }

    return {
        name: 'SOPHIA • THE CHAOS FAIRY GOTH',
        hitRange: 360,   // V10.85: was 250 - she's drawn big (wings, bow), so punches that visibly reached her body were counted as "too far"
        bodyGap: 150,
        background: cfgArena,
        hurtRate: 1,
        hurtSfx(heavy) {   // her own hurt sounds once they exist; otherwise just the punch (no borrowed groans)
            if (heavy) sfx('sophia-hurt-heavy', .9);
            else { const n = 'sophia-hurt-' + (1 + Math.floor(Math.random() * 3)); sfx(n, .75); }
        },
        hidesOlly: () => false,
        untargetable: now => state === 'death' || state === 'gone' || (state === 'vanish' && now - start > VANISH_MS - 300) || (state === 'appear' && now - start < APPEAR_MS * .4),
        consumePunch: () => false,
        onDodge() {},
        onHit(now, heavy) {
            const x = api.getX(), away = x >= api.playerX() ? 1 : -1;
            flashUntil = now + 160; flinchUntil = now + (heavy ? 450 : 300); flinchHeavy = !!heavy; flinchDir = away;
            api.setX(Math.max(140, Math.min(api.W - 140, x + away * (heavy ? 60 : 24))));
            glitter(x - away * 30, api.floorY - 190, heavy ? 22 : 12, now, 40);
            hitStars.push({ x: x - away * 40, y: api.floorY - 200, born: now, big: !!heavy });
            // pink-ring arrows (the plain shot) can be knocked out of her hands before she lets go
            if (state === 'shot' && !fired) { interrupted = true; set('idle', now); nextAt = now + 900; api.status('You knocked her off her aim!'); say('unfair', now, true); }
            else if (heavy && (state === 'idle')) nextAt = Math.max(nextAt, now + 600);
            // hpFrac is read before this hit's damage is fully shown, so check a touch under half
            if (!saidPay && (api.hpFrac?.() ?? 1) <= .52) { saidPay = true; say('pay', now, true); }
            else if (heavy) say(Math.random() < .5 ? 'pay' : 'ouch', now);
            else if (Math.random() < .6) say('ouch', now);
        },
        start(now) {
            set('idle', 0); start = now; nextAt = now + 1800; blinkReadyAt = now + 5000; stormReadyAt = now + 7000;
            arrows = []; storm = null; sparks = []; hitStars = []; prevFrame = null;
            api.setX(api.W - 320);
            introAt = -1e9; half = false;
        },
        beginIntro(now) {   // V10.95: called on the fight's first drawn frame - the speech bubble and her pre-fight line
            introAt = now; introSaid = false; behindCount = 0;
        },
        ready(now) { set('idle', now); nextAt = now + 1200; blinkReadyAt = now + 5000; stormReadyAt = now + 7000; introAt = -1e9; },   // the 3-2-1 has ended: FIGHT!
        // V10.95: like Patricia - she says her piece (the only speech bubble), THEN the 3-2-1
        preIntroMs: INTRO_MS,
        resumeHalf(now) { introAt = -1e9; half = true; saidPay = true; },   // Try Again after half health: no speech, she's already angry
        onHalf(now) {   // half health (her half-health animation goes here once it exists)
            half = true; saidPay = true;
            glitter(api.getX(), api.floorY - 200, 34, now, 90);
            api.shake?.(.6);
            say('pay', now, true);
            api.status("She's furious now - faster attacks, shorter breathers!");
        },
        die(now) {
            set('death', now); deathStart = now; arrows = []; storm = null;
            glitter(api.getX(), api.floorY - 180, 40, now, 90);
            api.status('Sophia tumbles out of the air in a puff of glitter!');
            sfx('sophia-death', .9);
            return 2000;
        },
        update(dt, now) {
            const x = api.getX(), px = api.playerX(), elapsed = now - start;
            sparks = sparks.filter(p => now - p.born < p.life);
            for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy = p.vy * .96 + 30 * dt; }
            hitStars = hitStars.filter(h => now - h.born < 260);
            if (state === 'death') return;
            // arrows: high ones miss a crouching Olly, low ones miss a jumping Olly, a dodge-roll beats both
            for (const ar of arrows) {
                ar.x += ar.vx * dt;
                if (!ar.done && Math.abs(ar.x - px) < 40) {
                    ar.done = true;
                    const dodged = (ar.lane === 'high' && api.isCrouching?.()) || (ar.lane === 'low' && api.isAirborne?.()) || api.isDodging?.(now);
                    if (ar.lane === 'high' && api.isCrouching?.()) api.status(`↪ Ducked the ${ar.label.toLowerCase()}!`);
                    else ar.hit = api.hurt(ar.dmg, 1e5, ar.label, { ignoreAir: ar.lane === 'high', push: ar.id === 'heavy' ? 50 : 30 });
                    if (dodged && Math.random() < .4) say((dodgeLine++ % 2) ? 'whatever' : 'badBoy', now);
                }
            }
            arrows = arrows.filter(ar => !ar.hit && ar.x > -200 && ar.x < api.W + 200);
            if (storm) {   // the whirlwind creeps after Olly, stinging while he's inside it
                if (now >= storm.until) { if (!stormHurt) say('whatever', now); storm = null; }
                else {
                    storm.x += Math.sign(px - storm.x) * Math.min(Math.abs(px - storm.x), STORM_CHASE * dt);
                    if (now >= storm.nextTick && now - storm.born > 300 && Math.abs(px - storm.x) < STORM_R * .85) {
                        storm.nextTick = now + STORM_TICK;
                        if (api.hurt(STORM_DMG, 1e5, 'GLITTER STORM', { ignoreAir: true, push: 0 })) stormHurt = true;
                    }
                }
            }
            if (state === 'idle') {
                if (now >= nextAt && now >= flinchUntil) begin(pick(now), now);
                return;
            }
            if (state === 'vanish') {
                if (elapsed >= VANISH_MS - 300 && !fired) { fired = true; glitter(x, api.floorY - 170, 26, now, 70); }
                if (elapsed >= VANISH_MS) { set('gone', now); }
                return;
            }
            if (state === 'gone') {
                if (elapsed >= GONE_MS) {
                    const crossed = Math.sign(x - px) !== Math.sign(blinkTo - px);   // she came back on Olly's other side
                    api.setX(blinkTo); set('appear', now); glitter(blinkTo, api.floorY - 170, 24, now, 70); sfx('sophia-appear', .8);
                    if (crossed) say(behindCount++ === 0 ? 'behind' : (behindCount % 2 ? 'behind' : 'behindAgain'), now, true);
                }
                return;
            }
            if (state === 'appear') {
                if (elapsed >= APPEAR_MS) { set('idle', now); nextAt = now + 1300; blinkReadyAt = now + (half ? BLINK_COOLDOWN - 1200 : BLINK_COOLDOWN); api.status('Dizzy from the twirl - hit her now!'); }
                return;
            }
            if (state === 'storm') {
                if (!fired && elapsed >= STORM_WARN) {
                    fired = true;
                    storm = { x: stormMark, born: now, until: now + STORM_LIFE, nextTick: now + 300 }; stormHurt = false;
                    api.witness?.('sophia', 'storm');
                    sfx('sophia-storm', .85);
                }
                if (elapsed >= STORM_CAST_END) { set('idle', now); nextAt = now + 1200; stormReadyAt = now + 9000; }
                return;
            }
            const a = ATTACKS[state];
            if (a) {
                if (!fired && elapsed >= a.fireAt) { fired = true; fireArrow(a, now); if (state === 'electric') boltFlash = now + 140; }
                if (elapsed >= a.end) { set('idle', now); nextAt = now + (half ? 950 : 1300); }
            }
        },
        draw(c, now) {
            const x = api.getX(), px = api.playerX(), floorY = api.floorY, elapsed = now - start;
            if (!introSaid && now - introAt >= INTRO_PRE) { introSaid = true; say('intro', now, true); }   // half a second of quiet, then her line
            const faceRight = px > x, dir = faceRight ? 1 : -1;
            if (storm) drawStorm(c, storm.x, floorY, now, Math.min(1, (now - storm.born) / 350, Math.max(0, storm.until - now) / 500));
            const atk = ATTACKS[state];
            if (atk && !fired) {
                const p = (elapsed - (atk.fireAt - WARN_MS)) / WARN_MS;
                if (p >= 0 && p <= 1) {
                    const kind = atk.ring || (lane === 'high' ? 'duck' : 'pink');
                    if (p < .05) tut(kind);
                    api.ring(c, x, 200, kind, p, false, now, WARN_MS);
                    // the lane marker: a ghost of the arrow hovering at the height it's coming in
                    const pulse = .65 + .35 * Math.sin(now / 90);
                    const mx = x + dir * 190, my = floorY - LANE_Y[lane], ma = Math.min(1, p * 2);
                    const g = c.createRadialGradient(mx, my, 0, mx, my, 70);   // soft halo so the marker reads at a glance
                    g.addColorStop(0, state === 'electric' ? `rgba(150,220,255,${.45 * ma})` : `rgba(255,190,110,${.45 * ma})`); g.addColorStop(1, 'rgba(255,190,110,0)');
                    c.fillStyle = g; c.beginPath(); c.arc(mx, my, 70, 0, Math.PI * 2); c.fill();
                    drawArrowShape(c, mx, my, dir, state, now, ma * pulse, 1.4);
                }
            }
            if (state === 'storm' && !fired) {
                const p = Math.min(1, elapsed / STORM_WARN);
                api.ring(c, stormMark, STORM_R, 'yellow', p, false, now, STORM_WARN);
                for (let i = 0; i < 10; i++) {   // glitter already gathering over the marked spot
                    const ang = now / 300 + i * .63, r = STORM_R * .7 * (1 - p * .4);
                    star(c, stormMark + Math.cos(ang) * r, floorY - 20 - i * 22 * p, 6 + 4 * p, '255,236,170', .4 + .6 * p);
                }
            }
            if (state === 'gone' || (state === 'vanish' && elapsed > VANISH_MS - 300)) {   // where she'll reappear
                const p = state === 'gone' ? Math.min(1, elapsed / GONE_MS) : 0;
                api.ring(c, blinkTo, 150, 'purple', state === 'gone' ? p : 0, false, now, GONE_MS);   // V11.03: the purple special-ability ring marks WHERE she'll come back (behind Olly if that's where it is)
                for (let i = 0; i < 8; i++) { const ty = ((now / 6 + i * 40) % 260); star(c, blinkTo + Math.sin(i * 2.1 + now / 300) * 50, floorY - ty, 3.5, '255,200,236', (1 - ty / 260) * (.4 + .6 * p)); }
            }
            if (state === 'vanish' && elapsed < VANISH_MS - 300) api.ring(c, x, 190, 'purple', elapsed / (VANISH_MS - 300), false, now, VANISH_MS - 300);
            // her body (with a quick cross-fade into each new clip, a flinch when hit, no fake hovering)
            const [clip, idx] = frame(now);
            let ox = 0, tilt = 0;
            if (now < flinchUntil) { const k = (flinchUntil - now) / (flinchHeavy ? 450 : 300); ox = flinchDir * (flinchHeavy ? 14 : 8) * k; tilt = flinchDir * (flinchHeavy ? .09 : .05) * k; }
            if (state === 'electric' && elapsed > 1500 && !fired) ox += (Math.random() - .5) * 9;
            const alpha = alphaNow(now);
            const filter = now < flashUntil ? 'brightness(2.1) saturate(.6)' : now < flinchUntil ? 'brightness(1.15) sepia(.35) saturate(1.8) hue-rotate(-25deg)' : '';
            c.save();
            if (tilt) { c.translate(x, floorY - 20); c.rotate(tilt); c.translate(-x, -(floorY - 20)); }
            const xf = Math.min(1, (now - prevAt) / 140);
            if (prevFrame && xf < 1 && prevFrame[0] !== clip) drawAtlas(c, prevFrame[0], prevFrame[1], x + ox, floorY - 20, faceRight ? 'right' : 'left', 'right', RS, alpha * (1 - xf), filter, prevFrame[0] === 'cfg_heavy' ? -380 : null);
            const ok = alpha > 0 && drawAtlas(c, clip, idx, x + ox, floorY - 20, faceRight ? 'right' : 'left', 'right', RS, alpha * (prevFrame && prevFrame[0] !== clip ? xf : 1), filter, clip === 'cfg_heavy' ? -380 : null);
            if (!ok && alpha > 0 && state !== 'death' && cfgIdleStill.complete && cfgIdleStill.naturalWidth) {   // atlas still loading: her still picture, never a blob
                const h = 380, w = h * cfgIdleStill.naturalWidth / cfgIdleStill.naturalHeight;
                c.save(); c.globalAlpha = alpha; if (!faceRight) { c.translate(x * 2, 0); c.scale(-1, 1); }
                c.drawImage(cfgIdleStill, x - w / 2, floorY - 20 - h, w, h); c.restore();
            }
            c.restore();
            const [hbx, hby] = BOW_AT[state] || BOW_AT.shot, hx = x + dir * hbx, hy = floorY - hby;
            if (state === 'electric' && elapsed > 1200 && !fired) {
                c.save(); c.strokeStyle = 'rgba(190,235,255,.9)'; c.lineWidth = 2.5; c.lineCap = 'round';
                for (let i = 0; i < 4; i++) {
                    let lx = hx, ly = hy; c.beginPath(); c.moveTo(lx, ly);
                    for (let k = 0; k < 4; k++) { lx += (Math.random() - .5) * 60; ly += (Math.random() - .5) * 60; c.lineTo(lx, ly); }
                    c.stroke();
                }
                c.restore();
            }
            for (const p of sparks) { const t = (now - p.born) / p.life; star(c, p.x, p.y, 4 + 7 * (1 - t), p.col, 1 - t); }
            for (const h of hitStars) {   // a quick white burst where the punch landed
                const t = (now - h.born) / 260, r = (h.big ? 46 : 30) * (.4 + t);
                c.save(); c.globalAlpha = 1 - t; c.strokeStyle = '#fff'; c.lineWidth = h.big ? 5 : 3;
                c.beginPath(); c.arc(h.x, h.y, r, 0, Math.PI * 2); c.stroke(); c.restore();
                star(c, h.x, h.y, (h.big ? 26 : 16) * (1 - t * .5), '255,255,255', 1 - t);
            }
            if (now - introAt >= INTRO_PRE && now - introAt < INTRO_PRE + INTRO_VOICE) drawBubble(c, x, floorY - 420, INTRO_LINE);   // the only speech bubble in her fight
            for (const ar of arrows) {   // tilted to follow the curve it's flying
                const ay = arrowY(ar), ay2 = arrowY({ ...ar, x: ar.x + ar.vx * .02 });
                drawArrowShape(c, ar.x, floorY - ay, Math.sign(ar.vx), ar.id, now, 1, 1.5, Math.atan2(-(ay2 - ay), Math.abs(ar.vx * .02)));
            }
        },
        drawOver(c, now) {   // lightning wind-up: the arena dims and flickers; the bolt flashes white
            let dim = 0;
            if (state === 'electric') {
                const e = now - start;
                dim = Math.min(1, e / 2400) * .45;
                if (e > 1500 && Math.sin(now / 37) > .6) dim *= .4;
            }
            if (dim > 0) { c.fillStyle = `rgba(5,10,30,${dim})`; c.fillRect(0, 0, api.W, api.H); }
            if (now < boltFlash) { c.fillStyle = `rgba(210,240,255,${.5 * (boltFlash - now) / 140})`; c.fillRect(0, 0, api.W, api.H); }
        }
    };
}
