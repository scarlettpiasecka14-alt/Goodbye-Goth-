/* Goodbye Goth - Level 3 "Princess Burrito" relationship challenge (optional for progress).
   V11.42: customers rewritten as Lost Souls Club regulars; optional art drop-in (assets/minigames/burrito/).
   History: V9.85-preview: this is the "Princess Burrito" minigame, relocated here wholesale from
   level2.js. It was built as part of the Level 2 scaffolding before Scarlett remembered
   Level 2 is actually the Mystical Forest (mushroom-themed) - Princess Burrito doesn't
   fit there, so rather than throw the work away it's parked here until Level 3 gets a
   real theme/map of its own. The game logic/engine is untouched and still fully playable
   (station-based, reveal -> hide -> assemble from memory before a tightening timer,
   3 rounds of 1 -> 3 -> 5 orders) - only the wrapper around it changed: there's no map
   or character to walk up to yet, so entering Level 3 (debug-only, via ?level=3) drops
   you straight into the minigame full-screen, with a "Back to boot" exit instead of
   "Back to the Hollow".

   Reuses the same canvas-sizing approach as level1.js/level2.js, and is a fully separate
   module - no shared state with either. */

import { playSfx } from '../audio.js?v=11910';

// --- Princess Burrito minigame data (unchanged from level2.js) --------------------
const INGREDIENTS = [
    { id: 'cheese', label: 'CHEESE', color: '#f4c54d' },
    { id: 'sourcream', label: 'SOUR CREAM', color: '#f6f1e6' },
    { id: 'tomato', label: 'TOMATO', color: '#e2503c' },
    { id: 'love', label: 'LOVE', color: '#ef6fa8' }
];
const VEGAN_CHIP = { id: 'vegan', label: 'VEGAN SCARLETT', color: '#8bc34a' };   // secret extra: replaces Scarlett in the 5th customer's order
const SCARLETT_CHIP = { id: 'scarlett', label: 'SCARLETT', color: '#caa6ff' };

const BURRITO_ORDERS = [
    // 'portrait' = which picture the pop-up shows (assets/minigames/burrito/portrait-<name>.webp). brian and dj have no art yet, so a code-drawn stand-in shows.
    { round: 1, customer: 'Bored Bouncer', portrait: 'bouncer', kind: 'goth', line: "One Scarlett with cheese. I'm on a break, so make it quick.", items: ['scarlett', 'cheese'] },
    { round: 2, customer: 'Boris the Cemetery Bat', portrait: 'bat', kind: 'goth', line: "Squeak. (Scarlett and sour cream. Nothing with a pulse. I am trying to be good.)", items: ['scarlett', 'sourcream'] },
    { round: 2, customer: 'Zombie Goth', portrait: 'zombie-goth', kind: 'goth', line: "Scarlett and tomato, please. Brains are off the menu. HR got involved.", items: ['scarlett', 'tomato'] },
    { round: 2, customer: 'Tom', portrait: 'tom', kind: 'goth', line: "Cheese and sour cream. I am a small ball of fluff and I require both.", items: ['scarlett', 'cheese', 'sourcream'] },
    // 5th customer = the secret one: she orders a VEGAN SCARLETT instead of the normal Scarlett. The Vegan Scarlett tray appears for her.
    { round: 3, customer: 'Fire Goth', portrait: 'fire-goth', kind: 'goth', line: "A Vegan Scarlett, tomato, extra love. No dairy. I am already on fire, I cannot take the lactose.", items: ['vegan', 'tomato', 'love'] },
    { round: 3, customer: 'Brian the Lost Soul', portrait: 'brian', kind: 'soul', line: "Just love. Hold everything else. Yes, I am crying, I have been dead since Tuesday.", items: ['scarlett', 'love'] },
    { round: 3, customer: 'The DJ', portrait: 'dj', kind: 'goth', line: "Everything except sour cream. The drop is at midnight and I will not be bloated.", items: ['scarlett', 'cheese', 'tomato', 'love'] },
    { round: 3, customer: 'Patricia', portrait: 'patricia', kind: 'goth', line: "All four. Money is no object. I own an umbrella that is also a sword.", items: ['scarlett', 'cheese', 'sourcream', 'tomato', 'love'] },
    { round: 3, customer: 'Bored Bouncer (back from his break)', portrait: 'bouncer', kind: 'goth', line: "Just Scarlett. My break is over and so is my patience.", items: ['scarlett'] }
];
// OPTIONAL ART (drop-in): if a PNG with these names exists in assets/minigames/burrito/ it is drawn instead of the
// placeholder coloured chip. Missing files are fine: the game just keeps the chip.
const ART_DIR = 'assets/minigames/burrito/';
// Optional art, all in assets/minigames/burrito/. Anything missing is drawn by code, so the minigame always works.
//  intro      = screen 1 (stressed Olly at the stall, long queue)      table / tableVegan = screen 2 background (top-down, 5 trays / 6 trays)
//  portrait-<name>.webp = customer portraits in the pop-up at the top (bouncer, bat, zombie-goth, tom, fire-goth, patricia, brian, dj)      (screen 3, the 'challenge complete' still, is the normal Level 3 completion card)
const ART_FILES = { intro: 'intro-still.webp', table: 'table-bg.webp', tableVegan: 'table-bg-vegan.webp',
    portrait_bouncer: 'portrait-bouncer.webp', portrait_bat: 'portrait-bat.webp', portrait_zombie_goth: 'portrait-zombie-goth.webp', portrait_tom: 'portrait-tom.webp',
    portrait_fire_goth: 'portrait-fire-goth.webp', portrait_patricia: 'portrait-patricia.webp', portrait_brian: 'portrait-brian.webp', portrait_dj: 'portrait-dj.webp',
    tortilla: 'tortilla.webp', cheese: 'cheese.webp', sourcream: 'sourcream.webp',
    tomato: 'tomato.webp', love: 'love.webp', scarlett: 'scarlett.webp', vegan: 'vegan-scarlett.webp', head_vegan: 'head-vegan.webp',
    // Princess Scarlett's head for the rolled-up burrito. head-neutral.webp is cropped from her sprite; the other three are optional art (until they exist, code effects show the mood).
    head_neutral: 'head-neutral.webp', head_grumpy: 'head-grumpy.webp', head_happy: 'head-happy.webp', head_delighted: 'head-delighted.webp' };
const ART = {};
for (const k in ART_FILES) {
    const im = new Image();
    im.onload = () => { ART[k] = im; };
    im.src = ART_DIR + ART_FILES[k];
}
const ROUND_TIMING = { 1: { reveal: 4, assemble: 9 }, 2: { reveal: 3, assemble: 7.5 }, 3: { reveal: 2, assemble: 6.5 } };

// ONE PLACE for every layout number (screen 2, the top-down prep table). Everything is a FRACTION of the table picture (fx/fy = centre,
// fw/fh = size), so it stays lined up with Scarlett's table-bg art at any window size. The picture is shown whole (never cropped).
const LAYOUT = {
    popup:    { fx: .5, fy: .27, fw: .5, fh: .17 },          // customer pop-up: on the table's top edge, under the neon sign (not over it)
    tortilla: { fx: .5, fy: .54, scale: 1.25, dropFw: .34, dropFh: .30 },    // the tortilla; dropFw/Fh = the area an ingredient can be dropped on
    serve:    { fx: .79, fy: .56, w: 150, h: 48 },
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
    // V11.40: hostOpts = { hosted: true } when Level 3 (the room-based level in level1.js) borrows this module for its relationship
    // challenge, Princess Burrito: runBurrito() shows it full screen and hands the result back through a callback.
    const hosted = !!hostOpts?.hosted;
    let hostB = null;   // { overlay, onDone, pass }
    const ctx = ui.canvas.getContext('2d');

    let raf = 0, lastT = 0;

    let bgOrderIdx = 0;
    let bgPhase = 'reveal';   // 'reveal' | 'assemble' | 'resolve' | 'gameEnd'
    let bgPhaseT = 0;
    let bgPlaced = [];
    let bgPlacedT = [];     // V11.65: when each ingredient landed (drives the drop-in animation)
    let drag = null;        // V11.65: { id, x, y, sx, sy, moved } while an ingredient is being dragged
    let selIdx = 0;         // keyboard: which tray item is highlighted (0 = Scarlett, 1-4 = the ingredients)
    let tortPos = { x: 0, y: 0 };
    let bgScore = 0;
    let bgResolveOk = false;
    let beltScroll = 0;

    function currentOrder() { return BURRITO_ORDERS[bgOrderIdx]; }
    function currentTiming() { return ROUND_TIMING[currentOrder().round]; }
    function orderNumberInRound() {
        const order = currentOrder();
        const roundOrders = BURRITO_ORDERS.filter(o => o.round === order.round);
        return `${roundOrders.indexOf(order) + 1}/${roundOrders.length}`;
    }
    function chipOf(id) { return id === 'scarlett' ? SCARLETT_CHIP : id === 'vegan' ? VEGAN_CHIP : INGREDIENTS.find(i => i.id === id); }
    function labelFor(id) { return id === 'scarlett' ? SCARLETT_CHIP.label : id === 'vegan' ? VEGAN_CHIP.label : (INGREDIENTS.find(i => i.id === id)?.label || id); }

    function startBurritoOrder() {
        bgPhase = 'reveal';
        bgPhaseT = 0;
        bgPlaced = [];
        bgPlacedT = [];
        selIdx = 0;
    }
    function resolveBurritoOrder(ok) {
        bgResolveOk = ok;
        bgPhase = 'resolve';
        bgPhaseT = 0;
        if (ok) { bgScore++; playSfx('round-ok'); } else playSfx('wrong-buzz');
    }
    function advanceBurritoOrder() {
        bgOrderIdx++;
        if (bgOrderIdx >= BURRITO_ORDERS.length) {
            bgPhase = 'gameEnd';
            bgPhaseT = 0;
            playSfx('minigame-win');
            if (hostB) finishBurrito(true);   // in the game, screen 3 is the normal Level 3 'challenge complete' / 'not this time' card
            return;
        }
        startBurritoOrder();
    }
    function restartGame() {
        bgOrderIdx = 0;
        bgScore = 0;
        bgPhase = 'intro';   // screen 1: the intro still, START begins the first order
        bgPhaseT = 0;
        bgPlaced = []; bgPlacedT = [];
    }
    // V11.66: ingredients can be placed freely (right or wrong); the player then presses SERVE, the tortilla rolls up into a burrito
    // with Princess Scarlett's head poking out, and only then is the order judged (the exact ingredients must match). Her mood
    // comes from what is inside, whether or not it is what the customer asked for.
    const MOOD_POINTS = { scarlett: 0, vegan: 0, cheese: -1, sourcream: -1, tomato: 1, love: 2 };
    const MOODS = ['grumpy', 'neutral', 'happy', 'delighted'];
    function moodFor(items) {
        if (items.includes('vegan') && (items.includes('cheese') || items.includes('sourcream'))) return 'grumpy';   // Vegan Scarlett is offended by dairy, whatever else is in there
        const t = items.reduce((n, id) => n + (MOOD_POINTS[id] || 0), 0);
        return t <= -2 ? 'grumpy' : t <= 0 ? 'neutral' : t <= 2 ? 'happy' : 'delighted';
    }
    let bgMood = 'neutral', bgVeganHead = false;
    function placeBurritoItem(id) {
        if (bgPhase !== 'assemble') return;
        if (bgPlaced.length === 0 && id !== 'scarlett' && id !== 'vegan') { playSfx('wrong-buzz'); return; }
        if (bgPlaced.includes(id)) { playSfx('wrong-buzz'); return; }
        playSfx('click');
        bgPlaced.push(id);
        bgPlacedT.push(performance.now());
    }
    function serveBurrito() {
        if (bgPhase !== 'assemble') return;
        const order = currentOrder();
        bgResolveOk = bgPlaced.length === order.items.length && order.items.every(i => bgPlaced.includes(i));
        bgMood = moodFor(bgPlaced);
        bgVeganHead = bgPlaced.includes('vegan');
        bgPhase = 'roll';
        bgPhaseT = 0;
        playSfx('click');
    }
    function updateBurrito(dt) {
        if (bgPhase === 'gameEnd' || bgPhase === 'intro') return;
        bgPhaseT += dt;
        beltScroll += dt * 60;
        const timing = currentTiming();
        if (bgPhase === 'reveal' && bgPhaseT >= timing.reveal) { bgPhase = 'assemble'; bgPhaseT = 0; }
        else if (bgPhase === 'assemble' && bgPhaseT >= timing.assemble) serveBurrito();   // out of time: whatever is on the tortilla gets served
        else if (bgPhase === 'roll' && bgPhaseT >= 1.5) resolveBurritoOrder(bgResolveOk);
        else if (bgPhase === 'resolve' && bgPhaseT >= 1.8) advanceBurritoOrder();
    }

    // The rectangle the table picture occupies (fit whole inside the window, centred); with no picture it is simply the whole window.
    function sceneRect(vw, vh) {
        const a = (veganUnlocked() && ART.table) || ART.tableVegan || ART.table;
        if (!a) return { x: 0, y: 0, w: vw, h: vh };
        const k = Math.min(vw / a.width, vh / a.height), w = a.width * k, h = a.height * k;
        return { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
    }
    const fracRect = (sc, f) => ({ x: sc.x + sc.w * (f.fx - f.fw / 2), y: sc.y + sc.h * (f.fy - f.fh / 2), w: sc.w * f.fw, h: sc.h * f.fh });
    // Secret ingredient: Vegan Scarlett's tray appears from the 5th customer (the first order that asks for her) and stays for the rest of the shift.
    function veganUnlocked() { const k = BURRITO_ORDERS.findIndex(o => o.items.includes('vegan')); return k >= 0 && bgOrderIdx >= k; }
    function burritoLayout(vw, vh) {
        const sc = sceneRect(vw, vh), T = LAYOUT.trays;
        LAYOUT_RT.scale = sc.w / 1280;
        const all = T.order.map((id, i) => ({ id, slot: fracRect(sc, T.slots[i]) }));
        const trays = all.filter(t => t.id !== 'vegan' || veganUnlocked()).map(t => ({ id: t.id, rect: { x: t.slot.x + t.slot.w * .05, y: t.slot.y + t.slot.h * .05, w: t.slot.w * .9, h: t.slot.h * .9 } }));
        const S = LAYOUT.serve, serveRect = { x: sc.x + sc.w * LAYOUT.serve.fx - S.w / 2, y: sc.y + sc.h * LAYOUT.serve.fy - S.h / 2, w: S.w, h: S.h };
        const B = LAYOUT.start, startRect = { x: vw / 2 - B.w / 2, y: vh * B.fy, w: B.w, h: B.h };
        const popup = fracRect(sc, LAYOUT.popup), k = Math.max(1, (window.ggTextScale?.() || 1)), E = LAYOUT.exit;
        if (k > 1) {   // V11.90: bigger text needs a bigger customer pop-up. It grows sideways and upwards, so it stays off the tortilla
            const gw = popup.w * (k - 1) * .5, gh = popup.h * (k - 1) * .7;
            popup.x -= gw / 2; popup.w += gw; popup.y -= gh * .75; popup.h += gh;
        }
        return { trays, exitRect: { x: E.x, y: E.y, w: E.w * k, h: E.h * k }, serveRect, startRect, popup, sc, lockedSlot: veganUnlocked() ? null : all[5].slot };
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
    function drawIngredient(id, cx, cy, sz) {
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
        if (tr.id === 'scarlett' || tr.id === 'vegan') drawIngredient(tr.id, cx, cy, 58 * u);
        else if (ART[tr.id]) drawIngredient(tr.id, cx, cy, 86 * u);   // her picture of the ingredient, one generous pile
        else for (const [dx, dy] of [[-18, 6], [16, 8], [-2, -10], [-24, -14], [22, -12]]) drawIngredient(tr.id, cx + dx * u, cy + dy * u, 30 * u);   // a small pile
        ctx.globalAlpha = state === 'disabled' ? .55 : 1;
        ctx.fillStyle = '#ffe3f0'; ctx.shadowColor = '#000'; ctx.shadowBlur = 4; ctx.font = `700 ${Math.max(10, 11 * u)}px Georgia`; ctx.textAlign = 'center'; ctx.fillText(c.label, cx, r.y + r.h - 8 * u, r.w - 6);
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
    function drawTortilla(cx, cy) {
        ctx.save();
        ctx.translate(cx, cy);
        let scale = 1, rot = 0, alpha = 1;
        if (bgPhase === 'resolve') {   // the finished burrito sits for a moment, then slides off (served) or shakes (missed)
            const p = Math.max(0, (bgPhaseT - 1.1) / .7);
            if (bgResolveOk) { ctx.translate(p * 420, 0); alpha = 1 - p; }
            else rot = Math.sin(bgPhaseT * 40) * Math.max(0, 1 - bgPhaseT / 1.1) * .08;
        }
        ctx.globalAlpha = alpha;
        ctx.rotate(rot);
        ctx.scale(scale * LAYOUT.tortilla.scale * LAYOUT_RT.scale, scale * LAYOUT.tortilla.scale * LAYOUT_RT.scale);   // V11.65: the tortilla is big, it is the star of the counter
        if (bgPhase === 'roll' || bgPhase === 'resolve') {
            const p = bgPhase === 'roll' ? Math.min(1, bgPhaseT / 1.5) : 1;
            if (bgPhase === 'roll') {   // ingredients are still visible while it folds, fading as it closes
                if (ART.tortilla) ctx.drawImage(ART.tortilla, -76, -76 * ART.tortilla.height / ART.tortilla.width, 152, 152 * ART.tortilla.height / ART.tortilla.width); else { ctx.fillStyle = '#e8c383'; ctx.beginPath(); ctx.ellipse(0, 0, 80, 46, 0, 0, 7); ctx.fill(); }
                ctx.save(); ctx.globalAlpha = 1 - Math.min(1, p / .4);
                bgPlaced.forEach((id, i) => { const n = bgPlaced.length, x = n === 1 ? 0 : -50 + i * (100 / (n - 1)); drawIngredient(id, x, Math.sin(i * 2.1) * 7, ART[id] ? 54 : 34); });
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
            drawIngredient(id, x, y - (1 - e) * 60, (ART[id] ? 54 : 34) * (1 + (1 - e) * .4));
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
        const sr = LAYOUT_RT.start || startRect;   // START: a small translucent plate on the counter's front panel, so it never hides Olly or the sign
        ctx.fillStyle = artRect ? 'rgba(20,6,24,.62)' : '#ef6fa8'; roundRect(sr.x, sr.y, sr.w, sr.h, 12); ctx.fill();
        if (artRect) { ctx.strokeStyle = '#ff8fc0'; ctx.lineWidth = 2; roundRect(sr.x, sr.y, sr.w, sr.h, 12); ctx.stroke(); }
        ctx.textAlign = 'center'; ctx.fillStyle = artRect ? '#ffe3f0' : '#241018'; ctx.font = '700 20px Georgia'; ctx.fillText('START ♥', sr.x + sr.w / 2, sr.y + 33);
    }
    // The customer's portrait in the pop-up: art if it exists (goth-1..5 / soul-1..4, by the order the customers come in), else the code-drawn one.
    function portraitKey(idx) { return 'portrait_' + BURRITO_ORDERS[idx].portrait.replace(/-/g, '_'); }
    function drawPortrait(rect, idx) {
        ctx.save(); ctx.fillStyle = '#120b16'; roundRect(rect.x, rect.y, rect.w, rect.h, 12); ctx.fill(); ctx.clip();
        const im = ART[portraitKey(idx)];
        if (im) { const k = Math.max(rect.w / im.width, rect.h / im.height); ctx.drawImage(im, rect.x + (rect.w - im.width * k) / 2, rect.y + (rect.h - im.height * k) / 2, im.width * k, im.height * k); }
        else { ctx.translate(rect.x + rect.w / 2, rect.y + rect.h * .5); const k = rect.w / 120; ctx.scale(k, k); drawCustomer(0, 0, idx, BURRITO_ORDERS[idx].kind); }
        ctx.restore();
        ctx.strokeStyle = '#6f4a61'; ctx.lineWidth = 2; roundRect(rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();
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

        const { trays, exitRect, serveRect, startRect, popup, sc, lockedSlot } = burritoLayout(vw, vh);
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
            ctx.fillText(`You got ${bgScore} / ${BURRITO_ORDERS.length} orders right.`, vw / 2, vh * .4 + 36);
            ctx.font = '600 13px Georgia'; ctx.fillStyle = '#c9a3b8';
            ctx.fillText('Click anywhere to run another shift, or Exit Preview to leave.', vw / 2, vh * .4 + 64);
            ctx.restore();
            return;
        }

        const order = currentOrder(), timing = currentTiming();
        // --- customer pop-up at the top: portrait, name, what they say, and the written order (shown for a few seconds, then hidden)
        ctx.fillStyle = 'rgba(20,12,24,.92)'; roundRect(popup.x, popup.y, popup.w, popup.h, 14); ctx.fill();
        ctx.strokeStyle = '#6f4a61'; ctx.lineWidth = 2; roundRect(popup.x, popup.y, popup.w, popup.h, 14); ctx.stroke();
        const k = Math.max(1, (window.ggTextScale?.() || 1)), pr = (popup.h - 24) / k, pRect = { x: popup.x + 12, y: popup.y + (popup.h - pr) / 2, w: pr, h: pr };
        drawPortrait(pRect, bgOrderIdx);
        const tx = pRect.x + pr + 18;
        ctx.textAlign = 'left'; ctx.fillStyle = '#c9a3b8'; ctx.font = '600 11px Georgia';
        ctx.fillText(`ROUND ${order.round} · ORDER ${orderNumberInRound()} · SCORE ${bgScore}/${BURRITO_ORDERS.length}`, tx, popup.y + 20 * k, popup.w - (tx - popup.x) - 160);
        ctx.fillStyle = '#f9e3ee'; ctx.font = '700 15px Georgia'; ctx.fillText(order.customer, tx, popup.y + 40 * k);
        ctx.font = 'italic 13px Georgia'; ctx.fillStyle = '#e3b9cf'; ctx.textAlign = 'left';
        const words = `"${order.line}"`.split(' '); let line = '', ly = popup.y + 60 * k;
        for (const w of words) { const tst = line ? line + ' ' + w : w; if (ctx.measureText(tst).width > popup.w - (tx - popup.x) - 20 && line) { ctx.fillText(line, tx, ly); line = w; ly += 16 * k; } else line = tst; }
        ctx.fillText(line, tx, ly);
        const oy = popup.y + popup.h - 14;
        if (bgPhase === 'reveal') {
            ctx.fillStyle = '#ffe9b8'; ctx.font = '700 13px Georgia'; ctx.fillText('ORDER: ' + order.items.map(labelFor).join(' + '), tx, oy, popup.w - (tx - popup.x) - 14);
            drawTimerBar(popup.x + popup.w - 150, popup.y + 12, 130, 6, 1 - bgPhaseT / timing.reveal, '#ffe9b8');
        } else {
            ctx.fillStyle = '#8a6b78'; ctx.font = '700 13px Georgia'; ctx.fillText('ORDER: ? ? ?  (remember it!)', tx, oy);
            if (bgPhase === 'assemble') drawTimerBar(popup.x + popup.w - 150, popup.y + 12, 130, 6, 1 - bgPhaseT / timing.assemble, '#ff9ab0');
        }

        // --- the tortilla in the middle of the table
        tortPos = { x: sc.x + sc.w * LAYOUT.tortilla.fx, y: sc.y + sc.h * LAYOUT.tortilla.fy, rx: sc.w * LAYOUT.tortilla.dropFw / 2, ry: sc.h * LAYOUT.tortilla.dropFh / 2 };
        if (drag && drag.moved && bgPhase === 'assemble') {   // glow the drop area while an ingredient is being dragged
            ctx.fillStyle = overTortilla(drag) ? 'rgba(255,233,184,.22)' : 'rgba(255,255,255,.06)';
            ctx.beginPath(); ctx.ellipse(tortPos.x, tortPos.y, tortPos.rx, tortPos.ry, 0, 0, 7); ctx.fill();
        }
        drawTortilla(tortPos.x, tortPos.y);

        trays.forEach(tr => drawTray(tr, bgPlaced.includes(tr.id) ? 'placed' : (bgPlaced.length === 0 && tr.id !== 'scarlett' && tr.id !== 'vegan' ? 'disabled' : 'normal')));

        if (bgPhase === 'resolve') {
            ctx.fillStyle = bgResolveOk ? 'rgba(130,220,150,.94)' : 'rgba(230,100,120,.94)';
            roundRect(vw / 2 - 140, popup.y + popup.h + 14, 280, 44, 10); ctx.fill();
            ctx.fillStyle = '#1c1118'; ctx.font = '700 16px Georgia'; ctx.textAlign = 'center';
            ctx.fillText(bgResolveOk ? 'SERVED!' : 'MISSED!', vw / 2, popup.y + popup.h + 14 + 29);
        }
        if (bgPhase === 'assemble' && bgPlaced.length) {   // SERVE button
            ctx.fillStyle = '#ef6fa8'; roundRect(serveRect.x, serveRect.y, serveRect.w, serveRect.h, 10); ctx.fill();
            ctx.fillStyle = '#241018'; ctx.font = '700 17px Georgia'; ctx.textAlign = 'center'; ctx.fillText('SERVE ♥', serveRect.x + serveRect.w / 2, serveRect.y + 30);
        }
        drawExit();
        // keyboard selection ring + dragged ingredient
        const all = [...trays, { rect: serveRect }];
        if (!drag && bgPhase === 'assemble' && selIdx < all.length) {
            const r = all[selIdx].rect; ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); roundRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12); ctx.stroke(); ctx.setLineDash([]);
        }
        if (drag && drag.moved) { ctx.save(); ctx.globalAlpha = .9; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 10; drawIngredient(drag.id, drag.x, drag.y, 54 * LAYOUT_RT.scale); ctx.restore(); }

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
    // V11.65: DRAG AND DROP. Press on a tray item and drag it onto the tortilla. A plain click (no drag) still places it, as before.
    function handleClick(e) {
        const p = canvasPointLogical(e);
        const { trays, exitRect, serveRect, startRect } = layoutNow();
        if (pointInRect(p, exitRect)) { if (hostB) finishBurrito(false); else ui.onExit?.(); return; }
        if (bgPhase === 'intro') { if (pointInRect(p, LAYOUT_RT.start || startRect)) startBurritoOrder(); return; }
        if (bgPhase === 'gameEnd') { if (hostB) finishBurrito(true); else restartGame(); return; }
        if (bgPhase === 'assemble' && bgPlaced.length && pointInRect(p, serveRect)) { serveBurrito(); return; }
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
        if (!d.moved || overTortilla(d)) placeBurritoItem(d.id);   // click, or dropped on the tortilla; dropped anywhere else = cancelled
    }
    // Keyboard: Left/Right (or A/D) choose, Enter/Space place the chosen one, 1-5 place directly (1 = Scarlett). Controller can map to the same keys later.
    function handleKey(e) {
        if (!hostB && !raf) return;
        const ids = [...layoutNow().trays.map(t => t.id), 'serve'];
        if (bgPhase === 'intro') { if (e.key === 'Enter' || e.key === ' ') { startBurritoOrder(); e.preventDefault(); e.stopPropagation(); } return; }
        if (bgPhase === 'gameEnd') { if (e.key === 'Enter' || e.key === ' ') { if (hostB) finishBurrito(true); else restartGame(); e.preventDefault(); } return; }
        if (e.key === 'ArrowLeft' || e.key === 'a') selIdx = (selIdx + ids.length - 1) % ids.length;
        else if (e.key === 'ArrowRight' || e.key === 'd') selIdx = (selIdx + 1) % ids.length;
        else if (e.key === 'Enter' || e.key === ' ') { if (ids[selIdx] === 'serve') serveBurrito(); else placeBurritoItem(ids[selIdx]); }
        else if (/^[1-6]$/.test(e.key) && ids[+e.key - 1] && ids[+e.key - 1] !== 'serve') placeBurritoItem(ids[+e.key - 1]);
        else if (e.key === 's') serveBurrito();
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
        onDone?.({ finished, passed: finished && bgScore >= pass, score: bgScore, total: BURRITO_ORDERS.length });
    }
    function runBurrito(onDone, opts = {}) {
        const overlay = document.getElementById('burrito-overlay') || Object.assign(document.createElement('div'), { id: 'burrito-overlay' });
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10020;background:#0a0710;display:block;overflow:hidden;';
        if (!overlay.parentElement) document.body.appendChild(overlay);
        ui.canvas.style.cssText = 'display:block;width:100%;height:100%;';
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
