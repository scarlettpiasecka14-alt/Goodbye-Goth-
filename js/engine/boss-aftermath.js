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

const PICKUPS = {
    bow: { name: "Sophia's Bow", quip: "It hums, flickers, and quietly decides it belongs to you now. Fairies are like that." },
    fairyDust: { name: "Sophia's Essence", quip: 'A pinch of concentrated chaos. Throw it in a fight and your enemy freezes solid. One use only.' },
    tea: { name: 'Immune System Tea', quip: "A wicker basket of something herbal and faintly smug. You drink the lot. Max HP is now 150." }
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
const holdClip = { img: new Image(), data: null, req: false };   // V11.03: Olly pulls the bow off his back and holds it up (Scarlett's frame pack)
const HOLD_K = .46;
// V11.03: Scarlett's bow-and-arrow frames (draw from the back = 0-18, aim and pull = 18-46, release = 54-60), built into a sprite sheet
const shootClip = { img: new Image(), data: null, req: false };
const SHOOT_READY = 18, SHOOT_FULL = 46, SHOOT_REL0 = 54, SHOOT_REL1 = 60;
const NOCK = [-32, -224], ARROW_LEN = 129;   // where the arrow sits (px from his feet, world scale) and how far the bow hand is along it
const ollyBowImg = new Image(); ollyBowImg.src = 'assets/items/olly-bow.webp';
const BOW_CLIP_K = .40;   // world px per clip px - sizes the clip's Olly to match the fight Olly

export function createBossAftermath(cfg, api) {
    arena.src || (arena.src = 'assets/arenas/cfg-arena.webp');
    if (cfg.tom?.sprite && !tomImg.src) tomImg.src = cfg.tom.sprite;
    if (cfg.shootClip && !shootClip.req) { shootClip.req = true; shootClip.img.src = cfg.shootClip + '.webp'; fetch(cfg.shootClip + '.json').then(r => r.json()).then(d => { shootClip.data = d; }).catch(() => {}); }
    if (cfg.holdClip && !holdClip.req) { holdClip.req = true; holdClip.img.src = cfg.holdClip + '.webp'; fetch(cfg.holdClip + '.json').then(r => r.json()).then(d => { holdClip.data = d; }).catch(() => {}); }
    if (cfg.bowClip && !bowClip.req) { bowClip.req = true; bowClip.img.src = cfg.bowClip + '.webp'; fetch(cfg.bowClip + '.json').then(r => r.json()).then(d => { bowClip.data = d; }).catch(() => {}); }
    const W = api.W, floorY = api.floorY;
    let holdX = 0, phase = 'pickups', phaseAt = 0, banner = null, sparks = [], bowFx = null, basketFx = null, ended = false;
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
        const p = toLogical(e); aimX = p.x; aimY = p.y;
        const hand = (phase === 'pickups' && !bowFx && !basketFx && !!itemAt(p)) || (phase === 'tom' && tom?.arrived && Math.abs(p.x - tom.x) < 80 && p.y > floorY - 170);   // hand cursor only on clickable things
        canvas.style.cursor = hand ? 'pointer' : '';
    };
    const onUp = e => { if (e.button === 0 || e.button === 2) release(); };
    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    function cleanup() {
        canvas.style.cursor = '';
        canvas.removeEventListener('mousedown', onDown);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
    }

    // -- helpers ------------------------------------------------------------------------------
    const now0 = () => performance.now();
    const shootOn = () => !!(shootClip.data && shootClip.img.complete && shootClip.data.frames.length > SHOOT_REL1);
    let shootIntroAt = 0, relAt = -1e9;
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
        phase = p; phaseAt = now;
        if (p === 'hold') { holdX = api.player().x; api.status('Olly takes the bow off his back...'); }
        if (p === 'practice') shootIntroAt = now0();
        if (p === 'practice') api.status('Bow practice! Hold right-click (or LT) to draw, aim at the bullseye on a hanging mushroom, let go to shoot.');
        if (p === 'tom') { tom = { x: W + 90, arrived: false }; api.status('Someone is shuffling over...'); }
    }
    function startDraw() { if (!drawing) { drawing = true; drawStart = now0(); api.sfx('olly-bow-draw', .7); } }
    function release() {
        if (!drawing) return;
        drawing = false;
        const pull = Math.min(1, (now0() - drawStart) / 900);
        if (pull < .12) return;   // a tap isn't a shot
        const o = shootOn() ? nockPoint() : chest(), ang = Math.atan2(aimY - o.y, aimX - o.x), sp = 900 + 900 * pull;
        relAt = now0();
        const ox = shootOn() ? o.x + Math.cos(ang) * ARROW_LEN : o.x, oy = shootOn() ? o.y + Math.sin(ang) * ARROW_LEN : o.y;
        arrows.push({ x: ox, y: oy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, born: now0() });
        api.sfx('olly-arrow-release', .8);
        api.sfx('olly-attack', .5, 1.4);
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
    function drawShooter(c) {   // Olly drawn from Scarlett's frames, tipped to follow where he's aiming
        const D = shootClip.data, p = api.player(), t = now0(), dir = aimX >= p.x ? 1 : -1, k = HOLD_K / D.scale;
        let fi;
        if (t - shootIntroAt < SHOOT_READY / 24 * 1000) fi = Math.floor((t - shootIntroAt) / 1000 * 24);      // taking the bow off his back
        else if (drawing) fi = SHOOT_READY + Math.min(1, (t - drawStart) / 900) * (SHOOT_FULL - SHOOT_READY);   // the string comes back as he holds
        else if (t - relAt < (SHOOT_REL1 - SHOOT_REL0 + 1) * 50) fi = SHOOT_REL0 + Math.floor((t - relAt) / 50);   // let go
        else fi = SHOOT_READY;
        fi = Math.max(0, Math.min(SHOOT_REL1, Math.floor(fi)));
        const f = D.frames[fi], fx = p.x, fy = floorY - 8 + (api.jumpOffset() || 0);
        const nx = fx + NOCK[0] * dir, ny = fy + NOCK[1];
        const th = Math.max(-.28, Math.min(.28, .5 * Math.atan2(aimY - ny, Math.abs(aimX - nx))));   // only a gentle lean - tipping the whole boy further looked odd
        c.save(); c.translate(nx, ny); c.rotate(dir * th); c.scale(dir, 1); c.translate(-(fx + NOCK[0]), -(fy + NOCK[1]));
        c.drawImage(shootClip.img, f[0], f[1], f[2], f[3], fx + f[4] * HOLD_K, fy + f[5] * HOLD_K, f[2] * k, f[3] * k);
        c.restore();
        if (drawing) {   // a short dotted guide while practising
            const pull = Math.min(1, (t - drawStart) / 900), sp = 900 + 900 * pull, ang = Math.atan2(aimY - ny, aimX - nx);
            let px = nx + Math.cos(ang) * ARROW_LEN, py = ny + Math.sin(ang) * ARROW_LEN, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp;
            c.save(); c.fillStyle = 'rgba(255,230,180,.55)';
            for (let i = 0; i < 12; i++) { const dt = .03; vy += 1100 * dt; px += vx * dt; py += vy * dt; if (i > 2) { c.beginPath(); c.arc(px, py, 3, 0, Math.PI * 2); c.fill(); } }
            c.restore();
        }
    }
    function drawOllyBow(c, now) {   // the bow in Olly's hands, pointed where he's aiming (until his bow animation exists)
        const o = chest(), ang = Math.atan2(aimY - o.y, aimX - o.x);
        const pull = drawing ? Math.min(1, (now0() - drawStart) / 900) : 0;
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
        const t = now - banner.at, life = banner.life || 3800;
        if (t > life) { banner = null; return; }
        const a = Math.min(1, t / 250, (life - t) / 400);
        const bw = 760, bh = 130, bx = W / 2 - bw / 2, by = 60;
        c.save(); c.globalAlpha = a;
        c.fillStyle = 'rgba(24,14,28,.92)'; c.strokeStyle = 'rgba(239,183,201,.7)'; c.lineWidth = 2;
        c.beginPath(); c.roundRect ? c.roundRect(bx, by, bw, bh, 16) : c.rect(bx, by, bw, bh); c.fill(); c.stroke();
        const icon = ICONS[banner.kind];
        if (icon && icon.complete && icon.naturalWidth) c.drawImage(icon, bx + 26, by + 12, 106, 106);   // Scarlett's item icons
        else if (banner.kind) drawItem(c, banner.kind, bx + 80, by + 92, 1, now);
        c.fillStyle = '#f3c6d6'; c.font = '700 28px "Cormorant Garamond", Georgia, serif'; c.textAlign = 'left';
        c.fillText(banner.title, bx + 160, by + 48);
        c.fillStyle = '#fbeef6'; c.font = '600 19px "Cormorant Garamond", Georgia, serif';
        const words = banner.text.split(' '); let line = '', ly = by + 80;
        for (const w of words) { if (c.measureText(line + w).width > bw - 190) { c.fillText(line, bx + 160, ly); line = ''; ly += 24; } line += w + ' '; }
        c.fillText(line, bx + 160, ly);
        c.restore();
    }

    return {
        name: '', hitRange: 0, bodyGap: 0, background: arena, hurtRate: 1,
        passive: true,                          // nothing to punch, dodge-roll is off (right-click is the bow here)
        hidesOlly: () => !!(bowFx && bowClip.data && bowClip.img.complete) || (phase === 'hold' && !!holdClip.data && holdClip.img.complete) || (phase === 'practice' && shootOn()),   // the clip has Olly in it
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
                    if (now - bowFx.at > len && !bowFx.done) { bowFx.done = true; glitter(bowFx.x, floorY - 260, 40, now); api.give('bow'); banner = { at: now, kind: 'bow', title: "Olly's Bow", text: PICKUPS.bow.quip }; }
                    if (now - bowFx.at > len + 400) bowFx = null;
                    return;
                }
                if (basketFx) {   // the basket: Sophia's essence goes in the backpack, then Olly drinks the tea (his drink animation) for the permanent HP upgrade
                    const bt = now - basketFx.at;
                    if (basketFx.stage === 0 && bt > 500) { basketFx.stage = 1; api.give('fairyDust'); banner = { at: now, kind: 'fairyDust', title: PICKUPS.fairyDust.name, text: PICKUPS.fairyDust.quip }; }
                    if (basketFx.stage === 1 && bt > 3500) { basketFx.stage = 2; api.status('Olly drinks the tea...'); api.drinkTea(() => { basketFx.stage = 3; basketFx.doneAt = now0(); banner = { at: performance.now(), kind: 'tea', title: PICKUPS.tea.name, text: PICKUPS.tea.quip }; }); }
                    if (basketFx.stage === 3) { basketFx = null; }
                    return;
                }
                for (const it of items) {
                    if (it.got || !it.clicked) continue;
                    it.got = true;
                    api.sfx('pickup', 1);
                    glitter(it.x, floorY - 40, 18, now);
                    if (it.kind === 'bow') { bowFx = { at: now, x: it.x, clip: !!cfg.bowClip }; api.setPlayerX?.(it.x - 20); api.status('Olly picks the bow up... and it starts to glow.'); }
                    else if (it.kind === 'basket') { basketFx = { at: now, x: it.x, stage: 0 }; api.status('You open the basket...'); }
                    else { api.give(it.kind); banner = { at: now, kind: it.kind, title: PICKUPS[it.kind]?.name || it.kind, text: PICKUPS[it.kind]?.quip || '' }; }
                }
                if (!bowFx && !basketFx && items.every(it => it.got) && (!banner || now - banner.at > 2600)) setPhase(cfg.holdClip && holdClip.data ? 'hold' : cfg.practice ? 'practice' : 'tom', now);
                return;
            }
            if (phase === 'hold') {
                const D = holdClip.data;
                api.setPlayerX?.(holdX);
                if (D && now - phaseAt > D.frames.length / D.fps * 1000 + 900) setPhase(cfg.practice ? 'practice' : 'tom', now);
                return;
            }
            if (phase === 'practice') {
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
                            glitter(tx, t.y, 26, now); api.sfx('target-hit', .9); api.sfx('round-ok', .9);
                            const left = targets.filter(q => !q.hit).length;
                            api.status(left ? `Got one! ${left} to go.` : 'Not bad at all. Robin Hood would be mildly impressed.');
                        }
                    }
                }
                arrows = arrows.filter(a => !a.dead && a.y < floorY + 40 && a.x > -100 && a.x < W + 100);
                if (targets.every(t => t.hit) && now - Math.max(...targets.map(t => t.hitAt)) > 1600) { drawing = false; setPhase(cfg.tom ? 'tom' : 'done', now); if (!cfg.tom) meetTom(); }
                return;
            }
            if (phase === 'tom' && tom) {
                const stopX = Math.min(W - 160, Math.max(p.x + 260, W * .7));
                if (!tom.arrived) {
                    tom.x = Math.max(stopX, tom.x - 95 * dt);
                    if (tom.x <= stopX + .5) { tom.arrived = true; api.status('Tom shuffles over, looking unusually serious. Go and see what he wants.'); }
                } else if (Math.abs(p.x - tom.x) < 110) meetTom();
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
                if (bowFx && bowFx.clip && bowClip.data && bowClip.img.complete) {   // Scarlett's clip, drawn where Olly stands
                    const D = bowClip.data, fi = Math.min(D.frames.length - 1, Math.floor((now - bowFx.at) / 1000 * D.fps)), f = D.frames[fi], k = BOW_CLIP_K / D.scale;
                    c.drawImage(bowClip.img, f[0], f[1], f[2], f[3], bowFx.x + f[4] * BOW_CLIP_K, floorY - 8 + f[5] * BOW_CLIP_K, f[2] * k, f[3] * k);
                } else if (bowFx) {
                    const t = Math.min(1, (now - bowFx.at) / 1800);
                    c.save(); c.translate(bowFx.x, floorY - 10 - 250 * Math.sin(t * Math.PI / 2)); c.rotate(t * Math.PI * 4);
                    const g = c.createRadialGradient(0, 0, 4, 0, 0, 90 + 60 * t); g.addColorStop(0, `rgba(255,230,170,${.4 + .5 * t})`); g.addColorStop(1, 'rgba(255,200,120,0)');
                    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 150, 0, Math.PI * 2); c.fill();
                    drawItem(c, 'bow', 0, 20, 1 + .3 * t, now);
                    c.restore();
                    if (t > .9) { c.save(); c.globalAlpha = (1 - t) * 8; c.fillStyle = '#fff'; c.fillRect(0, 0, W, api.H); c.restore(); }
                }
            }
            if (phase === 'hold' && holdClip.data && holdClip.img.complete) {
                const D = holdClip.data, fi = Math.min(D.frames.length - 1, Math.floor((now - phaseAt) / 1000 * D.fps)), f = D.frames[fi], k = HOLD_K / D.scale;
                c.drawImage(holdClip.img, f[0], f[1], f[2], f[3], holdX + f[4] * HOLD_K, floorY - 8 + f[5] * HOLD_K, f[2] * k, f[3] * k);
            }
            if (phase === 'practice') {
                for (const t of targets) if (!t.hit || now - t.hitAt < 400) drawLantern(c, t, now);
                for (const a of arrows) drawArrow(c, a.x, a.y, Math.atan2(a.vy, a.vx));
            }
            if (phase === 'practice' && shootOn() && api.player()) drawShooter(c);
            else if ((phase === 'practice' || phase === 'tom') && api.player()) drawOllyBow(c, now);
            if (phase === 'tom' && tom && tomImg.complete && tomImg.naturalWidth) {
                const h = 118, w = h * tomImg.naturalWidth / tomImg.naturalHeight, bob = tom.arrived ? Math.sin(now / 400) * 3 : Math.abs(Math.sin(now / 140)) * -10;
                c.drawImage(tomImg, tom.x - w / 2, floorY - 10 - h + bob, w, h);
                if (tom.arrived) { c.save(); c.globalAlpha = .5 + .3 * Math.sin(now / 250); c.strokeStyle = '#ffd9e8'; c.lineWidth = 3; c.beginPath(); c.ellipse(tom.x, floorY - 6, 40, 9, 0, 0, Math.PI * 2); c.stroke(); c.restore(); }
            }
            for (const p of sparks) { const t = (now - p.born) / p.life; star(c, p.x, p.y, 4 + 6 * (1 - t), p.col, 1 - t); }
        },
        drawOver(c, now) { drawBanner(c, now); }
    };
}
