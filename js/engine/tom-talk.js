/* Goodbye Goth V10.82 - Stardew-style talking box (meeting Tom in the hollow).

   The map stays on screen and Olly can still walk about. V11.00: the box is small and sits in the bottom-right corner with Tom's picture INSIDE it, on the right
   (two Toms on screen - the portrait and the one on the map - was confusing). The line types itself out in the box with little speech beeps, and NEXT (or
   Enter / the interact button / A on a controller) moves on. Clicking or pressing while a line
   is still typing just finishes the line first.

   lines: [{ speaker, text }]  - a spoken line (Tom's and Olly's beeps are pitched differently)
          'text'               - narration, no name, no beeps
          { item, title, text, image } - an item pickup card (shown last) */
import { actionForKey } from '../controls.js?v=11761';
import { getVolumes } from '../audio.js?v=11761';

const CSS = `
.tt-wrap{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:max(64px,env(safe-area-inset-bottom,0px));z-index:60;width:min(500px,calc(100vw - 24px));pointer-events:none;font-family:var(--gg-font,'Cormorant Garamond',Georgia,serif)}
.tt-portrait{flex:none;width:clamp(70px,8vw,100px);margin:0 0 -4px 8px;align-self:flex-end;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6));transition:filter .2s, transform .2s;transform-origin:50% 100%}
.tt-portrait img{display:block;width:100%;height:auto;animation:ttBob 2.4s ease-in-out infinite}
.tt-main{flex:1;min-width:0}
.tt-box{position:relative;display:flex;align-items:flex-end;pointer-events:auto;padding:14px 14px 10px 20px;min-height:96px;border-radius:14px;
  background:linear-gradient(rgba(30,14,34,.96),rgba(18,9,21,.96));border:2px solid rgba(236,110,170,.65);
  box-shadow:0 10px 30px rgba(0,0,0,.6),inset 0 0 0 4px rgba(176,84,255,.12);color:#f6e8f0}
.tt-name{position:absolute;top:-15px;left:18px;padding:2px 12px;border-radius:8px;background:#c2457f;color:#fff2f8;font:700 13px/1.3 Georgia,serif;letter-spacing:.12em;text-transform:uppercase;box-shadow:0 3px 8px rgba(0,0,0,.45)}
.tt-wrap.tt-olly .tt-name{background:#6c3a9a}
.tt-name:empty{display:none}
.tt-text{font:600 clamp(15px,1.5vw,19px)/1.4 var(--gg-font,Georgia,serif);min-height:2.8em;padding-top:4px}
.tt-narration .tt-text{font-style:italic;color:#d9c3d2}
.tt-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:6px}
.tt-skip{appearance:none;border:0;background:transparent;color:rgba(246,232,240,.5);font:600 13px Georgia,serif;letter-spacing:.08em;cursor:pointer;padding:4px 2px}
.tt-skip:hover{color:#f6e8f0}
.tt-next{appearance:none;cursor:pointer;padding:6px 14px;border-radius:9px;border:1px solid rgba(236,110,170,.7);background:#3a1b3f;color:#fff2f8;font:800 12px Georgia,serif;letter-spacing:.12em}
.tt-next:hover{background:#56265a}
.tt-next::after{content:' \\25B8';display:inline-block;animation:ttNudge 1s ease-in-out infinite}
.tt-item{display:flex;align-items:center;gap:16px}
.tt-item img{width:64px;height:64px;object-fit:contain;flex:none;filter:drop-shadow(0 0 12px rgba(236,110,170,.45));animation:ttGlow 1.8s ease-in-out infinite}
.tt-item-title{font:800 14px Georgia,serif;letter-spacing:.14em;color:#ef87b0;margin-bottom:2px}
.tt-wrap.tt-itemcard .tt-box{border-color:#ef87b0;box-shadow:0 10px 30px rgba(0,0,0,.6),0 0 22px rgba(236,110,170,.35)}
@keyframes ttBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes ttNudge{0%,100%{transform:translateX(0)}50%{transform:translateX(3px)}}
@keyframes ttGlow{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@media (max-width:640px){.tt-portrait{width:60px}.tt-box{padding:12px 10px 8px 14px;min-height:88px}.tt-name{left:14px}}
@media (prefers-reduced-motion:reduce){.tt-portrait img,.tt-next::after,.tt-item img{animation:none}}`;

let styled = false;
let ac = null;
// A tiny "blip" per couple of letters, Animal-Crossing/Stardew style. Synthesised (no files), and
// it follows the Sound Effects volume in Settings.
function blip(pitch) {
    try {
        const v = getVolumes(), level = (v.master ?? 1) * (v.sfx ?? .8) * .13;
        if (level <= 0) return;
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === 'suspended') ac.resume();
        const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(pitch * (0.94 + Math.random() * 0.12), t);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(level, t + .006);
        g.gain.exponentialRampToValueAtTime(.0001, t + .055);
        o.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + .06);
    } catch (e) {}
}
const PITCH = { Tom: 760, Olly: 330, Soul: 540 };   // V11.75: the trapped souls in the Vault speak with a softer, higher beep

export function playTomTalk({ lines, portraits, portrait, onDone, doneLabel }) {   // V11.75: doneLabel = what the last NEXT button says (default KEEP EXPLORING)
    portraits = portraits || { Tom: portrait };
    if (!styled) { styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
    const wrap = document.createElement('div');
    wrap.className = 'tt-wrap';
    wrap.innerHTML = `
      <div class="tt-box" role="dialog" aria-live="polite">
        <div class="tt-name"></div>
        <div class="tt-main">
          <div class="tt-text"></div>
          <div class="tt-row"><button type="button" class="tt-skip">Skip</button><button type="button" class="tt-next" id="tom-talk-next">NEXT</button></div>
        </div>
        <div class="tt-portrait"><img src="${portraits.Tom || portrait}" alt="" draggable="false"></div>
      </div>`;
    document.body.appendChild(wrap);
    const portraitEl = wrap.querySelector('.tt-portrait img');
    const nameEl = wrap.querySelector('.tt-name'), textEl = wrap.querySelector('.tt-text'), nextBtn = wrap.querySelector('.tt-next');

    let i = 0, full = '', shown = 0, timer = 0, finished = false;
    const typing = () => shown < full.length;
    function show() {
        const e = lines[i];
        clearInterval(timer);
        wrap.classList.remove('tt-olly', 'tt-narration', 'tt-itemcard');
        if (e && e.item) {
            wrap.classList.add('tt-itemcard');
            nameEl.textContent = '';
            textEl.innerHTML = `<div class="tt-item">${e.image ? `<img src="${e.image}" alt="">` : ''}<div><div class="tt-item-title"></div><div class="tt-item-body"></div></div></div>`;
            textEl.querySelector('.tt-item-title').textContent = e.title;
            textEl.querySelector('.tt-item-body').textContent = e.text;
            full = ''; shown = 0;
        } else {
            const speaker = typeof e === 'string' ? '' : e.speaker;
            if (!speaker) wrap.classList.add('tt-narration');
            if (speaker === 'Olly') wrap.classList.add('tt-olly');
            const pic = portraits[speaker] || portraits.Tom;   // Olly's face when Olly talks, Tom's when Tom talks
            if (pic && !portraitEl.src.endsWith(pic)) portraitEl.src = pic;
            nameEl.textContent = speaker;
            full = typeof e === 'string' ? e : e.text;
            shown = 0; textEl.textContent = '';
            const pitch = PITCH[speaker] || 0;
            timer = setInterval(() => {
                shown = Math.min(full.length, shown + 1);
                textEl.textContent = full.slice(0, shown);
                const ch = full[shown - 1];
                if (pitch && shown % 2 === 0 && /[A-Za-z0-9]/.test(ch)) blip(pitch);
                if (!typing()) clearInterval(timer);
            }, 30);
        }
        nextBtn.textContent = i < lines.length - 1 ? 'NEXT' : (doneLabel || 'KEEP EXPLORING');
    }
    function advance() {
        if (finished) return;
        if (typing()) { shown = full.length; textEl.textContent = full; clearInterval(timer); return; }   // finish the line first
        i++;
        if (i >= lines.length) end(); else show();
    }
    function end() {
        if (finished) return;
        finished = true;
        clearInterval(timer);
        window.removeEventListener('keydown', onKey, true);
        wrap.remove();
        onDone?.();
    }
    // Enter, or whatever key is bound to Jump/interact (the controller's A sends that key too)
    function onKey(e) {
        if (e.repeat) return;
        if (document.querySelector('.overlay:not(.hidden), .gg-settings.open')) return;   // backpack/journal/settings open: leave the keys to them
        if (e.key === 'Enter' || actionForKey(e.key) === 'jump') { e.preventDefault(); e.stopImmediatePropagation(); advance(); }
    }
    window.addEventListener('keydown', onKey, true);
    nextBtn.addEventListener('click', advance);
    wrap.querySelector('.tt-skip').addEventListener('click', end);
    show();
    return { end };
}
