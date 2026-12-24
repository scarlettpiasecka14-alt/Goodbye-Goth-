// Goodbye Goth - the combat tutorial that runs during the first Zombie Goth fight.
// V10.68: Part 1 is a warm-up while she is still waking up (she doesn't attack): move, jump,
// dodge, punch. (V10.70: crouch is taught at Patricia's "Get Down" instead, when it's first needed.) Part 2 is the real fight, but she only uses her claw (pink ring)
// until Olly has dealt with it twice, then her bite (red ring) joins in.
// A banner at the top of the screen shows each lesson with the player's own key or button.
// Remembered with the ring pop-ups, so a new game teaches it again.
import { gnow, TUTORIAL_KEY, setSlowMo } from './shared.js?v=11910';
import { hintHTML, isUsingPad } from '../controls.js?v=11910';
import { playSfx } from '../audio.js?v=11910';

function seen(k) { try { return !!(JSON.parse(localStorage.getItem(TUTORIAL_KEY) || '{}'))[k]; } catch (e) { return false; } }
function markSeen(k) { try { const o = JSON.parse(localStorage.getItem(TUTORIAL_KEY) || '{}'); o[k] = 1; localStorage.setItem(TUTORIAL_KEY, JSON.stringify(o)); } catch (e) {} }

const MOVE_NEEDED_MS = 700;      // how long Left/Right must be held to pass the "move" lesson
const CROUCH_NEEDED_MS = 500;    // how long Crouch must be held
const PUNCHES_NEEDED = 3;        // punches that must land on her
const DODGES_NEEDED = 2;         // V10.88: claws dodged in the "Dodge it!" step
const INTERRUPTS_NEEDED = 1;     // claws stopped with a punch in the "brave bit" step
const CLAWS_BEFORE_GIVING_UP = 4;   // per step: after this many claws, move on anyway (so nobody gets stuck)
const BITES_BEFORE_GIVING_UP = 3;

// The warm-up lessons. `act` is the control shown on the banner (keyboard key or controller button).
const WARMUP = [
    // V10.88: wording approved by Scarlett. `praise` shows once the step is done.
    { id: 'move', acts: ['move'], text: a => `First, the basics. Walk left and right with ${a.move}.`, praise: 'Nicely done.' },
    { id: 'jump', acts: ['jump'], text: a => `Press ${a.jump} to jump. Handy when something comes for your ankles.`, praise: 'Look at you go.' },
    { id: 'dodge', acts: ['dodge'], text: a => `Press ${a.dodge} to dodge. For one glorious moment, you're untouchable. Hold a direction to choose which way.`, praise: 'Wow, you\'re a master of evasion.' },
    { id: 'punch', acts: ['attack'], text: a => `Time to do some damage. Approach the Zombie Goth and press ${a.attack} to land 3 clean hits.` }
];

export function createCombatTutorial(S) {
    let active = false, phase = 'off';   // phases: warmup, claw, bite, outro, off
    let step = 0, stepStart = 0;
    let moveMs = 0, crouchMs = 0, punches = 0, lastEnemyHp = 0, hitsLanded = 0;
    let clawsSeen = 0, clawsHandled = 0, bitesSeen = 0, bitHint = false;
    let clawStep = 'dodge';   // V10.88: 'dodge' (dodge it twice), then 'interrupt' (punch her mid-swipe once)
    let bigWord = null;       // the big centred WARM-UP / FIGHT! title
    let lastState = '', attackOllyHp = 0, cheatBlocked = false, outroUntil = 0, lastNow = 0;
    let banner = null, lastHtml = '', outroText = '';
    let msgs = [], msgUntil = 0;   // V10.73: messages shown one after another, each long enough to read
    // Reading time: about a third of a second per word, never under 2 seconds.
    const readMs = text => Math.max(2000, text.split(/\s+/).length * 330 + 600);
    function say(label, text, then) { msgs.push({ label, text, then }); }

    function hints(acts) { const o = {}; for (const a of acts) o[a] = hintHTML(a); return o; }

    function show(label, html, progress) {
        if (!banner) {
            banner = document.createElement('div');
            banner.className = 'gg-tutorial-banner';
            banner.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:6001;max-width:min(640px,58vw);padding:4px 10px;color:#fffafc;font-family:Georgia,serif;text-align:center;pointer-events:none;transition:opacity .25s;text-shadow:0 0 6px rgba(0,0,0,.85),0 2px 10px rgba(0,0,0,.8);-webkit-text-stroke:2px rgba(11,5,14,.75);paint-order:stroke fill;'   /* V11.02: mock-up E floating text. V11.66: Scarlett wanted it thinner and the outline more discreet: stroke 4px -> 2px at 75%, lighter shadow */;
            const head = document.createElement('div');   // top row: lesson name on the left, Skip on the right
            head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:3px;';
            const label = document.createElement('span');
            label.style.cssText = 'font:700 13px Georgia,serif;letter-spacing:.18em;color:#ff9cc0;';
            const skip = document.createElement('button');
            skip.type = 'button'; skip.className = 'gg-tutorial-skip'; skip.textContent = 'SKIP TUTORIAL';   // 'skip' in the class name: the controller's Start button presses it, and the stick doesn't treat the banner as a menu
            skip.style.cssText = 'padding:3px 9px;border-radius:6px;border:1px solid rgba(239,135,170,.45);background:rgba(15,7,18,.55);color:#ff9cc0;font:700 10px Georgia,serif;letter-spacing:.12em;cursor:pointer;opacity:.8;pointer-events:auto;-webkit-text-stroke:0;text-shadow:none;';
            skip.addEventListener('click', e => { e.stopPropagation(); skipAll(); });
            head.append(label, skip);
            banner.append(head, document.createElement('div'));
            const st = document.createElement('style');   // the key / button names show as little pink badges
            st.textContent = '.gg-tutorial-banner .gg-hint{display:inline-block;font:700 12px/1 Georgia,serif;font-style:normal;letter-spacing:.06em;padding:3px 7px;margin:0 2px;border-radius:6px;border:1px solid rgba(239,135,170,.85);background:#3a1a30;color:#fff;vertical-align:2px;-webkit-text-stroke:0;text-shadow:none;}';
            banner.appendChild(st);
            S.ui.combat.appendChild(banner);
        }
        banner.querySelector('span').textContent = label;
        const skipText = isUsingPad() ? 'SKIP TUTORIAL (START)' : 'SKIP TUTORIAL';
        if (banner.querySelector('button').textContent !== skipText) banner.querySelector('button').textContent = skipText;
        const body = `<div style="font:400 italic 20px/1.4 Georgia,serif">${html}</div>`
            + (progress ? `<div style="margin-top:6px;font:600 13px Georgia,serif;letter-spacing:.12em;color:#ffd9e8">${progress}</div>` : '');
        if (body !== lastHtml) { banner.children[1].innerHTML = body; lastHtml = body; }
        banner.style.opacity = '1';
        // V10.73: fit in the gap between Olly's panel (left) and the enemy's panel (right) so it never
        // covers them, whatever the window size. If the gap is too narrow, drop below them instead.
        const hud = document.querySelector('.player-hud')?.getBoundingClientRect();
        const foe = document.querySelector('#combat .combat-topline')?.getBoundingClientRect();
        const left = hud && hud.width ? hud.right + 12 : 12, right = foe && foe.width ? foe.left - 12 : innerWidth - 12;
        banner.style.transform = 'none'; banner.style.maxWidth = 'none';
        if (right - left >= 360) {
            const w = Math.min(640, right - left);
            banner.style.width = w + 'px'; banner.style.left = Math.round(left + (right - left - w) / 2) + 'px'; banner.style.top = '14px';
        } else {
            const w = Math.min(640, innerWidth - 24);
            banner.style.width = w + 'px'; banner.style.left = Math.round((innerWidth - w) / 2) + 'px';
            banner.style.top = Math.round(Math.max(hud?.bottom || 0, foe?.bottom || 0) + 10) + 'px';
        }
        banner.style.boxSizing = 'border-box';
    }
    function hide() { if (banner) { banner.remove(); banner = null; lastHtml = ''; } }
    function pips(done, total) { let s = ''; for (let i = 0; i < total; i++) s += i < done ? '● ' : '○ '; return s.trim(); }

    function startStep(i, nowMs) {
        step = i; stepStart = nowMs; moveMs = 0; crouchMs = 0; punches = 0; lastEnemyHp = S.combatHp; hitsLanded = 0;
    }
    function startClawLessons(nowMs) {
        phase = 'claw'; clawsSeen = 0; clawsHandled = 0; clawStep = 'dodge';
        markSeen('zgWarmup');
        S.zombieCombatNextDecision = nowMs + 900;   // a moment to read the banner before her first swipe
    }
    function finish(nowMs, avoided) {
        phase = 'outro'; outroUntil = nowMs + 5000;
        outroText = avoided ? 'That\'s the lot. Now finish her off.' : 'Ouch. You\'ll get the hang of it. Now finish her off.';
        markSeen('zgWarmup'); markSeen('zgTutorial');
        playSfx('round-ok', .9);
    }
    function skipAll() {
        if (coach) { markSeen('coachCrouch'); coach = null; setSlowMo(1); hide(); }
        if (!active) return;
        markSeen('zgWarmup'); markSeen('zgTutorial');
        active = false; phase = 'off'; hide();
        if (S.zombieCombatState === 'dozy') { S.zombieCombatState = 'chase'; S.zombieCombatStateStart = gnow(); S.zombieCombatNextDecision = gnow() + 600; }
    }

    // Called when a Zombie Goth fight starts.
    function start() {
        hide(); lastNow = 0; msgs = []; msgUntil = 0;
        active = S.target?.type === 'shambler' && !S.isBoss && !seen('zgTutorial');
        if (!active) { phase = 'off'; return; }
        phase = seen('zgWarmup') ? 'claw-pending' : 'warmup-pending';   // begins when the 3-2-1 ends
        lastState = ''; bitesSeen = 0; bitHint = false;
    }
    // V10.88: during the warm-up the 3-2-1 countdown ends on WARM-UP instead of FIGHT (level1.js asks this).
    const countdownWord = () => (active && phase === 'warmup-pending') ? 'WARM-UP' : '';
    // The real FIGHT! once she wakes up: the same picture the countdown uses, big in the middle.
    function showFightTitle() {
        bigWord?.remove();
        const el = document.createElement('div');
        el.style.cssText = 'position:absolute;left:50%;top:44%;transform:translate(-50%,-50%) scale(.85);z-index:6000;pointer-events:none;opacity:0;transition:opacity .2s,transform .35s;filter:drop-shadow(0 0 22px rgba(239,135,170,.65));';
        const img = new Image(); img.src = 'assets/characters/combat/zombie-countdown-fight.webp?v=11910';
        img.style.cssText = 'display:block;max-width:min(560px,60vw);max-height:220px;';
        el.appendChild(img); S.ui.combat.appendChild(el); bigWord = el;
        requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translate(-50%,-50%) scale(1)'; });
        playSfx('fight-shout', .9);
        setTimeout(() => { el.style.opacity = '0'; setTimeout(() => { el.remove(); if (bigWord === el) bigWord = null; }, 300); }, 1100);
    }
    function stop() { active = false; phase = 'off'; hide(); setSlowMo(1); coach = null; bigWord?.remove(); bigWord = null; }

    // ---- V10.75: later lessons (Scarlett's option A): the picture pop-up explains a new thing first,
    // then a practice moment makes you actually do it. Each runs once per new game.
    //  - Crouch (Patricia's umbrella spray): the fight slows to quarter speed until you crouch.
    let coach = null, coachJabs = 0, coachWasJab = false;
    const popupOpen = () => !!window.__ggTutorialOpen;
    function runCoaches(nowMs) {
        if (active) return false;   // the Zombie Goth tutorial has the banner
        if (S.mode !== 'combat' || S.playerDeathTriggered) { setSlowMo(1); if (coach) { coach = null; hide(); } return false; }
        const st = S.zombieCombatState;
        // Crouch practice
        if (S.isBoss && !seen('coachCrouch') && seen('duck')) {
            const jab = st === 'jab';
            if (jab && !coachWasJab) coachJabs++;
            coachWasJab = jab;
            if (jab && !popupOpen()) {
                if (S.crouching) {
                    setSlowMo(1); markSeen('coachCrouch'); playSfx('round-ok', .7);
                    coach = { label: 'PRACTICE · CROUCH', text: `That's it. Now punch with ${hintHTML('attack')} while you're still down. A sneak attack does extra damage.`, until: nowMs + 4500 };
                } else {
                    setSlowMo(.25);
                    coach = { label: 'PRACTICE · CROUCH', text: `Hold ${hintHTML('crouch')} to crouch under the spray.`, until: Infinity };
                }
            } else if (!jab && coach && coach.until === Infinity) {
                setSlowMo(1); coach = null;   // the spray ended before you crouched: try again on the next one
                if (coachJabs >= 3) markSeen('coachCrouch');   // three goes is plenty; don't nag
            }
        }
        // V10.88: no stun practice banner any more (Scarlett: the Dazed pop-up explains it well enough).
        if (coach && nowMs < coach.until && S.mode === 'combat' && !S.playerDeathTriggered) { show(coach.label, coach.text, coach.progress || ''); return true; }
        if (coach) { coach = null; hide(); }
        return false;
    }

    // Zombie Goth asks this before choosing her next move.
    const holdAttacks = () => active && (phase === 'warmup' || phase === 'warmup-pending' || phase === 'warmup-done');
    // V10.96: during the warm-up (and her walk home) her health bar doesn't go down: hits land and she reacts, that's all.
    const invincible = () => active && (phase === 'warmup' || phase === 'warmup-pending' || phase === 'warmup-done' || phase === 'returning');
    const noteHit = () => { hitsLanded++; };
    const isReturning = () => active && phase === 'returning';
    // She's back at her spot: restart the proper 3-2-1 (level1 draws it), then the claw lessons begin when it ends.
    function returnedHome(nowMs) { phase = 'claw-pending'; S.restartCountdown?.(nowMs); }
    // V10.96: the pink ring now stays up long enough to act on (it used to flash for under a second, which made
    // "punch her to stop the attack" impossible). Dodge step: ~1.1s. Punch-to-interrupt step: ~1.8s.
    const clawWindupMs = () => (active && phase === 'claw') ? (clawStep === 'interrupt' ? 1800 : 1100) : 0;
    const allowBite = () => !active || phase === 'bite' || phase === 'outro' || phase === 'off';

    // Runs every frame of the fight.
    function update(dt, nowMs) {
        if (!active) { runCoaches(nowMs); return; }
        const frameMs = Math.min(100, Math.max(0, nowMs - (lastNow || nowMs)));   // real time since last frame (held-key lessons count this)
        lastNow = nowMs;
        if (S.mode !== 'combat' || S.playerDeathTriggered || S.zombieDeathStarted) { hide(); return; }
        if (S.zombieIntroActive) return;

        if (phase === 'warmup-pending') {
            phase = 'warmup'; startStep(0, nowMs);
            S.ui.combatStatus.textContent = 'Seems she\'s not a morning person\u2026 or an evening person\u2026 or a person at all.';
        }
        if (phase === 'claw-pending') startClawLessons(nowMs);

        // A queued message (praise, a hint) stays on screen until it has been up long enough to read.
        if (msgs.length) {
            if (!msgUntil) { show(msgs[0].label, msgs[0].text, ''); msgUntil = nowMs + readMs(msgs[0].text); }
            if (nowMs < msgUntil) { if (phase !== 'warmup') trackAttacks(nowMs); return; }
            const m = msgs.shift(); msgUntil = 0;
            if (m.then) m.then(nowMs);
            if (msgs.length) return;
        }

        if (phase === 'warmup-done') return;
        if (phase === 'warmup' && step < 0) return;
        if (phase === 'warmup') {
            const lesson = WARMUP[step];
            let done = false, progress = '';
            if (lesson.id === 'move') {
                if (S.held.left !== S.held.right) moveMs += frameMs;
                done = moveMs >= MOVE_NEEDED_MS;
            } else if (lesson.id === 'jump') done = S.lastJumpStart >= stepStart;
            else if (lesson.id === 'dodge') done = S.lastDodgeStart >= stepStart;
            else if (lesson.id === 'crouch') {
                crouchMs = S.crouching ? crouchMs + frameMs : 0;
                done = crouchMs >= CROUCH_NEEDED_MS;
            } else if (lesson.id === 'punch') {
                if (hitsLanded > punches) punches = hitsLanded;   // V10.96: she can't be hurt in the warm-up, so landed hits are counted directly
                // Missed swings still use up the 3-punch combo and start its cooldown. In the lesson,
                // wave that cooldown off so a few misses don't leave the player stuck waiting.
                if (punches < PUNCHES_NEEDED && S.attackCooldownUntil > nowMs) { S.attackCooldownUntil = 0; S.comboCount = 0; }
                lastEnemyHp = S.combatHp;
                progress = pips(punches, PUNCHES_NEEDED);
                done = punches >= PUNCHES_NEEDED;
            }
            if (done) {
                playSfx('round-ok', .7);
                if (step + 1 < WARMUP.length) {
                    const label = `STEP ${step + 1}`, next = step + 1;
                    say(label, lesson.praise, t => startStep(next, t));
                    step = -1;   // nothing to check while the praise is up
                } else {
                    // V11.84 FIX: the text below says "you'll need a moment to rest", but the real rest only starts when 3 punches land with less than 1.5 seconds between
                    // them (a pause longer than that resets the combo to zero). Players learning the controls punch slowly, so the rest never started and the "Out of breath"
                    // timer and the "Resting" meter never appeared. Now the tutorial starts the rest itself the moment the 3rd hit is counted, so the text and the timer arrive together.
                    if (S.attackCooldownUntil <= nowMs) {
                        S.comboCount = 3;
                        S.attackCooldownUntil = nowMs + 10000;   // same 10 seconds as the real combo rest
                        playSfx('breath-recovery', .85);          // the same tired-breath sound the real rest makes
                    }
                    say('WARM-UP COMPLETE', '3 clean hits make a combo. It\'d be lovely if you were invincible, but sadly your stamina isn\'t endless, so you\'ll need a moment to rest.');
                    say('WARM-UP COMPLETE', 'Hopefully you\'re ready, because she seems to be waking up\u2026 oh dear.', t => { phase = 'returning'; hide(); S.ui.combatStatus.textContent = 'She shuffles back to her spot. Here we go.'; });   // V10.96: she walks back, then the real 3-2-1 plays
                    step = -1;
                    phase = 'warmup-done';
                }
                return;
            }
            show(`STEP ${step + 1}`, lesson.text(hints(lesson.acts)), progress);
            return;
        }

        trackAttacks(nowMs);
        if (msgs.length) return;
        showFightBanner(nowMs);
    }

    // Watch how each of her attacks ends: Olly's HP the same = dodged; knocked out of her windup = interrupted.
        // With the No damage cheat on, Olly's HP never drops, so also watch for the "blocked (cheat)" message: that hit counts as landed.
    function trackAttacks(nowMs) {
        const st = S.zombieCombatState;
        if ((st === 'claw' || st === 'heavyKick') && /blocked \(cheat/.test(S.ui.combatStatus.textContent)) cheatBlocked = true;
        const dodged = () => S.hp >= attackOllyHp && !cheatBlocked;
        if (st !== lastState) {
            if (st === 'windup') { attackOllyHp = S.hp; cheatBlocked = false; }
            if (phase === 'claw') {
                // Only claws after her pink ring pop-up count (the pop-up comes with the first one).
                const counting = seen('pink');
                const interrupted = lastState === 'windup' && st === 'hit' && S.zombieCombatAttackType === 'claw';
                const ended = lastState === 'claw' && st !== 'claw';
                if (counting && (interrupted || ended)) {
                    clawsSeen++;
                    if (clawStep === 'dodge' && ended && dodged()) clawsHandled++;
                    if (clawStep === 'interrupt' && interrupted) clawsHandled++;
                    const need = clawStep === 'dodge' ? DODGES_NEEDED : INTERRUPTS_NEEDED;
                    if (clawsHandled >= need || clawsSeen >= CLAWS_BEFORE_GIVING_UP) {
                        if (clawsHandled < need) say('PINK RING', 'Don\'t worry, it takes practice. And who needs fingers anyway?');
                        if (clawStep === 'dodge') { clawStep = 'interrupt'; clawsSeen = 0; clawsHandled = 0; }
                        else {
                            phase = 'bite';
                            if (clawsHandled >= need) say('PINK RING', 'Very good. She\'s running out of patience. Keep an eye on the rings.');
                            S.zombieAttackCycle = 2;   // her next attack is the bite
                        }
                    }
                }
            } else if (phase === 'bite') {
                if (lastState === 'heavyKick' && st !== 'heavyKick') {
                    bitesSeen++;
                    if (dodged()) finish(nowMs, true);
                    else if (bitesSeen >= BITES_BEFORE_GIVING_UP) finish(nowMs, false);
                    else if (!bitHint) { bitHint = true; say('RED RING', 'She\'s quick, but you\'re quicker. Sometimes you just have to run away, then when she closes in, now\'s your chance. JUMP!'); }
                }
            }
            lastState = st;
        }
    }

    // The banner during the fight. The ring itself is explained by its picture pop-up the first time it
    // appears (same pop-up as every other fight); the banner only reminds you what to do and counts.
    function showFightBanner(nowMs) {
        const a = hints(['dodge', 'attack', 'jump']);
        if (phase === 'claw') {
            if (!seen('pink')) show('PINK RING', 'Watch the floor around her feet.', '');
            else if (clawStep === 'dodge') show('PINK RING', `Dodge it! Press ${a.dodge}.`, pips(clawsHandled, DODGES_NEEDED));
            else show('PINK RING', `Now the brave bit. Punch her with ${a.attack} before the claw lands to stop her mid-swipe.`, pips(clawsHandled, INTERRUPTS_NEEDED));
        } else if (phase === 'bite') {
            if (!seen('red')) show('RED RING', 'Watch the floor around her feet.', '');
            else show('RED RING', `Get out of the way! Jump with ${a.jump} or dodge with ${a.dodge}.`, '');
        } else if (phase === 'outro') {
            show('TUTORIAL COMPLETE', outroText, '');
            if (nowMs >= outroUntil) { active = false; phase = 'off'; hide(); }
        }
    }

    return { start, stop, update, holdAttacks, allowBite, skipAll, countdownWord, invincible, noteHit, isReturning, returnedHome, clawWindupMs };
}
