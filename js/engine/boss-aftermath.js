/* Goodbye Goth V10.95 - what happens on the fight screen after a boss's death cutscene.
   First used for Sophia (Level 2.5), in her arena:
     1. Pick-ups: whatever she left on the grass (her bow, her fairy dust, a basket of immune system tea).
        Walk over each one to pick it up. The bow turns into Olly's bow (placeholder sparkle until
        Scarlett's transform animation arrives).
     2. Bow practice: three glowing lanterns to shoot. Hold right-click (or LT) to draw, aim with the
        mouse (or left stick), let go to shoot. RT also draws and fires.
     3. Tom shuffles in. Walk over to him (or click him) and his backstory cutscene plays, then the
        level-complete screen.
   It plugs into level1.js's fight screen as a "foe" that can't be hit (passive), so Olly keeps all
   his normal walking and jumping. cfg = LEVEL2.boss.aftermath (level2-config.js). */

import { showRewardPopup } from './reward-chest.js?v=12000';
import { isUsingPad } from '../controls.js?v=12000';

const PICKUPS = {
    bow: { name: "Sophia's Bow", quip: "It hums, flickers, and quietly decides it belongs to you now. Fairies are like that." },
    fairyDust: { name: "Sophia's Essence", quip: 'A pinch of concentrated chaos. Throw it in a fight and your enemy freezes solid. One use only.' },
    tea: { name: 'Immune System Tea', quip: "A wicker basket of something herbal and faintly smug. You are about to drink the lot. Max HP will then be 150." }
};
const arena = new Image();
const tomImg = new Image();
const targetImg = new Image(); targetImg.src = 'assets/items/target-mushroom.webp';   // V11.02: Scarlett's hanging mushroom target (bullseye about 75% of the way down)
const basketImg = new Image(); basketImg.src = 'assets/items/reward-basket.webp';   // V11.03: the reward chest (Sophia's essence + the tea are inside)
const ICONS = {};
for (const [k, f] of [['bow', 'olly-bow'], ['fairyDust', 'fairy-dust'], ['tea', 'immune-tea']]) { ICONS[k] = new Image(); ICONS[k].src = `assets/items/${f}.webp`; }
const sophiaBowImg = new Image(); sophiaBowImg.src = 'assets/items/sophia-bow.webp';   // V11.02: Scarlett's art for the bow lying on the grass
// V11.02: Scarlett's green-screen clip of Olly picking up the bow and it changing into his (keyed into a sprite sheet)
const bowClip = { img: new Image(), data: null, req: false };
const introClip = { img: new Image(), data: null, req: false };   // V11.85: Scarlett's Vidu clip - Olly in his combat stance takes the bow off his back and aims (plays before the first draw)
const awayClip = { img: new Image(), data: null, req: false };   // V11.85: Scarlett's Vidu 'bow away' clip (lowers the bow, slings it on his back, back to idle)
const holdClip = { img: new Image(), data: null, req: false };   // V11.03: Olly pulls the bow off his back and holds it up (Scarlett's frame pack)
const HOLD_K = .49;   // V11.22: Scarlett wanted Olly slightly bigger here (was .46, +6.5%) so he matches his normal fight size
// V11.03: Scarlett's bow-and-arrow frames (draw from the back = 0-18, aim and pull = 18-46, release = 54-60), built into a sprite sheet
const shootClip = { img: new Image(), data: null, req: false };
const SHOOT_READY = 18, SHOOT_FULL = 46, SHOOT_REL0 = 54, SHOOT_REL1 = 60;
const NOCK = [-32, -224], ARROW_LEN = 129;   // where the arrow sits (px from his feet, world scale) and how far the bow hand is along it
const ollyBowImg = new Image(); ollyBowImg.src = 'assets/items/olly-bow.webp';
const BASKET_OPEN_MS = 3000;   // V11.22: wobble + light before the pop-up (Patricia's chest takes about 4 s)
const BOW_CLIP_K = .45;   // world px per clip px - sizes the clip's Olly to match the fight Olly (V11.22: +6.5% with HOLD_K, so the two clips stay the same size as each other)
const OLLY_BOW_PITCH = .85;   // V11.78: Olly reuses Sophia's draw/release recording at a lower pitch (playback rate .85)
const BLEND_MS = 260, BLEND_IN_MS = 160, BLEND_OUT_MS = 300;   // V11.84: now a quick 'dip' (old pose fades out, THEN the new one fades in) so only one Olly is ever on screen   // V11.79: into a pose from his normal sprite = quick (no 'two Ollys'), back to his normal sprite = slow and soft (was a flash)
const INTRO_K = .455, INTRO_SLIDE = -37;   // world px per clip px (sizes him to match his fight sprite), and how far his feet slide by the end so they land where the draw clip has them
const SHOOT_INTRO_MS = 0;   // V11.80: the clip now starts straight at the drawn-bow pose (frames 0-17 were the old bow coming off his back, and are copies of frame 18)

export function createBossAftermath(cfg, api) {
    arena.src || (arena.src = 'assets/arenas/cfg-arena.webp');
    if (cfg.tom?.sprite && !tomImg.src) tomImg.src = cfg.tom.sprite;
    if (cfg.shootClip && !shootClip.req) { shootClip.req = true; shootClip.img.src = cfg.shootClip + '.webp?v=12000'; fetch(cfg.shootClip + '.json?v=12000').then(r => r.json()).then(d => { shootClip.data = d; }).catch(() => {}); }
    if (cfg.introClip && !introClip.req) { introClip.req = true; introClip.img.src = cfg.introClip + '.webp?v=12000'; fetch(cfg.introClip + '.json?v=12000').then(r => r.json()).then(d => { introClip.data = d; }).catch(() => {}); }
    if (cfg.awayClip && !awayClip.req) { awayClip.req = true; awayClip.img.src = cfg.awayClip + '.webp?v=12000'; fetch(cfg.awayClip + '.json?v=12000').then(r => r.json()).then(d => { awayClip.data = d; }).catch(() => {}); }
    if (cfg.holdClip && !holdClip.req) { holdClip.req = true; holdClip.img.src = cfg.holdClip + '.webp?v=12000'; fetch(cfg.holdClip + '.json?v=12000').then(r => r.json()).then(d => { holdClip.data = d; }).catch(() => {}); }
    if (cfg.bowClip && !bowClip.req) { bowClip.req = true; bowClip.img.src = cfg.bowClip + '.webp?v=12000'; fetch(cfg.bowClip + '.json?v=12000').then(r => r.json()).then(d => { bowClip.data = d; }).catch(() => {}); }
    const W = api.W, floorY = api.floorY;
    let holdX = 0, phase = 'pickups', phaseAt = 0, phaseReal = performance.now(), lastActReal = performance.now(), hintedAt = 0, tomArrivedReal = 0, banner = null, sparks = [], bowFx = null, basketFx = null, ended = false;
    const items = (cfg.pickups || []).map((kind, i, all) => ({ kind, x: W * (.5 + .16 * i - .08 * (all.length - 3)), got: false }));
    // bow practice
    const targets = [{ x: W * .58, y: floorY - 360 }, { x: W * .74, y: floorY - 200 }, { x: W * .9, y: floorY - 430 }].map(t => ({ ...t, hit: false, hitAt: 0 }));
    let drawing = false, drawStart = 0, aimX = W * .7, aimY = floorY - 300, arrows = [], padAim = null, padRT = false;
    // Tom
    let tom = null;

    // -- input (only while this scene is up) ------------------------------------------------
    const canvas = api.canvas();
    function toLogical(e) {
        const r = canvas.getBoundingClientRect();
        return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * api.H };
    }
    const onDown = e => {
        const p = toLogical(e);
        if (phase === 'pickups' && e.button === 0) { const it = itemAt(p); if (it && !bowFx && !basketFx) it.clicked = true; return; }   // V11.02: click an item to take it (no more walking over them)
        if (phase === 'tom' && tom?.arrived && Math.abs(p.x - tom.x) < 80 && p.y > floorY - 170) { meetTom(); return; }
        if (phase !== 'practice' || (e.button !== 0 && e.button !== 2)) return;
        aimX = p.x; aimY = p.y; startDraw();
    };
    const itemAt = p => items.find(it => !it.got && Math.abs(p.x - it.x) < 80 && p.y > floorY - 140 && p.y < floorY + 50);
    const onMove = e => {
        const p = toLogical(e); if (tutLastM) tutAimMoved += Math.hypot(p.x - tutLastM.x, p.y - tutLastM.y); tutLastM = p; aimX = p.x; aimY = p.y;
        const hand = (phase === 'pickups' && !bowFx && !basketFx && !!itemAt(p)) || (phase === 'tom' && tom?.arrived && Math.abs(p.x - tom.x) < 80 && p.y > floorY - 170);   // hand cursor only on clickable things
        canvas.style.cursor = hand ? 'pointer' : '';
    };
    const onUp = e => { if (e.button === 0 || e.button === 2) release(); };
    let takeKey = false, padAWas = false;
    const onKey = e => { if (!e.repeat && (e.code === 'KeyE' || e.code === 'Enter')) takeKey = true; };
    window.addEventListener('keydown', onKey);
    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    function cleanup() {
        tutHide();
        canvas.style.cursor = '';
        canvas.removeEventListener('mousedown', onDown);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        window.removeEventListener('keydown', onKey);
    }

    // -- helpers ------------------------------------------------------------------------------

    // -- V11.84: bow tutorial (same style as the Zombie Goth one: a banner at the top with the lesson, the player's own controls, and a Skip button) ---------
    // Steps: 1 aim, 2 draw, 3 let go to shoot, 4 hit the three lanterns. A step ticks over when the player does it (or does something later, so nobody is held up).
    let tutLastM = null, tutEl = null, tutStep = 0, tutDone = false, tutAimMoved = 0, tutShots = 0, tutPraiseAt = 0, tutLast = '';
    const badge = t => `<span style="display:inline-block;font:700 12px/1 Georgia,serif;letter-spacing:.06em;padding:3px 7px;margin:0 2px;border-radius:6px;border:1px solid rgba(239,135,170,.85);background:#3a1a30;color:#fff;vertical-align:2px;-webkit-text-stroke:0;text-shadow:none">${t}</span>`;
    function tutHide() { if (tutEl) { tutEl.remove(); tutEl = null; tutLast = ''; } }
    function tutSkip() { tutDone = true; tutHide(); }
    function tutShow(label, html, progress) {
        if (!tutEl) {
            tutEl = document.createElement('div'); tutEl.className = 'gg-tutorial-banner';
            tutEl.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:6001;width:min(640px,86vw);box-sizing:border-box;padding:4px 10px;color:#fffafc;font-family:Georgia,serif;text-align:center;pointer-events:none;text-shadow:0 0 6px rgba(0,0,0,.85),0 2px 10px rgba(0,0,0,.8);-webkit-text-stroke:2px rgba(11,5,14,.75);paint-order:stroke fill;';
            const head = document.createElement('div'); head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:3px;';
            const l = document.createElement('span'); l.style.cssText = 'font:700 13px Georgia,serif;letter-spacing:.18em;color:#ff9cc0;';
            const b = document.createElement('button'); b.type = 'button'; b.className = 'gg-tutorial-skip';   // 'skip' in the class name: the controller's Start button presses it
            b.style.cssText = 'padding:3px 9px;border-radius:6px;border:1px solid rgba(239,135,170,.45);background:rgba(15,7,18,.55);color:#ff9cc0;font:700 10px Georgia,serif;letter-spacing:.12em;cursor:pointer;opacity:.8;pointer-events:auto;-webkit-text-stroke:0;text-shadow:none;';
            b.addEventListener('click', e => { e.stopPropagation(); tutSkip(); });
            head.append(l, b); tutEl.append(head, document.createElement('div'));
            (document.getElementById('combat') || document.body).appendChild(tutEl);
        }
        tutEl.querySelector('span').textContent = label;
        tutEl.querySelector('button').textContent = isUsingPad() ? 'SKIP TUTORIAL (START)' : 'SKIP TUTORIAL';
        const body = `<div style="font:400 italic 20px/1.4 Georgia,serif">${html}</div>` + (progress ? `<div style="margin-top:6px;font:600 13px Georgia,serif;letter-spacing:.12em;color:#ffd9e8">${progress}</div>` : '');
        if (body !== tutLast) { tutEl.children[1].innerHTML = body; tutLast = body; }
    }
    function tutTick() {   // called every frame during bow practice
        if (tutDone || !api.player()) return;
        const pad = isUsingPad(), hit = targets.filter(t => t.hit).length;
        // work out the furthest step the player has reached
        let reached = 0;
        if (tutAimMoved > 140 || padAim != null || drawing || tutShots) reached = 1;
        if (drawing || tutShots) reached = 2;
        if (tutShots) reached = 3;
        tutStep = Math.max(tutStep, reached);
        if (hit >= targets.length) { if (!tutPraiseAt) tutPraiseAt = now0(); if (now0() - tutPraiseAt > 2600) { tutSkip(); return; } tutShow('WELL SHOT', "That's the lot. Robin Hood would be mildly impressed.", ''); return; }
        const L = [
            ['STEP 1', pad ? `Aim: hold ${badge('LT')} and tilt the ${badge('LEFT STICK')} towards a lantern.` : `Aim: move the ${badge('MOUSE')} to point at a lantern.`],
            ['STEP 2', pad ? `Hold ${badge('RT')} to draw the bow. The longer you hold, the faster the arrow flies. A dotted line shows where it will go.` : `Hold ${badge('RIGHT-CLICK')} (or ${badge('LEFT-CLICK')}) to draw the bow. The longer you hold, the faster the arrow flies. A dotted line shows where it will go.`],
            ['STEP 3', pad ? `Let go of ${badge('RT')} to shoot. Arrows drop as they fly, so aim a little above the bullseye.` : `Let go of the button to shoot. Arrows drop as they fly, so aim a little above the bullseye.`],
            ['YOUR TURN', 'Hit the bullseye on all three lanterns.']
        ];
        const i = Math.min(tutStep, 3);
        tutShow(L[i][0], L[i][1], i === 3 ? pips(hit, targets.length) : '');
    }
    const pips = (done, total) => { let t = ''; for (let i = 0; i < total; i++) t += i < done ? '● ' : '○ '; return t.trim(); };
    const now0 = () => performance.now();
    const shootOn = () => !!(shootClip.data && shootClip.img.complete && shootClip.data.frames.length > SHOOT_REL1);
    let shootIntroAt = -1e9, relAt = -1e9, bowUntil = -1e9;   // V11.79: bowUntil = the bow stays out until then (while drawing, and a moment after a shot)
    const introOn = () => !!(introClip.data && introClip.img.complete && introClip.img.naturalWidth);
    const introMs = () => introOn() ? introClip.data.frames.length / introClip.data.fps * 1000 : SHOOT_INTRO_MS;   // V11.85: how long the 'take the bow off your back' clip lasts
    const bowOut = () => drawing || now0() < bowUntil;
    // V11.85: putting the bow away = Scarlett's 'bow away' clip (the old shot ends with his arm out; this lowers it and slings the bow on his back, ending on his idle pose)
    const awayLoaded = () => !!(awayClip.data && awayClip.img.complete && awayClip.img.naturalWidth);
    const awayMs = () => awayLoaded() ? awayClip.data.frames.length / awayClip.data.fps * 1000 : 0;
    const awayOn = () => awayLoaded() && !drawing && bowUntil < 1e14 && now0() >= bowUntil && now0() < bowUntil + awayMs();
    const pullNow = () => Math.max(0, Math.min(1, (now0() - drawStart) / 900));
    function nockPoint() { const p = api.player(), dx = aimX >= p.x ? 1 : -1; return { x: p.x + NOCK[0] * dx, y: floorY - 8 + NOCK[1] + (api.jumpOffset() || 0) }; }
    function chest() { const p = api.player(); return { x: p.x, y: floorY - 165 + (api.jumpOffset() || 0) }; }
    function glitter(x, y, n, now, col) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 220;
            sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, born: now, life: 600 + Math.random() * 700, col: col || (Math.random() < .5 ? '255,214,240' : '255,236,170') });
        }
    }
    function star(c, x, y, r, col, alpha) {
        c.save(); c.globalAlpha = Math.max(0, alpha); c.fillStyle = `rgb(${col})`; c.beginPath();
        for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .35 : r, a = i * Math.PI / 4; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        c.closePath(); c.fill(); c.restore();
    }
    function setPhase(p, now) {
        phase = p; phaseAt = now; phaseReal = now0(); lastActReal = now0(); hintedAt = 0;
        if (p === 'hold') { holdX = api.player().x; api.status('Olly holds his new bow high...'); api.rewardChime?.(); }
        if (p !== 'practice') tutHide(); else { tutAimMoved = 0; tutStep = 0; tutShots = 0; }
        if (p === 'practice') api.status('Bow practice! Hold right-click (or LT) to draw, aim at the bullseye on a hanging mushroom, let go to shoot.');
        if (p === 'tom') { tom = { x: W + 90, arrived: false }; api.status('Someone is shuffling over...'); }
    }
    function startDraw() { if (!drawing) { if (!bowOut()) shootIntroAt = now0(); drawing = true; drawStart = Math.max(now0(), shootIntroAt + introMs()); bowUntil = 1e15; api.sfx('sophia-bow-draw-split', .7, OLLY_BOW_PITCH); } }
    function release() {
        if (!drawing) return;
        drawing = false;
        const pull = pullNow();
        if (pull < .12) { bowUntil = now0() + 200; return; }   // a tap isn't a shot   // a tap isn't a shot
        const o = shootOn() ? nockPoint() : chest(), ang = Math.atan2(aimY - o.y, aimX - o.x), sp = 900 + 900 * pull;
        relAt = now0(); bowUntil = relAt + 1000; tutShots++;   // V11.79: bow stays out for a second after a shot, then he puts it away
        const ox = shootOn() ? o.x + Math.cos(ang) * ARROW_LEN : o.x, oy = shootOn() ? o.y + Math.sin(ang) * ARROW_LEN : o.y;
        arrows.push({ x: ox, y: oy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, born: now0() });
        api.sfx('sophia-arrow-release-split', .8, OLLY_BOW_PITCH);   // V11.78: Scarlett's bow sound (the release half), lower than Sophia's so they differ
        api.sfx('olly-arrow-whoosh', .8);   // V11.74: the whoosh half of Scarlett's whoosh + impact file, as the arrow leaves
    }
    function showBasketRewards() {
        api.status('The basket is full of surprises. Read them, take them.');
        showRewardPopup({
            kicker: 'THE BASKET OPENS', sfx: api.sfx,
            rewards: [
                { id: 'tea', img: 'assets/items/immune-tea.webp', name: PICKUPS.tea.name, desc: PICKUPS.tea.quip },
                { id: 'essence', img: 'assets/items/fairy-dust.webp', name: PICKUPS.fairyDust.name, desc: PICKUPS.fairyDust.quip, apply: () => api.give('fairyDust') }
            ],
            onDone: () => {
                if (!basketFx) return;
                basketFx.stage = 2;   // Olly drinks the tea (his drink animation) - that is what lifts max HP to 150
                api.status('Olly drinks the tea...');
                let finished = false;
                const finish = () => { if (finished) return; finished = true; if (basketFx) basketFx = null; };
                api.drinkTea(finish);
                setTimeout(finish, 6000);   // safety net: whatever happens to the drink animation, the scene moves on
            }
        });
    }
    function meetTom() {
        if (phase !== 'tom' || ended) return;
        ended = true;
        cleanup();
        const done = () => api.finish();
        if (cfg.tom?.cutscene) api.cutscene(cfg.tom.cutscene, done); else done();
    }

    // -- drawing the bits on the floor (placeholders until Scarlett's item art exists) --------
    function drawItem(c, kind, x, y, s = 1, now = 0) {
        c.save(); c.translate(x, y); c.scale(s, s);
        if (kind === 'bow' && sophiaBowImg.complete && sophiaBowImg.naturalWidth) {
            c.shadowColor = '#ffb347'; c.shadowBlur = 16;
            c.drawImage(sophiaBowImg, -78, -134, 156, 156);
        } else if (kind === 'bow') {
            c.shadowColor = '#ffb347'; c.shadowBlur = 14;
            c.strokeStyle = '#4a2c18'; c.lineWidth = 7; c.lineCap = 'round';
            c.beginPath(); c.moveTo(-60, -6); c.quadraticCurveTo(0, -46, 60, -6); c.stroke();
            c.strokeStyle = 'rgba(240,230,210,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-60, -6); c.lineTo(60, -6); c.stroke();
            c.strokeStyle = '#3b2416'; c.lineWidth = 3; c.beginPath(); c.moveTo(-40, 4); c.lineTo(46, 2); c.stroke();   // an arrow beside it
            c.fillStyle = '#ffc46b'; c.beginPath(); c.moveTo(56, 2); c.lineTo(44, -4); c.lineTo(44, 8); c.closePath(); c.fill();
        } else if (kind === 'basket' && basketImg.complete && basketImg.naturalWidth) {
            c.shadowColor = '#fff0b0'; c.shadowBlur = 12 + 8 * Math.sin(now / 300);
            const w = 150, h = w * basketImg.naturalHeight / basketImg.naturalWidth;
            c.drawImage(basketImg, -w / 2, -h + 10, w, h);
        } else if (kind === 'fairyDust') {
            const glow = .6 + .4 * Math.sin(now / 200);
            c.shadowColor = '#ff9ad2'; c.shadowBlur = 24 * glow;
            c.fillStyle = 'rgba(255,170,220,.55)'; c.strokeStyle = 'rgba(255,240,250,.9)'; c.lineWidth = 2;
            c.beginPath(); c.ellipse(0, -18, 18, 22, 0, 0, Math.PI * 2); c.fill(); c.stroke();
            c.fillStyle = '#7a4a2a'; c.fillRect(-6, -50, 12, 12);
            for (let i = 0; i < 5; i++) star(c, Math.cos(now / 300 + i * 1.3) * 26, -24 + Math.sin(now / 260 + i) * 20, 3, '255,240,250', glow);
        } else if (kind === 'tea') {
            c.fillStyle = '#9a6a3a'; c.strokeStyle = '#5a3a1a'; c.lineWidth = 2;
            c.beginPath(); c.moveTo(-38, -30); c.lineTo(38, -30); c.lineTo(30, 0); c.lineTo(-30, 0); c.closePath(); c.fill(); c.stroke();
            for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 14, -30); c.lineTo(i * 12, 0); c.stroke(); }
            c.strokeStyle = '#5a3a1a'; c.lineWidth = 4; c.beginPath(); c.arc(0, -30, 30, Math.PI, 0); c.stroke();
            c.fillStyle = '#f3ece0'; c.beginPath(); c.ellipse(10, -36, 12, 6, 0, 0, Math.PI * 2); c.fill();   // a teacup peeking out
            c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2;
            for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(6 + i * 8, -44); c.quadraticCurveTo(12 + i * 8, -56 - Math.sin(now / 300 + i) * 4, 6 + i * 8, -66); c.stroke(); }
        }
        c.restore();
    }
    function drawLantern(c, t, now) {
        if (targetImg.complete && targetImg.naturalWidth) {   // V11.03: her art - it swings from its rope, the bullseye is what counts
            const H = 200, Wd = H * targetImg.naturalWidth / targetImg.naturalHeight, drop = H * .75;
            const ang = Math.sin(now / 700 + t.x) * .06, px = t.x, py = t.y - drop;   // px,py = where the rope is tied (above the bullseye)
            const bx = px + Math.sin(ang) * drop, by = py + Math.cos(ang) * drop;
            c.save();
            if (t.hit) c.globalAlpha = 1 - Math.min(1, (now - t.hitAt) / 400);
            c.strokeStyle = 'rgba(120,85,50,.9)'; c.lineWidth = 4; c.beginPath(); c.moveTo(px, 0); c.lineTo(px, py); c.stroke();   // the rope up to the top of the screen
            c.translate(px, py); c.rotate(ang);
            c.drawImage(targetImg, -Wd * .485, 0, Wd, H);
            c.restore();
            return bx;
        }
        const sway = Math.sin(now / 700 + t.x) * 10;
        const x = t.x + sway, y = t.y;
        c.save();
        c.strokeStyle = 'rgba(60,40,30,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(t.x, y - 120); c.lineTo(x, y - 30); c.stroke();
        if (t.hit) {
            const k = Math.min(1, (now - t.hitAt) / 400);
            c.globalAlpha = 1 - k;
        }
        const g = c.createRadialGradient(x, y, 4, x, y, 60);
        g.addColorStop(0, 'rgba(255,220,150,.75)'); g.addColorStop(1, 'rgba(255,170,90,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, 60, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#c0453a'; c.beginPath(); c.ellipse(x, y - 14, 34, 18, 0, Math.PI, 0); c.fill();   // a little toadstool cap
        c.fillStyle = '#fff3e0'; for (const [dx, dy] of [[-14, -22], [6, -26], [18, -17]]) { c.beginPath(); c.arc(x + dx, y + dy, 4, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = '#ffe7b0'; c.beginPath(); c.ellipse(x, y + 4, 16, 18, 0, 0, Math.PI * 2); c.fill();
        c.restore();
        return x;
    }
    function drawArrow(c, x, y, ang) {
        c.save(); c.translate(x, y); c.rotate(ang); c.lineCap = 'round';
        c.strokeStyle = '#3b2416'; c.lineWidth = 4; c.beginPath(); c.moveTo(-90, 0); c.lineTo(-6, 0); c.stroke();
        c.fillStyle = '#2a1a22'; for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(-64, 0); c.lineTo(-88, sg * 9); c.lineTo(-94, sg * 8); c.lineTo(-78, 0); c.closePath(); c.fill(); }
        c.shadowColor = '#ff9a3c'; c.shadowBlur = 14; c.fillStyle = '#ffc46b';
        c.beginPath(); c.moveTo(14, 0); c.lineTo(-6, -7); c.lineTo(-2, 0); c.lineTo(-6, 7); c.closePath(); c.fill();
        c.restore();
    }
    function shooterParams() {   // where Olly is and which frame of Scarlett's shooting clip he is on right now
        const D = shootClip.data, p = api.player(), t = now0(), dir = aimX >= p.x ? 1 : -1;
        let fi;
        let intro = null, away = null;
        if (introOn() && t - shootIntroAt < introMs()) { intro = Math.min(introClip.data.frames.length - 1, Math.floor((t - shootIntroAt) / 1000 * introClip.data.fps)); fi = SHOOT_READY; }   // V11.85: taking the bow off his back (the new clip)
        else if (awayOn()) { away = Math.min(awayClip.data.frames.length - 1, Math.floor((t - bowUntil) / 1000 * awayClip.data.fps)); fi = SHOOT_READY; }   // V11.85: bow going back on his back
        else if (drawing) fi = SHOOT_READY + pullNow() * (SHOOT_FULL - SHOOT_READY);   // the string comes back as he holds
        else if (t - relAt < (SHOOT_REL1 - SHOOT_REL0 + 1) * 50) fi = SHOOT_REL0 + Math.floor((t - relAt) / 50);   // let go
        else if (t - relAt < 1000) fi = SHOOT_REL1;   // hold the follow-through, then fade back to standing
        else fi = SHOOT_READY;
        fi = Math.max(0, Math.min(SHOOT_REL1, Math.floor(fi)));
        const fx = p.x, fy = floorY - 8 + (api.jumpOffset() || 0);
        const nx = fx + NOCK[0] * dir, ny = fy + NOCK[1];
        const th = 0;   // V11.79: Olly stays upright while aiming (Scarlett: only the bow and arrow should change, never his whole body)
        return { D, fi, dir, fx, fy, nx, ny, th, intro, away };
    }
    function renderShooter(c, alpha, P) {   // Olly drawn from Scarlett's frames, tipped to follow where he's aiming
        const { D, fi, dir, fx, fy, nx, ny, th, intro, away } = P;
        if (away != null) {   // V11.85: bow away clip: starts on the draw clip's feet-spot and slides onto his idle spot as he settles
            const AD = awayClip.data, g = AD.frames[away], ak = INTRO_K / AD.scale, slide = INTRO_SLIDE * (1 - away / (AD.frames.length - 1));
            c.save(); c.globalAlpha *= alpha; c.translate(fx, fy); c.scale(dir, 1);
            c.drawImage(awayClip.img, g[0], g[1], g[2], g[3], g[4] * INTRO_K + slide, g[5] * INTRO_K, g[2] * ak, g[3] * ak);
            c.restore(); return;
        }
        if (intro != null) {   // V11.85: the 'bow out' clip, standing on the same feet-spot as his idle, sliding to the draw clip's spot as he raises the bow
            const ID = introClip.data, g = ID.frames[intro], ik = INTRO_K / ID.scale, slide = INTRO_SLIDE * intro / (ID.frames.length - 1);
            c.save(); c.globalAlpha *= alpha; c.translate(fx, fy); c.scale(dir, 1);
            c.drawImage(introClip.img, g[0], g[1], g[2], g[3], g[4] * INTRO_K + slide, g[5] * INTRO_K, g[2] * ik, g[3] * ik);
            c.restore(); return;
        }
        const f = D.frames[fi], k = HOLD_K / D.scale;
        c.save(); c.globalAlpha *= alpha; c.translate(nx, ny); c.rotate(dir * th); c.scale(dir, 1); c.translate(-(fx + NOCK[0]), -(fy + NOCK[1]));
        c.drawImage(shootClip.img, f[0], f[1], f[2], f[3], fx + f[4] * HOLD_K, fy + f[5] * HOLD_K, f[2] * k, f[3] * k);
        c.restore();
    }
    function drawShootGuide(c) {
        const P = shooterParams(), t = now0();
        const { nx, ny } = P;
        if (drawing) {   // a short dotted guide while practising
            const pull = pullNow(), sp = 900 + 900 * pull, ang = Math.atan2(aimY - ny, aimX - nx);
            let px = nx + Math.cos(ang) * ARROW_LEN, py = ny + Math.sin(ang) * ARROW_LEN, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp;
            c.save(); c.fillStyle = 'rgba(255,230,180,.55)';
            for (let i = 0; i < 12; i++) { const dt = .03; vy += 1100 * dt; px += vx * dt; py += vy * dt; if (i > 2) { c.beginPath(); c.arc(px, py, 3, 0, Math.PI * 2); c.fill(); } }
            c.restore();
        }
    }
    // -- V11.22: smooth blends between Olly's poses ----------------------------------------------
    // Olly is drawn from three different clips (picking the bow up, holding it up and smiling, shooting) and, in between,
    // from his normal fight sprite. Each used to switch on the very frame the next began, so he popped from one pose
    // to the next. Now, whenever the pose source changes, the old pose (frozen on its last frame) fades out while the
    // new one fades in over BLEND_MS. The normal fight sprite takes part through ollyAlpha(), which level1.js reads.
    let curKey = null, lastSnap = null, blend = null;
    const bowOn = () => !!(bowFx && bowFx.clip && bowClip.data && bowClip.img.complete);
    const holdOn = () => phase === 'hold' && !!holdClip.data && holdClip.img.complete;
    const clipKey = () => bowOn() ? 'bow' : holdOn() ? 'hold' : (phase === 'practice' && shootOn() && (bowOut() || awayOn())) ? 'shoot' : null;   // V11.79: his bow-and-arrow pose only shows while the bow buttons are in use
    function syncBlend() {
        const key = clipKey();
        if (key === curKey) return;
        blend = { at: now0(), from: curKey ? lastSnap : null, ms: !key ? BLEND_OUT_MS : !curKey ? BLEND_IN_MS : BLEND_MS };   // from = a function that redraws the pose we are leaving, or null for the normal sprite
        curKey = key;
    }
    const blendK = () => { if (!blend) return 1; const k = (now0() - blend.at) / blend.ms; if (k >= 1) { blend = null; return 1; } return k * k * (3 - 2 * k); };
    function renderFrame(c, a, D, img, fi, x, K) {   // one frame of a pick-up/hold clip, standing at x
        const f = D.frames[fi], k = K / D.scale;
        c.save(); c.globalAlpha *= a;
        c.drawImage(img, f[0], f[1], f[2], f[3], x + f[4] * K, floorY - 8 + f[5] * K, f[2] * k, f[3] * k);
        c.restore();
    }
    function drawClipLayer(c, now) {
        syncBlend();
        const k = blendK();
        // V11.84: ONE Olly at a time. The first half of a change fades the old pose out on its own, the second half fades the new one in on its own.
        // (Before, the old pose stayed solid or faded on top of the next one, so two Ollys were visible together.)
        if (blend?.from && k < .5) blend.from(c, 1 - 2 * k);
        if (!curKey) return;
        const a = blend ? Math.max(0, 2 * k - 1) : 1;
        if (curKey === 'bow') {
            const D = bowClip.data, fi = Math.min(D.frames.length - 1, Math.floor((now - bowFx.at) / 1000 * D.fps)), x = bowFx.x;
            renderFrame(c, a, D, bowClip.img, fi, x, BOW_CLIP_K);
            lastSnap = (cc, aa) => renderFrame(cc, aa, D, bowClip.img, fi, x, BOW_CLIP_K);
        } else if (curKey === 'hold') {
            const D = holdClip.data, fi = Math.min(D.frames.length - 1, Math.floor((now - phaseAt) / 1000 * D.fps)), x = holdX;
            renderFrame(c, a, D, holdClip.img, fi, x, HOLD_K);
            lastSnap = (cc, aa) => renderFrame(cc, aa, D, holdClip.img, fi, x, HOLD_K);
        } else {
            const P = shooterParams();
            renderShooter(c, a, P);
            lastSnap = (cc, aa) => renderShooter(cc, aa, P);
        }
    }
    function ollyAlpha() {   // how visible his normal fight sprite should be (level1.js multiplies the sprite by this)
        syncBlend();
        const k = blendK();
        if (curKey) return blend && !blend.from ? Math.max(0, 1 - 2 * k) : 0;   // V11.84: his normal sprite fades out first (first half) and is then hidden while the clip fades in
        return blend ? Math.max(0, 2 * k - 1) : 1;   // going back to normal: the old pose fades out first, then the normal sprite fades in
    }
    function bowOverlayAlpha() { syncBlend(); const k = blendK(); return !curKey && blend ? Math.max(0, 2 * k - 1) : 1; }   // the bow in his hands fades in as he settles back to his normal sprite
    function drawOllyBow(c, now) {   // the bow in Olly's hands, pointed where he's aiming (until his bow animation exists)
        const o = chest(), ang = Math.atan2(aimY - o.y, aimX - o.x);
        const pull = drawing ? pullNow() : 0;
        c.save(); c.translate(o.x, o.y); c.rotate(ang);
        if (ollyBowImg.complete && ollyBowImg.naturalWidth) {   // Olly's own bow (Scarlett's art), belly toward the target, string pulled back as he draws
            c.shadowColor = '#ffb347'; c.shadowBlur = drawing ? 14 : 0;
            c.save(); c.translate(34, 0); c.scale(-1, 1); c.drawImage(ollyBowImg, -95, -100, 190, 190); c.restore();
            c.shadowBlur = 0; c.strokeStyle = 'rgba(240,230,210,.9)'; c.lineWidth = 1.5;
            c.beginPath(); c.moveTo(26, -88); c.lineTo(26 - 40 * pull, 0); c.lineTo(26, 88); c.stroke();
        } else {
        c.strokeStyle = '#4a2c18'; c.lineWidth = 6; c.lineCap = 'round'; c.shadowColor = '#ffb347'; c.shadowBlur = drawing ? 14 : 6;
        c.beginPath(); c.moveTo(30, -62); c.quadraticCurveTo(62, 0, 30, 62); c.stroke();
        c.shadowBlur = 0; c.strokeStyle = 'rgba(240,230,210,.85)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(30, -62); c.lineTo(30 - 40 * pull, 0); c.lineTo(30, 62); c.stroke();
        }
        c.restore();
        if (drawing) {
            drawArrow(c, o.x + Math.cos(ang) * (40 - 40 * pull + 60), o.y + Math.sin(ang) * (40 - 40 * pull + 60), ang);
            // a short dotted guide while practising (the first part of the arrow's path)
            const sp = 900 + 900 * pull;
            let px = o.x, py = o.y, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp;
            c.save(); c.fillStyle = 'rgba(255,230,180,.55)';
            for (let i = 0; i < 12; i++) { const dt = .03; vx *= 1; vy += 1100 * dt; px += vx * dt; py += vy * dt; if (i > 2) { c.beginPath(); c.arc(px, py, 3, 0, Math.PI * 2); c.fill(); } }
            c.restore();
        }
    }
    function drawBanner(c, now) {
        if (!banner) return;
        const t = now0() - banner.at, life = banner.life || 3800;   // V11.22: banners run on the real clock (see the note in update())
        if (t > life) { banner = null; return; }
        const a = Math.min(1, t / 250, (life - t) / 400);
        const k = Math.max(1, (window.ggTextScale?.() || 1)), bw = 760 * (1 + (k - 1) * .6), bh = 130 * k, bx = W / 2 - bw / 2, by = 60;   // V11.90: grows with the Text size setting
        c.save(); c.globalAlpha = a;
        c.fillStyle = 'rgba(24,14,28,.92)'; c.strokeStyle = 'rgba(239,183,201,.7)'; c.lineWidth = 2;
        c.beginPath(); c.roundRect ? c.roundRect(bx, by, bw, bh, 16) : c.rect(bx, by, bw, bh); c.fill(); c.stroke();
        const icon = ICONS[banner.kind];
        if (icon && icon.complete && icon.naturalWidth) c.drawImage(icon, bx + 26, by + 12, 106, 106);   // Scarlett's item icons
        else if (banner.kind) drawItem(c, banner.kind, bx + 80, by + 92, 1, now);
        c.fillStyle = '#f3c6d6'; c.font = '700 28px "Cormorant Garamond", Georgia, serif'; c.textAlign = 'left';
        c.fillText(banner.title, bx + 160, by + 48 * k);
        c.fillStyle = '#fbeef6'; c.font = '600 19px "Cormorant Garamond", Georgia, serif';
        const words = banner.text.split(' '); let line = '', ly = by + 80 * k;
        for (const w of words) { if (c.measureText(line + w).width > bw - 190) { c.fillText(line, bx + 160, ly); line = ''; ly += 24 * k; } line += w + ' '; }
        c.fillText(line, bx + 160, ly);
        c.restore();
    }

    return {
        name: '', hitRange: 0, bodyGap: 0, background: arena, hurtRate: 1,
        passive: true,                          // nothing to punch, dodge-roll is off (right-click is the bow here)
        hidesOlly: () => clipKey() !== null,
        ollyAlpha,   // the clip has Olly in it
        untargetable: () => true,
        consumePunch: () => true,
        onDodge() {}, onHit() {},
        start(now) {
            phaseAt = now;
            api.setX(-400);   // the fight's enemy position is parked off-screen
            api.status("Sophia's gone. She's left a few things behind... click each one to pick it up.");
            if (!items.length) setPhase(cfg.practice ? 'practice' : 'tom', now);
        },
        ready() {}, die() { return 0; },
        update(dt, now) {
            sparks = sparks.filter(p => now - p.born < p.life);
            for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy = p.vy * .97 + 60 * dt; }
            const p = api.player();
            if (phase === 'pickups') {
                if (bowFx) {
                    api.setPlayerX?.(bowFx.x - 20);   // Olly picks the bow up and it changes into his (Scarlett's clip), or the placeholder spin until the clip loads
                    const clipOn = bowFx.clip && bowClip.data && bowClip.img.complete, len = clipOn ? bowClip.data.frames.length / bowClip.data.fps * 1000 : 1800;
                    const overdue = now0() - bowFx.realAt > len + 4000;   // V11.22: safety net on the real clock
                    if ((now - bowFx.at > len || overdue) && !bowFx.done) { bowFx.done = true; glitter(bowFx.x, floorY - 260, 40, now); api.give('bow'); banner = { at: now0(), kind: 'bow', title: "Olly's Bow", text: PICKUPS.bow.quip }; }
                    if (now - bowFx.at > len + 400 || now0() - bowFx.realAt > len + 5000) { bowFx = null; lastActReal = now0(); }
                    return;
                }
                if (basketFx) {   // V11.22: the basket opens the way Patricia's chest does: it wobbles, golden light pours out, then the REWARDS pop-up (tea first, then the essence), then Olly drinks the tea
                    const bt = now - basketFx.at;
                    if (basketFx.stage === 0 && bt > BASKET_OPEN_MS) { basketFx.stage = 1; basketFx.realAt = now0(); showBasketRewards(); }
                    return;
                }
                if (!items.every(it => it.got)) {   // V11.22: never leave the player on a screen with nothing to do
                    const idle = now0() - lastActReal, left = items.filter(it => !it.got);
                    if (idle > 15000 && now0() - hintedAt > 15000) { hintedAt = now0(); api.status(`Click the glowing ${left[0].kind === 'basket' ? 'basket' : 'bow'} on the grass to pick it up (or stand next to it and press E / the A button).`); }
                    // V11.79: the old "after 40 s Olly just takes it" is gone. It opened the basket on its own while Scarlett was still looking round (she had not clicked it). Now it only ever hints.
                    const pad = navigator.getGamepads?.()[0], padA = !!(pad && pad.buttons[0]?.pressed);
                    if ((takeKey || (padA && !padAWas)) && !bowFx && !basketFx) {   // keyboard E or Enter, or controller A takes the item Olly is standing next to (controller players have no mouse)
                        const near = left.find(it => Math.abs(p.x - it.x) < 220);
                        if (near) near.clicked = true; else api.status('Walk up to it first, then press the button.');
                    }
                    padAWas = padA; takeKey = false;
                }
                for (const it of items) {
                    if (it.got || !it.clicked) continue;
                    lastActReal = now0();
                    it.got = true;
                    api.sfx('pickup', 1);
                    glitter(it.x, floorY - 40, 18, now);
                    if (it.kind === 'bow') { bowFx = { at: now, realAt: now0(), x: it.x, clip: !!cfg.bowClip }; api.setPlayerX?.(it.x - 20); api.status('Olly picks the bow up... and it starts to glow.'); }
                    else if (it.kind === 'basket') { basketFx = { at: now, x: it.x, stage: 0 }; api.sfx('chest-open', 1); api.status('You open the basket...'); }
                    else { api.give(it.kind); banner = { at: now0(), kind: it.kind, title: PICKUPS[it.kind]?.name || it.kind, text: PICKUPS[it.kind]?.quip || '' }; }
                }
                if (!bowFx && !basketFx && items.every(it => it.got) && (!banner || now0() - banner.at > 2600)) setPhase(cfg.holdClip && holdClip.data ? 'hold' : cfg.practice ? 'practice' : 'tom', now);
                return;
            }
            if (phase === 'hold') {
                const D = holdClip.data;
                api.setPlayerX?.(holdX);
                if (D && (now - phaseAt > D.frames.length / D.fps * 1000 + 900 || now0() - phaseReal > D.frames.length / D.fps * 1000 + 5000)) setPhase(cfg.practice ? 'practice' : 'tom', now);
                return;
            }
            if (phase === 'practice') {
                tutTick();   // V11.84: the bow tutorial banner
                // controller: LT = aim with the left stick, RT = draw, let go of RT to shoot
                const gp = navigator.getGamepads?.()[0];
                if (gp) {
                    const lt = (gp.buttons[6]?.value || 0) > .4, rt = (gp.buttons[7]?.value || 0) > .4;
                    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
                    if (lt || rt) {
                        const o = chest();
                        if (Math.hypot(ax, ay) > .3) padAim = Math.atan2(ay, ax);
                        const ang = padAim ?? -0.35;
                        aimX = o.x + Math.cos(ang) * 400; aimY = o.y + Math.sin(ang) * 400;
                    }
                    if (rt && !padRT) startDraw();          // RT pressed: start drawing
                    if (!rt && padRT && drawing) release(); // RT let go: shoot
                    padRT = rt;
                }
                for (const a of arrows) {
                    a.vy += 1100 * dt; a.x += a.vx * dt; a.y += a.vy * dt;
                    for (const t of targets) {
                        if (t.hit) continue;
                        const tx = t.x + Math.sin(Math.sin(now / 700 + t.x) * .06) * 150;   // matches the swing drawn in drawLantern
                        if (Math.hypot(a.x - tx, a.y - t.y) < 52) {
                            t.hit = true; t.hitAt = now; a.dead = true;
                            glitter(tx, t.y, 26, now); api.sfx('target-hit', .9);   // V11.74: Scarlett's wood impact (the old round-ok chime is gone)
                            const left = targets.filter(q => !q.hit).length;
                            api.status(left ? `Got one! ${left} to go.` : 'Not bad at all. Robin Hood would be mildly impressed.');
                        }
                    }
                }
                const pReal = now0() - phaseReal;   // V11.22: safety nets on the real clock - a hint after 45 s, and after 2.5 minutes Tom turns up anyway
                if (pReal > 45000 && now0() - hintedAt > 30000 && targets.some(t => !t.hit)) { hintedAt = now0(); api.status('Hold right-click (or LT) to draw the bow, aim at the bullseye on a hanging mushroom, let go to shoot.'); }
                if (pReal > 150000) { drawing = false; api.status("Tom has lost patience with your archery and is coming over."); setPhase(cfg.tom ? 'tom' : 'done', now); if (!cfg.tom) meetTom(); return; }
                arrows = arrows.filter(a => !a.dead && a.y < floorY + 40 && a.x > -100 && a.x < W + 100);
                if (targets.every(t => t.hit) && now - Math.max(...targets.map(t => t.hitAt)) > 1600) { drawing = false; setPhase(cfg.tom ? 'tom' : 'done', now); if (!cfg.tom) meetTom(); }
                return;
            }
            if (phase === 'tom' && tom) {
                const stopX = Math.min(W - 160, Math.max(p.x + 260, W * .7));
                if (!tom.arrived) {
                    tom.x = Math.max(stopX, tom.x - 95 * dt);
                    if (tom.x <= stopX + .5) { tom.arrived = true; tomArrivedReal = now0(); api.status('Tom shuffles over, looking unusually serious. Go and see what he wants.'); }
                } else if (Math.abs(p.x - tom.x) < 110) meetTom();
                // V11.79: no more "after 25 s Tom just starts talking" - his cutscene started by itself before Scarlett had gone over to him. Walking up to him or clicking him is the only trigger; the hint below nudges her.
                else if (now0() - tomArrivedReal > 10000 && now0() - hintedAt > 10000) { hintedAt = now0(); api.status('Walk over to Tom, or click him. He has something to say.'); }   // (hint repeats every 10 s)
            }
        },
        draw(c, now) {
            if (phase === 'pickups') {
                for (const it of items) {
                    if (it.got) continue;
                    const g = c.createRadialGradient(it.x, floorY - 20, 4, it.x, floorY - 20, 70);
                    g.addColorStop(0, `rgba(255,220,170,${.25 + .15 * Math.sin(now / 300 + it.x)})`); g.addColorStop(1, 'rgba(255,220,170,0)');
                    c.fillStyle = g; c.beginPath(); c.arc(it.x, floorY - 20, 70, 0, Math.PI * 2); c.fill();
                    drawItem(c, it.kind, it.x, floorY - 6, 1, now);
                }
                if (basketFx && basketFx.stage < 2) {   // V11.22: the basket opening, with the same pink-to-golden glow and light pouring out as Patricia's chest
                    const bt = now - basketFx.at, open = Math.min(1, bt / BASKET_OPEN_MS), glowK = Math.max(0, Math.min(1, (open - .3) / .5)), fy = floorY - 6, bx = basketFx.x;
                    const wob = Math.sin(bt / 55) * 3.5 * Math.min(1, bt / 400) * (1 - open * .6);
                    c.save(); c.globalCompositeOperation = 'lighter';
                    const g = c.createRadialGradient(bx, fy - 70, 10, bx, fy - 70, 90 + glowK * 260);
                    g.addColorStop(0, `rgba(255,214,120,${.2 + .5 * glowK})`); g.addColorStop(1, 'rgba(255,170,60,0)');
                    c.fillStyle = g; c.fillRect(bx - 400, fy - 450, 800, 560); c.restore();
                    drawItem(c, 'basket', bx + wob, fy - 10 * Math.sin(Math.min(1, bt / 300) * Math.PI) * (1 - open), 1 + .06 * glowK, now);
                    if (glowK > 0) for (let i = 0; i < 2; i++) glitter(bx + (Math.random() - .5) * 90, fy - 90, 1, now, '255,226,150');
                }
                if (bowFx && !bowOn()) {   // placeholder spin until Scarlett's clip has loaded
                    const t = Math.min(1, (now - bowFx.at) / 1800);
                    c.save(); c.translate(bowFx.x, floorY - 10 - 250 * Math.sin(t * Math.PI / 2)); c.rotate(t * Math.PI * 4);
                    const g = c.createRadialGradient(0, 0, 4, 0, 0, 90 + 60 * t); g.addColorStop(0, `rgba(255,230,170,${.4 + .5 * t})`); g.addColorStop(1, 'rgba(255,200,120,0)');
                    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 150, 0, Math.PI * 2); c.fill();
                    drawItem(c, 'bow', 0, 20, 1 + .3 * t, now);
                    c.restore();
                    if (t > .9) { c.save(); c.globalAlpha = (1 - t) * 8; c.fillStyle = '#fff'; c.fillRect(0, 0, W, api.H); c.restore(); }
                }
            }
            if (phase === 'practice') {
                for (const t of targets) if (!t.hit || now - t.hitAt < 400) drawLantern(c, t, now);
                for (const a of arrows) drawArrow(c, a.x, a.y, Math.atan2(a.vy, a.vx));
            }
            drawClipLayer(c, now);   // V11.22: whichever of his clips is up (or fading), cross-faded
            if (phase === 'practice' && shootOn() && api.player()) drawShootGuide(c);
            else if (phase === 'practice' && drawing && api.player()) {   // V11.79: fallback bow only while drawing; never on him at other times (nor while talking to Tom)
                c.save(); drawOllyBow(c, now); c.restore();
            }
            if (phase === 'tom' && tom && tomImg.complete && tomImg.naturalWidth) {
                // V11.85: Tom was drawn 118 px tall next to a 300 px Olly (39% of Olly), but on the map he is 38.75 px beside a 144 px Olly (27%). Same ratio as the map now: 300 x 0.269 = 81.
                const h = 81, w = h * tomImg.naturalWidth / tomImg.naturalHeight, bob = tom.arrived ? Math.sin(now / 400) * 3 : Math.abs(Math.sin(now / 140)) * -10;
                c.drawImage(tomImg, tom.x - w / 2, floorY - 10 - h + bob, w, h);
                if (tom.arrived) { c.save(); c.globalAlpha = .5 + .3 * Math.sin(now / 250); c.strokeStyle = '#ffd9e8'; c.lineWidth = 3; c.beginPath(); c.ellipse(tom.x, floorY - 6, 40, 9, 0, 0, Math.PI * 2); c.stroke(); c.restore(); }
            }
            for (const p of sparks) { const t = (now - p.born) / p.life; star(c, p.x, p.y, 4 + 6 * (1 - t), p.col, 1 - t); }
        },
        drawOver(c, now) { drawBanner(c, now); }
    };
}
