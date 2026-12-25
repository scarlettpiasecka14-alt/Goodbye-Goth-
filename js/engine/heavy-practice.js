// Goodbye Goth - V11.22: Heavy Attack practice, now player-controlled. Black screen, a gravestone image (assets/props/gravestone.png,
// Scarlett's own flat image replaces the stand-in) and Olly. YOU walk him up to it (move keys / left stick / D-pad), then press Heavy:
// he swings and the stone shatters into grey shards (cut up in code) that fall, bounce and fade. Nothing to do with the real 60 s cooldown.
import { actionForKey, hintHTML } from '../controls.js?v=12000';
import { playSfx } from '../audio.js?v=12000';

const STONE_SRC = 'assets/props/gravestone.png?v=12000';

export function mountHeavyPractice(box, onDone) {
    box.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;width:100%;height:100%;';
    const prompt = document.createElement('div');
    prompt.style.cssText = 'color:#ffd9e8;font:italic 600 clamp(16px,2vw,22px) Georgia,serif;text-align:center;min-height:2.6em;';
    const cv = document.createElement('canvas');
    cv.width = 960; cv.height = 440;
    cv.setAttribute('data-pad-heavy', '');   // the controller's Heavy button presses this (js/gamepad.js)
    cv.tabIndex = 0; cv.setAttribute('role', 'button'); cv.setAttribute('aria-label', 'Heavy attack the gravestone');
    cv.style.cssText = 'width:min(960px,94vw);height:auto;background:#000;outline:none;';
    box.append(prompt, cv);

    const mk = (src) => { const im = new Image(); im.src = src; return im; };
    const walk = Array.from({ length: 13 }, (_, i) => mk('assets/characters/olly-combat-walk/walk-' + String(i + 1).padStart(2, '0') + '.webp?v=12000'));
    const idle = mk('assets/characters/combat/olly-idle.webp?v=12000');
    const heavy = [0, 3, 4].map(i => mk('assets/characters/combat/olly-heavy-' + (i + 1) + '.webp?v=12000'));
    const stoneImg = mk(STONE_SRC);
    let stoneFailed = false; stoneImg.addEventListener('error', () => { stoneFailed = true; });   // V11.92: only draw the code-made stand-in if the real picture truly failed to load
    const HEAVY_MS = [130, 260, 230];
    const GROUND = 395, STONE_X = 790, STONE_H = 300;   // the gravestone is scaled to 300 px tall and planted at STONE_X
    const MIN_X = 80, MAX_X = 580, REACH_X = 470;       // Olly can walk between MIN_X and MAX_X; from REACH_X onwards he is close enough to hit it
    const SPEED = 230;

    const c = cv.getContext('2d');
    let state = 'walk', ox = 110, facing = 1, walkPhase = 0, raf = 0, done = false, hitAt = 0, heavyAt = 0, last = performance.now();
    let shards = null, dust = [], promptKey = '';
    const keys = { left: false, right: false };

    function setPrompt(key, html) { if (key === promptKey) return; promptKey = key; prompt.innerHTML = html; }

    /* ---------- the gravestone, drawn from the image (or from code if the image is missing) ---------- */
    function stoneRect() {
        const ok = stoneImg.complete && stoneImg.naturalWidth;
        const ratio = ok ? stoneImg.naturalWidth / stoneImg.naturalHeight : 0.75;
        const h = STONE_H, w = h * ratio;
        return { x: STONE_X - w / 2, y: GROUND + 10 - h, w, h, ok };
    }
    function drawStone() {
        const r = stoneRect();
        if (r.ok) { c.drawImage(stoneImg, r.x, r.y, r.w, r.h); return; }
        if (!stoneFailed) return;   // V11.92: still loading - draw nothing for a moment instead of flashing the old grey stand-in gravestone first
        c.fillStyle = '#7a6a82'; c.strokeStyle = '#3a2f44'; c.lineWidth = 4;   // fallback if the image can't load
        c.beginPath(); c.moveTo(r.x, r.y + r.h); c.lineTo(r.x, r.y + r.w / 2); c.arc(r.x + r.w / 2, r.y + r.w / 2, r.w / 2, Math.PI, 0); c.lineTo(r.x + r.w, r.y + r.h); c.closePath(); c.fill(); c.stroke();
    }

    /* ---------- shatter: cut the image into triangles, throw them away from the hit ---------- */
    function buildShards() {
        const r = stoneRect(), COLS = 6, ROWS = 9;
        const iw = r.ok ? stoneImg.naturalWidth : 300, ih = r.ok ? stoneImg.naturalHeight : 400;
        let alpha = null;   // which parts of the image are actually stone (not see-through), so we don't make shards of empty air
        try {
            const oc = document.createElement('canvas'); oc.width = iw; oc.height = ih;
            const oc2 = oc.getContext('2d'); oc2.drawImage(stoneImg, 0, 0);
            alpha = oc2.getImageData(0, 0, iw, ih).data;
        } catch (e) { alpha = null; }
        const solid = (x, y) => !alpha || alpha[((Math.max(0, Math.min(ih - 1, y | 0))) * iw + Math.max(0, Math.min(iw - 1, x | 0))) * 4 + 3] > 40;
        const pts = [];   // a wobbly grid of points, so the pieces come out uneven like real broken stone
        for (let j = 0; j <= ROWS; j++) {
            pts.push([]);
            for (let i = 0; i <= COLS; i++) {
                const edge = i === 0 || j === 0 || i === COLS || j === ROWS;
                const jx = edge ? 0 : (Math.random() - .5) * (iw / COLS) * .7, jy = edge ? 0 : (Math.random() - .5) * (ih / ROWS) * .7;
                pts[j].push([i * iw / COLS + jx, j * ih / ROWS + jy]);
            }
        }
        const out = [], sc = r.w / iw;
        const hit = { x: r.x + r.w * .15, y: r.y + r.h * .45 };   // Olly hits the left side, so the stone flies away from there
        for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
            const a = pts[j][i], b = pts[j][i + 1], d = pts[j + 1][i], e = pts[j + 1][i + 1];
            for (const tri of (Math.random() < .5 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]])) {
                const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
                if (!solid(cx, cy)) continue;
                const px = r.x + cx * sc, py = r.y + cy * (r.h / ih);
                let dx = px - hit.x, dy = py - hit.y; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
                const power = 260 + Math.random() * 300;
                out.push({ tri, cx, cy, x: px, y: py, vx: dx * power + 120, vy: dy * power * .6 - 220 - Math.random() * 200, rot: 0, vr: (Math.random() - .5) * 9, bounced: 0 });
            }
        }
        shards = { list: out, sx: r.w / iw, sy: r.h / ih };
        for (let i = 0; i < 14; i++) dust.push({ x: r.x + Math.random() * r.w, y: r.y + r.h * (.3 + Math.random() * .7), vx: (Math.random() - .3) * 160, vy: -30 - Math.random() * 90, r: 10 + Math.random() * 18 });
    }
    function drawShards(t, dt) {
        const s = shards; if (!s) return;
        const fade = Math.max(0, Math.min(1, 1 - (t - 900) / 700));   // shards fade out between 0.9 s and 1.6 s
        for (const p of s.list) {
            p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
            const floor = GROUND + 8;
            if (p.y > floor) { p.y = floor; if (p.bounced < 2) { p.vy *= -.35; p.vx *= .6; p.vr *= .5; p.bounced++; } else { p.vy = 0; p.vx *= .8; p.vr = 0; } }
            if (fade <= 0) continue;
            c.save(); c.globalAlpha = fade; c.translate(p.x, p.y); c.rotate(p.rot); c.scale(s.sx, s.sy);
            c.beginPath(); p.tri.forEach(([x, y], i) => i ? c.lineTo(x - p.cx, y - p.cy) : c.moveTo(x - p.cx, y - p.cy)); c.closePath(); c.clip();
            if (stoneImg.complete && stoneImg.naturalWidth) c.drawImage(stoneImg, -p.cx, -p.cy);
            else { c.fillStyle = '#7a6a82'; c.fillRect(-300, -400, 600, 800); }
            c.restore();
        }
        for (const d of dust) {   // grey dust puffs that grow and fade
            d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= .97; d.vy *= .97;
            c.globalAlpha = Math.max(0, .28 * (1 - t / 900)); c.fillStyle = '#9a96a0';
            c.beginPath(); c.arc(d.x, d.y, d.r * (.6 + t / 900), 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = 1;
    }

    /* ---------- Olly ---------- */
    function drawOlly(img, scale) {
        if (!img || !img.complete || !img.naturalWidth) return;
        const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
        c.save(); c.translate(ox, 0); c.scale(facing, 1);   // the art faces right; scale(-1) turns him round when he walks left
        c.drawImage(img, -w / 2, GROUND - h + 10, w, h);
        c.restore();
    }
    function padDir() {   // the controller's left stick or D-pad, read straight here so it works on this screen
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        for (const p of pads) {
            if (!p || !p.connected) continue;
            const ax = p.axes[0] || 0;
            if (ax < -.4 || (p.buttons[14] && p.buttons[14].pressed)) return -1;
            if (ax > .4 || (p.buttons[15] && p.buttons[15].pressed)) return 1;
        }
        return 0;
    }
    function frame(now) {
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        c.clearRect(0, 0, cv.width, cv.height);
        c.save();
        if (hitAt && now - hitAt < 260) c.translate((Math.random() - .5) * 8 * (1 - (now - hitAt) / 260), (Math.random() - .5) * 8 * (1 - (now - hitAt) / 260));   // little screen shake on the hit
        c.fillStyle = '#1a1320'; c.fillRect(40, GROUND + 8, cv.width - 80, 3);   // a thin ground line

        let moving = false;
        if (state === 'walk') {
            const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) || padDir();
            if (dir) {
                facing = dir; moving = true;
                ox = Math.max(MIN_X, Math.min(MAX_X, ox + dir * SPEED * dt));
                walkPhase += dt * 18;
            }
            if (ox >= REACH_X) setPrompt('near', 'Close enough. Press ' + hintHTML('heavy') + ' to swing at it.');
            else setPrompt('far', 'Olly spots a perfectly innocent gravestone. Walk up to it with ' + hintHTML('move') + '.');
        }

        const t = hitAt ? now - hitAt : 0;
        if (!hitAt) drawStone(); else drawShards(t, dt);

        if (state === 'walk') {
            if (moving) drawOlly(walk[Math.floor(walkPhase) % walk.length], 300 / 693);
            else drawOlly(idle, 300 / 1283);
        } else if (state === 'swing') {   // swing: wind-up, strike, follow-through
            const e = now - heavyAt; let acc = 0, i = 2;
            for (let k = 0; k < HEAVY_MS.length; k++) { acc += HEAVY_MS[k]; if (e < acc) { i = k; break; } }
            drawOlly(heavy[i], .6);   // .6 = the same fixed scale the real fights use for these frames (level1.js OLLY_ANIMATIONS.heavy kScale); .8 made him swell
            if (!hitAt && e >= HEAVY_MS[0]) smashStone(now);
            if (e > acc + 120) state = 'after';
        } else drawOlly(idle, 300 / 1283);
        c.restore();

        if (hitAt && t > 1500 && !done) {
            done = true;
            prompt.textContent = 'Very good. It had it coming. Your Heavy Attack is fully charged for the next fight.';
            onDone();
        }
        if (!done || t < 1700) raf = requestAnimationFrame(frame);
    }
    function smashStone(now) {
        hitAt = now;
        buildShards();
        playSfx('olly-heavy-attack', .9); setTimeout(() => playSfx('olly-thud', .7), 140);
    }
    function swing() {
        if (state !== 'walk' || heavyAt) return;
        if (ox < REACH_X) { promptKey = ''; setPrompt('toofar', 'Too far away. Walk closer with ' + hintHTML('move') + ' first.'); return; }
        state = 'swing'; heavyAt = performance.now(); keys.left = keys.right = false;
        prompt.textContent = ''; promptKey = 'swung';
    }
    const onKey = e => {
        if (!document.body.contains(cv)) { window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKeyUp, true); return; }
        const act = actionForKey(e.key);
        if (act === 'heavy' && !e.repeat) { e.preventDefault(); e.stopPropagation(); swing(); }
        else if (act === 'left' || act === 'right') { e.preventDefault(); e.stopPropagation(); keys[act] = true; }
    };
    const onKeyUp = e => {
        const act = actionForKey(e.key);
        if (act === 'left' || act === 'right') keys[act] = false;
    };
    const onBlur = () => { keys.left = keys.right = false; };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    cv.addEventListener('click', swing);
    cv.focus({ preventScroll: true });
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKeyUp, true); window.removeEventListener('blur', onBlur); };
}
