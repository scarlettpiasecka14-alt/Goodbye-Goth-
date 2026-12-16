// Goodbye Goth - V10.98: Heavy Attack practice is its own second screen (Scarlett's redesign): black background, Olly walks up
// to a gravestone drawn in code, you press Heavy, he swings and it cracks, shakes and crumbles into dust. Nothing to do with the real 60 s cooldown: that starts fresh.
import { actionForKey, hintHTML } from '../controls.js?v=11150';
import { playSfx } from '../audio.js?v=11150';

export function mountHeavyPractice(box, onDone) {
    box.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;width:100%;height:100%;';
    const prompt = document.createElement('div');
    prompt.style.cssText = 'color:#ffd9e8;font:italic 600 clamp(16px,2vw,22px) Georgia,serif;text-align:center;min-height:2.6em;';
    prompt.textContent = 'Olly spots a perfectly innocent gravestone...';
    const cv = document.createElement('canvas');
    cv.width = 960; cv.height = 440;
    cv.setAttribute('data-pad-heavy', '');   // the controller's Heavy button presses this (js/gamepad.js)
    cv.tabIndex = 0; cv.setAttribute('role', 'button'); cv.setAttribute('aria-label', 'Heavy attack the gravestone');
    cv.style.cssText = 'width:min(960px,94vw);height:auto;background:#000;outline:none;';
    box.append(prompt, cv);

    const mk = (src) => { const im = new Image(); im.src = src; return im; };
    const walk = Array.from({ length: 13 }, (_, i) => mk('assets/characters/olly-combat-walk/walk-' + String(i + 1).padStart(2, '0') + '.webp?v=10030'));
    const idle = mk('assets/characters/combat/olly-idle.webp?v=6513');
    const heavy = [0, 3, 4].map(i => mk('assets/characters/combat/olly-heavy-' + (i + 1) + '.webp?v=6511'));
    const HEAVY_MS = [130, 260, 230];
    const GROUND = 395, STONE_X = 760, STOP_X = 520, SPEED = 230;

    const c = cv.getContext('2d');
    let state = 'walk', t0 = performance.now(), ox = -140, raf = 0, done = false, hitAt = 0, heavyAt = 0, last = t0;
    const bits = [];
    const cracks = Array.from({ length: 6 }, (_, i) => {
        let x = 210 + (Math.random() - .5) * 40, y = 70 + i * 4; const pts = [[x, y]];
        for (let k = 0; k < 5; k++) { x += (Math.random() - .5) * 40; y += 18 + Math.random() * 12; pts.push([x, y]); }
        return pts;
    });
    const K = 1.35;   // the gravestone is drawn in a 420x230 space, scaled up and planted at STONE_X

    function stone(alpha, shake) {
        c.save(); c.translate(STONE_X - 210 * K + shake, GROUND - 205 * K); c.scale(K, K); c.globalAlpha = alpha;
        c.fillStyle = '#7a6a82'; c.strokeStyle = '#3a2f44'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(150, 205); c.lineTo(150, 90); c.arc(210, 90, 60, Math.PI, 0); c.lineTo(270, 205); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#3a3040'; c.font = '700 26px Georgia, serif'; c.textAlign = 'center'; c.fillText('R.I.P.', 210, 120);
        c.font = 'italic 13px Georgia, serif'; c.fillText('a perfectly innocent', 210, 145); c.fillText('gravestone', 210, 162);
        if (hitAt) { c.strokeStyle = '#1a1220'; c.lineWidth = 2; for (const pts of cracks) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } }
        c.restore();
    }
    function drawOlly(img, scale) {
        if (!img || !img.complete || !img.naturalWidth) return;
        const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
        c.drawImage(img, ox - w / 2, GROUND - h + 10, w, h);   // faces right
    }
    function frame(now) {
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        c.clearRect(0, 0, cv.width, cv.height);
        c.fillStyle = '#1a1320'; c.fillRect(40, GROUND + 8, cv.width - 80, 3);   // a thin ground line
        if (state === 'walk') {
            ox += SPEED * dt;
            if (ox >= STOP_X) { ox = STOP_X; state = 'ready'; prompt.innerHTML = 'Go on. Press ' + hintHTML('heavy') + ' to swing at it.'; cv.focus({ preventScroll: true }); }
        }
        if (!hitAt) stone(1, 0);
        else {
            const t = now - hitAt;
            if (t < 260) stone(1, Math.sin(t / 18) * 6 * (1 - t / 260));
            else if (t < 520) stone(1 - (t - 260) / 260, 0);
            for (const b of bits) {   // falling stone chunks and dust
                const s = t / 1000; const x = b.x + b.vx * s, y = Math.min(GROUND, b.y + b.vy * s + 520 * s * s);
                c.globalAlpha = Math.max(0, 1 - t / 1600); c.fillStyle = b.dust ? '#a59aa8' : '#5b4f5f';
                c.beginPath(); c.arc(x, y, b.r * (b.dust ? 1 + s * 2 : 1), 0, Math.PI * 2); c.fill();
            }
            c.globalAlpha = 1;
        }
        if (state === 'walk') drawOlly(walk[Math.floor((now - t0) / 1000 * 18) % walk.length], 300 / 693);
        else if (state === 'ready') drawOlly(idle, 300 / 1283);
        else {   // swing: wind-up, strike, follow-through
            const e = now - heavyAt; let acc = 0, i = 2;
            for (let k = 0; k < HEAVY_MS.length; k++) { acc += HEAVY_MS[k]; if (e < acc) { i = k; break; } }
            drawOlly(heavy[i], .8);
            if (!hitAt && e >= HEAVY_MS[0]) smashStone(now);
        }
        if (hitAt && now - hitAt > 1500 && !done) {
            done = true; state = 'ready';
            prompt.textContent = 'Very good. It had it coming. Your Heavy Attack is fully charged for the next fight.';
            onDone();
        }
        if (!done || now - hitAt < 1700) raf = requestAnimationFrame(frame);
    }
    function smashStone(now) {
        hitAt = now;
        playSfx('olly-heavy-attack', .9); setTimeout(() => playSfx('olly-thud', .7), 140);
        for (let i = 0; i < 26; i++) bits.push({ x: STONE_X - 70 + Math.random() * 140, y: GROUND - 200 + Math.random() * 190, vx: (Math.random() - .5) * 420, vy: -100 - Math.random() * 280, r: 4 + Math.random() * 9, dust: i % 3 === 0 });
    }
    function swing() {
        if (state !== 'ready' || heavyAt) return;
        state = 'swing'; heavyAt = performance.now();
        prompt.textContent = '';
    }
    const onKey = e => {
        if (!document.body.contains(cv)) { window.removeEventListener('keydown', onKey, true); return; }
        if (actionForKey(e.key) === 'heavy' && !e.repeat) { e.preventDefault(); e.stopPropagation(); swing(); }
    };
    window.addEventListener('keydown', onKey, true);
    cv.addEventListener('click', swing);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true); };
}
