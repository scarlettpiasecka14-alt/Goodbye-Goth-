/* Goodbye Goth V11.86 - Level 2 forest atmosphere, from Scarlett's "Forest Fantasy Asset Sheet" (cut out into assets/environment/level2-deco/).
   Pure decoration: none of it can be walked into, clicked or block anything, and nothing is saved.
   level1.js calls draw() once per map frame (Level 2 only, never in fights, and only when the graphics effects are on).
   What it paints:
     - ivy hanging from the top edge and cobwebs in the top corners (still, with the faintest sway)
     - a few glowing mushroom clumps at the edge of the paths, with a soft pink glow under them
     - leaves drifting down across the whole map
     - fireflies: three winged ones wandering in lazy loops, plus small glowing dots that pulse
     - spore swirls: pale green magic wisps drifting near the fairy ring, the glowing doorway and the waterfall pool
   Every picture is loaded once; a picture that has not loaded (or is missing) is simply skipped. */
const DIR = 'assets/environment/level2-deco/';
const V = '?v=11910';
const load = n => { const im = new Image(); im.src = DIR + n + '.webp' + V; return im; };
const ok = im => im && im.complete && im.naturalWidth > 0;
const W = 1536, H = 1024;
const rnd = (a, b) => a + Math.random() * (b - a);

// Still pieces: x, y = top-left in map pixels, w = drawn width, flip = mirror, a = opacity, sway = how many px the bottom swings
const STILL = [
    { img: 'ivy', x: 520, y: -8, w: 190, a: .92, sway: 5 },                 // hanging from the top edge, between the start spot and the glowing doorway (kept clear of Olly's start)
    { img: 'ivy', x: 1012, y: -8, w: 250, a: .92, sway: 5, flip: true },    // top edge above the gazebo
    { img: 'web', x: 0, y: 0, w: 150, a: .55, flip: true },                 // top-left corner
    { img: 'web', x: 1386, y: 0, w: 150, a: .55 },                          // top-right corner
];
const MUSH = [   // glowing mushroom clumps at path edges: [x of the base, y of the base, drawn width]
    [440, 880, 64], [600, 935, 70], [790, 940, 64], [1120, 985, 66],   // V11.92: each spot checked against the walk grid, so every clump sits on open grass (the old one at 470,622 was inside a tree)
];
const SPORES = [   // drifting magic wisps: [x, y, width, speed]
    [610, 790, 120, 1], [790, 215, 110, .8], [270, 690, 100, 1.2],
];

export function createLevel2Decor() {
    const img = {};
    ['ivy', 'web', 'mushroom', 'spore', 'leaf-1', 'leaf-2', 'leaf-3', 'leaf-4', 'leaf-5', 'firefly-1', 'firefly-2', 'firefly-3'].forEach(n => { img[n] = load(n); });
    const leaves = Array.from({ length: 16 }, (_, i) => ({ img: 'leaf-' + (1 + i % 5), x: rnd(0, W), y: rnd(0, H), w: rnd(14, 26), vy: rnd(14, 28), ph: rnd(0, 6.28), sp: rnd(.5, 1.1), spin: rnd(.6, 1.4) }));
    const flies = [0, 1, 2].map(i => ({ img: 'firefly-' + (1 + i), cx: [560, 1090, 300][i], cy: [470, 620, 340][i], rx: rnd(90, 150), ry: rnd(40, 70), ph: rnd(0, 6.28), sp: rnd(.25, .4), w: 30 }));
    const dots = Array.from({ length: 26 }, () => ({ x: rnd(0, W), y: rnd(60, H - 40), ph: rnd(0, 6.28), sp: rnd(.5, 1.3), r: rnd(2.2, 4), vx: rnd(-6, 6), vy: rnd(-5, 3) }));
    const place = (c, im, x, y, w, a = 1, flip = false) => {
        const h = w * im.naturalHeight / im.naturalWidth;
        c.globalAlpha = a;
        if (flip) { c.save(); c.translate(x + w, y); c.scale(-1, 1); c.drawImage(im, 0, 0, w, h); c.restore(); } else c.drawImage(im, x, y, w, h);
        return h;
    };
    function draw(c, t, dt, view) {
        dt = Math.min(dt || .016, .05);
        const inView = (x, y, m = 60) => !view || (x > view.x - m && x < view.x + view.w + m && y > view.y - m && y < view.y + view.h + m);
        c.save();
        // --- still pieces (the ivy swings a few pixels at its tip, like a breeze) ---
        for (const s of STILL) {
            const im = img[s.img]; if (!ok(im)) continue;
            const h = s.w * im.naturalHeight / im.naturalWidth;
            if (!inView(s.x + s.w / 2, s.y + h / 2, s.w)) continue;
            if (s.sway) { c.save(); c.translate(s.x + s.w / 2, s.y); c.transform(1, 0, Math.sin(t * .7 + s.x) * s.sway / h, 1, 0, 0); place(c, im, -s.w / 2, 0, s.w, s.a, s.flip); c.restore(); }
            else place(c, im, s.x, s.y, s.w, s.a, s.flip);
        }
        // --- glowing mushrooms ---
        for (const [mx, my, mw] of MUSH) {
            const im = img.mushroom; if (!ok(im) || !inView(mx, my)) continue;
            const pulse = .75 + .25 * Math.sin(t * 1.3 + mx);
            c.globalAlpha = .5 * pulse; c.globalCompositeOperation = 'lighter';
            const g = c.createRadialGradient(mx, my - mw * .25, 2, mx, my - mw * .25, mw * 1.05);
            g.addColorStop(0, 'rgba(255,120,200,.55)'); g.addColorStop(1, 'rgba(255,80,180,0)');
            c.fillStyle = g; c.beginPath(); c.arc(mx, my - mw * .25, mw * 1.05, 0, Math.PI * 2); c.fill();
            c.globalCompositeOperation = 'source-over';
            const h = mw * im.naturalHeight / im.naturalWidth;
            place(c, im, mx - mw / 2, my - h, mw, .96);
        }
        // --- spore swirls (additive, so they glow) ---
        c.globalCompositeOperation = 'lighter';
        for (const [sx, sy, sw, sp] of SPORES) {
            const im = img.spore; if (!ok(im) || !inView(sx, sy, 140)) continue;
            const ox = Math.sin(t * .25 * sp + sx) * 26, oy = Math.cos(t * .21 * sp + sy) * 16;
            place(c, im, sx - sw / 2 + ox, sy - sw * .7 + oy, sw, .38 + .14 * Math.sin(t * .6 * sp + sx));
        }
        // --- little glowing dots (fireflies far away) ---
        for (const d of dots) {
            d.x += d.vx * dt; d.y += d.vy * dt + Math.sin(t * d.sp + d.ph) * .1;
            if (d.x < -10) d.x = W + 10; if (d.x > W + 10) d.x = -10; if (d.y < 40) d.y = H - 30; if (d.y > H - 20) d.y = 50;
            if (!inView(d.x, d.y, 20)) continue;
            const a = Math.max(0, Math.sin(t * d.sp * 1.6 + d.ph)) ** 1.5;
            if (a < .03) continue;
            const g = c.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 4);
            g.addColorStop(0, `rgba(235,255,150,${.9 * a})`); g.addColorStop(.35, `rgba(190,255,90,${.35 * a})`); g.addColorStop(1, 'rgba(160,255,60,0)');
            c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(d.x, d.y, d.r * 4, 0, Math.PI * 2); c.fill();
        }
        // --- the three winged fireflies ---
        for (const f of flies) {
            const im = img[f.img]; if (!ok(im)) continue;
            f.ph += dt * f.sp;
            const x = f.cx + Math.cos(f.ph) * f.rx + Math.sin(f.ph * 2.3) * 18, y = f.cy + Math.sin(f.ph * 1.4) * f.ry;
            if (!inView(x, y)) continue;
            place(c, im, x - f.w / 2, y - f.w * im.naturalHeight / im.naturalWidth / 2, f.w, .55 + .35 * Math.sin(t * 2.2 + f.cx));
        }
        c.globalCompositeOperation = 'source-over';
        // --- falling leaves ---
        for (const l of leaves) {
            const im = img[l.img]; if (!ok(im)) continue;
            l.ph += dt * l.sp; l.y += l.vy * dt; l.x += Math.sin(l.ph) * 14 * dt;
            if (l.y > H + 20) { l.y = -20; l.x = rnd(0, W); }
            if (!inView(l.x, l.y, 30)) continue;
            c.save(); c.translate(l.x, l.y); c.rotate(Math.sin(l.ph * l.spin) * .9); c.scale(Math.cos(l.ph * 1.7) * .5 + .6, 1);
            const h = l.w * im.naturalHeight / im.naturalWidth;
            c.globalAlpha = .85; c.drawImage(im, -l.w / 2, -h / 2, l.w, h); c.restore();
        }
        c.restore();
    }
    return { draw };
}
