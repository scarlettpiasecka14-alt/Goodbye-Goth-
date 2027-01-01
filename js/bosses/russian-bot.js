// Goodbye Goth V12.24 - the Russian Bot Goth, Level 5's first regular enemy (Scarlett's moves, 31 Dec).
// She runs on Level 1's fight screen like Ice Goth: level1.js hands her `api` (positions, damage, rings, sounds) and she does the rest.
// ART: Scarlett's Vidu clips for the arm throw, the walk, typing, crashing, hurt and her death (tools/build_russianbot_clips.py).
// STAND-IN: the arm whack (her one-armed pose with the loose arm drawn on top). The loose arm is cut from her standing picture (tools/build_russianbot_art.py).
// Her moves: ARM THROW (yellow: duck or dodge), REPLY GUY (purple: comments pile up, smash them), CAPTCHA (purple: a race, js/bosses/russian-bot-captcha.js),
// FAKE ACCOUNTS (purple: js/bosses/russian-bot-fakes.js, can be lifted out: see MOVES). Two extras are NOT confirmed by Scarlett: the arm crawling back, and the pink ARM WHACK.
import { SH } from '../engine/shared.js?v=12330';
import { ZOMBIE_COUNTDOWN_PHASE_MS } from './zombie-goth.js?v=12330';
import { createCaptcha, preloadCaptcha } from './russian-bot-captcha.js?v=12330';
import { createFakes } from './russian-bot-fakes.js?v=12330';

// Turn a move off here and she never uses it (nothing else needs changing).
const MOVES = { throw: true, reply: true, captcha: true, fakes: true, whack: true };
const ARM_CRAWLS = true;   // after the throw the arm walks back to her on its fingers. false = it just drops, and she picks it up

const DIR = 'assets/characters/russianbot/', V = '?v=12330';
const pics = {}, clips = {};   // clips: { frames: [x, y, w, h, offX, offY] measured from the middle of her boots, body: her height in the clip }
const garden = new Image();   // her arena: the rose courtyard (Scarlett's picture, 1 Jan)
export function preloadRussianBot() {
    if (pics.body) return;
    for (const n of ['body', 'body-no-arm', 'arm']) { pics[n] = new Image(); pics[n].src = DIR + n + '.webp' + V; }
    fetch(DIR + 'atlas_data.json' + V).then(r => r.json()).then(d => { for (const n in d) { const img = new Image(); img.src = DIR + 'atlas/' + n + '.webp' + V; clips[n] = { ...d[n], img }; } }).catch(() => {});
    garden.src = 'assets/arenas/rose-courtyard.webp' + V;
    preloadCaptcha();
}
const ready = im => !!im && im.complete && im.naturalWidth > 0;
const clamp01 = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp01(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;

// What her comments say. "Build a wall", "Stop the boats" and "I love Facebook" are Scarlett's; the rest are PLACEHOLDER wording.
const COMMENTS = ['BUILD A WALL', 'STOP THE BOATS', 'I LOVE FACEBOOK', 'FIRST!!!', 'HELLO FELLOW HUMAN', 'AS A MUM FROM KENT', 'DO YOUR RESEARCH', 'WAKE UP SHEEPLE', 'SHARE IF YOU AGREE', 'NOT A BOT BTW'];

export function createRussianBot(api) {
    preloadRussianBot();
    const H = 465, RS = H / 1522, FOOT = 466;            // her height in the fight (Olly is 300), and the middle of her boots in the picture (which faces LEFT)
    const SHOULDER = [412, 440], ARM_AT = [0, 350];       // where the arm joins on, and where the arm picture sits in the big picture
    // All numbers are PROVISIONAL: first guesses for Scarlett to tune. ms, px and damage.
    const T_OFF = 900, T_GO = 1500, T_FLY = 430, T_DMG = 12, ARM_H = 215, CRAWL = 330, GRAB_DMG = 4, GRAB_HOLD = 650, ARMLESS_MAX = 5200, REJOIN = 450;
    const W_HIT = 620, W_REACH = 270, W_DMG = 9, W_AFTER = 520;
    const R_TYPE = 700, R_GAP = 430, R_WARN = 1050, R_FALL = 320, R_DMG = 9, R_NEAR = 92, BOX_W = 176, BOX_H = 92, BOX_HALF = 100, MAX_BOXES = 8;
    const C_WARN = 1200, CRASH_MS = 3600, GLOAT_MS = 2300, FREE_DMG = 9, C_FIRST = 15000, C_EVERY = 24000;
    const HURT_MS = 620, HEAVY_MS = 1200, DEATH_MS = 3000;

    const LIGHT_AT = [0, 60, 280, 380, 480], HEAVY_AT = [0, 50, 90, 130, 170, 210, 250, 290, 330, 390, 480, 570, 660, 860, 950, 1040, 1120];   // ms at which each picture of her hurt clips comes up
    const COUNT_AT = [[0, 1], [800, 21], [2600, 50.9], [4100, 21], [5350, 50.9], [5750, 60], [7200, 60.9]];   // the countdown: [ms, picture of her claw clip]. The numbers come up at 0, 1800, 3600 and 5400 (FIGHT)
    let state = 'idle', start = 0, nextAt = 0, holdUntil = 0, last = null, face = 'left', walking = 0, walkT = 0, born = 0;
    let hurtAt = 0, hurtHeavy = false, hits = [], cdSeen = -1e9, cdElapsed = 0, prevX = null, reachAt = 0;
    let arm = null;                                       // { mode: 'held' | 'fly' | 'floor' | 'back', x, y, ... } while it is off her shoulder; null = attached
    let tGo = T_GO, hitDone = false, whackHit = W_HIT, blows = 0;
    let drops = [], boxes = [], bits = [], toDrop = 0, dropped = 0, said = 0;
    let ploughUntil = 0, captchaAt = 0, losses = 0, captcha = null, asked = {};
    const words = [...COMMENTS].sort(() => Math.random() - .5);
    const has = n => ready(clips[n]?.img), dir = () => face === 'right' ? 1 : -1, clampX = v => Math.max(200, Math.min(api.W - 200, v));
    const half = () => api.hpFrac() < .5, safe = now => api.isDodging(now);
    const teach = k => { if (!asked[k]) { asked[k] = true; api.queueRingTutorial(k); } };
    function set(s, now) { state = s; start = now; walking = 0; hitDone = false; }
    function rest(now, hold, wait) { set('idle', now); holdUntil = now + hold; nextAt = now + wait; }
    function look() { face = api.playerX() >= api.getX() ? 'right' : 'left'; }
    // spam: little envelopes and bits of comment that burst out when something of hers is smashed
    function spam(x, y, n, now) {
        for (let i = 0; i < n; i++) { const a = -Math.PI * Math.random(), v = 160 + Math.random() * 380; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, r: Math.random() * 6, w: (Math.random() - .5) * 9, born: now, life: 600 + Math.random() * 500, s: 9 + Math.random() * 11, k: i % 3 }); }
    }
    const fakes = createFakes(api, { spam, height: H, draw: (c, x, f, now, o) => drawBody(c, x, f, now, o) });

    // ---- which move next. Her style: she winds him up from a distance and spoils the floor, then changes the subject. Never the same move twice running.
    function pick(now) {
        const o = api.olly, dist = Math.abs(api.playerX() - api.getX()), w = {};
        if (MOVES.captcha && now >= captchaAt && !boxes.some(b => Math.abs(b.x - api.playerX()) < 60)) return 'captcha';
        if (MOVES.whack && dist < 300) w.whack = 2;
        if (MOVES.throw) w.throw = dist > 330 ? 1.7 : .8;
        if (MOVES.reply && boxes.length < MAX_BOXES - 2) w.reply = o.stillFor() > 1200 ? 2 : 1.2;
        if (MOVES.fakes && !boxes.length && now - born > 9000) w.fakes = hits.length >= 3 ? 2.4 : 1;
        if (w.throw && o.ducks(6000) >= 3) w.throw *= .6;                      // he has worked that one out
        if (w.reply && o.dodges(5000) >= 3) w.reply *= 1.5;                    // a roller runs out of floor quickest
        if (last in w && Object.keys(w).length > 1) w[last] = 0;
        return Object.keys(w).length ? o.choose(w) : 'throw';
    }
    // PLACEHOLDER wording (the small line under the fight): Scarlett has not approved these.
    function begin(id, now) {
        last = id; look(); set(id, now); blows = 0;
        if (id === 'throw') { tGo = T_GO + api.olly.hold(300); api.olly.expectHit(tGo + T_FLY); api.status('She takes off her own arm. As you do.'); api.sfx('chain-clatter', .5, 1.5); }
        else if (id === 'whack') { whackHit = W_HIT + api.olly.hold(220); api.olly.expectHit(whackHit); api.status('She is holding her own arm. By the wrist.'); }
        else if (id === 'reply') { toDrop = half() ? 7 : 5; dropped = 0; api.status('She has started typing.'); api.sfx('typing', .5, 1.2); }
        else if (id === 'captcha') { api.status('Prove you are not a robot.'); api.sfx('interact', .8, .7); }
        else if (id === 'fakes') { fakes.start(now, half()); api.status('She has made some new accounts.'); }
    }
    // ---- the arm
    const shoulder = () => ({ x: api.getX() + dir() * (FOOT - SHOULDER[0]) * RS, y: api.floorY - (1522 - SHOULDER[1]) * RS });
    function throwArm(now) {
        const to = Math.sign(api.playerX() - api.getX()) || dir(), px = api.playerX(), s = { x: api.getX() + to * 140, y: api.floorY - 440 };   // up in front of her, where her clip lets go of it
        arm = { mode: 'fly', x: s.x, y: s.y, x0: s.x, y0: s.y, dir: to, vx: (Math.abs(px - s.x) + 1) / T_FLY, born: now, end: Math.max(110, Math.min(api.W - 110, px + to * 230)), spin: 0, off: now };
        api.sfx('olly-arrow-whoosh', .9, .7);
    }
    function updateArm(dt, now) {
        if (!arm) return;
        const px = api.playerX();
        if (arm.mode === 'fly') {
            const was = arm.x; arm.x += arm.dir * arm.vx * dt * 1000; arm.spin += dt * 17 * arm.dir; arm.y = mix(arm.y0, api.floorY - ARM_H, clamp01((now - arm.born) / T_FLY));
            if (!arm.hit && (was - px) * (arm.x - px) <= 0) {   // it goes past at head height: under it (crouch) or through it (roll)
                arm.hit = true;
                if (!safe(now) && !api.isCrouching() && api.hurtDirect(T_DMG, 'HER ACTUAL ARM')) { api.shake?.(.4); arm.end = px + arm.dir * 90; }
            }
            if ((arm.x - arm.end) * arm.dir >= 0 || now - arm.born > 1500) { arm.x = Math.max(110, Math.min(api.W - 110, arm.end)); arm.mode = 'floor'; arm.fell = now; arm.y0 = arm.y; api.sfx('chain-drop', .6, 1.3); }
            return;
        }
        const x = api.getX();
        if (arm.mode === 'floor') {
            if (now - arm.fell < 700) return;
            if (!ARM_CRAWLS || now - arm.off > ARMLESS_MAX) { arm.mode = 'back'; arm.at = now; arm.fx = arm.x; return; }   // before the stun, so punching it over and over cannot keep her armless (and harmless) for ever
            if (now < (arm.stun || 0)) return;
            const to = Math.sign(x - arm.x) || 1; arm.crawl = to; arm.x += to * CRAWL * dt; arm.t = (arm.t || 0) + dt;
            if (!arm.grabbed && Math.abs(arm.x - px) < 52 && !api.isAirborne() && !safe(now)) {   // it has hold of his ankle
                arm.grabbed = true; arm.stun = now + GRAB_HOLD;
                if (api.hurtDirect(GRAB_DMG, 'ANKLE')) { api.stunPlayer(GRAB_HOLD); api.status('It has him by the ankle.'); }
            }
            if (Math.abs(arm.x - x) < 70) { arm.mode = 'back'; arm.at = now; arm.fx = arm.x; }
        } else if (arm.mode === 'back' && now - arm.at >= REJOIN) { arm = null; api.sfx('chain-clatter', .4, 1.8); }
    }
    // ---- the comments
    function dropOne(now) {
        const px = Math.max(150, Math.min(api.W - 150, api.playerX())), free = v => Math.abs(v - api.getX()) > 170 && !drops.some(d => Math.abs(d.x - v) < 205) && !boxes.some(b => b.x !== v && Math.abs(b.x - v) < 205);
        let x = null;
        const pile = boxes.find(b => Math.abs(b.x - px) < 205);
        if (dropped % 2 === 0) x = pile ? (pile.n < 3 ? pile.x : null) : free(px) ? px : null;                                // every other one is meant for him
        for (let i = 0; i < 60 && x === null; i++) { const s = Math.random() < .5 ? -1 : 1, v = px + s * (215 + Math.random() * 300); if (v > 150 && v < api.W - 150 && free(v)) x = v; }   // the rest close in on either side
        dropped++;
        if (x !== null) drops.push({ x, born: now, text: words[said++ % words.length] });
    }
    const pileH = b => b.n * (BOX_H - 6);
    function updateDrops(now) {
        for (const d of drops) if (!d.gone && now - d.born >= R_WARN) {
            d.gone = true;
            if (Math.abs(api.playerX() - d.x) < R_NEAR && !safe(now)) { api.hurtDirect(R_DMG, 'UNSOLICITED OPINION'); spam(d.x, api.floorY - 230, 9, now); continue; }
            const on = boxes.find(b => Math.abs(b.x - d.x) < 60);
            if (on) { on.n = Math.min(3, on.n + 1); on.text.push(d.text); } else boxes.push({ x: d.x, n: 1, text: [d.text], at: now, hitAt: 0 });
            api.sfx('olly-thud', .5, 1.4); api.shake?.(.15);
        }
        drops = drops.filter(d => !d.gone);
    }
    function smash(b, now, all) {
        spam(b.x, api.floorY - pileH(b) + 30, 10, now); b.hitAt = now; b.n -= all ? 3 : 1; b.text.pop();
        api.sfx('punch-' + (1 + Math.floor(Math.random() * 3)), .8); api.sfx('click', .5, .7);
        if (b.n <= 0) { boxes = boxes.filter(q => q !== b); api.status('Comment deleted.'); }
    }
    // the nearest thing in front of him that a punch would reach before it reached her
    function inReach(range) {
        const px = api.playerX(), f = api.facing() === 'right' ? 1 : -1, her = (api.getX() - px) * f, list = boxes.map(b => ({ b, d: (b.x - px) * f }));
        if (arm && arm.mode === 'floor') list.push({ arm: true, d: (arm.x - px) * f });
        const near = list.filter(o => o.d > -30 && o.d < range).sort((a, b) => a.d - b.d)[0];
        return near && !(her > 0 && her < near.d) ? near : null;
    }
    // comments (and her copies) are solid: he cannot walk through them. A jump clears a single comment and a roll goes through anything.
    function block(now) {
        const px = api.playerX(); if (prevX === null) prevX = px;
        if (now < ploughUntil) for (const b of [...boxes]) if (Math.abs(b.x - px) < BOX_HALF) smash(b, now, true);   // a heavy attack goes straight through them
        if (!safe(now) && state !== 'death') for (const s of [...boxes.map(b => ({ x: b.x, r: BOX_HALF, low: b.n < 2 })), ...fakes.bodies()]) {
            if (s.low && api.isAirborne() || Math.abs(px - s.x) >= s.r) continue;
            const side = Math.sign(prevX - s.x) || 1, at = s.x + side * s.r;
            if (at >= 140 && at <= api.W - 140) api.nudgePlayer(at);
        }
        prevX = api.playerX();
    }
    // ---- who won the CAPTCHA
    function endCaptcha(now, won) {
        captcha.stop(); captcha = null; captchaAt = now + C_EVERY; look();
        if (won) { set('crash', now); api.status('She is, in fact, a robot.'); api.sfx('chain-drop', .7, .6); }
        else { losses++; set('gloat', now); api.stunPlayer(GLOAT_MS - 500); api.status('She has been verified as human. He has not.'); }
    }
    return {
        name: 'RUSSIAN BOT GOTH',
        hitRange: 290, bodyGap: 140, hurtRate: 1.25,
        get background() { return garden; },
        backdropDim: 0,
        hidesOlly: () => false,
        solid: () => true,
        untargetable: () => state === 'death' || state === 'throw' || state === 'captcha' || fakes.hiding(),
        stunned: () => state === 'crash',
        holdsFight: () => !!captcha,
        bowBusy: () => fakes.on() || !!captcha,           // an arrow would fly straight at the real one and give her away
        // ---- a punch can be taken by a comment, her arm or a copy instead of her (hooks in level1.js)
        freePunch(now) { return state !== 'death' && (fakes.on() ? !fakes.realNext() : !!inReach(230)); },
        punchFace: () => api.facing(),
        onPunch(now) {
            if (fakes.on()) { if (!fakes.realNext()) fakes.punch(now); return; }
            const t = inReach(230); if (!t) return;
            if (t.arm) { arm.stun = now + 900; arm.x = Math.max(110, Math.min(api.W - 110, arm.x + (api.facing() === 'right' ? 1 : -1) * 150)); arm.hop = now; api.sfx('punch-2', .8, 1.3); api.status('He has punched an arm.'); }
            else smash(t.b, now);
        },
        onHeavyStart(now) { ploughUntil = now + 620; },
        aimX: () => fakes.on() ? fakes.nearest() : null,
        // a heavy ploughs through every comment on the way to her, and it can pop a copy. Returns true when that is all it hit.
        heavyOn(now) {
            const px = api.playerX(); for (const b of [...boxes]) if (Math.abs(b.x - px) < 260) smash(b, now, true);
            return fakes.on() && !fakes.realNext(290) && (fakes.punch(now, 290), true);
        },
        neutralFacing: () => fakes.on(),                  // while the copies are out nothing may turn him towards the real one
        lightX: () => fakes.on() ? api.W / 2 : null,
        onDodge() {},
        onHit(now, heavy) {
            hits.push(now); hits = hits.filter(t => now - t < 4000);
            if (state === 'fakes') { fakes.found(now); hurtAt = now; hurtHeavy = true; rest(now, 1700, 2300); api.status('That one was her.'); return; }
            if (state === 'crash') { reachAt = now; return; }            // she is switched off: she only rocks
            if (state === 'whack' && now - start < whackHit) { rest(now, 700, 1300); hurtAt = now; hurtHeavy = heavy; api.status('Interrupted.'); }   // pink
            else if (state === 'reply') { if (heavy || now - hurtAt > 900) { hurtAt = now; hurtHeavy = heavy; } }   // she winces but never stops posting (purple)
            else if (state === 'idle' && (heavy || now - hurtAt > 900)) { hurtAt = now; hurtHeavy = heavy; walking = 0; nextAt = Math.max(nextAt, now + (heavy ? HEAVY_MS : HURT_MS) + 150); api.setX(clampX(api.getX() - (Math.sign(api.playerX() - api.getX()) || 1) * (heavy ? 60 : 22))); }
        },
        start(now) { set('idle', now); nextAt = Infinity; api.setX(api.W - 320); face = 'left'; prevX = null; },
        ready(now) { set('idle', now); born = now; nextAt = now + 700; captchaAt = now + C_FIRST; },
        countdownTick(now, ms) { cdSeen = now; cdElapsed = ms; },
        stop() { captcha?.stop(); captcha = null; },
        die(now) { set('death', now); captcha?.stop(); captcha = null; fakes.clear(now); drops = []; arm = null; api.status('She has stopped responding.'); api.sfx('chain-drop', .8, .7); return DEATH_MS + 700; },
        // test shortcuts (used by the scripted checks only)
        force(id, now) { if (id === 'rest') return rest(now, 9000, 9000); captchaAt = id === 'captcha' ? 0 : now + 1e6; begin(id, now); }, peek: () => ({ state, boxes: boxes.length, arm: arm?.mode, armX: arm?.x, captcha: captcha?.peek(), fakes: fakes.peek() }),
        update(dt, now) {
            const x = api.getX(), px = api.playerX(), e = now - start, dist = Math.abs(px - x);
            hits = hits.filter(t => now - t < 4000);
            for (const b of bits) { b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt; if (b.y > api.floorY + 8) { b.y = api.floorY + 8; b.vy *= -.3; b.vx *= .5; } }
            bits = bits.filter(b => now - b.born < b.life);
            if (state === 'death') { if (e < 1500 && dist < 330) api.setX(clampX(x - (Math.sign(px - x) || 1) * 200 * dt)); return; }   // she staggers back a little, so she does not land on him
            updateArm(dt, now); updateDrops(now); block(now);
            if (state === 'idle') {
                const hurtFor = hurtHeavy ? HEAVY_MS : HURT_MS;
                if (hurtAt && now - hurtAt < hurtFor) return;
                if (now < holdUntil) { walking = 0; return; }
                look();
                if (now >= nextAt && !arm && !drops.length) return void begin(pick(now), now);
                // she keeps her distance to type, and comes in now and then. She will not walk through her own comments.
                const want = arm ? 0 : dist > 520 ? 1 : dist < 250 ? -1 : 0, step = (Math.sign(px - x) || 1) * want, nx = clampX(x + step * 175 * dt);
                walking = step && nx !== x && !boxes.some(b => Math.abs(b.x - nx) < 175 && Math.abs(b.x - nx) < Math.abs(b.x - x)) ? step : 0;
                if (walking) { api.setX(nx); walkT += dt * want; }   // the clip runs backwards when she backs away
                return;
            }
            if (e > 250) teach(state === 'throw' ? 'yellow' : state === 'whack' ? 'pink' : 'purple');
            if (state === 'throw') {
                if (e < tGo) look(); else if (!hitDone) { hitDone = true; throwArm(now); }
                if (hitDone && arm?.mode !== 'fly') rest(now, 500, 1500);
            } else if (state === 'whack') {
                if (e < whackHit - 200) look();
                if (!hitDone && e >= whackHit) { hitDone = true; api.sfx('olly-arrow-whoosh', .7, .9); if ((px - x) * dir() > -40) api.hurt(W_DMG, W_REACH, 'ARM TO THE FACE', { push: 40 }); }
                if (e >= whackHit + W_AFTER) rest(now, 350, 1100);
            } else if (state === 'reply') {
                look();
                while (dropped < toDrop && e >= R_TYPE + dropped * R_GAP) dropOne(now);
                if (dropped >= toDrop && !drops.length) rest(now, 600, 1500);
            } else if (state === 'captcha') {
                if (!captcha && e >= C_WARN) captcha = createCaptcha(api, { now, hard: half(), extra: Math.min(5000, losses * 2500) });
                const r = captcha?.update(now); if (r) endCaptcha(now, r === 'olly');
            } else if (state === 'crash') { if (e >= CRASH_MS) { hits = []; rest(now, 300, 1100); api.status('She has rebooted.'); } }
            else if (state === 'gloat') {   // her free hits: two whacks while he stands there being unverified
                if (dist > 200 && e < 700) api.setX(clampX(x + (Math.sign(px - x) || 1) * Math.min(1100 * dt, dist - 190)));
                for (const [i, at] of [[0, 800], [1, 1400]]) if (blows === i && e >= at) { blows++; look(); api.hurtDirect(FREE_DMG, 'FREE HIT'); api.shake?.(.3); }
                if (e >= GLOAT_MS) rest(now, 500, 1500);
            } else if (state === 'fakes') {
                const r = fakes.update(dt, now);
                if (r) rest(now, r === 'late' ? 700 : 300, 1500);
            }
        },
        draw(c, now) {
            const e = now - start, x = api.getX(), px = api.playerX();
            // ---- rings
            if (state === 'throw' && e < tGo + T_FLY && (!arm || !arm.hit)) api.ring(c, px, 110, 'yellow', e / (tGo + T_FLY), false, now, tGo + T_FLY);
            if (state === 'whack' && e < whackHit) api.ring(c, x + dir() * 170, 135, 'pink', e / whackHit, false, now, whackHit);
            if (state === 'captcha' && !captcha) api.ring(c, px, 130, 'purple', e / C_WARN, false, now, C_WARN);
            for (const d of drops) api.ring(c, d.x, 96, 'purple', (now - d.born) / R_WARN, false, now, R_WARN);
            if (arm?.crawl && arm.mode === 'floor' && !arm.grabbed && (px - arm.x) * arm.crawl > 0) { const away = Math.abs(px - arm.x) - 52, p = 1 - away / CRAWL; if (p > 0) api.ring(c, px, 80, 'purple', p, false, now, 1000); }
            for (const b of boxes) drawPile(c, b, now);
            if (state === 'fakes') fakes.draw(c, now); else drawBody(c, x, face, now, pose(now, e));
            if (arm) drawLooseArm(c, now);
            for (const d of drops) { const t = (now - d.born - (R_WARN - R_FALL)) / R_FALL, on = boxes.find(b => Math.abs(b.x - d.x) < 60); if (t > 0) drawBox(c, d.x, mix(-60, api.floorY + 6 - (on ? pileH(on) : 0), t * t), d.text, 0); }
            for (const b of bits) {
                c.save(); c.globalAlpha = clamp01((1 - (now - b.born) / b.life) * 3); c.translate(b.x, b.y); c.rotate(b.r);
                const s = b.s; c.fillStyle = b.k === 1 ? '#ff5b7f' : '#f6f1ff'; c.strokeStyle = '#140a1e'; c.lineWidth = 2.5; c.beginPath(); c.rect(-s, -s * .68, s * 2, s * 1.36); c.fill(); c.stroke();
                if (!b.k) { c.beginPath(); c.moveTo(-s, -s * .68); c.lineTo(0, s * .15); c.lineTo(s, -s * .68); c.stroke(); } else { c.beginPath(); c.moveTo(-s * .6, 0); c.lineTo(s * .6, 0); c.stroke(); }
                c.restore();
            }
        },
        playerSpeedMul: () => 1,
        drawOver(c, now) { captcha?.draw(c, now); }
    };
    // ---- STAND-IN poses: one picture, tilted (lean, + = towards him), squashed, shifted, and its arm turned. All of this goes when her clips arrive.
    function pose(now, e) {
        const p = { lean: 0, sy: 1, dx: 0, dy: 0, arm: 0, noArm: !!arm };
        const tick = Math.floor(now / 110), jerk = ((tick * 7919) % 11) / 11 - .5;   // she moves in small steps, like a machine
        p.sy = 1 + .008 * Math.sin(Math.floor(now / 90) * .09 * 3);
        if (now - cdSeen < 150 && has('count')) {   // 3-2-1: she lifts her claw on 3, it spins at the wrist, faster with every number, and snaps back into place on FIGHT
            const k = COUNT_AT, i = k.findIndex(q => cdElapsed < q[0]); p.sy = 1; p.clip = ['count', i < 1 ? k[i < 0 ? k.length - 1 : 0][1] : mix(k[i - 1][1], k[i][1], (cdElapsed - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))]; return p; }
        if (now - cdSeen < 150) { const t = cdElapsed % ZOMBIE_COUNTDOWN_PHASE_MS; p.arm = -.18 * (1 - clamp01(t / 160)); p.dx = t < 120 ? jerk * 8 : 0; return p; }   // (only if the clip is missing)
        if (state === 'death') { if (has('death')) { p.clip = ['death', e / DEATH_MS * clips.death.frames.length]; return p; } const t = e / DEATH_MS; p.dx = t < .35 ? jerk * 26 : 0; p.lean = t < .35 ? jerk * .12 : -ease((t - .35) / .4) * 1.5; p.dy = t > .35 ? ease((t - .35) / .4) * -14 : 0; return p; }
        if (hurtAt && now - hurtAt < (hurtHeavy ? HEAVY_MS : HURT_MS) && (state === 'idle' || state === 'reply')) {
            const sheet = hurtHeavy ? 'heavy' : 'hurt';
            if (!p.noArm && has(sheet)) { const ms = now - hurtAt; p.clip = [sheet, (hurtHeavy ? HEAVY_AT : LIGHT_AT).filter(t => ms >= t).length - 1]; return p; }
            const q = (now - hurtAt) / (hurtHeavy ? HEAVY_MS : HURT_MS), k = Math.pow(1 - q, 1.6) * (hurtHeavy ? 1 : .5); p.lean = -.42 * k; p.dx = -46 * k + jerk * 14 * k; p.sy = 1 - .08 * k; p.arm = -.9 * k; return p; }
        if (state === 'throw' && has('throw')) {   // up to the 20th picture the arm is in her hand; on the 21st it has just left
            p.clip = e < tGo ? ['throw', e < T_OFF ? e / T_OFF * 13 : e < tGo - 330 ? 13 : 13.5 + (e - tGo + 330) / 330 * 6.5] : ['throw', 20 + (e - tGo) / 55];
            if (e > tGo + 150) p.clip = ['one', now / 160, true];
        } else if (state === 'throw') {
            if (e < T_OFF) { p.lean = -.05; p.arm = Math.sin(e / 45) * .1 * clamp01(e / 200); } else if (e < tGo) { p.noArm = true; p.held = 'up'; p.lean = -.16 * ease((e - T_OFF) / 300); } else { p.noArm = true; p.lean = .2 * (1 - clamp01((e - tGo) / 450)); }
        } else if (state === 'whack') {
            p.noArm = true; p.held = 'swing'; p.swing = e < whackHit ? -ease(e / (whackHit * .7)) : mix(-1, 1, ease((e - whackHit) / 130)); p.lean = e < whackHit ? -.12 * ease(e / whackHit) : .2 * (1 - clamp01((e - whackHit - 160) / 340));
        } else if ((state === 'reply' || state === 'captcha') && has('type')) { const a = clips.type, i = e / 1000 * 24, n = a.frames.length - a.loop; p.clip = ['type', i < a.loop ? i : a.loop + (i - a.loop) % n]; }
        else if (state === 'idle' && last === 'reply' && e < 380 && has('type')) p.clip = ['type', clips.type.loop * (1 - e / 380)];   // hands back down
        else if (state === 'crash' && has('crash')) {   // blank eyes, then she slumps and stays there; the slump runs backwards as she reboots
            const left = CRASH_MS - e; p.clip = ['crash', left < 420 ? 15 * left / 420 : e < 650 ? e / 650 * 7 : 7 + (e - 650) / 45]; p.dx = reachAt && now - reachAt < 220 ? -12 * (1 - (now - reachAt) / 220) : 0;
        } else if (state === 'reply' || state === 'captcha') { p.arm = -.35 + .13 * Math.sin(now / 38); p.dx = jerk * 3; p.lean = .04; }
        else if (state === 'crash') { const t = clamp01(e / 260); p.lean = .2 * t; p.sy = 1 - .06 * t; p.arm = .75 * t; p.dx = e < 500 ? jerk * 18 : reachAt && now - reachAt < 220 ? -12 * (1 - (now - reachAt) / 220) : 0; p.off = t; }
        else if (state === 'gloat') { const q = e < 800 ? e / 800 : ((e - 800) % 600) / 600; p.noArm = true; p.held = 'swing'; p.swing = e < 800 ? -ease(q) : e < 2000 ? (q < .2 ? mix(-1, 1, q / .2) : mix(1, -1, (q - .2) / .8)) : 0; p.lean = .08; }
        else if (walking && has('walk')) p.clip = ['walk', walkT * 24 * 1.15, true];
        else if (walking) { const s = Math.floor(walkT * 14) / 14 * Math.PI * 3.4; p.dy = -Math.abs(Math.sin(s)) * 9; p.lean = Math.sin(s) * .035 + .03 * walking * dir(); }
        return p;
    }
    function drawBody(c, x, f, now, p = {}) {
        const fy = api.floorY + 10, im = pics['body-no-arm'], whole = pics.body, plain = !p.noArm && Math.abs(p.arm || 0) < .02;
        if (!p.noShadow) { c.save(); c.globalAlpha *= p.alpha ?? 1; c.fillStyle = SH(.32); c.beginPath(); c.ellipse(x, fy - 6, 112, 14, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
        c.save(); c.globalAlpha *= p.alpha ?? 1; c.translate(Math.round(x + (p.dx || 0) * (f === 'right' ? 1 : -1)), fy + (p.dy || 0)); c.scale(f === 'left' ? 1 : -1, 1); c.rotate(-(p.lean || 0)); c.scale(1, p.sy || 1);
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.scale(RS, RS); c.translate(-FOOT, -1522);   // from here on: pixels of her own picture
        const pic = plain ? whole : im, clip = p.clip || (p.noArm && has('one') ? ['one', now / 160, true] : null);
        if (clip) {
            if (p.held === 'swing' && p.swing < 0) heldArm(c, p);
            const a = clips[clip[0]], n = a.frames.length, i = Math.floor(clip[1]), [sx, sy, w, h, ox, oy] = a.frames[clip[2] ? (i % n + n) % n : Math.max(0, Math.min(n - 1, i))], k = 1522 / a.body;
            c.drawImage(a.img, sx, sy, w, h, FOOT + ox * k, 1522 + oy * k, w * k, h * k);
            if (p.held === 'up' || p.held === 'swing' && p.swing >= 0) heldArm(c, p);
            c.restore(); return;
        }
        if (!ready(pic)) { c.fillStyle = 'rgba(140,150,255,.4)'; c.beginPath(); c.ellipse(FOOT, 800, 260, 700, 0, 0, Math.PI * 2); c.fill(); c.restore(); return; }
        if (p.held === 'swing' && p.swing < 0) heldArm(c, p);
        c.drawImage(pic, 0, 0, 899, 1522);
        if (!plain && !p.noArm && ready(pics.arm)) { c.save(); c.translate(...SHOULDER); c.rotate(-(p.arm || 0)); c.translate(-SHOULDER[0], -SHOULDER[1]); c.drawImage(pics.arm, ...ARM_AT, 430, 400); c.restore(); }
        if (p.held === 'up' || p.held === 'swing' && p.swing >= 0) heldArm(c, p);
        if (p.extra) p.extra(c);
        c.restore();
    }
    // the loose arm in her other hand: held by the shoulder end, claws outwards
    function heldArm(c, p) {
        if (!ready(pics.arm)) return;
        const t = p.held === 'up' ? 0 : (p.swing + 1) / 2, a = mix(p.held === 'up' ? 1.75 : 2.15, .1, t);   // 0 = pointing at him, more = up and back. It starts in her other hand and swings round in front of her
        c.save(); c.translate(mix(880, 330, t), mix(860, 620, t)); c.rotate(a); c.translate(-SHOULDER[0], -SHOULDER[1]); c.drawImage(pics.arm, ...ARM_AT, 430, 400); c.restore();
    }
    function drawLooseArm(c, now) {
        if (!ready(pics.arm)) return;
        const w = 430 * RS * 1.12, h = 400 * RS * 1.12; let x = arm.x, y = arm.y, r = arm.spin, sx = -arm.dir;   // the picture points left
        if (arm.mode === 'floor') {
            const t = clamp01((now - arm.fell) / 220), walk = arm.crawl && now >= (arm.stun || 0); y = mix(arm.y0, api.floorY - h * .42, t * t); r = arm.spin * (1 - t); sx = arm.crawl ? -arm.crawl : sx;
            if (walk) { y -= Math.abs(Math.sin(arm.t * 15)) * 9; r += Math.sin(arm.t * 15) * .1; }
            if (arm.hop && now - arm.hop < 300) y -= Math.sin((now - arm.hop) / 300 * Math.PI) * 60;
            c.save(); c.fillStyle = SH(.28); c.beginPath(); c.ellipse(x, api.floorY + 4, 62, 9, 0, 0, Math.PI * 2); c.fill(); c.restore();
        } else if (arm.mode === 'back') { const t = ease((now - arm.at) / REJOIN), s = shoulder(); x = mix(arm.fx, s.x + dir() * 62, t); y = mix(api.floorY - h * .42, s.y + 34, t) - Math.sin(t * Math.PI) * 60; sx = face === 'right' ? -1 : 1; }
        c.save(); c.translate(x, y); c.rotate(r); c.scale(sx, 1); c.drawImage(pics.arm, -w / 2, -h / 2, w, h); c.restore();
    }
    function drawPile(c, b, now) {
        const j = b.hitAt && now - b.hitAt < 200 ? Math.sin(now / 18) * 6 * (1 - (now - b.hitAt) / 200) : 0;
        c.save(); c.fillStyle = SH(.3); c.beginPath(); c.ellipse(b.x, api.floorY + 8, BOX_W * .55, 11, 0, 0, Math.PI * 2); c.fill(); c.restore();
        for (let i = 0; i < b.n; i++) drawBox(c, b.x + j + (i % 2 ? 7 : -5) * (b.n > 1), api.floorY + 6 - i * (BOX_H - 6), b.text[i] || '', (i % 2 ? 1 : -1) * .02);
    }
    // one comment: a pale speech card with a small round face, a name line, what she said, and a like
    function drawBox(c, x, bottom, text, tilt) {
        c.save(); c.translate(x, bottom); c.rotate(tilt); c.lineJoin = 'round';
        c.beginPath(); c.roundRect(-BOX_W / 2, -BOX_H, BOX_W, BOX_H, 12); c.fillStyle = '#f7f3ff'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#140a1e'; c.stroke();
        c.fillStyle = '#5a6cff'; c.beginPath(); c.arc(-BOX_W / 2 + 22, -BOX_H + 21, 10, 0, Math.PI * 2); c.fill(); c.lineWidth = 2.5; c.stroke();
        c.fillStyle = '#b9b2cc'; c.fillRect(-BOX_W / 2 + 40, -BOX_H + 17, 62, 7);
        c.fillStyle = '#c4203c'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('\u2665 1', BOX_W / 2 - 12, -BOX_H + 21);
        c.fillStyle = '#140a1e'; c.textAlign = 'center';
        const w = text.split(' '), lines = [], fit = 17; c.font = `bold ${fit}px "Trebuchet MS", Arial, sans-serif`;
        for (const q of w) { const l = lines[lines.length - 1]; if (l && c.measureText(l + ' ' + q).width < BOX_W - 22) lines[lines.length - 1] = l + ' ' + q; else lines.push(q); }
        lines.slice(0, 2).forEach((l, i) => c.fillText(l, 0, -BOX_H / 2 + 14 + (i - (Math.min(2, lines.length) - 1) / 2) * 20));
        c.restore();
    }
}
