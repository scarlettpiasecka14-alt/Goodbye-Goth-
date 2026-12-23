/* Goodbye Goth V11.75 - THE LOST SOULS VAULT side quest (Level 3), and the Soul Turner's level menu.

   The whole quest, in the order a player meets it (Scarlett's design, 21 Dec):
     1. Three CLUES lie on the club's maps (a watch, a room key, a letter-D keychain). Inspect one: it is collected, vanishes from the map, Tom comments and it goes
        in Tom's Journal (never the backpack). Together they spell the code 752AD.
     2. The VAULT DOOR (the round door in the antechamber room) is guarded by the Soul Vault Zombie Goth. Once she is beaten: 0, 1 or 2 clues = Tom says how many are
        missing; all 3 = the CRYPTEX CODE SCREEN opens (an on-screen keypad: mouse, keyboard and controller).
     3. A correct code opens the PRISON (a full-screen picture with four cages). Cage 1 (moon) = the first soul talks (same dialogue box as Tom's introduction).
        Then the other three locks open the puzzles, in any order: rose = the crest (sliding tiles), hourglass = the cipher, star = the conduits.
     4. All three solved = the RELEASE (a cutscene clip if assets/level3/release-cutscene.mp4 exists, otherwise a slow fade from the full cages to the empty ones),
        then Tom's item card hands over THE SOUL TURNER, which takes Olly back to levels he has visited.
   Everything is saved in vaultState (level1.js saves it): { visited, done, clues:{}, unlocked, talked, solved:{}, released }.
   This file only draws and decides; level1.js hands it the few things it needs (the `host` below). */
import { crestPuzzle, cipherPuzzle, conduitPuzzle, makeKeypad, keyToValue, makeFrame, el } from './vault-puzzles.js?v=11860';

const CSS = `
.vv-wrap{position:fixed;inset:0;z-index:44;background:#05020a;display:flex;align-items:center;justify-content:center}
.vv-stage{position:relative;width:min(100vw,calc(100vh*16/9));aspect-ratio:16/9;overflow:hidden}
.vv-stage img,.vv-stage video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.vv-fade{transition:opacity 5s ease-in-out}
.vv-top{position:absolute;top:12px;left:14px;z-index:5}
.vv-cap{position:absolute;left:0;right:0;bottom:12px;text-align:center;z-index:5;font:italic 700 clamp(13px,1.6vw,18px) Georgia,serif;color:#fff2d8;text-shadow:0 2px 6px #000,0 0 14px #000}
.vv-lock{position:absolute;z-index:4;width:7.4%;aspect-ratio:.8;transform:translate(-50%,-50%);appearance:none;cursor:pointer;border-radius:12px;border:2px solid transparent;background:rgba(255,240,190,.0);padding:0}
.vv-lock:hover,.vv-lock:focus-visible,.vv-lock.gg-pad-focus{border-color:#fff2d8;background:rgba(255,240,190,.16);outline:none}
.vv-lock .vv-label{position:absolute;left:50%;top:104%;transform:translateX(-50%);white-space:nowrap;padding:3px 10px;border-radius:7px;background:rgba(18,8,22,.92);border:1px solid #b9893a;color:#fff2d8;font:800 12px Georgia,serif;letter-spacing:.1em;opacity:0;transition:opacity .15s;pointer-events:none}
.vv-lock:hover .vv-label,.vv-lock:focus-visible .vv-label,.vv-lock.gg-pad-focus .vv-label,.vv-lock.vv-flash .vv-label{opacity:1}
.vv-lock.vv-flash{animation:vvFlash 1.1s ease-in-out infinite}
@keyframes vvFlash{0%,100%{box-shadow:0 0 6px 1px rgba(255,226,140,.35);background:rgba(255,226,140,.06)}50%{box-shadow:0 0 26px 8px rgba(255,226,140,.95);background:rgba(255,226,140,.3)}}
.vv-lock.vv-done{border-color:#e9c46a;background:rgba(255,226,140,.22);box-shadow:0 0 18px 4px rgba(255,226,140,.55);cursor:default}
.vv-lock.vv-done::after{content:'\\2713';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 30px Georgia,serif;color:#ffe9b8;text-shadow:0 0 10px #e9c46a}
.vv-lock.vv-glowout{animation:vvOut 1.4s ease-out forwards}
@keyframes vvOut{0%{box-shadow:0 0 6px 2px rgba(255,226,140,.5)}60%{box-shadow:0 0 44px 22px rgba(255,226,140,.95);background:rgba(255,240,200,.5)}100%{box-shadow:0 0 6px 2px rgba(255,226,140,0)}}
.vc-cryptex{position:relative;width:min(760px,88vw);aspect-ratio:2172/724;margin:6px auto 0;background:center/100% 100% no-repeat}
.vc-win{position:absolute;top:35%;height:30%;width:8.3%;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;font:900 clamp(22px,4.2vw,46px) Georgia,serif;color:#3a2210}
.vp-hint.vp-pulse{animation:vcPulse 1.2s ease-in-out infinite}
@keyframes vcPulse{0%,100%{box-shadow:0 0 6px rgba(233,196,106,.4)}50%{box-shadow:0 0 22px 6px rgba(233,196,106,.95)}}
.vr-list{display:flex;flex-direction:column;gap:10px;align-items:center;margin:10px 0 4px}
.vr-list .vp-btn{min-width:min(420px,80vw);padding:14px 18px;font-size:15px}
`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }

const PORTRAITS = { Tom: 'assets/characters/tom/tom-front.webp', Olly: 'assets/characters/olly-portrait.webp', Soul: 'assets/level3/soul-portrait.webp' };
const CRYPTEX = 'assets/level3/vault-code-cryptex.webp', PRISON = 'assets/level3/vault-prison.webp', PRISON_EMPTY = 'assets/level3/vault-prison-empty.webp';
const CREST = 'assets/level3/club-crest-trim.webp', RELEASE_VIDEO = 'assets/level3/release-cutscene.mp4';
const WIN_X = [.287, .392, .502, .608, .718];   // where the five windows of the cryptex picture sit (fraction of its width)
const LOCKS = [   // the four padlocks on Scarlett's prison picture (fractions of the picture), left to right
    { id: 'intro', x: .255, y: .567, label: '\u263E SPEAK TO THE SOUL' },
    { id: 'crest', x: .452, y: .580, label: '\u2740 THE LOST CLUB CREST' },
    { id: 'cipher', x: .671, y: .580, label: '\u231B THE FORBIDDEN CIPHER' },
    { id: 'conduit', x: .886, y: .583, label: '\u2726 THE SOUL CONDUITS' }
];
const PUZZLES = ['crest', 'cipher', 'conduit'];
const LEVEL_NAMES = { 1: 'THE HAUNTED CEMETERY', 2: 'THE ENCHANTED FOREST', 3: 'THE LOST SOULS CLUB' };

export function createVault({ cfg, host }) {
    ensureCss();
    const V = () => { const v = host.vs(); v.clues = v.clues || {}; v.solved = v.solved || {}; return v; };
    const clueCount = () => Object.values(V().clues).filter(Boolean).length;

    // ---------------------------------------------------------------- overlays (one stack: the prison, with a puzzle or the code screen on top)
    let stack = [];   // [{ el, onKey, back }]
    const top = () => stack[stack.length - 1];
    function onKey(e) {
        if (!stack.length) return;
        if (document.querySelector('.tt-wrap')) return;   // Tom is talking: he gets the keys
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); top().back?.(); return; }
        const used = top().onKey?.(e);
        e.stopImmediatePropagation();   // nothing typed in a pop-up may reach the map (letters would walk Olly about)
        if (used) e.preventDefault();
    }
    function push(layer) { if (!stack.length) window.addEventListener('keydown', onKey, true); stack.push(layer); document.body.appendChild(layer.el); host.setBusy(true); }
    function pop(layer) {
        const i = stack.indexOf(layer); if (i < 0) return;
        stack.splice(i, 1); layer.destroy?.(); layer.el.remove();
        if (!stack.length) { window.removeEventListener('keydown', onKey, true); host.setBusy(false); }
    }
    const isOpen = () => stack.length > 0;
    const speak = text => host.talk([{ speaker: 'Tom', text }], null, { doneLabel: 'BACK TO IT' });

    // ---------------------------------------------------------------- 1. the clues
    const imgs = {};
    function clueImg(c) { if (!imgs[c.id]) { const i = new Image(); i.src = c.img + '?v=11750'; imgs[c.id] = i; } return imgs[c.id]; }
    function clueDoors(room) {
        return (cfg?.vaultClues || []).filter(c => c.room === room && !V().clues[c.id]).map(c => ({ id: 'clue:' + c.id, kind: 'clue', x: c.x, y: c.y, clue: c, hint: c.name }));
    }
    function drawClue(ctx, d, t) {
        const im = clueImg(d.clue);
        const bob = Math.sin(t * 3 + d.x) * 3;
        ctx.save();
        // V11.78: the purple glow and sparks are drawn by level1.js (curiosity-glow.js), so the old gold glint is gone
        if (im.complete && im.naturalWidth) {
            const h = d.clue.h || 84, w = h * im.naturalWidth / im.naturalHeight;
            
            ctx.drawImage(im, d.x - w / 2, d.y - h / 2 + bob, w, h);
        }
        ctx.restore();
    }
    function collectClue(c) {
        if (V().clues[c.id]) return;
        V().clues[c.id] = true;
        host.sfx('pickup');
        const n = clueCount();
        const lines = [...c.tom];
        // V11.78: Tom's speech starts FIRST, and only then are the journal entries recorded. The "new entry" note is held back until he has finished talking
        // (see holdJournalNotes in level1.js), so the two never sit on top of each other.
        host.talk(lines, () => host.say(`Clues found: ${n}/3.`));
        host.discover(c.journalKey);
        // V11.84 (Scarlett 22 Dec): collecting the last clue no longer makes Tom explain what the clues are for, and no "brief history" entry (which spells out the code)
        // appears by itself. It is only written into the journal if the player gets stuck at the vault door (see the code screen's second hint).
        host.say(`\uD83D\uDD0D ${c.name.charAt(0) + c.name.slice(1).toLowerCase()} collected. Clues found: ${n}/3. Tom has it in his journal.`);
        host.save();
    }

    // ---------------------------------------------------------------- 2. the round door
    function doorClick() {
        if (!host.zombieDead()) { host.talk(cfg.vaultDoorTalk.zombie); return; }
        if (V().unlocked) { enterPrison(); return; }
        const n = clueCount();
        doorNotice(n);   // V11.84: the door itself says it needs a code (a pop-up), Tom no longer explains it
    }
    // The pop-up shown when the vault door is clicked (Scarlett 22 Dec: the player learns the door wants a code from the door, not from Tom).
    function doorNotice(n) {
        const N = cfg.vaultDoorNotice, ready = n >= 3;
        const F = makeFrame({ title: N.title, sub: N.text + ' ' + N.clues(n), speak, getHint: () => null, onClose: () => pop(layer), closeLabel: '\u25C2 STEP BACK' });
        F.frame.querySelector('.vp-hint')?.remove();
        if (ready) {
            const b = el('button', 'vp-btn', N.enterLabel); b.type = 'button'; b.style.marginTop = '18px';
            b.addEventListener('click', () => { pop(layer); openCode(); });
            F.body.appendChild(b);
        }
        const layer = { el: F.wrap, back: () => pop(layer), onKey(e) { if (ready && (e.key === 'Enter' || e.key === ' ')) { pop(layer); openCode(); return true; } return false; } };
        push(layer);
    }
    function openCode() {
        let typed = '', wrongs = 0, done = false;
        const F = makeFrame({ title: 'THE VAULT DOOR', sub: cfg.vaultCodeQuestion, speak, onClose: () => pop(layer),
            getHint: () => { if (wrongs >= 3) setTimeout(() => host.discover('curio:vaultHistory'), 0); return cfg.vaultCodeHints[wrongs >= 3 ? 1 : 0]; }, closeLabel: '\u25C2 STEP BACK' });
        const cx = el('div', 'vc-cryptex'); cx.style.backgroundImage = `url(${CRYPTEX})`;
        const wins = WIN_X.map(x => { const w = el('div', 'vc-win'); w.style.left = x * 100 + '%'; cx.appendChild(w); return w; });
        F.body.appendChild(cx);
        const rows = [['1', '2', '3', 'A'], ['4', '5', '6', 'D'], ['7', '8', '9', '\u232B'], ['0']].map(r => r.map(c => ({ label: c, v: c === '\u232B' ? 'DEL' : c })));
        rows[3].push({ label: 'ENTER', v: 'ENTER', wide: true, span: 3 });
        F.body.appendChild(makeKeypad(rows, press, 4));
        function draw() { wins.forEach((w, i) => { w.textContent = typed[i] || ''; }); }
        function press(v) {
            if (done) return;
            if (v === 'DEL') typed = typed.slice(0, -1);
            else if (v === 'ENTER') return submit();
            else if (/^[0-9AD]$/.test(v) && typed.length < 5) typed += v;
            draw();
        }
        function submit() {
            if (!typed) return;
            if (typed === '752AD' || typed === 'AD752') {   // 752AD, 752 AD, 752ad and AD 752 all land here (spaces are never typed; case is folded)
                done = true; V().unlocked = true; host.sfx('quiz-win'); host.save(); cx.classList.add('vp-win');
                setTimeout(() => { pop(layer); host.talk(cfg.vaultDoorTalk.open, enterPrison); }, 1100);
                return;
            }
            wrongs++; host.sfx('wrong-buzz'); cx.classList.remove('vp-shake'); void cx.offsetWidth; cx.classList.add('vp-shake'); typed = ''; draw();
            if (wrongs === 3) F.frame.querySelector('.vp-hint')?.classList.add('vp-pulse');   // a stronger hint is now behind the ? (still only if the player asks)
        }
        const layer = { el: F.wrap, back: () => pop(layer),
            onKey(e) { const v = keyToValue(e); if (!v) return false; press(v); return true; } };
        push(layer);
    }

    // ---------------------------------------------------------------- 3. the prison
    function enterPrison() {
        V().visited = true; host.save();
        const wrap = el('div', 'vv-wrap'), stage = el('div', 'vv-stage'); wrap.appendChild(stage);
        const empty = el('img'); empty.src = PRISON_EMPTY; empty.alt = ''; empty.draggable = false;
        const full = el('img'); full.src = PRISON; full.alt = 'Four hanging cages, each holding trapped souls'; full.draggable = false; full.className = 'vv-fade';
        stage.append(empty, full);
        const back = el('button', 'vp-btn vault-back vv-top', '\u25C2 LEAVE'); back.type = 'button'; stage.appendChild(back);
        const cap = el('div', 'vv-cap'); stage.appendChild(cap);
        const lockEls = {};
        LOCKS.forEach(L => {
            const b = el('button', 'vv-lock', `<span class="vv-label">${L.label}</span>`); b.type = 'button';
            b.style.left = L.x * 100 + '%'; b.style.top = L.y * 100 + '%'; b.setAttribute('aria-label', L.label);
            b.addEventListener('click', () => lockClick(L.id));
            stage.appendChild(b); lockEls[L.id] = b;
        });
        let busy = false;
        const layer = { el: wrap, back: () => { if (!busy) pop(layer); }, onKey() { return false; } };
        back.addEventListener('click', () => layer.back());
        function refresh() {
            const v = V();
            if (v.released) {
                full.style.opacity = '0'; Object.values(lockEls).forEach(b => b.remove());
                cap.textContent = 'The cages are empty. The souls are free.'; return;
            }
            const talked = !!v.talked, solved = PUZZLES.filter(p => v.solved[p]).length;
            LOCKS.forEach(L => {
                const b = lockEls[L.id]; b.classList.remove('vv-flash', 'vv-done'); b.disabled = false; b.style.visibility = 'visible';
                if (L.id === 'intro') { if (talked) b.classList.add('vv-done'); else b.classList.add('vv-flash'); }
                else if (!talked) { b.disabled = true; b.style.visibility = 'hidden'; }   // only the first lock can be used until the soul has spoken
                else if (v.solved[L.id]) { b.classList.add('vv-done'); }
            });
            cap.textContent = !talked ? 'Four cages, four padlocks. One of them is flashing.' : `Locks opened: ${solved}/3. The souls are watching.`;
        }
        function lockClick(id) {
            if (busy || V().released) return;
            const v = V();
            if (id === 'intro') {
                if (!v.talked) host.talk(cfg.vaultSoulTalk, () => { V().talked = true; host.save(); refresh(); }, { doneLabel: 'CLOSE' });
                else host.talk([{ speaker: 'Soul', text: 'Do hurry. The club is peckish, and I have run out of things to be brave about.' }], null, { doneLabel: 'CLOSE' });   // MINE
                return;
            }
            if (!v.talked || v.solved[id]) return;
            const P = { crest: crestPuzzle({ img: CREST, speak, onSolved: solvedOne, onClose: closeP }),
                cipher: cipherPuzzle({ speak, onSolved: solvedOne, onClose: closeP }),
                conduit: conduitPuzzle({ speak, onSolved: solvedOne, onClose: closeP }) }[id];
            const pl = { el: P.el, destroy: P.destroy, back: closeP, onKey: P.onKey };
            function closeP() { pop(pl); }
            function solvedOne() {
                V().solved[id] = true; host.sfx('round-ok'); host.save(); pop(pl); refresh();
                if (PUZZLES.every(p => V().solved[p])) release(); else host.talk([{ speaker: 'Tom', text: `That is ${PUZZLES.filter(p => V().solved[p]).length} of 3. One more lock lets go with a small, grateful click.` }], null, { doneLabel: 'ONWARD' });   // MINE
            }
            push(pl);
        }
        function release() {   // all three locks are open: the souls leave. A cutscene clip if one exists, else a slow fade to the empty cages.
            busy = true; back.style.visibility = 'hidden';
            Object.values(lockEls).forEach(b => { b.disabled = true; b.classList.remove('vv-flash'); b.classList.add('vv-glowout'); });
            cap.textContent = '';
            let finished = false;
            const finish = () => {
                if (finished) return; finished = true;
                V().released = true; V().done = true; host.save(); refresh(); busy = false; back.style.visibility = 'visible';
                host.talk(cfg.vaultReleaseTalk, () => {
                    host.giveTurner();
                    host.talk([{ item: true, title: cfg.soulTurner.name, text: cfg.soulTurner.text, image: cfg.soulTurner.img }], () => { host.save(); host.say('The Soul Turner is in your backpack.'); });
                });
            };
            const fade = () => { full.style.opacity = '0'; setTimeout(finish, 5600); };
            const vid = document.createElement('video'); vid.playsInline = true; vid.preload = 'auto'; vid.muted = false;
            let started = false;
            vid.addEventListener('error', () => { if (!started) setTimeout(fade, 900); }, { once: true });
            vid.addEventListener('loadeddata', () => { started = true; vid.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:6'; stage.appendChild(vid); vid.play().catch(finish); }, { once: true });
            vid.addEventListener('ended', () => { vid.remove(); full.style.transition = 'none'; full.style.opacity = '0'; setTimeout(finish, 200); }, { once: true });
            vid.src = RELEASE_VIDEO; vid.load();
            setTimeout(() => { if (!started && !finished) { /* neither loaded nor errored: give up on the clip */ started = false; fade(); } }, 2500);
            if (host.sfx) host.sfx('quiz-win');
        }
        push(layer);
        refresh();
        setTimeout(() => lockEls.intro?.focus?.({ preventScroll: true }), 60);
    }

    // ---------------------------------------------------------------- the Soul Turner's menu
    function openRevisit({ levels, current, onPick }) {
        const F = makeFrame({ title: 'THE SOUL TURNER', sub: levels.length ? 'Where to? You will arrive just as you left it.' : 'There is nowhere to go back to yet.', speak, getHint: () => null,
            onClose: () => pop(layer), closeLabel: '\u25C2 CLOSE' });
        F.frame.querySelector('.vp-hint').style.display = 'none';
        const list = el('div', 'vr-list'); F.body.appendChild(list);
        levels.forEach(n => {
            const b = el('button', 'vp-btn', `LEVEL ${n} \u00B7 ${LEVEL_NAMES[n] || ''}`); b.type = 'button';
            b.addEventListener('click', () => { pop(layer); onPick(n); });
            list.appendChild(b);
        });
        const layer = { el: F.wrap, back: () => pop(layer), onKey() { return false; } };
        push(layer);
    }

    return { clueDoors, drawClue, collectClue, doorClick, openRevisit, isOpen, clueCount,
        dev: { allClues() { (cfg.vaultClues || []).forEach(c => { if (!V().clues[c.id]) { V().clues[c.id] = true; host.discover(c.journalKey); } }); host.discover('curio:vaultHistory'); host.save(); }, openPrison: enterPrison } };
}
