// Goodbye Goth - the combat tutorial that runs during the first Zombie Goth fight.
// V10.68: Part 1 is a warm-up while she is still waking up (she doesn't attack): move, jump,
// dodge, punch. (V10.70: crouch is taught at Patricia's "Get Down" instead, when it's first needed.) Part 2 is the real fight, but she only uses her claw (pink ring)
// until Olly has dealt with it twice, then her bite (red ring) joins in.
// A banner at the top of the screen shows each lesson with the player's own key or button.
// Remembered with the ring pop-ups, so a new game teaches it again.
import { gnow, TUTORIAL_KEY, setSlowMo } from './shared.js?v=10880';
import { CHAIN_STUN_HITS } from '../bosses/chain-goth.js?v=10880';
import { hintHTML, isUsingPad, isUnlocked } from '../controls.js?v=10880';
import { playSfx } from '../audio.js?v=10880';

function seen(k) { try { return !!(JSON.parse(localStorage.getItem(TUTORIAL_KEY) || '{}'))[k]; } catch (e) { return false; } }
function markSeen(k) { try { const o = JSON.parse(localStorage.getItem(TUTORIAL_KEY) || '{}'); o[k] = 1; localStorage.setItem(TUTORIAL_KEY, JSON.stringify(o)); } catch (e) {} }

const MOVE_NEEDED_MS = 700;      // how long Left/Right must be held to pass the "move" lesson
const CROUCH_NEEDED_MS = 500;    // how long Crouch must be held
const PUNCHES_NEEDED = 3;        // punches that must land on her
const CLAWS_TO_HANDLE = 2;       // claws dodged or interrupted before the bite is allowed
const CLAWS_BEFORE_GIVING_UP = 5;   // after this many claws, the bite comes anyway (so nobody gets stuck)

// The warm-up lessons. `act` is the control shown on the banner (keyboard key or controller button).
const WARMUP = [
    { id: 'move', acts: ['move'], text: a => `First, the basics. Walk left and right with ${a.move}.` },
    { id: 'jump', acts: ['jump'], text: a => `Press ${a.jump} to jump. Handy when something comes for your ankles.` },
    { id: 'dodge', acts: ['dodge'], text: a => `Press ${a.dodge} to dodge. Hold a direction to choose which way. Nothing can touch you mid-dodge.` },
    { id: 'punch', acts: ['attack'], text: a => `Walk up to her and press ${a.attack} to punch. Land three.` }
];

export function createCombatTutorial(S) {
    let active = false, phase = 'off';   // phases: warmup, claw, bite, outro, off
    let step = 0, stepStart = 0;
    let moveMs = 0, crouchMs = 0, punches = 0, lastEnemyHp = 0;
    let clawsSeen = 0, clawsHandled = 0, bitesSeen = 0;
    let lastState = '', attackOllyHp = 0, cheatBlocked = false, outroUntil = 0, lastNow = 0;
    let banner = null, lastHtml = '';
    let msgs = [], msgUntil = 0;   // V10.73: messages shown one after another, each long enough to read
    // Reading time: about a third of a second per word, never under 2 seconds.
    const readMs = text => Math.max(2000, text.split(/\s+/).length * 330 + 600);
    function say(label, text, then) { msgs.push({ label, text, then }); }

    function hints(acts) { const o = {}; for (const a of acts) o[a] = hintHTML(a); return o; }

    function show(label, html, progress) {
        if (!banner) {
            banner = document.createElement('div');
            banner.className = 'gg-tutorial-banner';
            banner.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:6001;max-width:min(640px,58vw);padding:10px 18px 12px;border:1px solid rgba(239,135,170,.6);border-radius:12px;background:rgba(26,15,28,.92);box-shadow:0 0 24px rgba(239,90,130,.25);color:#fbeef4;font-family:Georgia,serif;text-align:center;pointer-events:auto;transition:opacity .25s;';
            const head = document.createElement('div');   // top row: lesson name on the left, Skip on the right
            head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:5px;';
            const label = document.createElement('span');
            label.style.cssText = 'font:700 11px Georgia,serif;letter-spacing:.16em;color:#ef87aa;';
            const skip = document.createElement('button');
            skip.type = 'button'; skip.className = 'gg-tutorial-skip'; skip.textContent = 'SKIP TUTORIAL';   // 'skip' in the class name: the controller's Start button presses it, and the stick doesn't treat the banner as a menu
            skip.style.cssText = 'padding:2px 8px;border-radius:6px;border:1px solid rgba(239,135,170,.35);background:transparent;color:#ef87aa;font:700 10px Georgia,serif;letter-spacing:.12em;cursor:pointer;opacity:.75;';
            skip.addEventListener('click', e => { e.stopPropagation(); skipAll(); });
            head.append(label, skip);
            banner.append(head, document.createElement('div'));
            const st = document.createElement('style');   // the key / button names show as little pink badges
            st.textContent = '.gg-tutorial-banner .gg-hint{display:inline-block;font:800 13px/1 Georgia,serif;font-style:normal;letter-spacing:.06em;padding:3px 7px;margin:0 2px;border-radius:6px;border:1px solid rgba(239,135,170,.7);background:#3a1a30;color:#fff;vertical-align:2px;}';
            banner.appendChild(st);
            S.ui.combat.appendChild(banner);
        }
        banner.querySelector('span').textContent = label;
        const skipText = isUsingPad() ? 'SKIP TUTORIAL (START)' : 'SKIP TUTORIAL';
        if (banner.querySelector('button').textContent !== skipText) banner.querySelector('button').textContent = skipText;
        const body = `<div style="font:500 italic 18px/1.45 Georgia,serif">${html}</div>`
            + (progress ? `<div style="margin-top:6px;font:700 12px Georgia,serif;letter-spacing:.12em;color:#ffd9e8">${progress}</div>` : '');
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
        step = i; stepStart = nowMs; moveMs = 0; crouchMs = 0; punches = 0; lastEnemyHp = S.combatHp;
    }
    function startClawLessons(nowMs) {
        phase = 'claw'; clawsSeen = 0; clawsHandled = 0;
        markSeen('zgWarmup');
        S.zombieCombatNextDecision = nowMs + 900;   // a moment to read the banner before her first swipe
    }
    function finish(nowMs) {
        phase = 'outro'; outroUntil = nowMs + 5000;
        markSeen('zgWarmup'); markSeen('zgTutorial');
        playSfx('pickup', .6);
    }
    function skipAll() {
        if (coach) { markSeen('coachCrouch'); markSeen('coachStun'); coach = null; setSlowMo(1); hide(); }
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
        lastState = ''; bitesSeen = 0;
    }
    function stop() { active = false; phase = 'off'; hide(); setSlowMo(1); coach = null; }

    // ---- V10.75: later lessons (Scarlett's option A): the picture pop-up explains a new thing first,
    // then a practice moment makes you actually do it. Each runs once per new game.
    //  - Crouch (Patricia's umbrella spray): the fight slows to quarter speed until you crouch.
    //  - Stun (first Chain Goth fight): the banner counts your quick hits until she's dazed.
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
                    setSlowMo(1); markSeen('coachCrouch'); playSfx('pickup', .45);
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
        // Stun practice. V10.76: only if you've never stunned anyone. Any stun (any enemy) counts as learnt,
        // and once Heavy Attack is unlocked (after both Level 1 Goths, and always in Level 2) it's long past.
        if (st === 'stun' || S.patStunning) markSeen('coachStun');
        if ((isUnlocked('heavy') || S.heavyUnlocked || S.inLevel2) && !seen('coachStun') && !(coach && coach.label === 'PRACTICE · STUN')) markSeen('coachStun');
        if (S.target?.type === 'chain' && !S.isBoss && !seen('coachStun') && st !== 'intro' && !S.zombieIntroActive && S.mode === 'combat') {
            if (st === 'stun') {
                markSeen('coachStun');
                coach = { label: 'PRACTICE · STUN', text: 'She\'s seeing stars. Hit her now, while she can\'t fight back.', until: nowMs + 4500 };
            } else {
                coach = { label: 'PRACTICE · STUN', text: `Some enemies can be dazed. Land ${CHAIN_STUN_HITS} hits in quick succession.`, until: Infinity, progress: pips(Math.min(CHAIN_STUN_HITS, S.chainStunHits || 0), CHAIN_STUN_HITS) };
            }
        }
        if (coach && nowMs < coach.until && S.mode === 'combat' && !S.playerDeathTriggered) { show(coach.label, coach.text, coach.progress || ''); return true; }
        if (coach) { coach = null; hide(); }
        return false;
    }

    // Zombie Goth asks this before choosing her next move.
    const holdAttacks = () => active && (phase === 'warmup' || phase === 'warmup-pending');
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
            S.ui.combatStatus.textContent = 'Zombie Goths are not morning people.';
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
                if (S.combatHp < lastEnemyHp) punches++;
                // Missed swings still use up the 3-punch combo and start its cooldown. In the lesson,
                // wave that cooldown off so a few misses don't leave the player stuck waiting.
                if (punches < PUNCHES_NEEDED && S.attackCooldownUntil > nowMs) { S.attackCooldownUntil = 0; S.comboCount = 0; }
                lastEnemyHp = S.combatHp;
                progress = pips(punches, PUNCHES_NEEDED);
                done = punches >= PUNCHES_NEEDED;
            }
            if (done) {
                playSfx('pickup', .45);
                if (step + 1 < WARMUP.length) {
                    const label = `WARM-UP ${step + 1} OF ${WARMUP.length}`, next = step + 1;
                    say(label, 'Nicely done.', t => startStep(next, t));
                    step = -1;   // nothing to check while the praise is up
                } else {
                    say('WARM-UP COMPLETE', 'Three punches make a combo. After that, you need a moment to catch your breath.');
                    say('WARM-UP COMPLETE', 'She\'s awake now. And she\'s cross about it. Watch the floor around her feet.', t => startClawLessons(t));
                    step = -1;
                    phase = 'warmup-done';
                }
                return;
            }
            show(`WARM-UP ${step + 1} OF ${WARMUP.length}`, lesson.text(hints(lesson.acts)), progress);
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
                if (lastState === 'windup' && st === 'hit' && S.zombieCombatAttackType === 'claw') { clawsSeen++; clawsHandled++; }
                if (lastState === 'claw' && st !== 'claw') { clawsSeen++; if (dodged()) clawsHandled++; }
                if (clawsHandled >= CLAWS_TO_HANDLE || clawsSeen >= CLAWS_BEFORE_GIVING_UP) {
                    phase = 'bite';
                    say('LESSON 1 OF 2 · PINK RING', clawsHandled >= CLAWS_TO_HANDLE ? 'Very good. She\'s running out of patience. Keep an eye on that ring\'s colour.' : 'Close enough. She\'s running out of patience. Keep an eye on that ring\'s colour.');
                    S.zombieAttackCycle = 2;   // her next attack is the bite
                }
            } else if (phase === 'bite') {
                if (lastState === 'heavyKick' && st !== 'heavyKick') {
                    bitesSeen++;
                    if (dodged() || bitesSeen >= 3) finish(nowMs);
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
            if (!seen('pink')) show('LESSON 1 OF 2', 'Watch the floor around her feet.', '');
            else show('LESSON 1 OF 2 · PINK RING', `A standard attack. Dodge it with ${a.dodge}, or punch first with ${a.attack} to interrupt it.`, pips(clawsHandled, CLAWS_TO_HANDLE));
        } else if (phase === 'bite') {
            if (!seen('red')) show('LESSON 2 OF 2', 'Watch the floor around her feet.', '');
            else show('LESSON 2 OF 2 · RED RING', `Punching won't interrupt this one. Jump with ${a.jump} or dodge with ${a.dodge} to get out of the way.`, '');
        } else if (phase === 'outro') {
            show('TUTORIAL COMPLETE', 'That\'s the lot. Now finish her off.', '');
            if (nowMs >= outroUntil) { active = false; phase = 'off'; hide(); }
        }
    }

    return { start, stop, update, holdAttacks, allowBite, skipAll };
}
