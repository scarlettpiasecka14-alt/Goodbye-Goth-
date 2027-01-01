// Goodbye Goth V12.29 - the iPhone Zombie Goth's POP-UP ADS (Scarlett's idea, 1 Jan): they block the screen and Olly shoots them shut with his bow.
// Every ad has one tiny real X. Some also have a big friendly FAKE X: shooting that opens another ad. Hitting the advert anywhere else does nothing.
// They never cover the floor, so the warning rings can always be seen, there is a limit on how many can be up, and each one gives up by itself in the end.
// Controls (the same as Arabella's runes): mouse = hold left-click, aim, let go. Keyboard = hold F, move keys pick which X, let go. Controller = hold LT or RT, the stick picks, let go.
import { actionForKey } from '../controls.js?v=12290';

// Approved by Scarlett, 1 Jan. Each is [headline, small print, button, colours]
const ADS = [
    ['HOT GOTHS IN YOUR AREA', '(they want to kill you)', 'MEET THEM', ['#3a0820', '#ff3f7f']],
    ['You are the 1,000,000th visitor!', 'Claim your free coffin.', 'CLAIM', ['#10331f', '#4fe08a']],
    ['Doctors hate her!', 'Undead woman reveals one weird trick.', 'READ MORE', ['#1c2450', '#6f9bff']],
    ['Your free trial of LIVING has expired.', '', 'RENEW', ['#3b1a06', '#ff9a3c']],
    ['We value your privacy.', 'Accept all curses?', 'ACCEPT ALL', ['#2a1250', '#b07bff']]
];
// PROVISIONAL numbers: ad size, how close to the X an arrow has to land, how long an ad stays, how fast an arrow flies
const AW = 372, AH = 232, HIT = 27, LIFE = 20000, ARROW = 2100, MIN_PULL = 180, FULL_PULL = 480, COOL = 420;
const SLOTS = [[300, 120], [700, 96], [1120, 128], [500, 236], [930, 232], [720, 250]];   // middles of the ads (x, top): all end above y = 490, and the floor is at 635

export function createAds(api) {
    let ads = [], arrows = [], bits = [], order = [], seen = 0, listening = false, canvas = null;
    let drawing = false, drawStart = 0, lastShot = -1e9, by = null, aim = { x: 0, y: 0 }, pick = null, padOn = false, stick = false;
    const pc = () => performance.now(), chest = () => ({ x: api.playerX(), y: api.floorY - 165 });
    const open = () => ads.filter(a => !a.shut);
    // every X on screen that is not hidden under a newer ad
    const inside = (a, x, y) => Math.abs(x - a.x) < AW / 2 && y > a.y && y < a.y + AH;
    function crosses() {
        const list = open(), out = [];
        list.forEach((a, i) => { for (const x of a.xs) { const p = { ad: a, mark: x, x: a.x + x.dx, y: a.y + x.dy }; if (!list.slice(i + 1).some(b => inside(b, p.x, p.y))) out.push(p); } });
        return out;
    }
    const target = () => { const list = crosses(); return list.find(p => p.mark === pick) || list[0] || null; };
    // ---- aiming
    const toArena = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * api.W, y: (e.clientY - r.top) / r.height * api.H }; };
    function start(how) {
        if (drawing || !open().length || !api.canAct()) return;
        if (pc() - lastShot < COOL) return;
        drawing = true; drawStart = pc(); by = how; if (how !== 'mouse') { const o = chest(), list = crosses().sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x)); if (!list.some(p => p.mark === pick)) pick = list[0]?.mark || null; }
        api.sfx('sophia-bow-draw-split', .6, .85);
    }
    function loose() {
        if (!drawing) return; drawing = false;
        if (pc() - drawStart < MIN_PULL || !open().length || !api.canAct()) return;
        const o = chest(), t = by === 'mouse' ? aim : target(); if (!t) return;
        const d = Math.hypot(t.x - o.x, t.y - o.y) || 1; lastShot = pc();
        arrows.push({ x: o.x, y: o.y, tx: t.x, ty: t.y, vx: (t.x - o.x) / d, vy: (t.y - o.y) / d, left: d });
        api.sfx('sophia-arrow-release-split', .8, .85); api.sfx('olly-arrow-whoosh', .8);
    }
    // the next X in the direction he pressed
    function move(dx, dy) {
        const now = target(); if (!now) return;
        let best = null, score = 1e9;
        for (const p of crosses()) { if (p.mark === now.mark) continue; const ax = p.x - now.x, ay = p.y - now.y, along = ax * dx + ay * dy, side = Math.abs(ax * dy - ay * dx); if (along > 4 && along + side * 2 < score) { score = along + side * 2; best = p; } }
        if (best) { pick = best.mark; api.sfx('click', .25, 1.6); }
    }
    const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }, ARROWS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    const onKey = e => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.code === 'KeyF') start('key');
        else if (drawing && by === 'key') { const d = DIRS[ARROWS[e.key] || actionForKey(e.key)]; if (d) move(...d); }
    };
    const onKeyUp = e => { if (e.code === 'KeyF' && by === 'key') loose(); };
    const onDown = e => { if (e.button) return; aim = toArena(e); start('mouse'); }, onMove = e => { if (by === 'mouse') aim = toArena(e); }, onUp = e => { if (!e.button && by === 'mouse') { aim = toArena(e); loose(); } };
    function listen(on) {
        if (on === listening) return; listening = on;
        const f = on ? 'addEventListener' : 'removeEventListener';
        if (on) canvas = api.canvas();
        canvas?.[f]('mousedown', onDown); window[f]('mousemove', onMove); window[f]('mouseup', onUp); window[f]('keydown', onKey); window[f]('keyup', onKeyUp);
        drawing = false; if (on) padOn = true;   // a trigger that is already down has to be let go first
    }
    // ---- opening and shutting
    function spawn(now, near) {
        const used = open(), free = SLOTS.filter(s => !used.some(a => a.slot === s)); if (!free.length) return;
        const px = api.playerX(), hx = api.getX(), want = near ?? (Math.random() < .6 ? (px + hx) / 2 : Math.random() < .5 ? px : hx);   // mostly where he is looking
        const slot = free.sort((a, b) => Math.abs(a[0] - want) + Math.random() * 260 - Math.abs(b[0] - want) - Math.random() * 260)[0];
        if (!order.length) order = [...ADS].sort(() => Math.random() - .5);
        const corners = [[AW / 2 - 17, 17], [-AW / 2 + 17, 17], [AW / 2 - 17, AH - 17], [-AW / 2 + 17, AH - 17]], fake = seen > 0 && Math.random() < .55;   // never on the very first ad
        const real = fake ? corners[1 + Math.floor(Math.random() * 3)] : corners[Math.random() < .6 ? 0 : 1 + Math.floor(Math.random() * 3)];
        const xs = [{ dx: real[0], dy: real[1], real: true }]; if (fake) xs.push({ dx: corners[0][0] - 9, dy: corners[0][1] + 9, real: false });
        ads.push({ slot, x: slot[0] + (Math.random() - .5) * 40, y: slot[1] + (Math.random() - .5) * 16, art: order.pop(), xs, born: now, shut: 0, shake: -1e9 }); seen++;
        api.sfx('interact', .7, 1.3);
    }
    function shut(a, now) { a.shut = now; for (let i = 0; i < 12; i++) { const r = Math.random() * 6.28, v = 90 + Math.random() * 260; bits.push({ x: a.x + (Math.random() - .5) * AW, y: a.y + Math.random() * AH, vx: Math.cos(r) * v, vy: Math.sin(r) * v - 60, born: now, life: 380 + Math.random() * 320, s: 5 + Math.random() * 8, col: a.art[3][1] }); } }
    function land(w, now) {
        const hit = crosses().map(p => ({ p, d: Math.hypot(p.x - w.tx, p.y - w.ty) })).filter(o => o.d < HIT).sort((a, b) => a.d - b.d)[0];
        if (hit) {
            if (hit.p.mark.real) { shut(hit.p.ad, now); api.sfx('target-hit', .8); api.status(open().length ? 'Ad closed.' : 'He can see again.'); }
            else { hit.p.ad.xs = hit.p.ad.xs.filter(x => x.real); hit.p.ad.shake = now; api.sfx('wrong-buzz', .7); if (open().length < cap) spawn(now); api.status('That was not the X.'); }
            return;
        }
        const a = open().reverse().find(b => inside(b, w.tx, w.ty)); if (a) { a.shake = now; api.sfx('click', .6, .7); api.status('He has clicked on the advert.'); }
    }
    let cap = 3;
    return {
        any: () => open().length > 0, count: () => open().length, aiming: () => drawing,
        open(now, n, limit) { cap = limit; if (!open().length) pick = null; for (let i = 0; i < n && open().length < cap; i++) spawn(now + i * 130); listen(true); },
        clear() { ads = []; arrows = []; drawing = false; listen(false); },
        // test shortcuts (used by the scripted checks only)
        peek: () => crosses().map(p => ({ x: p.x, y: p.y, real: p.mark.real, picked: target()?.mark === p.mark })),
        update(dt, now) {
            const gp = listening && navigator.getGamepads?.()[0];
            if (gp) {
                const held = (gp.buttons[6]?.value || 0) > .4 || (gp.buttons[7]?.value || 0) > .4, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, far = Math.hypot(ax, ay);
                if (held && !padOn) start('pad'); if (!held && padOn && by === 'pad') loose(); padOn = held;
                if (drawing && by === 'pad' && far > .55 && !stick) { stick = true; Math.abs(ax) > Math.abs(ay) ? move(Math.sign(ax), 0) : move(0, Math.sign(ay)); }
                if (far < .35) stick = false;
            } else padOn = false;
            for (const a of ads) if (!a.shut && now - a.born > LIFE) a.shut = now;
            ads = ads.filter(a => !a.shut || now - a.shut < 180);
            for (const w of arrows) { const s = Math.min(w.left, ARROW * dt); w.x += w.vx * s; w.y += w.vy * s; w.left -= s; if (w.left <= 0) { w.dead = true; land(w, now); } }
            arrows = arrows.filter(w => !w.dead);
            for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 700 * dt; } bits = bits.filter(b => now - b.born < b.life);
            if (!ads.length && !arrows.length) listen(false);
        },
        draw(c, now) {
            for (const a of ads) drawAd(c, a, now);
            for (const b of bits) { c.save(); c.globalAlpha = 1 - (now - b.born) / b.life; c.fillStyle = b.col; c.fillRect(b.x, b.y, b.s, b.s); c.restore(); }
            if (drawing && open().length) {
                const o = chest(), t = by === 'mouse' ? aim : target(), pull = Math.min(1, (pc() - drawStart) / FULL_PULL);
                if (t) {
                    c.save(); c.globalAlpha = .4 + .5 * pull; c.strokeStyle = '#140a1e'; c.lineWidth = 6; c.beginPath(); c.arc(t.x, t.y, 20 + (1 - pull) * 16, 0, 6.283); c.stroke();
                    c.strokeStyle = '#ffe9b0'; c.lineWidth = 3; c.stroke(); c.setLineDash([4, 12]); c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(t.x, t.y); c.stroke(); c.restore();
                }
            }
            for (const w of arrows) { c.save(); c.translate(w.x, w.y); c.rotate(Math.atan2(w.vy, w.vx)); c.strokeStyle = '#ffe9b0'; c.lineWidth = 4; c.shadowColor = '#ffb347'; c.shadowBlur = 10; c.beginPath(); c.moveTo(-46, 0); c.lineTo(0, 0); c.stroke(); c.fillStyle = '#ffe9b0'; c.beginPath(); c.moveTo(10, 0); c.lineTo(-4, -6); c.lineTo(-4, 6); c.closePath(); c.fill(); c.restore(); }
        }
    };
    function wrap(c, text, width) { const out = []; for (const w of text.split(' ')) { const l = out[out.length - 1]; if (l && c.measureText(l + ' ' + w).width < width) out[out.length - 1] = l + ' ' + w; else out.push(w); } return out; }
    function drawAd(c, a, now) {
        const up = Math.max(0, Math.min(1, (now - a.born) / 170)), k = a.shut ? 1 - (now - a.shut) / 180 : .6 + .4 * up + .08 * Math.sin(up * Math.PI), j = now - a.shake < 260 ? Math.sin(now / 16) * 7 * (1 - (now - a.shake) / 260) : 0;
        if (k <= 0 || now < a.born) return;
        const [head, small, button, [dark, bright]] = a.art;
        c.save(); c.translate(a.x + j, a.y + AH / 2); c.scale(k, k); c.translate(0, -AH / 2);
        c.beginPath(); c.roundRect(-AW / 2, 0, AW, AH, 10); c.fillStyle = dark; c.fill(); c.lineWidth = 6; c.strokeStyle = '#0c0614'; c.stroke(); c.lineWidth = 2.5; c.strokeStyle = bright; c.stroke();
        c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '13px "Trebuchet MS", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Advert', 0, 18);
        c.fillStyle = bright; c.font = 'bold 29px "Trebuchet MS", Arial, sans-serif'; const lines = wrap(c, head, AW - 64), y0 = small ? 66 : 82;
        lines.forEach((l, i) => c.fillText(l, 0, y0 + i * 33));
        if (small) { c.fillStyle = '#fff'; c.font = '19px "Trebuchet MS", Arial, sans-serif'; wrap(c, small, AW - 60).forEach((l, i) => c.fillText(l, 0, y0 + lines.length * 33 + 2 + i * 23)); }
        c.fillStyle = bright; c.beginPath(); c.roundRect(-82, AH - 54, 164, 38, 19); c.fill(); c.fillStyle = '#0c0614'; c.font = 'bold 18px "Trebuchet MS", Arial, sans-serif'; c.fillText(button, 0, AH - 34);
        for (const x of a.xs) {
            c.save(); c.translate(x.dx, x.dy);
            if (x.real) { c.fillStyle = 'rgba(12,6,20,.55)'; c.fillRect(-10, -10, 20, 20); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-5, -5); c.lineTo(5, 5); c.moveTo(5, -5); c.lineTo(-5, 5); c.stroke(); }   // the real one: small, grey and easy to miss
            else { c.fillStyle = '#e8203f'; c.beginPath(); c.roundRect(-19, -19, 38, 38, 8); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(-9, -9); c.lineTo(9, 9); c.moveTo(9, -9); c.lineTo(-9, 9); c.stroke(); }   // the fake: big, red and helpful
            c.restore();
        }
        c.restore();
    }
}
