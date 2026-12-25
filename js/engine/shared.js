// Goodbye Goth - shared helpers used by every level and boss fight:
// the game clock (pauses for tutorials and Settings), attack rings and their tutorial
// pop-ups, screen shake, the shadows setting and a few drawing helpers.
// V10.67: moved here unchanged from js/levels/level1.js.
import { setAudioHeld } from '../audio.js?v=11940';
import { actionHint, unlockControl } from '../controls.js?v=11940';
import { markTutorial } from '../saves.js?v=11940';
import { tuning } from '../fight-tuning.js?v=11940';

// Game clock: normal time, but it stands still while a tutorial pop-up is open (so nothing happens behind it).
let pausedTotal = 0, pausedAt = 0;
const gnow = () => (pausedAt || performance.now()) - pausedTotal;
// V9.26: opening Settings freezes the same clock (and the sound effects); closing it resumes exactly where it stopped.
let settingsFroze = false;
window.addEventListener('gg-settings', ev => {
    if (ev.detail?.open) {
        if (!pausedAt) { pausedAt = performance.now(); settingsFroze = true; }
        setAudioHeld(true);
    } else {
        if (settingsFroze && pausedAt) { pausedTotal += performance.now() - pausedAt; pausedAt = 0; }
        settingsFroze = false;
        setAudioHeld(false);
    }
});
// V9.83: an M1 MacBook Air (Scarlett's main test machine) throttles/suspends a backgrounded Safari tab, but
// real wall-clock time (performance.now(), which gnow() is built on) keeps ticking the whole time it's away.
// Every elapsed-time check in a fight - stage2's kneel/speak/stand timing, the half-health voice line, the
// 3-2-1 countdowns - reads straight off that clock, so tabbing away mid-cutscene and back made its timer leap
// forward the instant the tab became active again: a whole beat (sometimes the kneel AND the voice line AND
// the following attack) could fire in one frame, which looked like "the voice line just started playing" out
// of nowhere, with nothing having visibly happened first. Freeze the same clock Settings already freezes,
// while the tab itself is hidden, so nothing times out while nobody's watching.
let tabFroze = false;
// V10.44: tabAudioHeld tracks ONLY "did leaving the tab suspend audio", separately from tabFroze
// ("did leaving the tab also freeze the clock"). They used to be the same question - but a ring
// tutorial freezes the clock too (pausedAt gets set by showRingTutorial, further up this file,
// without ever touching audio), so if the tab was hidden while a tutorial was already open,
// `if (!pausedAt)` was false and tabFroze never got set to true. setAudioHeld(true) still fired
// on the way out, but the matching setAudioHeld(false) on the way back was gated behind that same
// tabFroze flag - so it silently never ran, leaving sound effects suspended for good (music was
// unaffected since it isn't gated by `held`). Only opening and closing Settings, which pairs its
// own setAudioHeld(true)/(false) independent of all this, happened to undo it. Tracking the audio
// hold with its own flag means every setAudioHeld(true) from tabbing away is always matched by a
// setAudioHeld(false) on return, whatever else was open at the time.
let tabAudioHeld = false;
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        if (!pausedAt) { pausedAt = performance.now(); tabFroze = true; }
        if (!tabAudioHeld) { tabAudioHeld = true; setAudioHeld(true); }
    } else if (tabAudioHeld) {
        tabAudioHeld = false;
        if (!settingsFroze) setAudioHeld(false);   // Settings, if still open, keeps its own hold until it closes
        if (tabFroze) {
            tabFroze = false;
            if (!settingsFroze && pausedAt) { pausedTotal += performance.now() - pausedAt; pausedAt = 0; }
        }
    }
});
// V10.75: slow motion for tutorial practice moments. While slowFactor is below 1, each fight frame
// tells the game clock to run at that fraction of real time (0.25 = quarter speed), so enemies,
// rings and Olly's own movement all slow down together. setSlowMo(1) returns to normal.
let slowFactor = 1, slowLastReal = 0;
function setSlowMo(f) { slowFactor = Math.max(.05, Math.min(1, f || 1)); }
function tickSlowMo() {
    const now = performance.now();
    if (slowFactor < 1 && !pausedAt && slowLastReal) pausedTotal += Math.min(100, now - slowLastReal) * (1 - slowFactor);
    slowLastReal = now;
}
const BITE_WINDUP_MS = 1150;   // red bite warning: long enough to see the ring and dodge
const ATTACK_RING_RGB = { pink: '236,110,170', yellow: '255,208,64', red: '255,66,86', purple: '176,84,255', duck: '236,110,170' };   // V10.16: 'duck' is the same pink as 'pink' visually - it's a separate tutorial kind only because its dodge is different (crouch, not jump)
// ---- Ring tutorial pop-ups: shown the first time each ring colour appears, then remembered. Images: assets/tutorial/ring-<colour>.webp
const RING_TUTORIAL = {   // V9.80: new wording. title = big heading, paras = one paragraph each
    pink: { label: 'Pink Ring', title: 'A Friendly Little Warning', paras: ['Well, relatively friendly. This is a standard attack.', 'Dodge any way you like. A well-timed hit will interrupt the enemy\'s attack entirely, stopping them in their tracks.', 'See? They\'re not all that scary.'] },
    red: { label: 'Red Ring', title: 'Now We\'re Getting Serious', paras: ['This attack packs considerably more punch.', 'Hitting the enemy won\'t be enough this time; you\'ll need to avoid the enemy until the attack is over.', 'Good luck, soldier.'] },
    purple: { label: 'Purple Ring', title: 'Oh, This Is Just Cheating', paras: ['Some Goths have rather... unusual abilities.', 'A purple ring signals a special ability unique to the enemy. These abilities don\'t necessarily follow the usual rules of combat, so watch carefully.'] },
    stun: { label: 'Dazed', title: 'Some Enemies Can Be Stunned!', paras: ['A few well-placed hits might leave an enemy seeing stars.', 'Keep an eye on their stun bar.', "Some enemies take more damage while they're stunned. Others are just kind enough to give you a moment to breathe.", "But don't get too comfortable. Not every enemy goes down so easily!"] },
    yellow: { label: 'Yellow Ring', title: 'A Little More Personal Space, Please?', paras: ['This attack covers a much larger area, so you\'ll need to think carefully about how to avoid it.', 'And don\'t bother trying to interrupt it. Enemies are completely invincible during yellow attacks.', 'Your best bet? Get out of her way.'] },
    duck: { label: 'New Move: Crouch', title: 'Get Down', paras: ['Seriously? Now she\'s trying to take your head off.', 'This one flies dead level. Hold {crouch} to crouch under it, then counter without standing back up.', 'Land the hit while you\'re still crouched for a sneak attack - bonus damage for catching her off guard.'] }
};
const RING_TUTORIAL_ASPECT = { pink: '1672/941', red: '1672/941', purple: '1672/941', yellow: '1672/941', stun: '1280/801', duck: '1672/941' };
function markRingTutorialSeen(kind) { markTutorial(kind); }   // V11.85: stored with the active save slot (saves.js)
let tutorialHold = false, tutorialHoldStart = 0;   // true while the fight is frozen waiting to show a ring pop-up
function holdForTutorial() { pausedAt = performance.now(); tutorialHold = true; tutorialHoldStart = pausedAt; }
function releaseTutorialHold() { pausedTotal += performance.now() - pausedAt; pausedAt = 0; tutorialHold = false; }
// V10.99: per Scarlett - opening the backpack in a fight should pause the fight (it used to keep running behind the bag).
// Same game clock as the tutorial pop-ups; it only ever lets go of a pause that the bag itself took.
let bagHold = false;
function holdForBag() { if (pausedAt || bagHold) return false; pausedAt = performance.now(); bagHold = true; return true; }
function releaseBagHold() {
    if (!bagHold) return;
    bagHold = false;
    if (pausedAt && !settingsFroze && !tutorialHold) { pausedTotal += performance.now() - pausedAt; pausedAt = 0; }
}
function showRingTutorial(kind, onClose) {
    const info = RING_TUTORIAL[kind];
    if (!info || (pausedAt && !tutorialHold)) return false;
    window.__ggTutorialOpen = true;   // V9.80: blocks Settings from opening behind the pop-up
    markRingTutorialSeen(kind);
    if (!pausedAt) pausedAt = performance.now();
    const overlay = document.createElement('div');
    overlay.id = 'gg-ring-tutorial-overlay';   // V11.78: lets the Skip-this-fight cheat dismiss it
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10040;background:rgba(6,3,10,.72);display:flex;align-items:center;justify-content:center;padding:18px;';
    const card = document.createElement('div');
    const wide = window.innerWidth > 760;
    // V9.83: bigger again - still felt small at the old sizes (max-width 1320px, 62% image, 28px title, 19px body)
    card.style.cssText = 'max-width:min(1480px,98vw);max-height:96vh;overflow:auto;display:flex;flex-direction:'+(wide?'row':'column')+';align-items:center;gap:'+(wide?'34px':'18px')+';padding:'+(wide?'28px 38px':'22px 24px')+';border:1px solid rgba(239,135,170,.55);border-radius:16px;background:#1a0f1c;box-shadow:0 0 40px rgba(239,90,130,.25);text-align:center;font-family:Georgia,serif;color:#fbeef4;';
    const img = document.createElement('img');
    img.src = `assets/tutorial/ring-${kind}.webp?v=11940`; img.alt = '';   // V9.83: same URL as the preload above, so this is served from cache
    img.style.cssText = (wide?'flex:1.3 1 0;min-width:0;max-width:66%;max-height:86vh;':'max-width:100%;max-height:56vh;')+`aspect-ratio:${RING_TUTORIAL_ASPECT[kind] || '1672/941'};border-radius:10px;border:1px solid rgba(255,255,255,.12);object-fit:contain;`;
    img.onerror = () => img.remove();
    const lab = document.createElement('div'); lab.textContent = info.label; lab.style.cssText = 'font:700 14px Georgia,serif;letter-spacing:.14em;color:#ef87aa;opacity:.9;';
    const h = document.createElement('div'); h.textContent = info.title; h.style.cssText = 'font:700 32px/1.25 Georgia,serif;color:#ffd9e8;margin-top:2px;';
    const t = document.createElement('div'); t.style.cssText = 'font:500 italic 21px/1.6 Georgia,serif;max-width:760px;display:flex;flex-direction:column;gap:14px;margin-bottom:4px;';
    if (kind === 'duck') unlockControl('crouch');   // V10.70: crouch is introduced here, with its button named
    for (const para of info.paras) { const pe = document.createElement('p'); pe.textContent = para.replace(/\{(\w+)\}/g, (m, a) => actionHint(a)); pe.style.cssText = 'margin:0;'; t.appendChild(pe); }
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'GOT IT  ▸';
    b.style.cssText = 'padding:11px 30px;border-radius:10px;border:1px solid rgba(239,135,170,.7);background:#3a1a30;color:#fff;font:800 15px Georgia,serif;letter-spacing:.14em;cursor:pointer;';
    if (wide) { const col = document.createElement('div'); col.style.cssText = 'flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:12px;'; t.style.textAlign='left'; col.append(lab, h, t, b); card.append(img, col); } else card.append(img, lab, h, t, b);
    overlay.appendChild(card); document.body.appendChild(overlay);
    let closed = false;
    const close = () => {
        if (closed) return; closed = true;
        window.removeEventListener('keydown', onKey, true);
        overlay.remove();
        window.__ggTutorialOpen = false;
        if (settingsFroze || document.querySelector('.gg-settings.open')) { settingsFroze = true; }   // V9.80: if Settings is up, stay paused until it closes
        else { pausedTotal += performance.now() - pausedAt; pausedAt = 0; }
        tutorialHold = false;
        if (onClose) onClose();
    };
    const onKey = e => { e.stopPropagation(); e.preventDefault(); if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey, true);
    b.addEventListener('click', e => { e.stopPropagation(); close(); });
    setTimeout(() => b.focus({ preventScroll: true }), 50);
    return true;
}
// V9.37: the warning flashes are the same length for EVERY attack: two flashes of ~220ms, finishing ~90ms before the hit lands.
// progress = 0..1 through the wind-up, windupMs = how long that wind-up is.
function ringFlashAlpha(progress, windupMs) {
    if (tutorialHold) return 1;
    const W = windupMs || 1000, t = Math.max(0, Math.min(1, progress)) * W;
    let fd = Math.min(220, W * .28), gap = Math.min(120, W * .1);
    const end2 = W - Math.min(90, W * .12);
    if (end2 - 2 * fd - gap < 0) fd = Math.max(40, (end2 - gap) / 2);
    const s2 = end2 - fd, s1 = s2 - gap - fd;
    const f = (lo, hi) => (t >= lo && t < hi) ? Math.pow(Math.sin((t - lo) / (hi - lo) * Math.PI), .6) : 0;
    return Math.max(f(s1, s1 + fd), f(s2, end2));
}
function drawAttackRing(c, x, floorY, radius, kind, progress, active, nowMs, windupMs) {
    // The ring is only a WARNING: it flashes twice during the wind-up in the attack's colour, then disappears so the animation is clear.
    tuning.ring(progress, active);   // fight tuning panel: a ring on screen = the warning is running
    const rgb = ATTACK_RING_RGB[kind] || ATTACK_RING_RGB.pink;
    if (active && !tutorialHold) return;
    const a = ringFlashAlpha(progress, windupMs);
    if (a <= .03) return;
    c.save();
    c.translate(x, floorY);
    c.scale(1, .2);
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fillStyle = `rgba(${rgb},${.34 * a})`;
    c.fill();
    c.lineWidth = 12;
    c.strokeStyle = `rgba(${rgb},${.98 * a})`;
    c.stroke();
    c.beginPath(); c.arc(0, 0, radius * .94, 0, Math.PI * 2);
    c.lineWidth = 4; c.strokeStyle = `rgba(255,255,255,${.55 * a})`; c.stroke();
    c.restore();
}
// V10.58: per Scarlett - "when her arm is actually up and the spray is coming out, it's unclear that
// it's still pink." drawAttackRing's own flash pattern is scoped entirely to the windup's own timeline
// (by design, for every other attack) and hard-stops the instant the strike goes active, so it can't
// just be reused here - this is a separate, continuously-pulsing version of the same ring, for drawing
// underneath her for as long as an attack is still genuinely live (e.g. while patSpark is still out).
function drawPulseRing(c, x, floorY, radius, kind, nowMs, periodMs) {
    const rgb = ATTACK_RING_RGB[kind] || ATTACK_RING_RGB.pink;
    const a = .45 + .4 * Math.pow(Math.abs(Math.sin(nowMs / (periodMs || 420))), .7);
    c.save();
    c.translate(x, floorY);
    c.scale(1, .2);
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fillStyle = `rgba(${rgb},${.34 * a})`;
    c.fill();
    c.lineWidth = 12;
    c.strokeStyle = `rgba(${rgb},${.98 * a})`;
    c.stroke();
    c.beginPath(); c.arc(0, 0, radius * .94, 0, Math.PI * 2);
    c.lineWidth = 4; c.strokeStyle = `rgba(255,255,255,${.55 * a})`; c.stroke();
    c.restore();
}
// V9.30: Settings options (window.ggPrefs is created by settings.js)
const prefOn = k => !(window.ggPrefs && window.ggPrefs[k] === false);
const SH = a => prefOn('shadows') ? `rgba(0,0,0,${a})` : 'rgba(0,0,0,0)';
// screen shake (big hits). Off when Settings -> Screen shake is off.
let shakeUntil = 0, shakeMag = 0, shakeStart = 0;
function kickShake(mag, ms = 260) { if (!prefOn('shake')) return; shakeStart = performance.now(); shakeUntil = shakeStart + ms; shakeMag = mag; }
const OLLY_DRAW_FOOT_OFFSET = 62;
const zombieSprites = {
    shambler: new Image(),
    chain: new Image()
};
function drawZombieSprite(ctx, x, y, type, s=.68, t=0, attack=false, face='left') {
    const img = zombieSprites[type] || zombieSprites.shambler;
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 7) * 1.5);
    ctx.fillStyle = SH(.34);
    ctx.beginPath();
    ctx.ellipse(0, 40 * s, 28 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    if (img.complete && img.naturalWidth) {
        const w = 108 * s,
            h = 162 * s;
        ctx.save();
        ctx.scale(face === 'right' ? -1 : 1, 1);
        ctx.drawImage(img, -w / 2, -132 * s, w, h);
        ctx.restore();
    }
    if (attack) {
        ctx.strokeStyle = type === 'chain' ? '#cfb7a5' : '#ef91ac';
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.arc(0, -6 * s, 40 * s, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
}

export { holdForBag, releaseBagHold, setSlowMo, tickSlowMo, BITE_WINDUP_MS, OLLY_DRAW_FOOT_OFFSET, RING_TUTORIAL_ASPECT, SH, drawAttackRing, drawPulseRing, drawZombieSprite, gnow, holdForTutorial, kickShake, pausedAt, prefOn, releaseTutorialHold, ringFlashAlpha, shakeMag, shakeStart, shakeUntil, showRingTutorial, zombieSprites };
