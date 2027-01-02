// Goodbye Goth - Devil's Fingers (Level 2 map fight): her art, attacks, AI and drawing.
// V10.71: moved out of js/levels/level2-foes.js into its own file (same as the Level 1 bosses),
// and the grab + burrow rebuilt. She runs on Level 1's fight screen: level1.js hands her `api`
// (positions, damage, rings, sounds) and she does the rest.

import { ZOMBIE_COUNTDOWN_PHASE_MS } from './zombie-goth.js?v=12350';   // V11.85: the shared countdown beat

const DIR = 'assets/characters/devilsfingers';
const TK_REF = 76.5;   // V11.54: the size her pale trunk should have on screen in every frame of every clip (sqrt of its pixel area; measured in tools/build_df_anchors.py)
const REF_CX = -16;   // V11.22: where her base sits in the standing pose (frame 0 of the crawl clip, screen px at her atlas scale); every clip is slid to put its base here

const CLIPS = ['df_disappear', 'df_grab', 'df_hurt', 'df_death', 'df_intro', 'df_creepycrawl', 'df_dfcrawl', 'df_flick', 'df_acidtrip'];
const atlases = {};
const ACID_ART = {};   // V11.01: bomb + splat pictures cut out of the acid clip (assets/characters/devilsfingers/acid/)
for (const n of ['bomb1', 'bomb2', 'splat1', 'splat2', 'splat3']) ACID_ART[n] = new Image();
let requested = false;
export function preloadDevilsFingers() {
    if (requested) return;
    requested = true;
    for (const n in ACID_ART) ACID_ART[n].src = `${DIR}/acid/${n}.webp?v=12350`;
    // V11.22: anchors.json says where her mossy base sits in every frame (tools/build_df_anchors.py), so each clip can be
    // slid back onto her real position. Without it she still draws (just with the old drift), so a failed load isn't fatal.
    Promise.all([fetch(`${DIR}/atlas_data.json?v=12350`).then(r => r.json()), fetch(`${DIR}/anchors.json?v=12350`).then(r => r.json()).catch(() => ({}))]).then(([data, anchors]) => {
        for (const name of CLIPS) {
            const d = data[name];
            if (!d) continue;
            const img = new Image();
            img.src = `${DIR}/atlas/${name}.webp?v=12350`;   // V11.51: new one-piece grab + hurt clips
            atlases[name] = { img, frames: d.frames, scale: d.scale, anchor: anchors[name]?.cx, tk: anchors[name]?.tk };
        }
    }).catch(() => {});
}
// Rows are [atlasX, atlasY, w, h, offX, offY]. Her art faces left.
function drawAtlas(c, name, index, x, floorY, face, rs, alpha = 1, filter = '', sx = 1, sy = 1) {
    const pack = atlases[name];
    if (!pack?.img?.complete || !pack.img.naturalWidth || !pack.frames?.length) return false;
    const n = pack.frames.length, fi = Math.max(0, Math.min(n - 1, index)), f = pack.frames[Math.floor(fi)];
    const k = rs / pack.scale;
    // V11.22: slide the picture so her base stays on her real position. The clips were filmed with a drifting camera
    // (the charge clip slides her 270px sideways, the burrow clip 130px) which looked like she teleported when a clip ended.
    let slide = 0;
    if (pack.anchor) { const a0 = pack.anchor[Math.floor(fi)], a1 = pack.anchor[Math.min(n - 1, Math.floor(fi) + 1)]; slide = (a0 + (a1 - a0) * (fi - Math.floor(fi)) - REF_CX) * (rs / .5); }
    // V11.54: per-frame size lock. anchors.json 'tk' says how big her trunk is in this frame; scale the frame so the trunk comes out TK_REF, around her base
    // (the point she stands on), so she never grows or shrinks between frames or clips. 0 = unmeasurable frame (underground, acid glow, stone): left alone.
    let sc = 1, bx = 0;
    if (pack.tk) {
        const i0 = Math.floor(fi), t0 = pack.tk[i0], t1 = pack.tk[Math.min(n - 1, i0 + 1)];
        const t = t0 && t1 ? t0 + (t1 - t0) * (fi - i0) : t0 || t1;
        if (t) sc = Math.max(.9, Math.min(1.1, TK_REF / (t * (rs / .5))));
        bx = REF_CX * (rs / .5);   // her base centre after the slide above
    }
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (filter) c.filter = filter;
    c.translate(Math.round(x), Math.round(floorY));
    c.scale((face === 'left' ? 1 : -1) * sx, sy);   // V11.01: sx/sy squash her for the hurt reaction
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(pack.img, f[0], f[1], f[2], f[3], Math.round(bx + (f[4] * rs - slide - bx) * sc), Math.round(f[5] * rs * sc), Math.round(f[2] * k * sc), Math.round(f[3] * k * sc));
    c.restore();
    return true;
}

export function createDevilsFingers(api) {
    preloadDevilsFingers();
    api.preload?.(['devils-fingers-321']);   // V11.56: the countdown clip's own sound
    // V10.85: Scarlett found her too slow, so every attack clip plays SPD times faster (the grab clips keep their speed).
    const SPD = 1.6;   // V11.01: 1.3 -> 1.6, still a bit slow (Scarlett, 15 Dec)
    const DEATH_SLOW = 1.3;   // V11.86 (Scarlett, 22 Dec): her death plays 30% slower (each picture stays up 30% longer), so the thrash, droop and turn to stone can be seen
    const MS = { df_disappear: 125 / SPD, df_grab: 1000 / 12, df_hurt: 55, df_death: 1000 / 12 * DEATH_SLOW, df_intro: 1000 / 12, df_creepycrawl: 1000 / 12 / SPD, df_dfcrawl: 1000 / 12 / SPD, df_flick: 1000 / 12 / SPD, df_acidtrip: 1000 / 12 / SPD };
    const COUNT = { df_disappear: 65, df_grab: 76, df_hurt: 20, df_death: 40, df_intro: 37, df_creepycrawl: 61, df_dfcrawl: 73, df_flick: 49, df_acidtrip: 73 };
    const RS = .5;               // her size next to Level 1's Olly
    // V11.01: "she keeps changing size". Each clip was filmed at a slightly different zoom - her mossy base is 367px wide in the
    // tentacle swipe but only 274-285px in the burrow and acid clips (measured on the pictures), so she visibly grew and shrank
    // between attacks. These per-clip factors bring every clip to the same base width (310px). The grab clips stay as they are
    // because their numbers are measured against Olly's own picture in the clip.
    // V11.22: the grab clips' base is 324px wide, so they get .957 too (this also shrinks the Olly drawn in them from 321px to 307px tall, much closer to the 300px
    // Olly of the fight screen, so the hand-over at the end of the grab doesn't make him jump in size). The distances measured below are scaled by the same factor.
    // V11.51: the NEW one-piece grab clip (Scarlett's replacement) was filmed with Olly 530-556px tall in the 1280x720 video, so GK is picked to make
    // HER trunk the same size as in every other clip (V11.54: it was 1.105 = Olly 300px but her trunk 9% too big; 1.02 makes her match and Olly ~278px, the cross-fade hides the 7% difference). df_hurt: her base is 333px wide in that clip, so .93 brings it to 310px.
    const GK = 1.02;
    const SIZE = { df_flick: .845, df_acidtrip: 1.09, df_disappear: 1.13, df_creepycrawl: .97, df_dfcrawl: 1.03, df_grab: GK, df_hurt: .93, df_death: .925, df_intro: .985 };   // V11.52: death clip base is 335px wide -> .925 gives 310px
    const REACH = 300;           // how far her attacks reach from her middle (acid has its own, longer reach)
    const ATTACKS = {            // hitMs = when it lands (PROVISIONAL)
        // V10.71: Burrowing now lands the moment she bursts back out of the ground (frame 42),
        // not 1.7 seconds after she's already standing there.
        disappear: { clip: 'df_disappear', dmg: 15, hitMs: 42 * 125 / SPD, label: 'BURROWING', ring: 'red' },   // V11.02: ring colours follow Scarlett's system - pink = standard (dodge or interrupt), red = heavier (can't be interrupted), yellow = ranged zone, purple = special
        dfcrawl: { clip: 'df_dfcrawl', dmg: 8, hitMs: 3350 / SPD, label: 'CRAWLING', ring: 'pink' },
        flick: { clip: 'df_flick', dmg: 12, hitMs: 2450 / SPD, label: 'TENTACLE SWIPE', ring: 'pink', warnMs: 800 },   // V11.86: warnMs = a creaking rumble starts this long before the slam lands
        acidtrip: { clip: 'df_acidtrip', dmg: 0, hitMs: null, label: 'ACID BOMBS: THE TRIP' }   // V11.01: no single hit any more - the bombs below do the damage
    };
    const POOL = ['disappear', 'creepycrawl', 'flick', 'acidtrip', 'grab'];
    const DF_JOURNAL = { disappear: 'burrow', creepycrawl: 'crawl', dfcrawl: 'crawl', flick: 'flick', acidtrip: 'acid', grab: 'grab' };   // V10.65: attack -> Tom's Journal ability id
    // V11.01: Acid Bombs rebuilt. The bombs in her clip were only pictures, so Olly could be "hit" by one on screen and take nothing.
    // Now the pictures are real: two volleys (when the clip shows her spitting them), each of 5 bombs lobbed across the arena -
    // 2 aimed at where Olly stands, 3 landing further out. A yellow ring on the floor shows where each one will land; whoever is
    // standing in it (and not jumping or dodging) when it lands takes ACID_BOMB_DMG and the 5-second trip.
    const VOLLEY_FRAMES = [20, 44], BOMBS_PER_VOLLEY = 5, ACID_BOMB_DMG = 5, BOMB_FLIGHT_MS = 1100, BOMB_RADIUS = 80, BOMB_REACH = 760;
    let bombs = [], splats = [], volleysDone = 0, tutorialYellowAsked = false;
    const ACID_MS = 5000, ACID_SLOW = .5;   // V10.85: 5 seconds of delirium at half walking speed
    const WARN_MS = 1000;        // the ring flashes during the last second before each hit

    // ---- The grab (V10.71 rebuild, Scarlett's design) ----
    // 1. WARN: she coils back and a PURPLE ring flashes under Olly. Dodge any time now = the whole grab is cancelled.
    // 2. CATCH: not dodged -> her tentacle shoots out and wraps him (the clip has Olly drawn in it, so the real Olly is hidden).
    // 3. MASH: he's sealed in the cocoon. Mash Punch to break free.
    // 4. Broke free -> he's thrown to the floor (small damage). Didn't -> swallowed and spat out (big damage).
    const GRAB_WARN_MS = 1900;   // V10.85: longer coil-up so there's time to dodge, jump or run
    const GRAB_QTE_MS = 2500, MASH_NEEDED = 13, ESCAPE_DMG = 8, FAIL_DMG = 25;
    // V11.51: ONE grab clip now (df_grab, now 76 packed frames at 12 fps: 73 + 3 more for the longer get-up). Measured on the video (px of the 1280x720 frame, relative to the clip's anchor
    // x = 640, art facing left), then converted to screen px by VID = RS * GK (screen px per video px):
    const VID = RS * GK;
    const GRAB_OLLY_START = -374.5 * VID;   // the Olly drawn in the clip's first frame (his middle)
    const GRAB_OLLY_END = -372.5 * VID;     // where he's standing when the clip ends
    const GRAB_PLANT = 246 * VID;           // the middle of her stalk
    const GRAB_DIST = GRAB_PLANT - GRAB_OLLY_START;   // ~343: how far she sits from Olly when she grabs
    // V11.55: the Olly drawn inside the grab clip is ~7% smaller than the real Olly (the clip is sized so HER trunk matches her other clips). The two can't be
    // drawn as separate layers (the tentacle wraps him, he's slammed into her and spat out across her), so instead the REAL Olly is shrunk to the clip's size
    // while the two swap places: he fades out at 93% size as the clip fades in, and grows back to 100% as he fades back in after the grab.
    const CLIP_OLLY_K = .93, CATCH_BLEND_MS = 160, OLLY_GROW_MS = 450;
    const OLLY_FADE_MS = 260;       // V11.22: length of the cross-fade between the clip's Olly and the real Olly after the drop
    const CATCH_END = 28;           // df_grab frame where the cocoon has just closed (frames 0-27 = the catch)
    const COCOON_IDX = 31;          // a frame in the middle of the sealed cocoon (28-35): held still while he mashes
    const RELEASE_FROM = 36;        // df_grab frame where the cocoon opens and spits him out (36-75 = spit, land, then Scarlett's get-up clip: sit up, stand, fists up)
    const DEATH_MS = 39 * 1000 / 12 * DEATH_SLOW;   // V11.52: the death clip's moving part (39 of its 40 packed frames; the 40th is the final held still)
    // V11.56: her 3-2-1 (devilsfingers321.mp4, 3.04s, with its own sound). The clip plays in real time from the moment the fight starts; level1.js
    // shows the numbers on the beats below (ms from the start of the clip): 3 right away, 2 and 1 on the even beats, FIGHT! on the loudest sound in the clip
    // (2.05s - she spreads her tentacles wide and the roar hits), and the clip's last second plays out under FIGHT!.
    const CLIP_MS = 3040, CLIP_ROAR_MS = 2050;
    // V11.85: the shared countdown is longer than her 3.04 s clip, and the clip must not be slowed down (its sound can't be). So she holds her first
    // pose for INTRO_LEAD ms, then the clip plays in real time so that the roar (2.05 s in) lands exactly on FIGHT! (the 4th beat), and its last pose holds.
    const INTRO_LEAD = 3 * ZOMBIE_COUNTDOWN_PHASE_MS - CLIP_ROAR_MS;
    const INTRO_MS = 4 * ZOMBIE_COUNTDOWN_PHASE_MS;
    let introAt = 0, introSfxDone = true;
    const HURT_CLIP_MS = 20 * 55;   // V11.51: length of the hurt-reaction clip

    // ---- Burrowing ----
    const GONE_AT = 20 * 125 / SPD;       // fully underground
    const LOCK_AT = 33 * 125 / SPD;       // stops homing in on Olly; her tips peek out after this
    const UP_AT = 40 * 125 / SPD;         // starts bursting out

    let state = 'idle', start = 0, nextAt = 0, hitDone = false, last = null, warnDone = false;
    let mash = 0, qteUntil = 0, acidUntil = 0, deathStart = 0, face = 'left';
    const askedRing = {};
    let purpleAsked = false, hurtAt = 0, trail = [];
    let sinceGrab = 1;   // V11.99: attacks since the last grab: she never opens with it and always leaves at least two others in between
    const angry = () => api.hpFrac() <= .5;
    let grabDir = -1, grabAnchor = 0;         // grabDir: -1 = Olly is on her left
    let burrowFrom = 0, burrowTo = 0, burrowSide = 0, dirt = [], faceAt = 0;
    let ghost = null, drawn = null, ollyFadeAt = 0;   // V11.22: cross-fade bookkeeping (see draw)

    function set(s, now) { state = s; start = now; hitDone = false; warnDone = false; }
    function toIdle(now, wait = 750 * (api.olly.tired() ? .65 : api.hpFrac() <= .5 ? .8 : 1)) { set('idle', now); nextAt = now + wait; }   // V11.99: after an ordinary attack she rests less while he is out of breath, or once she is under half health. The longer rests he earns (interrupting her, dodging the grab) are unchanged
    const clampX = v => Math.max(200, Math.min(api.W - 200, v));
    // Can she get to the grab spot (400px from Olly, on her side of him) without leaving the arena?
    function grabFits() {
        const x = api.getX(), px = api.playerX();
        const want = px + (x >= px ? 1 : -1) * GRAB_DIST;
        return want >= 200 && want <= api.W - 200;
    }
    // V12.16: SHE LEARNS WHICH WAY HE ROLLS. Most people always roll the same way. She counts his last few rolls, and once he has a favourite side she
    // surfaces there, and drops an acid bomb where that roll would end (its yellow ring shows it, so rolling the other way beats her).
    let rolls = [], lastPx = null, tripping = false, wasHidden = false;
    const rollSide = () => { const s = rolls.reduce((a, b) => a + b, 0); return rolls.length >= 3 && Math.abs(s) >= 2 ? Math.sign(s) : 0; };
    function watchRolls(px) {
        const d = lastPx === null ? 0 : px - lastPx, hiddenBefore = wasHidden; lastPx = px; wasHidden = !!grabStates[state];
        if (Math.abs(d) > 100 && Math.abs(d) < 260 && !grabStates[state] && !hiddenBefore) { rolls.push(Math.sign(d)); if (rolls.length > 5) rolls.shift(); }
    }
    function pick() {
        // V11.99: HER BRAIN. This was a blind draw. Every attack can still come up, but what Olly is doing changes the odds:
        //  - he stands still, or hangs about in her face punching: the grab (purple: roll, jump or run);
        //  - he keeps his distance: she burrows to him, or lobs acid;
        //  - he keeps jumping: the tentacle swipe and the burrow, which a jump does not clear;
        //  - he keeps rolling: acid bombs, because he has to keep moving instead of rolling once.
        const o = api.olly, gap = Math.abs(api.playerX() - api.getX());
        const w = {
            disappear: 1.5 + (gap > 420 ? 3 : 0) + (o.jumps(6000) >= 2 ? 1.5 : 0),
            creepycrawl: 1.5 + (gap > 320 ? 1 : 0),
            flick: (gap > 380 ? .3 : 2) + (o.jumps(6000) >= 2 ? 2 : 0),
            acidtrip: 1.5 + (gap > 420 ? 1.5 : 0) + (o.dodges(6000) >= 2 ? 2 : 0),
            grab: sinceGrab < 2 || !grabFits() ? 0 : 1 + (o.stillFor() > 1300 ? 2.5 : 0) + (o.punches(3000) >= 2 ? 2 : 0)
        };
        if (rollSide()) { w.disappear += 1.2; w.acidtrip += .8; }                              // V12.16: she knows where he will roll
        if (tripping) { w.creepycrawl += 2.5; w.disappear += 1; w.acidtrip *= .3; }   // V12.16: he is slow and wobbly from the acid: she comes for him
        delete w[last];
        const id = o.choose(w);
        last = id; sinceGrab = id === 'grab' ? 0 : sinceGrab + 1;
        return id;
    }
    function begin(id, now) {   // (V11.22: burrowSide below)
        api.witness?.('devilsFingers', DF_JOURNAL[id] || id);   // V10.65: Tom's Journal notes each attack the first time Olly sees it
        if (id === 'grab') {
            if (!purpleAsked) { purpleAsked = true; api.queueRingTutorial('purple'); }
            set('grab_warn', now); mash = 0;
            api.status('Her fingers coil back... DODGE!');
            return;
        }
        if (id === 'acidtrip') { if (!tutorialYellowAsked) { tutorialYellowAsked = true; api.queueRingTutorial('yellow'); } }
        else if (ATTACKS[id]?.ring && !askedRing[ATTACKS[id].ring]) { askedRing[ATTACKS[id].ring] = true; api.queueRingTutorial(ATTACKS[id].ring); }
        set(id, now);
        if (id === 'acidtrip') { volleysDone = 0; bombs = []; }
        if (id === 'disappear') { burrowFrom = api.getX(); dirt = []; burrowSide = 0; }
        api.status(id === 'creepycrawl' ? 'She starts to crawl towards you...' : id === 'disappear' ? 'She sinks into the ground... watch the dirt!'
            : id === 'acidtrip' ? 'Acid bombs! Watch the yellow rings on the floor!' : 'Her tentacles coil back. DODGE!');
    }
    function startCatch(now) {
        const x = api.getX(), px = api.playerX();
        grabDir = px < x ? -1 : 1;
        // Draw the clip so its own Olly lands exactly where the real one is standing.
        grabAnchor = px + grabDir * GRAB_OLLY_START;   // = px + 242 when he's on her left
        api.setX(grabAnchor - grabDir * GRAB_PLANT);         // her stalk stays where the clip draws it
        set('grab_catch', now);
        api.sfx('olly-hurt', .8);
        api.status('CAUGHT!');
    }
    const ollyInClip = off => grabAnchor - grabDir * off;   // a measured Olly x from the clip (art facing left) -> arena x
    function releaseOlly(now) {
        ollyFadeAt = now;   // V11.22: the real Olly fades in over the clip's Olly (ollyAlpha below) instead of replacing him in one frame
        api.placePlayer(Math.max(140, Math.min(api.W - 140, ollyInClip(GRAB_OLLY_END))));
        toIdle(now, 1400);   // a proper breather after the grab so he can get back on his feet
    }
    function breakFree(now) { set('grab_escape', now); api.hurtDirect(ESCAPE_DMG, 'BROKE FREE'); api.status('Olly breaks free!'); }
    let waveBuf = null;   // V10.85: scratch canvas for the acid wobble
    const grabStates = { grab_catch: 1, grab_qte: 1, grab_escape: 1, grab_fail: 1 };

    // ---- V11.01: acid bombs + crawl dust ----
    function launchVolley(now) {
        const x = api.getX(), px = api.playerX(), toward = px >= x ? 1 : -1;
        api.sfx('olly-heavy-attack', .35, 1.6);
        for (let i = 0; i < BOMBS_PER_VOLLEY; i++) {
            let tx;
            if (i === 0) tx = px + (Math.random() - .5) * 90;                     // aimed at where he is now (he can still run)
            else if (i === 1 || (i === 2 && angry())) tx = px + Math.max(-420, Math.min(420, api.olly.speed() * .8)) + (Math.random() - .5) * 120 * i;   // V11.99: ...and where he is running TO, so he has to change direction
            else if (i === 3 && rollSide()) tx = px + rollSide() * 180;   // V12.16: where his usual roll would end
            else tx = x + (Math.random() < .75 ? toward : -toward) * (260 + Math.random() * (BOMB_REACH - 260));   // the rest land much further out
            tx = Math.max(110, Math.min(api.W - 110, tx));
            bombs.push({ sx: x + (face === 'left' ? -20 : 20), sy: api.floorY - 250, tx, born: now + i * 90, dur: BOMB_FLIGHT_MS * (.85 + Math.random() * .3), art: Math.random() < .5 ? 'bomb1' : 'bomb2', spin: Math.random() * 6, done: false });
        }
    }
    function bombPos(b, now) {
        const t = Math.max(0, Math.min(1, (now - b.born) / b.dur));
        return { t, x: b.sx + (b.tx - b.sx) * t, y: b.sy + (api.floorY - 20 - b.sy) * t - Math.sin(Math.PI * t) * (230 + Math.abs(b.tx - b.sx) * .12) };
    }
    function tickBombs(now) {
        for (const b of bombs) {
            if (b.done || now < b.born + b.dur) continue;
            b.done = true;
            splats.push({ x: b.tx, born: now, art: 'splat' + (1 + Math.floor(Math.random() * 3)) });
            api.sfx('olly-thud', .45, 1.5);
            const near = Math.abs(api.playerX() - b.tx) < BOMB_RADIUS;
            if (near && !api.isAirborne?.() && !api.isDodging(now)) {
                if (api.hurtDirect(ACID_BOMB_DMG, 'ACID BOMB')) { acidUntil = now + ACID_MS; api.status('Olly is tripping. Everything is very slow and very wobbly.'); }
            } else if (near) api.status('The acid splashes harmlessly underneath!');
        }
        bombs = bombs.filter(b => !b.done || now - (b.born + b.dur) < 50);
        splats = splats.filter(p => now - p.born < 600);
    }
    function dragDust(now, dt, x, rate) {   // dust kicked up behind her as she drags herself along the ground
        if (Math.random() < dt * rate) {
            const behind = face === 'left' ? 1 : -1;
            trail.push({ x: x + behind * (40 + Math.random() * 70), y: api.floorY - 4 - Math.random() * 10, vx: behind * (30 + Math.random() * 80), vy: -30 - Math.random() * 60, born: now, life: 500 + Math.random() * 400, r: 6 + Math.random() * 9 });
        }
    }

    return {
        name: "DEVIL'S FINGERS",
        debugState: () => ({ state, face }),   // V11.22: lets the headless test log what she's doing each frame
        hitRange: 340,
        bodyGap: 150,
        background: null,   // Level 2's own fight background
        hurtRate: .62,      // her groans are the Goth ones, pitched way down
        hidesOlly: () => !!grabStates[state],
        ollyScale: now => state === 'grab_catch' ? 1 - (1 - CLIP_OLLY_K) * Math.min(1, (now - start) / CATCH_BLEND_MS)
            : grabStates[state] ? CLIP_OLLY_K
            : ollyFadeAt && now - ollyFadeAt < OLLY_GROW_MS ? CLIP_OLLY_K + (1 - CLIP_OLLY_K) * (1 - Math.pow(1 - (now - ollyFadeAt) / OLLY_GROW_MS, 2)) : 1,   // V11.55: level1.js scales the real Olly around his feet by this
        ollyAlpha: now => state === 'grab_catch' ? Math.max(0, 1 - (now - start) / CATCH_BLEND_MS) : grabStates[state] ? 0 : ollyFadeAt ? Math.max(0, Math.min(1, (now - ollyFadeAt) / OLLY_FADE_MS)) : 1,   // V11.22: 0 -> 1 right after the grab; level1.js draws Olly with this alpha
        untargetable: () => !!grabStates[state] || state === 'death',
        consumePunch(now) {   // mash the punch key to break free of the grab
            if (state !== 'grab_qte') return false;
            mash++;
            api.sfx('punch-1', .5);
            if (mash >= MASH_NEEDED) breakFree(now);   // free the moment he's mashed enough
            else api.status('MASH PUNCH!');
            return true;
        },
        onDodge(now) {
            if (state === 'grab_warn') { toIdle(now, 1400); api.status('Olly dodges the grab entirely!'); }
        },
        onHit(now) {   // V11.01: a real hurt reaction (she had only a white flash): a jolt away from Olly, a squash and a short flinch
            hurtAt = now;   // V11.75: no white flash on hit (project rule); the jolt + squash below is the reaction
            // V11.02: pink attacks (tentacle swipe, crawl charge) can be interrupted by a hit before they land; red ones can't
            const at = ATTACKS[state];
            if (at && at.ring === 'pink' && !hitDone && now - start < at.hitMs) { api.status('Interrupted!'); toIdle(now, 1100); return; }
            if (state === 'idle') { nextAt = api.olly.punches(2200) >= 1 ? Math.min(nextAt, now + 220) : Math.max(nextAt, now + 450);   // V11.99: every hit used to push her next attack back, so punching kept her asleep; now the second one in a row makes her answer
                api.setX(clampX(api.getX() + (api.getX() >= api.playerX() ? 1 : -1) * 22)); }
        },
        start(now) { toIdle(now, 1000); api.setX(api.W - 320); introAt = now; introSfxDone = false; },   // V11.85: the clip's sound now starts after INTRO_LEAD (see update)
        ready(now) { introAt = 0; introSfxDone = true; toIdle(now, 600); },   // called when the 3-2-1 ends
        die(now) { set('death', now); deathStart = now; api.status("Devil's Fingers thrashes, droops and turns to stone."); return DEATH_MS + 600; },   // V11.52: Scarlett's death clip (thrash, droop, turn to grey stone); the last frame is held for 0.6s
        update(dt, now) {
            const x = api.getX(), px = api.playerX(), elapsed = now - start;
            watchRolls(px); tripping = acidUntil > now;   // V12.16
            if (!introSfxDone && introAt && now - introAt >= INTRO_LEAD) { introSfxDone = true; api.sfx('devils-fingers-321', .9); }   // V11.85: her 3-2-1 sound starts with the clip, so the roar lands on FIGHT!
            // V11.22: she only turns to face Olly while she's idle (and only if he's clearly on the other side, after a short pause).
            // Before, she re-aimed every frame, so if Olly ran past her mid-attack the whole picture mirrored in place - a jump of up
            // to 570px in one frame. Now she commits to a direction when an attack starts, like a real wind-up.
            if (state === 'idle' && Math.abs(px - x) > 40 && now - faceAt > 300) { const want = px < x ? 'left' : 'right'; if (want !== face) { face = want; faceAt = now; } }
            dirt = dirt.filter(p => now - p.born < p.life);
            for (const p of dirt) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; }
            tickBombs(now);
            trail = trail.filter(p => now - p.born < p.life);
            for (const p of trail) { p.x += p.vx * dt; p.y += p.vy * dt; }
            if (state === 'death') return;
            if (state === 'idle') {
                // she creeps in to striking distance (220-290px) - you can't just hide at the far wall
                const d = px - x, want = Math.abs(d) > 290 ? Math.sign(d) : Math.abs(d) < 220 ? -Math.sign(d) : 0;
                // V11.22: if she was left outside the arena edge (the grab spot can be), she glides back in instead of snapping
                const nx = clampX(x + want * (Math.abs(d) > 500 ? 240 : 170) * dt);
                api.setX(x + Math.max(-420 * dt, Math.min(420 * dt, nx - x)));
                // attack once she's in range (or after 2.5s anyway, so running away doesn't stall the fight)
                if (now >= nextAt && (Math.abs(d) <= 320 || now >= nextAt + 1500)) begin(pick(), now);
                return;
            }
            if (state === 'grab_warn') {
                // she backs off to grabbing distance while she coils up
                const want = clampX(px + (x >= px ? 1 : -1) * GRAB_DIST);
                // V10.85: a bit slower, so running away can outpace her. V11.22: but she speeds up if she's still far from the grab spot
                // as the warning runs out, so the catch no longer teleports her the last 100-160px.
                const left = Math.max(.25, (GRAB_WARN_MS - elapsed) / 1000 - .1);
                api.setX(x + Math.sign(want - x) * Math.min(Math.abs(want - x), Math.min(700, Math.max(260, Math.abs(want - x) / left)) * dt));
                if (elapsed >= GRAB_WARN_MS) {
                    // V10.85: three ways out - dodge, be in the air, or have run out of her reach
                    if (Math.abs(px - x) > GRAB_DIST + 60 || api.isDodging(now) || api.isAirborne?.()) { toIdle(now, 1000); api.status('The grab misses!'); }
                    else startCatch(now);
                }
                return;
            }
            if (state === 'grab_catch') {
                api.placePlayer(ollyInClip(GRAB_OLLY_START));   // keep the hidden Olly pinned to the one in the clip
                if (elapsed >= CATCH_END * MS.df_grab) {
                    set('grab_qte', now); qteUntil = now + GRAB_QTE_MS; mash = 0;
                    api.status('MASH PUNCH to break free!');
                }
                return;
            }
            if (state === 'grab_qte') {
                if (now >= qteUntil) {
                    if (mash >= MASH_NEEDED) breakFree(now);
                    else { set('grab_fail', now); api.hurtDirect(FAIL_DMG, 'SWALLOWED AND SPAT OUT'); api.status('Swallowed... and spat back out. Lovely.'); }
                }
                return;
            }
            if (state === 'grab_escape' || state === 'grab_fail') {
                if (elapsed >= (COUNT.df_grab - RELEASE_FROM) * MS.df_grab) releaseOlly(now);   // the same release (spit out, land, stand up) whether he broke free or not
                return;
            }
            if (state === 'creepycrawl') {
                // V11.01: she visibly drags herself towards him (a slow shuffle with a dust trail) so the crawl reads before the charge
                api.setX(clampX(x + Math.sign(px - x) * Math.min(Math.max(0, Math.abs(px - x) - 260), 110 * dt)));
                dragDust(now, dt, x, 14);
                if (elapsed >= COUNT.df_creepycrawl * MS.df_creepycrawl) begin('dfcrawl', now);
                return;
            }
            if (state === 'disappear') {
                // V10.71: she travels while she's actually underground (a mound of dirt shows where she is),
                // homing in on Olly until her tips peek out, then bursts up there.
                if (elapsed >= GONE_AT && elapsed < LOCK_AT) {
                    // V11.22: the side she'll pop up on is chosen ONCE (it used to be re-chosen every frame, so when Olly crossed the middle of the
                    // arena her target flipped ~500px and the dirt mound jumped across the screen)
                    if (!burrowSide) { const v = api.olly.speed(), ahead = Math.abs(v) > 220 ? Math.sign(v) : rollSide(); burrowSide = ahead && px + ahead * 250 > 200 && px + ahead * 250 < api.W - 200 ? ahead : px < api.W / 2 ? 1 : -1; }   // V11.99: if he is running, she comes up in front of him instead of behind
                    burrowTo = clampX(px + burrowSide * 250);   // pops up right next to him, still in reach
                    const t = (elapsed - GONE_AT) / (LOCK_AT - GONE_AT);
                    const k = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
                    const nx = burrowFrom + (burrowTo - burrowFrom) * k;
                    if (Math.random() < dt * 40) dirt.push({ x: nx + (Math.random() - .5) * 60, y: api.floorY - 6, vx: (Math.random() - .5) * 160, vy: -160 - Math.random() * 220, born: now, life: 500 + Math.random() * 300, r: 3 + Math.random() * 4 });
                    api.setX(x + Math.max(-1800 * dt, Math.min(1800 * dt, nx - x)));   // V11.22: and she can't cover more than 1800px/s, so a sudden change of target slides instead of teleporting
                }
                if (elapsed >= UP_AT && elapsed < UP_AT + 120 && dirt.length < 60) {
                    for (let i = 0; i < 24; i++) dirt.push({ x: x + (Math.random() - .5) * 140, y: api.floorY - 6, vx: (Math.random() - .5) * 420, vy: -260 - Math.random() * 380, born: now, life: 600 + Math.random() * 400, r: 3 + Math.random() * 5 });
                    api.shake?.(.35);
                }
            }
            if (state === 'dfcrawl') {   // she charges at him along the floor
                api.setX(Math.max(170, Math.min(api.W - 170, x + Math.sign(px - x) * Math.min(Math.max(0, Math.abs(px - x) - 90), 330 * dt))));   // V10.86: 620px/s. V11.01: 330 - at 620 she crossed the arena in half a second and then sat still, too quick to notice what was happening
                dragDust(now, dt, x, 34);
            }
            if (state === 'acidtrip' && volleysDone < VOLLEY_FRAMES.length && elapsed >= VOLLEY_FRAMES[volleysDone] * MS.df_acidtrip) {
                launchVolley(now); volleysDone++;
            }
            const a = ATTACKS[state];
            if (a) {
                // V11.86: the slam's WARNING sound. A rising creak-and-rumble starts warnMs before the hit so Olly has time to react (the pink ring is the picture of the same warning).
                if (a.warnMs && !warnDone && elapsed >= a.hitMs - a.warnMs) { warnDone = true; api.warnSfx?.('windup'); }
                if (a.hitMs != null && !hitDone && elapsed >= a.hitMs) {
                    hitDone = true;
                    if (a.warnMs) api.warnSfx?.('slam');   // and the heavy thump the moment it lands
                    if (api.hurt(a.dmg, a.reach ?? REACH, a.label, { ignoreAir: true, push: 40 }) && false) { /* (acid damage now comes from the bombs) */ }
                }
                if (elapsed >= COUNT[a.clip] * MS[a.clip] && !(state === 'acidtrip' && bombs.length)) toIdle(now);   // (the last bombs finish landing first)
            }
        },
        draw(c, now) {
            const elapsed = now - start, x = api.getX(), floorY = api.floorY;
            // warning ring before each hit (red = dodge it; jumping doesn't help)
            const hitMs = ATTACKS[state]?.hitMs;
            if (hitMs != null && !hitDone) {
                const p = (elapsed - (hitMs - WARN_MS)) / WARN_MS;
                if (p >= 0 && p <= 1) api.ring(c, x, 260, ATTACKS[state].ring || 'red', p, false, now, WARN_MS);
            }
            for (const b of bombs) {   // V11.01: a yellow ring on the floor where each bomb is going to land
                if (b.done) continue;
                const pr = Math.max(0, Math.min(1, (now - b.born) / b.dur));
                api.ring(c, b.tx, BOMB_RADIUS, 'yellow', pr, false, now, b.dur);
            }
            if (state === 'grab_warn') {   // purple = her special: the ring sits under OLLY, not her
                api.ring(c, api.playerX(), 160, 'purple', Math.min(1, elapsed / GRAB_WARN_MS), false, now, GRAB_WARN_MS);
            }
            if (state === 'disappear' && elapsed >= GONE_AT - 200 && elapsed < UP_AT + 200) {
                // the mound of churned-up earth travelling under the grass
                const a = Math.min(1, (elapsed - GONE_AT + 200) / 300, (UP_AT + 200 - elapsed) / 300);
                const wob = Math.sin(now / 70) * 3;
                c.save(); c.globalAlpha = Math.max(0, a);
                c.fillStyle = '#3b2616'; c.beginPath(); c.ellipse(x, floorY - 2 + wob * .3, 95, 26 + wob, 0, Math.PI, 0); c.fill();
                c.fillStyle = '#5a3a20'; c.beginPath(); c.ellipse(x - 10, floorY - 8, 58, 16 + wob * .6, 0, Math.PI, 0); c.fill();
                c.restore();
            }
            let clip = 'df_creepycrawl', idx = 0, alpha = 1, at = x, f = face;
            if (state === 'grab_warn') { clip = 'df_flick'; idx = Math.min(12, elapsed / 110); }
            else if (state === 'grab_catch') { clip = 'df_grab'; idx = elapsed / MS.df_grab; }
            else if (state === 'grab_qte') { clip = 'df_grab'; idx = COCOON_IDX; }   // the sealed cocoon
            else if (state === 'grab_escape' || state === 'grab_fail') { clip = 'df_grab'; idx = RELEASE_FROM + elapsed / MS.df_grab; }
            else if (state === 'idle' && introAt && now - introAt < INTRO_MS + 80) { clip = 'df_intro'; idx = Math.min(COUNT.df_intro - 1, Math.max(0, now - introAt - INTRO_LEAD) / MS.df_intro); }   // V11.56: the 3-2-1 clip
            else if (state === 'idle' && hurtAt && now - hurtAt < HURT_CLIP_MS && atlases.df_hurt?.img?.complete) { clip = 'df_hurt'; idx = (now - hurtAt) / MS.df_hurt; }   // V11.51: she flinches (only while idle; mid-attack she keeps the squash below)
            else if (state === 'creepycrawl') { clip = 'df_creepycrawl'; idx = elapsed / MS.df_creepycrawl; }
            else if (state === 'death') { clip = 'df_death'; idx = (now - deathStart) / MS.df_death; }   // V11.52: plays once and holds the final stone frame (no fade)
            else if (ATTACKS[state]) { clip = ATTACKS[state].clip; idx = elapsed / MS[clip]; }
            if (grabStates[state]) { at = grabAnchor; f = grabDir < 0 ? 'left' : 'right'; }
            // the cocoon wobbles harder the more he mashes
            const shake = state === 'grab_qte' ? Math.sin(now / 35) * Math.min(10, 2 + mash * 1.2) : 0;
            const bob = state === 'idle' && clip !== 'df_intro' ? Math.sin(now / 380) * 3 : 0;
            // V11.01: hurt reaction - jolts away from Olly and squashes, then settles back (about a third of a second)
            const hp_ = Math.max(0, Math.min(1, (now - hurtAt) / 340)), hurtOn = hurtAt && hp_ < 1 && !grabStates[state] && state !== 'death' && clip !== 'df_hurt';
            const away = x >= api.playerX() ? 1 : -1;
            const jolt = hurtOn ? away * 16 * Math.pow(1 - hp_, 2) : 0;
            const sqx = hurtOn ? 1 + .09 * Math.sin(Math.PI * Math.min(1, hp_ * 1.6)) : 1, sqy = hurtOn ? 1 - .1 * Math.sin(Math.PI * Math.min(1, hp_ * 1.6)) : 1;
            // V11.22: CROSS-FADE between pictures. Whenever she switches to a different clip (or turns round), the picture she was drawing a
            // moment ago is kept as a "ghost" at full strength underneath, and the new picture fades in on top over ~0.15s. Every hard cut
            // between clips (attack -> standing, flick -> grab, grab -> idle...) used to be a one-frame pop because the clips don't start
            // and end in exactly the same pose.
            const rsNow = RS * (SIZE[clip] || 1), key = clip + f;
            if (state !== 'death' && drawn && drawn.key !== key) ghost = { ...drawn, start: now, dur: drawn.clip === 'df_grab' ? OLLY_FADE_MS : 150 };
            drawn = { key, clip, idx: Math.min(idx, COUNT[clip] - 1), at: at + shake + jolt, y: floorY + bob, f, rs: rsNow };
            let mainAlpha = alpha;
            if (ghost) {
                const gt = (now - ghost.start) / ghost.dur;
                if (gt >= 1 || gt < 0) ghost = null;
                else { drawAtlas(c, ghost.clip, ghost.idx, ghost.at, ghost.y, ghost.f, ghost.rs, alpha); mainAlpha = alpha * gt; }
            }
            const ok = drawAtlas(c, clip, idx, at + shake + jolt, floorY + bob, f, rsNow, mainAlpha, '', sqx, sqy);
            if (!ok && state !== 'death') {   // still loading
                c.fillStyle = 'rgba(160,60,90,.5)';
                c.beginPath(); c.ellipse(x, floorY - 150, 110, 170, 0, 0, Math.PI * 2); c.fill();
            }
            for (const p of dirt) {
                const t = (now - p.born) / p.life;
                c.fillStyle = `rgba(70,45,25,${1 - t})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
            }
            for (const p of trail) {
                const t = (now - p.born) / p.life;
                c.fillStyle = `rgba(120,95,65,${.5 * (1 - t)})`; c.beginPath(); c.arc(p.x, p.y, p.r * (1 + t), 0, Math.PI * 2); c.fill();
            }
            for (const p of splats) {   // the splash where a bomb landed
                const im = ACID_ART[p.art], t = (now - p.born) / 600;
                if (!im?.complete || !im.naturalWidth) continue;
                const w = 150 * (.7 + .5 * t), h = w * im.naturalHeight / im.naturalWidth;
                c.save(); c.globalAlpha = Math.max(0, 1 - t * t); c.translate(p.x, floorY - 10); c.scale(1, .55); c.drawImage(im, -w / 2, -h * .75, w, h); c.restore();
            }
            for (const b of bombs) {   // the bombs in flight (copied from her clip)
                if (b.done || now < b.born) continue;
                const im = ACID_ART[b.art], q = bombPos(b, now);
                if (!im?.complete || !im.naturalWidth) continue;
                const w = (b.art === 'bomb1' ? 78 : 96), h = w * im.naturalHeight / im.naturalWidth;
                c.save(); c.translate(q.x, q.y); c.rotate(b.spin + q.t * 5); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore();
            }
            if (state === 'grab_qte') {   // mash meter over the cocoon (a bar, no numbers)
                const bw = 160, bx = grabAnchor - grabDir * GRAB_PLANT - bw / 2, by = floorY - 420, fill = Math.min(1, mash / MASH_NEEDED);
                const left = Math.max(0, (qteUntil - now) / GRAB_QTE_MS);
                c.save();
                c.fillStyle = 'rgba(20,10,25,.8)'; c.fillRect(bx - 3, by - 3, bw + 6, 20);
                c.fillStyle = fill >= 1 ? '#9dff8a' : '#b054ff'; c.fillRect(bx, by, bw * fill, 14);
                c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(bx, by + 17, bw * left, 3);
                c.restore();
            }
        },
        // V11.65: 0..1 while Olly is tripping (pops in over the first 0.15 s, out over the last 0.3 s); level1.js uses it for his spiral eyes and dizzy sway
        acidTrip: now => now < acidUntil ? Math.max(0, Math.min(1, (acidUntil - now) / 300, (ACID_MS - (acidUntil - now)) / 150)) : 0,
        playerSpeedMul: now => now < acidUntil ? ACID_SLOW : 1,   // V10.85: level1 slows Olly's walk with this
        drawOver(c, now) {   // Acid Bombs: The Trip - the whole screen swirls and wobbles for 5 seconds
            if (now >= acidUntil) return;
            const left = acidUntil - now, fade = Math.min(1, left / 600, (ACID_MS - left) / 300);
            const k = fade * (.26 + .1 * Math.sin(now / 90));
            // V10.85: "delirious" - copy what's on screen, then redraw it in thin rows that sway side to side,
            // plus a faint doubled ghost, so the whole picture goes wavy and blurry
            const cv = c.canvas, cw = cv.width, ch = cv.height;
            if (!waveBuf || waveBuf.width !== cw || waveBuf.height !== ch) { waveBuf = document.createElement('canvas'); waveBuf.width = cw; waveBuf.height = ch; }
            const wb = waveBuf.getContext('2d');
            wb.clearRect(0, 0, cw, ch); wb.drawImage(cv, 0, 0);
            c.save();
            c.setTransform(1, 0, 0, 1, 0, 0);
            const amp = 22 * fade * (cw / api.W), rows = 6;
            for (let y = 0; y < ch; y += rows) {
                const off = Math.sin(y / 38 + now / 140) * amp + Math.sin(y / 11 - now / 90) * amp * .25;
                c.drawImage(waveBuf, 0, y, cw, rows, off, y, cw, rows);
            }
            c.globalAlpha = .35 * fade;
            const gx = Math.sin(now / 230) * 18 * fade, gy = Math.cos(now / 310) * 8 * fade;
            c.drawImage(waveBuf, gx, gy);
            c.restore();
            c.save();
            c.globalCompositeOperation = 'screen';
            c.globalAlpha = k;
            const g = typeof c.createConicGradient === 'function' ? c.createConicGradient(now / 700, api.W / 2, api.H / 2) : c.createRadialGradient(api.W / 2, api.H / 2, 0, api.W / 2, api.H / 2, api.W * .7);
            ['#ff5ecb', '#6ef0ff', '#b6ff5e', '#ffe65e', '#ff5ecb'].forEach((col, i, arr) => g.addColorStop(i / (arr.length - 1), col));
            c.fillStyle = g; c.fillRect(0, 0, api.W, api.H);
            c.restore();
        }
    };
}
