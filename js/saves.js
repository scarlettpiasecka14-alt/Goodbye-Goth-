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
