/* Goodbye Goth V11.88 - Level 3 atmosphere from Scarlett's "Club Night Decorative Asset Sheet".
   Pure decoration: nothing here can be walked into, clicked or block anything, and nothing is saved.
   level1.js calls these only on the Level 3 MAP (never in fights) and only when graphics are not set to Low:
     drawGround(ctx, t, room)         - things in the room itself: drifting smoke, flickering candle flames, the disco ball, gold dust and red glitter
     drawAir(ctx, t, dt, room)        - the odd bat flying past, drawn over Olly
   Every picture is loaded once; any that is not loaded yet is simply skipped (no errors, no blank screen). All coordinates are world pixels (rooms are 1536 x 864). */
const DIR = 'assets/level3/atmosphere/';
const ok = im => im && im.complete && im.naturalWidth > 0;
const W = 1536;

// What each room gets. Flames sit on the pixel-art candles and braziers placed in level3-config.js (L3_PROPS); x,y = the flame's base.
const ROOMS = {
    club: {
        smoke: [{ y: 520, sp: 6, x0: 100, w: 380, a: .2 }, { y: 700, sp: 4, x0: 900, w: 340, a: .16 }],
        ball: { x: 1010, top: -6, h: 190 },
        rays: [{ x: 640, y: 0, w: 520, a: .26 }],
        glitter: [{ x: 640, y: 380, w: 300, a: .38, ph: 0 }, { x: 330, y: 560, w: 260, a: .3, ph: 2.1 }],
        flames: [], bats: true
    },
    corridor: {
        smoke: [{ y: 560, sp: 5, x0: 300, w: 360, a: .17 }],
        flames: [{ x: 62, y: 790, h: 34 }, { x: 1480, y: 790, h: 40 }],
        bats: true
    },
    ritual: {
        smoke: [{ y: 560, sp: 5, x0: 200, w: 400, a: .2 }, { y: 690, sp: 4, x0: 1000, w: 380, a: .16 }],
        glitter: [{ x: 1000, y: 520, w: 280, a: .3, ph: 1 }],
        flames: [{ x: 92, y: 735, h: 36 }, { x: 1448, y: 735, h: 36 }],
        bats: true
    },
    vault: { smoke: [{ y: 640, sp: 4, x0: 500, w: 380, a: .14 }], flames: [] },
    prison: { smoke: [{ y: 650, sp: 4, x0: 200, w: 380, a: .12 }], flames: [] }
};

export function createClubDecor() {
    const img = {};
    ['smoke-wisp', 'candle-flame', 'gold-dust-rays', 'disco-ball', 'bat-large', 'bat-medium', 'bat-small', 'red-glitter'].forEach(n => { const im = new Image(); im.src = DIR + n + '.png?v=12350'; img[n] = im; });
    const rnd = (a, b) => a + Math.random() * (b - a);
    const put = (c, im, x, y, w, a) => { c.globalAlpha = a; c.drawImage(im, x, y, w, w * im.naturalHeight / im.naturalWidth); };
    const bat = { on: false, next: rnd(20, 40), x: 0, y: 0, y0: 0, dir: 1, t: 0, img: 'bat-small' };

    function drawGround(c, t, room, haze = 1) {   // haze: 1 = the room's smoke is still there, 0 = Olly has cleared it
        const R = ROOMS[room]; if (!R) return;
        c.save();
        // soft smoke wisps rolling slowly across the floor
        (R.smoke || []).forEach(s => {
            const im = img['smoke-wisp']; if (!ok(im)) return;
            const span = W + s.w * 2, x = ((s.x0 + t * s.sp) % span) - s.w;
            if (haze > 0) put(c, im, x, s.y + Math.sin(t * .2 + s.x0) * 12, s.w, (s.a + .05 * Math.sin(t * .35 + s.y)) * haze);
        });
        c.globalCompositeOperation = 'lighter';
        // gold dust and light rays
        (R.rays || []).forEach(r => { const im = img['gold-dust-rays']; if (ok(im)) put(c, im, r.x, r.y, r.w, r.a * (.8 + .2 * Math.sin(t * .6))); });
        // red glitter: drifts up and fades, then starts again
        (R.glitter || []).forEach(g => {
            const im = img['red-glitter']; if (!ok(im)) return;
            const u = ((t * .05 + g.ph) % 1);
            put(c, im, g.x + Math.sin(t * .4 + g.ph) * 18, g.y - u * 70, g.w, g.a * Math.sin(u * Math.PI));
        });
        // candle flames flicker (a little taller, thinner, brighter, at random-looking speeds)
        (R.flames || []).forEach((f, i) => {
            const im = img['candle-flame']; if (!ok(im)) return;
            const fl = .85 + .15 * Math.sin(t * 9 + i * 2.3) * Math.sin(t * 5.1 + i), w = f.h * im.naturalWidth / im.naturalHeight;
            c.globalAlpha = .75 * fl; c.save(); c.translate(f.x, f.y); c.scale(1 + .06 * (1 - fl), fl); c.drawImage(im, -w / 2, -f.h, w, f.h); c.restore();
        });
        c.globalCompositeOperation = 'source-over';
        // the disco ball: hangs from the ceiling, sways a hair, and glints
        if (R.ball) {
            const im = img['disco-ball'];
            if (ok(im)) {
                const h = R.ball.h, w = h * im.naturalWidth / im.naturalHeight;
                c.save(); c.translate(R.ball.x, R.ball.top); c.rotate(Math.sin(t * .5) * .02);
                c.globalAlpha = .96; c.drawImage(im, -w / 2, 0, w, h);
                c.globalCompositeOperation = 'lighter'; c.globalAlpha = .22 + .2 * Math.max(0, Math.sin(t * 2.2));   // the glints swell and fade
                c.drawImage(im, -w / 2, 0, w, h);
                c.restore();
            }
        }
        c.restore();
    }

    function drawAir(c, t, dt, room) {
        const R = ROOMS[room];
        if (!R || !R.bats) { bat.on = false; return; }
        if (!bat.on) {
            bat.next -= dt;
            if (bat.next <= 0) { bat.on = true; bat.t = 0; bat.dir = Math.random() < .5 ? 1 : -1; bat.x = bat.dir > 0 ? -60 : W + 60; bat.y0 = rnd(120, 420); bat.img = ['bat-small', 'bat-medium', 'bat-large'][Math.floor(Math.random() * 3)]; }
            return;
        }
        bat.t += dt; bat.x += bat.dir * 150 * dt; bat.y = bat.y0 + Math.sin(bat.t * 1.8) * 40;
        const im = img[bat.img];
        if (ok(im)) {
            const w = bat.img === 'bat-large' ? 100 : bat.img === 'bat-medium' ? 72 : 52, h = w * im.naturalHeight / im.naturalWidth, flap = .55 + .45 * Math.sin(bat.t * 14);
            c.save(); c.globalAlpha = .8; c.translate(bat.x, bat.y); c.scale(bat.dir, 1);
            c.drawImage(im, -w / 2, -h / 2 * (.6 + .4 * flap), w, h * (.6 + .4 * flap)); c.restore();
        }
        if ((bat.dir > 0 && bat.x > W + 80) || (bat.dir < 0 && bat.x < -80)) { bat.on = false; bat.next = rnd(35, 70); }
    }
    return { drawGround, drawAir };
}
