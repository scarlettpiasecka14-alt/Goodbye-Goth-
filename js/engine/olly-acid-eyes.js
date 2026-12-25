// V11.65: Olly's cartoon spiral eyes while Devil's Fingers' acid has got him (the 5-second "trip").
// Pure code, no new animation: two black-and-white spirals are drawn over his eyes on whatever picture of him is showing.
// Where the eyes are in each picture was measured by tools/measure_olly_eyes.py (olly-acid-eyes-data.js).
import { OLLY_EYES } from './olly-acid-eyes-data.js?v=12010';

// "assets/characters/combat/olly-hurt-3.webp?v=12010" -> "combat/olly-hurt-3" (folder + file name, no extension or ?v=)
export function ollyEyeKey(img) {
    const m = /([^/]+)\/([^/?]+?)\.\w+(\?|$)/.exec(img?.src || '');
    return m ? `${m[1]}/${m[2]}` : '';
}

// One spinning spiral eye: white disc, black rim, black spiral.
function spiralEye(c, x, y, r, spin) {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
    c.lineWidth = Math.max(1.2, r * .16); c.strokeStyle = '#0a0a0a';
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
    c.rotate(spin);
    c.lineWidth = Math.max(1, r * .15); c.lineCap = 'round';
    c.beginPath();
    const turns = 2.4, steps = 40;
    for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * turns * Math.PI * 2, rr = r * .82 * (i / steps);
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.stroke();
    c.restore();
}

// Draw the spirals over the picture `img`, which has just been drawn into the rectangle (x0, y0, w, h) of the (already flipped) canvas.
// k = 0..1 is how strongly the effect is on (it pops in and out at the ends of the trip). Returns false if this picture has no measured eyes.
export function drawAcidEyes(c, img, x0, y0, w, h, k, nowMs) {
    const eyes = OLLY_EYES[ollyEyeKey(img)];
    if (!eyes || k <= 0) return false;
    const spin = nowMs / 180;   // a little over one turn a second
    eyes.forEach(([ex, ey, er], i) => spiralEye(c, x0 + ex * w, y0 + ey * h, er * h * (.6 + .4 * k), i ? -spin : spin));
    return true;
}

// The dizzy sway: how far Olly leans (radians) and shuffles sideways (px) at this moment. k fades it in and out.
export function acidSway(nowMs, k) {
    return { tilt: Math.sin(nowMs / 210) * .055 * k, shift: Math.sin(nowMs / 330 + 1) * 7 * k };
}
