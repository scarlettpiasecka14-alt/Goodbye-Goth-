// Goodbye Goth V12.24 - the Russian Bot Goth's CAPTCHA (Scarlett, 31 Dec): it pops up for both of them side by side. Whoever finishes first gets free hits on the other.
// Two pages each. Olly's is on the left, hers on the right. The fight waits while it is up. Nothing here is Scarlett's art except the little pictures in the squares, which are already in the game.
// Controls: move = the usual move keys or stick, pick a square = Punch, VERIFY = Jump (Enter also works), or just use the mouse.
import { actionForKey, actionHint } from '../controls.js?v=12300';

const C = 'assets/characters/', P = 'assets/environment/level5/pieces/';
const FILES = { zombie: C + 'zombie-goth.webp', chain: C + 'chain-goth-clean.webp', fire: C + 'firegoth/firegoth-pose.webp', ice: C + 'icegoth/icegoth-pose.webp', soul: C + 'soulzombie/soul-zombie-pose.webp', sophia: C + 'chaosfairy/chaosfairy-idle.webp',
    olly: C + 'olly.webp', ollyFace: C + 'olly-portrait.webp', tom: C + 'tom/tom-front.webp', bust: P + 'bust.webp', plant: P + 'plant.webp', candles: P + 'candelabra.webp', stand: P + 'candle-stand.webp', lamp: P + 'floor-lamp.webp', sofa: P + 'armchair.webp', chair: P + 'gaming-chair.webp', angel: P + 'garden-fountain.webp' };
const imgs = {};
export function preloadCaptcha() { for (const k in FILES) if (!imgs[k]) { imgs[k] = new Image(); imgs[k].src = FILES[k] + '?v=12300'; } }
// Each square is a piece of a picture: [picture, left, top, width, height] as fractions of it.
const GOTHS = [['zombie', .16, 0, .66, .3], ['chain', .3, 0, .5, .28], ['fire', .2, .06, .56, .28], ['ice', 0, 0, .72, .32], ['soul', .12, 0, .6, .4], ['sophia', .36, 0, .36, .3]];
const FACES = [['ollyFace', .06, 0, .88, 1], ['olly', .28, 0, .5, .36], ['tom', .1, 0, .8, 1], ['bust', 0, 0, 1, .42], ['angel', .38, 0, .36, .36], ['plant', 0, 0, 1, .7], ['lamp', 0, 0, 1, .42]];
const BOOTS = [['zombie', 0, .66, .5, .34], ['zombie', .66, .62, .34, .34], ['chain', 0, .7, .5, .3], ['chain', .5, .72, .45, .28], ['fire', 0, .7, .52, .3], ['ice', 0, .74, .72, .26], ['soul', 0, .74, .6, .26]];
const FEET = [['olly', .1, .8, .45, .2], ['olly', .5, .78, .42, .2], ['lamp', 0, .7, 1, .3], ['chair', 0, .66, 1, .34], ['sofa', 0, .6, .6, .4], ['stand', 0, .74, 1, .26], ['bust', 0, .5, 1, .5], ['plant', .2, .5, .6, .5]];
const TOMS = [['tom', .1, 0, .8, 1], ['tom', .28, .3, .5, .5], ['tom', 0, 0, .7, .8], ['tom', .3, .1, .7, .8]];
const HAIR = [['zombie', .15, 0, .3, .14], ['zombie', .68, .12, .3, .2], ['soul', .55, .12, .4, .35], ['soul', .1, 0, .4, .2], ['chain', .4, 0, .5, .13], ['ollyFace', .1, 0, .8, .45], ['olly', .28, 0, .5, .18]];
const CANDLES = [['candles', 0, 0, 1, .62], ['candles', .28, 0, .44, .4], ['stand', 0, 0, 1, .5], ['stand', .3, 0, .4, .3]];
const GLOWS = [['fire', .74, .1, .26, .3], ['lamp', 0, 0, 1, .5], ['fire', 0, .2, .4, .3], ['stand', .1, .7, .8, .3], ['candles', .1, .62, .8, .38], ['angel', .2, .3, .6, .6], ['lamp', .2, .45, .6, .55]];
// PLACEHOLDER wording
const QUESTIONS = [{ text: 'GOTHS', yes: GOTHS, no: FACES }, { text: 'BOOTS', yes: BOOTS, no: FEET }, { text: 'TOM', yes: TOMS, no: HAIR }, { text: 'LIT CANDLES', yes: CANDLES, no: GLOWS }];
const PAGES = 2, COLS = 4, ROWS = 3, LOCK = 900, DONE_MS = 1100;
const HER_MS = 14500, HER_HARD = 12500;   // PROVISIONAL: how long she takes for both pages (the second is for when she is under half health). She gets 2.5 s slower each time Olly loses, up to 5 s
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let lastAsked = [];

export function createCaptcha(api, o) {
    preloadCaptcha();
    const herMs = (o.hard ? HER_HARD : HER_MS) + o.extra, born = o.now, TILE = 112, GAP = 8, PW = COLS * (TILE + GAP) - GAP + 40, PH = 524, TOP = 130, L = 720 - PW - 18, R = 720 + 18;
    const qs = shuffle(QUESTIONS.filter(q => !lastAsked.includes(q.text))).slice(0, 2); if (qs.length < 2) qs.push(shuffle(QUESTIONS.filter(q => !qs.includes(q)))[0]); lastAsked = qs.map(q => q.text);
    function page(q) {
        const n = 3 + Math.floor(Math.random() * 3), more = (list, k) => { let out = []; while (out.length < k) out = out.concat(shuffle(list)); return out.slice(0, k); };
        return { q, tiles: shuffle([...more(q.yes, n).map(t => ({ t, yes: true })), ...more(q.no, COLS * ROWS - n).map(t => ({ t, yes: false }))]).map(t => ({ ...t, on: false, turn: (Math.random() - .5) * .3, flip: Math.random() < .5, tint: Math.floor(Math.random() * 4) })) };
    }
    const mine = qs.map(page), hers = qs.map(page);
    let at = 0, cur = 5, lockUntil = 0, seen = performance.now(), wrongAt = -1e9, done = 0, winner = null, now = o.now, heldDir = null, heldAt = 0, listening = true;
    const rect = (px, i) => ({ x: px + 20 + (i % COLS) * (TILE + GAP), y: TOP + 92 + Math.floor(i / COLS) * (TILE + GAP) });
    const live = () => listening && !winner && performance.now() - seen < 300 && now >= lockUntil;   // not while the game is paused
    function step(d) { const c = cur % COLS, r = Math.floor(cur / COLS); cur = d === 'left' ? r * COLS + (c + COLS - 1) % COLS : d === 'right' ? r * COLS + (c + 1) % COLS : d === 'up' ? ((r + ROWS - 1) % ROWS) * COLS + c : ((r + 1) % ROWS) * COLS + c; api.sfx('click', .25, 1.6); }
    function toggle(i) { const t = mine[at].tiles[i]; t.on = !t.on; api.sfx('click', .6, t.on ? 1.2 : .9); }
    function verify() {
        if (mine[at].tiles.every(t => t.on === t.yes)) { api.sfx('round-ok', .7); if (++at >= PAGES) { at = PAGES - 1; winner = 'olly'; done = now; } else cur = 5; }
        else { wrongAt = now; lockUntil = now + LOCK; for (const t of mine[at].tiles) t.on = false; api.sfx('wrong-buzz', .5); }
    }
    function onKey(e) {
        if (!listening || winner) return;
        const a = e.key === 'Enter' ? 'jump' : actionForKey(e.key), way = a === 'crouch' ? null : ['left', 'right', 'up', 'down'].includes(a) ? a : null;
        if (!a || e.repeat) return;
        if (way) { heldDir = way; heldAt = performance.now() + 280; }
        if (!live()) return;
        if (way) step(way); else if (a === 'attack') toggle(cur); else if (a === 'jump') verify();
    }
    function onKeyUp(e) { if (actionForKey(e.key) === heldDir) heldDir = null; }
    const cv = api.canvas();
    function onDown(e) {
        if (!live()) return;
        const b = cv.getBoundingClientRect(), k = Math.min(b.width / api.W, b.height / api.H), x = (e.clientX - b.left - (b.width - api.W * k) / 2) / k, y = (e.clientY - b.top - (b.height - api.H * k) / 2) / k;
        for (let i = 0; i < COLS * ROWS; i++) { const r = rect(L, i); if (x >= r.x && x < r.x + TILE && y >= r.y && y < r.y + TILE) { cur = i; toggle(i); return; } }
        if (x > L + PW - 170 && x < L + PW - 14 && y > TOP + PH - 66 && y < TOP + PH - 10) verify();
    }
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKeyUp); cv.addEventListener('pointerdown', onDown);
    // her side is only for show: she picks her squares at a steady rate, dithers, and is told to try again once before she gets it
    function herSide() {
        const t = Math.min(1, (now - born) / herMs), pg = Math.min(PAGES - 1, Math.floor(t * PAGES)), q = t >= 1 ? 1 : t * PAGES - pg, p = hers[pg], yes = p.tiles.map((k, i) => i).filter(i => p.tiles[i].yes), no = p.tiles.map((k, i) => i).filter(i => !p.tiles[i].yes);
        const fail = pg === 0 && q > .42 && q < .54, k = pg === 0 ? (q < .42 ? q / .42 : q < .54 ? 0 : (q - .54) / .42) : q / .94, list = pg === 0 && q < .42 ? [...yes.slice(0, -1), no[0]] : yes, n = Math.min(list.length, Math.floor(k * (list.length + .6)));
        return { pg, p, on: list.slice(0, n), cur: list[Math.min(n, list.length - 1)], fail, t };
    }
    return {
        stop() { listening = false; window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); cv.removeEventListener('pointerdown', onDown); },
        peek: () => ({ at, cur, winner, want: mine[at].tiles.map(t => t.yes), on: mine[at].tiles.map(t => t.on), cols: COLS, left: herMs - (now - born) }),
        update(n) {
            now = n; seen = performance.now();
            if (heldDir && live() && performance.now() >= heldAt) { heldAt = performance.now() + 120; step(heldDir); }
            if (!winner && now - born >= herMs) { winner = 'her'; done = now; api.sfx('wrong-buzz', .7, .8); }
            return winner && now - done >= DONE_MS ? winner : null;
        },
        draw(c) {
            const a = Math.min(1, (now - born) / 180), h = herSide();
            c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(8,4,18,.72)'; c.fillRect(-200, -200, api.W + 400, api.H + 400);
            panel(c, L, mine[at], at, 'OLLY', { cur, on: i => mine[at].tiles[i].on, fail: now - wrongAt < LOCK, win: winner === 'olly', lose: winner === 'her', shake: now - wrongAt < 350 ? Math.sin(now / 16) * 9 * (1 - (now - wrongAt) / 350) : 0, mine: true });
            panel(c, R, h.p, h.pg, 'RUSSIAN BOT GOTH', { cur: h.cur, on: i => h.on.includes(i), fail: h.fail, win: winner === 'her', lose: winner === 'olly', shake: 0 });
            c.restore();
        }
    };
    function panel(c, x, p, n, who, s) {
        c.save(); c.translate(s.shake, 0); c.textBaseline = 'middle';
        c.beginPath(); c.roundRect(x, TOP, PW, PH, 14); c.fillStyle = '#f7f3ff'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#140a1e'; c.stroke();
        c.beginPath(); c.roundRect(x + 14, TOP + 14, PW - 28, 66, 8); c.fillStyle = s.mine ? '#7a2fd0' : '#b3203f'; c.fill();
        c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '16px Georgia, serif'; c.fillText('Select every square with', x + 30, TOP + 33); c.font = 'bold 26px Georgia, serif'; c.fillText(p.q.text, x + 30, TOP + 59);
        c.textAlign = 'right'; c.font = 'bold 14px Georgia, serif'; c.fillText(who, x + PW - 28, TOP + 33); c.font = '16px Georgia, serif'; c.fillText(`${n + 1} of ${PAGES}`, x + PW - 28, TOP + 59);
        for (let i = 0; i < COLS * ROWS; i++) {
            const r = rect(x, i), t = p.tiles[i], on = s.on(i), im = imgs[t.t[0]], pad = on ? 9 : 0;
            c.save(); c.beginPath(); c.rect(r.x + pad, r.y + pad, TILE - pad * 2, TILE - pad * 2); c.clip();
            c.fillStyle = ['#cfc6e6', '#d9c9d6', '#c3cfdf', '#d6d2c2'][t.tint]; c.fillRect(r.x, r.y, TILE, TILE);
            if (im?.complete && im.naturalWidth) {
                const [, fx, fy, fw, fh] = t.t, sw = im.naturalWidth * fw, sh = im.naturalHeight * fh, k = Math.min(TILE / sw, TILE / sh) * 1.02;
                c.translate(r.x + TILE / 2, r.y + TILE / 2); c.rotate(t.turn); if (t.flip) c.scale(-1, 1); c.drawImage(im, im.naturalWidth * fx, im.naturalHeight * fy, sw, sh, -sw * k / 2, -sh * k / 2, sw * k, sh * k);
            }
            c.restore();
            if (on) { c.fillStyle = '#7a2fd0'; c.beginPath(); c.arc(r.x + 15, r.y + 15, 13, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(r.x + 9, r.y + 15); c.lineTo(r.x + 14, r.y + 20); c.lineTo(r.x + 22, r.y + 10); c.stroke(); }
            if (i === s.cur && !s.win && !s.lose) { c.strokeStyle = s.mine ? '#ff3d9a' : '#b3203f'; c.lineWidth = 6; c.strokeRect(r.x - 1, r.y - 1, TILE + 2, TILE + 2); }
        }
        const y = TOP + PH - 38;
        c.textAlign = 'left'; c.font = 'bold 17px Georgia, serif'; c.fillStyle = s.fail ? '#c4203c' : '#140a1e';
        if (s.fail) c.fillText('Please try again.', x + 24, y);
        else if (s.mine) { c.font = '15px Georgia, serif'; c.fillText(`${actionHint('attack')}: pick    ${actionHint('jump')}: verify`, x + 24, y); }
        else c.fillText('She is typing...', x + 24, y);
        c.beginPath(); c.roundRect(x + PW - 164, y - 22, 144, 44, 8); c.fillStyle = s.mine ? '#7a2fd0' : '#b3203f'; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 18px Georgia, serif'; c.fillText('VERIFY', x + PW - 92, y);
        if (s.win || s.lose) {
            c.fillStyle = 'rgba(12,6,24,.78)'; c.beginPath(); c.roundRect(x, TOP, PW, PH, 14); c.fill();
            c.fillStyle = s.win ? '#8dffb0' : '#ff7d97'; c.font = 'bold 40px Georgia, serif'; c.fillText(s.win ? 'HUMAN' : s.mine ? 'NOT HUMAN' : 'ROBOT', x + PW / 2, TOP + PH / 2);
        }
        c.restore();
    }
}
