/* Goodbye Goth V11.85 - ARABELLA'S REWARDS (Level 3's boss prize).
   After Arabella's defeat a bubbling pentagram cauldron (Scarlett's Level 3 decoration sheet, assets/level3/props/cauldron.png) stands in for the
   chest (Patricia) and the basket (Sophia). Click it (or press Enter / E / controller A): it shakes, glows and bubbles for a few seconds, then the same
   REWARDS pop-up as Patricia's chest lists three things (Scarlett, 23 Dec):
     1. Arabella's Fury   - permanent +25% damage on all Olly's hand-to-hand attacks (punch and heavy; not the bow arrow)
     2. Arabella's Horn   - a projectile for 10 damage, FIVE uses, thrown mid-fight
     3. Vial of Blood     - heals to full HP, then Olly loses 2 HP a minute until he dies. One use. (The drain shows as a red bar, see level1.js)
   THE ART IS ALL STAND-INS: assets/items/arabella-horn.png, arabella-vial.png and arabella-fury.png are code-drawn placeholders; Scarlett's real
   icons (1024x1024 transparent PNG) replace them by overwriting those three files. */
import { showRewardPopup } from './reward-chest.js?v=11980';

export const HORN_USES = 5, HORN_DAMAGE = 10, VIAL_DRAIN_PER_MIN = 2, FURY_MULT = 1.25;
const ICON_FILES = { horn: 'assets/items/arabella-horn.png', vial: 'assets/items/arabella-vial.png', fury: 'assets/items/arabella-fury.png' };

// the icon for an item. These PNGs are STAND-INS drawn by code (a horn, a vial, a fist); Scarlett's real art replaces them by overwriting the same files.
export const arabellaIcon = kind => ICON_FILES[kind];

// ---- the item texts (backpack panel). Deadpan British; the tone thread polishes them afterwards. ----
export const ARABELLA_ITEMS = {
    horn: { name: "Arabella's Horn", desc: `One of her horns, which she will not be needing. Throw it in a fight for ${HORN_DAMAGE} damage. It has ${HORN_USES} throws in it, after which it is merely a horn.`, tip: `Arabella's Horn. Throw it in a fight for ${HORN_DAMAGE} damage. ${HORN_USES} uses.`, label: 'THROW' },
    vial: { name: "Arabella's Vial of Blood", desc: `Drinking it heals you to full health. It also curses you: from then on you lose ${VIAL_DRAIN_PER_MIN} HP every minute, for the rest of the game, and nothing stops it but dying. One use. Best saved for when you are nearly dead, if you are the sensible sort.`, tip: `Vial of Blood. Heals you to full, then you lose ${VIAL_DRAIN_PER_MIN} HP a minute until you die. One use.`, label: 'DRINK' }
};
export const FURY_DESC = `Arabella's temper, which you have decided to keep. Everything you hit with your hands (punch and heavy attack, not the bow) now does 25% more damage. For good.`;

// ---- the cauldron scene: a dark overlay with the cauldron bubbling in the middle ----
// grant = { fury(), horn(), vial() } are supplied by level1.js (they change the game state). onDone runs after CONTINUE.
export function showCauldronScene({ grant, sfx, backdrop, onDone, autoOpen }) {
    const ov = document.createElement('div');
    ov.id = 'arabella-cauldron-scene';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10030;background:#0d070c;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#f5dce7;font:italic 22px Georgia,serif;text-align:center;';
    if (backdrop) ov.style.background = `linear-gradient(rgba(10,4,10,.55),rgba(10,4,10,.8)),url(${backdrop}) center/cover`;
    const stage = document.createElement('div'); stage.style.cssText = 'position:relative;width:340px;height:380px;cursor:pointer;';
    const cv = document.createElement('canvas'); cv.width = 340; cv.height = 380; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    const img = new Image(); img.src = 'assets/level3/props/cauldron.png';
    stage.appendChild(cv);
    const hint = document.createElement('div'); hint.style.cssText = 'margin-top:14px;min-height:30px;max-width:640px;';
    hint.textContent = 'Arabella is gone. Her cauldron is not. It is bubbling in a way that suggests it has opinions. CLICK IT (or press Enter / A).';
    ov.appendChild(stage); ov.appendChild(hint); document.body.appendChild(ov);
    const c = cv.getContext('2d');
    let openAt = 0, raf = 0, popped = false, bubbles = [];
    const t0 = performance.now();
    function frame(now) {
        c.clearRect(0, 0, 340, 380);
        const open = openAt ? Math.min(1, (now - openAt) / 3000) : 0, t = (now - t0) / 1000;
        const wob = openAt ? Math.sin(now / 40) * 5 * (1 - open * .6) : 0;
        // glow behind it: dim purple while waiting, bright gold-pink as it opens
        const gl = c.createRadialGradient(170, 250, 10, 170, 250, 190);
        gl.addColorStop(0, openAt ? `rgba(255,${190 + 50 * open | 0},140,${.35 + .5 * open})` : `rgba(200,60,255,${.28 + .08 * Math.sin(t * 3)})`); gl.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = gl; c.fillRect(0, 0, 340, 380);
        if (Math.random() < (openAt ? .6 : .2)) bubbles.push({ x: 110 + Math.random() * 120, y: 190, r: 3 + Math.random() * 7, vy: 40 + Math.random() * 70, born: now, life: 900 + Math.random() * 700 });
        bubbles = bubbles.filter(b => now - b.born < b.life);
        if (img.complete && img.naturalWidth) { const w = 300, h = w * img.naturalHeight / img.naturalWidth; c.imageSmoothingEnabled = false; c.drawImage(img, 20 + wob, 372 - h, w, h); }
        else { c.fillStyle = '#2a1a30'; c.beginPath(); c.ellipse(170 + wob, 290, 120, 90, 0, 0, Math.PI * 2); c.fill(); }   // art missing: a plain stand-in pot, never a blank screen
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const b of bubbles) { const k = (now - b.born) / b.life; c.fillStyle = openAt ? `rgba(255,220,140,${.8 * (1 - k)})` : `rgba(210,110,255,${.7 * (1 - k)})`; c.beginPath(); c.arc(b.x + Math.sin(b.born + k * 6) * 8, b.y - k * b.vy * 2, b.r * (1 - k * .4), 0, Math.PI * 2); c.fill(); }
        c.restore();
        if (openAt && open >= 1 && !popped) { popped = true; showRewards(); }
        raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    function openIt() { if (openAt) return; openAt = performance.now(); sfx?.('chest-open', 1); hint.textContent = 'It rattles. It glows. It has clearly been waiting for this.'; }
    function showRewards() {
        hint.textContent = '';
        showRewardPopup({
            kicker: 'THE CAULDRON SETTLES',
            sfx,
            rewards: [
                { id: 'fury', img: arabellaIcon('fury'), name: "Arabella's Fury", desc: FURY_DESC, apply: () => grant.fury() },
                { id: 'horn', img: arabellaIcon('horn'), name: ARABELLA_ITEMS.horn.name, desc: ARABELLA_ITEMS.horn.desc, apply: () => grant.horn() },
                { id: 'vial', img: arabellaIcon('vial'), name: ARABELLA_ITEMS.vial.name, desc: ARABELLA_ITEMS.vial.desc, apply: () => grant.vial() }
            ],
            onDone: () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); ov.remove(); onDone?.(); }
        });
    }
    if (autoOpen) setTimeout(openIt, 400);   // V11.98: the cauldron was already clicked on the map
    function onKey(e) { if (e.key === 'Enter' || e.key.toLowerCase() === 'e') openIt(); }
    window.addEventListener('keydown', onKey);
    stage.addEventListener('click', openIt);
    // controller: A opens it too (polled, because the gamepad has no events for buttons)
    const pad = setInterval(() => { if (!document.body.contains(ov)) { clearInterval(pad); return; } const g = (navigator.getGamepads?.() || []).find(Boolean); if (g?.buttons?.[0]?.pressed) openIt(); }, 120);
}
