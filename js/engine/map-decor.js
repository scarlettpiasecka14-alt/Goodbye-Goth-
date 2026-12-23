/* Goodbye Goth V11.85 - Level 1 map atmosphere from Scarlett's "Gothic Cemetery Game Asset Sheet".
   Pure decoration: nothing here can be walked into, clicked or block anything, and nothing is saved.
   Two layers, both drawn by level1.js on the map only (never in fights, never in Levels 2 or 3):
     drawGround(ctx, t)  - things lying on the ground / hanging on walls: cobwebs, ivy, wax pools, cracked stones, drifting mist wisps
     drawAir(ctx, t, dt, olly) - things that move above Olly's head: moths round the lanterns, a bat flying past now and then, the crow on its gravestone
   (the falling petals and leaves live in fx.js with the other particles).
   Every picture is loaded once, and anything not loaded yet is simply skipped (no errors, no blank screen). */
const DIR = 'assets/environment/level1-deco/';
const V = '?v=11850';
const load = n => { const im = new Image(); im.src = DIR + n + '.webp' + V; return im; };
const ok = im => im.complete && im.naturalWidth > 0;
const WORLD_W = 1536, WORLD_H = 1024;

// Where the lanterns are (the moths circle these). Same spots as the glow lights in fx.js.
const LANTERNS = [[497, 75], [350, 205], [479, 310], [145, 400], [1182, 72], [955, 225], [1245, 410], [395, 548], [940, 690], [1083, 940], [927, 468]];
const CANDLES = [[68, 235], [92, 268], [640, 508], [1290, 270], [1480, 270], [628, 830], [845, 830]];   // wax pools sit at the foot of these candles

// Static pieces. x, y = where the picture's top-left goes (map pixels), w = drawn width, flip = mirror sideways, a = see-through amount (1 = solid)
const GROUND = [
    { img: 'cobweb-1', x: 0, y: 0, w: 110, flip: true, a: .55 },        // top-left corner of the map
    { img: 'cobweb-1', x: 1426, y: 0, w: 110, a: .55 },                // top-right corner
    { img: 'cobweb-2', x: 1286, y: 126, w: 70, a: .5 },                // under the eaves of the top-right chapel
    { img: 'cobweb-2', x: 905, y: 0, w: 70, flip: true, a: .5 },       // top edge, between the trees
    { img: 'ivy', x: 330, y: -8, w: 320, a: .95 },                      // hanging from the top edge, left (over the dark trees, clear of the chapel cross)
    { img: 'ivy', x: 1160, y: -8, w: 320, flip: true, a: .95 },         // hanging from the top edge, right
    { img: 'flagstone-2', x: 1218, y: 590, w: 70, a: .95 },             // a few broken stones at the edge of the path
    { img: 'flagstone-2', x: 395, y: 868, w: 64, flip: true, a: .95 },
    { img: 'flagstone-2', x: 735, y: 930, w: 60, a: .95 },
];
const MISTS = [   // slow wisps rolling along the ground: [picture, y, speed (map px per second), start x, width]
    ['mist-1', 250, 7, 100, 380], ['mist-2', 470, 5, 700, 400], ['mist-1', 640, 8, 1100, 420], ['mist-2', 800, 6, 400, 380], ['mist-1', 930, 5, 900, 360],
];

export function createMapDecor() {
    const img = {};
    ['cobweb-1', 'cobweb-2', 'ivy', 'flagstone-2', 'wax-1', 'mist-1', 'mist-2', 'moth-1', 'moth-2', 'bat-1', 'bat-2', 'crow'].forEach(n => { img[n] = load(n); });
    const rnd = (a, b) => a + Math.random() * (b - a);
    const draw = (c, im, x, y, w, a = 1, flip = false) => {
        const h = w * im.naturalHeight / im.naturalWidth;
        c.globalAlpha = a;
        if (flip) { c.save(); c.translate(x + w, y); c.scale(-1, 1); c.drawImage(im, 0, 0, w, h); c.restore(); } else c.drawImage(im, x, y, w, h);
    };

    // ---- moths: two of them, each circling a lantern, with a little erratic wobble ----
    const moths = [0, 1].map(i => ({ img: i ? 'moth-2' : 'moth-1', w: i ? 22 : 30, lamp: LANTERNS[(i * 5 + 2) % LANTERNS.length], r: 34 + i * 12, ph: rnd(0, 6.28), sp: .55 + i * .2, next: rnd(40, 90) }));
    // ---- bat fly-bys: a small dark bat crosses the sky now and then (the real, clickable Cemetery Bat is separate and untouched) ----
    const bat = { on: false, next: rnd(25, 45), x: 0, y: 0, dir: 1, t: 0, y0: 0, img: 'bat-2' };
    // ---- the crow on a gravestone near the top-right; it flies off when Olly walks up, and comes back later ----
    const crow = { x: 1125, y: 118, state: 'perched', t: 0, back: 0 };

    function drawGround(c, t) {
        c.save();
        for (const g of GROUND) { const im = img[g.img]; if (ok(im)) draw(c, im, g.x, g.y, g.w, g.a, g.flip); }
        if (ok(img['wax-1'])) for (const [cx, cy] of CANDLES) draw(c, img['wax-1'], cx - 17, cy + 14, 34, .92);
        for (const [n, y, sp, x0, w] of MISTS) {
            const im = img[n]; if (!ok(im)) continue;
            const span = WORLD_W + w * 2, x = ((x0 + t * sp) % span) - w;
            draw(c, im, x, y + Math.sin(t * .15 + x0) * 14, w, .2 + .06 * Math.sin(t * .3 + y));
        }
        c.restore();
    }

    function drawAir(c, t, dt, olly) {
        c.save();
        // moths
        for (const m of moths) {
            const im = img[m.img]; if (!ok(im)) continue;
            m.ph += dt * m.sp;
            const wob = Math.sin(m.ph * 3.1) * 9, rr = m.r + wob;
            const x = m.lamp[0] + Math.cos(m.ph) * rr * 1.2, y = m.lamp[1] - 18 + Math.sin(m.ph * 1.3) * rr * .6;
            const flap = .35 + .65 * Math.abs(Math.sin(t * 13 + m.ph));          // wings open and close
            const h = m.w * im.naturalHeight / im.naturalWidth;
            c.globalAlpha = .9; c.save(); c.translate(x, y); c.rotate(Math.sin(m.ph * 2) * .35); c.scale(flap, 1);
            c.drawImage(im, -m.w / 2, -h / 2, m.w, h); c.restore();
        }
        // bat fly-by
        if (!bat.on) { bat.next -= dt; if (bat.next <= 0) { bat.on = true; bat.t = 0; bat.dir = Math.random() < .5 ? 1 : -1; bat.x = bat.dir > 0 ? -60 : WORLD_W + 60; bat.y0 = rnd(90, 360); bat.img = Math.random() < .5 ? 'bat-1' : 'bat-2'; } }
        else {
            bat.t += dt; bat.x += bat.dir * 130 * dt; bat.y = bat.y0 + Math.sin(bat.t * 1.6) * 40 + bat.t * 6;
            const im = img[bat.img];
            if (ok(im)) {
                const w = 56, h = w * im.naturalHeight / im.naturalWidth, flap = .55 + .45 * Math.sin(bat.t * 14);
                c.globalAlpha = .8; c.save(); c.translate(bat.x, bat.y); c.rotate(Math.cos(bat.t * 1.6) * .12 * bat.dir); c.scale(bat.dir, 1);
                c.drawImage(im, -w / 2, -h / 2 * (.6 + .4 * flap), w, h * (.6 + .4 * flap)); c.restore();
            }
            if ((bat.dir > 0 && bat.x > WORLD_W + 80) || (bat.dir < 0 && bat.x < -80)) { bat.on = false; bat.next = rnd(40, 80); }
        }
        // crow
        const ci = img.crow;
        if (ok(ci)) {
            const near = Math.hypot(olly.x - crow.x, olly.y - crow.y) < 170;
            if (crow.state === 'perched' && near) { crow.state = 'leaving'; crow.t = 0; }
            else if (crow.state === 'leaving') { crow.t += dt; if (crow.t > 2.4) { crow.state = 'gone'; crow.back = 0; } }
            else if (crow.state === 'gone') { crow.back += dt; if (crow.back > 50 && Math.hypot(olly.x - crow.x, olly.y - crow.y) > 420) { crow.state = 'arriving'; crow.t = 0; } }
            else if (crow.state === 'arriving') { crow.t += dt; if (crow.t > 1.5) crow.state = 'perched'; }
            if (crow.state !== 'gone') {
                const W = 76, H = W * ci.naturalHeight / ci.naturalWidth;
                let x = crow.x, y = crow.y, a = 1, sc = 1, rot = 0, flap = 1;
                if (crow.state === 'leaving') { const u = Math.min(1, crow.t / 2.4); x -= 330 * u; y -= 40 * u + 230 * u * u; sc = 1 - .35 * u; a = 1 - Math.max(0, (u - .55) / .45); rot = -.3 * u; flap = .6 + .4 * Math.abs(Math.sin(crow.t * 12)); }
                else if (crow.state === 'arriving') a = Math.min(1, crow.t / 1.5);
                else { y += Math.sin(t * 1.4) * .6; }   // a tiny breathing bob
                c.globalAlpha = a; c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc * flap, sc);
                c.drawImage(ci, -W * .5, -H + 10, W, H); c.restore();
            }
        }
        c.restore();
    }
    return { drawGround, drawAir };
}
