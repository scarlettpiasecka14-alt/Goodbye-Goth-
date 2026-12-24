// Arabella's Protection Runes (Scarlett, 23 Dec): three glowing runes float round the arena and she cannot be hurt until Olly breaks all three.
// How a rune breaks (every way works, so nobody can get stuck):
//   * the BOW: mouse = hold left-click, aim with the mouse, let go.  Controller = hold LT or RT (the stick picks the rune), let go.  Keyboard = hold F (aims at the nearest rune), let go.
//   * a PUNCH: any punch (X / controller punch button) breaks the nearest rune if Olly is standing near it.
//   * the clock: after RUNE_MS the runes fizzle out by themselves.
// The arrows are straight (no drop), so they hit exactly where the aim points. All art here is code-drawn stand-ins.
export const RUNE_MS = 26000, PUNCH_REACH = 170, ARROW_SPEED = 1500, HIT_R = 50, MIN_PULL = .15, FULL_PULL_MS = 520;

export function createRunes(api) {
    let runes = [], arrows = [], sparks = [], onDone = null, activeSince = 0, until = 0;
    let drawing = false, drawStart = 0, aim = { x: 0, y: 0, src: 'auto' }, padAngle = null, padHeld = false, keyHeld = false, mouseHeld = false;
    let listening = false, canvas = null, lastShot = 0;
    const chest = () => ({ x: api.playerX(), y: api.floorY - 165 });
    const alive = () => runes.filter(r => !r.broken);

    function toLogical(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * api.W, y: (e.clientY - r.top) / r.height * api.H }; }
    const onDown = e => { if (e.button !== 0) return; const p = toLogical(e); aim = { x: p.x, y: p.y, src: 'mouse' }; mouseHeld = true; startDraw(); };
    const onMove = e => { if (!mouseHeld && aim.src !== 'mouse') return; const p = toLogical(e); aim.x = p.x; aim.y = p.y; };
    const onUp = e => { if (e.button !== 0 || !mouseHeld) return; mouseHeld = false; release(); };
    const onKeyDown = e => { if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey) { keyHeld = true; aim.src = 'auto'; startDraw(); } };
    const onKeyUp = e => { if (e.code === 'KeyF' && keyHeld) { keyHeld = false; release(); } };
    function listen(on) {
        if (on === listening) return;
        listening = on;
        if (on) {
            canvas = api.canvas?.();
            canvas?.addEventListener('mousedown', onDown); window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
            window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp);
        } else {
            canvas?.removeEventListener('mousedown', onDown); window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp);
            window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp);
            drawing = mouseHeld = keyHeld = padHeld = false;
        }
    }
    function burst(x, y, n, now) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 60 + Math.random() * 240; sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 50, born: now, life: 500 + Math.random() * 600, r: 2 + Math.random() * 3 }); } }
    function startDraw() { if (!active() || drawing) return; drawing = true; drawStart = performance.now(); api.sfx('sophia-bow-draw-split', .6, .85); }
    // the rune the shot should go for when the player is not aiming with a mouse: the stick's direction if it is held, otherwise the nearest rune
    function autoTarget() {
        const o = chest(), list = alive(); if (!list.length) return null;
        if (padAngle !== null) {
            let best = null, bd = 9;
            for (const r of list) { let d = Math.abs(Math.atan2(r.y - o.y, r.x - o.x) - padAngle); if (d > Math.PI) d = 2 * Math.PI - d; if (d < bd) { bd = d; best = r; } }
            return best;
        }
        return list.reduce((a, b) => Math.abs(a.x - o.x) <= Math.abs(b.x - o.x) ? a : b);
    }
    function release() {
        if (!drawing) return; drawing = false;
        const pull = Math.min(1, (performance.now() - drawStart) / FULL_PULL_MS);
        if (pull < MIN_PULL || !active()) return;
        const o = chest(); let tx = aim.x, ty = aim.y;
        if (aim.src === 'auto') { const t = autoTarget(); if (!t) return; tx = t.x; ty = t.y; }
        const a = Math.atan2(ty - o.y, tx - o.x);
        arrows.push({ x: o.x, y: o.y, vx: Math.cos(a) * ARROW_SPEED, vy: Math.sin(a) * ARROW_SPEED, ang: a, born: performance.now() });
        api.sfx('sophia-arrow-release-split', .8, .85); api.sfx('olly-arrow-whoosh', .8);
    }
    function breakRune(r, now) {
        r.broken = true; r.brokeAt = now; burst(r.x, r.y, 26, now); api.sfx('minigame-win', .5, 1.5); api.shake?.(.15);
        const left = alive().length;
        if (left === 0) { const cb = onDone; onDone = null; cb?.(now, 'broken'); }
        else api.status(left === 1 ? 'One rune left!' : `${left} runes left. She cannot be hurt until they are gone.`);
    }
    function active() { return runes.length > 0 && alive().length > 0; }

    return {
        active,
        list: () => runes,   // positions (used by the automated test)
        remaining: () => alive().length,
        // done(now, why) is called once: why = 'broken' (all three gone) or 'timeout'
        spawn(now, done) {
            const W = api.W, fl = api.floorY, slots = [.24, .5, .76].sort(() => Math.random() - .5);
            runes = slots.map((f, i) => ({ x: W * f + (Math.random() - .5) * 120, y: fl - (190 + Math.random() * 150), ph: Math.random() * 6, broken: false, brokeAt: 0 }));
            arrows = []; onDone = done; activeSince = now; until = now + RUNE_MS; padAngle = null;
            listen(true);
            api.sfx('chain-rattle', .5, .6);
            for (const r of runes) burst(r.x, r.y, 14, now);
        },
        // a punch near a rune breaks it (returns true when the punch was used up on a rune)
        punch(now) {
            if (!active()) return false;
            const px = api.playerX(), near = alive().filter(r => Math.abs(r.x - px) <= PUNCH_REACH).sort((a, b) => Math.abs(a.x - px) - Math.abs(b.x - px))[0];
            if (!near) return false;
            breakRune(near, now); return true;
        },
        cleanup() { listen(false); runes = []; arrows = []; onDone = null; },
        update(dt, now) {
            sparks = sparks.filter(s => now - s.born < s.life); for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 160 * dt; }
            if (!listening) return;
            // controller: LT or RT draws, the stick picks the rune, let go to shoot
            const gp = navigator.getGamepads?.()[0];
            if (gp) {
                const held = (gp.buttons[6]?.value || 0) > .4 || (gp.buttons[7]?.value || 0) > .4;
                const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
                padAngle = Math.hypot(ax, ay) > .45 ? Math.atan2(ay, ax) : null;
                if (held && !padHeld) { aim.src = 'auto'; startDraw(); }
                if (!held && padHeld) release();
                padHeld = held;
            }
            for (const a of arrows) {
                a.x += a.vx * dt; a.y += a.vy * dt;
                for (const r of runes) if (!r.broken && Math.hypot(a.x - r.x, a.y - r.y) < HIT_R) { breakRune(r, now); a.dead = true; break; }
                if (a.x < -50 || a.x > api.W + 50 || a.y < -50 || a.y > api.floorY + 60) a.dead = true;
            }
            arrows = arrows.filter(a => !a.dead);
            if (active() && now >= until) { const cb = onDone; onDone = null; listen(false); runes = []; arrows = []; cb?.(now, 'timeout'); }
            else if (!active() && runes.length && !arrows.length) { listen(false); runes = []; }
        },
        draw(c, now) {
            const t = now / 1000;
            for (const r of runes) {
                if (r.broken) continue;
                const y = r.y + Math.sin(t * 2 + r.ph) * 8, fade = Math.min(1, (until - now) / 2500), pulse = .8 + .2 * Math.sin(t * 6 + r.ph);
                c.save(); c.translate(r.x, y); c.globalAlpha = Math.max(.25, fade);
                c.globalCompositeOperation = 'lighter';
                const g = c.createRadialGradient(0, 0, 4, 0, 0, 62); g.addColorStop(0, `rgba(255,120,200,${.7 * pulse})`); g.addColorStop(.5, `rgba(170,40,220,${.35 * pulse})`); g.addColorStop(1, 'rgba(120,0,200,0)');
                c.fillStyle = g; c.beginPath(); c.arc(0, 0, 62, 0, 6.283); c.fill();
                c.globalCompositeOperation = 'source-over'; c.rotate(t * .8);
                c.lineWidth = 4; c.strokeStyle = '#ff7ad0'; c.shadowColor = '#d030ff'; c.shadowBlur = 14;
                c.beginPath(); c.arc(0, 0, 34, 0, 6.283); c.stroke();
                c.beginPath(); for (let i = 0; i < 3; i++) { const a = -1.5708 + i * 2.0944; c.lineTo(Math.cos(a) * 34, Math.sin(a) * 34); } c.closePath(); c.stroke();
                c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 12); c.moveTo(-10, 0); c.lineTo(10, 0); c.stroke();
                c.restore();
            }
            // arrows
            for (const a of arrows) { c.save(); c.translate(a.x, a.y); c.rotate(a.ang); c.strokeStyle = '#ffe9b0'; c.lineWidth = 4; c.shadowColor = '#ffb347'; c.shadowBlur = 10; c.beginPath(); c.moveTo(-46, 0); c.lineTo(0, 0); c.stroke(); c.fillStyle = '#ffe9b0'; c.beginPath(); c.moveTo(10, 0); c.lineTo(-4, -6); c.lineTo(-4, 6); c.closePath(); c.fill(); c.restore(); }
            // aim guide while the bow is drawn
            if (drawing && active()) {
                const o = chest(), pull = Math.min(1, (performance.now() - drawStart) / FULL_PULL_MS);
                let tx = aim.x, ty = aim.y, tr = null;
                if (aim.src === 'auto') { tr = autoTarget(); if (tr) { tx = tr.x; ty = tr.y; } }
                c.save(); c.globalAlpha = .35 + .5 * pull; c.strokeStyle = '#ffe9b0'; c.lineWidth = 3; c.setLineDash([4, 12]);
                c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(tx, ty); c.stroke(); c.setLineDash([]);
                c.beginPath(); c.arc(tx, ty, Math.max(1, 18 + (1 - pull) * 14), 0, 6.283); c.stroke(); c.restore();
            }
            c.save(); c.globalCompositeOperation = 'lighter';
            for (const s of sparks) { const q = (now - s.born) / s.life; c.fillStyle = `rgba(255,130,220,${.9 * (1 - q)})`; c.beginPath(); c.arc(s.x, s.y, Math.max(0, s.r * (1 - q * .5)), 0, 6.283); c.fill(); }
            c.restore();
        },
        // three small rune pips over her head (no numbers): lit = still standing
        drawPips(c, x, y, now) {
            if (!runes.length) return;
            c.save(); c.translate(x - 36, y);
            runes.forEach((r, i) => { c.beginPath(); c.arc(i * 36, 0, 11, 0, 6.283); c.fillStyle = r.broken ? 'rgba(60,40,70,.6)' : `rgba(255,110,210,${.7 + .3 * Math.sin(now / 160 + i)})`; c.shadowColor = '#d030ff'; c.shadowBlur = r.broken ? 0 : 12; c.fill(); });
            c.restore();
        }
    };
}
