// Goodbye Goth - V10.75: Heavy Attack practice on its unlock screen (Scarlett's option A: the screen
// explains it, then you try it). A gravestone drawn in code; press Heavy (or click it) and it
// cracks, shakes and crumbles into dust. Nothing to do with the real 60 s cooldown: that starts fresh.
import { actionForKey, hintHTML } from '../controls.js?v=10880';
import { playSfx } from '../audio.js?v=10880';

export function mountHeavyPractice(box, beforeEl, onDone) {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:6px;';
    const prompt = document.createElement('div');
    prompt.style.cssText = 'color:#ffd9e8;font:italic 600 clamp(15px,1.8vw,19px) Georgia,serif;text-align:center;';
    prompt.innerHTML = 'Go on, try it. Press ' + hintHTML('heavy') + ' on this perfectly innocent gravestone.';
    const cv = document.createElement('canvas');
    cv.width = 420; cv.height = 230;
    cv.setAttribute('data-pad-heavy', '');   // the controller's Heavy button presses this (js/gamepad.js)
    cv.tabIndex = 0; cv.setAttribute('role', 'button'); cv.setAttribute('aria-label', 'Smash the gravestone');
    cv.style.cssText = 'width:min(420px,80vw);height:auto;cursor:pointer;border-radius:10px;';
    wrap.append(prompt, cv);
    box.insertBefore(wrap, beforeEl);

    const c = cv.getContext('2d');
    let hitAt = 0, raf = 0, done = false;
    const bits = [];
    // Hairline cracks, decided once so they don't flicker
    const cracks = Array.from({ length: 6 }, (_, i) => {
        let x = 210 + (Math.random() - .5) * 40, y = 70 + i * 4; const pts = [[x, y]];
        for (let k = 0; k < 5; k++) { x += (Math.random() - .5) * 40; y += 18 + Math.random() * 12; pts.push([x, y]); }
        return pts;
    });

    function stone(alpha, shake) {
        c.save(); c.globalAlpha = alpha; c.translate(shake, 0);
        c.fillStyle = '#5b4f5f'; c.strokeStyle = '#2a2230'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(150, 205); c.lineTo(150, 90); c.arc(210, 90, 60, Math.PI, 0); c.lineTo(270, 205); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#3a3040'; c.font = '700 26px Georgia, serif'; c.textAlign = 'center'; c.fillText('R.I.P.', 210, 120);
        c.font = 'italic 13px Georgia, serif'; c.fillText('a perfectly innocent', 210, 145); c.fillText('gravestone', 210, 162);
        if (hitAt) { c.strokeStyle = '#1a1220'; c.lineWidth = 2; for (const pts of cracks) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } }
        c.restore();
    }
    function frame(now) {
        c.clearRect(0, 0, cv.width, cv.height);
        c.fillStyle = '#2b1d2c'; c.fillRect(60, 205, 300, 8);   // the ground
        if (!hitAt) stone(1, 0);
        else {
            const t = now - hitAt;
            if (t < 260) stone(1, Math.sin(t / 18) * 6 * (1 - t / 260));
            else if (t < 520) stone(1 - (t - 260) / 260, 0);
            for (const b of bits) {   // falling stone chunks and dust
                const s = t / 1000; const x = b.x + b.vx * s, y = Math.min(205, b.y + b.vy * s + 420 * s * s);
                c.globalAlpha = Math.max(0, 1 - t / 1600); c.fillStyle = b.dust ? '#a59aa8' : '#5b4f5f';
                c.beginPath(); c.arc(x, y, b.r * (b.dust ? 1 + s * 2 : 1), 0, Math.PI * 2); c.fill();
            }
            c.globalAlpha = 1;
            if (t > 1600 && !done) {
                done = true;
                prompt.textContent = 'Very good. It had it coming. Your Heavy Attack is fully charged for the next fight.';
                onDone();
            }
        }
        if (!done || now - hitAt < 1700) raf = requestAnimationFrame(frame);
    }
    function smash() {
        if (hitAt) return;
        hitAt = performance.now();
        playSfx('olly-heavy-attack', .9); setTimeout(() => playSfx('olly-thud', .7), 140);
        for (let i = 0; i < 26; i++) bits.push({ x: 160 + Math.random() * 100, y: 80 + Math.random() * 110, vx: (Math.random() - .5) * 320, vy: -80 - Math.random() * 220, r: 3 + Math.random() * 7, dust: i % 3 === 0 });
    }
    const onKey = e => {
        if (!document.body.contains(cv)) { window.removeEventListener('keydown', onKey, true); return; }
        if (actionForKey(e.key) === 'heavy' && !e.repeat) { e.preventDefault(); e.stopPropagation(); smash(); }
    };
    window.addEventListener('keydown', onKey, true);
    cv.addEventListener('click', smash);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true); };
}
