/* Goodbye Goth - "100 Kisses", Level 4's relationship challenge (Scarlett's rules, 23 Dec).
   Ten kisses in each of ten places, in this order: cheek, cheek, forehead, eye, eye, nose, jaw, jaw, forehead, lips. Left and right do not matter,
   so two cheeks in a row are simply 20 cheek kisses on whichever side you like.
   - 5 hearts, no kiss counter on screen: the player does the counting.
   - A heart goes for: the wrong place, one kiss too many, or moving on too early. Timing never costs a heart, it only changes her face.
   - Out of hearts: she storms off. TRY AGAIN starts from the last finished ten, with 5 hearts.
   - Hints only after the same step has been missed twice (words, then a soft glow). After 3 fails: one easy round (the first 20 kisses, with the glow), which counts as passed.
   Mouse / touch, keyboard and controller all work (the controller sends the same keys, see gamepad.js).

   PICTURES (Scarlett's): assets/minigames/kisses/<name>.webp, 1672 x 941, nudged so the eyes, nose, lips and chin line up from face to face; kiss-mark is 256 x 256
   and puff is the little cloud beside the impatient face. love is saved for the hundredth kiss. ART_READY lists the pictures that exist; anything not listed is drawn
   by code. Storming off is a movement done here in code, with the furious face. If her face ever sits somewhere else in the art, only SPOTS needs new numbers. */
import { getBindings, isUsingPad } from '../controls.js?v=12040';
import { playSfx } from '../audio.js?v=12040';

const ART_READY = ['neutral', 'pleased', 'impatient', 'annoyed', 'furious', 'delighted', 'love', 'kiss-mark', 'puff'];
const ART_DIR = 'assets/minigames/kisses/';

const W = 1672, H = 941, HEARTS = 5, PER_STOP = 10, EASY_KISSES = 20;
// The order, with neighbours of the same kind joined together.
const ORDER = [['cheek', 20], ['forehead', 10], ['eye', 20], ['nose', 10], ['jaw', 20], ['forehead', 10], ['lips', 10]];
// Where each place is on the picture (x, y, half-width, half-height).
const SPOTS = [
    { zone: 'forehead', x: 872, y: 350, rx: 80, ry: 48 },
    { zone: 'eye', x: 775, y: 515, rx: 78, ry: 50 }, { zone: 'eye', x: 990, y: 492, rx: 78, ry: 50 },
    { zone: 'nose', x: 888, y: 578, rx: 36, ry: 40 },
    { zone: 'cheek', x: 762, y: 612, rx: 58, ry: 44 }, { zone: 'cheek', x: 1012, y: 592, rx: 58, ry: 44 },
    { zone: 'lips', x: 893, y: 645, rx: 66, ry: 34 },
    { zone: 'jaw', x: 806, y: 684, rx: 46, ry: 32 }, { zone: 'jaw', x: 978, y: 676, rx: 46, ry: 32 }
];
const PUFF = { x: 1130, y: 290 };   // the bottom left tip of the puff's tail
// Her lines. Not yet seen by Scarlett.
const LINES = {
    wrong: ['Not there.', 'Wrong place, mate.', 'Bold. Wrong, but bold.'],
    early: ['You have not finished there.', 'Is that it? Really?', 'Lazy.'],
    many: ['That was one too many.', 'Greedy.', 'Learn to count.'],
    storm: "Right, that's it. I'm off.",
    trouble: 'You seem to be having a bit of trouble. Have an easier one: just the first 20.'
};
const HINTS = { cheek: 'Not there. Think softer, and to the side.', forehead: 'Not there. Think higher.', eye: 'Not there. Somewhere that can see you coming.', nose: 'Not there. Dead centre.', jaw: 'Not there. Think lower, and to the side.', lips: 'Not there. Oh, come on.' };

const art = {};

export function createKisses() {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;';
    let host = null, raf = 0, last = 0;
    let fails = 0, saved = null;   // fails in a row, and the last finished ten: both survive TRY AGAIN and KEEP EXPLORING
    let step, count, hearts, misses, easy, phase, phaseT, marks, banner, bannerT, sinceKiss, lastGap, joy, shock, cursor, keysUsed, shake, puffT = 0;

    for (const n of ART_READY) if (!art[n]) { art[n] = new Image(); art[n].src = `${ART_DIR}${n}.webp?v=12040`; }
    const pic = n => (art[n]?.complete && art[n].naturalWidth ? art[n] : null);

    function reset() {
        easy = fails >= 3;
        ({ step, count } = !easy && saved ? saved : { step: 0, count: 0 });
        hearts = HEARTS; misses = 0; marks = []; banner = easy ? LINES.trouble : ''; bannerT = easy ? 6 : 0;
        phase = 'play'; phaseT = 0; sinceKiss = 0; lastGap = 1; joy = 0; shock = 0; shake = 0; cursor = 3; keysUsed = false;
    }
    const say = (t, secs = 2.4) => { banner = t; bannerT = secs; };
    const pick = list => list[Math.floor(Math.random() * list.length)];

    function loseHeart(line) {
        hearts--; misses++; shock = 1.4; shake = .35;
        playSfx('wrong-buzz');
        const due = count >= ORDER[step][1] ? ORDER[step + 1][0] : ORDER[step][0];   // the place she is waiting for
        say(misses >= 2 && line === 'wrong' ? HINTS[due] : pick(LINES[line]));
        if (hearts <= 0) { phase = 'storm'; phaseT = 0; say(LINES.storm, 5); }
    }
    function kiss(spot) {
        if (phase !== 'play' || !spot) return;
        const [zone, need] = ORDER[step], next = ORDER[step + 1]?.[0];
        lastGap = sinceKiss; sinceKiss = 0;
        marks.push({ x: spot.x + (Math.random() - .5) * spot.rx, y: spot.y + (Math.random() - .5) * spot.ry, a: (Math.random() - .5) * .7, t: 0 });
        playSfx('click', .7);
        if (count < need) {
            if (spot.zone !== zone) { loseHeart(spot.zone === next ? 'early' : 'wrong'); return; }
            count++;
        } else if (spot.zone === next) { step++; count = 1; joy = 1.3; misses = 0; }
        else { loseHeart(spot.zone === zone ? 'many' : 'wrong'); return; }
        if (!easy && count % PER_STOP === 0) saved = { step, count };   // the last finished ten
        if ((easy && count >= EASY_KISSES) || (step === ORDER.length - 1 && count >= ORDER[step][1])) { phase = 'won'; phaseT = 0; joy = 9; bannerT = 0; playSfx('minigame-win'); }
    }
    const spotAt = p => SPOTS.map(s => ({ s, d: ((p.x - s.x) / s.rx) ** 2 + ((p.y - s.y) / s.ry) ** 2 })).filter(o => o.d <= 1.25).sort((a, b) => a.d - b.d)[0]?.s;

    // Her face: hearts and events first, then the pace of the kissing.
    function mood() {
        if (phase === 'storm') return 'furious';
        if (phase === 'won') return easy ? 'delighted' : 'love';
        if (shock > 0) return hearts <= 1 ? 'furious' : 'annoyed';
        if (joy > 0) return 'delighted';
        if (sinceKiss > 6) return 'annoyed';
        if (sinceKiss > 3) return 'impatient';
        if (ORDER[step][0] === 'lips' && count > 0) return 'delighted';
        return count > 0 && lastGap < 1.6 ? 'pleased' : 'neutral';
    }

    // ---- drawing ----
    function heart(x, y, s, fill, line) {
        c.beginPath(); c.moveTo(x, y + s * .9);
        c.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .7, y - s * 1.3, x, y - s * .4);
        c.bezierCurveTo(x + s * .7, y - s * 1.3, x + s * 1.7, y - s * .2, x, y + s * .9);
        if (fill) { c.fillStyle = fill; c.fill(); }
        c.strokeStyle = line; c.lineWidth = 4; c.stroke();
    }
    // The impatient puff: grows out of its tail with a small bounce, then drifts gently.
    function puff() {
        const im = pic('puff'); if (!im) return;
        const q = Math.min(1, puffT / .35) - 1, size = Math.max(0, 1 + 2.7 * q ** 3 + 1.7 * q ** 2), w = im.naturalWidth * .78, h = im.naturalHeight * .78;
        c.save(); c.translate(PUFF.x + Math.sin(puffT * 2) * 3, PUFF.y - Math.sin(puffT * 1.6) * 5); c.scale(size, size); c.drawImage(im, 0, -h, w, h); c.restore();
    }
    function kissMark(m) {
        c.save(); c.translate(m.x, m.y); c.rotate(m.a); c.globalAlpha = Math.max(0, 1 - m.t / .7);   // gone in under a second, so they cannot be counted afterwards
        const im = pic('kiss-mark');
        if (im) c.drawImage(im, -42, -42, 84, 84);
        else {
            c.fillStyle = '#d3164f';
            c.beginPath(); c.moveTo(-36, 0); c.quadraticCurveTo(-16, -26, 0, -12); c.quadraticCurveTo(16, -26, 36, 0); c.quadraticCurveTo(0, -4, -36, 0); c.fill();
            c.beginPath(); c.moveTo(-33, 5); c.quadraticCurveTo(0, 0, 33, 5); c.quadraticCurveTo(0, 34, -33, 5); c.fill();
        }
        c.restore();
    }
    // Simple stand-in princess: brown hair, glasses, a small tiara. Same nine kissing places as the real art will have.
    function standInFace(m, t) {
        const dark = '#2b1520', cross = m === 'annoyed' || m === 'furious';
        c.lineCap = c.lineJoin = 'round';
        c.fillStyle = '#4a2a20'; c.beginPath(); c.ellipse(836, 520, 330, 410, 0, 0, 7); c.fill(); c.fillRect(520, 560, 632, 400);
        c.fillStyle = '#c98d68'; c.fillRect(766, 720, 140, 160);
        c.fillStyle = '#ef87aa'; c.beginPath(); c.ellipse(836, 960, 330, 120, 0, 0, 7); c.fill();
        c.fillStyle = m === 'furious' ? '#dc8f70' : '#d9a07a';
        c.beginPath(); c.moveTo(596, 420); c.bezierCurveTo(596, 120, 1076, 120, 1076, 420); c.bezierCurveTo(1076, 640, 960, 768, 836, 768); c.bezierCurveTo(712, 768, 596, 640, 596, 420); c.fill();
        c.fillStyle = '#4a2a20'; c.beginPath(); c.moveTo(588, 450); c.bezierCurveTo(600, 210, 760, 210, 850, 196); c.bezierCurveTo(960, 215, 1070, 230, 1084, 450); c.bezierCurveTo(1130, 90, 940, 70, 836, 76); c.bezierCurveTo(700, 70, 540, 120, 588, 450); c.fill();
        c.fillStyle = '#ffd6e4'; c.strokeStyle = '#d85f8b'; c.lineWidth = 5;
        c.beginPath(); c.moveTo(716, 128); c.lineTo(734, 44); c.lineTo(786, 92); c.lineTo(836, 22); c.lineTo(886, 92); c.lineTo(938, 44); c.lineTo(956, 128); c.quadraticCurveTo(836, 96, 716, 128); c.fill(); c.stroke();
        const blush = m === 'love' || m === 'delighted' ? .6 : m === 'pleased' ? .38 : .2;
        c.fillStyle = `rgba(235,80,120,${blush})`; for (const x of [690, 982]) { c.beginPath(); c.ellipse(x, 540, 58, 36, 0, 0, 7); c.fill(); }
        const shut = m === 'delighted' || m === 'love' || (t % 4) > 3.86;
        for (const s of [-1, 1]) {
            const x = 836 + s * 100;
            c.strokeStyle = dark; c.lineWidth = 9;
            if (shut) { c.beginPath(); c.arc(x, 428, 32, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
            else {
                const open = cross || m === 'impatient' ? 20 : 32;
                c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, 415, 40, open, 0, 0, 7); c.fill();
                c.fillStyle = '#5a321f'; c.beginPath(); c.ellipse(x + (m === 'impatient' ? 14 : 0), 415, 19, Math.min(22, open), 0, 0, 7); c.fill();
                c.beginPath(); c.moveTo(x - 42, 415); c.quadraticCurveTo(x, 415 - open * 1.7, x + 42, 415); c.stroke();
            }
            c.beginPath(); c.lineWidth = 11;
            if (cross) { c.moveTo(x + s * 52, 326); c.lineTo(x - s * 40, 358); }
            else if (m === 'impatient') { c.moveTo(x + s * 50, 346); c.lineTo(x - s * 40, 346); }
            else { c.moveTo(x + s * 52, 350); c.quadraticCurveTo(x, 318, x - s * 42, 342); }
            c.stroke();
            c.strokeStyle = '#1c1016'; c.lineWidth = 7; c.beginPath(); c.ellipse(x, 415, 78, 62, 0, 0, 7); c.stroke();
        }
        c.beginPath(); c.moveTo(814, 408); c.quadraticCurveTo(836, 396, 858, 408); c.stroke();
        c.strokeStyle = '#a5694a'; c.lineWidth = 7; c.beginPath(); c.moveTo(820, 512); c.quadraticCurveTo(836, 526, 854, 512); c.stroke();
        c.strokeStyle = '#a3123c'; c.fillStyle = '#c9285a'; c.lineWidth = 9; c.beginPath();
        if (m === 'delighted') { c.moveTo(784, 598); c.quadraticCurveTo(836, 612, 888, 598); c.quadraticCurveTo(836, 672, 784, 598); c.fill(); }
        else if (m === 'pleased' || m === 'love') { c.moveTo(790, 604); c.quadraticCurveTo(836, 640, 882, 604); }
        else if (cross) { c.moveTo(790, 626); c.quadraticCurveTo(836, 592, 882, 626); }
        else if (m === 'impatient') { c.moveTo(796, 616); c.lineTo(876, 608); }
        else { c.moveTo(796, 610); c.quadraticCurveTo(836, 622, 876, 610); }
        c.stroke();
    }
    function draw(t) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2), cw = canvas.clientWidth || 1280, ch = canvas.clientHeight || 720;
        if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
        const k = Math.min(cw / W, ch / H);
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#2a1428'; c.fillRect(0, 0, cw, ch);
        c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (cw - W * k) / 2, dpr * (ch - H * k) / 2);
        c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
        const m = mood(), fallback = { delighted: 'pleased', love: 'delighted', furious: 'annoyed' }[m];
        c.save();
        if (shake > 0) c.translate(Math.sin(t * 70) * 7 * shake / .35, 0);
        const im = pic(m) || (fallback && pic(fallback)) || pic('neutral');
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f6b8d0'); g.addColorStop(1, '#b56aa8'); c.fillStyle = g; c.fillRect(-20, 0, W + 40, H);
        c.save(); if (phase === 'storm') c.translate(Math.max(0, phaseT - .7) ** 2 * 900, 0);   // storming off: whichever face is showing slides out of view
        if (im) c.drawImage(im, 0, 0, W, H); else standInFace(m, t);
        if (m === 'impatient') puff();
        c.restore();
        if (phase === 'play' && (easy || misses >= 4)) {   // the soft glow
            const zone = count >= ORDER[step][1] ? ORDER[step + 1][0] : ORDER[step][0];
            for (const s of SPOTS) if (s.zone === zone) { c.save(); c.translate(s.x, s.y); c.scale(s.rx, s.ry); const g = c.createRadialGradient(0, 0, .1, 0, 0, 1.2); g.addColorStop(0, `rgba(255,240,170,${.5 + .15 * Math.sin(t * 3)})`); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1.2, 0, 7); c.fill(); c.restore(); }
        }
        marks.forEach(kissMark);
        if (keysUsed && phase === 'play') { const s = SPOTS[cursor]; c.strokeStyle = '#fff'; c.lineWidth = 5; c.setLineDash([16, 12]); c.lineDashOffset = -t * 24; c.beginPath(); c.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, 7); c.stroke(); c.setLineDash([]); }
        c.restore();
        for (let i = 0; i < HEARTS; i++) heart(W - 356 + i * 74, 56, 24, i < hearts ? '#e0245e' : 'rgba(30,10,24,.45)', '#fff0f5');
        c.textAlign = 'center'; c.textBaseline = 'middle';
        if (bannerT > 0 && banner) {
            c.font = 'italic 700 34px Georgia, serif'; const w = Math.min(W - 80, c.measureText(banner).width + 80);
            c.globalAlpha = Math.min(1, bannerT * 3); c.fillStyle = 'rgba(30,10,26,.86)'; c.strokeStyle = '#ef87aa'; c.lineWidth = 3;
            c.beginPath(); c.roundRect(W / 2 - w / 2, 812, w, 72, 20); c.fill(); c.stroke(); c.fillStyle = '#ffe9f1'; c.fillText(banner, W / 2, 849, w - 40); c.globalAlpha = 1;
        }
        c.fillStyle = 'rgba(30,10,26,.75)'; c.beginPath(); c.roundRect(EXIT.x, EXIT.y, EXIT.w, EXIT.h, 12); c.fill();
        c.fillStyle = '#ffe9f1'; c.font = '700 20px Georgia, serif'; c.fillText(isUsingPad() ? 'LEAVE (B)' : 'LEAVE (ESC)', EXIT.x + EXIT.w / 2, EXIT.y + EXIT.h / 2 + 1);
        c.font = '20px Georgia, serif'; c.fillStyle = 'rgba(30,10,26,.75)'; c.beginPath(); c.roundRect(24, H - 52, 560, 36, 10); c.fill();
        c.fillStyle = '#ffe9f1'; c.fillText(isUsingPad() ? 'Left stick: move   ·   A: kiss' : 'Click to kiss, or arrow keys to move and Space to kiss', 304, H - 33, 540);
        c.restore();
    }
    const EXIT = { x: 24, y: 24, w: 190, h: 48 };

    // ---- input ----
    function point(e) {
        const r = canvas.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H);
        return { x: (e.clientX - r.left - (r.width - W * k) / 2) / k, y: (e.clientY - r.top - (r.height - H * k) / 2) / k };
    }
    function onDown(e) {
        const p = point(e); keysUsed = false;
        if (p.x > EXIT.x && p.x < EXIT.x + EXIT.w && p.y > EXIT.y && p.y < EXIT.y + EXIT.h) { finish(false); return; }
        kiss(spotAt(p));   // a click on her hair or the background simply does nothing
    }
    function onMove(e) { const p = point(e); canvas.style.cursor = spotAt(p) || (p.x < EXIT.x + EXIT.w && p.y < EXIT.y + EXIT.h) ? 'pointer' : ''; }
    function onKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.gg-settings.open, .gg-cheat.open')) return;
        const k = String(e.key).toLowerCase(), b = getBindings();
        const dir = k === 'arrowleft' || k === b.left ? [-1, 0] : k === 'arrowright' || k === b.right ? [1, 0] : k === 'arrowup' || k === b.up ? [0, -1] : k === 'arrowdown' || k === b.down ? [0, 1] : null;
        if (dir) {
            const from = SPOTS[cursor]; let best = -1, score = Infinity;
            SPOTS.forEach((s, i) => { const along = (s.x - from.x) * dir[0] + (s.y - from.y) * dir[1], across = Math.abs((s.x - from.x) * dir[1]) + Math.abs((s.y - from.y) * dir[0]); if (i !== cursor && along > 20 && along + across * 1.6 < score) { score = along + across * 1.6; best = i; } });
            if (best >= 0 && keysUsed) cursor = best;
            keysUsed = true;
        } else if (k === 'enter' || k === ' ' || k === b.jump) { if (!e.repeat) { if (keysUsed) kiss(SPOTS[cursor]); keysUsed = true; } }   // the first press only shows where the marker is
        else if (k === 'escape' || k === b.dodge) finish(false);
        else return;
        e.preventDefault(); e.stopPropagation();
    }

    function tick(ts) {
        const t = ts / 1000, dt = last ? Math.min(.05, t - last) : 1 / 60; last = t;
        phaseT += dt; bannerT -= dt; puffT = mood() === 'impatient' ? puffT + dt : 0; joy -= dt; shock -= dt; shake -= dt;
        if (phase === 'play') sinceKiss += dt;
        marks.forEach(m => { m.t += dt; }); marks = marks.filter(m => m.t < .7);
        draw(t);
        if ((phase === 'storm' && phaseT > 2) || (phase === 'won' && phaseT > 2.6)) { finish(true); return; }
        raf = requestAnimationFrame(tick);
    }
    function finish(finished) {
        if (!host) return;
        const { overlay, onDone } = host; host = null;
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); window.removeEventListener('keydown', onKey, true);
        overlay.remove();
        const passed = finished && phase === 'won';
        if (passed) { fails = 0; saved = null; } else if (finished) fails++;
        onDone?.({ finished, passed });
    }
    return {
        run(onDone) {
            const overlay = document.createElement('div');
            overlay.id = 'kisses-overlay'; overlay.style.cssText = 'position:fixed;inset:0;z-index:10020;background:#2a1428;overflow:hidden;';
            overlay.appendChild(canvas); document.body.appendChild(overlay);
            host = { overlay, onDone };
            canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); window.addEventListener('keydown', onKey, true);
            last = 0; reset(); raf = requestAnimationFrame(tick);
        },
        stop: () => { if (host) { host.onDone = null; finish(false); } }
    };
}
