/* Goodbye Goth - THE FADING GUEST LIST (Level 3 curiosity, Main Club).
   A guest list lies on the club floor (the "before" picture is its map icon). Walk up, INSPECT it (click, or Enter / Space / E /
   the jump button / controller A): the list lifts off the floor and fills the screen, the club music dips, and for a while it is
   just an old handwritten list of names. Then, very slowly:
     1. the original names fade (purple wisps drift over the page)          -> guest-list-during.webp
     2. one name briefly writes itself in the wrong ink, then vanishes      (a quick, faint flicker on one line)
     3. the page settles on a completely different list, line by line       -> guest-list-after.webp
   Nothing flashes. Everything is a slow crossfade. Close it with Esc / Enter / Space / the CLOSE button (controller: A or B).
   After it has been seen, the map icon becomes the "after" list: the club has claimed whoever was on the first one.

   Three pictures from Scarlett in assets/items/guest-list/ (each 657 x 724, transparent). If they are missing, a plain
   parchment stand-in is drawn by code, so nothing breaks. All the timing lives in the T block below.
   level1.js owns the saving ('curio:guestList') and the journal entry. */

import { drawInspectPill } from './cemetery-bat.js?v=11960';
import { getVolumes } from '../audio.js?v=11960';

const DIR = 'assets/items/guest-list/';
const SRC = { before: DIR + 'guest-list-before.webp?v=11960', during: DIR + 'guest-list-during.webp?v=11960', after: DIR + 'guest-list-after.webp?v=11960' };
const ICON_H = 68;          // how tall the list is drawn on the club floor (world px)
const NOTICE_R = 170;       // how close Olly must stand to inspect it
const PW = 657, PH = 724;   // the pictures' size

// The seven names, as bands of the picture (centre y of each line; they are all the same height).
const ROW_Y = [245, 297, 351, 405, 458, 510, 565], ROW_HALF = 26, ROW_X = 120, ROW_W = 410;
const FLICKER_ROW = 3;      // the name that appears too early, then goes (the fourth line)

// Timeline in seconds. All slow on purpose: the horror is in realising what you are looking at.
const T = {   // V11.78: roughly 40% faster than before (Scarlett 21 Dec: "feels a bit slow"); the whole thing now takes about 10 seconds
    expand: 1.2,            // the list lifts and grows to fill the screen
    hold: 1.4,              // it sits there as the original list (nothing happens yet)
    fadeStart: 1.4, fadeEnd: 5.0,         // before -> during: original names fade, wisps appear
    writeStart: 5.6,        // new names start writing themselves in, line by line
    rowGap: 0.55, rowDur: 1.5,
    flickerAt: 6.0, flickerUp: .5, flickerDown: .9, flickerPeak: .5,   // the wrong name: up to 50% then gone
    wispsOutStart: 7.2, wispsOutEnd: 10.0,                              // the purple wisps and the last of the old paper settle
    done: 10.5              // fully settled: prompt shows, discovery counts
};
const CLOSE_EARLY_COUNTS_AFTER = 7.5;   // closing after this many seconds still counts as having seen it

const ready = im => im && im.complete && im.naturalWidth > 0;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = u => { u = clamp01(u); return u * u * (3 - 2 * u); };

let styled = false;
function addStyle() {
    if (styled) return; styled = true;
    const st = document.createElement('style');
    st.textContent = `.gg-gl{position:fixed;inset:0;z-index:5500;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(26,8,34,.9),rgba(4,1,8,.96));opacity:0;transition:opacity 1.2s ease;font-family:Georgia,serif;color:#f3d6e6}
.gg-gl.on{opacity:1}
.gg-gl canvas{height:min(84vh,calc(88vw*724/657));width:auto;aspect-ratio:657/724;transform:translateY(60px) scale(.5);transition:transform 1.6s cubic-bezier(.2,.7,.2,1);filter:drop-shadow(0 0 40px rgba(180,60,140,.35))}
.gg-gl.on canvas{transform:none}
.gg-gl .gg-gl-foot{height:44px;margin-top:10px;display:flex;align-items:center;gap:14px;opacity:0;transition:opacity 1.4s}
.gg-gl .gg-gl-foot.on{opacity:1}
.gg-gl .gg-gl-hint{font-size:13px;letter-spacing:.06em;opacity:.75;font-style:italic}
.gg-gl button{font:700 13px Georgia,serif;letter-spacing:.2em;padding:8px 20px;border-radius:18px;border:1.5px solid #ef87aa;background:rgba(24,10,34,.9);color:#ffd2e2;cursor:pointer}
.gg-gl button:focus-visible,.gg-gl button:hover{background:#4a1740}`;
    document.head.appendChild(st);
}


// V11.78: a pen-scribble sound made in code (no sound file needed yet). One short scratchy burst per line as it writes itself in.
// If Scarlett supplies a real recording later, swap the body of scribble() for playing that file.
let sAc = null, sNoise = null;
function scribble(durSec, strength = 1) {
    try {
        const v = getVolumes(), level = (v.master ?? 1) * (v.sfx ?? .8) * .11 * strength;
        if (level <= 0) return null;
        sAc = sAc || new (window.AudioContext || window.webkitAudioContext)();
        if (sAc.state === 'suspended') sAc.resume();
        if (!sNoise) { sNoise = sAc.createBuffer(1, sAc.sampleRate, sAc.sampleRate); const d = sNoise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
        const t0 = sAc.currentTime, src = sAc.createBufferSource(); src.buffer = sNoise; src.loop = true;
        const bp = sAc.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3600; bp.Q.value = 1.3;
        const g = sAc.createGain(); g.gain.setValueAtTime(0, t0);
        // pen strokes: a little scratchy swell every ~0.12 s, each slightly different in loudness and pitch
        for (let t = 0, n = 0; t < durSec; t += .08 + Math.random() * .1, n++) {
            const a = level * (.45 + Math.random() * .55) * Math.min(1, (durSec - t) / .25 + .3);
            g.gain.linearRampToValueAtTime(a, t0 + t + .03); g.gain.linearRampToValueAtTime(a * .15, t0 + t + .09);
            bp.frequency.setValueAtTime(3000 + Math.random() * 1800, t0 + t);
        }
        g.gain.linearRampToValueAtTime(0, t0 + durSec + .05);
        src.connect(bp); bp.connect(g); g.connect(sAc.destination);
        src.start(t0); src.stop(t0 + durSec + .1);
        return src;
    } catch (e) { return null; }
}

export function createGuestList({ x, y, onOpen, onClose, onDiscover, onMuffle }) {
    const img = {}; for (const k in SRC) { img[k] = new Image(); img[k].src = SRC[k]; }
    let discovered = false, hidden = false;   // hidden = the list has been lifted off the floor (overlay open)
    let el = null, cv = null, foot = null, t0 = 0, raf = 0, counted = false, openedAt = 0;
    let scribbles = [], scribbleSrc = [];   // timers for the pen sounds, and the sounds playing now (so closing the page cuts them off)

    // ---- the picture, composed for time t (seconds since the overlay opened) ---------------------
    function compose(g, t) {
        g.clearRect(0, 0, PW, PH);
        if (!ready(img.before) || !ready(img.during) || !ready(img.after)) { standIn(g, t); return; }
        // the original list, then it fades to the "during" picture (names thinning, wisps in)
        const f = smooth((t - T.fadeStart) / (T.fadeEnd - T.fadeStart));
        g.globalAlpha = 1; g.drawImage(img.before, 0, 0);
        if (f > 0) { g.globalAlpha = f; g.drawImage(img.during, 0, 0); }
        // the new names write themselves in, one line at a time, over the faded page
        const wispsOut = smooth((t - T.wispsOutStart) / (T.wispsOutEnd - T.wispsOutStart));
        if (t > T.flickerAt - .1) {
            // the page outside the lines (frame, wisps) slowly becomes the "after" picture's page
            g.save(); g.beginPath(); g.rect(0, 0, PW, PH);
            for (const cy of ROW_Y) g.rect(ROW_X, cy - ROW_HALF, ROW_W, ROW_HALF * 2);
            g.clip('evenodd'); g.globalAlpha = wispsOut; g.drawImage(img.after, 0, 0); g.restore();
            ROW_Y.forEach((cy, i) => {
                let a;
                if (i === FLICKER_ROW) {
                    // the wrong name: appears, then fades before it can be properly read; the real one comes in last
                    const u = t - T.flickerAt;
                    const flick = u < 0 ? 0 : u < T.flickerUp ? smooth(u / T.flickerUp) * T.flickerPeak : smooth(1 - (u - T.flickerUp) / T.flickerDown) * T.flickerPeak;
                    const late = smooth((t - (T.writeStart + 6 * T.rowGap)) / T.rowDur);
                    a = Math.max(flick, late);
                } else {
                    const order = i > FLICKER_ROW ? i - 1 : i;   // the flicker row is written last, so the others run 0..5
                    a = smooth((t - (T.writeStart + order * T.rowGap)) / T.rowDur);
                }
                if (a <= 0) return;
                g.save(); g.beginPath(); g.rect(ROW_X, cy - ROW_HALF, ROW_W, ROW_HALF * 2); g.clip();
                g.globalAlpha = a; g.drawImage(img.after, 0, 0); g.restore();
            });
        }
        g.globalAlpha = 1;
    }
    // Stand-in when the art is missing: a plain parchment with the title and some fading lines.
    function standIn(g, t) {
        g.fillStyle = '#c9a1ad'; g.beginPath(); g.roundRect(70, 40, PW - 140, PH - 80, 16); g.fill();
        g.strokeStyle = '#6b2552'; g.lineWidth = 10; g.stroke();
        g.fillStyle = '#4a1a38'; g.font = '700 46px Georgia'; g.textAlign = 'center'; g.fillText('Guest List', PW / 2, 150);
        const swap = smooth((t - T.fadeStart) / (T.fadeEnd - T.fadeStart + 8));
        g.font = 'italic 30px Georgia';
        ROW_Y.forEach((cy, i) => { g.globalAlpha = 1 - swap; g.fillText('Someone, ' + (i + 1), PW / 2, cy + 8); g.globalAlpha = swap; g.fillText('Someone else, ' + (i + 1), PW / 2, cy + 8); });
        g.globalAlpha = 1;
    }

    // ---- the full-screen overlay ----------------------------------------------------------------
    function open() {
        if (el) return;
        addStyle();
        el = document.createElement('div'); el.className = 'gg-gl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'The Fading Guest List');
        cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
        foot = document.createElement('div'); foot.className = 'gg-gl-foot';
        const hint = document.createElement('span'); hint.className = 'gg-gl-hint'; hint.textContent = 'Esc, Enter or Space to put it down. Controller: A or B.';
        const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'CLOSE'; btn.addEventListener('click', close);
        foot.append(hint, btn); el.append(cv, foot); document.body.appendChild(el);
        const g = cv.getContext('2d');
        hidden = true; counted = false; openedAt = performance.now(); t0 = openedAt;
        onOpen?.(); onMuffle?.(true);
        // the pen: one scribble as each new line starts writing (the odd line out writes at its own time, last)
        const lead = T.expand * .4 * 1000;
        [0, 1, 2, 3, 4, 5].forEach(i => scribbles.push(setTimeout(() => { const n = scribble(T.rowDur * .8); if (n) scribbleSrc.push(n); }, lead + (T.writeStart + i * T.rowGap) * 1000)));
        scribbles.push(setTimeout(() => { const n = scribble(T.rowDur * .8, .8); if (n) scribbleSrc.push(n); }, lead + (T.writeStart + 6 * T.rowGap) * 1000));
        requestAnimationFrame(() => requestAnimationFrame(() => el && el.classList.add('on')));
        const tick = () => {
            if (!el) return;
            const t = (performance.now() - t0) / 1000;
            compose(g, Math.max(0, t - T.expand * .4));   // a beat after the lift before anything on the page changes
            if (t > T.done && !counted) { counted = true; foot.classList.add('on'); onDiscover?.(); discovered = true; }
            else if (t > 2.5 && !foot.classList.contains('on') && !counted) foot.classList.add('on');   // the close button is always reachable, quietly
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        window.addEventListener('keydown', onKey, true);
        setTimeout(() => btn.focus({ preventScroll: true }), 400);
    }
    function onKey(e) {
        if (!el) return;
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e') { e.preventDefault(); e.stopPropagation(); if (performance.now() - openedAt > 500) close(); }
    }
    function close() {
        if (!el) return;
        const t = (performance.now() - t0) / 1000;
        if (!counted && t > CLOSE_EARLY_COUNTS_AFTER) { counted = true; discovered = true; onDiscover?.(); }
        cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true);
        scribbles.forEach(clearTimeout); scribbles = []; scribbleSrc.forEach(n => { try { n.stop(); } catch (e) {} }); scribbleSrc = [];
        const gone = el; el = null; gone.classList.remove('on'); setTimeout(() => gone.remove(), 1300);
        hidden = false; onMuffle?.(false); onClose?.();
    }

    // ---- the map icon ---------------------------------------------------------------------------
    function draw(ctx, canInspectNow, showPill = canInspectNow) {
        const im = discovered ? img.after : img.before;
        const w = ICON_H * PW / PH;
        if (!hidden) {
            const t = performance.now() / 1000;
            if (ready(im)) {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(x, y + 6, 4, x, y + 6, w * .8);
                gr.addColorStop(0, 'rgba(190,100,255,' + (.16 + .05 * Math.sin(t * 1.6)) + ')'); gr.addColorStop(1, 'rgba(120,40,200,0)');
                ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y + 6, w * .8, ICON_H * .5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.globalCompositeOperation = 'source-over';
                ctx.drawImage(im, x - w / 2, y - ICON_H / 2, w, ICON_H);
                ctx.restore();
            } else {   // art is coming: a little parchment drawn by code
                ctx.save(); ctx.fillStyle = '#c9a1ad'; ctx.strokeStyle = '#6b2552'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(x - w / 2, y - ICON_H / 2, w, ICON_H, 6); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#4a1a38'; ctx.font = '700 11px Georgia'; ctx.textAlign = 'center'; ctx.fillText('Guest List', x, y - 22);
                for (let i = 0; i < 4; i++) ctx.fillRect(x - w * .32, y - 8 + i * 11, w * .64, 1.5);
                ctx.restore();
            }
        }
        if (showPill && !hidden) drawInspectPill(ctx, x, y - ICON_H / 2 - 16);
    }

    return {
        draw, open, close,
        // 22 Dec: quiet teardown when the level is stopped while the list is open: no callbacks, no discovery, just remove it
        destroy() { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true); if (el) { el.remove(); el = null; } },
        isOpen: () => !!el,
        setDiscovered(v) { if (v) discovered = true; },
        canInspect(ox, oy) { return !el && Math.hypot(ox - x, oy - y) < NOTICE_R; },
        hit(px, py) { return Math.hypot(px - x, py - y) < ICON_H * .6; },
        x, y
    };
}
