// Goodbye Goth V12.08 - Fire Goth AND Ice Goth together: Level 4's second normal fight (Scarlett, 29 and 30 Dec).
// The fight screen (level1.js) only knows how to run ONE enemy. This file is that one enemy: inside it are the two real goths, each running her own
// file (fire-goth.js, ice-goth.js) with her own place, health bar and moves. This file decides whose turn it is, and runs the moves they do together.
//   - Only one of them attacks at a time. The other waits further back. Order: one solo each, then a joint move, and round again.
//   - Olly hits whichever goth he is facing. When one is beaten the other carries on alone.
// Joint moves: FREEZE AND FRY (Ice freezes his boots, Fire throws her bomb: mash Punch, then jump), STEAM CLOUD (they vanish in steam and come out on
// both sides of him), TORNADO (back to back, spinning across the arena: roll through it).
// SLINGSHOT (Fire swings Ice round by the hands and lets go: jump over her, or roll).
// The Slingshot and the Tornado are drawn from Scarlett's two joint clips (31 Dec), cut out by tools/build_fireice_clips.py into assets/characters/fireice/.
// If those pictures are missing or still loading, both moves fall back to stand-ins made from the goths' own frames. All numbers are PROVISIONAL.
import { createFireGoth } from './fire-goth.js?v=12210';
import { createIceGoth } from './ice-goth.js?v=12210';

export const DUO_HP = 60;                             // each. On their own they have 100.
const clamp01 = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
// ---- the joint clips
const DIR = 'assets/characters/fireice', V = new URL(import.meta.url).search, RS = .66, clips = {};
let loading = false;
function loadClips() {
    if (loading) return; loading = true; funnelImg.src = `${DIR}/tornado.webp${V}`;
    fetch(`${DIR}/atlas_data.json${V}`).then(r => r.json()).then(d => { for (const n in d) { const img = new Image(); img.src = `${DIR}/atlas/${n}.webp${V}`; clips[n] = { ...d[n], img }; } }).catch(() => { loading = false; });
}
// ---- the tornado itself: Scarlett's flat fire and ice picture (31 Dec), wrapped into a turning funnel by tools/build_fireice_tornado.py. n pictures of the near side, then n of the far side
const FUNNEL = { n: 24, cols: 9, w: 448, h: 570, floor: 40, turns: 1.35 }, funnelImg = new Image();   // turns = times round per second
const have = (...names) => names.every(n => clips[n]?.img.complete && clips[n].img.naturalWidth);
function put(c, name, i, x, floorY, flip, sx = 1) {   // one frame, boots on the floor at x. flip = mirrored
    const d = clips[name], [ax, ay, w, h, ox, oy] = d.frames[Math.max(0, Math.min(d.frames.length - 1, Math.floor(i)))], k = RS / d.scale;
    c.save(); c.translate(x, floorY); c.scale(flip ? -sx : sx, 1); c.drawImage(d.img, ax, ay, w, h, ox * RS, oy * RS, w * k, h * k); c.restore();
}
const along = (u, keys) => { for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) { const [a, p] = keys[i - 1], [b, q] = keys[i]; return p + (q - p) * (u - a) / (b - a); } return keys.at(-1)[1]; };
const nearest = (name, src) => { const f = clips[name].src; let b = 0; for (let i = 1; i < f.length; i++) if (Math.abs(f[i] - src) < Math.abs(f[b] - src)) b = i; return b; };
// how far through the Slingshot clip she is (clip frame numbers): hands, lean back, round behind, flung out low
const SLING_KEYS = [[0, 1], [.08, 7], [.2, 16], [.5, 34], [.72, 50], [1, 76]], HALF_FROM = .5;

export function createFireIceGoth(api) {
    loadClips();
    // ---- turns
    const GAP_MS = 700, GAP_TIRED = 350, STUCK_MS = 5000, SHOULDER = 275;   // SHOULDER = how far apart they stand, so you can always see both of them (Scarlett, 30 Dec)
    // ---- Freeze and Fry
    const ICE = 1.1, sp = ms => Math.round(ms / ICE), IN = sp(190);   // Ice Goth's animations run 10% faster (Scarlett, 30 Dec), here as in her own file
    const STOMP_AT = sp(1250), FROST_MS = 300, FROST_R = 105, MASHES = 6, FREEZE_MISS_REST = 1500;
    // ---- Steam Cloud
    const MIX_MS = sp(1400), SCALD_R = 260, SCALD_DMG = 10, CLOUD_MS = 1700, CLEAR_MS = 650, SIDE = 340, SECOND_MS = 950;
    // ---- Tornado
    const WIND_MS = 1500, SPIN_SPEED = 640, SPIN_R = 155, SPIN_DMG = 15, DIZZY_MS = 2400, HOLD = 63, LIFT_MS = 1050, TURN = 14;   // HOLD = half the space between them, LIFT_MS = how much of the wind-up is the clip, TURN = how fast they whirl
    // ---- Human Slingshot
    const SWING_MS = 1900, SWING_TURNS = 2, HALF_MS = 700, SWING_R = 353, SLIDE_SPEED = 900, SLIDE_FRONT = 210, SLIDE_BACK = 110, SLIDE_DMG = 14, CRASH_MS = 2300;   // FRONT / BACK = how far her boots and her dress reach
    const STEP_BACK = 330;                            // if Olly slips round behind Fire she turns, steps this far towards the middle and lets go that way instead
    const LO = 200, HI = api.W - 200, inArena = v => Math.max(LO, Math.min(HI, v));

    const mk = (id, name, x) => ({ id, name, x, hp: DUO_HP, dead: false, foe: null, alpha: 1 });
    const fire = mk('fire', 'FIRE GOTH', api.W - 500), ice = mk('ice', 'ICE GOTH', api.W - 200), both = [fire, ice];
    let focus = ice, turn = 'ice', turnAt = 0, began = false, last = null, planned = null, sinceJoint = {}, joint = null, lastT = 0, total = DUO_HP * 2;
    let frozen = null, crossing = null, flying = null, countAt = -1e9, crowdedAt = 0, puffs = [], frost = null;
    const JOINTS = ['freeze', 'steam', 'tornado', 'slingshot'], asked = {};
    const other = g => g === fire ? ice : fire, alive = () => both.filter(g => !g.dead);
    const face = (g, tx) => g.foe.look(tx < g.x ? 'left' : 'right');
    const safe = now => api.isDodging(now) || api.isAirborne();
    function as(g, fn) { const keep = api.getX(); api.setX(g.x); const r = fn(); api.setX(keep); return r; }   // the damage code measures from the enemy it knows about, so it is told which goth this hit is from
    function childApi(g) {
        return { ...api,
            getX: () => g.x, setX: v => { g.x = v; }, hpFrac: () => g.hp / DUO_HP,
            hurt: (...a) => as(g, () => api.hurt(...a)), hurtDirect: (...a) => as(g, () => api.hurtDirect(...a)),
            mayAttack: () => !joint && crossing !== g && (other(g).dead || turn === g.id && lastT >= turnAt),
            // Fire stands nearest to Olly (her moves are close ones) and Ice stands beside her, one goth's width further along (hers reach across the arena), so neither hides the other
            lane: () => {
                const px = api.playerX(), side = Math.sign(fire.x - px) || 1;
                if (g === fire || fire.dead || side !== Math.sign(ice.x - px)) return null;
                const d = Math.abs(fire.x - px) + SHOULDER, room = side > 0 ? HI - px : px - LO;
                return [Math.min(d, room - 5), d + 215];
            }
        };
    }
    fire.foe = createFireGoth(childApi(fire)); ice.foe = createIceGoth(childApi(ice));

    // ---- two health bars in the enemy plate (bars only, no numbers). The one Olly would hit is bright, the other is dimmed.
    const wrap = document.querySelector('#combat .combat-enemy-hp-wrap');
    document.querySelectorAll('.gg-duo-hp').forEach(n => n.remove());
    const COLOURS = { fire: 'linear-gradient(90deg,#b3260c,#ff9a3c)', ice: 'linear-gradient(90deg,#1f5fb8,#9fdcff)' };
    for (const g of both) {
        const d = document.createElement('div'); d.className = 'gg-duo-hp';
        d.innerHTML = '<div class="combat-enemy-hp-label"><span></span></div><div class="bar"><div style="height:100%;transition:width .12s linear"></div></div>';
        d.querySelector('span').textContent = g.name; g.row = d; g.bar = d.querySelector('.bar > div'); g.bar.style.background = COLOURS[g.id]; g.key = '';
        wrap?.parentElement.insertBefore(d, wrap);
    }
    if (wrap) wrap.style.display = 'none';
    function bars() { for (const g of both) { const k = g.hp + '|' + (g === focus); if (k !== g.key) { g.key = k; g.bar.style.width = g.hp / DUO_HP * 100 + '%'; g.row.style.opacity = g.dead ? .3 : g === focus ? 1 : .6; } } }
    bars();

    function teach(kind) { if (!asked[kind]) { asked[kind] = true; api.queueRingTutorial(kind); } }
    // V12.16: THEY COVER FOR EACH OTHER. Still one at a time, and still one move each before a move together. But whichever goth he has been picking on is not the one who
    // starts: her friend does. If he starts punching the one whose go it is before she has begun, they swap. And the move they do together is picked to suit him, not taken from a list.
    let first = 'ice';
    function chooseJoint() {
        const o = api.olly, w = {};
        for (const id of JOINTS) w[id] = 1 + (sinceJoint[id] ?? 2);              // the longer since they last did it, the likelier, so all four still turn up
        if (o.stillFor() > 1000) { w.freeze *= 1.8; w.steam *= 1.4; }           // rooted to the spot: freeze his boots
        if (o.nearFor() > 1800 || o.punches(4000) >= 2) w.steam *= 2;           // in their faces: they close in from both sides
        if (o.jumps(7000) >= 3) w.tornado *= 2;                                 // always jumping: the one he has to roll through
        if (o.dodges(7000) >= 2 || o.farFor() > 1200) w.slingshot *= 1.8;       // rolling about or keeping away: they throw her at him
        if (ice.foe.daggersOut()) w.freeze = 0;
        for (const id of JOINTS) if (sinceJoint[id] === 0) w[id] = 0;            // never the same one twice running
        return o.choose(w);
    }
    function swapTurn(now) { const g = turn === 'ice' ? ice : fire, m = other(g); if (joint || began || crossing || last === m.id || !m.foe.free(now)) return; turn = first = m.id; turnAt = Math.min(turnAt, now + 300); }
    function pass(now, gap) {
        last = turn;
        if (turn === 'joint') turn = first = focus === ice ? 'fire' : 'ice'; else turn = turn === first ? other(turn === 'ice' ? ice : fire).id : 'joint';
        began = false; turnAt = now + (gap ?? (api.olly.tired() ? GAP_TIRED : GAP_MS));
    }
    // Olly hits the goth he is facing if she is in reach, otherwise the nearer one
    function aim() {
        const a = alive(); if (a.length < 2) { if (a[0]) focus = a[0]; return; }
        const px = api.playerX(), s = api.facing() === 'left' ? -1 : 1, d = g => Math.abs(g.x - px) - (g === focus ? 40 : 0);
        const can = a.filter(g => g.alpha > .5 && g !== crossing && g !== flying); if (can.length === 1) { focus = can[0]; return; }
        const ahead = a.filter(g => (g.x - px) * s > 0 && Math.abs(g.x - px) <= 330).sort((p, q) => d(p) - d(q))[0];
        focus = ahead || a.slice().sort((p, q) => d(p) - d(q))[0];
    }
    const step = (g, to, speed, dt) => { const d = to - g.x, m = Math.min(Math.abs(d), speed * dt); g.x = inArena(g.x + Math.sign(d) * m); return Math.abs(d) < 12; };
    // pictures for the joint moves: standing and walking for each of them
    const stand = g => g === fire ? () => ({ name: 'ring', index: 0 }) : (e, now, h) => h.hub();
    const walk = g => g === fire ? e => ({ name: 'walk', index: e / 60 % 49 }) : (e, now, h) => e < 150 ? h.br('walk-in', e / 150) : ({ name: 'walk', index: (15 + (e - 150) / sp(26)) % 43 });
    function goTo(g, to, speed, dt, now) {   // walks her there; true when she has arrived
        if (Math.abs(to - g.x) < 12) { if (g.walking) { g.walking = false; g.foe.act(stand(g), now); } return true; }
        if (!g.walking) { g.walking = true; g.foe.act(walk(g), now); }
        face(g, to); return step(g, to, speed, dt);
    }

    // ------------------------------------------------------------------ joint moves
    function startJoint(now) {
        const id = planned || chooseJoint();
        if (id === 'freeze' && ice.foe.daggersOut()) return;   // frozen next to one of her daggers would not be fair: wait for them to melt
        planned = null; for (const j of JOINTS) sinceJoint[j] = j === id ? 0 : (sinceJoint[j] ?? 2) + 1;
        joint = { id, phase: 'place', at: now, began: now }; crossing = null;
        for (const g of both) { g.walking = false; g.foe.act(stand(g), now); }
        // PLACEHOLDER wording (the small line under the fight), like every line in this file: Scarlett has not approved these.
        api.status(id === 'freeze' ? 'Ice Goth is looking at your boots.' : id === 'steam' ? 'They have turned to face each other. Never good.' : id === 'tornado' ? 'They have linked arms.' : 'They are holding hands. How sweet.');
    }
    const phase = (p, now) => { joint.phase = p; joint.at = now; };
    function endJoint(now, hold = 0) {
        joint = flying = null; for (const g of alive()) { g.alpha = 1; g.walking = false; if (g.foe.state() === 'act') { face(g, api.playerX()); g.foe.rest(now, hold, hold + 300); } }
        turn = 'joint'; pass(now, hold);
    }
    function thaw(now, freed) {
        if (!frozen) return;
        frozen = null; api.stunPlayer(0); ice.foe.chips(api.playerX(), api.floorY - 20, 10, 330, now); api.sfx('chain-impact', .5, 1.6);
        if (freed) api.status('Free! JUMP!');
    }
    const moves = {
        freeze(dt, now, e) {
            const px = api.playerX(), J = joint;
            if (J.phase === 'place') {   // Fire comes into bomb range while Ice plants herself
                face(ice, px);
                const s = Math.sign(fire.x - px) || 1, want = Math.abs(fire.x - px) > 380 ? px + s * 360 : Math.abs(fire.x - px) < 230 ? px + s * 250 : fire.x;
                if (goTo(fire, inArena(want), 330, dt, now) || e > 1200) {
                    fire.walking = false; fire.foe.act(stand(fire), now); face(fire, px); phase('stomp', now); teach('purple');
                    api.olly.expectHit(STOMP_AT + FROST_MS);
                    ice.foe.act((t, n, h) => t < IN ? h.br('stomp-in', t / IN) : { name: 'stomp', index: t < STOMP_AT ? 6 + (t - IN) / (STOMP_AT - IN) * 22 : 28 + Math.min(20, (t - STOMP_AT) / sp(50)) }, now);
                }
                return;
            }
            if (J.phase === 'stomp') {
                face(ice, px); face(fire, px); J.spot = px;
                if (e >= STOMP_AT) { phase('frost', now); frost = { from: ice.x + Math.sign(J.spot - ice.x) * 70, to: J.spot, at: now }; api.shake?.(.5); api.warnSfx?.('slam', .9); }
                return;
            }
            if (J.phase === 'frost') {
                if (e < FROST_MS) return;
                if (Math.abs(px - J.spot) < FROST_R && !safe(now)) {
                    frozen = { at: now, mash: 0, hitAt: 0 }; api.stunPlayer(60000);   // held until he breaks out or the fire melts it
                    api.sfx('chain-impact', .7, 1.8); api.status('FROZEN TO THE FLOOR! Mash the punch button to break free.');
                    ice.foe.rest(now, 1500, 2500); fire.foe.look(px < fire.x ? 'left' : 'right'); fire.foe.go('bomb', now); api.status('FROZEN TO THE FLOOR! Mash the punch button to break free.'); phase('fry', now);
                } else { api.status('The frost gets nobody. They both look a bit silly.'); endJoint(now, FREEZE_MISS_REST); }
                return;
            }
            // the fire bomb is Fire Goth's own attack, so its yellow ring, its flames and its damage are hers. If he is still stuck when it goes off, the fire melts the ice.
            if (frozen && now - J.at > 2250) thaw(now, false);
            if (fire.foe.state() !== 'bomb') { thaw(now, false); endJoint(now, 900); }
        },
        steam(dt, now, e) {
            const J = joint, px = api.playerX();
            if (J.phase === 'place') {   // they stand facing each other
                const l = fire.x <= ice.x ? fire : ice, r = other(l), mid = Math.max(LO + 150, Math.min(HI - 150, (l.x + r.x) / 2));
                const a = goTo(l, mid - 150, 330, dt, now), b = goTo(r, mid + 150, 330, dt, now);
                if (a && b || e > 1800) {
                    for (const g of both) g.walking = false;
                    face(fire, ice.x); face(ice, fire.x); J.mid = (fire.x + ice.x) / 2; phase('mix', now); teach('purple'); api.olly.expectHit(MIX_MS); api.warnSfx?.('windup', .6);
                    fire.foe.act(t => ({ name: 'ring', index: Math.min(30, t / MIX_MS * 28) }), now, { safe: false });
                    ice.foe.act((t, n, h) => t < IN ? h.br('breath-in', t / IN) : { name: 'breath', index: Math.min(16, 2 + (t - IN) / (MIX_MS - IN) * 14) }, now);
                }
                return;
            }
            if (J.phase === 'mix') {
                if (e > MIX_MS * .55) puff(J.mid, api.floorY - 210, 1, 60, now);
                if (e < MIX_MS) return;
                phase('cloud', now); api.shake?.(.5); api.sfx('olly-arrow-whoosh', .9, .45); api.status('Steam. Everywhere. Lovely for the skin.');
                puff(J.mid, api.floorY - 190, 26, 420, now);
                if (Math.abs(px - J.mid) < SCALD_R && !safe(now)) as({ x: J.mid }, () => api.hurtDirect(SCALD_DMG, 'SCALDED'));
                for (const g of both) g.foe.act(stand(g), now, { safe: true });
                return;
            }
            if (J.phase === 'cloud') {
                for (const g of both) g.alpha = 1 - clamp01(e / 260);
                if (e < CLOUD_MS - 500) puff(J.mid + (Math.random() - .5) * 900, api.floorY - 60 - Math.random() * 330, Math.random() < dt * 40 ? 1 : 0, 90, now);
                if (e < CLOUD_MS) return;
                // out they come, one each side of wherever he is now. Against a wall there is no room behind him, so the second one stands behind the first.
                let spots = [px - SIDE, px + SIDE];
                if (spots[0] < LO - 60) spots = [px + SIDE, px + SIDE + 290]; else if (spots[1] > HI + 60) spots = [px - SIDE, px - SIDE - 290];
                const swap = Math.random() < .5 ? 0 : 1; fire.x = inArena(spots[swap]); ice.x = inArena(spots[1 - swap]);
                for (const g of both) { face(g, px); puff(g.x, api.floorY - 200, 7, 150, now); }
                phase('out', now); return;
            }
            if (J.phase === 'out') {
                for (const g of both) { g.alpha = clamp01(e / CLEAR_MS); face(g, px); }
                if (e < CLEAR_MS) return;
                fire.foe.go('claw', now); phase('pincer', now); return;
            }
            if (!J.second && e >= SECOND_MS) { J.second = true; face(ice, px); ice.foe.go('stomp', now); }   // one after the other, never at the same moment
            if (J.second && fire.foe.state() === 'idle' && ice.foe.state() === 'idle') endJoint(now, 500);
        },
        tornado(dt, now, e) {
            const J = joint, px = api.playerX();
            if (J.phase === 'place') {   // back to back at the side of the arena furthest from him
                J.side ??= px < api.W / 2 ? 1 : -1;
                const x = J.side > 0 ? HI - 70 : LO + 70, a = goTo(fire, x + HOLD * J.side, 420, dt, now), b = goTo(ice, x - HOLD * J.side, 420, dt, now);
                if (a && b || e > 2600) { J.x = x; for (const g of both) g.walking = false; phase('wind', now); teach('red'); api.olly.expectHit(WIND_MS + Math.abs(px - x) / SPIN_SPEED * 1000); api.warnSfx?.('windup', .8); for (const g of both) g.foe.act(() => null, now); }
                return;
            }
            if (J.phase === 'wind') { fire.x = ice.x = J.x; if (e >= WIND_MS) { phase('spin', now); api.shake?.(.4); api.status('Fire. Ice. Spinning. Roll!'); } return; }
            if (J.phase === 'spin') {
                J.x += -J.side * SPIN_SPEED * dt; fire.x = ice.x = J.x;
                if (now - (J.whoosh || 0) > 420) { J.whoosh = now; api.sfx('olly-arrow-whoosh', .5, .7); }
                if (!J.hit && Math.abs(px - J.x) < SPIN_R && !api.isDodging(now)) { J.hit = true; as({ x: J.x }, () => api.hurtDirect(SPIN_DMG, 'TORNADO')); }
                if (J.side > 0 ? J.x > LO + 90 : J.x < HI - 90) return;
                { const m = Math.max(LO + 140, Math.min(HI - 140, J.x)); fire.x = m + 140; ice.x = m - 140; } face(fire, px); face(ice, px);
                fire.foe.act(t => ({ name: 'hurt', index: 14 + 6 * Math.sin(t / 260) }), now); ice.foe.act(t => ({ name: 'hurt', index: 24 + 4 * Math.sin(t / sp(240)) }), now);   // giddy: this is the opening
                api.status('Too much spinning. They are giddy. Get them!'); phase('dizzy', now); return;
            }
            if (e >= DIZZY_MS) endJoint(now, 200);
        },
        slingshot(dt, now, e) {
            const J = joint, px = api.playerX();
            if (J.phase === 'place') {   // Fire at the side furthest from him, Ice between them
                J.side ??= px < api.W / 2 ? 1 : -1;
                const x = J.side > 0 ? HI - 20 : LO + 20, a = goTo(fire, x, 420, dt, now), b = goTo(ice, x - 383 * J.side, 420, dt, now);
                if (a && b || e > 2600) {
                    J.x = fire.x; J.a = 0; for (const g of both) { g.walking = false; g.foe.act(() => null, now); }
                    phase('swing', now); teach('red'); api.olly.expectHit(SWING_MS + Math.max(0, Math.abs(px - J.x) - SWING_R - SLIDE_FRONT) / SLIDE_SPEED * 1000); api.warnSfx?.('windup', .8);
                }
                return;
            }
            if (J.phase === 'swing') {   // round she goes, faster and faster, and always lets go on the side Olly is on
                J.a = SWING_TURNS * 2 * Math.PI * Math.pow(clamp01(e / SWING_MS), 1.6) + Math.PI * clamp01((e - SWING_MS) / HALF_MS); flying = ice;
                if (e < SWING_MS) { ice.x = J.x - J.side * SWING_R; return; }
                if (!J.half && (J.x - px) * J.side < 0) { J.half = true; J.from = J.x; J.side = -J.side; }      // he has slipped round behind her: she swings Ice round once more, so there is no safe side to stand on
                if (J.half) {
                    const u = clamp01((e - SWING_MS) / HALF_MS); J.x = fire.x = J.from + J.side * STEP_BACK * ease(u); ice.x = J.x - J.side * SWING_R * u;
                    if (!J.hit && u > .6 && (J.x - px) * J.side > 0 && Math.abs(px - J.x) < SWING_R + SLIDE_FRONT && !safe(now)) { J.hit = true; as({ x: ice.x }, () => api.hurtDirect(SLIDE_DMG, 'FLYING GOTH')); }
                    if (u < 1) return;
                }
                ice.x = J.x - J.side * SWING_R; if (!J.hit && (J.x - px) * J.side > 0 && (px - ice.x) * J.side > 0 && !safe(now)) { J.hit = true; as({ x: ice.x }, () => api.hurtDirect(SLIDE_DMG, 'FLYING GOTH')); }   // standing in between them is not a way out either
                phase('slide', now); api.shake?.(.3); api.sfx('olly-arrow-whoosh', .9, .6); api.status('She let go. JUMP!');
                fire.foe.look(J.side > 0 ? 'left' : 'right'); fire.foe.act(() => have('sling-fire') ? null : { name: 'claw', index: 5 }, now); return;
            }
            if (J.phase === 'slide') {
                ice.x -= J.side * SLIDE_SPEED * dt;
                if (Math.random() < dt * 40) ice.foe.chips(ice.x + J.side * 90, api.floorY - 6, 1, 170, now);
                const ahead = (ice.x - px) * J.side; if (!J.hit && ahead < SLIDE_FRONT && ahead > -SLIDE_BACK && !safe(now)) { J.hit = true; as({ x: ice.x }, () => api.hurtDirect(SLIDE_DMG, 'FLYING GOTH')); }
                if (J.side > 0 ? ice.x > LO + 60 : ice.x < HI - 60) return;
                ice.x = J.side > 0 ? LO + 60 : HI - 60; flying = null; face(ice, fire.x); ice.foe.chips(ice.x, api.floorY - 40, 12, 380, now); api.shake?.(.6); api.warnSfx?.('slam', .9);
                ice.foe.act(t => ({ name: 'hurt', index: t < sp(1400) ? t / sp(1400) * 24 : 24 + 4 * Math.sin((t - sp(1400)) / sp(240)) }), now);   // she has hit the wall: this is the opening
                fire.foe.rest(now, 900, 1400); api.status('Ice Goth has met the wall. Go and say hello.'); phase('crash', now); return;
            }
            if (e >= CRASH_MS) endJoint(now, 200);
        }
    };

    // ------------------------------------------------------------------ one of them is beaten
    function kill(g, now) {
        g.dead = true; g.hp = 0; g.alpha = 1; crossing = null; thaw(now, false); frost = null;
        const mate = other(g), J = joint;
        if (J?.id === 'tornado' && (J.phase === 'wind' || J.phase === 'spin')) { { const m = Math.max(LO + 140, Math.min(HI - 140, J.x)); fire.x = m + 140; ice.x = m - 140; } }
        g.foe.die(now);
        joint = flying = null;
        if (!mate.dead) { mate.alpha = 1; mate.walking = false; if (mate.foe.state() === 'act') mate.foe.rest(now, 900, 1300); mate.foe.rile?.(); api.status(`${g === fire ? 'Fire' : 'Ice'} Goth is out. ${mate === fire ? 'Fire' : 'Ice'} Goth is furious.`); }
        aim(); api.setX(focus.x); bars();
    }

    // ------------------------------------------------------------------ steam
    function puff(x, y, n, spread, now) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * spread; puffs.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * .55, vx: Math.cos(a) * r * .35, vy: -14 - Math.random() * 26, r: 70 + Math.random() * 80, born: now, life: 1500 + Math.random() * 900, k: Math.random() * 6 }); } }
    let puffPic = null;
    function drawPuffs(c, now) {
        if (!puffs.length) return;
        if (!puffPic) {   // one cloud, drawn once: soft lobes with a cool shaded underside
            puffPic = document.createElement('canvas'); puffPic.width = puffPic.height = 200; const g = puffPic.getContext('2d');
            for (const [col, dy] of [['150,165,205', 9], ['246,248,255', 0]]) for (const [x, y, r] of [[100, 100, 62], [58, 112, 40], [142, 112, 42], [78, 72, 42], [126, 70, 40]]) {
                const q = g.createRadialGradient(x, y + dy, r * .35, x, y + dy, r); q.addColorStop(0, `rgba(${col},.75)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y + dy, r, 0, 6.29); g.fill();
            }
        }
        const px = api.playerX();
        for (const p of puffs) {
            const t = clamp01((now - p.born) / p.life), r = p.r * (.55 + 1.1 * ease(t)), x = p.x + p.vx * t * p.life / 1000, y = p.y + p.vy * t * p.life / 1000;
            const near = Math.abs(x - px) < 150 && y > api.floorY - 330 ? .45 : 1;   // thinner in front of Olly, so he is never lost in it
            c.save(); c.globalAlpha = Math.min(1, t * 9) * Math.pow(1 - t, .8) * .95 * near; c.translate(x, y); c.rotate(Math.sin(p.k + t) * .3); c.drawImage(puffPic, -r, -r, r * 2, r * 2); c.restore();
        }
    }
    // ------------------------------------------------------------------ frost along the floor, and the ice on his boots
    function shard(c, n, x, y, k, rot = 0, sy = 1) { const im = ice.foe.pic('shard-' + (1 + n % 5)); if (!im) return; c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k * sy); c.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight, im.naturalWidth, im.naturalHeight); c.restore(); }
    function drawFrost(c, now) {
        if (!frost) return;
        const t = (now - frost.at) / FROST_MS, fade = 1 - clamp01((now - frost.at - FROST_MS - 500) / 500); if (fade <= 0) { frost = null; return; }
        const d = frost.to - frost.from, n = Math.max(4, Math.round(Math.abs(d) / 34));
        c.save(); c.globalAlpha *= fade;
        for (let i = 0; i <= n; i++) { const u = i / n; if (u > t) break; const up = ease((t - u) * 4); shard(c, i, frost.from + d * u, api.floorY + 14 + (i % 3) * 4, .26 + .07 * (i % 3), (i % 2 ? .22 : -.18) * Math.sign(d || 1), up); }
        c.restore();
    }
    function drawIceBoots(c, now) {
        if (!frozen) return;
        const x = api.playerX(), y = api.floorY + 24, up = ease((now - frozen.at) / 140), jig = now - frozen.hitAt < 110 ? Math.sin(now / 12) * 5 : 0, left = 1 - frozen.mash / MASHES;
        c.save(); c.translate(x + jig, y); c.scale(1, up);
        const g = c.createLinearGradient(0, -78, 0, 0); g.addColorStop(0, 'rgba(214,240,255,.72)'); g.addColorStop(1, 'rgba(96,160,232,.88)');
        c.beginPath(); c.moveTo(-74, 0); c.lineTo(-62, -40); c.lineTo(-44, -34); c.lineTo(-30, -78); c.lineTo(-8, -52); c.lineTo(14, -84); c.lineTo(32, -46); c.lineTo(50, -62); c.lineTo(72, 0); c.closePath();
        c.fillStyle = g; c.fill(); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#1d4a94'; c.stroke();
        c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-52, -8); c.lineTo(-32, -58); c.moveTo(0, -10); c.lineTo(12, -66); c.stroke();
        c.strokeStyle = '#143a78'; c.lineWidth = 3; c.beginPath();   // a new crack for every press
        for (let i = 0; i < frozen.mash; i++) { const cx = -46 + i * 19; c.moveTo(cx, -2); c.lineTo(cx + 8, -20); c.lineTo(cx - 3, -34); c.lineTo(cx + 7, -50); }
        c.stroke(); c.restore();
        const w = 150, bx = x - w / 2, by = api.floorY - 372;   // how much ice is left (a bar, no numbers), the same idea as breaking out of Devil's Fingers' cocoon
        c.save(); c.fillStyle = 'rgba(12,8,18,.8)'; c.fillRect(bx - 3, by - 3, w + 6, 16); c.fillStyle = '#9fdcff'; c.fillRect(bx, by, w * left, 10); c.strokeStyle = '#efb7c9'; c.lineWidth = 1.5; c.strokeRect(bx - 3, by - 3, w + 6, 16); c.restore();
    }
    // ------------------------------------------------------------------ the tornado
    function drawFunnel(c, now, x, fy, far, flip, grow, fade = 0) {   // far = the half behind them. grow 0 to 1 = it rises out of the floor. fade 0 to 1 = it blows apart
        const F = FUNNEL, i = Math.floor(now / 1000 * F.turns * F.n) % F.n + (far ? F.n : 0), wide = (.55 + .45 * grow) * (1 + .5 * fade), tall = 1.2 * (.15 + .85 * grow);   // 1.2 = tall enough for the thick flames to pass over their heads, not across their faces
        c.save(); c.globalAlpha *= Math.min(1, grow * 2) * (1 - fade); c.translate(x, fy + 6); c.scale(flip ? -wide : wide, tall);
        c.drawImage(funnelImg, i % F.cols * F.w, Math.floor(i / F.cols) * F.h, F.w, F.h, -F.w / 2, F.floor - F.h, F.w, F.h); c.restore();
    }
    function drawTornado(c, now, J, grow, speed) {
        const swirl = funnelImg.complete && funnelImg.naturalWidth > 0;
        const fy = api.floorY, H = 520, x = J.x, e = now - J.at, flip = J.side > 0;
        c.save(); c.fillStyle = `rgba(0,0,0,${.3 * grow})`; c.beginPath(); c.ellipse(x, fy + 4, 130, 16, 0, 0, 6.29); c.fill(); c.restore();
        if (swirl) drawFunnel(c, now, x, fy, true, flip, grow);
        if (have('torn', 'torn-fire', 'torn-ice')) {
            if (J.phase === 'wind' && e < LIFT_MS) put(c, 'torn', e / LIFT_MS * clips.torn.frames.length, x, fy, flip);      // the clip: back to back, a grin, round to face each other, hair lifting
            else {   // then each goth's own half of the clip, hair and skirts flying, is carried round in a circle: the clip itself never makes the full turn
                const w = (WIND_MS - LIFT_MS) / 1000, t = J.phase === 'wind' ? (e - LIFT_MS) / 1000 : w + e / 1000, a = t < w ? TURN * t * t / w / 2 : TURN * (t - w / 2), co = Math.cos(a), sx = .62 + .38 * Math.abs(co);
                const n = clips['torn-fire'].frames.length, i = t * 30 % n, half = (name, k) => { const at = k * co * (flip ? -1 : 1); put(c, name, i, x + at * HOLD, fy, (at > 0) !== (k > 0), sx); };
                const list = [['torn-fire', -1], ['torn-ice', 1]]; if (Math.sin(a) > 0) list.reverse(); for (const [name, k] of list) half(name, k);
            }
        }
        else {   // STAND-IN if the clip is missing: their own standing frames turning on the spot, whichever is in front drawn last
            const a = now / 1000 * speed, s = Math.sin(a), co = Math.cos(a);
            const one = (g, k) => { const sx = .62 + .38 * Math.abs(co), name = g === fire ? 'ring' : 'hurt', idx = g === fire ? 10 : 27; g.foe.pose(c, name, idx, x + k * co * 62, co * k > 0 ? 'right' : 'left', 1, sx, 1); };
            const list = s > 0 ? [[ice, -1], [fire, 1]] : [[fire, 1], [ice, -1]]; for (const [g, k] of list) one(g, k);
        }
        if (swirl) { drawFunnel(c, now, x, fy, false, flip, grow); return; }
        // STAND-IN if the picture is missing: ribbons of fire and ice winding up round them, front halves only so the goths stay visible
        c.save(); c.lineCap = 'round';
        for (let i = 0; i < 12; i++) {
            const u = (i / 12 + now / 2600) % 1, y = fy - 8 - u * H, w = (70 + 125 * u) * grow, a0 = now / 1000 * (speed * .8) + i * 2.4, hot = i % 2;
            c.globalAlpha = grow * Math.min(1, u * 6, (1 - u) * 4) * .85;
            for (const [lw, col] of hot ? [[17, '#8c1d05'], [12, '#ff7a1c'], [5, '#ffe28a']] : [[17, '#1d4a94'], [12, '#8fd0ff'], [5, '#ffffff']]) {
                c.lineWidth = lw * (.6 + .6 * u); c.strokeStyle = col; c.beginPath(); const p = (a0 % 3.14 + 3.14) % 3.14, len = 1.15;
                for (let k = 0; k <= 10; k++) { const q = Math.min(3.14, p + len * k / 10); c.lineTo(x + Math.cos(q) * w, y + Math.sin(q) * w * .2); }
                c.stroke();
            }
        }
        c.restore();
    }

    // ------------------------------------------------------------------ the slingshot
    function drawSling(c, now, J) {
        const fy = api.floorY, flip = J.side > 0;
        if (have('sling', 'sling-fire', 'sling-ice')) {
            const e = now - J.at, shade = (x, w) => { c.save(); c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x, fy + 3, w, 13, 0, 0, 6.29); c.fill(); c.restore(); };
            if (J.phase === 'swing') { const u = J.half ? HALF_FROM + (1 - HALF_FROM) * clamp01((e - SWING_MS) / HALF_MS) : clamp01(e / SWING_MS); shade(J.x, 100); put(c, 'sling', nearest('sling', along(u, SLING_KEYS)), J.x, fy, flip); return; }
            shade(J.x, 100); put(c, 'sling-fire', 0, J.x, fy, flip);
            shade(ice.x, 190); put(c, 'sling-ice', [0, 1, 2, 3, 2, 1][Math.floor(e / 90) % 6], ice.x, fy, flip); return;
        }
        // STAND-IN if the clip is missing: their own standing frames
        const flat = (x, lift, lean, way, sx) => {   // Ice Goth held out (or sliding) feet first
            c.save(); c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x, fy + 3, 130, 14, 0, 0, 6.29); c.fill();
            c.translate(x, fy - lift); c.scale(sx, 1); c.rotate(way * lean); c.translate(-x, -fy + 200); ice.foe.pose(c, 'hurt', 27, x, way > 0 ? 'left' : 'right', 1, 1, 1); c.restore();
        };
        if (J.phase === 'swing') {
            const turned = Math.cos(J.a), out = ease((now - J.at) / 500), behind = Math.sin(J.a) > 0, at = J.x - J.side * turned * 150, way = at < J.x ? 1 : -1;
            const her = () => flat(at, 200 + 12 * Math.sin(J.a), out * 1.05, way, .7 + .3 * Math.abs(turned));
            if (behind) her();
            fire.foe.pose(c, 'claw', 4 + 3 * Math.sin(J.a), J.x, turned * J.side > 0 ? 'left' : 'right', 1, .82 + .18 * Math.abs(turned), 1);
            if (!behind) her();
        } else flat(ice.x, 78, 1.42, J.side > 0 ? 1 : -1, 1);
    }

    return {
        name: 'FIRE GOTH & ICE GOTH',
        hitRange: 300,
        get bodyGap() { return focus.foe.bodyGap; },
        get hurtRate() { return focus.foe.hurtRate; },
        backdropDim: 0,
        background: null,
        countdownAt: [425, 228],                          // the 3, 2, 1 and FIGHT, above Olly's head
        capDamage: d => Math.min(d, focus.hp),            // a big hit on one goth never spills over on to the other
        hidesOlly: () => false,
        holdsOlly: () => !!frozen,                        // boots frozen: no rolling out of it
        frostAt: () => alive().map(g => g.x),             // fairy dust freezes both of them
        solid: () => !!focus.foe.solid?.(),
        untargetable: now => focus.dead || focus.alpha < .5 || focus.foe.untargetable(now),
        shieldHit: (now, heavy) => !!focus.foe.shieldHit?.(now, heavy),
        bowBusy: () => !!frozen,
        consumePunch(now) {
            if (!frozen) return false;
            if (now - frozen.hitAt < 60) return true;
            frozen.mash++; frozen.hitAt = now; api.sfx('chain-impact', .35, 1.9); ice.foe.chips(api.playerX(), api.floorY - 30, 3, 220, now);
            if (frozen.mash >= MASHES) thaw(now, true);
            return true;
        },
        onDodge(now) { for (const g of alive()) g.foe.onDodge(now); },
        onHit(now, heavy) {                               // level1.js has just taken the damage off the total: take it off the goth he hit
            const dmg = total - api.hp(); total = api.hp(); focus.hp = Math.max(0, focus.hp - dmg);
            if (focus.hp <= 0) kill(focus, now); else { focus.foe.onHit(now, heavy); if (alive().length === 2 && turn === focus.id) swapTurn(now); }
            bars();
        },
        start(now) { lastT = now; for (const g of both) g.foe.start(now); fire.x = HI - 365; ice.x = HI; focus = fire; api.setX(fire.x); },
        ready(now) { lastT = now; turn = first = 'ice'; last = null; began = false; turnAt = now; for (const g of both) g.foe.ready(now); },   // Ice Goth opens with her dagger shower, as she does on her own
        countdownTick(now, ms) { countAt = now; for (const g of both) g.foe.countdownTick(now, ms); },
        die(now) {                                        // the last one (or both, with the win cheat)
            let ms = 0; thaw(now, false); joint = flying = null; frost = null;
            for (const g of both) { g.alpha = 1; if (!g.dead) { g.dead = true; g.hp = 0; ms = Math.max(ms, g.foe.die(now)); } }
            bars(); return ms;
        },
        stop() { document.querySelectorAll('.gg-duo-hp').forEach(n => n.remove()); if (wrap) wrap.style.display = ''; },
        update(dt, now) {
            lastT = now; focus.x = api.getX();            // the fight screen may have shoved her
            puffs = puffs.filter(p => now - p.born < p.life);
            if (alive().length === 2) {
                if (joint) moves[joint.id](dt, now, now - joint.at);
                else if (turn === 'joint') { if (now >= turnAt && !crossing && both.every(g => g.foe.free(now))) startJoint(now); else if (now > turnAt + STUCK_MS) pass(now, 0); }
                else {
                    const g = turn === 'fire' ? fire : ice, st = g.foe.state();
                    if (!began) { if (st !== 'idle' && st !== 'act') began = true; else if (now > turnAt + STUCK_MS) pass(now, 0); }
                    else if (st === 'idle') pass(now);
                }
                spread(dt, now);
            }
            for (const g of both) g.foe.update(dt, now);
            aim(); api.setX(focus.x); bars();
        },
        draw(c, now) {
            if (Math.abs(api.getX() - focus.x) > .5) focus.x = api.getX();   // walking off after a knock-out
            const J = joint, e = J ? now - J.at : 0;
            if (J?.id === 'freeze' && J.phase === 'stomp') api.ring(c, api.playerX(), FROST_R + 15, 'purple', e / STOMP_AT, false, now, STOMP_AT);
            if (J?.id === 'steam' && J.phase === 'mix') api.ring(c, J.mid, SCALD_R, 'purple', e / MIX_MS, false, now, MIX_MS);
            if (J?.id === 'tornado' && J.phase === 'wind') api.ring(c, api.playerX(), 130, 'red', e / WIND_MS, false, now, WIND_MS);
            const front = now - countAt < 900 ? ice : focus;       // in the 3-2-1 Ice Goth is drawn on top, so the dagger she points is not lost behind Fire Goth's hair
            for (const g of both.slice().sort((a, b) => (b.dead - a.dead) || (a === front) - (b === front))) {   // beaten goths at the back, the one he is fighting at the front
                if (g.alpha <= 0) continue;
                c.save(); c.globalAlpha *= g.alpha; g.foe.draw(c, now); c.restore();
            }
            if (J?.id === 'tornado' && (J.phase === 'wind' || J.phase === 'spin')) { const w = J.phase === 'wind' ? ease(e / WIND_MS) : 1; drawTornado(c, now, J, w, 5 + 9 * w); }
            if (J?.id === 'tornado' && J.phase === 'dizzy' && e < 420 && funnelImg.naturalWidth) for (const far of [true, false]) drawFunnel(c, now, J.x, api.floorY, far, J.side > 0, 1, e / 420);   // it blows itself out
            if (J?.id === 'slingshot' && J.phase === 'swing') api.ring(c, api.playerX(), 130, 'red', e / SWING_MS, false, now, SWING_MS);
            if (J?.id === 'slingshot' && (J.phase === 'swing' || J.phase === 'slide')) drawSling(c, now, J);
            drawFrost(c, now); drawPuffs(c, now);
        },
        drawOver(c, now) { drawIceBoots(c, now); for (const g of alive()) g.foe.drawOver(c, now); },
        playerSpeedMul: () => 1,
        debug: () => ({ turn, joint: joint && { id: joint.id, phase: joint.phase }, frozen: !!frozen, focus: focus.id, crossing: crossing?.id || null, alpha: both.map(g => g.alpha), x: both.map(g => Math.round(g.x)), hp: both.map(g => g.hp), state: both.map(g => g.foe.state()) }),
        force(id) { if (!JOINTS.includes(id)) return false; planned = id; turn = 'joint'; began = false; turnAt = lastT; return true; }   // testing: play this joint move next
    };

    // If there is no room behind the front goth (Olly has backed them against a wall) the two would stand inside each other, so the one who is waiting walks round to his other side.
    function spread(dt, now) {
        if (joint) { crowdedAt = 0; return; }
        if (crossing) { const g = crossing; if (g.foe.state() !== 'act' || goTo(g, g.goal, 300, dt, now)) { crossing = null; g.walking = false; if (g.foe.state() === 'act') { face(g, api.playerX()); g.foe.rest(now, 0, 300); } } return; }
        const wait = ice.foe.free(now) ? ice : turn === 'ice' ? fire : null;
        if (!wait || Math.abs(fire.x - ice.x) > SHOULDER - 45 || !wait.foe.free(now)) { crowdedAt = 0; return; }
        if (!crowdedAt) crowdedAt = now;
        const px = api.playerX(), s = Math.sign(wait.x - px) || 1, beside = other(wait).x + s * SHOULDER;
        if (now - crowdedAt < (beside === inArena(beside) ? 900 : 250)) return;   // there is room: she usually steps aside by herself
        crowdedAt = 0; wait.goal = beside === inArena(beside) ? beside : inArena(px - s * 420);
        crossing = wait; wait.walking = false; wait.foe.act(stand(wait), now);
    }
}
