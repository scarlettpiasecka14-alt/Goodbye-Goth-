// Goodbye Goth V12.29 - the iPhone Zombie Goth, Level 5's second regular enemy (Scarlett's moves, 1 Jan).
// She runs on Level 1's fight screen like the Russian Bot Goth: level1.js hands her `api` (positions, damage, rings, sounds) and she does the rest.
// She never looks up from her phone, whatever happens.
//   DODGING: punches and arrows miss while she scrolls, because she leans out of the way. Then she SNORTS at a video, and that is when she can be hit (double damage).
//   DOOM SCROLL (purple): the whole floor scrolls towards her. Olly runs against it and jumps the posts that slide past.
//   BAT SLIPPER (yellow): out at one height, back at the other. Duck the high one, jump the low one, or roll.
//   DUVET BURRITO (purple): punches bounce off and she gets some health back. A heavy attack knocks her out of it, and wrapping up makes his heavy ready again.
//   POP-UP ADS (purple): js/bosses/phone-zombie-ads.js.
// ART: everything she does is one of Scarlett's clips (tools/build_phonezombie_clips.py). Standing still, swaying out of the way and the slipper in the air are her own picture, moved by code (tools/build_phonezombie_art.py).
import { SH } from '../engine/shared.js?v=12350';
import { createAds } from './phone-zombie-ads.js?v=12350';

// Turn a move off here and she never uses it (nothing else needs changing).
const MOVES = { scroll: true, slipper: true, duvet: true, ads: true };
const DIR = 'assets/characters/phonezombie/', V = '?v=12350';
const pics = {}, clips = {}, arena = new Image();
export function preloadPhoneZombie() {
    if (pics.body) return;
    for (const n of ['body', 'slipper']) { pics[n] = new Image(); pics[n].src = DIR + n + '.webp' + V; }
    fetch(DIR + 'atlas_data.json' + V).then(r => r.json()).then(d => { for (const n in d) { const img = new Image(); img.src = DIR + 'atlas/' + n + '.webp' + V; clips[n] = { ...d[n], img }; } }).catch(() => {});
    arena.src = 'assets/arenas/haunted-studio.webp' + V;
}
const ready = im => !!im && im.complete && im.naturalWidth > 0;
const clamp01 = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp01(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;

export function createPhoneZombie(api) {
    preloadPhoneZombie();
    const H = 455, PW = 734, PH = 1485, RS = H / PH, FOOT = 352, PHONE = [115, 461];   // her height in the fight (Olly is 300), her picture's size (it faces LEFT), the middle of her feet and her phone in it
    // All numbers are PROVISIONAL: first guesses for Scarlett to tune. ms, px and damage.
    const SNORT_MS = 2900, LEAN_MS = 330, SHUFFLE = 140, STEP = 7.5;   // STEP = how far the floor passes under her in each picture of her walk, so her feet do not slide
    const D_WARN = 1300, D_RUN = 4600, D_SPEED = 300, D_FAST = 350, D_NEAR = 205, D_DMG = 6, D_TICK = 700, P_GAP = 1250, P_DMG = 8, P_HALF = 62, P_H = 84;
    const S_WARN = 1050, S_SPEED = 900, S_TURN = 700, S_DMG = 11, S_HIGH = 232, S_LOW = 48, S_CATCH = 420;
    const B_WRAP = 1200, B_MS = 7500, B_HEAL = 2, B_EVERY = 1000, B_UNWRAP = 800, DAZE_MS = 3400, B_FIRST = .75, B_COOL = 26000;
    const A_MS = 950, A_COOL = 15000, HURT_MS = 620, HEAVY_MS = 1250, DEATH_MS = 2700, MELT_MS = 160;   // MELT = how long one clip takes to melt into the next

    const COUNT_AT = [[0, 1], [450, 7], [1750, 27], [3650, 34], [5100, 53], [7200, 60.9]];   // the countdown: [ms, picture of her yawn clip]. The numbers come up at 0, 1800, 3600 and 5400 (FIGHT)
    // which picture of a clip to show when: [[ms, picture], ...]
    const SWIPE = { in: 800, loop: 19, n: 12, out: 400 }, SNORT = [[0, 0], [380, 9], [SNORT_MS - 400, 17], [SNORT_MS, 25.9]], DEATH = [[0, 0], [850, 15], [1500, 30], [1900, 32], [2300, 33], [2450, 34]];
    const KICKED = 21, BARE = 34, WRAPPED = 24;             // kick: from picture 21 the slipper is gone, 34 = standing barefoot. duvet: from 24 on she is in it
    let was = 'idle', shown = null, melt = null;
    let state = 'idle', start = 0, nextAt = 0, last = null, sinceSnort = 0, face = 'left', walking = 0, walkT = 0;
    let hurtAt = -1e9, hurtHeavy = false, leanAt = -1e9, bumpAt = -1e9, missed = 0, cdSeen = -1e9, cdElapsed = 0;
    let floor = 0, posts = [], postAt = 0, tickAt = 0, slip = null, duvetAt = 0, healAt = 0, adsAt = 0, asked = {}, told = false;
    const ads = createAds({ ...api, canAct: () => state !== 'death' && !gone });
    let gone = false;
    const dir = () => face === 'right' ? 1 : -1, half = () => api.hpFrac() < .5, safe = now => api.isDodging(now), clampX = v => Math.max(200, Math.min(api.W - 200, v));
    const teach = k => { if (!asked[k]) { asked[k] = true; api.queueRingTutorial(k); } };
    const look = () => { face = api.playerX() >= api.getX() ? 'right' : 'left'; };
    function set(s, now) { was = state; state = s; start = now; walking = 0; }
    function rest(now, wait) { set('idle', now); nextAt = now + wait; }
    const wide = () => state === 'snort' || state === 'dazed';                 // the only times a punch or an arrow reaches her
    const has = n => ready(clips[n]?.img);
    const wrapped = () => state === 'duvet';

    // ---- which move next. Her style: she could not care less where he is, but she always does the thing that spoils what he is doing. A snort comes after every move or two.
    function pick(now) {
        const o = api.olly, w = {};
        if (sinceSnort >= 2 || sinceSnort === 1 && Math.random() < .55) return 'snort';
        if (MOVES.duvet && api.hpFrac() < B_FIRST && now >= duvetAt) return 'duvet';
        if (MOVES.scroll) w.scroll = o.nearFor() > 900 ? 2.2 : 1.1;             // he is standing about next to her, waiting for the snort
        if (MOVES.slipper) w.slipper = o.farFor() > 700 ? 2 : 1.2;
        if (MOVES.ads && now >= adsAt && ads.count() < 2) w.ads = 2.2;
        if (last in w && Object.keys(w).length > 1) w[last] = 0;
        return Object.keys(w).length ? o.choose(w) : 'snort';
    }
    // PLACEHOLDER wording (the small line under the fight): Scarlett has not approved these.
    function begin(id, now) {
        look(); set(id, now); if (id !== 'snort') { last = id; if (id !== 'ads') sinceSnort++; }
        if (id === 'snort') { sinceSnort = 0; missed = 0; api.status('She has seen something funny.'); }
        else if (id === 'scroll') { posts = []; postAt = now + D_WARN + 250; tickAt = 0; api.status('She is scrolling. So is the floor.'); }
        else if (id === 'slipper') { slip = { mode: 'warn', high: Math.random() < .5 }; api.olly.expectHit(S_WARN + 400); api.status('She has kicked off a slipper.'); }
        else if (id === 'duvet') { healAt = now + B_WRAP + B_EVERY; api.readyHeavy(); api.status('She has gone back to bed. Only a heavy attack will shift her.'); }
        else if (id === 'ads') { adsAt = now + A_COOL; api.status('She has opened a link.'); }
    }
    // he swings, she sways
    function dodge(now) {
        leanAt = now; missed++;
        api.status(missed < 2 ? 'She leaned out of the way. She did not look up.' : missed % 2 ? 'Missed. Still scrolling.' : 'Wait until something distracts her.');
        api.sfx('olly-jump', .35, 1.5);
    }
    function bounce(now) { bumpAt = now; api.status('It is a very thick duvet.'); api.sfx('olly-thud', .5, 1.7); }

    // ---- the doom scroll
    function updateScroll(dt, now, e) {
        const px = api.playerX(), to = Math.sign(api.getX() - px) || dir() * -1, run = e - D_WARN;
        if (run < 0) return;
        if (run >= D_RUN) { posts = []; return void rest(now, 500); }
        const v = (half() ? D_FAST : D_SPEED) * ease(run / 350) * ease((D_RUN - run) / 350);
        floor += v * dt * to;
        if (!api.isAirborne() && !safe(now)) api.nudgePlayer(Math.max(140, Math.min(api.W - 140, px + to * v * dt)));
        if (now >= postAt && run < D_RUN - 1700) { postAt = now + P_GAP * (half() ? .85 : 1) + Math.random() * 350; posts.push({ x: to > 0 ? -90 : api.W + 90, to, n: Math.floor(Math.random() * 4) }); }
        for (const p of posts) {
            p.x += p.to * (v + 90) * dt;
            if (!p.hit && Math.abs(p.x - api.playerX()) < P_HALF && !api.isAirborne() && !safe(now)) { p.hit = true; if (api.hurtDirect(P_DMG, 'A POST')) { api.nudgePlayer(Math.max(140, Math.min(api.W - 140, api.playerX() + p.to * 70))); api.status('He has tripped over somebody\u2019s lunch.'); } }
            if ((api.getX() - p.x) * p.to < 40) p.gone = true;
        }
        posts = posts.filter(p => !p.gone);
        if (Math.abs(api.getX() - api.playerX()) < D_NEAR && now >= tickAt && !safe(now)) { tickAt = now + D_TICK; api.hurtDirect(D_DMG, 'SCROLLED PAST'); }   // dragged all the way to her
    }
    // ---- the slipper
    function updateSlipper(dt, now, e) {
        const px = api.playerX(), s = slip;
        if (s.mode === 'warn') {
            look(); if (e < S_WARN) return;
            s.to = dir(); s.x = api.getX() + s.to * 170; s.y = api.floorY - 62; s.mode = 'out'; s.at = s.off = now; s.end = s.to > 0 ? Math.min(api.W - 90, px + 330) : Math.max(90, px - 330); api.sfx('olly-arrow-whoosh', .8, .8);
            return;
        }
        if (s.mode === 'turn') {   // it hangs in the air flapping, then rises or drops to the other height. The ring shows he is next.
            s.y += (api.floorY - (s.high ? S_HIGH : S_LOW) - s.y) * Math.min(1, dt * 9);
            if (now - s.at >= S_TURN) { s.mode = 'back'; s.at = now; s.hit = false; s.to = Math.sign(api.getX() - s.x) || -s.to; api.sfx('olly-arrow-whoosh', .8, 1); }
            return;
        }
        if (s.mode === 'caught') { if (now - s.at >= S_CATCH) { slip = null; rest(now, 450); } return; }
        const was = s.x; s.x += s.to * S_SPEED * (half() ? 1.12 : 1) * dt; s.y += (api.floorY - (s.high ? S_HIGH : S_LOW) - s.y) * Math.min(1, dt * 11);
        if (!s.hit && (was - px) * (s.x - px) <= 0) {
            s.hit = true;
            if (!safe(now) && !(s.high ? api.isCrouching() : api.isAirborne())) { api.hurtDirect(S_DMG, 'SLIPPER'); api.shake?.(.3); }
        }
        if (s.mode === 'out' && (s.x - s.end) * s.to >= 0) { s.mode = 'turn'; s.at = now; s.high = !s.high; }
        else if (s.mode === 'back' && (s.x - api.getX()) * s.to >= -20) { s.mode = 'caught'; s.at = now; api.status('It has come back.'); }
    }
    return {
        name: 'IPHONE ZOMBIE GOTH',
        hitRange: 290, bodyGap: 140, hurtRate: .8,
        get background() { return arena; },
        backdropDim: 0,
        hidesOlly: () => false,
        solid: () => true,
        untargetable: () => state === 'death' || state === 'slipper',
        stunned: () => wide(),
        bowBusy: () => ads.any(),                         // while ads are up the bow shoots those
        // a punch while she is scrolling or wrapped up plays, but never lands and never uses up his combo
        freePunch: () => state !== 'death' && !wide() && state !== 'slipper' && Math.abs(api.playerX() - api.getX()) <= 290,
        onPunch(now) { if (wide() || state === 'slipper' || Math.abs(api.playerX() - api.getX()) > 290) return; if (wrapped()) bounce(now); else dodge(now); },
        // arrows: the same. (A heavy always connects, duvet or not.)
        shieldHit(now, heavy) { if (heavy || wide() || state === 'slipper' || state === 'death') return false; if (wrapped()) bounce(now); else dodge(now); return true; },
        onDodge() {},
        onHit(now, heavy) {
            hurtAt = now; hurtHeavy = heavy;
            api.setX(clampX(api.getX() - (Math.sign(api.playerX() - api.getX()) || 1) * (heavy ? 60 : 16)));
            if (wrapped()) { duvetAt = now + B_COOL; set('dazed', now); api.shake?.(.4); api.status('Out of bed!'); sinceSnort = 0; }
            else if (heavy && state === 'idle') { set('dazed', now); api.status('That got her attention. Nearly.'); sinceSnort = 0; }
        },
        start(now) { set('idle', now); nextAt = Infinity; api.setX(api.W - 320); face = 'left'; },
        ready(now) { set('idle', now); nextAt = now + 900; adsAt = now + 9000; },
        countdownTick(now, ms) { cdSeen = now; cdElapsed = ms; },
        stop() { gone = true; ads.clear(); },
        die(now) { set('death', now); ads.clear(); posts = []; slip = null; api.status('Her battery has died.'); return DEATH_MS + 900; },
        // test shortcuts (used by the scripted checks only)
        force(id, now) { if (id === 'rest') return rest(now, 1e6); begin(id, now); }, peek: () => ({ state, ads: ads.peek(), slip: slip && { ...slip }, posts: posts.map(p => p.x), wide: wide() }),
        update(dt, now) {
            const x = api.getX(), px = api.playerX(), e = now - start, dist = Math.abs(px - x);
            if (state === 'death') {   // she needs room to lie down: she staggers away from Olly, or off the wall, as she goes
                const side = Math.sign(x - px) || -dir(), to = Math.max(310, Math.min(api.W - 310, px + side * 400)); if (e < 1500) api.setX(x + Math.max(-230 * dt, Math.min(230 * dt, to - x))); return;
            }
            ads.update(dt, now);
            if (e > 250 && state !== 'idle' && !wide()) teach(state === 'slipper' ? 'yellow' : 'purple');
            if (state === 'idle') {
                if (now - hurtAt < (hurtHeavy ? HEAVY_MS : HURT_MS)) return;
                look();
                if (now >= nextAt) return void begin(pick(now), now);
                const want = dist > 430 ? 1 : 0, nx = clampX(x + (Math.sign(px - x) || 1) * want * SHUFFLE * dt);
                walking = want && nx !== x ? 1 : 0; if (walking) { api.setX(nx); walkT += SHUFFLE * dt / STEP; } else walkT = 0;
            } else if (state === 'snort') { if (e >= SNORT_MS) rest(now, 350); }
            else if (state === 'dazed') { if (e >= DAZE_MS) { rest(now, 500); api.status('Back to scrolling.'); } }
            else if (state === 'scroll') updateScroll(dt, now, e);
            else if (state === 'slipper') updateSlipper(dt, now, e);
            else if (state === 'duvet') {
                if (now >= healAt && e < B_MS) { healAt += B_EVERY; api.heal(B_HEAL); }
                if (e >= B_MS + B_UNWRAP) { duvetAt = now + B_COOL; rest(now, 400); api.status('She has had a lovely rest.'); }
            } else if (state === 'ads' && e >= A_MS) {
                ads.open(now, half() ? 3 : 2, half() ? 4 : 3);
                if (!told) { told = true; api.status('Shoot the X. Hold F, left-click or LT, pick or aim, then let go.'); }
                rest(now, 1100);
            }
        },
        draw(c, now) {
            const e = now - start, x = api.getX(), px = api.playerX();
            if (state === 'scroll') drawFloor(c, now, e);
            if (state === 'scroll' && e < D_WARN) api.ring(c, x, D_NEAR, 'purple', e / D_WARN, false, now, D_WARN);
            if (state === 'duvet' && e < B_WRAP) api.ring(c, x, 130, 'purple', e / B_WRAP, false, now, B_WRAP);
            if (state === 'ads') api.ring(c, px, 130, 'purple', e / A_MS, false, now, A_MS);
            if (slip) {
                const out = Math.max(0, Math.abs(px - x) - 90) / S_SPEED * 1000;
                if (slip.mode === 'warn' || slip.mode === 'out' && !slip.hit) api.ring(c, px, 110, 'yellow', e / (S_WARN + out), false, now, S_WARN + out);
                if (slip.mode === 'turn' || slip.mode === 'back' && !slip.hit) { const go = S_TURN + Math.abs(px - slip.x) / S_SPEED * 1000; slip.ringFor ??= go; if (slip.mode === 'turn' && now - slip.at < 20) slip.ringFor = go; api.ring(c, px, 110, 'yellow', ((slip.mode === 'turn' ? 0 : S_TURN) + now - slip.at) / slip.ringFor, false, now, slip.ringFor); }
            }
            for (const p of posts) drawPost(c, p, now);
            drawHer(c, x, now, e);
            if (slip && slip.mode !== 'warn' && slip.mode !== 'caught') drawSlipper(c, now);
        },
        playerSpeedMul: () => 1,
        drawOver(c, now) { if (state !== 'death') ads.draw(c, now); }
    };
    // ---- drawing. p.clip = [sheet, picture]; without one it is her standing picture. lean (+ = towards him), sy (squash), dx and dy move whichever it is.
    function at(t, k) { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return mix(k[i - 1][1], k[i][1], (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return k[k.length - 1][1]; }
    function there(t, n) { t %= n * 2 - 2; return t < n ? t : n * 2 - 2 - t; }   // forwards then backwards through n pictures, so it never jumps
    function pose(now, e) {
        const p = { lean: 0, sy: 1 + .007 * Math.sin(now / 620), dx: 0, dy: 0, glow: 1 }, show = (n, i) => { if (has(n)) p.clip = [n, i]; return p; };
        if (state === 'death') { p.sy = 1; return show('death', at(e, DEATH)); }   // her knees go, she lies down, and then her phone dies too
        if (now - hurtAt < (hurtHeavy ? HEAVY_MS : HURT_MS)) { const n = hurtHeavy ? 'heavy' : 'hurt'; return show(n, (now - hurtAt) / (hurtHeavy ? HEAVY_MS : HURT_MS) * (clips[n]?.frames.length || 1)); }
        if (now - leanAt < LEAN_MS * 2) { const k = Math.sin(clamp01((now - leanAt) / (LEAN_MS * 2)) * Math.PI); p.lean = -.34 * Math.pow(k, .7); p.dx = -22 * k; }
        if (now - cdSeen < 150) return show('count', at(cdElapsed, COUNT_AT));   // 3-2-1-FIGHT: one huge yawn. It starts on 3, her arm is right up all through 2, and she is back on her phone by FIGHT.
        if (state === 'snort') { const hold = e > 380 && e < SNORT_MS - 400; if (hold) p.dy = -3 * Math.max(0, Math.sin(e / 62)); return show('snort', hold ? 9 + there((e - 380) / 85, 9) : at(e, SNORT)); }
        if (state === 'dazed') { p.lean = .09 * Math.sin(e / 260); p.sy = .97; }
        else if (state === 'scroll') {   // swipe after swipe after swipe, a whole number of them
            const S = SWIPE, all = D_WARN + D_RUN, mid = all - S.in - S.out, one = mid / Math.round(mid / 580);
            return show('swipe', e < S.in ? e / S.in * S.loop : e < all - S.out ? S.loop + (e - S.in) % one / one * S.n : S.loop + S.n + (e - all + S.out) / S.out * 9.9);
        } else if (state === 'ads') return show('swipe', at(e, [[0, 0], [500, 14], [A_MS, 20]]));   // one tap on a link
        else if (state === 'idle' && was === 'ads' && e < 380) return show('swipe', 31 + e / 380 * 9.9);
        else if (state === 'slipper' && slip) {
            if (slip.mode === 'warn') return show('kick', e / S_WARN * (KICKED - .1));
            if (slip.mode === 'caught') return show('kick', (KICKED - .1) * (1 - clamp01((now - slip.at) / S_CATCH)));   // the kick backwards: her foot is out for it and comes down with the slipper on
            const due = slip.mode === 'back' ? Math.abs(slip.x - api.getX()) / S_SPEED * 1000 : 1e9;
            return show('kick', due < 420 ? KICKED + (BARE - KICKED) * clamp01((due - 120) / 300) : Math.min(BARE, KICKED + (now - slip.off) / 42));
        } else if (state === 'duvet') {
            const q = clamp01((now - bumpAt) / 260); p.sy = 1 + .006 * Math.sin(now / 620) + .03 * Math.sin(q * Math.PI * 2) * (1 - q); p.dx = -9 * Math.sin(q * Math.PI);
            return show('duvet', e < B_WRAP ? e / B_WRAP * WRAPPED : e < B_MS ? WRAPPED + there((e - B_WRAP) / 260, 9) : (WRAPPED - .1) * (1 - clamp01((e - B_MS) / B_UNWRAP)));
        } else if (walking) { p.sy = 1; return show('walk', walkT % 36); }
        return p;
    }
    function figure(c, p, now) {
        const R = 250, flick = p.glow * (.85 + .15 * Math.sin(Math.floor(now / 700) * 2.7));
        if (p.clip) { const a = clips[p.clip[0]], [sx, sy, w, h, ox, oy] = a.frames[Math.max(0, Math.min(a.frames.length - 1, Math.floor(p.clip[1])))]; c.drawImage(a.img, sx, sy, w, h, FOOT + ox, PH + oy, w * a.k, h * a.k); return; }
        const g = c.createRadialGradient(...PHONE, 10, ...PHONE, R); g.addColorStop(0, `rgba(150,225,255,${Math.min(.85, .5 * flick)})`); g.addColorStop(1, 'rgba(60,140,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(...PHONE, R, 0, 6.283); c.fill();
        if (ready(pics.body)) c.drawImage(pics.body, 0, 0, PW, PH); else { c.fillStyle = 'rgba(140,110,255,.4)'; c.beginPath(); c.ellipse(FOOT, 780, 240, 690, 0, 0, 6.283); c.fill(); }
    }
    function drawHer(c, x, now, e) {
        const fy = api.floorY + 10, p = pose(now, e), f = face === 'left' ? 1 : -1, kind = p.clip?.[0] || 'body', down = state === 'death' ? ease((e - 700) / 700) : 0;
        if (shown && shown.kind !== kind) melt = { p: shown.p, at: now };
        shown = { kind, p };
        c.save(); c.fillStyle = SH(.34); c.beginPath(); c.ellipse(x, fy - 6, 112 + 170 * down, 14, 0, 0, Math.PI * 2); c.fill(); c.restore();
        c.save(); c.translate(Math.round(x - p.dx * f), fy + p.dy); c.scale(f, 1); c.rotate(-p.lean); c.scale(1, p.sy); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.scale(RS, RS); c.translate(-FOOT, -PH);   // from here on: pixels of her own picture
        figure(c, p, now);
        const left = melt ? 1 - (now - melt.at) / MELT_MS : 0;
        if (left > 0 && left <= 1) { c.globalAlpha *= left; figure(c, melt.p, now); } else melt = null;   // one clip melts into the next
        c.restore();
        const top = fy - H - 6;
        if (state === 'duvet' && e > B_WRAP && e < B_MS) words(c, x + 70 * f, top + 60, now, 'z', '#cfe0ff', 900);
        if (state === 'snort' && e > 300 && e < SNORT_MS - 200) words(c, x - 60 * f, top + 50, now, 'ha', '#ffd9f4', 520);
        if (state === 'dazed') for (let i = 0; i < 4; i++) { const a = now / 330 + i * 1.571; c.save(); c.globalAlpha = .6 + .4 * Math.sin(a); c.fillStyle = '#ffe27a'; c.strokeStyle = '#140a1e'; c.lineWidth = 3; star(c, x - 50 * f + Math.cos(a) * 84, top + 46 + Math.sin(a) * 17, 11); c.restore(); }
    }
    // little words that drift up from her: Zs in bed, laughs at a video
    function words(c, x, y, now, text, col, gap) {
        for (let i = 0; i < 3; i++) { const t = (now / gap + i / 3 * 2) % 2 / 2; c.save(); c.globalAlpha = Math.sin(t * Math.PI); c.translate(x + Math.sin(t * 5 + i * 2) * 26 + (i - 1) * 24, y - t * 70); c.rotate(Math.sin(i * 3) * .2); c.font = `bold italic ${22 + t * 16}px Georgia, serif`; c.textAlign = 'center'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#140a1e'; c.strokeText(text, 0, 0); c.fillStyle = col; c.fillText(text, 0, 0); c.restore(); }
    }
    function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.571 + i * .6283, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill(); }
    function drawFloor(c, now, e) {   // the floor turns into a feed: pale lines sliding towards her, so which way to run is obvious
        const a = e < D_WARN ? .35 * clamp01(e / 400) : Math.min(1, clamp01((D_WARN + D_RUN - e) / 400)), top = api.floorY - 42, bottom = api.H, to = Math.sign(api.getX() - api.playerX()) || 1, mid = api.W / 2;
        c.save(); c.beginPath(); c.rect(0, top, api.W, bottom - top); c.clip(); c.globalAlpha = a;
        const g = c.createLinearGradient(0, top, 0, bottom); g.addColorStop(0, 'rgba(130,90,255,.05)'); g.addColorStop(1, 'rgba(130,90,255,.3)'); c.fillStyle = g; c.fillRect(0, top, api.W, bottom - top);
        c.lineJoin = 'round'; c.lineCap = 'round';
        for (let i = -9; i < 10; i++) { const w = ((i * 170 + floor) % 3230 + 4845) % 3230 - 1615, at = y => mid + w * (.86 + .5 * (y - top) / (bottom - top)), my = (top + bottom) / 2; c.strokeStyle = 'rgba(205,190,255,.5)'; c.lineWidth = 7; c.beginPath(); c.moveTo(at(top + 8) - 18 * to, top + 8); c.lineTo(at(my) + 26 * to, my); c.lineTo(at(bottom - 8) - 18 * to, bottom - 8); c.stroke(); }
        c.restore();
    }
    function drawPost(c, p, now) {   // somebody's post, sliding along the floor: jump it
        const w = P_HALF * 2 + 6, y = api.floorY + 8, hue = ['#ff7ab8', '#7ad0ff', '#ffc46b', '#9be07a'][p.n];
        c.save(); c.translate(p.x, y); c.fillStyle = SH(.32); c.beginPath(); c.ellipse(0, 2, w * .55, 10, 0, 0, 6.283); c.fill(); c.shadowColor = 'rgba(190,110,255,.95)'; c.shadowBlur = 18 + 5 * Math.sin(now / 120);
        c.beginPath(); c.roundRect(-w / 2, -P_H, w, P_H, 10); c.fillStyle = '#f6f2ff'; c.fill(); c.shadowBlur = 0; c.lineWidth = 5; c.strokeStyle = '#140a1e'; c.stroke();
        c.fillStyle = hue; c.beginPath(); c.roundRect(-w / 2 + 9, -P_H + 23, w - 18, P_H - 44, 5); c.fill(); c.beginPath(); c.arc(-w / 2 + 16, -P_H + 13, 6, 0, 6.283); c.fill();
        c.fillStyle = '#b9b2cc'; c.fillRect(-w / 2 + 28, -P_H + 10, 52, 6);
        c.fillStyle = '#e0304f'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('\u2665', -w / 2 + 11, -11); c.restore();
    }
    function drawSlipper(c, now) {   // her own slipper, cut from her picture. It flaps by squashing in and out, like a bat in a hurry
        const s = slip, im = pics.slipper, flap = Math.sin(now / 42), w = 320 * RS * 1.25, h = 190 * RS * 1.25, bob = s.mode === 'turn' ? Math.sin(now / 90) * 7 : Math.sin(now / 70) * 4;
        c.save(); c.fillStyle = SH(.25); c.beginPath(); c.ellipse(s.x, api.floorY + 6, 44, 8, 0, 0, 6.283); c.fill();
        c.translate(s.x, s.y + bob); c.rotate((s.mode === 'turn' ? Math.sin(now / 110) * .18 : .2 * s.to)); c.scale(s.to < 0 ? 1 + .1 * flap : -1 - .1 * flap, 1 - .16 * flap); c.shadowColor = 'rgba(255,214,90,.9)'; c.shadowBlur = 16;
        if (ready(im)) c.drawImage(im, -w / 2, -h / 2, w, h); else { c.fillStyle = '#2a2433'; c.beginPath(); c.ellipse(0, 0, w / 2, h / 2, 0, 0, 6.283); c.fill(); }
        c.restore();
    }
}
