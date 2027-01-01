/* Goodbye Goth - test cheats. Tap the Option key (Alt on Windows), or press Cmd+S (Ctrl+S), to open the panel, then type a code and press Enter. Meant for testing, not for the story.
   The level hands us its hooks through level.cheat. */
import { resetTutorials } from './saves.js?v=12310';   // tutorials are remembered per save slot
import { toggleTuning } from './fight-tuning.js?v=12310';
let panel, hooks = null, badge, godOn = false;
const CSS = `
.gg-cheat{position:fixed;right:14px;bottom:14px;z-index:20000;width:300px;background:#17101c;border:1px solid #e787ad;border-radius:14px;padding:12px 14px;
  font:13px system-ui,sans-serif;color:#f6eaf0;display:none;box-shadow:0 0 24px rgba(0,0,0,.6)}
.gg-cheat.open{display:block}
.gg-cheat{max-height:calc(100vh - 28px);overflow-y:auto;width:340px}
.gg-cheat .gg-cheat-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0 8px}
.gg-cheat .gg-cheat-grid button{margin:0;padding:7px 8px;font-size:12px}
.gg-cheat h4{margin:10px 0 2px;font:700 11px system-ui,sans-serif;letter-spacing:.08em;color:#e787ad;text-transform:uppercase}
.gg-cheat h3{margin:0 0 8px;font:700 13px Georgia,serif;letter-spacing:.14em;color:#e787ad}
.gg-cheat button{display:block;width:100%;margin:6px 0;padding:8px 10px;border-radius:9px;border:1px solid rgba(239,183,201,.45);background:#2a1a30;color:#f6eaf0;
  font:700 13px system-ui,sans-serif;text-align:left;cursor:pointer}
.gg-cheat button:hover,.gg-cheat button:focus-visible{background:#402040}
.gg-cheat button.on{background:#7a2f55}
.gg-cheat input{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:9px;border:1px solid #e787ad;background:#0d0810;color:#fff;font:14px system-ui,sans-serif;margin:0 0 4px}
.gg-cheat .gg-cheat-out{min-height:16px;margin:2px 0 6px;font-size:12px;color:#ffd2e2}
.gg-cheat p{margin:6px 0 0;opacity:.65;font-size:11px}
.gg-cheat-badge{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:20000;background:rgba(122,47,85,.92);color:#fff;padding:3px 12px;border-radius:12px;
  font:700 12px system-ui,sans-serif;letter-spacing:.08em;display:none;pointer-events:none}
`;
export function registerCheats(h) { hooks = h; }
// V11.72: THE CHEAT MENU. Settings (O) > CHEATS builds its buttons from this list, so adding a
// button for something new = adding ONE line here. `code` is any code that runCode() below understands.
// To make a brand-new code, add it to runCode() and give it a line here. Fights also need a line in
// FIGHT_LEVELS (which level's map the fight lives on) so the menu can jump there first.
export const CHEAT_MENU = [
    { title: 'Fight tuning', items: [ { label: 'Speed, damage and warning sliders', code: 'tune' } ] },
    { title: 'Jump to a level', items: [
        { label: 'Level 1', code: 'go level 1' }, { label: 'Level 2', code: 'go level 2' }, { label: 'Level 3', code: 'go level 3' }, { label: 'Level 4', code: 'go level 4' }, { label: 'Level 5 (map only)', code: 'go level 5' }, { label: 'Level 6 (fairground)', code: 'go level 6' },
        { label: 'End-of-Level-1 screen', code: 'level2' } ] },
    { title: 'Start a fight (jumps to the right level first)', items: [
        { label: 'Zombie Goth', code: 'zombie goth' }, { label: 'Chain Goth', code: 'chain goth' }, { label: 'Patricia', code: 'patricia' }, { label: 'Patricia (skip her speech)', code: 'patricia skip' },
        { label: "Devil's Fingers", code: 'devils fingers' }, { label: 'Sophia', code: 'sophia' },
        { label: 'Arabella (Level 3 boss)', code: 'arabella' }, { label: 'Fire Goth', code: 'fire goth' }, { label: 'Ice Goth (Level 4)', code: 'ice goth' }, { label: 'Fire Goth and Ice Goth together (Level 4)', code: 'fire and ice' }, { label: 'Ginger, the Pink Princess Goth (Level 4 boss)', code: 'ginger' }, { label: 'The TikTok Goth (Level 5 boss)', code: 'tiktok' }, { label: 'Soul Vault Zombie Goth', code: 'soul zombie' } ] },
    { title: 'End the current fight', items: [ { label: 'Win it now', code: 'win' }, { label: 'Lose it (knock Olly out)', code: 'loss' } ] },
    { title: 'Olly', items: [ { label: 'Refill HP', code: 'heal' }, { label: 'Unlock Heavy Attack', code: 'heavy' }, { label: "Arabella's rewards (fury, horn, vial)", code: 'arabella gifts' } ] },
    { title: 'Level 2 and 3 shortcuts', items: [
        { label: 'Play Find the Princess', code: 'mushrooms' }, { label: 'Mark Find the Princess done', code: 'find princess' },
        { label: "Tom's journal", code: 'tom' }, { label: 'Princess Question', code: 'question' }, { label: 'Finish level + get key/pendant', code: 'pendant' } ] },
    { title: 'Level 3 Vault of Souls', items: [
        { label: 'Collect all 3 vault clues', code: 'vault clues' }, { label: 'Go to the vault door (guard beaten)', code: 'vault door' }, { label: 'Go to the Corridor', code: 'corridor' },
        { label: 'Open the prison of souls', code: 'vault prison' }, { label: 'Free the souls (in the Soul Room)', code: 'vault release' }, { label: 'Give me the Soul Turner', code: 'soul turner' } ] },
    { title: 'Level 3 cutscene', items: [ { label: 'Watch the Arabella cutscene (then her fight)', code: 'arabella cutscene' } ] },
    { title: 'Level 4 (jumps there first)', items: [
        { label: 'Play 100 Kisses', code: 'kisses' }, { label: 'Princess Question', code: 'candyland question' }, { label: 'The Last Waltz (music box)', code: 'last waltz' },
        { label: 'Everything done + syrup, on the dock', code: 'syrup' }, { label: 'Boss card', code: 'pink princess' } ] },
    { title: 'Level 5 (jumps there first)', items: [ { label: 'The Lens of Desire (magic camera)', code: 'lens of desire' }, { label: 'Play The Perfect Photo', code: 'perfect photo' }, { label: 'Princess Question', code: 'ring question' }, { label: 'Russian Bot Goth (garden)', code: 'russian bot' }, { label: 'Russian Bot Goth: straight to her fight', code: 'russian fight' }, { label: 'iPhone Zombie Goth (filming room)', code: 'phone zombie' }, { label: 'iPhone Zombie Goth: straight to her fight', code: 'phone fight' } ] },
    { title: 'Level 6 (jumps there first)', items: [ { label: 'Fairground', code: 'room fairground' }, { label: 'Arcade', code: 'room arcade' }, { label: 'Back room (gate)', code: 'room gate' }, { label: 'Joystick in the bag, at the gate', code: 'joystick' }, { label: 'Princess Question', code: 'date question' }, { label: 'Spinning tunnel', code: 'room tunnel' }, { label: 'Clown room', code: 'room clowns' }, { label: 'Hall of mirrors', code: 'room mirrors' }, { label: 'See-saw room', code: 'room seesaw' }, { label: 'Finish this funhouse room', code: 'finish room' }, { label: 'Give me the extra life rune', code: 'clown rune' } ] },
    { title: 'Tutorials and intros', items: [
        { label: 'Show combat tutorial again', code: 'tutorial' }, { label: 'ZG 3-2-1: new', code: 'intro new' }, { label: 'ZG 3-2-1: old', code: 'intro old' }, { label: 'ZG 3-2-1: random', code: 'intro random' } ] },
];
// Which level's map each fight lives on (first number = where we jump if you are somewhere else).
const FIGHT_LEVELS = { zombie: [1], chain: [1, 2], patricia: [1], df: [2], sophia: [2], firegoth: [3], icegoth: [4], fireice: [4], soulzombie: [3], arabella: [3], ginger: [4], russianbot: [5], phonezombie: [5], tiktok: [5] };
export function runCheat(code) { return runCode(code); }
export function cheatGodState() { return !!hooks?.isGod?.(); }
export function setCheatGod(v) { hooks?.setGod?.(!!v); sync?.(); return cheatGodState(); }

function sync() {
    if (!panel) return;
    godOn = !!hooks?.isGod();
    panel.querySelector('#gg-cheat-god').classList.toggle('on', godOn);
    panel.querySelector('#gg-cheat-god').textContent = godOn ? 'No damage: ON' : 'No damage: OFF';
    badge.style.display = godOn ? 'block' : 'none';
    badge.textContent = 'CHEAT: NO DAMAGE';
}
export function initCheats() {
    if (panel) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    badge = document.createElement('div'); badge.className = 'gg-cheat-badge'; document.body.appendChild(badge);
    panel = document.createElement('div'); panel.className = 'gg-cheat'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Test cheats');
    panel.innerHTML = `<h3>TEST CHEATS</h3>
      <input id="gg-cheat-cmd" type="text" autocomplete="off" spellcheck="false" placeholder="type a code, then Enter (help)">
      <div class="gg-cheat-out" id="gg-cheat-out"></div>
      <button id="gg-cheat-god" type="button"></button>
      <button id="gg-cheat-win" type="button">Skip this fight (win now)</button>
      <button id="gg-cheat-hp" type="button">Refill Olly's HP</button>
      <button id="gg-cheat-heavy" type="button">Unlock Heavy Attack</button>
      <div id="gg-cheat-menu"></div>
      <button id="gg-cheat-close" type="button">Close (or tap Option)</button>
      <p>Tap the <b>Option</b> key (Alt) to open / close this panel (Cmd+S also works). Type <b>help</b> for the list of codes.</p>`;
    document.body.appendChild(panel);
    for (const t of ['keydown', 'keyup', 'pointerdown', 'mousedown'])
        panel.addEventListener(t, e => { if (t === 'keydown' && (e.key === 'Escape' || e.key === 'Alt')) { if (e.key === 'Alt') return void e.stopPropagation(); toggle(false); } e.stopPropagation(); });
    panel.querySelector('#gg-cheat-god').addEventListener('click', () => { hooks?.setGod(!hooks.isGod()); sync(); });
    // V11.78: Scarlett pressed this and nothing happened, with no hint why. Now it says so (and stays open) when there is no fight to skip, and tries the pending ring pop-up case too.
    panel.querySelector('#gg-cheat-win').addEventListener('click', () => {
        const ok = !!hooks?.winFight();
        panel.querySelector('#gg-cheat-out').textContent = ok ? '' : 'There is no fight running to skip. Start one (e.g. the Fire Goth button below), or close any card first.';
        if (ok) toggle(false);
    });
    panel.querySelector('#gg-cheat-hp').addEventListener('click', () => hooks?.refillHp());
    panel.querySelector('#gg-cheat-heavy').addEventListener('click', () => hooks?.unlockHeavy());
    panel.querySelector('#gg-cheat-close').addEventListener('click', () => toggle(false));
    // V11.72: the preset buttons come from CHEAT_MENU (same list as Settings > CHEATS)
    const menuBox = panel.querySelector('#gg-cheat-menu');
    for (const g of CHEAT_MENU) {
        const h = document.createElement('h4'); h.textContent = g.title; menuBox.appendChild(h);
        const grid = document.createElement('div'); grid.className = 'gg-cheat-grid'; menuBox.appendChild(grid);
        for (const it of g.items) {
            const b = document.createElement('button'); b.type = 'button'; b.textContent = it.label;
            b.addEventListener('click', () => {
                const msg = runCode(it.code) || '';
                panel.querySelector('#gg-cheat-out').textContent = msg; sync();
                if (!/^(Unknown|Go back|Start a game|Could not|Only|You are not|Already|HP refilled|Heavy|Tutorials reset|Zombie Goth 3-2-1)/.test(msg)) toggle(false);
            });
            grid.appendChild(b);
        }
    }
    const cmd = panel.querySelector('#gg-cheat-cmd'), out = panel.querySelector('#gg-cheat-out');
    cmd.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); out.textContent = runCode(cmd.value); cmd.value = ''; sync(); } });
    // V9.96: backtick dropped - it never worked reliably for Scarlett. Tap the OPTION key (Alt on
    // Windows) on its own, or Cmd+S (Ctrl+S), to open / close the cheat box.
    let altAlone = false;
    window.addEventListener('keydown', e => { altAlone = (e.key === 'Alt' && !e.repeat); }, true);
    window.addEventListener('keyup', e => { if (e.key === 'Alt' && altAlone) { altAlone = false; e.preventDefault(); toggle(); } }, true);
    window.addEventListener('keydown', e => {
        if (e.repeat) return;
        if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 's' || e.key === 'S')) { e.preventDefault(); toggle(); }   // overrides the browser's "save page"
    }, true);
    sync();
}
function toggle(force) {
    const open = force === undefined ? !panel.classList.contains('open') : force;
    panel.classList.toggle('open', open); if (open) { sync(); panel.querySelector('#gg-cheat-cmd').focus(); }
}

const HELP = 'Codes: tune (fight sliders: speed, damage, warning time) | club (Level 3) | patricia | patricia skip | patricia win | patricia loss | chain goth | soul zombie (Level 3: the harder Soul Vault Zombie Goth) | chain win | chain loss | zombie goth | zombie win | zombie loss | win | loss | god | god off | heal | heavy | map | tutorial (show the combat tutorial and ring pop-ups again) | intro new | intro old | intro random (Zombie Goth 3-2-1 version) | level2 (jump to the end-of-Level-1 screen) | Level 2: devils fingers / df (+ win, loss) | sophia / sophia skip (works from Level 1 too: jumps to Level 2 first) (+ win, loss) | find princess (mark the mushroom game done) | mushrooms (play it) | tom | question | pendant (finish everything, get the key/pendant)';
function goLevel(n) {
    if (hooks.level?.() === n) return 'Already in Level ' + n + '.';
    const fn = hooks['titleLevel' + n] || hooks['goToLevel' + n];   // a level with a titleLevel hook shows its title card first
    return fn?.() ? 'Jumped to Level ' + n + '.' : 'Go back to the map first.';
}
function runCode(raw) {
    if (!hooks) return 'Start a game first.';
    const c = String(raw || '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!c) return '';
    // V11.72: "go level 1/2/3" (the digit matters here, so read it from the raw text before the sanitiser strips it)
    { const gl = String(raw || '').toLowerCase().match(/^\s*go\s*(?:to\s*)?level\s*([123456])\s*$/); if (gl) return goLevel(+gl[1]); }
    if (c === 'help' || c === '?') return HELP;
    if (c === 'tune' || c === 'tuning') return toggleTuning() ? 'Fight tuning panel opened (top of the screen).' : 'Fight tuning panel closed.';
    // V9.84-preview: types as "level2", but the digit gets stripped by the sanitiser
    // above (same as every other code here), so it lands here as "level".
    if (c === 'level' || c === 'level2') { return hooks.showWinScreen?.() ? 'Jumped to the end-of-Level-1 screen.' : 'Could not do that right now.'; }
    if (c === 'club' || c === 'lost souls club') return hooks.goToLevel3?.() ? 'Jumped to Level 3: The Lost Souls Club.' : 'Already in Level 3 (or not on a level map).';   // V11.40
    if (['kisses', 'candyland question', 'syrup', 'pink princess', 'last waltz'].includes(c)) {   // Level 4: hop there if we are somewhere else, then run the shortcut
        if (hooks.mode?.() !== 'map') return 'Go back to the map first.';
        if (hooks.level?.() !== 4) hooks.goToLevel4?.();
        const ok = c === 'kisses' ? hooks.playFindPrincess?.() : c === 'candyland question' ? hooks.openPrincessQuestion?.() : c === 'last waltz' ? hooks.lastWaltz?.() : hooks.level4Dock?.(c === 'pink princess');
        return ok ? 'Level 4: ' + c + '.' : 'Could not do that right now.';
    }
    if (c === 'perfect photo' || c === 'ring question') {
        if (hooks.mode?.() !== 'map') return 'Go back to the map first.';
        if (hooks.level?.() !== 5) hooks.goToLevel5?.();
        if (c === 'ring question') return hooks.openPrincessQuestion?.() ? 'Level 5: Princess Question.' : 'Could not do that right now.';
        return hooks.playFindPrincess?.() ? 'The Perfect Photo started.' : 'Could not do that right now.';
    }
    if (c === 'russian bot') {   // Level 5: hop there if we are somewhere else, then stand beside her
        if (hooks.mode?.() !== 'map') return 'Go back to the map first.';
        if (hooks.level?.() !== 5) hooks.goToLevel5?.();
        return hooks.russianBot?.() ? 'Level 5: the Russian Bot Goth.' : 'Could not do that right now.';
    }
    if (c === 'phone zombie') {   // Level 5: hop there if we are somewhere else, then stand beside her
        if (hooks.mode?.() !== 'map') return 'Go back to the map first.';
        if (hooks.level?.() !== 5) hooks.goToLevel5?.();
        return hooks.phoneZombie?.() ? 'Level 5: the iPhone Zombie Goth.' : 'Could not do that right now.';
    }
    if (c === 'lens of desire') {   // Level 5: hop there if we are somewhere else, then stand near the camera
        if (hooks.mode?.() !== 'map') return 'Go back to the map first.';
        if (hooks.level?.() !== 5) hooks.goToLevel5?.();
        return hooks.lensOfDesire?.() ? 'Walk towards the camera.' : 'Could not do that right now.';
    }
    if (c === 'vault release') return hooks.vaultRelease?.() ? 'The souls are leaving...' : 'Stand in the Soul Room first (code: vault prison).';   // V11.85
    if (c === 'vault clues') return hooks.vaultClues?.() ? 'All three vault clues collected.' : 'Only in Level 3.';   // V11.75
    if (c === 'joystick' || c === 'date question') {   // Level 6: hop there if we are somewhere else
        if (hooks.mode?.() !== 'map') return 'Go back to the map first.';
        if (hooks.level?.() !== 6) hooks.goToLevel6?.();
        return (c === 'joystick' ? hooks.joystick?.() : hooks.openPrincessQuestion?.()) ? 'Level 6: ' + c + '.' : 'Could not do that right now.';
    }
    if (c === 'finish room') return hooks.funhousePiece?.() ? 'Piece found.' : 'Only inside a funhouse room.';
    if (c === 'clown rune') return hooks.clownRune?.() ? 'You have the rune.' : 'Could not do that right now.';
    { const fr = c.match(/^room (fairground|arcade|gate|tunnel|clowns|mirrors|seesaw)$/); if (fr) { if (hooks.mode?.() !== 'map') return 'Go back to the map first.'; if (hooks.level?.() !== 6) hooks.goToLevel6?.(); return hooks.goRoom?.(fr[1]) ? 'In room: ' + fr[1] + '.' : 'Could not do that right now.'; } }   // Level 6
    { const rm = c.match(/^room (club|corridor|ritual|vault|prison|living|library|garden|filming|lift)$/); if (rm) return hooks.goRoom?.(rm[1]) ? 'In room: ' + rm[1] + '.' : 'Only on the Level 3 or Level 5 map (each has its own rooms).'; }   // V11.85
    if (c === 'corridor') return hooks.corridor?.() ? 'In the Corridor.' : 'Only in Level 3, on the map.';
    if (c === 'vault door') return hooks.vaultDoor?.() ? 'At the vault door, Zombie Goth beaten.' : 'Only in Level 3, on the map.';
    if (c === 'vault prison') return hooks.vaultPrison?.() ? 'Prison opened.' : 'Only in Level 3, on the map.';
    if (c === 'arabella cutscene') return hooks.arabellaCutscene?.() ? 'Cutscene starting...' : 'Only in Level 3, on the map.';
    if (c === 'soul turner') return hooks.giveTurner?.() ? 'The Soul Turner is in your backpack.' : 'Could not do that right now.';
    if (c === 'god' || c === 'god on') { hooks.setGod(true); return 'No damage: ON'; }
    if (c === 'god off') { hooks.setGod(false); return 'No damage: OFF'; }
    if (c === 'heal' || c === 'hp') { hooks.refillHp(); return 'HP refilled.'; }
    if (c === 'arabella gifts' || c === 'gifts') return hooks.giveArabellaGifts?.() ? "Arabella's rewards given: Fury (+25% melee), Horn (5 throws), Vial of Blood." : 'Not available here.';
    if (c === 'heavy') { hooks.unlockHeavy(); return 'Heavy Attack unlocked.'; }
    if (c === 'tutorial') { try { resetTutorials(); } catch (e) {} return 'Tutorials reset. Start the Zombie Goth fight (type zombie goth) to see the combat tutorial again.'; }   // V10.68
    { const im = c.match(/^intro (new|old|random)$/); if (im) { hooks.setIntro?.(im[1]); return 'Zombie Goth 3-2-1: ' + im[1]; } }
    if (c === 'mushrooms' || c === 'mushroom') return hooks.playFindPrincess?.() ? 'Find the Princess started.' : 'Only in Level 2, on the map.';   // V9.94
    if (c === 'tom') return hooks.playTom?.() ? "Tom's journal opened." : 'Only in Level 2, on the map.';
    if (c === 'princess question' || c === 'question') return hooks.openPrincessQuestion?.() ? 'Princess Question opened.' : 'Go back to the map first.';
    if (c === 'pendant' || c === 'key') return hooks.givePendant?.() ? 'Everything done + key/pendant in your backpack. Go to the gate/doorway and USE it.' : 'Go back to the map first.';
    if (c === 'find princess' || c === 'find the princess') return hooks.winFindPrincess?.() ? 'Find the Princess marked as done.' : 'Only in Level 2, on the map.';   // V9.94
    // V9.94: Level 2 codes. "devil's fingers" arrives here as "devil s fingers" (the apostrophe is stripped).
    const m = c.match(/^(russian fight|phone fight|arabella|ginger|tiktok goth|tiktok|fire and ice|fire ice|soul zombie|vault zombie|fire goth|firegoth|ice goth|icegoth|patricia|queen goth|chain goth|chain|zombie goth|zombie|devil s fingers|devils fingers|devil|df|sophia|chaos fairy|fairy)(?: (skip|fight|start|win|loss|lose|lost))?$|^(win|loss|lose|lost)$/);
    if (!m) return 'Unknown code. Type help.';
    // V10.55: "sophia"/"chaos fairy"/"fairy" used to fall through to 'patricia' here (none of them
    // start with 'chain', 'zombie' or 'devil', and none is 'df', so the old ternary's only
    // remaining branch was 'patricia') - it happened to still *start* Sophia's fight if you were
    // actually on the Level 2 map, since startBoss() itself branches on LV, but it printed
    // "patricia fight started" while doing it, and would start the wrong boss outright from
    // anywhere that isn't the Level 2 map. Gets its own real 'sophia' kind now.
    const who = m[1] ? (m[1] === 'russian fight' ? 'russianbot' : m[1] === 'phone fight' ? 'phonezombie' : m[1] === 'arabella' ? 'arabella' : m[1] === 'ginger' ? 'ginger' : m[1].startsWith('tiktok') ? 'tiktok' : m[1] === 'soul zombie' || m[1] === 'vault zombie' ? 'soulzombie' : m[1] === 'fire and ice' || m[1] === 'fire ice' ? 'fireice' : m[1] === 'fire goth' || m[1] === 'firegoth' ? 'firegoth' : m[1] === 'ice goth' || m[1] === 'icegoth' ? 'icegoth' : m[1].startsWith('chain') ? 'chain' : m[1].startsWith('zombie') ? 'zombie' : (m[1].startsWith('devil') || m[1] === 'df') ? 'df' : (m[1] === 'sophia' || m[1] === 'chaos fairy' || m[1] === 'fairy') ? 'sophia' : 'patricia') : null;
    const act = m[2] || m[3] || 'start';
    const result = act === 'win' ? 'win' : (act === 'loss' || act === 'lose' || act === 'lost') ? 'loss' : null;
    const end = () => result === 'win' ? hooks.winFight() : hooks.loseFight();
    if (!who) return end() ? (result === 'win' ? 'Fight won.' : 'Olly knocked out.') : 'You are not in a fight.';
    if (result && hooks.inFight()) return end() ? (result === 'win' ? 'Fight won.' : 'Olly knocked out.') : 'Could not do that right now.';   // already in a fight: just end it
    // V10.70: "sophia" / "sophia skip" now work from Level 1 too, like "patricia skip" does from
    // anywhere on the Level 1 map: it hops you straight onto the Level 2 map first (skipping the
    // forest, the tasks and the pendant), then starts her fight. goToLevel2 swaps `hooks` over to
    // Level 2's, so the startFight below is Level 2's.
    // V11.72: every fight now hops to its own level first if you are somewhere else (Sophia only did this before).
    let jumped = false;
    if (hooks.mode?.() === 'map' && FIGHT_LEVELS[who] && !FIGHT_LEVELS[who].includes(hooks.level?.())) jumped = !!hooks['goToLevel' + FIGHT_LEVELS[who][0]]?.();
    if (!hooks.startFight(who, act === 'skip' || !!result)) return 'Go back to the map first (or type win / loss to end the current fight).';
    if (!result) return who + ' fight started.' + (jumped ? ' (Jumped to the right level first.)' : '');
    setTimeout(() => { end(); }, who === 'patricia' ? 700 : 2500);
    return who + (result === 'win' ? ' fight started, winning it...' : ' fight started, losing it...');
}
