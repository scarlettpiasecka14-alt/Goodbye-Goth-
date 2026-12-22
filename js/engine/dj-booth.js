/* Goodbye Goth V11.61 - the DJ booth pop-up (Level 3, The Lost Souls Club).
   A full-screen overlay: the DJ's picture, his line ("Any requests?") and a list of playlist buttons. It is plain HTML buttons, so
   the mouse, the keyboard (Up/Down/Enter/Escape) and the controller (stick or D-pad + A, B to leave) all work.
   This file only draws the pop-up and reports what was chosen. What the playlists are lives in level3-djbooth-config.js. */
import { DJ_IMAGE, DJ_PLAYLISTS, DJ_TEXT } from '../levels/level3-djbooth-config.js?v=11760';
import { previewTrack, stopPreview, duckMusic } from '../audio.js?v=11760';

let styled = false;
function addStyle() {
    if (styled) return; styled = true;
    const st = document.createElement('style');
    st.textContent = `
.dj-wrap{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 40%,rgba(48,12,64,.88),rgba(6,2,12,.96));font-family:var(--gg-font,'Cormorant Garamond',Georgia,serif);color:#fbeaf4;animation:djIn .25s ease}
@keyframes djIn{from{opacity:0}to{opacity:1}}
.dj-wrap.hidden{display:none}
.dj-card{display:flex;gap:28px;align-items:center;max-width:min(1040px,94vw);max-height:94vh;padding:22px 26px;border:2px solid #ef87aa;border-radius:18px;background:rgba(20,8,30,.92);box-shadow:0 0 40px rgba(196,96,255,.35)}
.dj-pic{flex:0 0 auto;width:min(440px,40vw);height:auto;border-radius:12px;background:#0d0516;border:1px solid rgba(239,135,170,.5);object-fit:contain}
.dj-right{display:flex;flex-direction:column;gap:10px;min-width:min(440px,52vw)}
.dj-say{font-size:clamp(26px,3.4vw,40px);font-weight:700;font-style:italic;color:#ffd2e6;text-shadow:0 0 14px rgba(255,120,190,.5)}
.dj-sub{font-size:clamp(14px,1.5vw,18px);opacity:.8;margin-bottom:4px}
.dj-list{display:flex;flex-direction:column;gap:6px}
.dj-row{display:flex;gap:8px;align-items:stretch}.dj-row .dj-opt{width:auto}.dj-row .dj-opt:first-child{flex:1 1 0;min-width:0}.dj-prev{flex:0 0 auto;white-space:nowrap;font-weight:700;border-color:#c460ff;align-self:stretch;display:flex!important;align-items:center}
.dj-opt{display:block;text-align:left;width:100%;padding:7px 14px;border-radius:10px;border:1.5px solid #8a4a78;background:rgba(40,16,52,.9);color:#fff3f8;font:inherit;font-size:clamp(15px,1.6vw,19px);cursor:pointer}
.dj-opt small{display:block;opacity:.65;font-size:.78em;font-style:italic;margin-top:1px}
.dj-opt:hover,.dj-opt:focus,.dj-opt.gg-pad-focus,.dj-opt.sel{outline:none;border-color:#ff9bd0;background:rgba(92,28,92,.95);box-shadow:0 0 14px rgba(255,130,200,.55)}
.dj-opt .dj-now{float:right;font-size:.75em;letter-spacing:.08em;color:#ffb5dd}
.dj-close{margin-top:4px;background:transparent;border-style:dashed}
@media (max-width:760px){.dj-card{flex-direction:column}.dj-pic{width:80vw;height:auto}}`;
    document.head.appendChild(st);
}

// The placeholder DJ, drawn by code (a hooded silhouette, headphones, two glowing decks) until Scarlett's picture is set in the config.
function paintPlaceholderDj(cv) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const bg = g.createRadialGradient(W / 2, H * .35, 10, W / 2, H * .5, W * .8);
    bg.addColorStop(0, '#4a1c62'); bg.addColorStop(1, '#0d0516'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#05020a';
    g.beginPath(); g.ellipse(W / 2, H * .88, W * .38, H * .3, 0, Math.PI, 0); g.fill();                   // shoulders
    g.beginPath(); g.moveTo(W * .3, H * .62); g.quadraticCurveTo(W * .5, H * .02, W * .7, H * .62); g.closePath(); g.fill();   // hood
    g.fillStyle = '#1a0b24'; g.beginPath(); g.ellipse(W / 2, H * .46, W * .13, H * .17, 0, 0, Math.PI * 2); g.fill();      // face shadow
    g.strokeStyle = '#ef87aa'; g.lineWidth = W * .018; g.lineCap = 'round';
    g.beginPath(); g.arc(W / 2, H * .43, W * .2, Math.PI * 1.08, Math.PI * 1.92); g.stroke();              // headphone band
    g.fillStyle = '#ef87aa'; [W * .295, W * .705].forEach(ex => { g.beginPath(); g.roundRect(ex - W * .04, H * .4, W * .08, H * .15, W * .02); g.fill(); });
    g.fillStyle = '#ffd2e6'; [W * .44, W * .56].forEach(ex => { g.beginPath(); g.ellipse(ex, H * .46, W * .016, H * .01, 0, 0, Math.PI * 2); g.fill(); });   // two tired eyes
    [[.27, '#c460ff'], [.73, '#ff6aa8']].forEach(([fx, col]) => {                                         // the decks
        g.save(); g.shadowColor = col; g.shadowBlur = W * .06; g.fillStyle = '#12061c'; g.strokeStyle = col; g.lineWidth = W * .012;
        g.beginPath(); g.arc(W * fx, H * .86, W * .13, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.arc(W * fx, H * .86, W * .04, 0, Math.PI * 2); g.stroke(); g.restore();
    });
    g.fillStyle = 'rgba(255,210,230,.8)'; g.font = `italic ${Math.round(W * .045)}px Georgia`; g.textAlign = 'center';
    g.fillText('(placeholder DJ)', W / 2, H * .12);
}

let cardUrl = null;
/* The picture for the "You've encountered the DJ" card: Scarlett's DJ_IMAGE once it exists, otherwise the code-drawn placeholder. */
export function djCardImage() {
    if (DJ_IMAGE) return DJ_IMAGE;
    if (!cardUrl) { const cv = document.createElement('canvas'); cv.width = cv.height = 720; paintPlaceholderDj(cv); cardUrl = cv.toDataURL(); }
    return cardUrl;
}

/* createDjBooth({ getPick, isLocked, onPick, onClose }) -> { open(), close(), isOpen() }
   Two screens after the encounter card: "ask" (the DJ says Any requests? + NEXT) then "list" (playlists with PREVIEW, click a name to choose,
   KEEP EXPLORING at the bottom). Choosing a playlist makes the DJ answer with that playlist's own reaction line. */
export function createDjBooth({ getPick, isLocked, onPick, onClose }) {
    addStyle();
    const wrap = document.createElement('div'); wrap.className = 'dj-wrap hidden'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-label', 'The DJ booth');
    wrap.innerHTML = `<div class="dj-card"><div class="dj-picslot"></div><div class="dj-right"><div class="dj-say"></div><div class="dj-sub"></div><div class="dj-list"></div></div></div>`;
    document.body.appendChild(wrap);
    const slot = wrap.querySelector('.dj-picslot'), say = wrap.querySelector('.dj-say'), sub = wrap.querySelector('.dj-sub'), list = wrap.querySelector('.dj-list');
    let pic;
    if (DJ_IMAGE) { pic = new Image(); pic.src = DJ_IMAGE; pic.alt = 'The DJ'; }
    else { pic = document.createElement('canvas'); pic.width = pic.height = 480; paintPlaceholderDj(pic); }
    pic.className = 'dj-pic'; slot.appendChild(pic);
    // The DJ's reaction still (playlist.image). Shown in place of the normal picture once it has loaded; if the file does not exist yet, nothing changes.
    const react = new Image(); react.className = 'dj-pic'; react.alt = 'The DJ reacts'; react.style.display = 'none'; slot.appendChild(react);
    function showReaction(src) {
        react.style.display = 'none'; pic.style.display = '';
        if (!src) return;
        react.onload = () => { react.style.display = ''; pic.style.display = 'none'; };
        react.onerror = () => { react.style.display = 'none'; pic.style.display = ''; };
        react.src = src;
    }
    let open = false, idx = 0, previewing = null;

    function buttons() { return [...list.querySelectorAll('button')]; }
    function focusAt(i) { const b = buttons(); if (!b.length) return; idx = (i + b.length) % b.length; b.forEach((el, k) => el.classList.toggle('sel', k === idx)); b[idx].focus({ preventScroll: true }); }
    function mk(label, cls, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.addEventListener('click', fn); return b; }
    function endPreview() { stopPreview(); previewing = null; duckMusic(false); buttons().forEach(b => { if (b.dataset.prev) b.textContent = DJ_TEXT.preview; }); }

    function showAsk() {   // screen 1: the DJ speaks
        showReaction(null);
        list.textContent = ''; say.textContent = DJ_TEXT.greeting; sub.textContent = '';
        list.appendChild(mk(DJ_TEXT.next, 'dj-opt', showList)); list.lastChild.classList.add('dj-primary');
        focusAt(0);
    }
    function showLocked() {
        list.textContent = ''; say.textContent = DJ_TEXT.lockedLine; sub.textContent = DJ_TEXT.lockedSub;
        list.appendChild(mk(DJ_TEXT.keepExploring, 'dj-opt dj-close dj-close-btn', close)); focusAt(0);
    }
    function showList(reply) {   // screen 2: the playlists. `reply` = the DJ's answer to the last pick (a string), if any
        list.textContent = '';
        const cur = getPick();
        say.textContent = typeof reply === 'string' ? reply : DJ_TEXT.greeting; sub.textContent = DJ_TEXT.listPrompt;
        DJ_PLAYLISTS.forEach((p, i) => {
            const row = document.createElement('div'); row.className = 'dj-row';
            const b = mk(p.name, 'dj-opt', () => {
                const same = getPick() === p.id; endPreview(); onPick(p, same);
                showList(same ? DJ_TEXT.sameAgain : (p.reaction || DJ_TEXT.picked.replace('{name}', p.name)));
                showReaction(p.image);
                focusAt(i * 2);
            });
            if (cur === p.id) { const n = document.createElement('span'); n.className = 'dj-now'; n.textContent = 'PLAYING'; b.appendChild(n); }
            const sm = document.createElement('small'); sm.textContent = p.blurb; b.appendChild(sm);
            const pv = mk(DJ_TEXT.preview, 'dj-opt dj-prev', () => {
                if (previewing === p.id) { endPreview(); return; }
                endPreview(); previewing = p.id; duckMusic(true); pv.textContent = DJ_TEXT.previewStop;
                previewTrack(p.file, i, () => { if (previewing === p.id) endPreview(); });
            });
            pv.dataset.prev = '1';
            row.append(b, pv); list.appendChild(row);
        });
        list.appendChild(mk(DJ_TEXT.keepExploring, 'dj-opt dj-close dj-close-btn', close));
        focusAt(Math.max(0, DJ_PLAYLISTS.findIndex(p => p.id === cur)) * 2);
    }
    function onKey(e) {
        if (!open) return;
        const k = e.key;
        if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown') close(); return; }
        if (e.type === 'keydown' && (k === 'ArrowDown' || k === 's' || k === 'S')) { e.preventDefault(); focusAt(idx + 1); }
        else if (e.type === 'keydown' && (k === 'ArrowUp' || k === 'w' || k === 'W')) { e.preventDefault(); focusAt(idx - 1); }
        else if (e.type === 'keydown' && (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'a' || k === 'd')) { e.preventDefault(); const b = buttons()[idx]; const row = b?.parentElement; if (row?.classList.contains('dj-row')) { const sib = [...row.children]; focusAt(buttons().indexOf(sib[sib[0] === b ? 1 : 0])); } }
        else if (e.type === 'keydown' && (k === 'Enter' || k === ' ') && !e.repeat) { e.preventDefault(); buttons()[idx]?.click(); }
        if (e.type === 'keyup') e.preventDefault();   // (a Space keyup would otherwise click the focused button a second time)
        e.stopImmediatePropagation();   // while the pop-up is up, nothing underneath (walking, jumping, bag) hears the keyboard
    }
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    function openIt() { if (open) return; open = true; wrap.classList.remove('hidden'); isLocked() ? showLocked() : showAsk(); }
    function close() { if (!open) return; endPreview(); open = false; wrap.classList.add('hidden'); onClose?.(); }
    // 22 Dec: quiet teardown when the level is stopped while the booth is open (otherwise it kept swallowing the keyboard)
    function destroy() { try { endPreview(); } catch (e) {} open = false; window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true); wrap.remove(); }
    return { open: openIt, close, destroy, isOpen: () => open };
}
