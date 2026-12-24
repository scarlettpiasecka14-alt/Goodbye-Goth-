/* Goodbye Goth V9.31 - save slots. The slot you are playing in is auto-saved.
   V11.22: five slots, and each slot can also hold SAVE POINTS (up to 10) so you can go back to an earlier moment.
   The old single save of a slot is still the slot's "latest" autosave, exactly where it always was, so nothing
   made before V11.22 needs converting. Save points live next to it under their own key. */
export const SLOT_COUNT = 5;
export const MAX_POINTS = 10;
const ACTIVE_KEY = 'goodbyeGothActiveSlot_v1';
const LEGACY_KEY = 'goodbyeGothSave_v6';          // the single save used before V9.31
const slotKey = n => `goodbyeGothSave_slot${n}`;
const pointsKey = n => `goodbyeGothPoints_slot${n}`;   // V11.22: the save points of slot n, newest first
const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
// An old single-slot save becomes slot 1 (only if slot 1 is empty), so nobody loses progress.
(function migrate() {
    const old = ls.get(LEGACY_KEY);
    if (old && !ls.get(slotKey(1))) { ls.set(slotKey(1), old); ls.set(ACTIVE_KEY, '1'); }
})();
export function getActiveSlot() { const n = parseInt(ls.get(ACTIVE_KEY), 10); return n >= 1 && n <= SLOT_COUNT ? n : 1; }
export function setActiveSlot(n) { ls.set(ACTIVE_KEY, String(n)); }
export function activeKey() { return slotKey(getActiveSlot()); }
export function readSlot(n) { try { const r = ls.get(slotKey(n)); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
export function clearSlot(n) { ls.del(slotKey(n)); ls.del(pointsKey(n)); }   // V11.22: starting over also forgets the slot's save points
export function slotSummary(n) {
    const s = readSlot(n);
    if (!s) return null;
    const when = s.savedAt ? new Date(s.savedAt) : null;
    return { level: s.level >= 1 ? s.level : 1, points: readPoints(n).length, hp: s.hp, maxHp: s.maxHp, kills: s.kills || 0, when: when && !isNaN(when) ? when.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '' };
}
export function anySave() { for (let i = 1; i <= SLOT_COUNT; i++) if (readSlot(i)) return true; return false; }

// ---- V11.22: save points ----------------------------------------------------------------------
// A save point is a full copy of a save (the same object saveGame() writes) plus a label. Newest first.
export function readPoints(n) {
    try { const a = JSON.parse(ls.get(pointsKey(n)) || '[]'); return Array.isArray(a) ? a.filter(p => p && p.id && p.state) : []; } catch (e) { return []; }
}
function writePoints(n, list) {
    let l = list.slice(0, MAX_POINTS);
    while (l.length && !ls.set(pointsKey(n), JSON.stringify(l))) l = l.slice(0, -1);   // browser storage full: drop the oldest until it fits
    return l.length > 0 || list.length === 0;
}
// kind: 'manual' (the player pressed Save Point) or 'before' (the game kept the latest progress before going back).
export function addPoint(n, state, kind = 'manual') {
    if (!state) return false;
    const p = { id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), kind, savedAt: state.savedAt || new Date().toISOString(), level: state.level >= 1 ? state.level : 1, state };
    return writePoints(n, [p, ...readPoints(n)]);
}
export function pointLabel(p) {
    const d = p.savedAt ? new Date(p.savedAt) : null;
    const when = d && !isNaN(d) ? d.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
    return `Level ${p.level || 1}${when ? ' · ' + when : ''}${p.kind === 'before' ? ' · kept when you went back' : ''}`;
}
// Go back to a save point: it becomes the slot's latest save. The progress you were about to leave behind is
// kept as a new save point first, so going back can never lose anything.
export function loadPoint(n, id) {
    const p = readPoints(n).find(q => q.id === id);
    if (!p) return false;
    const cur = readSlot(n);
    if (cur && cur.savedAt !== p.state.savedAt && !readPoints(n).some(q => q.state.savedAt === cur.savedAt)) addPoint(n, cur, 'before');
    return ls.set(slotKey(n), JSON.stringify(p.state));
}

// ---- V11.85: tutorial progress and unlocked controls, kept PER SAVE SLOT ----------------------------
// Before, "which tutorials has the player seen" and "which controls are unlocked" lived in ONE shared place for all five slots, so
// starting a New Game in any slot wiped them for every other slot (that is why Level 2 showed every tutorial again). Now each slot has its own
// copy, next to its save. The first time a slot that already has a save is asked, its copy is seeded from the old shared one (and, if it is
// already in Level 2 or later, with the Level 1 lessons it must have finished), so nobody who has played already is made to repeat anything.
const LEGACY_TUT = 'goodbyeGothRingTutorial_v1', LEGACY_UNLOCK = 'goodbyeGothControlsUnlocked_v1';
const tutKey = n => `goodbyeGothTutorials_slot${n}`;
const unlockKey = n => `goodbyeGothUnlocks_slot${n}`;
const L1_LESSONS = ['pink', 'red', 'duck', 'zgWarmup', 'zgTutorial', 'coachCrouch'];       // everything Level 1 teaches that Level 2 must not repeat
const L1_CONTROLS = ['attack', 'dodge', 'heavy', 'crouch', 'potion', 'veil'];
function readJson(k, fallback) { try { const r = ls.get(k); return r ? JSON.parse(r) : fallback; } catch (e) { return fallback; } }
export function readTutorial() {
    const n = getActiveSlot(), raw = ls.get(tutKey(n));
    if (raw) { try { return JSON.parse(raw) || {}; } catch (e) { return {}; } }
    const o = {}, sv = readSlot(n);
    if (sv) {
        Object.assign(o, readJson(LEGACY_TUT, {}));
        if (sv.level >= 2) for (const k of L1_LESSONS) o[k] = 1;
        ls.set(tutKey(n), JSON.stringify(o));
    }
    return o;
}
export function writeTutorial(o) { ls.set(tutKey(getActiveSlot()), JSON.stringify(o)); }
export function markTutorial(k) { const o = readTutorial(); o[k] = 1; writeTutorial(o); }
export function resetTutorials(n = getActiveSlot()) { ls.set(tutKey(n), '{}'); ls.set(unlockKey(n), '[]'); }   // a New Game in slot n: only that slot starts its lessons again
export function readUnlocks() {
    const n = getActiveSlot(), raw = ls.get(unlockKey(n));
    if (raw) { try { return JSON.parse(raw) || []; } catch (e) { return []; } }
    const sv = readSlot(n), a = [];
    if (sv) { a.push(...readJson(LEGACY_UNLOCK, [])); if (sv.level >= 2) a.push(...L1_CONTROLS); ls.set(unlockKey(n), JSON.stringify([...new Set(a)])); }
    return [...new Set(a)];
}
export function writeUnlocks(list) { ls.set(unlockKey(getActiveSlot()), JSON.stringify(list)); }
