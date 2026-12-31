// Goodbye Goth V12.24 - the Russian Bot Goth's FAKE ACCOUNTS. Kept in its own file so it can be lifted out (set MOVES.fakes to false in russian-bot.js) or given to another enemy.
// She becomes four or five of herself. One is real. Every fake has the same small fault (TELLS), and the fault changes each time. Hit a fake and it pops into spam; hit the real one and the rest go too.
// If nobody finds her in time they all go off at once. No new art: the copies are drawn by the same code as her.
const APPEAR = 650, WINDOW = 6200, LAST = 1200, DMG = 12, REACH = 235, FAKE_COST = 700;   // PROVISIONAL. FAKE_COST = how much time a wrong guess loses him
const TELLS = ['flicker', 'star', 'shadow'];   // the fakes drop out for a blink now and then / their hat star is upside down / they have no shadow

export function createFakes(api, h) {
    let list = [], t0 = 0, end = 0, on = false, tell = '', used = 0, cur = 0;
    const px = () => api.playerX(), f = () => api.facing() === 'right' ? 1 : -1;
    const next = (range = REACH) => list.filter(b => !b.gone && (b.x - px()) * f() > -40 && Math.abs(b.x - px()) < range).sort((a, b) => Math.abs(a.x - px()) - Math.abs(b.x - px()))[0];
    return {
        on: () => on, hiding: () => on && cur - t0 < APPEAR,
        peek: () => on ? { tell, n: list.length, bodies: list.map(b => ({ x: b.x, real: b.real })), left: end - cur } : null,
        start(now, hard) {
            const n = hard ? 5 : 4, lo = 200, hi = api.W - 200, spots = [];
            for (let i = 0; i <= n; i++) spots.push(lo + (hi - lo) * i / n);
            spots.splice(spots.reduce((b, v, i) => Math.abs(v - px()) < Math.abs(spots[b] - px()) ? i : b, 0), 1);   // one place too many: the one Olly is standing in stays empty
            for (let i = 0; i < n; i++) { const d = spots[i] - px(); if (Math.abs(d) < 145) spots[i] = Math.max(lo, Math.min(hi, px() + (d >= 0 ? 145 : -145))); }
            const real = Math.floor(Math.random() * n), from = api.getX();
            list = spots.map((x, i) => ({ x, from, real: i === real, seed: Math.random() * 1400 }));
            tell = TELLS[used++ % TELLS.length]; t0 = cur = now; end = now + WINDOW; on = true; api.setX(spots[real]); api.sfx('sophia-arrow-release-split', .5, .6);
        },
        bodies: () => on ? list.filter(b => !b.real && !b.gone).map(b => ({ x: b.x, r: 140 })) : [],
        realNext: range => !!next(range)?.real,
        nearest: () => { const l = list.filter(b => !b.gone), n = next(600) || l.sort((a, b) => Math.abs(a.x - px()) - Math.abs(b.x - px()))[0]; return n ? n.x : api.getX(); },
        punch(now, range) {
            const b = next(range); if (!b || b.real) { api.status('Too far. Get closer.'); return; }
            b.gone = true; end = Math.max(now + LAST, end - FAKE_COST); h.spam(b.x, api.floorY - 230, 26, now); api.sfx('punch-1', .8); api.sfx('wrong-buzz', .35, 1.4); api.status('Spam.');
        },
        found(now) { for (const b of list) if (!b.real && !b.gone) h.spam(b.x, api.floorY - 230, 14, now); on = false; list = []; },
        clear() { on = false; list = []; },
        update(dt, now) {
            cur = now; if (!on) return 'done';
            const me = list.find(b => b.real); if (me) api.setX(me.x);   // nothing may shove the real one about: that would give her away
            if (now < end) return null;
            for (const b of list) h.spam(b.x, api.floorY - 230, 14, now);
            api.shake?.(.5); if (!api.isDodging(now)) api.hurtDirect(DMG, 'MASS SPAM');
            on = false; list = []; api.status('Nobody reported her in time.'); return 'late';
        },
        draw(c, now) {
            const e = now - t0;
            if (end - now < LAST) api.ring(c, px(), 130, 'purple', 1 - (end - now) / LAST, false, now, LAST);
            for (const b of list) {
                if (b.gone) continue;
                const k = Math.min(1, e / APPEAR), s = k * k * (3 - 2 * k), x = b.from + (b.x - b.from) * s, fake = !b.real, face = px() >= x ? 'right' : 'left', beat = (now + b.seed) % 1500;
                const o = { sy: 1 + .008 * Math.sin((now + b.seed) / 300), dx: k < 1 ? Math.sin(now / 17 + b.seed) * 10 : 0, alpha: k < 1 ? .75 : 1 };
                if (fake && k === 1) {
                    if (tell === 'flicker') { if (beat < 85 || beat > 160 && beat < 215) o.alpha = .12; }
                    else if (tell === 'shadow') o.noShadow = true;
                    else o.extra = star;
                }
                h.draw(c, x, face, now, o);
            }
        }
    };
    // her hat star again, upside down, on top of the right way up one (picture pixels: its middle is 582, 142)
    function star(c) {
        const im = starPic(); if (!im) return;
        c.save(); c.translate(582, 142); c.rotate(Math.PI); c.drawImage(im, -56, -56, 112, 112); c.restore();
    }
}
let cut = null, src = null;
function starPic() {   // a round patch of her hat with the star in it, cut out of her own picture once
    if (cut) return cut;
    if (!src) { src = new Image(); src.src = 'assets/characters/russianbot/body.webp?v=12250'; }
    if (!src.complete || !src.naturalWidth) return null;
    const k = src.naturalWidth / 899; cut = document.createElement('canvas'); cut.width = cut.height = 112;
    const g = cut.getContext('2d'); g.beginPath(); g.arc(56, 56, 52, 0, Math.PI * 2); g.clip(); g.drawImage(src, (582 - 56) * k, (142 - 56) * k, 112 * k, 112 * k, 0, 0, 112, 112);
    return cut;
}
