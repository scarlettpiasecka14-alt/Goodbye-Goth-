/* Goodbye Goth - THE LAST WALTZ (Level 4 curiosity, on the path by the factory).
   A closed antique music box sits by the path. Walk up, INSPECT it (click, or Enter / Space / E / the jump button / controller A):
     1. the key winds itself, three twists                              (WIND)
     2. the lid slowly opens                                            (LID)
     3. Princess Scarlett appears on the platform, only now             (REVEAL)
     4. the waltz plays and she turns, 4 times round                    (MUSIC_*)
     5. the spring runs down: the tune and the turning slow, then stop
     6. silence. A little too long after, she turns once more by herself (LATE_*)
   Close it with Esc / Enter / Space / the CLOSE button (controller: A or B). It can be opened again as often as you like.

   Scarlett's art, cut into layers by tools/build_last_waltz_art.py and never redrawn; she and the box stay separate pictures. Her turn
   is Scarlett's Vidu clip, made into one seamless full turn of 144 pictures by tools/build_last_waltz_spin.py. When she stands still we show the
   original drawing, which is sharper. If the clip is missing, the four drawings (front, side, back, other side) are narrowed and swapped instead.
   The tune is assets/audio/music/last-waltz.mp3 (tools/build_last_waltz_music.py). All the timing lives in the block below.
   level1.js owns the saving ('curio:lastWaltz') and the journal entry. */

import { drawInspectPill } from './cemetery-bat.js?v=12330';
import { getVolumes } from '../audio.js?v=12330';

const DIR = 'assets/items/last-waltz/', V = '?v=12330';
const PICS = { closed: 'box-closed', body: 'box-body', lidIn: 'lid-inside', lidOut: 'lid-outside', key: 'key', views: 'princess-views', stand: 'stand' };
const SPIN = { files: ['princess-spin-1', 'princess-spin-2'], n: 144, cols: 12, w: 300, h: 374, toe: 371, scale: 1.013 };   // her turn: two sheets of 72 pictures
const ICON_W = 58;          // how wide the box is drawn on the map (world px)
const NOTICE_R = 150;       // how close Olly must stand to inspect it

// Timeline in seconds from opening.
const WIND = { at: .35, twist: .62, n: 3 };        // same numbers as the clicks in last-waltz-wind.mp3
const LID = { at: 2.5, dur: 2.3 };
const REVEAL = { at: 5.0, dur: 1.5 };
const MUSIC_AT = 6.2, MUSIC_SLOW = 20.3, MUSIC_END = 38.4;   // the last two are seconds INTO the tune: where it starts to slow, and where it has stopped
const TURNS = 4;                                   // whole turns during the tune (whole, so she ends facing us)
const LATE_AT = MUSIC_AT + MUSIC_END + 2.2, LATE_DUR = 5.2;  // the turn that should not happen
const DONE = LATE_AT + LATE_DUR + .4;
const CLOSE_EARLY_COUNTS_AFTER = MUSIC_AT + 6;     // closing after this many seconds still counts as having seen it
const MUSIC_LEVEL = .6, FX_LEVEL = .8;

// Where things are on the 900 x 880 box pictures.
const BW = 900, BH = 880, CX = 454, HINGE = 441, KEY_Y = 646, KEY_X = 779;
const FEET = { x: 454, y: 458 }, DOLL = .49;       // where her toes touch the stand, and how big she is drawn
const CELL = 500, CELL_H = 760, TOE = 758;         // one drawing of her on the sheet; TOE = the row of her toes
const SKIRT = [275, 455];                          // the rows of her skirt, which flares a little and lags behind the turn
const PX = 1.6;                                    // canvas pixels per picture pixel, so she stays sharp on a big screen

const ready = im => im && im.complete && im.naturalWidth > 0;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = u => { u = clamp01(u); return u * u * (3 - 2 * u); };

// How many whole turns she has made, t seconds in: steady with the tune, dying away as it slows, then the late one.
function turnsAt(t) {
    const m = t - MUSIC_AT, tail = MUSIC_END - MUSIC_SLOW, rate = TURNS / (MUSIC_SLOW + tail / 2 - .75);
    let a = 0;
    if (m > 0) a = m < 1.5 ? m * m / 3 : m < MUSIC_SLOW ? m - .75 : MUSIC_SLOW - .75 + tail / 2 * (1 - (1 - clamp01((m - MUSIC_SLOW) / tail)) ** 2);
    a *= rate;
    if (t > LATE_AT) a += smooth((t - LATE_AT) / LATE_DUR);
    return a;
}

let styled = false;
function addStyle() {
    if (styled) return; styled = true;
    const st = document.createElement('style');
    st.textContent = `.gg-lw{position:fixed;inset:0;z-index:5500;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(58,16,44,.9),rgba(8,2,10,.97));opacity:0;transition:opacity 1.2s ease;font-family:Georgia,serif;color:#f3d6e6}
.gg-lw.on{opacity:1}
.gg-lw canvas{height:min(84vh,calc(88vw*880/900));width:auto;aspect-ratio:900/880;transform:translateY(60px) scale(.5);transition:transform 1.6s cubic-bezier(.2,.7,.2,1);filter:drop-shadow(0 0 40px rgba(230,120,170,.28))}
.gg-lw.on canvas{transform:none}
.gg-lw .gg-lw-foot{height:44px;margin-top:10px;display:flex;align-items:center;gap:14px;opacity:0;transition:opacity 1.4s}
.gg-lw .gg-lw-foot.on{opacity:1}
.gg-lw .gg-lw-hint{font-size:13px;letter-spacing:.06em;opacity:.75;font-style:italic}
.gg-lw button{font:700 13px Georgia,serif;letter-spacing:.2em;padding:8px 20px;border-radius:18px;border:1.5px solid #ef87aa;background:rgba(24,10,34,.9);color:#ffd2e2;cursor:pointer}
.gg-lw button:focus-visible,.gg-lw button:hover{background:#4a1740}`;
    document.head.appendChild(st);
}

export function createLastWaltz({ x, y, onOpen, onClose, onDiscover, onHush }) {
    const icon = new Image(); icon.src = DIR + 'music-box.webp' + V;
    const img = {}, spin = [];             // the big layers load the first time Olly comes near, not with the level
    let el = null, cv = null, foot = null, raf = 0, counted = false, openedAt = 0, clock = 0, last = 0, tune = null, wind = null, tuneOn = false;
    function load() {
        if (img.closed) return;
        for (const k in PICS) { img[k] = new Image(); img[k].src = DIR + PICS[k] + '.webp' + V; }
        SPIN.files.forEach((f, i) => { spin[i] = new Image(); spin[i].src = DIR + f + '.webp' + V; });
        tune = new Audio('assets/audio/music/last-waltz.mp3' + V); wind = new Audio('assets/audio/sfx/last-waltz-wind.mp3' + V);
        tune.preload = wind.preload = 'auto';
    }

    // ---- drawing ------------------------------------------------------------------------------------
    // The lid swings on its back hinge. k says how high its front edge is: below 0 it is nearer to us than the hinge (shut), 0 is edge-on, 1 is wide open.
    const lidShape = n => 230 - 185 * Math.max(0, 1 - n ** 2.6) ** (1 / 2.6);   // the outline of the open lid's top: n = 0 in the middle, 1 at the sides
    function drawLid(g, u) {
        const shut = -.32, ang = shut + (Math.PI / 2 - shut) * u, k = Math.sin(ang), kShut = Math.sin(shut);
        // The outside: as it tips back we see less and less of it above the front edge, until the inside hides it.
        const tall = k < 0 ? .5 + .5 * k / kShut : .5 * Math.max(0, Math.cos(ang * 1.2)), wide = 1 - .1 * smooth(Math.max(0, k) * 1.6), step = 2;
        if (tall > .07) for (let px = 132; px < 776; px += step) {
            const n = Math.min(1, Math.abs(px + step / 2 - CX) / 318), edge = 590 - 42 * n ** 3.2;       // edge = its front edge in the shut picture
            const to = k < 0 ? HINGE + (edge - HINGE) * k / kShut : HINGE - (HINGE - lidShape(n)) * k + 12 * Math.min(1, k * 4);
            g.drawImage(img.lidOut, px, 310, step, 290, CX + (px - CX) * wide, to - (edge - 310) * tall, step * wide + .5, 290 * tall);
        }
        if (k > 0) g.drawImage(img.lidIn, 0, 0, BW, HINGE, 0, HINGE * (1 - k), BW, HINGE * k);
    }
    // Her, at a given number of turns. Each drawing covers a quarter turn; it narrows towards the swap, and the swap itself is a very quick blend.
    function drawDoll(g, turns, speed, t) {
        const q = ((turns % 1) + 1) % 1 * 4, view = Math.round(q) % 4, off = q - Math.round(q);    // off: -0.5 to 0.5 of a quarter
        const blend = .07, next = off > .5 - blend ? 1 : off < -.5 + blend ? -1 : 0;
        const one = (v, o, alpha) => {
            const wide = Math.cos(o * Math.PI / 2), lean = Math.sin(o * Math.PI / 2);
            g.globalAlpha = alpha;
            const strip = (y0, y1, sx, dx) => g.drawImage(img.views, v * CELL, y0, CELL, y1 - y0, FEET.x + (dx - CELL / 2 * sx) * DOLL, FEET.y + (y0 - TOE) * DOLL, CELL * sx * DOLL, (y1 - y0) * DOLL + .35);
            strip(0, SKIRT[0], wide, 0);
            for (let r = SKIRT[0]; r < SKIRT[1]; r += 4) {
                const w = Math.sin(Math.PI * (r - SKIRT[0]) / (SKIRT[1] - SKIRT[0])) ** 1.5;
                strip(r, r + 4, wide * (1 + w * (.05 * speed + .008 * Math.sin(t * 2.1))), -w * speed * (5 + 2 * Math.sin(t * 3.1 + r * .03)) * (1 - Math.abs(lean) * .4));
            }
            strip(SKIRT[1], CELL_H, wide, 0);
        };
        const a0 = g.globalAlpha;
        if (!next) one(view, off, a0);
        else {   // the new drawing fades in over the old one, then the old one goes: she never turns see-through
            const p = next > 0 ? (off - (.5 - blend)) / (2 * blend) : .5 + (off + .5) / (2 * blend);    // 0 to 1 across the swap
            const from = next > 0 ? view : (view + 3) % 4, to = (from + 1) % 4, oFrom = next > 0 ? off : off + 1, oTo = oFrom - 1;
            one(from, oFrom, a0 * clamp01(2 - 2 * p)); one(to, oTo, a0 * clamp01(2 * p));
        }
        g.globalAlpha = a0;
    }
    // The heart clasp belongs to the box, so it is drawn again in front of the lid and the stand.
    function clasp(g) {
        g.save(); g.beginPath(); [[454, 537], [474, 551], [488, 560], [512, 573], [512, 600], [396, 600], [396, 573], [420, 560], [434, 551]].forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.clip();
        g.drawImage(img.body, 0, 0); g.restore();
    }
    // Her turn from the Vidu clip. Two neighbouring pictures are blended, so it stays smooth even when the spring has nearly run down.
    function drawSpin(g, turns, speed) {
        if (!spin.length || !spin.every(ready)) return false;
        const a0 = g.globalAlpha, at = (((turns % 1) + 1) % 1) * SPIN.n, i = Math.floor(at), f = at - i, s = SPIN.scale;
        const one = (k, alpha) => { k %= SPIN.n; const c = k % 72; g.globalAlpha = a0 * alpha; g.drawImage(spin[k < 72 ? 0 : 1], (c % SPIN.cols) * SPIN.w, Math.floor(c / SPIN.cols) * SPIN.h, SPIN.w, SPIN.h, FEET.x - SPIN.w / 2 * s, FEET.y - SPIN.toe * s, SPIN.w * s, SPIN.h * s); };
        one(i, 1); if (f > .02) one(i + 1, f);
        const still = Math.max(0, 1 - Math.abs(speed) * 12) * Math.max(0, 1 - Math.min(at, SPIN.n - at) / 1.5);
        if (still > 0) { g.globalAlpha = a0 * still; g.drawImage(img.views, 0, 0, CELL, CELL_H, FEET.x + (10 - CELL / 2) * DOLL, FEET.y - TOE * DOLL, CELL * DOLL, CELL_H * DOLL); }
        g.globalAlpha = a0;
        return true;
    }
    function compose(g, t) {
        g.setTransform(PX, 0, 0, PX, 0, 0); g.clearRect(0, 0, BW, BH);
        if (Object.keys(PICS).some(k => !ready(img[k]))) return standIn(g);
        const lid = smooth((t - LID.at) / LID.dur), turns = turnsAt(t), speed = Math.min(1.2, (turnsAt(t + .05) - turnsAt(t - .05)) / .1 / .14);
        const shown = smooth((t - REVEAL.at) / REVEAL.dur);
        // the key: three quick twists, then it unwinds slowly while she dances. Seen from the side, turning is just narrowing and widening.
        let twist = 0;
        for (let i = 0; i < WIND.n; i++) twist += smooth((t - WIND.at - i * WIND.twist) / (WIND.twist * .75));
        const c = Math.cos((twist - turns * .5) * Math.PI), ks = Math.sign(c || 1) * Math.max(.14, Math.abs(c));
        g.save(); g.translate(0, KEY_Y); g.scale(1, ks); g.drawImage(img.key, KEY_X - 1, 0, BW - KEY_X, BH, KEY_X - 1, -KEY_Y, BW - KEY_X, BH); g.restore();
        if (lid <= 0) { g.drawImage(img.closed, 0, 0); return; }
        g.drawImage(img.body, 0, 0);
        if (shown > 0) {   // a warm light in the velvet, behind her
            const gl = g.createRadialGradient(CX, 330, 20, CX, 330, 300); gl.addColorStop(0, `rgba(255,190,205,${.12 * shown})`); gl.addColorStop(1, 'rgba(255,150,180,0)');
            drawLid(g, lid); g.fillStyle = gl; g.fillRect(150, 20, 610, 420);
            g.save(); g.globalAlpha = shown;
            const sw = 300 * DOLL, sh = 175 * DOLL, sx = FEET.x - sw / 2, sy = FEET.y - 27 * DOLL;
            const sd = g.createRadialGradient(0, 0, 8, 0, 0, 100); sd.addColorStop(0, 'rgba(30,6,14,.6)'); sd.addColorStop(.7, 'rgba(30,6,14,.4)'); sd.addColorStop(1, 'rgba(30,6,14,0)');
            g.save(); g.translate(FEET.x, sy + sh - 13); g.scale(1, .24); g.fillStyle = sd; g.fillRect(-110, -110, 220, 220); g.restore();
            g.drawImage(img.stand, sx, sy, sw, sh);
            if (!drawSpin(g, turns, speed)) drawDoll(g, turns, speed, t);
            g.restore();
            clasp(g);
        } else { drawLid(g, lid); clasp(g); }
        // dust in the light: slow, and it stops in the air when the music does
        if (shown > 0 && !(window.ggPrefs && window.ggPrefs.calm)) {
            const run = t < MUSIC_AT + MUSIC_END ? t : MUSIC_AT + MUSIC_END;
            g.save(); g.fillStyle = '#ffe3ea';
            for (let i = 0; i < 16; i++) {
                const u = (run * .045 + i * .618) % 1, px = CX + Math.sin(i * 2.4 + run * .25) * (90 + (i % 5) * 34), py = 440 - u * 370;
                g.globalAlpha = Math.sin(Math.PI * u) * .5 * shown; g.beginPath(); g.arc(px, py, 1.2 + (i % 3) * .6, 0, Math.PI * 2); g.fill();
            }
            g.restore();
        }
    }
    function standIn(g) {   // the art has not arrived: a plain box, never a blank screen
        g.fillStyle = '#6b3a30'; g.strokeStyle = '#d9a066'; g.lineWidth = 10; g.beginPath(); g.roundRect(150, 440, 600, 380, 40); g.fill(); g.stroke();
        g.fillStyle = '#f0b6c6'; g.font = 'italic 34px Georgia'; g.textAlign = 'center'; g.fillText('The Last Waltz', BW / 2, 640);
    }

    // ---- the full-screen overlay ----------------------------------------------------------------------
    const play = (a, level) => { try { a.currentTime = 0; a.volume = clamp01(level); a.play().catch(() => {}); } catch (e) {} };
    function open() {
        if (el) return;
        load(); addStyle();
        el = document.createElement('div'); el.className = 'gg-lw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'The Last Waltz');
        cv = document.createElement('canvas'); cv.width = BW * PX; cv.height = BH * PX;
        foot = document.createElement('div'); foot.className = 'gg-lw-foot';
        const hint = document.createElement('span'); hint.className = 'gg-lw-hint'; hint.textContent = 'Esc, Enter or Space to put it down. Controller: A or B.';
        const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'CLOSE'; btn.addEventListener('click', close);
        foot.append(hint, btn); el.append(cv, foot); document.body.appendChild(el);
        const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
        counted = false; tuneOn = false; openedAt = last = performance.now(); clock = -.5;   // a beat after the lift before the key moves
        onOpen?.(); onHush?.(true);
        requestAnimationFrame(() => requestAnimationFrame(() => el && el.classList.add('on')));
        let windOn = false;
        const tick = now => {
            if (!el) return;
            clock += Math.min(.1, Math.max(0, (now - last) / 1000)); last = now;
            const v = getVolumes(), master = v.master ?? 1;
            if (clock >= 0 && !windOn) { windOn = true; play(wind, master * (v.sfx ?? .8) * FX_LEVEL); }
            if (clock >= MUSIC_AT && !tuneOn) { tuneOn = true; play(tune, master * (v.music ?? .8) * MUSIC_LEVEL); }
            if (tuneOn && !tune.paused && tune.currentTime > .1) clock = MUSIC_AT + tune.currentTime;   // she keeps time with the tune itself
            compose(g, clock);
            if (clock > DONE && !counted) { counted = true; foot.classList.add('on'); onDiscover?.(); }
            else if (clock > 2.5 && !foot.classList.contains('on')) foot.classList.add('on');   // the close button is always reachable, quietly
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        window.addEventListener('keydown', onKey, true);
        setTimeout(() => btn.focus({ preventScroll: true }), 400);
    }
    function onKey(e) {
        if (!el || e.key === 'Tab') return;
        e.stopPropagation();   // nothing reaches the map while the box is open, so Olly does not wander off behind it
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e') { e.preventDefault(); if (!e.repeat && performance.now() - openedAt > 500) close(); }
    }
    function silence() {
        for (const a of [tune, wind]) if (a && !a.paused) { const v0 = a.volume; let n = 0; const f = setInterval(() => { n++; a.volume = v0 * Math.max(0, 1 - n / 10); if (n >= 10) { clearInterval(f); a.pause(); } }, 40); }
    }
    function close() {
        if (!el) return;
        if (!counted && clock > CLOSE_EARLY_COUNTS_AFTER) { counted = true; onDiscover?.(); }
        cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true); silence();
        const gone = el; el = null; gone.classList.remove('on'); setTimeout(() => gone.remove(), 1300);
        onHush?.(false); onClose?.();
    }

    // ---- the map icon ---------------------------------------------------------------------------------
    function draw(ctx, showPill) {
        const h = ICON_W * 580 / 810;
        ctx.save(); ctx.fillStyle = 'rgba(20,4,26,.45)'; ctx.beginPath(); ctx.ellipse(x - 2, y + h * .44, ICON_W * .43, h * .13, 0, 0, Math.PI * 2); ctx.fill();
        if (ready(icon)) ctx.drawImage(icon, x - ICON_W / 2, y - h / 2, ICON_W, h);
        else { ctx.fillStyle = '#8a4a3c'; ctx.strokeStyle = '#d9a066'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - ICON_W / 2, y - h / 2, ICON_W, h, 8); ctx.fill(); ctx.stroke(); }
        ctx.restore();
        if (showPill) drawInspectPill(ctx, x, y - h / 2 - 16);
    }

    return {
        draw, open, close, x, y,
        near(ox, oy) { const d = Math.hypot(ox - x, oy - y); if (d < NOTICE_R * 2.5) load(); return !el && d < NOTICE_R; },
        hit(px, py) { return Math.hypot(px - x, py - y) < ICON_W * .7; },
        isOpen: () => !!el,
        destroy() { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true); silence(); if (el) { el.remove(); el = null; } },   // the level was stopped: no callbacks, just go
        _compose: (g, t) => { load(); compose(g, t); }   // for test pictures: draw the box as it is t seconds in
    };
}
