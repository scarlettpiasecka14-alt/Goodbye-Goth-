/* Goodbye Goth V11.25 - the Cemetery Bat (Level 1 lore discovery).
   A tiny, harmless creature that swoops between perches around the cemetery, trailing purple sparkles, and
   falls asleep on gravestones and lamps. Walk up to him while he is perched and click him (INSPECT): he wakes,
   circles Olly once, settles nearby, and the discovery is saved (journalSeen['curio:cemeteryBat']).

   Everything here is drawn by code from ONE still picture of the bat (bat-fly.webp, wings open):
   - flapping = the picture is squeezed and stretched sideways about nine times a second, with a little rocking,
   - swooping = a curved path with a height above the ground (a soft shadow stays on the ground),
   - perching = the wings fold in (the picture narrows). When Scarlett's "arms folded, eyes closed" picture
     (bat-perched.webp, plus bat-perched-open.webp for the heart eyes) fades in instead; if they fail to load, the narrowed flying picture stands in for it,
   - sparkles = small stars that drift down and fade.
   level1.js owns the saved flag; this file only moves and draws the bat and tells level1.js when to record it. */

const FLY_SRC = 'assets/characters/bat/bat-fly.webp?v=12000';
const PERCH_SRC = 'assets/characters/bat/bat-perched.webp?v=12000';        // V11.54: Scarlett's sleepy picture: wings folded, eyes closed and smiling
const PERCH_OPEN_SRC = 'assets/characters/bat/bat-perched-open.webp?v=12000';   // V11.54: the same pose with wide heart eyes (he looks up when Olly comes near)
const PERCH_H = 45;                // V11.77: sitting height in map pixels (was 100, Scarlett: bigger than Olly; at least 50% smaller)
const DRAW_H = 72;                 // map pixels tall, flying
const NOTICE_R = 190;              // Olly must be this close to a perched bat to inspect him
const GREET_WAKE = 1.0, GREET_LOOP = 3.6;   // seconds: waking hop, then the circle (was .6 and 1.8)
const FLAP_HZ = 4.5;   // V11.61: was 9, which looked frantic
const SPARK_COLOURS = ['#e3b8ff', '#c98bff', '#ff9be0', '#ffffff'];

const ease = u => .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));   // slow-fast-slow
const smooth = (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
const rand = (a, b) => a + Math.random() * (b - a);

function loadImg(src) { const im = new Image(); im.src = src; return im; }
const ready = im => im.complete && im.naturalWidth > 0;

// The little "INSPECT" label that floats over anything Olly can look at (shared with the Bound Dagger).
export function drawInspectPill(ctx, px, py) {
    const bob = Math.sin(performance.now() / 260) * 2;
    ctx.save(); ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = 'INSPECT', tw = ctx.measureText(label).width + 18, ph = 22 * Math.max(1, (window.ggTextScale?.() || 1)); py += bob;
    ctx.fillStyle = 'rgba(24,10,34,.88)'; ctx.strokeStyle = '#ef87aa'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(px - tw / 2, py - ph / 2, tw, ph, ph / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd2e2'; ctx.fillText(label, px, py + 1);
    ctx.restore();
}

export function createCemeteryBat({ perches, startAvoid, onDiscover, sounds }) {
    const fly = loadImg(FLY_SRC), perched = loadImg(PERCH_SRC), perchedOpen = loadImg(PERCH_OPEN_SRC);
    let eyes = 0;   // 0 = eyes closed (asleep), 1 = heart eyes open; eases towards whichever Olly's distance asks for
    const sparks = [];
    let spots = perches.slice();
    let at = spots[Math.floor(Math.random() * spots.length)];
    // start on a perch that is not right on top of Olly
    if (startAvoid) { const far = spots.filter(p => Math.hypot(p.x - startAvoid.x, p.y - startAvoid.y) > 260); if (far.length) at = far[Math.floor(Math.random() * far.length)]; }
    const B = { x: at.x, y: at.y, h: 0, face: 1, state: 'perched', clock: 0, rest: rand(4, 8), flapT: 0, sparkT: 0, restOn: at, greet: null, move: null, landed: 9 };
    let discovered = false;

    // ---- movement ---------------------------------------------------------------------------
    function startSwoop(from, to, speed = 250, lift = 0) {
        const dist = Math.hypot(to.x - from.x, to.y - from.y);
        const side = Math.random() < .5 ? -1 : 1;
        const bend = Math.min(110, dist * .28) * side;   // how far the path bows sideways
        const mx = (from.x + to.x) / 2, my = (from.y + to.y) / 2;
        const nx = -(to.y - from.y) / (dist || 1), ny = (to.x - from.x) / (dist || 1);
        B.move = { from: { x: from.x, y: from.y, h: lift }, to, cx: mx + nx * bend, cy: my + ny * bend, t: 0, dur: Math.max(1.3, dist / speed), hmax: 34 + dist * .09 };
        B.state = 'swoop';
        B.restOn = to;
    }
    function pickNext() {
        const options = spots.filter(p => p !== B.restOn && Math.hypot(p.x - B.x, p.y - B.y) > 150);
        return options[Math.floor(Math.random() * options.length)] || spots[0];
    }
    function nearestSpot(px, py) { return spots.reduce((best, p) => (!best || Math.hypot(p.x - px, p.y - py) < Math.hypot(best.x - px, best.y - py)) ? p : best, null); }
    function emit(x, y, n = 1) {
        for (let i = 0; i < n && sparks.length < 90; i++)
            sparks.push({ x: x + rand(-7, 7), y: y + rand(-7, 7), vx: rand(-9, 9), vy: rand(6, 20), life: 0, max: rand(.9, 1.5), size: rand(1.6, 3.6), c: SPARK_COLOURS[Math.floor(Math.random() * SPARK_COLOURS.length)] });
    }
    function bodyY() { return B.y - B.h - DRAW_H * .35; }

    // V11.84: sounds (handed in by level1.js, made in code). Wing flaps follow the same FLAP_HZ the picture bobs at; a sparkle of shimmer
    // every half second or so. Both fade out with distance, so a bat across the map is silent. Nothing plays while he is perched.
    let flapSnd = 0, shimmerSnd = rand(.2, .5);
    function flySounds(dt, ollyX, ollyY) {
        if (!sounds) return;
        const near = 1 - Math.min(1, Math.hypot(ollyX - B.x, ollyY - B.y) / 650);
        if (near < .05) return;
        flapSnd += dt; shimmerSnd -= dt;
        if (flapSnd >= 1 / FLAP_HZ) { flapSnd = 0; sounds.flap?.(near); }
        if (shimmerSnd <= 0) { shimmerSnd = rand(.35, .7); sounds.shimmer?.(near); }
    }
    function update(dt, ollyX, ollyY) {
        dt = Math.min(dt, .05);
        B.clock += dt; B.flapT += dt; B.landed += dt;
        if (B.state === 'swoop' || (B.state === 'greet' && B.greet && B.greet.t >= GREET_WAKE)) flySounds(dt, ollyX, ollyY);
        for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.life >= s.max) sparks.splice(i, 1); }

        if (B.state === 'perched') {
            B.h = 0;
            B.sparkT += dt; if (B.sparkT > 1.7) { B.sparkT = 0; emit(B.x, B.y - DRAW_H * .8, 1); }   // a tiny twinkle now and then
            const watched = Math.hypot(ollyX - B.x, ollyY - B.y) < NOTICE_R + 30 && !discovered;   // do not fly off while Olly is coming to look
            if (B.clock > B.rest && !watched) { B.clock = 0; startSwoop(B, pickNext()); }
        } else if (B.state === 'swoop') {
            const m = B.move; m.t += dt;
            const u = Math.min(1, m.t / m.dur), e = ease(u);
            const a = 1 - e;
            B.x = a * a * m.from.x + 2 * a * e * m.cx + e * e * m.to.x + Math.sin(B.clock * 7) * 3 * Math.sin(Math.PI * u);
            B.y = a * a * m.from.y + 2 * a * e * m.cy + e * e * m.to.y + Math.cos(B.clock * 5.3) * 2 * Math.sin(Math.PI * u);
            B.h = m.from.h * a + Math.pow(Math.sin(Math.PI * u), .7) * m.hmax;
            const dx = m.to.x - m.from.x; if (Math.abs(dx) > 8) B.face = dx < 0 ? -1 : 1;
            B.sparkT += dt; if (B.sparkT > .035) { B.sparkT = 0; emit(B.x, bodyY(), 1); }
            if (u >= 1) { B.state = 'perched'; B.x = m.to.x; B.y = m.to.y; B.h = 0; B.clock = 0; B.landed = 0; B.rest = rand(5, 10); }
        } else if (B.state === 'greet') {
            const g = B.greet; g.t += dt;
            if (g.t < GREET_WAKE) {                           // waking: a little hop, wings open
                B.h = 12 * Math.sin(Math.PI * g.t / GREET_WAKE);
            } else if (g.t < GREET_WAKE + GREET_LOOP) {       // one slow circle around Olly
                const u = ease((g.t - GREET_WAKE) / GREET_LOOP) * .35 + ((g.t - GREET_WAKE) / GREET_LOOP) * .65, ang = g.a0 + u * Math.PI * 2;
                B.x = ollyX + Math.cos(ang) * 105; B.y = ollyY + Math.sin(ang) * 38;
                B.h = 70 + 12 * Math.sin(u * Math.PI * 2);
                B.face = -Math.sin(ang) >= 0 ? 1 : -1;
                B.sparkT += dt; if (B.sparkT > .045) { B.sparkT = 0; emit(B.x, bodyY(), 2); }
            } else {                                          // circle done: record the discovery, then settle on the nearest perch
                if (!g.done) { g.done = true; onDiscover?.(); }
                const home = nearestSpot(ollyX, ollyY);
                startSwoop({ x: B.x, y: B.y }, home, 130, B.h);
                B.greet = null;
            }
        }
    }

    // ---- drawing ----------------------------------------------------------------------------
    function fold() {
        if (B.state === 'perched') return 1;
        if (B.state === 'greet') return 1 - smooth(0, .9, B.greet.t);
        const m = B.move, u = Math.min(1, m.t / m.dur);
        if (m.from.h > 1) return smooth(.84, 1, u);                    // leaving mid-air (after the circle): wings stay open
        return Math.max(1 - smooth(0, .12, u), smooth(.84, 1, u));   // folded at both ends of a swoop
    }
    function star(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * .3, y - r * .3); ctx.lineTo(x + r, y); ctx.lineTo(x + r * .3, y + r * .3); ctx.lineTo(x, y + r); ctx.lineTo(x - r * .3, y + r * .3); ctx.lineTo(x - r, y); ctx.lineTo(x - r * .3, y - r * .3); ctx.closePath(); ctx.fill(); }

    function draw(ctx, canInspectNow, showPill = canInspectNow) {
        if (!ready(fly)) return;
        const f = fold(), aspect = fly.naturalWidth / fly.naturalHeight, W = DRAW_H * aspect;
        // soft shadow on the ground: smaller and fainter the higher he is
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,.34)'; const sh = 1 / (1 + B.h / 55);
        ctx.beginPath(); ctx.ellipse(B.x, B.y + 2, W * .30 * sh, 5 * sh, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // sparkles
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const s of sparks) { const k = 1 - s.life / s.max; ctx.globalAlpha = Math.max(0, k) * .95; ctx.fillStyle = s.c; star(ctx, s.x, s.y, s.size * (.5 + k)); }
        ctx.restore();
        // the bat himself
        // eyes: open while Olly is close enough to inspect him (or while he is greeting), closed again when he nods off
        eyes += ((canInspectNow || B.state === 'greet' ? 1 : 0) - eyes) * .12;
        const flap = Math.sin(B.flapT * Math.PI * 2 * FLAP_HZ);
        const flying = f < 1;
        // V11.61: the pictures keep their true proportions now (no sideways squeeze, which made him look squashed); the flap is a gentle bob + tilt
        const sx = 1, sy = 1;
        let hop = 0; if (B.state === 'perched' && B.landed < .3) hop = -Math.sin(Math.PI * B.landed / .3) * 5 * (1 - B.landed / .3);   // small bounce on landing
        const rock = flying ? .05 * flap + .03 * Math.sin(B.clock * 2) : 0;
        const bobY = flying ? -3.5 * flap : 0;
        // V11.61: a soft violet halo behind him so he reads against the dark cobbles and the fog
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const hy = B.y - B.h - (f < 1 ? DRAW_H : PERCH_H) * .5, hr = DRAW_H * .95;
        const hg = ctx.createRadialGradient(B.x, hy, 4, B.x, hy, hr);
        hg.addColorStop(0, 'rgba(210,150,255,' + (.34 + .1 * Math.sin(B.clock * 2)).toFixed(3) + ')'); hg.addColorStop(1, 'rgba(210,150,255,0)');
        ctx.fillStyle = hg; ctx.fillRect(B.x - hr, hy - hr, hr * 2, hr * 2); ctx.restore();
        ctx.save();
        ctx.translate(B.x, B.y - B.h + hop + bobY);
        ctx.rotate(rock);
        ctx.scale(B.face * sx, sy);
        const dw = W, dh = DRAW_H;
        if (ready(perched)) {
            ctx.globalAlpha = 1 - f; if (f < 1) ctx.drawImage(fly, -dw / 2, -dh, dw, dh);
            if (f > 0) {   // folded: the sleepy picture, with the heart-eyes picture faded in over it while he is awake to Olly
                const pw = PERCH_H * (perched.naturalWidth / perched.naturalHeight);
                ctx.globalAlpha = f; ctx.drawImage(perched, -pw / 2, -PERCH_H, pw, PERCH_H);
                if (eyes > 0.01 && ready(perchedOpen)) { ctx.globalAlpha = f * eyes; ctx.drawImage(perchedOpen, -pw / 2, -PERCH_H, pw, PERCH_H); }
            }
        } else {
            // stand-in perched look: the flying picture, narrowed and a little darker
            ctx.scale(1 - .55 * f, 1 + .08 * f);
            ctx.drawImage(fly, -dw / 2, -dh, dw, dh);
            if (f > 0) { ctx.globalAlpha = .28 * f; ctx.fillStyle = '#10051a'; ctx.globalCompositeOperation = 'source-atop'; ctx.fillRect(-dw / 2, -dh, dw, dh); }
        }
        ctx.restore();
        // the INSPECT prompt
        if (showPill) drawInspectPill(ctx, B.x, B.y - B.h - (f < 1 ? DRAW_H : PERCH_H) - 24);
    }

    // ---- what level1.js asks ----------------------------------------------------------------
    return {
        update, draw,
        setDiscovered(v) { discovered = !!v; },
        available() { return !discovered && B.state === 'perched'; },   // V11.78: still something to find (drives the purple glow)
        canInspect(ollyX, ollyY) { return !discovered && B.state === 'perched' && Math.hypot(ollyX - B.x, ollyY - B.y) < NOTICE_R; },
        hit(px, py) { return Math.hypot(px - B.x, py - (B.y - DRAW_H * .5)) < 46; },
        inspect(ollyX, ollyY) {
            if (discovered || B.state !== 'perched') return false;
            discovered = true;
            sounds?.inspect?.();   // V11.84: the little chime
            B.state = 'greet'; B.greet = { t: 0, a0: Math.atan2(B.y - ollyY, B.x - ollyX), done: false };
            return true;
        },
        pos: () => ({ x: B.x, y: B.y })
    };
}

// The "special discovery" card: shown top-centre for a few seconds, ignores the mouse, and never mentions the journal
// (the player does not know Tom yet).
let cardStyled = false;
export function showSpecialDiscovery({ kicker = 'CURIOSITY FOUND', name, line, ms = 12000 }) {   // V11.77: stays on screen 12 s (was 5.2 s)
    if (!cardStyled) {
        cardStyled = true;
        const st = document.createElement('style');
        st.textContent = `.gg-special{position:fixed;left:50%;top:9%;transform:translate(-50%,-14px);z-index:6000;min-width:300px;max-width:min(520px,90vw);padding:14px 24px 16px;text-align:center;color:#f6eaf0;background:rgba(20,10,28,.94);border:1px solid #c98bff;border-radius:14px;box-shadow:0 0 28px rgba(201,139,255,.45);opacity:0;pointer-events:none;transition:opacity .5s,transform .5s;font-family:Georgia,serif}
.gg-special.on{opacity:1;transform:translate(-50%,0)}
.gg-special .k{font-size:12px;letter-spacing:.3em;color:#ef87aa}
.gg-special .n{margin:6px 0 8px;font-size:24px;letter-spacing:.12em;color:#e3b8ff}
.gg-special .l{font-size:14px;font-style:italic;opacity:.9}`;
        document.head.appendChild(st);
    }
    const d = document.createElement('div'); d.className = 'gg-special'; d.setAttribute('role', 'status');
    const k = document.createElement('div'); k.className = 'k'; k.textContent = kicker;
    const n = document.createElement('div'); n.className = 'n'; n.textContent = name;
    const l = document.createElement('div'); l.className = 'l'; l.textContent = line;
    d.append(k, n, l); document.body.appendChild(d);
    requestAnimationFrame(() => d.classList.add('on'));
    setTimeout(() => d.classList.remove('on'), ms);
    setTimeout(() => d.remove(), ms + 700);
}
