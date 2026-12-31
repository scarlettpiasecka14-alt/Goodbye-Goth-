// Goodbye Goth - the Zombie Goth fight (Level 1): her art, timings, AI and drawing.
// V10.67: moved here unchanged from js/levels/level1.js. Values shared with the
// rest of the fight screen are read and written through S (see level1.js).
import { playSfx, playZombieSound } from '../audio.js?v=12170';
import { BITE_WINDUP_MS, kickShake, drawZombieSprite } from '../engine/shared.js?v=12170';

// v7.6: Zombie Goth combat walk cycle uses the new 12-frame strict side-profile animation pass.
// All 12 supplied side-profile poses are used in order. The game flips them only when the Goth needs to face the opposite direction.
const zombieCombatFrames = {
    // v8.11: the approved crouched ready pose is the first frame of the supplied
    // heavy-attack sequence. It is used as the post-countdown ready/recovery pose.
    idle: [new Image()],
    walk: Array.from({ length: 34 }, () => new Image()),   // V10.86: Scarlett's resent walk (upright shuffle): one full 34-frame stride, keyed, loops cleanly
    // Regular claw swipe.
    claw: Array.from({ length: 5 }, () => new Image()),   // V11.77: back to the 5-pose strike from Scarlett's clean sheet (zombie-claw-1..5.webp); the 23-frame clip was a slow shamble, not a swipe
    // Eight Ankle Biter frames used by the existing HEAVY ATTACK state.
    heavyKick: Array.from({ length: 8 }, () => new Image()),
    // Existing supplied Zombie Goth reaction/death art.
    hurt: Array.from({ length: 19 }, () => new Image()),
    death: Array.from({ length: 68 }, () => new Image()),   // V9.51: death rebuilt from the new Vidu clip (68 frames, death2-NNN.webp)
    // Countdown-only staring/prep animation. It is not an attack state.
    prep: Array.from({ length: 61 }, () => new Image()),   // V9.24: new 3-2-1 fight-stance animation (61 frames)
    intro2: Array.from({ length: 121 }, () => new Image())   // V9.40: second 3-2-1 clip (121 frames, 24 fps)
};
let zombieIntroMode = 'new', zombieIntroNew = true;   // V9.41: the new 3-2-1 replaces the old claw one (cheat 'intro old' still brings the old one back for comparing)
function setZombieIntroMode(m) { zombieIntroMode = m; }
function setZombieIntroNew(v) { zombieIntroNew = v; }
   // V9.40: which 3-2-1 she uses this fight (cheat: intro new / old / random)
const ZOMBIE_INTRO2_FRAME_MS = 41.67;
const zombieCountdownFrames = {
    3: new Image(),
    2: new Image(),
    1: new Image(),
    fight: new Image()
};
// v7.6: use the complete 12-frame side-profile cycle at a readable pace.
// Slightly slower timing preserves the weight transfer instead of making the feet blur together.
// V9.28: the 33-frame walk clip is not a loop (starts upright, ends crouched), which made her flash every cycle. Play it forwards then backwards.
const ZOMBIE_WALK_SEQUENCE = Array.from({ length: 34 }, (_, i) => i);   // V10.86: new walk, every frame in order
// v8.7: speed up the animation cycle itself by ~15% without changing Zombie's movement speed.
// V9.83: frames 1, 2, 7 and 12 of the supplied walk clip show her arm raised with the claws fully
// extended - a natural "shambling with claws out" gait, but one that shares its silhouette with her
// real claw-attack reach. At an even 100ms/frame, frames 12->1->2 play back-to-back (300ms) with the
// claw held up the whole time, which reads as a deliberate attack windup that then "changes its mind"
// since no ring/attack ever follows. Cut those frames' exposure way down (and frame 7's a bit) and
// hand the saved time to the clearly arm-down frames, so the claw-raise flickers past as part of the
// walk instead of holding long enough to look like an aborted swipe.
// V10.75: the new walk is an even 24fps clip played ~15% fast (36ms a frame, one stride in about 1.3s).
// The old per-frame timings above were for the old 12-frame walk and are gone with it.
const ZOMBIE_WALK_FRAME_MS = Array(34).fill(32);   // V10.96: faster stride (was 40ms) - Scarlett: she felt too slow
const ZOMBIE_WALK_CYCLE_MS = ZOMBIE_WALK_FRAME_MS.reduce((a, b) => a + b, 0);
// Use the dedicated crouched ready pose. The attack frames belong
// exclusively to the heavy attack and must not appear as the neutral/telegraph pose.
// v8.8: short non-lethal hit is 1-2-3-4-3-2-1, using the same supplied fall poses.
// V9.29: new hurt animation (19 frames from the green-screen video): 0 = stance, 1-5 = snap back, 6-18 = recovery.
const ZOMBIE_HURT_SEQUENCE = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18];
const ZOMBIE_HURT_FRAME_MS = [40, 40, 45, 50, 70, 100, 70, 60, 60, 60, 60, 60, 110];
const ZOMBIE_HURT_TOTAL_MS = ZOMBIE_HURT_FRAME_MS.reduce((a, b) => a + b, 0);
// Keep the five-second countdown, but play the supplied prep poses at a brisk,
 // even pace in a ping-pong loop so the motion does not sit on each frame.
const ZOMBIE_PREP_FRAME_MS = 100;
const ZOMBIE_PREP_SEQUENCE = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1];
const ZOMBIE_PREP_CYCLE_MS = ZOMBIE_PREP_FRAME_MS * ZOMBIE_PREP_SEQUENCE.length;
const ZOMBIE_PREP_TOTAL_MS = 5000;
// V11.85: THE one countdown for every fight. Each of 3, 2, 1, FIGHT! lasts this long (was 1.5 s for the Level 1 fights, about 0.7-0.8 s for Devil's Fingers and Sophia). Change this one number to speed up or slow down every fight.
const ZOMBIE_COUNTDOWN_PHASE_MS = 1800;
const ZOMBIE_INTRO_TOTAL_MS = ZOMBIE_COUNTDOWN_PHASE_MS * 4;
const ZOMBIE_LONG_HURT_SEQUENCE = [0, 1, 2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const ZOMBIE_LONG_HURT_FRAME_MS = [50, 50, 55, 60, 80, 150, 400, 70, 70, 70, 70, 70, 70, 70, 70, 70, 70, 70, 70, 120];
const ZOMBIE_LONG_HURT_TOTAL_MS = ZOMBIE_LONG_HURT_FRAME_MS.reduce((a, b) => a + b, 0);
// v8.7: slow the visible collapse by ~15%, then hold the final grounded pose for 5 seconds.
// V9.51: death rebuilt from the new Vidu clip (tools/build_zg_death_v2.py): stagger -> drops to her knees -> kneels and sways -> slumps and collapses (played ~2x faster) -> lies still.
// Time per frame in ms; the knees land on frame 18.
const ZOMBIE_DEATH_FRAME_MS = [64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 38, 38, 38, 38, 38, 38, 38, 38, 38, 38, 38, 38, 38, 38, 38, 38, 38, 125, 125, 125, 125, 125, 125, 125, 400];
const ZOMBIE_DEATH_KNEES_AT_MS = ZOMBIE_DEATH_FRAME_MS.slice(0, 18).reduce((a, b) => a + b, 0);
const ZOMBIE_DEATH_IMPACT_AT_MS = ZOMBIE_DEATH_FRAME_MS.slice(0, 60).reduce((a, b) => a + b, 0);   // V10.98: the moment the collapse lands on the floor
const ZOMBIE_DEATH_TOTAL_MS = ZOMBIE_DEATH_FRAME_MS.reduce((a, b) => a + b, 0);
const ZOMBIE_DEATH_HOLD_FIXED = 700;   // she lies still for a moment before the fight ends
const ZOMBIE_DEATH_HOLD_MS = 3000;   // placeholder, recomputed below so animation + hold = 3s
// v8.7: the supplied death PNGs have different transparent margins. These offsets
// keep the visible bottom of each frame on the combat floor instead of floating.
const ZOMBIE_DEATH_FLOOR_OFFSET = 8.6;   // V9.51: the clip's boots sit ~9 px above the bottom of each frame

export function createZombieGothFight(S) {
    const { COMBAT_W, applyZombieDamage, drawCombatImage, endCombat, isChainFight, isPatriciaFight, queueRingTutorial, ui } = S;
    // V11.61: where the middle of her BODY (torso and legs, not her hair or reaching arm) sits in each picture, in picture pixels left (-) / right (+) of the
    // picture's centre. Measured from the art by script. The pictures were cut with her at different spots, so drawing them all centred made her jump sideways.
    const READY_BODY_PX = -9.8 * .95;   // her ready stance, in screen pixels: every other set is slid to line up with this
    const CLAW_BODY_ART_X = [4.6, 11.6, 59.6, 94.1, 14.4];   // claw poses 1-5
    // V11.77: when each of the 5 poses shows during the 720ms swipe (ms from the start): crouch, coil, lunge, full reach (the hit lands at 300ms), settle
    const CLAW_POSE_AT = [0, 130, 230, 300, 500];
    function bodyArtX(state, i) {
        if (state === 'chase' || state === 'return' || state === 'recover') return 40.9;   // walk (average over the stride)
        if (state === 'hit') return -62.1;   // hurt reaction (her first picture; the reaction's own sway plays on top)
        if (state === 'heavyKick') return 11.6;   // bite
        if (state === 'claw') return CLAW_BODY_ART_X[i] ?? 0;   // V11.77: each of the 5 poses is a different width, so each has its own measured number
        if (state === 'ready' || state === 'windup' || state === 'dozy' || (state === 'intro' && zombieIntroNew)) return -9.8;
        return null;
    }
    function getZombieCombatFrame(nowMs) {
        const elapsed = Math.max(0, nowMs - S.zombieCombatStateStart);
        let deathNext = null, deathMix = 0;
        let frames = zombieCombatFrames.idle;
        let frameMs = 180;
        let index = 0;
        let targetHeight = 380;

        // v7.9: walking frames receive the new enlarged arena render and floor alignment.

        if (S.zombieCombatState === 'intro' && zombieIntroNew) {
            frames = zombieCombatFrames.intro2; targetHeight = 400;
            index = Math.min(frames.length - 1, Math.floor(elapsed / ZOMBIE_INTRO2_FRAME_MS));
        } else if (S.zombieCombatState === 'intro') {
            frames = zombieCombatFrames.claw;   // V9.34: the 3-2-1 now uses her claw-swipe frames, spread slowly over the countdown (the old freeze was too quick)
            targetHeight = 315;
            // V9.24: the new 61-frame 3-2-1 animation plays once across the countdown, then holds its last pose.
            {   // V9.30: only the calm first part of the clip is used (the later frames shuffle her feet on the spot, which looked like a treadmill)
                const e = Math.max(0, elapsed);
                index = Math.min(frames.length - 1, Math.floor(e / (ZOMBIE_INTRO_TOTAL_MS * .19)));
            }
        } else if (S.zombieCombatState === 'chase' || S.zombieCombatState === 'return') {
            frames = zombieCombatFrames.walk;
            // v8.9: walk is 10% smaller than the v8.8 visible walk size.
            targetHeight = 340;
            const cycleTime = ((S.zombieCombatWalkIndex % ZOMBIE_WALK_CYCLE_MS) + ZOMBIE_WALK_CYCLE_MS) % ZOMBIE_WALK_CYCLE_MS;
            let acc = 0;
            let sequenceIndex = 0;
            for (let i = 0; i < ZOMBIE_WALK_FRAME_MS.length; i++) {
                acc += ZOMBIE_WALK_FRAME_MS[i];
                if (cycleTime < acc) {
                    sequenceIndex = i;
                    break;
                }
            }
            index = ZOMBIE_WALK_SEQUENCE[sequenceIndex];
        } else if (S.zombieCombatState === 'claw') {
            frames = zombieCombatFrames.claw;
            // v8.11: regular attack is smaller than the walk.
            targetHeight = 315;
            index = 0;
            for (let k = 0; k < CLAW_POSE_AT.length; k++) if (elapsed >= CLAW_POSE_AT[k]) index = k;   // V11.77: poses are held for their own time, so the reach is on screen exactly when the hit lands
        } else if (S.zombieCombatState === 'heavyKick') {
            frames = zombieCombatFrames.heavyKick;
            targetHeight = 410;
            if (S.zombieBiteCaughtAt > 0) {
                const sinceCatch = Math.max(0, nowMs - S.zombieBiteCaughtAt);
                if (sinceCatch < 1000) index = 5;       // Frame 06: bite contact, held for one second.
                else if (sinceCatch < 1200) index = 6;  // Frame 07: recoil.
                else index = 7;                         // Frame 08: return to crouch.
            } else {
                // V9.30: she keeps crawling after Olly (loop the crawl frames) instead of freezing on the last lunge pose.
                const CRAWL_LOOP = [1, 2, 3, 4, 3, 2];
                if (elapsed < 140) index = 0;
                else index = CRAWL_LOOP[Math.floor((elapsed - 140) / 105) % CRAWL_LOOP.length];
            }
        } else if (S.zombieCombatState === 'death') {
            frames = zombieCombatFrames.death;
            targetHeight = 360;
            let acc = 0;
            index = frames.length - 1;
            for (let i = 0; i < ZOMBIE_DEATH_FRAME_MS.length; i++) {
                acc += ZOMBIE_DEATH_FRAME_MS[i];
                if (elapsed < acc) {
                    index = i;
                    // V9.48: blend into the next frame across the frame's time, so the fall is smooth movement instead of a slideshow of poses (the AI frames differ a lot from one to the next)
                    if (i + 1 < frames.length) { deathNext = frames[i + 1]; deathMix = 1 - (acc - elapsed) / ZOMBIE_DEATH_FRAME_MS[i]; }
                    break;
                }
            }
        } else if (S.zombieCombatState === 'hit') {
            frames = zombieCombatFrames.hurt;
            targetHeight = 330;   // V9.29: new hurt frames are drawn at their natural size (scale 1 below)
            const seq = S.zombieHitLong ? ZOMBIE_LONG_HURT_SEQUENCE : ZOMBIE_HURT_SEQUENCE;
            const times = S.zombieHitLong ? ZOMBIE_LONG_HURT_FRAME_MS : ZOMBIE_HURT_FRAME_MS;
            let acc = 0;
            index = seq[seq.length - 1];
            for (let i = 0; i < times.length; i++) {
                acc += times[i];
                if (elapsed < acc) {
                    index = seq[i];
                    break;
                }
            }
        } else if (S.zombieCombatState === 'ready' || S.zombieCombatState === 'windup' || S.zombieCombatState === 'dozy') {   // V10.68: 'dozy' = tutorial warm-up, she stands in her ready stance
            frames = zombieIntroNew ? zombieCombatFrames.intro2 : zombieCombatFrames.prep;   // V9.30: ready pose = settled stance of the 3-2-1 animation
            targetHeight = 400;
            index = zombieIntroNew ? 120 : 15;
        } else if (S.zombieCombatState === 'recover') {
            // After an attack, visibly walk/reposition instead of snapping back
            // into the crouch. The crouch returns before the next attack.
            frames = zombieCombatFrames.walk;
            targetHeight = 340;
            const cycleTime = ((S.zombieCombatWalkIndex % ZOMBIE_WALK_CYCLE_MS) + ZOMBIE_WALK_CYCLE_MS) % ZOMBIE_WALK_CYCLE_MS;
            let acc = 0;
            let sequenceIndex = 0;
            for (let i = 0; i < ZOMBIE_WALK_FRAME_MS.length; i++) {
                acc += ZOMBIE_WALK_FRAME_MS[i];
                if (cycleTime < acc) {
                    sequenceIndex = i;
                    break;
                }
            }
            index = ZOMBIE_WALK_SEQUENCE[sequenceIndex];
        } else {
            index = Math.floor(elapsed / frameMs) % frames.length;
        }

        // One fixed scale per animation set (never per frame) so she stays the same size within and between animations.
        // Scales were matched by the size of her hair bow across the walk, crouch, claw and bite art.
        // V9.46: re-matched by measuring the size of her hair bow in every set (it was 12.5 in the claw art up to 14.1 in the hurt art, about 12% apart); all are now ~13.2.
        let scale = 0;
        if (S.zombieCombatState === 'chase' || S.zombieCombatState === 'recover' || S.zombieCombatState === 'return') scale = .5;   // V10.86: new walk frames are 668px tall -> 334px on screen, same as before
        else if (S.zombieCombatState === 'claw' || (S.zombieCombatState === 'intro' && !zombieIntroNew)) scale = .655;
        else if (S.zombieCombatState === 'heavyKick') scale = .593;
        else if (S.zombieCombatState === 'ready' || S.zombieCombatState === 'windup' || S.zombieCombatState === 'dozy' || (S.zombieCombatState === 'intro' && zombieIntroNew)) scale = .95;
        else if (S.zombieCombatState === 'hit') scale = .67;   // V11.22: was .75 - her bow, skull and boots measured about 12% bigger in the hurt reaction than in her walk, claw and idle art, so it is shrunk to match
        else if (S.zombieCombatState === 'death') scale = 1 / 1.5;   // frames are stored at 1.5x for sharpness
        return { img: frames[index], targetHeight, frameIndex: index, scale, nextImg: deathNext, mix: deathMix };
    }

    // V11.69: code-only "vicious" effect for the claw swipe: three dark-red slash marks cut through the air in front of her hand as the swipe lands
    // (Settings > Effects > "Zombie Goth claw swipe: red slash marks", default ON). Deep red only - no white or pink flash. Nothing here changes damage or timing.
    function drawClawSlash(c, x, y, fwd, p) {
        const grow = Math.min(1, p * 2.2), fade = p < .55 ? 1 : Math.max(0, 1 - (p - .55) / .45);
        if (fade <= 0) return;
        c.save(); c.translate(x, y); c.scale(fwd, 1); c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
            const ox = i * 22, oy = i * 30;                       // the three marks sit side by side, each a little lower
            const sx = -10 + ox * .15, sy = -90 + oy;             // start: up and behind the hand
            const ex = 150 - ox * .3, ey = 10 + oy;               // end: down and out in front of her
            const cx = 70 + ox * .2, cy = -70 + oy;               // bend of the arc
            const t = grow;                                       // the mark is drawn from its start towards its end
            const px = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * ex, py = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ey;
            const qx = (1 - t) * sx + t * cx, qy = (1 - t) * sy + t * cy;
            c.globalAlpha = .9 * fade;
            c.strokeStyle = 'rgba(95,6,20,1)'; c.lineWidth = 11 - i * 1.5;
            c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(qx, qy, px, py); c.stroke();
            c.strokeStyle = 'rgba(214,28,52,1)'; c.lineWidth = 5 - i * .8;
            c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(qx, qy, px, py); c.stroke();
        }
        c.restore();
    }

    function drawZombieCombat(c, enemyX, enemyY, nowMs) {
        if (isPatriciaFight()) {
            S.drawPatriciaCombat(c, enemyX, enemyY, nowMs);
            return;
        }
        if (isChainFight()) {
            S.drawChainCombat(c, enemyX, enemyY, nowMs);
            return;
        }
        const useAI = !S.isBoss && S.target?.type === 'shambler';
        if (!useAI) {
            const legacyScale = S.target?.type === 'chain' ? 2.55 : 2.08;
            const renderY = S.target?.type === 'chain' ? enemyY - 15 : enemyY;
            drawZombieSprite(c, enemyX, renderY, S.target?.type || (S.isBoss ? 'chain' : 'shambler'), legacyScale, nowMs / 1000, false, S.player.x < enemyX ? 'left' : 'right');
            return;
        }

        let frame = getZombieCombatFrame(nowMs);
        let offsetX = 0;
        let rotation = 0;
        let alpha = 1;
        if (S.zombieCombatState === 'death' && S.zombieDeathStarted) alpha = Math.max(0, Math.min(1, (S.zombieDeathEndAt - nowMs) / 650));   // V9.80: like the Chain Goth, she fades away once she has fallen

        if (S.zombieCombatState === 'hit') {
            const total = S.zombieHitStaggerUntil - S.zombieHitReactionStart || 1;
            const p = Math.max(0, Math.min(1, (nowMs - S.zombieHitReactionStart) / total));
            const ease = 1 - Math.pow(1 - p, 2);
            // V11.61: was +direction. The fight code already moves her the full knockback distance the instant she is hit, so a +offset on top threw her TWICE as far
            // and then slid her back (the hit "pop"). Minus starts her where she was standing and slides her smoothly to the new spot.
            offsetX = -S.zombieHitDirection * S.zombieHitStrength * (1 - ease);
            rotation = S.zombieHitDirection * -0.13 * (1 - ease);
            // V10.98: the old 115ms half-see-through "flash" stacked with the frame crossfade and made her blink during the hurt reaction. The shake and lean already sell the hit.
        }

        if (S.zombieCombatState === 'windup' && !S.enemyLeaving) {   // she coils and trembles harder as the attack nears, instead of freezing
            const wp = Math.max(0, Math.min(1, (nowMs - S.zombieCombatStateStart) / (S.zombieCombatAttackType === 'heavyKick' ? BITE_WINDUP_MS : clawWindup())));
            offsetX += Math.sin(nowMs / 26) * (1.5 + 4.5 * wp);
        }
        if (S.zombieCombatState === 'dozy') {   // V10.68: tutorial warm-up - a slow, sleepy sway
            offsetX += Math.sin(nowMs / 700) * 6;
            rotation += Math.sin(nowMs / 700) * .025;
        }
        const face = S.enemyLeaving ? (S.enemyLeaving.dir < 0 ? 'left' : 'right') : S.zombieCombatState === 'return' ? (S.zombieReturnDir < 0 ? 'left' : 'right') : (S.player.x < enemyX ? 'left' : 'right');
        const walking = S.zombieCombatState === 'chase' || S.zombieCombatState === 'return';
        const dying = S.zombieCombatState === 'death';
        // v8.6: attack/death/pre-post assets are authored facing LEFT.
        // Flip only when Olly is to the right of Zombie so the action points toward him.
        const sourceFacing = 'left';
        // The new walk frames are tightly cropped to the actual character pixels.
        // Their bottom edge should sit directly on the same combat floor as Olly.
        // Existing attack frames retain their previous rendering offset.
        // v8.9: walk and attack are deliberately 10% smaller; every other
        // Zombie combat animation is 20% larger than its v8.8 size.
        const renderGroundY = (walking || dying || S.zombieCombatState === 'claw' || S.zombieCombatState === 'recover' || S.zombieCombatState === 'intro' || S.zombieCombatState === 'ready' || S.zombieCombatState === 'windup' || S.zombieCombatState === 'dozy' || S.zombieCombatState === 'hit') ? enemyY + 25 : enemyY + 22;
        // The Ankle Biter frames are wide, low-to-the-ground poses. Give this
        // attack a width cap matching Zombie Goth's normal combat footprint so
        // the horizontal artwork does not become enormous on screen.
        // Increased by a further 10% so the bite-contact pose reads clearly.
        const renderMaxWidth = 1400;
        // V11.61: every set of her pictures was cut with her standing at a different spot inside its canvas (her body sits anywhere from 60 art-pixels left of the
        // middle in the hurt art to 95 right of it in claw frame 4), and the claw frames are even different widths. Drawn centred, her feet jumped sideways every
        // time one set changed to another and on every claw frame (that is the "glitchy" claw swipe and the hit pop). We measured where her body really is in each
        // picture (bodyArtX) and slide the picture so it always lands on the same spot as in her ready stance.
        {
            const bx = bodyArtX(S.zombieCombatState, frame.frameIndex);
            if (bx != null) offsetX += (face === sourceFacing ? 1 : -1) * (READY_BODY_PX - bx * frame.scale);
        }
        const renderHeight = (frame.scale && frame.img && frame.img.naturalHeight) ? Math.round(frame.img.naturalHeight * frame.scale) : Math.round(frame.targetHeight);
        const deathFloorOffset = dying ? ZOMBIE_DEATH_FLOOR_OFFSET : 0;
        let deathSink = 0;   // she sinks a little as her knees give way, then the body falls

        // V11.64: NO MORE CROSSFADES. Her pictures used to be blended into each other for 90 ms whenever she changed pose. The old picture stayed solid underneath
        // while the new one faded in on top, so for a moment you saw TWO of her (two heads, see-through body): that was the ghosting in the walk and the claw swipe.
        // The pictures are now lined up with each other (bodyArtX above), so a plain hard swap no longer pops.
        S.zombieXfade = null;
        drawCombatImage(c, frame.img, enemyX, renderGroundY, renderHeight, face, renderMaxWidth, alpha, offsetX, rotation, sourceFacing, deathFloorOffset + deathSink);
        S.zombieLastDrawImg = { img: frame.img, groundY: renderGroundY, h: renderHeight, face, offsetX, rotation, t: nowMs, state: S.zombieCombatState };
        if (dying && frame.nextImg && frame.mix > .02) {
            const nh = (frame.scale && frame.nextImg.naturalHeight) ? Math.round(frame.nextImg.naturalHeight * frame.scale) : renderHeight;
            drawCombatImage(c, frame.nextImg, enemyX, renderGroundY, nh, face, renderMaxWidth, alpha * frame.mix, offsetX, rotation, sourceFacing, deathFloorOffset + deathSink);
        }

        // V11.69: red slash marks while the swipe lands (200 to 500 ms into the claw state)
        if (S.zombieCombatState === 'claw' && window.ggPrefs?.clawFx !== false && !window.ggPrefs?.lowGfx) {
            const ce = nowMs - S.zombieCombatStateStart;
            if (ce >= 250 && ce < 560) drawClawSlash(c, enemyX + offsetX + (face === 'left' ? -95 : 95), renderGroundY - 255, face === 'left' ? -1 : 1, (ce - 250) / 310);
        }

        // V10.68: tutorial warm-up - little "z"s drift up from her head while she is still half asleep.
        if (S.zombieCombatState === 'dozy') {
            c.save();
            c.textAlign = 'center';
            for (let i = 0; i < 3; i++) {
                const p = ((nowMs / 2400) + i / 3) % 1;
                c.globalAlpha = Math.sin(p * Math.PI) * .85;
                c.font = `italic 700 ${Math.round(26 + p * 22)}px Georgia, serif`;
                const zx = enemyX - 10 + p * 50 + Math.sin(p * 6) * 6, zy = enemyY - 235 - p * 85;
                c.lineWidth = 4; c.strokeStyle = '#1a0f1c'; c.strokeText('z', zx, zy);   // dark outline so they show against the sky
                c.fillStyle = '#ffd9e8'; c.fillText('z', zx, zy);
            }
            c.restore();
        }
    }

    function triggerZombieDeath(nowMs) {
        if (S.mode !== 'combat' || S.isBoss || S.target?.type !== 'shambler' || S.zombieDeathStarted)
            return;

        S.zombieDeathStarted = true;
        playSfx('zombie-death', .9);
        setTimeout(() => { if (S.mode === 'combat' && S.zombieDeathStarted) { playSfx('olly-thud', .55, .8); kickShake(6, 220); } }, ZOMBIE_DEATH_KNEES_AT_MS);   // the thud as her knees hit the floor
        setTimeout(() => { if (S.mode === 'combat' && S.zombieDeathStarted) { playSfx('olly-thud', .85, .7); kickShake(9, 300); } }, ZOMBIE_DEATH_IMPACT_AT_MS);   // V10.98: the heavy thud as she hits the floor (she only had the knees thud before), same as the Chain Goth's
        S.zombieDeathEndAt = nowMs + ZOMBIE_DEATH_TOTAL_MS + ZOMBIE_DEATH_HOLD_FIXED;
        S.zombieCombatState = 'death';
        S.zombieCombatStateStart = nowMs;
        S.zombieCombatAttackHit = true;
        S.enemyAttackPhase = 'death';
        S.zombieCombatNextDecision = Infinity;
        ui.combatStatus.textContent = '💀 ZOMBIE GOTH DEFEATED.';
    }

    // V11.99: HER BRAIN. She always did claw, claw, bite in that order at one fixed speed. Outside the tutorial she now reads Olly (S.olly):
    //  - he is out of breath: she is quicker to the next attack;
    //  - he keeps his distance: she drops and crawls after him instead of plodding over (never two bites in a row);
    //  - he rolls the moment he sees the ring: she sometimes holds the claw up a beat longer (the ring stretches with it);
    //  - under half health, a claw that missed can be followed straight away by a second one (its own pink ring, so it can be dodged or interrupted).
    // The tutorial fight is untouched.
    let clawHold = 0, clawsSinceBite = 0, lastWasBite = false, secondClaw = false;
    // V12.16: SHE STALKS. Whenever Olly has put some room between them she no longer just walks into his fists: she drops into her crouch a step outside
    // his reach and waits for a mistake. The moment he swings at nothing, or runs out of breath, she rushes him with her claws already up. If he does
    // nothing at all she loses patience after a second or so. (Never in the tutorial fight.)
    const STRIKE_FROM = 150;   // V12.16: was 135, but the two of them are never closer than 140, so with Olly backed against a wall she walked on the spot for ever and never attacked
    const STALK_NEAR = 165, STALK_FAR = 310, POUNCE_SPEED = 430;
    let stalkUntil = 0, stalked = false, pounce = false;
    const forgetStalk = () => { stalkUntil = 0; stalked = pounce = false; };
    const smart = () => !S.combatTutorial?.teaching?.();
    const hurtHalf = () => S.combatHp <= (S.target?.maxHp || 100) / 2;
    const CLAW_WINDUP_MS = 470, FAR_BITE = 420;
    function clawWindup() { return S.combatTutorial?.clawWindupMs?.() || (CLAW_WINDUP_MS + clawHold); }   // the wind-up, the ring and the trembling all read this one number
    function wantsBite() {
        if (lastWasBite) return false;
        if (clawsSinceBite >= 3) return true;
        const o = S.olly;
        return o.choose({ claw: 3 + (o.punches(2500) >= 2 ? 2 : 0), bite: (clawsSinceBite >= 1 ? 1.5 : .4) + (o.stillFor() > 1500 ? 1.5 : 0) + (o.dodges(6000) >= 2 ? 1 : 0) }) === 'bite';
    }
    function chooseZombieAttack(nowMs, forced) {
        // v8.11: deterministic pattern = at least two normal attacks,
        // then the approved heavy attack, followed by a longer attack break.
        // V10.68: during the combat tutorial the bite is held back until Olly has handled the claw.
        const biteAllowed = S.combatTutorial ? S.combatTutorial.allowBite() : true;
        const isHeavy = smart() ? (forced ? forced === 'bite' : wantsBite()) : S.zombieAttackCycle >= 2 && biteAllowed;
        secondClaw = forced === 'claw';
        forgetStalk();   // V12.16
        lastWasBite = isHeavy; clawsSinceBite = isHeavy ? 0 : clawsSinceBite + 1;
        clawHold = !isHeavy && smart() ? S.olly.hold(320) : 0;
        S.olly.expectHit(isHeavy ? BITE_WINDUP_MS + 200 : clawWindup() + 300);
        S.zombieCombatAttackType = isHeavy ? 'heavyKick' : 'claw';
        if (isHeavy) {
            S.zombieBiteEvaded = false;
            S.zombieBiteCaughtAt = 0;
            S.zombieBiteHoldUntil = 0;
            S.zombieBiteHoldX = 0;
        }
        S.zombieAttackCycle = isHeavy || !biteAllowed && S.zombieAttackCycle >= 2 ? 0 : S.zombieAttackCycle + 1;
        S.zombieCombatAttackHit = false;
        S.zombieCombatState = 'windup';
        S.zombieCombatStateStart = nowMs;
        S.enemyAttackPhase = 'windup';
        playZombieSound(isHeavy ? 'biteWindup' : 'clawWindup');   // 31 Dec: code-made wind-up sound that matches the ring colour
        queueRingTutorial(isHeavy ? 'red' : 'pink');
        ui.combatStatus.textContent = isHeavy
            ? '⚠️ The Zombie Goth is charging a HEAVY ATTACK.'
            : 'The Zombie Goth draws back her claws.';
    }

    function updateZombieAI(dt, nowMs) {
        if (S.mode !== 'combat' || S.isBoss || S.target?.type !== 'shambler' || S.playerDeathTriggered)
            return;

        if (S.zombieIntroActive) {
            if (nowMs >= S.zombieIntroEndAt) {
                S.zombieIntroActive = false;
                clawHold = clawsSinceBite = 0; lastWasBite = secondClaw = false; forgetStalk();   // V11.99: a fresh fight
                // V10.96: in the tutorial warm-up she goes straight from the 3-2-1 into her sleepy stance. Before, she was
                // 'chase' for one frame first, which flashed a walking pose for a split second.
                S.zombieCombatState = S.combatTutorial?.holdAttacks() ? 'dozy' : 'chase';
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatNextDecision = nowMs;
                S.zombieCombatWalkIndex = 0;
                S.enemyAttackPhase = null;
                ui.combatStatus.textContent = 'The Zombie Goth is coming for you. Get ready.';
            }
            return;
        }

        if (S.zombieCombatState === 'death') {
            if (nowMs >= S.zombieDeathEndAt)
                endCombat(true);
            return;
        }

        if (S.zombieCombatState === 'hit') {
            if (nowMs >= S.zombieHitStaggerUntil) {
                S.zombieHitLong = false; forgetStalk();
                S.zombieCombatNextDecision = nowMs + 220;
                S.enemyAttackPhase = null;
                // V11.22: this used to always go through 'chase' first. In the tutorial warm-up (and whenever she was already next to Olly) that showed ONE walking
                // frame, in a random pose, before she settled into her glowing-eyes stance: the pop Scarlett kept seeing after a hit. Now she goes straight to the right state.
                const near = Math.abs(S.player.x - S.zombieCombatX) <= STRIKE_FROM;
                if (S.combatTutorial?.holdAttacks()) S.zombieCombatState = 'dozy';
                else if (near && !S.combatTutorial?.isReturning()) S.zombieCombatState = 'ready';
                else S.zombieCombatState = 'chase';
                if (S.zombieCombatState === 'chase') S.zombieCombatWalkIndex = 0;   // V11.84: a new walk always starts at the first, upright frame (it used to resume at a random point of the old stride)
                S.zombieCombatStateStart = S.zombieCombatState === 'ready' ? nowMs - 30 : nowMs;
            }
            return;
        }

        // V10.96: after the warm-up she walks back to her starting spot, then the real 3-2-1 plays.
        if (S.combatTutorial?.isReturning()) {
            const home = COMBAT_W - 320, gap = home - S.zombieCombatX;
            if (S.zombieCombatState !== 'return') { S.zombieCombatState = 'return'; S.zombieCombatStateStart = nowMs; S.enemyAttackPhase = null; }
            S.zombieReturnDir = gap < 0 ? -1 : 1;
            if (Math.abs(gap) > 3) {
                S.zombieCombatX += S.zombieReturnDir * Math.min(Math.abs(gap), 230 * dt);
                S.zombieCombatWalkIndex += dt * 1000;
            } else { S.zombieCombatX = home; S.combatTutorial.returnedHome(nowMs); }
            return;
        }
        // V10.68: combat tutorial warm-up - she is still waking up and does not attack.
        if (S.combatTutorial?.holdAttacks()) {
            if (S.zombieCombatState !== 'dozy') {
                S.zombieCombatState = 'dozy';
                S.zombieCombatStateStart = nowMs;
                S.enemyAttackPhase = null;
            }
            return;
        }
        if (S.zombieCombatState === 'dozy') {   // warm-up over: she wakes up and comes for him
            S.zombieCombatState = 'chase';
            S.zombieCombatWalkIndex = 0;   // V11.84: start the walk from its first frame
            S.zombieCombatStateStart = nowMs;
        }

        const dx = S.player.x - S.zombieCombatX;
        const distance = Math.abs(dx);
        const direction = dx < 0 ? -1 : 1;

        if (S.zombieCombatState === 'ready') {
            // Show the crouched pose only when she is close enough to attack.
            // If Olly has moved away, return straight to the walking chase.
            // V11.92: this used to flip back to the walk the instant Olly was 1 px past 135, while the walk flips to this crouch at 135 - so with Olly backing off
            // (or being nudged) right on that line she changed walk -> crouch -> walk every frame, and the crouch picture (glowing eyes, bigger, different pose)
            // flashed in between her walking frames. That was the "glowing eye flash" in the walk. Now she needs Olly to be clearly further away (165) to start walking again.
            if (stalkUntil) {   // V12.16: crouched just out of reach, watching him
                const o = S.olly, mistake = o.punches(260) > 0 || o.tired();
                if (distance > STALK_NEAR && distance < STALK_FAR + 60 && nowMs < stalkUntil && !mistake) return;
                stalkUntil = 0;
                if (distance > STALK_NEAR) pounce = distance < STALK_FAR + 60;
                else S.zombieCombatStateStart = nowMs - 130;   // he walked right up to her: she answers quickly
            }
            if (distance > 165) {
                S.zombieCombatState = 'chase';
                S.zombieCombatWalkIndex = 0;   // V11.84: start the walk from its first frame
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatNextDecision = nowMs;
            } else if (nowMs - S.zombieCombatStateStart >= 250) {
                chooseZombieAttack(nowMs);
            }
            return;
        }

        if (S.zombieCombatState === 'chase') {
            if (smart() && (clawsSinceBite >= 1 || S.olly.farFor() > 2400) && distance > FAR_BITE && S.olly.farFor() > 1100 && nowMs >= S.zombieCombatNextDecision) {   // V11.99: he is keeping well away, so she goes down on all fours and comes after him
                chooseZombieAttack(nowMs, 'bite');
                return;
            }
            if (smart() && distance > 230 && S.olly.speed() * direction > 170 && nowMs - S.zombieCombatStateStart > (lastWasBite ? 2600 : 1300)) {   // V12.16: he keeps running away and she cannot catch him on foot: she runs him down on all fours
                chooseZombieAttack(nowMs, 'bite');
                return;
            }
            if (smart() && !stalked && !S.olly.tired() && distance > 208 && distance < STALK_FAR) {   // V12.16: close, but not close enough for his fists: she stops and stalks
                stalked = true; stalkUntil = nowMs + (hurtHalf() ? 450 : 650) + Math.random() * 600;
                S.zombieCombatState = 'ready'; S.zombieCombatStateStart = nowMs;
                return;
            }
            if (distance > STRIKE_FROM) {
                const desiredX = S.player.x - direction * 100;
                const targetX = Math.max(170, Math.min(COMBAT_W - 170, desiredX));   // V10.96: was 280 - standing against the left wall put Olly out of her reach for ever, so she never attacked
                const step = Math.min(Math.abs(targetX - S.zombieCombatX), (pounce ? POUNCE_SPEED : 230) * dt);   // V9.28: was 135. V10.96: 175 -> 230, she felt too slow
                S.zombieCombatX += (targetX >= S.zombieCombatX ? 1 : -1) * step;
                S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX));
                S.zombieCombatWalkIndex += dt * 1000;
                S.zombieCombatPrevX = S.zombieCombatX;
                return;
            }
            if (pounce || nowMs >= S.zombieCombatNextDecision) {
                chooseZombieAttack(nowMs);
            } else {
                // V10.98: she used to freeze mid-stride while waiting to attack (e.g. just after a hurt reaction). Now she settles into her ready stance instead.
                S.zombieCombatState = 'ready';
                S.zombieCombatStateStart = Math.min(nowMs, S.zombieCombatNextDecision - 250);
            }
            return;
        }

        if (S.zombieCombatState === 'windup') {
            const windup = S.zombieCombatAttackType === 'heavyKick' ? BITE_WINDUP_MS : clawWindup();   // V9.80: a bit snappier. V10.96: the tutorial gives the pink ring longer so the lesson is doable
            // V9.28: she keeps stalking Olly while she winds up (she used to stand still, so stepping away was free)
            if (distance > 105) {
                S.zombieCombatX += direction * Math.min(distance - 105, (clawHold ? 270 : smart() ? 200 : 120) * dt);   // V11.99: 120 in the tutorial, 200 after it, 270 while she holds the claw up: rolling back out of reach is no longer enough on its own, he has to roll at the right moment
                S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX));
                S.zombieCombatWalkIndex += dt * 1000;
            }
            if (nowMs - S.zombieCombatStateStart >= windup) {
                S.zombieCombatState = S.zombieCombatAttackType;
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatAttackHit = false;
                S.enemyAttackPhase = 'active';
                if (S.zombieCombatAttackType === 'claw') playZombieSound('clawSwipe');   // the swipe whoosh as the claw comes out (the hit lands ~0.3 s later)
            }
            return;
        }

        if (S.zombieCombatState === 'claw' || S.zombieCombatState === 'heavyKick') {
            const elapsed = nowMs - S.zombieCombatStateStart;
            const heavy = S.zombieCombatState === 'heavyKick';

            if (heavy) {
                // Crawl towards Olly at a slightly slower pace. If she reaches
                // him while he is grounded and not dodging, the bite connects.
                // Jumping or dodging can still avoid the catch.
                // V9.19: a dodge that starts while the red ring is closing in (or just as she lunges) beats the bite.
                // Before, the 0.6s dodge was often over by the time she reached him, so well-timed dodges still got caught.
                // V9.97: tightened the evade window from -800/+350 to -200/+350. The old 800ms pre-window
                // meant any jump/dodge during most of the 1150ms windup auto-evaded the bite, so the
                // zombie would visually crawl right onto Olly but never actually bite. Now only a
                // dodge/jump within 200ms before the lunge (i.e. late in the windup) or 350ms after counts.
                if (!S.zombieBiteEvaded && S.zombieBiteCaughtAt === 0 && Math.max(S.lastDodgeStart, S.lastJumpStart) >= S.zombieCombatStateStart - 200 && Math.max(S.lastDodgeStart, S.lastJumpStart) <= S.zombieCombatStateStart + 350) {
                    S.zombieBiteEvaded = true;
                    ui.combatStatus.textContent = '↪ BITE avoided!';
                }
                if (S.zombieBiteCaughtAt === 0) {   // V9.30: keeps chasing even after a dodge (she just can't bite him)
                    const trackingDx = S.player.x - S.zombieCombatX;
                    const trackingDirection = trackingDx < 0 ? -1 : 1;
                    const trackingGap = 32;   // V9.81: she now crawls right up onto Olly instead of stopping short
                    const desiredX = S.player.x - trackingDirection * trackingGap;
                    const targetX = Math.max(170, Math.min(COMBAT_W - 170, desiredX));
                    const crawlStep = Math.min(Math.abs(targetX - S.zombieCombatX), (S.zombieBiteEvaded ? 300 : 400) * dt);
                    if (crawlStep > 0.5) {
                        S.zombieCombatX += (targetX >= S.zombieCombatX ? 1 : -1) * crawlStep;
                        S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX));
                        S.zombieCombatWalkIndex += dt * 1000;
                    }

                    const catchDistance = Math.abs(S.player.x - S.zombieCombatX);
                    const canCatch = nowMs >= S.dodgeUntil && !(S.jumping || S.jumpOffset < -20);   // V9.80: if she crawls right onto Olly while he's grounded she bites - you must be mid-dodge or airborne AT contact
                    if (canCatch && catchDistance <= 85) {   // V9.81: must actually be on top of him, not just nearby (was 215, way too generous)
                        S.zombieBiteCaughtAt = nowMs || 1;
                        S.zombieBiteHoldX = S.player.x;
                        S.zombieBiteHoldUntil = nowMs + 1000;
                        S.zombieCombatAttackHit = true;
                        playZombieSound('biteSnap');   // the bite connects
                        applyZombieDamage(10, 220, 0, nowMs, 'HEAVY ATTACK', true);
                        // Keep the hold anchor aligned if arena-edge handling nudges Olly inward.
                        S.zombieBiteHoldX = S.player.x;
                    }
                } else if (nowMs < S.zombieBiteHoldUntil) {
                    // Keep Olly exactly where the bite made contact.
                    S.player.x = S.zombieBiteHoldX;
                    S.jumping = false;
                    S.jumpT = 1;
                    S.jumpOffset = 0;
                }
            }

            // V9.90: this used to require landing inside a 300-500ms WINDOW to register the hit at
            // all. zombieCombatAttackHit already stops it from re-firing, so the upper bound did
            // nothing but create a failure mode: any frame-timing stall (asset decode, GC pause,
            // a dropped frame) that skipped elapsed clean over 500ms meant the swipe just never
            // applied damage - no hit, no miss message, nothing - and the next windup looked
            // identical, so it read as "she never actually attacks." A stall that pushes elapsed
            // past 300ms should still land the hit it was already past due to play, not skip it.
            if (!heavy && smart() && elapsed >= 130 && elapsed < 300 && distance > 110) {   // V11.99: she steps into the swipe while her lunge picture is up (60 px at most)
                S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX + direction * Math.min(distance - 110, 350 * dt)));
            }
            if (!heavy && !S.zombieCombatAttackHit && elapsed >= 300) {
                S.zombieCombatAttackHit = true;
                applyZombieDamage(7, 165, 38, nowMs, 'CLAW SWIPE');
            }

            // A successful bite holds contact for 1s, then plays recoil and
            // return frames for another 400ms. A missed bite times out cleanly.
            const attackCompleteAt = heavy
                ? (S.zombieBiteCaughtAt > 0 ? (S.zombieBiteHoldUntil - S.zombieCombatStateStart + 400) : 2200)
                : 720;
            if (elapsed >= attackCompleteAt) {
                const missed = nowMs - Math.max(S.lastDodgeStart, S.lastJumpStart) < 1100;
                if (!heavy && smart() && !secondClaw && hurtHalf() && missed && distance < 330 && Math.random() < .6) {   // V11.99: he slipped the first claw: straight into a second
                    chooseZombieAttack(nowMs, 'claw');
                    return;
                }
                S.zombieCombatState = 'recover';
                S.zombieCombatStateStart = nowMs;
                S.zombieRecoveryDuration = (heavy ? 1050 : 430) * (smart() && S.olly.tired() ? .65 : smart() && hurtHalf() ? .8 : 1);   // V9.80: shorter breather. V11.99: shorter still while he is out of breath
                S.enemyAttackPhase = 'recover';
            }
            return;
        }

        if (S.zombieCombatState === 'recover') {
            // Use recovery to step back into a readable melee distance. This is
            // also the requested walk phase between claw/kick attacks.
            const desiredX = S.player.x - direction * 100;
            const step = Math.min(Math.abs(desiredX - S.zombieCombatX), (smart() && S.olly.tired() ? 170 : 95) * dt);
            if (step > 0.5) {
                S.zombieCombatX += (desiredX >= S.zombieCombatX ? 1 : -1) * step;
                S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX));
            }
            S.zombieCombatWalkIndex += dt * 1000;
            if (nowMs - S.zombieCombatStateStart >= S.zombieRecoveryDuration) {
                S.zombieCombatState = 'ready';
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatNextDecision = nowMs + 250;
                S.enemyAttackPhase = null;
            }
            return;
        }
    }
    return { drawZombieCombat, triggerZombieDeath, updateZombieAI, clawWindup };
}

export { ZOMBIE_COUNTDOWN_PHASE_MS, ZOMBIE_HURT_TOTAL_MS, ZOMBIE_INTRO_TOTAL_MS, ZOMBIE_LONG_HURT_TOTAL_MS, setZombieIntroMode, setZombieIntroNew, zombieCombatFrames, zombieCountdownFrames, zombieIntroMode };
