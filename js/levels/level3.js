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

import { playSfx } from '../audio.js?v=11600';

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
    { round: 1, customer: 'Bored Bouncer', kind: 'goth', line: "One Scarlett with cheese. I'm on a break, so make it quick.", items: ['scarlett', 'cheese'] },
    { round: 2, customer: 'Moody Vampire', kind: 'goth', line: "Scarlett and sour cream. Nothing red. I'm trying to be good.", items: ['scarlett', 'sourcream'] },
    { round: 2, customer: 'Lost Soul', kind: 'soul', line: "Scarlett and tomato, please. I used to eat vegetables. I miss them.", items: ['scarlett', 'tomato'] },
    { round: 2, customer: 'Satanist on Her Lunch', kind: 'goth', line: "Cheese AND sour cream. Do not disappoint the Dark Lord. Or me.", items: ['scarlett', 'cheese', 'sourcream'] },
    // The 5th customer is the secret one: she orders a VEGAN SCARLETT instead of the normal Scarlett. The Vegan Scarlett chip only appears in the tray for her order.
    { round: 3, customer: 'Sentimental Goth', kind: 'goth', line: "A Vegan Scarlett, tomato, extra love. No dairy. The playlist has made me ethical.", items: ['vegan', 'tomato', 'love'] },
    { round: 3, customer: 'Hopeless Romantic', kind: 'soul', line: "Just love. Hold everything else. Yes, I am crying, it is the eyeliner.", items: ['scarlett', 'love'] },
    { round: 3, customer: 'Fussy Poser', kind: 'goth', line: "Everything except sour cream. I read it was 'problematic' online.", items: ['scarlett', 'cheese', 'tomato', 'love'] },
    { round: 3, customer: 'Big Spender', kind: 'soul', line: "All four. I have a lot of cash and no impulse control.", items: ['scarlett', 'cheese', 'sourcream', 'tomato', 'love'] },
    { round: 3, customer: 'Mysterious Stranger', kind: 'soul', line: "Just Scarlett. I don't share. Do not ask me why.", items: ['scarlett'] }
];
// OPTIONAL ART (drop-in): if a PNG with these names exists in assets/minigames/burrito/ it is drawn instead of the
// placeholder coloured chip. Missing files are fine: the game just keeps the chip.
const ART_DIR = 'assets/minigames/burrito/';
const ART_FILES = { bg: 'stall-bg.png', bgOld: 'kitchen-bg.png',   // stall-bg is the new name; kitchen-bg still works if that is what exists
    tortilla: 'tortilla.png', cheese: 'cheese.png', sourcream: 'sourcream.png',
    tomato: 'tomato.png', love: 'love.png', scarlett: 'scarlett.webp', vegan: 'vegan-scarlett.webp', head_vegan: 'head-vegan.webp',
    // Princess Scarlett's head for the rolled-up burrito. head-neutral.webp is cropped from her sprite; the other three are optional art (until they exist, code effects show the mood).
    head_neutral: 'head-neutral.webp', head_grumpy: 'head-grumpy.webp', head_happy: 'head-happy.webp', head_delighted: 'head-delighted.webp' };
const ART = {};
for (const k in ART_FILES) {
    const im = new Image();
    im.onload = () => { ART[k] = im; };
    im.src = ART_DIR + ART_FILES[k];
}
const ROUND_TIMING = { 1: { reveal: 4, assemble: 9 }, 2: { reveal: 3, assemble: 7.5 }, 3: { reveal: 2, assemble: 6.5 } };

// ONE PLACE for the scene layout, so it is easy to line up with Scarlett's stall art later (all values are fractions of the screen width/height, or pixels where marked).
// The view is from the cook's side: customers approach from the club in the background and get bigger as they near the counter.
const LAYOUT = {
    customerStart: { x: .78, y: .27, scale: .35 },   // far away in the club, small
    customerStop:  { x: .265, y: .21, scale: 1.0 },   // at the counter, full size (x/y are the customer's centre)
    customerExit:  { x: .12, y: .26, scale: .8 },    // leaves towards the bottom-left of the stall
    beltTop: .34,                                    // top of the serving counter (fraction of height)
    beltMinH: 140, beltFrac: .21,                    // counter height: at least this many pixels, or this fraction of the height
    tortillaScale: 1.5,                              // how big the tortilla is on the prep area
    walkInSeconds: .9
};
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
            return;
        }
        startBurritoOrder();
    }
    function restartGame() {
        bgOrderIdx = 0;
        bgScore = 0;
        startBurritoOrder();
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
        if (bgPhase === 'gameEnd') return;
        bgPhaseT += dt;
        beltScroll += dt * 60;
        const timing = currentTiming();
        if (bgPhase === 'reveal' && bgPhaseT >= timing.reveal) { bgPhase = 'assemble'; bgPhaseT = 0; }
        else if (bgPhase === 'assemble' && bgPhaseT >= timing.assemble) serveBurrito();   // out of time: whatever is on the tortilla gets served
        else if (bgPhase === 'roll' && bgPhaseT >= 1.5) resolveBurritoOrder(bgResolveOk);
        else if (bgPhase === 'resolve' && bgPhaseT >= 1.8) advanceBurritoOrder();
    }

    function burritoLayout(vw, vh) {
        const chipW = Math.min(150, (vw - 80) / 5), chipH = 54, gap = 12;
        const trayTotalW = INGREDIENTS.length * chipW + (INGREDIENTS.length - 1) * gap;
        const tray = INGREDIENTS.map((ing, i) => ({
            ...ing,
            rect: { x: vw / 2 - trayTotalW / 2 + i * (chipW + gap), y: vh - 80, w: chipW, h: chipH }
        }));
        const scarlettChip = { ...SCARLETT_CHIP, rect: { x: 24, y: vh * 0.56, w: Math.min(140, chipW + 10), h: chipH } };
        const veganChip = currentOrder()?.items.includes('vegan') ? { ...VEGAN_CHIP, rect: { x: 24, y: vh * 0.56 + chipH + 12, w: 176, h: chipH } } : null;
        const exitRect = { x: 20, y: 14, w: 168, h: 34 };
        const beltBottom = vh * LAYOUT.beltTop + Math.max(LAYOUT.beltMinH, vh * LAYOUT.beltFrac);
        const serveRect = { x: vw / 2 - 70, y: beltBottom + 16, w: 140, h: 44 };
        return { tray, scarlettChip, veganChip, exitRect, serveRect };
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
    function drawChip(chip, state) {
        const r = chip.rect;
        ctx.save();
        ctx.globalAlpha = state === 'disabled' ? .4 : 1;
        ctx.fillStyle = 'rgba(255,255,255,.1)';
        roundRect(r.x, r.y, r.w, r.h, 10);
        ctx.fill();
        ctx.strokeStyle = chip.color; ctx.lineWidth = state === 'placed' ? 4 : 2;
        roundRect(r.x, r.y, r.w, r.h, 10);
        ctx.stroke();
        drawIngredient(chip.id, r.x + 28, r.y + r.h / 2, 38);
        ctx.fillStyle = '#f9e3ee';
        ctx.font = '700 12px Georgia';
        ctx.textAlign = 'left';
        ctx.fillText(chip.label, r.x + 54, r.y + r.h / 2 + 4);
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
        ctx.scale(scale * LAYOUT.tortillaScale, scale * LAYOUT.tortillaScale);   // V11.65: the tortilla is big, it is the star of the counter
        if (bgPhase === 'roll' || bgPhase === 'resolve') {
            const p = bgPhase === 'roll' ? Math.min(1, bgPhaseT / 1.5) : 1;
            if (bgPhase === 'roll') {   // ingredients are still visible while it folds, fading as it closes
                if (ART.tortilla) ctx.drawImage(ART.tortilla, -80, -46, 160, 92); else { ctx.fillStyle = '#e8c383'; ctx.beginPath(); ctx.ellipse(0, 0, 80, 46, 0, 0, 7); ctx.fill(); }
                ctx.save(); ctx.globalAlpha = 1 - Math.min(1, p / .4);
                bgPlaced.forEach((id, i) => { const n = bgPlaced.length, x = n === 1 ? 0 : -50 + i * (100 / (n - 1)); drawIngredient(id, x, Math.sin(i * 2.1) * 7, 34); });
                ctx.restore();
                if (p > .15) { ctx.save(); ctx.globalAlpha = Math.min(1, (p - .15) / .3); drawBurrito(p, bgMood); ctx.restore(); }
            } else drawBurrito(1, bgMood);
            ctx.restore();
            return;
        }
        if (ART.tortilla) ctx.drawImage(ART.tortilla, -80, -46, 160, 92);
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
            drawIngredient(id, x, y - (1 - e) * 60, 34 * (1 + (1 - e) * .4));
            ctx.restore();
        });
        ctx.restore();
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

        const bgArt = ART.bg || ART.bgOld; if (bgArt) ctx.drawImage(bgArt, 0, 0, vw, vh); else drawStall(vw, vh);

        const { tray, scarlettChip, veganChip, exitRect, serveRect } = burritoLayout(vw, vh);

        ctx.fillStyle = 'rgba(255,255,255,.1)';
        roundRect(exitRect.x, exitRect.y, exitRect.w, exitRect.h, 8); ctx.fill();
        ctx.fillStyle = '#f3dce8'; ctx.font = '600 13px Georgia'; ctx.textAlign = 'center';
        ctx.fillText(hosted ? '‹ Leave the food stall' : '‹ Exit Preview', exitRect.x + exitRect.w / 2, exitRect.y + exitRect.h / 2 + 4);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#f3dce8';
        ctx.font = '700 20px Georgia';
        ctx.fillText('PRINCESS BURRITO', 24, 70);

        if (bgPhase === 'gameEnd') {
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f3dce8'; ctx.font = '700 28px Georgia';
            ctx.fillText('Service Done!', vw / 2, vh * .4);
            ctx.font = '600 17px Georgia';
            ctx.fillText(`You got ${bgScore} / ${BURRITO_ORDERS.length} orders right.`, vw / 2, vh * .4 + 36);
            ctx.font = '600 13px Georgia'; ctx.fillStyle = '#c9a3b8';
            ctx.fillText(hosted ? 'Click anywhere to carry on.' : 'Click anywhere to run another shift, or Exit Preview to leave.', vw / 2, vh * .4 + 64);
            ctx.restore();
            return;
        }

        const order = currentOrder();
        ctx.font = '600 13px Georgia'; ctx.fillStyle = '#c9a3b8';
        ctx.fillText(`Round ${order.round} • Order ${orderNumberInRound()} • Score ${bgScore}/${BURRITO_ORDERS.length}`, 24, 92);

        // Customers walk in from the background (small) to the counter (full size) and leave after being served; position and size follow LAYOUT.
        let from = LAYOUT.customerStop, to = LAYOUT.customerStop, f = 1;
        if (bgPhase === 'reveal') { from = LAYOUT.customerStart; f = Math.min(1, bgPhaseT / LAYOUT.walkInSeconds); }
        else if (bgPhase === 'resolve') { from = LAYOUT.customerStop; to = LAYOUT.customerExit; f = Math.min(1, Math.max(0, (bgPhaseT - .3) / .8)); }
        const ef = f * f * (3 - 2 * f), cs = from.scale + (to.scale - from.scale) * ef;
        ctx.save(); ctx.globalAlpha = bgPhase === 'resolve' ? 1 - ef * .9 : Math.min(1, .25 + f);
        ctx.translate(vw * (from.x + (to.x - from.x) * ef), vh * (from.y + (to.y - from.y) * ef)); ctx.scale(cs, cs);
        drawCustomer(0, 0, bgOrderIdx, order.kind);
        ctx.restore();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1c1118';
        roundRect(vw / 2 - 260, 110, 520, 60, 10); ctx.fill();
        ctx.fillStyle = '#f9e3ee'; ctx.font = '600 14px Georgia';
        ctx.fillText(order.customer + ':', vw / 2, 130);
        ctx.font = 'italic 13px Georgia'; ctx.fillStyle = '#e3b9cf';
        wrapText(`"${order.line}"`, vw / 2, 148, 480, 15);

        const timing = currentTiming();
        ctx.font = '700 15px Georgia';
        if (bgPhase === 'reveal') {
            ctx.fillStyle = '#ffe9b8';
            ctx.fillText(order.items.map(labelFor).join(' + '), vw / 2, 198);
            order.items.forEach((id, i) => drawIngredient(id, vw / 2 + (i - (order.items.length - 1) / 2) * 44, 236, 32));
            drawTimerBar(vw / 2 - 120, 206, 240, 6, 1 - bgPhaseT / timing.reveal, '#ffe9b8');
        } else {
            ctx.fillStyle = '#8a6b78';
            ctx.fillText('? ? ?  (remember the order!)', vw / 2, 198);
            if (bgPhase === 'assemble') drawTimerBar(vw / 2 - 120, 206, 240, 6, 1 - bgPhaseT / timing.assemble, '#ff9ab0');
        }

        const beltY = vh * LAYOUT.beltTop, beltH = Math.max(LAYOUT.beltMinH, vh * LAYOUT.beltFrac);
        ctx.save();
        ctx.beginPath(); ctx.rect(0, beltY, vw, beltH); ctx.clip();
        ctx.fillStyle = '#4a3340';
        ctx.fillRect(0, beltY, vw, beltH);
        ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 10;
        const stripe = 46;
        for (let bx = -stripe + (beltScroll % stripe); bx < vw + stripe; bx += stripe) {
            ctx.beginPath(); ctx.moveTo(bx, beltY); ctx.lineTo(bx - beltH * .6, beltY + beltH); ctx.stroke();
        }
        ctx.restore();

        tortPos = { x: vw / 2, y: beltY + beltH / 2 };
        if (drag && drag.moved && bgPhase === 'assemble') {   // glow the tortilla when a dragged ingredient is over it
            ctx.fillStyle = overTortilla(drag) ? 'rgba(255,233,184,.22)' : 'rgba(255,255,255,.06)';
            ctx.beginPath(); ctx.ellipse(tortPos.x, tortPos.y, 150, 70, 0, 0, 7); ctx.fill();
        }
        drawTortilla(tortPos.x, tortPos.y);

        drawChip(scarlettChip, bgPlaced.includes('scarlett') ? 'placed' : 'normal');
        if (veganChip) drawChip(veganChip, bgPlaced.includes('vegan') ? 'placed' : 'normal');
        tray.forEach(c => {
            const state = bgPlaced.includes(c.id) ? 'placed' : (bgPlaced.length === 0 ? 'disabled' : 'normal');
            drawChip(c, state);
        });

        if (bgPhase === 'resolve') {
            ctx.fillStyle = bgResolveOk ? 'rgba(130,220,150,.94)' : 'rgba(230,100,120,.94)';
            roundRect(vw / 2 - 140, beltY + beltH + 16, 280, 44, 10); ctx.fill();
            ctx.fillStyle = '#1c1118'; ctx.font = '700 16px Georgia'; ctx.textAlign = 'center';
            ctx.fillText(bgResolveOk ? 'SERVED!' : 'MISSED!', vw / 2, beltY + beltH + 16 + 29);
        }
        if (bgPhase === 'assemble' && bgPlaced.length) {   // SERVE button
            ctx.fillStyle = '#ef6fa8'; roundRect(serveRect.x, serveRect.y, serveRect.w, serveRect.h, 10); ctx.fill();
            ctx.fillStyle = '#241018'; ctx.font = '700 17px Georgia'; ctx.textAlign = 'center'; ctx.fillText('SERVE ♥', serveRect.x + serveRect.w / 2, serveRect.y + 28);
        }
        // keyboard selection ring + dragged ingredient
        const all = [scarlettChip, ...(veganChip ? [veganChip] : []), ...tray, { rect: serveRect }];
        if (!drag && bgPhase === 'assemble' && selIdx < all.length) {
            const r = all[selIdx].rect; ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); roundRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12); ctx.stroke(); ctx.setLineDash([]);
        }
        if (drag && drag.moved) { ctx.save(); ctx.globalAlpha = .9; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 10; drawIngredient(drag.id, drag.x, drag.y, 54); ctx.restore(); }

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
    function overTortilla(d) { return Math.abs(d.x - tortPos.x) < 170 && Math.abs(d.y - tortPos.y) < 90; }
    function layoutNow() {
        const vw = ui.canvas.clientWidth || 1000;
        const wrap = ui.canvas.parentElement;
        const vh = (wrap && wrap.clientHeight) || ui.canvas.clientHeight || 600;
        return burritoLayout(vw, vh);
    }
    // V11.65: DRAG AND DROP. Press on a tray item and drag it onto the tortilla. A plain click (no drag) still places it, as before.
    function handleClick(e) {
        const p = canvasPointLogical(e);
        const { tray, scarlettChip, veganChip, exitRect, serveRect } = layoutNow();
        if (pointInRect(p, exitRect)) { if (hostB) finishBurrito(false); else ui.onExit?.(); return; }
        if (bgPhase === 'gameEnd') { if (hostB) finishBurrito(true); else restartGame(); return; }
        if (bgPhase === 'assemble' && bgPlaced.length && pointInRect(p, serveRect)) { serveBurrito(); return; }
        const hit = pointInRect(p, scarlettChip.rect) ? scarlettChip : (veganChip && pointInRect(p, veganChip.rect)) ? veganChip : tray.find(c => pointInRect(p, c.rect));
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
        const ids = ['scarlett', ...(currentOrder()?.items.includes('vegan') ? ['vegan'] : []), ...INGREDIENTS.map(i => i.id), 'serve'];
        if (bgPhase === 'gameEnd') { if (e.key === 'Enter' || e.key === ' ') { if (hostB) finishBurrito(true); else restartGame(); e.preventDefault(); } return; }
        if (e.key === 'ArrowLeft' || e.key === 'a') selIdx = (selIdx + ids.length - 1) % ids.length;
        else if (e.key === 'ArrowRight' || e.key === 'd') selIdx = (selIdx + 1) % ids.length;
        else if (e.key === 'Enter' || e.key === ' ') { if (ids[selIdx] === 'serve') serveBurrito(); else placeBurritoItem(ids[selIdx]); }
        else if (/^[1-6]$/.test(e.key) && ids[+e.key - 1] && ids[+e.key - 1] !== 'serve') placeBurritoItem(ids[+e.key - 1]);
        else if (e.key === '7') serveBurrito();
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
