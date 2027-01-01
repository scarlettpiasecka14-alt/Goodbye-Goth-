/* Goodbye Goth - Level 3 "Princess Burrito" relationship challenge (optional for progress).
   V11.84 REBUILD (Scarlett's Level 3 brief, 22 Dec, section 4.2): an Overcooked-style rush.
     - Customers ARRIVE one at a time: a big portrait + their arrival line (voice clip if the MP3 exists), then the DIETARY REQUIREMENT and the
       ACTUAL ORDER in big writing in the middle of the screen, to read and remember. Then the card flies up to the queue at the top.
     - Up to 3 customers wait at once, each with a patience bar (green -> orange -> red). All the bars run together.
     - The player builds ONE burrito at a time by DRAGGING ingredients onto the tortilla, picks WHICH waiting customer it is for, then serves it.
     - Orders are hidden once you have read them (the memory part is unchanged).  After 3 failed shifts an easy round appears (rule 6).
   V11.42: customers rewritten as Lost Souls Club regulars; optional art drop-in (assets/minigames/burrito/).
   History: V9.85-preview: this is the "Princess Burrito" minigame, relocated here from level2.js. It is a fully separate module (no shared
   state with level1.js); level1.js borrows it through runBurrito() and gets the result back through a callback. */

import { playSfx } from '../audio.js?v=12310';
import { getBindings, getPadBindings, keyLabel, padLabel } from '../controls.js?v=12310';

const INGREDIENTS = [
    { id: 'cheese', label: 'CHEESE', color: '#f4c54d' },
    { id: 'sourcream', label: 'SOUR CREAM', color: '#f6f1e6' },
    { id: 'tomato', label: 'TOMATO', color: '#e2503c' },
    { id: 'love', label: 'LOVE', color: '#ef6fa8' }
];
const VEGAN_CHIP = { id: 'vegan', label: 'VEGAN SCARLETT', color: '#8bc34a' };   // secret extra: replaces Scarlett in the 5th customer's order
const SCARLETT_CHIP = { id: 'scarlett', label: 'SCARLETT', color: '#caa6ff' };

// THE CUSTOMERS. One entry each, in the order they arrive.
//   round    = which wave they come in (1 = one customer, 2 = three, 3 = five)
//   portrait = picture in assets/minigames/burrito/portrait-<name>.webp  (a code-drawn stand-in shows if it is missing)
//   voice    = name of the arrival voice clip: assets/audio/sfx/burrito-voice-<voice>.mp3 (silent if it does not exist yet)
//   arrive   = what they SAY when they walk up (this announces them; it does NOT give the order away)
//   diet     = the dietary requirement, shown on its own panel, separate from the order
//   items    = the real order (what must be on the burrito, nothing more, nothing less)
const CUSTOMERS = [
    // V11.95 (harder): 12 customers. Some orders SAY something the dietary requirement forbids (e.g. "no dairy" but the order asks for cheese):
    // `ordered` is what the customer says, `items` is what you must actually serve (the diet wins). Orders can ask for a DOUBLE of something
    // (drag that tray onto the tortilla twice). `vegan` in items = the Vegan Scarlett tray (Fire Goth just says "vegan" and expects you to work it out).
    { round: 1, customer: 'Bored Bouncer', portrait: 'bouncer', kind: 'goth', voice: 'bouncer', arrive: "I'm on a break. Make it quick.", diet: 'None', items: ['scarlett', 'cheese', 'tomato'] },
    { round: 1, customer: 'Boris the Cemetery Bat', portrait: 'bat', kind: 'goth', voice: 'bat', arrive: 'Squeak!', diet: 'No dairy for me!', ordered: ['scarlett', 'sourcream', 'love'], items: ['scarlett', 'love'] },
    { round: 2, customer: 'Zombie Goth', portrait: 'zombie-goth', kind: 'goth', voice: 'zombie-goth', arrive: 'Brains are off the menu. HR got involved.', diet: 'No brains!', items: ['scarlett', 'tomato', 'love', 'love'] },
    { round: 2, customer: 'Tom', portrait: 'tom', kind: 'goth', voice: 'tom', arrive: 'Small ball of fluff, big appetite.', diet: 'None, I am fluff', items: ['scarlett', 'cheese', 'sourcream', 'tomato'] },
    { round: 2, customer: 'Brian the Lost Soul', portrait: 'brian', kind: 'soul', voice: 'brian', arrive: 'Hello. I have been dead since Tuesday.', diet: 'Hold the dairy, please', ordered: ['scarlett', 'cheese', 'love'], items: ['scarlett', 'love'] },
    { round: 2, customer: 'The DJ', portrait: 'dj', kind: 'goth', voice: 'dj', arrive: 'The drop is at midnight, make it snappy.', diet: 'No sour cream!', items: ['scarlett', 'cheese', 'tomato', 'love'] },
    // the secret one: "vegan" means the Vegan Scarlett tray, which appears when she arrives
    { round: 3, customer: 'Fire Goth', portrait: 'fire-goth', kind: 'goth', voice: 'fire-goth', arrive: 'Hot, hot, hot. Do not touch me.', diet: 'Vegan!', ordered: ['scarlett', 'tomato', 'love', 'love'], items: ['vegan', 'tomato', 'love', 'love'] },
    { round: 3, customer: 'Patricia', portrait: 'patricia', kind: 'goth', voice: 'patricia', arrive: 'Money is no object. Speed is.', diet: 'None', items: ['scarlett', 'cheese', 'sourcream', 'tomato', 'love'] },
    { round: 3, customer: 'Bored Bouncer (back from his break)', portrait: 'bouncer', kind: 'goth', voice: 'bouncer-2', arrive: 'My break is over and so is my patience.', diet: 'No dairy!', ordered: ['scarlett', 'cheese', 'sourcream', 'tomato'], items: ['scarlett', 'tomato'] },
    { round: 3, customer: 'Brian the Lost Soul', portrait: 'brian', kind: 'soul', voice: 'brian', arrive: 'Me again. Still dead.', diet: 'None', items: ['scarlett', 'love', 'love', 'tomato'] },
    { round: 3, customer: 'Boris the Cemetery Bat', portrait: 'bat', kind: 'goth', voice: 'bat', arrive: 'Squeak squeak!', diet: 'No dairy for me!', ordered: ['scarlett', 'cheese', 'love', 'love', 'tomato'], items: ['scarlett', 'love', 'love', 'tomato'] },
    { round: 3, customer: 'Tom', portrait: 'tom', kind: 'goth', voice: 'tom', arrive: 'I would like everything. I am small but ambitious.', diet: 'None', items: ['scarlett', 'cheese', 'sourcream', 'tomato', 'love'] }
];
const SHORT = { bouncer: 'the Bouncer', bat: 'Boris', 'zombie-goth': 'Zombie Goth', tom: 'Tom', 'fire-goth': 'Fire Goth', brian: 'Brian', dj: 'the DJ', patricia: 'Patricia', 'bouncer-2': 'the Bouncer' };   // short names for the SERVE button and messages
const shortName = c => SHORT[c.voice] || c.customer;
const VOICE_KEYS = [...new Set(CUSTOMERS.map(c => c.voice))];
// How each round behaves. read = seconds of reading time on the big order card, gap = pause between arrivals, patience = how long a customer waits.
const ROUNDS = { 1: { read: 4.5, gap: 6, patience: 38 }, 2: { read: 4, gap: 6, patience: 36 }, 3: { read: 3.2, gap: 5, patience: 32 } };   // V11.95: shorter reading time, faster arrivals, less patience
const MAX_WAITING = 3;       // customers waiting at the top at once
const EASY_PATIENCE = 2.4;   // easy round: patience bars last this many times longer
const EASY_COUNT = 3, EASY_PASS = 2;   // easy round: the first 3 customers, need 2 right
const ROLL_T = 1.1, RESOLVE_T = 1.5; // seconds the burrito takes to roll, and to be judged
const ART_DIR = 'assets/minigames/burrito/';
// OPTIONAL ART (drop-in by file name, all in assets/minigames/burrito/). Anything missing is drawn by code, so the minigame always works.
//  intro-still.webp = screen 1      table-bg(.webp / -vegan.webp) = the prep table      portrait-<name>.webp = customer pictures (also used big on the arrival card)
//  burrito-rolled.webp = Scarlett's finished, rolled burrito: it replaces the code-drawn rolled burrito (and the head that pokes out of it)
const ART_FILES = { scarlett_full: 'scarlett-full.webp', intro: 'intro-still.webp', table: 'table-bg.webp', tableVegan: 'table-bg-vegan.webp',
    portrait_bouncer: 'portrait-bouncer.webp', portrait_bat: 'portrait-bat.webp', portrait_zombie_goth: 'portrait-zombie-goth.webp', portrait_tom: 'portrait-tom.webp',
    portrait_fire_goth: 'portrait-fire-goth.webp', portrait_patricia: 'portrait-patricia.webp', portrait_brian: 'portrait-brian.webp', portrait_dj: 'portrait-dj.webp',
    tortilla: 'tortilla.webp', cheese: 'cheese.webp', sourcream: 'sourcream.webp',
    tomato: 'tomato.webp', love: 'love.webp', scarlett: 'scarlett.webp', vegan: 'vegan-scarlett.webp', head_vegan: 'head-vegan.webp',
    head_neutral: 'head-neutral.webp', head_grumpy: 'head-grumpy.webp', head_happy: 'head-happy.webp', head_delighted: 'head-delighted.webp',
    burrito_rolled: 'burrito-rolled.webp', burrito_rolled_sc: 'burrito-rolled-sourcream.webp' };
const ART = {};
let artRequested = false;
function loadBurritoArt() {   // called when Level 3 (or the burrito preview) opens, not on the title screen
    if (artRequested) return;
    artRequested = true;
    for (const k in ART_FILES) {
        const im = new Image();
        im.onload = () => { ART[k] = im; };
        im.src = ART_DIR + ART_FILES[k];
    }
}
// Which arrival voice clips actually exist (checked once per shift, so a missing file never causes an error or a silent retry loop).
const VOICE_OK = new Set(); let voiceProbed = false;
function probeVoices() {
    if (voiceProbed) return; voiceProbed = true;
    for (const v of VOICE_KEYS) fetch(`assets/audio/sfx/burrito-voice-${v}.mp3?v=12310`, { method: 'HEAD' }).then(r => { if (r.ok) VOICE_OK.add(v); }).catch(() => {});
}
let burritoFails = 0;   // failed shifts in a row (reset on a pass); at 3 the easy round is offered (rule 6)

// ONE PLACE for every layout number (screen 2, the top-down prep table). Everything is a FRACTION of the table picture (fx/fy = centre,
// fw/fh = size), so it stays lined up with Scarlett's table-bg art at any window size. The picture is shown whole (never cropped).
const LAYOUT = {
    tickets:  { gap: .02, fy: .155, fw: .25, fh: .19 },   // the three waiting-customer tickets along the top
    tortilla: { fx: .5, fy: .56, scale: 1.25, dropFw: .34, dropFh: .30 },    // the tortilla; dropFw/Fh = the area an ingredient can be dropped on
    serve:    { fx: .8, fy: .52, w: 160, h: 50 },
    bin:      { fx: .2, fy: .52, w: 130, h: 44 },
    // The six steel tray slots in table-bg-vegan.webp (centres and sizes as fractions of the 1672x941 picture). Trays 1-5 are always there; slot 6 is
    // Vegan Scarlett's and is covered over until she unlocks.
    trays: { slots: [[.107, .816], [.266, .816], [.422, .816], [.580, .816], [.733, .816], [.895, .816]].map(([fx, fy]) => ({ fx, fy, fw: .130, fh: .215 })),
             order: ['scarlett', 'cheese', 'sourcream', 'tomato', 'love', 'vegan'] },
    exit:     { x: 20, y: 14, w: 168, h: 34 },
    start:    { fy: .80, w: 200, h: 52, artFy: .865 }   // START on the intro screen; artFy = how far down her intro picture it sits (fraction of the picture)
};
const LAYOUT_RT = { start: null, scale: 1 };   // where START really is right now (it follows the intro picture's position)
const SH = a => `rgba(0,0,0,${a})`;

export function createLevel3(ui, hostOpts = null) {
    loadBurritoArt();
    // V11.40: hostOpts = { hosted: true } when Level 3 (the room-based level in level1.js) borrows this module for its relationship
    // challenge, Princess Burrito: runBurrito() shows it full screen and hands the result back through a callback.
    const hosted = !!hostOpts?.hosted;
    let hostB = null;   // { overlay, onDone, pass }
    const ctx = ui.canvas.getContext('2d');

    let raf = 0, lastT = 0;

    // ---- the shift ----
    let list = CUSTOMERS;        // who comes this shift (the easy round uses only the first few)
    let easy = false;            // easy round: long patience, orders stay visible on the tickets
    let bgPhase = 'intro';       // 'intro' | 'roundIntro' | 'play' | 'announce' | 'roll' | 'resolve' | 'gameEnd'
    let bgPhaseT = 0;
    let curRound = 1, nextIdx = 0, arriveTimer = 0;   // nextIdx = the next customer in `list` who has not arrived yet
    let queue = [];              // customers waiting at the top: { c, i, left, max, px }
    let sel = 0;                 // which waiting customer the burrito will be served to
    let serving = null;          // the ticket being served right now (during 'roll' and 'resolve')
    let ann = null;              // the arrival card: { c, i, t, fly }
    let resolved = 0, bgScore = 0;
    let toasts = [];             // short messages: { text, t, bad }
    // ---- the burrito being built ----
    let bgPlaced = [];
    let bgPlacedT = [];     // when each ingredient landed (drives the drop-in animation)
    let drag = null;        // { id, x, y, sx, sy, moved } while an ingredient is being dragged
    let selIdx = 0;         // keyboard / controller: which tray, SERVE or BIN is highlighted
    let tortPos = { x: 0, y: 0 };
    let bgResolveOk = false;
    let hintShake = 0;      // a click without a drag: shake the tortilla's drop area as a hint
    let beltScroll = 0;
    let bgMood = 'neutral', bgVeganHead = false;

    const roundOf = n => ROUNDS[n] || ROUNDS[3];
    function chipOf(id) { return id === 'scarlett' ? SCARLETT_CHIP : id === 'vegan' ? VEGAN_CHIP : INGREDIENTS.find(i => i.id === id); }
    function labelFor(id) { return id === 'scarlett' ? SCARLETT_CHIP.label : id === 'vegan' ? VEGAN_CHIP.label : (INGREDIENTS.find(i => i.id === id)?.label || id); }
    function niceName(id) { return id === 'sourcream' ? 'sour cream' : id; }
    // "Scarlett: cheese, love and tomato!"  (the line the customer's order is written as)
    // Counts of each ingredient: ['scarlett','love','love'] -> { scarlett: 1, love: 2 }
    function countOf(items) { const m = {}; items.forEach(i => { m[i] = (m[i] || 0) + 1; }); return m; }
    function orderLine(items) {
        const base = items.includes('vegan') ? 'Vegan Scarlett' : 'Scarlett';
        const cnt = countOf(items.filter(i => i !== 'scarlett' && i !== 'vegan'));
        const rest = Object.keys(cnt).map(id => (cnt[id] > 1 ? 'double ' : '') + niceName(id));
        if (!rest.length) return base + '!';
        const joined = rest.length === 1 ? rest[0] : rest.slice(0, -1).join(', ') + ' and ' + rest[rest.length - 1];
        return base + ': ' + joined + '!';
    }
    const spoken = c => c.ordered || c.items;   // what the customer says (can disagree with their diet)
    const toast = (text, bad = false) => { toasts.push({ text, t: 0, bad }); if (toasts.length > 3) toasts.shift(); };

    // Secret ingredient: Vegan Scarlett's tray appears as soon as the customer who orders her has arrived, and stays for the rest of the shift.
    function veganUnlocked() { const k = list.findIndex(o => o.items.includes('vegan')); return k >= 0 && nextIdx > k; }

    // ---- starting, stepping and finishing a shift ----
    function restartGame() {
        easy = burritoFails >= 3;
        list = easy ? CUSTOMERS.slice(0, EASY_COUNT).map(c => ({ ...c, round: 1 })) : CUSTOMERS;
        nextIdx = 0; resolved = 0; bgScore = 0; queue = []; serving = null; ann = null; toasts = [];
        bgPhaseT = 0;
        clearBurrito();
        probeVoices();
        startShift();   // Scarlett: no START button, the encounter card's I'M READY is the start, so the shift begins straight away
    }
    function clearBurrito() { bgPlaced = []; bgPlacedT = []; selIdx = 0; }
    function startShift() { startRound(list[0].round); }
    function startRound(r) { curRound = r; bgPhase = 'roundIntro'; bgPhaseT = 0; arriveTimer = 0; clearBurrito(); }

    function beginAnnounce() {
        const c = list[nextIdx];
        ann = { c, i: nextIdx, t: 0, fly: 0 };
        nextIdx++;
        bgPhase = 'announce'; bgPhaseT = 0;
        playSfx('click');
        if (VOICE_OK.has(c.voice)) playSfx('burrito-voice-' + c.voice);
    }
    const ANN_INTRO = 1.7;   // seconds with just the portrait and what they say, before the order panels appear
    const ANN_FLY = .6;      // seconds the card takes to fly up to its place in the queue
    function annRead() { return roundOf(curRound).read * (easy ? 1.6 : 1); }
    function endAnnounce() { if (ann && !ann.fly) ann.fly = 1e-3; }
    function updateAnnounce(dt) {
        ann.t += dt;
        if (ann.fly) {
            ann.fly += dt;
            if (ann.fly >= ANN_FLY) {
                const max = roundOf(curRound).patience * (easy ? EASY_PATIENCE : 1);
                queue.push({ c: ann.c, i: ann.i, left: max, max, px: null });
                if (queue.length === 1) sel = 0;
                arriveTimer = roundOf(curRound).gap;
                ann = null; bgPhase = 'play'; bgPhaseT = 0;
            }
        } else if (ann.t >= ANN_INTRO + annRead()) endAnnounce();
    }

    // ---- the burrito ----
    // Ingredients can be placed freely (right or wrong); the player then serves it to a waiting customer, the tortilla rolls up into a burrito with
    // Princess Scarlett's head poking out, and only then is it judged (the exact ingredients must match). Her mood comes from what is inside.
    const MOOD_POINTS = { scarlett: 0, vegan: 0, cheese: -1, sourcream: -1, tomato: 1, love: 2 };
    function moodFor(items) {
        if (items.includes('vegan') && (items.includes('cheese') || items.includes('sourcream'))) return 'grumpy';   // Vegan Scarlett is offended by dairy, whatever else is in there
        const t = items.reduce((n, id) => n + (MOOD_POINTS[id] || 0), 0);
        return t <= -2 ? 'grumpy' : t <= 0 ? 'neutral' : t <= 2 ? 'happy' : 'delighted';
    }
    function placeBurritoItem(id) {
        if (bgPhase !== 'play') return;
        if (bgPlaced.length === 0 && id !== 'scarlett' && id !== 'vegan') { playSfx('wrong-buzz'); toast('Start with Scarlett, she is the base of any good burrito.', true); return; }
        const have = bgPlaced.filter(x => x === id).length, body = id === 'scarlett' || id === 'vegan';
        if (have >= (body ? 1 : 2)) { playSfx('wrong-buzz'); toast(body ? 'Only one Scarlett per burrito.' : 'Two portions is the limit.', true); return; }   // a double portion = drop the same tray twice
        playSfx('click');
        bgPlaced.push(id);
        bgPlacedT.push(performance.now());
    }
    function binBurrito() {
        if (bgPhase !== 'play' || !bgPlaced.length) return;
        playSfx('wrong-buzz'); clearBurrito(); toast('Binned. The bin looks thrilled.');
    }
    function serveBurrito() {
        if (bgPhase !== 'play') return;
        if (!bgPlaced.length) { playSfx('wrong-buzz'); toast('Drag some ingredients onto the tortilla first.', true); return; }
        if (!queue.length) { playSfx('wrong-buzz'); toast('Nobody is waiting yet. Hold your burrito.', true); return; }
        sel = Math.max(0, Math.min(sel, queue.length - 1));
        serving = queue[sel];
        const want = serving.c.items;
        { const a = countOf(bgPlaced), b = countOf(want); bgResolveOk = bgPlaced.length === want.length && Object.keys(b).every(k => a[k] === b[k]); }
        bgMood = moodFor(bgPlaced);
        bgVeganHead = bgPlaced.includes('vegan');
        bgPhase = 'roll'; bgPhaseT = 0;
        playSfx('click');
    }
    function resolveBurritoOrder() {
        bgPhase = 'resolve'; bgPhaseT = 0;
        if (bgResolveOk) { bgScore++; playSfx('round-ok'); } else playSfx('wrong-buzz');
    }
    function finishResolve() {
        queue = queue.filter(q => q !== serving); serving = null; resolved++;
        clearBurrito(); sel = Math.max(0, Math.min(sel, queue.length - 1));
        bgPhase = 'play'; bgPhaseT = 0;
    }
    function checkRoundEnd() {
        if (queue.length) return;
        if (nextIdx < list.length && list[nextIdx].round === curRound) return;   // more of this round still to come
        if (nextIdx >= list.length) {
            bgPhase = 'gameEnd'; bgPhaseT = 0;
            playSfx('minigame-win');
            if (hostB) finishBurrito(true);   // in the game, screen 3 is the normal Level 3 'challenge complete' / 'not this time' card
            return;
        }
        startRound(list[nextIdx].round);
    }
    function updateBurrito(dt) {
        if (bgPhase === 'gameEnd' || bgPhase === 'intro') return;
        bgPhaseT += dt;
        beltScroll += dt * 60;
        hintShake = Math.max(0, hintShake - dt);
        toasts.forEach(t => t.t += dt); toasts = toasts.filter(t => t.t < 2.6);
        if (bgPhase === 'roundIntro') { if (bgPhaseT >= 1.9) { bgPhase = 'play'; bgPhaseT = 0; } return; }
        if (bgPhase === 'announce') { updateAnnounce(dt); return; }
        if (bgPhase === 'roll') { if (bgPhaseT >= ROLL_T) resolveBurritoOrder(); return; }
        if (bgPhase === 'resolve') { if (bgPhaseT >= RESOLVE_T) { finishResolve(); checkRoundEnd(); } return; }
        // ---- 'play': every waiting customer's patience runs down at the same time ----
        for (const q of queue) q.left -= dt;
        const gone = queue.filter(q => q.left <= 0);
        if (gone.length) {
            queue = queue.filter(q => q.left > 0); resolved += gone.length;
            gone.forEach(g => toast(shortName(g.c)[0].toUpperCase() + shortName(g.c).slice(1) + ' ran out of patience and left.', true));
            playSfx('wrong-buzz'); sel = Math.max(0, Math.min(sel, queue.length - 1));
        }
        if (nextIdx < list.length && list[nextIdx].round === curRound && queue.length < MAX_WAITING) {
            arriveTimer -= dt;
            if (arriveTimer <= 0) { beginAnnounce(); return; }
        }
        checkRoundEnd();
    }

    // The rectangle the table picture occupies (fit whole inside the window, centred); with no picture it is simply the whole window.
    function sceneRect(vw, vh) {
        const a = (veganUnlocked() && ART.table) || ART.tableVegan || ART.table;
        if (!a) return { x: 0, y: 0, w: vw, h: vh };
        const k = Math.min(vw / a.width, vh / a.height), w = a.width * k, h = a.height * k;
        return { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
    }
    const fracRect = (sc, f) => ({ x: sc.x + sc.w * (f.fx - f.fw / 2), y: sc.y + sc.h * (f.fy - f.fh / 2), w: sc.w * f.fw, h: sc.h * f.fh });
    // Tickets sit in a row, centred: with n customers waiting, slot i of n.
    function ticketRect(sc, slot, n = MAX_WAITING) { const T = LAYOUT.tickets, step = T.fw + T.gap, fx = .5 + (slot - (n - 1) / 2) * step; return fracRect(sc, { fx, fy: T.fy, fw: T.fw, fh: T.fh }); }
    function burritoLayout(vw, vh) {
        const sc = sceneRect(vw, vh), T = LAYOUT.trays;
        LAYOUT_RT.scale = sc.w / 1280;
        const all = T.order.map((id, i) => ({ id, slot: fracRect(sc, T.slots[i]) }));
        const trays = all.filter(t => t.id !== 'vegan' || veganUnlocked()).map(t => ({ id: t.id, rect: { x: t.slot.x + t.slot.w * .05, y: t.slot.y + t.slot.h * .05, w: t.slot.w * .9, h: t.slot.h * .9 } }));
        const btn = (B) => ({ x: sc.x + sc.w * B.fx - B.w / 2, y: sc.y + sc.h * B.fy - B.h / 2, w: B.w, h: B.h });
        const S = LAYOUT.start, startRect = { x: vw / 2 - S.w / 2, y: vh * S.fy, w: S.w, h: S.h };
        const tn = Math.max(1, queue.length), tickets = [0, 1, 2].map(i => ticketRect(sc, i, tn));
        const k = Math.max(1, (window.ggTextScale?.() || 1)), E = LAYOUT.exit;   // V11.90: bigger text needs a bigger exit button
        return { trays, exitRect: { x: E.x, y: E.y, w: E.w * k, h: E.h * k }, serveRect: btn(LAYOUT.serve), binRect: btn(LAYOUT.bin), startRect, tickets, sc, lockedSlot: veganUnlocked() ? null : all[5].slot };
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
    function drawTimerBar(px, py, w, h, pct, color) {
        ctx.fillStyle = 'rgba(255,255,255,.14)';
        ctx.fillRect(px, py, w, h);
        ctx.fillStyle = color;
        ctx.fillRect(px, py, w * Math.max(0, Math.min(1, pct)), h);
    }
    function wrapText(text, cx, cy, maxWidth, lineHeight) {
        const words = text.split(' ');
        let line = '', lines = [];
        for (const w of words) {
            const test = line ? line + ' ' + w : w;
            if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
            else line = test;
        }
        lines.push(line);
        lines.forEach((l, i) => ctx.fillText(l, cx, cy + i * lineHeight));
    }

    // V11.61: code-drawn stand-ins for every picture, so the minigame is fully playable with no art files.
    // Each draws one ingredient centred on (cx, cy) inside a box of roughly 'sz' pixels. A real PNG in ART wins if present.
    // Scarlett's FULL body (never cut off). rot = 0 standing, PI/2 lying down on the tortilla. Vegan Scarlett = the same body wrapped in code-drawn lettuce.
    function drawBody(cx, cy, h, vegan, rot) {
        const im = ART.scarlett_full, w = h * im.width / im.height;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
        ctx.drawImage(im, -w / 2, -h / 2, w, h);
        if (vegan) {   // lettuce frills at the shoulders, waist and boots
            ctx.fillStyle = '#7cb342'; ctx.strokeStyle = '#4f7a24'; ctx.lineWidth = Math.max(1.5, h / 90);
            for (const [fy, fw] of [[-.27, .62], [-.03, .7], [.3, .55], [.44, .62]]) {
                ctx.beginPath(); for (let k = 0; k <= 14; k++) { const a = k / 14 * 6.283, r = 1 + Math.sin(a * 6) * .12; ctx.lineTo(Math.cos(a) * w * fw / 2 * r, h * fy + Math.sin(a) * h * .035 * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
            }
        }
        ctx.restore();
    }
    function drawIngredient(id, cx, cy, sz) {
        if ((id === 'scarlett' || id === 'vegan') && ART.scarlett_full) { drawBody(cx, cy, sz * 1.7, id === 'vegan', 0); return; }
        if (ART[id]) { const im = ART[id]; const k = sz / Math.max(im.width, im.height); ctx.drawImage(im, cx - im.width * k / 2, cy - im.height * k / 2, im.width * k, im.height * k); return; }
        ctx.save(); ctx.translate(cx, cy); const u = sz / 40; ctx.scale(u, u);
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.45)';
        if (id === 'cheese') {            // a yellow wedge with holes
            ctx.fillStyle = '#f4c54d'; ctx.beginPath(); ctx.moveTo(-18, 12); ctx.lineTo(18, 12); ctx.lineTo(18, -4); ctx.lineTo(-18, 12); ctx.closePath();
            ctx.moveTo(-18, 12); ctx.lineTo(18, -10); ctx.lineTo(18, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#d9a42b'; for (const [x, y, r] of [[6, 4, 2.4], [12, -2, 1.8], [-2, 8, 1.6]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
        } else if (id === 'sourcream') {  // a white bowl with a swirl
            ctx.fillStyle = '#6b4d77'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.quadraticCurveTo(0, 26, 18, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fbf7ee'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 7, 0, 0, 7); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(0, -4, 9, 6, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -9, 4, 4, 0, 0, 7); ctx.fill();
        } else if (id === 'tomato') {     // a red tomato with a leafy top
            ctx.fillStyle = '#e2503c'; ctx.beginPath(); ctx.ellipse(0, 3, 17, 15, 0, 0, 7); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#5da85a'; ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57; ctx.lineTo(Math.cos(a) * 9, -10 + Math.sin(a) * 4); ctx.lineTo(Math.cos(a + .6) * 3, -10 + Math.sin(a + .6) * 1.5); } ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-6, -1, 3, 5, .5, 0, 7); ctx.fill();
        } else if (id === 'love') {       // a pink heart
            ctx.fillStyle = '#ef6fa8'; ctx.beginPath(); ctx.moveTo(0, 16); ctx.bezierCurveTo(-26, -2, -14, -20, 0, -8); ctx.bezierCurveTo(14, -20, 26, -2, 0, 16); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(-8, -8, 3, 2, -.6, 0, 7); ctx.fill();
        } else if (id === 'vegan') {      // Scarlett with a lettuce collar
            ctx.fillStyle = '#7cb342'; ctx.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.283, r = 19 + Math.sin(a * 5) * 2.5; ctx.lineTo(Math.cos(a) * r, 8 + Math.sin(a) * r * .55); } ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#4a2c1a'; ctx.beginPath(); ctx.arc(0, -2, 15, 3.14, 0); ctx.lineTo(15, 10); ctx.lineTo(-15, 10); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#f2d3c4'; ctx.beginPath(); ctx.ellipse(0, 2, 10, 12, 0, 0, 7); ctx.fill();
            ctx.fillStyle = '#1b1020'; ctx.beginPath(); ctx.arc(-4, 0, 1.6, 0, 7); ctx.arc(4, 0, 1.6, 0, 7); ctx.fill();
        } else if (id === 'scarlett') {   // a little cartoon Scarlett: face, black bob, red lips
            ctx.fillStyle = '#1b1020'; ctx.beginPath(); ctx.arc(0, -2, 17, 3.14, 0); ctx.lineTo(17, 14); ctx.lineTo(-17, 14); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#f2d3c4'; ctx.beginPath(); ctx.ellipse(0, 2, 11, 13, 0, 0, 7); ctx.fill();
            ctx.fillStyle = '#1b1020'; ctx.beginPath(); ctx.moveTo(-12, -6); ctx.quadraticCurveTo(0, -18, 12, -6); ctx.quadraticCurveTo(0, -8, -12, -6); ctx.fill();
            ctx.beginPath(); ctx.arc(-4, 0, 1.6, 0, 7); ctx.arc(4, 0, 1.6, 0, 7); ctx.fill();
            ctx.fillStyle = '#b3122e'; ctx.beginPath(); ctx.ellipse(0, 8, 4, 1.8, 0, 0, 7); ctx.fill();
        }
        ctx.restore();
    }
    // The customer at the stall hatch: a goth (hair colour/clothes vary) or a trapped soul (a see-through purple ghost that glows and wobbles).
    function drawCustomer(cx, cy, idx, kind) {
        const t = performance.now() / 1000;
        ctx.save(); ctx.translate(cx, cy);
        if (kind === 'soul') {
            const hue = ['#b58cff', '#8fd0ff', '#d79bff'][idx % 3], bob = Math.sin(t * 1.6 + idx) * 4;
            ctx.translate(0, bob);
            ctx.shadowColor = hue; ctx.shadowBlur = 22;
            ctx.globalAlpha = .72;
            ctx.fillStyle = hue; ctx.beginPath(); ctx.moveTo(-28, 62);
            ctx.lineTo(-28, -2); ctx.bezierCurveTo(-28, -36, 28, -36, 28, -2); ctx.lineTo(28, 62);
            for (let i = 0; i < 4; i++) { const x = 28 - (i + .5) * 14; ctx.quadraticCurveTo(x + 7, 48 + Math.sin(t * 4 + i) * 4, x, 62); }   // wavy tail
            ctx.closePath(); ctx.fill();
            ctx.shadowBlur = 0; ctx.globalAlpha = 1;
            ctx.fillStyle = '#1b0f2e';
            ctx.beginPath(); ctx.ellipse(-9, -4, 4, 6, 0, 0, 7); ctx.ellipse(9, -4, 4, 6, 0, 0, 7); ctx.fill();
            ctx.beginPath(); ctx.ellipse(0, 14, 5, 7 + Math.sin(t * 3 + idx) * 1.5, 0, 0, 7); ctx.fill();   // a small mournful "oh"
            ctx.restore(); return;
        }
        const hues = ['#3a2547', '#4a1f2e', '#23333f', '#40303a', '#2f2746'];
        const hair = ['#0d0810', '#5b1030', '#d9d9e6', '#1a3a2e', '#2b1a4a'][idx % 5];
        ctx.translate(0, Math.sin(t * 2 + idx) * 2);
        ctx.fillStyle = hues[idx % hues.length]; ctx.beginPath(); ctx.moveTo(-34, 60); ctx.quadraticCurveTo(-34, 20, 0, 18); ctx.quadraticCurveTo(34, 20, 34, 60); ctx.closePath(); ctx.fill();
        ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(0, -8, 24, 28, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#e9d6ea'; ctx.beginPath(); ctx.ellipse(0, -4, 17, 21, 0, 0, 7); ctx.fill();
        ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(0, -20, 19, 9, 0, 3.14, 0); ctx.fill();
        ctx.fillStyle = '#120a16'; ctx.beginPath(); ctx.ellipse(-6, -4, 3.2, 4, 0, 0, 7); ctx.ellipse(6, -4, 3.2, 4, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#7a1230'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 8, 5, .2, 2.9); ctx.stroke();   // deadpan frown
        ctx.restore();
    }
    // The food stall inside the Lost Souls Club: club wall with neon and drifting smoke behind, a striped awning, a menu board and the counter in front.
    function drawStall(vw, vh) {
        const t = performance.now() / 1000;
        const g = ctx.createLinearGradient(0, 0, 0, vh); g.addColorStop(0, '#150a1f'); g.addColorStop(1, '#0b0610');
        ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
        // club behind the stall: neon strips and a slow disco glow
        for (const [x, c] of [[vw * .08, '#b13cff'], [vw * .3, '#ff3b7a'], [vw * .72, '#3cb8ff'], [vw * .93, '#b13cff']]) {
            ctx.fillStyle = c; ctx.globalAlpha = .35 + Math.sin(t * 1.3 + x) * .1; ctx.shadowColor = c; ctx.shadowBlur = 18;
            ctx.fillRect(x, 70, 4, vh * .55); ctx.shadowBlur = 0;
        }
        ctx.globalAlpha = 1;
        const gl = ctx.createRadialGradient(vw * .5, vh * .35, 10, vw * .5, vh * .35, vw * .5); gl.addColorStop(0, 'rgba(177,60,255,.16)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gl; ctx.fillRect(0, 0, vw, vh);
        // smoke
        for (let i = 0; i < 6; i++) {
            const x = ((t * 14 + i * vw / 6) % (vw + 200)) - 100, y = vh * (.3 + .08 * Math.sin(t * .4 + i));
            const sg = ctx.createRadialGradient(x, y, 0, x, y, 120); sg.addColorStop(0, 'rgba(200,170,230,.09)'); sg.addColorStop(1, 'rgba(200,170,230,0)');
            ctx.fillStyle = sg; ctx.fillRect(x - 120, y - 120, 240, 240);
        }
        // stall frame + striped awning
        const sx = 230, sw = vw - 254;
        ctx.fillStyle = '#241529'; ctx.fillRect(sx, 14, 10, vh - 110); ctx.fillRect(sx + sw - 10, 14, 10, vh - 110);
        const aw = 26;
        for (let i = 0; i * aw < sw; i++) {
            ctx.fillStyle = i % 2 ? '#2a1330' : '#8a1f4a';
            ctx.beginPath(); ctx.moveTo(sx + i * aw, 14); ctx.lineTo(sx + (i + 1) * aw, 14); ctx.lineTo(sx + (i + 1) * aw, 36); ctx.arc(sx + i * aw + aw / 2, 36, aw / 2, 0, Math.PI); ctx.closePath(); ctx.fill();
        }
        // neon sign
        ctx.textAlign = 'center'; ctx.font = '700 15px Georgia';
        ctx.fillStyle = `rgba(255,120,180,${.8 + Math.sin(t * 3) * .12})`; ctx.shadowColor = '#ff4f9a'; ctx.shadowBlur = 14;
        ctx.fillText('♥ PRINCESS BURRITO · SERVING THE UNDEAD SINCE LAST TUESDAY ♥', vw / 2 + 100, 80); ctx.shadowBlur = 0;
        // counter
        ctx.fillStyle = '#2d1c33'; ctx.fillRect(0, vh - 100, vw, 100);
        ctx.fillStyle = '#5a3b66'; ctx.fillRect(0, vh - 100, vw, 5);
        ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < vw; x += 90) ctx.fillRect(x, vh - 95, 2, 95);
    }
    // One ingredient tray, seen from above: a steel tray with the ingredient piled in it. state: 'normal' | 'placed' | 'disabled'.
    function drawTray(tr, state) {
        const r = tr.rect, c = chipOf(tr.id), t = performance.now() / 1000, hasArt = !!(ART.tableVegan || ART.table);
        ctx.save();
        ctx.globalAlpha = state === 'disabled' ? .55 : 1;
        if (!hasArt) {   // stand-in tray frame (her table picture already has the steel trays)
            ctx.strokeStyle = state === 'placed' ? '#ffffff' : c.color; ctx.lineWidth = 2; roundRect(r.x, r.y, r.w, r.h, 12); ctx.stroke();
        } else if (state === 'placed') { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; roundRect(r.x, r.y, r.w, r.h, 12); ctx.stroke(); }
        if (tr.id === 'vegan') { ctx.strokeStyle = '#8bc34a'; ctx.lineWidth = 3; ctx.shadowColor = '#8bc34a'; ctx.shadowBlur = 10 + Math.sin(t * 3) * 4; roundRect(r.x, r.y, r.w, r.h, 12); ctx.stroke(); ctx.shadowBlur = 0; }
        if (state === 'placed') ctx.globalAlpha *= .35;
        const cx = r.x + r.w / 2, cy = r.y + r.h / 2 - 6, u = r.w / 118;
        if (tr.id === 'scarlett' || tr.id === 'vegan') drawIngredient(tr.id, cx, cy - 4 * u, 68 * u);   // her FULL body (scarlett-full.webp), standing in the tray
        else if (ART[tr.id]) drawIngredient(tr.id, cx, cy, 86 * u);   // her picture of the ingredient, one generous pile
        else for (const [dx, dy] of [[-18, 6], [16, 8], [-2, -10], [-24, -14], [22, -12]]) drawIngredient(tr.id, cx + dx * u, cy + dy * u, 30 * u);   // a small pile
        ctx.globalAlpha = state === 'disabled' ? .55 : 1;
        ctx.fillStyle = '#ffe3f0'; ctx.shadowColor = '#000'; ctx.shadowBlur = 4; ctx.font = `700 ${Math.max(10, 11 * u)}px Georgia`; ctx.textAlign = 'center'; ctx.fillText(c.label, cx, r.y + r.h - 8 * u, r.w - 6);
        const nHave = bgPlaced.filter(x => x === tr.id).length;
        if (nHave > 0) { ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.arc(r.x + r.w - 16 * u, r.y + 16 * u, 13 * u, 0, 7); ctx.fill(); ctx.fillStyle = '#241018'; ctx.font = `700 ${15 * u}px Georgia`; ctx.fillText('×' + nHave, r.x + r.w - 16 * u, r.y + 21 * u); }   // how many portions are on the tortilla
        ctx.restore();
    }
    // Princess Scarlett's head, drawn by code, with an expression for each mood. (Art would replace this: one head per mood.)
    function drawScarlettHead(cx, cy, size, mood, t) {
        const real = ART['head_' + mood] || (bgVeganHead && ART.head_vegan) || ART.head_neutral;   // with a Vegan Scarlett inside, her lettuce-collar head is used
        if (real) {   // her real picture; moods without their own picture get code effects on top of the neutral one
            const k = size * 1.9 / real.width, w = real.width * k, h = real.height * k;
            ctx.save(); ctx.translate(cx, cy);
            if (mood === 'grumpy' && !ART.head_grumpy) { ctx.translate(Math.sin(t * 22) * 1, 0); }
            ctx.drawImage(real, -w / 2, -h * .62, w, h);
            if (!ART['head_' + mood]) {
                const eyeY = -h * .62 + h * .46;
                if (mood === 'grumpy') {   // angry brows over her glasses, a little storm cloud
                    ctx.strokeStyle = '#2a1208'; ctx.lineWidth = Math.max(3, 9 * k * 2); ctx.lineCap = 'round';
                    ctx.beginPath(); ctx.moveTo(-w * .22, eyeY - h * .16); ctx.lineTo(-w * .03, eyeY - h * .08); ctx.moveTo(w * .24, eyeY - h * .2); ctx.lineTo(w * .05, eyeY - h * .08); ctx.stroke();
                    ctx.fillStyle = 'rgba(70,60,90,.85)'; for (const [dx, dy, r] of [[-12, -h * .62 - 6, 11], [0, -h * .62 - 12, 14], [14, -h * .62 - 6, 10]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); }
                } else if (mood === 'happy' || mood === 'delighted') {   // extra blush and floating hearts
                    ctx.fillStyle = 'rgba(255,90,140,.28)'; ctx.beginPath(); ctx.ellipse(-w * .17, eyeY + h * .12, w * .09, h * .06, 0, 0, 7); ctx.ellipse(w * .2, eyeY + h * .08, w * .09, h * .06, 0, 0, 7); ctx.fill();
                    const n = mood === 'delighted' ? 5 : 2;
                    for (let i = 0; i < n; i++) {
                        const ph = (t * .8 + i / n) % 1, hx = Math.sin(i * 2.7) * w * .5, hy = -h * .5 - ph * h * .5;
                        ctx.globalAlpha = 1 - ph; ctx.fillStyle = '#ef6fa8'; ctx.beginPath();
                        const hs = 7 + i % 2 * 3; ctx.moveTo(hx, hy + hs * .8); ctx.bezierCurveTo(hx - hs * 1.6, hy - hs * .2, hx - hs * .6, hy - hs * 1.2, hx, hy - hs * .4); ctx.bezierCurveTo(hx + hs * .6, hy - hs * 1.2, hx + hs * 1.6, hy - hs * .2, hx, hy + hs * .8); ctx.fill();
                    }
                    ctx.globalAlpha = 1;
                }
            }
            ctx.restore(); return;
        }
        ctx.save(); ctx.translate(cx, cy); const u = size / 50; ctx.scale(u, u);
        ctx.fillStyle = '#1b1020'; ctx.beginPath(); ctx.arc(0, -4, 25, 3.14, 0); ctx.lineTo(25, 20); ctx.lineTo(-25, 20); ctx.closePath(); ctx.fill();   // black bob
        ctx.fillStyle = '#f2d3c4'; ctx.beginPath(); ctx.ellipse(0, 3, 18, 21, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#1b1020'; ctx.beginPath(); ctx.moveTo(-19, -10); ctx.quadraticCurveTo(0, -30, 19, -10); ctx.quadraticCurveTo(0, -14, -19, -10); ctx.fill();   // fringe
        ctx.strokeStyle = '#1b1020'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.fillStyle = '#1b1020';
        const ey = 0, blink = (t % 3.2) > 3.05;
        // brows
        ctx.beginPath();
        if (mood === 'grumpy') { ctx.moveTo(-13, ey - 9); ctx.lineTo(-4, ey - 5); ctx.moveTo(13, ey - 9); ctx.lineTo(4, ey - 5); }
        else if (mood === 'neutral') { ctx.moveTo(-13, ey - 7); ctx.lineTo(-4, ey - 7); ctx.moveTo(13, ey - 7); ctx.lineTo(4, ey - 7); }
        else { ctx.moveTo(-13, ey - 7); ctx.quadraticCurveTo(-8, ey - 11, -4, ey - 8); ctx.moveTo(13, ey - 7); ctx.quadraticCurveTo(8, ey - 11, 4, ey - 8); }
        ctx.stroke();
        // eyes
        if (blink || mood === 'delighted') {   // delighted = happy closed arcs
            ctx.beginPath(); ctx.arc(-8, ey + 1, 3.2, mood === 'delighted' ? 3.4 : 0, mood === 'delighted' ? 6.0 : 3.14); ctx.stroke();
            ctx.beginPath(); ctx.arc(8, ey + 1, 3.2, mood === 'delighted' ? 3.4 : 0, mood === 'delighted' ? 6.0 : 3.14); ctx.stroke();
        } else { ctx.beginPath(); ctx.ellipse(-8, ey + 1, 2.4, mood === 'grumpy' ? 2 : 3.2, 0, 0, 7); ctx.ellipse(8, ey + 1, 2.4, mood === 'grumpy' ? 2 : 3.2, 0, 0, 7); ctx.fill(); }
        // cheeks when happy
        if (mood === 'happy' || mood === 'delighted') { ctx.fillStyle = 'rgba(239,111,168,.45)'; ctx.beginPath(); ctx.ellipse(-12, ey + 8, 4, 2.4, 0, 0, 7); ctx.ellipse(12, ey + 8, 4, 2.4, 0, 0, 7); ctx.fill(); }
        // mouth: red lips
        ctx.strokeStyle = '#b3122e'; ctx.fillStyle = '#b3122e'; ctx.lineWidth = 2.4;
        if (mood === 'grumpy') { ctx.beginPath(); ctx.arc(0, 19, 6, 3.5, 5.9); ctx.stroke(); }
        else if (mood === 'neutral') { ctx.beginPath(); ctx.moveTo(-5, 14); ctx.lineTo(5, 14); ctx.stroke(); }
        else if (mood === 'happy') { ctx.beginPath(); ctx.arc(0, 10, 7, .25, 2.9); ctx.stroke(); }
        else { ctx.beginPath(); ctx.arc(0, 10, 8, .05, 3.09); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-5, 11, 10, 2.2); }
        ctx.restore();
    }
    // The rolled-up burrito (shown during 'roll' and 'resolve'): a wrapped tube with Scarlett's head poking out of the right end.
    function drawBurrito(p, mood) {
        const t = performance.now() / 1000;
        if (ART.burrito_rolled) {   // Scarlett's own finished, rolled burrito (burrito-rolled.webp) replaces the code-drawn tube and the head
            const im = (bgPlaced.includes('sourcream') && ART.burrito_rolled_sc) || ART.burrito_rolled, w = 300 * (.75 + .25 * Math.min(1, p / .6)), k = w / im.width;
            ctx.save(); ctx.globalAlpha *= Math.min(1, p / .45); ctx.drawImage(im, -w / 2, -im.height * k / 2, w, im.height * k); ctx.restore();
            return;
        }
        const sq = Math.min(1, p / .5);                       // 0-0.5: the tortilla folds in on itself and gets thinner
        const tube = Math.max(0, Math.min(1, (p - .35) / .4)); // 0.35-0.75: it turns into a tube
        const h = 92 * (1 - sq * .45), w = 160 - tube * 20;
        ctx.save();
        ctx.fillStyle = '#e8c383'; ctx.strokeStyle = '#c79b52'; ctx.lineWidth = 3;
        roundRect(-w / 2, -h / 2, w, h, h / 2 * (.5 + tube * .5)); ctx.fill(); ctx.stroke();
        if (tube > 0) {   // wrap lines
            ctx.strokeStyle = `rgba(160,110,50,${.5 * tube})`; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-w / 2 + 14, -h / 2 + 4); ctx.quadraticCurveTo(0, 0, -w / 2 + 14, h / 2 - 4); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(w / 2 - 24, -h / 2 + 3); ctx.quadraticCurveTo(w / 2 - 38, 0, w / 2 - 24, h / 2 - 3); ctx.stroke();
        }
        const pop = Math.max(0, Math.min(1, (p - .6) / .35)), e = 1 - Math.pow(1 - pop, 3);   // 0.6-0.95: her head pops out
        if (pop > 0) {
            const bob = mood === 'delighted' ? Math.sin(t * 8) * 2 : mood === 'grumpy' ? Math.sin(t * 20) * .8 : 0;
            ctx.save(); ctx.beginPath(); ctx.rect(w / 2 - 30, -150, 260, 260); ctx.clip();   // she comes out of the open end
            drawScarlettHead(w / 2 - 6 + e * 52, bob + 4, 74 * (.6 + .4 * e), mood, t);
            ctx.restore();
            ctx.fillStyle = '#e8c383'; ctx.strokeStyle = '#c79b52'; ctx.lineWidth = 3;   // the wrap's open lip in front of her chin
            ctx.beginPath(); ctx.ellipse(w / 2 - 6, 0, 9, h / 2 - 2, 0, 0, 7); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }
    // Scarlett lies full-length on the tortilla (she is the base of the burrito). Returns true if it drew her.
    function bodyLying(id, x, y, k = 1) { if ((id !== 'scarlett' && id !== 'vegan') || !ART.scarlett_full) return false; drawBody(x, y, 128 * k, id === 'vegan', Math.PI / 2); return true; }
    function drawTortilla(cx, cy) {
        ctx.save();
        ctx.translate(cx, cy);
        let scale = 1, rot = 0, alpha = 1;
        if (bgPhase === 'resolve') {   // the finished burrito sits for a moment, then slides off (served) or shakes (missed)
            const p = Math.max(0, (bgPhaseT - .8) / .7);
            if (bgResolveOk) { ctx.translate(p * 420, 0); alpha = 1 - p; }
            else rot = Math.sin(bgPhaseT * 40) * Math.max(0, 1 - bgPhaseT / .8) * .08;
        }
        ctx.globalAlpha = alpha;
        ctx.rotate(rot);
        ctx.scale(scale * LAYOUT.tortilla.scale * LAYOUT_RT.scale, scale * LAYOUT.tortilla.scale * LAYOUT_RT.scale);   // V11.65: the tortilla is big, it is the star of the counter
        if (bgPhase === 'roll' || bgPhase === 'resolve') {
            const p = bgPhase === 'roll' ? Math.min(1, bgPhaseT / ROLL_T) : 1;
            if (bgPhase === 'roll') {   // ingredients are still visible while it folds, fading as it closes
                if (ART.tortilla) ctx.drawImage(ART.tortilla, -76, -76 * ART.tortilla.height / ART.tortilla.width, 152, 152 * ART.tortilla.height / ART.tortilla.width); else { ctx.fillStyle = '#e8c383'; ctx.beginPath(); ctx.ellipse(0, 0, 80, 46, 0, 0, 7); ctx.fill(); }
                ctx.save(); ctx.globalAlpha = 1 - Math.min(1, p / .4);
                bgPlaced.forEach((id, i) => { const n = bgPlaced.length, x = n === 1 ? 0 : -50 + i * (100 / (n - 1)); if (bodyLying(id, 0, 0)) return; drawIngredient(id, x, Math.sin(i * 2.1) * 7, ART[id] ? 54 : 34); });
                ctx.restore();
                if (p > .15) { ctx.save(); ctx.globalAlpha = Math.min(1, (p - .15) / .3); drawBurrito(p, bgMood); ctx.restore(); }
            } else drawBurrito(1, bgMood);
            ctx.restore();
            return;
        }
        if (ART.tortilla) ctx.drawImage(ART.tortilla, -76, -76 * ART.tortilla.height / ART.tortilla.width, 152, 152 * ART.tortilla.height / ART.tortilla.width);
        else {
            ctx.fillStyle = '#e8c383';
            ctx.beginPath(); ctx.ellipse(0, 0, 80, 46, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#c79b52'; ctx.lineWidth = 3; ctx.stroke();
            ctx.strokeStyle = 'rgba(160,110,50,.25)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 66, 36, 0, 0, 7); ctx.stroke();
        }
        // ingredients land in layers: each drops from above with a small squash, in the order they were placed
        const now = performance.now();
        bgPlaced.forEach((id, i) => {
            const n = bgPlaced.length, x = n === 1 ? 0 : -50 + i * (100 / (n - 1)), y = Math.sin(i * 2.1) * 7;
            const age = Math.min(1, (now - (bgPlacedT[i] || 0)) / 260), e = 1 - Math.pow(1 - age, 3);
            ctx.save(); ctx.globalAlpha *= Math.min(1, age * 3);
            if (!bodyLying(id, 0, -(1 - e) * 60, 1 + (1 - e) * .4)) drawIngredient(id, x, y - (1 - e) * 60, (ART[id] ? 54 : 34) * (1 + (1 - e) * .4));
            ctx.restore();
        });
        ctx.restore();
    }
    // Screen 2's background: the top-down prep table (code stand-in). Real art: table-bg.webp (+ table-bg-vegan.webp once the 6th tray is unlocked).
    function drawTable(vw, vh, sc, lockedSlot) {
        const art = (veganUnlocked() && ART.table) || ART.tableVegan || ART.table;
        ctx.fillStyle = '#12060d'; ctx.fillRect(0, 0, vw, vh);
        if (art) {
            ctx.drawImage(art, sc.x, sc.y, sc.w, sc.h);
            if (lockedSlot && !(veganUnlocked() && ART.table)) {   // no separate 5-tray picture: cover the 6th tray until Vegan Scarlett unlocks
                const r = lockedSlot, pad = 6;
                ctx.fillStyle = 'rgba(24,6,18,.93)'; roundRect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, 14); ctx.fill();
                ctx.fillStyle = 'rgba(255,140,190,.25)'; ctx.font = '700 12px Georgia'; ctx.textAlign = 'center'; ctx.fillText('? ? ?', r.x + r.w / 2, r.y + r.h / 2 + 4);
            }
            return;
        }
        const g = ctx.createLinearGradient(0, 0, 0, vh); g.addColorStop(0, '#2a1d2e'); g.addColorStop(1, '#1b1320');
        ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
        ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 2;   // table planks
        for (let y = 140; y < vh; y += 56) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(vw, y); ctx.stroke(); }
        ctx.fillStyle = '#241a28'; ctx.fillRect(0, sc.y + sc.h * .7, vw, sc.h * .3);   // the tray shelf
        LAYOUT.trays.slots.forEach((f, i) => {
            if (i === 5 && !veganUnlocked()) return;
            const r = fracRect(sc, f); ctx.fillStyle = '#2b2430'; roundRect(r.x, r.y, r.w, r.h, 12); ctx.fill();
            ctx.fillStyle = '#17121b'; roundRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12, 8); ctx.fill();
        });
    }
    // Screen 1: the intro still. Real art: intro-still.webp. Stand-in: the stall, a stressed Olly and a long queue of the club's regulars.
    function drawIntro(vw, vh, startRect) {
        let artRect = null;
        if (ART.intro) {   // her real still, shown whole (never cropped): scaled to fit, with dark bars if the window is a different shape
            ctx.fillStyle = '#0a0710'; ctx.fillRect(0, 0, vw, vh);
            const k = Math.min(vw / ART.intro.width, vh / ART.intro.height), w = ART.intro.width * k, h = ART.intro.height * k;
            artRect = { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
            ctx.drawImage(ART.intro, artRect.x, artRect.y, w, h);
            LAYOUT_RT.start = { x: artRect.x + artRect.w * .5 - startRect.w / 2, y: artRect.y + artRect.h * LAYOUT.start.artFy - startRect.h / 2, w: startRect.w, h: startRect.h };
        } else {
            LAYOUT_RT.start = null;
            drawStall(vw, vh);
            const t = performance.now() / 1000;
            for (let i = 0; i < 9; i++) {   // the queue, going back into the club
                const x = vw * .78 - i * 74, k = 1 - i * .06, soul = i % 3 === 1;
                ctx.save(); ctx.translate(x, vh * .47 - i * 6); ctx.scale(k * .8, k * .8); ctx.globalAlpha = Math.max(.35, 1 - i * .08);
                drawCustomer(0, 0, i, soul ? 'soul' : 'goth'); ctx.restore();
            }
            // Olly behind the counter: green hair, sweating, very much not coping
            ctx.save(); ctx.translate(vw * .24, vh * .50 + Math.sin(t * 9) * 1.5);
            ctx.fillStyle = '#2e2a3a'; ctx.beginPath(); ctx.moveTo(-42, 90); ctx.quadraticCurveTo(-42, 26, 0, 22); ctx.quadraticCurveTo(42, 26, 42, 90); ctx.fill();
            ctx.fillStyle = '#3f9d4e'; ctx.beginPath(); ctx.ellipse(0, -10, 30, 34, 0, 0, 7); ctx.fill();
            ctx.fillStyle = '#f0d3c0'; ctx.beginPath(); ctx.ellipse(0, -4, 22, 26, 0, 0, 7); ctx.fill();
            ctx.fillStyle = '#3f9d4e'; ctx.beginPath(); ctx.ellipse(0, -24, 24, 11, 0, 3.14, 0); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-8, -6, 5, 6, 0, 0, 7); ctx.ellipse(8, -6, 5, 6, 0, 0, 7); ctx.fill();
            ctx.fillStyle = '#120a16'; ctx.beginPath(); ctx.arc(-8, -5, 1.8, 0, 7); ctx.arc(8, -5, 1.8, 0, 7); ctx.fill();
            ctx.strokeStyle = '#120a16'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -15); ctx.lineTo(-4, -12); ctx.moveTo(14, -15); ctx.lineTo(4, -12); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 18, 7, 3.5, 5.9); ctx.stroke();
            ctx.fillStyle = '#8fd0ff'; for (const [dx, ph] of [[-30, 0], [32, .5]]) { const y = -22 + ((t * 40 + ph * 30) % 30); ctx.beginPath(); ctx.ellipse(dx, y, 3, 5, 0, 0, 7); ctx.fill(); }   // sweat
            ctx.restore();
            ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, vw, 0);
        }
        if (!artRect) {   // the stand-in has no title of its own (her still has the neon sign), so write one
            ctx.textAlign = 'center'; ctx.fillStyle = '#f3dce8'; ctx.font = '700 30px Georgia'; ctx.shadowColor = '#000'; ctx.shadowBlur = 8;
            ctx.fillText('PRINCESS BURRITO', vw / 2, vh * .2);
            ctx.font = 'italic 15px Georgia'; ctx.fillStyle = '#e3b9cf';
            ctx.fillText('The queue has reached the dance floor. Olly has one pair of hands and a deep sense of regret.', vw / 2, vh * .2 + 30);
            ctx.shadowBlur = 0;
        }
        if (easy) {   // the 'you seem to be having trouble' offer (after 3 failed shifts in a row)
            const u = Math.max(.7, vw / 1280), pw = Math.min(vw * .7, 760), ph = 118 * u, pxx = vw / 2 - pw / 2, pyy = vh * .6 - ph / 2;
            ctx.fillStyle = 'rgba(20,6,24,.9)'; roundRect(pxx, pyy, pw, ph, 16); ctx.fill(); ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); roundRect(pxx, pyy, pw, ph, 16); ctx.stroke(); ctx.setLineDash([]);
            ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9b8'; ctx.font = `700 ${24 * u}px Georgia`; ctx.fillText('You seem to be having a bit of trouble.', vw / 2, pyy + 42 * u);
            ctx.fillStyle = '#f3dce8'; ctx.font = `italic 600 ${16 * u}px Georgia`; wrapText(`Here is an easier round: ${EASY_COUNT} customers, plenty of patience, and the orders stay on their tickets. Get ${EASY_PASS} right and it counts.`, vw / 2, pyy + 72 * u, pw - 40, 21 * u);
        }
        const sr = LAYOUT_RT.start || startRect;   // START: a small translucent plate on the counter's front panel, so it never hides Olly or the sign
        ctx.fillStyle = artRect ? 'rgba(20,6,24,.62)' : '#ef6fa8'; roundRect(sr.x, sr.y, sr.w, sr.h, 12); ctx.fill();
        if (artRect) { ctx.strokeStyle = '#ff8fc0'; ctx.lineWidth = 2; roundRect(sr.x, sr.y, sr.w, sr.h, 12); ctx.stroke(); }
        ctx.textAlign = 'center'; ctx.fillStyle = artRect ? '#ffe3f0' : '#241018'; ctx.font = '700 20px Georgia'; ctx.fillText('START ♥', sr.x + sr.w / 2, sr.y + 33);
    }
    // The customer's portrait in the pop-up: art if it exists (goth-1..5 / soul-1..4, by the order the customers come in), else the code-drawn one.
    function portraitKey(c) { return 'portrait_' + c.portrait.replace(/-/g, '_'); }
    function drawPortrait(rect, idx, c) {
        ctx.save(); ctx.fillStyle = '#120b16'; roundRect(rect.x, rect.y, rect.w, rect.h, 12); ctx.fill(); ctx.clip();
        const im = ART[portraitKey(c)];
        if (im) { const k = Math.max(rect.w / im.width, rect.h / im.height); ctx.drawImage(im, rect.x + (rect.w - im.width * k) / 2, rect.y + (rect.h - im.height * k) / 2, im.width * k, im.height * k); }
        else { ctx.translate(rect.x + rect.w / 2, rect.y + rect.h * .5); const k = rect.w / 120; ctx.scale(k, k); drawCustomer(0, 0, idx, c.kind); }
        ctx.restore();
        ctx.strokeStyle = '#6f4a61'; ctx.lineWidth = 2; roundRect(rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();
    }

    // ================= V11.84: the new drawing (queue tickets, arrival card, patience bars, hints) =================
    // Patience colour: green while they are happy, orange as they get cross, red when they are about to leave.
    function patienceColor(f) {
        const lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
        const G = [94, 209, 106], O = [255, 165, 52], R = [232, 57, 74];
        const c = f > .5 ? lerp(O, G, (f - .5) / .5) : lerp(R, O, Math.max(0, f) / .5);
        return `rgb(${c[0]},${c[1]},${c[2]})`;
    }
    function drawPatienceBar(x, y, w, h, f) {
        f = Math.max(0, Math.min(1, f));
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,.55)'; roundRect(x, y, w, h, h / 2); ctx.fill();
        if (f > 0) {
            ctx.fillStyle = patienceColor(f);
            if (f < .22) ctx.globalAlpha = .65 + .35 * Math.sin(performance.now() / 90);   // nearly out of time: the bar flashes
            roundRect(x, y, Math.max(h, w * f), h, h / 2); ctx.fill();
        }
        ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; roundRect(x, y, w, h, h / 2); ctx.stroke();
        ctx.restore();
    }
    // Shrink the font until the text fits the width. Returns the size used.
    function fitFont(text, maxW, px, weight = '700', style = '') {
        let s = px;
        while (s > 9) { ctx.font = `${style} ${weight} ${s}px Georgia`.trim(); if (ctx.measureText(text).width <= maxW) break; s -= 1; }
        return s;
    }
    // One waiting customer's ticket along the top: portrait, name, the order (hidden "? ? ?" unless it is the easy round) and the patience bar.
    function drawTicket(r, q, selected, state) {
        const u = LAYOUT_RT.scale, f = q.left / q.max;
        ctx.save();
        ctx.fillStyle = 'rgba(20,12,24,.94)'; roundRect(r.x, r.y, r.w, r.h, 12 * u); ctx.fill();
        if (selected) { ctx.shadowColor = '#ffe9b8'; ctx.shadowBlur = 14; }
        ctx.strokeStyle = state === 'ok' ? '#7be08f' : state === 'bad' ? '#ff6b82' : selected ? '#ffe9b8' : '#6f4a61';
        ctx.lineWidth = selected || state ? 4 : 2; roundRect(r.x, r.y, r.w, r.h, 12 * u); ctx.stroke(); ctx.shadowBlur = 0;
        const barH = 13 * u, pr = r.h - barH - 26 * u, pRect = { x: r.x + 10 * u, y: r.y + 10 * u, w: pr, h: pr };
        drawPortrait(pRect, q.i, q.c);
        const tx = pRect.x + pr + 12 * u, tw = r.x + r.w - tx - 10 * u;
        ctx.textAlign = 'left'; ctx.fillStyle = '#f9e3ee';
        const nm = q.c.customer.split(' (')[0]; ctx.font = `700 ${fitFont(nm, tw, 18 * u)}px Georgia`; ctx.fillText(nm, tx, r.y + 30 * u);
        if (easy) {   // easy round: the order stays on the ticket
            ctx.fillStyle = '#ffe9b8'; ctx.font = `700 ${14 * u}px Georgia`;
            wrapText(orderLine(spoken(q.c)).replace('!', '') + '  [' + q.c.diet + ']', tx, r.y + 54 * u, tw, 15 * u);
        } else { ctx.fillStyle = '#8a6b78'; ctx.font = `700 ${16 * u}px Georgia`; ctx.fillText('? ? ?', tx, r.y + 56 * u); ctx.font = `italic ${12 * u}px Georgia`; ctx.fillText('(remember it!)', tx, r.y + 74 * u); }
        drawPatienceBar(r.x + 10 * u, r.y + r.h - barH - 9 * u, r.w - 20 * u, barH, f);
        if (selected && !state) { ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 - 9 * u, r.y - 11 * u); ctx.lineTo(r.x + r.w / 2 + 9 * u, r.y - 11 * u); ctx.lineTo(r.x + r.w / 2, r.y - 2 * u); ctx.fill(); }
        ctx.restore();
    }
    // The big arrival card in the middle of the screen. s = size while it flies up to the queue; panelA = how visible the diet/order panels are.
    function drawAnnounceCard(sc, ann) {
        const u = LAYOUT_RT.scale, c = ann.c;
        const cw = sc.w * .8, ch = sc.h * .76;
        let cx = sc.x + sc.w / 2, cy = sc.y + sc.h * .5, s = 1, panelA = Math.min(1, Math.max(0, (ann.t - ANN_INTRO) / .45)), cardA = Math.min(1, ann.t / .25);
        if (ann.fly) {
            const k = Math.min(1, ann.fly / ANN_FLY), e = k * k * (3 - 2 * k), tr = ticketRect(sc, queue.length, queue.length + 1);
            cx += (tr.x + tr.w / 2 - cx) * e; cy += (tr.y + tr.h / 2 - cy) * e; s = 1 + (tr.w / cw - 1) * e; panelA *= Math.max(0, 1 - e * 2.6);
        }
        ctx.save();
        ctx.fillStyle = `rgba(0,0,0,${.6 * (ann.fly ? Math.max(0, 1 - ann.fly / ANN_FLY) : cardA)})`; ctx.fillRect(0, 0, ui.canvas.width, ui.canvas.height);   // dim the table behind the card
        ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cw / 2, -ch / 2); ctx.globalAlpha = cardA;
        ctx.fillStyle = 'rgba(22,10,28,.97)'; roundRect(0, 0, cw, ch, 22 * u); ctx.fill();
        ctx.strokeStyle = '#e787ad'; ctx.lineWidth = 4; roundRect(0, 0, cw, ch, 22 * u); ctx.stroke();
        // top line + portrait (slides in) + name + what they say
        ctx.textAlign = 'left'; ctx.fillStyle = '#c9a3b8'; ctx.font = `600 ${15 * u}px Georgia`;
        ctx.fillText(`ROUND ${curRound}  ·  CUSTOMER ${ann.i + 1} OF ${list.length}  ·  SERVED ${bgScore}`, 28 * u, 32 * u);
        const ps = ch * .4, slide = 1 - Math.pow(1 - Math.min(1, ann.t / .5), 3), px0 = 28 * u - (1 - slide) * 160 * u;
        drawPortrait({ x: px0, y: 48 * u, w: ps, h: ps }, ann.i, c);
        const bx = 28 * u + ps + 28 * u, bw = cw - bx - 28 * u;
        ctx.fillStyle = '#f9e3ee'; ctx.font = `700 ${fitFont(c.customer, bw, 34 * u)}px Georgia`; ctx.fillText(c.customer, bx, 84 * u);
        const sayA = Math.min(1, Math.max(0, (ann.t - .45) / .3));
        ctx.save(); ctx.globalAlpha *= sayA;
        const byy = 106 * u, bh = ps - 66 * u;
        ctx.fillStyle = 'rgba(255,233,184,.12)'; roundRect(bx, byy, bw, bh, 16 * u); ctx.fill();
        ctx.strokeStyle = 'rgba(255,233,184,.5)'; ctx.lineWidth = 2; roundRect(bx, byy, bw, bh, 16 * u); ctx.stroke();
        ctx.fillStyle = '#ffe9b8'; ctx.font = `italic 600 ${30 * u}px Georgia`; ctx.textAlign = 'center';
        wrapText(`"${c.arrive}"`, bx + bw / 2, byy + bh / 2 - 6 * u, bw - 36 * u, 36 * u);
        ctx.restore();
        // the two panels: dietary requirement (amber) and the actual order (pink), big enough to read and remember
        ctx.save(); ctx.globalAlpha *= panelA;
        const py = 48 * u + ps + 22 * u, ph = ch - py - 50 * u, gap = 20 * u, dw = (cw - 56 * u - gap) * .36, ow = (cw - 56 * u - gap) - dw;
        ctx.fillStyle = 'rgba(255,170,60,.12)'; roundRect(28 * u, py, dw, ph, 16 * u); ctx.fill();
        ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.setLineDash([10 * u, 6 * u]); roundRect(28 * u, py, dw, ph, 16 * u); ctx.stroke(); ctx.setLineDash([]);
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffb347'; ctx.font = `700 ${16 * u}px Georgia`; ctx.fillText('⚠ DIETARY REQUIREMENT', 28 * u + dw / 2, py + 28 * u);
        ctx.fillStyle = '#fff1d6'; ctx.font = `700 ${34 * u}px Georgia`; wrapText(c.diet, 28 * u + dw / 2, py + ph / 2 + 8 * u, dw - 28 * u, 40 * u);
        const ox = 28 * u + dw + gap;
        ctx.fillStyle = 'rgba(255,111,168,.12)'; roundRect(ox, py, ow, ph, 16 * u); ctx.fill();
        ctx.strokeStyle = '#ff8fc0'; ctx.lineWidth = 3; roundRect(ox, py, ow, ph, 16 * u); ctx.stroke();
        ctx.fillStyle = '#ff8fc0'; ctx.font = `700 ${16 * u}px Georgia`; ctx.fillText('THE ORDER', ox + ow / 2, py + 28 * u);
        const line = orderLine(spoken(c)); ctx.fillStyle = '#ffffff'; ctx.font = `700 ${fitFont(line, ow - 30 * u, 38 * u)}px Georgia`; ctx.fillText(line, ox + ow / 2, py + (72 + 24 * (Math.max(1, window.ggTextScale?.() || 1) - 1)) * u);   // larger text: a little more room under the heading
        const cn = countOf(spoken(c)), ids = Object.keys(cn), n = ids.length, step = Math.min(120 * u, (ow - 30 * u) / n), ix0 = ox + ow / 2 - step * (n - 1) / 2;
        ids.forEach((id, k) => { drawIngredient(id, ix0 + k * step, py + ph - 56 * u, 56 * u); ctx.fillStyle = '#ffe3f0'; ctx.font = `700 ${12 * u}px Georgia`; ctx.textAlign = 'center'; ctx.fillText((cn[id] > 1 ? '×2 ' : '') + labelFor(id), ix0 + k * step, py + ph - 14 * u); });
        // reading-time bar + prompt
        const left = 1 - Math.min(1, Math.max(0, (ann.t - ANN_INTRO) / annRead()));
        drawTimerBar(28 * u, ch - 38 * u, cw - 56 * u, 6 * u, left, '#ffe9b8');
        ctx.fillStyle = '#c9a3b8'; ctx.font = `600 ${14 * u}px Georgia`; ctx.fillText(`Remember it, then it is hidden.  Ready? Click, ${keyLabel(getBindings().jump)} or controller ${padLabel(getPadBindings().jump)}.`, cw / 2, ch - 12 * u);
        ctx.restore();
        ctx.restore();
    }
    function drawRoundIntro(sc, vw, vh) {
        const u = LAYOUT_RT.scale, a = Math.min(1, bgPhaseT / .3, (1.9 - bgPhaseT) / .3), n = list.filter(c => c.round === curRound).length;
        ctx.save(); ctx.globalAlpha = Math.max(0, a);
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, vw, vh);
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffe3f0'; ctx.shadowColor = '#ff4f9a'; ctx.shadowBlur = 20; ctx.font = `700 ${72 * u}px Georgia`;
        ctx.fillText(easy ? 'EASY ROUND' : `ROUND ${curRound}`, vw / 2, vh * .45); ctx.shadowBlur = 0;
        ctx.font = `italic 600 ${26 * u}px Georgia`; ctx.fillStyle = '#e3b9cf';
        ctx.fillText(n === 1 ? 'One customer. Do try to look calm.' : `${n} customers, and they will not be queuing politely.`, vw / 2, vh * .45 + 48 * u);
        ctx.restore();
    }
    function drawButton(r, label, sub, enabled, color) {
        const u = LAYOUT_RT.scale;
        ctx.save(); ctx.globalAlpha = enabled ? 1 : .45;
        ctx.fillStyle = color; roundRect(r.x, r.y, r.w, r.h, 12 * u); ctx.fill();
        ctx.fillStyle = '#241018'; ctx.font = `700 ${19 * u}px Georgia`; ctx.textAlign = 'center'; ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 7 * u);
        if (sub) { ctx.fillStyle = '#ffe3f0'; ctx.font = `600 ${13 * u}px Georgia`; ctx.shadowColor = '#000'; ctx.shadowBlur = 4; ctx.fillText(sub, r.x + r.w / 2, r.y + r.h + 18 * u); }
        ctx.restore();
    }
    let kbActive = false;   // true once the keyboard / controller has been used: only then is the selection ring drawn
    function hintLines() {
        const b = getBindings(), pb = getPadBindings(), K = keyLabel, P = padLabel;
        return [`MOUSE: drag ingredients onto the tortilla, click a ticket to pick who it is for, then SERVE.`,
            `KEYBOARD: ◀ ▶ choose  ${K(b.jump)} drop  ·  ▲ ▼ choose customer  ·  ${K(b.heavy)} serve  ·  ${K(b.attack)} bin.      CONTROLLER: stick choose  ${P(pb.jump)} drop  ·  stick up/down customer  ·  ${P(pb.heavy)} serve  ·  ${P(pb.attack)} bin.`];
    }

    function draw() {
        const vw = ui.canvas.clientWidth || 1000;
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

        const { trays, exitRect, serveRect, binRect, startRect, tickets, sc, lockedSlot } = burritoLayout(vw, vh);
        const u = LAYOUT_RT.scale;
        const drawExit = () => {
            ctx.fillStyle = 'rgba(255,255,255,.1)'; roundRect(exitRect.x, exitRect.y, exitRect.w, exitRect.h, 8); ctx.fill();
            ctx.fillStyle = '#f3dce8'; ctx.font = '600 13px Georgia'; ctx.textAlign = 'center';
            ctx.fillText(hosted ? '‹ Leave the food stall' : '‹ Exit Preview', exitRect.x + exitRect.w / 2, exitRect.y + exitRect.h / 2 + 4);
        };

        if (bgPhase === 'intro') { drawIntro(vw, vh, startRect); drawExit(); ctx.restore(); return; }
        drawTable(vw, vh, sc, lockedSlot);

        if (bgPhase === 'gameEnd') {   // only reached outside the game (the Level 3 version goes straight to its own completion card)
            drawExit();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f3dce8'; ctx.font = '700 28px Georgia';
            ctx.fillText('Service Done!', vw / 2, vh * .4);
            ctx.font = '600 17px Georgia';
            ctx.fillText(`You served ${bgScore} / ${list.length} customers.`, vw / 2, vh * .4 + 36);
            ctx.font = '600 13px Georgia'; ctx.fillStyle = '#c9a3b8';
            ctx.fillText('Click anywhere to run another shift, or Exit Preview to leave.', vw / 2, vh * .4 + 64);
            ctx.restore();
            return;
        }

        // --- the waiting customers along the top (their tickets glide to their places)
        queue.forEach((q, i) => {
            const r = tickets[Math.min(i, 2)];
            if (q.px === null || q.px === undefined) q.px = r.x; else q.px += (r.x - q.px) * .22;
            const state = serving === q && bgPhase === 'resolve' ? (bgResolveOk ? 'ok' : 'bad') : null;
            drawTicket({ ...r, x: q.px }, q, i === sel && (bgPhase === 'play' || serving === q), state);
        });
        if (!queue.length && (bgPhase === 'play')) { ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,227,240,.55)'; ctx.font = `italic 600 ${18 * u}px Georgia`; ctx.fillText('Nobody is waiting. Enjoy it while it lasts.', tickets[0].x + tickets[0].w / 2, tickets[0].y + tickets[0].h / 2); }

        // --- the tortilla in the middle of the table
        tortPos = { x: sc.x + sc.w * LAYOUT.tortilla.fx, y: sc.y + sc.h * LAYOUT.tortilla.fy, rx: sc.w * LAYOUT.tortilla.dropFw / 2, ry: sc.h * LAYOUT.tortilla.dropFh / 2 };
        if ((drag && drag.moved && bgPhase === 'play') || hintShake > 0) {   // glow the drop area while an ingredient is being dragged (or as a hint after a plain click)
            const hot = drag && overTortilla(drag), pulse = hintShake > 0 ? .12 + .1 * Math.sin(performance.now() / 70) : 0;
            ctx.fillStyle = hot ? 'rgba(255,233,184,.26)' : `rgba(255,255,255,${.07 + pulse})`;
            ctx.beginPath(); ctx.ellipse(tortPos.x, tortPos.y, tortPos.rx, tortPos.ry, 0, 0, 7); ctx.fill();
            ctx.setLineDash([8, 6]); ctx.strokeStyle = hot ? '#ffe9b8' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
        }
        drawTortilla(tortPos.x, tortPos.y);

        trays.forEach(tr => drawTray(tr, bgPlaced.filter(x => x === tr.id).length >= (tr.id === 'scarlett' || tr.id === 'vegan' ? 1 : 2) ? 'placed' : (bgPlaced.length === 0 && tr.id !== 'scarlett' && tr.id !== 'vegan' ? 'disabled' : 'normal')));

        if (bgPhase === 'resolve') {
            ctx.fillStyle = bgResolveOk ? 'rgba(130,220,150,.94)' : 'rgba(230,100,120,.94)';
            const bw = 300 * u, by = sc.y + sc.h * .3;
            roundRect(vw / 2 - bw / 2, by, bw, 50 * u, 12 * u); ctx.fill();
            ctx.fillStyle = '#1c1118'; ctx.font = `700 ${19 * u}px Georgia`; ctx.textAlign = 'center';
            ctx.fillText(bgResolveOk ? 'SERVED!' : 'MISSED!', vw / 2, by + 32 * u);
        }
        if (bgPhase === 'play' || bgPhase === 'roll' || bgPhase === 'resolve') {
            const target = queue[Math.min(sel, queue.length - 1)];
            const can = bgPhase === 'play' && bgPlaced.length > 0 && !!target;
            drawButton(serveRect, 'SERVE ♥', target ? '→ ' + shortName(target.c) : '', can, '#ef6fa8');
            drawButton(binRect, 'BIN IT', '', bgPhase === 'play' && bgPlaced.length > 0, '#b9a2c9');
        }
        // toasts: short messages under the tickets
        toasts.forEach((t, i) => { ctx.save(); ctx.globalAlpha = Math.min(1, (2.6 - t.t) * 2); ctx.textAlign = 'center'; ctx.font = `700 ${17 * u}px Georgia`; ctx.shadowColor = '#000'; ctx.shadowBlur = 6;
            ctx.fillStyle = t.bad ? '#ffb3c0' : '#ffe9b8'; ctx.fillText(t.text, vw / 2, sc.y + sc.h * .285 + i * 24 * u); ctx.restore(); });
        // round and score in the corner, controls hint along the bottom
        ctx.textAlign = 'left'; ctx.fillStyle = '#f3dce8'; ctx.font = `700 ${14 * u}px Georgia`; ctx.shadowColor = '#000'; ctx.shadowBlur = 5;
        ctx.fillText(`ROUND ${curRound}  ·  SERVED ${bgScore} / ${list.length}`, 20, 66);
        ctx.font = `600 ${11 * u}px Georgia`; ctx.fillStyle = 'rgba(255,227,240,.85)'; ctx.textAlign = 'center';
        hintLines().forEach((l, i) => ctx.fillText(l, vw / 2, sc.y + sc.h - 24 * u + i * 14 * u)); ctx.shadowBlur = 0;
        drawExit();
        // keyboard / controller selection ring + the dragged ingredient
        if (!drag && bgPhase === 'play' && kbActive) {
            const all = [...trays.map(t => t.rect), serveRect, binRect];
            const r = all[Math.min(selIdx, all.length - 1)]; ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); roundRect(r.x - 5, r.y - 5, r.w + 10, r.h + 10, 12); ctx.stroke(); ctx.setLineDash([]);
        }
        if (drag && drag.moved) { ctx.save(); ctx.globalAlpha = .95; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 14; drawIngredient(drag.id, drag.x, drag.y, 74 * u); ctx.restore(); }

        if (bgPhase === 'roundIntro') drawRoundIntro(sc, vw, vh);
        if (bgPhase === 'announce' && ann) drawAnnounceCard(sc, ann);
        ctx.restore();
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
    function overTortilla(d) { return Math.abs(d.x - tortPos.x) < tortPos.rx && Math.abs(d.y - tortPos.y) < tortPos.ry; }
    function layoutNow() {
        const vw = ui.canvas.clientWidth || 1000;
        const wrap = ui.canvas.parentElement;
        const vh = (wrap && wrap.clientHeight) || ui.canvas.clientHeight || 600;
        return burritoLayout(vw, vh);
    }
    // DRAG AND DROP: press on a tray item and drag it onto the tortilla. A plain click without a drag only shows a hint.
    function handleClick(e) {
        const p = canvasPointLogical(e);
        const { trays, exitRect, serveRect, binRect, startRect, tickets } = layoutNow();
        kbActive = false;
        if (pointInRect(p, exitRect)) { if (hostB) finishBurrito(false); else ui.onExit?.(); return; }
        if (bgPhase === 'intro') { if (pointInRect(p, LAYOUT_RT.start || startRect)) startShift(); return; }
        if (bgPhase === 'gameEnd') { if (hostB) finishBurrito(true); else restartGame(); return; }
        if (bgPhase === 'announce') { if (ann && !ann.fly && ann.t >= ANN_INTRO + .6) endAnnounce(); return; }
        if (bgPhase !== 'play') return;
        for (let i = 0; i < queue.length && i < 3; i++) if (pointInRect(p, tickets[i])) { sel = i; playSfx('click'); return; }
        if (pointInRect(p, serveRect)) { serveBurrito(); return; }
        if (pointInRect(p, binRect)) { binBurrito(); return; }
        const hit = trays.find(c => pointInRect(p, c.rect));
        if (!hit) return;
        drag = { id: hit.id, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false };
        try { ui.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }
    function handleMove(e) {
        if (!drag) return;
        const p = canvasPointLogical(e);
        drag.x = p.x; drag.y = p.y;
        if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 8) drag.moved = true;
    }
    function handleUp(e) {
        if (!drag) return;
        const d = drag; drag = null;
        try { ui.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
        if (d.moved) { if (overTortilla(d)) placeBurritoItem(d.id); }   // dropped on the tortilla = placed; dropped anywhere else = cancelled
        else { hintShake = 1.2; toast('Drag it onto the tortilla!'); }
    }
    // Keyboard AND controller (the controller sends the same keys, see gamepad.js). Uses whatever keys the player has bound in Settings.
    function handleKey(e) {
        if (!hostB && !raf) return;
        const k = String(e.key).toLowerCase(), b = getBindings();
        const confirm = k === 'enter' || k === ' ' || k === b.jump;
        const left = k === 'arrowleft' || k === b.left, right = k === 'arrowright' || k === b.right, up = k === 'arrowup' || k === b.up, down = k === 'arrowdown' || k === b.down;
        if (bgPhase === 'intro') { if (confirm) { startShift(); e.preventDefault(); e.stopPropagation(); } return; }
        if (bgPhase === 'gameEnd') { if (confirm) { if (hostB) finishBurrito(true); else restartGame(); e.preventDefault(); } return; }
        if (bgPhase === 'announce') { if (confirm && ann && !ann.fly && ann.t >= ANN_INTRO + .6) endAnnounce(); e.preventDefault(); e.stopPropagation(); return; }
        if (bgPhase !== 'play') return;
        const ids = [...layoutNow().trays.map(t => t.id), 'serve', 'bin'];
        kbActive = true;
        if (left) selIdx = (selIdx + ids.length - 1) % ids.length;
        else if (right) selIdx = (selIdx + 1) % ids.length;
        else if (up && queue.length) { sel = (sel + 1) % queue.length; playSfx('click'); }
        else if (down && queue.length) { sel = (sel + queue.length - 1) % queue.length; playSfx('click'); }
        else if (confirm) { const id = ids[Math.min(selIdx, ids.length - 1)]; if (id === 'serve') serveBurrito(); else if (id === 'bin') binBurrito(); else placeBurritoItem(id); }
        else if (k === b.heavy) serveBurrito();
        else if (k === b.attack) binBurrito();
        else if (/^[1-6]$/.test(e.key) && ids[+e.key - 1] && ids[+e.key - 1] !== 'serve' && ids[+e.key - 1] !== 'bin') placeBurritoItem(ids[+e.key - 1]);
        else return;
        e.preventDefault(); e.stopPropagation();
    }
    function bindInput() {
        ui.canvas.addEventListener('pointerdown', handleClick); ui.canvas.addEventListener('pointermove', handleMove);
        ui.canvas.addEventListener('pointerup', handleUp); ui.canvas.addEventListener('pointercancel', handleUp);
        window.addEventListener('keydown', handleKey, true);
    }
    function unbindInput() {
        ui.canvas.removeEventListener('pointerdown', handleClick); ui.canvas.removeEventListener('pointermove', handleMove);
        ui.canvas.removeEventListener('pointerup', handleUp); ui.canvas.removeEventListener('pointercancel', handleUp);
        window.removeEventListener('keydown', handleKey, true);
        drag = null;
    }

    bindInput();

    function loop(ts) {
        const t = ts / 1000;
        const dt = lastT ? Math.min(.05, t - lastT) : 1 / 60;
        lastT = t;
        updateBurrito(dt);
        draw();
        raf = requestAnimationFrame(loop);
    }

    // --- V11.40: hosted use by Level 3 -------------------------------------------------------------
    function finishBurrito(finished) {
        if (!hostB) return;
        const { overlay, onDone, pass } = hostB;
        hostB = null;
        if (raf) cancelAnimationFrame(raf); raf = 0;
        unbindInput();
        overlay.style.display = 'none';
        const need = easy ? EASY_PASS : pass, passed = finished && bgScore >= need;
        if (finished) burritoFails = passed ? 0 : burritoFails + 1;   // 3 failed shifts in a row = the easy round next time
        onDone?.({ finished, passed, score: bgScore, total: list.length, need, easy });
    }
    function runBurrito(onDone, opts = {}) {
        const overlay = document.getElementById('burrito-overlay') || Object.assign(document.createElement('div'), { id: 'burrito-overlay' });
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10020;background:#0a0710;display:block;overflow:hidden;';
        if (!overlay.parentElement) document.body.appendChild(overlay);
        ui.canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;';
        if (ui.canvas.parentElement !== overlay) overlay.appendChild(ui.canvas);
        hostB = { overlay, onDone, pass: opts.pass || 6 };
        bindInput();
        lastT = 0;
        restartGame();
        if (!raf) raf = requestAnimationFrame(loop);
    }
    function start() {
        restartGame();
        raf = requestAnimationFrame(loop);
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; unbindInput(); }

    return {
        cheat: () => {},
        runBurrito,
        start, stop,
        move: () => {},
        setMoveKey: () => {},
        primaryAction: () => {},
        interact: () => {},
        confirmEncounter: () => {}, closeEncounter: () => {},
        combatAttack: () => {}, combatHeavyAttack: () => {}, combatDodge: () => {}, shootAtPointer: () => {},
        retryCombat: () => {}, backToMap: () => {}, continueCompletion: () => {}, completeRelationship: () => {},
        answerPuzzle: () => {}, startBoss: () => {},
        saveAndQuit: () => {}, saveGame: () => false, loadGame: () => false
    };
}
