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
import { playSophiaMagic } from '../audio.js?v=12340';
import { createDevilsFingers, preloadDevilsFingers } from '../bosses/devils-fingers.js?v=12340';
import { createSoulZombie } from '../bosses/soul-zombie.js?v=12340';   // V11.69: Level 3's Soul Vault Zombie Goth
import { createFireGoth } from '../bosses/fire-goth.js?v=12340';
import { createIceGoth } from '../bosses/ice-goth.js?v=12340';   // Level 4's Ice Goth
import { createFireIceGoth } from '../bosses/fire-ice-goth.js?v=12340';   // Level 4: the two of them together
import { createRussianBot } from '../bosses/russian-bot.js?v=12340';   // Level 5's first regular enemy
import { createPhoneZombie } from '../bosses/phone-zombie.js?v=12340';   // Level 5's second regular enemy
import { createGinger } from '../bosses/ginger.js?v=12340';   // Level 4's boss
import { createTiktokGoth } from '../bosses/tiktok-goth.js?v=12340';   // Level 5's boss
import { createArabella } from '../bosses/arabella.js?v=12340';   // V11.84: Level 3's boss   // V11.42: Level 3's Fire Goth
// V11.31: cfg_heavy and cfg_electric are retired - every arrow now uses the cfg_shot windup. cfg_hurt is OPTIONAL: when Scarlett's hurt clip is packed
// into atlas_data.json under that name it plays automatically when Sophia is staggered (see tools/build_chaosfairy_assets.py).
// V11.70: her draw clip, Flutter idle and mist-hover intro are retired (not loaded any more). cfg_fly (CFfly.mp4) is now her idle, her 3-2-1 and her flying; cfg_321 (sophia321fight.mp4) is her intro line.
const CFG_CLIPS = ['cfg_aim', 'cfg_up', 'cfg_fly', 'cfg_321', 'cfg_dust', 'cfg_hurt', 'cfg_hurt_heavy', 'cfg_half', 'cfg_br_aim', 'cfg_br_aimout', 'cfg_br_up', 'cfg_br_storm'];   // 23 Dec: the last four are Scarlett's 'bridge' clips (prompts 8-11): they join her hover to her aim / bow-up / storm poses without a jump
const atlases = {};
const requested = {};
function loadAtlasSet(dir, names) {
    if (requested[dir]) return;
    requested[dir] = true;
    fetch(`${dir}/atlas_data.json?v=12340`).then(r => r.json()).then(data => {
        for (const name of names) {
            const d = data[name];
            if (!d) continue;
            const img = new Image();
            img.src = `${dir}/atlas/${name}.webp?v=12340`;
            atlases[name] = { img, frames: d.frames, scale: d.scale };
        }
    }).catch(() => {});
}
function loadSophiaStills() {   // her arena, her standing picture and her arrows
    if (cfgArena.src) return;
    cfgArena.src = 'assets/arenas/cfg-arena.webp';   // V11.02: loaded before the fight, so Level 1's arena never flashes up first
    cfgIdleStill.src = 'assets/characters/chaosfairy/chaosfairy-idle.webp';
    lightningImg.src = 'assets/items/sophia-arrow-lightning.webp';
    dartImg.src = 'assets/items/sophia-dart.webp';
    glowArrowImg.src = 'assets/items/sophia-arrow-glowing.webp?v=12340';
    arrowImg.src = 'assets/items/sophia-arrow.webp';
}
export function preloadLevel2Foes() {
    preloadDevilsFingers();
    loadSophiaStills();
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
    return type === 'cfg' ? createChaosFairy(api) : type === 'firegoth' ? createFireGoth(api) : type === 'icegoth' ? createIceGoth(api) : type === 'fireice' ? createFireIceGoth(api) : type === 'russianbot' ? createRussianBot(api) : type === 'phonezombie' ? createPhoneZombie(api) : type === 'arabella' ? createArabella(api) : type === 'ginger' ? createGinger(api) : type === 'tiktok' ? createTiktokGoth(api) : type === 'soulzombie' ? createSoulZombie(api) : createDevilsFingers(api);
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
const lightningImg = new Image();   // V11.05: Scarlett's lightning arrow
const dartImg = new Image();   // V11.72: optional, Scarlett's poison dart (pointing DOWN); a code-drawn dart is used until the file exists
const glowArrowImg = new Image();   // V11.53: Scarlett's pink glowing arrow (Magenta Mist Enchanted Arrow), keyed + red fringe fixed
const arrowImg = new Image();   // V11.02: the arrow from Scarlett's archery-set art
const ARROW_W = 150;   // V11.70: ONE size for every arrow (plain, pink, lightning): this width, drawn at 1.5x = about 225 px on screen. Change it to resize them all together
const SOPHIA_SFX = ['sophia-bow-draw', 'sophia-arrow-release', 'sophia-lightning-charge',
    'sophia-vanish', 'sophia-appear', 'sophia-storm', 'sophia-hurt-1', 'sophia-hurt-2', 'sophia-hurt-3', 'sophia-hurt-heavy', 'sophia-giggle-1'];
const sophiaSfxHave = {};
const CODE_MADE = { 'sophia-storm': 'storm' };   // 24 Dec: Scarlett does not like the code-made vanish and appear sounds, so those two are silent until her own files exist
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
    pay: { file: 'sophia-youll-pay-for-that', text: "You'll pay for that!" },   // V11.57: one of her hurt-reaction lines (not her half-health line any more)
    trouble: { file: 'sophia-youre-in-trouble-now', text: "You're in trouble now!" },   // V11.56: her half-health line
    badBoy: { file: 'sophia-oh-youre-a-bad-boy', text: "Oh, you're a bad boy!" },
    whatever: { file: 'sophia-ugh-whatever', text: 'Ugh, whatever.' }
};
function createChaosFairy(api) {
    loadSophiaStills();
    checkSophiaSfx();
    api.preload?.(Object.values(SOPHIA_LINES).map(l => l.file));
    const MS = 1000 / 12;
    const DART_WARN = 1000, DART_GAP = 650, DART_R = 70, DART_DMG = 9, DART_FALL = 700;   // V11.78: ring shows 1.0 s before impact and the dart is in view for the last 0.7 s (fall was 190 ms: too fast to see).    // ring shows 0.8 s before impact; a new dart every 0.65 s; hit zone radius; damage; fall time
    const RS = .6;                        // her size next to Olly (PROVISIONAL)
    const BOW_AT = { shot: [90, 270], heavy: [115, 405], electric: [90, 270] };   // V11.71: [px in front, px above floor] = the arrow tip in the full-draw frame of her planted draw clip (plain/lightning) and her raised bow hand (pink)   // V11.31: all three arrows use the shot clip, so they all leave from the same bow hand: [px in front of her, px above the floor]
    const LANE_Y = { high: 262, low: 42 };   // high = over a crouching Olly's head, low = under a jumping Olly's feet
    const ATTACKS = {                     // PROVISIONAL numbers for Scarlett to tune   (23 Dec: 'end' is now 800 ms after the arrow leaves, not 400-450, so the bridge clip back to hover can play; the pause before her next move is 400 ms shorter to match)
        shot: { dmg: 12, fireAt: 1300, end: 2100, speed: 950, label: 'ARROW', ring: null },
        heavy: { dmg: 0, fireAt: 1300, end: 2100, speed: 800, label: 'POISON VINE ARROW', ring: 'pink' },   // V11.78: pink (a hit interrupts it), not yellow: she must be able to react
        electric: { dmg: 18, fireAt: 1900, end: 2700, speed: 1250, label: 'LIGHTNING ARROW', ring: 'red' }
    };
    const WARN_MS = 1300;                 // how long the lane marker + ring show before an arrow flies
    // V11.59: her half-health clip is re-timed so her mouth moves for the WHOLE voice line. The clip's own mouth movement only lasts about 1.4 s
    // (its mouth first opens at 3.6 s) but the recorded line is 2.4 s of speech, so: the flinch plays normally, the still standing part is sped up x2,
    // and the talking part is slowed to 1/1.7 speed. Each entry is [source start ms, source end ms, speed]. Change the speeds to re-time it.
    const HALF_SEGS = [[0, 1500, 1], [1500, 3400, 2], [3400, 5083, 1 / 1.7]];
    const HALF_MS = Math.round(HALF_SEGS.reduce((t, [a, b, v]) => t + (b - a) / v, 0)) + 40;   // about 5.3 s in all
    const HALF_VOICE_AT = 2450;   // when the line starts. Her mouth first opens at source 3.6 s = 2.45 + 0.2 x 1.7 = about 2.8 s here; the recording's first sound is 0.32 s into the file
    function halfSrcMs(e) { let t = 0; for (const [a, b, v] of HALF_SEGS) { const len = (b - a) / v; if (e < t + len) return a + (e - t) * v; t += len; } return 5083; }
    const VANISH_MS = 1200, GONE_MS = 1000, APPEAR_MS = 900, BLINK_COOLDOWN = 5500;
    const STORM_WARN = 2500, STORM_LIFE = 3600, STORM_R = 115, STORM_TICK = 500, STORM_DMG = 5, STORM_CHASE = 70;
    let state = 'idle', start = 0, nextAt = 0, fired = false, last = null, lane = 'high', laneRun = 0;
    let blinkReadyAt = 0, blinkTo = 0, stormReadyAt = 0, interrupted = false;
    let darts = [], dartN = 0, dartSpawned = 0, stormEnd = 3500;   // V11.72: the glitter storm is now a rain of poison darts (random 3-5, each one lands where Olly is standing when its ring appears)
    let arrows = [], storm = null, stormMark = 0, sparks = [], deathStart = 0, introLine = null;
    let boltFlash = 0;
    const HURT_FROM = { cfg_hurt: 7, cfg_hurt_heavy: 1 };   // 22 Dec: the first frames of her light hurt clip are her standing still (the flinch only starts at frame 8, about 0.6 s in), which is why she looked half a second slow to react. We now start the clip where the flinch begins.
    // 23 Dec: BRIDGE CLIPS. Each attack used to swap straight from her hover clip to a different pose clip (a cross-fade over two different drawings).
    // Now: hover -> cfg_br_aim (0.5 s) -> her aim clip -> shot -> cfg_br_aimout (0.8 s) -> hover; the pink arrow uses cfg_br_up (0.9 s) in and the same clip run backwards (0.8 s) out;
    // the dust storm is one cfg_br_storm clip (hover, spin, hover) stretched over the attack. If a clip has not loaded she falls back to the old behaviour.
    const BR_AIM_MS = 500, BR_UP_MS = 900, BR_OUT_MS = 800, RECOV_EXTRA = BR_OUT_MS - 400;
    let lastDrawn = null, fadeMs = 350;   // 22 Dec: the clip drawn last frame, so every change of clip gets a proper cross-fade
    const HURT_LIGHT = 420, HURT_HEAVY = 700;   // V11.31: how long a stagger lasts (a real hurt clip sets its own length)
    const FLY_SPEED = 1.5, FLY_LOOP = 18, IDLE_LIFT = 24;   // V11.70: her hover clip repeats every 18 frames (1.5 s); she floats 24 px above the floor
    const VINE_R = 150, VINE_LIFE = 3800, VINE_TICK = 600, VINE_DMG = 7;   // V11.70: the pink arrow's poisonous vines: how wide, how long, how often they sting, and for how much
    let vines = [], blinkFrom = 1;
    let bowSfx = true;      // V11.77: has this arrow's bow draw+release sound started yet
    const BOW_RATE = 1.35;   // V11.78
    const BOW_RELEASE_AT = 1750;   // ms into sophia-bow-draw.mp3 (3.11 s) where the release burst peaks (measured, not heard: burst 1.58-2.22 s, loudest ~1.8 s)
    let chargeSfx = true;   // V11.75: has this lightning arrow's charge+zap sound started yet
    const ZAP_AT = 1570;    // ms into 'sophia-lightning-charge.mp3' (1.91 s long) where its loudest zap peaks (measured, not heard), so it starts that long before the arrow leaves
    let firedAt = -1e9;   // when the last arrow left her bow (for the little recoil)
    let hurtDur = 0, staggerReadyAt = 0, hurtClip = 'cfg_hurt';   // hurtClip = which of her two hurt clips this stagger plays
    let halfSaid = false;   // V11.58: has her half-health line been said yet in this half-health moment
    let cdElapsed = -1, cdSeen = -1e9;   // V11.55: where the 3-2-1 countdown is (ms), told to her by the fight screen every frame it runs
    let lastCrouchAt = -1e9, lastAirAt = -1e9;
    // 23 Dec: SOPHIA'S STUN (same rules as Chain Goth): three hits within 9.5 s (a heavy hit counts as two) leave her dizzy for 3.5 s. She drops out of the air, sways in place,
    // little stars circle her head, she can't attack, and Olly does double damage (like Patricia's stun). After it she can't be stunned again for 6 s.
    // Pink windups can be interrupted as before; red, yellow and purple attacks (lightning arrow, dart storm, vanish) can't, so hits during those don't build the stun.
    const STUN_HITS = 3, STUN_WINDOW = 9500, STUN_MS = 3500, STUN_COOL = 6000;
    // 23 Dec: PIXIE SWARM, her second-stage attack (Scarlett's pick, 2.11). Only after half health. Yellow ring (ranged: she can't be hurt while it lasts).
    // After a 1.2 s gather, 7 glowing pixies leave her one every 0.26 s and flutter across the arena in wavy paths at different heights. A pixie that touches Olly stings for 7.
    // Standing Olly is hit by pixies between his feet and head; crouching, he is under the high ones; jumping, he is over the low ones; a dodge-roll beats them all.
    const PIX_N = 7, PIX_GAP = 260, PIX_WARN = 1200, PIX_SPEED = 520, PIX_DMG = 7, PIX_END = PIX_WARN + (PIX_N - 1) * PIX_GAP + 2400, PIX_COOL = 11000;
    const PIX_BASE = [70, 150, 230, 110, 270, 190, 60];   // starting height of each pixie's wave (px above the floor)
    let pix = [], pixSpawned = 0, pixieReadyAt = 0;
    function pixY(p, t) { return p.y0 + p.amp * Math.sin(p.ph + (t - p.born) / 300); }
    let stunN = 0, stunLast = -1e9, stunCoolUntil = 0;
    let flinchUntil = 0, flinchHeavy = false, flinchDir = 1, flashUntil = 0, hitStars = [];
    let liftNow = 0, liftAt = 0;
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
        else if (CODE_MADE[name]) playSophiaMagic(CODE_MADE[name], v);   // 22 Dec: made in code until her own MP3 exists
    }
    function tut(kind) { if (!seen[kind]) { seen[kind] = true; api.queueRingTutorial(kind); } }
    function set(s, now) { state = s; start = now; fired = false; interrupted = false; }
    function glitter(x, y, n, now, spread = 60, col = null) {   // sparkle sizes below are in fight-canvas pixels (1440 wide)
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 200;
            sparks.push({ x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread * 1.6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .7 - 40,
                born: now, life: 500 + Math.random() * 600, col: col || (Math.random() < .5 ? '255,214,240' : Math.random() < .5 ? '255,236,170' : '255,255,255') });
        }
    }
    function pickLane() {
        let l = Math.random() < .5 ? 'high' : 'low';
        if (Math.random() < .65 && Math.abs(crouchScore - airScore) > .8) l = crouchScore > airScore ? 'low' : 'high';   // 24 Dec: aim against his habit
        if (l === lane && laneRun >= 2) l = l === 'high' ? 'low' : 'high';   // never three the same in a row
        laneRun = l === lane ? laneRun + 1 : 1; lane = l;
        return l;
    }
    // V12.16: SHE CHEATS. (1) If he ducks or jumps as soon as he sees the plain arrow's marker, she sometimes changes her mind and aims at the other height: the glowing
    // marker moves with her, early in the draw, so whoever waits and watches it is never caught. (2) She picks where to reappear at the last moment, usually behind the
    // way he is looking. (3) In the second half, if he rushes her as she reappears she can vanish a second time.
    let switched = false, twice = false;
    function maybeSwitch(now, e) {
        if (switched || e < 250 || e > 560) return;
        if (!(lane === 'high' ? api.isCrouching?.() : api.isAirborne?.())) return;
        switched = true;
        if (Math.random() > .6) return;
        lane = lane === 'high' ? 'low' : 'high'; laneRun = 1;
        api.status(`She draws her bow... ${lane === 'high' ? 'aimed HIGH - crouch under it!' : 'aimed LOW - jump over it!'}`);
    }
    function pickReturn(px) {
        const look = api.facing?.() === 'left' ? -1 : 1, side = Math.random() < .75 ? -look : look;
        const cand = [side, -side].map(sd => Math.max(170, Math.min(api.W - 170, px + sd * (300 + Math.random() * 120))));
        blinkTo = cand.find(v => Math.abs(v - px) >= 260) ?? cand[0];
        blinkFrom = Math.sign(api.getX() - blinkTo) || 1;
    }
    function begin(id, now) {
        set(id, now); last = id; switched = false;
        api.witness?.('sophia', id === 'vanish' ? 'twirl' : id);   // Tom's Journal notes each attack the first time
        const x = api.getX(), px = api.playerX();
        if (ATTACKS[id]) {
            pickLane();
            if (id === 'electric') lane = 'low';   // V11.31: the lightning arrow flies straight, then drops to the floor - so it is always the jump-over one
            const how = lane === 'high' ? 'aimed HIGH - crouch!' : 'aimed LOW - jump!', howShot = lane === 'high' ? 'aimed HIGH - crouch under it!' : 'aimed LOW - jump over it!';   // 22 Dec: the plain arrow spells out the response
            if (id === 'shot') { api.status(`She draws her bow... ${howShot}`); bowSfx = false; }   // V11.76: the one bow draw+release sound is started from update() so its release lands on the shot
            else if (id === 'heavy') { api.status('Her arrow drips with poison - it will strike the ground where you stand. Keep moving!'); bowSfx = false; }
            else { api.status(`The air crackles... lightning arrow, ${how}`); chargeSfx = false; }   // V11.75: the charge+zap sound is started from update() so its zap lands on the release
        } else if (id === 'pixies') {
            tut('yellow'); pix = []; pixSpawned = 0;
            api.status("Pixie swarm! She can't be hurt while they fly - weave through, duck the high ones, jump the low ones.");
        } else if (id === 'vanish') {
            tut('purple');
            api.status("She's twirling - she's about to vanish!");
            sfx('sophia-vanish', .8);
            // where she'll come back: the other side of Olly if there's room, otherwise just away from him
            const side = x < px ? 1 : -1;
            const cand = [side, -side].map(sd => px + sd * (300 + Math.random() * 120)).map(v => Math.max(170, Math.min(api.W - 170, v)));
            blinkTo = cand.find(v => Math.abs(v - px) >= 260) ?? cand[0];
            blinkFrom = Math.sign(x - blinkTo) || 1;   // V11.70: which side she swoops in from when she reappears (where she left)
        } else if (id === 'storm') {
            tut('yellow');
            stormMark = px; darts = []; dartSpawned = 0; dartN = 3 + Math.floor(Math.random() * 3);   // 3, 4 or 5 darts
            stormEnd = 1200 + (dartN - 1) * DART_GAP + DART_WARN + 600;
            api.status('Poison darts incoming - keep moving!');
            sfx('sophia-giggle-1', .8);
        }
    }
    // 24 Dec: HER BRAIN. She used to pick almost at random (a quarter of her moves were 'vanish' whatever Olly was doing). Now she reads Olly:
    //  - he stays close and keeps hitting her (or just camps next to her): she vanishes to get away, and comes back a short distance off, already lining up a shot;
    //  - he stands still for a moment: she punishes it with the poison-vine arrow (it lands where he stands) or the lightning arrow;
    //  - he is far away: arrows (plain, lightning), the dart storm and, in the second half, the pixie swarm;
    //  - she remembers whether he tends to crouch or to jump and aims her arrows the other way about 2 times in 3.
    let lastPx = 0, stillSince = 0, nearSince = 0, crouchScore = 0, airScore = 0, hitLog = [], forceNext = null;
    function readOlly(dt, now, d, px, crouching, airborne) {
        if (Math.abs(px - lastPx) > 140 * dt) stillSince = now;
        lastPx = px;
        nearSince = d < 260 ? (nearSince || now) : 0;
        const k = Math.max(0, 1 - dt / 5);
        crouchScore = crouchScore * k + (crouching ? dt : 0); airScore = airScore * k + (airborne ? dt : 0);
    }
    function pick(now) {
        const x = api.getX(), px = api.playerX(), d = Math.abs(px - x);
        hitLog = hitLog.filter(t => now - t < 4000);
        const pressured = hitLog.length >= 2 || (nearSince && now - nearSince > 900);
        const still = now - stillSince > 1400;
        if (now >= blinkReadyAt && d < 300 && pressured) return 'vanish';
        if (half && now >= pixieReadyAt && !storm && d > 250 && Math.random() < .45) return 'pixies';
        if (now >= stormReadyAt && !storm && d > 280 && Math.random() < .4) return 'storm';
        if (still && Math.random() < .6) return last === 'heavy' ? 'electric' : 'heavy';
        const pool = (d > 650 ? ['shot', 'shot', 'electric'] : ['shot', 'shot', 'heavy', 'electric']).filter(a => a !== last);
        return pool[Math.floor(Math.random() * pool.length)];
    }
    let flyT0 = 0, flyI0 = 0, idleT0 = 0;
    // 24 Dec: her idle hover is now the UPRIGHT hover the bridge clips start and end on (the last 12 frames of cfg_br_aimout, rocked gently back and forth), not the leaning flying loop.
    // That is what made every attack jump: the leaning loop and the upright clips are different poses. The leaning loop is still used for flying (countdown, vanish, reappear).
    function idleFrame(now) {
        const n = atlases.cfg_br_aimout.frames.length, hi = n - 1, lo = n - 12, span = hi - lo, m = ((now - idleT0) / 130) % (2 * span);
        return ['cfg_br_aimout', hi - (m < span ? m : 2 * span - m)];
    }   // 23 Dec: the hover loop can be re-started at a chosen frame (see resumeHover)
    function flyIdx(now) { return ((now - flyT0) * FLY_SPEED / MS + flyI0) % FLY_LOOP; }
    function resumeHover(now) { flyT0 = now; flyI0 = 12; idleT0 = now; }   // 23 Dec: frame 12 of her hover loop is the upright hover pose that the bridge clips end on, so after one the loop carries on from there instead of from a random leaning frame   // V11.78: wings beat 1.5x faster   // the hover loop (CFfly.mp4): wings flapping, on the spot
    function frame(now) {
        const e = now - start;
        if (state === 'storm' && hasClip('cfg_br_storm')) return ['cfg_br_storm', Math.min(1, e / stormEnd) * (atlases.cfg_br_storm.frames.length - 1)];   // 23 Dec: her new hover-spin-hover clip, stretched over the whole dart storm
        if (state === 'storm') return ['cfg_dust', 3 + Math.min(1, e / stormEnd) * 27];   // 22 Dec: her dust-spin clip plays ONCE, start to end, stretched over the whole attack (it used to loop its last 15 frames, and the loop jumped back from her final pose to her first each time)   // V11.72: slowed right down (it looked choppy): lift-off over 1.8 s, then the dust ribbons loop at about 9 fps while she rains the darts   // V11.70: the lift-off is quicker (1.1 s) and the part where the dust ribbons are visible gets the rest (2.4 s)
        if (state === 'stun' && hasClip('cfg_hurt_heavy')) return ['cfg_hurt_heavy', atlases.cfg_hurt_heavy.frames.length - 1];   // 23 Dec: she holds the last frame of her big hurt pose (low, hunched)
        if (state === 'half' && hasClip('cfg_half')) return ['cfg_half', Math.min(atlases.cfg_half.frames.length - 1, halfSrcMs(e) / MS)];   // V11.58: her half-health clip, in real time
        if (state === 'hurt' && hasClip(hurtClip)) return [hurtClip, Math.min(atlases[hurtClip].frames.length - 1, (HURT_FROM[hurtClip] || 0) + e / MS)];
        if (state === 'death') return ['cfg_dust', Math.min(30, (now - deathStart) / 55)];
        if (now - cdSeen < 150) return ['cfg_fly', flyIdx(now)];   // V11.70: during the 3-2-1 she hovers on the spot (CFfly.mp4)
        if (now - introAt < INTRO_MS && hasClip('cfg_321')) return ['cfg_321', Math.min(atlases.cfg_321.frames.length - 1, (now - introAt) / INTRO_MS * atlases.cfg_321.frames.length)];   // 22 Dec: stretched so the clip ends exactly when her line (and the quiet half-second after it) ends, instead of finishing early and freezing   // V11.70: her intro line plays over the giggle + dust-flick clip (sophia321fight.mp4) in real time, then holds its last standing frame
        const heavyA = state === 'heavy', arrowA = state === 'shot' || state === 'electric' || heavyA;
        if (arrowA && !fired) {   // 23 Dec: windup = bridge clip first (hover to aim / hover to bow-up), then the old aim / bow-up clip carries on
            const br = heavyA ? 'cfg_br_up' : 'cfg_br_aim', brMs = heavyA ? BR_UP_MS : BR_AIM_MS, main = heavyA ? 'cfg_up' : 'cfg_aim', has = hasClip(br);
            if (has && e < brMs) return [br, e / brMs * (atlases[br].frames.length - 1)];
            if (hasClip(main)) return [main, Math.min(atlases[main].frames.length - 1, (e - (has ? brMs : 0)) / MS)];   // V11.71: plain + lightning = the planted front-on bow draw; pink = bow raised overhead
        }
        if (arrowA && fired) {   // after the arrow leaves: back to hover (pink arrow: the bow-up clip played backwards)
            const r = now - firedAt, br = heavyA ? 'cfg_br_up' : 'cfg_br_aimout';
            if (r < BR_OUT_MS && hasClip(br)) { const p = Math.min(1, r / BR_OUT_MS), n = atlases[br].frames.length - 1; return [br, heavyA ? (1 - p) * n : p * n]; }
        }
        if (state === 'idle' && hasClip('cfg_br_aimout')) return idleFrame(now);
        return ['cfg_fly', flyIdx(now)];   // V11.70: idle, every arrow windup, vanishing and reappearing all use the hover clip (the code moves her for the flying, see flyOffset)
    }
    // V11.70: the flying, done in code: the hover clip is the same, but she is moved. Vanishing = she lifts up and drifts away from Olly while fading;
    // reappearing = she swoops down into place from above and the far side. Change 300 (height) and 160 (sideways drift) to taste.
    function flyOffset(now) {
        const e = now - start, away = api.getX() < api.playerX() ? -1 : 1;
        if (state === 'vanish') { const p = Math.min(1, e / (VANISH_MS - 300)), k = p * p; return { dx: -away * 160 * k, dy: -300 * k, s: 1 - .15 * k }; }
        if (state === 'appear') { const p = Math.min(1, e / APPEAR_MS), k = (1 - p) * (1 - p); return { dx: (blinkFrom || 1) * 160 * k, dy: -300 * k, s: 1 - .15 * k }; }
        return { dx: 0, dy: 0, s: 1 };
    }
    function hasFlyClip() { return !!(atlases.cfg_fly?.img?.complete && atlases.cfg_fly.img.naturalWidth && atlases.cfg_fly.frames?.length); }
    function clipFace(n) { return n === 'cfg_321' || n === 'cfg_half' ? 'left' : 'right'; }   // V11.55: her countdown clip is drawn facing screen-left (the way she flicks the dust), so it is the one clip that is mirrored the other way round
    function hasClip(n) { return !!(atlases[n]?.img?.complete && atlases[n].img.naturalWidth && atlases[n].frames?.length); }
    function hasHurtClip() { return hasClip('cfg_hurt'); }
    function alphaNow(now) {
        const e = now - start;
        if (state === 'vanish') return e < 500 ? 1 : Math.max(0, (VANISH_MS - 300 - e) / (VANISH_MS - 800));   // V11.31: she stays standing while the dust gathers (first 0.7 s), then dissolves into it
        if (state === 'gone') return 0;
        if (state === 'appear') return Math.min(1, e / (APPEAR_MS * .6));
        if (state === 'death') return 1 - Math.min(1, (now - deathStart) / 1700);
        return 1;
    }
    function fireArrow(a, now) {
        const x = api.getX(), dir = api.playerX() < x ? -1 : 1;
        const [bx, by] = BOW_AT[state] || BOW_AT.shot, dist = Math.abs(api.playerX() - x);
        const span = state === 'shot' ? Math.max(300, dist * .8) : Math.max(320, dist * .95);   // plain shot: reaches its lane after 80% of the way to Olly (unchanged). Others use almost the whole way
        firedAt = now;
        const tx = api.playerX();   // the pink arrow dives into the ground where Olly is standing at this moment
        arrows.push({ x: x + dir * bx, x0: x + dir * bx, y0: by, span: state === 'heavy' ? Math.max(200, Math.abs(tx - (x + dir * bx))) : span, lane, vx: dir * a.speed, dmg: a.dmg, id: state, label: a.label, born: now, done: false, tx });
        // V11.76: plain + pink arrows play nothing here: 'sophia-bow-draw' is Scarlett's single draw-and-release sound (see update), so a second release would double it up   // V11.76: Scarlett's 'arrow woosh' is the release for the plain AND pink arrows (pink is a touch lower) until a separate heavy file exists
    }
    function arrowY(ar) {   // V11.31: every arrow starts exactly at her bow hand; what happens next depends on the arrow
        const k = Math.min(1, Math.abs(ar.x - ar.x0) / ar.span), smooth = u => u * u * (3 - 2 * u);
        if (ar.id === 'electric') return ar.y0 + (LANE_Y[ar.lane] - ar.y0) * (k < .35 ? 0 : smooth((k - .35) / .65));   // lightning: dead straight for the first 35%, then drops to the floor
        if (ar.id === 'heavy') return ar.y0 * (1 - k) * (1 - k) + 170 * Math.sin(Math.PI * k * .92) * (1 - k * .3);   // V11.70: the pink arrow is lobbed up in an arc and dives into the ground (y = 0) at the spot it was aimed at
        return ar.y0 + (LANE_Y[ar.lane] - ar.y0) * smooth(k);   // plain shot: the smooth glide Scarlett likes (unchanged)
    }
    // -- drawing helpers ------------------------------------------------------------------
    function drawArrowShape(c, x, y, dir, kind, now, alpha = 1, scale = 1, tilt = 0) {
        c.save(); c.globalAlpha = alpha; c.translate(x, y); c.scale(dir * scale, scale); c.rotate(tilt); c.lineCap = 'round';
        if (kind === 'electric' && lightningImg.complete && lightningImg.naturalWidth) {   // her art; it rocks and flips every few frames so the lightning seems to crackle along it
            const w = ARROW_W, h = w * lightningImg.naturalHeight / lightningImg.naturalWidth;   // V11.31: was 330 (about 2x the size of her normal arrow once scaled up)
            c.rotate(Math.sin(now / 55) * .06); c.scale(1, Math.floor(now / 70) % 2 ? -1 : 1);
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
        if (kind === 'heavy' && glowArrowImg.complete && glowArrowImg.naturalWidth) {   // V11.53: the glowing arrow now has its own art (points right; the tip sits at +16 like the others)
            const w = ARROW_W, h = w * glowArrowImg.naturalHeight / glowArrowImg.naturalWidth;   // drawn at 1.5x by the callers, so ~420px long on screen
            c.drawImage(glowArrowImg, 16 - w, -h / 2, w, h);
            c.restore(); return;
        }
        if (arrowImg.complete && arrowImg.naturalWidth) {   // her own arrow art; the heavy one is the same arrow, bigger and glowing amber (until its own art exists)
            const big0 = kind === 'heavy', w = ARROW_W, h = w * arrowImg.naturalHeight / arrowImg.naturalWidth;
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
    // ---- V11.31: fairy-dust swirl, in the style of the dust she spins round herself ----------------------
    // Her own dust is pearly-white tapering ribbons orbiting in tilted rings with fine sparkles. This draws the same
    // thing in code: ribbons stacked up a funnel (back halves dim, front halves bright), glowing sparkle motes,
    // a pale core, and a pool of light on the floor. pass: 'all' | 'back' | 'front' (back/front let her stand in the middle).
    const glowSprites = {};
    function glowSprite(col) {   // a soft round glow, painted once and stamped for every sparkle
        if (!glowSprites[col]) {
            const s = document.createElement('canvas'); s.width = s.height = 64;
            const g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
            gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(.25, `rgba(${col},.55)`); gr.addColorStop(1, `rgba(${col},0)`);
            g.fillStyle = gr; g.fillRect(0, 0, 64, 64); glowSprites[col] = s;
        }
        return glowSprites[col];
    }
    function ribbon(c, cx, cy, rx, ry, a0, len, wid, aBack, aFront, pass) {   // one tapering crescent riding an ellipse; split where it passes behind/in front
        const STEPS = 26; let run = [], side = 0;
        const flush = () => {
            if (run.length > 1 && (pass === 'all' || (pass === 'front') === !!side)) {
                c.globalAlpha = side ? aFront : aBack; c.beginPath();
                for (const q of run) c.lineTo(q.ox, q.oy);
                for (let i = run.length - 1; i >= 0; i--) c.lineTo(run[i].ix, run[i].iy);
                c.closePath(); c.fill();
            }
        };
        for (let i = 0; i <= STEPS; i++) {
            const t = i / STEPS, a = a0 + len * t, w = wid * Math.pow(Math.sin(Math.PI * t), .8), sd = Math.sin(a) > 0 ? 1 : 0, ca = Math.cos(a), sa = Math.sin(a);
            const q = { ox: cx + ca * (rx + w / 2), oy: cy + sa * (ry + w * .12), ix: cx + ca * (rx - w / 2), iy: cy + sa * (ry - w * .12) };
            if (run.length && sd !== side) { run.push(q); flush(); run = [q]; } else run.push(q);
            side = sd;
        }
        flush();
    }
    function drawDustSwirl(c, cx, floorY, now, strength, R, H, pass = 'all') {
        if (strength <= 0) return;
        const radAt = h => R * (.28 + .72 * Math.pow(h, .9)), sway = h => Math.sin(now / 430 + h * 3) * 9 * h;
        c.save();
        if (pass !== 'front') {   // pool of light on the floor + a faint pale core, behind everything
            c.save(); c.translate(cx, floorY); c.scale(1, .24);
            const gl = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.6);
            gl.addColorStop(0, `rgba(255,236,246,${.55 * strength})`); gl.addColorStop(.5, `rgba(255,200,230,${.22 * strength})`); gl.addColorStop(1, 'rgba(255,200,230,0)');
            c.fillStyle = gl; c.beginPath(); c.arc(0, 0, R * 1.6, 0, Math.PI * 2); c.fill(); c.restore();
            c.globalCompositeOperation = 'lighter';   // a faint pale core: soft glows stacked up the middle (no hard-edged box)
            for (let g = 0; g < 7; g++) { const h = g / 6, sz = R * (1.1 + .9 * h); c.globalAlpha = .16 * strength * (1 - .4 * h); c.drawImage(glowSprite('255,225,240'), cx + sway(h) - sz / 2, floorY - 14 - h * H - sz / 2, sz, sz); }
            c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
        }
        c.shadowColor = 'rgba(255,205,235,.95)'; c.shadowBlur = 14; c.fillStyle = 'rgb(255,243,248)';
        const N = 11;
        for (let b = 0; b < N; b++) {   // the ribbons, low and narrow at the bottom, high and wide at the top
            const h = (b + .5) / N, rx = radAt(h) * (1 + .12 * Math.sin(b * 1.7)), ry = rx * .26, a0 = now * (.0042 - b * .00016) + b * 1.9, len = Math.PI * (1 + .4 * Math.sin(b * 2.3));
            ribbon(c, cx + sway(h), floorY - 14 - h * H, rx, ry, a0, len, 24 + 20 * h, .38 * strength, .92 * strength, pass);
        }
        c.shadowBlur = 0; c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 170; i++) {   // fine sparkles riding the same orbits (they twinkle, and the ones in front are bigger)
            const h = (i * 0.61803) % 1, ang = now * (.0036 + (i % 7) * .0003) + i * 2.4, rad = radAt(h) * (.8 + .4 * ((i * 0.37) % 1));
            const sd = Math.sin(ang) > 0; if (pass !== 'all' && (pass === 'front') !== sd) continue;
            const tw = .45 + .55 * Math.sin(now / 85 + i * 7), sz = (sd ? 20 : 12) * (.7 + .6 * ((i * 0.53) % 1)), col = i % 3 === 0 ? '255,236,170' : i % 3 === 1 ? '255,205,238' : '255,255,255';
            c.globalAlpha = Math.max(0, (sd ? 1 : .5) * tw * strength);
            c.drawImage(glowSprite(col), cx + sway(h) + Math.cos(ang) * rad - sz / 2, floorY - 14 - h * H + Math.sin(ang) * rad * .2 - sz / 2, sz, sz);
        }
        c.restore();
    }
    function drawStorm(c, sx, floorY, now, strength) { drawDustSwirl(c, sx, floorY, now, strength, STORM_R + 45, 360); }
    // V11.70: the pink arrow's poisonous vines: thorny tendrils burst out of the ground in a patch round where it landed, sway for a few seconds,
    // sting anyone standing in them (VINE_DMG every VINE_TICK ms) and then wither away. Drawn entirely in code.
    function drawVines(c, v, floorY, now) {
        const g = Math.min(1, (now - v.born) / 450), fade = Math.min(1, Math.max(0, (v.until - now) / 500)), a = g * fade;
        if (a <= 0) return;
        c.save();
        c.translate(v.x, floorY); c.scale(1, .22);   // toxic pool on the floor
        const pool = c.createRadialGradient(0, 0, 0, 0, 0, VINE_R * 1.1);
        pool.addColorStop(0, `rgba(120,230,90,${.5 * a})`); pool.addColorStop(.7, `rgba(70,150,70,${.3 * a})`); pool.addColorStop(1, 'rgba(60,120,60,0)');
        c.fillStyle = pool; c.beginPath(); c.arc(0, 0, VINE_R * 1.1, 0, Math.PI * 2); c.fill(); c.restore();
        c.save(); c.lineCap = 'round';
        for (let i = 0; i < 24; i++) {
            const r1 = ((i * 0.618) % 1), r2 = ((i * 0.377 + .2) % 1);
            const bx = v.x + (i / 23 - .5) * 2 * VINE_R * .95, by = floorY + (r1 - .5) * 18, h = (80 + 130 * r2) * g;
            const sw = Math.sin(now / 380 + i * 1.3) * 16, lean = (r1 - .5) * 90, tx = bx + lean + sw, ty = by - h, cx = bx - lean * .6 - sw * .4, cy = by - h * .5;
            const pt = t => ({ x: (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * cx + t * t * tx, y: (1 - t) * (1 - t) * by + 2 * (1 - t) * t * cy + t * t * ty });
            c.globalAlpha = a; c.lineCap = 'round';
            for (let k = 0; k < 14; k++) {   // the stem is drawn in short pieces that get thinner towards the tip
                const p0 = pt(k / 14), p1 = pt((k + 1) / 14), wd = (15 * (1 - k / 14) + 3) * (.7 + .3 * r2);
                c.strokeStyle = '#173321'; c.lineWidth = wd; c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.stroke();           // dark stem
            }
            for (let k = 0; k < 14; k++) {   // then the lit edge on top, so the joints between pieces don't show
                const p0 = pt(k / 14), p1 = pt((k + 1) / 14), wd = (15 * (1 - k / 14) + 3) * (.7 + .3 * r2);
                c.strokeStyle = '#5fb04f'; c.lineWidth = wd * .3; c.beginPath(); c.moveTo(p0.x - wd * .18, p0.y); c.lineTo(p1.x - wd * .18, p1.y); c.stroke();
            }
            c.fillStyle = '#b6f07a';   // big thorns along it, alternating sides
            for (let k = 0; k < 4; k++) { const q = pt(.2 + k * .2), sd = (k + i) % 2 ? 1 : -1; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + sd * 15, q.y - 13); c.lineTo(q.x + sd * 3, q.y + 1); c.closePath(); c.fill(); }
            c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * .9; c.drawImage(glowSprite(i % 3 ? '150,255,120' : '210,140,255'), tx - 18, ty - 18, 36, 36); c.restore();   // a glowing bud at each tip
        }
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 18; i++) {   // spores drifting up
            const rise = ((now / 1400 + i * .37) % 1), sx = v.x + Math.sin(i * 5.1 + now / 700) * VINE_R * .9;
            c.globalAlpha = a * (1 - rise) * .8; c.drawImage(glowSprite('170,255,130'), sx - 6, floorY - 10 - rise * 190 - 6, 12, 12);
        }
        c.restore();
    }
    function drawBubble(c, x, y, text) {
        c.save(); c.font = '600 20px "Cormorant Garamond", Georgia, serif';
        const w = c.measureText(text).width + 34, h = 42 * Math.max(1, (window.ggTextScale?.() || 1));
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
        untargetable: now => state === 'pixies' || state === 'half' || state === 'death' || state === 'gone' || (state === 'vanish' && now - start > VANISH_MS - 300) || (state === 'appear' && now - start < APPEAR_MS * .4),
        consumePunch: () => false,
        onDodge() {},
        stunned: now => state === 'stun',
        stunMeter(now) {   // for the STUN bar under her health bar: { pct 0-1, full, recovering }
            if (state === 'stun') return { pct: Math.max(0, 1 - (now - start) / STUN_MS), full: true, recovering: false };
            const keep = stunN > 0 ? Math.max(0, Math.min(1, (STUN_WINDOW - (now - stunLast)) / 800)) : 0;
            return { pct: Math.min(1, stunN / STUN_HITS) * keep, full: false, recovering: now < stunCoolUntil };
        },
        onHit(now, heavy) {
            hitLog.push(now);
            const x = api.getX(), away = x >= api.playerX() ? 1 : -1;
            flashUntil = now + 160; flinchUntil = now + (heavy ? 450 : 300); flinchHeavy = !!heavy; flinchDir = away;
            api.setX(Math.max(140, Math.min(api.W - 140, x + away * (heavy ? 60 : 24))));
            glitter(x - away * 30, api.floorY - 190, heavy ? 22 : 12, now, 40);
            hitStars.push({ x: x - away * 40, y: api.floorY - 200, born: now, big: !!heavy });
            if (!['electric', 'storm', 'vanish', 'gone', 'half', 'death', 'stun'].includes(state) && now >= stunCoolUntil) {   // 23 Dec: build the stun
                if (now - stunLast > STUN_WINDOW) stunN = 0;
                stunN += heavy ? 2 : 1; stunLast = now;
                if (stunN >= STUN_HITS) {
                    stunN = 0; set('stun', now); fired = true; nextAt = now + STUN_MS + 900;
                    api.status("Sophia is dizzy - hit her while she's stunned!"); say('ouch', now, true);
                }
            }
            // V11.31: a real hurt response. Pink-ring arrows (the plain shot) are knocked out of her hands before she lets go; when she is just
            // standing about, a hit staggers her too. Red attacks (glowing/lightning arrows) can't be interrupted, so those only flash and flinch.
            // After a stagger she can't be staggered again for 1.2 s, so a punch combo can't lock her down for ever.
            // V11.78: she reacts in every state that can be reacted to. Pink windups (plain + poison-vine arrow) are interrupted before the arrow leaves; once an arrow has left,
            // or in the red lightning windup, she can still be hit but the attack carries on, so only the in-place flinch plays (no hurt clip, no flash).
            const pinkWindup = (state === 'shot' || state === 'heavy') && !fired;
            const recovering = (state === 'shot' || state === 'heavy' || state === 'electric') && fired;
            const canStagger = now >= staggerReadyAt && (state === 'idle' || pinkWindup || recovering);
            if (pinkWindup && canStagger) { interrupted = true; api.status('You knocked her off her aim!'); say('unfair', now, true); }
            if (canStagger) {
                set('hurt', now);
                hurtClip = heavy && hasClip('cfg_hurt_heavy') ? 'cfg_hurt_heavy' : 'cfg_hurt';   // V11.55: big hits get the big reaction
                hurtDur = hasClip(hurtClip) ? (atlases[hurtClip].frames.length - (HURT_FROM[hurtClip] || 0)) * MS : (heavy ? HURT_HEAVY : HURT_LIGHT);
                staggerReadyAt = now + hurtDur + 600; nextAt = now + hurtDur + 700;
            } else if (heavy && state === 'idle') nextAt = Math.max(nextAt, now + 600);
            // hpFrac is read before this hit's damage is fully shown, so check a touch under half
            if (!saidPay && (api.hpFrac?.() ?? 1) <= .52) saidPay = true;   // 22 Dec: this hit takes her to half health, so the half-health moment (onHalf) is about to say "You're in trouble now!" in time with her mouth. It used to say it here as well, which is why it played twice.
            else if (heavy) say(['badBoy', 'ouch', 'pay'][Math.floor(Math.random() * 3)], now);   // V11.57: "You'll pay for that" is back as one of her hurt reactions
            else if (Math.random() < .6) say(Math.random() < .7 ? 'ouch' : 'pay', now);
        },
        start(now) {
            set('idle', 0); start = now; nextAt = now + 1200; blinkReadyAt = now + 5000; stormReadyAt = now + 7000;
            arrows = []; storm = null; vines = []; darts = []; pix = []; sparks = []; hitStars = []; prevFrame = null; lastDrawn = null; stunN = 0; stunCoolUntil = 0; pixieReadyAt = 0; staggerReadyAt = 0;
            api.setX(api.W - 320);
            introAt = -1e9; half = false;
        },
        beginIntro(now) {   // V10.95: called on the fight's first drawn frame - the speech bubble and her pre-fight line
            introAt = now; introSaid = false; behindCount = 0;
        },
        ready(now) { set('idle', now); nextAt = now + 700; blinkReadyAt = now + 5000; stormReadyAt = now + 7000; introAt = -1e9; },   // the 3-2-1 has ended: FIGHT!
        // V10.95: like Patricia - she says her piece (the only speech bubble), THEN the 3-2-1
        preIntroMs: INTRO_MS,
        // V11.55: her countdown is her own clip (giggle, then a flick of fairy dust). The fight screen asks for these:
        // V11.85: no countdown timing of her own any more - she uses the shared 3-2-1-FIGHT (ZOMBIE_COUNTDOWN_PHASE_MS in zombie-goth.js) like every other fight, and just hovers while it runs.
        countdownTick(now, elapsedMs) { cdSeen = now; cdElapsed = elapsedMs; },
        resumeHalf(now) { introAt = -1e9; half = true; saidPay = true; pixieReadyAt = now + 4000; },   // Try Again after half health: no speech, she's already angry
        onHalf(now) {   // half health (her half-health animation goes here once it exists)
            half = true; saidPay = true; pixieReadyAt = now + 6000;
            glitter(api.getX(), api.floorY - 200, 34, now, 90);
            api.shake?.(.6);
            if (hasClip('cfg_half')) { storm = null; darts = []; halfSaid = false; set('half', now); }   // V11.58: her own half-health clip; the voice line is said 1.85 s in (see update)
            else say('trouble', now, true);   // clip not loaded: the old glitter + shout
            api.status("She's furious now - faster attacks, shorter breathers!");
        },
        winSfx() { sfx('sophia-giggle-1', .8); },   // 22 Dec: what she does when she knocks Olly out (so the old Zombie Goth groan is not used for her). Silent until her giggle file exists.
        die(now) {
            set('death', now); deathStart = now; arrows = []; storm = null; vines = []; darts = []; pix = [];
            glitter(api.getX(), api.floorY - 180, 40, now, 90);
            api.status('Sophia tumbles out of the air in a puff of glitter!');
            // V11.84: no death sound: the defeat cutscene plays straight away
            return 2000;
        },
        update(dt, now) {
            const x = api.getX(), px = api.playerX(), elapsed = now - start;
            readOlly(dt, now, Math.abs(px - x), px, api.isCrouching?.(), api.isAirborne?.());
            sparks = sparks.filter(p => now - p.born < p.life);
            for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy = p.vy * .96 + 30 * dt; }
            hitStars = hitStars.filter(h => now - h.born < 260);
            if (state === 'death') return;
            // arrows: high ones miss a crouching Olly, low ones miss a jumping Olly, a dodge-roll beats both
            // 22 Dec (plain arrow): the check now happens when the arrow's POINT reaches Olly (before it was the middle of the arrow, so it could register while the
            // point was still in front of him), and Olly counts as safe if he was crouching / in the air at that moment OR in the last 0.15 s. Before, a low arrow
            // only saw whether he was in the air during one single 80 ms slice, which made 'jump over it' feel random.
            if (api.isCrouching?.()) lastCrouchAt = now;
            if (api.isAirborne?.()) lastAirAt = now;
            for (const ar of arrows) {
                ar.x += ar.vx * dt;
                if (ar.id === 'heavy') {   // V11.70: it never hurts by itself - it sticks in the ground and poisonous vines burst up around it
                    if (Math.abs(ar.x - ar.x0) >= ar.span - 6) { ar.gone = true; vines.push({ x: ar.tx, born: now, until: now + VINE_LIFE, nextTick: now + 500 }); glitter(ar.tx, api.floorY - 20, 14, now, 60, '150,255,120'); api.shake?.(.25); api.status('Poisonous vines! Get off the vines!'); }
                    continue;
                }
                const plain = ar.id === 'shot';   // 22 Dec: ONLY the plain arrow uses the new tip-contact + grace check; the lightning arrow keeps its old check exactly
                const tipX = ar.x + Math.sign(ar.vx) * 24;   // the point of the arrow (the picture is drawn 1.5x, tip 16 px ahead of its centre)
                if (!ar.done && Math.abs((plain ? tipX : ar.x) - px) < (plain ? 30 : 40)) {
                    ar.done = true;
                    const GRACE = plain ? 150 : 0;
                    const ducked = ar.lane === 'high' && (api.isCrouching?.() || now - lastCrouchAt < GRACE), jumped = ar.lane === 'low' && (api.isAirborne?.() || now - lastAirAt < GRACE);
                    const dodged = ducked || jumped || api.isDodging?.(now);
                    if (ducked) api.status(`↪ Ducked the ${ar.label.toLowerCase()}!`);
                    else if (jumped && plain) api.status(`↪ Jumped the ${ar.label.toLowerCase()}!`);
                    else ar.hit = api.hurt(ar.dmg, 1e5, ar.label, { ignoreAir: ar.lane === 'high', push: ar.id === 'heavy' ? 50 : 30 });
                    if (dodged && Math.random() < .4) say((dodgeLine++ % 2) ? 'whatever' : 'badBoy', now);
                }
            }
            arrows = arrows.filter(ar => !ar.hit && !ar.gone && ar.x > -200 && ar.x < api.W + 200);
            vines = vines.filter(v => now < v.until);
            for (const d of darts) if (!d.done && now >= d.hitAt) {   // V11.72: a dart lands: hurts if Olly is on the ring and on the ground (jumping clear dodges it too)
                d.done = true;
                if (Math.abs(px - d.x) < DART_R) { api.hurt(DART_DMG, 1e5, 'POISON DART', { ignoreAir: false, push: 0 }); d.hit = true; }
                glitter(d.x, api.floorY - 10, 8, now, 40, '140,255,120'); api.shake?.(.45);   // 22 Dec: was 5 (a 70 px jolt); now about 6 px
            }
            darts = darts.filter(d => now < d.hitAt + 700);
            for (const v of vines) if (now >= v.nextTick && Math.abs(px - v.x) < VINE_R * .9) { v.nextTick = now + VINE_TICK; api.hurt(VINE_DMG, 1e5, 'POISON VINES', { ignoreAir: false, push: 0 }); }   // standing in them hurts; jumping clear of the ground does not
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
                if (forceNext === 'shot' && half && !twice && Math.abs(px - x) < 270 && now - start > 120) {   // V12.16: he ran straight at her: gone again (only once in a row)
                    twice = true; if (Math.random() < .55) { forceNext = null; begin('vanish', now); return; }
                }
                if (now >= nextAt && now >= flinchUntil) { twice = false; const f = forceNext; forceNext = null; begin(f || pick(now), now); }
                return;
            }
            if (state === 'stun') {
                if (elapsed >= STUN_MS) { set('idle', now); nextAt = now + 900; stunCoolUntil = now + STUN_COOL; api.status('She shakes it off.'); }
                return;
            }
            if (state === 'half') {   // V11.58: her half-health moment: she can't be hit while it plays; the voice line lands on the clip's own beat; then the fight carries on
                if (!halfSaid && elapsed >= HALF_VOICE_AT) { halfSaid = true; say('trouble', now, true); }
                if (elapsed >= HALF_MS) { set('idle', now); nextAt = now + 900; blinkReadyAt = now + 2500; stormReadyAt = now + 4000; }
                return;
            }
            if (state === 'hurt') {
                if (elapsed >= hurtDur) { set('idle', now); nextAt = Math.max(nextAt, now + (half ? 350 : 500)); }
                return;
            }
            if (state === 'vanish') {
                if (elapsed >= VANISH_MS - 300 && !fired) { fired = true; glitter(x, api.floorY - 170, 26, now, 70); }
                if (elapsed >= VANISH_MS) { set('gone', now); }
                return;
            }
            if (state === 'gone') {
                if (elapsed >= GONE_MS) {
                    pickReturn(px);   // V12.16: decided now, not before she left
                    const crossed = Math.sign(x - px) !== Math.sign(blinkTo - px);   // she came back on Olly's other side
                    api.setX(blinkTo); set('appear', now); glitter(blinkTo, api.floorY - 170, 24, now, 70); sfx('sophia-appear', .8);
                    if (crossed) say(behindCount++ === 0 ? 'behind' : (behindCount % 2 ? 'behind' : 'behindAgain'), now, true);
                }
                return;
            }
            if (state === 'appear') {
                if (elapsed >= APPEAR_MS) { set('idle', now); nextAt = now + 450; forceNext = 'shot'; blinkReadyAt = now + (half ? BLINK_COOLDOWN - 1200 : BLINK_COOLDOWN); api.status("She's back - and she's lining up a shot!"); }
                return;
            }
            if (state === 'storm') {
                while (dartSpawned < dartN && elapsed >= 1200 + dartSpawned * DART_GAP) {   // a new ring appears where Olly stands NOW, so he has to keep moving: left, right, left... however he dodges
                    if (dartSpawned === 0) { api.witness?.('sophia', 'storm'); sfx('sophia-storm', .85); }
                    darts.push({ x: Math.max(80, Math.min(api.W - 80, px + (Math.random() - .5) * 60)), born: now, hitAt: now + DART_WARN, done: false });
                    dartSpawned++;
                }
                if (elapsed >= stormEnd) { set('idle', now); resumeHover(now); nextAt = now + 1200; stormReadyAt = now + 9000; }
                return;
            }
            if (state === 'pixies') {
                if (elapsed < PIX_WARN && Math.random() < .5) glitter(x + (Math.random() - .5) * 160, api.floorY - 120 - Math.random() * 160, 1, now, 20, '255,230,140');   // the gather: gold motes drawn in round her
                const dir0 = px < x ? -1 : 1;
                while (pixSpawned < PIX_N && elapsed >= PIX_WARN + pixSpawned * PIX_GAP) {
                    const i = pixSpawned++;
                    pix.push({ x: x + dir0 * 40, vx: dir0 * PIX_SPEED * (.9 + .2 * ((i * 37) % 10) / 10), y0: PIX_BASE[i % PIX_BASE.length], amp: 55 + 20 * (i % 3), ph: i * 1.7, born: now, hit: false });
                    glitter(x + dir0 * 40, api.floorY - 190, 6, now, 30, '255,230,140');
                }
                const crouch = api.isCrouching?.(), air = api.isAirborne?.();
                const lo = air ? 110 : 0, hi = crouch ? 150 : 280;   // the heights Olly fills right now
                for (const p of pix) {
                    p.x += p.vx * dt;
                    if (!p.hit && Math.abs(p.x - px) < 34) {
                        const y = pixY(p, now);
                        if (y > lo - 10 && y < hi + 10 && !api.isDodging?.(now)) { p.hit = true; api.hurt(PIX_DMG, 1e5, 'PIXIE STING', { ignoreAir: true, push: 0 }); glitter(p.x, api.floorY - y, 8, now, 20, '255,230,140'); }
                    }
                }
                pix = pix.filter(p => p.x > -80 && p.x < api.W + 80);
                if (elapsed >= PIX_END) { set('idle', now); resumeHover(now); pix = []; nextAt = now + 1200; pixieReadyAt = now + PIX_COOL; }
                return;
            }
            const a = ATTACKS[state];
            if (a) {
                if (state === 'shot') maybeSwitch(now, elapsed);   // V12.16
                if ((state === 'shot' || state === 'heavy') && !bowSfx && !fired && elapsed >= Math.max(0, a.fireAt - BOW_RELEASE_AT / BOW_RATE)) { bowSfx = true; sfx('sophia-bow-draw', .85, BOW_RATE); }   // V11.78: the windup is shorter than the sound, so it plays a touch faster to keep the release on the shot
                if (state === 'electric' && !chargeSfx && !fired && elapsed >= a.fireAt - ZAP_AT) { chargeSfx = true; sfx('sophia-lightning-charge', .9); }
                if (!fired && elapsed >= a.fireAt) { fired = true; fireArrow(a, now); if (state === 'electric') boltFlash = now + 140; }
                if (elapsed >= a.end) { set('idle', now); resumeHover(now); nextAt = now + (half ? 650 : 750) - RECOV_EXTRA; }
            }
        },
        draw(c, now) {
            const x = api.getX(), px = api.playerX(), floorY = api.floorY, elapsed = now - start;
            if (!introSaid && now - introAt >= INTRO_PRE) { introSaid = true; say('intro', now, true); }   // half a second of quiet, then her line
            const faceRight = px > x, dir = faceRight ? 1 : -1;
            if (storm) drawStorm(c, storm.x, floorY, now, Math.min(1, (now - storm.born) / 350, Math.max(0, storm.until - now) / 500));
            for (const d of darts) {   // V11.72: the poison darts: yellow ring first, then the dart drops straight down onto it
                const gy = floorY - 20;
                if (!d.done) api.ring(c, d.x, DART_R, 'yellow', (now - d.born) / DART_WARN, false, now, DART_WARN);
                const t = (now - (d.hitAt - DART_FALL)) / DART_FALL;
                if (t > 0 && !d.done) {
                    const y = gy - (1 - Math.pow(t, 1.3)) * 640;   // V11.78: eases in gently so you can read the dart all the way down
                    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .7; c.drawImage(glowSprite('120,255,130'), d.x - 40, y - 40, 80, 80); c.restore();
                    if (dartImg.complete && dartImg.naturalWidth) { const w = 105, h = w * dartImg.naturalHeight / dartImg.naturalWidth; c.drawImage(dartImg, d.x - w / 2, y - h, w, h); }   // her own dart art (point DOWN), if she has sent it
                    else { c.save(); c.translate(d.x, y); c.rotate(Math.PI / 2); c.scale(1.2, 1.2); c.fillStyle = '#5fbf4f'; c.beginPath(); c.moveTo(18, 0); c.lineTo(-40, -4); c.lineTo(-40, 4); c.closePath(); c.fill(); c.fillStyle = '#d8f9a0'; c.fillRect(-50, -7, 12, 14); c.restore(); }   // placeholder dart
                }
                if (d.done) { const k = (now - d.hitAt) / 700; c.save(); c.globalAlpha = (1 - k) * .75; c.fillStyle = '#4fbf50'; c.beginPath(); c.ellipse(d.x, gy + 4, DART_R * (.5 + .5 * Math.min(1, k * 4)), 12, 0, 0, 7); c.fill(); c.restore(); }
            }
            if (state === 'pixies' && elapsed < PIX_WARN) api.ring(c, x, 190, 'yellow', elapsed / PIX_WARN, false, now, PIX_WARN);
            for (const p of pix) {   // the pixies: a gold glow, a bright core, two flapping wings and a short trail
                for (let k = 5; k >= 0; k--) {
                    const tt = now - k * 35, ty = floorY - pixY(p, tt), tx = p.x - p.vx * k * .035;
                    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (k ? .16 : .85) * (1 - k / 7); const r = k ? 18 - k * 1.8 : 40; c.drawImage(glowSprite('255,225,130'), tx - r, ty - r, r * 2, r * 2); c.restore();
                }
                const py = floorY - pixY(p, now), flap = Math.sin(now / 35 + p.ph * 9);
                c.save(); c.translate(p.x, py); c.fillStyle = 'rgba(255,255,255,.8)';
                for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 7, -4, 11, 5 + 4 * Math.abs(flap), sd * (.6 + .5 * flap), 0, Math.PI * 2); c.fill(); }
                c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(0, 0, 6.5, 0, Math.PI * 2); c.fill(); c.restore();
            }
            for (const v of vines) drawVines(c, v, floorY, now);
            for (const ar of arrows) if (ar.id === 'heavy') api.ring(c, ar.tx, VINE_R, 'yellow', (now - ar.born) / (ar.span / ATTACKS.heavy.speed * 1000), false, now, ar.span / ATTACKS.heavy.speed * 1000);   // V11.70: the yellow ring marks where the pink arrow will land
            const atk = ATTACKS[state];
            if (atk && !fired) {
                const p = (elapsed - (atk.fireAt - WARN_MS)) / WARN_MS;
                if (p >= 0 && p <= 1) {
                    const kind = atk.ring || (lane === 'high' ? 'duck' : 'pink');
                    if (p < .05) tut(kind);
                    api.ring(c, x, 200, kind, p, false, now, WARN_MS);
                    // the lane marker: a ghost of the arrow hovering at the height it's coming in
                    const pulse = .65 + .35 * Math.sin(now / 90);
                    const mx = state === 'electric' ? px - dir * 90 : state === 'shot' ? px - dir * 80 : x + dir * 190, my = floorY - LANE_Y[lane], ma = Math.min(1, p * 2);   // V11.31: the lightning marker sits where the arrow will LAND (on the floor near Olly), because it now flies straight first
                    if (state !== 'heavy') {   // V11.70: only a soft halo now - the ghost arrow that used to hover here looked like a second arrow, and was a different size
                        const g = c.createRadialGradient(mx, my, 0, mx, my, 70);
                        g.addColorStop(0, state === 'electric' ? `rgba(150,220,255,${.45 * ma * pulse})` : `rgba(255,190,110,${.45 * ma * pulse})`); g.addColorStop(1, 'rgba(255,190,110,0)');
                        c.fillStyle = g; c.beginPath(); c.arc(mx, my, 70, 0, Math.PI * 2); c.fill();
                    }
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
            if (state === 'stun') { ox += Math.sin(now / 240) * 7; tilt += Math.sin(now / 300) * .05; }   // dizzy sway, in place
            if (state === 'electric' && elapsed > 1500 && !fired) ox += (Math.random() - .5) * 9;
            if ((state === 'shot' || state === 'heavy' || state === 'electric') && now - firedAt < 260) { const k = (now - firedAt) / 260; ox -= dir * 18 * (1 - k) * (1 - k); }   // V11.70: a little kick back as the string lets go
            const arrowState = state === 'shot' || state === 'heavy' || state === 'electric';
            if (arrowState && !fired && clip === 'cfg_fly') tilt -= dir * .11 * Math.min(1, elapsed / ATTACKS[state].fireAt);   // V11.70: no draw clip any more, so she leans back as if pulling the string...
            if (arrowState && clip === 'cfg_fly' && now - firedAt < 260) tilt += dir * .07 * (1 - (now - firedAt) / 260);       // ...and snaps forward as the arrow leaves
            const fo = flyOffset(now);
            const brP = atlases[clip]?.frames?.length > 1 ? idx / (atlases[clip].frames.length - 1) : 0;   // 23 Dec: how far through a bridge clip she is
            const liftTarget = clip === 'cfg_fly' || clip === 'cfg_br_storm' || (clip === 'cfg_br_aimout' && state === 'idle') ? IDLE_LIFT + Math.sin(now / 420) * 5 : clip === 'cfg_br_aim' || clip === 'cfg_br_up' ? IDLE_LIFT * (1 - brP) : clip === 'cfg_br_aimout' ? IDLE_LIFT * brP : 0;   // V11.78: she now eases up into the hover (and settles back down) instead of jumping 24 px, so the change from a held pose to flying no longer looks like a flash
            liftNow += (liftTarget - liftNow) * Math.min(1, (now - liftAt) / 140); liftAt = now;
            const lift = liftNow;   // she hovers 24 px off the floor, bobbing gently; fo = the code-driven flying offset
            const alpha = alphaNow(now);
            let vanishDust = 0, vx = x;   // strength of the dust column round her: builds while she vanishes, fades as she reappears
            if (state === 'vanish') vanishDust = Math.min(1, elapsed / 500) * (elapsed > VANISH_MS - 300 ? Math.max(0, (VANISH_MS - elapsed) / 300) : 1);
            else if (state === 'appear') vanishDust = Math.max(0, 1 - elapsed / APPEAR_MS);
            if (hasFlyClip()) vanishDust *= .25;
            if (state === 'storm') vanishDust = Math.min(1, Math.max(0, (elapsed - 700) / 700)) * Math.min(1, Math.max(0, (stormEnd - elapsed) / 400)) * 0;   // V11.78: OFF. Her own dust-twirl clip already shows the storm; the code swirl on top looked confusing   // V11.70: while she twirls, a ring of the same pearly dust swirls round her too, so the cast shows dust the whole way   // V11.54: the flying clip does the vanishing now, so the code dust column is only a faint hint (set to 0 to remove it, 1 for the old look)
            const filter = '';   // V11.78: no flash or colour tint on a hit (always-true rule): the hurt animation does the talking
            c.save();
            if (vanishDust > 0) drawDustSwirl(c, vx, floorY, now, vanishDust, 95, 330, 'back');   // V11.31: the dust she vanishes into / appears out of, behind her...
            if (tilt || state === 'hurt') {
                c.translate(x, floorY - 20); c.rotate(tilt);
                if (state === 'hurt' && !hasHurtClip()) {   // no hurt clip yet: squash and recoil in code (wired so Scarlett's clip replaces it)
                    const k = Math.min(1, elapsed / hurtDur), pulse = (1 - k) * Math.abs(Math.sin(k * Math.PI * 3));
                    c.scale(1 + .09 * pulse, 1 - .11 * pulse);
                }
                c.translate(-x, -(floorY - 20));
            }
            // 22 Dec: EVERY change of clip now cross-fades (intro -> 3-2-1, 3-2-1 -> idle, idle -> windup, windup -> hurt ...). It used to fade only when the attack state changed,
            // so the intro-to-countdown switch popped. A hurt clip fades in fast (70 ms) so her reaction is instant; everything else takes 0.35 s.
            // The old pose stays fully solid while the new one fades in on top (no see-through dip in the middle), then the old one fades out at the very end.
            if (lastDrawn && lastDrawn[0] !== clip) { prevFrame = lastDrawn; prevAt = now; fadeMs = clip.startsWith('cfg_hurt') ? 70 : (clip.startsWith('cfg_br_') || lastDrawn[0].startsWith('cfg_br_')) ? 160 : 350; }   // bridge clips are drawn to match their neighbours, so they only need a short fade
            lastDrawn = [clip, idx];
            const xf = Math.min(1, (now - prevAt) / fadeMs), fading = prevFrame && xf < 1 && prevFrame[0] !== clip;
            if (fading) drawAtlas(c, prevFrame[0], prevFrame[1], x + ox + fo.dx, floorY - 20 - lift + fo.dy, faceRight ? 'right' : 'left', clipFace(prevFrame[0]), RS * fo.s, alpha * Math.min(1, (1 - xf) * 2.2), filter, null);
            const ok = alpha > 0 && drawAtlas(c, clip, idx, x + ox + fo.dx, floorY - 20 - lift + fo.dy, faceRight ? 'right' : 'left', clipFace(clip), RS * fo.s, alpha * (fading ? xf : 1), filter, null);
            if (!ok && alpha > 0 && state !== 'death' && cfgIdleStill.complete && cfgIdleStill.naturalWidth) {   // atlas still loading: her still picture, never a blob
                const h = 380, w = h * cfgIdleStill.naturalWidth / cfgIdleStill.naturalHeight;
                c.save(); c.globalAlpha = alpha; if (!faceRight) { c.translate(x * 2, 0); c.scale(-1, 1); }
                c.drawImage(cfgIdleStill, x - w / 2, floorY - 20 - h, w, h); c.restore();
            }
            c.restore();
            if (state === 'stun') {   // little stars circling her head (no flash): six pale-gold stars on a tilted ring
                for (let i = 0; i < 6; i++) { const a = now / 420 + i * Math.PI / 3, sx = x + Math.cos(a) * 70, sy = floorY - 300 + Math.sin(a) * 16; star(c, sx, sy, 9 + 3 * Math.sin(a), '255,232,140', Math.sin(a) > 0 ? 1 : .55); }
            }
            if (vanishDust > 0) drawDustSwirl(c, vx, floorY, now, vanishDust, 95, 330, 'front');   // ...and in front of her
            const [hbx, hby] = BOW_AT[state] || BOW_AT.shot, hx = x + ox + fo.dx + dir * hbx, hy = floorY - hby - lift + fo.dy;
            if (arrowState && !fired && elapsed > (state === 'heavy' && hasClip('cfg_br_up') ? BR_UP_MS : 600)) {   // V11.70: the ONE arrow you see before it flies: nocked in her hand (same art and size as the flying one). Nothing else is drawn as an arrow.
                const g = Math.min(1, (elapsed - (state === 'heavy' && hasClip('cfg_br_up') ? BR_UP_MS : 600)) / 500), col = state === 'electric' ? '150,215,255' : '255,130,210', R0 = 46 + 10 * Math.sin(now / 80);
                if (state !== 'shot') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .85 * g; c.drawImage(glowSprite(col), hx - R0, hy - R0, R0 * 2, R0 * 2); c.restore(); }
                if (clip !== 'cfg_aim') drawArrowShape(c, hx, hy, dir, state, now, g, 1.5, (tilt ? -tilt * dir : 0) + (clip === 'cfg_up' ? -.9 : 0));   // V11.71 (the pink arrow is nocked pointing up-and-forward because she holds the bow overhead): the plain/lightning draw clip already has the arrow nocked in her hand, so only the pink one is drawn by code
            }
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
            if (storm) dim = .22 * Math.min(1, (now - storm.born) / 350, Math.max(0, storm.until - now) / 500);   // V11.31: the arena dims a little while the storm rages, so the glowing dust stands out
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
