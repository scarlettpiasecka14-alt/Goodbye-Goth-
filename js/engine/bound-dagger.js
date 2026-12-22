/* Goodbye Goth V11.26 - the Bound Dagger (Level 2 special discovery, at the Great Tree).
   An enchanted fairy dagger lies in the roots with a soft purple shimmer. Walk up, click it (INSPECT): Olly reaches
   out, the glow flares, there is a sharp crack, the blade snaps in two, the halves drift apart in a burst of purple
   sparkles and Olly flinches back. The broken dagger stays where it is for good (it cannot be picked up), with a
   weaker shimmer that flickers now and then. level1.js saves the discovery ('curio:boundDagger') and shows the card.

   Two pictures from Scarlett: bound-dagger.webp (whole) and bound-dagger-broken.webp (snapped). Everything else
   (glow, drifting particles, shake, flash, the halves separating) is drawn by code. */

import { drawInspectPill } from './cemetery-bat.js?v=11840';

const WHOLE_SRC = 'assets/items/bound-dagger.webp?v=11260';
const BROKEN_SRC = 'assets/items/bound-dagger-broken.webp?v=11260';
const DAGGER_SCALE = 0.65;    // V11.66: THE one number to change for the dagger's size (1 = the old size; Scarlett 20 Dec: "a bit big", so 65%)
const DRAW_W = Math.round(108 * DAGGER_SCALE);   // map pixels wide (108 at full size; the glow, sparks and flash all scale from this)
const TILT = -.2;             // radians: lies a little askew in the roots
const NOTICE_R = 150;         // how close Olly must stand to inspect it
const REACH = .7, FLASH = .16, SEPARATE = .6;   // seconds: glow building, white flash, halves drifting apart
const CUT = .646;             // where the blade breaks, as a fraction of the picture's width (the gap between the two halves)

const ready = im => im.complete && im.naturalWidth > 0;
const rand = (a, b) => a + Math.random() * (b - a);
const ease = u => { u = Math.min(1, Math.max(0, u)); return 1 - (1 - u) * (1 - u); };

export function createBoundDagger({ x, y, onCrack, onDiscover }) {
    const whole = new Image(); whole.src = WHOLE_SRC;
    const broken = new Image(); broken.src = BROKEN_SRC;
    const motes = [];
    // state: 'idle' (whole) -> 'reach' (glow builds) -> 'snap' (flash + halves part) -> 'broken' (for good)
    const D = { state: 'idle', t: 0, clock: 0, moteT: 0, flicker: 0 };

    function emit(n, burst = false) {
        for (let i = 0; i < n && motes.length < 120; i++) {
            const along = rand(-DRAW_W * .45, DRAW_W * .45);
            motes.push(burst
                ? { x: x + rand(-8, 8) + DRAW_W * .1, y: y + rand(-6, 6), vx: rand(-60, 60), vy: rand(-70, 20), t: 0, max: rand(.6, 1.2), r: rand(1.4, 3.2), c: Math.random() < .5 ? '#d9a6ff' : '#ff9be0' }
                : { x: x + along, y: y + rand(-4, 4), vx: rand(-4, 4), vy: rand(-18, -8), t: 0, max: rand(1.2, 2.2), r: rand(1, 2.2), c: Math.random() < .7 ? '#c98bff' : '#e8d0ff' });
        }
    }

    function update(dt) {
        dt = Math.min(dt, .05);
        D.clock += dt; D.t += dt;
        for (let i = motes.length - 1; i >= 0; i--) { const m = motes[i]; m.t += dt; m.x += m.vx * dt + Math.sin(D.clock * 3 + i) * .15; m.y += m.vy * dt; if (m.t >= m.max) motes.splice(i, 1); }
        D.moteT += dt;
        if (D.state === 'idle') { if (D.moteT > .22) { D.moteT = 0; emit(1); } }
        else if (D.state === 'reach') {
            if (D.moteT > .05) { D.moteT = 0; emit(2); }
            if (D.t >= REACH) { D.state = 'snap'; D.t = 0; emit(34, true); onCrack?.(); }
        } else if (D.state === 'snap') {
            if (D.t >= SEPARATE + .5 && !D.done) { D.done = true; onDiscover?.(); }
            if (D.t >= SEPARATE + .5) { D.state = 'broken'; D.t = 0; }
        } else {   // broken: a weak shimmer, with the occasional flicker
            if (D.moteT > 1.3) { D.moteT = 0; emit(1); }
            D.flicker -= dt; if (D.flicker <= 0 && Math.random() < dt * .35) D.flicker = rand(.12, .3);
        }
    }

    // Draw the dagger picture. `cut` = which part: 'all', 'hilt' (left of the break) or 'tip' (right of it).
    function pic(ctx, img, part, ox = 0, oy = 0) {
        const h = DRAW_W * img.naturalHeight / img.naturalWidth;
        ctx.save();
        ctx.translate(x, y); ctx.rotate(TILT);
        if (part !== 'all') { ctx.beginPath(); if (part === 'hilt') ctx.rect(-DRAW_W / 2 - 4, -h, DRAW_W * (CUT + .004) + 4, h * 2); else ctx.rect(-DRAW_W / 2 + DRAW_W * CUT, -h, DRAW_W, h * 2); ctx.clip(); }
        ctx.translate(ox, oy);
        ctx.drawImage(img, -DRAW_W / 2, -h / 2, DRAW_W, h);
        ctx.restore();
    }

    function draw(ctx, canInspectNow, showPill = canInspectNow) {
        if (!ready(whole) || !ready(broken)) return;
        const t = performance.now() / 1000;
        // glow behind the blade: steady shimmer, building during the reach, weak and flickering once broken
        let glow = .45 + .12 * Math.sin(t * 2.1);
        if (D.state === 'reach') glow = .5 + 1.5 * (D.t / REACH);
        else if (D.state === 'snap') glow = 2 * Math.max(0, 1 - D.t / .5) + .3;
        else if (D.state === 'broken') glow = (D.flicker > 0 ? .5 : .15) + .05 * Math.sin(t * 1.7);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createRadialGradient(x, y, 2, x, y, DRAW_W * .7);
        gr.addColorStop(0, `rgba(190,120,255,${Math.min(.8, .35 * glow)})`); gr.addColorStop(1, 'rgba(120,40,200,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y, DRAW_W * .7, DRAW_W * .4, TILT, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // the dagger itself
        if (D.state === 'idle') pic(ctx, whole, 'all');
        else if (D.state === 'reach') { const sh = D.t / REACH; pic(ctx, whole, 'all', rand(-.7, .7) * sh, rand(-.5, .5) * sh); }   // trembles harder as the magic builds
        else if (D.state === 'snap') {
            const u = ease(D.t / SEPARATE);   // the halves slide from "just broken" to their resting places in the broken picture
            pic(ctx, broken, 'hilt');
            pic(ctx, broken, 'tip', -(1 - u) * 5, -(1 - u) * 2);
        } else pic(ctx, broken, 'all');

        // the sharp white flash at the moment of the crack
        if (D.state === 'snap' && D.t < FLASH) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - D.t / FLASH;
            const fr = ctx.createRadialGradient(x + DRAW_W * .12, y, 1, x + DRAW_W * .12, y, DRAW_W * .55);
            fr.addColorStop(0, 'rgba(255,255,255,.95)'); fr.addColorStop(.4, 'rgba(230,180,255,.6)'); fr.addColorStop(1, 'rgba(160,80,255,0)');
            ctx.fillStyle = fr; ctx.beginPath(); ctx.arc(x + DRAW_W * .12, y, DRAW_W * .55, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        // violet motes
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const m of motes) { const k = 1 - m.t / m.max; ctx.globalAlpha = Math.max(0, k) * (D.state === 'broken' ? .55 : .9); ctx.fillStyle = m.c; ctx.beginPath(); ctx.arc(m.x, m.y, m.r * (.5 + k * .6), 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        if (showPill) drawInspectPill(ctx, x, y - 30);
    }

    return {
        update, draw,
        // A saved game that already has the discovery: go straight to the broken dagger.
        setDiscovered(v) { if (v && D.state === 'idle') { D.state = 'broken'; D.t = 0; D.done = true; } },
        available() { return D.state === 'idle'; },   // V11.78: still something to find (drives the purple glow)
        pos: () => ({ x, y }),
        canInspect(ox, oy) { return D.state === 'idle' && Math.hypot(ox - x, oy - y) < NOTICE_R; },
        hit(px, py) { return Math.hypot(px - x, py - y) < 44 * Math.max(.8, DAGGER_SCALE); },
        inspect(ox, oy) {
            if (D.state !== 'idle') return false;
            D.state = 'reach'; D.t = 0; D.done = false; D.dir = Math.atan2(y - oy, x - ox);
            return true;
        },
        // How far Olly leans: toward the dagger while reaching, then a quick flinch back once it snaps.
        nudge() {
            const d = D.dir ?? 0;
            let k = 0;
            if (D.state === 'reach') k = 9 * ease(D.t / REACH);
            else if (D.state === 'snap') k = 9 - 17 * Math.min(1, D.t / .25) + 8 * Math.min(1, Math.max(0, (D.t - .25) / .5));
            return { x: Math.cos(d) * k, y: Math.sin(d) * k * .6 };
        },
        busy: () => D.state === 'reach' || D.state === 'snap'
    };
}
