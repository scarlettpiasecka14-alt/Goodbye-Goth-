/* Goodbye Goth - smooth joins between animations, shared by every fighter.
   When a fighter changes from one clip to another, the old way was a hard cut or a fade (two see-through bodies on top of each other for a moment).
   This moves the old picture INTO the new one instead: it works out which part of the old pose belongs to which part of the new pose (arm to arm, boot to boot),
   slides each part across, and swaps the colours over while everything is lined up. There is one solid body on screen the whole time.
   It is only a picture effect: what the fighter is doing, and when attacks land, is not touched.

   const join = createPoseBlend();                       // one per fighter
   join.draw(c, now, key, x, y, paint, { ms, cut });     // every frame. key = the clip's name (a new key = a new join), x / y = middle of the feet,
                                                         // paint(ctx) = draws her body and nothing else. cut: true = change at once, no join */
const CELL = 12, FINE = 6;                    // the matching grid, and the little pictures it compares, in fight pixels
const LEVELS = 3, SMOOTH = .03, BODY = 1.5;   // SMOOTH = how much neighbouring parts must move together, BODY = how much the outline counts next to the colours
let gl = null, glCanvas = null, prog, loc, quad, flowBuf, idx, texA, texB, glFailed = false, gridW = 0, gridH = 0, count = 0;

function startGl() {
    if (gl || glFailed) return !!gl;
    try {
        glCanvas = document.createElement('canvas');
        gl = glCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
        if (!gl) throw 0;
        glCanvas.addEventListener('webglcontextlost', () => { gl = null; glFailed = true; });   // the plain fade below takes over
        const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); return s; };
        prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p; attribute vec2 f; varying vec2 q; varying vec2 v; void main(){ q=p; v=f; gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.); }'));
        // t = how far the parts have moved, w = how far the colours have changed over
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision highp float; varying vec2 q; varying vec2 v; uniform sampler2D a; uniform sampler2D b; uniform float t; uniform float w; void main(){ gl_FragColor=mix(texture2D(a,q-v*t),texture2D(b,q+v*(1.-t)),w); }'));
        gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw 0;
        gl.useProgram(prog); loc = { p: gl.getAttribLocation(prog, 'p'), f: gl.getAttribLocation(prog, 'f'), t: gl.getUniformLocation(prog, 't'), w: gl.getUniformLocation(prog, 'w') };
        gl.uniform1i(gl.getUniformLocation(prog, 'a'), 0); gl.uniform1i(gl.getUniformLocation(prog, 'b'), 1);
        const tex = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
        texA = tex(); texB = tex(); quad = gl.createBuffer(); flowBuf = gl.createBuffer(); idx = gl.createBuffer();
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.disable(gl.BLEND);
    } catch (e) { gl = null; glFailed = true; }
    return !!gl;
}
function mesh(w, h) {
    if (w === gridW && h === gridH) return;
    gridW = w; gridH = h;
    const p = new Float32Array(w * h * 2), ix = new Uint16Array((w - 1) * (h - 1) * 6); let k = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { p[(y * w + x) * 2] = x / (w - 1); p[(y * w + x) * 2 + 1] = y / (h - 1); }
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; ix[k++] = i; ix[k++] = i + 1; ix[k++] = i + w; ix[k++] = i + 1; ix[k++] = i + w + 1; ix[k++] = i + w; }
    count = ix.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, p, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
}

// ---- matching the two poses. Small copies of both pictures, compared from coarse to fine.
const small = [document.createElement('canvas'), document.createElement('canvas')];
function shrink(canvas, slot, w, h) {
    const s = small[slot]; if (s.width !== w || s.height !== h) { s.width = w; s.height = h; }
    const sc = s.getContext('2d', { willReadFrequently: true }); sc.clearRect(0, 0, w, h); sc.imageSmoothingEnabled = true; sc.imageSmoothingQuality = 'high'; sc.drawImage(canvas, 0, 0, w, h);
    const d = sc.getImageData(0, 0, w, h).data, out = new Float32Array(w * h * 4);
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; out[i] = d[i] / 255 * a; out[i + 1] = d[i + 1] / 255 * a; out[i + 2] = d[i + 2] / 255 * a; out[i + 3] = a * BODY; }
    return { w, h, d: out };
}
function half(p) {
    const w = Math.ceil(p.w / 2), h = Math.ceil(p.h / 2), d = new Float32Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const x1 = Math.min(p.w - 1, x * 2 + 1), y1 = Math.min(p.h - 1, y * 2 + 1); for (let k = 0; k < 4; k++) d[(y * w + x) * 4 + k] = (p.d[(y * 2 * p.w + x * 2) * 4 + k] + p.d[(y * 2 * p.w + x1) * 4 + k] + p.d[(y1 * p.w + x * 2) * 4 + k] + p.d[(y1 * p.w + x1) * 4 + k]) / 4; }
    return { w, h, d };
}
function patch(A, B, ax, ay, bx, by, r, stop) {      // how different the bit of A around (ax, ay) is from the bit of B around (bx, by). Gives up as soon as it is worse than `stop`
    const n = (2 * r + 1) * (2 * r + 1), lim = stop * n, a = A.d, b = B.d, aw = A.w, bw = B.w, ah = A.h, bh = B.h; let s = 0;
    for (let j = -r; j <= r; j++) {
        const py = ay + j, qy = by + j, ya = py >= 0 && py < ah, yb = qy >= 0 && qy < bh;
        for (let i = -r; i <= r; i++) {
            const px = ax + i, qx = bx + i, p = ya && px >= 0 && px < aw ? (py * aw + px) * 4 : -1, q = yb && qx >= 0 && qx < bw ? (qy * bw + qx) * 4 : -1;
            if (p < 0 && q < 0) continue;
            const d0 = (p < 0 ? 0 : a[p]) - (q < 0 ? 0 : b[q]), d1 = (p < 0 ? 0 : a[p + 1]) - (q < 0 ? 0 : b[q + 1]), d2 = (p < 0 ? 0 : a[p + 2]) - (q < 0 ? 0 : b[q + 2]), d3 = (p < 0 ? 0 : a[p + 3]) - (q < 0 ? 0 : b[q + 3]);
            s += d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3;
        }
        if (s > lim) return 1e9;
    }
    return s / n;
}
function* match(a, b, W, H) {                 // works out the movement of every grid point, in fight pixels. Done in three helpings, one per frame, so it never holds a frame up
    const fw = Math.ceil(W / FINE), fh = Math.ceil(H / FINE), pa = [shrink(a, 0, fw, fh)], pb = [shrink(b, 1, fw, fh)];
    for (let l = 1; l <= LEVELS; l++) { pa.push(half(pa[l - 1])); pb.push(half(pb[l - 1])); }
    const gw = Math.round(W / CELL) + 1, gh = Math.round(H / CELL) + 1; let v = null, vw = 0, vh = 0, vStep = 0;
    yield null;
    for (let l = LEVELS; l >= 0; l--) {
        const A = pa[l], B = pb[l], unit = FINE * (1 << l), step = Math.max(CELL, unit), w = Math.round(W / step) + 1, h = Math.round(H / step) + 1, n = new Float32Array(w * h * 2);
        if (v) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const fx = Math.min(vw - 1.001, x * step / vStep), fy = Math.min(vh - 1.001, y * step / vStep), x0 = fx | 0, y0 = fy | 0, u = fx - x0, z = fy - y0; for (let k = 0; k < 2; k++) { const g = (xx, yy) => v[(yy * vw + xx) * 2 + k]; n[(y * w + x) * 2 + k] = (g(x0, y0) * (1 - u) + g(x0 + 1, y0) * u) * (1 - z) + (g(x0, y0 + 1) * (1 - u) + g(x0 + 1, y0 + 1) * u) * z; } }
        v = n; vw = w; vh = h; vStep = step;
        if (!l) yield { v: v.slice(), w, h };   // good enough to start moving with; the last helping sharpens it
        const R = l === LEVELS ? 3 : l === LEVELS - 1 ? 2 : 1, r = l === 0 ? 2 : 1, pass = l === LEVELS ? 4 : l ? 2 : 1;
        for (let it = 0; it < pass; it++) {
            for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
                const x = it & 1 ? w - 1 - xx : xx, y = it & 1 ? h - 1 - yy : yy, i = (y * w + x) * 2, cx = x * step / unit, cy = y * step / unit;
                let mx = 0, my = 0, m = 0; for (const [dx, dy] of NEAR) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; mx += v[(Y * w + X) * 2]; my += v[(Y * w + X) * 2 + 1]; m++; } mx /= m; my /= m;
                let best = 1e9, bx = mx, by = my;
                const tryIt = (vx, vy) => {
                    const ddx = (vx - mx) / 24, ddy = (vy - my) / 24, pull = SMOOTH * (ddx * ddx + ddy * ddy); if (pull >= best) return;
                    const ax = Math.round(cx - vx / unit / 2), ay = Math.round(cy - vy / unit / 2), c = patch(A, B, ax, ay, ax + Math.round(vx / unit), ay + Math.round(vy / unit), r, best - pull) + pull; if (c < best - 1e-7) { best = c; bx = vx; by = vy; }
                };
                tryIt(mx, my);
                if (best > 1e-5) {             // (empty space, or already a perfect match: nothing to look for)
                    tryIt(v[i], v[i + 1]);
                    for (const [dx, dy] of NEAR) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h) tryIt(v[(Y * w + X) * 2], v[(Y * w + X) * 2 + 1]); }   // what the parts next to it did
                    const sx = bx, sy = by, RR = it ? 1 : R;
                    for (let dy = -RR; dy <= RR; dy++) for (let dx = -RR; dx <= RR; dx++) if (dx || dy) tryIt(sx + dx * unit, sy + dy * unit);
                }
                v[i] = bx; v[i + 1] = by;
            }
        }
        for (let s = 0; s < 2; s++) {         // iron out the creases
            const o = new Float32Array(v); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 2; k++) { let sum = o[(y * w + x) * 2 + k] * 2, m = 2; for (const [dx, dy] of NEAR) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; sum += o[(Y * w + X) * 2 + k]; m++; } v[(y * w + x) * 2 + k] = sum / m; }
        }
    }
    // how well did that go? 0 = the parts line up, 1 = nothing like each other (a swirl of fire against a person, say). A bad match hardly moves, so it never pulls her out of shape: it is then a plain, even fade
    const A = pa[1], B = pb[1]; let off = 0, all = 0;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const vx = v[(y * gw + x) * 2] / CELL, vy = v[(y * gw + x) * 2 + 1] / CELL, ax = Math.round(x - vx / 2), ay = Math.round(y - vy / 2), bx = ax + Math.round(vx), by = ay + Math.round(vy), p = ax >= 0 && ay >= 0 && ax < A.w && ay < A.h ? (ay * A.w + ax) * 4 : -1, q = bx >= 0 && by >= 0 && bx < B.w && by < B.h ? (by * B.w + bx) * 4 : -1;
        for (let k = 0; k < 4; k++) { const a = p < 0 ? 0 : A.d[p + k], b = q < 0 ? 0 : B.d[q + k]; off += Math.abs(a - b); all += Math.max(a, b); }
    }
    const trust = 1 - smooth(.28, .36, all ? off / all : 0); if (trust < 1) for (let i = 0; i < v.length; i++) v[i] *= trust;
    yield { v, w: gw, h: gh };
}
const STILL = { v: new Float32Array(8), w: 2, h: 2 }, NEAR = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const smooth = (a, b, u) => { u = Math.max(0, Math.min(1, (u - a) / (b - a))); return u * u * (3 - 2 * u); };

export function createPoseBlend({ ms = 190, left = 600, right = 600, up = 660, down = 90 } = {}) {
    const W = left + right, H = up + down, pool = [0, 1, 2].map(() => document.createElement('canvas'));
    let live = pool[0], from = pool[1], shown = pool[2], last = null, join = null;
    function layer(cv, w, h) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; return x; }
    function reset() { last = join = null; }
    function draw(c, now, key, x, y, paint, o = {}) {
        const m = c.getTransform(), k = m.a, w = Math.round(W * k), h = Math.round(H * k), ox = Math.round(m.e + (x - left) * k), oy = Math.round(m.f + (y - up) * k);
        const jump = last && (now - last.now > 200 || now < last.now || Math.abs(x - last.x) > 220 || last.w !== w);
        const change = last && !jump && !o.cut && last.key !== key;
        if (jump || o.cut) join = null;
        if (change) {                          // keep what was on screen a moment ago, where it was
            const was = join ? shown : live, f = layer(from, w, h); f.clearRect(0, 0, w, h); f.drawImage(was, last.ox - ox, last.oy - oy);
            join = { at: now, ms: o.ms || ms, work: null, flow: null };
        }
        const l = layer(live, w, h); l.clearRect(0, 0, w, h); l.setTransform(m.a, m.b, m.c, m.d, m.e - ox, m.f - oy); l.imageSmoothingEnabled = true; l.imageSmoothingQuality = 'high';
        const ok = paint(l) !== false;
        last = { key, now, x, ox, oy, w };
        const u = join ? (now - join.at) / join.ms : 1;
        if (!ok || u >= 1) { join = null; paint(c); return ok; }
        const go = .5 * (1 - (1 - u) * (1 - u)) + .5 * u * u * (3 - 2 * u), mixed = smooth(.2, .75, go), s = layer(shown, w, h); s.clearRect(0, 0, w, h);
        if (startGl()) {
            if (glCanvas.width !== w || glCanvas.height !== h) { glCanvas.width = w; glCanvas.height = h; }
            gl.viewport(0, 0, w, h);
            if (!join.work) join.work = match(from, live, W, H);
            const more = join.work.next().value; if (more) join.flow = more;
            const F = join.flow || STILL; mesh(F.w, F.h);
            const f = new Float32Array(F.v.length); for (let i = 0; i < f.length; i += 2) { f[i] = F.v[i] / W; f[i + 1] = F.v[i + 1] / H; }
            gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(loc.p); gl.vertexAttribPointer(loc.p, 2, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, flowBuf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(loc.f); gl.vertexAttribPointer(loc.f, 2, gl.FLOAT, false, 0, 0);
            gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);   // several fighters share these, so both go up every time
            gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texB); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, live);
            gl.uniform1f(loc.t, go); gl.uniform1f(loc.w, mixed); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
            s.drawImage(glCanvas, 0, 0);
        } else {                               // no WebGL: a true even fade, so at least the body never doubles in strength
            s.globalAlpha = 1 - mixed; s.drawImage(from, 0, 0); s.globalCompositeOperation = 'lighter'; s.globalAlpha = mixed; s.drawImage(live, 0, 0);
        }
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(shown, ox, oy); c.restore();
        return ok;
    }
    return { draw, reset };
}
