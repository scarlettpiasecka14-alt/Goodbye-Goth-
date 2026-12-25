// Olly's bow in EVERY fight once he owns it (Scarlett, 25 Dec: "the bow should always be usable from now on", from Sophia onwards).
// Controls (the right mouse button is already the dodge roll in a fight, so it is not used here):
//   keyboard: hold F, let go to shoot.   controller: hold LT or RT, let go to shoot.
// Arabella's Protection Runes use the same keys and take the shot first (foe.bowBusy()).
export const BOW_COOLDOWN_MS = 1100, MIN_PULL_MS = 180, FULL_PULL_MS = 560, ARROW_SPEED = 1700, BOW_DMG_MIN = 3, BOW_DMG_MAX = 6;

export function createFightBow(api) {
    let drawing = false, drawStart = 0, keyHeld = false, padHeld = false, lastShot = 0, arrows = [], listening = false;
    const chest = () => ({ x: api.playerX(), y: api.floorY - 165 });
    const onKeyDown = e => { if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { keyHeld = true; start(); } };
    const onKeyUp = e => { if (e.code === 'KeyF' && keyHeld) { keyHeld = false; release(); } };
    function start() {
        if (drawing || !api.ready()) return;
        const now = performance.now();
        if (now - lastShot < BOW_COOLDOWN_MS) { api.status('The bow is still swinging back. ' + ((BOW_COOLDOWN_MS - (now - lastShot)) / 1000).toFixed(1) + 's.'); return; }
        drawing = true; drawStart = now; api.sfx('sophia-bow-draw-split', .6, .85);
    }
    function release() {
        if (!drawing) return; drawing = false;
        const now = performance.now(), held = now - drawStart;
        if (held < MIN_PULL_MS || !api.ready()) return;
        lastShot = now;
        const pull = Math.min(1, held / FULL_PULL_MS), o = chest(), dir = api.foeX() < o.x ? -1 : 1;
        arrows.push({ x: o.x, y: o.y, vx: dir * ARROW_SPEED, pull, born: now });
        api.sfx('sophia-arrow-release-split', .8, .85); api.sfx('olly-arrow-whoosh', .8);
    }
    return {
        listen(on) {
            if (on === listening) return; listening = on;
            if (on) { window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp); }
            else { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); drawing = keyHeld = padHeld = false; arrows = []; }
        },
        update(dt) {
            if (!listening) return;
            const gp = navigator.getGamepads?.()[0];
            if (gp) { const held = (gp.buttons[6]?.value || 0) > .4 || (gp.buttons[7]?.value || 0) > .4; if (held && !padHeld) start(); if (!held && padHeld) release(); padHeld = held; }
            for (const a of arrows) {
                a.x += a.vx * dt;
                if (Math.abs(a.x - api.foeX()) < 80) { a.dead = true; api.hit(Math.round(BOW_DMG_MIN + (BOW_DMG_MAX - BOW_DMG_MIN) * a.pull), a.x, a.y); }
                else if (a.x < -60 || a.x > api.W + 60) a.dead = true;
            }
            arrows = arrows.filter(a => !a.dead);
        },
        draw(c) {
            for (const a of arrows) {
                c.save(); c.translate(a.x, a.y); if (a.vx < 0) c.scale(-1, 1);
                c.strokeStyle = '#ffe9b0'; c.lineWidth = 4; c.shadowColor = '#ffb347'; c.shadowBlur = 10;
                c.beginPath(); c.moveTo(-46, 0); c.lineTo(0, 0); c.stroke();
                c.fillStyle = '#ffe9b0'; c.beginPath(); c.moveTo(10, 0); c.lineTo(-4, -6); c.lineTo(-4, 6); c.closePath(); c.fill(); c.restore();
            }
            if (drawing && api.ready()) {
                const o = chest(), pull = Math.min(1, (performance.now() - drawStart) / FULL_PULL_MS), dir = api.foeX() < o.x ? -1 : 1;
                c.save(); c.globalAlpha = .3 + .5 * pull; c.strokeStyle = '#ffe9b0'; c.lineWidth = 3; c.setLineDash([4, 12]);
                c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x + dir * (120 + 160 * pull), o.y); c.stroke(); c.restore();
            }
        }
    };
}
