import { getActiveSlot, readUnlocks, writeUnlocks } from './saves.js?v=11810';
/* Goodbye Goth - keyboard bindings. One place decides which key does which action.
   Defaults can be changed in Settings > Controls > CUSTOMISE (saved in the browser).
   Arrow keys always move too, and the mouse (left click interacts/confirms) is not rebindable. Saving lives in Settings (no key).
   V10.16: full control-scheme rebuild, per Scarlett's finalised 2026-11-26 layout.
   V10.50: Heavy Attack split off Punch into its own dedicated key (Z), per Scarlett - no more
   tap-vs-hold-same-key. Veil and the Potion quick-deploy are the same kind of action (an
   emergency item used mid-fight), so they now share one key too, instead of Veil on K and
   Potion piggybacking on the Move Up key - see combatQuickItem() in js/levels/level1.js for
   which one actually fires if the player has both. */
const KEY = 'goodbyeGothControls_v2';   // V10.69: new name, so everyone starts on the new layout
export const ACTIONS = [
    { id: 'up', label: 'Move up' },
    { id: 'down', label: 'Move down' },
    { id: 'left', label: 'Move left' },
    { id: 'right', label: 'Move right' },
    { id: 'jump', label: 'Jump / interact' },
    { id: 'dodge', label: 'Dodge' },
    { id: 'crouch', label: 'Crouch (hold, in a fight)' },
    { id: 'attack', label: 'Punch' },
    { id: 'heavy', label: 'Heavy Attack (once earned)' },
    { id: 'potion', label: 'Quick-deploy slot 2 (in a fight)' },
    { id: 'veil', label: 'Quick-deploy slot 1 (in a fight)' },
    { id: 'inventory', label: 'Inventory (backpack)' }
];
// V10.69: Scarlett's agreed scheme (14 Dec): Potion and Veil get a key each (1 and 2) instead of sharing K.
// In a fight, S (Move down) also crouches, as well as C - see js/game.js.
export const DEFAULTS = { up: 'w', down: 's', left: 'a', right: 'd', jump: ' ', dodge: 'r', crouch: 'c', attack: 'x', heavy: 'z', potion: 'p', veil: 'k', inventory: 'y' };   // V11.15: quick slot 1 = K (veil to start with), quick slot 2 = P (potion to start with); the player moves items between them in the backpack
const ARROWS = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right' };
const RESERVED = new Set(['o', 'escape', 'tab', 'enter', '`', 'f5', 'f11', 'f12', 'meta', 'control', 'alt', 'shift', 'capslock']);

let map = { ...DEFAULTS };
try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') {
        const merged = { ...DEFAULTS };
        for (const a of ACTIONS) if (typeof saved[a.id] === 'string' && saved[a.id]) merged[a.id] = saved[a.id];
        if (merged.veil === '2') merged.veil = DEFAULTS.veil;   // V11.15: the veil key moved from 2 to K (Scarlett)
        if (merged.potion === '1') merged.potion = DEFAULTS.potion;   // V10.88: the potion moved from 1 to P (Scarlett); saved copies of the old default follow it
        // keep only if no key is used twice
        if (new Set(Object.values(merged)).size === ACTIONS.length) map = merged;
    }
} catch (e) {}

function persist() { try { localStorage.setItem(KEY, JSON.stringify(map)); } catch (e) {} }
export function getBindings() { return { ...map }; }
export function isDefault() { return ACTIONS.every(a => map[a.id] === DEFAULTS[a.id]); }
export function actionForKey(key) {
    const k = String(key || '').toLowerCase();
    for (const a of ACTIONS) if (map[a.id] === k) return a.id;
    return ARROWS[k] || null;
}
/* Give `action` the key `key`. If another action already uses it, the two swap keys. Returns false for keys we don't allow. */
export function setBinding(action, key) {
    const k = String(key || '').toLowerCase();
    if (!ACTIONS.some(a => a.id === action) || !k || RESERVED.has(k) || k.length > 1 && !/^(f\d{1,2}|arrow\w+|backspace|delete|insert|home|end|pageup|pagedown)$/.test(k)) return false;
    if (k.startsWith('arrow')) return false;       // arrows are always movement
    const other = ACTIONS.find(a => a.id !== action && map[a.id] === k);
    if (other) map[other.id] = map[action];
    map[action] = k;
    persist(); return true;
}
/* Drag and drop: swap the keys of two actions. */
export function swapBindings(a, b) {
    if (a === b || !(a in map) || !(b in map)) return;
    const t = map[a]; map[a] = map[b]; map[b] = t; persist();
}
export function resetBindings() { map = { ...DEFAULTS }; persist(); }
export function keyLabel(key) {
    const k = String(key || '');
    if (k === ' ') return 'SPACE';
    return k.length === 1 ? k.toUpperCase() : k.toUpperCase();
}

/* ---- V9.80: controller buttons (Gamepad API "standard" numbering) ---- */
/* V10.16: rebuilt per Scarlett's finalised layout.
   V10.50: Move is the left stick only now - the D-pad is freed up entirely (Tom's Journal uses
   LB/RB to turn pages, fixed/not rebindable, same as Start). Heavy Attack gets its own button
   (LB by default) instead of hold-Y. Veil and the Potion quick-deploy share one button (R3)
   instead of Potion using D-pad Up, matching the keyboard side. */
/* V10.69: Scarlett's agreed controller layout (14 Dec), close to The Last of Us:
   A jump, X punch, Y heavy, B dodge, hold LB crouch, D-pad up potion, D-pad down veil / special.
   LT / RT stay free for the bow (Level 3). Start, View and the journal's LB / RB page turning are unchanged. */
const PAD_KEY = 'goodbyeGothPad_v2';   // V10.69: new name, so everyone starts on the new layout
export const PAD_ACTIONS = ['jump', 'crouch', 'dodge', 'attack', 'heavy', 'potion', 'veil', 'inventory'];
export const PAD_DEFAULTS = { jump: 0, dodge: 1, attack: 2, heavy: 3, crouch: 4, potion: 13, veil: 12, inventory: 8 };   // V11.15: D-pad up = quick slot 1 (veil to start with), D-pad down = quick slot 2 (potion to start with)
export const PAD_NAMES = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'VIEW', 9: 'START', 10: 'L3 (left stick click)', 11: 'R3 (right stick click)', 12: 'D-PAD UP', 13: 'D-PAD DOWN', 14: 'D-PAD LEFT', 15: 'D-PAD RIGHT' };
export const PAD_ALLOWED = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15];     // Start stays fixed (Settings / skip)
let padMap = { ...PAD_DEFAULTS };
try {
    const saved = JSON.parse(localStorage.getItem(PAD_KEY) || 'null');
    if (saved && typeof saved === 'object') {
        const merged = { ...PAD_DEFAULTS };
        for (const a of PAD_ACTIONS) if (PAD_ALLOWED.includes(saved[a])) merged[a] = saved[a];
        if (saved.potion === 12 && saved.veil === 13) { merged.potion = PAD_DEFAULTS.potion; merged.veil = PAD_DEFAULTS.veil; }   // V11.15: old default (potion up, veil down) follows the new quick-slot order
        if (new Set(Object.values(merged)).size === PAD_ACTIONS.length) padMap = merged;
    }
} catch (e) {}
function persistPad() { try { localStorage.setItem(PAD_KEY, JSON.stringify(padMap)); } catch (e) {} }
export function getPadBindings() { return { ...padMap }; }
export function isPadDefault() { return PAD_ACTIONS.every(a => padMap[a] === PAD_DEFAULTS[a]); }
export function padLabel(i) { return PAD_NAMES[i] || ('BTN ' + i); }
/* Give `action` the button `btn`; if another action has it, the two swap. */
export function setPadBinding(action, btn) {
    if (!PAD_ACTIONS.includes(action) || !PAD_ALLOWED.includes(btn)) return false;
    const other = PAD_ACTIONS.find(a => a !== action && padMap[a] === btn);
    if (other) padMap[other] = padMap[action];
    padMap[action] = btn; persistPad(); return true;
}
export function resetPad() { padMap = { ...PAD_DEFAULTS }; persistPad(); }

/* On-screen prompts: show the keyboard key, or the controller button once a controller is being used. */
let padOn = false;
const EXTRA = { move: ['WASD / ARROWS', 'LEFT STICK'], settings: ['O', 'START'], interact: ['LEFT CLICK / ENTER', 'A'] };
export function actionHint(act) {
    if (EXTRA[act]) return EXTRA[act][padOn ? 1 : 0];
    if (padOn && PAD_ACTIONS.includes(act)) return padLabel(padMap[act]);
    return keyLabel(map[act]);
}
export function hintHTML(act) { return '<span class="gg-hint" data-act="' + act + '">' + actionHint(act) + '</span>'; }
export function refreshHints() { document.querySelectorAll('.gg-hint').forEach(e => { e.textContent = actionHint(e.dataset.act); }); }
export function setUsingPad(v) { v = !!v; if (padOn === v) return; padOn = v; refreshHints(); }
export function isUsingPad() { return padOn; }

/* ---- V10.70: controls are introduced one at a time, as the player first needs them ----
   Settings > Controls only lists the ones already introduced, so nothing later in the game is
   spoiled. Map basics are always there; the rest unlock when the game teaches them:
   punch / dodge at the first fight, Heavy at its reward screen, crouch at Patricia's "Get Down",
   potion in Patricia's pre-fight scene, veil from her chest. A New Game starts the list again. */
const ALWAYS = ['up', 'down', 'left', 'right', 'jump', 'inventory'];
// V11.85: the unlocked list belongs to the ACTIVE SAVE SLOT now (see saves.js). It is re-read whenever the active slot changes.
let unlocked = new Set(), unlockedFor = -1;
function sync() { const n = getActiveSlot(); if (n !== unlockedFor) { unlockedFor = n; unlocked = new Set(readUnlocks()); } }
export function isUnlocked(id) { sync(); return ALWAYS.includes(id) || unlocked.has(id); }
export function unlockControl(...ids) {
    sync();
    let changed = false;
    for (const id of ids) if (!isUnlocked(id)) { unlocked.add(id); changed = true; }
    if (changed) writeUnlocks([...unlocked]);
}
export function resetUnlocks() { unlocked = new Set(); unlockedFor = getActiveSlot(); writeUnlocks([]); }   // V11.85: only the active slot
