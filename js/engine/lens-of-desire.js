/* Goodbye Goth - THE LENS OF DESIRE (Level 5 curiosity, the Filming Room).
   A magical camera that shows what somebody secretly wants most. It is not worked by hand: it runs itself as soon as Olly comes near.
     asleep    the camera sits on a flight case with the usual purple curiosity sparks
     waking    the lens glows and pulses blue, the machinery whirs, and the camera turns towards Olly as if it has noticed him
     printing  (twice) it flashes, a blank photo slides out of the slot, flits up with blue sparks, then floats down and settles by the camera
     waiting   both photos lie there, blank. Click either one (or Enter / Space / E / the jump button / controller A)
     developing both photos fill the screen side by side and develop together, then Olly and Tom talk (the words are in level5-config.js)
     done      the photos stay by the camera, developed. Each can be picked up and looked at on its own.
   The camera, the lens glow, the two photos and the sparks are separate things with their own movement. All the timing is in T.
   Scarlett's pictures are in assets/items/lens-of-desire/ (tools/build_lens_art.py). If one is missing, a plain stand-in is drawn.
   level1.js owns the saving ('curio:lensOfDesire'), the talking and the journal entry. */
import { drawInspectPill } from './cemetery-bat.js?v=12320';
import { drawCuriosityGlow } from './curiosity-glow.js?v=12320';
import { playLensSound } from '../audio.js?v=12320';
import { actionForKey } from '../controls.js?v=12320';

const DIR = 'assets/items/lens-of-desire/', V = '.webp?v=12320';
const CW = 768, CH = 512;                  // the camera picture's size, and where things are on it
const LENS = { x: 407, y: 277 }, SLOT = { x: 387, y: 436 }, FOOT = { x: 382, y: 478 };
const GLOW = { x: .489, y: .509, k: .85 };  // the middle of the lens on the glow picture, and its size next to the camera's
const T = {                                 // seconds
    wake: 2.8,                              // glow, whir, turn towards Olly
    charge: .45,                            // the lens gathers itself before each flash
    flash: .55,
    slide: 1.2, rise: .8, fall: 2.3,        // out of the slot, up into the air, back down
    gap: .35,                               // before the second photo
    lift: 1.1, develop: 6.5, look: .9       // close-up: the photos grow to fill the screen, develop, and a beat before anybody speaks
};
const SHOT = T.charge + T.slide + T.rise + T.fall + T.gap;
const WHO = ['olly', 'tom'];

const calm = () => !!(window.ggPrefs && window.ggPrefs.calm);        // "Reduce flashing & pulsing"
const low = () => !!(window.ggPrefs && window.ggPrefs.lowGfx);
const ready = im => !!im && im.complete && im.naturalWidth > 0;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = u => { u = clamp01(u); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;

let styled = false;
function addStyle() {
    if (styled) return; styled = true;
    const st = document.createElement('style');
    st.textContent = `.gg-lens{position:fixed;inset:0;z-index:5500;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(12,14,44,.9),rgba(4,1,8,.96));opacity:0;transition:opacity .7s ease}
.gg-lens.on{opacity:1}
.gg-lens-row{display:flex;align-items:center;justify-content:center;gap:2vw;transform:translateY(60px) scale(.5);transition:transform 1.1s cubic-bezier(.2,.7,.2,1)}
.gg-lens.on .gg-lens-row{transform:none}
.gg-lens canvas{width:min(44vw,calc(100vh - 270px));height:auto;aspect-ratio:1;filter:drop-shadow(0 0 34px rgba(90,120,255,.4))}
.gg-lens.pair{padding-bottom:190px}
.gg-lens.single canvas{width:min(88vw,82vh)}
.gg-lens-foot{min-height:44px;margin-top:10px;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:14px}
.gg-lens.pair .gg-lens-foot{display:none}
.gg-lens-hint{font-size:13px;letter-spacing:.06em;opacity:.75;font-style:italic}
.gg-lens button{font:700 13px Georgia,serif;letter-spacing:.2em;padding:8px 20px;border-radius:18px;border:1.5px solid #ef87aa;background:rgba(24,10,34,.9);color:#ffd2e2;cursor:pointer}
.gg-lens button:focus-visible,.gg-lens button:hover{background:#4a1740}
body.gg-lens-open .tt-wrap{z-index:5600}
body.gg-lens-open .gg-special{opacity:0}`;   // Olly and Tom's talking box sits in front of the photos; the "curiosity found" card waits behind them
    document.head.appendChild(st);
}

// How early each part of a photo starts to appear: soft random blotches, the middle a little before the edges.
const MN = 72;
let blotches = null;
function makeBlotches() {
    if (blotches) return blotches;
    const G = 9, grid = Array.from({ length: (G + 1) ** 2 }, () => Math.random());
    blotches = new Float32Array(MN * MN);
    for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) {
        const gx = i / MN * G, gy = j / MN * G, ix = Math.floor(gx), iy = Math.floor(gy), fx = smooth(gx - ix), fy = smooth(gy - iy), at = (a, b) => grid[b * (G + 1) + a];
        const n = mix(mix(at(ix, iy), at(ix + 1, iy), fx), mix(at(ix, iy + 1), at(ix + 1, iy + 1), fx), fy);
        blotches[j * MN + i] = .6 * n + .4 * Math.min(1, Math.hypot(i / MN - .5, j / MN - .45) * 1.5);
    }
    return blotches;
}

/* x, y = the point on the floor in front of the case, shelf = the height (map y) the camera stands at, rests = where each photo lands,
   width = the camera's width, photo = a photo's size on the map, noticeR = how near Olly must come, reach = how near he must be to pick up a photo */
export function createLensOfDesire({ x, y, shelf, rests, width, photo, noticeR, reach, talk, onOpen, onClose, onDiscover, onMuffle }) {
    const load = n => { const im = new Image(); im.src = DIR + n + V; return im; };
    let img = null;   // fetched the first time the room is drawn, not with the level
    const pics = () => img || (img = { camera: load('camera'), glow: load('glow'), blank: WHO.map(w => load('blank-' + w)), photo: WHO.map(w => load('photo-' + w)) });
    const K = width / CW;

    let phase = 'asleep', t = 0, clock = 0, glow = 0, lean = 0, flash = 0, played = {}, el = null, raf = 0, talking = null, dead = false;
    const sparks = [];
    const shots = WHO.map((_, i) => ({ i, on: false, x: 0, y: 0, size: 0, rot: 0, clip: false, landed: false }));

    // ---- the camera's own movement: it leans and shuffles towards Olly ---------------------------------
    // a point on the camera picture -> the map
    function camPoint(p) {
        const a = lean * .075, px = (p.x - FOOT.x) * K, py = (p.y - FOOT.y) * K;
        return { x: x + lean * 7 + px * Math.cos(a) - py * Math.sin(a), y: shelf + px * Math.sin(a) + py * Math.cos(a) };
    }
    function once(key, fn) { if (!played[key]) { played[key] = true; fn(); } }
    function spark(px, py, n, speed) {
        if (low()) n = Math.ceil(n / 3);
        for (let k = 0; k < n; k++) {
            const a = Math.random() * Math.PI * 2, v = speed * (.3 + Math.random() * .7);
            sparks.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, end: .5 + Math.random() * .8, r: 1.6 + Math.random() * 2.6 });
        }
    }
    function land(s) { const r = rests[s.i]; Object.assign(s, { on: true, x: r.x, y: r.y, size: photo, rot: r.rot, clip: false, landed: true }); }

    // called every frame while Olly is walking about in the Filming Room
    function update(dt, ox, oy) {
        dt = Math.min(dt, .05); clock += dt;
        for (let k = sparks.length - 1; k >= 0; k--) { const s = sparks[k]; s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .97; s.vy = s.vy * .97 + 26 * dt; if (s.life > s.end) sparks.splice(k, 1); }
        flash = Math.max(0, flash - dt / T.flash);
        if (phase === 'asleep') {
            glow = 0;
            if (Math.hypot(ox - x, oy - y) < noticeR) { phase = 'awake'; t = 0; played = {}; }
            return;
        }
        const towards = Math.max(-1, Math.min(1, (ox - x) / 120));
        if (phase !== 'awake') { lean += (towards * .5 - lean) * Math.min(1, dt * 2); glow += ((phase === 'waiting' ? .55 : .3) - glow) * Math.min(1, dt * 2); return; }
        t += dt;
        once('wake', () => playLensSound('wake'));
        // two little jerks, like clockwork catching, rather than one smooth turn
        const turn = .35 * smooth((t - .7) / .25) + .65 * smooth((t - 1.35) / .4);
        lean += (towards * turn - lean) * Math.min(1, dt * 12);
        const pulse = calm() ? 0 : .16 * Math.sin(clock * 5);
        glow = smooth(t / 1.6) * (.72 + pulse);
        shots.forEach((s, i) => {
            const u = t - T.wake - i * SHOT;
            if (u < 0 || s.landed) return;
            if (u < T.charge) { glow = Math.max(glow, mix(.8, 1.15, u / T.charge)); return; }
            once('flash' + i, () => { flash = 1; playLensSound('flash'); });
            let v = u - T.charge;
            s.on = true;
            const slot = camPoint(SLOT), out = photo * .66, r = rests[i], top = { x: mix(slot.x, r.x, .35), y: shelf - CH * K - photo * .35 };
            if (v < T.slide) {   // feeding out of the slot, in little steps like a real printer
                once('print' + i, () => playLensSound('print'));
                const p = clamp01((v - .15) / (T.slide - .15)), step = (Math.floor(p * 9) + smooth((p * 9) % 1)) / 9;
                Object.assign(s, { x: slot.x, y: slot.y - out / 2 + out * step, size: out, rot: 0, clip: true });
                return;
            }
            s.clip = false; v -= T.slide;
            const from = slot.y + out / 2;
            if (v < T.rise) {    // up it goes
                once('flit' + i, () => { playLensSound('flit'); spark(slot.x, from, 22, 150); });
                const p = 1 - (1 - v / T.rise) ** 2;
                Object.assign(s, { x: mix(slot.x, top.x, p) + Math.sin(p * Math.PI * 2) * 16, y: mix(from, top.y, p), size: mix(out, photo, p), rot: Math.sin(p * Math.PI * 2) * .28 });
                spark(s.x, s.y + s.size * .3, 1, 60);
                return;
            }
            v -= T.rise;
            if (v < T.fall) {    // and drifts down like a leaf, swinging less and less
                const p = v / T.fall, d = smooth(p), swing = Math.sin(p * Math.PI * 3.5) * (1 - p);
                Object.assign(s, { x: mix(top.x, r.x, d) + swing * 42, y: mix(top.y, r.y, p * p * .35 + p * .65), size: photo, rot: mix(0, r.rot, d) - swing * .3 });
                if (Math.random() < dt * 14) spark(s.x + (Math.random() - .5) * s.size, s.y, 1, 26);
                return;
            }
            land(s); playLensSound('land'); spark(s.x, s.y, 8, 70);
        });
        if (shots.every(s => s.landed)) phase = 'waiting';
    }

    // ---- drawing on the map ------------------------------------------------------------------------------
    function drawPhoto(ctx, s, developed) {
        const im = developed ? pics().photo[s.i] : pics().blank[s.i], h = s.size / 2;
        ctx.save();
        if (s.clip) { const a = camPoint(SLOT); ctx.beginPath(); ctx.rect(a.x - s.size, a.y, s.size * 2, s.size * 2); ctx.clip(); }
        ctx.translate(s.x, s.y); ctx.rotate(s.rot);
        if (ready(im)) ctx.drawImage(im, -h, -h, s.size, s.size);
        else { ctx.fillStyle = '#ecd9c6'; ctx.fillRect(-h * .85, -h * .9, h * 1.7, h * 1.8); ctx.fillStyle = developed ? '#6b4a8c' : '#c9c2ba'; ctx.fillRect(-h * .7, -h * .72, h * 1.4, h * 1.25); }
        ctx.restore();
    }
    function draw(ctx, ox, oy) {
        const P = pics(), dist = Math.hypot(ox - x, oy - y), lens = camPoint(LENS);
        if (phase === 'asleep') drawCuriosityGlow(ctx, lens.x, lens.y, 58, performance.now() / 1000, dist);
        // the camera
        ctx.save();
        const foot = camPoint(FOOT);
        ctx.translate(foot.x, foot.y); ctx.rotate(lean * .075); ctx.scale(1 - Math.abs(lean) * .035, 1);
        if (ready(P.camera)) ctx.drawImage(P.camera, -FOOT.x * K, -FOOT.y * K, CW * K, CH * K);
        else { ctx.fillStyle = '#4a2a30'; ctx.fillRect(-width * .35, -width * .45, width * .7, width * .45); ctx.fillStyle = '#4a5cff'; ctx.beginPath(); ctx.arc((LENS.x - FOOT.x) * K, (LENS.y - FOOT.y) * K, width * .14, 0, Math.PI * 2); ctx.fill(); }
        // the glow, a separate picture laid over the lens. It slides a touch towards Olly, which is what makes the lens seem to look at him.
        if (glow > .01) {
            const gx = (LENS.x - FOOT.x) * K + lean * 3, gy = (LENS.y - FOOT.y) * K, gw = CW * K * GLOW.k * (1 + .06 * glow), gh = gw * CH / CW;
            if (ready(P.glow)) {
                ctx.globalAlpha = Math.min(1, glow); ctx.drawImage(P.glow, gx - gw * GLOW.x, gy - gh * GLOW.y, gw, gh);
                ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, glow * .5); ctx.drawImage(P.glow, gx - gw * GLOW.x, gy - gh * GLOW.y, gw, gh);
            }
            ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1;
            const r = width * .75, g = ctx.createRadialGradient(gx, gy, 4, gx, gy, r);
            g.addColorStop(0, `rgba(80,130,255,${.4 * Math.min(1, glow)})`); g.addColorStop(1, 'rgba(60,60,255,0)');
            ctx.fillStyle = g; ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
        }
        ctx.restore();
        // the photos: soft shadow on the floor first, then the photo
        const developed = phase === 'done';
        shots.forEach(s => {
            if (!s.on) return;
            if (!s.clip) {
                const near = s.landed ? 1 : clamp01(1 - (rests[s.i].y - s.y) / 260);
                ctx.save(); ctx.fillStyle = `rgba(4,0,20,${.45 * near})`; ctx.translate(s.landed ? s.x + 3 : s.x, s.landed ? s.y + 5 : rests[s.i].y + photo * .3); ctx.rotate(s.landed ? s.rot : 0);
                if (s.landed) ctx.fillRect(-photo * .43, -photo * .45, photo * .86, photo * .9); else { ctx.beginPath(); ctx.ellipse(0, 0, photo * .4, photo * .12, 0, 0, Math.PI * 2); ctx.fill(); }
                ctx.restore();
            }
            if (phase === 'waiting') drawCuriosityGlow(ctx, s.x, s.y, photo * .8, performance.now() / 1000, Math.hypot(ox - s.x, oy - s.y));
        });
        shots.forEach(s => s.on && drawPhoto(ctx, s, developed));
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        sparks.forEach(s => {
            const a = 1 - s.life / s.end, r = s.r * (.6 + a * .4);
            ctx.globalAlpha = a * .35; ctx.fillStyle = '#3f6bff'; ctx.beginPath(); ctx.arc(s.x, s.y, r * 2.6, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = a; ctx.fillStyle = '#bfe0ff'; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
    }
    // drawn last, over Olly and the room: the INSPECT label (hover = the photo the mouse is on, or -1) and the flash. "Reduce flashing" turns the flash into a small soft glow.
    function drawFront(ctx, hover) {
        if (hover >= 0) drawInspectPill(ctx, shots[hover].x, shots[hover].y - photo / 2 - 12);
        if (flash <= 0) return;
        const c = camPoint(LENS), soft = calm(), a = soft ? .3 * Math.sin(Math.PI * flash) : flash * flash, r = soft ? 220 : 1100;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(c.x, c.y, 6, c.x, c.y, r);
        g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.18, `rgba(190,215,255,${a * .75})`); g.addColorStop(.55, `rgba(90,120,255,${a * .28})`); g.addColorStop(1, 'rgba(60,60,255,0)');
        ctx.fillStyle = g; ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
        ctx.restore();
    }

    // ---- the close-up ------------------------------------------------------------------------------------
    // One photo at p = 0 (blank) to 1 (finished): the picture comes up through the blank in blotches, milky at first.
    function compose(cv, i, p) {
        const g = cv.getContext('2d'), S = cv.width, P = pics();
        g.clearRect(0, 0, S, S); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        if (!ready(P.photo[i]) || !ready(P.blank[i])) { g.save(); g.translate(S / 2, S / 2); drawPhoto(g, { i, x: 0, y: 0, size: S, rot: 0 }, p > .5); g.restore(); return; }
        if (p >= 1) { g.drawImage(P.photo[i], 0, 0, S, S); return; }
        g.drawImage(P.blank[i], 0, 0, S, S);
        if (p <= 0) return;
        const B = makeBlotches(), m = cv._mask || (cv._mask = Object.assign(document.createElement('canvas'), { width: MN, height: MN })), o = cv._off || (cv._off = Object.assign(document.createElement('canvas'), { width: S, height: S }));
        const mg = m.getContext('2d'), d = cv._data || (cv._data = mg.createImageData(MN, MN));
        for (let k = 0; k < B.length; k++) d.data[k * 4 + 3] = 255 * smooth((p * 1.55 - B[k]) / .55);
        mg.putImageData(d, 0, 0);
        const og = o.getContext('2d');
        og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, S, S); og.drawImage(P.photo[i], 0, 0, S, S);
        og.globalAlpha = .6 * (1 - smooth(p)); og.globalCompositeOperation = 'source-atop'; og.drawImage(P.blank[i], 0, 0, S, S); og.globalAlpha = 1;
        og.globalCompositeOperation = 'destination-in'; og.drawImage(m, 0, 0, S, S);
        g.drawImage(o, 0, 0);
    }
    function overlay(kind) {
        addStyle();
        el = document.createElement('div'); el.className = 'gg-lens ' + kind; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'The Lens of Desire');
        const row = document.createElement('div'); row.className = 'gg-lens-row'; el.append(row);
        document.body.appendChild(el); document.body.classList.add('gg-lens-open');
        requestAnimationFrame(() => requestAnimationFrame(() => el && el.classList.add('on')));
        const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = 900; row.append(c); return c; };
        onOpen?.(); onMuffle?.(true);
        return canvas;
    }
    function shut() {
        if (!el) return;
        cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true);
        const gone = el; el = null; gone.classList.remove('on'); setTimeout(() => gone.remove(), 800);
        document.body.classList.remove('gg-lens-open');
        onMuffle?.(false); onClose?.();
    }
    // first time: both photos, developing together, then the conversation
    function develop() {
        phase = 'developing';
        const make = overlay('pair'), cvs = WHO.map(make), t0 = performance.now();
        window.addEventListener('keydown', onKey, true);
        let sounded = false;
        const tick = () => {
            if (!el || dead) return;
            const s = (performance.now() - t0) / 1000 - T.lift, p = clamp01(s / T.develop);
            if (s > 0 && !sounded) { sounded = true; playLensSound('develop'); }
            cvs.forEach((c, i) => compose(c, i, p));
            if (s < T.develop + T.look) { raf = requestAnimationFrame(tick); return; }
            phase = 'talking';
            talking = talk(() => { if (dead) return; talking = null; phase = 'done'; onDiscover?.(); shut(); });
        };
        tick();
    }
    // afterwards: one photo at a time
    let shown = 0, single = null, openedAt = 0;
    function look(i) {
        shown = i; openedAt = performance.now();
        const make = overlay('single'); single = make(); compose(single, i, 1);
        const foot = document.createElement('div'); foot.className = 'gg-lens-foot';
        const hint = document.createElement('span'); hint.className = 'gg-lens-hint'; hint.textContent = 'Left or right for the other photo. Esc, Enter or Space to put it down. Controller: A or B.';
        const other = document.createElement('button'); other.type = 'button'; other.textContent = 'OTHER PHOTO'; other.addEventListener('click', swap);
        const close = document.createElement('button'); close.type = 'button'; close.textContent = 'CLOSE'; close.addEventListener('click', shut);
        foot.append(hint, other, close); el.append(foot);
        window.addEventListener('keydown', onKey, true);
        setTimeout(() => close.focus({ preventScroll: true }), 400);
    }
    function swap() { shown = 1 - shown; compose(single, shown, 1); }
    function onKey(e) {
        if (!el || e.ctrlKey || e.metaKey) return;
        const act = actionForKey(e.key), go = e.key === 'Enter' || act === 'jump';
        if (phase === 'talking' && go) return;   // the talking box is listening for these
        e.preventDefault(); e.stopPropagation();
        if (phase !== 'done' || e.repeat || performance.now() - openedAt < 500) return;
        if (act === 'left' || act === 'right') { playLensSound('land'); swap(); return; }
        if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.textContent === 'OTHER PHOTO') { swap(); return; }
        if (go || e.key === 'Escape' || e.key === ' ' || e.key.toLowerCase() === 'e') shut();
    }

    const canUse = (ox, oy) => !el && (phase === 'waiting' || phase === 'done') && Math.hypot(ox - x, oy - y) < reach;
    return {
        update, draw, drawFront, canUse,
        photoAt(px, py) { return shots.findIndex(s => s.landed && Math.hypot(px - s.x, py - s.y) < photo * .52); },
        use(i, ox, oy) {   // i = the photo that was clicked; from the keyboard or controller, the nearer one
            if (!canUse(ox, oy)) return false;
            if (phase === 'waiting') develop();
            else look(i >= 0 ? i : Math.hypot(ox - rests[0].x, oy - rests[0].y) < Math.hypot(ox - rests[1].x, oy - rests[1].y) ? 0 : 1);
            return true;
        },
        isOpen: () => !!el,
        phase: () => phase,
        setDiscovered(v) { if (v && phase === 'asleep') { phase = 'done'; shots.forEach(land); } },   // a saved game: it has all happened already
        destroy() { dead = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true); document.body.classList.remove('gg-lens-open'); if (el) { el.remove(); el = null; } const k = talking; talking = null; k?.end?.(); }
    };
}
