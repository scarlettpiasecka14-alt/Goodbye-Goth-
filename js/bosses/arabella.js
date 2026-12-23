// Goodbye Goth V11.84 - Arabella, The Satanist Goth (Level 3's boss): her art, attacks, AI and drawing.
// She runs on Level 1's fight screen exactly like Fire Goth and Sophia: level1.js hands her `api` (positions, damage, rings, sounds) and she does the rest.
// Art (all Scarlett's): five clips, packed into transparent sheets by tools/build_arabella_assets.py (omen, whip, hurt) and tools/build_arabella_extra.py (walk, intro).
//   intro = she sits on the floor, stands up and raises her whip   (plays during the 3-2-1)
//   hurt  = her standing pose (frame 0 is her idle) + a small flinch  (plays when Olly hits her)
//   walk  = side-view walk                                          (she closes in on Olly)
//   whip  = whip raised, a crescent crack, then a whirling red tornado
//   omen  = the Star Blast: the star charges round her, then a red blast flies out of her hand
// No death clip on purpose: she is a Queen Goth boss, so at 0 HP a defeat cutscene takes over (a placeholder card until it exists).
// No white or coloured flashes on a hit (project rule): a hit is shown by her hurt clip, a small push back and a squash only.
// Numbers marked PROVISIONAL are for Scarlett to tune after playing.

const DIR = 'assets/level3/arabella';
const atlases = {};
const arena = new Image();
let requested = false;
export function preloadArabella() {
    if (requested) return;
    requested = true;
    arena.src = 'assets/level3/arabella-arena.png';
    fetch(`${DIR}/atlas_data.json?v=11860`).then(r => r.json()).then(data => {
        for (const name of ['intro', 'hurt', 'walk', 'whip', 'omen']) {
            const d = data[name]; if (!d) continue;
            const sheets = d.sheets.map(s => { const img = new Image(); img.src = `${DIR}/${s.file}?v=11840`; return img; });
            let boots = null;   // the omen clip ends at her boot tops, so a small sprite of boots (tools/build_arabella_boots.py) is drawn under it
            if (d.boots) { const bi = new Image(); bi.src = `${DIR}/${d.boots.file}?v=11860`; boots = { img: bi, x: d.boots.x, y: d.boots.y, w: d.boots.w, h: d.boots.h }; }
            atlases[name] = { sheets, frames: d.frames, ground: d.groundY || null, boots };
        }
    }).catch(() => {});
}
// Each clip was filmed at a different size, so each gets its own scale (RS) to make her the same height in every clip.
// Her standing height on screen is about 440 px (Olly is 300). PROVISIONAL.
const RS = { hurt: .50, walk: .42, intro: .41, whip: .65, omen: .50 };   // omen was .65 while her legs were cut off; with the boots added she is full height at .50
// rows are [sheet, x, y, w, h, offX, offY]: sheet pixels are HALF-size, offsets are original video pixels from her boots.
function drawClip(c, name, index, x, floorY, flip, alpha = 1, sx = 1, sy = 1) {
    const pack = atlases[name];
    if (!pack || !pack.frames.length) return false;
    const n = pack.frames.length, i = Math.max(0, Math.min(n - 1, Math.floor(index))), f = pack.frames[i];
    const img = pack.sheets[f[0]];
    if (!img?.complete || !img.naturalWidth) return false;
    const rs = RS[name], k = rs * 2;   // sheet pixel -> screen pixel
    let lift = pack.ground ? -pack.ground[i] * rs : 0;   // the intro's sitting frames sit ON the floor instead of floating
    const bt = pack.boots;
    const bootsOk = bt && bt.img.complete && bt.img.naturalWidth;
    if (bt && bootsOk) lift -= (bt.y + bt.h * 2) * rs;   // the boots hang below the clip's bottom edge, so lift her until they stand on the floor
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.translate(Math.round(x), Math.round(floorY + lift));
    c.scale((flip ? -1 : 1) * sx, sy);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (bootsOk) c.drawImage(bt.img, Math.round(bt.x * rs), Math.round(bt.y * rs), Math.round(bt.w * k), Math.round(bt.h * k));   // boots first, so her own boot tops sit on top of them
    c.drawImage(img, f[1], f[2], f[3], f[4], Math.round(f[5] * rs), Math.round(f[6] * rs), Math.round(f[3] * k), Math.round(f[4] * k));
    c.restore();
    return true;
}

export function createArabella(api) {
    preloadArabella();
    // ---- timings (frame numbers are the packed 12 fps frames of each clip) ----
    const INTRO_MS = 3000;                                   // her intro clip is stretched over the 3-2-1
    const WALK_FPS = 12, WALK_SPEED = 150;                   // she is a slow, deliberate walker. PROVISIONAL
    const HURT_FPS = 20, HURT_FROM = 2, HURT_TO = 20;        // the flinch: frames 2-20 of the hurt clip (about 0.9 s)
    // Whip Crack (pink, standard: a hit before the crack interrupts it): whip clip frames 0-33 at 24 fps
    const CRACK_FPS = 24, CRACK_END = 33, CRACK_HIT = 27, CRACK_DMG = 12, CRACK_REACH = 340;
    // Whip Spin (red, heavy: cannot be interrupted, dodge or jump it): the whole whip clip at 16 fps. The wind-up is about 2 s,
    // the tornado frames 36-70 are the dangerous part.
    const SPIN_FPS = 16, SPIN_FROM = 34, SPIN_TO = 70, SPIN_DMG = 9, SPIN_TICK = 520, SPIN_R = 270;
    // Star Blast (purple, special): omen frames 22-84 at 16 fps. The star charges round her, bursts at frame 72, then she pushes her hand out toward Olly.
    // The blast itself is only a push forward (it does no damage: it is not aimed AT him). The push is what opens the ground: CHAINS rise at the spot the purple
    // ring marked, which tracks Olly until frame LOCK_IDX and then stays put, so he can step out of it. Caught in the ring he is held in place (not knocked down)
    // for up to TRAP_MS; every punch loosens them by MASH_STEP. (Scarlett, 23 Dec. The chains are a code-drawn stand-in until her chains clip arrives.)
    const OMEN_FROM = 22, OMEN_FPS = 16, OMEN_BURST = 72, OMEN_END = 84, LOCK_IDX = 62, CHAIN_IDX = 77;
    const CHAIN_R = 130, TRAP_MS = 2200, MASH_STEP = 320, CHAIN_DMG = 6, CHAIN_UP_MS = 260, CHAIN_SINK_MS = 350, CHAIN_MISS_MS = 800;
    const HAND_Y = 300, CHEST_Y = 170;   // px above the floor: her raised hand in the Star Blast clip, and Olly's chest
    const POOL = ['crack', 'spin', 'blast'];
    let state = 'intro', start = 0, nextAt = 0, hitDone = false, last = null, face = 'left', walking = false;
    let hurtAt = 0, hurtDir = 1, tickAt = 0, deathStart = 0, enraged = false;
    let askedPink = false, askedRed = false, askedPurple = false, sparks = [];
    let chainX = 0, chainAt = 0, trapUntil = 0, chainEnd = 0;   // chainAt = when the chains came up, chainEnd = when they started to sink back (0 while still up)
    const clampX = v => Math.max(200, Math.min(api.W - 200, v));
    const dirOf = () => face === 'right' ? 1 : -1;
    function set(s, now) { state = s; start = now; hitDone = false; tickAt = 0; }
    function toIdle(now, wait = 900) { set('idle', now); nextAt = now + wait * (enraged ? .7 : 1); }
    function pick(near) {
        // close up she prefers the whips; from afar the Star Blast. Never the same attack twice in a row.
        let pool = POOL.filter(id => id !== last);
        if (!near && pool.includes('blast')) pool = ['blast', 'blast', ...pool];   // twice the chance of the Star Blast when Olly keeps his distance
        const id = pool[Math.floor(Math.random() * pool.length)];
        last = id; return id;
    }
    function begin(id, now) {
        if (id === 'crack') { if (!askedPink) { askedPink = true; api.queueRingTutorial('pink'); } api.status('Arabella flicks her whip... DODGE or hit her first!'); }
        else if (id === 'spin') { if (!askedRed) { askedRed = true; api.queueRingTutorial('red'); } api.status('She starts to spin... get out of the red ring, or jump it!'); api.sfx('olly-heavy-attack', .3, 1.4); }
        else { if (!askedPurple) { askedPurple = true; api.queueRingTutorial('purple'); } api.status('The star glows round her... get out of the purple ring before the chains come up!'); chainX = api.playerX(); }
        set(id, now);
    }
    function releaseChains(now) { if (trapUntil) { trapUntil = 0; api.stunPlayer(0); } if (chainAt && !chainEnd) chainEnd = now; }
    function spark(x, y, now, purple) { sparks.push({ x, y, vx: (Math.random() - .5) * 90, vy: -40 - Math.random() * 110, born: now, life: 500 + Math.random() * 500, r: 2 + Math.random() * 3, purple }); }

    // the glowing red star on the floor under the spot (a code stand-in for the star in her Star Blast clip): it grows and pulses while she charges, and the chains rise from it
    function drawStarOnFloor(c, cx, floorY, k, now) {
        c.save(); c.translate(cx, floorY + 6); c.scale(1, .32); c.globalCompositeOperation = 'lighter';
        const R = CHAIN_R * (.5 + .5 * k), pulse = .75 + .25 * Math.sin(now / 90);
        c.strokeStyle = `rgba(255,50,80,${(.25 + .6 * k) * pulse})`; c.shadowColor = 'rgba(255,40,70,.9)'; c.shadowBlur = 18; c.lineWidth = 5;
        c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.stroke();
        c.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; c.lineTo(R * Math.cos(a), R * Math.sin(a)); } c.closePath(); c.stroke();
        c.restore();
    }
    // the chains (a code-drawn stand-in): four strands of links spiral up from cracks in the floor round the marked spot and cross over Olly. They rise in CHAIN_UP_MS and sink in CHAIN_SINK_MS.
    function drawChains(c, now, floorY) {
        if (!chainAt) return;
        const up = Math.min(1, (now - chainAt) / CHAIN_UP_MS), down = chainEnd ? Math.min(1, (now - chainEnd) / CHAIN_SINK_MS) : 0, k = up * (1 - down);
        if (k <= 0) return;
        const H = 300 * k, cx = trapUntil ? api.playerX() : chainX;
        c.save();
        c.fillStyle = `rgba(8,2,10,${.7 * k})`; c.beginPath(); c.ellipse(cx, floorY + 4, 120 * k, 16 * k, 0, 0, Math.PI * 2); c.fill();   // the cracked, darkened floor
        const strands = [[-70, 0], [-26, 1.7], [30, 3.1], [72, 4.4]];
        for (const [x0, ph] of strands) {
            const n = Math.max(2, Math.round(H / 32));
            for (let i = 0; i < n; i++) {
                const t = i / 14, y = floorY - (i / (n - 1)) * H;
                const lean = -x0 * .45 * Math.min(1, t * 1.4);   // strands curl in towards the middle as they climb
                const x = cx + x0 + lean + Math.sin(t * 5 + ph + now / 400) * 7;
                c.lineWidth = 5; c.strokeStyle = '#a89db4'; c.fillStyle = 'rgba(24,16,30,.55)';
                c.beginPath(); if (i % 2) c.ellipse(x, y, 6, 13, 0, 0, Math.PI * 2); else c.ellipse(x, y, 13, 6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
            }
        }
        if (trapUntil || k > .6) {   // two chains cross over his chest
            c.lineWidth = 5; c.strokeStyle = 'rgba(157,146,168,.9)'; c.setLineDash([9, 6]);
            c.beginPath(); c.moveTo(cx - 80, floorY - 210 * k); c.lineTo(cx + 80, floorY - 120 * k); c.moveTo(cx + 80, floorY - 210 * k); c.lineTo(cx - 80, floorY - 120 * k); c.stroke(); c.setLineDash([]);
        }
        c.restore();
    }

    const foeObj = {
        name: 'ARABELLA',
        hitRange: 330,
        bodyGap: 140,
        background: arena,           // her dungeon arena (assets/level3/arabella-arena.png)
        hurtRate: 1,
        countdownMs: INTRO_MS + 400,
        hidesOlly: () => false,
        untargetable: () => state === 'death',
        consumePunch(now) {   // the fight screen asks every foe this when Olly punches. While he is chained, a punch loosens them (like breaking Devil's Fingers' grab)
            if (!trapUntil || now >= trapUntil) return false;
            trapUntil -= MASH_STEP;
            if (now >= trapUntil) { api.status('You break free!'); releaseChains(now); } else api.stunPlayer(trapUntil - now);
            api.sfx('chain-rattle', .6, 1.1);
            return true;
        },
        onDodge() {},
        onHalf(now) { enraged = true; api.status('Arabella has had enough of being polite.'); },
        onHit(now, heavy) {
            hurtAt = now; hurtDir = api.getX() >= api.playerX() ? 1 : -1;
            if (state === 'crack' && !hitDone && (now - start) / 1000 * CRACK_FPS < CRACK_HIT) { api.status('Interrupted!'); toIdle(now, 1200); return; }   // pink: a hit before the crack interrupts it; red (spin) and purple (blast) do not
            if (state === 'idle') { nextAt = Math.max(nextAt, now + 500); api.setX(clampX(api.getX() + hurtDir * 22)); }
        },
        start(now) { set('intro', now); api.setX(api.W - 330); face = 'left'; },
        ready(now) { toIdle(now, 700); },
        die(now) { releaseChains(now); set('death', now); deathStart = now; api.status('Arabella sinks to her knees. Typical.'); return 2600; },
        update(dt, now) {
            const x = api.getX(), px = api.playerX(), elapsed = now - start;
            if (trapUntil && now >= trapUntil) { api.status('The chains give up and sink away.'); releaseChains(now); }   // the chains ran out of time
            if (chainAt && chainEnd && now - chainEnd > CHAIN_SINK_MS) { chainAt = 0; chainEnd = 0; }
            if (chainAt && !chainEnd && !trapUntil && now - chainAt > CHAIN_MISS_MS) chainEnd = now;   // Olly was clear of them: they sink back after a moment
            sparks = sparks.filter(s => now - s.born < s.life);
            for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; }
            if (state === 'intro' || state === 'death') { face = px < x ? 'left' : 'right'; return; }
            if (state === 'idle' || state === 'crack') face = px < x ? 'left' : 'right';
            if (state === 'idle') {
                // she walks up to striking distance (230-320 px); you cannot hide at the far wall
                const d = px - x, want = Math.abs(d) > 320 ? Math.sign(d) : Math.abs(d) < 230 ? -Math.sign(d) : 0;
                walking = want !== 0;
                api.setX(clampX(x + want * (Math.abs(d) > 520 ? WALK_SPEED * 1.5 : WALK_SPEED) * dt));
                if (now >= nextAt && (Math.abs(d) <= 340 || now >= nextAt + 1800)) begin(pick(Math.abs(d) < 400), now);
                return;
            }
            walking = false;
            if (state === 'crack') {
                const idx = elapsed / 1000 * CRACK_FPS;
                if (idx >= CRACK_HIT && !hitDone) { hitDone = true; api.hurt(CRACK_DMG, CRACK_REACH, 'WHIP CRACK', { push: 46 }); api.shake?.(.2); }
                if (idx >= CRACK_END) toIdle(now, 1000);
                return;
            }
            if (state === 'spin') {
                const idx = elapsed / 1000 * SPIN_FPS;
                if (idx >= SPIN_FROM && idx <= SPIN_TO) {
                    const inZone = Math.abs(px - x) <= SPIN_R, safe = api.isAirborne?.() || api.isDodging(now);
                    if (!hitDone) { hitDone = true; tickAt = now; api.shake?.(.35); if (inZone && !safe) api.hurtDirect(SPIN_DMG + 4, 'WHIP SPIN'); }
                    else if (now - tickAt >= SPIN_TICK) { tickAt = now; if (inZone && !safe) api.hurtDirect(SPIN_DMG, 'WHIP SPIN'); }
                }
                if (idx >= 73) toIdle(now, 1300);
                return;
            }
            if (state === 'blast') {
                const idx = OMEN_FROM + elapsed / 1000 * OMEN_FPS;
                if (idx < OMEN_BURST && Math.random() < dt * 30) spark(x + (Math.random() - .5) * 200, api.floorY - 40 - Math.random() * 300, now, true);
                if (idx < LOCK_IDX) chainX = Math.max(160, Math.min(api.W - 160, px));   // the spot follows Olly until it locks
                if (idx >= CHAIN_IDX && !hitDone) {   // her hand pushes forward: the ground opens
                    hitDone = true; chainAt = now; chainEnd = 0; api.shake?.(.4); api.sfx('chain-drop', .8, 1);
                    const safe = api.isAirborne?.() || api.isDodging(now);
                    if (Math.abs(px - chainX) <= CHAIN_R && !safe) {
                        trapUntil = now + TRAP_MS; api.stunPlayer(TRAP_MS); api.hurtDirect(CHAIN_DMG, 'CHAINS');
                        api.status('CHAINED! Mash the punch button to break free.');
                    } else api.status('The chains burst up and miss you. Rude.');
                }
                if (idx >= OMEN_END) toIdle(now, 1300);
            }
        },
        draw(c, now) {
            const elapsed = now - start, x = api.getX(), floorY = api.floorY, d = dirOf();
            // warning rings (drawn behind her): where each attack will land
            if (state === 'crack' && !hitDone) { const idx = elapsed / 1000 * CRACK_FPS; api.ring(c, x + d * 170, 200, 'pink', Math.min(1, idx / CRACK_HIT), false, now, CRACK_HIT / CRACK_FPS * 1000); }
            if (state === 'spin') { const idx = elapsed / 1000 * SPIN_FPS; if (idx < SPIN_FROM) api.ring(c, x, SPIN_R, 'red', Math.min(1, idx / SPIN_FROM), false, now, SPIN_FROM / SPIN_FPS * 1000); }
            if (state === 'blast') { const idx = OMEN_FROM + elapsed / 1000 * OMEN_FPS; if (idx < CHAIN_IDX) drawStarOnFloor(c, chainX, floorY, Math.min(1, (idx - OMEN_FROM) / (CHAIN_IDX - OMEN_FROM)), now); }
            if (state === 'blast') { const idx = OMEN_FROM + elapsed / 1000 * OMEN_FPS; if (idx < CHAIN_IDX) api.ring(c, chainX, CHAIN_R, 'purple', Math.min(1, (idx - OMEN_FROM) / (CHAIN_IDX - OMEN_FROM)), false, now, (CHAIN_IDX - OMEN_FROM) / OMEN_FPS * 1000); }
            // the hit reaction: a jolt away from Olly and a squash, no flash
            const hp_ = Math.max(0, Math.min(1, (now - hurtAt) / 360)), hurtOn = hurtAt && hp_ < 1 && state !== 'death';
            const jolt = hurtOn ? hurtDir * 14 * Math.pow(1 - hp_, 2) : 0;
            const sq = hurtOn ? Math.sin(Math.PI * Math.min(1, hp_ * 1.6)) : 0, sqx = 1 + .07 * sq, sqy = 1 - .08 * sq;
            let ok = true;
            const flipNativeRight = face === 'left';      // walk, hurt and omen are drawn facing RIGHT
            const bob = state === 'idle' && !walking && !hurtOn ? Math.sin(now / 420) * 3 : 0;
            if (state === 'intro') ok = drawClip(c, 'intro', Math.min(1, elapsed / INTRO_MS) * 30.99, x, floorY, flipNativeRight);
            else if (state === 'crack') ok = drawClip(c, 'whip', Math.min(CRACK_END, elapsed / 1000 * CRACK_FPS), x + jolt, floorY, face === 'right');   // the whip arcs to the LEFT in the clip
            else if (state === 'spin') ok = drawClip(c, 'whip', Math.min(72, elapsed / 1000 * SPIN_FPS), x, floorY, face === 'right');
            else if (state === 'blast') ok = drawClip(c, 'omen', Math.min(84, OMEN_FROM + elapsed / 1000 * OMEN_FPS), x, floorY, flipNativeRight);
            else if (state === 'death') {   // no death clip: she flinches, holds her pose and slowly fades while the defeat cutscene card is prepared
                const q = (now - deathStart) / 2600;
                ok = drawClip(c, 'hurt', Math.min(20, HURT_FROM + (now - deathStart) / 1000 * HURT_FPS), x, floorY + q * 18, flipNativeRight, 1 - Math.max(0, (q - .45) / .55));
            } else if (hurtOn) ok = drawClip(c, 'hurt', Math.min(HURT_TO, HURT_FROM + (now - hurtAt) / 1000 * HURT_FPS), x + jolt, floorY, flipNativeRight, 1, sqx, sqy);
            else if (walking) ok = drawClip(c, 'walk', (now / 1000 * WALK_FPS) % 29, x, floorY, flipNativeRight);
            else ok = drawClip(c, 'hurt', 0, x, floorY + bob, flipNativeRight);   // standing: the first frame of her hurt clip
            if (!ok) { c.fillStyle = 'rgba(150,20,50,.4)'; c.beginPath(); c.ellipse(x, floorY - 200, 100, 200, 0, 0, Math.PI * 2); c.fill(); }   // art still loading: a red stand-in, never a blank screen
            // the Star Blast beam (simple code effect on top of her clip): a red-purple bolt along the floor from her hand
            if (state === 'blast') {
                const idx = OMEN_FROM + elapsed / 1000 * OMEN_FPS;
                if (idx >= OMEN_BURST - 1 && idx <= OMEN_END + 3) {
                    const reach = Math.max(260, Math.min(760, Math.abs(chainX - x))), q = Math.min(1, (idx - OMEN_BURST + 1) / 12), L = reach * Math.min(1, q * 2.2);
                    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, 1 - q * .85);
                    // the bolt leaves her HAND (about 300 px up, level with Olly's head) and slopes down to chest height (170 px up) where Olly stands
                    c.translate(x + d * 60, floorY - HAND_Y); c.scale(d, 1); c.rotate(Math.atan2(HAND_Y - CHEST_Y, reach));
                    const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,230,230,.95)'); g.addColorStop(.25, 'rgba(255,60,90,.8)'); g.addColorStop(1, 'rgba(150,30,200,0)');
                    c.fillStyle = g; c.beginPath(); c.ellipse(L / 2, 0, L / 2, 34 * (1 - q * .5), 0, 0, Math.PI * 2); c.fill(); c.restore();
                }
            }
            drawChains(c, now, floorY);
            c.save(); c.globalCompositeOperation = 'lighter';
            for (const s of sparks) { const t = (now - s.born) / s.life; c.fillStyle = s.purple ? `rgba(200,110,255,${.9 * (1 - t)})` : `rgba(255,80,90,${.9 * (1 - t)})`; c.beginPath(); c.arc(s.x, s.y, s.r * (1 - t * .5), 0, Math.PI * 2); c.fill(); }
            c.restore();
        },
        playerSpeedMul: () => 1,
        drawOver() {}
    };
    return foeObj;
}
