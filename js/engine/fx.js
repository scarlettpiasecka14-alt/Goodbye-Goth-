/* Goodbye Goth - atmosphere effects (V11.30).
   Everything here is "paint on top" decoration: nothing in this file changes how the game plays.
   - vignette (dark soft edges), candle + lantern glow with flicker, drifting particles
     (embers / petals / dust in the cemetery, fireflies / pollen in the forest), (the punch glow burst was removed in V11.61),
     a red edge flash when Olly is hit, soft ground shadows, wet-floor reflections,
   - and an OPTIONAL "darkness with light pools" look (off by default, Settings > Effects).
   Settings: window.ggPrefs.lowGfx = true switches ALL of this off (for slower computers);
             window.ggPrefs.darkness = true switches the darkness look on. */

const prefs = () => window.ggPrefs || {};
export const fxOn = () => !prefs().lowGfx;
export const darknessOn = () => fxOn() && !!prefs().darkness;
const calm = () => !!prefs().calm;   // "Reduce flashing & pulsing" also calms flicker and flashes

// ---- small pre-drawn sprites (drawn ONCE, then stamped many times: far cheaper than gradients every frame) ----
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function glowSprite(rgb, size = 128) {
    const c = makeCanvas(size, size), g = c.getContext('2d');
    const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(.25, `rgba(${rgb},.55)`); gr.addColorStop(.6, `rgba(${rgb},.14)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return c;
}
let sprites = null;
function getSprites() {
    if (sprites) return sprites;
    const vig = makeCanvas(512, 288), g = vig.getContext('2d');
    g.save(); g.translate(256, 144); g.scale(1, 288 / 512);   // a round gradient squashed into a screen-shaped oval
    const gr = g.createRadialGradient(0, 0, 150, 0, 0, 300);
    gr.addColorStop(0, 'rgba(8,2,14,0)'); gr.addColorStop(.6, 'rgba(8,2,14,.35)'); gr.addColorStop(1, 'rgba(6,0,12,.85)');
    g.fillStyle = gr; g.fillRect(-256, -512, 512, 1024); g.restore();
    sprites = {
        vig,
        warm: glowSprite('255,170,80'), pink: glowSprite('255,130,170'),
        ember: glowSprite('255,150,60', 32), dust: glowSprite('235,215,235', 32),
        fly: glowSprite('200,255,150', 32), pollen: glowSprite('255,245,190', 32),
        red: glowSprite('255,40,70'), white: glowSprite('255,235,225'),
    };
    return sprites;
}

// ---- lights on the Level 1 map: [x, y, kind] in map pixels (found by eye on level1-map-bg-3x.webp, 1536x1024) ----
// kind 'l' = lantern (bigger, warm), 'c' = candle (smaller, a touch pinker)
export const L1_LIGHTS = [
    [136, 40, 'l'], [497, 75, 'l'], [350, 205, 'l'], [479, 310, 'l'], [145, 400, 'l'], [1182, 72, 'l'], [955, 225, 'l'],
    [1482, 70, 'l'], [1245, 410, 'l'], [1465, 500, 'l'], [395, 548, 'l'], [450, 690, 'l'], [100, 790, 'l'], [577, 790, 'l'],
    [940, 690, 'l'], [1275, 750, 'l'], [1450, 755, 'l'], [1083, 940, 'l'], [1385, 940, 'l'], [927, 468, 'l'],
    [68, 235, 'c'], [92, 268, 'c'], [640, 508, 'c'], [1290, 270, 'c'], [1480, 270, 'c'], [1125, 590, 'c'], [628, 830, 'c'],
    [845, 830, 'c'], [320, 935, 'c'], [330, 380, 'c'], [425, 200, 'c'], [250, 970, 'c'],
];

// ---- particles ----
// kind: 'ember' rises, flickers; 'petal' falls and sways; 'dust' drifts; 'fly' (firefly) wanders and pulses; 'pollen' drifts up slowly
function spawn(kind, W, H, rnd = Math.random, anywhere = true) {
    const p = { kind, x: rnd() * W, y: anywhere ? rnd() * H : (kind === 'petal' ? -10 : H + 10), ph: rnd() * 6.28, s: .6 + rnd() * .8 };
    if (kind === 'ember') { p.vy = -(14 + rnd() * 22); p.vx = (rnd() - .5) * 10; }
    else if (kind === 'petal') { p.vy = 12 + rnd() * 14; p.vx = (rnd() - .5) * 14; p.big = .75 + rnd() * .7; }
    else if (kind === 'leaf') { p.vy = 9 + rnd() * 10; p.vx = (rnd() - .3) * 16; p.big = .8 + rnd() * .5; }   // V11.85: falling leaves from Scarlett's asset sheet: a little slower than petals, drifting more sideways
    else if (kind === 'fly') { p.vy = 0; p.vx = 0; }
    else { p.vy = -(3 + rnd() * 6); p.vx = (rnd() - .2) * 8; }
    return p;
}
function makeField(theme, W, H, scale) {
    const mix = theme === 2 ? [['fly', 22], ['pollen', 28]] : [['ember', 16], ['petal', 18], ['leaf', 7], ['dust', 26]];
    const list = [];
    mix.forEach(([k, n]) => { for (let i = 0; i < Math.round(n * scale); i++) list.push(spawn(k, W, H)); });
    return { W, H, list };
}
function stepField(f, dt, t) {
    const { W, H } = f;
    for (const p of f.list) {
        if (p.kind === 'fly') { p.x += Math.sin(t * .6 + p.ph) * 18 * dt * p.s; p.y += Math.cos(t * .45 + p.ph * 1.7) * 12 * dt * p.s; }
        else { p.x += (p.vx + Math.sin(t * 1.1 + p.ph) * (p.kind === 'petal' ? 14 : p.kind === 'leaf' ? 20 : 5)) * dt; p.y += p.vy * dt; }
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        if (p.y < -20 || p.y > H + 20 || (p.kind === 'ember' && p.y < 0)) {
            if (p.kind === 'petal' || p.kind === 'leaf') { p.y = -10; p.x = Math.random() * W; }
            else if (p.kind === 'fly') { p.y = p.y < 0 ? H : 0; }
            else { p.y = H + 10; p.x = Math.random() * W; }
        }
    }
}
function drawField(c, f, t, k, noPetals = false) {   // k = how big a particle is in these units (map pixels are bigger on screen than arena pixels)
    const S = getSprites();
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const p of f.list) {
        if (p.kind === 'petal' || p.kind === 'leaf') continue;
        const tw = .6 + .4 * Math.sin(t * (p.kind === 'ember' ? 9 : 2.2) + p.ph);
        const a = p.kind === 'ember' ? .85 * tw : p.kind === 'fly' ? .35 + .65 * Math.max(0, Math.sin(t * 1.3 + p.ph)) : .28 * tw + .12;
        const spr = S[p.kind];
        const r = (p.kind === 'fly' ? 11 : p.kind === 'ember' ? 6 : 5) * p.s * k;
        c.globalAlpha = a; c.drawImage(spr, p.x - r, p.y - r, r * 2, r * 2);
    }
    c.restore();
    // V11.61: petals are real petal shapes now (teardrop with a notch, soft shading, a midrib and side veins), in four colours,
    // that tumble: the petal turns over as it falls, so you see its pale underside half the time, and it tilts with the sway.
    if (noPetals) return;   // Patricia's courtyard has no falling petals (they hung frozen in the air during her fight)
    const PS = getPetals(), LS = getLeaves();
    c.save();
    for (const p of f.list) {
        if (p.kind !== 'petal' && p.kind !== 'leaf') continue;
        if (p.kind === 'leaf' && !LS.length) continue;
        const turn = Math.cos(t * (1.1 + p.s * .5) + p.ph * 2);                 // -1..1: face-on, edge-on, then showing its back
        const v = p.kind === 'leaf' ? LS[Math.floor(p.ph * 10) % LS.length] : PS[Math.floor(p.ph * 10) % PS.length];
        const img = turn >= 0 ? v.front : v.back;
        const sz = (p.kind === 'leaf' ? 11 : 7) * k * Math.min(1.4, Math.max(.7, p.s * (p.big || 1)));         // V11.84: petal length in map pixels (about 15-28 on the map; was 10*, about 22-40, which looked chunky)
        c.globalAlpha = .95;
        c.save(); c.translate(p.x, p.y);
        c.rotate(Math.sin(t * .9 + p.ph) * .7 + p.ph * 5 + Math.sin(t * .4 + p.ph * 2) * .5);           // slow tumble plus a side-to-side flutter
        c.scale(.5 + .5 * Math.abs(turn), 1);                                   // narrower when turning over, but never a thin sliver
        c.drawImage(img, -sz / 2, -sz / 2, sz, sz);
        c.restore();
    }
    c.restore();
}

// V11.85: Scarlett's own petals and leaves (assets/environment/level1-deco/). Each picture is centred in a square canvas (long side 64) so the tumble code can draw it
// without stretching; the "back" of a petal or leaf is the same picture flipped and a touch darker. Until they have loaded, the old drawn petals are used and there are no leaves.
function deco(names) {
    const out = names.map(n => { const im = new Image(); im.src = `assets/environment/level1-deco/${n}.webp?v=12350`; return im; });
    return { out, ok: () => out.every(im => im.complete && im.naturalWidth > 0) };
}
function squareSprites(ims) {
    return ims.map(im => {
        const mk = back => { const c = makeCanvas(64, 64), g = c.getContext('2d'); const sc = 60 / Math.max(im.naturalWidth, im.naturalHeight);
            g.translate(32, 32); if (back) g.scale(-1, 1); g.drawImage(im, -im.naturalWidth * sc / 2, -im.naturalHeight * sc / 2, im.naturalWidth * sc, im.naturalHeight * sc);
            if (back) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,6,20,.28)'; g.fillRect(-32, -32, 64, 64); } return c; };
        return { front: mk(false), back: mk(true) };
    });
}
const petalPng = deco([1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => 'petal-' + i)), leafPng = deco([2, 3, 4, 5, 6].map(i => 'leaf-' + i));
let petalPngSprites = null, leafSprites = null;
function getLeaves() {
    if (!leafSprites && leafPng.ok()) leafSprites = squareSprites(leafPng.out);
    return leafSprites || [];
}
function getPetals() {
    if (!petalPngSprites && petalPng.ok()) petalPngSprites = squareSprites(petalPng.out);
    if (petalPngSprites) return petalPngSprites;
    return getDrawnPetals();
}
let petalSprites = null;
function getDrawnPetals() {
    if (petalSprites) return petalSprites;
    // V11.63: a proper rose petal: broad and rounded at the top with a clear notch, narrowing to a pointed base, with a slight sideways curve,
    // a curled lip along one edge, soft light from the top-left, a midrib and fine veins. Drawn at 128px so it stays crisp when shrunk on the map.
    const mk = (base, light, dark, vein, back, flip) => {
        const S = 128, c = makeCanvas(S, S), g = c.getContext('2d');
        g.translate(S / 2, S / 2 + 4); g.scale(flip, 1);
        // V11.84: slimmer, no top notch (the notch + wide round top read as a HEART). Now a long teardrop petal: pointed at the stem end, widest about a third of the way up, a soft rounded tip that curls slightly to one side.
        const shape = () => { g.beginPath(); g.moveTo(2, 58);                                   // pointed stem end
            g.bezierCurveTo(-12, 46, -33, 16, -29, -14); g.bezierCurveTo(-26, -38, -10, -54, 8, -58);   // left side up to the curled tip
            g.bezierCurveTo(26, -46, 33, -24, 29, 2); g.bezierCurveTo(25, 28, 13, 46, 2, 58); g.closePath(); };
        const gr = g.createLinearGradient(0, 56, 0, -52); gr.addColorStop(0, dark); gr.addColorStop(.5, base); gr.addColorStop(1, light);
        shape(); g.fillStyle = gr; g.fill();
        g.save(); shape(); g.clip();
        const hi = g.createRadialGradient(-18, -24, 2, -18, -24, 52); hi.addColorStop(0, 'rgba(255,255,255,.42)'); hi.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = hi; g.fillRect(-64, -64, 128, 128);                                      // soft highlight
        g.strokeStyle = vein; g.lineCap = 'round'; g.globalAlpha = .3;
        g.lineWidth = 2; g.beginPath(); g.moveTo(4, 52); g.quadraticCurveTo(0, 10, -2, -36); g.stroke();   // midrib
        g.lineWidth = 1.3;
        for (let i = 0; i < 4; i++) { const y = 38 - i * 17, d = 1 - i * .12;
            g.beginPath(); g.moveTo(3 - i * .6, y); g.quadraticCurveTo(-10 * d, y - 8, -22 * d, y - 20); g.moveTo(3 - i * .6, y); g.quadraticCurveTo(12 * d, y - 8, 24 * d, y - 20); g.stroke(); }
        g.globalAlpha = 1;
        const lip = g.createLinearGradient(20, -30, 52, 20); lip.addColorStop(0, 'rgba(255,255,255,0)'); lip.addColorStop(1, 'rgba(255,235,240,.38)');   // curled lip catching the light on the right edge
        g.fillStyle = lip; g.fillRect(-64, -64, 128, 128);
        const sh = g.createLinearGradient(-50, 0, -20, 0); sh.addColorStop(0, 'rgba(30,0,12,.35)'); sh.addColorStop(1, 'rgba(30,0,12,0)');   // shade on the left
        g.fillStyle = sh; g.fillRect(-64, -64, 128, 128);
        g.restore();
        shape(); g.strokeStyle = 'rgba(50,6,26,.75)'; g.lineWidth = 3; g.stroke();
        if (back) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,225,235,.16)'; g.fillRect(-64, -64, 128, 128); }
        return c;
    };
    const pair = (base, light, dark, vein, flip) => ({ front: mk(base, light, dark, vein, false, flip), back: mk(dark, base, '#5a1030', vein, true, -flip) });
    petalSprites = [pair('#e0527f', '#ff9db9', '#8e1f48', '#6a1230', 1), pair('#f48fb1', '#ffd0df', '#b4476f', '#8a2a50', -1), pair('#b5294f', '#ef6f93', '#5e0f2a', '#3d0a1c', 1), pair('#f6b8cb', '#fff0f5', '#c97392', '#9c4a68', -1), pair('#c93d68', '#ff86a8', '#7a1840', '#5a0f2c', -1)];
    return petalSprites;
}

export function createFx(theme = 1, worldW = 1536, mapVignette = 1) {   // worldW: Level 4's map is 3072 wide. mapVignette: how strong the dark edges are on the map (1 = normal, 0 = none)
    const S = getSprites();
    const map = makeField(theme, worldW, 1024, worldW / 1536);
    const arena = makeField(theme, 1440, 810, 1.1);
    let lastT = 0, ambLast = 0;   // ambLast: the real-clock time of the last ambient-particle step in a fight
    let hurtSeen = 0;
    const dark = makeCanvas(2, 2), dcx = dark.getContext('2d');
    const refl = makeCanvas(2, 2), rcx = refl.getContext('2d');

    function dtOf(t) { const dt = lastT ? Math.min(.05, Math.max(0, t - lastT)) : .016; lastT = t; return dt; }

    // darkness: a dark sheet at quarter size with soft holes cut out where light is, stretched over the picture.
    function darkness(c, w, h, holes, alpha) {
        const qw = Math.max(2, Math.round(w / 4)), qh = Math.max(2, Math.round(h / 4));
        if (dark.width !== qw || dark.height !== qh) { dark.width = qw; dark.height = qh; }
        dcx.globalCompositeOperation = 'source-over';
        dcx.clearRect(0, 0, qw, qh);
        dcx.fillStyle = `rgba(5,2,12,${alpha})`; dcx.fillRect(0, 0, qw, qh);
        dcx.globalCompositeOperation = 'destination-out';
        for (const [x, y, r, a] of holes) {
            const X = x / 4, Y = y / 4, R = r / 4;
            const g = dcx.createRadialGradient(X, Y, 0, X, Y, R);
            g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.5, `rgba(0,0,0,${a * .7})`); g.addColorStop(1, 'rgba(0,0,0,0)');
            dcx.fillStyle = g; dcx.fillRect(X - R, Y - R, R * 2, R * 2);
        }
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(dark, 0, 0, w, h); c.restore();
    }

    return {
        // ---------------- MAP ----------------
        // c has the camera transform already applied (map pixels). Called after Olly is drawn, before the fog.
        setMapVignette(v) { mapVignette = v; },   // Level 3: softer edges in the rooms where the camera shows nearly the whole room
        mapWorld(c, t, view) {
            if (!fxOn()) return;
            const dt = dtOf(t);
            const fl = calm() ? 0 : 1;
            if (theme === 1) {
                c.save(); c.globalCompositeOperation = 'lighter';
                for (let i = 0; i < L1_LIGHTS.length; i++) {
                    const [x, y, kind] = L1_LIGHTS[i];
                    if (x < view.x - 120 || x > view.x + view.w + 120 || y < view.y - 120 || y > view.y + view.h + 120) continue;   // off screen: skip
                    const f = 1 - .13 * fl + fl * (.1 * Math.sin(t * 6.3 + i * 1.9) + .07 * Math.sin(t * 11.7 + i * 4.1) + .05 * Math.sin(t * 3.1 + i));
                    const r = (kind === 'l' ? 70 : 38) * (.96 + .06 * f);
                    c.globalAlpha = (kind === 'l' ? .62 : .5) * f;
                    c.drawImage(kind === 'l' ? S.warm : S.pink, x - r, y - r, r * 2, r * 2);
                }
                c.restore();
            }
            stepField(map, dt, t);
            drawField(c, map, t, 1.5);
        },
        // c is in canvas pixels. toScr(wx,wy) -> screen px, k = screen px per map px. Called last.
        mapScreen(c, w, h, toScr, k, ollyX, ollyY, t) {
            if (!fxOn()) return;
            c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
            if (darknessOn()) {
                const holes = [], [ox, oy] = toScr(ollyX, ollyY - 30);
                holes.push([ox, oy, 330 * k, 1]);
                if (theme === 1) for (let i = 0; i < L1_LIGHTS.length; i++) {
                    const [x, y, kind] = L1_LIGHTS[i], [sx, sy] = toScr(x, y);
                    if (sx < -300 || sx > w + 300 || sy < -300 || sy > h + 300) continue;
                    const f = calm() ? 1 : 1 + .09 * Math.sin(t * 6.3 + i * 1.9) + .06 * Math.sin(t * 11.7 + i * 4.1);
                    holes.push([sx, sy, (kind === 'l' ? 150 : 80) * k * f, kind === 'l' ? .95 : .8]);
                }
                darkness(c, w, h, holes, theme === 1 ? .84 : .8);
            }
            c.globalAlpha = mapVignette; c.drawImage(S.vig, 0, 0, w, h);
            c.restore();
        },
        // ---------------- COMBAT ----------------
        // Called once per frame, AFTER the arena + fighters are drawn. c uses arena units (1440x810) scaled to the screen.
        combat(c, o) {
            if (!fxOn()) return;
            const W = 1440, H = 810, t = o.now / 1000, dt = dtOf(t), k = c.canvas.width / W;
            // wet floor: a faded upside-down copy of the strip just above the feet line, laid under it
            if (o.reflect) {
                const RH = 150, fy = Math.min(H - 10, o.floorY), hh = Math.min(RH, fy), sw = Math.round(c.canvas.width / 2), shh = Math.max(2, Math.round(hh * k / 2));
                if (refl.width !== sw || refl.height !== shh) { refl.width = sw; refl.height = shh; }
                rcx.globalCompositeOperation = 'source-over'; rcx.clearRect(0, 0, sw, shh);
                rcx.setTransform(1, 0, 0, -1, 0, shh);
                rcx.drawImage(c.canvas, 0, Math.round((fy - hh) * k), c.canvas.width, Math.round(hh * k), 0, 0, sw, shh);
                rcx.setTransform(1, 0, 0, 1, 0, 0);
                rcx.globalCompositeOperation = 'destination-in';
                const g = rcx.createLinearGradient(0, 0, 0, shh); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
                rcx.fillStyle = g; rcx.fillRect(0, 0, sw, shh);
                c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .45; c.imageSmoothingEnabled = true;
                c.drawImage(refl, 0, fy + 4, W, hh); c.restore();
            }
            // V11.77: the drifting petals/embers/dust now run on the REAL clock, not the game clock. The game clock stops whenever the fight is
            // held (tutorial pop-ups, pauses, hit-stop), and with it the old code froze every petal in mid-air like heart-shaped confetti.
            const realT = performance.now() / 1000, realDt = ambLast ? Math.min(.05, Math.max(0, realT - ambLast)) : .016; ambLast = realT;
            stepField(arena, realDt, realT);
            drawField(c, arena, realT, .9, !!o.noPetals);
            // V11.61: the white "glow burst" where a punch lands is GONE. Its timer used the real clock while the fight uses the game clock
            // (which stops while the game is paused), so after any pause the burst looked billions of ms "in the future", grew enormous and
            // covered the whole arena in white. Enemies now flash by tinting their own sprite instead (see drawCombatImage in level1.js).
            // V11.75: the red screen-edge flash when Olly is hit is gone (project rule: no white or coloured flash on any hit; Olly's own recoil + hurt frames show the hit)
            if (darknessOn()) darkness(c, c.canvas.width, c.canvas.height, o.lights.map(([x, y, r, a]) => [x * k, y * k, r * k, a]), .62);
            c.save(); c.globalAlpha = .62; c.drawImage(S.vig, 0, 0, W, H); c.restore();
        },
        hit() { /* V11.61: kept so old callers still work; hit feedback is now the enemy's own sprite flashing */ },
    };
}

// soft oval shadow on the floor (used under fighters where the art has none)
export function groundShadow(c, x, floorY, w, a) {
    c.save(); c.translate(0, floorY); c.scale(1, .2);
    const g = c.createRadialGradient(x, 0, 0, x, 0, w);
    g.addColorStop(0, `rgba(4,2,8,${a})`); g.addColorStop(1, 'rgba(4,2,8,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, 0, w, 0, Math.PI * 2); c.fill(); c.restore();
}
