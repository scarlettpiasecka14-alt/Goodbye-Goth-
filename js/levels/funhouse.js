/* Goodbye Goth - THE FUNHOUSE (Level 6 side quest). Four rooms, one piece of a broken rune in each; all four together are one extra life.

     tunnel   climb into the spinning barrel from the front (walk into it), stay on your feet, grab the piece as it comes round. Slide off either end and he has to climb back in.
              The left curtain is a joke door: he pops straight back out of the wrong place.
     clowns   he may only move while the clowns' eyes are dark. Walk into a box to open it: one holds the piece, the rest hold a clown (and the noise makes the eyes look). Seen moving = back to the curtain.
     mirrors  one reflection does not copy him properly. Walk through that mirror, three rounds in a row; the last one has the piece. A wrong mirror = back to the stairs.
     seesaw   the piece is on the high end, which drops when he climbs past the middle. Push crates onto the low end to hold it. Barrels drop from above; a barrel = back to the door.

   Each room's way onwards is shut (a drawn curtain, or a rope) until its piece is found. After 3 goes that went wrong, the room gets easier until it is done.
   Everything is done by walking (keys or left stick), so there is nothing extra to teach. Difficulty numbers: FUNHOUSE in level6-config.js.
   All pictures are Scarlett's (assets/environment/level6/). Drawn by code: the barrel's stripes, the glow in the clowns' eyes, the reflections, the shut curtains, the ropes, the shadows.

   level1.js owns Olly and calls: enter(room) - update(dt) - blocks(x, y) - open(door) - useDoor(door) - drawBack / drawFront (under / over Olly) - olly() / tomSpot() (how to draw them). */
import { FUNHOUSE as F } from './level6-config.js?v=12260';
import { playFunhouseSound as sound } from '../audio.js?v=12260';

const DIR = 'assets/environment/level6/', V = '.webp?v=12260';
const S = 1536 / 1672, a = v => v * S;          // a(): from a pixel in Scarlett's room picture to a world pixel
const FOOT = 27;                                 // his shoes are 27 px below his spot
const ROOMS = ['tunnel', 'clowns', 'mirrors', 'seesaw'];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), mix = (p, q, k) => p + (q - p) * k, rnd = (lo, hi) => lo + Math.random() * (hi - lo), pick = l => l[Math.floor(Math.random() * l.length)];
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const ready = im => !!im && im.complete && im.naturalWidth > 0;

export function createFunhouse(h) {   // h = what it may use from the level, see `fun` in level1.js
    const art = {};
    const pic = name => art[name] || (art[name] = Object.assign(new Image(), { src: DIR + (name === 'glass' ? 'mirror-glass' : name === 'dollhouse' ? 'dollhouse' : 'pieces/' + name) + V }));
    const st = () => h.state();                  // saved: { peeked, got: [4 x true/false], rune }
    const fails = { tunnel: 0, clowns: 0, mirrors: 0, seesaw: 0 };
    let room = null, idx = -1, T = 0, act = null, banner = null, iris = null, found = null, opened = 0, R = null, saidEasy = {};
    const easy = () => fails[room] >= F.failsForEasy;
    const rules = () => F[room][easy() ? 'easy' : 'normal'];
    const got = () => !!st().got[idx];
    const feet = () => h.y + FOOT;
    const pushing = () => ({ x: (h.held.right ? 1 : 0) - (h.held.left ? 1 : 0), y: (h.held.down ? 1 : 0) - (h.held.up ? 1 : 0) });

    // ---------- things every room shares ----------
    function enter(id) {
        room = ROOMS.includes(id) ? id : null; idx = ROOMS.indexOf(id);
        act = banner = iris = found = R = null; T = 0;
        if (!room) return;
        ['rune-1', 'rune-2', 'rune-3', 'rune-4'].forEach(pic);
        opened = got() ? 1 : 0;                   // 1 = the way onwards is open
        R = MAKE[room]();
    }
    function failed() {
        fails[room]++;
        if (easy() && !saidEasy[room]) { saidEasy[room] = true; banner = { text: h.text.trouble, t: 0 }; }
    }
    // the picture closes to a circle on Olly and opens again where the room starts
    function sendBack(x, y, then) { failed(); iris = { t: 0, x: h.x, y: h.y, tx: x, ty: y, then }; h.letGo(); }
    function giveFlow() {   // he has the piece
        st().got[idx] = true; h.save();
        found = { t: 0, i: idx }; sound('grab');
    }
    // a hop from where he is to a spot on the floor (or the barrel, or the plank). up = how high
    function hop(x, y, secs, up, then) { act = { kind: 'hop', t: 0, secs, x0: h.x, y0: h.y, x, y, up, then }; }

    function update(dt) {   // true = Olly is being moved from here this frame, so the level must not walk him about
        if (!room) return false;
        T += dt;
        if (banner && (banner.t += dt) > 5) banner = null;
        if (found && (found.t += dt) > 2.6) found = null;
        if (got() && opened < 1 && (!found || found.t > 1.2)) { if (!opened) sound('curtain'); opened = Math.min(1, opened + dt / .9); }
        if (iris) {
            const was = iris.t; iris.t += dt;
            if (was < .5 && iris.t >= .5) { h.place(iris.tx, iris.ty); iris.then?.(); }
            if (iris.t > 1) iris = null;
            return true;
        }
        if (act?.kind === 'hop') {
            act.t += dt; const k = clamp(act.t / act.secs, 0, 1), A = act;
            h.x = mix(A.x0, A.x, k); h.y = mix(A.y0, A.y, k);
            if (k >= 1) { act = null; A.then?.(); }
            R.update(dt, true); return true;
        }
        return !!R.update(dt, false);
    }
    const open = d => !act && !iris && (d.needs === undefined || (!!st().got[d.needs] && opened >= .6));   // (no doors in the middle of a hop)
    function olly() {
        const o = { lift: 0, alpha: 1, grow: 1, still: !!iris };
        if (act?.kind === 'hop') o.lift = Math.sin(Math.PI * clamp(act.t / act.secs, 0, 1)) * act.up;
        R?.olly?.(o); return o;
    }

    // ---------- shared drawing ----------
    function shadow(c, x, y, w, k = 1) { c.fillStyle = `rgba(24,2,18,${.36 * k})`; c.beginPath(); c.ellipse(x, y, w, w * .26, 0, 0, 7); c.fill(); }
    function sprite(c, name, x, bottom, high, o = {}) {   // stands a piece on the floor at x, `high` px tall
        const im = pic(name); if (!ready(im)) return 0;
        const w = high * im.naturalWidth / im.naturalHeight * (o.wide || 1);
        c.save(); c.translate(x, bottom); if (o.turn) c.rotate(o.turn); c.drawImage(im, -w / 2, -high, w, high); c.restore(); return w;
    }
    // a shut curtain over an archway: folds in the same reds as the picture, in 3 px steps so it reads as pixel art. k = how far it has opened
    const drapes = {};
    function drape(c, x0, x1, top, bottom, k) {
        if (k >= 1) return;
        const w = x1 - x0, r = w / 2, key = [x0, top].join();
        let cv = drapes[key];
        if (!cv) {
            const px = 3, W = Math.ceil(w / px), H = Math.ceil((bottom - top) / px); cv = drapes[key] = document.createElement('canvas'); cv.width = W; cv.height = H;
            const g = cv.getContext('2d'), tones = ['#4a0618', '#7a0c24', '#a81230', '#c91c3c', '#a81230', '#7a0c24'];
            for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
                const fold = (i / W * 6 + Math.sin(j / H * 3 + i * .2) * .12) % 1, n = Math.abs(i - W / 2) < .8 ? 0 : Math.floor(fold * 6);
                g.fillStyle = tones[n]; g.fillRect(i, j, 1, 1);
                const shade = j < 5 ? .45 : j > H - 4 ? .35 : 0; if (shade) { g.fillStyle = `rgba(20,0,14,${shade})`; g.fillRect(i, j, 1, 1); }
            }
            g.fillStyle = '#e8a030'; g.fillRect(0, H - 3, W, 1); g.fillStyle = '#8f4a12'; g.fillRect(0, H - 2, W, 1);
        }
        c.save(); c.beginPath(); c.moveTo(x0, bottom); c.lineTo(x0, top + r); c.arc(x0 + r, top + r, r, Math.PI, 0); c.lineTo(x1, bottom); c.closePath(); c.clip();
        c.imageSmoothingEnabled = false; const half = w / 2, show = half * (1 - smooth(k));
        c.drawImage(cv, 0, 0, cv.width / 2, cv.height, x0, top, show, bottom - top); c.drawImage(cv, cv.width / 2, 0, cv.width / 2, cv.height, x1 - show, top, show, bottom - top);
        c.restore();
    }
    // a velvet rope between two of the picture's gold posts; it drops when the way is open
    function rope(c, x0, y0, x1, y1, k) {
        if (k >= 1) return;
        c.save(); c.globalAlpha = 1 - k; c.lineCap = 'round';
        for (const [col, w, up] of [['#1c0410', 17, 0], ['#8e0f2a', 11, 0], ['#d42a48', 4, 3]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0 - up); c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 52 + k * 90 - up, x1, y1 + k * 60 - up); c.stroke(); }
        for (const [x, y] of [[x0, y0], [x1, y1 + k * 60]]) { c.fillStyle = '#1c0410'; c.fillRect(x - 9, y - 9, 18, 18); c.fillStyle = '#f0a52c'; c.fillRect(x - 6, y - 6, 12, 12); c.fillStyle = '#ffe28a'; c.fillRect(x - 4, y - 5, 5, 4); }
        c.restore();
    }
    const PLACE = [[-55, -55], [55, -55], [-55, 55], [54, 55]];
    function runePiece(c, i, x, y, size, turn = 0) { const im = pic('rune-' + (i + 1)); if (!ready(im)) return; c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(im, -size / 2, -size / 2, size, size * im.naturalHeight / im.naturalWidth); c.restore(); }
    function glow(c, x, y, r, rgb, al) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${al})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

    // ======================================================= 1. THE SPINNING TUNNEL
    const B = { x0: a(345), x1: a(1332), feet: a(434), cx: a(838), top: a(166), bottom: a(446) };
    function makeTunnel() {
        const t = { on: false, time: 0, v: got() ? 26 : 95, want: 95, turnIn: 2, roll: 0, own: 0, piece: null, wait: 1.6, jokes: 0, joke: null };
        const inside = () => t.on;
        function climbIn() { sound('hop'); hop(clamp(h.x, B.x0 + 70, B.x1 - 70), B.feet - FOOT, .38, 44, () => { t.on = true; t.time = 0; t.own = 0; t.piece = null; t.wait = 1.4; }); }
        function climbOut() { t.on = false; t.piece = null; sound('hop'); hop(clamp(h.x, a(300), a(1375)), a(530) - FOOT, .36, 40); }
        function fallOff(side) { t.on = false; t.piece = null; failed(); sound('tumble'); hop(side < 0 ? a(330) : a(1345), a(590) - FOOT, .5, 70, () => sound('thud')); }
        // the joke door: in on the left, out of somewhere silly
        function joke() {
            const n = t.jokes++ % 3; h.letGo(); sound('curtain');
            t.joke = { t: 0, n, out: false }; act = { kind: 'joke' };
        }
        function runJoke(dt) {
            const j = t.joke; j.t += dt;
            if (!j.out && j.t > .75) {
                j.out = true; sound('boing');
                const done = () => { t.joke = null; sound('thud'); };
                if (j.n === 0) { h.place(a(836), a(585) - FOOT - 640); h.face('down'); hop(a(836), a(640) - FOOT, .62, 0, done); }                       // out of the ceiling
                else if (j.n === 1) { h.place(a(700), B.feet - FOOT); h.face('down'); hop(a(640), a(600) - FOOT, .5, 90, done); }                       // out of the barrel
                else { h.place(768, 905); h.face('up'); hop(768, 720, .55, 60, done); }                                                                  // back in through the front
            }
        }
        return {
            joke,
            update(dt, hopping) {
                const r = F.tunnel[easy() ? 'easy' : 'normal'];
                // the barrel never stops; it only idles once the piece is found
                t.turnIn -= dt; if (t.on) t.time += dt;
                if (t.turnIn <= 0) {
                    const hard = mix(r.drag[0], r.drag[1], clamp(t.time / 14, 0, 1)), way = Math.random() < .55 ? -Math.sign(t.want || 1) : Math.sign(t.want || 1);
                    t.want = way * hard * rnd(.85, 1); t.turnIn = rnd(...r.turn); if (t.on) sound('creak');
                }
                const want = got() ? 26 : t.want; t.v += clamp(want - t.v, -430 * dt, 430 * dt); t.roll += t.v * dt;
                if (t.joke && !hopping) { runJoke(dt); return true; }
                if (hopping) return true;
                if (!inside()) {   // on the floor: walking up into the barrel climbs in
                    if (h.held.up && !got() && feet() < a(498) && h.x > a(372) && h.x < a(1300)) { climbIn(); return true; }
                    return false;
                }
                // ---- in the barrel ----
                const p = pushing(); t.own += clamp(p.x * 240 - t.own, -1500 * dt, 1500 * dt);
                h.x += (t.own + t.v) * dt; h.y = B.feet - FOOT;
                if (p.y > 0) { climbOut(); return true; }
                if (h.x < B.x0 + 22) { fallOff(-1); return true; }
                if (h.x > B.x1 - 22) { fallOff(1); return true; }
                if (!t.piece) {
                    if ((t.wait -= dt) <= 0) { let x; do x = rnd(B.x0 + 120, B.x1 - 120); while (Math.abs(x - h.x) < (easy() ? 60 : 210) || (easy() && Math.abs(x - h.x) > 320)); t.piece = { x, k: 0 }; }
                } else {
                    t.piece.k += dt / 2;                                   // 0 to 1 = down the back of the barrel; then it stays in reach for `window`
                    const down = (t.piece.k - .86) * 2;
                    if (down > 0 && Math.abs(t.piece.x - h.x) < 48) { t.piece = null; t.on = false; giveFlow(); hop(clamp(h.x, a(400), a(1290)), a(545) - FOOT, .45, 60); return true; }
                    if (down > r.window) { t.piece = null; t.wait = r.gap; }
                }
                return true;
            },
            olly(o) {
                if (t.joke && !t.joke.out) o.alpha = 0;
                if (t.on && !act) { const lean = Math.sin(T * 9) * 3; o.lift = Math.abs(lean); o.walking = true; }
            },
            tomSpot() { return t.on || act ? { x: a(836), y: a(610) - FOOT } : t.joke ? { x: a(260), y: a(600) - FOOT } : null; },
            back(c) {
                // stripes painted on the inside of the barrel. They wind round it, so as it turns they travel sideways.
                c.save(); c.beginPath();
                [[392, 163], [1290, 163], [1332, 205], [1349, 300], [1332, 395], [1302, 445], [376, 445], [342, 395], [326, 300], [342, 205]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](a(x), a(y))); c.closePath(); c.clip();
                const wide = 128, step = 4;
                for (let y = B.top - 2; y < B.bottom + 4; y += step) {
                    const u = clamp((y - B.top) / (B.bottom - B.top), 0, 1), turn = Math.acos(1 - 2 * u) / Math.PI;
                    c.fillStyle = `rgba(255,186,150,${.1 + .34 * Math.sin(u * Math.PI * .5) ** 2})`;
                    let x = ((t.roll + turn * wide * 1.6) % (wide * 2) + wide * 2) % (wide * 2) - wide * 2 + B.x0 - 60;
                    for (x = Math.round(x / 3) * 3; x < B.x1 + 40; x += wide * 2) c.fillRect(x, y, wide, step);
                }
                const p = t.piece;
                if (p) {
                    const k = Math.min(1, p.k), y = mix(B.top - 30, B.bottom - 38, (1 - Math.cos(k * Math.PI)) / 2), down = p.k > .86;
                    c.globalCompositeOperation = 'lighter'; glow(c, p.x, y, down ? 74 : 50, '255,220,120', down ? .5 : .28); c.globalCompositeOperation = 'source-over';
                    runePiece(c, 0, p.x, y, 62, Math.sin(p.k * 5) * .5);
                }
                c.restore();
                drape(c, a(1467), a(1565), a(178), a(346), opened);
            },
            debug: t
        };
    }

    // ======================================================= 2. THE CLOWNS
    const EYES = [[531, 187], [653, 187], [1019, 187], [1139, 187]].map(([x, y]) => [a(x), a(y)]);
    const BOXES = [[455, 640], [690, 770], [900, 600], [1130, 760], [1345, 640]].map(([x, y]) => [a(x), a(y)]);
    function makeClowns() {
        const done = got();
        const t = { eyes: 'dark', left: 2.4, lit: 0, look: { x: 0, y: 0 }, seen: 0, px: h.x, py: h.y, boxes: BOXES.map(([x, y]) => ({ x, y, open: done, t: 9, clown: false })), prize: 1 + Math.floor(Math.random() * 4), press: 0 };   // the first box he comes to never has it
        if (done) { t.eyes = 'asleep'; t.boxes[t.prize].empty = true; }
        const size = y => 74 * h.sizeAt(y - FOOT);
        function openBox(i) {
            const b = t.boxes[i]; b.open = true; b.t = 0;
            if (i === t.prize) { giveFlow(); return; }
            b.clown = true; sound('boing');
            if (t.eyes === 'dark') { t.eyes = 'warn'; t.left = rules().warn + .25; sound('creak'); }   // the noise makes them look
        }
        return {
            update(dt) {
                const r = F.clowns[easy() ? 'easy' : 'normal'];
                t.boxes.forEach(b => { b.t += dt; });
                const moved = Math.hypot(h.x - t.px, h.y - t.py) > .4 && !iris; t.px = h.x; t.py = h.y;
                if (t.eyes !== 'asleep' && t.seen <= 0) {
                    t.left -= dt;
                    if (t.left <= 0) {
                        if (t.eyes === 'dark') { t.eyes = 'warn'; t.left = r.warn; sound('creak'); }
                        else if (t.eyes === 'warn') { t.eyes = 'watch'; t.left = rnd(...r.watch); t.since = 0; }
                        else { t.eyes = 'dark'; t.left = rnd(...r.dark); }
                    }
                }
                const want = t.eyes === 'watch' ? 1 : t.eyes === 'warn' ? .22 + .16 * Math.sin(T * 38) : 0;
                t.lit += (want - t.lit) * (1 - Math.exp(-dt * 14));
                t.look.x += (h.x - t.look.x) * (1 - Math.exp(-dt * 9)); t.look.y += (h.y - 60 - t.look.y) * (1 - Math.exp(-dt * 9));
                if (t.seen > 0) { t.seen -= dt; if (t.seen <= 0) { t.eyes = 'dark'; t.left = 2; sendBack(172, 470); } return true; }
                if (t.eyes === 'watch') { t.since += dt; if (moved && t.since > r.grace && Math.hypot(h.x - 172, h.y - 470) > 110) { t.seen = .6; h.letGo(); sound('caught'); return true; } }
                // walking into a shut box opens it
                const p = pushing(); let at = -1;
                if (p.x || p.y) t.boxes.forEach((b, i) => { if (!b.open && this.touching(h.x + p.x * 14, h.y + p.y * 14, b)) at = i; });
                t.press = at >= 0 && t.eyes !== 'watch' ? t.press + dt : 0;
                if (t.press > .22) { t.press = 0; openBox(at); }
                return false;
            },
            touching(x, y, b) { const w = size(b.y) * .42; return Math.abs(x - b.x) < w + 20 && y + FOOT > b.y - 34 && y + FOOT < b.y + 12; },
            click(x, y) { const i = t.boxes.findIndex(b => !b.open && Math.abs(x - b.x) < size(b.y) * .5 && y < b.y + 8 && y > b.y - size(b.y) * 1.2 && Math.hypot(h.x - b.x, feet() - b.y) < 135); if (i >= 0 && t.eyes !== 'watch') openBox(i); return i >= 0; },
            hover(x, y) { return t.boxes.some(b => !b.open && Math.abs(x - b.x) < size(b.y) * .5 && y < b.y + 8 && y > b.y - size(b.y) * 1.2 && Math.hypot(h.x - b.x, feet() - b.y) < 135); },
            blocks(x, y) { return (!got() || opened < .6) && y + FOOT < a(505) && x > a(1330) ? true : t.boxes.some(b => this.touching(x, y, b) && !this.touching(h.x, h.y, b)); },
            olly(o) { if (t.seen > 0) o.still = true; },
            back(c) {
                if (t.lit > .02) {
                    c.save(); c.globalCompositeOperation = 'lighter';
                    EYES.forEach(([x, y]) => {
                        glow(c, x, y, 82, '255,196,60', .75 * t.lit);
                        c.fillStyle = `rgba(255,214,90,${.95 * t.lit})`; c.beginPath();
                        for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? .27 : 1; c.lineTo(x + Math.cos(an) * 38 * q, y + Math.sin(an) * 46 * q); } c.fill();
                    });
                    c.globalCompositeOperation = 'source-over';
                    EYES.forEach(([x, y]) => { const d = Math.hypot(t.look.x - x, t.look.y - y) || 1; c.fillStyle = `rgba(40,4,30,${t.lit})`; c.beginPath(); c.arc(x + (t.look.x - x) / d * 7, y + (t.look.y - y) / d * 8, 6.5, 0, 7); c.fill(); });
                    c.restore();
                }
                rope(c, a(1354), a(392), a(1599), a(418), opened);
                this.boxes(c, false);
            },
            boxes(c, front) {
                t.boxes.forEach((b, i) => {
                    if ((b.y > feet()) !== front) return;
                    const hi = size(b.y); shadow(c, b.x, b.y - 4, hi * .46);
                    if (!b.open) {
                        sprite(c, 'box-closed', b.x + (t.press > 0 && this.touching(h.x + pushing().x * 14, h.y + pushing().y * 14, b) ? Math.sin(T * 60) * 2 : 0), b.y, hi);
                    } else {
                        const wide = hi * 391 / 327;
                        sprite(c, 'box-open', b.x + hi * .02, b.y, wide);
                        if (b.clown) {   // the lid flies up, the clown shoots out, overshoots and wobbles to a stop
                            const k = Math.min(1, b.t / .14), bounce = 1 + Math.exp(-b.t * 3.2) * Math.sin(b.t * 17) * .3;
                            c.save(); c.beginPath(); c.rect(b.x - 200, b.y - 600, 400, 600 - hi * .6); c.clip();
                            sprite(c, 'jack', b.x - hi * .02, b.y - hi * .5, Math.max(1, hi * 1.25 * k * bounce), { turn: Math.sin(b.t * 9) * .22 * Math.exp(-b.t * .9) + Math.sin(T * 1.7 + i) * .03 }); c.restore();
                        }
                    }
                });
            },
            front(c) {
                this.boxes(c, true);
                if (t.lit > .3) {   // the light from each face follows him about
                    c.save(); c.globalCompositeOperation = 'lighter';
                    [[592, 200], [1080, 200]].forEach(([fx, fy]) => {
                        const x0 = a(fx), y0 = a(fy), tx = t.look.x, ty = t.look.y + 85, g = c.createLinearGradient(x0, y0, tx, ty);
                        g.addColorStop(0, `rgba(255,206,90,${.34 * t.lit})`); g.addColorStop(1, `rgba(255,206,90,${.12 * t.lit})`); c.fillStyle = g;
                        c.beginPath(); c.moveTo(x0 - 60, y0); c.lineTo(tx - 105, ty); c.ellipse(tx, ty, 105, 30, 0, Math.PI, 0, true); c.lineTo(x0 + 60, y0); c.closePath(); c.fill();
                    });
                    c.restore();
                }
            },
            debug: t
        };
    }

    // ======================================================= 3. THE MIRRORS
    const GLASS = [390, 628, 866, 1108, 1350].map(a), WARP = [1.22, .82, 1.02, .88, 1.16];   // each mirror stretches or squashes him a bit, as funhouse mirrors do
    function makeMirrors() {
        const t = { round: 0, odd: -1, how: '', past: [], cv: document.createElement('canvas'), through: null }; t.cv.width = 1536; t.cv.height = 420; pic('glass');
        function deal() { const list = F.mirrors[easy() ? 'easy' : 'normal']; let n; do n = Math.floor(Math.random() * 5); while (n === t.odd); t.odd = n; t.how = pick(list[Math.min(t.round, list.length - 1)]); }
        if (!got()) deal();
        function walkInto(i) {
            h.letGo(); h.face('up'); sound('mirror'); t.through = { i, t: 0, y: h.y, x: h.x };
        }
        function runThrough(dt) {
            const w = t.through; w.t += dt;
            if (!w.out) {
                h.x = mix(w.x, GLASS[w.i], smooth(w.t / .3)); h.y = w.y - smooth(w.t / .5) * 22;
                if (w.t < .62) return;
                if (w.i !== t.odd) { t.through = null; t.round = 0; h.place(w.x, w.y); sendBack(1375, 510, deal); w.gone = true; return; }
                t.round++;
                const rounds = F.mirrors[easy() ? 'easy' : 'normal'].length, last = t.round >= rounds;
                w.out = true; w.t = 0; w.last = last; let to = w.i; if (!last) do to = Math.floor(Math.random() * 5); while (to === w.i);
                h.place(GLASS[to], w.y - 16); h.face('down'); sound('mirror');
                if (last) giveFlow(); else deal();
            } else { h.y = Math.min(w.y + 34, h.y + 110 * dt); if (w.t > .5) t.through = null; }
        }
        return {
            update(dt) {
                t.past.push({ T, x: h.x, y: h.y, dir: h.dir, walking: h.walking }); while (t.past.length > 2 && t.past[1].T < T - .5) t.past.shift();
                if (t.through) { runThrough(dt); return true; }
                if (!got() && h.held.up && feet() < a(486)) { const i = GLASS.findIndex(x => Math.abs(h.x - x) < a(56)); if (i >= 0) { walkInto(i); return true; } }
                return false;
            },
            blocks(x, y) { return (!got() || opened < .6) && x < a(300) && y + FOOT < a(474); },
            olly(o) {
                const w = t.through; if (!w) return;
                o.walking = true; o.alpha = w.out ? smooth(w.t / .35) : 1 - smooth((w.t - .22) / .36); if (!w.out) o.grow = 1 - .08 * smooth(w.t / .6);
            },
            back(c) {
                const g = t.cv.getContext('2d'), now = { x: h.x, y: h.y, dir: h.dir, walking: h.walking }, late = t.past[0] || now;
                g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1536, 420);
                GLASS.forEach(mx => glow(g, mx, a(330), 150, '150,96,200', .6));   // a soft light in the glass, so he stands out from it
                const flip = { up: 'down', down: 'up', left: 'left', right: 'right' };
                if (!t.through) GLASS.forEach((mx, i) => {
                    let p = { ...now }, dir = flip[p.dir], along = (p.x - mx) * .13;
                    if (i === t.odd && !got()) {
                        if (t.how === 'late') { p = { ...late }; dir = flip[p.dir]; along = (p.x - mx) * .13; }
                        else if (t.how === 'steps') p.walking = !p.walking;
                        else if (t.how === 'back') dir = p.dir;
                        else if (t.how === 'opposite') { dir = p.dir === 'left' ? 'right' : p.dir === 'right' ? 'left' : dir; along = (mx - p.x) * .13; }
                    }
                    const far = clamp((p.y - 402) / 330, 0, 1), size = 1.42 * (1 - .24 * far), foot = a(440) - far * 26;   // further away from the glass = smaller and higher up in it
                    g.save(); g.beginPath(); g.rect(mx - a(80), 0, a(160), 420); g.clip();
                    g.translate(mx + clamp(along, -24, 24), foot); g.scale(WARP[i], 2 - WARP[i] > 1 ? 1.04 : .98); g.transform(1, 0, Math.sin(i * 2.3) * .05, 1, 0, 0);
                    h.drawTom(g, (p.dir === 'left' ? 1 : -1) * 48, -6, size);
                    h.drawOlly(g, 0, -FOOT * size, size, p.walking, dir);
                    g.restore();
                });
                // tint him to the purple of the glass, keep him inside the frames, and add a soft shine
                g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(120,60,170,.16)'; g.fillRect(0, 0, 1536, 420);
                g.globalCompositeOperation = 'source-over'; GLASS.forEach((mx, i) => { g.fillStyle = 'rgba(214,170,255,.07)'; g.beginPath(); const s = mx - 60 + Math.sin(T * .5 + i) * 8; g.moveTo(s + 40, 100); g.lineTo(s + 78, 100); g.lineTo(s + 26, 420); g.lineTo(s - 12, 420); g.fill(); });
                const w = t.through; if (w) { g.globalCompositeOperation = 'lighter'; const k = Math.sin(clamp(w.t / .62, 0, 1) * Math.PI); glow(g, w.out ? h.x : GLASS[w.i], a(300), 190, '190,110,255', .5 * k); }
                g.globalCompositeOperation = 'destination-in'; if (ready(pic('glass'))) g.drawImage(pic('glass'), 0, 0, 1536, 941 * S); else g.clearRect(0, 0, 1536, 420);
                c.drawImage(t.cv, 0, 0);
                drape(c, a(101), a(229), a(181), a(462), opened);
            },
            debug: t
        };
    }

    // ======================================================= 4. THE SEE-SAW
    const W = { x: a(800), base: a(565), up: 98, half: 303, tilt: .2 };
    function makeSeesaw() {
        const done = got(), LOW = .2;
        const t = { th: done ? 0 : LOW, vth: 0, on: false, u: 0, piece: { up: 0, v: 0 }, tipped: 0, barrels: [], next: 2.4,
            crates: [[560, 740], [1010, 730], [1345, 700]].map(([x, y]) => ({ x: a(x), y: a(y), on: done, k: 1 })) };
        const loaded = () => t.crates.filter(q => q.on).length;
        const at = (u, up = 0) => ({ x: W.x + Math.cos(t.th) * u * W.half + Math.sin(t.th) * up, y: W.base - W.up + Math.sin(t.th) * u * W.half - Math.cos(t.th) * up });   // a point on the plank: u = -1 left end, 1 right end
        const maxU = () => (loaded() ? .34 : .96);
        const inZone = (x, fy) => x > W.x - W.half - 18 && x < W.x + W.half + 30 && fy < W.base + 14;
        const CR = 56, CD = 34;   // a crate's half-width and half-depth on the floor
        const crateHit = (x, fy, q, w = 20) => !q.on && Math.abs(x - q.x) < CR + w && Math.abs(fy - q.y) < CD + 4;
        const canSit = (x, y, me) => x > a(230) && x < a(1440) && y > a(535) && y < a(748) && !inZone(x, y - CD) && !t.crates.some(q => q !== me && !q.on && Math.abs(q.x - x) < CR * 2 && Math.abs(q.y - y) < CD * 2);
        function load(q) { q.on = true; q.from = { x: q.x, y: q.y }; q.k = 0; sound('hop'); }
        function offPlank(x, y, up) { t.on = false; hop(x, y - FOOT, .42, up); }
        function tip() {   // his weight wins: the high end comes down, he slides off it and the piece is thrown into the air
            t.tipped = 1.5; failed(); sound('thud'); t.piece.v = 520; t.on = false;
            hop(W.x - W.half - 56, W.base + 40 - FOOT, .5, 40);
        }
        function push(dx, dy) {   // he is walking into a crate: shove it the same way
            const nx = h.x + dx, nf = feet() + dy;
            for (const q of t.crates) {
                if (!crateHit(nx, nf, q)) continue;
                const side = Math.abs(h.x - q.x) >= CR + 19 || Math.abs(feet() - q.y) < CD * .6, qx = q.x + (side ? dx : 0), qy = q.y + (side ? 0 : dy);
                if (!canSit(qx, qy, q)) { if (qx > W.x + W.half * .3 && qx < W.x + W.half + 95 && qy - CD < W.base + 20) load(q); continue; }
                q.x = qx; q.y = qy; t.drag = .12;
                if (qx > W.x + W.half * .3 && qx < W.x + W.half + 95 && qy - CD < W.base + 26) load(q);
            }
        }
        return {
            update(dt, hopping) {
                const r = F.seesaw[easy() ? 'easy' : 'normal'], p = pushing(), n = loaded();
                t.crates.forEach(q => { if (q.on && q.k < 1) { q.k = Math.min(1, q.k + dt / .45); if (q.k >= 1) { sound('clunk'); t.vth += .3; } } });
                t.drag = Math.max(0, (t.drag || 0) - dt); if (t.drag > 0 && T > (t.scrape || 0)) { t.scrape = T + .2; sound('scrape'); }
                // how the plank swings: the crates pull the right end down, Olly pulls down whichever side he is on
                const weight = .35 + .8 * t.crates.filter(q => q.on && q.k >= 1).length + (t.on ? 2.6 * (r.crates === 2 ? .72 : 1) * t.u : 0);
                t.vth += (clamp(weight, -1.4, 1.4) * 5 - t.vth * 2.4) * dt; if (t.tipped > .9) t.vth = Math.min(t.vth, -1.2);
                t.th += t.vth * dt;
                if (t.th > LOW) { if (t.vth > .7) sound('clunk'); t.th = LOW; t.vth *= -.16; } if (t.th < -LOW) { t.th = -LOW; t.vth = 0; }
                t.tipped = Math.max(0, t.tipped - dt);
                if (t.piece.v || t.piece.up > 0) { t.piece.v -= 900 * dt; t.piece.up += t.piece.v * dt; if (t.piece.up <= 0) { t.piece.up = 0; t.piece.v = 0; sound('clunk'); } }
                this.roll(dt, r, hopping);
                if (iris) return true;
                if (hopping) return true;
                if (t.on) {
                    t.u += p.x * 215 / W.half * dt;
                    if (t.u > maxU()) { if (n) t.u = maxU(); else { offPlank(W.x + W.half + 62, W.base + 34, 30); return true; } }
                    const q = at(t.u, -12); h.x = q.x; h.y = q.y - FOOT;
                    if (p.y > 0 && !p.x) { offPlank(h.x, W.base + 44, 40); return true; }
                    if (t.th < -.06 && t.u < 0) { tip(); return true; }
                    if (t.u < -.83 && !got()) { t.on = false; giveFlow(); hop(h.x, W.base + 60 - FOOT, .5, 60); return true; }
                    return true;
                }
                if (p.x || p.y) { const len = Math.hypot(p.x, p.y); push(p.x / len * 240 * dt, p.y / len * 240 * dt); }
                // walking up into the plank climbs on, but only where it is low enough to reach
                if (h.held.up && !got() && t.tipped <= 0 && feet() < W.base + 24 && t.th > .1) {
                    const u = (h.x - W.x) / W.half; if (u > -.2 && u < maxU() + .1) { t.u = Math.min(u, maxU()); const q = at(t.u, -12); sound('hop'); hop(q.x, q.y - FOOT, .32, 34, () => { t.on = true; }); return true; }
                }
                return false;
            },
            roll(dt, r, hopping) {
                if (!got() && !iris && (t.next -= dt) <= 0) {
                    t.next = r.every * (1 - .1 * loaded()) * rnd(.85, 1.15);
                    const x = clamp(h.x + rnd(-190, 190) + pushing().x * 90, a(190), a(1480));
                    t.barrels.push({ x, y: Math.abs(x - W.x) < W.half + 120 ? W.base + 74 : a(545), z: 760, wait: r.warn, v: 0, t: 0 });
                }
                for (const b of t.barrels) {
                    if (b.wait > 0) { b.wait -= dt; continue; }
                    if (b.z > 0 || b.v) { b.v -= 2300 * dt; b.z += b.v * dt; if (b.z <= 0) { b.z = 0; if (b.v < -300) { sound('thud'); b.v *= -.22; b.landed = true; } else { b.v = 0; b.landed = true; } } }
                    if (b.landed) { b.t += dt; b.y += r.roll * Math.min(1, .35 + b.t) * dt; if (!b.v && t.crates.some(q => !q.on && Math.abs(q.x - b.x) < CR + 60 && b.y > q.y - 62 && b.y < q.y)) { b.v = 620; b.z = 1; sound('hop'); } }   // barrels jump over crates
                    if (!hopping && !iris && !t.on && !got() && b.z < 70 && Math.abs(b.x - h.x) < 92 && Math.abs(b.y - feet()) < 26 && !(h.x > a(1420) && feet() < a(535))) { sound('thud'); sendBack(1394, 460, () => { t.barrels = []; t.next = 2.2; }); return; }
                }
                t.barrels = t.barrels.filter(b => b.y < 1060);
            },
            blocks(x, y) {
                const fy = y + FOOT;
                if ((!got() || opened < .6) && x < a(330) && fy < a(520)) return true;
                if (inZone(x, fy) && !inZone(h.x, feet())) return true;
                return t.crates.some(q => crateHit(x, fy, q) && !crateHit(h.x, feet(), q));
            },
            tomSpot() { return t.on || act ? { x: W.x + 150, y: W.base + 90 - FOOT } : null; },
            olly(o) { if (t.on) o.walking = !!pushing().x; },
            back(c) {
                rope(c, a(68), a(428), a(319), a(428), opened);
                // the see-saw: stand, plank, crates riding on its low end, the piece on its high end
                shadow(c, W.x, W.base - 4, 300, .8);
                const pv = pic('pivot'), pl = pic('plank');
                if (ready(pv)) { const k = .82; c.drawImage(pv, W.x - pv.naturalWidth * k / 2, W.base - pv.naturalHeight * k, pv.naturalWidth * k, pv.naturalHeight * k); }
                c.save(); c.translate(W.x, W.base - W.up); c.rotate(t.th);
                if (ready(pl)) c.drawImage(pl, -W.half - 6, -38, W.half * 2 + 12, 76);
                const spot = [[.86, 0], [.52, 0], [.69, 1]]; let n = 0;
                t.crates.forEach(q => { if (!q.on) return; const [u, row] = spot[n++]; q.u = u; q.row = row; if (q.k >= 1) sprite(c, 'crate', u * W.half, 6 - row * 78, 100); });
                c.restore();
                t.crates.forEach(q => { if (q.on && q.k < 1) { const e = at(q.u, -6 + q.row * 78); sprite(c, 'crate', mix(q.from.x, e.x, q.k), mix(q.from.y, e.y, q.k) - Math.sin(q.k * Math.PI) * 90, 104); } });
                if (!got()) { const e = at(-.9, 34 + t.piece.up); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, e.x, e.y, 66, '255,220,120', .34 + .08 * Math.sin(T * 3)); c.restore(); runePiece(c, 3, e.x, e.y, 58, t.th + t.piece.up * .02); }
                this.loose(c, false);
            },
            loose(c, front) {   // crates on the floor and barrels, sorted so nearer things cover further ones
                const mine = t.on || act ? W.base + 20 : feet();
                [...t.crates.filter(q => !q.on).map(q => ({ y: q.y + CD, q })), ...t.barrels.map(b => ({ y: b.y, b }))].sort((m, k) => m.y - k.y).forEach(({ y, q, b }) => {
                    if ((y > mine) !== front) return;
                    if (q) { shadow(c, q.x, q.y + 16, 60); sprite(c, 'crate', q.x, q.y + 28, 124); return; }
                    const hi = 118 * mix(.92, 1.12, clamp((b.y - 480) / 320, 0, 1));
                    shadow(c, b.x, b.y - 4, (b.wait > 0 ? 40 + 44 * (1 - b.wait) : 84), b.wait > 0 ? .9 : 1);
                    if (b.wait <= 0) sprite(c, 'barrel', b.x, b.y - b.z + Math.sin(b.t * 26) * 1.5, hi);
                });
            },
            front(c) { this.loose(c, true); },
            debug: t
        };
    }
    const MAKE = { tunnel: makeTunnel, clowns: makeClowns, mirrors: makeMirrors, seesaw: makeSeesaw };

    // ---------- over everything in the room ----------
    function drawFront(c) {
        if (!room) { if (found) drawFound(c); return; }
        R.front?.(c);
        if (found) drawFound(c);
        if (banner) {
            const k = Math.min(1, banner.t * 3, (5 - banner.t) * 3); c.save(); c.globalAlpha = k; c.font = 'italic 700 25px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            const w = c.measureText(banner.text).width + 70; c.fillStyle = 'rgba(30,10,26,.92)'; c.strokeStyle = '#ef87aa'; c.lineWidth = 2; c.beginPath(); c.roundRect(768 - w / 2, 92, w, 58, 16); c.fill(); c.stroke();
            c.fillStyle = '#ffe9f1'; c.fillText(banner.text, 768, 122); c.restore();
        }
        if (iris) {
            const k = iris.t < .5 ? 1 - smooth(iris.t / .42) : smooth((iris.t - .58) / .42), x = iris.t < .5 ? iris.x : iris.tx, y = (iris.t < .5 ? iris.y : iris.ty) - 60;
            c.save(); c.fillStyle = '#0a020c'; c.beginPath(); c.rect(-400, -400, 2400, 1900); c.arc(x, y, Math.max(0, k * 1500), 0, 7, true); c.fill('evenodd'); c.restore();
        }
    }
    // the piece floats up and slots into the rune, with gaps where the missing ones go
    function drawFound(c) {
        const t = found.t, inn = smooth(t / .7), al = Math.min(1, t * 4, (2.6 - t) * 2.5), x = h.x, y = Math.max(150, h.y - 250), have = st().got, big = .62;
        c.save(); c.globalAlpha = clamp(al, 0, 1); c.globalCompositeOperation = 'lighter'; glow(c, x, y, 190, '255,200,110', .4); c.globalCompositeOperation = 'source-over';
        c.fillStyle = 'rgba(30,6,28,.62)'; c.strokeStyle = 'rgba(240,165,44,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 112 * big + 6, 0, 7); c.fill(); c.stroke();
        PLACE.forEach(([px, py], i) => {
            if (!have[i]) return;
            const fly = i === found.i ? 1 - inn : 0;
            runePiece(c, i, x + px * big * (1 + fly * .6), y + py * big + fly * 190, 108 * big * (1 + fly * .5), fly * 1.4);
        });
        c.restore();
    }

    // ======================================================= THE DOLLHOUSE PICTURE: the peek before the first room, and the ride down the slide
    // Points on Scarlett's 1536 x 1024 picture: [seconds to get there, x, feet y, height of Olly, which way he faces]. h: 0 = out of sight.
    const PEEK = [[0, 465, 1010, 128, 'up'], [.9, 460, 905, 118, 'up'], [.5, 440, 850, 104, 'up'], [.25, 440, 846, 0, 'right'], [.8, 785, 888, 0, 'right'], [.2, 800, 890, 116, 'right'], [1.5, 1200, 900, 116, 'right'],
        [1.1, 1318, 660, 104, 'right'], [.7, 1262, 482, 98, 'up'], [.3, 1200, 520, 98, 'left'], [1.1, 895, 538, 100, 'left'], [.15, 870, 534, 0, 'left'], [.25, 800, 536, 100, 'left'], [1.5, 325, 520, 98, 'left']];
    const SLIDE = [[0, 262, 500, 88], [.35, 186, 478, 80], [.3, 96, 500, 80], [.25, 58, 560, 80], [.3, 112, 640, 80], [.28, 206, 690, 80], [.2, 222, 730, 80], [.28, 160, 790, 82], [.26, 72, 838, 84], [.24, 62, 890, 86], [.3, 120, 962, 92], [.3, 178, 1004, 104]];
    function show(kind, done) {
        const ov = document.createElement('div'); ov.id = 'funhouse-overlay'; ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#07030a;opacity:0;transition:opacity .4s;';
        const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.style.cssText = 'width:100%;height:100%;display:block;';
        const skip = document.createElement('button'); skip.type = 'button'; skip.textContent = 'SKIP \u25b8'; skip.className = 'l6-skip';   // ("skip" in the name lets the controller's Start button press it)
        skip.style.cssText = 'position:absolute;right:22px;bottom:22px;padding:8px 16px;border:1px solid rgba(255,255,255,.35);border-radius:10px;background:rgba(0,0,0,.55);color:#fff;font:700 13px Georgia,serif;cursor:pointer;';
        ov.append(cv, skip); document.body.appendChild(ov); requestAnimationFrame(() => { ov.style.opacity = '1'; });
        const road = kind === 'slide' ? SLIDE : PEEK, first = kind === 'slide' ? .7 : 1.1, total = first + road.reduce((n, p) => n + p[0], 0) + (kind === 'slide' ? .7 : 1.3), im = pic('dollhouse');
        let t = 0, last = 0, raf = 0, over = false, whee = false;
        const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', key, true); ov.style.opacity = '0'; setTimeout(() => ov.remove(), 420); done(); };
        const key = e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (t > .5) end(); } };
        skip.addEventListener('click', end); window.addEventListener('keydown', key, true);
        const where = time => {
            let left = Math.max(0, time - first), i = 1; while (i < road.length && left > road[i][0]) { left -= road[i][0]; i++; }
            if (i >= road.length) { const p = road[road.length - 1]; return { x: p[1], y: p[2], size: p[3], dir: p[4], done: true, i }; }
            const p = road[i - 1], q = road[i], k = left / q[0];
            return { x: mix(p[1], q[1], k), y: mix(p[2], q[2], k), size: p[3] && q[3] ? mix(p[3], q[3], k) : 0, dir: q[4], i };
        };
        const tick = now => {
            raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (ready(im)) t += dt; else if (now > 0 && !im.src) t += dt;
            const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, hh = innerHeight; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(hh * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); }
            const p = where(t), fit = Math.min(w / 1536, hh / 1024);
            // the camera leans in a little and follows him; at the end of the peek it dives into the barrel, where he is about to start
            const near = kind === 'slide' ? 1.5 : 1.32, z = 1 + (near - 1) * smooth((t - .4) / 1.2), dive = kind === 'peek' ? smooth((t - total + 1.2) / 1.1) : 0;
            const Z = fit * mix(z, 5, dive), fx = mix(mix(768, p.x, .55 * smooth((t - .4) / 1.2)), 440, dive), fy = mix(mix(512, p.y - 50, .55 * smooth((t - .4) / 1.2)), 790, dive);
            c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#07030a'; c.fillRect(0, 0, w, hh); c.translate(w / 2, hh / 2); c.scale(Z, Z); c.translate(-fx, -fy); c.imageSmoothingQuality = 'high';
            if (ready(im)) c.drawImage(im, 0, 0, 1536, 1024);
            c.globalCompositeOperation = 'lighter';   // the bulbs along the front twinkle
            for (let i = 0; i < 26; i++) { const on = Math.sin(t * 5 + i * 1.7); if (on > 0) glow(c, i < 13 ? 210 : 1430, 250 + (i % 13) * 52, 24, '255,200,90', .34 * on); }
            [[546, 292], [665, 292], [1066, 332], [1220, 332], [1380, 332], [848, 662], [1240, 662], [1470, 552]].forEach(([x, y], i) => glow(c, x, y, 90, '255,170,70', .2 + .06 * Math.sin(t * 6 + i * 2)));
            c.globalCompositeOperation = 'source-over';
            if (p.size > 0 && t > first - .4 && !(kind === 'peek' && p.done)) {
                if (kind === 'peek') p.size *= 1.25; const s = p.size / 141;
                if (kind === 'slide') { if (!whee && t > first) { whee = true; sound('slide'); } c.save(); c.translate(p.x, p.y - p.size * .45); c.rotate(p.done ? 0 : Math.sin(p.i * 1.9 + t * 5) * .3); h.drawOlly(c, 0, p.size * .45 - FOOT * s, s, false, p.done ? 'down' : p.i < 4 || p.i > 6 ? 'left' : 'right'); c.restore(); }
                else h.drawOlly(c, p.x, p.y - FOOT * s, s, t > first, p.dir);
            }
            if (t > total) end();
        };
        raf = requestAnimationFrame(tick); return end;
    }

    return {
        enter, update, open, olly, drawFront, show,
        inside: () => !!room,
        blocks: (x, y) => !!R?.blocks?.(x, y),
        useDoor(d) { if (d.id === 'joke') { R.joke(); return true; } return false; },
        click: (x, y) => !!R?.click?.(x, y), hover: (x, y) => !!R?.hover?.(x, y),
        tomSpot: () => R?.tomSpot?.() || null,
        drawBack(c) { R?.back?.(c); },
        warm: () => pic('dollhouse'),
        reward() { found = { t: 0, i: 9 }; },
        tick(dt) { if (!room && found && (found.t += dt) > 2.6) found = null; },   // the finished rune, shown out on the fairground
        solve() { if (room && !got()) { giveFlow(); act = null; enterAgain(); return true; } return false; },   // test cheat
        debug: () => ({ room, R: R?.debug, fails, act, iris })
    };
    function enterAgain() { const f = found; R = MAKE[room](); found = f; }
}
