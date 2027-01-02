/* Goodbye Goth - FIGHT TUNING PANEL (test tool, opened from the Option-key cheat popup or by typing the code "tune").
   Four sliders per enemy: animation speed, enemy speed, damage and warning time. 100% everywhere = the fight exactly as built.

   How it works: every enemy runs on "enemy time". At 100% enemy time is the same as the game clock. The sliders make it run
   faster or slower, so each attack keeps its shape (the hit still lands on the right picture) and only its pace changes.
   The fight screen (level1.js) calls the few functions on `tuning`. No enemy file needs to know about any of this, so a new
   enemy gets its sliders automatically. Numbers are kept in this browser only: they never change the game for anyone else. */
const STORE = 'gg_fight_tuning_v1';
export const SLIDERS = [
    { key: 'anim', label: 'Animation speed', hint: 'attacks, recovery and pauses', min: 50, max: 200 },
    { key: 'speed', label: 'Enemy speed', hint: 'walking, lunging, things she throws', min: 50, max: 200 },
    { key: 'damage', label: 'Damage', hint: 'how hard she hits Olly', min: 25, max: 200 },
    { key: 'warn', label: 'Warning time', hint: 'how long the ring shows', min: 50, max: 200 }
];
const NAMES = {
    shambler: 'Zombie Goth', chain: 'Chain Goth (Level 1)', patricia: 'Patricia', chain2: 'Chain Goth (Level 2)', devilsfingers: "Devil's Fingers",
    cfg: 'Sophia', firegoth: 'Fire Goth', icegoth: 'Ice Goth', fireice: 'Fire Goth + Ice Goth', soulzombie: 'Soul Vault Zombie Goth', arabella: 'Arabella', ginger: 'Ginger (Pink Princess)', russianbot: 'Russian Bot Goth', phonezombie: 'iPhone Zombie Goth', tiktok: 'TikTok Goth'
};
// 2 Jan (Scarlett: "most of the animations feel too slow"): how much faster than first built each fight runs at 100%: [everything, while a warning ring shows].
// On trial in three fights. Put an enemy's name in here to speed hers up too.
const PACE = { firegoth: [1.3, 1.15], arabella: [1.3, 1.15], ginger: [1.3, 1.15] };
const DEFAULTS = { anim: 100, speed: 100, damage: 100, warn: 100 };

// ---- the saved numbers: { enemyId: { anim, speed, damage, warn } }, only for enemies that were changed ----
let saved = {};
function clean(raw) {   // never trust what is in storage: unknown keys are dropped and every number is kept inside its slider's range
    const out = {};
    if (raw && typeof raw === 'object') for (const id of Object.keys(raw)) {
        const v = { ...DEFAULTS };
        for (const s of SLIDERS) { const n = Number(raw[id]?.[s.key]); if (Number.isFinite(n) && n > 0) v[s.key] = Math.max(s.min, Math.min(s.max, Math.round(n))); }
        if (isChanged(v)) out[id] = v;
    }
    return out;
}
function isChanged(v) { return SLIDERS.some(s => v[s.key] !== 100); }
try { saved = clean(JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (e) {}
function store() { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) {} }
const valuesFor = id => saved[id] || DEFAULTS;

// ---- the fight side ----
let fightId = null;       // which enemy Olly is fighting (null = nobody to tune)
let rate = 1;             // how fast enemy time runs right now (1 = normal)
let last = 0, off = 0;    // last frame's game time, and how far enemy time has run ahead of (+) or behind (-) the game clock
let ringSeen = false;     // was a warning ring drawn on the last frame?
let damageCarry = 0;      // the part of a hit lost to rounding, added to the next one, so 110% really is 110% over a fight
let lastTickReal = -1e9;

export const tuning = {
    // a fight starts (or, with null, a scene that has no enemy in it)
    enter(id, name, now) {
        fightId = id || null; rate = 1; off = 0; last = now; ringSeen = false; damageCarry = 0;
        if (id && !NAMES[id]) NAMES[id] = name || id;
        if (id) showEnemy(id);
    },
    // called by the ring drawing: an unfinished ring means "this is the warning"
    ring(progress, active) { if (!active && progress < 1) ringSeen = true; },
    // once per frame. hold = leave enemy time alone (countdowns, cutscenes, deaths). Returns how far enemy time gained on the game clock (ms) and the enemy's own frame time (s)
    tick(now, dt, hold) {
        const gained = (rate - 1) * Math.max(0, now - last), v = valuesFor(fightId), enemyDt = dt * rate;
        const pace = PACE[fightId] || [1, 1];
        off += gained; last = now; lastTickReal = performance.now();
        rate = hold || !fightId ? 1 : ringSeen ? 100 / v.warn * pace[1] : v.anim / 100 * pace[0];
        ringSeen = false;
        return { gained: hold ? 0 : gained, dt: enemyDt, moveDt: hold || !fightId ? enemyDt : enemyDt * v.speed / 100 };
    },
    offset(now) { return off + (rate - 1) * Math.max(0, now - last); },   // add this to the game clock to get enemy time
    realMs(ms) { return ms / rate; },                                      // a length in enemy time, in game-clock ms
    damage(d) {
        const k = fightId ? valuesFor(fightId).damage : 100;
        if (k === 100) return d;
        const want = d * k / 100 + damageCarry, whole = Math.max(0, Math.round(want));
        damageCarry = want - whole;
        return whole;
    }
};
const fighting = () => !!fightId && performance.now() - lastTickReal < 400;

// ---- the panel ----
const CSS = `
.gg-tune{position:fixed;left:236px;right:332px;top:12px;margin:0 auto;z-index:19990;max-width:860px;min-width:300px;box-sizing:border-box;background:rgba(23,16,28,.93);border:1px solid #e787ad;border-radius:14px;padding:10px 12px;
  font:12px system-ui,sans-serif;color:#f6eaf0;display:none;box-shadow:0 0 24px rgba(0,0,0,.6);max-height:calc(100vh - 24px);overflow-y:auto}
.gg-tune.open{display:block}
.gg-tune header{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.gg-tune h3{margin:0 4px 0 0;font:700 13px Georgia,serif;letter-spacing:.12em;color:#e787ad}
.gg-tune select{flex:1 1 150px;min-width:0;padding:6px 8px;border-radius:9px;border:1px solid rgba(239,183,201,.45);background:#0d0810;color:#fff;font:700 13px system-ui,sans-serif}
.gg-tune .rows{display:grid;grid-template-columns:repeat(auto-fit,minmax(108px,1fr));gap:8px 14px;margin:8px 0 0}
.gg-tune .row label{display:flex;justify-content:space-between;font-weight:700}
.gg-tune .row output{color:#ffd2e2}
.gg-tune .row.changed output{color:#ffcf5c}
.gg-tune .row small{display:block;opacity:.7;font-size:11px}
.gg-tune input[type=range]{width:100%;margin:3px 0 0;accent-color:#e787ad;cursor:pointer}
.gg-tune button{min-height:0;margin:0;padding:7px 8px;border-radius:9px;border:1px solid rgba(239,183,201,.45);background:#2a1a30;color:#f6eaf0;font:700 12px system-ui,sans-serif;cursor:pointer}
.gg-tune button:hover,.gg-tune button:focus-visible{background:#402040}
.gg-tune .main{background:#7a2f55}
.gg-tune textarea{display:none;width:100%;box-sizing:border-box;height:74px;margin:8px 0 0;border-radius:9px;border:1px solid #e787ad;background:#0d0810;color:#fff;font:12px system-ui,sans-serif}
.gg-tune textarea.show{display:block}
.gg-tune p{margin:6px 0 0;font-size:11px;color:#ffd2e2}
.gg-tune p:empty{display:none}
.gg-tune-badge{position:fixed;left:14px;bottom:8px;z-index:19990;background:rgba(122,47,85,.92);color:#fff;padding:3px 12px;border-radius:12px;font:700 12px system-ui,sans-serif;letter-spacing:.08em;display:none;pointer-events:none}
`;
let panel = null, badge = null, shownId = 'shambler';
const $ = q => panel.querySelector(q);

function build() {
    if (panel) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    badge = document.createElement('div'); badge.className = 'gg-tune-badge'; badge.textContent = 'TUNED FIGHT'; document.body.appendChild(badge);
    panel = document.createElement('div'); panel.className = 'gg-tune'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Fight tuning');
    panel.innerHTML = `<header><h3>FIGHT TUNING</h3><select aria-label="Enemy to tune"></select>
        <button type="button" class="main" data-do="copy">Copy my numbers</button><button type="button" data-do="reset">Reset this enemy</button>
        <button type="button" data-do="resetAll">Reset all</button><button type="button" data-do="close" aria-label="Close fight tuning">Close</button></header>
      <div class="rows">${SLIDERS.map(s => `<div class="row" data-key="${s.key}"><label for="gg-tune-${s.key}"><span>${s.label}</span><output></output></label>
        <input id="gg-tune-${s.key}" type="range" min="${s.min}" max="${s.max}" step="5"><small>${s.hint}</small></div>`).join('')}</div>
      <textarea readonly aria-label="Your numbers"></textarea><p role="status"></p>`;
    document.body.appendChild(panel);
    // Clicks and keys used on the panel stay on the panel, so dragging a slider never throws a punch. Option (Alt) is let through: it opens the cheat popup.
    for (const t of ['keydown', 'keyup', 'pointerdown', 'mousedown'])
        panel.addEventListener(t, e => { if (e.key === 'Alt') return; if (t === 'keydown' && e.key === 'Escape') document.activeElement?.blur(); e.stopPropagation(); });
    // After a mouse click or drag the keyboard goes straight back to Olly. Someone using Tab and the arrow keys keeps their place (Escape gives it back).
    panel.addEventListener('pointerup', e => { if (e.target.matches('input,button')) setTimeout(() => { const f = document.activeElement; if (panel.contains(f) && f.matches('input,button')) f.blur(); }, 0); });
    $('select').addEventListener('change', e => { shownId = e.target.value; render(); e.target.blur(); });
    for (const s of SLIDERS) $(`#gg-tune-${s.key}`).addEventListener('input', e => {
        const v = { ...valuesFor(shownId), [s.key]: +e.target.value };
        if (isChanged(v)) saved[shownId] = v; else delete saved[shownId];
        store(); render();
    });
    panel.addEventListener('click', e => {
        const act = e.target.closest('button')?.dataset.do;
        if (act === 'close') toggleTuning(false);
        else if (act === 'copy') copyNumbers();
        else if (act === 'reset') { delete saved[shownId]; store(); render(); say(`${NAMES[shownId]} is back to 100%.`); }
        else if (act === 'resetAll') { saved = {}; store(); render(); say('Every enemy is back to 100%.'); }
    });
    setInterval(() => { badge.style.display = fighting() && saved[fightId] && !panel.classList.contains('open') ? 'block' : 'none'; }, 300);
    render();
}
function say(t) { $('p').textContent = t; }
function showEnemy(id) { shownId = id; build(); render(); }
function render() {
    const v = valuesFor(shownId), sel = $('select');
    sel.replaceChildren(...Object.keys(NAMES).map(id => { const o = document.createElement('option'); o.value = id; o.textContent = NAMES[id] + (saved[id] ? ' *' : ''); return o; }));
    sel.value = shownId;
    for (const s of SLIDERS) {
        const row = $(`.row[data-key="${s.key}"]`);
        row.querySelector('input').value = v[s.key]; row.querySelector('output').textContent = v[s.key] + '%'; row.classList.toggle('changed', v[s.key] !== 100);
    }
    $('textarea').classList.remove('show'); say('');
}
export function tuningText() {   // the text "Copy my numbers" copies: only the enemies that were changed
    const ids = Object.keys(saved), ver = document.getElementById('gg-ver')?.textContent || '';
    if (!ids.length) return `FIGHT TUNING ${ver}\nNothing changed: every enemy is at 100%.`;
    return `FIGHT TUNING ${ver} (100% = as built)\n` + ids.map(id => `${NAMES[id] || id}: ` + SLIDERS.map(s => `${s.label.toLowerCase()} ${saved[id][s.key]}%`).join(', ')).join('\n');
}
async function copyNumbers() {
    const text = tuningText();
    try { await navigator.clipboard.writeText(text); say('Copied. Paste it to Claude.'); }
    catch (e) {   // the browser refused: show the text, already selected, so Cmd+C works
        const box = $('textarea'); box.value = text; box.classList.add('show'); box.focus(); box.select();
        say('Press Cmd+C (Ctrl+C) to copy this.');
    }
}
export function toggleTuning(force) {
    build();
    const open = force === undefined ? !panel.classList.contains('open') : force;
    if (open) { if (fighting()) shownId = fightId; render(); }
    panel.classList.toggle('open', open);
    return open;
}
