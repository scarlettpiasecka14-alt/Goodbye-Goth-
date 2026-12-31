/* Goodbye Goth - "The Perfect Photo", Level 5's relationship challenge (design approved by Scarlett, 27 Dec).
   Princess Scarlett poses in the photo corner. Frame her in the viewfinder, wait for it to focus, and snap before she moves or pulls a face.
   Every photo goes up as a post on her phone: likes and hearts if it is good, savage comments if it is ruined. She is pickier every round.
   - 6 good photos to win. 3 hearts: every ruined post costs one, and so does keeping her waiting until the bar runs out.
   - Fitting her in the dashed outline for a moment focuses the camera (the corners turn pink). Unfocused, cut off, wrong pose, mid-hop or mid-sneeze = ruined.
   - Each good pose lasts a set time (`hold` below), she trembles just before it ends, and then she usually spoils it.
   - After 3 fails: one easy round (3 photos, any pose, long poses, no waiting bar, 5 hearts), which counts as passed.
   Mouse / touch, keyboard and controller all work (the controller sends the same keys, see gamepad.js). Keyboard and controller are slower
   to aim, so they get longer poses, a longer wait and a gentle pull towards her once she is nearly framed.
   All pictures are Scarlett's: assets/minigames/perfect-photo/ and, for the verdict faces, 100 Kisses' delighted and annoyed. Missing ones get a plain stand-in.
   EVERY LINE OF WORDING HERE IS PLACEHOLDER until Scarlett has seen it. */
import { getBindings, isUsingPad } from '../controls.js?v=12250';
import { playSfx, playLensSound } from '../audio.js?v=12250';

const DIR = 'assets/minigames/perfect-photo/', KISS = 'assets/minigames/kisses/', V = '.webp?v=12250';
const W = 1672, H = 941, PW = 400, PH = 724;      // the scene, and one picture of her
const SIZE = .9;                                   // her size in the scene
// Where her face is on each picture (for close-ups), and whether her eyes are open.
const GOOD = {
    'shy': { x: 200, eyes: true, name: 'the shy one' }, 'peace-sign': { x: 212, name: 'the peace sign' }, 'hands-in-hair': { x: 207, name: 'hands in my hair' },
    'blow-kiss': { x: 228, name: 'blowing a kiss' }, 'over-shoulder': { x: 178, eyes: true, name: 'over the shoulder' }
};
const BAD = { 'mid-sentence': { x: 190 }, 'sneeze': { x: 245 }, 'awkward': { x: 215 } };
const FRAMES = { full: { w: 592, h: 740 }, close: { w: 288, h: 360 } };   // the viewfinder, 4 by 5 like the posts

/* One line per round. shot = full length or close-up, want = 'any', 'named' (one particular pose) or 'eyes' (eyes open), hold = seconds a pose lasts,
   tol = how far off centre she may be (across, down), drift = how fast she sidles along while posing, sway = how much the hand holding the phone wobbles, wait = seconds before she gets bored */
const ROUNDS = [
    { shot: 'full', want: 'any', hold: 2.5, tol: [80, 48], drift: 0, sway: 0, wait: 24 },
    { shot: 'full', want: 'named', hold: 2.1, tol: [64, 40], drift: 0, sway: 4, wait: 24 },
    { shot: 'close', want: 'any', hold: 1.9, tol: [40, 38], drift: 25, sway: 5, wait: 22 },
    { shot: 'full', want: 'named', hold: 1.7, tol: [54, 38], drift: 65, sway: 8, wait: 22 },
    { shot: 'close', want: 'named', hold: 1.65, tol: [38, 35], drift: 62, sway: 8, wait: 22 },
    { shot: 'close', want: 'eyes', hold: 1.55, tol: [34, 32], drift: 80, sway: 9, wait: 22 }
];
const EASY = [0, 1, 2].map(i => ({ shot: i === 1 ? 'close' : 'full', want: 'any', hold: 4.2, tol: i === 1 ? [60, 55] : [100, 60], drift: 0, sway: 0, wait: 0 }));
const HEARTS = 3, EASY_HEARTS = 5, FOCUS = .35, HOP = .38, KEY_BONUS = 1.3;

// PLACEHOLDER wording, all of it.
const ASK = { full: 'Full length.', close: 'Close-up. Head and shoulders.', any: 'Any good pose.', eyes: 'Eyes open this time.' };
const CAPTION = { good: ['just woke up like this', 'candid x', 'didn’t even know he was taking it'], bad: 'my boyfriend took this' };
const COMMENTS = {
    good: ['obsessed', 'who took this?? hire them', 'the boots. THE BOOTS.', 'ok princess', 'frame it', 'tiara doing overtime', 'he’s a keeper', 'I have never looked this good'],
    'mid-sentence': ['mid-sentence. brave.', 'what was she saying', 'buffering'],
    sneeze: ['bless you', 'you can hear this photo', 'is she all right?'],
    awkward: ['blink twice if you need help', 'who hurt you', 'school photo energy'],
    moved: ['is this Bigfoot?', 'nice blur', 'she’s escaping'],
    blurry: ['was this taken by a potato', 'focus, mate', 'I need glasses. so does he.'],
    cropped: ['where’s the rest of her', 'lovely curtain', 'he had one job'],
    empty: ['nice rug', 'great photo of nobody', 'is she in the room with us?'],
    wrong: ['that’s not the pose she asked for', 'he wasn’t listening', 'good luck tonight, mate']
};
const NAMES = ['velvet.dave', 'moth_wife', 'grave.mistakes', 'doomscroller', 'bat.mum', 'crypt.keith', 'lace_and_order'];
const LINES = { bored: 'I’m getting old here.', out: 'Give me my phone back.', trouble: 'You seem to be having a bit of trouble. Have an easier one: just three, any pose.', won: 'Fine. You can stay.' };

const ready = im => !!im && im.complete && im.naturalWidth > 0;
const pick = list => list[Math.floor(Math.random() * list.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const some = (list, n) => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).slice(0, n).map(p => p[1]);

export function createPerfectPhoto() {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;';
    const shotCv = Object.assign(document.createElement('canvas'), { width: 480, height: 600 }), tiny = Object.assign(document.createElement('canvas'), { width: 44, height: 55 });
    let art = null, host = null, raf = 0, last = 0, fails = 0;
    let easy, rounds, round, hearts, phase, phaseT, waited, focus, view, aim, vel, held, keysUsed, clock, her, beat, sinceWanted, wanted, post, banner, bannerT, lastPose, shutter;

    function load() {
        if (art) return;
        art = {};
        const add = (k, src) => { art[k] = new Image(); art[k].src = src; };
        add('room', DIR + 'photo-corner' + V);
        Object.keys(GOOD).forEach(n => add(n, DIR + 'pose-' + n + V)); Object.keys(BAD).forEach(n => add(n, DIR + 'ruined-' + n + V));
        add('delighted', KISS + 'delighted' + V); add('annoyed', KISS + 'annoyed' + V);
    }
    const loaded = () => Object.values(art).every(im => im.complete);   // a missing picture also counts as finished, and gets a stand-in
    const R = () => rounds[round];
    const patience = () => R().wait * (keysUsed ? KEY_BONUS : 1);
    const suits = pose => !!GOOD[pose] && (R().want === 'any' || (R().want === 'eyes' ? !!GOOD[pose].eyes : pose === wanted));

    function reset() {
        easy = fails >= 3; rounds = easy ? EASY : ROUNDS; round = 0; hearts = easy ? EASY_HEARTS : HEARTS;
        phase = 'loading'; phaseT = 0; clock = 0; view = { x: 836, y: 520 }; aim = { x: 836, y: 520 }; vel = { x: 0, y: 0 }; held = {}; keysUsed = false; shutter = 0;
        banner = easy ? LINES.trouble : ''; bannerT = easy ? 6 : 0; lastPose = ''; post = null;
        her = { x: 836, y: 860, fromX: 836, fromY: 860, pose: 'shy' };
        startRound();
    }
    function startRound() {
        waited = 0; focus = 0; sinceWanted = 0;
        if (R().want === 'named') wanted = pick(Object.keys(GOOD).filter(n => n !== wanted));
        hop();
    }
    // ---- what she does: hop somewhere new, hold a pose, spoil it, hop again ----
    function hop() {
        her.fromX = her.x; her.fromY = her.y;
        let nx; do nx = 470 + Math.random() * 730; while (Math.abs(nx - her.x) < 170);
        her.x = nx; her.y = 822 + Math.random() * 62;
        const goods = Object.keys(GOOD).filter(n => n !== lastPose), right = goods.filter(suits);
        if (sinceWanted >= 2 && right.length) her.pose = pick(right);                             // what she asked for always turns up by the third go
        else if (!easy && round >= 2 && her.good !== false && Math.random() < .22) her.pose = pick(Object.keys(BAD));   // sometimes she arrives already talking
        else her.pose = pick(goods);
        her.good = !!GOOD[her.pose];
        if (suits(her.pose)) sinceWanted = 0; else if (her.good) sinceWanted++;
        if (her.good) lastPose = her.pose;
        beat = { kind: 'hop', t: 0, len: HOP }; focus = 0;
    }
    function nextBeat() {
        her.x += drifted();   // she carries on from wherever she sidled to
        if (beat.kind === 'hop') beat = her.good ? { kind: 'hold', t: 0, len: R().hold * (.88 + Math.random() * .24) * (keysUsed ? KEY_BONUS : 1) } : { kind: 'spoilt', t: 0, len: 1 };
        else if (beat.kind === 'hold' && Math.random() < .75) { her.pose = pick(Object.keys(BAD)); her.good = false; beat = { kind: 'spoilt', t: 0, len: .7 + Math.random() * .4 }; focus = 0; }
        else hop();
    }
    // she sidles along while she holds a pose, always towards the middle of the rug
    const drifted = () => (beat.kind === 'hold' ? beat.t * R().drift * (her.x > 836 ? -1 : 1) : 0);
    function herPlace() {   // where her feet are right now
        if (beat.kind !== 'hop') return { x: her.x + drifted(), y: her.y, lift: 0 };
        const u = clamp(beat.t / beat.len, 0, 1);
        return { x: her.fromX + (her.x - her.fromX) * u, y: her.fromY + (her.y - her.fromY) * u, lift: Math.sin(u * Math.PI) * 62 };
    }
    // where the middle of the viewfinder should be
    function target() {
        const p = herPlace(), info = GOOD[her.pose] || BAD[her.pose];
        return R().shot === 'full' ? { x: p.x, y: p.y - p.lift - PH * SIZE / 2 } : { x: p.x + (info.x - PW / 2) * SIZE, y: p.y - p.lift - (PH - 158) * SIZE };
    }
    const off = () => { const t = target(); return { x: Math.abs(view.x - t.x) / R().tol[0], y: Math.abs(view.y - t.y) / R().tol[1] }; };
    const framed = () => { const o = off(); return o.x <= 1 && o.y <= 1; };

    // ---- taking the photo ----
    function judge() {
        const o = off();
        if (o.x > 4 || o.y > 6) return 'empty';
        if (beat.kind === 'hop') return 'moved';
        if (!her.good) return her.pose;
        if (o.x > 1 || o.y > 1) return 'cropped';
        if (focus < FOCUS) return 'blurry';
        return suits(her.pose) ? 'good' : 'wrong';
    }
    function snap() {
        if (phase !== 'play') return;
        const verdict = judge(), good = verdict === 'good', f = FRAMES[R().shot], g = shotCv.getContext('2d'), k = shotCv.width / f.w;
        g.setTransform(k, 0, 0, k, -(view.x - f.w / 2) * k, -(view.y - f.h / 2) * k); scene(g); g.setTransform(1, 0, 0, 1, 0, 0);
        if (verdict === 'blurry' || verdict === 'moved') {   // really blurred: shrink it to almost nothing and blow it back up
            const s = tiny.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(shotCv, 0, 0, tiny.width, tiny.height);
            g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(tiny, 0, 0, shotCv.width, shotCv.height);
        }
        if (!good) hearts--;
        post = { good, verdict, caption: good ? pick(CAPTION.good) : CAPTION.bad, likes: good ? Math.round(900 * (round + 1) * (1 + Math.random())) : Math.round(Math.random() * 3),
            t: 0, comments: some(COMMENTS[verdict], 3).map((text, i) => ({ text, i })), names: some(NAMES, 3), floats: [] };
        phase = 'post'; phaseT = 0; shutter = .22; bannerT = 0;
        playLensSound('flash', .7);
    }
    function afterPost() {
        if (phase !== 'post' || phaseT < 1) return;
        if (!post.good) { if (hearts <= 0) { over(); return; } phase = 'play'; phaseT = 0; waited = 0; post = null; hop(); return; }
        if (round + 1 >= rounds.length) { phase = 'won'; phaseT = 0; say(LINES.won, 5); playSfx('minigame-win'); return; }
        round++; phase = 'play'; phaseT = 0; post = null; startRound();
    }
    function over() { phase = 'lost'; phaseT = 0; say(LINES.out, 5); }
    const say = (t, secs = 2.4) => { banner = t; bannerT = secs; };

    // ---- each frame ----
    function update(dt) {
        if (post) post.t += dt;
        phaseT += dt; bannerT -= dt; shutter -= dt; clock += dt;
        if (phase === 'loading') { if (loaded() || phaseT > 8) { phase = 'play'; phaseT = 0; } return; }
        if (phase === 'post') {
            if (post.good && phaseT > .5 && phaseT < 2.6 && Math.random() < dt * 9) post.floats.push({ x: 1470 + Math.random() * 60, y: 640, t: 0, s: 9 + Math.random() * 12, w: Math.random() * 6 });
            post.floats.forEach(f => { f.t += dt; });
            if (!post.told && phaseT > .45) { post.told = true; post.good ? playLensSound('flit') : playSfx('wrong-buzz'); }
            if (phaseT > 4.6) afterPost();
            return;
        }
        if (phase !== 'play') return;
        // the viewfinder follows the mouse with a little lag, or is steered with keys / the stick
        const f = FRAMES[R().shot];
        if (keysUsed) {
            for (const [a, neg, pos] of [['x', 'left', 'right'], ['y', 'up', 'down']]) {
                const push = (held[pos] ? 1 : 0) - (held[neg] ? 1 : 0), top = a === 'x' ? 900 : 560, grip = push ? 4600 : 9000;
                vel[a] += clamp(push * top - vel[a], -grip * dt, grip * dt); aim[a] += vel[a] * dt;
            }
            const o = off(); if (o.x < 3 && o.y < 3) { const t = target(), pull = 1 - Math.exp(-dt * 3); aim.x += (t.x - aim.x) * pull; aim.y += (t.y - aim.y) * pull; }
        }
        aim.x = clamp(aim.x, f.w / 2, W - f.w / 2); aim.y = clamp(aim.y, f.h / 2, H - f.h / 2);
        const ease = 1 - Math.exp(-dt * 11), s = R().sway;
        view.bx = (view.bx ?? view.x) + (aim.x - (view.bx ?? view.x)) * ease; view.by = (view.by ?? view.y) + (aim.y - (view.by ?? view.y)) * ease;
        view.x = clamp(view.bx + s * 1.5 * Math.sin(clock * 1.7) + s * .7 * Math.sin(clock * 3.9 + 1), f.w / 2, W - f.w / 2);
        view.y = clamp(view.by + s * Math.sin(clock * 2.3 + 2) + s * .5 * Math.sin(clock * 5.1), f.h / 2, H - f.h / 2);
        beat.t += dt; if (beat.t >= beat.len) nextBeat();
        const was = focus; focus = beat.kind !== 'hop' && framed() ? focus + dt : 0;
        if (was < FOCUS && focus >= FOCUS) playSfx('click', .35);
        waited += dt;
        if (R().wait && waited > patience()) { hearts--; waited = 0; playSfx('wrong-buzz'); if (hearts <= 0) over(); else say(LINES.bored); }
    }

    // ---- drawing ----
    function scene(g) {   // the room and her, exactly as the photo sees them
        if (ready(art.room)) g.drawImage(art.room, 0, 0, W, H); else { g.fillStyle = '#a34a68'; g.fillRect(0, 0, W, H); g.fillStyle = '#d99aa8'; g.beginPath(); g.ellipse(826, 830, 520, 90, 0, 0, 7); g.fill(); }
        const p = herPlace(), im = art[her.pose], w = PW * SIZE, h = PH * SIZE;
        const nervous = beat.kind === 'hold' && beat.len - beat.t < .32 && phase === 'play' ? Math.sin(clock * 60) * 2.2 : 0;
        const breathe = 1 + .004 * Math.sin(clock * 2.6);
        g.fillStyle = `rgba(60,10,34,${.34 - p.lift * .002})`; g.beginPath(); g.ellipse(p.x, p.y - 8, 118 - p.lift * .4, 17, 0, 0, 7); g.fill();
        g.save(); g.translate(p.x + nervous, p.y - p.lift); g.scale(1, breathe);
        if (ready(im)) g.drawImage(im, -w / 2, -h + 4, w, h);
        else { g.fillStyle = her.good ? '#2a1a2c' : '#6b3a4a'; g.fillRect(-70, -430, 140, 430); g.fillStyle = '#c98d68'; g.beginPath(); g.arc(0, -500, 78, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 26px Georgia, serif'; g.textAlign = 'center'; g.fillText(her.pose, 0, -220); }
        g.restore();
    }
    function heart(x, y, s, fill, line) {
        c.beginPath(); c.moveTo(x, y + s * .9);
        c.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .7, y - s * 1.3, x, y - s * .4);
        c.bezierCurveTo(x + s * .7, y - s * 1.3, x + s * 1.7, y - s * .2, x, y + s * .9);
        if (fill) { c.fillStyle = fill; c.fill(); }
        if (line) { c.strokeStyle = line; c.lineWidth = 4; c.stroke(); }
    }
    function text(t, x, y, font, colour, align = 'left', max) { c.font = font; c.fillStyle = colour; c.textAlign = align; c.fillText(t, x, y, max); }
    function box(x, y, w, h, r, fill, line) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = 3; c.stroke(); } }
    function viewfinder() {
        const f = FRAMES[R().shot], x = view.x - f.w / 2, y = view.y - f.h / 2, sharp = focus >= FOCUS, col = sharp ? '#ff5f9e' : '#fff', full = R().shot === 'full';
        c.fillStyle = 'rgba(20,6,20,.46)'; c.beginPath(); c.rect(0, 0, W, H); c.rect(x, y, f.w, f.h); c.fill('evenodd');
        c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1.5; c.beginPath();
        for (const u of [1 / 3, 2 / 3]) { c.moveTo(x + f.w * u, y); c.lineTo(x + f.w * u, y + f.h); c.moveTo(x, y + f.h * u); c.lineTo(x + f.w, y + f.h * u); } c.stroke();
        // the dashed outline: roughly her shape, so it is clear where she should be
        c.strokeStyle = sharp ? 'rgba(255,150,190,.95)' : 'rgba(255,255,255,.62)'; c.lineWidth = 3; c.setLineDash([12, 10]); c.beginPath();
        if (full) c.roundRect(view.x - 150, view.y - PH * SIZE / 2 - 6, 300, PH * SIZE + 12, 110); else { c.ellipse(view.x, view.y - 12, 92, 122, 0, 0, 7); c.moveTo(view.x - 128, y + f.h - 8); c.quadraticCurveTo(view.x - 120, y + f.h - 62, view.x - 62, y + f.h - 72); c.moveTo(view.x + 128, y + f.h - 8); c.quadraticCurveTo(view.x + 120, y + f.h - 62, view.x + 62, y + f.h - 72); }
        c.stroke(); c.setLineDash([]);
        c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round'; const L = full ? 52 : 36;
        for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + f.w, y, -1, 1], [x, y + f.h, 1, -1], [x + f.w, y + f.h, -1, -1]]) { c.beginPath(); c.moveTo(cx + dx * L, cy); c.lineTo(cx, cy); c.lineTo(cx, cy + dy * L); c.stroke(); }
        if (focus > 0 && !sharp) { c.beginPath(); c.arc(view.x, view.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * focus / FOCUS); c.lineWidth = 5; c.stroke(); }
    }
    function request() {   // what she wants, with a little picture of the pose if it is a particular one
        const r = R(), named = r.want === 'named', line = ASK[r.shot] + ' ' + (named ? 'Do ' + GOOD[wanted].name + '.' : ASK[r.want]);
        c.font = 'italic 700 30px Georgia, serif'; const tw = c.measureText(line).width, w = tw + (named ? 190 : 80), x = W / 2 - w / 2;
        box(x, 16, w, 92, 22, 'rgba(30,10,26,.88)', '#ef87aa');
        text(line, x + 40, 56, 'italic 700 30px Georgia, serif', '#ffe9f1');
        text(`Photo ${round + 1} of ${rounds.length}`, x + 40, 87, '700 17px Georgia, serif', '#ef9dbb');
        if (named && ready(art[wanted])) { c.save(); box(x + w - 104, 22, 80, 80, 14, '#f3c6d5'); c.clip(); c.drawImage(art[wanted], GOOD[wanted].x - 130, 0, 260, 260, x + w - 104, 22, 80, 80); c.restore(); }
        if (r.wait) { const u = clamp(1 - waited / patience(), 0, 1); box(W / 2 - 200, 116, 400, 9, 5, 'rgba(30,10,26,.7)'); if (u > .02) box(W / 2 - 200, 116, 400 * u, 9, 5, u < .3 ? '#ff4d6d' : '#ffb3cf'); }
    }
    function phone() {
        const u = clamp(post.t / .45, 0, 1), rise = (1 - u) ** 3 * 960, X = 1090, Y = 34 + rise, w = 452, h = 873, serif = 'Georgia, serif';
        c.fillStyle = `rgba(20,6,20,${.62 * u})`; c.fillRect(0, 0, W, H);
        const face = art[post.good ? 'delighted' : 'annoyed'];   // her verdict
        if (ready(face)) c.drawImage(face, -330 - (1 - u) ** 3 * 700, 10 + (post.good ? Math.abs(Math.sin(clock * 5)) * -8 + 8 : 0), 1672, 941);
        c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 40; box(X, Y, w, h, 52, '#17101a'); c.restore();
        box(X, Y, w, h, 52, null, '#ef87aa'); box(X + 14, Y + 14, w - 28, h - 28, 40, '#fff4f8');
        box(X + w / 2 - 50, Y + 24, 100, 20, 10, '#17101a');
        c.fillStyle = '#f3c6d5'; c.beginPath(); c.arc(X + 56, Y + 84, 23, 0, 7); c.fill();
        if (ready(art.shy)) { c.save(); c.beginPath(); c.arc(X + 56, Y + 84, 23, 0, 7); c.clip(); c.drawImage(art.shy, 110, 20, 180, 180, X + 33, Y + 61, 46, 46); c.restore(); }
        text('Princess Scarlett', X + 90, Y + 85, `700 21px ${serif}`, '#3a1530');
        c.drawImage(shotCv, X + 26, Y + 118, 400, 500);
        const grown = Math.round(post.likes * clamp((post.t - .5) / 1.6, 0, 1) ** 2);
        heart(X + 50, Y + 650, 15, post.good ? '#e0245e' : null, post.good ? null : '#3a1530');
        text(`${grown.toLocaleString('en-GB')} ${grown === 1 ? 'like' : 'likes'}`, X + 80, Y + 652, `700 23px ${serif}`, '#3a1530');
        text(post.caption, X + 32, Y + 688, `italic 19px ${serif}`, '#6b3a56', 'left', w - 64);
        post.comments.forEach((m, i) => {
            const a = clamp((post.t - .8 - i * .5) * 4, 0, 1); if (a <= 0) return;
            c.globalAlpha = a; text(post.names[i], X + 32, Y + 726 + i * 44 - 1, `700 16px ${serif}`, '#b0447a'); text(m.text, X + 32, Y + 745 + i * 44, `19px ${serif}`, '#2a1426', 'left', w - 64); c.globalAlpha = 1;
        });
        post.floats.forEach(f => { if (f.t < 1.6) { c.globalAlpha = 1 - f.t / 1.6; heart(f.x + Math.sin(f.t * 5 + f.w) * 16, f.y + rise - f.t * 300, f.s, '#ff4f8b'); c.globalAlpha = 1; } });
        if (post.t > 1) text(isUsingPad() ? 'A: carry on' : 'Click or Space: carry on', X + w / 2, 924, `700 18px ${serif}`, '#ffe9f1', 'center');
    }
    const EXIT = { x: 24, y: 24, w: 190, h: 48 };
    function draw() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2), cw = canvas.clientWidth || 1280, ch = canvas.clientHeight || 720;
        if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
        const k = Math.min(cw / W, ch / H);
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#2a1428'; c.fillRect(0, 0, cw, ch);
        c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (cw - W * k) / 2, dpr * (ch - H * k) / 2); c.imageSmoothingQuality = 'high'; c.textBaseline = 'middle';
        c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
        if (phase === 'loading') text('Loading...', W / 2, H / 2, 'italic 34px Georgia, serif', '#ffe9f1', 'center');
        else {
            scene(c);
            if (phase === 'play') { viewfinder(); request(); }
            else if (post) phone();
            if (shutter > 0) { const s = 1 - Math.abs(shutter / .11 - 1); c.fillStyle = '#120812'; c.fillRect(0, 0, W, H / 2 * s); c.fillRect(0, H - H / 2 * s, W, H / 2 * s); }   // the shutter: two dark blinds, not a flash
            const n = easy ? EASY_HEARTS : HEARTS;   // a row while playing, a column beside the phone
            for (let i = 0; i < n; i++) heart(phase === 'play' ? W - 60 - (n - 1 - i) * 66 : W - 60, phase === 'play' ? 54 : 54 + i * 62, 22, i < hearts ? '#e0245e' : 'rgba(30,10,24,.45)', '#fff0f5');
        }
        if (bannerT > 0 && banner) {
            c.font = 'italic 700 34px Georgia, serif'; const w = Math.min(W - 80, c.measureText(banner).width + 80);
            c.globalAlpha = Math.min(1, bannerT * 3); box(W / 2 - w / 2, 812, w, 72, 20, 'rgba(30,10,26,.9)', '#ef87aa'); text(banner, W / 2, 849, 'italic 700 34px Georgia, serif', '#ffe9f1', 'center', w - 40); c.globalAlpha = 1;
        }
        box(EXIT.x, EXIT.y, EXIT.w, EXIT.h, 12, 'rgba(30,10,26,.75)'); text(isUsingPad() ? 'LEAVE (B)' : 'LEAVE (ESC)', EXIT.x + EXIT.w / 2, EXIT.y + EXIT.h / 2 + 1, '700 20px Georgia, serif', '#ffe9f1', 'center');
        if (phase === 'play') { box(24, H - 52, 640, 36, 10, 'rgba(30,10,26,.75)'); text(isUsingPad() ? 'Left stick: frame her   ·   A: snap when the corners turn pink' : 'Mouse or arrow keys: frame her   ·   Click or Space: snap when it turns pink', 344, H - 33, '18px Georgia, serif', '#ffe9f1', 'center', 610); }
        c.restore();
    }

    // ---- input ----
    function point(e) {
        const r = canvas.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H);
        return { x: (e.clientX - r.left - (r.width - W * k) / 2) / k, y: (e.clientY - r.top - (r.height - H * k) / 2) / k };
    }
    const onExit = p => p.x > EXIT.x && p.x < EXIT.x + EXIT.w && p.y > EXIT.y && p.y < EXIT.y + EXIT.h;
    function press() { if (phase === 'play') { if (phaseT > .25) snap(); } else if (phase === 'post') afterPost(); }
    function onDown(e) {
        const p = point(e);
        if (onExit(p)) { finish(false); return; }
        if (e.pointerType === 'touch' && phase === 'play') { onMove(e); return; }   // touch: drag to frame her, lift to snap
        press();
    }
    function onUp(e) { if (e.pointerType === 'touch' && phase === 'play') press(); }
    function onMove(e) { const p = point(e); keysUsed = false; vel.x = vel.y = 0; aim.x = p.x; aim.y = p.y; canvas.style.cursor = onExit(p) ? 'pointer' : phase === 'play' ? 'none' : ''; }
    function dirOf(k) { const b = getBindings(); return k === 'arrowleft' || k === b.left ? 'left' : k === 'arrowright' || k === b.right ? 'right' : k === 'arrowup' || k === b.up ? 'up' : k === 'arrowdown' || k === b.down ? 'down' : null; }
    const paused = () => !!document.querySelector('.gg-settings.open, .gg-cheat.open');
    function onKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey || paused()) return;
        const k = String(e.key).toLowerCase(), b = getBindings(), d = dirOf(k);
        if (d) { if (!keysUsed) { keysUsed = true; aim.x = view.bx ?? view.x; aim.y = view.by ?? view.y; } held[d] = true; }
        else if (k === 'enter' || k === ' ' || k === b.jump) { if (!e.repeat) press(); }
        else if (k === 'escape' || k === b.dodge) finish(false);
        else return;
        e.preventDefault(); e.stopPropagation();
    }
    function onKeyUp(e) { const d = dirOf(String(e.key).toLowerCase()); if (d) held[d] = false; }
    const onBlur = () => { held = {}; };

    function tick(ts) {
        const t = ts / 1000, dt = last ? Math.min(.05, t - last) : 1 / 60; last = t;
        if (!paused()) update(dt);
        draw();
        if ((phase === 'lost' || phase === 'won') && phaseT > 2) { finish(true); return; }
        raf = requestAnimationFrame(tick);
    }
    function finish(finished) {
        if (!host) return;
        const { overlay, onDone } = host; host = null;
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp);
        window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKeyUp, true); window.removeEventListener('blur', onBlur);
        overlay.remove();
        const passed = finished && phase === 'won';
        if (passed) fails = 0; else if (finished) fails++;
        onDone?.({ finished, passed });
    }
    return {
        run(onDone) {
            load();
            const overlay = document.createElement('div');
            overlay.id = 'perfect-photo-overlay'; overlay.style.cssText = 'position:fixed;inset:0;z-index:10020;background:#2a1428;overflow:hidden;';
            overlay.appendChild(canvas); document.body.appendChild(overlay);
            host = { overlay, onDone };
            canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp);
            window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKeyUp, true); window.addEventListener('blur', onBlur);
            last = 0; reset(); raf = requestAnimationFrame(tick);
        },
        stop: () => { if (host) { host.onDone = null; finish(false); } }
    };
}
