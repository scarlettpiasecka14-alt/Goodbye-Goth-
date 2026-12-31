/* Goodbye Goth - "Find the Princess", Level 2's relationship challenge (the mushroom game).
   Level 2 itself runs on the shared engine in level1.js, which borrows this file for the minigame: runFindPrincess() shows it full screen
   and hands the result back through a callback. (The old stand-alone Level 2 preview and its first-draft fights, which used to live
   here too, were replaced by level2-config.js, level2-foes.js and bosses/devils-fingers.js.) */

import { playSfx, playMushroomShuffle, playMushroomHop } from '../audio.js?v=12200';
import { later, loadArt } from '../engine/lazy-art.js?v=12200';

// --- Find the Princess minigame data -------------------------------------------------
// "Find the Lady" with mushrooms (V9.94, Scarlett's rules; restructured V10.20): Princess
// Scarlett hides under a mushroom, the mushrooms swap places faster and faster, and you
// click the one she's under. Four stages of three rounds each: toadstool only, then tall
// only, then big only (3 mushrooms apiece, so you learn to track one look-alike type at a
// time), then a final stage mixing all three (5 mushrooms). Names are the ones Scarlett
// and Olly use in real life: MUSHROOM = the red spotted toadstool (only ever ONE in the
// mixed stage - it's the special one), TALL MUSHROOM = the shaggy inkcap, BIG MUSHROOM =
// the oyster cluster. See SHELL_ROUNDS below for the exact per-round line-up.
// Art: assets/minigames/find-the-princess/ (Scarlett's own drawings, transparent PNGs
// converted to webp). `k` = drawn height relative to the round's base mushroom size.
const FP_DIR = 'assets/minigames/find-the-princess/';
const MUSHROOM_TYPES = [
    { id: 'small', label: 'MUSHROOM', src: FP_DIR + 'mushroom-toadstool.webp', k: .9 },
    { id: 'tall', label: 'TALL MUSHROOM', src: FP_DIR + 'tall-mushroom-inkcap.webp', k: 1.12 },
    { id: 'huge', label: 'BIG MUSHROOM', src: FP_DIR + 'big-mushroom-oyster.webp', k: 1 }
];
MUSHROOM_TYPES.forEach(m => { m.img = later('findPrincess', new Image(), m.src); });   // downloaded when Level 2 opens
const fpPrincessImg = later('findPrincess', new Image(), FP_DIR + 'princess-scarlett.webp');
const fpFoundImg = later('findPrincess', new Image(), FP_DIR + 'princess-found-peek.webp?v=12200');   // V10.32: Scarlett's real "Challenge Complete!" art
// V10.20, Scarlett's redesign: it felt like a pure gamble because you never actually
// SAW which mushroom she'd swapped into (see the switch-reveal animation in
// updateMushroom/drawMushroomGame below) - that's the real fix. This structure change is
// the other half: four stages of three rounds apiece, so you learn to track one mushroom
// type at a time before the final stage asks you to track all three at once.
//   Stage 1 (rounds 1-3): toadstool only, 3 mushrooms.
//   Stage 2 (rounds 4-6): tall mushroom only, 3 mushrooms.
//   Stage 3 (rounds 7-9): big mushroom only, 3 mushrooms.
//   Stage 4 (rounds 10-12): all three types mixed, 5 mushrooms (toadstool + 2 tall + 2 big,
//   same "only one toadstool" rule as before).
// `types` is this round's exact mushroom line-up (shuffled into slots at round start).
// swaps/swapTime still ramp smoothly across all 12 rounds (same start/end pace as the old
// 6-round version, just spread further out).
// V10.70: switching is now its own move (a "hop": everything stops, she pops out of her
// mushroom, jumps across in an arc and ducks under another) instead of being hidden inside a
// swap. `switches` = how many hops a round has. Speeds/swap counts eased off so it's winnable.
// V10.85: Scarlett found V10.70 too easy (12/12), so this sits between the old version and
// V10.70: more swaps, a bit quicker, 1-3 hops a round, and the hop itself is a little faster.
// V11.43 (Scarlett, 17 Dec: still 12/12). EVERYTHING that sets the difficulty lives in this one list.
//   count      how many mushrooms
//   types      the exact line-up ('small' = toadstool, 'tall' = inkcap, 'huge' = oyster cluster)
//   swaps      how many times mushrooms trade places during the shuffle
//   swapTime   seconds each trade takes (smaller = faster)
//   switches   how many times the PRINCESS herself jumps to a different mushroom (0 = never)
//   layout     'line' = one row, 'scatter' = two staggered rows, mushrooms dart across the screen on curved paths
//   cycle      0-1 chance that a trade is a 3-way merry-go-round instead of a 2-way swap
// V11.95 (Scarlett, 25 Dec: "way too easy"). Three things made it easy: only one pair ever moved at a time, her mushroom often sat
// out the trades (in the six-mushroom rounds it stood still for two trades in three), and some of her jumps were silently skipped.
// New dials (leave one out and it is off):
//   pairs      0-1 chance that TWO pairs trade places at the same moment
//   feints     how many trades are bluffs: they set off towards each other, then scuttle back to where they started
//   decoy      true = whenever the princess jumps, a second princess jumps too, out of a mushroom she was never under
//   hopTime    seconds the princess's jump takes (default HOP_SECONDS)
//   chase      0-1 chance that a trade involves HER mushroom (default CHASE)
const SHELL_ROUNDS = [
    { count: 3, types: ['small', 'small', 'small'], swaps: 12, swapTime: .27, switches: 0 },
    { count: 4, types: ['small', 'small', 'small', 'small'], swaps: 13, swapTime: .29, switches: 0, pairs: .4 },
    { count: 4, types: ['small', 'small', 'small', 'small'], swaps: 15, swapTime: .28, switches: 0, pairs: .5, feints: 2 },
    { count: 4, types: ['tall', 'tall', 'tall', 'tall'], swaps: 16, swapTime: .27, switches: 0, pairs: .7, feints: 2 },
    { count: 4, types: ['tall', 'tall', 'tall', 'tall'], swaps: 17, swapTime: .27, switches: 0, pairs: .7, cycle: .3 },
    { count: 5, types: ['tall', 'tall', 'tall', 'tall', 'tall'], swaps: 18, swapTime: .27, switches: 0, pairs: .8, feints: 3 },
    { count: 5, types: ['huge', 'huge', 'huge', 'huge', 'huge'], swaps: 18, swapTime: .27, switches: 0, pairs: .8, cycle: .35 },
    { count: 5, types: ['huge', 'huge', 'huge', 'huge', 'huge'], swaps: 20, swapTime: .26, switches: 0, pairs: .9, cycle: .3, feints: 3 },
    { count: 5, types: ['huge', 'huge', 'huge', 'huge', 'huge'], swaps: 22, swapTime: .24, switches: 0, pairs: 1, feints: 4 },
    { count: 6, types: ['small', 'small', 'tall', 'tall', 'huge', 'huge'], swaps: 22, swapTime: .30, switches: 2, layout: 'line', pairs: .8, feints: 2, hopTime: 1.1 },
    { count: 6, types: ['small', 'small', 'tall', 'tall', 'huge', 'huge'], swaps: 24, swapTime: .34, switches: 3, layout: 'scatter', cycle: .3, pairs: .8, decoy: true, hopTime: 1.1 },
    { count: 6, types: ['small', 'small', 'tall', 'tall', 'huge', 'huge'], swaps: 28, swapTime: .30, switches: 3, layout: 'scatter', cycle: .4, pairs: 1, feints: 3, decoy: true, hopTime: 1 }
];
const CHASE = .8;        // how often a trade involves her mushroom
const TWIN_CHANCE = .6;  // when it does, how often it trades with one that looks the same (matters in the mixed rounds)
const FEINT_REACH = .45; // how far a bluffing pair gets before turning back (1 = all the way across)
// V11.44 (Scarlett, 20 Dec): nobody should get stuck. After FP_HELP_AFTER full attempts that ended in a fail, the next go shows a
// "bit of trouble" message and then ONE easy round (this one). Find her and the challenge counts as passed; miss and the easy round repeats.
const FP_HELP_AFTER = 3;
const EASY_ROUND = { count: 3, types: ['small', 'small', 'small'], swaps: 4, swapTime: .7, switches: 0, chase: .67 };   // V11.95: untouched by the harder rounds
const HOP_SECONDS = 1.25;   // V11.43: the princess's jump. (V11.85: the swaps no longer freeze while she does it)
const HOP_MIN_SWAPS_BEFORE = 2;   // a hop never comes before this many swaps...
const HOP_MIN_SWAPS_AFTER = 4;    // ...and always has at least this many swaps after she LANDS, so it can't be a last-second reveal
const FP_PASS_SCORE = 6;   // V11.44 Scarlett 20 Dec: pass is 6 right; aim is an average player getting about 7
const REVEAL_SECONDS = 1.8;   // she's shown, then ducks under her mushroom, then the shuffle starts
// V10.4: one-time "meet the mushrooms" intro - each type shown big & centered with its name,
// then slides into its round-1 slot, before the first round ever begins.
const FP_INTRO_HOLD_S = 1.1;
const FP_INTRO_MOVE_S = .55;
const FP_INTRO_STEP_S = FP_INTRO_HOLD_S + FP_INTRO_MOVE_S;
const FP_END_ANIM_S = 1.6;    // end screen: other mushrooms fade, she pops out of hers

// Find the Princess minigame background - V10.31: Scarlett's real art (a glowing fairy
// ring surrounded by standing stones), replacing the old placeholder crop from the Level 2
// map background.
const shellGameBackground = later('findPrincess', new Image(), 'assets/environment/find-scarlett-bg.webp?v=12200');

export function createLevel2(ui) {
    loadArt('findPrincess');
    const ctx = ui.canvas.getContext('2d');
    let raf = 0, lastT = 0;
    let mode = 'map';   // 'map' (closed) | 'mushroom' (open)

    // --- Find Scarlett runtime state ---
    let fsRoundIdx = 0;
    let fsPhase = 'reveal';   // 'intro' | 'reveal' | 'shuffle' | 'guess' | 'resolve' | 'gameEnd'
    let fsPhaseT = 0;
    let fsIntroShown = false;   // V10.4: the "meet the mushrooms" intro only ever plays once per session
    let fsIntroIdx = 0;
    let fsScore = 0;
    let fsMushrooms = [];      // this round's { id, type, slot } entries
    let fsFails = 0;           // V11.44: full attempts that ended in a fail
    let fsHelp = false;        // V11.44: true while the single easy 'bit of trouble' round is on
    let fsScarlettId = null;   // which mushroom id she's actually under
    let fsSwapQueue = [];      // 'swap' | 'feint' | 'hop' in order; a swap/feint turns into { trades, feint } the moment it starts (see pickTrades)
    let fsSwapIdx = 0;
    let fsSoundedIdx = -1;   // 21 Dec: which swap step has already had its shuffle sound, so each swap rustles once
    let fsDecoy = null;   // V11.95: { fromId, toId } of the fake princess jumping alongside the real one (decoy rounds)
    let fsHop = null;   // V10.70/V11.00: { fromId, toId, t } while she's mid-hop, else null. V11.00: runs alongside the swaps instead of pausing them
    let fsGuessedId = null;
    let fsResolveOk = false;
    let fsLastScarlettSlot = 0;   // where she was in the last round (the end screen pops her out of it)
    let hostFp = null;            // hosted: { overlay, onDone } for Find the Princess

    // --- Find Scarlett: game logic ---
    function currentRound() { return fsHelp ? EASY_ROUND : SHELL_ROUNDS[fsRoundIdx]; }
    function typeFor(id) { return MUSHROOM_TYPES.find(m => m.id === id); }
    function mushroomAtSlot(slot) { return fsMushrooms.find(m => m.slot === slot); }
    // V10.70: picks where she hops to - any other mushroom, chosen when the hop starts.
    function planHop() {
        const others = fsMushrooms.filter(m => m.id !== fsScarlettId);
        if (!others.length) return null;
        return { fromId: fsScarlettId, toId: others[Math.floor(Math.random() * others.length)].id };
    }

    // V11.95: the fake princess jumps between two mushrooms that have nothing to do with the real jump
    function planDecoy(hop) {
        const others = fsMushrooms.filter(m => m.id !== hop.fromId && m.id !== hop.toId);
        if (others.length < 2) return null;
        const from = pickOne(others);
        return { fromId: from.id, toId: pickOne(others.filter(m => m !== from)).id };
    }

    // V10.20: each round now names its own exact mushroom line-up (see SHELL_ROUNDS) rather
    // than deriving it from the count alone - shuffled into slots so the same-type stages
    // (1-3) aren't suspiciously predictable about which slot she started under, and so the
    // mixed stage (4) randomizes where the lone toadstool and the two pairs land.
    function buildTypesForRound(r) {
        const types = [...r.types];
        for (let i = types.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [types[i], types[j]] = [types[j], types[i]];
        }
        return types;
    }
    const hopSeconds = r => r.hopTime || HOP_SECONDS;
    // The running order for a round. WHICH mushrooms trade is decided as each trade starts (pickTrades), because it depends on where she is by then.
    function buildSwapQueue(r) {
        const q = Array(r.swaps).fill('swap');
        // bluffs: anywhere but the very first and very last trade
        const spots = [];
        for (let i = 1; i < r.swaps - 1; i++) spots.push(i);
        for (let n = 0; n < (r.feints || 0) && spots.length; n++) q[spots.splice(Math.floor(Math.random() * spots.length), 1)[0]] = 'feint';
        // jumps: she must land before the next jump starts, and there must be real shuffling left after the last landing
        const hopLen = Math.ceil(hopSeconds(r) / r.swapTime), gap = hopLen + 1;
        const first = HOP_MIN_SWAPS_BEFORE, last = r.swaps - hopLen - HOP_MIN_SWAPS_AFTER;
        const hops = last < first ? 0 : Math.min(r.switches || 0, Math.floor((last - first) / gap) + 1);
        const slack = last - first - gap * (hops - 1);
        const nudges = Array.from({ length: hops }, () => Math.floor(Math.random() * (slack + 1))).sort((a, b) => a - b);
        nudges.map((n, i) => first + i * gap + n).reverse().forEach(k => q.splice(k, 0, 'hop'));
        return q;
    }
    const pickOne = list => list[Math.floor(Math.random() * list.length)];
    // Chooses who trades places in this step. A trade is a list of slots; each mushroom moves to the next slot in the list
    // (2 slots = a swap, 3 = a merry-go-round). Her mushroom is involved most of the time, usually with a look-alike.
    function pickTrades(r, feint) {
        const herId = fsHop ? fsHop.toId : fsScarlettId;
        const hers = fsMushrooms.find(m => m.id === herId);
        const free = fsMushrooms.filter(m => m !== hers);
        const take = list => { const m = pickOne(list); free.splice(free.indexOf(m), 1); return m; };
        const chased = Math.random() < (r.chase ?? CHASE);
        const a = chased ? hers : take(free);
        const twins = free.filter(m => m.type === a.type);
        const b = take(twins.length && Math.random() < TWIN_CHANCE ? twins : free);
        const trade = [a.slot, b.slot];
        if (!feint && r.cycle && free.length && Math.random() < r.cycle) trade.push(take(free).slot);
        const trades = [trade];
        if (r.pairs && free.length >= 2 && Math.random() < r.pairs) trades.push([take(free).slot, take(free).slot]);
        return { trades, feint };
    }

    function enterMushroomGame() {
        mode = 'mushroom';
        fsRoundIdx = 0;
        fsScore = 0;
        fsLastScarlettSlot = 0;
        if (hostFp) hostFp.overlay.style.display = 'block';
        fsHelp = fsFails >= FP_HELP_AFTER;
        if (fsHelp) { fsPhase = 'trouble'; fsPhaseT = 0; return; }   // V11.44: message first, then startShellRound() on click
        // V10.4: first time ever entering this minigame in the session, show the one-time
        // "meet the mushrooms" intro before the first round starts. Never repeats after that.
        if (!fsIntroShown) {
            fsIntroShown = true;
            fsIntroIdx = 0;
            fsPhase = 'intro';
            fsPhaseT = 0;
        } else {
            startShellRound();
        }
    }
    function exitMushroomGame(finished = false) {
        mode = 'map';
        if (hostFp) {
            hostFp.overlay.style.display = 'none';
            const cb = hostFp.onDone; hostFp.onDone = null;
            stop();
            if (cb) cb({ finished, passed: finished && fsScore >= FP_PASS_SCORE, score: fsScore, total: SHELL_ROUNDS.length, need: FP_PASS_SCORE });
            return;
        }
    }
    function startShellRound() {
        const r = currentRound();
        const types = buildTypesForRound(r);
        fsMushrooms = types.map((type, i) => ({ id: i, type, slot: i }));
        fsScarlettId = Math.floor(Math.random() * r.count);
        fsSwapQueue = buildSwapQueue(r);
        fsSwapIdx = 0;
        fsSoundedIdx = -1;
        fsHop = null; fsDecoy = null;
        fsGuessedId = null;
        fsPhase = 'reveal';
        fsPhaseT = 0;
    }
    function resolveShellRound(ok) {
        fsResolveOk = ok;
        fsPhase = 'resolve';
        fsPhaseT = 0;
        const sm = fsMushrooms.find(m => m.id === fsScarlettId);
        if (sm) fsLastScarlettSlot = sm.slot;
        if (ok) { fsScore++; playSfx('round-ok'); } else playSfx('wrong-buzz');
    }
    function advanceShellRound() {
        if (fsHelp) {   // V11.44: the easy round: found her = challenge passed, otherwise go again
            if (fsResolveOk) { fsHelp = false; fsFails = 0; fsScore = FP_PASS_SCORE; exitMushroomGame(true); }
            else startShellRound();
            return;
        }
        fsRoundIdx++;
        if (fsRoundIdx >= SHELL_ROUNDS.length) {
            fsRoundIdx = SHELL_ROUNDS.length - 1;   // keep the last round's layout for the end animation
            if (fsScore < FP_PASS_SCORE) fsFails++;   // V11.44
            fsPhase = 'gameEnd';
            fsPhaseT = 0;
            playSfx(fsScore >= FP_PASS_SCORE ? 'minigame-win' : 'wrong-buzz');
            // V10.85: inside the real game, skip this file's own end card and go straight to the
            // same result screen every other challenge uses (level1.js startFindPrincess).
            if (hostFp) exitMushroomGame(true);
            return;
        }
        startShellRound();
    }
    function guessSlot(slot) {
        if (fsPhase !== 'guess') return;
        const m = mushroomAtSlot(slot);
        if (!m) return;
        playSfx('click');
        fsGuessedId = m.id;
        resolveShellRound(m.id === fsScarlettId);
    }
    function updateMushroom(dt) {
        fsPhaseT += dt;
        if (fsPhase === 'gameEnd' || fsPhase === 'trouble') return;
        if (fsPhase === 'intro') {
            if (fsPhaseT >= FP_INTRO_STEP_S) {
                fsIntroIdx++;
                fsPhaseT = 0;
                if (fsIntroIdx >= MUSHROOM_TYPES.length) startShellRound();
            }
            return;
        }
        const r = currentRound();
        if (fsPhase === 'reveal' && fsPhaseT >= REVEAL_SECONDS) {
            fsPhase = 'shuffle'; fsPhaseT = 0; fsHop = null; fsDecoy = null;
        } else if (fsPhase === 'shuffle') {
            // V11.43: the hop is a moment of its own again: the mushrooms hold still while she jumps (so you can SEE where she goes),
            // and the shuffle carries on afterwards (see HOP_MIN_SWAPS_AFTER) so seeing it doesn't tell you where she ends up.
            // V11.85 (Scarlett, 22 Dec): the shuffle NO LONGER freezes while she jumps. Her jump just runs alongside the swaps
            // (she is drawn following whichever two mushrooms she is leaving/landing on, wherever they are right now), and the swap
            // timer (fsPhaseT) is left alone so the swaps carry on without a hiccup.
            if (fsHop) {
                fsHop.t += dt;
                if (!fsHop.landed && fsHop.t >= hopSeconds(r) * .62) { fsHop.landed = true; playMushroomHop('land'); }   // thump as she drops under the new mushroom (matches the landing bump in the drawing code)
                if (fsHop.t >= hopSeconds(r)) { fsScarlettId = fsHop.toId; fsHop = null; fsDecoy = null; }
            }
            let step = fsSwapQueue[fsSwapIdx];
            if (step === 'swap' || step === 'feint') step = fsSwapQueue[fsSwapIdx] = pickTrades(r, step === 'feint');
            if (step?.trades && fsSoundedIdx !== fsSwapIdx) { fsSoundedIdx = fsSwapIdx; playMushroomShuffle(r.swapTime); }   // a swap just started: soft rustle
            if (fsSwapIdx >= fsSwapQueue.length) { if (!fsHop) { fsPhase = 'guess'; fsPhaseT = 0; } }   // wait for a hop in progress to land first
            else if (step === 'hop') {
                const plan = fsHop ? null : planHop(); if (plan) { fsHop = { ...plan, t: 0 }; fsDecoy = r.decoy ? planDecoy(plan) : null; playMushroomHop('up'); }
                fsSwapIdx++;
                fsPhaseT = 0;
            }
            else if (fsPhaseT >= r.swapTime) {
                // each mushroom moves to the next slot in its list (the last one wraps to the first); bluffs end where they began
                if (!step.feint) {
                    const moves = step.trades.flatMap(tr => tr.map((sl, i) => [mushroomAtSlot(sl), tr[(i + 1) % tr.length]]));
                    moves.forEach(([mm, to]) => { if (mm) mm.slot = to; });
                }
                fsSwapIdx++;
                fsPhaseT = 0;
            }
        } else if (fsPhase === 'resolve' && fsPhaseT >= 1.6) advanceShellRound();
    }

    // V11.43: `c` is either a plain mushroom count or the round object; scatter rounds use 3 per row.
    function fpScatter(c) { return typeof c === 'object' && c.layout === 'scatter'; }
    function fpCols(c) { return typeof c === 'object' ? (fpScatter(c) ? 3 : c.count) : c; }
    // Where a slot sits on screen: x, floor line y, and a size factor (back row is a bit smaller = further away).
    function slotPos(slot, r, vw, vh) {
        if (!fpScatter(r)) return { x: slotX(slot, fpCols(r), vw), y: vh * .8, s: 1 };
        const sp = Math.min(240, (vw - 300) / 3), row = slot < 3 ? 0 : 1, i = slot % 3;
        return { x: vw / 2 + (i - 1) * sp + (row ? sp / 4 : -sp / 4), y: vh * (row ? .88 : .66), s: row ? 1 : .8 };
    }
    // Evenly-spaced screen slot for a given logical slot index among `count` mushrooms.
    function slotX(slot, count, vw) {
        const spacing = Math.min(340, (vw - 220) / Math.max(1, count - 1));
        const totalW = spacing * (count - 1);
        return vw / 2 - totalW / 2 + slot * spacing;
    }
    // Base drawn height of a mushroom this round: fits the screen height, and narrow enough
    // that 5 oyster clusters (the widest art) don't overlap their neighbours.
    function fpBaseSize(c, vw, vh) {
        const count = fpCols(c);
        const spacing = Math.min(340, (vw - 220) / Math.max(1, count - 1));
        if (fpScatter(c)) return Math.min(vh * .27, Math.min(240, (vw - 300) / 3) * .62);
        return Math.min(vh * .34, spacing * .74);
    }
    function fpMushroomSize(type, count, vw, vh) {
        const t = typeFor(type), img = t.img;
        const h = fpBaseSize(count, vw, vh) * t.k;
        const ar = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
        return { w: h * ar, h };
    }
    function shellLayout() {
        const k = Math.max(1, (window.ggTextScale?.() || 1));   // V11.90: the box grows with the Text size setting
        const exitRect = { x: 20, y: 14, w: 190 * k, h: 34 * k };
        return { exitRect };
    }
    function roundRect(px, py, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(px + r, py);
        ctx.arcTo(px + w, py, px + w, py + h, r);
        ctx.arcTo(px + w, py + h, px, py + h, r);
        ctx.arcTo(px, py + h, px, py, r);
        ctx.arcTo(px, py, px + w, py, r);
        ctx.closePath();
    }
    function drawImgBottom(img, cx, floorY, w, h, alpha = 1) {
        if (!img.complete || !img.naturalWidth) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.drawImage(img, cx - w / 2, floorY - h, w, h);
        ctx.restore();
    }
    function drawPrincess(cx, floorY, h, alpha, scale = 1) {
        const img = fpPrincessImg;
        if (!img.complete || !img.naturalWidth) return;
        const dh = h * scale, dw = dh * img.naturalWidth / img.naturalHeight;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.shadowColor = 'rgba(255,150,200,.75)'; ctx.shadowBlur = 22;
        ctx.drawImage(img, cx - dw / 2, floorY - dh, dw, dh);
        ctx.restore();
    }
    function drawSparkles(cx, cy, r, t, alpha) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.fillStyle = '#ffd6ec';
        for (let i = 0; i < 9; i++) {
            const a = i / 9 * Math.PI * 2 + t * 2;
            const rr = r * (.55 + .45 * Math.sin(t * 5 + i));
            ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .6, 2.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }
    function fpText(text, x, y, font, color = '#fbeef6') {
        if (y > 52 && y < 130) y = 52 + (y - 52) * Math.max(1, window.ggTextScale?.() || 1);   // V11.90: the lines under the title spread out when the text is bigger
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = font;
        ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 10;
        ctx.fillStyle = color;
        ctx.fillText(text, x, y);
        ctx.restore();
    }

    function drawMushroomGame() {
        const vw = ui.canvas.clientWidth || 1000;
        // Lay out against the WRAPPER's height (see the V9.84 note in git history: the
        // canvas box can be taller than what's actually visible).
        const canvasVh = ui.canvas.clientHeight || 600;
        const wrap = ui.canvas.parentElement;
        const vh = (wrap && wrap.clientHeight) || canvasVh;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const wantW = Math.max(1536, Math.round(vw * dpr)), wantH = Math.max(1024, Math.round(canvasVh * dpr));
        if (ui.canvas.width !== wantW || ui.canvas.height !== wantH) { ui.canvas.width = wantW; ui.canvas.height = wantH; }
        const sx = ui.canvas.width / vw, sy = ui.canvas.height / canvasVh;
        ctx.clearRect(0, 0, ui.canvas.width, ui.canvas.height);
        ctx.save();
        ctx.scale(sx, sy);
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';

        // Background: the fairy ring cropped from the Level 2 map art.
        if (shellGameBackground.complete && shellGameBackground.naturalWidth) {
            const iw = shellGameBackground.naturalWidth, ih = shellGameBackground.naturalHeight;
            const scale = Math.max(vw / iw, vh / ih);
            const dw = iw * scale, dh = ih * scale;
            ctx.drawImage(shellGameBackground, vw / 2 - dw / 2, vh / 2 - dh / 2, dw, dh);
            ctx.fillStyle = 'rgba(10,8,14,.42)';
            ctx.fillRect(0, 0, vw, vh);
        } else {
            ctx.fillStyle = '#17121c';
            ctx.fillRect(0, 0, vw, vh);
        }

        const { exitRect } = shellLayout();
        ctx.fillStyle = 'rgba(20,10,24,.6)';
        roundRect(exitRect.x, exitRect.y, exitRect.w, exitRect.h, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(239,183,201,.55)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#f6e6ee'; ctx.font = '600 14px "Cormorant Garamond", Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('‹ Back to the forest', exitRect.x + exitRect.w / 2, exitRect.y + exitRect.h / 2 + 5);

        fpText('FIND THE PRINCESS', vw / 2, 52, '700 30px "Cormorant Garamond", Georgia, serif', '#f3c6d6');

        const r = currentRound();
        const floorY = vh * .8;
        const t = performance.now() / 1000;

        if (fsPhase === 'gameEnd') { drawFpEnd(vw, vh, floorY, r, t); ctx.restore(); return; }
        if (fsPhase === 'intro') { drawFpIntro(vw, vh, floorY); ctx.restore(); return; }
        if (fsPhase === 'trouble') {   // V11.44
            ctx.fillStyle = 'rgba(10,6,14,.62)'; ctx.fillRect(0, 0, vw, vh);
            fpText('You seem to be having a bit of trouble.', vw / 2, vh * .4, '700 32px "Cormorant Garamond", Georgia, serif', '#f3c6d6');
            fpText("Here's one easy round. Find her and the challenge is done.", vw / 2, vh * .4 + 42, '600 20px "Cormorant Garamond", Georgia, serif');
            fpText('Click anywhere to begin.', vw / 2, vh * .4 + 84, '600 16px "Cormorant Garamond", Georgia, serif', '#d9c4d2');
            ctx.restore(); return;
        }

        fpText(fsHelp ? 'One easy round' : `Round ${fsRoundIdx + 1} of ${SHELL_ROUNDS.length}   ·   Found her ${fsScore} time${fsScore === 1 ? '' : 's'}`, vw / 2, 80, '600 16px "Cormorant Garamond", Georgia, serif', '#e9d6e2');
        const prompt = fsPhase === 'reveal' ? "Watch the princess... she's hiding under one of these."
            : fsPhase === 'shuffle' ? (fsHop ? (fsDecoy ? "She's jumping to a different mushroom! Probably." : "She's jumping to a different mushroom!") : 'Keep your eyes on her mushroom...')
                : fsPhase === 'guess' ? 'Which mushroom is she under? Click it.'
                    : fsResolveOk ? 'You found her!' : "That wasn't her...";
        fpText(prompt, vw / 2, 112, '700 20px "Cormorant Garamond", Georgia, serif');

        const curStep = (fsPhase === 'shuffle' && fsSwapIdx < fsSwapQueue.length) ? fsSwapQueue[fsSwapIdx] : null;
        const activeSwap = curStep?.trades ? curStep : null;
        const hopping = !!fsHop;
        const hopT = hopping ? Math.min(1, fsHop.t / hopSeconds(r)) : 0;
        const hops = hopping ? [fsHop, fsDecoy].filter(Boolean) : [];   // V11.95: the real jump, plus the decoy's if there is one
        const swapT = activeSwap ? Math.min(1, fsPhaseT / r.swapTime) : 0;
        // how far along its path a trading mushroom is (0-1). A bluff goes part of the way, then comes back.
        const pathT = activeSwap?.feint ? Math.sin(Math.PI * swapT) * FEINT_REACH : swapT;
        const ease = pathT < .5 ? 2 * pathT * pathT : 1 - Math.pow(-2 * pathT + 2, 2) / 2;
        const base = fpBaseSize(r, vw, vh);

        // Work out where each mushroom is this frame. The two swapping mushrooms travel on
        // opposite arcs (one hops up and over, one dips under) so you can follow them.
        // V10.70: during a hop nothing slides - the mushroom she's leaving tips up to let her
        // out, and the one she's going to tips up to let her in (see hopLift below).
        const hopLift = (id) => {
            if (!hopping) return 0;
            const bump = (t0, t1) => (hopT <= t0 || hopT >= t1) ? 0 : Math.sin(Math.PI * (hopT - t0) / (t1 - t0));
            if (hops.some(h => h.fromId === id)) return -base * .42 * bump(0, .4);
            if (hops.some(h => h.toId === id)) return -base * .42 * bump(.62, 1);
            return 0;
        };
        const placed = fsMushrooms.map(m => {
            const sp0 = slotPos(m.slot, r, vw, vh);
            let cx = sp0.x, cy = sp0.y, sc = sp0.s, dy = hopLift(m.id), front = 0;
            if (activeSwap) {
                const trade = activeSwap.trades.find(tr => tr.includes(m.slot));
                if (trade) {
                    const idx = trade.indexOf(m.slot);
                    // this mushroom is on the move: from its slot to the next slot in the trade
                    const to = slotPos(trade[(idx + 1) % trade.length], r, vw, vh);
                    cx = sp0.x + (to.x - sp0.x) * ease;
                    cy = sp0.y + (to.y - sp0.y) * ease;
                    sc = sp0.s + (to.s - sp0.s) * ease;
                    if (fpScatter(r)) {
                        // DARTING: curve sideways off the straight line (alternate sides so pairs pass each other),
                        // and little leaps so they bounce across the screen instead of sliding
                        const ddx = to.x - sp0.x, ddy = to.y - sp0.y, len = Math.hypot(ddx, ddy) || 1;
                        const side = trade.length === 2 ? (idx === 0 ? 1 : -1) : 1;
                        const bow = Math.sin(Math.PI * pathT) * Math.min(150, len * .35) * side;
                        cx += (-ddy / len) * bow; cy += (ddx / len) * bow;
                        dy = -Math.abs(Math.sin(Math.PI * pathT * 2)) * base * .22;
                        front = 1;
                    } else {
                        const up = idx === 0;   // line: one hops up and over, the other dips under
                        dy = Math.sin(Math.PI * pathT) * base * (up ? -.28 : .1);
                        front = up ? 1 : 2;
                    }
                }
            }
            const size = fpMushroomSize(m.type, r, vw, vh);
            return { m, cx, cy, dy, front, size: { w: size.w * sc, h: size.h * sc } };
        }).sort((p, q) => (p.cy - q.cy) || (p.front - q.front));   // lower on screen = nearer = drawn later

        const scarlett = placed.find(p => p.m.id === fsScarlettId);
        const princessH = base * 1.25;
        const pH = (p) => princessH * p.size.h / (base * typeFor(p.m.type).k);   // princess scaled to the depth of the mushroom she's by

        // Reveal: she stands in front of her mushroom, then shrinks down and ducks under it.
        if (fsPhase === 'reveal' && scarlett) {
            const p = fsPhaseT / REVEAL_SECONDS;
            const hide = Math.max(0, Math.min(1, (p - .55) / .35));
            drawPrincess(scarlett.cx, scarlett.cy, pH(scarlett), 1 - hide, 1 - hide * .65);
        }
        // V10.70: the hop. Everything else holds still. 0-25%: she rises out from under the
        // mushroom she's leaving. 25-75%: she jumps across in a big arc with a sparkle trail.
        // 75-100%: she shrinks down under the new mushroom while it's tipped up - that last bit
        // is drawn BEHIND the mushrooms so she really looks like she goes under it.
        const hopDraws = hops.map(hop => {
            const fromP = placed.find(p => p.m.id === hop.fromId);
            const toP = placed.find(p => p.m.id === hop.toId);
            if (!fromP || !toP) return null;
            const arc = Math.max(0, Math.min(1, (hopT - .25) / .5));
            const arcE = arc < .5 ? 2 * arc * arc : 1 - Math.pow(-2 * arc + 2, 2) / 2;
            const hx = fromP.cx + (toP.cx - fromP.cx) * arcE;
            const hy = fromP.cy + (toP.cy - fromP.cy) * arcE;
            const rise = Math.min(1, hopT / .25);
            const sink = Math.max(0, (hopT - .75) / .25);
            const air = Math.sin(Math.PI * arc) * base * .9;
            const scale = .55 + .45 * rise - .5 * sink;
            return { hx, y: hy - air, fromY: fromP.cy, toY: toP.cy, depth: toP.size.h / (base * typeFor(toP.m.type).k), scale, alpha: Math.min(rise, 1 - sink * .9), arc, fromX: fromP.cx, toX: toP.cx };
        }).filter(Boolean);
        if (hopT >= .75) hopDraws.forEach(d => drawPrincess(d.hx, d.y, princessH * .8 * d.depth, d.alpha, d.scale));
        // V11.95: the pink and gold rings that used to mark where she left and where she would land are gone - watching her is the point
        placed.forEach(p => {
            let lift = 0, alpha = 1;
            if (fsPhase === 'resolve' && (p.m.id === fsGuessedId || p.m.id === fsScarlettId)) {
                const k = Math.min(1, fsPhaseT / .35);
                lift = -p.size.h * .45 * k;
                alpha = 1 - .45 * k;
            }
            ctx.save();
            ctx.fillStyle = 'rgba(0,0,0,.35)';
            ctx.beginPath(); ctx.ellipse(p.cx, p.cy - 4, p.size.w * .36, p.size.h * .05, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            drawImgBottom(p.m.img || typeFor(p.m.type).img, p.cx, p.cy + p.dy + lift, p.size.w, p.size.h, alpha);
            if (fsPhase === 'resolve') {
                const ring = p.m.id === fsScarlettId ? '#9be3a8' : p.m.id === fsGuessedId ? '#e66478' : null;
                if (ring) {
                    ctx.save(); ctx.strokeStyle = ring; ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.ellipse(p.cx, p.cy, p.size.w * .42, p.size.h * .07, 0, 0, Math.PI * 2); ctx.stroke();
                    ctx.restore();
                }
            }
            if (fsPhase === 'guess') {
                ctx.save(); ctx.strokeStyle = `rgba(239,183,201,${.35 + .25 * Math.sin(t * 4)})`; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.ellipse(p.cx, p.cy, p.size.w * .4, p.size.h * .06, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }
        });
        if (hopT < .75) hopDraws.forEach(hopDraw => {
            // rising and mid-jump she's in front of everything, with a little glitter trail behind her
            for (let i = 1; i <= 6 && hopDraw.arc > 0; i++) {
                const ta = Math.max(0, hopDraw.arc - i * .06);
                const tE = ta < .5 ? 2 * ta * ta : 1 - Math.pow(-2 * ta + 2, 2) / 2;
                const tx = hopDraw.fromX + (hopDraw.toX - hopDraw.fromX) * tE;
                const ty = hopDraw.fromY + (hopDraw.toY - hopDraw.fromY) * tE - Math.sin(Math.PI * ta) * base * .9 - princessH * .35;
                ctx.save(); ctx.globalAlpha = .55 * (1 - i / 7); ctx.fillStyle = '#ffd1ea';
                ctx.beginPath(); ctx.arc(tx, ty, 5 - i * .5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
            }
            drawPrincess(hopDraw.hx, hopDraw.y, princessH * .8 * hopDraw.depth, hopDraw.alpha, hopDraw.scale);
        });
        // Resolve: the lifted mushroom shows where she really was.
        if (fsPhase === 'resolve' && scarlett) {
            const k = Math.min(1, fsPhaseT / .35);
            drawPrincess(scarlett.cx, scarlett.cy, pH(scarlett) * .7, k);
            if (fsResolveOk) drawSparkles(scarlett.cx, scarlett.cy - princessH * .45, base * .5, t, k);
        }
        ctx.restore();
    }

    // End of the game: the other mushrooms fade away and she pops out of the one she was
    // last hiding under (Scarlett's "found her" picture), then the score.
    // V10.4: one-time "meet the mushrooms" intro - each type pops up big & centered with its
    // name label, then slides into the spot it'll start round 1 in, before play begins.
    function drawFpIntro(vw, vh, floorY) {
        fpText('Meet the mushrooms...', vw / 2, 92, '700 20px "Cormorant Garamond", Georgia, serif');
        const idx = Math.min(fsIntroIdx, MUSHROOM_TYPES.length - 1);
        const type = MUSHROOM_TYPES[idx];
        const popIn = Math.min(1, fsPhaseT / .25);
        const moveP = Math.max(0, Math.min(1, (fsPhaseT - FP_INTRO_HOLD_S) / FP_INTRO_MOVE_S));
        const ease = moveP < .5 ? 2 * moveP * moveP : 1 - Math.pow(-2 * moveP + 2, 2) / 2;
        const centerX = vw / 2;
        const targetX = slotX(idx, 3, vw);
        const cx = centerX + (targetX - centerX) * ease;
        const base = fpMushroomSize(type.id, 3, vw, vh);
        const scale = (.82 + .18 * popIn) * (1 - ease * .35);   // settles smaller into its slot, like the real layout
        const h = base.h * scale, w = base.w * scale;
        const labelAlpha = Math.max(0, 1 - moveP) * popIn;
        fpText(type.label, cx, floorY - h - 22, '700 22px "Cormorant Garamond", Georgia, serif', `rgba(255,233,245,${labelAlpha.toFixed(2)})`);
        drawImgBottom(type.img, cx, floorY, w, h, popIn);
    }
    function drawFpEnd(vw, vh, floorY, r, t) {
        const p = Math.min(1, fsPhaseT / FP_END_ANIM_S);
        const fadeOthers = Math.min(1, p / .45);
        const pop = Math.max(0, Math.min(1, (p - .35) / .65));
        const popE = 1 - Math.pow(1 - pop, 3);
        fsMushrooms.forEach(m => {
            if (m.slot === fsLastScarlettSlot) return;
            const s = fpMushroomSize(m.type, r, vw, vh);
            { const q = slotPos(m.slot, r, vw, vh); drawImgBottom(typeFor(m.type).img, q.x, q.y, s.w * q.s, s.h * q.s, 1 - fadeOthers); }
        });
        const hers = fsMushrooms.find(m => m.slot === fsLastScarlettSlot);
        const fromQ = slotPos(fsLastScarlettSlot, r, vw, vh), fromX = fromQ.x;
        if (hers && pop < 1) {
            const s = fpMushroomSize(hers.type, r, vw, vh);
            drawImgBottom(typeFor(hers.type).img, fromX, fromQ.y, s.w * fromQ.s, s.h * fromQ.s, 1 - popE);
        }
        const img = fpFoundImg;
        if (img.complete && img.naturalWidth) {
            const endH = vh * .55, startH = fpBaseSize(r, vw, vh);
            const h = startH + (endH - startH) * popE;
            const w = h * img.naturalWidth / img.naturalHeight;
            const cx = fromX + (vw / 2 - fromX) * popE;
            const bottom = fromQ.y + (vh * .74 - fromQ.y) * popE;
            const bounce = pop >= 1 ? Math.sin(t * 2.2) * 4 : 0;
            ctx.save();
            ctx.globalAlpha = popE;
            ctx.shadowColor = 'rgba(255,150,200,.6)'; ctx.shadowBlur = 30;
            ctx.drawImage(img, cx - w / 2, bottom - h + bounce, w, h);
            ctx.restore();
            if (pop >= 1) drawSparkles(vw / 2, bottom - h * .55, h * .5, t, .9);
        }
        if (p < 1) return;
        const passed = fsScore >= FP_PASS_SCORE;
        fpText(passed ? 'You found her!' : 'She slipped away...', vw / 2, vh * .8 + 6, '700 30px "Cormorant Garamond", Georgia, serif', passed ? '#f3c6d6' : '#e9d6e2');
        fpText(`You found the princess ${fsScore} out of ${SHELL_ROUNDS.length} times.`, vw / 2, vh * .8 + 38, '600 19px "Cormorant Garamond", Georgia, serif');
        fpText(passed ? 'Click anywhere to carry on.' : `You need ${FP_PASS_SCORE} out of ${SHELL_ROUNDS.length}. Click anywhere to try again.`, vw / 2, vh * .8 + 66, '600 15px "Cormorant Garamond", Georgia, serif', '#d9c4d2');
    }

    function canvasPointLogical(e) {
        const rect = ui.canvas.getBoundingClientRect();
        const wrap = ui.canvas.parentElement;
        const wrapRect = wrap ? wrap.getBoundingClientRect() : rect;
        const vw = ui.canvas.clientWidth || 1000;
        const vh = (wrap && wrap.clientHeight) || ui.canvas.clientHeight || 600;
        return { x: (e.clientX - rect.left) * (vw / rect.width), y: (e.clientY - wrapRect.top) * (vh / wrapRect.height) };
    }
    function pointInRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
    function handleMushroomClick(e) {
        const p = canvasPointLogical(e);
        const vw = ui.canvas.clientWidth || 1000;
        const wrap = ui.canvas.parentElement;
        const vh = (wrap && wrap.clientHeight) || ui.canvas.clientHeight || 600;
        const { exitRect } = shellLayout();
        if (pointInRect(p, exitRect)) { exitMushroomGame(false); return; }
        if (fsPhase === 'gameEnd') {
            if (fsPhaseT < FP_END_ANIM_S) return;
            if (fsScore >= FP_PASS_SCORE) { exitMushroomGame(true); return; }
            enterMushroomGame();
            return;
        }
        if (fsPhase === 'trouble') { startShellRound(); return; }   // V11.44
        if (fsPhase !== 'guess') return;
        const r = currentRound();
        const floorY = vh * .8;   // must match drawMushroomGame()
        // V11.85: in the two-row rounds the click boxes of a front and a back mushroom can overlap on a smaller window. The old loop
        // took the FIRST box it found, so you could click the mushroom you could see in front and be given the one behind it (a wrong
        // answer for a right click). Now every box under the click is collected and the one nearest the screen (drawn on top) wins.
        let hit = null;
        for (const m of fsMushrooms) {
            const q = slotPos(m.slot, r, vw, vh), cx = q.x, s = fpMushroomSize(m.type, r, vw, vh);
            s.w *= q.s; s.h *= q.s;
            if (Math.abs(p.x - cx) < s.w * .45 && p.y > q.y - s.h && p.y < q.y + 20 && (!hit || q.y > hit.y)) hit = { y: q.y, slot: m.slot };
        }
        if (hit) guessSlot(hit.slot);
    }

    ui.canvas.addEventListener('pointerdown', e => { if (mode === 'mushroom') handleMushroomClick(e); });

    function loop(ts) {
        const t = ts / 1000;
        const dt = lastT ? Math.min(.05, t - lastT) : 1 / 60;
        lastT = t;
        if (mode === 'mushroom') {
            updateMushroom(dt);
            drawMushroomGame();
        }
        raf = requestAnimationFrame(loop);
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    // 22 Dec: called when the whole level is torn down mid-minigame (load a save point, level cheat), so no loop or full-screen overlay is left behind
    function dispose() {
        stop();
        if (hostFp) { try { hostFp.overlay.remove(); } catch (e) {} hostFp = null; }
    }
    function startHostLoop() { if (!raf) { lastT = 0; raf = requestAnimationFrame(loop); } }

    // --- V9.94: hosted API used by the real Level 2 (level1.js engine) ---------------
    // Find the Princess shows full screen in its own overlay; onDone({ finished, passed, score, total }).
    function runFindPrincess(onDone) {
        if (!hostFp) {
            const overlay = document.createElement('div');
            overlay.id = 'find-princess-overlay';
            overlay.style.cssText = 'position:fixed;inset:0;z-index:10020;background:#0a0710;display:none;';
            const wrap = document.createElement('div');
            wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;';
            overlay.appendChild(wrap);
            document.body.appendChild(overlay);
            hostFp = { overlay, wrap, onDone: null };
        }
        // The minigame draws on ui.canvas, so move that canvas into the overlay.
        ui.canvas.style.cssText = 'display:block;width:100%;height:100%;';
        if (ui.canvas.parentElement !== hostFp.wrap) hostFp.wrap.appendChild(ui.canvas);
        hostFp.onDone = onDone;
        enterMushroomGame();
        startHostLoop();
    }

    return { runFindPrincess, stop, dispose };
}
