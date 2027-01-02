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

import { createStepIn } from '../engine/step-in.js?v=12330';
import { ZOMBIE_COUNTDOWN_PHASE_MS } from './zombie-goth.js?v=12330';   // V11.95: the shared countdown beat
const DIR = 'assets/level3/arabella';
const atlases = {};
const arena = new Image();
const chainTile = new Image();
const tomImg = new Image();   // Tom rides the goat (Scarlett, 24 Dec)
const goatImg = new Image();   // her goat, side-on and facing RIGHT (Scarlett to supply assets/level3/arabella/goat.png); a code-drawn goat stands in until then
let requested = false;
import { createRunes } from './arabella-runes.js?v=12330';
export function preloadArabella() {
    if (requested) return;
    requested = true;
    arena.src = 'assets/level3/arabella-arena.png';
    goatImg.src = `${DIR}/goat.png?v=12330`;
    tomImg.src = 'assets/characters/tom/tom-front.webp';
    chainTile.src = `${DIR}/chain-tile.png?v=12330`;   // 29 Dec: Scarlett's own chain picture (one repeating stretch of worn iron links)
    fetch(`${DIR}/atlas_data.json?v=12330`).then(r => r.json()).then(data => {
        boots.src = `${DIR}/boots.webp?v=12330`;
        for (const name of ['intro', 'hurt', 'walk', 'whip', 'omen', 'evil', 'trap', 'goatride', 'mutter']) {
            const d = data[name]; if (!d) continue;
            const sheets = d.sheets.map(s => { const img = new Image(); img.src = `${DIR}/${s.file}?v=12330`; return img; });
            atlases[name] = { sheets, frames: d.frames, ground: d.groundY || null };
        }
    }).catch(() => {});
}
// Each clip was filmed at a different size, so each gets its own scale (RS) to make her the same height in every clip.
// Her standing height on screen is about 470 px to her horns (Olly is 300). PROVISIONAL.
const SZ = 1.05;   // Scarlett 25 Dec: "she is too small" (was 1, became 1.2), 2 Jan: "too tall" (the tallest of all the bosses): now level with Ginger
const RS = { hurt: .50, walk: .42, intro: .41, whip: .65, omen: .69, evil: .49, trap: .46 / SZ, goatride: .42 / SZ, mutter: .77 / SZ };   // trap = Olly in the chains (his own height, so SZ is divided out), goatride = the goat with Tom (29 Dec)   // the redone Star Blast clip is filmed smaller: .69 makes her as tall as in the hurt clip
const SHIFT = { whip: 215 };   // the whip clip was filmed with her well off to one side: this puts her feet back where she stands (video pixels)
const BOOT = [-62, 61], BOOT_W = 91, BOOT_H = 79;   // the Star Blast clip has no feet: her own boots from the flinch clip go under it (video pixels; tools/fix_arabella_feet.py)
const boots = new Image();
// rows are [sheet, x, y, w, h, offX, offY]: sheet pixels are HALF-size, offsets are original video pixels from her boots.
function drawClip(c, name, index, x, floorY, flip, alpha = 1, sx = 1, sy = 1) {
    const pack = atlases[name];
    if (!pack || !pack.frames.length) return false;
    const n = pack.frames.length, i = Math.max(0, Math.min(n - 1, Math.floor(index))), f = pack.frames[i];
    const img = pack.sheets[f[0]];
    if (!img?.complete || !img.naturalWidth) return false;
    const rs = RS[name] * SZ, k = rs * 2;   // sheet pixel -> screen pixel
    let lift = pack.ground ? -pack.ground[i] * rs : 0;   // the intro's sitting frames sit ON the floor instead of floating
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.translate(Math.round(x), Math.round(floorY + lift));
    c.scale((flip ? -1 : 1) * sx, sy);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(img, f[1], f[2], f[3], f[4], Math.round((f[5] + (SHIFT[name] || 0)) * rs), Math.round(f[6] * rs), Math.round(f[3] * k), Math.round(f[4] * k));
    if (name === 'omen' && boots.complete && boots.naturalWidth) BOOT.forEach((bx, j) => c.drawImage(boots, 60 * j, 0, 60, 52, (bx - BOOT_W / 2) * rs, -BOOT_H * rs, BOOT_W * rs, BOOT_H * rs));
    c.restore();
    return true;
}

export function createArabella(api) {
    preloadArabella();
    const step = createStepIn(90), LUNGE = 145;   // LUNGE = how far she steps towards Olly as the whip comes round, so it still reaches him
    const runes = createRunes(api);
    // ---- Evil Olly (Scarlett, 23 Dec): she summons a red copy of Olly, built from Olly's own animations. His entrance is her possession clip.
    // He chases Olly and throws a pink-ring punch (interruptible: a punch from Olly interrupts it). Olly's punches hurt him (3 hits banish him), and if
    // nobody does he fades after EVIL_MS, so the fight cannot get stuck. He never appears while the Protection Runes are up.
    const SUMMON_CAST_MS = 1300, EVIL_FROM = 12, EVIL_TO = 56, EVIL_FPS = 12, EVIL_HP = 30, EVIL_PUNCH_DMG = 10, EVIL_PUNCH_REACH = 190;
    const EVIL_SPEED = 215, EVIL_WIND_MS = 560, EVIL_HIT_DMG = 7, EVIL_REACH = 150, EVIL_COOL_MS = 1100, EVIL_MS = 18000, EVIL_COOLDOWN = 16000;
    let evil = null, evilReadyAt = 0;
    // ---- Goat Charge (Scarlett, 23 Dec; red = heavy, cannot be interrupted, JUMP it or roll it): she whistles, her goat barges across the whole arena.
    // A red ring marks the lane at Olly's spot (it follows him, then locks), then the goat runs from one side to the other. It also barges Evil Olly.
    const GOAT_CAST_MS = 1400, GOAT_LOCK_FRAC = .7, GOAT_SPEED = 1150, GOAT_DMG = 14, GOAT_HIT_R = 85;
    let goatCalls = 0, goat = null, laneX = 0, goatDir = 1, goatHit = false, goatEvilHit = false;
    // ---- spoken intro (Scarlett picked option 1, 24 Dec): she says her line, THEN the 3-2-1. The fight screen asks for preIntroMs and calls beginIntro.
    const SPEECH_PRE = 500, SPEECH_VOICE = 2900, SPEECH_POST = 500, SPEECH_MS = SPEECH_PRE + SPEECH_VOICE + SPEECH_POST, SPEECH_LINE = 'Oh, good. A volunteer. We were running low.';
    let speechAt = -1e9;
    // ---- her voice lines (Scarlett's recordings, 24 Dec; files are assets/audio/sfx/arabella-*.mp3). At most one line every 7 s, never over her intro; a new line cuts off the last.
    const LINES = {
        stillTrying: ['arabella-still-trying', "Oh, darling, still trying."],
        predictable: ['arabella-predictable', 'How utterly predictable.'],
        feelBad: ['arabella-feel-bad', "I'd almost feel bad for you if I wasn't so terribly underwhelmed."],
        hardly: ['arabella-hardly-a-challenge', 'Honestly, this is hardly a challenge, is it?'],
        intellect: ['arabella-intellectual', 'I was hoping for a bit more intellectual stimulation.'],
        bore: ['arabella-dont-bore-me', "Don't bore me again."]
    };
    let lastLineAt = -1e9, lastHurt = 0;
    // ---- she can DODGE a punch (Scarlett, 24 Dec): when she is standing or walking (never mid-attack, never while shielded) and Olly's punch would land, she sometimes sidesteps.
    const DODGE_CHANCE = .28, DODGE_COOLDOWN = 2600, DODGE_MS = 240, DODGE_DIST = 120;
    let dodgeUntil = 0, dodgeReadyAt = 0, dodgeFrom = 0, dodgeTo = 0, dodgeStart = -1e9;
    api.preload?.([...Object.values(LINES).map(l => l[0]), 'arabella-demitrius-charge', 'arabella-whistle', 'arabella-had-enough', 'arabella-hurt-1', 'arabella-hurt-2', 'arabella-hurt-3', 'arabella-hurt-4']);
    function say(key, now, force = false) {
        if (!force && (now - lastLineAt < 7000 || now - speechAt < SPEECH_MS + 500)) return;
        lastLineAt = now; api.voice?.(LINES[key][0], 1);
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
    function drawGoat(c, gx, floorY, dir, now) {
        if (drawClip(c, 'goatride', (now / 1000 * 24) % 20, gx, floorY + 4, dir < 0)) {   // 29 Dec: Scarlett's clip of the goat galloping with Tom screaming on its back (one clean gallop cycle, 20 frames)
            c.save(); c.font = '700 22px "Cormorant Garamond", Georgia, serif'; c.textAlign = 'center'; c.fillStyle = '#fbeef6'; c.strokeStyle = 'rgba(20,10,28,.9)'; c.lineWidth = 4;
            const tx = gx - dir * 30 + Math.sin(now / 45) * 3, ty = floorY - 270; c.strokeText('AAAAAAAAH!', tx, ty); c.fillText('AAAAAAAAH!', tx, ty); c.restore();
            return;
        }
        drawGoatBody(c, gx, floorY, dir, now);
        // Tom is sat on its back, bouncing and screaming (a code-composited stand-in; he is a bubble of soot, so he just tilts about)
        c.save(); c.translate(gx - dir * 8, floorY - 188 - Math.abs(Math.sin(now / 70)) * 9); c.rotate(Math.sin(now / 55) * .25);
        if (tomImg.complete && tomImg.naturalWidth) c.drawImage(tomImg, -45, -40, 90, 80);
        c.restore();
        c.save(); c.font = '700 22px "Cormorant Garamond", Georgia, serif'; c.textAlign = 'center'; c.fillStyle = '#fbeef6'; c.strokeStyle = 'rgba(20,10,28,.9)'; c.lineWidth = 4;
        const tx = gx - dir * 10 + Math.sin(now / 45) * 3, ty = floorY - 262; c.strokeText('AAAAAAAAH!', tx, ty); c.fillText('AAAAAAAAH!', tx, ty); c.restore();
    }
    function drawGoatBody(c, gx, floorY, dir, now) {
        c.save(); c.translate(gx, floorY + 4); c.scale(dir, 1);
        const run = now / 70;
        if (goatImg.complete && goatImg.naturalWidth) {
            const h = 170, w = goatImg.naturalWidth * h / goatImg.naturalHeight;
            c.translate(0, -Math.abs(Math.sin(run)) * 8); c.drawImage(goatImg, -w / 2, -h, w, h);
        } else {   // stand-in goat: dark body, bone horns, red eyes
            c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 2, 80, 10, 0, 0, 6.283); c.fill();
            c.lineCap = 'round'; c.strokeStyle = '#1c1624'; c.lineWidth = 11;
            for (let i = 0; i < 4; i++) { const ph = run + (i < 2 ? 0 : Math.PI) + (i % 2) * .8, lx = (i % 2 ? 42 : -44); c.beginPath(); c.moveTo(lx, -70); c.lineTo(lx + Math.sin(ph) * 22, -8 - Math.max(0, Math.cos(ph)) * 16); c.stroke(); }
            c.translate(0, -Math.abs(Math.sin(run)) * 7);
            c.fillStyle = '#2a2232'; c.beginPath(); c.ellipse(0, -92, 72, 38, 0, 0, 6.283); c.fill();
            c.beginPath(); c.ellipse(76, -122, 30, 24, -.3, 0, 6.283); c.fill();   // head
            c.beginPath(); c.moveTo(66, -98); c.lineTo(86, -96); c.lineTo(78, -72); c.closePath(); c.fill();   // beard
            c.strokeStyle = '#e8dcc4'; c.lineWidth = 6; c.beginPath(); c.moveTo(72, -140); c.quadraticCurveTo(58, -176, 82, -178); c.moveTo(86, -140); c.quadraticCurveTo(100, -176, 122, -166); c.stroke();   // horns
            c.fillStyle = '#ff2a4a'; c.shadowColor = '#ff2a4a'; c.shadowBlur = 10; c.beginPath(); c.arc(90, -128, 4, 0, 6.283); c.fill(); c.shadowBlur = 0;
            c.strokeStyle = '#1c1624'; c.lineWidth = 8; c.beginPath(); c.moveTo(-70, -108); c.lineTo(-86, -122); c.stroke();   // tail
        }
        c.restore();
    }
    function burstEvil(now) { for (let i = 0; i < 24; i++) sparks.push({ x: evil.x + (Math.random() - .5) * 90, y: api.floorY - 40 - Math.random() * 240, vx: (Math.random() - .5) * 260, vy: -60 - Math.random() * 200, born: now, life: 500 + Math.random() * 500, r: 2 + Math.random() * 3, purple: false }); }
    let shield = false, ritualReadyAt = 0;   // shield = Protection Runes are up: she cannot be hurt until all three are broken
    // ---- timings (frame numbers are the packed 12 fps frames of each clip) ----
    const INTRO_MS = 3000;                                   // her intro clip is stretched over the 3-2-1
    const WALK_FPS = 12, WALK_FROM = 12, WALK_LOOP = 10, WALK_SPEED = 150;   // pictures 12-21 are one full stride. 0-4 show her getting up off the floor and must never be in the loop
                      // she is a slow, deliberate walker. PROVISIONAL
    const HURT_FPS = 12, HURT_FROM = 2, HURT_TO = 20;        // the flinch: frames 2-20 of the hurt clip (about 0.9 s)
    // Whip Crack (pink, standard: a hit before the crack interrupts it): whip clip frames 0-33 at 24 fps
    const CRACK_FPS = 12, CRACK_END = 33, CRACK_HIT = 27, CRACK_DMG = 12, CRACK_REACH = 340;
    // Whip Spin (red, heavy: cannot be interrupted, dodge or jump it): the whole whip clip at 16 fps. The wind-up is about 2 s,
    // the tornado frames 36-70 are the dangerous part.
    const SPIN_FPS = 12, SPIN_FROM = 34, SPIN_TO = 70, SPIN_DMG = 9, SPIN_TICK = 520, SPIN_R = 270;
    // Star Blast (purple, special): omen frames 16-72 at 13 fps. A star glows over her head, bursts, then she pushes her hand out toward Olly.
    // The blast itself is only a push forward (it does no damage: it is not aimed AT him). The push is what opens the ground: CHAINS rise at the spot the purple
    // ring marked, which tracks Olly until frame LOCK_IDX and then stays put, so he can step out of it. Caught in the ring he is held in place (not knocked down)
    // for up to TRAP_MS; every punch loosens them by MASH_STEP. (Scarlett, 23 Dec. The chains are a code-drawn stand-in until her chains clip arrives.)
    const OMEN_FROM = 16, OMEN_FPS = 12, OMEN_BURST = 52, OMEN_END = 72, LOCK_IDX = 47, CHAIN_IDX = 57;   // frames of her redone 23 Dec clip: star appears ~19, bursts ~39, hand pushes out 51-63
    const CHAIN_R = 130, TRAP_MS = 2200, MASH_STEP = 320, CHAIN_DMG = 6, CHAIN_UP_MS = 260, CHAIN_SINK_MS = 350, CHAIN_MISS_MS = 800;
    const HAND_Y = Math.round(270 * SZ), CHEST_Y = 170;   // px above the floor: her raised hand in the Star Blast clip, and Olly's chest
    const RITUAL_CAST_MS = 1500, RITUAL_FROM = 17, RITUAL_TO = 38, RITUAL_COOLDOWN = 14000, STAGGER_MS = 2200;
    let state = 'intro', start = 0, nextAt = 0, hitDone = false, last = null, face = 'left', walking = false;
    let hurtAt = 0, hurtDir = 1, tickAt = 0, deathStart = 0, enraged = false;
    let askedPink = false, askedRed = false, askedPurple = false, sparks = [];
    let mutterUntil = 0, trapT0 = 0, escStart = 0, escUntil = 0, trapRight = true, nowRef = 0;   // 29 Dec: Scarlett's clip of Olly caught in the chains: catch, struggle loop, escape
    let chainX = 0, chainAt = 0, trapUntil = 0, chainEnd = 0;   // chainAt = when the chains came up, chainEnd = when they started to sink back (0 while still up)
    const clampX = v => Math.max(200, Math.min(api.W - 200, v));
    const dirOf = () => face === 'right' ? 1 : -1;
    function set(s, now) { state = s; start = now; hitDone = false; tickAt = 0; }
    function toIdle(now, wait = 900) { set('idle', now); const gap = Math.abs(api.playerX() - api.getX()); walking = gap > 320 || gap < 230; nextAt = now + wait * (enraged ? .7 : 1); }
    let caught = false;   // V12.00: the chains have just caught him
    function pick(near) {
        // close up she prefers the whips; from afar the Star Blast and the goat. Never the same attack twice in a row.
        // V12.00: she also reads Olly's habits (js/engine/olly-reader.js)
        const o = api.olly, w = near ? { crack: 1.5, spin: 1.2, blast: 1, goat: .8 } : { crack: .3, spin: .2, blast: 3, goat: 1.6 };
        if (near && (o.punches(3500) >= 3 || o.nearFor() > 3000)) w.spin *= 2.2;   // in her face: the whole whip comes round
        if (o.stillFor() > 1300) { w.blast *= 2; w.goat *= 1.5; }                  // rooted to the spot: chains or goat
        if (o.dodges(5000) + o.jumps(5000) >= 3) { w.spin *= near ? 1.7 : 1; w.crack *= .6; }   // hopping about: the spin lasts longer than one hop
        if (caught) { w.goat *= 4; caught = false; }                               // straight after the chains, the goat
        w[last] = 0;
        if (!shield && !evil && performance.now() >= evilReadyAt && Math.random() < .15 + (o.tired() ? .35 : 0) + (o.nearFor() > 1800 ? .25 : 0) + (o.farFor() > 1500 ? .15 : 0)) { last = 'summon'; return 'summon'; }   // Evil Olly
        if (enraged && !shield && !evil && performance.now() >= ritualReadyAt && Math.random() < .35 + (o.punches(4000) >= 2 ? .35 : 0) - (o.tired() ? .15 : 0)) { last = 'ritual'; return 'ritual'; }   // after half health: sometimes the Protection Runes
        const id = o.choose(w);
        last = id; return id;
    }
    function begin(id, now) {
        if (id === 'goat') { if (!askedRed) { askedRed = true; api.queueRingTutorial('red'); } api.status('Arabella calls for her goat... something with horns is on its way. JUMP it!'); goatCalls++; if (goatCalls % 2) { lastLineAt = now; api.voice?.('arabella-demitrius-charge', 1); } else { api.sfx('arabella-whistle', .8, 1); say('hardly', now + 600); } laneX = api.playerX(); set('goat', now); goat = null; return; }
        if (id === 'summon') { if (!askedPurple) { askedPurple = true; api.queueRingTutorial('purple'); } api.status('Arabella raises her hand... something is being summoned.'); api.sfx('moth-veil', .6, .5); set('summon', now); return; }
        if (id === 'ritual') { if (!askedPurple) { askedPurple = true; api.queueRingTutorial('purple'); } api.status('Arabella chants... she is about to protect herself!'); api.sfx('moth-veil', .6, .6); set('ritual', now); return; }
        if (id === 'crack') { if (!askedPink) { askedPink = true; api.queueRingTutorial('pink'); } api.status('Arabella flicks her whip... DODGE or hit her first!'); }
        else if (id === 'spin') { if (!askedRed) { askedRed = true; api.queueRingTutorial('red'); } api.status('She starts to spin... get out of the red ring, or jump it!'); api.sfx('olly-heavy-attack', .3, 1.4); }
        else { if (!askedPurple) { askedPurple = true; api.queueRingTutorial('purple'); } api.status('The star glows round her... get out of the purple ring before the chains come up!'); chainX = api.playerX(); }
        set(id, now);
    }
    function endRunes(now, why) {   // all three broken (she reels, wide open) or the runes timed out (she carries on)
        shield = false; ritualReadyAt = performance.now() + RITUAL_COOLDOWN; api.loopSfx?.('arabella-incantation', false);
        if (why === 'broken') { say('stillTrying', now); releaseChains(now); hurtAt = now; set('idle', now); nextAt = now + STAGGER_MS; api.status('The runes shatter! She reels. HIT HER!'); api.shake?.(.35); }
        else api.status('The runes fizzle out on their own. She looks smug.');
    }
    // V12.16: SHE GIVES ORDERS. She sends for Evil Olly when it suits her (Olly is out of breath, in her face, or hiding), not on a coin toss. He walks round to Olly's
    // other side so the two of them have him in the middle, and they take turns: he never swings while her whip is on its way, and the moment he has swung, or while Olly
    // is busy punching him, she goes.
    const herTurn = () => state === 'spin' || (state === 'crack' && !hitDone) || goat || trapUntil;
    function yourGo(now, ms) { if (state === 'idle' && !shield) nextAt = Math.min(nextAt, now + ms); }
    function updateEvil(dt, now, ax, px) {
        if (!evil) return;
        const e = evil; e.face = px < e.x ? 'left' : 'right';
        if (e.phase === 'enter') {
            if (now - e.t0 >= (EVIL_TO - EVIL_FROM) / EVIL_FPS * 1000) { e.phase = 'fight'; e.until = now + EVIL_MS; e.cool = now + 500; api.status('EVIL OLLY! He is a copy of you. Punch him three times to banish him.'); }
            return;
        }
        if (e.phase === 'fade') { if (now - e.t0 > 700) { evil = null; evilReadyAt = performance.now() + EVIL_COOLDOWN; } return; }
        if (now >= e.until) { e.phase = 'fade'; e.t0 = now; burstEvil(now); api.status('Evil Olly gets bored and fades. Cheeky.'); return; }
        const d = px - e.x, adist = Math.abs(d);
        if (e.wind) {
            if (now - e.wind >= EVIL_WIND_MS) {
                const safe = api.isAirborne?.() || api.isDodging(now);
                if (adist <= EVIL_REACH && !safe) api.hurtDirect(EVIL_HIT_DMG, 'EVIL OLLY');
                e.wind = 0; e.cool = now + EVIL_COOL_MS * (api.olly.tired() ? .55 : 1); e.strikeAt = now; yourGo(now, 250);
            }
            return;
        }
        if (now < e.cool || now - e.hurtAt < 330) return;
        const far = Math.sign(px - ax) || 1, spot = px + far * 105, flank = spot > 130 && spot < api.W - 130 && (e.x - px) * far < 0 && Math.abs(ax - px) < 520;   // he is on her side of Olly: he walks through to the other one
        e.moving = flank || adist > 120;
        if (flank) { const dir = Math.sign(spot - e.x); e.face = dir < 0 ? 'left' : 'right'; e.x += dir * Math.min(Math.abs(spot - e.x), EVIL_SPEED * 1.25 * dt); }
        else if (adist > 120) e.x = Math.max(120, Math.min(api.W - 120, e.x + Math.sign(d) * EVIL_SPEED * dt));
        else if (!herTurn()) e.wind = now;
    }
    function drawEvil(c, now) {
        const e = evil; if (!e) return;
        const floorY = api.floorY, flip = e.face === 'left';
        if (e.phase === 'enter') { const idx = EVIL_FROM + (now - e.t0) / 1000 * EVIL_FPS; drawClip(c, 'evil', Math.min(EVIL_TO, idx), e.x, floorY, false); return; }
        const fade = e.phase === 'fade' ? Math.max(0, 1 - (now - e.t0) / 700) : 1;
        let kind = 'idle', p = 0;
        if (e.phase === 'fight') {
            if (now - e.hurtAt < 330) { kind = 'hurt'; p = (now - e.hurtAt) / 330; }
            else if (e.wind) { kind = 'idle'; }
            else if (now - e.strikeAt < 340) { kind = 'punch'; p = (now - e.strikeAt) / 340; }
            else if (now >= e.cool && e.moving) { kind = 'walk'; p = now / 1000; }
        }
        if (e.wind) api.ring(c, e.x + (flip ? -70 : 70), 150, 'pink', Math.min(1, (now - e.wind) / EVIL_WIND_MS), false, now, EVIL_WIND_MS);
        api.drawOllyCopy?.(c, e.x, kind, p, e.face, fade);
        if (e.phase === 'fight') {   // his own little health bar (no numbers)
            c.save(); const bx = e.x - 42, by = floorY - 340; c.fillStyle = 'rgba(20,6,12,.75)'; c.fillRect(bx - 2, by - 2, 88, 10);
            c.fillStyle = '#e0173f'; c.fillRect(bx, by, 84 * Math.max(0, e.hp / EVIL_HP), 6); c.restore();
        }
    }
    const ESC_MS = 700;
    function releaseChains(now) { if (trapUntil) { trapUntil = 0; escStart = now; escUntil = now + ESC_MS; api.stunPlayer(ESC_MS); } if (chainAt && !chainEnd) chainEnd = now; }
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
    // 29 Dec: while Olly is held, chains are drawn in code from the floor star (the clip's own star is cut out) up to his waist and ankles, pulling him down: they go tight and shake while he struggles
    function drawTautChains(c, now, floorY, k) {
        const ox = api.playerX(), e = now - trapT0, pull = Math.min(1, e / 1250), shake = e > 1250 ? 1 : 0;
        c.save(); c.fillStyle = 'rgba(8,2,10,.7)'; c.beginPath(); c.ellipse(chainX, floorY + 4, CHAIN_R * 1.05, 17, 0, 0, Math.PI * 2); c.fill();
        const anchors = [[-1, 0, -130], [1, 0, -132], [-1, 1, -26], [1, 1, -30]];   // [side of the star, 0 = waist 1 = ankles, height of his body it grips]
        for (const [side, , hy] of anchors) {
            const sx = chainX + side * CHAIN_R * .95, sy = floorY + 6, tx = ox + side * 12, ty = floorY + hy * Math.min(1, pull * 1.4 + .05);
            const SEG = 5, TH = 22, k = TH / 96, tw = 133 * k;   // her chain picture drawn TH px thick, in SEG straight pieces so a slack chain can sag
            let run = 0;
            for (let q = 0; q < SEG; q++) {
                const pt = u => { const sag = (1 - pull * .9) * Math.sin(u * Math.PI) * 26 * .6, j = shake * Math.sin(now / 55 + u * 9 + side) * 3; return [sx + (tx - sx) * u + j, sy + (ty - sy) * u + sag + j]; };
                const [ax, ay] = pt(q / SEG), [bx, by] = pt((q + 1) / SEG), L = Math.hypot(bx - ax, by - ay);
                c.save(); c.translate(ax, ay); c.rotate(Math.atan2(by - ay, bx - ax));
                if (chainTile.complete && chainTile.naturalWidth) { c.beginPath(); c.rect(0, -TH / 2 - 2, L + 1, TH + 4); c.clip(); for (let x = -(run % tw); x < L; x += tw) c.drawImage(chainTile, x, -TH / 2, tw + .5, TH); }
                else { c.fillStyle = '#1a141f'; c.fillRect(0, -TH / 3, L, TH / 1.5); }   // picture missing: a dark bar
                c.restore(); run += L;
            }
        }
        c.restore();
    }
    function drawChains(c, now, floorY) {
        if (!chainAt) return;
        const up = Math.min(1, (now - chainAt) / CHAIN_UP_MS), down = chainEnd ? Math.min(1, (now - chainEnd) / CHAIN_SINK_MS) : 0, k = up * (1 - down);
        if (k <= 0) return;
        const H = 300 * k, cx = trapUntil ? api.playerX() : chainX;
        if (trapUntil) { drawTautChains(c, now, floorY, k); return; }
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
        // V11.95: no countdown timing of her own - she uses the shared 3-2-1-FIGHT; her intro clip plays at normal speed and ends as FIGHT! lands.
        hurtSfx() {   // her own hurt sounds (one of four, never the same twice in a row)
            let n; do { n = 1 + Math.floor(Math.random() * 4); } while (n === lastHurt);
            lastHurt = n; api.sfx('arabella-hurt-' + n, .85, 1);
        },
        hidesOlly: () => !!trapUntil || nowRef < escUntil,   // his sprite is swapped for the chains clip while he is held (and for the short escape)
        bowBusy: () => shield,   // 25 Dec: while her runes float, the bow keys belong to the runes
        untargetable: now => state === 'death' || shield || now < dodgeUntil,
        consumePunch(now) {
   // the fight screen asks every foe this when Olly punches. While he is chained, a punch loosens them (like breaking Devil's Fingers' grab)
            if (!trapUntil || now >= trapUntil) return false;
            trapUntil -= MASH_STEP;
            if (now >= trapUntil) { api.status('You break free!'); releaseChains(now); } else api.stunPlayer(trapUntil - now);
            api.sfx('chain-rattle', .6, 1.1);
            return true;
        },
        onPunch(now) {   // every real punch
            const pxx = api.playerX(), ax = api.getX();
            if (state === 'idle' && !shield && now >= dodgeReadyAt && now >= dodgeUntil && !trapUntil && Math.abs(pxx - ax) <= 330 && Math.random() < DODGE_CHANCE + (api.olly.punches(4000) >= 3 ? .2 : 0)) {   // she sidesteps the punch
                dodgeReadyAt = now + DODGE_COOLDOWN; dodgeUntil = now + 60; dodgeFrom = ax;
                dodgeTo = clampX(ax + (ax >= pxx ? 1 : -1) * DODGE_DIST); if (Math.abs(dodgeTo - pxx) < 200) dodgeTo = clampX(ax - (ax >= pxx ? 1 : -1) * DODGE_DIST);
                dodgeStart = now; nextAt = enraged ? now + 350 : Math.max(nextAt, now + 500); say(Math.random() < .5 ? 'intellect' : 'bore', now);   // her dodge lines (Scarlett)
                setTimeout(() => api.status('Arabella sidesteps your punch. How rude.'), 0);
            }
            // every real punch: breaks a rune standing beside Olly, or hurts Evil Olly
            runes.punch(now);
            const px = api.playerX();
            if (evil && evil.phase === 'fight' && Math.abs(px - evil.x) <= EVIL_PUNCH_REACH) {
                evil.hp -= EVIL_PUNCH_DMG; evil.hurtAt = now; yourGo(now, 450); evil.x = Math.max(120, Math.min(api.W - 120, evil.x + (evil.x >= px ? 1 : -1) * 46));
                if (evil.wind) { evil.wind = 0; api.status('Interrupted! Evil Olly gets to feel it himself.'); }
                api.sfx('olly-hurt', .5, .8);
                if (evil.hp <= 0) { say('stillTrying', now); evil.phase = 'fade'; evil.t0 = now; burstEvil(now); api.status('Evil Olly is banished. Rude of him to turn up.'); }
            }
        },
        stop() { evil = null; goat = null; runes.cleanup(); shield = false; api.loopSfx?.('arabella-incantation', false); },
        onDodge(now) { if (state !== 'idle' && Math.random() < .5) say('predictable', now); },   // Olly rolled out of her attack
        onHalf(now) { enraged = true; lastLineAt = now; api.voice?.('arabella-had-enough', 1);   // her half-health line (cuts off any other line)
            api.status('Arabella has had enough of being polite.'); },
        onHit(now, heavy) {
            hurtAt = now; hurtDir = api.getX() >= api.playerX() ? 1 : -1;
            if (state === 'crack' && !hitDone && (now - start) / 1000 * CRACK_FPS < CRACK_HIT) { api.status('Interrupted!'); toIdle(now, 1200); return; }   // pink: a hit before the crack interrupts it; red (spin) and purple (blast) do not
            if (state === 'idle') { nextAt = Math.max(nextAt, now + 500); api.setX(clampX(api.getX() + hurtDir * 22)); }
        },
        start(now) { set('intro', now); api.setX(api.W - 330); face = 'left'; },
        ready(now) { toIdle(now, 700); },
        die(now) { evil = null; goat = null; runes.cleanup(); shield = false; api.loopSfx?.('arabella-incantation', false); releaseChains(now); set('death', now); deathStart = now; api.status('Arabella sinks to her knees. Typical.'); return 2600; },
        update(dt, now) {
            nowRef = now;
            const x = api.getX(), px = api.playerX(), elapsed = now - start;
            updateEvil(dt, now, x, px);
            if (now - dodgeStart < DODGE_MS && state === 'idle') { api.setX(dodgeFrom + (dodgeTo - dodgeFrom) * Math.min(1, (now - dodgeStart) / DODGE_MS)); return; }
            runes.update(dt, now);
            if (state === 'goat') {
                face = px < x ? 'left' : 'right';
                if (!goat) {
                    if (elapsed < GOAT_CAST_MS * GOAT_LOCK_FRAC) laneX = Math.max(100, Math.min(api.W - 100, px));   // the red ring follows Olly, then locks
                    if (Math.random() < dt * 14) sparks.push({ x: x + (face === 'left' ? -30 : 30), y: api.floorY - 390 - Math.random() * 40, vx: (Math.random() - .5) * 60, vy: -60, born: now, life: 700, r: 4, purple: true });   // whistle notes
                    if (elapsed >= GOAT_CAST_MS) { goatDir = Math.random() < .7 ? (px < x ? 1 : -1) : (px < x ? -1 : 1);   // V12.00: usually from BEHIND him, while he is watching her
                        goat = { x: goatDir > 0 ? -160 : api.W + 160 }; goatHit = goatEvilHit = false; api.sfx('arabella-goat', .9, 1); api.shake?.(.2); }
                } else {
                    goat.x += goatDir * GOAT_SPEED * dt; api.shake?.(.05);
                    if (!goatHit && Math.abs(goat.x - px) < GOAT_HIT_R) {
                        goatHit = true;
                        if (api.isAirborne?.() || api.isDodging(now)) api.status('You hop the goat. It looks offended.');
                        else api.hurtDirect(GOAT_DMG, 'GOAT CHARGE');
                    }
                    if (evil && evil.phase === 'fight' && !goatEvilHit && Math.abs(goat.x - evil.x) < GOAT_HIT_R) {   // the goat does not check who it is barging
                        goatEvilHit = true; evil.hp -= 15; evil.hurtAt = now; evil.wind = 0; evil.x = Math.max(120, Math.min(api.W - 120, evil.x + goatDir * 90)); api.status('The goat barges Evil Olly. Marvellous.');
                        if (evil.hp <= 0) { evil.phase = 'fade'; evil.t0 = now; burstEvil(now); }
                    }
                    if ((goatDir > 0 && goat.x > api.W + 200) || (goatDir < 0 && goat.x < -200)) { goat = null; toIdle(now, 1200); }
                }
                return;
            }
            if (state === 'summon') {
                face = px < x ? 'left' : 'right';
                if (elapsed >= SUMMON_CAST_MS) {
                    let ex = px < api.W / 2 ? px + 440 : px - 440; if (Math.abs(ex - x) < 200) ex = x < api.W / 2 ? x + 420 : x - 420;
                    evil = { x: Math.max(160, Math.min(api.W - 160, ex)), phase: 'enter', t0: now, hp: EVIL_HP, hurtAt: 0, wind: 0, cool: 0, strikeAt: 0, face: 'left' };
                    toIdle(now, api.olly.tired() ? 550 : 900);
                }
                return;
            }
            if (state === 'ritual') {
                face = px < x ? 'left' : 'right';
                if (elapsed >= RITUAL_CAST_MS) { shield = true; mutterUntil = now + 3000; runes.spawn(now, endRunes); api.loopSfx?.('arabella-incantation', true, .7); api.status('PROTECTION RUNES! She cannot be hurt until all three are broken. Shoot them (hold left-click, LT/RT or F, then let go) or punch the ones near you.'); toIdle(now, 600); }
                return;
            }
            if (trapUntil && now >= trapUntil) { api.status('The chains give up and sink away.'); releaseChains(now); }   // the chains ran out of time
            if (chainAt && chainEnd && now - chainEnd > CHAIN_SINK_MS) { chainAt = 0; chainEnd = 0; }
            if (chainAt && !chainEnd && !trapUntil && now - chainAt > CHAIN_MISS_MS) chainEnd = now;   // Olly was clear of them: they sink back after a moment
            sparks = sparks.filter(s => now - s.born < s.life);
            for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; }
            if (state === 'intro' || state === 'death') { face = px < x ? 'left' : 'right'; return; }
            if (state === 'idle' || state === 'crack') face = px < x ? 'left' : 'right';
            if (state === 'idle' && shield && now < mutterUntil) { walking = false; return; }   // 29 Dec: the runes are up, so she plants her feet and mutters for the first 3 s (Scarlett's muttering clip), then carries on as before
            if (state === 'idle') {
                // she walks up to striking distance (230-320 px); you cannot hide at the far wall
                const d = px - x, want = Math.abs(d) > 320 ? Math.sign(d) : Math.abs(d) < 230 ? -Math.sign(d) : 0;
                walking = want !== 0;
                api.setX(clampX(x + want * (Math.abs(d) > 520 ? WALK_SPEED * 1.5 : WALK_SPEED) * dt));
                if (evil && evil.wind) return;   // V12.16: she lets Evil Olly finish his swing first
                if (now >= nextAt && (Math.abs(d) <= 340 || now >= nextAt + 1800)) begin(pick(Math.abs(d) < 400), now);
                return;
            }
            walking = false;
            if (state === 'crack') {
                const idx = elapsed / 1000 * CRACK_FPS;
                if (idx >= CRACK_HIT && !hitDone) { hitDone = true; api.hurt(CRACK_DMG, CRACK_REACH, 'WHIP CRACK', { push: 46 }); api.shake?.(.2); }
                if (idx >= CRACK_END) toIdle(now, api.olly.tired() ? 600 : 1000);   // V12.00: she presses him while he is out of breath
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
                if (idx < LOCK_IDX) chainX = Math.max(160, Math.min(api.W - 160, px + Math.max(-130, Math.min(130, api.olly.speed() * .4))));   // the spot follows Olly until it locks (V12.00: a little ahead of him if he is running)
                if (idx >= CHAIN_IDX && !hitDone) {   // her hand pushes forward: the ground opens
                    hitDone = true; chainAt = now; chainEnd = 0; api.shake?.(.4); api.sfx('chain-drop', .8, 1);
                    const safe = api.isAirborne?.() || api.isDodging(now);
                    if (Math.abs(px - chainX) <= CHAIN_R && !safe) {
                        caught = true; say('feelBad', now); trapUntil = now + TRAP_MS; trapT0 = now; trapRight = api.getX() > px; api.stunPlayer(TRAP_MS); api.hurtDirect(CHAIN_DMG, 'CHAINS');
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
            if (state === 'goat' && !goat) {   // the red ring marks Olly's spot and a dashed lane shows the goat's route
                const pr = Math.min(1, elapsed / GOAT_CAST_MS);
                api.ring(c, laneX, 120, 'red', pr, false, now, GOAT_CAST_MS);
                c.save(); c.strokeStyle = `rgba(255,50,80,${.25 + .35 * pr})`; c.lineWidth = 6; c.setLineDash([22, 16]); c.beginPath(); c.moveTo(40, floorY + 10); c.lineTo(api.W - 40, floorY + 10); c.stroke(); c.restore();
            }
            // the hit reaction: a jolt away from Olly and a squash, no flash
            const hp_ = Math.max(0, Math.min(1, (now - hurtAt) / 600)), hurtOn = hurtAt && hp_ < 1 && state !== 'death';
            const jolt = hurtOn ? hurtDir * 14 * Math.pow(1 - hp_, 2) : 0;
            const sq = hurtOn ? Math.sin(Math.PI * Math.min(1, hp_ * 1.6)) : 0, sqx = 1 + .07 * sq, sqy = 1 - .08 * sq;
            let ok = true;
            const lunge = step.at(now, 'her', 0, state === 'crack' && elapsed / 1000 * CRACK_FPS > 13 ? LUNGE : 0) * (face === 'right' ? 1 : -1);
            const standing = dy => { const k = now / 150 % 18; return drawClip(c, 'whip', k < 9 ? k : 18 - k, x + lunge, floorY + dy, face === 'right'); };   // standing: the calm start of her whip clip, which has her whole boots
            const flipNativeRight = face === 'left';      // walk, hurt and omen are drawn facing RIGHT
            if (state === 'intro') ok = drawClip(c, 'intro', Math.min(1, Math.max(0, elapsed - (4 * ZOMBIE_COUNTDOWN_PHASE_MS - INTRO_MS)) / INTRO_MS) * 30.99, x, floorY, flipNativeRight);
            else if (state === 'crack') ok = drawClip(c, 'whip', Math.min(CRACK_END, elapsed / 1000 * CRACK_FPS), x + jolt + lunge, floorY, face === 'right');   // the whip arcs to the LEFT in the clip
            else if (state === 'spin') ok = drawClip(c, 'whip', Math.min(72, elapsed / 1000 * SPIN_FPS), x, floorY, face === 'right');
            else if (state === 'goat') ok = standing(0);   // standing and whistling (an existing pose until she makes a clip)
            else if (state === 'summon') ok = drawClip(c, 'omen', RITUAL_FROM + Math.min(1, elapsed / SUMMON_CAST_MS) * (RITUAL_TO - RITUAL_FROM), x, floorY, flipNativeRight);
            else if (state === 'ritual') ok = drawClip(c, 'omen', RITUAL_FROM + Math.min(1, elapsed / RITUAL_CAST_MS) * (RITUAL_TO - RITUAL_FROM), x, floorY, flipNativeRight);
            else if (state === 'blast') ok = drawClip(c, 'omen', Math.min(72, OMEN_FROM + elapsed / 1000 * OMEN_FPS), x, floorY, flipNativeRight);
            else if (state === 'death') {   // no death clip: she flinches, holds her pose and slowly fades while the defeat cutscene card is prepared
                const q = (now - deathStart) / 2600;
                ok = drawClip(c, 'hurt', Math.min(20, HURT_FROM + (now - deathStart) / 1000 * HURT_FPS), x, floorY + q * 18, flipNativeRight, 1 - Math.max(0, (q - .45) / .55));
            } else if (hurtOn && hurtAt >= start) ok = drawClip(c, 'hurt', Math.min(HURT_TO, HURT_FROM + (now - hurtAt) / 1000 * HURT_FPS), x + jolt + lunge, floorY, flipNativeRight, 1, sqx, sqy);
            else if (walking) ok = drawClip(c, 'walk', WALK_FROM + (now / 1000 * WALK_FPS) % WALK_LOOP, x + lunge, floorY, flipNativeRight);
            else if (shield && state === 'idle' && atlases.mutter) ok = drawClip(c, 'mutter', (now / 1000 * 12) % atlases.mutter.frames.length, x, floorY, flipNativeRight);   // 29 Dec: while her runes are up and she stands still, she mutters (Scarlett's clip, one sway looped)
            else ok = standing(0);
            if (!ok) { c.fillStyle = 'rgba(150,20,50,.4)'; c.beginPath(); c.ellipse(x, floorY - 200, 100, 200, 0, 0, Math.PI * 2); c.fill(); }   // art still loading: a red stand-in, never a blank screen
            // the Star Blast beam (simple code effect on top of her clip): a red-purple bolt along the floor from her hand
            if (state === 'blast') {
                const idx = OMEN_FROM + elapsed / 1000 * OMEN_FPS;
                if (idx >= OMEN_BURST - 1 && idx <= OMEN_END + 3) {
                    const reach = Math.max(260, Math.min(760, Math.abs(chainX - x))), q = Math.min(1, (idx - OMEN_BURST + 1) / 12), L = reach * Math.min(1, q * 2.2);
                    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, 1 - q * .85);
                    // the bolt leaves her HAND (about 300 px up, level with Olly's head) and slopes down to chest height (170 px up) where Olly stands
                    c.translate(x + d * Math.round(190 * SZ), floorY - HAND_Y); c.scale(d, 1); c.rotate(Math.atan2(HAND_Y - CHEST_Y, reach));
                    const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,230,230,.95)'); g.addColorStop(.25, 'rgba(255,60,90,.8)'); g.addColorStop(1, 'rgba(150,30,200,0)');
                    c.fillStyle = g; c.beginPath(); c.ellipse(L / 2, 0, L / 2, 34 * (1 - q * .5), 0, 0, Math.PI * 2); c.fill(); c.restore();
                }
            }
            if (shield) {   // the shield: a pulsing purple bubble round her + the rune pips above her head (code stand-in)
                c.save(); c.globalCompositeOperation = 'lighter'; const pu = .5 + .5 * Math.sin(now / 200);
                const g = c.createRadialGradient(x, floorY - 250, 144, x, floorY - 250, 300); g.addColorStop(0, 'rgba(170,40,220,0)'); g.addColorStop(.8, `rgba(190,60,240,${.12 + .1 * pu})`); g.addColorStop(1, 'rgba(190,60,240,0)');
                c.fillStyle = g; c.beginPath(); c.arc(x, floorY - 250, 300, 0, 6.283); c.fill(); c.restore();
                runes.drawPips(c, x, floorY - 540, now);
            }
            if (state === 'ritual') api.ring(c, x, 140, 'purple', Math.min(1, elapsed / RITUAL_CAST_MS), false, now, RITUAL_CAST_MS);
            if (goat) drawGoat(c, goat.x, floorY, goatDir, now);
            drawEvil(c, now);
            runes.draw(c, now);
            drawChains(c, now, floorY);
            c.save(); c.globalCompositeOperation = 'lighter';
            for (const s of sparks) { const t = (now - s.born) / s.life; c.fillStyle = s.purple ? `rgba(200,110,255,${.9 * (1 - t)})` : `rgba(255,80,90,${.9 * (1 - t)})`; c.beginPath(); c.arc(s.x, s.y, Math.max(0, s.r * (1 - t * .5)), 0, Math.PI * 2); c.fill(); }
            c.restore();
        },
        playerSpeedMul: () => 1,
        drawOver(c, now) {
            const ox = api.playerX(), fy = api.floorY;
            if (!trapUntil && now >= escUntil) return;
            let idx;
            if (trapUntil) { const e = now - trapT0; if (e < 1250) idx = 1 + e / 1000 * 12; else { const p = ((e - 1250) / 1000 * 12) % 24; idx = 16 + (p <= 12 ? p : 24 - p); } }   // catch (clip 0.6-1.8 s), then the struggle (1.8-2.8 s) back and forth
            else idx = 29 + (now - escStart) / 1000 * 12;   // the break-free (clip 3.0 s on)
            c.save(); c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(ox, fy + 2, 62, 11, 0, 0, 6.283); c.fill(); c.restore();
            if (!drawClip(c, 'trap', Math.min(41, idx), ox, fy, trapRight)) { c.save(); c.fillStyle = 'rgba(40,30,50,.8)'; c.fillRect(ox - 40, fy - 250, 80, 250); c.restore(); }   // art missing: a plain block, never a blank screen
        }
    };
    return foeObj;
}
