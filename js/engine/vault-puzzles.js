/* Goodbye Goth V11.75 - the three Lost Souls Vault puzzles, plus the shared keypad, hint button and "you seem to be having trouble" banner.

   Every puzzle is a full-screen pop-up built from ordinary <button>s, so the mouse, the keyboard AND the controller (D-pad moves the highlight, A presses,
   B goes back) all work without anything special. Each puzzle is made like this:
       const p = crestPuzzle({ speak, onSolved, onClose });   p.el = the screen to show, p.onKey(e) = keyboard help (returns true if it used the key)
   Rules every puzzle follows (Scarlett, 21 Dec):
     * Hints are OPTIONAL: a small ? icon. Clicking it makes Tom say the hint (speak(text)). Nothing pops up by itself.
     * After 3 failed tries a banner offers an EASIER version.
     * No art is needed: everything is drawn by code (the crest picture is the only picture, and it is Scarlett's).                                          */

const CSS = `
.vp-wrap{position:fixed;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 40%,rgba(52,22,58,.96),rgba(10,4,14,.98));color:#f6e8d2;font-family:var(--gg-font,Georgia,serif)}
.vp-frame{position:relative;width:min(960px,96vw);max-height:96vh;overflow:auto;padding:22px 26px 26px;border-radius:16px;border:2px solid #b9893a;background:linear-gradient(rgba(34,16,38,.96),rgba(18,8,22,.96));box-shadow:0 14px 50px rgba(0,0,0,.7),inset 0 0 0 4px rgba(185,137,58,.16);text-align:center}
.vp-title{font:800 clamp(16px,2.2vw,24px)/1.2 Georgia,serif;letter-spacing:.16em;color:#e9c46a;margin:0 0 4px}
.vp-sub{font:italic 600 clamp(13px,1.5vw,17px)/1.4 Georgia,serif;color:#d9c3d2;margin:0 0 14px}
.vp-top{position:absolute;top:12px;left:14px;right:14px;display:flex;justify-content:space-between;pointer-events:none}
.vp-top>*{pointer-events:auto}
.vp-btn{appearance:none;cursor:pointer;padding:8px 16px;border-radius:9px;border:1px solid #b9893a;background:#3a1b3f;color:#fff2d8;font:800 13px Georgia,serif;letter-spacing:.12em}
.vp-btn:hover,.vp-btn:focus-visible,.vp-btn.gg-pad-focus{background:#5a2a5e;outline:2px solid #e9c46a}
.vp-hint{appearance:none;cursor:pointer;width:38px;height:38px;border-radius:50%;border:2px solid #e9c46a;background:#2a1230;color:#e9c46a;font:900 20px Georgia,serif;position:relative;box-shadow:0 0 12px rgba(233,196,106,.35)}
.vp-hint:hover,.vp-hint:focus-visible,.vp-hint.gg-pad-focus{background:#4b2650;outline:2px solid #fff2d8}
.vp-hint::after{content:'HINT';position:absolute;top:44px;right:0;padding:2px 8px;border-radius:6px;background:#1a0b1f;border:1px solid #b9893a;font:700 11px Georgia,serif;letter-spacing:.12em;opacity:0;pointer-events:none;transition:opacity .15s}
.vp-hint:hover::after,.vp-hint:focus-visible::after,.vp-hint.gg-pad-focus::after{opacity:1}
.vp-trouble{margin:12px auto 0;max-width:560px;padding:10px 14px;border-radius:10px;border:1px dashed #e9c46a;background:rgba(233,196,106,.08);font:italic 600 15px Georgia,serif}
.vp-trouble .vp-btn{margin-left:10px}
.vp-keys{display:grid;gap:7px;justify-content:center;margin:14px auto 0}
.vp-key{appearance:none;cursor:pointer;min-width:0;padding:0;height:46px;border-radius:9px;border:1px solid #b9893a;background:linear-gradient(#5b3a22,#33200f);color:#ffe9b8;font:800 19px Georgia,serif;box-shadow:inset 0 1px 0 rgba(255,236,190,.25),0 2px 4px rgba(0,0,0,.5)}
.vp-key:hover,.vp-key:focus-visible,.vp-key.gg-pad-focus{background:linear-gradient(#7a4f2c,#46290f);outline:2px solid #fff2d8}
.vp-key:active{transform:translateY(1px)}
.vp-key.vp-wide{font-size:12px;letter-spacing:.04em}
.vp-shake{animation:vpShake .4s}
@keyframes vpShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-9px)}40%{transform:translateX(9px)}60%{transform:translateX(-6px)}80%{transform:translateX(6px)}}
.vp-win{animation:vpWin .9s ease-out}
@keyframes vpWin{0%{filter:brightness(1)}40%{filter:brightness(1.8) drop-shadow(0 0 22px #e9c46a)}100%{filter:brightness(1)}}
/* the crest */
.cr-row{display:flex;gap:22px;justify-content:center;align-items:flex-start;flex-wrap:wrap}
.cr-board{position:relative;width:min(520px,72vw,62vh);aspect-ratio:1;border:3px solid #b9893a;border-radius:6px;background:#05020a;box-shadow:0 0 24px rgba(0,0,0,.6)}
.cr-tile{position:absolute;appearance:none;padding:0;margin:0;cursor:pointer;border:1px solid rgba(233,196,106,.85);box-sizing:border-box;background-color:#000;transition:left .13s,top .13s}
.cr-tile:hover,.cr-tile:focus-visible,.cr-tile.gg-pad-focus{outline:3px solid #fff2d8;z-index:2}
.cr-tile.cr-sel{outline:4px solid #e9c46a;z-index:3;box-shadow:0 0 18px #e9c46a;filter:brightness(1.25)}
.cr-goal{width:150px}
.cr-goal img{width:100%;border:2px solid #b9893a;border-radius:4px;display:block}
.cr-goal div{font:700 12px Georgia,serif;letter-spacing:.14em;color:#d9c3d2;margin-top:4px}
/* the cipher */
.ci-msg{font:800 clamp(18px,2.6vw,30px)/1.5 Georgia,serif;letter-spacing:.12em;color:#2b1a0a;background:linear-gradient(#ecd9a6,#d2b878);border:2px solid #8a6424;border-radius:8px;padding:14px 18px;margin:6px auto 0;max-width:720px;box-shadow:inset 0 0 22px rgba(120,80,20,.35)}
.ci-msg .ci-first{color:#8c1d46}
.ci-slots{display:flex;gap:8px;justify-content:center;margin-top:16px}
.ci-slot{width:46px;height:56px;border-radius:7px;border:2px solid #b9893a;background:#1a0b1f;font:900 28px Georgia,serif;line-height:52px;color:#ffe9b8}
.ci-decoded{margin-top:10px;font:italic 700 17px Georgia,serif;color:#ffe9b8}
.ci-decoded b{color:#ff9ac0;font-size:1.2em}
/* the conduits */
.cd-grid{display:grid;gap:3px;width:min(560px,76vw,57vh);aspect-ratio:1;margin:8px auto 0;padding:8px;border:3px solid #b9893a;border-radius:8px;background:#0d0612}
.cd-cell{appearance:none;padding:0;margin:0;cursor:pointer;border:1px solid rgba(185,137,58,.4);border-radius:6px;background:#1b0d22;position:relative;overflow:hidden}
.cd-cell svg,.cd-fixed svg{width:100%;height:100%;display:block}
.cd-cell:hover,.cd-cell:focus-visible,.cd-cell.gg-pad-focus{outline:3px solid #fff2d8;z-index:2}
.cd-fixed{border-radius:6px;background:#140a1a;border:1px solid rgba(185,137,58,.4);position:relative}
.cd-rot{transition:transform .18s;transform-origin:50% 50%}
`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
export function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

// The shared screen: title, the ? hint button, a back button, and a slot for the "having trouble" banner.
function makeFrame({ title, sub, speak, getHint, onClose, closeLabel = '◂ BACK' }) {
    ensureCss();
    const wrap = el('div', 'vp-wrap');
    const frame = el('div', 'vp-frame');
    frame.innerHTML = `<div class="vp-top"><button type="button" class="vp-btn vault-back">${closeLabel}</button><button type="button" class="vp-hint" aria-label="Hint" title="Hint">?</button></div>
      <h2 class="vp-title">${title}</h2><p class="vp-sub">${sub || ''}</p><div class="vp-body"></div><div class="vp-trouble-slot"></div>`;
    wrap.appendChild(frame);
    frame.querySelector('.vault-back').addEventListener('click', () => onClose?.());
    frame.querySelector('.vp-hint').addEventListener('click', () => { const t = getHint(); if (t) speak(t); });
    const body = frame.querySelector('.vp-body'), slot = frame.querySelector('.vp-trouble-slot');
    return {
        wrap, frame, body,
        trouble(text, label, fn) {   // show (once) the "you seem to be having trouble" banner with one button
            if (slot.firstChild) return;
            const b = el('div', 'vp-trouble', `<span>${text}</span>`);
            const btn = el('button', 'vp-btn', label); btn.type = 'button';
            btn.addEventListener('click', () => { slot.innerHTML = ''; fn(); });
            b.appendChild(btn); slot.appendChild(b);
        },
        clearTrouble() { slot.innerHTML = ''; }
    };
}
export function makeKeypad(rows, onPress, cols) {
    const g = el('div', 'vp-keys');
    g.style.gridTemplateColumns = `repeat(${cols}, 56px)`;
    rows.flat().forEach(k => {
        const b = el('button', 'vp-key' + (k.wide ? ' vp-wide' : ''), k.label); b.type = 'button'; b.dataset.v = k.v;
        if (k.span) b.style.gridColumn = `span ${k.span}`;
        b.addEventListener('click', () => onPress(k.v));
        g.appendChild(b);
    });
    return g;
}
// What a typed key means for a keypad screen: a letter/digit, Backspace = delete, Enter = enter. (Controller buttons press the real buttons instead.)
export function keyToValue(e) {
    if (e.key === 'Backspace' || e.key === 'Delete') return 'DEL';
    if (e.key === 'Enter') return 'ENTER';
    if (e.key.length === 1 && /[a-z0-9]/i.test(e.key)) return e.key.toUpperCase();
    return null;
}

/* ========================================================================== THE LOST CLUB CREST (swap the pieces)
   V11.84 (Scarlett, 22 Dec): the old version was a "sliding tile" puzzle, which always has one piece taken out to make a gap. With a mostly-black crest that gap was
   invisible, so it looked as if a piece was missing and the puzzle could not be finished. Now EVERY piece is on the board (nine of them, none missing): click one piece,
   then click another, and they swap places. The finished crest is no longer shown beside the board; there is NO free peek (Scarlett 23 Dec): the first hint is words only, and only the SECOND hint also shows the
   finished crest for a few seconds, so the player has to remember it or be properly stuck. The "having trouble" easy round (after 3 fails) keeps the picture on screen and uses 9 bigger pieces.
   V12.34 (Scarlett, 2 Jan: too easy): 25 smaller pieces instead of 9. 5 x 5 is the limit: at 6 x 6 the black corner pieces look identical and nobody could tell them apart. */
export function crestPuzzle({ img, speak, onSolved, onClose }) {
    let cols = 5, rows = 5, tiles = [], sel = -1, fails = 0, swaps = 0, solved = false, easy = false, dead = false, peekTimer = 0, revealWatch = 0;
    const hints = ['Start with the banner along the bottom. Once the lettering reads, the rest tends to behave.',
        'Very well, here is the finished crest. It will not stay long. The four corners are rather alike, being mostly black: look for the hourglass, the moon and the two roses.'];
    let hi = 0;
    const F = makeFrame({ title: 'THE LOST CLUB CREST', sub: 'The crest has been shuffled. Click a piece, then another, to swap them. Put the whole emblem back together.', speak, onClose, getHint: () => { const n = hi++; if (n >= 1) revealGoalAfterTom(); return hints[Math.min(n, hints.length - 1)]; } });
    const row = el('div', 'cr-row'); F.body.appendChild(row);
    const board = el('div', 'cr-board'); row.appendChild(board);
    const side = el('div', 'cr-goal');
    const peekImg = el('img'); peekImg.src = img; peekImg.alt = 'The finished crest'; peekImg.draggable = false; side.appendChild(peekImg);
    const peekLabel = el('div', '', ''); side.appendChild(peekLabel);
    const resetBtn = el('button', 'vp-btn', 'SHUFFLE AGAIN'); resetBtn.type = 'button'; resetBtn.style.marginTop = '10px'; resetBtn.style.display = 'block'; side.appendChild(resetBtn);
    row.appendChild(side);
    function setGoalVisible(on) { peekImg.style.display = on ? 'block' : 'none'; }
    function updatePeekUi() { peekLabel.textContent = (easy || peekImg.style.display === 'block') ? 'THE GOAL' : ''; if (easy) setGoalVisible(true); }
    // The 2nd hint: once Tom's box has been dismissed, the finished crest shows for 8 seconds (the first hint is words only).
    function revealGoalAfterTom() {
        clearInterval(revealWatch);
        revealWatch = setInterval(() => {
            if (dead) { clearInterval(revealWatch); return; }
            if (document.querySelector('.tt-wrap')) return;
            clearInterval(revealWatch); setGoalVisible(true); updatePeekUi();
            clearTimeout(peekTimer); peekTimer = setTimeout(() => { if (!dead && !easy) { setGoalVisible(false); updatePeekUi(); } }, 8000);
        }, 250);
    }
    function shuffle() {
        const n = cols * rows;
        do { tiles = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; } }
        while (tiles.filter((v, k) => v === k).length > 1);   // never start (nearly) solved
        sel = -1; swaps = 0;
    }
    const isSolved = () => tiles.every((v, k) => v === k);
    function render() {
        board.innerHTML = '';
        tiles.forEach((t, pos) => {
            const b = el('button', 'cr-tile' + (pos === sel ? ' cr-sel' : '')); b.type = 'button'; b.setAttribute('aria-label', 'Crest piece');
            b.style.left = (pos % cols) * 100 / cols + '%'; b.style.top = Math.floor(pos / cols) * 100 / rows + '%';
            b.style.width = 100 / cols + '%'; b.style.height = 100 / rows + '%';
            const tc = t % cols, tr = Math.floor(t / cols);
            b.style.backgroundImage = `url(${img})`; b.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
            b.style.backgroundPosition = `${cols > 1 ? tc * 100 / (cols - 1) : 0}% ${rows > 1 ? tr * 100 / (rows - 1) : 0}%`;
            b.addEventListener('click', () => pick(pos));
            board.appendChild(b);
        });
        updatePeekUi();
    }
    function pick(pos) {
        if (solved || dead) return;
        if (sel < 0) { sel = pos; render(); board.children[pos]?.focus?.({ preventScroll: true }); return; }
        if (sel === pos) { sel = -1; render(); board.children[pos]?.focus?.({ preventScroll: true }); return; }
        [tiles[sel], tiles[pos]] = [tiles[pos], tiles[sel]]; sel = -1; swaps++;
        if (swaps % 60 === 0) { fails++; checkTrouble(); }
        render(); board.children[pos]?.focus?.({ preventScroll: true });
        if (isSolved()) {
            solved = true; board.classList.add('vp-win'); F.clearTrouble();
            setTimeout(() => { if (!dead) onSolved(); }, 1100);
        }
    }
    function checkTrouble() {
        if (fails >= 3 && !easy && !solved) F.trouble('You seem to be having trouble. Want an easier version, with fewer, bigger pieces and the finished crest left on show?', 'EASIER VERSION', () => { easy = true; cols = 3; rows = 3; fails = 0; shuffle(); render(); });
    }
    resetBtn.addEventListener('click', () => { if (solved) return; fails++; shuffle(); render(); checkTrouble(); });
    shuffle(); setGoalVisible(false); render();
    return {
        el: F.wrap,
        destroy() { dead = true; clearTimeout(peekTimer); clearInterval(revealWatch); },
        onKey(e) {   // arrow keys move between pieces, Enter or Space picks / swaps the one you are on (a controller uses the menu highlight and A)
            const btns = [...board.querySelectorAll('.cr-tile')];
            const cur = btns.indexOf(document.activeElement);
            if (e.key === 'Enter' || e.key === ' ') { if (cur >= 0) { btns[cur].click(); return true; } return false; }
            const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
            if (!d) return false;
            const pos = cur >= 0 ? cur : 0, c = pos % cols + d[0], r = Math.floor(pos / cols) + d[1];
            if (cur < 0) { btns[0]?.focus(); return true; }
            if (c >= 0 && c < cols && r >= 0 && r < rows) btns[r * cols + c]?.focus();
            return true;
        }
    };
}

/* ========================================================================== THE FORBIDDEN CIPHER */
export const CIPHER_PLAIN = 'All roads to evil mean instant sorrow';
export const CIPHER_ANSWER = 'ARTEMIS';
const shiftLetter = (ch, k) => /[a-z]/i.test(ch) ? String.fromCharCode((ch.toUpperCase().charCodeAt(0) - 65 + k + 26) % 26 + 65) : ch;
export function cipherPuzzle({ speak, onSolved, onClose }) {
    let typed = '', fails = 0, easy = false, solved = false, dead = false, hi = 0;
    const hints = ["Perhaps the letters aren't quite where they're supposed to be.", 'Try moving every letter two places backwards.', 'Now look at the beginning of each word.'];
    const F = makeFrame({ title: 'THE FORBIDDEN CIPHER', sub: 'A message has been scratched into the lock. The answer is a name.', speak, onClose, getHint: () => hints[Math.min(hi++, hints.length - 1)] });
    const enc = CIPHER_PLAIN.split(' ').map(w => [...w].map(c => shiftLetter(c, 2)).join(''));
    F.body.appendChild(el('div', 'ci-msg', enc.join(' ')));
    const decoded = el('div', 'ci-decoded'); F.body.appendChild(decoded);
    const slots = el('div', 'ci-slots'); F.body.appendChild(slots);
    const rowsL = ['ABCDEFG', 'HIJKLMN', 'OPQRSTU', 'VWXYZ'].map(r => [...r].map(c => ({ label: c, v: c })));
    rowsL[3].push({ label: '⌫', v: 'DEL' }, { label: 'ENTER', v: 'ENTER', wide: true });
    const pad = makeKeypad(rowsL, press, 7); F.body.appendChild(pad);
    function draw() { slots.innerHTML = ''; for (let i = 0; i < CIPHER_ANSWER.length; i++) slots.appendChild(el('div', 'ci-slot', typed[i] || '')); }
    function press(v) {
        if (solved || dead) return;
        if (v === 'DEL') typed = typed.slice(0, -1);
        else if (v === 'ENTER') return submit();
        else if (/^[A-Z]$/.test(v) && typed.length < CIPHER_ANSWER.length) typed += v;
        draw();
    }
    function submit() {
        if (typed.length < 1) return;
        if (typed === CIPHER_ANSWER) { solved = true; slots.classList.add('vp-win'); F.clearTrouble(); setTimeout(() => { if (!dead) onSolved(); }, 1100); return; }
        fails++; slots.classList.remove('vp-shake'); void slots.offsetWidth; slots.classList.add('vp-shake'); typed = ''; draw();
        if (fails >= 3 && !easy) F.trouble('You seem to be having trouble. Want the easier version? It shows what the words say, with the first letters picked out.', 'EASIER VERSION', () => {
            easy = true;
            decoded.innerHTML = CIPHER_PLAIN.split(' ').map(w => `<b>${w[0].toUpperCase()}</b>${w.slice(1)}`).join(' ');
        });
    }
    draw();
    return {
        el: F.wrap, destroy() { dead = true; },
        onKey(e) { const v = keyToValue(e); if (!v || /^[0-9]$/.test(v)) return false; press(v); return true; }
    };
}

/* ========================================================================== THE SOUL CONDUITS (rotate the pipes) */
const N = 1, E = 2, S = 4, W = 8;
const DIRS = [[N, 0, -1, S], [E, 1, 0, W], [S, 0, 1, N], [W, -1, 0, E]];   // bit, dx, dy, the opposite bit
const rotMask = (m, k) => { let r = m; for (let i = 0; i < ((k % 4) + 4) % 4; i++) r = ((r << 1) | (r >> 3)) & 15; return r; };   // 1 quarter-turn clockwise: N->E->S->W->N
// V12.34 (Scarlett, 2 Jan: too easy, and it finished with only two joined up): a new 7 x 7 board every time, with FIVE chambers round the edge and the power source in the
// middle. It is finished only when every chamber is joined to the source, and none of them is joined when it opens. (Before, the third chamber often started already joined.)
// c, r = where each chamber stands, m = the one side it opens to.
const BOARDS = {
    normal: { n: 7, turned: 0, chambers: [{ c: 0, r: 1, m: E, tint: '#ff7ab8' }, { c: 5, r: 0, m: S, tint: '#6fa8ff' }, { c: 6, r: 4, m: W, tint: '#b46bff' }, { c: 4, r: 6, m: N, tint: '#7fe0b0' }, { c: 0, r: 5, m: E, tint: '#ffb35c' }] },
    easy: { n: 5, turned: .7, chambers: [{ c: 0, r: 1, m: E, tint: '#ff7ab8' }, { c: 4, r: 2, m: W, tint: '#b46bff' }, { c: 0, r: 3, m: E, tint: '#6fa8ff' }] }   // turned = the share of pipes that are already the right way round
};
export function conduitPuzzle({ speak, onSolved, onClose }) {
    let cells = [], fails = 0, rotations = 0, easy = false, solved = false, dead = false, hi = 0;
    let B = BOARDS.normal;
    const hints = ['Every chamber needs a route to the glowing centre. Start in the middle and work outwards.',
        'Straight pieces run in a line and corners turn. Click a piece to turn it, and watch where the glow stops.'];
    const F = makeFrame({ title: 'THE SOUL CONDUITS', sub: 'The club drinks from the chambers. Turn the pipes until every chamber is joined to the power source in the middle.', speak, onClose, getHint: () => hints[Math.min(hi++, hints.length - 1)] });
    const grid = el('div', 'cd-grid'); F.body.appendChild(grid);
    const fedLabel = el('div', 'ci-decoded', ''); fedLabel.style.marginTop = '8px'; F.body.appendChild(fedLabel);
    const resetBtn = el('button', 'vp-btn', 'SCRAMBLE AGAIN'); resetBtn.type = 'button'; resetBtn.style.marginTop = '12px'; F.body.appendChild(resetBtn);
    const at = (c, r) => (c >= 0 && c < B.n && r >= 0 && r < B.n) ? cells[r * B.n + c] : null;
    function build() {
        do {
            const mid = (B.n - 1) / 2;
            cells = [];
            for (let r = 0; r < B.n; r++) for (let c = 0; c < B.n; c++) cells.push({ c, r, base: 0, rot: 0, deg: 0, fixed: false });
            at(mid, mid).fixed = 'release';
            B.chambers.forEach(ch => Object.assign(at(ch.c, ch.r), { fixed: 'chamber', tint: ch.tint }));
            // Grow one winding network of pipes out of the middle until it fills the board, so there is always an answer.
            const join = (a, b, bit, opp) => { a.base |= bit; b.base |= opp; };
            const grown = [at(mid, mid)], inNet = new Set(grown);
            while (grown.length) {
                const i = Math.random() < .7 ? grown.length - 1 : Math.floor(Math.random() * grown.length), a = grown[i];   // mostly the newest piece, which makes long routes
                const ways = DIRS.map(([bit, dx, dy, opp]) => [at(a.c + dx, a.r + dy), bit, opp]).filter(([b]) => b && b.fixed !== 'chamber' && !inNet.has(b));
                if (!ways.length || (a.fixed && grown.length > 1 && bits(a.base) >= 3)) { grown.splice(i, 1); continue; }
                const [b, bit, opp] = ways[Math.floor(Math.random() * ways.length)];
                join(a, b, bit, opp); inNet.add(b); grown.push(b);
            }
            B.chambers.forEach(ch => { const [bit, dx, dy, opp] = DIRS.find(d => d[0] === ch.m); join(at(ch.c, ch.r), at(ch.c + dx, ch.r + dy), bit, opp); });
            cells.forEach(x => { if (!x.fixed && Math.random() >= B.turned) x.rot = Math.floor(Math.random() * 4); x.deg = x.rot * 90; });
        } while (fedCount(lit()) > 0);   // never start with a chamber already joined
        grid.style.gridTemplateColumns = `repeat(${B.n}, 1fr)`;
        solved = false; rotations = 0;
    }
    const bits = m => [N, E, S, W].filter(b => m & b).length;
    const fedCount = on => B.chambers.filter(ch => on.has(at(ch.c, ch.r))).length;
    const maskOf = x => rotMask(x.base, x.rot);
    function lit() {
        const mid = (B.n - 1) / 2, seen = new Set(), q = [at(mid, mid)]; seen.add(q[0]);
        while (q.length) {
            const a = q.shift();
            for (const [bit, dx, dy, opp] of DIRS) {
                if (!(maskOf(a) & bit)) continue;
                const b = at(a.c + dx, a.r + dy);
                if (b && !seen.has(b) && (maskOf(b) & opp)) { seen.add(b); q.push(b); }
            }
        }
        return seen;
    }
    function pipeSvg(x, on) {
        const col = on ? '#ffd9f2' : '#9a6a2c', glow = on ? 'filter:drop-shadow(0 0 5px #ff8fd0)' : '';
        const seg = { 1: '50,50 50,0', 2: '50,50 100,50', 4: '50,50 50,100', 8: '50,50 0,50' };
        let lines = ''; for (const bit of [1, 2, 4, 8]) if (x.base & bit) lines += `<polyline points="${seg[bit]}" />`;
        return `<g class="cd-rot" style="transform:rotate(${x.deg}deg);${glow}"><g stroke="${col}" stroke-width="15" stroke-linecap="round" fill="none">${lines}</g><circle cx="50" cy="50" r="9" fill="${col}"/></g>`;
    }
    function fixedSvg(x, on) {
        if (x.fixed === 'release') {   // the power source: always glowing, with an arm for each pipe that leaves it
            const c = on ? '#fff2a8' : '#c9993e', arm = { 1: '50,50 50,0', 2: '50,50 100,50', 4: '50,50 50,100', 8: '50,50 0,50' };
            return `<svg viewBox="0 0 100 100"><g stroke="#ffd9f2" stroke-width="15" stroke-linecap="round">${[1, 2, 4, 8].filter(b => x.base & b).map(b => `<polyline points="${arm[b]}"/>`).join('')}</g>
              <circle cx="50" cy="50" r="30" fill="#2b1236" stroke="${c}" stroke-width="5" style="${on ? 'filter:drop-shadow(0 0 8px #ffe27a)' : ''}"/><path d="M50 28 L56 44 L72 50 L56 56 L50 72 L44 56 L28 50 L44 44Z" fill="${c}"/></svg>`;
        }
        const t = x.tint, seg = { 1: '50,50 50,0', 2: '50,50 100,50', 4: '50,50 50,100', 8: '50,50 0,50' }[x.base];
        return `<svg viewBox="0 0 100 100"><polyline points="${seg}" stroke="${on ? '#ffd9f2' : '#9a6a2c'}" stroke-width="15" stroke-linecap="round" fill="none"/>
          <circle cx="50" cy="50" r="30" fill="${on ? t : '#3a2744'}" opacity="${on ? .95 : .85}" stroke="#c9993e" stroke-width="4" style="${on ? `filter:drop-shadow(0 0 9px ${t})` : ''}"/>
          <circle cx="50" cy="42" r="7" fill="#f6e8f0" opacity=".85"/><path d="M38 66 Q50 44 62 66Z" fill="#f6e8f0" opacity=".85"/></svg>`;
    }
    function render() {
        const on = lit();
        grid.innerHTML = '';
        cells.forEach(x => {
            if (x.fixed) { const d = el('div', 'cd-fixed', fixedSvg(x, on.has(x))); grid.appendChild(d); return; }
            const b = el('button', 'cd-cell', `<svg viewBox="0 0 100 100">${pipeSvg(x, on.has(x))}</svg>`); b.type = 'button'; b.setAttribute('aria-label', 'Pipe: turn it');
            b.addEventListener('click', () => turn(x, b));
            grid.appendChild(b);
        });
        const fed = fedCount(on);
        fedLabel.textContent = `Chambers joined: ${fed} of ${B.chambers.length}`;
        if (!solved && fed === B.chambers.length) {   // every single chamber, never fewer
            solved = true; grid.classList.add('vp-win'); F.clearTrouble();
            setTimeout(() => { if (!dead) onSolved(); }, 1200);
        }
    }
    function turn(x, btn) {
        if (solved || dead) return;
        x.rot = (x.rot + 1) % 4; x.deg += 90; rotations++;
        if (rotations % 120 === 0) { fails++; checkTrouble(); }
        const idx = cells.indexOf(x); render();
        grid.children[idx]?.focus?.({ preventScroll: true });   // keep the highlight where the player was
    }
    function checkTrouble() {
        if (fails >= 3 && !easy && !solved) F.trouble('You seem to be having trouble. Want an easier version, with most of the pipes already turned?', 'EASIER VERSION', () => { easy = true; B = BOARDS.easy; fails = 0; build(); render(); });
    }
    resetBtn.addEventListener('click', () => { if (solved) return; fails++; build(); render(); checkTrouble(); });
    build(); render();
    return {
        el: F.wrap, destroy() { dead = true; },
        onKey(e) {   // arrows move between pieces, Enter/Space turn the one you are on (the keyboard fallback; a controller uses the menu highlight)
            const btns = [...grid.querySelectorAll('.cd-cell')];
            const cur = btns.indexOf(document.activeElement);
            if (e.key === 'Enter' || e.key === ' ') { if (cur >= 0) { btns[cur].click(); return true; } return false; }
            const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
            if (!d) return false;
            const idxs = [...grid.children]; const here = idxs.indexOf(document.activeElement);
            const n = B.n; let pos = here >= 0 ? here : n + 1; let c = pos % n + d[0], r = Math.floor(pos / n) + d[1];
            while (c >= 0 && c < n && r >= 0 && r < n) { const ch = idxs[r * n + c]; if (ch.classList.contains('cd-cell')) { ch.focus(); return true; } c += d[0]; r += d[1]; }
            return true;
        }
    };
}
export { makeFrame };
