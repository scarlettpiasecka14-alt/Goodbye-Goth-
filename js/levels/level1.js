/* Goodbye Goth V9.4 - Chain Goth fight (AI + all seven animations: intro, walk, swipe, spin, stun, hurt, death) on top of V9.0 map cleanup and the v8.11 Zombie Goth AI. */
import { playSfx, playFunhouseSound, playMagicZap, playVoiceLine, stopVoiceLine, playRandomSfx, playMusic, preloadSfx, setLoopSfx, kickAudio, setClubAlias, setClubPlaylist, muffleMusic, duckMusic, setLevelMapMusic, playKeyChime, playBatChime, playBatFlap, playBatShimmer, playRewardChime, playDaggerSnap, playTentacleWarning } from '../audio.js?v=12350';
import { activeKey, readTutorial, writeTutorial, resetTutorials } from '../saves.js?v=12350';
import { actionHint, hintHTML, unlockControl, isUsingPad, actionForKey } from '../controls.js?v=12350';
// V9.94: Level 2 runs on this same engine (createLevel1(ui, { level: 2 })). Its settings live in
// level2-config.js; the parts this file doesn't have (Find the Princess, Devil's Fingers, Sophia)
// are borrowed from level2.js. With no level option everything below behaves exactly as Level 1.
import { LEVEL2 } from './level2-config.js?v=12350';
import { createLevel2 } from './level2.js?v=12350';
import { LEVEL5 } from './level5-config.js?v=12350';   // Level 5, the content house (rooms, like Level 3)
import { LEVEL4 } from './level4-config.js?v=12350';   // Level 4, Candyland (one double-width map)
import { createKisses } from './kisses.js?v=12350';
import { LEVEL6 } from './level6-config.js?v=12350';   // Level 6, the fairground and its funhouse (rooms, like Level 5)
import { createFunhouse } from './funhouse.js?v=12350';
import { createPerfectPhoto } from './perfect-photo.js?v=12350';
import { showBossPreview } from '../bosses/level4-boss-preview.js?v=12350';
import { LEVEL3, GUEST_LIST_SPOT, L3_PROPS, L3_PROP_DIR } from './level3-config.js?v=12350';   // V11.40: Level 3, The Lost Souls Club (a level made of rooms)
import { createLevel3 } from './level3.js?v=12350';   // its relationship challenge, Princess Burrito
import { fogFor } from '../engine/fog-config.js?v=12350';   // V11.67: one fog settings block per level
import { drawExitArrow, exitDir } from '../engine/exit-arrow.js?v=12350';   // V12.34: the one arrow that marks the way out of every room
import { createClubDecor } from '../engine/club-decor.js?v=12350';   // V11.88: Level 3 atmosphere (smoke, flames, disco ball, dust, glitter, bats)
import { createMapDecor } from '../engine/map-decor.js?v=12350';   // V11.85: Level 1 map atmosphere (cobwebs, ivy, wax, mist, moths, bat fly-bys, crow)
import { createLevel2Decor } from '../engine/level2-decor.js?v=12350';   // V11.86: Level 2 leaves, fireflies, spores, ivy, mushrooms, webs
import { later, loadArt } from '../engine/lazy-art.js?v=12350';   // pictures wait here until the level (or the fight) that uses them opens
import { createFx, fxOn, groundShadow } from '../engine/fx.js?v=12350';   // V11.30: glow, particles, vignette, reflections, optional darkness
import { createOllyReader } from '../engine/olly-reader.js?v=12350';   // V11.99: what every enemy knows about how Olly fights
import { createFoe, preloadLevel2Foes } from './level2-foes.js?v=12350';
import { drawAcidEyes, acidSway } from '../engine/olly-acid-eyes.js?v=12350';   // V11.65: spiral eyes + sway while Devil's Fingers' acid has him
import { preloadFireGoth } from '../bosses/fire-goth.js?v=12350';
import { preloadIceGoth } from '../bosses/ice-goth.js?v=12350';   // Level 4's Ice Goth
import { preloadPhoneZombie } from '../bosses/phone-zombie.js?v=12350';   // Level 5's iPhone Zombie Goth
import { preloadRussianBot } from '../bosses/russian-bot.js?v=12350';   // Level 5's Russian Bot Goth
import { tuning } from '../fight-tuning.js?v=12350';
import { preloadGinger } from '../bosses/ginger.js?v=12350';
import { preloadTiktokGoth } from '../bosses/tiktok-goth.js?v=12350';
import { preloadArabella } from '../bosses/arabella.js?v=12350';
import { showCauldronScene, ARABELLA_ITEMS, arabellaIcon, HORN_USES, HORN_DAMAGE, VIAL_DRAIN_PER_MIN, FURY_MULT } from '../engine/arabella-rewards.js?v=12350';   // V11.85: Arabella's prize
import { createFightBow } from '../engine/fight-bow.js?v=12350';   // 25 Dec: Olly's bow in every fight once he owns it
import { createBossAftermath } from '../engine/boss-aftermath.js?v=12350';   // V10.95: pick-ups, bow practice and Tom after Sophia   // V9.96: Devil's Fingers + Sophia on this fight screen
import { holdForBag, releaseBagHold, tickSlowMo, pausedAt, gnow, BITE_WINDUP_MS, RING_TUTORIAL_ASPECT, holdForTutorial, releaseTutorialHold, showRingTutorial, drawAttackRing, prefOn, SH, shakeUntil, shakeMag, shakeStart, kickShake, OLLY_DRAW_FOOT_OFFSET, zombieSprites, drawZombieSprite } from '../engine/shared.js?v=12350';
import { zombieCombatFrames, zombieIntroMode, setZombieIntroMode, setZombieIntroNew, zombieCountdownFrames, ZOMBIE_HURT_TOTAL_MS, ZOMBIE_COUNTDOWN_PHASE_MS, ZOMBIE_INTRO_TOTAL_MS, ZOMBIE_LONG_HURT_TOTAL_MS, createZombieGothFight } from '../bosses/zombie-goth.js?v=12350';
import { mountHeavyPractice } from '../engine/heavy-practice.js?v=12350';   // V10.75
import { createCombatTutorial } from '../engine/combat-tutorial.js?v=12350';
import { createCemeteryBat, showSpecialDiscovery } from '../engine/cemetery-bat.js?v=12350';
import { createBoundDagger } from '../engine/bound-dagger.js?v=12350';   // V11.26: the Bound Dagger (Level 2)   // V11.25: the Cemetery Bat
import { drawInspectPill } from '../engine/cemetery-bat.js?v=12350';
import { drawCuriosityGlow, flushCuriosityHum } from '../engine/curiosity-glow.js?v=12350';   // V11.78: purple sparks + hum instead of an always-on INSPECT label
import { createGuestList } from '../engine/guest-list.js?v=12350';   // the Fading Guest List curiosity (Level 3)
import { createLastWaltz } from '../engine/last-waltz.js?v=12350';   // The Last Waltz music box curiosity (Level 4)
import { createLensOfDesire } from '../engine/lens-of-desire.js?v=12350';   // The Lens of Desire curiosity (Level 5)
import { createDjBooth, djCardImage } from '../engine/dj-booth.js?v=12350';   // V11.61: the DJ booth pop-up (Level 3)
import { DJ_PLAYLISTS, DJ_BOOTH, DJ_TEXT, DJ_ENCOUNTER, DJ_ICON, DJ_ICON_H } from './level3-djbooth-config.js?v=12350';
import { playTomTalk } from '../engine/tom-talk.js?v=12350';   // V10.82: Stardew-style Tom conversation   // V10.68: the Zombie Goth fight teaches the controls
import { CHAIN_ATLAS_DATA, chainAtlas, CHAIN_STUN_HITS, CHAIN_STUN_HIT_WINDOW_MS, CHAIN_STUN_MS, CHAIN_HURT_NORMAL_MS, CHAIN_HURT_HEAVY_MS, setChainHard, createChainGothFight } from '../bosses/chain-goth.js?v=12350';
import { patAtlas, preloadPatriciaEssentials, loadPatriciaAssets, PAT_HP, PAT_FLOOR_SHIFT, PAT_OLLY_SCALE, VEIL_IMMUNITY_MS, PAT_STUN_MS, PAT_STUN_HITS, PAT_STUN_WINDOW_MS, PAT_STUN_COOLDOWN_MS, chestPack, createPatriciaFight } from '../bosses/patricia.js?v=12350';
import { createVault } from '../engine/vault.js?v=12350';   // V11.75: the Lost Souls Vault side quest and the Soul Turner's menu
const GOTH_HURT_SFX = ['goth-hurt-1', 'goth-hurt-2', 'goth-hurt-3', 'goth-hurt-4'];
// Floor warning rings. pink = attack incoming (jump or dodge), yellow = must JUMP it, red = must DODGE it (jumping won't help).
const COMBO_WINDOW_MS = 2000;   // V11.84: a pause this long (was 1.5 s) with no swing resets the combo, per Scarlett
const COMBO_PUNCHES = 3;   // V9.80: three swings then a rest (the HUD shows 3 pips)
const RING_FLOOR_OFFSET = 62;   // how far below Olly's ground line the Zombie Goth's ring sits
// V9.83: these were never preloaded, so the FIRST time each ring showed, the card rendered small/squarish (no intrinsic
// image size yet) and then visibly reflowed to its real shape once the webp finished loading a moment later ("pops up
// as a dark square, then changes shape, then actually pops up"). Kick off the real download the instant the game loads.
const ringTutorialImgs = {};
for (const k of Object.keys(RING_TUTORIAL_ASPECT)) { const im = new Image(); ringTutorialImgs[k] = later('fight', im, `assets/tutorial/ring-${k}.webp?v=12350`); }
function ringTutorialSeen(kind) { return !!readTutorial()[kind]; }   // V11.85: per save slot
export function resetRingTutorials() { resetTutorials(); }   // V11.85: only the active slot's lessons
// V9.23: how close the map camera is (was 1.42; 1.7 in V9.23). Bigger = closer, characters and objects look larger.
let MAP_ZOOM = 1.5;   // V9.94: Level 2 sets its own (createLevel1)
// V9.27: the map camera sits this many map-pixels above Olly, so you see more of what is ahead/north (the church corner at the start).
const CAM_LEAD_Y = 90;
const MIST_SEE_NEAR = 560, MIST_SEE_FAR = 760;   // enemies are fully visible inside 560 map-px of Olly, invisible beyond 760
let WORLD_W = 1536;   // Level 4's map is two pictures wide (3072); createLevel1 sets this for the level it starts
let WORLD_H = 1024;   // V11.40: Level 3's rooms are 16:9 (1536 x 864); createLevel1 sets this for the level it starts
function safeParseSave() {
    try {
        const raw = localStorage.getItem(activeKey());
        return raw ? JSON.parse(raw) : null
    } catch {
        return null
    }
}

const mapBackground = new Image();
// V10.53: back to the 2x Upscayl pass, not 4x - the 4x pass wasn't a clean pixel upscale, it
// genuinely redrew parts of the scene (a lamp post and fairy-lights that don't exist in the
// original got added near the gate; a bench and candle shifted/reshaped near the entrance).
// That's also *why* collision and icon positions went slightly off in places - both were baked
// against the original composition, which the 4x pass had quietly moved. The 2x pass matches the
// original pixel-for-pixel in composition (just cleaner), confirmed by direct crop comparison.
// V10.86: Scarlett's new upscale (14 Dec). It's a redraw, not a pixel-perfect upscale: paths, graves and
// benches moved a little, so the walk grid below was rebuilt from THIS picture. Shipped at 3x (4608x3072),
// the same size as Level 2's map: sharp on big screens without the 57 MB of the 4x original.
later('level1', mapBackground, 'assets/environment/level1-map-bg-3x.webp?v=12350');
// V10.82: map pictures are loaded AND decoded once and shared, so a level's map is ready before the
// level shows (Scarlett saw Olly standing on black + fog while the Level 2 map was still arriving).
const mapImages = {};
function loadMapImage(url) {
    if (mapImages[url]) return mapImages[url];
    const img = new Image();
    img.ggReady = false;
    img.src = url;
    const done = () => { img.ggReady = true; };
    img.decode ? img.decode().then(done, () => { if (img.complete && img.naturalWidth) done(); else img.addEventListener('load', done, { once: true }); }) : img.addEventListener('load', done, { once: true });
    return (mapImages[url] = img);
}
export function preloadLevel2Map() { loadMapImage(LEVEL2.mapBg); }
// Called from the title screen: fetch the map and Olly's walk for the level the player is about to open.
export function warmLevel(n) {
    loadArt('walk');
    const cfg = { 2: LEVEL2, 3: LEVEL3, 4: LEVEL4, 5: LEVEL5, 6: LEVEL6 }[n];
    if (cfg) loadMapImage(cfg.mapBg); else loadArt('level1');
}
// make a canvas draw at the real screen resolution (it was a fixed size that the browser stretched = soft picture)
function syncHiRes(canvas, c, logicalW, logicalH) {
    const css = canvas.clientWidth || logicalW;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const k = (window.ggPrefs && window.ggPrefs.hiRes === false) ? 1 : Math.max(1, Math.min(2, css * dpr / logicalW));
    const w = Math.round(logicalW * k), h = Math.round(logicalH * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    c.setTransform(k, 0, 0, k, 0, 0);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    return k;
}
const goldenKeySprite = new Image();
later('level1', goldenKeySprite, 'assets/items/golden-key.webp?v=12350');
const gateLockSprite = new Image();
later('level1', gateLockSprite, 'assets/encounters/level1/gate-lock.webp?v=12350');

// V9.21 inventory items (module level so the inventory code can use them at any time)
const ITEM_INFO = {
    key: { name: 'A Mysterious Key', desc: 'It seems important.', tip: 'A mysterious key. Seems important.', img: 'assets/items/golden-key.webp', label: 'KEY' },
    potion: { name: 'Potion', desc: 'Drink to restore to full HP.', tip: 'Drink to restore to full HP.', img: 'assets/items/potion-vial.webp', label: 'POTION' },
    // V9.99f: Patricia's chest reward, shown read-only in the bag (no USE button - it's a quick-deploy
    // panic button during combat, pressed with the veil key, not something you'd click from a paused menu).
    // V10.95: Sophia's rewards. Picture files are placeholders until Scarlett's art arrives (same file names).
    bow: { name: "Olly's Bow", desc: "Sophia's bow, now very much yours. Hold right-click (or LT) to draw, aim, and let go to shoot. It needs no backpack slot and no deploying: it is always ready.", tip: "Olly's Bow. Hold right-click (or LT) to draw and aim, let go to shoot.", img: 'assets/items/olly-bow.webp', label: 'BOW' },
    fairyDust: { name: "Sophia's Essence", desc: 'A pinch of concentrated chaos. Throw it during a fight and your enemy freezes solid for six seconds. One use, so do try to be sensible.', tip: 'Fairy dust. Throw it in a fight to freeze the enemy solid for 6 seconds. One use.', img: 'assets/items/fairy-dust.webp', label: 'FAIRY DUST' },
    veil: { name: 'Moth-Eaten Veil', desc: 'Hmm, some kind of protective item... seems eaten. Maybe you can still get some use out of it. Grants 10 seconds of immunity during combat when deployed. Only 3 uses in total across the whole game, so choose your fights.', tip: 'Veil: 10 seconds of immunity in a fight. 3 uses in total across the whole game.', img: 'assets/items/moth-eaten-veil.webp', label: 'VEIL' }
};
// V11.15: backpack rules (Scarlett, 16 Dec): 6 slots. Slots 1 and 2 are the QUICK-DEPLOY slots: slot 1 = K / D-pad up, slot 2 = P / D-pad down.
// BAG_CAPACITY is a plain number so a later "backpack upgrade" reward can simply raise it (level state: bagCapacity).
ITEM_INFO.soulTurner = { name: 'The Soul Turner', desc: 'Gold, ornate and faintly warm. It turns souls over, and time seems to follow. Use it on the map to go back to a place you have been.', tip: 'The Soul Turner. Use it on the map to revisit places.', img: 'assets/level3/hourglass-reward.webp', label: 'USE' };   // V11.75: the Vault's reward
ITEM_INFO.clownRune = { name: 'The Clown Rune', desc: 'One extra life. It works by itself, once.', tip: 'The Clown Rune. One extra life.', img: 'assets/environment/level6/pieces/rune.webp', label: 'RUNE' };   // Level 6's funhouse. PLACEHOLDER wording
ITEM_INFO.journal = { name: "Tom's Journal", desc: 'A battered notebook full of Tom\'s handwriting, and occasionally his doodles of you. Open it to read what you have found so far.', tip: "Tom's Journal. Everything you have discovered so far.", emoji: '📖', label: 'JOURNAL' };
ITEM_INFO.horn = { ...ARABELLA_ITEMS.horn, img: arabellaIcon('horn') };   // V11.85: Arabella's rewards. Horn = THROW (a fight item), vial = DRINK
ITEM_INFO.vial = { ...ARABELLA_ITEMS.vial, img: arabellaIcon('vial') };
const BAG_CAPACITY = 6;
const QUICK_COUNT = 2;
const QUICK_ACTIONS = ['veil', 'potion'];   // the two existing control actions, now meaning "quick slot 1" (K / D-pad up) and "quick slot 2" (P / D-pad down)
const QUICK_USABLE = ['veil', 'potion', 'fairyDust', 'horn', 'vial'];   // the only items that DO something when a quick key is pressed in a fight
// V10.76: per Scarlett - the potion sound ends in a gasp that lands after the fight has started.
// The gasp starts at about 12.2s (checked on a spectrogram); stop at 11.8s so it never plays.
const POTION_SFX_MAX_MS = 11800;
// V11.93: Scarlett's "Mix A" drink - Olly reaches into his backpack, drinks, and lobs the empty bottle behind him (in Level 2 it is the teacup).
// Every picture is already drawn (assets/combat/OllyDrink2): drink.json lists how long each one shows and where it sits in the sheet.
const DRINK_ANIM_SFX_MS = 3600;   // the long potion sound is faded out when the animation ends
const QUICK_DRINK_MS = 1200;      // the mid-fight quick potion plays the same animation, sped up to this long
const DRINK_END_PAUSE_MS = 300;
let drinkData = null;
const drinkSheets = [new Image(), new Image()];   // [potion frames, teacup frames]
function loadDrinkFrames() {
    if (!drinkSheets[0].src) {
        drinkSheets[0].src = 'assets/combat/OllyDrink2/drink.webp?v=12350';
        drinkSheets[1].src = 'assets/combat/OllyDrink2/drink-tea.webp?v=12350';
        fetch('assets/combat/OllyDrink2/drink.json?v=12350').then(r => r.json()).then(d => { d.total = d.ms.reduce((a, b) => a + b, 0); drinkData = d; }).catch(() => {});
    }
}
const drinkReady = tea => !!drinkData && drinkSheets[0].complete && drinkSheets[0].naturalWidth > 0 && (!tea || (drinkSheets[1].complete && drinkSheets[1].naturalWidth > 0));
let selectedItem = null;
let invSig = '';
let invTipEl = null;
const ollySprite = new Image();
later('walk', ollySprite, 'assets/characters/olly.webp?v=12350');

// v7.7: directional map walking poses.
// These are map-only sprites. Combat keeps its existing side-on movement/animations.
const ollyMapWalkSprites = {
    front: new Image(),
    back: new Image(),
    left: new Image(),
    right: new Image()
};
later('walk', ollyMapWalkSprites.front, 'assets/characters/map/olly-walk-front.webp?v=12350');
later('walk', ollyMapWalkSprites.back, 'assets/characters/map/olly-walk-back.webp?v=12350');
// V9.83: these two files were assigned to the direction matching their filename, but the actual art
// is a single 3/4 combat-ready pose mirrored into a pair - "olly-walk-right.webp" leans/looks toward
// image-LEFT, and "olly-walk-left.webp" (its mirror) leans/looks toward image-RIGHT. Used by filename
// that put his body language backwards from his travel direction (walking right while leaning/looking
// left, and vice versa) - the "backwards" walk reported. Swap which file each direction loads so his
// lean matches the way he's actually moving; the shirt text reading backwards in the mirror is not
// noticeable at map-sprite size.
later('walk', ollyMapWalkSprites.left, 'assets/characters/map/olly-walk-right.webp?v=12350');
later('walk', ollyMapWalkSprites.right, 'assets/characters/map/olly-walk-left.webp?v=12350');

// V9.97-V10.0: real stride cycles, keyed and cropped from Scarlett's green-screen videos.
// left/right share one left-facing cycle (flipped for right); 'up' (away from camera) and
// 'down' (toward camera) each have their own back/front-facing cycle. All four map
// directions are now animated - the static poses above are now just the pre-move idle pose.
const OLLY_WALK_CYCLE_FPS = 17;   // V10.3: still read as sluggish at 13, sped up again
// V10.21: at map move speed 240, the left/right stride cycle (sideways travel) visibly
// outran its own feet - his body covered ground faster than the step cycle completed a
// stride, which reads as skating/sliding rather than walking. Back/front weren't reported
// as a problem, so only the side cycle gets its own faster rate.
const OLLY_SIDE_WALK_CYCLE_FPS = 23;
function makeWalkCycle(folder, prefix, count, v, fps = OLLY_WALK_CYCLE_FPS, group = 'walk') {
    const frames = Array.from({ length: count }, (_, i) =>
        later(group, new Image(), `assets/characters/${folder}/${prefix}-${String(i + 1).padStart(2, '0')}.webp?v=${v}`));
    let ready = false;
    return function (t) {
        ready = ready || frames.every(f => f.complete && f.naturalWidth);
        if (!ready) return null;   // wait for the whole set so the cycle never stutters/pops
        const idx = Math.floor(t * fps) % frames.length;
        return frames[idx];
    };
}
const ollyWalkCycleFrame = makeWalkCycle('olly-walk', 'walk', 13, 11610, OLLY_SIDE_WALK_CYCLE_FPS);
const ollyWalkBackCycleFrame = makeWalkCycle('olly-walk-back', 'back', 13, 11610);   // V9.99
const ollyWalkFrontCycleFrame = makeWalkCycle('olly-walk-front', 'front', 13, 11610);   // V10.0
// V10.21: Scarlett's crouch-walk Vidu clip, keyed and cropped the same way as the other cycles.
// Only shot facing one way (image-right), same as the side walk cycle, so it's reused/flipped
// for both left and right and for up/down too (there's no separate crouch-facing-camera or
// crouch-facing-away footage yet) - a crouched duck-and-approach reads fine from any angle.
const ollyWalkCrouchCycleFrame = makeWalkCycle('olly-walk-crouch', 'crouch', 13, 11610, OLLY_SIDE_WALK_CYCLE_FPS, 'fight');
// V10.1 (corrected): a combat WALK used only while Olly is actually repositioning in the
// fight ring. Standing still in combat keeps the original static idle art - this does not
// replace it. V10.3: Scarlett felt the original braced/fists-up clip read a bit crouched for
// combat, so it's kept in reserve as a possible future "creep" animation (olly-combat-creep,
// not currently wired into gameplay) and replaced here with a proper running stride.
const OLLY_COMBAT_WALK_FPS = 17;   // V10.4: +10% animation speed (was 15)
const ollyCombatWalkCycleFrame = makeWalkCycle('olly-combat-walk', 'walk', 13, 10030, OLLY_COMBAT_WALK_FPS, 'fight');   // V10.3: swapped braced walk for a real run

// Combat animation frames are cropped from the supplied sprite sheet so each
// pose keeps its own aspect ratio and stray sprite-sheet labels never render.
const ollyCombatSprites = {
    idle: new Image(),
    dodge: [1,2,3].map(n => new Image()),
    jump: [1,2,3].map(n => new Image()),
    heavy: [1,2,3,4,5].map(n => new Image()),
    punch: [1,2,3,4,5].map(n => new Image())
};

// v8.11: dedicated player reaction artwork.
// Normal damage uses the six upright hurt frames. Reaching 0 HP uses the
// eight-frame collapse sequence as a KO, not a literal death.
const ollyReactionSprites = {
    hurt: Array.from({ length: 6 }, () => new Image()),
    shock: Array.from({ length: 9 }, () => new Image()),   // V11.71: Olly's electric-shock reaction (Scarlett's clip), played for Patricia's lightning stun
    recover: Array.from({ length: 10 }, () => new Image()),   // 23 Dec: shaking off the shock and putting his fists back up (Scarlett's clip)
    ko: Array.from({ length: 8 }, () => new Image())
};

const OLLY_HURT_FRAME_MS = [70, 80, 80, 90, 100, 150];
const OLLY_HURT_TOTAL_MS = OLLY_HURT_FRAME_MS.reduce((a, b) => a + b, 0);
const OLLY_SHOCK_FRAME_MS = [80, 90, 90, 90, 100, 100, 110, 120, 120];   // V11.71: adds up to 900ms = PAT_LIGHT_STUN_MS, so the animation lasts exactly as long as the stun
const OLLY_SHOCK_TOTAL_MS = OLLY_SHOCK_FRAME_MS.reduce((a, b) => a + b, 0);
// 23 Dec: the recovery plays AFTER the 900ms stun. It is only a picture: he can already move, and any move cuts it off.
const OLLY_RECOVER_FRAME_MS = [60, 60, 70, 80, 90, 60, 50, 50, 60, 90];
const OLLY_RECOVER_TOTAL_MS = OLLY_RECOVER_FRAME_MS.reduce((a, b) => a + b, 0);
const OLLY_KO_FRAME_MS = [90, 100, 120, 140, 170, 190, 210, 430];
const OLLY_KO_TOTAL_MS = OLLY_KO_FRAME_MS.reduce((a, b) => a + b, 0);

// v6.5.10 readability pass: use a smaller set of deliberate keyframes rather than
// playing every dramatic pose in the supplied sheets. This keeps combat readable
// at game speed while preserving the supplied artwork.
const OLLY_ANIMATIONS = {
    // v6.5.13: use the new clean three-pose jump and dodge sequences.
    // Each move is built from a small number of readable key poses rather than
    // rapidly cycling through every dramatic drawing.
    dodge: { indices:[0,1,2], frameMs:[88,210,111], height:260 }, // v6.5.16d: ~20% faster than v6.5.16c
    jump:  { indices:[0,1,2], frameMs:[120,225,165], height:208, frameYOffset:[0,-22,0] }, // v6.5.16d: ~20% faster; non-idle jump sprites remain 20% smaller
    heavy: { indices:[0,3,4], frameMs:[130,260,230], height:260, kScale:.6 },   // V9.31: one fixed scale (these crouch frames are cropped tight, so scaling each to 260px high made his head swell)
    punch: { indices:[0,1,2,3,4], frameMs:[52,62,72,78,70], height:224 }
};
const OLLY_IDLE_HEIGHT = 300; // v6.5.15: slightly larger combat idle so head/body proportions stay closer to action poses.
// v4.7 activity architecture: the icon belongs to the ROLE, not to the level.
// These shared icon references can be reused by every level. Only the activity
// behind the role changes from level to level.
const ICON_LIBRARY = {
    relationshipChallenge: 'assets/icons/relationship-challenge.webp?v=12350',
    princessQuestion: 'assets/icons/princess-question.webp?v=12350'
};
// V9.97: Devil's Fingers' map marker and the glowing-gate orb now have real art
// (Level 2 only; drawn over/instead of the older procedural glow effects below).
const devilsFingersIcon = new Image();
later('level2', devilsFingersIcon, 'assets/icons/devils-fingers-marker.webp?v=12350');
const gateOrbIcon = new Image();
later('level2', gateOrbIcon, 'assets/icons/gate-orb-marker.webp?v=12350');
const relationshipChallengeIcon = new Image();
relationshipChallengeIcon.src = ICON_LIBRARY.relationshipChallenge;
const princessQuestionIcon = new Image();
// V9.27: the heart marker was an embedded copy that was cut off part-way (a corrupt image, so it drew broken). It now loads the normal icon file.
princessQuestionIcon.src = ICON_LIBRARY.princessQuestion;

const LEVEL_ACTIVITY_DATA = {
    1: {
        relationshipChallenge: {
            id: 'wouldYou',
            name: 'WOULD YOU?',
            icon: ICON_LIBRARY.relationshipChallenge
        },
        princessQuestion: {
            id: 'undressQuestion',
            name: 'Princess Question',
            icon: ICON_LIBRARY.princessQuestion
        }
    },
    2: {
        relationshipChallenge: {
            id: 'bathroomBurrito',
            name: 'BATHROOM BURRITO',
            icon: ICON_LIBRARY.relationshipChallenge
        },
        princessQuestion: {
            id: 'chaosFairyGoth',
            name: 'Which type of goth is known for frolicking in the woods?',
            icon: ICON_LIBRARY.princessQuestion
        }
    }
};
const LEVEL_NUMBER = 1;
const ACTIVITY_DATA = LEVEL_ACTIVITY_DATA[LEVEL_NUMBER];

const ENCOUNTER_DATA = {
    zombieGoth: {
        role: 'zombieGoth',
        name: 'ZOMBIE GOTH',
        species: 'Gothica Putrefacta',   // V9.91: made up - she's not one of the book's five named types, so this isn't from the Goth Girl Guide
        image: 'assets/encounters/level1/zombie-goth-encounter.webp?v=12350',
        text: 'The zombie goth reaches for you with her claws moaning about the burning sun. You stumble backwards partially blinded by the light. Are you ready?'
    },
    chainGoth: {
        role: 'chainGoth',
        name: 'CHAIN GOTH',
        species: 'Gothica Catenata',   // V9.91: made up, same as above
        image: 'assets/encounters/level1/chain-goth-encounter.webp?v=12350',
        text: 'You encounter the chain goth, she raises her chain high above her head demanding eyeliner. You turn expecting a blow that never comes. Are you ready?'
    },
    relationshipChallenge: {
        role: 'relationshipChallenge',
        name: 'RELATIONSHIP CHALLENGE',
        image: 'assets/encounters/level1/relationship-challenge-encounter.webp?v=12350',
        // V10.27: "You've encountered..." is for fights now - this and Princess Question are
        // challenges, not foes, so they just lead with their own name (shown as the title above).
        text: "Would You: sometimes princesses have a lot to say and they get a little bit lost along the way. You could help by trying to figure out what she means... or you could just make fun of her. Are you ready?"
    },
    princessQuestion: {
        role: 'princessQuestion',
        name: 'PRINCESS QUESTION',
        image: 'assets/encounters/level1/princess-question-encounter.webp?v=12350',
        text: "Answer correctly to prove your love for your princess. Are you ready?"
    },
    lockedGate: {
        role: 'lockedGate',
        name: 'THE GATE',
        image: 'assets/encounters/level1/gate-interaction.webp?v=12350',
        text: "You hear a rustling from beyond the gate. You peer through the bars, trying to get a better look, but the gate's locked! You'll have to find the key."
    }
};
for (const [name, data] of Object.entries(CHAIN_ATLAS_DATA)) {
    chainAtlas[name] = { img: new Image(), frames: data.frames, scale: data.scale, bx: data.bx, ts: data.ts };
}
later('zombie', zombieSprites.shambler, 'assets/characters/zombie-goth.webp?v=12350');
later('chain', zombieSprites.chain, 'assets/characters/chain-goth-clean.webp?v=12350');

/* V9.18: combat art is loaded in the background once the player reaches the map (or at the start of a fight),
   not while the title screen is loading. Keeps first load fast and Safari happy. */
// The pictures come in three sets: Olly's own (every fight), and one each for the Zombie Goth and the Chain Goth. A level only asks for the enemies it has.
const combatAssetsRequested = {};
function loadCombatAssets(enemyTypes = []) {
    loadOllyCombatAssets();
    if (enemyTypes.includes('shambler')) loadZombieCombatAssets();
    if (enemyTypes.includes('chain')) loadChainCombatAssets();
}
function loadOllyCombatAssets() {
    if (combatAssetsRequested.olly) return;
    combatAssetsRequested.olly = true;
    loadArt('fight');
    ollyCombatSprites.idle.src = 'assets/characters/combat/olly-idle.webp?v=12350';
    ollyCombatSprites.dodge.forEach((img, i) => img.src = `assets/characters/combat/olly-dodge-${i+1}.webp?v=12350`);
    ollyCombatSprites.jump.forEach((img, i) => img.src = `assets/characters/combat/olly-jump-${i+1}.webp?v=12350`);
    ollyCombatSprites.heavy.forEach((img, i) => img.src = `assets/characters/combat/olly-heavy-${i+1}.webp?v=12350`);
    ollyCombatSprites.punch.forEach((img, i) => img.src = `assets/characters/combat/olly-punch-${i+1}.webp?v=12350`);
    ollyReactionSprites.hurt.forEach((img, i) => img.src = `assets/characters/combat/olly-hurt-${i + 1}.webp?v=12350`);
    ollyReactionSprites.shock.forEach((img, i) => img.src = `assets/characters/combat/olly-shock-${String(i + 1).padStart(2, '0')}.webp?v=12350`);
    ollyReactionSprites.recover.forEach((img, i) => img.src = `assets/characters/combat/olly-recover-${String(i + 1).padStart(2, '0')}.webp?v=12350`);
    ollyReactionSprites.ko.forEach((img, i) => img.src = `assets/characters/combat/olly-ko-${i + 1}.webp?v=12350`);
    zombieCountdownFrames[3].src = 'assets/characters/combat/zombie-countdown-3.webp?v=12350';
    zombieCountdownFrames[2].src = 'assets/characters/combat/zombie-countdown-2.webp?v=12350';
    zombieCountdownFrames[1].src = 'assets/characters/combat/zombie-countdown-1.webp?v=12350';
    zombieCountdownFrames.fight.src = 'assets/characters/combat/zombie-countdown-fight.webp?v=12350';
}
function loadZombieCombatAssets() {
    if (combatAssetsRequested.zombie) return;
    combatAssetsRequested.zombie = true;
    loadArt('zombie');
    zombieCombatFrames.idle[0].src = 'assets/characters/combat/zombie-ready-crouch.webp?v=12350';
    zombieCombatFrames.walk.forEach((img, i) => img.src = `assets/characters/combat/zombie-walk3-${String(i + 1).padStart(2, '0')}.webp?v=12350`);   // V10.86: Scarlett's resent walk
    zombieCombatFrames.claw.forEach((img, i) => img.src = `assets/characters/combat/zombie-claw-${i + 1}.webp?v=12350`);
    zombieCombatFrames.heavyKick.forEach((img, i) => img.src = `assets/characters/combat/zombie-ankle-biter-${String(i + 1).padStart(2, '0')}.webp?v=12350`);
    zombieCombatFrames.hurt.forEach((img, i) => img.src = `assets/characters/combat/zombie-v2/hurt2-${String(i + 1).padStart(3, '0')}.webp?v=12350`);   // V10.86: Scarlett's resent hurt reaction
    zombieCombatFrames.death.forEach((img, i) => img.src = `assets/characters/combat/zombie-v2/death2-${String(i + 1).padStart(3, '0')}.webp?v=12350`);
    zombieCombatFrames.intro2.forEach((img, i) => img.src = `assets/characters/combat/zombie-v2/intro2-${String(i + 1).padStart(3, '0')}.webp?v=12350`);
    zombieCombatFrames.prep.forEach((img, i) => img.src = `assets/characters/combat/zombie-v2/intro-${String(i + 1).padStart(3, '0')}.webp?v=12350`);
}
function loadChainCombatAssets() {
    if (combatAssetsRequested.chain) return;
    combatAssetsRequested.chain = true;
    loadArt('chain');
    for (const [name, a] of Object.entries(chainAtlas)) {
        if (name === 'death' || name === 'deathb' || name === 'deathc') continue;   // V9.80: old death sheets are unused (about 72 MB of decoded pictures)
        const img = a.img;
        // V10.45: only the intro's own cache-buster bumps here (re-keyed to stop her hair being
        // keyed out) - the other ~13MB of chain-goth sheets are unchanged, so there's no reason
        // to make every browser re-download all of them just because one file changed.
        img.src = `assets/characters/combat/chain-goth/chain-${name}.webp?v=${name === 'intro' ? '10750' : '9820'}`;
        // Decode the big sheets in the background so the first time she uses a move there is no hitch (Safari decodes lazily).
        img.decode?.().then(() => {
            try { const t = document.createElement('canvas'); t.width = t.height = 1; t.getContext('2d').drawImage(img, 0, 0, 1, 1); } catch (e) {}
            // V9.20: keep the decoded sheet as an ImageBitmap so Safari cannot throw the decoded pixels away and
            // re-decode them mid-fight (that showed up as random hitching/freezing during her chain moves).
            if (window.createImageBitmap) createImageBitmap(img).then(bmp => { a.bmp = bmp; }).catch(() => {});
        }).catch(() => {});
    }
}

/* v6.0: a complete Level 1 rebuild.
   The background is a clean, character-free cemetery illustration.
   All gameplay characters and interactive markers are drawn independently.
   Walkability is handled by explicit collision rectangles, not by a tile grid.
*/
/* V9.23: walkability is now baked from the Level 1 map art itself.
   The cobblestone path was picked out of the map picture by colour (V10.86: redone for level1-map-bg-3x.webp), cleaned up, and stored as a
   384x256 grid (one cell = 4x4 map pixels). 1 = path (walkable), 0 = gardens, trees, graves, buildings, fences and the gate.
   Each row is run-length encoded: the numbers alternate "blocked run, walkable run, blocked run, ..." starting with blocked.
   To SEE it in the game, open the game with ?walk=1 on the end of the web address (a green tint shows where Olly can walk). */
const WALK_CELL = 4, WALK_ROWS = 256;
let WALK_COLS = 384;   // Level 4: 768 (set in createLevel1 together with WORLD_W)
const WALK_RLE = '384|384|384|384|384|384|384|384|384|384|301,15,68|299,18,67|298,19,67|298,20,66|298,20,66|298,21,65|298,21,65|298,21,65|299,21,64|149,5,145,21,64|148,7,64,8,72,21,64|147,8,64,9,71,22,63|146,9,64,10,70,22,63|146,9,64,10,70,22,63|145,10,64,11,69,22,63|145,11,64,10,69,22,63|144,12,64,10,70,21,63|144,12,64,10,70,22,62|140,16,64,10,71,21,62|131,25,64,10,71,21,62|131,25,65,9,71,21,62|131,25,65,10,70,21,62|131,25,65,12,68,20,63|131,26,65,12,67,19,64|131,26,65,14,65,19,64|131,27,64,16,63,18,65|132,26,64,19,60,18,65|132,26,65,20,58,17,66|133,25,65,20,57,18,66|134,24,65,20,57,18,66|134,24,66,19,56,18,67|135,23,66,19,55,19,67|135,23,66,19,55,18,68|135,23,66,19,55,18,68|136,22,67,18,55,18,68|136,22,67,18,55,17,69|136,21,68,18,55,17,69|136,21,69,17,55,17,69|136,21,69,17,55,17,69|136,21,70,15,56,17,69|136,21,70,15,55,18,69|136,21,71,12,57,18,69|136,21,71,10,59,18,69|137,21,70,9,59,18,70|137,21,70,9,58,19,70|138,20,70,8,58,20,70|138,20,71,6,59,20,70|139,20,70,6,58,20,71|139,21,69,6,58,20,71|140,21,68,6,58,20,71|140,23,66,6,58,19,72|140,24,64,7,58,19,72|141,23,64,7,58,19,72|141,25,62,7,58,19,72|141,27,59,8,58,19,72|141,28,57,9,58,19,72|141,30,54,10,58,19,72|140,32,47,16,37,40,72|140,33,41,21,36,41,72|140,34,37,24,36,42,71|140,35,33,27,35,45,69|140,36,31,28,35,47,67|139,38,29,29,34,49,66|139,38,28,30,34,50,65|139,39,26,31,33,52,64|138,41,24,32,33,53,63|124,6,7,43,21,34,32,60,16,9,32|46,22,56,58,18,35,31,63,6,23,26|43,27,54,60,15,36,30,94,25|41,30,52,113,28,95,25|39,32,51,114,27,96,25|38,33,51,115,25,97,25|38,33,51,116,23,98,25|38,33,51,118,7,111,26|38,32,52,235,27|38,32,52,234,28|39,31,52,233,29|40,29,54,232,29|41,28,54,232,29|42,26,56,45,5,109,11,60,30|42,26,58,43,6,104,17,58,30|43,25,59,42,6,102,20,56,31|43,25,60,40,8,29,5,66,22,23,5,26,32|43,25,60,40,29,7,7,63,25,22,5,25,33|43,25,61,39,44,60,28,21,6,23,34|43,25,61,39,46,57,30,19,9,21,34|43,25,61,38,48,55,31,19,11,18,35|44,24,61,38,49,54,31,18,13,17,35|44,19,66,29,60,52,32,17,13,17,35|44,19,67,28,62,50,32,16,22,9,35|44,19,67,27,65,48,32,15,23,9,35|44,19,67,27,67,46,33,12,25,9,35|44,19,67,26,70,44,33,5,32,9,35|44,19,68,24,72,43,70,10,34|44,20,67,23,75,41,70,10,34|44,20,67,22,77,40,70,12,32|44,20,67,20,79,40,70,12,32|44,20,67,19,81,39,70,13,31|44,20,67,18,82,39,72,11,31|44,21,66,17,84,39,29,6,36,11,31|44,21,65,17,85,40,25,9,36,12,30|44,21,65,16,87,42,15,16,36,12,30|44,21,64,16,88,73,36,12,30|44,22,62,16,90,72,36,12,30|18,11,14,24,21,16,23,16,91,72,36,12,30|16,15,12,33,6,26,16,19,91,72,36,12,30|15,17,11,99,93,71,36,12,30|14,19,9,100,93,71,36,12,30|13,20,8,100,94,71,36,12,30|13,20,7,101,94,72,34,13,30|13,128,94,72,34,13,30|12,129,95,73,32,13,30|12,129,95,81,24,14,29|12,129,96,83,21,14,29|12,130,95,85,18,15,29|12,130,95,87,15,16,29|12,130,95,118,29|12,130,95,118,29|12,130,95,118,29|12,131,94,29,5,84,29|12,131,94,26,10,81,30|13,131,93,24,13,78,32|13,133,30,7,54,24,15,75,33|13,135,23,15,50,24,31,57,36|13,141,14,20,47,25,33,54,37|14,175,46,25,35,51,38|14,176,43,27,45,40,39|15,54,22,7,5,7,6,75,41,28,45,40,39|21,41,55,75,39,29,46,38,40|24,37,57,75,36,31,46,37,41|40,20,60,74,7,10,16,33,46,36,42|50,9,65,136,46,36,42|52,5,70,133,47,34,43|128,132,47,33,44|129,131,48,32,44|130,129,49,31,45|130,129,50,30,45|131,128,50,30,45|131,128,51,29,45|78,5,48,128,51,29,45|75,15,43,126,51,29,45|73,20,40,127,50,29,45|72,22,39,127,50,29,45|71,23,39,127,50,29,45|70,25,38,49,5,74,49,30,44|70,25,38,48,7,73,49,30,44|70,25,38,47,9,74,47,30,44|69,27,37,46,12,73,46,30,44|69,27,37,43,17,73,44,31,43|68,28,37,40,24,79,34,32,42|68,28,37,22,75,50,30,34,40|68,29,36,22,78,48,29,37,37|67,30,36,22,79,48,28,39,35|67,30,36,21,80,49,27,43,31|66,31,36,21,81,49,26,44,30|66,32,35,20,83,48,26,44,30|66,34,33,15,89,48,24,46,29|66,36,31,15,89,49,23,46,29|66,38,28,15,90,51,21,46,29|66,39,27,15,91,51,19,48,28|66,41,25,14,92,54,15,49,28|66,41,25,14,92,58,8,52,28|66,41,25,14,92,118,28|66,41,25,14,92,79,11,28,28|66,41,25,13,93,78,12,28,28|66,42,24,13,93,77,13,28,28|66,43,23,12,94,76,15,27,28|66,44,21,13,94,75,16,27,28|67,43,21,13,94,74,17,27,28|68,43,19,13,95,73,18,27,28|69,42,18,14,95,72,20,26,28|74,6,17,25,6,15,95,72,74|98,45,96,70,75|98,44,97,69,76|99,43,97,69,76|99,42,99,68,76|100,41,100,67,76|100,40,102,66,76|102,38,103,65,76|104,36,104,64,76|112,28,105,62,77|112,28,105,62,77|112,27,107,60,78|112,27,107,59,79|112,26,109,57,80|112,25,111,55,81|112,25,111,54,82|112,24,114,51,83|112,24,116,48,84|112,23,119,45,85|112,23,121,42,86|112,23,123,39,87|111,23,135,28,87|111,23,137,25,88|111,23,139,23,88|111,22,142,20,89|111,22,143,19,89|111,21,145,18,89|110,22,146,17,89|110,22,146,17,89|110,21,148,16,89|110,20,149,16,89|110,20,149,16,89|110,20,150,15,89|110,20,150,15,89|110,20,150,15,89|110,20,150,15,89|110,20,150,15,89|110,20,150,15,89|110,20,150,16,88|110,20,150,16,88|110,19,151,17,87|110,19,150,18,87|110,19,150,19,86|110,19,36,35,79,20,85|110,19,36,35,79,22,8,3,72|109,20,36,35,79,33,72|109,20,36,35,78,79,27|109,20,36,35,57,6,14,80,27|108,21,36,102,9,81,27|108,21,36,103,7,82,27|107,22,36,103,7,82,27|107,22,36,104,5,82,28|107,22,36,104,5,81,29|107,22,36,104,5,11,8,61,30|107,23,126,13,5,10,11,50,39|107,23,126,13,5,8,14,48,40|106,24,127,24,16,46,41|105,25,127,22,19,45,41|105,25,128,12,29,43,42|103,27,130,10,30,12,6,21,45|103,28,130,9,31,9,12,14,48|103,29,131,6,115|103,30,251|103,31,250|116,19,249|384|384|384|384|384|384|384|384|384|384';
const WALK = (() => {
    const g = new Uint8Array(WALK_COLS * WALK_ROWS);
    WALK_RLE.split('|').forEach((row, gy) => {
        let gx = 0, v = 0;
        row.split(',').forEach(n => { n = +n; if (v) g.fill(1, gy * WALK_COLS + gx, gy * WALK_COLS + gx + n); gx += n; v ^= 1; });
    });
    return g;
})();
// V9.94: the active walk grid (Level 1's by default; Level 2 swaps in its own when it starts).
const lvOf = s => (s && [2, 3, 4, 5, 6].includes(s.level) ? s.level : 1);   // V11.40: which level a save belongs to
let ACTIVE_WALK = WALK;
let ACTIVE_ROWS = WALK_ROWS;   // V11.40: how many rows the active walk grid has (Level 3's rooms are shorter)
function decodeWalkRle(rle, rows = WALK_ROWS) {
    const g = new Uint8Array(WALK_COLS * rows);
    rle.split('|').forEach((row, gy) => {
        let gx = 0, v = 0;
        row.split(',').forEach(n => { n = +n; if (v) g.fill(1, gy * WALK_COLS + gx, gy * WALK_COLS + gx + n); gx += n; v ^= 1; });
    });
    return g;
}
const WALK_DEBUG = /[?&]walk(=|&|$)/.test(typeof location !== 'undefined' ? location.search : '');
function walkAt(px, py) {
    const gx = Math.floor(px / WALK_CELL), gy = Math.floor(py / WALK_CELL);
    return gx >= 0 && gy >= 0 && gx < WALK_COLS && gy < ACTIVE_ROWS && ACTIVE_WALK[gy * WALK_COLS + gx] === 1;
}
// V11.43: set only while Olly is chatting with Tom (level2-config tomBounds); stops him wandering off.
let TALK_BOUNDS = null;
function blockedWorld(px, py, r=0) {
    if (TALK_BOUNDS && (px < TALK_BOUNDS.minX || px > TALK_BOUNDS.maxX || py < TALK_BOUNDS.minY || py > TALK_BOUNDS.maxY)) return true;
    // Olly's feet must be on the path, and so must a point 8px to each side (so his body never overlaps a hedge).
    if (px < 36 || py < 36 || px > WORLD_W - 36 || py > WORLD_H - 36)
        return true;
    return !(walkAt(px, py) && walkAt(px - 8, py) && walkAt(px + 8, py));
}
// If a saved game (made with the old, worse collision) leaves Olly standing somewhere blocked, move him to the nearest path.
function nearestWalkable(px, py) {
    if (!blockedWorld(px, py)) return { x: px, y: py };
    for (let r = 6; r <= 300; r += 6) {
        for (let a = 0; a < 24; a++) {
            const nx = px + Math.cos(a * Math.PI / 12) * r, ny = py + Math.sin(a * Math.PI / 12) * r;
            if (!blockedWorld(nx, ny)) return { x: nx, y: ny };
        }
    }
    return ACTIVE_START;
}
// V11.25: where the Cemetery Bat likes to perch (map pixels, read off the Level 1 map: gravestones, lamps, the angel's head).
// Only spots within reach of the cobbled path are used, so Olly can always walk up to him.
const BAT_PERCHES = [
    { x: 738, y: 442 }, { x: 815, y: 410 }, { x: 478, y: 288 }, { x: 540, y: 66 }, { x: 1022, y: 30 }, { x: 1182, y: 62 },
    { x: 1126, y: 108 }, { x: 1245, y: 392 }, { x: 1095, y: 546 }, { x: 393, y: 532 }, { x: 497, y: 616 }, { x: 941, y: 680 },
    { x: 178, y: 874 }, { x: 628, y: 440 }
];
let ACTIVE_START = { x: 240, y: 372 };   // V9.94: per level
let walkDebugCanvas = null;
function drawWalkDebug(ctx) {
    if (!walkDebugCanvas) {
        walkDebugCanvas = document.createElement('canvas');
        walkDebugCanvas.width = WALK_COLS; walkDebugCanvas.height = ACTIVE_ROWS;
        const c = walkDebugCanvas.getContext('2d'), img = c.createImageData(WALK_COLS, ACTIVE_ROWS);
        for (let gy = 0; gy < ACTIVE_ROWS; gy++) for (let gx = 0; gx < WALK_COLS; gx++) {
            const i = (gy * WALK_COLS + gx) * 4, ok = !blockedWorld(gx * WALK_CELL + 2, gy * WALK_CELL + 2);
            img.data[i] = ok ? 0 : 255; img.data[i + 1] = ok ? 255 : 0; img.data[i + 2] = ok ? 90 : 60; img.data[i + 3] = ok ? 80 : 70;
        }
        c.putImageData(img, 0, 0);
    }
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(walkDebugCanvas, 0, 0, WORLD_W, WORLD_H);
    ctx.restore();
}

function drawOlly(ctx, x, y, s=.78, t=0, front=true, dir='right', moving=false, mapDir='down', crouching=false) {
    ctx.save();
    const stepPhase = moving ? Math.sin(t * 9) : 0;
    const sideways = moving && (mapDir === 'left' || mapDir === 'right');
    const leanSign = mapDir === 'left' ? -1 : 1;
    const strideSway = sideways ? stepPhase * 2 * leanSign : 0;

    let img = ollySprite;
    let flipX = false;

    // v7.9: use the last selected map direction even when Olly is no longer
    // moving. This creates the requested sticky facing pose for short taps.
    if (mapDir === 'up') img = ollyMapWalkSprites.back;
    else if (mapDir === 'down') img = ollyMapWalkSprites.front;
    else if (mapDir === 'left') img = ollyMapWalkSprites.left;
    else if (mapDir === 'right') img = ollyMapWalkSprites.right;

    // V9.97-V10.0: while actually walking, prefer the real stride-cycle frames over the
    // single static pose above. V10.2: the source clip faces image-right, so moving LEFT
    // is the one that needs flipping (was backwards - flipped the wrong direction before).
    let usingRealCycle = false;
    // V10.21: crouch-walk takes priority over the regular cycles whenever Crouch is held.
    // Scarlett's clip only shoots one facing (image-right, like the side cycle), so it's
    // reused/flipped for every map direction - there's no separate crouch-facing-away or
    // crouch-toward-camera footage yet. Freeze on frame 1 while not actually moving, same
    // as holding Crouch in place rather than crouch-walking.
    if (crouching) {
        const cycleFrame = ollyWalkCrouchCycleFrame(moving ? t : 0);
        if (cycleFrame) { img = cycleFrame; flipX = (mapDir === 'left'); usingRealCycle = true; }
    } else if (moving && (mapDir === 'left' || mapDir === 'right')) {
        const cycleFrame = ollyWalkCycleFrame(t);
        if (cycleFrame) { img = cycleFrame; flipX = (mapDir === 'left'); usingRealCycle = true; }
    } else if (moving && mapDir === 'up') {
        const cycleFrame = ollyWalkBackCycleFrame(t);
        if (cycleFrame) { img = cycleFrame; usingRealCycle = true; }
    } else if (moving && mapDir === 'down') {
        const cycleFrame = ollyWalkFrontCycleFrame(t);
        if (cycleFrame) { img = cycleFrame; usingRealCycle = true; }
    }

    // V10.2: now that real walk-cycle video frames cover all 4 directions, the up/down
    // motion of an actual stride is already baked into the footage itself. The old
    // procedural "step dip" (bob) used to add ANOTHER layer of vertical motion on top of
    // that, and since the shadow was translated by the same bob, shadow and body moved in
    // perfect lockstep with no fixed ground reference - which read as floating rather than
    // walking. Real cycle frames now get zero artificial bob and the shadow stays pinned
    // to the ground; only the single static poses (nothing loaded yet, or standing still)
    // keep the old gentle idle sway so they don't look stiff.
    const bob = usingRealCycle ? 0 : (moving ? Math.abs(stepPhase) * 3.2 : Math.sin(t * 2) * .35);
    const lean = (sideways && !usingRealCycle) ? leanSign * .055 : 0;
    // V10.3: measured each cropped cycle's own empty margin below the feet against the old
    // static poses'. Left/right and back were already within a pixel or two of the static
    // art, but the front (toward-camera) cycle crops left noticeably more air below the feet
    // than its static counterpart, so with the shadow at a fixed ground height that specific
    // direction sat visibly above its own shadow. Nudge it down to close that gap.
    const footYNudge = (usingRealCycle && mapDir === 'down') ? 4 * s : 0;

    ctx.translate(x + strideSway, y);
    // V10.21: Scarlett felt the ground shadow made Olly read as floating above the map art
    // rather than standing on it, so the map-walk shadow under him is gone. (Not touched:
    // the combat-ring shadow further down, which pins his feet to the fight floor instead.)

    if (img.complete && img.naturalWidth && img.naturalHeight) {
        const h = 144 * s;
        const w = h * (img.naturalWidth / img.naturalHeight);
        ctx.save();
        ctx.translate(0, footYNudge - bob);
        ctx.transform(1, 0, lean, 1, 0, 0);
        if (flipX) ctx.scale(-1, 1);
        ctx.drawImage(img, -w / 2, -114 * s, w, h);
        ctx.restore();
    } else if (ollySprite.complete && ollySprite.naturalWidth && ollySprite.naturalHeight) {
        const h = 144 * s;
        const w = h * (ollySprite.naturalWidth / ollySprite.naturalHeight);
        ctx.save();
        ctx.scale(dir === 'right' ? -1 : 1, 1);
        ctx.drawImage(ollySprite, -w / 2, -114 * s, w, h);
        ctx.restore();
    }
    ctx.restore();
}

export function createLevel1(ui, opts = {}) {
    // V9.94: which level this is. LV = null means Level 1 (nothing changes); LV = LEVEL2 for Level 2.
    const LV = { 2: LEVEL2, 3: LEVEL3, 4: LEVEL4, 5: LEVEL5, 6: LEVEL6 }[opts.level] || null;
    const L3 = LV === LEVEL3;   // Level 3's own things: the DJ, the Vault, the burrito, the star
    const ROOMS = !!(LV && LV.rooms);   // a level made of rooms (Levels 3 and 5): see the 'ROOMS' block below
    const L5 = LV === LEVEL5;   // Level 5 is only its map so far
    const L6 = LV === LEVEL6;   // Level 6: the fairground map and the funhouse side quest so far
    const isL2 = LV === LEVEL2, L4 = LV === LEVEL4;   // for the few things that belong to one level only
    // V10.36: Level 2's combat background is a wide-open grass field with no close-up ground
    // texture or perspective lines near the bottom of frame (unlike Level 1's tiled stone
    // floor), so the exact same floor height that looks grounded in Level 1 reads as floating
    // here - confirmed by measuring CHAIN_FLOOR_Y against both background images directly, it's
    // not a wrong-number bug. This shadows the module-level CHAIN_FLOOR_Y with a Level-2-only
    // offset (first pass, tuned against Scarlett's annotated screenshot) for the rest of this
    // function, so Level 1's Patricia/Zombie Goth/Chain Goth fights are completely untouched.
    const CHAIN_FLOOR_Y = LV ? 535 + 100 : 535;
    const decor2 = isL2 ? createLevel2Decor() : null;   // V11.86
    WORLD_W = LV?.worldW || 1536;
    WALK_COLS = WORLD_W / WALK_CELL;
    const fx = createFx(LV ? 2 : 1, WORLD_W, LV?.vignette ?? 1);   // V11.30: one effects painter for this level (map + fights)
    MAP_ZOOM = LV ? (LV.rooms?.[LV.startRoom]?.zoom || LV.mapZoom) : 1.5;   // V11.85: Level 3's first room has its own zoom
    WORLD_H = ROOMS ? LV.rooms[LV.startRoom].worldH || LV.worldH : 1024;   // Level 6's rooms are not all the same height
    ACTIVE_ROWS = ROOMS ? WORLD_H / WALK_CELL : WALK_ROWS;
    ACTIVE_WALK = LV ? decodeWalkRle(LV.walkRle, ACTIVE_ROWS) : WALK;
    ACTIVE_START = LV ? { ...LV.start } : { x: 240, y: 372 };
    walkDebugCanvas = null;
    setChainHard(LV ? LV.chainHard : null);
    let mapBg = LV ? loadMapImage(LV.mapBg) : mapBackground;   // V11.40: let, because Level 3 swaps it for each room
    // Level 1: start fetching the Level 2 map quietly in the background, so it's long ready by the time Level 2 starts.
    // The map picture and Olly's walk come first. Everything for the fights waits until the map has arrived, so it is on screen sooner.
    mapBg.fetchPriority = 'high';
    loadArt('walk'); if (!LV) loadArt('level1', 'zombie', 'chain'); if (isL2) loadArt('level2');
    const mapArrived = new Promise(done => {
        if (mapBg.complete && mapBg.naturalWidth) done(); else { mapBg.addEventListener('load', done, { once: true }); setTimeout(done, 8000); }
    });
    if (!LV) setTimeout(preloadLevel2Map, 15000);
    const keySprite = LV?.keyItem ? Object.assign(new Image(), { src: LV.keyItem.mapImg || LV.keyItem.img }) : goldenKeySprite;   // V11.71: Level 3's pin has a wide map sprite and a square backpack icon
    if (LV?.keyItem) ITEM_INFO.key = { ...ITEM_INFO.key, ...LV.keyItem };
    let OLLY_MAP_DRAW_SCALE = 1.0;   // V11.78: ONE Olly size on every level (Scarlett 21 Dec). It was .92 / .80 / 1.0. Tom is sized from this too (see drawTomFollower).
    // Level 2 borrows Find the Princess / Devil's Fingers / Sophia from level2.js (its own overlay + canvas).
    let extras = null;
    if (isL2) {
        const extrasCanvas = document.createElement('canvas');
        extrasCanvas.width = 1536; extrasCanvas.height = 1024;
        extras = createLevel2({ canvas: extrasCanvas });
    }
    // V11.40: Level 3's Princess Burrito runs full screen from level3.js, the same way Level 2 borrows Find the Princess
    const burrito = L3 ? createLevel3({ canvas: document.createElement('canvas') }, { hosted: true }) : null;
    const kisses = L4 ? createKisses() : null;   // Level 4's relationship challenge, 100 Kisses
    const perfectPhoto = L5 ? createPerfectPhoto() : null;   // Level 5's relationship challenge, The Perfect Photo
    const tomSprite = LV ? Object.assign(new Image(), { src: 'assets/characters/tom/tom-front.webp' }) : null;
    const tomJournalIcon = LV ? Object.assign(new Image(), { src: 'assets/icons/tom-journal.webp' }) : null;
    let metTom = L3 || L4 || L5 || L6, tomX = 0, tomY = 0;   // V11.40: Tom already travels with Olly by Level 3
    let tomTalking = false;   // V10.82: the Stardew-style chat with Tom is on screen (see playTomCutscene)
    setTimeout(() => mapArrived.then(() => { if (!stopped) loadCombatAssets(enemies.map(e => e.type)); }), 2500);   // start fetching fight art in the background once the level opens
    // V9.80: Patricia's art (about 490 MB once decoded, x2 as bitmaps) is no longer loaded when the level opens: it loads when you reach her (boss screen / fight). On an 8 GB Mac it was starving the game of memory.
    // V9.95: but the two essential sheets (intro + jab, ~5 MB total) are preloaded as soon as the level
    // opens — just the network download, no decode/bitmap, so negligible memory — giving the browser's
    // HTTP cache a full head start. By the time the player reaches Patricia, they're already cached.
    if (!LV) setTimeout(() => mapArrived.then(() => { if (!stopped) preloadPatriciaEssentials(); }), 4000);
    const ctx = ui.canvas.getContext('2d'),
        cctx = ui.combatCanvas.getContext('2d'),
        rctx = ui.relationshipCanvas.getContext('2d');
    const GRID = 32,
        COLS = WORLD_W / 32,
        ROWS = 32;
    const revealed = Array.from({
        length: ROWS
    }, () => Array(COLS).fill(false));
    // v6.5.17: exploration fog is made from separate soft cloud patches.
    // The map itself is never covered by one giant sheet. Each patch can be
    // cleared independently as Olly explores it.
    const fogCanvas = document.createElement('canvas');
    fogCanvas.width = WORLD_W;
    fogCanvas.height = WORLD_H;
    const fogCtx = fogCanvas.getContext('2d');

    const mistCanvas = document.createElement('canvas');
    mistCanvas.width = Math.floor(WORLD_W / 3);
    mistCanvas.height = Math.floor(WORLD_H / 3);
    const mistCtx = mistCanvas.getContext('2d');

    // V11.61: Level 1 fog is thicker, clears slower and opens a smaller hole around Olly, so things feel properly hidden (Level 2 keeps the old numbers).
    // V11.67: every fog number now lives in js/engine/fog-config.js, one block per level (1 cemetery, 2 forest, 3 club).
    const FC = fogFor(LV ? LV.number : 1);
    const FOG_COVER = FC.cover !== false;           // true = real fog of war; false = just drifting haze (Level 3)
    const FOG_REVEAL_RADIUS = FC.revealRadius || 100;   // how far around Olly the fog is wiped as he walks
    const FOG_START_RADIUS = FC.startRadius || 120;     // the hole around him at the very start
    const FOG_DENSITY = FC.density;
    const FOG_PATH_WIDTH = FC.pathWidth || 84;          // the trail wiped behind him as he walks
    const FC_MOTION = FC.motion ?? 1;
    let lastFogRevealX = null,
        lastFogRevealY = null;

    // Deliberately mixed placement: some patches hide objectives/gate, while
    // others are just atmospheric so the player cannot infer what matters.
    const FOG_PATCHES_L1 = [
        // Dense objective-adjacent patches, deliberately mixed with decoys.
        { x: 565, y: 402, rx: 175, ry: 125, a: 1, seed: .2 },   // V11.15: now sits over Zombie Goth's new spot (she moved here, Scarlett's X)
        { x: 390, y: 555, rx: 125, ry: 95, a: .58, seed: .9 },
        { x: 760, y: 300, rx: 180, ry: 130, a: .90, seed: 1.7 },
        { x: 875, y: 250, rx: 120, ry: 88, a: .48, seed: 2.4 },
        { x: 360, y: 800, rx: 175, ry: 125, a: .90, seed: 3.1 },
        { x: 470, y: 735, rx: 120, ry: 90, a: .52, seed: 3.8 },
        { x: 1115, y: 505, rx: 200, ry: 145, a: .94, seed: 4.5 },
        { x: 1215, y: 420, rx: 125, ry: 92, a: .55, seed: 5.2 },
        { x: 1380, y: 820, rx: 175, ry: 130, a: .96, seed: 5.9 },
        { x: 1245, y: 705, rx: 135, ry: 98, a: .62, seed: 6.6 },
        // Decoy patches throughout the middle so fog does not reveal the objectives.
        { x: 180, y: 230, rx: 115, ry: 82, a: .44, seed: 18.4 },
        { x: 330, y: 180, rx: 150, ry: 95, a: .62, seed: 19.1 },
        { x: 570, y: 155, rx: 105, ry: 78, a: .48, seed: 19.8 },
        { x: 690, y: 515, rx: 135, ry: 100, a: .64, seed: 20.5 },
        { x: 820, y: 610, rx: 165, ry: 110, a: .72, seed: 21.2 },
        { x: 1010, y: 650, rx: 120, ry: 90, a: .48, seed: 21.9 },
        { x: 1170, y: 580, rx: 155, ry: 110, a: .70, seed: 22.6 },
        { x: 1320, y: 300, rx: 135, ry: 100, a: .55, seed: 23.3 },
        { x: 1460, y: 250, rx: 95, ry: 75, a: .40, seed: 24.0 },
        { x: 140, y: 650, rx: 125, ry: 95, a: .52, seed: 24.7 },
        { x: 520, y: 900, rx: 145, ry: 100, a: .66, seed: 25.4 },
        { x: 700, y: 820, rx: 110, ry: 85, a: .46, seed: 26.1 },
        { x: 900, y: 900, rx: 150, ry: 100, a: .62, seed: 26.8 },
        { x: 1080, y: 820, rx: 125, ry: 92, a: .50, seed: 27.5 },
        { x: 1260, y: 930, rx: 145, ry: 90, a: .58, seed: 28.2 },
        // v6.5.23: additional broad banks increase the feeling of a fog-filled
        // cemetery without turning the map into one continuous white sheet.
        // These deliberately overlap existing patches so the fog reads as
        // connected drifting banks rather than isolated clouds.
        { x: 250, y: 350, rx: 185, ry: 120, a: .56, seed: 40.1 },
        { x: 525, y: 330, rx: 170, ry: 125, a: .66, seed: 40.8 },
        { x: 735, y: 410, rx: 190, ry: 135, a: .58, seed: 41.5 },
        { x: 970, y: 365, rx: 185, ry: 125, a: .62, seed: 42.2 },
        { x: 1260, y: 360, rx: 175, ry: 120, a: .52, seed: 42.9 },
        { x: 250, y: 610, rx: 180, ry: 125, a: .60, seed: 43.6 },
        { x: 525, y: 610, rx: 190, ry: 130, a: .48, seed: 44.3 },
        { x: 760, y: 575, rx: 175, ry: 125, a: .68, seed: 45.0 },
        { x: 985, y: 590, rx: 195, ry: 135, a: .54, seed: 45.7 },
        { x: 1260, y: 620, rx: 185, ry: 125, a: .64, seed: 46.4 },
        { x: 330, y: 875, rx: 175, ry: 110, a: .50, seed: 47.1 },
        { x: 650, y: 875, rx: 185, ry: 115, a: .62, seed: 47.8 },
        { x: 930, y: 850, rx: 190, ry: 120, a: .50, seed: 48.5 },
        { x: 1180, y: 875, rx: 180, ry: 115, a: .60, seed: 49.2 },
        { x: 1430, y: 600, rx: 125, ry: 105, a: .42, seed: 49.9 },
        { x: 90, y: 520, rx: 120, ry: 105, a: .42, seed: 50.6 },
        { x: 1020, y: 90, rx: 165, ry: 90, a: .40, seed: 51.3, edge: true },
        { x: 680, y: 980, rx: 145, ry: 72, a: .20, seed: 52.0, edge: true },
        { x: 1180, y: 225, rx: 175, ry: 110, a: .72, seed: 8.0 },
        { x: 620, y: 680, rx: 135, ry: 100, a: .60, seed: 8.7 },
        { x: 900, y: 700, rx: 165, ry: 120, a: .78, seed: 9.4 },
        { x: 1030, y: 850, rx: 140, ry: 100, a: .56, seed: 10.1 },
        { x: 600, y: 470, rx: 100, ry: 75, a: .42, seed: 10.8 },
        { x: 190, y: 520, rx: 125, ry: 92, a: .50, seed: 11.5 },
        { x: 1320, y: 560, rx: 145, ry: 105, a: .64, seed: 12.2 },
        // v6.5.28: additional layered banks for denser, more atmospheric coverage.
        { x: 160, y: 360, rx: 150, ry: 92, a: .46, seed: 60.1 },
        { x: 430, y: 280, rx: 135, ry: 88, a: .58, seed: 60.8 },
        { x: 585, y: 430, rx: 155, ry: 105, a: .74, seed: 61.5 },
        { x: 820, y: 250, rx: 150, ry: 95, a: .50, seed: 62.2 },
        { x: 1060, y: 255, rx: 145, ry: 92, a: .70, seed: 62.9 },
        { x: 1380, y: 355, rx: 150, ry: 96, a: .56, seed: 63.6 },
        { x: 1450, y: 540, rx: 120, ry: 100, a: .62, seed: 64.3 },
        { x: 250, y: 705, rx: 155, ry: 108, a: .64, seed: 65.0 },
        { x: 505, y: 760, rx: 145, ry: 112, a: .52, seed: 65.7 },
        { x: 780, y: 740, rx: 175, ry: 118, a: .72, seed: 66.4 },
        { x: 1040, y: 735, rx: 155, ry: 108, a: .56, seed: 67.1 },
        { x: 1260, y: 760, rx: 175, ry: 115, a: .68, seed: 67.8 },
        { x: 150, y: 900, rx: 125, ry: 88, a: .42, seed: 68.5 },
        { x: 420, y: 940, rx: 155, ry: 90, a: .48, seed: 69.2 },
        { x: 760, y: 920, rx: 150, ry: 92, a: .54, seed: 69.9 },
        { x: 1085, y: 955, rx: 175, ry: 94, a: .50, seed: 70.6 },
        { x: 1370, y: 890, rx: 155, ry: 100, a: .58, seed: 71.3 },
        // Edge patches stay thin because these areas can never be cleared.
        { x: 45, y: 220, rx: 90, ry: 72, a: .22, seed: 29.0, edge: true },
        { x: 60, y: 430, rx: 100, ry: 78, a: .20, seed: 29.7, edge: true },
        { x: 55, y: 690, rx: 105, ry: 82, a: .22, seed: 30.4, edge: true },
        { x: 1490, y: 430, rx: 100, ry: 78, a: .20, seed: 31.1, edge: true },
        { x: 1485, y: 700, rx: 95, ry: 75, a: .22, seed: 31.8, edge: true },
        { x: 500, y: 45, rx: 105, ry: 70, a: .22, seed: 32.5, edge: true },
        { x: 850, y: 45, rx: 115, ry: 72, a: .20, seed: 33.2, edge: true },
        { x: 1180, y: 45, rx: 120, ry: 75, a: .22, seed: 33.9, edge: true },
        { x: 500, y: 980, rx: 110, ry: 72, a: .20, seed: 34.6, edge: true },
        { x: 850, y: 980, rx: 120, ry: 75, a: .22, seed: 35.3, edge: true },
        { x: 1180, y: 980, rx: 125, ry: 78, a: .20, seed: 36.0, edge: true }
    ];
    // V9.94: Level 2 has its own patches over its objectives; the general fog banks are shared.
    const FOG_PATCHES = ROOMS ? [] : L4 ? LV.fogPatches : LV ? LV.fogPatches.concat(FOG_PATCHES_L1.slice(10)) : FOG_PATCHES_L1.concat([{ x: 565, y: 402, rx: 125, ry: 90, a: 1, seed: 77.7 }, { x: 540, y: 380, rx: 110, ry: 80, a: 1, seed: 78.3 },
        // V11.61: thick banks ringing the start (Olly begins at 240,372) so the opening feels hemmed in by fog
        { x: 410, y: 340, rx: 95, ry: 80, a: 1, seed: 90.1 }, { x: 255, y: 215, rx: 105, ry: 70, a: 1, seed: 90.8 }, { x: 105, y: 500, rx: 100, ry: 75, a: 1, seed: 91.5 }, { x: 340, y: 520, rx: 105, ry: 70, a: 1, seed: 92.2 }, { x: 95, y: 330, rx: 75, ry: 70, a: .9, seed: 92.9 }]);   // V11.15: two extra dense banks right on Zombie Goth's spot (Level 1 only), so the fog really hides her now she no longer fades

    // v6.5.21: each fog patch is a broad, overlapping cloud bank rather than
    // a collection of isolated white blobs.  A patch fades away as soon as
    // Olly touches it, revealing the whole patch rather than only the pixels
    // directly underneath him.
    const fogPatchFade = FOG_PATCHES.map(() => 0);
    const fogPatchClearing = FOG_PATCHES.map(() => null);
    const fogPatchApplied = FOG_PATCHES.map(() => 0);
    const FOG_CLEAR_MS = (FC.clearSeconds || 1.5) * 1000;   // how long a fog bank takes to melt once Olly touches it
    const FOG_PARTING_MS = 760;
    const fogPartingBursts = [];

    // Every soft fog shape is blurred, and the browser blurs the WHOLE canvas for each one unless told where to stop. This paints one oval but only
    // lets the browser work on the square around it (the blur never reaches further than 4 x its size), so the picture is the same and much quicker.
    function fogOval(cx, cy, rx, ry, turn, blur) {
        const r = Math.ceil(Math.max(rx, ry) + blur * 4 + 2);
        fogCtx.save();
        fogCtx.beginPath(); fogCtx.rect(Math.floor(cx) - r, Math.floor(cy) - r, r * 2, r * 2); fogCtx.clip();
        fogCtx.beginPath(); fogCtx.ellipse(cx, cy, rx, ry, turn, 0, Math.PI * 2); fogCtx.fill();
        fogCtx.restore();
    }
    function paintFogPatches() {
        fogCtx.clearRect(0, 0, WORLD_W, WORLD_H);
        fogCtx.save();
        fogCtx.filter = 'blur(15px)';
        for (let i = 0; i < FOG_PATCHES.length; i++) {
            const patch = FOG_PATCHES[i];
            const blur = 16 + (i % 4) * 4;
            fogCtx.filter = `blur(${blur}px)`;
            const fade = fogPatchFade[i] || 0;
            if (fade >= .999)
                continue;

            const alphaScale = (1 - fade) * FOG_DENSITY;
            const spread = 1 + fade * .10;

            // A soft base cloud makes each patch feel continuous.
            const baseRx = patch.rx * .72 * spread;
            const baseRy = patch.ry * .58 * spread;
            const base = fogCtx.createRadialGradient(
                patch.x, patch.y, 0,
                patch.x, patch.y, Math.max(baseRx, baseRy)
            );
            const baseA = Math.min(.64, patch.a * (.48 + ((Math.sin(patch.seed * 2.7) + 1) * .10))) * alphaScale;
            base.addColorStop(0, `rgba(${FC.colour},${baseA})`);
            base.addColorStop(.55, `rgba(${FC.colour2},${baseA * .72})`);
            base.addColorStop(1, `rgba(${FC.colour3},0)`);
            fogCtx.fillStyle = base;
            fogOval(patch.x, patch.y, baseRx, baseRy, Math.sin(patch.seed) * .18, blur);

            // Larger overlapping wisps create one cloud bank with an uneven
            // edge, rather than a neat oval.
            const puffCount = patch.edge ? 6 : 11;
            for (let j = 0; j < puffCount; j++) {
                const a = patch.seed + j * 1.37;
                const ox = Math.sin(a * 1.91) * .43;
                const oy = Math.cos(a * 1.37) * .32;
                const scale = .78 + (Math.sin(a * 2.17) + 1) * .16;
                const px = patch.x + patch.rx * ox;
                const py = patch.y + patch.ry * oy;
                const rx = patch.rx * (.42 + (j % 3) * .035) * scale * spread;
                const ry = patch.ry * (.30 + (j % 2) * .055) * scale * spread;
                const g = fogCtx.createRadialGradient(px, py, 0, px, py, rx);
                const alpha = Math.min(.90, patch.a * (0.48 + (Math.sin(a * 1.3) + 1) * .23)) * alphaScale;
                g.addColorStop(0, `rgba(${FC.colour},${alpha})`);
                g.addColorStop(.48, `rgba(${FC.colour2},${alpha * .72})`);
                g.addColorStop(1, `rgba(${FC.colour3},0)`);
                fogCtx.fillStyle = g;
                fogOval(px, py, rx, ry, Math.sin(a) * .22, blur);
            }
        }
        fogCtx.restore();
    }

    function reapplyRevealedAreas() {
        // Every cleared patch gets its own persistent soft reveal mask. This
        // is important: rebuilding the fog must never repaint a patch that
        // Olly has already discovered.
        fogCtx.save();
        fogCtx.globalCompositeOperation = 'destination-out';
        fogCtx.filter = 'blur(3px)';
        for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < COLS; col++) {
                if (!revealed[row][col])
                    continue;
                const cx = col * GRID + GRID / 2;
                const cy = row * GRID + GRID / 2;
                const g = fogCtx.createRadialGradient(cx, cy, GRID * .22, cx, cy, GRID * 1.02);
                g.addColorStop(0, 'rgba(0,0,0,1)');
                g.addColorStop(.80, 'rgba(0,0,0,.98)');
                g.addColorStop(1, 'rgba(0,0,0,0)');
                fogCtx.fillStyle = g;
                fogOval(cx, cy, GRID * 1.02, GRID * 1.02, 0, 3);
            }
        }
        fogCtx.restore();

        // A patch that has begun clearing remains spatially cleared while its
        // opacity animates down. The reveal radius expands with the fade, so
        // no portion can mysteriously return when Olly walks away.
        for (let i = 0; i < FOG_PATCHES.length; i++) {
            const fade = fogPatchFade[i] || 0;
            if (fade <= 0 && fogPatchClearing[i] === null)
                continue;
            const p = FOG_PATCHES[i];
            const expansion = .58 + fade * .62;
            fogCtx.save();
            fogCtx.globalCompositeOperation = 'destination-out';
            fogCtx.filter = 'blur(8px)';
            const rx = p.rx * expansion;
            const ry = p.ry * expansion;
            const g = fogCtx.createRadialGradient(p.x, p.y, Math.min(rx, ry) * .18, p.x, p.y, Math.max(rx, ry));
            const strength = Math.min(1, .42 + fade * .90);
            g.addColorStop(0, `rgba(0,0,0,${strength})`);
            g.addColorStop(.72, `rgba(0,0,0,${strength * .88})`);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            fogCtx.fillStyle = g;
            fogOval(p.x, p.y, rx, ry, Math.sin(p.seed) * .18, 8);
            fogCtx.restore();
        }
    }

    function eraseFogPatchProgress(p, delta, full) {
        if (delta <= 0) return;
        fogCtx.save();
        fogCtx.globalCompositeOperation = 'destination-out';
        fogCtx.filter = 'blur(8px)';
        const rx = p.rx * 1.16;
        const ry = p.ry * 1.16;
        const g = fogCtx.createRadialGradient(p.x, p.y, Math.min(rx, ry) * .16, p.x, p.y, Math.max(rx, ry));
        // V11.84 FIX: "delta" is now the share of the fog STILL LEFT that this step removes (1 = all of it), so the bank melts in a straight line and ends at exactly zero.
        // Before, each tiny step removed 1.35 x its share of the ORIGINAL fog, which can never add up to everything, so about a quarter of every bank was left behind as a faint ghost.
        const strength = Math.min(1, delta);
        g.addColorStop(0, `rgba(0,0,0,${strength})`);
        g.addColorStop(full ? .86 : .66, `rgba(0,0,0,${strength * (full ? 1 : .92)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        fogCtx.fillStyle = g;
        fogOval(p.x, p.y, rx, ry, Math.sin(p.seed) * .18, 8);
        fogCtx.restore();
    }

    // V11.84: the "explored" grid used to be filled only along Olly's own footsteps. When a whole fog bank melted, the ground it covered was never marked,
    // so the drifting ground-fog clouds happily rolled back in over the cleared bank (the "fog reappears" bug, worst in the top-left start corner).
    function markPatchExplored(p) {
        for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
            const dx = (col * GRID + GRID / 2 - p.x) / (p.rx * 1.1), dy = (row * GRID + GRID / 2 - p.y) / (p.ry * 1.1);
            if (dx * dx + dy * dy <= 1) revealed[row][col] = true;
        }
    }
    function beginFogPatchClear(index, t) {
        if (fogPatchClearing[index] !== null || fogPatchFade[index] >= .999) return;
        fogPatchClearing[index] = t;
        markPatchExplored(FOG_PATCHES[index]);   // V11.84: the whole bank's footprint counts as explored, so ground fog cannot drift back over it
        fogPartingBursts.push({ x, y, start: t });
        ui.dialogue.textContent = '🌫️ The fog parts around you...';
    }

    function updateFogPatchClears(t) {
        for (let i = 0; i < FOG_PATCHES.length; i++) {
            if (fogPatchClearing[i] === null) continue;
            const progress = Math.max(0, Math.min(1, (t - fogPatchClearing[i]) / FOG_CLEAR_MS));
            const eased = 1 - Math.pow(1 - progress, 2.2);
            const delta = eased - fogPatchApplied[i];
            if (delta > 0) {
                eraseFogPatchProgress(FOG_PATCHES[i], delta / Math.max(.0001, 1 - fogPatchApplied[i]), progress >= 1);   // V11.84: share of what is left (see eraseFogPatchProgress)
                fogPatchApplied[i] = eased;
                fogPatchFade[i] = eased;
            }
            if (progress >= 1) {
                fogPatchFade[i] = 1;
                fogPatchApplied[i] = 1;
                fogPatchClearing[i] = null;
            }
        }
    }

    let fogPainted = false;
    function rebuildFog() {
        fogPainted = true;
        paintFogPatches();
        reapplyRevealedAreas();
    }

    if (!opts.loading) rebuildFog();   // when a save is about to load, loading paints the fog itself (painting it all twice made Load Game slower)

    function markFogCells(px, py, radius) {
        const minCol = Math.max(0, Math.floor((px - radius - 32) / GRID));
        const maxCol = Math.min(COLS - 1, Math.floor((px + radius + 32) / GRID));
        const minRow = Math.max(0, Math.floor((py - radius - 32) / GRID));
        const maxRow = Math.min(ROWS - 1, Math.floor((py + radius + 32) / GRID));
        for (let row = minRow; row <= maxRow; row++) {
            for (let col = minCol; col <= maxCol; col++) {
                const cx = col * GRID + GRID / 2,
                    cy = row * GRID + GRID / 2;
                if (Math.hypot(cx - px, cy - py) <= radius + GRID * .35)
                    revealed[row][col] = true;
            }
        }
    }

    function eraseFogCircle(px, py, radius) {
        fogCtx.save();
        fogCtx.globalCompositeOperation = 'destination-out';
        const grad = fogCtx.createRadialGradient(px, py, radius * .12, px, py, radius);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(.70, 'rgba(0,0,0,.98)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        fogCtx.fillStyle = grad;
        fogCtx.beginPath();
        fogCtx.arc(px, py, radius, 0, Math.PI * 2);
        fogCtx.fill();
        fogCtx.restore();
    }

    function eraseFogPath(x1, y1, x2, y2) {
        fogCtx.save();
        fogCtx.globalCompositeOperation = 'destination-out';
        fogCtx.lineCap = 'round';
        fogCtx.lineWidth = FOG_PATH_WIDTH;
        fogCtx.globalAlpha = .98;
        fogCtx.beginPath();
        fogCtx.moveTo(x1, y1);
        fogCtx.lineTo(x2, y2);
        fogCtx.stroke();
        fogCtx.restore();
    }

    function revealTouchedFogPatches(px, py) {
        // Only clear the fog bank Olly actually touches. Overlapping banks
        // are visual neighbours, not one giant reveal group. Cascading the
        // reveal through overlapping patches made a single step clear most
        // of the map at once.
        const touched = new Set();
        for (let i = 0; i < FOG_PATCHES.length; i++) {
            const p = FOG_PATCHES[i];
            if (fogPatchFade[i] >= .999) continue;
            const touchRx = p.rx * (p.edge ? 1.04 : 1.08);
            const touchRy = p.ry * (p.edge ? 1.04 : 1.08);
            const dx = (px - p.x) / touchRx;
            const dy = (py - p.y) / touchRy;
            if (dx * dx + dy * dy <= 1) touched.add(i);
        }
        const nowT = gnow();
        touched.forEach(i => beginFogPatchClear(i, nowT));
    }

    function revealAround(px, py, force=false) {
        if (!force && lastFogRevealX !== null) {
            const dist = Math.hypot(px - lastFogRevealX, py - lastFogRevealY);
            if (dist < 14)
                return;
            eraseFogPath(lastFogRevealX, lastFogRevealY, px, py);
            markFogCells(px, py, FOG_REVEAL_RADIUS);
        } else {
            eraseFogCircle(px, py, FOG_START_RADIUS);
            markFogCells(px, py, FOG_START_RADIUS);
        }
        eraseFogCircle(px, py, FOG_REVEAL_RADIUS);
        revealTouchedFogPatches(px, py);
        lastFogRevealX = px;
        lastFogRevealY = py;
    }

    function updateFogParting(t) {
        if (!fogPartingBursts.length)
            return;
        fogCtx.save();
        fogCtx.globalCompositeOperation = 'destination-out';
        fogCtx.filter = 'blur(5px)';
        for (let i = fogPartingBursts.length - 1; i >= 0; i--) {
            const b = fogPartingBursts[i];
            const p = Math.max(0, Math.min(1, (t - b.start) / FOG_PARTING_MS));
            const eased = 1 - Math.pow(1 - p, 2.4);
            const radius = 52 + eased * 145;
            const g = fogCtx.createRadialGradient(b.x, b.y, radius * .45, b.x, b.y, radius);
            g.addColorStop(0, 'rgba(0,0,0,1)');
            g.addColorStop(.68, 'rgba(0,0,0,.96)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            fogCtx.fillStyle = g;
            fogOval(b.x, b.y, radius, radius, 0, 5);
            if (p >= 1)
                fogPartingBursts.splice(i, 1);
        }
        fogCtx.restore();
    }

    // V11.67: Level 3 has no hiding fog (it is indoors), only drifting club haze: a handful of soft clouds low in the room.
    const HAZE_PATCHES = (FC.hazePatches > 0) ? Array.from({ length: FC.hazePatches }, (_, i) => ({
        x: (((i * .618) + .1) % 1) * WORLD_W,
        y: WORLD_H * ((FC.hazeFrom ?? .45) + (((i * .37) % 1) * (1 - (FC.hazeFrom ?? .45)) * .9)),
        rx: 190 + (i % 3) * 45, ry: 80 + (i % 2) * 30, a: .75 * (FC.hazeStrength || 1), seed: i * 1.7 + .4
    })) : [];
    const MIST_PATCHES = FOG_COVER ? FOG_PATCHES.concat(HAZE_PATCHES) : HAZE_PATCHES;   // the clouds the drifting mist is drawn from (haze clouds sit on top of the real fog list, never hide anything)
    const HAZE_FROM = FOG_COVER ? FOG_PATCHES.length : 0;   // the first haze cloud in that list

    // V11.67: the settings read live, so "Reduce flashing & pulsing" (Settings) calms the fog too.
    const fogCalm = () => !!(window.ggPrefs && window.ggPrefs.calm);
    let mistEase = 0, mistLastX = null, mistLastY = null, mistLastT = null;   // how fast Olly is moving right now (0 = still, 1 = walking), smoothed

    // ---------------------------------------------------------------------------------------------
    // V11.68: GROUND FOG ("fog you can see"). Thick, soft cloud banks that roll along the floor.
    // They start right at Olly's feet and fill the ground in front of and around him, drift slowly,
    // swirl away from him as he walks, and are re-used (not made new) so it costs almost nothing.
    // Level 3 uses the same thing as club SMOKE: it pours out near the stage and is lit pink/purple.
    // Every number is in js/engine/fog-config.js under "ground".
    // ---------------------------------------------------------------------------------------------
    const GF = FC.ground || null;
    const cloudSprites = [];   // pre-drawn soft cloud pictures (drawn ONCE, then stamped many times)
    function buildCloudSprites() {
        const sets = GF.colours || [FC.colour];
        sets.forEach((rgb, si) => {
            for (let v = 0; v < 3; v++) {
                const c = document.createElement('canvas'); c.width = 320; c.height = 160;
                const g = c.getContext('2d');
                g.filter = 'blur(9px)';
                for (let k = 0; k < 14; k++) {   // 14 overlapping soft blobs make one lumpy cloud
                    const bx = 60 + ((k * 53 + v * 37) % 200), by = 62 + ((k * 31 + v * 17) % 44) - 10 * Math.sin(k + v);
                    const r = 40 + ((k * 19 + v * 11) % 26);
                    const gr = g.createRadialGradient(bx, by, 0, bx, by, r);
                    gr.addColorStop(0, `rgba(${rgb},.55)`); gr.addColorStop(.6, `rgba(${rgb},.32)`); gr.addColorStop(1, `rgba(${rgb},0)`);
                    g.fillStyle = gr; g.beginPath(); g.ellipse(bx, by, r * 1.5, r * .8, 0, 0, Math.PI * 2); g.fill();
                }
                (cloudSprites[si] = cloudSprites[si] || []).push(c);
            }
        });
    }
    const groundClouds = [];
    function spawnCloud(c, first) {
        const reach = GF.reachX || 560, down = GF.reachDown || 300;
        const nearStage = GF.stage && currentRoom === GF.stage.room && Math.random() < (GF.stageShare || 0);
        if (nearStage) {   // smoke machine: a cloud pours out near the stage
            c.x = GF.stage.x + (Math.random() - .5) * 360; c.y = GF.stage.y + Math.random() * 70; c.stage = true;
        } else {
            c.stage = false;
            // spread over the ground around Olly. On respawn, favour the side he is walking towards.
            const ahead = first ? 0 : 0;
            c.x = x + (Math.random() * 2 - 1) * reach + ahead;
            const hi = Math.min(y + down, WORLD_H - 20), lo = Math.min(y + 6, hi - 60);   // starts just below his feet (if he is at the bottom of a room, the fog sits level with his feet instead)
            c.y = lo + Math.pow(Math.random(), .8) * (hi - lo);
        }
        c.s = (GF.size || 1) * (.7 + Math.random() * .8);
        c.vx = ((Math.random() * 2 - 1) * 5 + (c.stage ? 7 : 0)) * (GF.drift || 1);
        c.vy = (Math.random() * 2 - 1) * 1.5;
        c.v = (Math.random() * 3) | 0; c.set = (Math.random() * cloudSprites.length) | 0;
        c.ph = Math.random() * 6.28; c.age = first ? Math.random() : 0;
    }
    // V11.92: "once the fog is gone it stays gone". The rolling ground-fog clouds used to be thinned only roughly (by how much ground under each cloud was
    // explored) and always faded out right around Olly, so they kept coming back as he walked on: clear where he stood, fog again a few steps away.
    // Now, on the fog-of-war levels (1 and 2), the clouds are painted on a small private canvas and then rubbed out wherever the ground has been explored
    // (clearedCanvas, painted from the same "revealed" grid that records Olly's footsteps and every melted fog bank). Explored ground can never get fog back.
    const GROUND_SCALE = .5;
    // V12.34 (Scarlett, 2 Jan: "it never disappears"): Level 3's club haze clears too. Each room remembers where Olly has walked; the haze melts there and stays gone,
    // and once he has seen most of a room's floor (roomClearAt in fog-config.js) whatever is left in that room fades away for good. Saved with the game.
    const ROOM_FOG = ROOMS && !FOG_COVER && !FC.off;
    const FOG_MASKED = FOG_COVER || ROOM_FOG;
    const roomFogs = {};   // room name -> { cells, canvas, floor, left }
    function roomFog(id = currentRoom) {
        if (roomFogs[id]) return roomFogs[id];
        const c = Object.assign(document.createElement('canvas'), { width: Math.floor(WORLD_W * GROUND_SCALE), height: Math.floor(WORLD_H * GROUND_SCALE) });
        const grid = decodeWalkRle(LV.rooms[id].walk, WORLD_H / WALK_CELL), floor = [], step = GRID / WALK_CELL;   // which fog squares have floor in them
        for (let row = 0; row * GRID < WORLD_H; row++) for (let col = 0; col < COLS; col++) if (grid[Math.min(WORLD_H / WALK_CELL - 1, row * step + step / 2) * WALK_COLS + col * step + step / 2]) floor.push(row * COLS + col);
        return roomFogs[id] = { cells: new Uint8Array(ROWS * COLS), ctx: c.getContext('2d'), canvas: c, floor, left: 1 };
    }
    const roomFogDone = f => f.floor.filter(i => f.cells[i]).length >= f.floor.length * (FC.roomClearAt || .7);
    function wipeRoomFog(f, px, py, radius, a) {
        const g = f.ctx.createRadialGradient(px * GROUND_SCALE, py * GROUND_SCALE, radius * .45 * GROUND_SCALE, px * GROUND_SCALE, py * GROUND_SCALE, radius * GROUND_SCALE);
        g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        f.ctx.fillStyle = g; f.ctx.beginPath(); f.ctx.arc(px * GROUND_SCALE, py * GROUND_SCALE, radius * GROUND_SCALE, 0, Math.PI * 2); f.ctx.fill();
    }
    function updateRoomFog(dt) {   // every frame on the map: melt the haze around Olly a little more
        const f = roomFog(), R = (FC.roomClearRadius || 150) * Math.max(1, Math.sqrt(OLLY_MAP_DRAW_SCALE)), fy = y + 10;
        if (f.left <= 0) return;
        wipeRoomFog(f, x, fy, R, Math.min(1, dt * 7));
        for (let row = Math.max(0, Math.floor((fy - R) / GRID)); row < ROWS && row * GRID < fy + R; row++) for (let col = Math.max(0, Math.floor((x - R) / GRID)); col < COLS && col * GRID < x + R; col++)
            if (Math.hypot(col * GRID + GRID / 2 - x, row * GRID + GRID / 2 - fy) < R * .8) f.cells[row * COLS + col] = 1;
        if (roomFogDone(f)) f.left = Math.max(0, f.left - dt / 3);
    }
    function loadRoomFogs(saved) {
        for (const id of Object.keys(saved || {})) if (LV.rooms[id] && typeof saved[id] === 'string') {
            const f = roomFog(id); [...saved[id]].slice(0, f.cells.length).forEach((v, i) => { if (v === '1') { f.cells[i] = 1; wipeRoomFog(f, (i % COLS + .5) * GRID, (Math.floor(i / COLS) + .5) * GRID, GRID * 1.4, 1); } });
            if (roomFogDone(f)) f.left = 0;
        }
    }
    const groundCanvas = FOG_MASKED ? Object.assign(document.createElement('canvas'), { width: Math.floor(WORLD_W * GROUND_SCALE), height: Math.floor(WORLD_H * GROUND_SCALE) }) : null;
    const groundCtx = groundCanvas ? groundCanvas.getContext('2d') : null;
    const clearedCanvas = FOG_COVER ? Object.assign(document.createElement('canvas'), { width: Math.floor(WORLD_W * GROUND_SCALE), height: Math.floor(WORLD_H * GROUND_SCALE) }) : null;
    const clearedCtx = clearedCanvas ? clearedCanvas.getContext('2d') : null;
    const clearedDrawn = FOG_COVER ? Array.from({ length: ROWS }, () => new Uint8Array(COLS)) : null;
    function syncClearedMask() {   // paints any newly explored grid cells onto clearedCanvas (cheap: only new cells cost anything)
        for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
            if (!revealed[row][col] || clearedDrawn[row][col]) continue;
            clearedDrawn[row][col] = 1;
            const cx = (col * GRID + GRID / 2) * GROUND_SCALE, cy = (row * GRID + GRID / 2) * GROUND_SCALE, r = GRID * 1.15 * GROUND_SCALE;
            const g = clearedCtx.createRadialGradient(cx, cy, r * .3, cx, cy, r);
            g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.7, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
            clearedCtx.fillStyle = g; clearedCtx.beginPath(); clearedCtx.arc(cx, cy, r, 0, Math.PI * 2); clearedCtx.fill();
        }
    }
    function drawGroundFog(t, dt) {
        if (!GF) return;
        const cover = FOG_MASKED;
        const gx = cover ? groundCtx : ctx;   // fog-of-war levels paint on the private canvas first
        if (!cloudSprites.length) { buildCloudSprites(); for (let i = 0; i < (GF.count || 28); i++) { const c = {}; spawnCloud(c, true); groundClouds.push(c); } }
        const mot = FC_MOTION * (fogCalm() ? .4 : 1);
        const reach = GF.reachX || 560, down = GF.reachDown || 300, push = (GF.push ?? 90);
        if (cover) { if (FOG_COVER) syncClearedMask(); gx.setTransform(GROUND_SCALE, 0, 0, GROUND_SCALE, 0, 0); gx.clearRect(0, 0, WORLD_W, WORLD_H); }
        gx.save();
        const base = (GF.alpha ?? .6) * (1 + (fogCalm() ? 0 : (FC.pulse || 0)) * Math.sin(t / 1000 * Math.PI * 2 / (FC.pulseSeconds || 6)));
        for (const c of groundClouds) {
            c.x += c.vx * mot * dt; c.y += c.vy * mot * dt;
            c.age = Math.min(1, c.age + dt * .5);   // new clouds fade in instead of popping
            // Olly-aware: clouds near him slide sideways out of his way, harder while he walks
            const dx = c.x - x, dy = c.y - (y + 20), d = Math.hypot(dx * .7, dy * 1.3);
            if (d < push * 1.8) { const k = (1 - d / (push * 1.8)) * (30 + 60 * mistEase) * dt * Math.min(1, mot + .4); c.x += (dx || 1) / (Math.hypot(dx, dy) || 1) * k; c.y += dy / (Math.hypot(dx, dy) || 1) * k * .5; }
            // too far from Olly: bring it back round to the other side
            if (!c.stage && (Math.abs(c.x - x) > reach * 1.15 || c.y < y - (GF.reachUp || 40) - 60 || c.y > y + down * 1.2 + 40)) { spawnCloud(c, false); }
            if (c.stage && (c.x > WORLD_W + 200 || c.y > WORLD_H + 80 || c.x < -200)) spawnCloud(c, false);
            if (c.stage) c.y += 3 * mot * dt;   // smoke from the stage slowly spreads down onto the floor
            const set = cloudSprites[c.set] || cloudSprites[0], spr = set[c.v];
            // two light colours (L3): they swap brightness like club lights
            const lightPulse = cloudSprites.length > 1 ? .55 + .45 * Math.sin(t / 1000 * (.9 + c.set * .5) + c.ph + c.set * 3) : 1;
            const w = 320 * c.s, h = 160 * c.s, bob = Math.sin(t / 2300 + c.ph) * 4 * mot;
            let clear = 1;   // V11.72: thin the smoke over the jukebox and DJ stage (GF.keepClear in fog-config.js) so they stay visible
            if (GF.keepClear && currentRoom === (GF.stage?.room || currentRoom)) for (const k of GF.keepClear) { const f = Math.min(1, Math.hypot(c.x - k.x, (c.y - k.y) * 1.3) / k.r); clear = Math.min(clear, k.min + (1 - k.min) * f); }
            // V11.77 FIX: fog Olly has already cleared stays clear. A cloud over ground he has walked through fades away (it checks 3 spots across the cloud against the "explored" grid), and every cloud thins out right around Olly so he is never hidden in it.
            if (!FOG_COVER) clear *= Math.max(0, Math.min(1, (Math.hypot(c.x - x, (c.y - y) * 1.4) - 70) / (w * .5 + 60)));   // thin near Olly: fully clear at his feet, full strength a cloud-width away
            gx.globalAlpha = Math.min(1, base * c.age * lightPulse * clear * (c.stage ? (GF.stageBoost || 1.3) : 1));
            gx.drawImage(spr, c.x - w / 2, c.y - h / 2 + bob, w, h);
        }
        gx.restore();
        if (cover) {
            gx.setTransform(1, 0, 0, 1, 0, 0);
            gx.globalCompositeOperation = 'destination-out'; gx.drawImage(ROOM_FOG ? roomFog().canvas : clearedCanvas, 0, 0); gx.globalCompositeOperation = 'source-over';
            ctx.save(); if (ROOM_FOG) ctx.globalAlpha = roomFog().left;
            ctx.drawImage(groundCanvas, 0, 0, WORLD_W, WORLD_H); ctx.restore();
        }
    }

    let lastMistPaint = -1e9;
    function drawAnimatedMist(t) {
        const mot = FC_MOTION * (fogCalm() ? .4 : 1);   // overall liveliness; 0 = frozen
        const amt = FC.wispAlpha || 1;
        // V11.67: how fast is Olly walking? (smoothed so the fog reacts gently, not jerkily)
        if (mistLastT !== null && t > mistLastT) {
            const speed = Math.hypot(x - mistLastX, y - mistLastY) / ((t - mistLastT) / 1000);
            mistEase += (Math.min(1, speed / 90) - mistEase) * Math.min(1, (t - mistLastT) / 400);
        }
        mistLastX = x; mistLastY = y; mistLastT = t;
        const drawIt = () => { ctx.save(); ctx.globalAlpha = (FC.mistAlpha || .55) * (ROOM_FOG ? roomFog().left : 1); ctx.drawImage(mistCanvas, 0, 0, WORLD_W, WORLD_H); ctx.restore(); };
        // V9.80: the mist drifts slowly, so it is repainted ~10x a second and the last picture is reused in between (the blur made every frame slow, especially on a Mac).
        if (t - lastMistPaint < 95) { drawIt(); return; }
        lastMistPaint = t;
        const w = mistCanvas.width,
            h = mistCanvas.height,
            sx = w / WORLD_W,
            sy = h / WORLD_H;
        mistCtx.clearRect(0, 0, w, h);
        mistCtx.save();
        mistCtx.scale(sx, sy);
        // V9.80: no blur filter here (it was the slowest thing in the game); the mist canvas is small and stretched, so it is soft anyway
        const PART = (FC.parting ?? 70) * mot > 0 ? (FC.parting ?? 70) : 0;   // how far (map px) wisps shy away from Olly

        const paintRange = (from, to) => { for (let i = from; i < to; i++) {
            const p = MIST_PATCHES[i];
            if (FOG_COVER && i < HAZE_FROM && (fogPatchFade[i] || 0) >= .999)
                continue;
            const tm = t * (mot || 0);   // the drift clock: faster when motion is higher, stopped at 0
            const driftX = Math.sin(tm / (3600 + i * 145) + p.seed) * (p.edge ? 7 : 14);
            const driftY = Math.cos(tm / (4300 + i * 120) + p.seed) * (p.edge ? 4 : 7);
            let px = p.x + driftX;
            let py = p.y + driftY;
            // V11.67: PARTING. Wisps are nudged away from Olly, harder while he is walking (as if he pushes the fog aside).
            if (PART > 0) {
                const dx = px - x, dy = py - y, d = Math.hypot(dx, dy) || 1, reach = PART + p.rx * .5;
                if (d < reach) {
                    const k = Math.pow(1 - d / reach, 1.6) * PART * (.55 + .9 * mistEase) * Math.min(1, mot);
                    px += dx / d * k; py += dy / d * k;
                }
            }

            // A faint moving veil underneath the visible wisps.
            const rx = p.rx * .46;
            const ry = p.ry * .30;
            const g = mistCtx.createRadialGradient(px, py, 0, px, py, rx);
            const alpha = (p.edge ? .035 : .055 + p.a * .085) * (FC.veil || 1);
            g.addColorStop(0, `rgba(${FC.mist1},${alpha})`);
            g.addColorStop(.62, `rgba(${FC.mist2},${alpha * .55})`);
            g.addColorStop(1, `rgba(${FC.mist2},0)`);
            mistCtx.fillStyle = g;
            mistCtx.beginPath();
            mistCtx.ellipse(px, py, rx, ry, Math.sin(p.seed) * .2, 0, Math.PI * 2);
            mistCtx.fill();

            // Long, slow S-shaped wisps. They deliberately overlap so they
            // read as one drifting bank of cemetery mist, not random strokes.
            // V11.85: Level 2 (FC.smallWisps) swaps the big S-shaped lines for lots of SMALL wisps. Each one is short (about 24-44 map px), drifts
            // slowly on its own path, fades in and out over its own little lifetime and curls gently, like the sparkles and wisps on the map's other interactive things.
            if (FC.smallWisps) {
                const n = p.edge ? 2 : 5;
                for (let j = 0; j < n; j++) {
                    const life = ((tm / (6200 + j * 700 + (i % 5) * 230) + p.seed * .37 + j * .21) % 1 + 1) % 1;   // 0..1 through this wisp's lifetime
                    const fade = Math.sin(life * Math.PI);                                                          // 0 at birth, 1 in the middle, 0 at the end
                    if (fade < .03) continue;
                    const ang = p.seed * 1.7 + j * 2.4;                                                             // each wisp has its own home spot and drift direction
                    const hx = px + Math.cos(ang) * p.rx * (.2 + .13 * j), hy = py + Math.sin(ang) * p.ry * (.16 + .1 * j);
                    const cx0 = hx + Math.cos(ang + 1) * life * 34, cy0 = hy - life * 20 + Math.sin(life * 6 + j) * 5;   // drifts a little up and sideways
                    const sp = 12 + ((i + j) % 4) * 4, curl = Math.sin(life * 5 + j * 1.3) * 7;
                    mistCtx.beginPath();
                    mistCtx.moveTo(cx0 - sp, cy0 + curl * .4);
                    mistCtx.bezierCurveTo(cx0 - sp * .5, cy0 - 6 + curl, cx0 + sp * .1, cy0 + 6 - curl, cx0 + sp, cy0 - curl * .5);
                    mistCtx.strokeStyle = `rgba(${FC.wisp},${Math.min(1, .5 * fade * amt * .8)})`;
                    mistCtx.lineWidth = 2 + (j % 2) * .8;
                    mistCtx.lineCap = 'round';
                    mistCtx.stroke();
                }
                continue;
            }
            const wispCount = p.edge ? 1 : (i % 3 === 0 ? 3 : 2);
            for (let j = 0; j < wispCount; j++) {
                const phase = tm / (2500 + j * 500 + i * 43) + p.seed * .8 + j * 1.9;
                const span = p.rx * (.62 + (j % 2) * .16);
                const yBase = py + (j - (wispCount - 1) / 2) * p.ry * .17;
                const wave = Math.sin(phase) * p.ry * .09;
                const drift = Math.cos(phase * .71) * p.rx * .11;
                mistCtx.beginPath();
                mistCtx.moveTo(px - span, yBase + wave);
                mistCtx.bezierCurveTo(
                    px - span * .72, yBase - p.ry * .15 + wave,
                    px - span * .35, yBase + p.ry * .13 - wave,
                    px - span * .04, yBase + drift
                );
                mistCtx.bezierCurveTo(
                    px + span * .30, yBase - p.ry * .13 + drift,
                    px + span * .63, yBase + p.ry * .12 - wave,
                    px + span, yBase + wave * .35
                );
                mistCtx.strokeStyle = `rgba(${FC.wisp},${Math.min(1, (p.edge ? .08 : .17 + p.a * .065) * amt)})`;
                mistCtx.lineWidth = p.edge ? 3.5 : 4.5 + (j % 2) * 1.5;
                mistCtx.lineCap = 'round';
                mistCtx.stroke();
            }
        } };
        paintRange(0, HAZE_FROM);   // mist that belongs to the real fog (only shows where fog is left)
        mistCtx.restore();

        // V11.67: BILLOWING. A slower, shifting copy of the real fog is laid over it, so thick and thin patches slide through each other.
        if (FOG_COVER && FC.ghost > 0 && mot > 0) {
            const tg = t * mot;
            mistCtx.save();
            mistCtx.globalAlpha = Math.min(1, FC.ghost);
            mistCtx.drawImage(fogCanvas, Math.sin(tg / 6100) * 14 * sx, Math.cos(tg / 7300) * 9 * sy, w, h);
            mistCtx.restore();
        }
        // Only show animated mist where the actual fog still exists.
        if (FOG_COVER) {
            mistCtx.save();
            mistCtx.globalCompositeOperation = 'destination-in';
            mistCtx.drawImage(fogCanvas, 0, 0, mistCanvas.width, mistCanvas.height);
            mistCtx.restore();
        }
        // V11.67: haze clouds are drawn AFTER the fog mask, so they show everywhere (they never hide anything)
        if (HAZE_FROM < MIST_PATCHES.length) { mistCtx.save(); mistCtx.scale(sx, sy); paintRange(HAZE_FROM, MIST_PATCHES.length); mistCtx.restore(); }
        if (ROOM_FOG) { mistCtx.save(); mistCtx.globalCompositeOperation = 'destination-out'; mistCtx.drawImage(roomFog().canvas, 0, 0, mistCanvas.width, mistCanvas.height); mistCtx.restore(); }   // V12.34: haze stays gone where Olly has walked
        // V11.67: a soft clear breath around Olly, so the mist never sits on top of him (a little wider while he walks)
        if (PART > 0) {
            const R = (PART * .9 + 25 + mistEase * 20) * sx, cx = x * sx, cy = y * sy;
            mistCtx.save();
            mistCtx.globalCompositeOperation = 'destination-out';
            const hole = mistCtx.createRadialGradient(cx, cy, R * .25, cx, cy, R);
            hole.addColorStop(0, 'rgba(0,0,0,1)'); hole.addColorStop(1, 'rgba(0,0,0,0)');
            mistCtx.fillStyle = hole;
            mistCtx.fillRect(cx - R, cy - R, R * 2, R * 2);
            mistCtx.restore();
        }
        drawIt();
    }

    const decor = LV ? null : createMapDecor();   // V11.85: Level 1 only
    const enemies = LV ? LV.enemies() : [
    {
        x: 565,   // V11.15: moved from (604,244) to Scarlett's X, on the path right of the bench (checked: walkable)
        y: 402,
        type: 'shambler',
        name: 'ZOMBIE GOTH',
        hp: 100,
        maxHp: 100,   // V9.80
        dead: false,
        pattern: 'Scratch • Lunge'
    },
    {
        x: 1236,   // V11.84: moved from (1004,444) to the white X Scarlett marked (top of the map, on the path right of the lantern above the top-right chapel)
        y: 122,   // V11.92: nudged down from 88 so her face is no longer cut off by the top of the screen
        type: 'chain',
        name: 'CHAIN GOTH',
        hp: 100,
        maxHp: 100,
        dead: false,
        pattern: 'Whip • Chain Slam'
    }
    ];
    // V9.27: both markers moved out of the bushes onto open path (checked against the walk grid).
    const relationshipChallenge = {
            x: 332,
            y: 652
        },
        princessQuestion = {   // V9.82: moved near the crypt/gate so finding the gate doesn't require finishing every other challenge first
            x: 1160,   // V10.86: nudged off the hedge onto the path in the new map
            y: 904
        },
        boss = {
            x: 1362,   // V10.96: the new map's gate sits 18px left of the old one, so the lock (drawn at boss.x) is back in the middle
            y: 820
        },
        key = {
            x: 732,
            y: 576
        };
    const MAX_HP = 100;
    // V11.40: which room Olly is in (Level 3 only). `here(room)` is true for anything that lives in the current room - and for
    // everything on Levels 1 and 2, which have no rooms, so those two levels behave exactly as before.
    let currentRoom = ROOMS ? LV.startRoom : null;
    const here = r => !ROOMS || !r || currentRoom === r;
    if (LV) {   // V9.94: Level 2 positions (the gate is the glowing doorway, the key is the pendant)
        Object.assign(relationshipChallenge, LV.relationshipChallenge);
        Object.assign(princessQuestion, LV.princessQuestion);
        Object.assign(boss, LV.gate);
        Object.assign(key, LV.key);
    }
    const COMBAT_W = 1440,
        COMBAT_H = 810,
        // V10.36: moved down the same amount as CHAIN_FLOOR_Y above, and for the same reason -
        // this is the shared floor Olly and the newer foes (Devil's Fingers/Sophia) use for both
        // drawing and hit/collision math, so it has to move together with CHAIN_FLOOR_Y or the
        // visual position and the hit-detection position would drift apart on Level 2.
        COMBAT_GROUND_Y = LV ? 470 + 100 : 470;
    const combatBackgroundImage = new Image();
    if (!LV || LV.combatBackground) combatBackgroundImage.src = LV ? LV.combatBackground : 'assets/environment/combat-background-level1.webp';
    const patriciaArenaImage = new Image();
    if (!LV) patriciaArenaImage.src = 'assets/arenas/patricia-arena.webp?v=12350';   // V9.30: Patricia's own arena

    // v6.5.16e: start just below the upper-left church, close to Zombie Goth.
    let x = ACTIVE_START.x,
        y = ACTIVE_START.y,
        cameraX = ACTIVE_START.x,
        cameraY = ACTIVE_START.y - CAM_LEAD_Y,
        hp = 100,
        maxHp = 100,
        mode = 'map',
        walkDir = 'right',
        facingDir = 'right',
        mapDir = 'right',
        walkPulse = 0,
        kills = 0,
        relationshipDone = false,
        puzzleSolved = false,
        keyCollected = false,
        gateOpened = false,
        heavyUnlocked = false,
        crouching = false,   // V10.16: held Crouch - slows map movement for now (real crouch-walk art still to come); in a fight it's just the flag the purple-glass-spark hazard will check once it exists
        patriciaDefeated = false,   // V9.90: true once her fight is won - saved, so a reload after "Save and Quit" on the win screen can put the win screen back up instead of just dropping you on a map with nothing left to do
        heavyCdMul = 1,   // V9.42: chest reward can lower this
        vialTimer = 0, vialAcc = 0, hornFx = null, hornLockUntil = 0,   // V11.85: Arabella's vial drain and horn throw
        veilCharges = 0,   // V9.85: Patricia's "Moth-Eaten Veil" chest reward - 3 total uses, never recharges, gone once spent
        bagSlots = [],   // V11.15: what sits in each backpack slot (item name or null); slots 0 and 1 are the quick-deploy slots
        bagCapacity = BAG_CAPACITY,   // V11.15: 6 now; a future backpack upgrade just raises this
        quickBarEl = null,
        veilEverGiven = false,   // V11.15: true once the veil has been handed over, so a spent veil is never handed out again
        veilBeforeFight = null,   // V11.22: the veil count Olly walked into the current fight with; a knock-out puts it back (a win keeps the spent uses)
        veilUntil = -1e9,   // purely cosmetic: draws the shimmer while a veil use is active (the actual invincibility is player.invuln, same as dodge)
        keySpawnAnnounced = false,
        vaultSeen = false,        // V11.96 (Scarlett, 22 Dec): Level 3's pin only drops once the player has FOUND the Vault side quest (clicked its door and seen the card). Finishing it stays optional.
        pinHintShown = false,
        keyChimePending = false,   // V11.84: the key has dropped but its chime has not played yet (it waits for a clear map)
        inventory = {},
        frozenLevels = {},   // V11.23: finished levels' progress, by level number ({1: a full save of Level 1 as Olly left it})
        journalSeen = {},   // V10.15: Tom's Journal - which journal entries (by encounter 'kind') have been uncovered, keyed by name (e.g. journalSeen.chainGoth)
        checkpoint = 'cemetery-entrance',
        target = null,
        isBoss = false,
        combatHp = 0,
        combatMax = 1,
        enemyAttackPhase = null,
        enemyTimer = null,
        zombieCombatX = COMBAT_W - 320,
        zombieCombatState = 'chase',
        zombieCombatStateStart = 0,
        zombieCombatAttackType = 'claw',
        zombieAttackCycle = 0,
        zombieCombatAttackHit = false,
        zombieCombatNextDecision = 0,
        zombieRecoveryDuration = 520,
        zombieCombatWalkIndex = 0,
        zombieBiteCaughtAt = 0,
        lastDodgeStart = -1e9,
        lastJumpStart = -1e9,
        zombieBiteEvaded = false,
        zombieBiteHoldUntil = 0,
        zombieBiteHoldX = 0,
        zombieCombatPrevX = COMBAT_W - 320,
        zombieHitStaggerUntil = 0,
        zombieHitReactionStart = 0,
        zombieHitDirection = 1,
        zombieHitStrength = 0,
        zombieHitFlashUntil = 0,
        zombieLastDrawImg = null,
        zombieXfade = null,   // V9.81: soften the claw-attack frame flicker (each AI frame is its own image, sized slightly differently)
        zombieDeathStarted = false,
        zombieDeathEndAt = 0,
        playerHurtUntil = 0,
        playerHurtStart = 0,
        playerHurtDirection = 1,
        playerStunUntil = 0,   // V9.82: lightning-zone stun (see PAT_LIGHT_STUN_MS)
        zombieHitLong = false,
        zombieIntroActive = false,
        zombieIntroStart = 0,
        zombieIntroEndAt = 0,
        playerDeathTriggered = false,
        combatRaf = 0,
        combatCheckpoint = null,
        bossRoomEntered = false,
        relationshipStep = 0,
        relationshipRound = 0,
        relationshipStart = 0,
        relationshipDuration = 2600,
        relationshipAnimating = false,
        relationshipRAF = 0,
        comboCount = 0,
        attackCooldownUntil = 0,
        heavyAttackCooldownUntil = 0,
        heavyTooEarlyUntil = 0,   // V11.86: pressing Heavy while it recharges shows "Heavy attack 23.4s" above Olly until this time
        lastAttackAt = 0,
        attackAnimUntil = 0,
        heavyAttackAnimUntil = 0,
        heavyLungeStartX = 0,
        heavyLungeTargetX = 0,
        heavyStrikeApplied = false,
        jumpT = 0,
        jumping = false,
        jumpOffset = 0,
        dodgeUntil = 0,
        combatLastFrame = 0,
        combatFacing = 'right',
        combatAnimationState = 'idle',
        shockRecoverStart = -1e9,   // 23 Dec: when the recovery picture begins (the moment the shock stun ends)
        combatAnimationStart = 0,
        combatAnimationUntil = 0,
        combatDodgeDirection = -1,
        player = {
            x: 270,
            y: COMBAT_H / 2,
            invuln: 0,
            aimX: 0,
            aimY: 0
        };
    let now = 0,
        raf = 0,
        lastMoveTime = 0;
    if (LV) {
        // V9.94: Level 2 starts with Heavy Attack (earned in Level 1) and carries Olly's Level 1
        // rewards over (extra max HP, faster Heavy Attack, veil uses, potions) when he comes
        // straight from the Level 1 win screen.
        heavyUnlocked = true;
        const c = opts.carry;
        if (c) {
            if (Number.isFinite(c.maxHp)) maxHp = Math.max(100, c.maxHp);
            hp = maxHp;
            if (Number.isFinite(c.heavyCdMul)) heavyCdMul = c.heavyCdMul < 1 ? Math.min(c.heavyCdMul, .5) : c.heavyCdMul;   // V11.86: the reward is now -50% (30 s); older hand-overs with the old -25% are lifted to match
            if (c.journalSeen && typeof c.journalSeen === 'object') journalSeen = { ...c.journalSeen };   // V11.24: what Olly discovered in Level 1 comes with him
            if (Number.isFinite(c.veilCharges)) veilCharges = c.veilCharges;
            if (c.veilEverGiven || veilCharges > 0) veilEverGiven = true;
            if (Array.isArray(c.bagSlots)) bagSlots = c.bagSlots.slice();   // V11.15: the player's chosen backpack layout carries into the next level
            if (Number.isFinite(c.bagCapacity)) bagCapacity = Math.max(BAG_CAPACITY, c.bagCapacity);
            if (c.inventory && typeof c.inventory === 'object') inventory = { ...c.inventory, key: 0 };
            if (c.frozen && typeof c.frozen === 'object') frozenLevels = { ...c.frozen };   // V11.23
            if (c.journalSeen && typeof c.journalSeen === 'object') journalSeen = { ...c.journalSeen };   // V11.24: what Olly discovered in Level 1 comes with him
        }
        // V11.00: Patricia's chest always hands over the Moth-Eaten Veil before Level 2, but a Level 2 that is jumped into
        // (cheat code, test link) skipped that chest, so there was no veil in the backpack and its key did nothing.
        if (!(veilCharges > 0) && !veilEverGiven) { veilCharges = 3; veilEverGiven = true; }   // V11.15: only if it was never handed over - a veil spent down to 0 must NOT come back
        unlockControl('veil');
        tomX = x; tomY = y;
    }
    const held = {
        up: false,
        down: false,
        left: false,
        right: false
    };
    function setMoveKey(key, down) {
        const k = (key || '').toLowerCase();
        if (mode !== 'map' && mode !== 'combat')
            return;

        // v7.9: map facing is sticky. A tap changes Olly's map pose and that
        // pose remains visible until another direction is pressed. This makes
        // short taps readable instead of snapping immediately back to a default.
        if (mode === 'map' && down) {
            if (k === 'arrowup' || k === 'w') mapDir = 'up';
            else if (k === 'arrowdown' || k === 's') mapDir = 'down';
            else if (k === 'arrowleft' || k === 'a') mapDir = 'left';
            else if (k === 'arrowright' || k === 'd') mapDir = 'right';
            walkDir = mapDir;
            facingDir = mapDir === 'left' ? 'left' : 'right';
        }

        if (k === 'arrowup' || k === 'w') held.up = down;
        if (k === 'arrowdown' || k === 's') held.down = down;
        if (k === 'arrowleft' || k === 'a') held.left = down;
        if (k === 'arrowright' || k === 'd') held.right = down;
    }
    function updateMovement(dt) {
        if (mode !== 'map') return;
        const speed = 240 * (ROOMS && LV.rooms[currentRoom].walkSpeed || 1);   // V10.86: no crouching on the map (Scarlett: crouch is a fight-only move), so holding it no longer slows him
        let dx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
        let dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
        if (!dx && !dy) { walkPulse = 0; return; }
        const len = Math.hypot(dx, dy) || 1;
        const moveX = dx / len * speed * dt;
        const moveY = dy / len * speed * dt;
        const distance = Math.hypot(moveX, moveY);
        const steps = Math.max(1, Math.ceil(distance / 6));
        const stepX = moveX / steps, stepY = moveY / steps;
        const canStand = (nx, ny) => {
            if (blockedWorld(nx, ny, 0)) return false;
            if (fun && fun.blocks(nx, ny)) return false;   // Level 6: boxes, crates, a shut curtain
            if (!ROOMS && !L4 && Math.hypot(nx - boss.x, ny - boss.y) < 24 && !unlockedBoss()) return false;   // (Level 3's 'gate' is a star on the floor, so it never blocks)
            return true;
        };
        let moved = false;
        for (let i = 0; i < steps; i++) {
            const nx = x + stepX, ny = y + stepY;
            if (canStand(nx, ny)) { x = nx; y = ny; moved = true; }
            else {
                if (canStand(nx, y)) { x = nx; moved = true; }
                if (canStand(x, ny)) { y = ny; moved = true; }
            }
        }
        if (moved) {
            revealAround(x, y);
            checkJournalPlaces();   // V10.65
            walkPulse = 1;
            // Directional appearance is controlled by setMoveKey(), so short
            // taps remain visible as a sticky pose. Keep movement direction
            // separate from the visual facing state.
            if (!LV || LV.dialogue.walking) ui.dialogue.textContent = LV ? LV.dialogue.walking : 'The cemetery is strangely peaceful. Somewhere nearby, a goth is probably plotting.';
        }
    }

    const W2C = (gx, gy) => ({
        x: gx,
        y: gy
    });
    function reveal() { revealAround(x, y, true); }
    function l3TasksDone() { return puzzleSolved && relationshipDone && kills >= enemies.filter(e => !e.optional).length; }   // the three required Level 3 tasks (the Vault and the DJ are optional)
    function objectivesComplete() {
        if (L3) return l3TasksDone() && (vaultSeen || keyCollected);   // V11.71: Level 3: the pin drops once the Princess Question, the Fire Goth fight and the Princess Burrito are all done (the DJ and the Vault are optional)
        if (L6) return LV.tasks.every(k => k === 'question' ? puzzleSolved : k === 'relationship' ? relationshipDone : kills >= enemies.filter(e => !e.optional).length);   // Level 6: the joystick drops once everything in LEVEL6.tasks is done
        if (L5) return puzzleSolved && relationshipDone && kills >= enemies.filter(e => !e.optional).length;   // Level 5: the key card drops once every required task is done
        if (L4) return puzzleSolved && relationshipDone && kills >= enemies.filter(e => !e.optional).length;   // Level 4: the syrup drops once every required task is done
        return kills >= 2 && relationshipDone && puzzleSolved && (!LV || metTom)   // V9.94: Level 2 also needs Tom found
    }
    function unlockedBoss() {
        return objectivesComplete() && keyCollected && gateOpened
    }
    // V11.15: every item the player currently owns (order here does not matter: bagSlots decides where each one sits)
    function ownedItems() {
        const items = [];
        if (inventory && inventory.key) items.push('key');
        // V11.22: Tom's Journal no longer takes a bag slot - it lives only on the TOM'S JOURNAL bar under the slots (old saves drop it from their layout automatically in syncBag)
        if (inventory && inventory.potion) items.push('potion');
        if (inventory && inventory.fairyDust) items.push('fairyDust');
        if (inventory && inventory.horn > 0) items.push('horn');   // V11.85
        if (inventory && inventory.vial) items.push('vial');
        if (inventory && inventory.soulTurner) items.push('soulTurner');   // V11.75
        if (veilCharges > 0) items.push('veil');   // V9.99f: Patricia's chest reward - shows while charges remain, gone once spent
        return items;
    }
    // Keeps bagSlots in step with what is owned: spent items leave their slot, new items take a free one.
    // Veil and potion start in the two quick slots; fairy dust takes a quick slot if one is free; the rest go to the ordinary slots.
    function syncBag() {
        if (veilCharges > 0) veilEverGiven = true;
        const owned = ownedItems();
        for (let i = 0; i < bagSlots.length; i++) if (bagSlots[i] && !owned.includes(bagSlots[i])) bagSlots[i] = null;
        const prefer = { veil: [0], potion: [1], fairyDust: [0, 1], horn: [0, 1], vial: [0, 1] };
        const rank = { veil: 0, potion: 1, fairyDust: 2, horn: 3, vial: 4 };   // the veil and potion claim their quick slots before anything else can
        owned.sort((p, q) => (rank[p] ?? 9) - (rank[q] ?? 9));
        for (const item of owned) {
            if (bagSlots.includes(item)) continue;
            const size = Math.max(bagCapacity, bagSlots.length);
            while (bagSlots.length < size) bagSlots.push(null);
            let at = (prefer[item] || []).find(i => !bagSlots[i]);
            if (at === undefined) at = bagSlots.findIndex((v, i) => !v && i >= QUICK_COUNT);
            if (at === -1 || at === undefined) at = bagSlots.findIndex(v => !v);
            if (at === -1) { bagSlots.push(item); continue; }   // never lose an item: if the bag were ever over-full it grows rather than deleting something
            bagSlots[at] = item;
        }
        while (bagSlots.length > bagCapacity && !bagSlots[bagSlots.length - 1]) bagSlots.pop();
        while (bagSlots.length < bagCapacity) bagSlots.push(null);
    }
    // V11.22: how many times the bag has been opened, kept in the same saved-flags box as the ring tutorials (so a New Game resets it)
    function bagHintOpens() { return +readTutorial().bagHint || 0; }
    function countBagOpen() { const o = readTutorial(); o.bagHint = (+o.bagHint || 0) + 1; writeTutorial(o); }
    // Swap two slots (drag and drop, or LB / RB on a controller).
    function moveBagItem(from, to) {
        if (from === to || from < 0 || to < 0 || from >= bagSlots.length || to >= bagSlots.length) return;
        const t = bagSlots[from]; bagSlots[from] = bagSlots[to]; bagSlots[to] = t;
        invSig = ''; refreshInventoryUI(); playSfx('click', .6);
    }
    function refreshInventoryUI() {
        initInventoryItems();
        syncBag();
        const count = bagSlots.filter(Boolean).length + ((inventory && inventory.bow) ? 1 : 0);   // the bow counts as 'something in the bag' for the empty message only
        const slotCount = bagSlots.filter(Boolean).length;
        const countText = `${slotCount}/${bagCapacity}`;
        const countEl = document.getElementById('inventory-count');
        const largeCountEl = document.getElementById('inventory-count-large');
        if (countEl) countEl.textContent = countText;
        if (largeCountEl) largeCountEl.textContent = `${slotCount} / ${bagCapacity} ITEMS`;
        const sig = bagSlots.join(',') + '|' + veilCharges + '|' + (inventory.horn || 0);   // V9.99f: veilCharges folded in so the label updates as charges are spent
        const slotsBox = document.querySelector('#inventory .inventory-slots');
        if (slotsBox) {   // V11.15: the slot boxes are built to match bagCapacity (HTML ships with 6; an upgrade adds more)
            while (slotsBox.children.length < bagSlots.length) { const d = document.createElement('div'); d.className = 'inventory-slot'; slotsBox.appendChild(d); invSig = ''; }
            while (slotsBox.children.length > bagSlots.length) { slotsBox.lastElementChild.remove(); invSig = ''; }
        }
        const slots = document.querySelectorAll('#inventory .inventory-slot');
        if (slots.length && sig !== invSig) {
            invSig = sig;
            slots.forEach((slot, i) => {
                const item = bagSlots[i];
                slot.dataset.idx = String(i);
                slot.classList.toggle('inventory-quick', i < QUICK_COUNT);
                if (item) {
                    const info = ITEM_INFO[item];
                    const label = item === 'veil' ? `VEIL ×${veilCharges}` : item === 'horn' ? `THROW ×${inventory.horn}` : info.label;   // V9.99f: show remaining charges
                    const art = info.emoji ? `<span class="inv-emoji">${info.emoji}</span>` : `<img class="inv-item-img" src="${info.img}?v=12350" alt="${info.name}" draggable="false">`;
                    slot.innerHTML = `${art}<span>${label}</span>`;
                    slot.dataset.item = item;
                    slot.dataset.tip = info.tip;
                    slot.draggable = true;
                    slot.classList.add('inventory-filled');
                } else {
                    slot.textContent = String(i + 1).padStart(2, '0');
                    delete slot.dataset.item;
                    delete slot.dataset.tip;
                    slot.draggable = false;
                    slot.classList.remove('inventory-filled');
                }
            });
            if (selectedItem && selectedItem !== 'bow' && !bagSlots.includes(selectedItem)) hideItemPanel();
        }
        // The two quick slots wear a badge with the key / button that fires them (follows keyboard vs controller)
        slots.forEach((slot, i) => {
            if (i >= QUICK_COUNT) return;
            let badge = slot.querySelector('.inv-quick-badge');
            if (!badge) { badge = document.createElement('b'); badge.className = 'inv-quick-badge'; slot.appendChild(badge); }
            badge.textContent = actionHint(QUICK_ACTIONS[i]);
        });
        // V11.21: the bow lives in the backpack but takes NO slot and never needs deploying (Scarlett, 16 Dec): it sits on a strip under the slots
        let gear = document.getElementById('inventory-gear');
        if (!gear && slotsBox) { gear = document.createElement('div'); gear.id = 'inventory-gear'; slotsBox.insertAdjacentElement('afterend', gear); gear.addEventListener('click', e => { const it = e.target.closest('[data-item]'); if (it) showItemPanel(it.dataset.item); }); }
        if (gear) {
            const has = !!(inventory && inventory.bow), rune = !!(inventory && inventory.clownRune);
            gear.style.display = has || rune ? 'flex' : 'none';
            gear.style.gap = '10px';
            const want = (has ? 'b' : '') + (rune ? 'r' : '');
            if (gear.dataset.has !== want) { gear.dataset.has = want; gear.innerHTML = (has ? `<div class="inv-gear-item" data-item="bow" title="${ITEM_INFO.bow.tip}"><img src="${ITEM_INFO.bow.img}?v=12350" alt="Bow"><span>OLLY'S BOW · always ready, no slot needed</span></div>` : '')
                + (rune ? `<div class="inv-gear-item" data-item="clownRune" title="${ITEM_INFO.clownRune.tip}"><img src="${ITEM_INFO.clownRune.img}?v=12350" alt="Rune"><span>${ITEM_INFO.clownRune.name.toUpperCase()}</span></div>` : ''); }   // Level 6: the rune sits beside the bow, no slot either
        }
        refreshQuickBar();
        const emptyCopy = document.querySelector('#inventory .inventory-empty-copy');
        // V11.22: the how-to line only shows for the first two times the bag is opened (see bagHintOpens), then it is gone for good
        if (emptyCopy) {
            emptyCopy.textContent = count ? 'Click an item to see what you can do with it. Drag items between slots; the two gold slots are your quick-deploy slots.' : 'Nothing in here yet. A suspiciously empty bag.';
            emptyCopy.style.display = (count && bagHintOpens() > 2) ? 'none' : '';
        }
        if (!count) hideItemPanel();
    }
    // V11.15: a small strip on the fight screen showing what the two quick keys will do (and how many veil uses are left)
    function refreshQuickBar() {
        if (!quickBarEl) {
            quickBarEl = document.getElementById('gg-quickbar');   // a Level 1 strip may still be around when Level 2 mounts: reuse it
            if (!quickBarEl) { quickBarEl = document.createElement('div'); quickBarEl.id = 'gg-quickbar'; document.body.appendChild(quickBarEl); }
        }
        const fighting = mode === 'combat' && !patReward;
        const parts = [];
        for (let i = 0; i < QUICK_COUNT; i++) {
            const item = bagSlots[i];
            if (!item || !QUICK_USABLE.includes(item)) { parts.push(`<div class="qb-slot qb-empty"><b>${actionHint(QUICK_ACTIONS[i])}</b><span>empty</span></div>`); continue; }
            const info = ITEM_INFO[item];
            const lab = item === 'veil' ? `VEIL ×${veilCharges}` : item === 'horn' ? `THROW ×${inventory.horn}` : info.label;
            parts.push(`<div class="qb-slot"><b>${actionHint(QUICK_ACTIONS[i])}</b><img src="${info.img}?v=12350" alt=""><span>${lab}</span></div>`);
        }
        const html = parts.join('');
        if (quickBarEl.dataset.html !== html) { quickBarEl.innerHTML = html; quickBarEl.dataset.html = html; }
        quickBarEl.style.display = fighting && !ui.combat.classList.contains('hidden') ? 'flex' : 'none';
    }

    // ---- V9.21 inventory items: hover text + click for actions (the key has a USE button) ----
    function gateNearPlayer() {
        if (L3) return currentRoom === 'ritual' && Math.hypot(x - LV.gateNear.x, y - LV.gateNear.y) < LV.gateNear.r;   // V11.40: next to the star
        if (LV) return here(LV.gateNear.room) && Math.hypot(x - LV.gateNear.x, y - LV.gateNear.y) < LV.gateNear.r;
        return Math.hypot(x - 1362, y - 875) < 170;   // the path in front of the gate
    }
    function ensureItemPanel() {
        let panel = document.getElementById('inventory-item-panel');
        if (panel) return panel;
        const box = document.querySelector('#inventory .inventory-box');
        if (!box) return null;
        panel = document.createElement('div');
        panel.id = 'inventory-item-panel';
        panel.className = 'hidden';
        panel.innerHTML = '<div class="inv-panel-name"></div><div class="inv-panel-desc"></div><div class="inv-panel-actions"></div><div class="inv-panel-note"></div>';
        const closeBtn = box.querySelector('#inventory-close');
        box.insertBefore(panel, closeBtn || null);
        return panel;
    }
    function hideItemPanel() {
        selectedItem = null;
        const panel = document.getElementById('inventory-item-panel');
        if (panel) panel.classList.add('hidden');
    }
    function showItemPanel(item) {
        const panel = ensureItemPanel();
        const info = ITEM_INFO[item];
        if (!panel || !info) return;
        selectedItem = item;
        panel.querySelector('.inv-panel-name').textContent = info.name;
        panel.querySelector('.inv-panel-desc').textContent = info.desc;
        panel.querySelector('.inv-panel-note').textContent = '';
        const actions = panel.querySelector('.inv-panel-actions');
        actions.innerHTML = '';
        const addBtn = (label, fn, cls) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'primary inv-use-button' + (cls ? ' ' + cls : '');
            b.textContent = label;
            b.addEventListener('click', fn);
            actions.appendChild(b);
        };
        if (item === 'key') addBtn(isL2 ? 'WEAR' : 'USE', useKeyFromBag);
        if (item === 'journal') addBtn('OPEN', () => ui.journalOpenButton?.click());   // V11.15: the journal is a bag item now
        if (item === 'fairyDust') addBtn('THROW', useFairyDust);   // V10.95
        if (item === 'horn') addBtn('THROW', useHorn);   // V11.85
        if (item === 'vial') addBtn('DRINK', drinkVial);
        if (item === 'soulTurner') addBtn('USE', useSoulTurner);   // V11.75: an object, so the button says USE
        if (item === 'potion') {
            addBtn('DRINK', () => potionChoice(true));
            addBtn('SAVE FOR LATER', () => potionChoice(false), 'inv-secondary');
        }
        // V11.22: no more PUT IN SLOT buttons. Mouse players drag; controller players press LB / RB (see the 'gg-bag-quick' listener).
        if (QUICK_USABLE.includes(item) && isUsingPad()) panel.querySelector('.inv-panel-note').textContent = 'LB: put in quick slot 1 · RB: put in quick slot 2';
        panel.classList.remove('hidden');
    }
    // V11.75: THE SOUL TURNER. Maps only (never in a fight or cutscene); lists only levels Olly has visited; arrives at that level's last saved state.
    function useSoulTurner() {
        const note = document.querySelector('#inventory-item-panel .inv-panel-note');
        if (mode !== 'map' || l3Busy) { if (note) note.textContent = 'Not now. It only works out on the map.'; return; }
        const cur = LV ? LV.number : 1;
        const levels = Object.keys(frozenLevels).map(Number).filter(n => n !== cur && frozenLevels[n]).sort();
        ui.inventory?.classList.add('hidden'); ui.inventory?.setAttribute('aria-hidden', 'true'); hideItemPanel(); hideInvTip();
        vault.openRevisit({ levels, current: cur, onPick: n => {
            const snap = frozenLevels[n]; if (!snap) return;
            const mine = buildState(), { frozen: _f, ...mineSnap } = mine;
            const state = { ...snap, frozen: { ...frozenLevels, [cur]: mineSnap },   // the level Olly leaves is frozen as he leaves it
                // what Olly carries about comes with him, whichever level he is in
                hp: Math.max(1, hp), maxHp, heavyCdMul, veilCharges, veilEverGiven, bagSlots: bagSlots.slice(), bagCapacity, journalSeen: { ...journalSeen },
                inventory: { ...inventory, key: snap.inventory?.key || 0 }, savedAt: new Date().toISOString() };
            window.ggRevisit?.(state);
        } });
    }
    function useKeyFromBag() {
        const note = document.querySelector('#inventory-item-panel .inv-panel-note');
        if (!keyCollected || gateOpened || mode !== 'map') { if (note) note.textContent = 'Nothing to use it on right now.'; return; }
        if (!gateNearPlayer()) { if (note) note.textContent = L3 ? 'This belongs on the star in the Ritual Chamber. Stand beside it and try again.' : 'You need to be standing in front of the gate to use this.'; return; }
        // Close the bag and start the gate cutscene.
        ui.inventory?.classList.add('hidden');
        ui.inventory?.setAttribute('aria-hidden', 'true');
        hideItemPanel();
        hideInvTip();
        if (L3) { playL3GateCutscene(); return; }   // V11.73: the pin's USE plays the gate cutscene
        if (L4 || L5) { playL4GateCutscene(); return; }
        if (L6) { playL6GateScene(); return; }
        if (LV) { playLevel2GateCutscene(); return; }
        playCutscene2();
    }
    // V10.11: Level 2's doorway cutscene - Olly wears the pendant, the gate opens, Sophia appears.
    function openLevel2Gate() {
        gateOpened = true;
        preloadArabella();                 // V11.84: her sheets (about 17 MB) start downloading now, under the cutscene, not before
        inventory.key = 0;
        refreshInventoryUI();
        mode = 'map';
        stats();
        ui.dialogue.textContent = LV.dialogue.gateOpened;
        showBossIntro();
    }
    function playLevel2GateCutscene() {
        if (mode !== 'map' || !keyCollected || gateOpened) return;
        mode = 'cutscene2';
        playMusic('');   // the cutscene has its own sound
        const overlay = document.createElement('div');
        overlay.id = 'level2-gate-cutscene-overlay';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden;'; // V10.85: full screen, no framed box

        const frame = document.createElement('div');
        frame.style.cssText = 'position:relative;width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;background:#000;overflow:hidden;';
        overlay.appendChild(frame);

        const video = document.createElement('video');
        video.preload = 'auto';
        video.autoplay = true;
        video.id = 'level2-gate-cutscene';
        video.playsInline = true;
        video.controls = false;
        video.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000;';
        frame.appendChild(video);

        const status = document.createElement('div');
        status.textContent = 'LOADING CUTSCENE...';
        status.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:14px 20px;border:1px solid #8d5f78;border-radius:12px;background:rgba(22,14,25,.9);color:#f5dce7;font:700 18px Georgia,serif;letter-spacing:.4px;z-index:2;';
        frame.appendChild(status);

        const playButton = document.createElement('button');
        playButton.textContent = '▶ PLAY CUTSCENE';
        playButton.style.cssText = 'position:absolute;left:50%;bottom:24px;transform:translateX(-50%);padding:12px 22px;border:1px solid #d98ba8;border-radius:12px;background:#382132;color:#f8eaf0;font:700 16px Georgia,serif;cursor:pointer;display:none;z-index:3;';
        frame.appendChild(playButton);

        const closeButton = document.createElement('button');
        closeButton.textContent = 'BACK TO MAP';
        closeButton.style.cssText = 'position:absolute;left:50%;bottom:24px;transform:translateX(-50%);padding:12px 22px;border:1px solid #9b6f86;border-radius:12px;background:#241726;color:#f8eaf0;font:700 16px Georgia,serif;cursor:pointer;display:none;z-index:3;';
        frame.appendChild(closeButton);

        document.body.appendChild(overlay);

        let finished = false;
        let attemptedFallback = false;
        const sources = [
            'assets/video/level2-gate/level2-gate.mp4?v=12350',
            'assets/video/level2-gate/level2-gate.mov?v=12350'
        ];

        const finish = () => {
            if (finished) return;
            finished = true;
            video.pause();
            video.removeAttribute('src');
            video.load();
            overlay.remove();
            mode = 'map';
            playMusic('map');
            openLevel2Gate();
        };

        const showFailure = () => {
            if (finished) return;
            status.textContent = 'Cutscene could not be played. Make sure level2-gate.mp4 is in assets/video/level2-gate/.';
            playButton.style.display = 'none';
            closeButton.style.display = 'block';
        };

        const tryPlay = () => {
            status.style.display = 'none';
            video.play().then(() => { playButton.style.display = 'none'; }).catch(() => { playButton.style.display = 'block'; });
        };

        const gateSkip = document.createElement('button');
        gateSkip.type = 'button'; gateSkip.textContent = 'SKIP CUTSCENE ▸';
        gateSkip.style.cssText = 'position:absolute;right:22px;bottom:22px;padding:8px 16px;border:1px solid rgba(255,255,255,.35);border-radius:10px;background:rgba(0,0,0,.55);color:#fff;font:700 13px Georgia,serif;cursor:pointer;opacity:.85;z-index:5;';
        gateSkip.addEventListener('click', finish);
        overlay.appendChild(gateSkip);
        video.addEventListener('loadeddata', tryPlay, { once: false });
        video.addEventListener('canplay', tryPlay, { once: false });
        video.addEventListener('ended', finish, { once: true });
        video.addEventListener('error', () => {
            if (!attemptedFallback) {
                attemptedFallback = true;
                status.textContent = 'Trying alternate video format...';
                video.src = sources[1];
                video.load();
                return;
            }
            showFailure();
        }, { once: false });

        playButton.addEventListener('click', () => {
            video.play().then(() => { playButton.style.display = 'none'; }).catch(() => { playButton.style.display = 'block'; });
        });
        closeButton.addEventListener('click', () => {
            if (finished) return;
            finished = true;
            video.pause();
            overlay.remove();
            mode = 'map';
            ui.dialogue.textContent = 'The cutscene could not be played yet. The gate remains locked.';
        }, { once: true });

        video.src = sources[0]; video.load();
    }
    function hideInvTip() { if (invTipEl) invTipEl.style.display = 'none'; }
    function initInventoryItems() {
        const inv = document.getElementById('inventory');
        if (!inv || inv.dataset.itemsReady) return;
        inv.dataset.itemsReady = '1';
        invTipEl = document.createElement('div');
        invTipEl.id = 'inventory-tooltip';
        document.body.appendChild(invTipEl);
        const slotsBox = inv.querySelector('.inventory-slots');
        if (!slotsBox) return;
        slotsBox.addEventListener('mouseover', e => {
            const slot = e.target.closest('.inventory-slot');
            if (!slot || !slot.dataset.tip) { hideInvTip(); return; }
            invTipEl.textContent = slot.dataset.tip;
            invTipEl.style.display = 'block';
            const r = slot.getBoundingClientRect();
            const tw = invTipEl.offsetWidth;
            invTipEl.style.left = Math.max(8, Math.min(window.innerWidth - tw - 8, r.left + r.width / 2 - tw / 2)) + 'px';
            invTipEl.style.top = Math.max(8, r.top - invTipEl.offsetHeight - 8) + 'px';
        });
        slotsBox.addEventListener('mouseleave', hideInvTip);
        slotsBox.addEventListener('click', e => {
            const slot = e.target.closest('.inventory-slot');
            if (slot && slot.dataset.item) showItemPanel(slot.dataset.item);
        });
        // V11.15: drag an item onto another slot to swap them (this is how the player picks what sits in the two quick slots)
        let dragFrom = -1;
        slotsBox.addEventListener('dragstart', e => {
            const slot = e.target.closest('.inventory-slot');
            if (!slot || !slot.dataset.item) { e.preventDefault(); return; }
            dragFrom = +slot.dataset.idx; hideInvTip();
            try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', slot.dataset.item); } catch (err) {}
        });
        slotsBox.addEventListener('dragover', e => { if (dragFrom >= 0 && e.target.closest('.inventory-slot')) e.preventDefault(); });
        slotsBox.addEventListener('drop', e => {
            const slot = e.target.closest('.inventory-slot');
            if (!slot || dragFrom < 0) return;
            e.preventDefault();
            moveBagItem(dragFrom, +slot.dataset.idx);
            dragFrom = -1;
        });
        slotsBox.addEventListener('dragend', () => { dragFrom = -1; });
        // the quick-deploy strip only shows during a fight
        new MutationObserver(() => refreshQuickBar()).observe(ui.combat, { attributes: true, attributeFilter: ['class'] });
        // Whenever the bag closes (button, Y, or Use) reset the panel and tooltip.
        // V11.22: controller players cannot drag, so gamepad.js sends LB (slot 0) / RB (slot 1) while the bag is open
        window.addEventListener('gg-bag-quick', e => {
            if (stopped) return;   // 22 Dec: an old level must not react
            if (inv.classList.contains('hidden') || !selectedItem || !QUICK_USABLE.includes(selectedItem)) return;
            const q = e.detail, at = bagSlots.indexOf(selectedItem);
            if (at === q) return;
            moveBagItem(at, q); showItemPanel(selectedItem);
        });
        new MutationObserver(() => { if (!inv.classList.contains('hidden')) { countBagOpen(); invSig = ''; refreshInventoryUI(); } })
            .observe(inv, { attributes: true, attributeFilter: ['class'] });
        new MutationObserver(() => { if (inv.classList.contains('hidden')) { hideItemPanel(); hideInvTip(); } })
            .observe(inv, { attributes: true, attributeFilter: ['class'] });
    }

    function stats() {
        hp = Math.max(0, Math.min(maxHp, hp));
        ui.hpEl.textContent = `${hp} / ${maxHp} HP`;
        if (ui.hpFill)
            ui.hpFill.style.width = (hp / maxHp * 100) + '%';
        if (ui.vialFill) ui.vialFill.style.width = (inventory.vialOn ? Math.min(inventory.vialLost || 0, maxHp - hp) / maxHp * 100 : 0) + '%';   // V11.85: the vial's red part of the bar
        if (inventory.vialOn && !vialTimer) startVialDrain();   // also restarts the drain after a load or a level change
        ui.gothEl.textContent = `${kills}/${L3 || L4 || L5 || L6 ? enemies.filter(e => !e.optional).length : 2}`;
        ui.relEl.textContent = relationshipDone ? 'Solved' : 'Locked';
        ui.puzzleEl.textContent = puzzleSolved ? 'Answered' : 'Locked';
        if (ui.journalOpenButton) ui.journalOpenButton.classList.toggle('hidden', !(LV && metTom));   // V10.18: Tom's Journal button lives inside the backpack now - only shows once Tom's actually with you
        refreshInventoryUI();
        if (L3 && l3TasksDone() && !vaultSeen && !keyCollected && !pinHintShown) {   // the pin is waiting for the player to find the Vault: say so, once
            pinHintShown = true;
            ui.dialogue.textContent = LV.dialogue.pinWaiting;
        }
        if (objectivesComplete() && !keyCollected && !keySpawnAnnounced) {
            keySpawnAnnounced = true;
            keyChimePending = true;   // V11.84: the chime itself plays from the map loop, once the map is clear (see mapIsClear)
            ui.dialogue.textContent = LV ? LV.dialogue.keyAppears : '🔑 A golden key has appeared somewhere in the cemetery. Find it.';
        }
    }

    function drawMarker(ctx, img, px, py, w=68, h=68, label='', t=0) {
        ctx.save();
        const bob = Math.sin(t * 4.8) * 4.5;
        ctx.translate(0, -bob);
        ctx.globalAlpha = .98;
        ctx.shadowColor = 'rgba(255,146,195,.55)';
        ctx.shadowBlur = 14;
        if (img.complete && img.naturalWidth)
            {   // V9.27: keep the picture's own proportions (it used to be squashed into a square)
                const k = Math.min(w / img.naturalWidth, h / img.naturalHeight), dw = img.naturalWidth * k, dh = img.naturalHeight * k;
                ctx.drawImage(img, px - dw / 2, py - dh / 2, dw, dh);
            }
        else {
            ctx.fillStyle = '#d9699d';
            ctx.beginPath();
            ctx.arc(px, py, 26, 0, Math.PI * 2);
            ctx.fill()
        }
        if (label) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#fff3f8';
            ctx.font = '700 16px Georgia';
            ctx.textAlign = 'center';
            ctx.fillText(label, px, py + h / 2 + 20)
        }
        ctx.restore();
    }
    const roomIconK = () => (ROOMS && LV.rooms[currentRoom].iconK) || 1;   // V12.34: icons are drawn bigger in the rooms where the camera stands further back
    const ICON_K = LV ? 1 : 1;   // V11.22: Level 2 map icons back to full size (was .8 in V11.00 - Scarlett: 'definitely too small'). To undo, change the first 1 back to .8
    const OLD_K = LV ? .8 : 1;   // V11.22: the old Level 2 icon size, kept for the pieces that must NOT grow (gate orb, Devil's Fingers)
    const PQ_BONUS = LV ? 1.05 : 1;   // V11.22: Princess Question icon 5% bigger than the others
    const CHAIN_K = LV ? .9 : 1;   // V11.22: Chain Goth's map figure 10% smaller on Level 2 (Level 1 unchanged)
    // V11.25: the Cemetery Bat (Level 1 only). Inspecting him saves 'curio:cemeteryBat' in journalSeen; Level 2's journal reads it.
    const BAT_KEY = 'curio:cemeteryBat';
    const bat = LV ? null : createCemeteryBat({
        perches: (() => { const ok = BAT_PERCHES.filter(p => { const w = nearestWalkable(p.x, p.y); return Math.hypot(w.x - p.x, w.y - p.y) < 150; }); return ok.length >= 3 ? ok : BAT_PERCHES; })(),
        startAvoid: ACTIVE_START,
        sounds: { inspect: () => playBatChime(.9), flap: g => playBatFlap(g), shimmer: g => playBatShimmer(g) },   // V11.84: the bat's sounds are made in code (see audio.js)
        onDiscover() {
            discover(BAT_KEY);
            playSfx('pickup');
            showSpecialDiscovery({ name: 'THE CEMETERY BAT', line: "Behold: Boris the Bat, the only resident here who has not yet tried to bite you. Noteworthy. Pity about your lack of note-taking facilities." });
            ui.dialogue.textContent = '🦇 The bat circles Olly once, then settles back down as if nothing happened.';
            saveGame(true);
        }
    });
    // V11.26: the Bound Dagger (Level 2 only, at the Great Tree). Inspecting it saves 'curio:boundDagger'; the journal reads it.
    const DAGGER_KEY = 'curio:boundDagger';
    const dagger = LV?.boundDagger ? createBoundDagger({
        ...LV.boundDagger,
        onCrack() { playDaggerSnap(1); playMagicZap('launch', .4); },   // 22 Dec: a sharp snap at the exact moment the blade breaks (the old magic zap stays underneath, quieter)
        onDiscover() {
            holdJournalNotes(true);
            discover(DAGGER_KEY);
            playSfx('pickup');
            showSpecialDiscovery({ kicker: 'CURIOSITY FOUND · LEVEL 2', name: 'THE BOUND DAGGER', line: metTom ? "Added to Tom's Journal." : 'If only you had somewhere to write this down, a notebook could come in handy.' });
            ui.dialogue.textContent = '🗡️ The blade snaps in two. Olly decides that is quite enough touching for one day.';
            saveGame(true);
            holdJournalNotes(false, 1800);
        }
    }) : null;
    // While a fight or a full-screen minigame covers the whole window, nobody can see the map, so it is not painted (it used to be, every frame, behind every fight).
    const COVERS = ['find-princess-overlay', 'burrito-overlay', 'kisses-overlay', 'perfect-photo-overlay', 'funhouse-overlay'];
    function mapIsHidden() {
        if (mode === 'combat') return !ui.combat.classList.contains('hidden');
        return mode === 'relationship' && COVERS.some(id => { const el = document.getElementById(id); return !!el && el.style.display !== 'none'; });
    }
    function drawWorld(t, dt = 1 / 60) {
        if (mapIsHidden()) { updateMapCursor(); flushCuriosityHum(); return; }
        const room = ROOMS && LV.rooms[currentRoom];
        if (room?.ollyScaleFront) OLLY_MAP_DRAW_SCALE = room.ollyScale + (room.ollyScaleFront - room.ollyScale) * Math.max(0, Math.min(1, (y - (room.ollyFar || 640)) / (828 - (room.ollyFar || 640))));   // Level 5: closer to the camera = bigger
        if (room?.sizes) OLLY_MAP_DRAW_SCALE = roomSizeAt(room, y);   // Levels 3 and 6: the same idea with more than two steps
        updateMapCursor();
        const vw = ui.canvas.clientWidth || 1000,
            vh = ui.canvas.clientHeight || 600;
        {   // V9.30: draw the map at the real screen resolution
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const hi = !(window.ggPrefs && window.ggPrefs.hiRes === false);
            const wantW = hi ? Math.max(1536, Math.round(vw * dpr)) : 1536, wantH = hi ? Math.max(1024, Math.round(vh * dpr)) : 1024;
            if (ui.canvas.width !== wantW || ui.canvas.height !== wantH) { ui.canvas.width = wantW; ui.canvas.height = wantH; }
            ctx.imageSmoothingEnabled = !(window.ggPrefs && window.ggPrefs.crispMap); ctx.imageSmoothingQuality = 'high';
        }
        const sx = ui.canvas.width / vw,
            sy = ui.canvas.height / vh;
        ctx.clearRect(0, 0, ui.canvas.width, ui.canvas.height);
        if (LV && !mapBg.ggReady) {   // V10.82: map not ready yet - a calm loading card instead of Olly on black
            ctx.save(); ctx.scale(sx, sy);
            ctx.fillStyle = '#120d16'; ctx.fillRect(0, 0, vw, vh);
            ctx.fillStyle = `rgba(246,230,238,${.55 + .35 * Math.sin(t / 380)})`;
            ctx.font = 'italic 22px Georgia, serif'; ctx.textAlign = 'center';
            ctx.fillText(LV.loadingText ? LV.loadingText : L3 ? 'The club is still warming up...' : 'The forest is still arranging itself...', vw / 2, vh / 2);
            ctx.restore();
            return;
        }
        ctx.save();
        ctx.scale(sx, sy);
        const zoom = ROOMS ? Math.max(MAP_ZOOM, vw / WORLD_W, vh / WORLD_H) : MAP_ZOOM;   // a zoomed-out room never shrinks smaller than the screen (no blank edges on a big monitor)
        mapZoomNow = zoom;
        const playerX = x,
            playerY = y,
            viewW = vw / zoom,
            viewH = vh / zoom;
        const targetCamX = Math.max(viewW / 2, Math.min(WORLD_W - viewW / 2, playerX)),
            targetCamY = Math.max(viewH / 2, Math.min(WORLD_H - viewH / 2, playerY - CAM_LEAD_Y));
        // Frame-rate independent camera smoothing keeps the pan consistent
        // even when Safari drops a frame.
        const camBlend = 1 - Math.exp(-10 * Math.min(dt, .05));
        cameraX += (targetCamX - cameraX) * camBlend;
        cameraY += (targetCamY - cameraY) * camBlend;
        const camX = Math.max(viewW / 2, Math.min(WORLD_W - viewW / 2, cameraX)),
            camY = Math.max(viewH / 2, Math.min(WORLD_H - viewH / 2, cameraY));
        viewBottom = camY + viewH / 2;
        ctx.translate(vw / 2 - camX * zoom, vh / 2 - camY * zoom);
        ctx.scale(zoom, zoom);
        if (mapBg.complete && mapBg.naturalWidth)
            ctx.drawImage(mapBg, 0, 0, WORLD_W, WORLD_H);
        else {
            ctx.fillStyle = '#1b1420';
            ctx.fillRect(0, 0, WORLD_W, WORLD_H)
        }
        if (L4) drawL4Seam(t / 1000);
        if (L6 && currentRoom === 'gate' && !cabinetOver()) drawCabinet(t / 1000);
        if (fun) fun.drawBack(ctx);   // Level 6: everything in a funhouse room that is behind Olly
        if (L5) enemies.forEach(e => { if (L5_GOTHS[e.type] && !e.dead && here(e.room) && y >= e.y) drawL5GothMapMarker(ctx, e, t / 1000); });   // she stands behind the fountain, so before the furniture
        if (L5) drawRoomPieces(ctx, false);   // Level 5: separate furniture that is further back than Olly
        if (decor && mode === 'map' && fxOn()) decor.drawGround(ctx, t / 1000);   // V11.85: cobwebs, ivy, wax, mist wisps, broken stones
        if (L3) drawRoomDressing(t / 1000);   // V11.40: code-drawn glows over the room picture (souls, DJ, the star)
        if (L3 && mode === 'map' && fxOn()) clubDecor.drawGround(ctx, t / 1000, currentRoom, ROOM_FOG && prefOn('fog') ? roomFog().left : 1);   // V11.88: smoke, flames, disco ball, dust, glitter (map only, off with Low graphics)
        if (WALK_DEBUG) drawWalkDebug(ctx);
        // V9.27: Goths only emerge from the mist as you get close (so the Chain Goth is not on screen at the start).
        // V11.15: enemy icons no longer fade in/out as Olly nears (Scarlett: no other icon does). The fog hides them, same as every other marker.
        const mistAlpha = () => 1;
        // V9.94: drawn per enemy type so Level 2 (Chain Goth + Devil's Fingers) uses the same code.
        enemies.forEach(e => {
            if (e.dead || !here(e.room)) return;
            if (L5_GOTHS[e.type]) return;   // Level 5: drawn with the room's furniture (above, or below if Olly is behind her)
            ctx.save(); ctx.globalAlpha = mistAlpha(e);
            if (e.type === 'devilsfingers') drawDevilsFingersMapMarker(ctx, e.x, e.y, t / 1000);
            else if (e.type === 'firegoth') drawFireGothMapMarker(ctx, e.x, e.y, t / 1000);
            else if (e.type === 'icegoth') drawIceGothMapMarker(ctx, e.x, e.y, t / 1000);
            else if (e.type === 'fireice') { drawIceGothMapMarker(ctx, e.x + 42, e.y - 6, t / 1000); drawFireGothMapMarker(ctx, e.x - 38, e.y, t / 1000); }
            else if (e.type === 'soulzombie') { const k = e.size || 1; ctx.translate(e.x, e.y + 8); ctx.scale(k, k); drawSoulZombieMapMarker(ctx, 0, -8, t / 1000); }   // V11.69. size = drawn that much bigger, to match Olly in that room
            else drawZombieSprite(ctx, e.x, e.y, e.type, e.type === 'shambler' ? .84 : .9594 * (e.type === 'chain' ? CHAIN_K : 1), t / 1000, false);
            ctx.restore();
        });
        if (LV && !metTom && !tomTalking && tomJournalIcon) drawMarker(ctx, tomJournalIcon, LV.tomJournal.x, LV.tomJournal.y, 53 * ICON_K, 53 * ICON_K, '', t / 1000);   // V10.4 made it 50% smaller (was dwarfing Olly); V10.27: Scarlett asked for 50% bigger than that
        if (!relationshipDone && here(relationshipChallenge.room))
            drawMarker(ctx, relationshipChallengeIcon, relationshipChallenge.x, relationshipChallenge.y, 90 * ICON_K * roomIconK(), 90 * ICON_K * roomIconK(), '', t / 1000);
        if (!puzzleSolved && here(princessQuestion.room))
            drawMarker(ctx, princessQuestionIcon, princessQuestion.x, princessQuestion.y, 100 * ICON_K * PQ_BONUS * roomIconK(), 100 * ICON_K * PQ_BONUS * roomIconK(), '', t / 1000);
        if (!keyCollected && objectivesComplete() && here(key.room)) {
            ctx.save();
            ctx.translate(key.x, key.y + Math.sin(t / 280) * 4);
            ctx.shadowColor = '#ffe49b';
            ctx.shadowBlur = 22;
            if (LV) ctx.shadowColor = L4 ? '#ffb347' : L3 ? '#ff2a4d' : '#7fe6ff';
            if (keySprite.complete && keySprite.naturalWidth) {
                const ks = (LV?.keyItem?.size || (L3 ? 96 * roomIconK() : isL2 ? 34 : 88)) / Math.max(keySprite.naturalWidth, keySprite.naturalHeight);
                ctx.drawImage(keySprite, -keySprite.naturalWidth * ks / 2, -keySprite.naturalHeight * ks / 2, keySprite.naturalWidth * ks, keySprite.naturalHeight * ks);
            }
            ctx.restore();
        }
        if (L4 && !gateOpened) drawMarker(ctx, boatIcon, boss.x, boss.y - 58, 84, 84, '', t / 1000);   // Level 4's gate icon, over the dock
        if (isL2 && !gateOpened) drawOrbPulse(ctx, boss.x, boss.y, t / 1000);
        if (ROOMS) drawL3Markers(t / 1000);   // V11.40: doors, the star (= the gate)   // V10.4: removed leftover -58 offset so the icon centers on the arch art
        if (!LV && !gateOpened && gateLockSprite.complete && gateLockSprite.naturalWidth) {
            ctx.save();
            ctx.translate(boss.x, boss.y - 58 + Math.sin(t / 360) * 3);
            ctx.shadowColor = 'rgba(0,0,0,.75)';
            ctx.shadowBlur = 12;
            const gs = 58 / Math.max(gateLockSprite.naturalWidth, gateLockSprite.naturalHeight);
            ctx.drawImage(gateLockSprite, -gateLockSprite.naturalWidth * gs / 2, -gateLockSprite.naturalHeight * gs / 2, gateLockSprite.naturalWidth * gs, gateLockSprite.naturalHeight * gs);
            ctx.restore();
        }
        if (dagger) {   // V11.26: on the ground, so it is drawn before Olly
            if (mode === 'map') { dagger.setDiscovered(!!journalSeen[DAGGER_KEY]); dagger.update(dt); }
            const dn = mode === 'map' && dagger.canInspect(x, y);
            if (mode === 'map' && dagger.available()) { const dp = dagger.pos(); drawCuriosityGlow(ctx, dp.x, dp.y, 40, t / 1000, Math.hypot(x - dp.x, y - dp.y)); }
            dagger.draw(ctx, dn, dn && mouseOver(dagger.pos().x, dagger.pos().y, 52));
        }
        if (lastWaltz) {   // Level 4's music box, on the ground, so it is drawn before Olly. Purple sparks until it has been seen; INSPECT only on hover.
            const near = lastWaltz.near(x, y) && mode === 'map' && !l3Busy;
            if (mode === 'map' && !l3Busy && !journalSeen[LW_KEY]) drawCuriosityGlow(ctx, lastWaltz.x, lastWaltz.y, 40, t / 1000, Math.hypot(x - lastWaltz.x, y - lastWaltz.y));
            lastWaltz.draw(ctx, near && mouseOver(lastWaltz.x, lastWaltz.y, 48));
        }
        if (lens && currentRoom === LV.lensOfDesire.room) {   // Level 5's magic camera and its photos: it runs itself once Olly is near (js/engine/lens-of-desire.js)
            lens.setDiscovered(!!journalSeen[LENS_KEY]);
            if (mode === 'map' && !l3Busy) lens.update(dt, x, y);
            lens.draw(ctx, x, y);
        }
        const fo = fun && fun.inside() ? fun.olly() : null;   // Level 6: hopping, vanishing into a mirror, frozen by the clowns...
        const mapMoving = mode === 'map' && (fo?.walking !== undefined ? fo.walking : !fo?.still && (held.up || held.down || held.left || held.right));
        const tomOn = LV && (metTom || tomTalking);
        if (tomOn && mapMoving) drawTomFollower(ctx, t / 1000, dt, true);   // walking: Tom hops close behind, Olly drawn over him
        const nud = dagger ? dagger.nudge() : { x: 0, y: 0 };   // V11.26: Olly leans toward the dagger, then flinches back
        const footLift = ROOMS ? 27 * (OLLY_MAP_DRAW_SCALE - 1) : 0;   // his picture hangs 27 px below his spot at normal size; without this a bigger Olly's feet sink through the floor
        if (fo) { ctx.save(); ctx.globalAlpha = fo.alpha; }
        drawOlly(ctx, playerX + nud.x, playerY + nud.y - footLift - (fo ? fo.lift : 0), OLLY_MAP_DRAW_SCALE * (fo ? fo.grow : 1), t / 1000, true, facingDir, mapMoving, walkDir, false);   // V10.86: never crouches on the map
        if (fo) ctx.restore();
        if (tomOn && !mapMoving) drawTomFollower(ctx, t / 1000, dt, false);   // V11.22: standing still: Tom sits a little further out AND is drawn after Olly, so Olly's shoes can never cover him
        if (L6) { drawRoomCovers(room); if (currentRoom === 'gate' && cabinetOver()) drawCabinet(t / 1000); }
        if (fun) fun.drawFront(ctx);   // Level 6: what is nearer than Olly, and the closing circle
        if (L5) enemies.forEach(e => { if (L5_GOTHS[e.type] && !e.dead && here(e.room) && y < e.y) drawL5GothMapMarker(ctx, e, t / 1000); });
        if (L5) drawRoomPieces(ctx, true);   // Level 5: furniture he is standing behind goes over him
        if (lens && currentRoom === LV.lensOfDesire.room) {
            const pt = mode === 'map' && !l3Busy && mapPointer && lens.canUse(x, y) ? canvasPointToWorld(mapPointer) : null;
            lens.drawFront(ctx, pt ? lens.photoAt(pt.x, pt.y) : -1);   // INSPECT only on hover, and the flash
        }
        if (L3 && mode === 'map' && fxOn()) clubDecor.drawAir(ctx, t / 1000, Math.min(dt, .05), currentRoom);   // V11.88: the odd bat flying past
        if (bat) {   // V11.25: he only moves while Olly is on the map, and is drawn under the fog like everything else
            if (mode === 'map') { bat.setDiscovered(!!journalSeen[BAT_KEY]); bat.update(dt, x, y); }
            const bn = mode === 'map' && bat.canInspect(x, y);
            if (mode === 'map' && bat.available()) { const bp = bat.pos(); drawCuriosityGlow(ctx, bp.x, bp.y + 4, 40, t / 1000, Math.hypot(x - bp.x, y - bp.y), true); }   // V11.78: gold sparks beneath the perched bat (his flying sparks already exist)
            bat.draw(ctx, bn, bn && mouseOver(bat.pos().x, bat.pos().y - 28, 62));
        }
        if (decor && mode === 'map' && fxOn()) decor.drawAir(ctx, t / 1000, Math.min(dt, .05), { x, y });   // V11.85: moths, bat fly-bys, the crow
        flushCuriosityHum();   // V11.78: set the hum's volume from the nearest glowing thing (0 when nothing glows nearby, or when this is not the map)
        // v6.5.16e: unexplored cemetery remains covered; revealed areas stay clear.
        updateFogPatchClears(t);
        updateFogParting(t);
        fx.mapWorld(ctx, t / 1000, { x: camX - viewW / 2, y: camY - viewH / 2, w: viewW, h: viewH });
        if (decor2 && mode === 'map' && fxOn()) decor2.draw(ctx, t / 1000, dt, { x: camX - viewW / 2, y: camY - viewH / 2, w: viewW, h: viewH });   // V11.86: Level 2 forest atmosphere (map only, off with low graphics, never blocks anything)   // V11.30: lantern/candle glow + drifting particles, under the fog
        if (prefOn('fog') && !FC.off) {
            if (FOG_COVER) {
                // V11.67: the fog sheet itself sways a few pixels and gently "breathes" (gets a touch thinner and thicker); calm mode and motion 0 switch this off.
                const mot = FC_MOTION * (fogCalm() ? .4 : 1), pulse = fogCalm() ? 0 : (FC.pulse || 0);
                const sway = 6 * mot, tt = t * mot;
                ctx.save();
                ctx.globalAlpha = 1 - pulse * (.5 + .5 * Math.sin(t / 1000 * Math.PI * 2 / (FC.pulseSeconds || 6)));
                ctx.drawImage(fogCanvas, Math.sin(tt / 4700) * sway, Math.cos(tt / 5900) * sway * .6, WORLD_W, WORLD_H);
                ctx.restore();
            }
            if (ROOM_FOG && mode === 'map' && !l3Busy) updateRoomFog(Math.min(dt, .05));
            if (!ROOM_FOG || roomFog().left > 0) drawAnimatedMist(t);
            if (mode === 'map' && (!ROOM_FOG || roomFog().left > 0)) drawGroundFog(t, Math.min(dt, .05));   // V11.68: visible ground fog / club smoke, closest layer
        }
        // V11.30: vignette + optional darkness, drawn last in screen pixels (toScr turns a map point into a canvas pixel)
        fx.mapScreen(ctx, ui.canvas.width, ui.canvas.height, (wx, wy) => [((wx - camX) * zoom + vw / 2) * sx, ((wy - camY) * zoom + vh / 2) * sy], zoom * sx, playerX, playerY, t / 1000);
        ctx.restore();
    }
    // ---- V9.94 Level 2 map drawing helpers ----
    // V9.97: Devil's Fingers' real marker art, with the old glow kept underneath for atmosphere.
    // V11.42: Fire Goth's map marker: her picture standing in a pulse of orange glow
    const fireGothIcon = new Image();
    if (L3 || L4) { fireGothIcon.src = 'assets/characters/firegoth/firegoth-pose.webp?v=12350'; mapArrived.then(preloadFireGoth); }
    function drawFireGothMapMarker(c, px, py, t) {
        c.save(); c.translate(px, py);
        const pulse = .8 + .2 * Math.sin(t * 3), glow = c.createRadialGradient(0, -30, 4, 0, -30, 70 * pulse);
        glow.addColorStop(0, 'rgba(255,120,40,.7)'); glow.addColorStop(1, 'rgba(255,60,20,0)');
        c.fillStyle = glow; c.beginPath(); c.arc(0, -30, 70 * pulse, 0, Math.PI * 2); c.fill();
        if (fireGothIcon.complete && fireGothIcon.naturalWidth) { const h = 150, w = h * fireGothIcon.naturalWidth / fireGothIcon.naturalHeight; c.drawImage(fireGothIcon, -w / 2, -h + 8, w, h); }
        c.restore();
    }
    // Ice Goth's map marker: her picture standing in a pulse of cold blue glow
    const iceGothIcon = new Image();
    if (L4) { iceGothIcon.src = 'assets/characters/icegoth/icegoth-pose.webp?v=12350'; mapArrived.then(preloadIceGoth); }
    function drawIceGothMapMarker(c, px, py, t) {
        c.save(); c.translate(px, py);
        const pulse = .8 + .2 * Math.sin(t * 2.6), glow = c.createRadialGradient(0, -30, 4, 0, -30, 70 * pulse);
        glow.addColorStop(0, 'rgba(150,215,255,.75)'); glow.addColorStop(1, 'rgba(70,140,255,0)');
        c.fillStyle = glow; c.beginPath(); c.arc(0, -30, 70 * pulse, 0, Math.PI * 2); c.fill();
        if (iceGothIcon.complete && iceGothIcon.naturalWidth) { const h = 150, w = h * iceGothIcon.naturalWidth / iceGothIcon.naturalHeight; c.drawImage(iceGothIcon, -w / 2, -h + 8, w, h); }
        c.restore();
    }
    // Level 5's two goths on the map: their own pictures in a pulse of cold glow, like the other goths, but sized to the room. glow = where its middle is
    // (x in her widths from her middle, y in her heights above the floor), its radius, colour and how it moves: the iPhone Zombie's comes from her phone and flickers as she scrolls.
    const L5_GOTHS = {
        russianbot: { src: 'assets/characters/russianbot/russian-bot-pose.webp?v=12350', x: 0, y: .3, r: 75, rgb: ['130,140,255', '80,60,230'], beat: t => .8 + .2 * Math.sin(t * 2.6) },
        phonezombie: { src: 'assets/characters/phonezombie/pose.webp?v=12350', x: -.34, y: .69, r: 62, rgb: ['150,225,255', '60,140,255'], beat: t => .84 + .1 * Math.sin(t * 1.9) + .06 * Math.sin(Math.floor(t * 1.4) * 2.7) }
    };
    for (const k in L5_GOTHS) { L5_GOTHS[k].img = new Image(); if (L5) L5_GOTHS[k].img.src = L5_GOTHS[k].src; }
    if (L5) mapArrived.then(() => { preloadRussianBot(); preloadPhoneZombie(); });
    function drawL5GothMapMarker(c, e, t) {
        const g = L5_GOTHS[e.type], k = e.size, h = 150 * k, im = g.img, ok = im.complete && im.naturalWidth, w = ok ? h * im.naturalWidth / im.naturalHeight : 0;
        c.save(); c.translate(e.x, e.y + 27);
        const r = g.r * k * g.beat(t), gx = g.x * w, gy = -h * g.y, glow = c.createRadialGradient(gx, gy, 4, gx, gy, r);
        glow.addColorStop(0, `rgba(${g.rgb[0]},.7)`); glow.addColorStop(1, `rgba(${g.rgb[1]},0)`);
        c.fillStyle = glow; c.beginPath(); c.arc(gx, gy, r, 0, Math.PI * 2); c.fill();
        if (ok) c.drawImage(im, -w / 2, -h, w, h);
        c.restore();
    }
    // V11.69: the Soul Vault Zombie Goth's map marker: her picture in a pulse of ghostly green-violet glow
    const soulZombieIcon = new Image();
    if (L3) soulZombieIcon.src = 'assets/characters/soulzombie/soul-zombie-pose.webp?v=12350';
    function drawSoulZombieMapMarker(c, px, py, t) {
        c.save(); c.translate(px, py);
        const pulse = .8 + .2 * Math.sin(t * 2.4), glow = c.createRadialGradient(0, -40, 4, 0, -40, 80 * pulse);
        glow.addColorStop(0, 'rgba(170,110,255,.65)'); glow.addColorStop(1, 'rgba(90,40,200,0)');
        c.fillStyle = glow; c.beginPath(); c.arc(0, -40, 80 * pulse, 0, Math.PI * 2); c.fill();
        if (soulZombieIcon.complete && soulZombieIcon.naturalWidth) { const h = 150, w = h * soulZombieIcon.naturalWidth / soulZombieIcon.naturalHeight; c.drawImage(soulZombieIcon, -w / 2, -h + 8, w, h); }
        c.restore();
    }
    function drawDevilsFingersMapMarker(c, px, py, t) {
        c.save();
        const pulse = .8 + .2 * Math.sin(t * 3);
        c.translate(px, py);
        const glow = c.createRadialGradient(0, 0, 4, 0, 0, 52 * pulse);
        glow.addColorStop(0, 'rgba(230,80,110,.75)'); glow.addColorStop(1, 'rgba(120,20,60,0)');
        c.fillStyle = glow; c.beginPath(); c.arc(0, 0, 52 * pulse, 0, Math.PI * 2); c.fill();
        if (devilsFingersIcon.complete && devilsFingersIcon.naturalWidth) {
            const h = 96 * OLD_K, w = h * (devilsFingersIcon.naturalWidth / devilsFingersIcon.naturalHeight);
            c.drawImage(devilsFingersIcon, -w / 2, -h * .86, w, h);
        } else {
            c.strokeStyle = 'rgba(255,170,190,.9)'; c.lineWidth = 3; c.lineCap = 'round';
            for (let i = 0; i < 5; i++) {
                const a = (i / 5) * Math.PI * 2 + t * .4;
                c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 24, Math.sin(a) * 11 - 4); c.stroke();
            }
        }
        c.restore();
    }
    // V9.97: the glowing doorway's real orb icon, with the old soft pulse kept underneath.
    function drawOrbPulse(c, px, py, t) {
        c.save();
        const r = 46 + Math.sin(t * 2.4) * 6;
        const g = c.createRadialGradient(px, py, 4, px, py, r);
        g.addColorStop(0, 'rgba(160,240,255,.55)'); g.addColorStop(1, 'rgba(60,180,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
        if (gateOrbIcon.complete && gateOrbIcon.naturalWidth) {
            c.save();
            c.translate(px, py);
            const pulse = 1 + Math.sin(t * 2.4) * .04;
            const h = 84 * .7 * OLD_K * .9 * pulse, w = h * (gateOrbIcon.naturalWidth / gateOrbIcon.naturalHeight);   // V10.4: 30% smaller. V11.00: all Level 2 icons 20% smaller, the gate orb a further 10%
            c.drawImage(gateOrbIcon, -w * .4965, -h * .467, w, h);   // V11.00: the star is not in the middle of this picture (its bright centre is at 49.7% across, 46.7% down), so draw it by the star's own centre and it sits exactly on the archway's glow
            c.restore();
        }
        c.restore();
    }
    // Level 5: furniture that is separate from the room picture. Called twice: once before Olly (pieces further back than his feet)
    // and once after him (pieces nearer the camera), which is what lets him walk behind a sofa.
    function drawRoomPieces(c, nearer) {
        for (const [name, px, base, w, h, floor, flip, ...feet] of LV.rooms[currentRoom]?.pieces || []) {
            let edge = base;   // where the piece meets the floor at the front
            if (feet.length) {   // a piece drawn at an angle: its front edge slants, so use the height of that edge where Olly is
                const [ax, ay, bx, by] = feet;
                edge = ay + (by - ay) * Math.max(0, Math.min(1, (x - ax) / (bx - ax)));
            }
            if ((!!floor && y + 27 < edge) !== nearer) continue;   // his shoes reach 27 px below his spot
            const img = loadMapImage(LV.pieceDir + name + '.webp?v=12350');
            if (!img.ggReady) continue;
            if (floor === 1) { c.fillStyle = 'rgba(4,0,14,.38)'; c.beginPath(); if (feet.length) { for (let i = 0; i < feet.length; i += 2) c.lineTo(feet[i], feet[i + 1] + 4); } else c.ellipse(px, base - 3, w * .47, Math.max(5, h * .05), 0, 0, Math.PI * 2); c.fill(); }   // soft shadow so it sits on the floor
            c.save(); c.translate(px, base - h); if (flip) c.scale(-1, 1);
            c.drawImage(img, -w / 2, 0, w, h);
            c.restore();
        }
    }
    // Tom hops along behind Olly once he's been met (front-on art only for now).
    function drawTomFollower(c, t, dt, walking) {
        const TOM_IDLE_GAP = 60;   // V11.67: THE one number - how far Tom sits to the side when Olly is standing still (was 66, too far; ~45 is where Olly's shoes stop covering him)
        const gapK = ROOMS ? OLLY_MAP_DRAW_SCALE : 1;   // Level 5 draws both of them much bigger, so the gap and Tom's shadow width grow too (other levels unchanged)
        const side = (walking ? 40 : TOM_IDLE_GAP) * gapK;
        const onPhotos = lens && here(LV.lensOfDesire.room) && x - side < LV.lensOfDesire.tomMinX;   // Level 5: he would be sitting on the camera's photos, so he goes to Olly's other side
        const targetX = tomTalking ? LV.tomJournal.x + 34 : x - (facingDir === 'left' || onPhotos ? -side : side), targetY = tomTalking ? LV.tomJournal.y + 22 : y + (walking ? 18 : 8);   // V10.82: waits by the hollow while you're chatting
        const wait = fun && fun.tomSpot();   // Level 6: he waits on the floor while Olly is in the barrel or on the see-saw
        const k = 1 - Math.exp(-(wait ? 5 : 12) * Math.min(dt || .016, .05));   // V11.00: was 5 - at Olly's speed that left Tom ~100px behind; 12 keeps him close
        tomX += ((wait ? wait.x : targetX) - tomX) * k;
        tomY += ((wait ? wait.y : targetY) - tomY) * k;
        const hop = Math.abs(Math.sin(t * 6)) * 10;
        c.save();
        c.translate(tomX, tomY - hop);
        c.fillStyle = SH(.3);
        c.beginPath(); c.ellipse(0, 20 + hop, 16 * gapK, 5 * gapK, 0, 0, Math.PI * 2); c.fill();
        if (tomSprite.complete && tomSprite.naturalWidth) {
            const h = 31 * (OLLY_MAP_DRAW_SCALE / .8), w = h * (tomSprite.naturalWidth / tomSprite.naturalHeight);   // V10.27: Scarlett - too big next to Olly, 50% smaller
            c.drawImage(tomSprite, -w / 2, -h * .82, w, h);
        }
        c.restore();
    }
    function canvasPointToWorld(e) {
        const rect = ui.canvas.getBoundingClientRect(),
            vw = ui.canvas.clientWidth || 1000,
            vh = ui.canvas.clientHeight || 600;
        const zoom = ROOMS ? Math.max(MAP_ZOOM, vw / WORLD_W, vh / WORLD_H) : MAP_ZOOM;   // a zoomed-out room never shrinks smaller than the screen (no blank edges on a big monitor)
        const sx = (e.clientX - rect.left) * (vw / rect.width),
            sy = (e.clientY - rect.top) * (vh / rect.height),
            viewW = vw / zoom,
            viewH = vh / zoom;
        const camX = Math.max(viewW / 2, Math.min(WORLD_W - viewW / 2, x)),
            camY = Math.max(viewH / 2, Math.min(WORLD_H - viewH / 2, y - CAM_LEAD_Y));
        return {
            x: (sx - vw / 2 + camX * zoom) / zoom,
            y: (sy - vh / 2 + camY * zoom) / zoom
        };
    }
    // v6.5.17: only the immediate church area starts revealed. Fog patches
    // elsewhere remain intact until Olly actually explores them.
    function revealInitialUpperLeft() {
        eraseFogCircle(x, y, FOG_START_RADIUS);
        markFogCells(x, y, FOG_START_RADIUS);
        lastFogRevealX = x;
        lastFogRevealY = y;
    }
    revealInitialUpperLeft();
    let pendingInteraction = null;
    let gateEncounterShown = false;
    // V10.27: bolds a "Label:" lead-in at the very start of a block of text (e.g. "Would You:",
    // "Find the Princess:"), returning an array of nodes to append. Plain text if there's no
    // such label, or the first colon is too far in to be one (just a sentence that happens to use one).
    function boldLeadPhrase(text) {
        const colonIdx = text.indexOf(':');
        if (colonIdx === -1 || colonIdx >= 40) return [document.createTextNode(text)];
        const strong = document.createElement('strong'); strong.textContent = text.slice(0, colonIdx + 1);
        return [strong, document.createTextNode(text.slice(colonIdx + 1))];
    }
    // V10.65: Tom's Journal discoveries. Recorded the moment they happen (saved with the game in
    // journalSeen), whether or not Tom has handed the journal over yet - so nothing found early is
    // lost. Only once he has does the journal get told, for its small NEW ENTRY / UPDATED pop-up.
    // Keys: encounter kinds ('devilsFingers', 'sophia'...), 'place:<id>', 'item:<id>',
    // 'atk:<who>:<attack>'. See js/journal-data.js for which entry each one unlocks.
    function discover(key) {
        if (!key || journalSeen[key]) return false;
        // V11.24: Level 1 has no journal yet, but lore discoveries ('curio:...', like the Cemetery Bat) found there are
        // still remembered, saved and carried into Level 2 so they appear when Tom hands the journal over. Everything
        // else is only recorded in Level 2, exactly as before.
        if (!LV && !key.startsWith('curio:')) return false;
        journalSeen[key] = true;
        if (LV && metTom) { if (noteHold) heldNotes.push(key); else ui.journalNotify?.(key); }
        return true;
    }
    // V11.78 (Scarlett 21 Dec): Tom's speech and the "new journal entry" note used to pop up together and block each other. While Tom is talking (or a
    // curiosity card is up) the note now waits in a queue, and appears once he has finished (plus an optional pause).
    let noteHold = false; const heldNotes = [];
    function holdJournalNotes(on, delayMs = 0) {
        if (on) { noteHold = true; return; }
        const go = () => {
            if (document.querySelector('.tt-wrap')) { setTimeout(go, 300); return; }   // V11.84: another Tom bubble opened meanwhile (e.g. the "that is all three" line): keep waiting
            noteHold = false; heldNotes.splice(0).forEach(k => ui.journalNotify?.(k));
        };
        delayMs ? setTimeout(go, delayMs) : go();
    }
    // Things the journal can work out from Olly's state rather than an event (rewards carried over
    // from Level 1, the potion, the pendant, the boss being beaten). Silent - no pop-up.
    function syncJournalItems() {
        if (!LV) return;
        if (veilCharges > 0) journalSeen['item:veil'] = true;
        if (heavyCdMul < 1) journalSeen['item:heavycd'] = true;
        if (inventory?.potion) journalSeen['item:potion'] = true;
        if (keyCollected) journalSeen['item:pendant'] = true;
        if (patriciaDefeated) journalSeen['item:bow'] = true;   // in Level 2 this flag means Sophia
    }
    function checkJournalPlaces() {   // V10.65: Places unlock when Olly walks near them
        if (!LV?.journalPlaces) return;
        for (const p of LV.journalPlaces) {
            const k = 'place:' + p.id;
            if (!journalSeen[k] && Math.hypot(x - p.x, y - p.y) < (p.r || 170)) discover(k);
        }
    }
    function openInteractionEncounter(kind, enemy=null) {
        if (tomTalking) return;   // V10.82: finish chatting with Tom first
        if (kind === 'djBooth') DJ_ENCOUNTER.image = djCardImage();   // V11.62
        const data = kind === 'djBooth' ? DJ_ENCOUNTER : (LV ? LV.encounters : ENCOUNTER_DATA)[kind];
        if (!data)
            return;
        playSfx('click');   // clicking a map icon (assets/audio/sfx/interact.mp3)
        pendingInteraction = {
            kind,
            enemy
        };
        if (kind !== 'djBooth') discover(kind);   // V10.15: Tom's Journal unlocks an entry the moment you encounter that foe (V10.65: via discover(), for the pop-up)
        combatCheckpoint = {
            x,
            y
        };
        mode = 'encounter';
        ui.encounterImage.onerror = data.fallbackImage ? () => { ui.encounterImage.onerror = null; ui.encounterImage.src = data.fallbackImage; } : null;   // V11.75: a card may name a stand-in picture in case its file is missing
        ui.encounterImage.src = data.image;
        // V10.27: "You've encountered..." is for fights now - Would You/Find the Princess and
        // Princess Question are challenges, so they just show their real title ("RELATIONSHIP
        // CHALLENGE", "PRINCESS QUESTION") and skip straight into their own text underneath it.
        // bigLead is the separate, rarer case (Devil's Fingers' "...A MUSHROOM?" joke) where the
        // title is hidden entirely and the first line of text IS the headline instead.
        const relEnc = kind === 'relationshipChallenge';
        const bigLead = !!data.bigLead;
        ui.encounter.classList.toggle('enc-rel', relEnc);   // still controls the bigger art on this screen
        ui.encounterName.textContent = data.name;
        ui.encounterName.style.display = bigLead ? 'none' : '';
        // V9.91: the "scientific" Latin name, per the Goth Girl Guide taxonomy - only the Goths that actually have one show it.
        if (ui.encounterSpecies) {
            ui.encounterSpecies.textContent = data.species ? `(${data.species})` : '';
            ui.encounterSpecies.style.display = bigLead ? 'none' : '';
        }
        if (bigLead && data.text.includes('\n')) {
            const cut = data.text.indexOf('\n');
            ui.encounterText.textContent = '';
            const lead = document.createElement('span'); lead.className = 'enc-lead'; lead.textContent = data.text.slice(0, cut);
            const parts = [lead];
            // V10.27: a smaller name/species line under the lead (e.g. "Devil's Fingers (Clathrus archeri)")
            if (data.subtitle) {
                const sub = document.createElement('span'); sub.className = 'enc-sub'; sub.textContent = data.subtitle;
                parts.push(sub);
            }
            parts.push(...boldLeadPhrase(data.text.slice(cut + 1)));
            ui.encounterText.append(...parts);
        } else {
            // V10.27: bold a "Label:" lead-in phrase at the very start of the text when there
            // is one (e.g. "Would You:", "Find the Princess:") - works for any encounter now,
            // not just relationshipChallenge, since the title above it no longer duplicates it.
            ui.encounterText.textContent = '';
            ui.encounterText.append(...boldLeadPhrase(data.text));
        }
        if (ui.encounterReady) {
            ui.encounterReady.textContent = 'I\'M READY';
            ui.encounterReady.classList.remove('hidden');
        }
        if (kind === 'lockedGate' && ui.encounterReady) {
            ui.encounterReady.classList.add('hidden');
        }
        if (kind === 'tomJournal' && ui.encounterReady) ui.encounterReady.textContent = 'PICK IT UP';
        if (kind === 'vaultQuest' && ui.encounterReady) ui.encounterReady.textContent = 'BEGIN QUEST';   // V11.78
        if (kind === 'djBooth' && ui.encounterReady) ui.encounterReady.textContent = DJ_TEXT.next;
        ui.encounter.classList.remove('hidden');
    }
    function closeEncounter() {
        ui.encounter.classList.add('hidden');
        pendingInteraction = null;
        if (ui.encounterReady) {
            ui.encounterReady.classList.remove('hidden');
            ui.encounterReady.textContent = 'I\'M READY';
        }
        mode = 'map';
    }
    function confirmEncounter() {
        const p = pendingInteraction;
        if (!p)
            return;
        ui.encounter.classList.add('hidden');
        pendingInteraction = null;
        if (p.kind === 'zombieGoth' || p.kind === 'chainGoth') {
            target = p.enemy;
            mode = 'map';
            startCombat(false);
            return;
        }
        if (p.kind === 'devilsFingers' || p.kind === 'fireGoth' || p.kind === 'iceGoth' || p.kind === 'fireIceGoth' || p.kind === 'russianBotGoth' || p.kind === 'phoneZombieGoth' || p.kind === 'soulZombie') { target = p.enemy; mode = 'map'; startCustomFight(p.enemy); return; }   // V9.94
        if (p.kind === 'vaultQuest') { mode = 'map'; playSfx('click'); changeRoom(p.enemy.to, p.enemy.entry); return; }   // V11.78: BEGIN QUEST walks through the door
        if (p.kind === 'tomJournal') { mode = 'map'; playTomCutscene(); return; }   // V9.94
        if (p.kind === 'djBooth') { mode = 'map'; djStartTalking(); return; }   // V11.62
        if (p.kind === 'relationshipChallenge') {
            mode = 'map';
            if (LV) { startFindPrincess(); return; }   // V9.94
            startRelationship();
            return;
        }
        if (p.kind === 'princessQuestion') {
            mode = 'map';
            openPrincessQuestion();
            return;
        }
    }
    function matchArtworkLetterboxing(img) {
        if (!img) return;
        // Use the page's actual background colour for any object-fit letterboxing.
        // This changes the framing only; the underlying artwork remains untouched.
        let pageBackground = '#18121b';
        try {
            const computedBackground = window.getComputedStyle(document.body).backgroundColor;
            if (computedBackground && computedBackground !== 'rgba(0, 0, 0, 0)') {
                pageBackground = computedBackground;
            }
        } catch (_) { /* Keep the matching plum fallback in non-browser test contexts. */ }
        img.style.setProperty('background', pageBackground, 'important');
        // The old wide image element forced object-fit:contain to paint black side bars.
        // Let the element itself follow the artwork's native aspect ratio instead.
        img.style.setProperty('width', 'auto', 'important');
        img.style.setProperty('height', 'auto', 'important');
        img.style.setProperty('max-width', '96vw', 'important');
        img.style.setProperty('object-fit', 'contain', 'important');
        img.style.setProperty('display', 'block', 'important');
        img.style.setProperty('margin-left', 'auto', 'important');
        img.style.setProperty('margin-right', 'auto', 'important');
    }

    function openPrincessQuestion() {
        mode = 'puzzle';
        // V9.85: one shuffle per time the question opens, not per click - each of the 3 wrong
        // buttons keeps the same voice line the whole time it's up, and no two of them share one
        // (was a fresh random pick per click, so "wrong answer, mate" could play all 3 times in a
        // row before "try again" ever came up - read as broken rather than random).
        princessWrongShuffle = [...PRINCESS_Q_WRONG_LINES];
        for (let i = princessWrongShuffle.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [princessWrongShuffle[i], princessWrongShuffle[j]] = [princessWrongShuffle[j], princessWrongShuffle[i]];
        }
        if (LV) {   // V9.94: Level 2's question and answers
            const q = LV.princessQuestionData, answers = q.shuffle ? q.answers.map(a => [Math.random(), a]).sort((a, b) => a[0] - b[0]).map(p => p[1]) : q.answers, qEl = document.querySelector('#puzzle .quiz-question');
            if (qEl) qEl.textContent = q.question;
            document.querySelectorAll('#puzzle [data-answer]').forEach((b, i) => {
                const a = answers[i];
                if (!a) { b.style.display = 'none'; return; }
                b.style.display = '';
                b.dataset.answer = a.correct ? 'correct' : 'wrong';
                b.innerHTML = `<strong>${'ABCD'[i]}.</strong> ${a.text}`;
            });
        }
        const img = document.querySelector('#puzzle .quiz-image');
        if (img) {
            img.src = LV ? LV.princessQuestionData.image : 'assets/encounters/level1/princess-question-art.webp?v=12350';
            matchArtworkLetterboxing(img);
        }
        ui.puzzle.classList.remove('hidden');
        ui.puzzleFeedback.textContent = 'Choose wisely. The Goths have inexplicably made this a formal assessment.';
    }
    let gatePreloadVid = null;   // V9.80: a hidden, fully-buffered copy of the gate cutscene so it plays instantly (no loading-bat)
    function preloadGateCutscene() {
        if (gatePreloadVid) return;
        try {
            const v = document.createElement('video');
            v.preload = 'auto'; v.muted = true; v.playsInline = true;
            v.src = 'assets/video/cutscene2/cutscene2.mp4?v=12350';
            v.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:-9999px;';
            v.load(); document.body.appendChild(v); gatePreloadVid = v;
        } catch (e) {}
    }
    function playCutscene2() {
        if (mode !== 'map' || !keyCollected || gateOpened) return;

        mode = 'cutscene2';
        playMusic('');   // the cutscene has its own sound
        const overlay = document.createElement('div');
        overlay.id = 'level1-cutscene2-overlay';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#09070d;display:flex;align-items:center;justify-content:center;overflow:auto;padding:24px;box-sizing:border-box;';

        const frame = document.createElement('div');
        frame.style.cssText = 'position:relative;width:min(1280px,96vw);height:min(760px,92vh);display:flex;align-items:center;justify-content:center;background:#120d16;border:1px solid #6f4a61;border-radius:18px;box-shadow:0 18px 70px rgba(0,0,0,.55);overflow:hidden;';
        overlay.appendChild(frame);

        // V9.80: reuse the hidden, fully-buffered copy if it's ready, so the cutscene plays instantly and no loading-bat is needed
        let video, reusedPreload = false;
        if (gatePreloadVid && gatePreloadVid.readyState >= 3) {
            video = gatePreloadVid; gatePreloadVid = null; reusedPreload = true;
            video.muted = false; try { video.currentTime = 0; } catch (e) {}
            overlay.dataset.ready = '1';
        } else {
            video = document.createElement('video');
            video.preload = 'auto';
            video.autoplay = true;
        }
        video.id = 'level1-cutscene2';
        video.playsInline = true;
        video.controls = false;
        video.style.cssText = 'max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain;background:#09070d;';
        frame.appendChild(video);

        const status = document.createElement('div');
        status.textContent = 'LOADING CUTSCENE...';
        status.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:14px 20px;border:1px solid #8d5f78;border-radius:12px;background:rgba(22,14,25,.9);color:#f5dce7;font:700 18px Georgia,serif;letter-spacing:.4px;z-index:2;';
        frame.appendChild(status);

        const playButton = document.createElement('button');
        playButton.textContent = '▶ PLAY CUTSCENE';
        playButton.style.cssText = 'position:absolute;left:50%;bottom:24px;transform:translateX(-50%);padding:12px 22px;border:1px solid #d98ba8;border-radius:12px;background:#382132;color:#f8eaf0;font:700 16px Georgia,serif;cursor:pointer;display:none;z-index:3;';
        frame.appendChild(playButton);

        const closeButton = document.createElement('button');
        closeButton.textContent = 'BACK TO MAP';
        closeButton.style.cssText = 'position:absolute;left:50%;bottom:24px;transform:translateX(-50%);padding:12px 22px;border:1px solid #9b6f86;border-radius:12px;background:#241726;color:#f8eaf0;font:700 16px Georgia,serif;cursor:pointer;display:none;z-index:3;';
        frame.appendChild(closeButton);

        document.body.appendChild(overlay);

        let finished = false;
        let attemptedFallback = false;
        const sources = [
            'assets/video/cutscene2/cutscene2.mp4?v=12350',
            'assets/video/cutscene2/cutscene2.mov?v=12350'
        ];

        const finish = () => {
            if (finished) return;
            finished = true;
            video.pause();
            video.removeAttribute('src');
            video.load();
            overlay.remove();
            gateOpened = true;
            inventory.key = 0;   // V9.30: the key is used up when the gate opens
            refreshInventoryUI();
            mode = 'map';
            playMusic('map');
            stats();
            ui.dialogue.textContent = '🔓 The gate opens. Whatever is beyond it is no longer your problem for the moment...';
            showBossIntro();   // V9.19: "You've encountered Patricia" screen
        };

        const showFailure = () => {
            if (finished) return;
            status.textContent = 'Cutscene could not be played. Make sure cutscene2.mp4 is in assets/video/cutscene2/.';
            playButton.style.display = 'none';
            closeButton.style.display = 'block';
        };

        const tryPlay = () => {
            status.style.display = 'none';
            video.play().then(() => {
                playButton.style.display = 'none';
            }).catch(() => {
                playButton.style.display = 'block';
            });
        };

        // V9.40: skip button for the gate cutscene
        const gateSkip = document.createElement('button');
        gateSkip.type = 'button'; gateSkip.textContent = 'SKIP CUTSCENE ▸';
        gateSkip.style.cssText = 'position:absolute;right:22px;bottom:22px;padding:8px 16px;border:1px solid rgba(255,255,255,.35);border-radius:10px;background:rgba(0,0,0,.55);color:#fff;font:700 13px Georgia,serif;cursor:pointer;opacity:.85;z-index:5;';
        gateSkip.addEventListener('click', finish);
        overlay.appendChild(gateSkip);
        video.addEventListener('loadeddata', tryPlay, { once:false });
        video.addEventListener('canplay', tryPlay, { once:false });
        video.addEventListener('ended', finish, { once:true });
        video.addEventListener('error', () => {
            if (!attemptedFallback) {
                attemptedFallback = true;
                status.textContent = 'Trying alternate video format...';
                video.src = sources[1];
                video.load();
                return;
            }
            showFailure();
        }, { once:false });

        playButton.addEventListener('click', () => {
            video.play().then(() => {
                playButton.style.display = 'none';
            }).catch(() => {
                playButton.style.display = 'block';
            });
        });
        closeButton.addEventListener('click', () => {
            if (finished) return;
            finished = true;
            video.pause();
            overlay.remove();
            mode = 'map';
            ui.dialogue.textContent = 'The cutscene could not be played yet. The gate remains locked.';
        }, { once:true });

        if (reusedPreload) { video.play().catch(() => {}); }   // already buffered: start straight away
        else { video.src = sources[0]; video.load(); }
    }


    ui.combatCanvas.addEventListener('pointerdown', () => { if (patReward) patChestInteract(); });   // V9.42: click the chest
    // V10.81 (Scarlett): one consistent cursor - the arrow everywhere, the hand only over something that a
    // click would actually do something with. On the map that means an icon Olly is close enough to use,
    // using the same rules as the click below (re-checked every frame, so it changes as he walks up).
    let mapPointer = null;
    ui.canvas.addEventListener('pointermove', e => { mapPointer = { clientX: e.clientX, clientY: e.clientY }; });
    ui.canvas.addEventListener('pointerleave', () => { mapPointer = null; ui.canvas.style.cursor = ''; });
    // V11.78: is the mouse resting on this spot of the map? (the INSPECT label only appears on hover, and only when Olly is also close enough to use it)
    function mouseOver(px, py, r) {
        if (!mapPointer || mode !== 'map') return false;
        const pt = canvasPointToWorld(mapPointer);
        return Math.hypot(pt.x - px, pt.y - py) < r;
    }
    function mapClickable(e) {
        const pt = canvasPointToWorld(e);
        const near = (px, py, r, pad = 60) => Math.hypot(pt.x - px, pt.y - py) < r && Math.hypot(x - px, y - py) < r + pad;
        if (L3 && l3Busy) return false;
        return enemies.some(z => !z.dead && here(z.room) && near(z.x, z.y - (z.hitUp || 0), z.hitR || 70, z.reach))
            || !!(bat && bat.canInspect(x, y) && bat.hit(pt.x, pt.y))   // V11.25
            || !!(dagger && dagger.canInspect(x, y) && dagger.hit(pt.x, pt.y))   // V11.26
            || !!(lastWaltz && !l3Busy && lastWaltz.near(x, y) && lastWaltz.hit(pt.x, pt.y))
            || !!(lens && !l3Busy && here(LV.lensOfDesire.room) && lens.canUse(x, y) && lens.photoAt(pt.x, pt.y) >= 0)
            || (LV && !metTom && !tomTalking && near(LV.tomJournal.x, LV.tomJournal.y, 58))
            || (!relationshipDone && here(relationshipChallenge.room) && near(relationshipChallenge.x, relationshipChallenge.y, 58))
            || (!puzzleSolved && here(princessQuestion.room) && near(princessQuestion.x, princessQuestion.y, 58))
            || (objectivesComplete() && !keyCollected && here(key.room) && near(key.x, key.y, 55))
            || !!(fun && fun.hover(pt.x, pt.y))
            || (ROOMS ? !!l3Target(pt, near) : near(boss.x, boss.y - 58, 66, 150));
    }
    function updateMapCursor() {
        const want = mode === 'map' && mapPointer && mapClickable(mapPointer) ? 'pointer' : '';
        if (ui.canvas.style.cursor !== want) ui.canvas.style.cursor = want;
        const chest = !!(patReward && patReward.phase === 'chest') ? 'pointer' : '';   // the chest after Patricia: click anywhere opens it
        if (ui.combatCanvas.style.cursor !== chest) ui.combatCanvas.style.cursor = chest;
    }
    ui.canvas.addEventListener('pointerdown', e => {
        if (mode !== 'map' || l3Busy)
            return;
        clickMapAt(canvasPointToWorld(e));
    });
    // Level 6: Enter / Space / E / a controller's A does the same as clicking whichever thing Olly is standing next to.
    if (L6) window.addEventListener('keydown', e => {
        if (stopped || e.repeat || e.ctrlKey || e.metaKey || e.altKey || mode !== 'map' || l3Busy || !mapIsClear()) return;
        if (!(e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e' || actionForKey(e.key) === 'jump')) return;
        const spots = [!puzzleSolved && here(princessQuestion.room) && [princessQuestion, 118], !relationshipDone && here(relationshipChallenge.room) && [relationshipChallenge, 118],
            !keyCollected && objectivesComplete() && here(key.room) && [key, 115], ...LV.rooms[currentRoom].doors.filter(d => d.kind === 'gate').map(d => [d, d.pad + 62])].filter(Boolean);
        const hit = spots.find(([o, r]) => Math.hypot(x - o.x, y - o.y) < r);
        if (hit) { e.preventDefault(); clickMapAt({ x: hit[0].x, y: hit[0].y }); }
    });
    function clickMapAt(pt) {
        // V10.34: this used to only check whether the CLICK landed near the icon's world
        // position - nothing checked where Olly himself actually was standing, so clicking
        // an icon from way across the map triggered it just fine.
        // V10.40: using the SAME radius for both was too strict - clicking the icon while
        // visibly standing right next to it (not on top of it) could still fail, since Olly's
        // own drawn position doesn't sit exactly on the icon's world x/y. The click still has
        // to land on the icon itself (unchanged radius, for click precision); Olly's own
        // standing distance gets extra slack on top of that.
        const STAND_PAD = 60;
        const near = (px, py, r, pad = STAND_PAD) => Math.hypot(pt.x - px, pt.y - py) < r && Math.hypot(x - px, y - py) < r + pad;
        if (bat && bat.canInspect(x, y) && bat.hit(pt.x, pt.y)) { bat.inspect(x, y); return; }   // V11.25: click the perched bat
        if (dagger && dagger.canInspect(x, y) && dagger.hit(pt.x, pt.y)) { if (dagger.inspect(x, y)) playMagicZap('charge', .7); return; }   // V11.26: click the dagger
        if (lastWaltz && lastWaltz.near(x, y) && lastWaltz.hit(pt.x, pt.y)) { openLastWaltz(); return; }
        if (lens && here(LV.lensOfDesire.room) && lens.photoAt(pt.x, pt.y) >= 0 && useLens(lens.photoAt(pt.x, pt.y))) return;
        const enemyHit = enemies.find(z => !z.dead && here(z.room) && near(z.x, z.y - (z.hitUp || 0), z.hitR || 70, z.reach));
        if (enemyHit) {
            openInteractionEncounter(enemyHit.type === 'shambler' ? 'zombieGoth' : enemyHit.type === 'devilsfingers' ? 'devilsFingers' : enemyHit.type === 'firegoth' ? 'fireGoth' : enemyHit.type === 'icegoth' ? 'iceGoth' : enemyHit.type === 'fireice' ? 'fireIceGoth' : enemyHit.type === 'russianbot' ? 'russianBotGoth' : enemyHit.type === 'phonezombie' ? 'phoneZombieGoth' : enemyHit.type === 'soulzombie' ? 'soulZombie' : 'chainGoth', enemyHit);
            return;
        }
        if (LV && !metTom && !tomTalking && near(LV.tomJournal.x, LV.tomJournal.y, 58)) { openInteractionEncounter('tomJournal'); return; }   // V9.94
        if (!relationshipDone && here(relationshipChallenge.room) && near(relationshipChallenge.x, relationshipChallenge.y, 58)) {
            openInteractionEncounter('relationshipChallenge');
            return;
        }
        if (!puzzleSolved && here(princessQuestion.room) && near(princessQuestion.x, princessQuestion.y, 58)) {
            openInteractionEncounter('princessQuestion');
            return;
        }
        if (objectivesComplete() && !keyCollected && here(key.room) && near(key.x, key.y, 55)) {
            keyCollected = true;
            if (!LV) preloadGateCutscene();   // V9.80: buffer the gate video now so the cute-bat loader doesn't show when the gate opens
            playSfx('pickup');   // assets/audio/sfx/pickup.mp3
            inventory.key = 1;
            refreshInventoryUI();
            if (!L3 && !L4 && !L5 && !L6) discover('item:pendant');   // V10.65: Tom's Journal - Items & Equipment
            if (LV) ui.dialogue.textContent = LV.dialogue.keyPickup.replace('{inv}', actionHint('inventory'));
            else ui.dialogue.textContent = '🔑 A little brass key drops onto the cobblestones. Finally, a sensible piece of game design. Take it to the gate: open your backpack (' + actionHint('inventory') + '), select the key and press USE.';
            stats();
            return;
        }
        // Gate is click-to-interact only. Walking nearby never changes mode.
        // The clickable target is the lock icon itself.
        // V10.42: the gate is a solid barrier, so Olly can never actually walk up flush
        // against its icon the way he can with a journal or key lying in the open - the
        // collision boundary stops him a bit further back than that. Give it extra standing
        // allowance on top of the usual pad so "standing in front of the gate" reliably counts.
        if (fun && fun.click(pt.x, pt.y)) return;
        if (ROOMS) { const tg = l3Target(pt, near); if (tg) l3Activate(tg); return; }   // V11.40: doors and the star (the gate)
        if (near(boss.x, boss.y - 58, 66, STAND_PAD + 90)) {
            if (!keyCollected) {
                openInteractionEncounter('lockedGate');
                return;
            }
            if (!gateOpened) {
                if (LV) ui.dialogue.textContent = LV.dialogue.gateLocked.replace('{inv}', actionHint('inventory'));
                else ui.dialogue.textContent = '🔒 The gate is locked. Open your backpack (' + actionHint('inventory') + '), select the key and press USE while standing in front of it.';
                return;
            }
        }
    }

    // =====================================================================================================
    // V11.40: ROOMS (Level 3, The Lost Souls Club, and Level 5, the content house). The room parts run when ROOMS is true, Level 3's own things when L3 is true.
    // A room = its own picture + walk grid + door list (all in level3-config.js). Olly's health, backpack, journal, defeated
    // goths and every "done" flag live in the same variables as every other level, so changing room can never reset them.
    // =====================================================================================================
    let mapZoomNow = 1, viewBottom = 0;                   // the camera's zoom and the bottom of the screen in map pixels, for the exit arrows
    let l3Busy = false;                                   // a conversation is on screen: map clicks are paused
    const CAULDRON_SPOT = { x: 1180, y: 720 };           // V11.98: where Arabella's cauldron stands in the Ritual Chamber (world px, on the walkable floor, outside the star)
    let vaultState = { visited: false, done: false };     // the optional Lost Souls Vault (saved): visited, done, clues{}, unlocked, talked, solved{}, released
    // V11.75: THE VAULT. js/engine/vault.js draws and decides; this `host` is everything it needs from the level.
    const vault = createVault({
        cfg: LV,
        host: {
            vs: () => vaultState,
            save: () => saveGame(true),
            say: t => { ui.dialogue.textContent = t; },
            sfx: n => playSfx(n),
            discover: k => discover(k),
            setBusy: b => { l3Busy = b; if (b) held.up = held.down = held.left = held.right = false; },
            talk: (lines, done, o = {}) => {   // the same Stardew-style box as Tom's introduction; the soul in the cage has her own picture
                const was = l3Busy; l3Busy = true;
                holdJournalNotes(true);   // V11.84: Tom's bubble first; any journal note waits until he is dismissed (this was missing for the vault clues, so both popped up at once)
                playTomTalk({ lines, doneLabel: o.doneLabel,
                    portraits: { Tom: 'assets/characters/tom/tom-front.webp', Olly: 'assets/characters/olly-portrait.webp', Soul: 'assets/level3/soul-portrait.webp' },
                    onDone: () => { l3Busy = was; done?.(); holdJournalNotes(false, 500); } });
            },
            goPrison: () => { l3Busy = false; changeRoom('prison', 'fromVault'); },   // V11.85: the Soul Room is a walkable room; the vault door fades into it
            zombieDead: () => enemies.some(e => e.type === 'soulzombie' && e.dead),
            giveTurner: () => { inventory.soulTurner = 1; refreshInventoryUI(); playSfx('pickup'); }
        }
    });
    // V11.61: THE DJ BOOTH. djState is what gets saved: which playlist was picked and whether the boss gate has locked the choice in.
    let djState = { pick: null, locked: false };
    setLevelMapMusic(LV ? LV.number : 1);   // 23 Dec: this level's own map music if one is listed in audio.js, otherwise the normal map songs
    setClubAlias(L3);   // the club's map music follows the DJ's pick (and every other level goes back to the normal map songs)
    function djPlaylist() { return DJ_PLAYLISTS.find(p => p.id === djState.pick) || null; }
    function applyDjMusic() { const p = djPlaylist(); setClubPlaylist(p ? p.file : '', p ? DJ_PLAYLISTS.indexOf(p) : 0); }
    let djClosedAt = 0, djIconImg = null;
    const dj = L3 ? createDjBooth({
        getPick: () => djState.pick,
        isLocked: () => djState.locked,
        onPick: (p, same) => { if (!same) { djState.pick = p.id; applyDjMusic(); saveGame(true); } },
        onClose: () => { l3Busy = false; djClosedAt = performance.now(); }
    }) : null;
    function djNear() { return L3 && currentRoom === DJ_BOOTH.room && Math.hypot(x - DJ_BOOTH.x, y - DJ_BOOTH.y) < DJ_BOOTH.reach; }
    function openDjBooth() {
        if (!dj || mode !== 'map' || l3Busy || dj.isOpen() || !djNear()) return;
        held.up = held.down = held.left = held.right = false;
        if (djState.locked) { l3Busy = true; playSfx('click'); dj.open(); return; }   // set locked in: the DJ just refuses
        openInteractionEncounter('djBooth');   // the usual "You've encountered..." card; its NEXT button opens the pop-up (see confirmEncounter)
    }
    function djStartTalking() { l3Busy = true; dj.open(); }
    // Keyboard / controller: Enter, Space, or whatever "jump / interact" is bound to (the controller's A sends that key) when Olly stands at the booth.
    if (L3) window.addEventListener('keydown', e => {
        if (stopped) return;   // 22 Dec: a torn-down Level 3 must not answer key presses
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || performance.now() - djClosedAt < 350) return;
        if (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e' || actionForKey(e.key) === 'jump') { if (djNear() && mode === 'map' && !l3Busy) { e.preventDefault(); openDjBooth(); } }
    });
    // THE FADING GUEST LIST (Level 3 curiosity, Main Club). Inspecting it fills the screen and fades one list into another; seeing it
    // saves 'curio:guestList', which unlocks Tom's journal entry. The picture and timing live in js/engine/guest-list.js.
    const GL_KEY = 'curio:guestList';
    let glClosedAt = 0, glNewlySeen = false;
    const guestList = L3 ? createGuestList({
        ...GUEST_LIST_SPOT,
        onOpen: () => { l3Busy = true; held.up = held.down = held.left = held.right = false; playSfx('click'); },
        onClose: () => {
            l3Busy = false; glClosedAt = performance.now();
            if (glNewlySeen) {   // the "special discovery" card waits until the list is put down, so it never sits on top of the page
                glNewlySeen = false;
                playSfx('pickup');
                showSpecialDiscovery({ kicker: 'CURIOSITY FOUND · LEVEL 3', name: 'THE FADING GUEST LIST', line: metTom ? "Added to Tom's Journal." : 'If only you had somewhere to write this down, a notebook could come in handy.' });
            }
            holdJournalNotes(false, 1800);
        },
        onMuffle: on => muffleMusic(on),
        onDiscover: () => {
            if (journalSeen[GL_KEY]) return;
            holdJournalNotes(true);   // the note waits until the list is put down and the "curiosity found" card has appeared
            discover(GL_KEY);
            glNewlySeen = true;
            saveGame(true);
        }
    }) : null;
    function guestListNear() { return !!guestList && currentRoom === GUEST_LIST_SPOT.room && guestList.canInspect(x, y); }
    function openGuestList() {
        if (!guestList || mode !== 'map' || l3Busy || guestList.isOpen() || !guestListNear()) return;
        guestList.open();
    }
    if (L3) window.addEventListener('keydown', e => {
        if (stopped) return;   // 22 Dec: a torn-down Level 3 must not answer key presses
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || performance.now() - glClosedAt < 500) return;
        if (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e' || actionForKey(e.key) === 'jump') { if (guestListNear() && mode === 'map' && !l3Busy) { e.preventDefault(); openGuestList(); } }
    });
    // THE LAST WALTZ (Level 4 curiosity, by the factory). Same pattern as the guest list: it fills the screen, and once seen it saves
    // 'curio:lastWaltz', which unlocks Tom's journal entry. The art, turning and timing live in js/engine/last-waltz.js.
    const LW_KEY = 'curio:lastWaltz';
    let lwClosedAt = 0, lwNewlySeen = false;
    const lastWaltz = L4 ? createLastWaltz({
        ...LV.lastWaltz,
        onOpen: () => { l3Busy = true; held.up = held.down = held.left = held.right = false; playSfx('click'); },
        onClose: () => {
            l3Busy = false; lwClosedAt = performance.now();
            if (lwNewlySeen) {
                lwNewlySeen = false;
                playSfx('pickup');
                showSpecialDiscovery({ kicker: 'CURIOSITY FOUND · LEVEL 4', name: 'THE LAST WALTZ', line: metTom ? "Added to Tom's Journal." : 'If only you had somewhere to write this down, a notebook could come in handy.' });
            }
            holdJournalNotes(false, 1800);
        },
        onHush: on => duckMusic(on),   // the map music goes silent for the waltz, then comes back
        onDiscover: () => {
            if (journalSeen[LW_KEY]) return;
            holdJournalNotes(true);
            discover(LW_KEY);
            lwNewlySeen = true;
            saveGame(true);
        }
    }) : null;
    function openLastWaltz() {
        if (!lastWaltz || mode !== 'map' || l3Busy || lastWaltz.isOpen() || !lastWaltz.near(x, y)) return false;
        lastWaltz.open(); return true;
    }
    if (L4) window.addEventListener('keydown', e => {
        if (stopped || e.repeat || e.ctrlKey || e.metaKey || e.altKey || performance.now() - lwClosedAt < 500) return;
        if ((e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e' || actionForKey(e.key) === 'jump') && openLastWaltz()) e.preventDefault();
    });
    // THE LENS OF DESIRE (Level 5 curiosity, Filming Room). The camera wakes by itself; picking up a photo develops both, then Olly and Tom talk.
    // Once they have finished it saves 'curio:lensOfDesire', which unlocks Tom's journal entry. The art, movement and timing live in js/engine/lens-of-desire.js.
    const LENS_KEY = 'curio:lensOfDesire';
    let lensClosedAt = 0, lensNewlySeen = false;
    // THE FUNHOUSE (Level 6 side quest). js/levels/funhouse.js runs the four rooms; this is everything it needs from the level.
    let funState = { peeked: false, got: [false, false, false, false], rune: false };   // saved
    const roomSizeAt = (R, py) => { const L = R.sizes; let i = 1; while (i < L.length - 1 && py > L[i][0]) i++; const [y0, s0] = L[i - 1], [y1, s1] = L[i]; return s0 + (s1 - s0) * Math.max(0, Math.min(1, (py - y0) / (y1 - y0))); };
    if (ROOMS && !gateLockSprite.getAttribute('src')) gateLockSprite.src = 'assets/encounters/level1/gate-lock.webp?v=12350';   // the lock on Level 3's Whipping Room, Level 5's lift and Level 6's cabinet (it only ever loaded in Level 1)
    const fun = L6 ? createFunhouse({
        get x() { return x; }, set x(v) { x = v; }, get y() { return y; }, set y(v) { y = v; },
        held, text: LV.funhouseText, state: () => funState, save: () => saveGame(true),
        get dir() { return walkDir; }, get walking() { return mode === 'map' && !!(held.up || held.down || held.left || held.right); },
        letGo: () => { held.up = held.down = held.left = held.right = false; },
        face: d => { mapDir = walkDir = d; if (d === 'left' || d === 'right') facingDir = d; },
        place: (px, py) => { x = px; y = py; tomX = px; tomY = py; },
        sizeAt: py => roomSizeAt(LV.rooms[currentRoom], py),
        drawOlly: (c, px, py, s, walking, d) => drawOlly(c, px, py, s, now / 1000, true, facingDir, walking, d, false),
        drawTom: (c, px, py, s) => { if (!tomSprite.complete || !tomSprite.naturalWidth) return; const hh = 31 * s / .8, w = hh * tomSprite.naturalWidth / tomSprite.naturalHeight; c.drawImage(tomSprite, px - w / 2, py - hh - Math.abs(Math.sin(now / 1000 * 6)) * 8, w, hh); }
    }) : null;
    if (L6) setTimeout(() => { if (!stopped) fun.warm(); }, 3000);
    let funShowEnd = null;   // the peek / slide picture is on screen
    function funhouseTakesOver(dt) {
        if (!mapIsClear() || document.querySelector('.gg-cheat.open')) return fun.inside();   // backpack, settings...: the rooms wait
        fun.tick(dt); return fun.update(dt);
    }
    function useFunhouseDoor(d) {   // true = dealt with here
        if (d.kind !== 'passage') return false;
        if (!fun.open(d)) return true;   // shut until its piece is found
        if (fun.useDoor(d)) return true;
        const watch = (kind, then) => { mode = 'relationship'; held.up = held.down = held.left = held.right = false; funShowEnd = fun.show(kind, () => { funShowEnd = null; if (stopped) return; mode = 'map'; then(); }); };
        if (d.id === 'funhouse' && !funState.peeked) {   // first time in: the dollhouse peek
            watch('peek', () => { funState.peeked = true; changeRoom(d.to, d.entry); }); return true;
        }
        if (d.id === 'slide') { watch('slide', () => { changeRoom(d.to, d.entry); if (!funState.rune) setTimeout(giveClownRune, 1100); }); return true; }
        return false;
    }
    function giveClownRune() {
        if (stopped || funState.rune || !funState.got.every(Boolean)) return;
        funState.rune = true; inventory.clownRune = 1;
        fun.reward(); refreshInventoryUI(); saveGame(true);
        playFunhouseSound('grab'); showSpecialDiscovery(LV.funhouseText.rune);
    }
    const lens = L5 ? createLensOfDesire({
        ...LV.lensOfDesire,
        talk: done => playTomTalk({ lines: LV.lensOfDesire.lines, portraits: { Tom: 'assets/characters/tom/tom-front.webp', Olly: 'assets/characters/olly-portrait.webp' }, onDone: done }),
        onOpen: () => { l3Busy = true; held.up = held.down = held.left = held.right = false; playSfx('click'); },
        onClose: () => {
            l3Busy = false; lensClosedAt = performance.now();
            if (lensNewlySeen) {
                lensNewlySeen = false;
                playSfx('pickup');
                showSpecialDiscovery({ kicker: 'CURIOSITY FOUND · LEVEL 5', name: 'THE LENS OF DESIRE', line: metTom ? "Added to Tom's Journal." : 'If only you had somewhere to write this down, a notebook could come in handy.' });
            }
            holdJournalNotes(false, 1800);
        },
        onMuffle: on => muffleMusic(on),
        onDiscover: () => {
            if (journalSeen[LENS_KEY]) return;
            holdJournalNotes(true);
            discover(LENS_KEY);
            lensNewlySeen = true;
            saveGame(true);
        }
    }) : null;
    function useLens(i) { return !!lens && mode === 'map' && !l3Busy && here(LV.lensOfDesire.room) && lens.use(i, x, y); }
    if (L5) window.addEventListener('keydown', e => {
        if (stopped || e.repeat || e.ctrlKey || e.metaKey || e.altKey || performance.now() - lensClosedAt < 500) return;
        if ((e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e' || actionForKey(e.key) === 'jump') && useLens(-1)) e.preventDefault();
    });
    // V11.75: Enter / Space / E / the interact button (a controller's A) also works on a clue or the vault door when Olly stands next to it.
    if (L3) window.addEventListener('keydown', e => {
        if (stopped) return;   // 22 Dec: a torn-down Level 3 must not answer key presses
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || mode !== 'map' || l3Busy) return;
        if (!(e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e' || actionForKey(e.key) === 'jump')) return;
        const t = l3Doors().find(d => (d.kind === 'clue' || d.kind === 'vaultSpot' || d.kind === 'cage' || d.kind === 'look' || d.kind === 'cauldron') && Math.hypot(x - d.x, y - d.y) < (d.pad || 120));
        if (t) { e.preventDefault(); l3Activate(t); }
    });
    let ritualT0 = null;                                  // when the star was lit (for the glow ramp); null = not lit this session
    let fadeEl = null;
    const roomImages = {};
    function roomImage(id) {
        const R = LV.rooms[id];
        if (R.img) return loadMapImage(R.img);            // loaded the first time a room is needed, then kept
        if (!roomImages[id]) {                            // no picture yet (the Vault): paint a plain dark stone floor
            const cv = document.createElement('canvas'); cv.width = WORLD_W; cv.height = LV.worldH;
            const g = cv.getContext('2d');
            const grad = g.createLinearGradient(0, 0, 0, cv.height); grad.addColorStop(0, '#1a0c1c'); grad.addColorStop(1, '#2e1630');
            g.fillStyle = grad; g.fillRect(0, 0, cv.width, cv.height);
            g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 2;
            for (let gx = 0; gx < cv.width; gx += 96) { g.beginPath(); g.moveTo(gx, 380); g.lineTo(gx - 60, cv.height); g.stroke(); }
            for (let gy = 380; gy < cv.height; gy += 70) { g.beginPath(); g.moveTo(0, gy); g.lineTo(cv.width, gy); g.stroke(); }
            g.fillStyle = 'rgba(240,200,225,.5)'; g.font = 'italic 28px Georgia'; g.textAlign = 'center';
            g.fillText('THE LOST SOULS VAULT  (placeholder room - art to come)', cv.width / 2, 250);
            const im = new Image(); im.ggReady = false; im.onload = () => { im.ggReady = true; }; im.src = cv.toDataURL();
            roomImages[id] = im;
        }
        return roomImages[id];
    }
    function ensureFade() {
        if (fadeEl) return fadeEl;
        const wrap = ui.canvas.parentElement;
        if (wrap && getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
        fadeEl = document.createElement('div');
        fadeEl.style.cssText = 'position:absolute;inset:0;background:#05020a;opacity:0;transition:opacity .32s ease;pointer-events:none;z-index:6;';
        (wrap || document.body).appendChild(fadeEl);
        return fadeEl;
    }
    // Put Olly's world into a room (no fade): swaps the picture and walk grid, and stands him at the named entrance if one is given.
    function applyRoom(id, entryKey) {
        const R = LV.rooms[id]; if (!R) return;
        currentRoom = id;
        WORLD_H = R.worldH || LV.worldH; ACTIVE_ROWS = WORLD_H / WALK_CELL;   // Level 6's fairground is taller than its rooms
        MAP_ZOOM = R.zoom || LV.mapZoom;
        fx.setMapVignette(R.vignette ?? LV.vignette ?? 1);
        OLLY_MAP_DRAW_SCALE = R.ollyScale || 1.0;   // V11.96: Olly (and Tom, who is sized from this) is drawn bigger in rooms with huge doors, so he is in proportion   // V11.85: each Level 3 room has its own camera zoom (Olly's sprite size never changes, only the zoom)
        mapBg = roomImage(id);
        ACTIVE_WALK = decodeWalkRle(R.walk, ACTIVE_ROWS);
        walkDebugCanvas = null;
        const e = entryKey && R.entries[entryKey];
        if (e) { x = e.x; y = e.y; }
        cameraX = x; cameraY = y - CAM_LEAD_Y;
        tomX = x; tomY = y;
        if (R.sizes) OLLY_MAP_DRAW_SCALE = roomSizeAt(R, y);
        if (fun) fun.enter(id);
        if (id === 'vault') { vaultState.visited = true; vaultSeen = true; }
        l3DoorArmed = false;   // re-arms once Olly steps clear of the doorway he arrived at
        setTimeout(() => { if (currentRoom === id) R.doors.forEach(d => d.to && roomImage(d.to)); }, 1500);   // quietly fetch the rooms next door (small files) so the next fade is instant
    }
    // Walk through a door: fade out, swap rooms, fade in. Nothing else is touched.
    function changeRoom(to, entryKey) {
        if (mode !== 'map' || l3Busy || !LV.rooms[to]) return;
        mode = 'transition';
        held.up = held.down = held.left = held.right = false;
        const fade = ensureFade();
        fade.style.opacity = '1';
        const img = roomImage(to);
        setTimeout(() => {
            const go = tries => {
                if (!img.ggReady && tries < 160) { setTimeout(() => go(tries + 1), 50); return; }
                applyRoom(to, entryKey);
                ui.dialogue.textContent = LV.rooms[to].name.toUpperCase() + '.';
                fade.style.opacity = '0';
                setTimeout(() => { if (mode === 'transition') { mode = 'map'; saveGame(true); } }, 340);
            };
            go(0);
        }, 340);
    }
    // 23 Dec (Scarlett): walking INTO a doorway takes you through it - no arrow to press. The trigger is "armed" only once Olly has stood clear of
    // every doorway, so arriving through a door (or coming back from a fight beside one) never bounces him straight back out.
    let l3DoorArmed = false, doorPush = 0;
    function l3WalkThroughDoors(dt) {
        if (!ROOMS || mode !== 'map' || l3Busy) return;
        if (!LV.rooms[currentRoom]) return;
        const hit = l3Doors().find(d => (d.kind === 'passage' || d.kind === 'vaultDoor' || d.kind === 'whipping') && (d.rect ? x > d.rect[0] && y > d.rect[1] && x < d.rect[2] && y < d.rect[3] : Math.hypot(x - d.x, y - d.y) < (d.r || 70)) && !(fun && !fun.open(d)));   // V11.96: the corridor's Vault and Whipping doors work by walking too (only passages did before), and the trigger is a little wider (55 -> 70)
        if (!hit) { l3DoorArmed = true; doorPush = 0; return; }
        // V12.34: standing in a doorway already (a save, or a fight beside one)? Walking on towards it for a moment goes through too, so a click is never needed.
        if (!l3DoorArmed && hit.kind === 'passage') { doorPush = held[exitDir(hit)] ? doorPush + dt : 0; if (doorPush > .3) l3DoorArmed = true; }
        if (!l3DoorArmed) return;
        doorPush = 0;
        l3DoorArmed = false;
        l3Activate(hit);
    }
    // What is under the click? (doors, the star = Level 3's gate, the vault spot)
    function l3Doors() {
        const R = LV.rooms[currentRoom];
        const list = R.doors.slice();
        if (!L3) return list;   // everything below is Level 3's own
        if (currentRoom === 'ritual') list.push({ id: 'star', kind: 'star', x: LV.star.cx, y: LV.star.cy, hint: 'The occult star' });   // V11.73: the gate icon, in the middle of the star on the floor (same job as Level 1's gate and Level 2's orb)
        if (currentRoom === DJ_BOOTH.room) list.push({ id: 'djBooth', kind: 'djBooth', x: DJ_BOOTH.x, y: DJ_BOOTH.y, hint: DJ_BOOTH.hint });
        if (currentRoom === GUEST_LIST_SPOT.room) list.push({ id: 'guestList', kind: 'guestList', x: GUEST_LIST_SPOT.x, y: GUEST_LIST_SPOT.y, hint: GUEST_LIST_SPOT.hint });
        // V12.34: once its code is in, the round door is a way through like any other: an arrow, and Olly walks into it
        if (currentRoom === 'vault' && vaultState.unlocked && enemies.some(e => e.type === 'soulzombie' && e.dead)) list.push({ id: 'toPrison', kind: 'passage', x: LV.vault.x, y: LV.vault.y, r: 40, to: 'prison', entry: 'fromVault' });
        else if (currentRoom === 'vault') list.push({ id: 'vaultSpot', kind: 'vaultSpot', x: LV.vault.x, y: LV.vault.y, hint: 'The vault door' });
        if (currentRoom === 'prison') {   // V11.85: the Soul Room: the four cage padlocks, then the things to look at
            list.push(...vault.cageDoors());
            (R.looks || []).forEach(l => list.push({ id: 'look:' + l.id, kind: 'look', x: l.x, y: l.y, look: l, hint: l.name }));
        }
        list.push(...vault.clueDoors(currentRoom));   // V11.75: the three vault clues, until each is collected
        // V11.98 (Scarlett 25 Dec): after Arabella falls, her cauldron stands in the Ritual Chamber and Olly walks up to it like any other map object (it no longer pops up by itself)
        if (currentRoom === 'ritual' && patriciaDefeated && !vaultState.cauldronDone) list.push({ id: 'cauldron', kind: 'cauldron', x: CAULDRON_SPOT.x, y: CAULDRON_SPOT.y, hint: 'The cauldron' });
        return list;
    }
    function l3Target(pt, near) {
        if (!ROOMS || mode !== 'map' || l3Busy) return null;
        for (const d of l3Doors()) {
            if (fun && !fun.open(d)) continue;   // a curtain that is still shut is not clickable
            const big = d.kind === 'star';
            if (near(d.x, d.y, big ? 80 : 62, big ? 170 : (d.pad || 110))) return d;
            // V11.79: a door with a key in its lock can be clicked on the key itself, as long as Olly is standing in front of that door
            const ks = d.keySprite;
            if (ks && Math.hypot(pt.x - ks.cx, pt.y - ks.cy) < 62 && Math.hypot(x - d.x, y - d.y) < 230) return d;
        }
        return null;
    }
    function l3Talk(lines, done) {
        l3Busy = true;
        holdJournalNotes(true);   // Tom speaks first; the journal note follows once he has finished
        playTomTalk({ lines, portrait: 'assets/characters/tom/tom-front.webp', onDone: () => { l3Busy = false; done?.(); holdJournalNotes(false, 500); } });
    }
    function l3Activate(d) {
        if (fun && useFunhouseDoor(d)) return;
        if (d.kind === 'vaultDoor' && !vaultSeen) { vaultSeen = true; vaultState.discovered = true; stats(); saveGame(true); }   // V11.96: the player has found the side quest (even if they walk away from the card): the pin may now drop
        if (d.kind === 'vaultDoor' && !vaultState.visited && LV.encounters?.vaultQuest) { openInteractionEncounter('vaultQuest', { to: d.to, entry: d.entry }); return; }   // V11.78: first time, the side-quest card (BEGIN QUEST / KEEP EXPLORING)
        if (d.id === 'toPrison') { playSfx('click'); vault.doorClick(); return; }
        if (d.kind === 'passage' || d.kind === 'vaultDoor') { playSfx('click'); changeRoom(d.to, d.entry); return; }
        if (d.kind === 'whipping') { playSfx('click'); l3Talk(LV.whippingTalk); return; }
        if (d.kind === 'star') { playSfx('click'); clickL3Gate(); return; }
        if (d.kind === 'gate' && L6) { playSfx('click'); clickL6Gate(); return; }
        if (d.kind === 'gate' && L5) {   // Level 5's lift, the same rules as every gate: no card = the still card, card in the bag = a reminder to use it
            playSfx('click');
            if (gateOpened) showBossIntro(); else if (!keyCollected) openInteractionEncounter('lockedGate'); else ui.dialogue.textContent = LV.dialogue.gateLocked.replace('{inv}', actionHint('inventory'));
            return;
        }
        if (d.kind === 'gate') { openInteractionEncounter('lockedGate'); return; }
        if (d.kind === 'djBooth') { openDjBooth(); return; }
        if (d.kind === 'guestList') { openGuestList(); return; }
        if (d.kind === 'vaultSpot') { playSfx('click'); vault.doorClick(); return; }
        if (d.kind === 'clue') { vault.collectClue(d.clue); return; }
        if (d.kind === 'cage') { playSfx('click'); vault.cageClick(d.cage); return; }   // V11.85: a padlock in the Soul Room
        if (d.kind === 'look') { playSfx('click'); l3Talk(d.look.tom); return; }
        if (d.kind === 'cauldron') { playSfx('click'); arabellaCauldron(); return; }   // V11.98: walk up, click (or Enter / E / A): the cauldron opens and gives its three rewards
    }
    // V11.73 (Scarlett's gate rules, same as Level 1 and 2): the gate icon sits in the middle of the occult star.
    //  - Clicking it without the pin in the backpack (tasks unfinished, OR finished but the pin not picked up yet): a still card, only KEEP EXPLORING.
    //  - With the pin in the backpack: clicking only reminds you to use it. The way through is backpack -> pin -> USE while standing by the star.
    // ---- Level 6: the giant cabinet in the back room ----
    // Same rules as every gate: no joystick = the still card. Joystick in the bag = a reminder to use it. USE in front of it = the scene below.
    let cabinetAt = -1e9;   // when the joystick went in (for the scene)
    function clickL6Gate() {
        if (gateOpened) { if (LV.boss) showBossIntro(); else ui.dialogue.textContent = LV.dialogue.gateOpened; return; }
        if (!keyCollected) { openInteractionEncounter('lockedGate'); return; }
        ui.dialogue.textContent = LV.dialogue.gateLocked.replace('{inv}', actionHint('inventory'));
    }
    // USE on the joystick: it hops out of the bag into the hole, the lights race round and the screen comes on.
    // STAND-IN until there is a cutscene. When Level 6 has a boss (LV.boss) her card opens straight after it; until then Olly is simply back in the room.
    function playL6GateScene() {
        if (mode !== 'map' || !keyCollected || gateOpened) return;
        mode = 'cutscene2'; held.up = held.down = held.left = held.right = false;
        gateOpened = true; inventory.key = 0; refreshInventoryUI();
        cabinetAt = now;
        const at = (ms, f) => setTimeout(() => { if (!stopped) f(); }, ms);
        playFunhouseSound('hop'); at(700, () => { playFunhouseSound('clunk', 1.4); kickShake(4, 200); }); at(1500, () => playSfx('quiz-win', 1.1));
        at(3600, () => { mode = 'map'; ui.dialogue.textContent = LV.dialogue.gateOpened; stats(); saveGame(true); if (LV.boss) showBossIntro(); });
    }
    const cabinetOver = () => now - cabinetAt < 700 || y + 27 < 562;   // drawn over Olly while the joystick is in the air, or when he stands beside the cabinet; otherwise he is in front of it
    function drawCabinet(t) {   // the joystick in its hole and the lit screen, over Scarlett's picture
        if (!gateOpened) return;
        const s = (now - cabinetAt) / 1000, im = loadMapImage(LV.keyItem.img), P = LV.socket, k = Math.min(1, s / .7), on = Math.max(0, Math.min(1, (s - 1.4) / .5)), c = ctx;
        if (on > 0) {
            const flick = s < 2.6 ? .55 + .45 * Math.abs(Math.sin(s * 31)) : 1;
            c.save(); c.beginPath(); LV.screen.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](px, py)); c.closePath(); c.clip(); c.globalAlpha = on * flick;
            const g = c.createRadialGradient(768, 256, 10, 768, 256, 130); g.addColorStop(0, '#ff7ad2'); g.addColorStop(.45, '#a02ad8'); g.addColorStop(1, '#35106e'); c.fillStyle = g; c.fillRect(660, 180, 220, 150);
            for (let i = 0; i < 26; i++) { const a = i * 2.4, r = ((t * 34 + i * 23) % 130); c.fillStyle = `rgba(255,240,255,${Math.min(1, r / 60)})`; const q = 1 + r / 45; c.fillRect(768 + Math.cos(a) * r, 256 + Math.sin(a) * r * .7, q, q); }   // stars flying out of the middle
            c.fillStyle = 'rgba(20,0,40,.22)'; for (let yy = 184 + (t * 12) % 6; yy < 330; yy += 6) c.fillRect(660, yy, 220, 2);
            c.restore();
            c.save(); c.globalCompositeOperation = 'lighter'; const glow = c.createRadialGradient(768, 300, 40, 768, 300, 420); glow.addColorStop(0, `rgba(255,90,210,${.24 * on * flick})`); glow.addColorStop(1, 'rgba(255,90,210,0)'); c.fillStyle = glow; c.fillRect(340, 0, 860, 720);
            [705, 747, 791, 836, 880, 925, 966].forEach((ax, i) => { const b = Math.max(0, Math.sin(t * 9 - i * .9)); const lx = ax * 1536 / 1672, ly = (i === 3 ? 161 : 171 - 9 * (1 - Math.abs(i - 3) / 3)) * 1536 / 1672, l = c.createRadialGradient(lx, ly, 0, lx, ly, 26); l.addColorStop(0, `rgba(255,220,120,${.8 * b * on})`); l.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = l; c.fillRect(lx - 26, ly - 26, 52, 52); });
            c.restore();
        }
        if (!im.ggReady) return;
        const w = P.width, hh = w * im.naturalHeight / im.naturalWidth, e = k * k * (3 - 2 * k), jx = x + (P.x - x) * e, jy = (y - 60) + (P.y + 14 - (y - 60)) * e - Math.sin(k * Math.PI) * 70;
        c.save(); c.translate(jx, jy); if (k >= 1) { c.beginPath(); c.rect(-60, -200, 120, 212); c.clip(); } else c.rotate((1 - k) * 5); c.drawImage(im, -w / 2, -hh, w, hh); c.restore();
    }
    // the parts of a room's picture that stand nearer than Olly, drawn again over him (LEVEL6 rooms: `covers`)
    function drawRoomCovers(R) {
        if (!R?.covers || !mapBg?.ggReady) return;
        const S = 1536 / mapBg.naturalWidth, feet = (y + 27) / S, k = 141 * OLLY_MAP_DRAW_SCALE / S, ox = x / S;
        for (const [base, ...p] of R.covers) {
            if (feet >= base) continue;
            let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
            if (x1 < ox - k || x0 > ox + k || y0 > feet + 20 || y1 < feet - k * 1.2) continue;   // nowhere near him
            ctx.save(); ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](p[i] * S, p[i + 1] * S); ctx.closePath(); ctx.clip();
            ctx.drawImage(mapBg, x0, y0, x1 - x0, y1 - y0, x0 * S, y0 * S, (x1 - x0) * S, (y1 - y0) * S); ctx.restore();
        }
    }
    function clickL3Gate() {
        if (mode !== 'map' || l3Busy) return;
        if (gateOpened) { showBossIntro(); return; }   // the cutscene already happened (e.g. came back from SAVE AND QUIT)
        if (!keyCollected) { if (l3TasksDone() && !vaultSeen) { ui.dialogue.textContent = LV.dialogue.pinWaiting; } openInteractionEncounter('lockedGate'); return; }
        ui.dialogue.textContent = LV.dialogue.gateLocked.replace('{inv}', actionHint('inventory'));
    }
    // USE on the pin, standing by the star: Olly pricks his finger, the floor opens, he falls into the dungeon, Arabella's intro, then her encounter card (I'M READY / SAVE AND QUIT).
    // PLACEHOLDER cutscene: black screen + text beats, until the real animation and Arabella's intro exist.
    function playL3GateCutscene() {
        if (mode !== 'map' || !keyCollected || gateOpened) return;
        mode = 'cutscene2';
        gateOpened = true;
        preloadArabella();                 // V11.84: her sheets (about 17 MB) start downloading now, under the cutscene, not before
        preloadCutscene(LV.gateCutsceneVideo); preloadCutscene(LV.boss?.entranceVideo);   // 24 Dec: the fall clip and her entrance clip
        inventory.key = 0;                 // the pin is used up (it stays "collected" so a reload does not drop a second one)
        refreshInventoryUI();
        djState.locked = true;             // the DJ's set is locked in once Olly goes through
        ritualT0 = performance.now();      // the star blazes
        playSfx('quiz-win', 1.2);
        const overlay = document.createElement('div');
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#000;opacity:0;transition:opacity 1.6s;display:flex;align-items:center;justify-content:center;padding:8vw;text-align:center;color:#f5dce7;font:italic 26px Georgia,serif;cursor:pointer;';
        document.body.appendChild(overlay);
        const beats = LV.gateCutsceneBeats;
        let i = 0, timer = null, done = false;
        const finish = () => {
            if (done) return; done = true; clearTimeout(timer); overlay.remove();
            mode = 'map';
            ui.dialogue.textContent = LV.dialogue.gateOpened;
            stats(); saveGame(true);
            showBossIntro();
        };
        const next = () => { if (i >= beats.length) { finish(); return; } overlay.textContent = beats[i++]; timer = setTimeout(next, 3200); };
        // 24 Dec (Scarlett): the entrance starts directly after the fall, so both clips play back to back, then her encounter card (I'M READY starts the 3-2-1). Each clip has its own SKIP.
        const clips = [LV.gateCutsceneVideo, LV.boss?.entranceVideo].filter(Boolean);
        const playClips = n => { if (n >= clips.length) finish(); else playTakenCutscene(() => playClips(n + 1), [clips[n]]); };
        if (!clips.length) overlay.addEventListener('click', () => next());   // text beats only: click to skip ahead
        setTimeout(() => { overlay.style.opacity = '1'; setTimeout(() => { if (clips.length) playClips(0); else next(); }, 1700); }, 2200);   // let the star blaze, fade to black, then the fall clip (24 Dec; the old text beats if there is no clip)
    }
    // ---- Level 4 ----
    const boatIcon = new Image(); if (L4) { boatIcon.src = LV.gateIcon; LV.enemies().forEach(e => { new Image().src = e.arena; }); }
    // a soft drifting mist where the bright picture meets the corrupted one (drawn over the pictures, which are untouched)
    function drawL4Seam(t) {
        const X = LV.seamX, band = ctx.createLinearGradient(X - 130, 0, X + 130, 0);
        band.addColorStop(0, 'rgba(200,150,205,0)'); band.addColorStop(.42, 'rgba(200,150,205,.8)'); band.addColorStop(.58, 'rgba(200,150,205,.8)'); band.addColorStop(1, 'rgba(200,150,205,0)');
        ctx.fillStyle = band; ctx.fillRect(X - 130, 0, 260, WORLD_H);
        for (let i = 0; i < 9; i++) softGlow(X + Math.sin(t * .28 + i * 2.1) * 50, 40 + i * 118 + Math.sin(t * .35 + i) * 16, 120 + (i % 3) * 18, '214,170,218', .4);
    }
    // USE on the syrup, on the dock (Level 5: the key card, at the lift): the cutscene (a still with a line of text until the clip exists), then the boss's card.
    function playL4GateCutscene() {
        if (mode !== 'map' || !keyCollected || gateOpened) return;
        mode = 'cutscene2';
        gateOpened = true;
        inventory.key = 0;   // used up (it stays "collected", so a reload does not drop a second one)
        refreshInventoryUI();
        const finish = () => { mode = 'map'; ui.dialogue.textContent = LV.dialogue.gateOpened; stats(); saveGame(true); showBossIntro(); };
        if (LV.gateCutsceneVideo) { playTakenCutscene(finish, [LV.gateCutsceneVideo]); return; }
        const overlay = document.createElement('div');
        overlay.id = 'level4-gate-cutscene-overlay';
        overlay.style.cssText = `position:fixed;inset:0;z-index:10000;background:#000 url("${LV.gateCutsceneStill}") center/contain no-repeat;opacity:0;transition:opacity 1s;`;
        const line = document.createElement('div');
        line.style.cssText = 'position:absolute;left:0;right:0;bottom:12vh;text-align:center;color:#f5dce7;font:italic 26px Georgia,serif;text-shadow:0 2px 8px #000,0 0 18px #000;';
        const skip = document.createElement('button');
        skip.type = 'button'; skip.textContent = 'SKIP ▸'; skip.className = 'l4-skip';   // ("skip" in the name lets the controller's Start button press it)
        skip.style.cssText = 'position:absolute;right:22px;bottom:22px;padding:8px 16px;border:1px solid rgba(255,255,255,.35);border-radius:10px;background:rgba(0,0,0,.55);color:#fff;font:700 13px Georgia,serif;cursor:pointer;';
        overlay.append(line, skip); document.body.appendChild(overlay);
        requestAnimationFrame(() => { overlay.style.opacity = '1'; });
        let i = 0, timer = null, done = false;
        const end = () => { if (done) return; done = true; clearTimeout(timer); overlay.remove(); finish(); };
        const next = () => { if (i >= LV.gateCutsceneBeats.length) { end(); return; } line.textContent = LV.gateCutsceneBeats[i++]; timer = setTimeout(next, 3200); };
        skip.addEventListener('click', end);
        next();
    }
    function startKisses() {
        mode = 'relationship';
        kisses.run(r => {
            mode = 'map';
            if (r.passed) { relationshipDone = true; stats(); const c = LV.relationshipCompleted; showCompletionScreen(c.image, '100 Kisses complete', c.title, c.copy, 'KEEP EXPLORING'); }
            else if (r.finished) { const f = LV.relationshipFailed; showCompletionScreen(f.image, '100 Kisses failed', f.title, f.copy, 'TRY AGAIN', 'fp-retry'); }
            else { ui.dialogue.textContent = LV.dialogue.kissesLeft; stats(); }
        });
    }
    function startPerfectPhoto() {   // same steps as 100 Kisses
        mode = 'relationship';
        perfectPhoto.run(r => {
            mode = 'map';
            if (r.passed) { relationshipDone = true; stats(); saveGame(true); const c = LV.relationshipCompleted; showCompletionScreen(c.image, 'The Perfect Photo complete', c.title, c.copy, 'KEEP EXPLORING'); }
            else if (r.finished) { const f = LV.relationshipFailed; showCompletionScreen(f.image, 'The Perfect Photo failed', f.title, f.copy, 'TRY AGAIN', 'fp-retry'); }
            else { ui.dialogue.textContent = LV.dialogue.photoLeft; stats(); }
        });
    }
    function startBurrito() {
        mode = 'relationship';
        burrito.runBurrito(r => {
            mode = 'map';
            if (r.passed) {
                relationshipDone = true; stats();
                const c = LV.relationshipCompleted;
                showCompletionScreen(c.imageL3 || c.image, 'Princess Burrito complete', c.title, c.copy, 'KEEP EXPLORING', null, c.image);   // V11.84: Scarlett's own Level 3 'challenge complete' picture is used the moment its file exists, else the standard one
            } else if (r.finished) {
                const f = LV.relationshipFailed;
                showCompletionScreen(f.image, 'Princess Burrito failed', f.title, f.copy.replace('{score}', r.score).replace('{total}', r.total).replace('{need}', r.need ?? LV.burritoPass), 'TRY AGAIN', 'fp-retry');
            } else { ui.dialogue.textContent = 'You leave the burritos to their fate. For now.'; stats(); }
        }, { pass: LV.burritoPass });
    }
    // PLACEHOLDER until the Satanist Goth's own fight exists: opening the gate just ends here.
    function startSatanistStandIn() {
        djState.locked = true;
        bossIntroPending = false;
        ui.bossIntro.classList.add('hidden');
        showCompletionScreen(LV.complete.image, 'The Satanist Goth', 'THE SATANIST GOTH IS STILL GETTING READY', LV.complete.sub, 'BACK TO THE CHAMBER');
    }
    // ---- drawing (all by code, over Scarlett's pictures, so the pictures never need to change) ----
    function softGlow(px, py, r, rgb, a) {
        const g = ctx.createRadialGradient(px, py, 2, px, py, r);
        g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g; ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
    function ritualGlowK(t) {
        if (!gateOpened) return 0;
        const ramp = ritualT0 == null ? 1 : Math.min(1, (performance.now() - ritualT0) / 2400);
        return ramp * (0.86 + 0.14 * Math.sin(t * 2.3));
    }
    const clubDecor = L3 ? createClubDecor() : null;
    const propImgs = {};
    function drawProps() {   // V11.86: pixel-art set dressing (js/levels/level3-config.js L3_PROPS); a missing picture is skipped
        (L3_PROPS[currentRoom] || []).forEach(p => {
            let im = propImgs[p.img]; if (!im) { im = propImgs[p.img] = new Image(); im.src = L3_PROP_DIR + p.img + '.png'; }
            if (!(im.complete && im.naturalWidth)) return;
            const w = p.h * im.naturalWidth / im.naturalHeight;
            ctx.drawImage(im, p.x - w / 2, p.y - p.h, w, p.h);
        });
    }
    function drawRoomDressing(t) {
        drawProps();
        if (currentRoom === 'prison') vault.drawPrisonSouls(ctx);   // V11.85: the souls in the cages, over the empty-cage room, until they are freed
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (currentRoom === 'club') {
            [[58, 345], [186, 322], [312, 292]].forEach(([px, py], i) => softGlow(px, py, 96, '176,84,255', .15 + .09 * Math.sin(t * 1.7 + i * 1.9)));   // the trapped souls breathe
            softGlow(668, 214, 130, '196,96,255', .13 + .06 * Math.sin(t * 3.1));                                                                         // the ghostly DJ shimmers
        }
        if (currentRoom === 'ritual') {
            const k = ritualGlowK(t);
            if (k > 0) {
                const S = LV.star;
                ctx.save();
                ctx.translate(S.cx, S.cy); ctx.scale(1, S.circle.ry / S.circle.rx);
                const g = ctx.createRadialGradient(0, 0, 10, 0, 0, S.circle.rx);
                g.addColorStop(0, `rgba(255,60,60,${.55 * k})`); g.addColorStop(.7, `rgba(255,24,50,${.24 * k})`); g.addColorStop(1, 'rgba(255,0,0,0)');
                ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, S.circle.rx, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
                ctx.lineJoin = 'round'; ctx.lineCap = 'round';
                const order = [0, 3, 1, 4, 2, 0];
                const trace = () => { ctx.beginPath(); order.forEach((i, n) => { const p = S.pts[i]; n ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); };
                ctx.strokeStyle = `rgba(255,50,60,${.5 * k})`; ctx.lineWidth = 16; ctx.shadowColor = '#ff2030'; ctx.shadowBlur = 36 * k; trace(); ctx.stroke();
                ctx.strokeStyle = `rgba(255,190,170,${.95 * k})`; ctx.lineWidth = 4; ctx.shadowBlur = 14 * k; trace(); ctx.stroke();
                ctx.save(); ctx.translate(S.cx, S.cy - 6); ctx.scale(1, S.circle.ry / S.circle.rx);
                ctx.strokeStyle = `rgba(255,110,100,${.8 * k})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, S.circle.rx, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
            }
        }
        ctx.restore();
    }
    const l3KeyImgs = {};
    const bookIcon = new Image(); if (L3) bookIcon.src = L3_PROP_DIR + 'spellbook.png';   // V11.86
    const vaultIcon = new Image(); if (L3) vaultIcon.src = 'assets/items/vault-door-icon.webp?v=12350';   // V11.86: the Soul Vault door icon
    function drawL3Markers(t) {
        const K = roomIconK();
        l3Doors().forEach(d => {
            if (d.kind === 'passage') { if (d.arrow !== false && !(fun && !fun.open(d))) drawExitArrow(ctx, d, t, 1 / mapZoomNow, viewBottom); return; }   // V12.34 (Scarlett, 2 Jan): the same arrow on every way through
            if (d.kind === 'vaultDoor' && vaultState.visited) drawExitArrow(ctx, { ...d, x: d.x - 30, y: d.y + 10 }, t, 1 / mapZoomNow, viewBottom);   // once the player has found the Vault its door is a normal way through; before that only the key in the lock hints at it
            if (d.kind === 'vaultSpot' && enemies.some(e => e.type === 'soulzombie' && !e.dead)) return;   // the Zombie Goth is standing in front of it
            if (K === 1 || d.keySprite || d.kind === 'gate') { drawL3Marker(d, t); return; }
            ctx.save(); ctx.translate(d.x, d.y); ctx.scale(K, K); ctx.translate(-d.x, -d.y); drawL3Marker(d, t); ctx.restore();
        });
    }
    function drawL3Marker(d, t) {
            const bob = Math.sin(t * 4.8) * 4.5;
            if (d.kind === 'clue') {   // V11.75: a small object on the floor with a gold glint; INSPECT shows once Olly is close
                if (!l3Busy) drawCuriosityGlow(ctx, d.x, d.y, 26, t, Math.hypot(x - d.x, y - d.y));
                vault.drawClue(ctx, d, t);
                if (!l3Busy && Math.hypot(x - d.x, y - d.y) < 150 && mouseOver(d.x, d.y, 48)) drawInspectPill(ctx, d.x, d.y - (d.clue.h || 34) / 2 - 14);
                return;
            }
            if (d.kind === 'cauldron') {   // V11.98: her cauldron (Scarlett's prop picture) with a purple glow like the other things you can inspect; INSPECT shows on hover once Olly is close
                let im = propImgs.cauldron; if (!im) { im = propImgs.cauldron = new Image(); im.src = L3_PROP_DIR + 'cauldron.png'; }
                if (!l3Busy) drawCuriosityGlow(ctx, d.x, d.y - 50, 46, t, Math.hypot(x - d.x, y - d.y));
                if (im.complete && im.naturalWidth) { const h = 130, w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, d.x - w / 2, d.y + 18 - h, w, h); }
                if (!l3Busy && Math.hypot(x - d.x, y - d.y) < 170 && mouseOver(d.x, d.y - 50, 60)) drawInspectPill(ctx, d.x, d.y - 150);
                return;
            }
            if (d.kind === 'cage') { vault.drawCage(ctx, d, t, drawOrbPulse); return; }   // V11.85: the padlock icons in the Soul Room
            if (d.kind === 'look') {   // V11.85: something to look at: a soft purple glow like the other curiosities, INSPECT only on hover
                if (!l3Busy) drawCuriosityGlow(ctx, d.x, d.y, 38, t, Math.hypot(x - d.x, y - d.y));
                if (!l3Busy && Math.hypot(x - d.x, y - d.y) < 150 && mouseOver(d.x, d.y, 48)) drawInspectPill(ctx, d.x, d.y - 30);
                return;
            }
            if (d.kind === 'djBooth') {
                // the DJ's map icon: Scarlett's jukebox (DJ_ICON in level3-djbooth-config.js), standing still on the floor with a soft purple glow
                if (!djIconImg) { djIconImg = new Image(); djIconImg.src = DJ_ICON; }
                if (!l3Busy) drawCuriosityGlow(ctx, d.x, d.y, 52, t, Math.hypot(x - d.x, y - d.y));
                if (djIconImg.complete && djIconImg.naturalWidth) {
                    const ih = DJ_ICON_H, iw = ih * djIconImg.naturalWidth / djIconImg.naturalHeight;
                    ctx.save();
                    ctx.drawImage(djIconImg, d.x - iw / 2, d.y - ih / 2, iw, ih); ctx.restore();
                }
                if (djNear() && !l3Busy && mouseOver(d.x, d.y, DJ_ICON_H * .6)) drawInspectPill(ctx, d.x, d.y - DJ_ICON_H / 2 - 16);   // only on hover (V11.78); no name label under it any more
                return;
            }
            if (d.kind === 'guestList') {
                guestList.setDiscovered(!!journalSeen[GL_KEY]);
                if (!journalSeen[GL_KEY] && !l3Busy) drawCuriosityGlow(ctx, d.x, d.y, 28, t, Math.hypot(x - d.x, y - d.y));   // glows until it has been read
                guestList.draw(ctx, guestListNear() && !l3Busy, guestListNear() && !l3Busy && mouseOver(d.x, d.y, 60));   // INSPECT only on hover; no name label ("A guest list") any more
                return;
            }
            if (d.keySprite) {   // V11.79: the key sticking out of the lock (whip key / birdcage key): purple glow + hum like other curiosities, a gold twinkle now and then, INSPECT only on hover
                const ks = d.keySprite;
                let im = l3KeyImgs[ks.img]; if (!im) { im = l3KeyImgs[ks.img] = new Image(); im.src = ks.img; }
                if (!l3Busy) drawCuriosityGlow(ctx, ks.cx, ks.cy, 46, t, Math.hypot(x - d.x, y - d.y));
                if (im.complete && im.naturalWidth) ctx.drawImage(im, ks.x, ks.y, ks.w, ks.h);
                if (!l3Busy && Math.hypot(x - d.x, y - d.y) < 230 && mouseOver(ks.cx, ks.cy, 62)) drawInspectPill(ctx, ks.cx, ks.y - 12);
                return;
            }
            if (d.kind === 'whipping' || d.kind === 'gate') {
                if (gateOpened && L6) return;   // the machine is on: no lock
                if (gateLockSprite.complete && gateLockSprite.naturalWidth) {
                    ctx.save(); ctx.translate(d.x, d.y - bob); ctx.shadowColor = 'rgba(255,146,195,.55)'; ctx.shadowBlur = 14;
                    const gs = 60 / Math.max(gateLockSprite.naturalWidth, gateLockSprite.naturalHeight);
                    ctx.drawImage(gateLockSprite, -gateLockSprite.naturalWidth * gs / 2, -gateLockSprite.naturalHeight * gs / 2, gateLockSprite.naturalWidth * gs, gateLockSprite.naturalHeight * gs);
                    ctx.restore();
                }
            } else if (d.kind === 'vaultDoor' || d.kind === 'vaultSpot') {   // V11.86: Scarlett's round vault-door icon (falls back to the glowing orb if the picture is missing)
                if (vaultIcon.complete && vaultIcon.naturalWidth) {
                    const ih = 92 + Math.sin(t * 2.4) * 3, iw = ih * vaultIcon.naturalWidth / vaultIcon.naturalHeight;
                    ctx.save(); ctx.shadowColor = 'rgba(190,120,255,.75)'; ctx.shadowBlur = 18 + Math.sin(t * 2.4) * 6;
                    ctx.drawImage(vaultIcon, d.x - iw / 2, d.y - ih / 2, iw, ih); ctx.restore();
                } else drawOrbPulse(ctx, d.x, d.y, t);
            } else if (d.kind === 'star') {   // V11.86: the occult star's icon is Scarlett's open spellbook on its stand (falls back to the glowing orb)
                if (bookIcon.complete && bookIcon.naturalWidth) {
                    const ih = 96 + Math.sin(t * 2.4) * 3, iw = ih * bookIcon.naturalWidth / bookIcon.naturalHeight;
                    ctx.save(); ctx.shadowColor = 'rgba(255,60,70,.85)'; ctx.shadowBlur = 20 + Math.sin(t * 2.4) * 7;
                    ctx.drawImage(bookIcon, d.x - iw / 2, d.y - ih * .62, iw, ih); ctx.restore();
                } else drawOrbPulse(ctx, d.x, d.y, t);
            }
            // V11.78: no name labels on Level 3 doors or objects (Scarlett 21 Dec: the player works it out; Levels 1 and 2 never had them)
    }

    function move(dir) {
        setMoveKey(dir, true);
        setTimeout(() => setMoveKey(dir, false), 45);
    }
    function checkTriggers() {}
    function interact() {
        return
    }

    function resetCombatVisual() {
        shockRecoverStart = -1e9;
        enemyAttackPhase = null;
        zombieCombatX = COMBAT_W - 320;
        zombieCombatPrevX = zombieCombatX;
        zombieCombatState = 'ready';
        zombieCombatStateStart = gnow();
        zombieCombatAttackType = 'claw';
        zombieAttackCycle = 0;
        zombieCombatAttackHit = false;
        zombieBiteCaughtAt = 0;
        zombieBiteHoldUntil = 0;
        zombieBiteHoldX = 0;
        zombieBiteEvaded = false;
        lastDodgeStart = -1e9;
        lastJumpStart = -1e9;
        zombieRecoveryDuration = 520;
        zombieCombatNextDecision = gnow() + 450;
        zombieCombatWalkIndex = 0;
        zombieHitStaggerUntil = 0;
        zombieHitReactionStart = 0;
        zombieHitDirection = 1;
        zombieHitStrength = 0;
        zombieHitFlashUntil = 0;
        zombieHitLong = false;
        zombieLastDrawImg = null;
        zombieXfade = null;
        zombieIntroActive = false;
        zombieIntroStart = 0;
        zombieIntroEndAt = 0;
        zombieDeathStarted = false;
        zombieDeathEndAt = 0;
        playerHurtUntil = 0;
        playerHurtStart = 0;
        playerHurtDirection = 1;
        playerStunUntil = 0;
        playerDeathTriggered = false;
        enemyLeaving = null;
        comboCount = 0;
        attackCooldownUntil = 0;
        heavyAttackCooldownUntil = 0;
        heavyTooEarlyUntil = 0;
        lastAttackAt = 0;
        attackAnimUntil = 0;
        heavyAttackAnimUntil = 0;
        jumping = false;
        jumpT = 0;
        jumpOffset = 0;
        dodgeUntil = 0;
        combatLastFrame = 0;
        combatAnimationState = 'idle';
        combatAnimationStart = 0;
        combatAnimationUntil = 0;
        combatDodgeDirection = -1;
        ollyReader.reset(gnow());   // V11.99
        const enemyX = COMBAT_W - 320;
        player = {
            x: 270,
            y: COMBAT_GROUND_Y,
            invuln: 0,
            aimX: enemyX,
            aimY: COMBAT_GROUND_Y
        };
        combatFacing = enemyX >= player.x ? 'right' : 'left';
    }
    function updateCombatMovement(dt) {
        if (mode !== 'combat' || zombieIntroActive || patFrozen() || foe?.holdsFight?.() || playerDeathTriggered)
            return;
        if (gnow() < playerStunUntil) return;   // V9.82: lightning-zone stun - briefly can't move either

        const speed = 435;   // V10.4: +5
        const playerMinX = 140;
        const playerMaxX = COMBAT_W - 140;
        const nowMs = gnow();
        if (nowMs < zombieBiteHoldUntil) {
            player.x = zombieBiteHoldX;
            player.y = COMBAT_GROUND_Y;
            jumping = false;
            jumpT = 1;
            jumpOffset = 0;
            return;
        }
        let dx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
        if (foe?.swapsControls?.(fnow(nowMs))) dx = -dx;   // V12.13: Ginger's blown kiss: left is right for three seconds (keyboard and controller both arrive here)

        if (dx && !(heavyAttackAnimUntil > nowMs)) {
            const airborne = jumping || jumpOffset < -8;
            const slow = foe?.playerSpeedMul?.(fnow(nowMs)) ?? 1;   // V10.85: Devil's Fingers' acid leaves him sluggish
            const nextX = Math.max(playerMinX, Math.min(playerMaxX, player.x + dx * (airborne ? 720 : speed) * slow * dt));   // faster in the air so a jump can clear Chain Goth
            const grounded = !jumping && jumpOffset > -8 && nowMs >= dodgeUntil;
            const gap = 140;   // V10.61: increased from 92 to 140 so Olly can't hide behind Patricia's sprite

            // On the ground, the Goth has a physical presence. During a jump or
            // dodge, Olly can cross her and reposition on the other side.
            // V11.77: per Scarlett - Olly got stuck running on the spot and "wouldn't let me move away from her". He was pinned between the
            // arena wall and her body (she'd walked up while he stood by the wall), and walking toward her just snapped him back every frame.
            // Now, when he is up against a wall and pushes toward her, she gives ground (shoved back at 60% of his speed) so he can always get out.
            if (grounded && !patReward && isAIFight() && !(foe && foe.untargetable(fnow(nowMs)))) {
                const atRight = player.x >= playerMaxX - 2 && zombieCombatX < player.x && dx < 0;
                const atLeft = player.x <= playerMinX + 2 && zombieCombatX > player.x && dx > 0;
                if ((atRight || atLeft) && Math.abs(player.x - zombieCombatX) < gap + 20)
                    zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, zombieCombatX + dx * speed * .6 * dt));
            }
            if (grounded && !patReward && Math.abs(nextX - zombieCombatX) < gap) {   // V9.80: once Patricia has fallen she no longer blocks Olly (the chest was often on the far side of her)
                player.x = nextX < zombieCombatX
                    ? Math.max(playerMinX, zombieCombatX - gap)
                    : Math.min(playerMaxX, zombieCombatX + gap);
            } else {
                player.x = nextX;
            }
            combatFacing = dx < 0 ? 'left' : 'right';
        }

        player.y = COMBAT_GROUND_Y;

        if (heavyAttackAnimUntil > nowMs) {
            const total = 620;
            const startMs = heavyAttackAnimUntil - total;
            const p = Math.max(0, Math.min(1, (nowMs - startMs) / total));
            const targetX = Math.max(playerMinX, Math.min(playerMaxX, heavyLungeTargetX));
            const eased = p < .62
                ? (p / .62) * (1 - Math.pow(1 - (p / .62), 3))
                : .90 + ((p - .62) / .38) * .10;
            player.x = heavyLungeStartX + (targetX - heavyLungeStartX) * eased;
            player.x = Math.max(playerMinX, Math.min(playerMaxX, player.x));
            jumpOffset = 0;
        }

        if (jumping) {
            const jumpDuration = .51;
            jumpT += dt / jumpDuration;
            if (jumpT >= 1) {
                jumpT = 1;
                jumping = false;
                playSfx('olly-land', .7);
            }
            jumpOffset = -Math.sin(jumpT * Math.PI) * 68;
        } else {
            jumpOffset = 0;
            if (combatAnimationState === 'jump')
                combatAnimationState = 'idle';
        }

        // If the Zombie advances into Olly between input frames, resolve the
        // overlap from the same physical gap. This stops the enemy from bodying
        // Olly into the arena edge while still allowing jump/dodge crossovers.
        resolveCombatBodyCollision(nowMs);
    }

    function resolveCombatBodyCollision(nowMs) {
        if (!isAIFight())
            return;
        if (jumping || jumpOffset < -18 || nowMs < dodgeUntil || heavyAttackAnimUntil > nowMs)
            return;
        if (foe && ((foe.untargetable(fnow(nowMs)) && !foe.solid?.()) || zombieDeathStarted)) return;   // V9.96: no body while she's vanished / dying

        // V9.85: the Zombie Goth's heavy bite only lands once she's physically closed to within 85px of Olly
        // (see updateZombieAI's heavyKick branch, catchDistance <= 85) - but this function was re-pushing him
        // back out to the normal 108px "solid body" gap every single frame, which is OUTSIDE that 85px catch
        // range, so the bite could never actually connect: she'd crawl right up against him and just stall
        // there (reported as "she's right on top of you and never bites" / "she pushes you away as she chases").
        // Let the gap close all the way while she's actively trying to catch him with it.
        // V9.97: the body gap must shrink for ANY active bite crawl, not only un-evaded ones.
        // The old code kept the 108px gap when zombieBiteEvaded was true, which meant the
        // zombie visually reached Olly but got pushed back to 108px — outside the 85px catch
        // range — so the bite never actually connected ("she's right on top of me but nothing happens").
        const zombieBiting = target?.type === 'shambler' && zombieCombatState === 'heavyKick' && zombieBiteCaughtAt === 0;
        const minGap = foe ? foe.bodyGap : (zombieBiting ? 20 : 140);   // V10.61: increased from 108 to 140 to prevent Olly hiding behind Patricia
        const playerMinX = 140;
        const playerMaxX = COMBAT_W - 140;
        const dx = player.x - zombieCombatX;

        if (!patReward && Math.abs(dx) < minGap) {
            const side = dx === 0
                ? (combatFacing === 'left' ? 1 : -1)
                : (dx < 0 ? -1 : 1);
            player.x = Math.max(
                playerMinX,
                Math.min(playerMaxX, zombieCombatX + side * minGap)
            );
        }
    }

    function jump() {
        if (pausedAt) return;
        const nowMs = gnow();
        // V10.36: Jump (and its sound) still fired while Olly was caught/thrown by Devil's
        // Fingers' grab - he's visually incapacitated and hidden during grab_qte/grab_fail
        // (foe.untargetable()), so Jump has no business working then either.
        if (mode !== 'combat' || zombieIntroActive || patFrozen() || foe?.holdsFight?.() || playerDeathTriggered || jumping || heavyAttackAnimUntil > nowMs || nowMs < zombieBiteHoldUntil || nowMs < playerStunUntil || foe?.hidesOlly?.(fnow(nowMs)))   // V11.02: only the grab locks Jump - it used to lock whenever Sophia was vanished, so Olly just ran on the spot
            return;
        if (foe?.blocks?.('jump', fnow(nowMs))) return;   // V12.25: the TikTok Goth can block one of his buttons for a few seconds
        jumping = true;
        lastJumpStart = gnow();
        playSfx('olly-jump', .45);   // soft take-off whoosh (the thud plays on landing)
        jumpT = 0;
        combatAnimationState = 'jump';
        combatAnimationStart = gnow();
        combatAnimationUntil = combatAnimationStart + 510; // v6.5.16d
        ui.combatStatus.textContent = '🦘 You jump.';
    }
    function drawCombatBackground(c) {
        c.clearRect(0, 0, COMBAT_W, COMBAT_H);
        const foeBg = foe?.background && foe.background.complete && foe.background.naturalWidth > 0 ? foe.background : null;   // V9.96: Sophia's ruins
        const bgImg = (isBoss && patriciaArenaImage.complete && patriciaArenaImage.naturalWidth > 0) ? patriciaArenaImage : (foeBg || combatBackgroundImage);
        if (foe?.background && !foeBg) { c.fillStyle = '#0d1a0f'; c.fillRect(0, 0, COMBAT_W, COMBAT_H); return; }   // V11.02: her arena is still loading - plain dark, never Level 1's graveyard
        if (bgImg.complete && bgImg.naturalWidth > 0) {
            c.drawImage(bgImg, 0, 0, COMBAT_W, COMBAT_H);
        } else {
            const g = c.createLinearGradient(0, 0, 0, COMBAT_H);
            g.addColorStop(0, '#23192a');
            g.addColorStop(.52, '#17111b');
            g.addColorStop(1, '#0b080e');
            c.fillStyle = g;
            c.fillRect(0, 0, COMBAT_W, COMBAT_H);
            c.fillStyle = '#201824';
            c.fillRect(0, COMBAT_H - 150, COMBAT_W, 150);
            c.fillStyle = '#4b3b50';
            for (let i = 0; i < 18; i++) {
                const gx = 40 + i * 84;
                c.fillRect(gx, COMBAT_H - 220, 5, 70);
                c.fillRect(gx - 14, COMBAT_H - 220, 33, 5);
            }
        }
    }
    function getCombatAnimationFrame(nowMs) {
        const state = combatAnimationState;
        if ((state !== 'idle' && state !== 'shock') || jumping || crouching) shockRecoverStart = -1e9;   // 23 Dec: doing anything else ends the recovery for good
        let cfg = null,
            frames = null;
        if (state === 'dodge') {
            cfg = OLLY_ANIMATIONS.dodge;
            frames = ollyCombatSprites.dodge;
        } else if (state === 'heavy') {
            cfg = OLLY_ANIMATIONS.heavy;
            frames = ollyCombatSprites.heavy;
        } else if (state === 'punch') {
            cfg = OLLY_ANIMATIONS.punch;
            frames = ollyCombatSprites.punch;
        } else if (state === 'hurt') {
            let acc = 0;
            const elapsed = Math.max(0, Math.min(OLLY_HURT_TOTAL_MS - 1, nowMs - combatAnimationStart));
            let index = 0;
            for (let i = 0; i < OLLY_HURT_FRAME_MS.length; i++) {
                acc += OLLY_HURT_FRAME_MS[i];
                if (elapsed < acc) {
                    index = i;
                    break;
                }
            }
            return {
                img: ollyReactionSprites.hurt[index],
                state: 'hurt',
                progress: elapsed / OLLY_HURT_TOTAL_MS,
                frameIndex: index,
                drawDir: combatFacing,
                height: 300,
                duration: OLLY_HURT_TOTAL_MS
            };
        } else if (state === 'shock') {   // V11.71: lightning stun - the new electric-shock clip (spark burst, jolting, then the clench)
            let acc = 0;
            const elapsed = Math.max(0, Math.min(OLLY_SHOCK_TOTAL_MS - 1, nowMs - combatAnimationStart));
            let index = 0;
            for (let i = 0; i < OLLY_SHOCK_FRAME_MS.length; i++) {
                acc += OLLY_SHOCK_FRAME_MS[i];
                if (elapsed < acc) { index = i; break; }
            }
            return {
                img: ollyReactionSprites.shock[index],
                state: 'hurt',   // drawn exactly like a hurt (recoil + shake), just with different pictures
                progress: elapsed / OLLY_SHOCK_TOTAL_MS,
                frameIndex: index,
                drawDir: combatFacing,
                kScale: .561,   // one scale for all 9 frames (the sparks are part of the picture), matched to the size of the normal hurt pose
                duration: OLLY_SHOCK_TOTAL_MS
            };
        } else if (state === 'ko') {
            let acc = 0;
            const elapsed = Math.max(0, Math.min(OLLY_KO_TOTAL_MS - 1, nowMs - combatAnimationStart));
            let index = ollyReactionSprites.ko.length - 1;
            for (let i = 0; i < OLLY_KO_FRAME_MS.length; i++) {
                acc += OLLY_KO_FRAME_MS[i];
                if (elapsed < acc) {
                    index = i;
                    break;
                }
            }
            return {
                img: ollyReactionSprites.ko[index],
                state: 'ko',
                progress: elapsed / OLLY_KO_TOTAL_MS,
                frameIndex: index,
                drawDir: combatFacing,
                kScale: 300 / 647,   // one scale for every KO frame, matched to the 300px idle height, so he no longer swells as he falls
                duration: OLLY_KO_TOTAL_MS
            };
        } else if (jumping || state === 'jump') {
            cfg = OLLY_ANIMATIONS.jump;
            frames = ollyCombatSprites.jump;
        } else if (crouching && !zombieIntroActive && !playerDeathTriggered && nowMs >= dodgeUntil) {
            // V10.43: per Scarlett, holding Crouch in a fight gave zero visual feedback (no
            // distinct combat crouch art existed), so it read as a dead button even though the
            // duck/collision-skip logic underneath was always working. Reusing the map's
            // crouch-walk clip (same side-view rig as the regular walk cycles, so it flips the
            // same way) until Scarlett shoots dedicated combat crouch footage.
            const reallyWalking = (held.left !== held.right) && !jumping;
            const cycleFrame = ollyWalkCrouchCycleFrame(reallyWalking ? nowMs / 1000 : 0);
            return {
                img: (cycleFrame && cycleFrame.complete && cycleFrame.naturalWidth) ? cycleFrame : ollyCombatSprites.idle,
                state: 'crouch',
                progress: 0,
                // V10.99: per Scarlett - he crouched facing away. combatFacing only follows the way he's WALKING (so after
                // stepping away from her it stays pointing away); a crouch is always a ducking-under-her-attack move, so it
                // now always faces her. (The crouch art is drawn facing right, same as the idle.)
                drawDir: zombieCombatX >= player.x ? 'right' : 'left',
                crouchSlices: true,   // V10.99: drawn in two slices (see the draw code) so he looks lowered, not shrunk
                height: OLLY_IDLE_HEIGHT * 0.76,   // V10.76: per Scarlett, lowered from .88 so his head clears the umbrella spray when he ducks. V10.46: was .78, an unmeasured guess Scarlett felt was "smaller than the others" - the crouch footage itself isn't that much shorter than idle (checked both images' actual visible pixel height, only ~3-5% apart), so .78's extra shrink wasn't coming from the art. Bumped to .88; still a judgment call to eyeball in-game, not a measured fix like the drink one below.
                feetNudge: 0
            };
        } else {
            // V10.1 (corrected): standing still in combat keeps the original static art.
            // The braced/fists-up loop is the WALK, used only while Olly is actually
            // repositioning in the ring - same "is he really moving" check footsteps use.
            const reallyWalking = (held.left !== held.right) && !jumping && !zombieIntroActive && !playerDeathTriggered && nowMs >= dodgeUntil;
            const walkCycleFrame = reallyWalking ? ollyCombatWalkCycleFrame(nowMs / 1000) : null;
            // 23 Dec: just after a shock stun, show him recovering into his guard (standing still only).
            if (reallyWalking) shockRecoverStart = -1e9;
            let recoverMs = nowMs - shockRecoverStart;
            if (recoverMs >= 0 && recoverMs < OLLY_RECOVER_TOTAL_MS) {
                let i = 0;
                while (recoverMs >= OLLY_RECOVER_FRAME_MS[i]) recoverMs -= OLLY_RECOVER_FRAME_MS[i++];
                const img = ollyReactionSprites.recover[i];
                if (img.complete && img.naturalWidth) return { img, state: 'idle', progress: 0, drawDir: combatFacing, kScale: .4487, shiftX: 17, feetNudge: -4 };
            }
            return {
                img: walkCycleFrame || (ollySprite.complete && ollySprite.naturalWidth ? ollySprite : ollyCombatSprites.idle),
                state: reallyWalking ? 'walk' : 'idle',
                progress: 0,
                drawDir: combatFacing,
                height: OLLY_IDLE_HEIGHT,
                // V10.4: the new run video's frames crop noticeably more empty space below
                // the feet than the static idle pose does, so at the same draw height his feet
                // sat visibly above the pinned combat shadow while running. feetNudge (unlike
                // visualOffsetY) only shifts the drawn pose, not the shadow, so it closes that
                // gap instead of moving shadow and pose together (measured against
                // olly-idle.webp's own bottom margin).
                feetNudge: reallyWalking ? 4 : 0
            };
        }

        const total = cfg.frameMs.reduce((a,b) => a + b, 0);
        let elapsed = Math.max(0, Math.min(total - 1, nowMs - combatAnimationStart));
        let acc = 0;
        let localIndex = 0;
        for (let i = 0; i < cfg.frameMs.length; i++) {
            acc += cfg.frameMs[i];
            if (elapsed < acc) {
                localIndex = i;
                break;
            }
        }
        const sourceIndex = cfg.indices[Math.min(localIndex, cfg.indices.length - 1)];
        const img = frames[sourceIndex];
        return {
            img,
            state,
            progress: elapsed / total,
            frameIndex: sourceIndex,
            drawDir: combatFacing,
            height: cfg.height,
            kScale: cfg.kScale,
            visualOffsetY: cfg.frameYOffset ? (cfg.frameYOffset[Math.min(localIndex, cfg.frameYOffset.length - 1)] || 0) : 0,
            duration: total
        };
    }

    function drawCombatImage(c, img, x, groundY, targetHeight, face, maxWidth = 270, alpha = 1, offsetX = 0, rotation = 0, sourceFacing = 'right', offsetY = 0) {
        if (!img || !img.complete || !img.naturalWidth || !img.naturalHeight)
            return;
        const naturalScale = targetHeight / img.naturalHeight;
        let drawW = img.naturalWidth * naturalScale;
        let drawH = targetHeight;
        if (drawW > maxWidth) {
            const scale = maxWidth / img.naturalWidth;
            drawW = maxWidth;
            drawH = img.naturalHeight * scale;
        }
        c.save();
        c.globalAlpha = alpha;
        c.translate(x + offsetX, groundY + 40 + offsetY);
        if (rotation)
            c.rotate(rotation);
        // Each animation set can have its own native facing direction.
        // The current Zombie combat assets are authored facing LEFT.
        c.scale(face === sourceFacing ? 1 : -1, 1);
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = 'high';
        c.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
        c.restore();
    }


    function triggerZombieHitReaction(nowMs, heavy = false, longHit = false) {
        if (!isAIFight())
            return;
        if (isPatriciaFight()) { onPatriciaHit(nowMs, heavy); return; }
        if (foe) {   // V9.96: a flash + a groan (no hurt animation art for these two yet)
            foe.onHit(fnow(nowMs), heavy);
            if (foe.hurtSfx) foe.hurtSfx(heavy);   // V10.85: her own voice (Sophia), not Zombie Goth's groans
            else if (heavy) playSfx('goth-pain', .9, foe.hurtRate); else playSfx(GOTH_HURT_SFX[Math.floor(Math.random() * GOTH_HURT_SFX.length)], .7, foe.hurtRate);
            return;
        }
        const hurtRate = isChainFight() ? .82 : 1;   // Chain Goth reuses the zombie groans, pitched lower, until she has her own
        if (heavy) playSfx('goth-pain', .9, hurtRate); else playSfx(GOTH_HURT_SFX[Math.floor(Math.random() * GOTH_HURT_SFX.length)], .7, hurtRate);

        // V9.20 ring tiers: pink attacks can be interrupted; red and yellow attacks cannot (the hit still does damage).
        if (!isChainFight() && zombieCombatAttackType === 'heavyKick' && (zombieCombatState === 'windup' || zombieCombatState === 'heavyKick')) {
            return;
        }
        // Chain Goth cannot be knocked out of her swipe or spin, and she shrugs off hits while dizzy (the hits still count).
        if (isChainFight()) {
            if (zombieCombatState === 'swipe' || zombieCombatState === 'slam' || zombieCombatState === 'windup') {   // V9.98: windup added — her red attack is uninterruptible from start to finish (she still takes damage but the attack continues)
                return;
            }
            if (zombieCombatState === 'stun') {
                return;
            }
            // Earned stun: three hits in quick succession (Heavy Attack = 2) make her dizzy.
            if (nowMs - chainStunLastHit > CHAIN_STUN_HIT_WINDOW_MS)
                chainStunHits = 0;
            chainStunHits += heavy ? 2 : 1;
            chainStunLastHit = nowMs;
            if (chainStunHits >= CHAIN_STUN_HITS) {
                startChainStun(nowMs);
                return;
            }
        }

        // Every clear hit still deals its damage, but repeated hits during the
        // same stagger do not endlessly extend the stun animation.
        if (zombieCombatState !== 'hit' || nowMs >= zombieHitStaggerUntil || longHit || heavy) {
            const awayDir = zombieCombatX >= player.x ? 1 : -1;
            let duration = longHit
                ? ZOMBIE_LONG_HURT_TOTAL_MS
                : (heavy ? Math.max(620, ZOMBIE_HURT_TOTAL_MS + 60) : ZOMBIE_HURT_TOTAL_MS);
            let strength = longHit ? 42 : (heavy ? 62 : 34);
            if (isChainFight()) {
                chainHurtHeavy = !!(heavy || longHit);
                duration = chainHurtHeavy ? CHAIN_HURT_HEAVY_MS : CHAIN_HURT_NORMAL_MS;
                strength = chainHurtHeavy ? 36 : 18;
            }

            zombieHitLong = !!longHit;
            zombieCombatState = 'hit';
            zombieCombatStateStart = nowMs;
            enemyAttackPhase = 'hit';
            zombieCombatAttackHit = true;
            zombieHitStaggerUntil = nowMs + duration;
            zombieHitReactionStart = nowMs;
            zombieHitDirection = awayDir;
            zombieHitStrength = strength;
            zombieCombatNextDecision = nowMs + duration + 180;

            zombieCombatX = Math.max(
                170,
                Math.min(COMBAT_W - 170, zombieCombatX + awayDir * strength)
            );
        }
    }

    let cheatGod = !!opts.carry?.god;   // V11.10: the No Damage cheat carries over from Level 1 to Level 2
    function applyZombieDamage(damage, range, pushDistance, nowMs, attackName, ignoreAir = false, ignoreDodge = false, facing = null) {
        const horizontalDistance = Math.abs(zombieCombatX - player.x);
        const airborne = !ignoreAir && (jumping || jumpOffset < -20);
        const dodging = !ignoreDodge && player.invuln > nowMs;
        // V9.80 let a forward thrust (lunge / vanish strike) only hit in the direction she's facing, so standing
        // behind her was a permanent safe zone. V10.48: per Scarlett ("can run behind her and hide there during
        // her attacks - this should not be possible"), that's removed - running behind her no longer blocks a
        // hit on its own. Jumping over her stays a valid dodge; that's the separate `airborne` check above and
        // isn't touched by this.
        if (horizontalDistance > range || airborne || dodging) {
            ui.combatStatus.textContent = `↪ ${attackName} missed!`;
            if (isPatriciaFight() && (airborne || dodging)) patNote(patEvadeLog, nowMs);
            if (isPatriciaFight() && (airborne || dodging)) patSay(Math.random() < .5 ? 'nice-try' : 'nice-try-cutie', { cd: 7000, chance: .9, gap: 0 });   // V9.31: Olly dodged / jumped her attack
            return;
        }
        if (cheatGod) {
            ui.combatStatus.textContent = `🛡 ${attackName} blocked (cheat: no damage).`;
            return;
        }

        damage = tuning.damage(damage);   // fight tuning panel (100% = unchanged)
        if (damage <= 0) return;
        hp = Math.max(0, hp - damage);
        stats();
        playSfx(/HEAVY|SPIN/.test(attackName) || damage >= 15 ? 'olly-hurt-heavy' : 'olly-hurt', .9);

        const awayDir = player.x < zombieCombatX ? -1 : 1;
        const midShock = combatAnimationState === 'shock' && nowMs < combatAnimationUntil && attackName !== 'LIGHTNING STUN';   // V11.71: the lightning zone keeps ticking damage during the stun - those ticks must not cut the shock clip short
        const shockMs = attackName === 'LIGHTNING STUN' ? OLLY_SHOCK_TOTAL_MS : OLLY_HURT_TOTAL_MS;   // V11.71: the lightning stun plays the electric-shock clip instead of the plain hurt
        if (!midShock) {
            playerHurtUntil = nowMs + shockMs;
            playerHurtStart = nowMs;
            playerHurtDirection = awayDir;
            combatAnimationState = attackName === 'LIGHTNING STUN' ? 'shock' : 'hurt';
            combatAnimationStart = nowMs;
            combatAnimationUntil = nowMs + shockMs;
            shockRecoverStart = combatAnimationState === 'shock' ? combatAnimationUntil : -1e9;   // V11.89
        }
        ui.combatStatus.textContent = `💥 ${attackName}!`;   // V10.71: no damage numbers on screen (Scarlett: bars only, numbers stay internal)
        kickShake(damage >= 15 ? 11 : (damage >= 10 ? 8 : 5), damage >= 15 ? 360 : 240);   // V9.30
        if (isPatriciaFight() && hp > 0 && hp <= maxHp * .3) patSay('kill-you', { once: 'lowOlly', gap: 0 });   // V9.31

        // Knockback always travels AWAY from the Zombie. Avoid repeated
        // full-distance corner shoves that can make the encounter unreadable.
        const requestedPush = Math.min(pushDistance, attackName === 'LUNGE + BITE' ? 72 : 34);
        let pushedX = player.x + awayDir * requestedPush;
        const edge = 165;
        if (pushedX < edge) {
            // Near the left wall, give Olly a little inward slide instead of
            // repeatedly pinning him against the boundary.
            pushedX = Math.max(edge, player.x + Math.min(18, requestedPush * .5));
        } else if (pushedX > COMBAT_W - edge) {
            pushedX = Math.min(COMBAT_W - edge, player.x - Math.min(18, requestedPush * .5));
        }
        player.x = Math.max(140, Math.min(COMBAT_W - 140, pushedX));
        if (hp <= 0 && !playerDeathTriggered) {
            triggerPlayerKO(nowMs);
        }
    }

    // After Olly has fallen, a short cutscene plays (a hand dragging him away) before the KNOCKED OUT pop-up.
    // File: assets/video/cutscene3/olly-taken.mp4  (a .mov of the same name is tried second). Missing file = skipped silently.
    // V11.02: cutscenes that are about to play are downloaded in the background first (Sophia's death clip and Tom's story),
    // so pressing play starts them at once instead of showing a black screen while they load
    const cutscenePreloads = {};
    function preloadCutscene(src) {
        if (!src || cutscenePreloads[src]) return;
        const v = document.createElement('video'); v.preload = 'auto'; v.playsInline = true; v.muted = true; v.src = src; v.load();   // V11.89: silent until playTakenCutscene really plays it
        cutscenePreloads[src] = v;
    }
    function playTakenCutscene(done, customSources) {
        let finished = false;
        const overlay = document.createElement('div');
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10050;background:#000;display:flex;align-items:center;justify-content:center;';
        const pre = customSources && cutscenePreloads[customSources[0]];
        if (pre) delete cutscenePreloads[customSources[0]];
        const video = pre || document.createElement('video');
        video.muted = false;
        video.playsInline = true; video.autoplay = true; video.controls = false; video.preload = 'auto';
        video.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000;';
        overlay.appendChild(video);
        const skip = document.createElement('button');
        skip.type = 'button'; skip.textContent = 'SKIP ▸';
        skip.style.cssText = 'position:absolute;right:22px;bottom:22px;padding:8px 16px;border:1px solid rgba(255,255,255,.35);border-radius:10px;background:rgba(0,0,0,.55);color:#fff;font:700 13px Georgia,serif;cursor:pointer;opacity:.8;';
        overlay.appendChild(skip);
        const finish = () => {
            if (finished) return; finished = true;
            try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
            overlay.remove(); done();
        };
        const sources = customSources || ['assets/video/cutscene3/ollytaken.mp4?v=12350', 'assets/video/cutscene3/olly-taken.mp4?v=12350', 'assets/video/cutscene3/ollytaken.mov?v=12350', 'assets/video/cutscene3/olly-taken.mov?v=12350'];
        let i = 0;
        const next = () => { if (i >= sources.length) { finish(); return; } if (pre && i === 0) { i++; if (video.error) { next(); return; } try { video.currentTime = 0; } catch (e) {} video.play().catch(() => {}); return; } video.src = sources[i++]; video.load(); video.play().catch(() => {}); };
        video.addEventListener('error', next);
        video.addEventListener('ended', finish);
        skip.addEventListener('click', finish);
        document.body.appendChild(overlay);
        playMusic('');
        next();
    }
    function triggerPlayerKO(nowMs, noSecondChance = false) {
        if (mode !== 'combat' || playerDeathTriggered)
            return;
        if (inventory.clownRune > 0 && !noSecondChance) {   // THE CLOWN RUNE (Level 6's funhouse): one extra life. He is back on full HP and the fight carries on; the rune is spent.
            inventory.clownRune = 0; inventory.vialLost = 0;
            hp = maxHp; runeFxAt = nowMs;
            player.invuln = Math.max(player.invuln, nowMs + 2500);   // nothing can hit him while he gets his breath back
            ui.combatStatus.textContent = 'EXTRA LIFE!';
            playFunhouseSound('grab', 1.3);
            stats(); saveRuneSpent();
            return;
        }
        playerDeathTriggered = true;
        playerHurtUntil = 0;
        combatAnimationState = 'ko';
        combatAnimationStart = nowMs;
        combatAnimationUntil = nowMs + OLLY_KO_TOTAL_MS;
        jumping = false;
        jumpT = 1;
        jumpOffset = 0;
        dodgeUntil = 0;
        attackAnimUntil = 0;
        heavyAttackAnimUntil = 0;
        enemyAttackPhase = null;
        ui.combatStatus.textContent = '💫 OLLY HAS BEEN KNOCKED OUT.';
        // The winner groans and strolls off the other way for 3 seconds before the 'taken' cutscene.
        if (isAIFight()) {
            const dir = zombieCombatX >= player.x ? 1 : -1;
            enemyLeaving = { dir };
            zombieCombatState = 'chase';
            zombieCombatStateStart = nowMs;
            zombieCombatWalkIndex = 0;
            zombieCombatAttackHit = true;
            // Olly's knockout sounds come first; only then does the winner groan and walk off (no chain noises muddying it).
            setTimeout(() => {
                if (!playerDeathTriggered || mode !== 'combat') return;
                if (isPatriciaFight()) { /* V9.30: no zombie groan for Patricia */ }
                else if (foe?.winSfx) foe.winSfx();   // 22 Dec: a foe with its own victory sound (Sophia) uses that, never the old Zombie Goth groan
                else if (isChainFight()) playSfx(GOTH_HURT_SFX[0], .8, .82);
                else playSfx(GOTH_HURT_SFX[Math.floor(Math.random() * GOTH_HURT_SFX.length)], .8);
            }, 1100);
        }
        playSfx('olly-hurt-heavy', .9);
        playSfx('olly-ko', 1);   // the "ugh" as he drops
        setTimeout(() => { if (playerDeathTriggered) playSfx('olly-thud', 1); }, 860);   // and the thud as he hits the floor
        setLoopSfx('chain-drag', false);
        setTimeout(() => playTakenCutscene(() => endCombat(false)), Math.max(OLLY_KO_TOTAL_MS + 280, 3000));
    }

    // ------------------------------------------------------------------
    // V9.1: Chain Goth fight. Same finite-state approach as the Zombie Goth
    // (intro -> chase -> wind-up -> attack -> recover, plus hit and death) and it
    // shares the Zombie's state variables, but it has its own art, timing and
    // attack. The Zombie functions above are untouched.
    // ------------------------------------------------------------------
    function isAIFight() {
        return mode === 'combat' && (isBoss || target?.type === 'shambler' || target?.type === 'chain' || !!foe);
    }

    function isChainFight() {
        return mode === 'combat' && !isBoss && target?.type === 'chain';
    }
    function isPatriciaFight() {
        return mode === 'combat' && isBoss;
    }
    let chainHurtHeavy = false;
    let chainPatternStep = 0;
    // V9.96: Level 2's other enemies (Devil's Fingers, Sophia) plug into this fight screen through level2-foes.js.
    let foe = null, evilCv = null;
    const ollyReader = createOllyReader();   // V11.99: one reader for whichever enemy is on screen (reset at the start of every fight)
    // 25 Dec (Scarlett): the bow is usable in every fight from Sophia on (it is Olly's from the moment he owns it). Hold F / LT / RT, let go to shoot.
    const foeDmg = d => foe?.capDamage ? foe.capDamage(d) : d;   // V12.08: in the Fire + Ice fight a hit only ever counts against the goth it lands on
    function fightBowHit(damage, x, y) {
        if (!foe || foe.passive || mode !== 'combat' || playerDeathTriggered || zombieDeathStarted) return;
        const nowMs = gnow();
        if (foe.shieldHit?.(fnow(nowMs), false)) return;   // Ice Goth's wall takes the arrow
        if (foe.untargetable?.(fnow(nowMs)) || patInvuln()) { ui.combatStatus.textContent = '🛡️ The arrow pings off. Untouchable right now.'; return; }
        if (S.combatTutorial?.invincible()) S.combatTutorial.noteHit(); else combatHp = Math.max(0, combatHp - foeDmg(damage));
        fx.hit(zombieCombatX, COMBAT_GROUND_Y - 230, false);
        ui.enemyHp.style.width = (combatHp / combatMax * 100) + '%';
        playRandomSfx(['punch-1', 'punch-2', 'punch-3']);
        ui.combatStatus.textContent = `🏹 ARROW! ${damage} damage.`;
        if (combatHp <= 0) triggerFoeDeath(nowMs); else triggerZombieHitReaction(nowMs, false, false);
    }
    const fightBow = createFightBow({
        W: COMBAT_W, floorY: CHAIN_FLOOR_Y, playerX: () => player.x, foeX: () => zombieCombatX,
        ready: () => !!foe && !foe.passive && mode === 'combat' && !zombieIntroActive && !playerDeathTriggered && !pausedAt && !zombieDeathStarted && gnow() >= playerStunUntil && !foe.bowBusy?.(),
        status: t => { ui.combatStatus.textContent = t; }, sfx: (n, v, r) => playSfx(n, v, r), hit: fightBowHit
    });
    function setFoeHp(v) { combatHp = Math.max(1, Math.min(combatMax, v)); ui.enemyHp.style.width = (combatHp / combatMax * 100) + '%'; ui.enemyHpText.textContent = `${Math.round(combatHp)} / ${combatMax}`; }
    const foeApi = {
        W: COMBAT_W, H: COMBAT_H, floorY: CHAIN_FLOOR_Y,
        getX: () => zombieCombatX,
        setX: v => { zombieCombatX = v; },
        nudgePlayer: v => { player.x = v; },   // V12.24: something solid is in his way (the Russian Bot Goth's comment piles)
        playerX: () => player.x,
        isDodging: () => player.invuln > gnow(),   // Olly's roll is timed on the game clock, not the enemy's own (which fairy dust and the tuning panel can shift)
        olly: ollyReader,   // V11.99: his recent habits (see js/engine/olly-reader.js)
        isCrouching: () => crouching,   // V10.85: Sophia's high arrows sail over a crouching Olly
        isAirborne: () => jumping || jumpOffset < -20,   // V10.85: jumping clear of Devil's Fingers' grab
        // returns true if Olly was actually hurt
        hurt: (dmg, range, label, o = {}) => { const before = hp; applyZombieDamage(dmg, range, o.push ?? 34, gnow(), label, !!o.ignoreAir, false); return hp < before; },
        playerLift: () => jumpOffset,   // V12.13: how far off the floor Olly is (0 or below), so a shadow can shrink under him
        // V12.13: something other than Olly's fists hurts her (Ginger's own hammer landing on her head)
        damage: d => {
            if (!foe || mode !== 'combat' || playerDeathTriggered || zombieDeathStarted) return;
            combatHp = Math.max(0, combatHp - foeDmg(d)); ui.enemyHp.style.width = (combatHp / combatMax * 100) + '%'; ui.enemyHpText.textContent = `${combatHp} / ${combatMax}`;
            if (combatHp <= 0) triggerFoeDeath(gnow()); else triggerZombieHitReaction(gnow(), true, false);
        },
        // V12.25: the TikTok Goth. Likes give her health back, and while she charges her health is set outright
        heal: n => { if (!foe || mode !== 'combat' || playerDeathTriggered || zombieDeathStarted || combatHp <= 0) return; setFoeHp(combatHp + n); },
        setHpFrac: f => { if (!foe || mode !== 'combat' || playerDeathTriggered || zombieDeathStarted) return; setFoeHp(combatMax * f); },
        readyHeavy: () => { heavyAttackCooldownUntil = 0; },   // V12.29: the iPhone Zombie Goth's duvet can only be beaten by a heavy, so wrapping up makes it ready
        hudClass: (name, on) => ui.enemyHp.parentElement.classList.toggle(name, !!on),   // the look of her health bar (css: .battery)
        hurtDirect: (dmg, label) => { const before = hp; applyZombieDamage(dmg, 1e5, 0, gnow(), label, true, true); return hp < before; },
        status: t => { ui.combatStatus.textContent = t; },
        ring: (c, x, r, kind, prog, active, nowMs, windupMs) => drawAttackRing(c, x, COMBAT_GROUND_Y + RING_FLOOR_OFFSET, r, kind, prog, active, nowMs, windupMs),
        sfx: (n, v, r) => playSfx(n, v, r),
        warnSfx: (k, v) => playTentacleWarning(k, v),   // V11.86: Devil's Fingers' code-made slam warning + thump
        voice: (n, v) => playVoiceLine(n, v),   // V10.91: spoken lines (one at a time - a new line cuts off the last)
        preload: names => preloadSfx(names),
        hpFrac: () => combatMax ? combatHp / combatMax : 1,
        hp: () => combatHp, facing: () => combatFacing,   // V12.08: the Fire + Ice fight keeps two health bars and lets Olly hit whoever he is facing
        queueRingTutorial: k => queueRingTutorial(k),
        // V10.71: Devil's Fingers' grab moves the (hidden) Olly to where the grab clip draws him
        placePlayer: px => { player.x = px; player.y = COMBAT_GROUND_Y; combatFacing = zombieCombatX >= px ? 'right' : 'left'; },
        shake: k => kickShake(Math.round(14 * k), 260),
        // 23 Dec: Evil Olly. Draws a RED copy of Olly from his own animation pictures (idle / walk / punch / hurt), no flash: a red tint plus a red glow.
        // kind = 'idle' | 'walk' | 'punch' | 'hurt'; p = 0..1 through the move (walk: seconds); face = 'left' | 'right'
        drawOllyCopy: (c, x, kind, p, face, alpha = 1) => {
            let img, h = OLLY_IDLE_HEIGHT, nudge = 0;
            if (kind === 'punch') { const cfg = OLLY_ANIMATIONS.punch; img = ollyCombatSprites.punch?.[cfg.indices[Math.min(cfg.indices.length - 1, Math.floor(Math.max(0, p) * cfg.indices.length))]]; h = cfg.height; }
            else if (kind === 'walk') { img = ollyCombatWalkCycleFrame(p); nudge = 4; }
            else if (kind === 'hurt') { const hs = ollyReactionSprites.hurt || []; img = hs[Math.min(hs.length - 1, Math.floor(Math.max(0, p) * hs.length))]; }
            else img = (ollySprite.complete && ollySprite.naturalWidth) ? ollySprite : ollyCombatSprites.idle;
            if (!img || !img.complete || !img.naturalWidth) return;
            const k = h / img.naturalHeight, w = Math.ceil(img.naturalWidth * k), hh = Math.ceil(h);
            if (!evilCv) evilCv = document.createElement('canvas');
            if (evilCv.width !== w || evilCv.height !== hh) { evilCv.width = w; evilCv.height = hh; }
            const g = evilCv.getContext('2d'); g.clearRect(0, 0, w, hh); g.globalCompositeOperation = 'source-over'; g.drawImage(img, 0, 0, w, hh);
            g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,10,40,.36)'; g.fillRect(0, 0, w, hh);
            c.save(); c.globalAlpha *= alpha; c.translate(x, COMBAT_GROUND_Y + OLLY_DRAW_FOOT_OFFSET + nudge);
            c.fillStyle = SH(.28); c.beginPath(); c.ellipse(0, 20 - nudge, 46, 10, 0, 0, Math.PI * 2); c.fill();
            c.scale(face === 'left' ? -1 : 1, 1); c.shadowColor = 'rgba(255,30,60,.95)'; c.shadowBlur = 20 + 6 * Math.sin(gnow() / 140);
            c.drawImage(evilCv, -w / 2, -hh, w, hh); c.restore();
        },
        canvas: () => ui.combatCanvas,   // 23 Dec: Arabella's Protection Runes listen for the bow (left-click) on the fight canvas
        loopSfx: (n, on, g) => setLoopSfx(n, on, g),
        stunPlayer: ms => { playerStunUntil = ms > 0 ? gnow() + tuning.realMs(ms) : 0; },   // V11.86: Arabella's chains hold Olly in place (no falling); 0 lets him go
        witness: (who, attack) => discover(`atk:${who}:${attack}`)   // V10.65: Tom's Journal - first sighting of an attack adds it to that profile
    };
    // V10.95: the after-fight scene (pick-ups, bow practice, Tom) gets the fight screen's hooks plus a few of its own
    const aftermathApi = Object.assign({}, foeApi, {
        player: () => player,
        jumpOffset: () => jumpOffset,
        canvas: () => ui.combatCanvas,
        give: kind => giveBossReward(kind),
        cutscene: (src, done) => playTakenCutscene(done, [src]),
        finish: () => endCombat(true),
        music: n => playMusic(n),
        rewardChime: () => playRewardChime(),   // V11.84: the made-in-code 'ahhh' sparkle for the bow held high
        drinkTea: done => { loadDrinkFrames(); drinkAnim = { start: gnow(), healed: false, tea: true, done }; playSfx('Drinking_potion', 1, 1, DRINK_ANIM_SFX_MS); },   // V11.03: Olly's drink animation, for the tea
        setPlayerX: v => { player.x = v; }   // V11.02: lets the bow clip park Olly on the spot
    });
    function giveBossReward(kind) {
        if (kind === 'bow') inventory.bow = 1;
        else if (kind === 'fairyDust') inventory.fairyDust = 1;
        else if (kind === 'tea') { maxHp = Math.max(maxHp, 150); hp = maxHp; }
        refreshInventoryUI();
        stats();
    }
    if (isL2) mapArrived.then(preloadLevel2Foes);   // V10.85: start loading Sophia/Devil's Fingers art with the Level 2 map, so she isn't a see-through blob during the 3-2-1
    function triggerFoeDeath(nowMs) {
        if (!foe || zombieDeathStarted) return;
        zombieDeathStarted = true;
        enemyAttackPhase = null;
        clearFoeFreeze();
        // V10.95: a boss with a death cutscene (Sophia) - God of War style, the cutscene starts on the
        // final hit, then the after-fight scene (pick-ups, bow practice, Tom) if she has one.
        if (target?.deathCutscene) {
            foe.die(fnow(nowMs));
            zombieDeathEndAt = Infinity;
            stopVoiceLine();
            playTakenCutscene(() => { if (LV?.boss?.aftermath) startBossAftermath(); else endCombat(true); }, [target.deathCutscene]);
            return;
        }
        zombieDeathEndAt = nowMs + foe.die(fnow(nowMs));
    }
    // ---- V10.95: fairy dust (Sophia's essence) freezes a Level 2+ enemy solid for a few seconds ----
    // The enemy runs on its own clock (fnow); while frozen that clock stops, so her animation, attacks
    // and arrows all hold exactly where they were, and carry on from there afterwards.
    const FAIRY_DUST_MS = 6000;
    let foeFreezeStart = 0, foeFreezeUntil = 0, foeFreezeTotal = 0;
    function fnow(n) {
        if (foeFreezeUntil && n >= foeFreezeUntil) { foeFreezeTotal += foeFreezeUntil - foeFreezeStart; foeFreezeUntil = 0; }
        return (foeFreezeUntil ? foeFreezeStart : n) - foeFreezeTotal + tuning.offset(n);
    }
    function clearFoeFreeze() { foeFreezeStart = 0; foeFreezeUntil = 0; foeFreezeTotal = 0; }
    function foeFrozen(n) { return !!foeFreezeUntil && n < foeFreezeUntil; }
    function drawFoeFrost(c, n) {
        if (!foe || !foeFrozen(n)) return;
        for (const x of foe.frostAt?.() || [zombieCombatX]) drawFrostAt(c, n, x);
    }
    function drawFrostAt(c, n, fx) {
        const left = (foeFreezeUntil - n) / FAIRY_DUST_MS, fy = CHAIN_FLOOR_Y;
        c.save();
        const g = c.createRadialGradient(fx, fy - 190, 20, fx, fy - 190, 260);
        g.addColorStop(0, `rgba(200,235,255,${.38 * Math.min(1, left * 3)})`); g.addColorStop(1, 'rgba(200,235,255,0)');
        c.fillStyle = g; c.fillRect(fx - 280, fy - 470, 560, 520);
        for (let i = 0; i < 16; i++) {
            const a = n / 900 + i * 2.1, r = 90 + (i % 4) * 40;
            const sx = fx + Math.cos(a) * r, sy = fy - 190 + Math.sin(a * 1.3) * 160;
            c.globalAlpha = .7 * Math.min(1, left * 3); c.fillStyle = '#eaf8ff';
            c.beginPath(); c.arc(sx, sy, 3 + (i % 3), 0, Math.PI * 2); c.fill();
        }
        c.restore();
    }
    // ---- V11.85: ARABELLA'S REWARDS (Scarlett, 23 Dec) ----
    // 1. Arabella's Fury: inventory.arabellaFury = 1 makes every hand-to-hand hit do 25% more (punch 5 -> 6, sneak 8 -> 10, stun 10 -> 13, heavy 20 -> 25). The bow arrow is NOT included.
    function meleeDmg(d) { return inventory.arabellaFury ? Math.round(d * FURY_MULT) : d; }
    // 2. Arabella's Horn: inventory.horn = throws left (5). A throw flies to the enemy and does 10 damage when it lands (the 25% bonus does not apply, it is not a hand attack).
    function useHorn() {
        const note = document.querySelector('#inventory-item-panel .inv-panel-note');
        const n = gnow();
        if (mode !== 'combat' || !isAIFight() || zombieDeathStarted || zombieIntroActive || playerDeathTriggered) { if (note) note.textContent = 'Save it for a fight.'; return; }
        if (!(inventory.horn > 0) || n < hornLockUntil) return;
        inventory.horn--; hornLockUntil = n + 900;
        hornFx = { at: n, fromX: player.x, toX: zombieCombatX, flip: zombieCombatX < player.x };
        refreshInventoryUI(); closeBag();
        playSfx('olly-attack', .9, 1.2);
        ui.combatStatus.textContent = inventory.horn > 0 ? `Horn thrown! ${inventory.horn} left.` : 'Horn thrown! That was the last one.';
        setTimeout(hornHit, 360);
    }
    function hornHit() {
        if (mode !== 'combat' || zombieDeathStarted || playerDeathTriggered || !isAIFight()) return;
        const nowMs = gnow();
        if (patGone() || patInvuln() || foe?.untargetable?.(fnow(nowMs))) { ui.combatStatus.textContent = 'The horn bounces off. She was not available.'; return; }
        if (S.combatTutorial?.invincible()) S.combatTutorial.noteHit(); else combatHp = Math.max(0, combatHp - foeDmg(HORN_DAMAGE));
        fx.hit(zombieCombatX, COMBAT_GROUND_Y - 230, true);
        ui.enemyHp.style.width = (combatHp / combatMax * 100) + '%';
        ui.enemyHpText.textContent = `${combatHp} / ${combatMax}`;
        playSfx('punch-2', 1); kickShake(8, 220);
        ui.combatStatus.textContent = `HORN HIT! ${HORN_DAMAGE} damage.`;
        if (combatHp <= 0) {
            if (target?.type === 'shambler') triggerZombieDeath(nowMs);
            else if (isChainFight()) triggerChainDeath(nowMs);
            else if (isPatriciaFight()) triggerPatriciaDefeat(nowMs);
            else if (foe) triggerFoeDeath(nowMs);
            else setTimeout(() => endCombat(true), 180);
        } else triggerZombieHitReaction(nowMs, false, false);
    }
    // the flying horn (drawn by code: a dark curved horn spinning along an arc from Olly to the enemy)
    let runeFxAt = -1e9;
    function drawRuneFx(c, nowMs) {   // the rune appears over Olly's head, then crumbles into its four pieces
        const t = (nowMs - runeFxAt) / 1000; if (t < 0 || t > 2) return;
        const im = loadMapImage(ITEM_INFO.clownRune.img + '?v=12350'); if (!im.ggReady) return;
        const y = COMBAT_GROUND_Y - 340, part = Math.max(0, t - 1), s = 130, w = im.naturalWidth / 2, hh = im.naturalHeight / 2;
        c.save(); c.globalAlpha = Math.min(1, t * 5) * (1 - part);
        for (let i = 0; i < 4; i++) { const cx = i % 2 ? 1 : -1, cy = i < 2 ? -1 : 1; c.save(); c.translate(player.x + cx * (s / 4 + part * 60), y + cy * s / 4 + part * part * 150 + (cy < 0 ? -part * 30 : 0)); c.rotate(cx * part * 1.2); c.drawImage(im, i % 2 ? w : 0, i < 2 ? 0 : hh, w, hh, -s / 4, -s / 4, s / 2, s / 2); c.restore(); }
        c.restore();
    }
    // the rune is gone even if he quits in the middle of the fight: only the backpack part of the save is touched
    function saveRuneSpent() { try { const sv = safeParseSave(); if (sv?.inventory) { sv.inventory.clownRune = 0; localStorage.setItem(activeKey(), JSON.stringify(sv)); } } catch (e) {} }
    function drawHornFx(c, nowMs) {
        if (!hornFx) return;
        const t = (nowMs - hornFx.at) / 360;
        if (t >= 1) { hornFx = null; return; }
        const x = hornFx.fromX + (hornFx.toX - hornFx.fromX) * t, y = COMBAT_GROUND_Y - 190 - Math.sin(Math.PI * t) * 110;
        c.save(); c.translate(x, y); c.rotate(t * Math.PI * 5 * (hornFx.flip ? -1 : 1));
        const g = c.createLinearGradient(-30, 20, 30, -20); g.addColorStop(0, '#15101a'); g.addColorStop(1, '#8e1230');
        c.fillStyle = g; c.strokeStyle = '#d99ab4'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-26, 22); c.bezierCurveTo(-34, -4, -6, -22, 30, -26); c.bezierCurveTo(8, -8, 6, 8, 8, 22); c.closePath(); c.fill(); c.stroke();
        c.restore();
    }
    // 3. Arabella's Vial of Blood: heals to full, then Olly loses 2 HP a minute (one HP every 30 s) until he dies. inventory.vialOn = the drain is running,
    // inventory.vialLost = HP the vial has taken so far (the red part of the health bar). The item text says all this once; there are no repeated warnings.
    function drinkVial() {
        const note = document.querySelector('#inventory-item-panel .inv-panel-note');
        if (!(inventory.vial > 0)) return;
        if (!(mode === 'map' || mode === 'combat') || zombieIntroActive || zombieDeathStarted || playerDeathTriggered || l3Busy) { if (note) note.textContent = 'Not now.'; return; }
        inventory.vial = 0; inventory.vialOn = 1; inventory.vialLost = 0; vialAcc = 0;
        hp = maxHp; closeBag(); stats(); startVialDrain();
        playSfx('Drinking_potion', 1, 1, POTION_SFX_MAX_MS);
        const msg = 'It tastes of copper and regret. You are on full health, and the drain has begun.';
        if (mode === 'combat') ui.combatStatus.textContent = msg; else ui.dialogue.textContent = msg;
    }
    function startVialDrain() { if (vialTimer || stopped || !inventory.vialOn) return; vialTimer = setInterval(vialTick, 1000); }
    function vialTick() {
        if (stopped || !inventory.vialOn || document.hidden || pausedAt) return;
        if (!(mode === 'map' || mode === 'combat')) return;
        if (mode === 'combat' && (zombieIntroActive || zombieDeathStarted || playerDeathTriggered)) return;
        vialAcc += VIAL_DRAIN_PER_MIN / 60;
        if (vialAcc < 1) return;
        vialAcc -= 1;
        if (mode === 'combat') { hp -= 1; inventory.vialLost = (inventory.vialLost || 0) + 1; stats(); if (hp <= 0) triggerPlayerKO(gnow()); }
        else if (hp > 1) { hp -= 1; inventory.vialLost = (inventory.vialLost || 0) + 1; stats(); }   // on the map the drain stops at 1 HP: only a fight can kill Olly (there is no map death screen)
    }
    // the cauldron after Arabella: the three rewards, then the level-end screen, the same one Levels 1 and 2 finish on: I'M READY goes on to Level 4
    function arabellaComplete() { mode = 'map'; ui.win.classList.remove('hidden'); }
    function arabellaCauldron() {
        if (document.getElementById('arabella-cauldron-scene')) return;   // already open: another E press must not stack a second rewards screen
        stats(); saveGame(true);
        showCauldronScene({
            autoOpen: true,   // V11.98: Olly already walked up to it, so it opens at once
            backdrop: 'assets/level3/arabella-arena.png',
            sfx: (n, v) => playSfx(n, v),
            grant: {
                fury() { inventory.arabellaFury = 1; },
                horn() { inventory.horn = HORN_USES; syncBag(); refreshInventoryUI(); },
                vial() { inventory.vial = 1; syncBag(); refreshInventoryUI(); }
            },
            onDone: () => { vaultState.cauldronDone = true; saveGame(true); arabellaComplete(); }
        });
    }
    function useFairyDust() {
        const note = document.querySelector('#inventory-item-panel .inv-panel-note');
        if (mode !== 'combat' || !foe || foe.passive || zombieDeathStarted || zombieIntroActive || playerDeathTriggered) {
            if (note) note.textContent = mode === 'combat' && !foe ? 'It fizzles. These old Level 1 goths are apparently immune to fairy nonsense.' : 'Save it for a fight.';
            return;
        }
        const n = gnow();
        fnow(n);
        foeFreezeStart = n; foeFreezeUntil = n + FAIRY_DUST_MS;
        inventory.fairyDust = 0;
        refreshInventoryUI();
        closeBag();
        unlockControl('veil', 'potion');
        playSfx('pickup', 1, .7);
        ui.combatStatus.textContent = '❄️ Frozen solid! Six seconds of free hits. Make them count.';
    }
    // ---- V10.95: Sophia's half-health checkpoint, same rule as Patricia's ----
    // Knocked out before she reaches half health: Try Again starts the whole fight again (intro included).
    // Knocked out after: she comes back on half health (and Olly, as always after a knockout, on half too).
    let foeHalfCheckpoint = false, foeResumeHalf = false, foeIntroPending = 0;
    function startBossAftermath() {
        foe = createBossAftermath(LV.boss.aftermath, aftermathApi);
        preloadCutscene(LV.boss.aftermath.tom?.cutscene);   // V11.02: Tom's story downloads while you take the items
        zombieDeathStarted = false; zombieDeathEndAt = 0;
        target = { ...target, deathCutscene: null };
        setEnemyHudVisible(false);
        playMusic('map');
        tuning.enter(null, '', gnow());
        foe.start(gnow());
    }
    function setEnemyHudVisible(on) {
        const plate = ui.combatName?.closest('.combat-topline');
        if (plate) plate.style.visibility = on ? '' : 'hidden';
    }
    function updateFoe(dt, nowMs, gameDt = dt) {   // dt = the enemy's own frame time; gameDt = the real one, for things that belong to Olly
        if (!foe || mode !== 'combat') return;
        if (zombieIntroActive) {
            if (nowMs >= zombieIntroEndAt) { zombieIntroActive = false; enemyAttackPhase = null; foe.ready?.(fnow(nowMs)); ui.combatStatus.textContent = 'FIGHT!'; }
            return;
        }
        if (zombieDeathStarted) { if (nowMs >= zombieDeathEndAt) endCombat(true); return; }
        if (playerDeathTriggered) return;
        if (foeFrozen(nowMs)) return;   // V10.95: fairy dust - she's frozen solid
        foe.update(dt, fnow(nowMs));
        fightBow.update(gameDt);   // his arrows keep their speed when the tuning panel changes hers
        if (target?.boss && !foeHalfCheckpoint && combatHp > 0 && combatHp <= combatMax / 2) { foeHalfCheckpoint = true; foe.onHalf?.(fnow(nowMs)); }
    }
    let chainStunHits = 0;
    let chainStunLastHit = -1e9;
    let chainSparks = [];
    let chainLastFrameKey = '';
    let chainLastPack = '';
    let chainLastIndex = -1;
    let chainSpinHitsDone = 0;
    let chainSlamHitSound = 0;
    // God-of-War style stun meter in the enemy plate: fills with each hit, fades if you stop, goes gold and drains while she is stunned.
    let stunMeterW = '', stunMeterFull = null;
    function updateChainStunMeter(nowMs) {
        let pct = 0, full = false;
        if (zombieCombatState === 'stun' || (patStunning && zombieCombatState === 'phurt')) {
            pct = Math.max(0, 1 - (nowMs - zombieCombatStateStart) / (patStunning ? PAT_STUN_MS : CHAIN_STUN_MS));
            full = true;
        } else if (chainStunHits > 0) {
            const since = nowMs - chainStunLastHit;
            const window = isPatriciaFight() ? PAT_STUN_WINDOW_MS : CHAIN_STUN_HIT_WINDOW_MS;   // V9.99: Patricia has her own tighter window
            const keep = Math.max(0, Math.min(1, (window - since) / 800));
            pct = Math.min(1, chainStunHits / (isPatriciaFight() ? PAT_STUN_HITS : CHAIN_STUN_HITS)) * keep;
        }
        // Only touch the page when something actually changed (writing to the DOM 60 times a second made Safari stutter).
        const w = (pct * 100).toFixed(0) + '%';
        if (w !== stunMeterW) { stunMeterW = w; ui.enemyStun.style.width = w; }
        const onCooldown = isPatriciaFight() && !patStunning && nowMs - patLastStunAt < PAT_STUN_COOLDOWN_MS && patLastStunAt > 0;   // V9.99c
        if (full !== stunMeterFull) { stunMeterFull = full; ui.enemyStunWrap.classList.toggle('full', full); ui.enemyStunLabel.textContent = full ? 'STUNNED!' : onCooldown ? 'STUN (recovering)' : 'STUN'; }
    }
    // 23 Dec: the STUN bar for a foe that has its own stun (Sophia): she reports how full it is; we only draw it.
    function updateFoeStunMeter(nowMs) {
        const m = foe.stunMeter(nowMs);
        const w = (m.pct * 100).toFixed(0) + '%';
        if (w !== stunMeterW) { stunMeterW = w; ui.enemyStun.style.width = w; }
        if (m.full !== stunMeterFull) { stunMeterFull = m.full; ui.enemyStunWrap.classList.toggle('full', m.full); ui.enemyStunLabel.textContent = m.full ? 'STUNNED!' : m.recovering ? 'STUN (recovering)' : 'STUN'; }
    }
    let patCheckpoint = false;
    let patEvadeLog = [];
    let patStunning = false, patLastStunAt = 0, patReward = null;
    // V9.30: comic speech bubble above a character's head (tail points down at (x, tipY)).
    function drawSpeechBubble(c, x, tipY, text, age, shiftX = 0) {
        // V10.43: per Scarlett - the pink double-line border read wrong, dropped entirely; bubble
        // sized down 20% across the board (font, padding, height, corner cut, star size/offset).
        // Border is now a plain dark-ink line instead, matching the fill rather than standing out.
        const pop = Math.min(1, age / 160);
        if (pop <= 0) return;
        try { document.fonts?.load('italic 600 24px "Cormorant Garamond"'); } catch (e) {}
        c.save();
        c.font = 'italic 600 27px "Cormorant Garamond", Georgia, serif';
        const big = Math.max(1, (window.ggTextScale?.() || 1));   // V11.90: the bubble grows with the Text size setting
        const w = Math.min(big > 1 ? COMBAT_W - 32 : 544, c.measureText(text).width + 72), h = 56 * big, k = 11;
        const by = tipY - 18 - h, clear = big > 1 && by < 175;   // a big bubble this high up would slide under the health panels, so keep it between them
        const bx = Math.max(clear ? 300 : 16, Math.min(COMBAT_W - w - (clear ? 335 : 16), x + shiftX - w / 2));
        const baseL = Math.max(bx + 24, Math.min(bx + w - 56, x - 11));
        c.translate(x, tipY); c.scale(.85 + .15 * pop, .85 + .15 * pop); c.translate(-x, -tipY);
        c.globalAlpha = pop;
        const shape = (ins) => {
            const l = bx + ins, r = bx + w - ins, t = by + ins, b = by + h - ins, kk = Math.max(2, k - ins);
            c.beginPath();
            // V10.60: per Scarlett - dropped the tail/pointer that used to run from the bubble
            // down to her (the "line" she disliked in screenshots). Plain rounded card now, no
            // line connecting it to the speaker.
            c.moveTo(l + kk, t); c.lineTo(r - kk, t); c.lineTo(r, t + kk); c.lineTo(r, b - kk); c.lineTo(r - kk, b);
            c.lineTo(l + kk, b); c.lineTo(l, b - kk); c.lineTo(l, t + kk); c.closePath();
        };
        c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 10; c.shadowOffsetY = 3;
        shape(0); c.fillStyle = '#12061a'; c.fill();
        c.shadowColor = 'transparent';
        c.lineJoin = 'miter'; c.strokeStyle = '#3a2440'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#ef87aa'; c.font = '700 13px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('\u2726', bx + 16, by + h / 2); c.fillText('\u2726', bx + w - 16, by + h / 2);
        c.font = 'italic 600 27px "Cormorant Garamond", Georgia, serif'; c.fillStyle = '#ffe9f1';
        c.fillText(text, bx + w / 2, by + h / 2 + 2);
        c.restore();
    }

    const warmUpTitleImg = new Image(); warmUpTitleImg.src = 'assets/tutorial/warm-up-title.webp?v=12350';
    let lastCountPhase = -1;
    // V11.55: how long the 3-2-1-FIGHT lasts. Every fight now uses the same four beats of ZOMBIE_COUNTDOWN_PHASE_MS (V11.85); a foe CAN still supply its own length (foe.countdownMs)
    // and the times the 3, 2, 1 and FIGHT appear (foe.countdownBeats, ms from the start of the count).
    function introTotalMs() { return foe?.countdownMs || foe?.countdownTotalMs || ZOMBIE_INTRO_TOTAL_MS; }   // V11.60: Sophia uses countdownMs, Devil's Fingers countdownTotalMs
    function drawZombieCountdown(c, nowMs) {
        if (prefightHold) return;
        if (!zombieIntroActive) { lastCountPhase = -1; return; }
        if (foeIntroPending && foe) {   // V10.95: first frame on screen - NOW she starts talking, then the 3-2-1
            zombieIntroStart = nowMs + foeIntroPending; zombieIntroEndAt = zombieIntroStart + introTotalMs();
            foeIntroPending = 0; foe.beginIntro?.(fnow(nowMs));
        }
        if (nowMs < zombieIntroStart) return;   // V10.95: Sophia is still saying her intro line
        const elapsed = Math.max(0, nowMs - zombieIntroStart);
        foe?.countdownTick?.(fnow(nowMs), elapsed);   // V11.55: Sophia's clip follows the count
        const beats = foe?.countdownBeats;
        const phase = beats ? Math.min(3, beats.filter(b => elapsed >= b).length - 1) : Math.min(3, Math.floor(elapsed / ZOMBIE_COUNTDOWN_PHASE_MS));
        const word = phase === 3 ? S.combatTutorial?.countdownWord?.() : '';   // V10.88: the warm-up ends the count on WARM-UP, not FIGHT
        if (phase !== lastCountPhase) { lastCountPhase = phase; playSfx(phase === 3 ? (word ? 'round-ok' : 'fight-shout') : 'countdown-tick', .9); }   // one tick per number, a shout on FIGHT
        const phaseT = beats ? Math.min(1, (elapsed - beats[phase]) / (((beats[phase + 1] ?? introTotalMs())) - beats[phase])) : (elapsed % ZOMBIE_COUNTDOWN_PHASE_MS) / ZOMBIE_COUNTDOWN_PHASE_MS;
        const img = phase === 0 ? zombieCountdownFrames[3]
            : phase === 1 ? zombieCountdownFrames[2]
            : phase === 2 ? zombieCountdownFrames[1]
            : zombieCountdownFrames.fight;
        if (word) {   // big glowing title in the same spot, the same pink glow as the countdown pictures
            const pulse = 1 + Math.sin(phaseT * Math.PI) * .07;
            c.save();
            c.translate(COMBAT_W / 2, COMBAT_H / 2 - 50); c.scale(pulse, pulse);
            // V11.20: Scarlett's own WARM UP lettering (assets/tutorial/warm-up-title.webp) replaces the typed word
            if (warmUpTitleImg.complete && warmUpTitleImg.naturalWidth) {
                const w = Math.min(540, COMBAT_W * .5), h = w * warmUpTitleImg.naturalHeight / warmUpTitleImg.naturalWidth;
                c.shadowColor = 'rgba(239,135,170,.55)'; c.shadowBlur = 18;
                c.drawImage(warmUpTitleImg, -w / 2, -h / 2, w, h);
            }
            c.restore();
            return;
        }
        if (!img || !img.complete || !img.naturalWidth || !img.naturalHeight) return;
        const isFight = phase === 3;
        const pulse = isFight ? 1 + Math.sin(phaseT * Math.PI) * .07 : .96 + Math.sin(phaseT * Math.PI) * .04;
        const maxW = isFight ? 560 : 240;
        const maxH = isFight ? 220 : 210;
        const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight) * pulse;
        const w = img.naturalWidth * scale;
        const h = img.naturalHeight * scale;
        c.save();
        c.globalAlpha = isFight ? 1 : .96;
        c.shadowColor = 'rgba(239,135,170,.65)';
        c.shadowBlur = isFight ? 24 : 14;
        const [cx, cy] = foe?.countdownAt || [COMBAT_W / 2, COMBAT_H / 2 - 50];   // V12.11: with two goths on screen the 3-2-1-FIGHT sits above Olly instead, so it covers neither of them
        c.translate(cx, cy);
        c.drawImage(img, -w / 2, -h / 2, w, h);
        c.restore();
    }

    function drawCombat() {
        syncHiRes(ui.combatCanvas, cctx, COMBAT_W, COMBAT_H);
        let zoomed = false;
        // V10.46: the half-health camera push was cut per Scarlett - the beat is currently too short for a
        // zoom to read well. Re-enable once the stage2 beat's own timing is settled (see PAT_STAGE2_SEG).
        // if (isBoss && zombieCombatState === 'stage2') {   // V9.36: half-health beat: the camera pushes in on Patricia, then eases back
        //     const e = gnow() - zombieCombatStateStart, up = Math.min(1, e / 600), down = Math.min(1, (PAT_STAGE2_MS - e) / 450);
        //     const z = 1 + .15 * Math.sin(Math.max(0, Math.min(up, down)) * Math.PI / 2);
        //     if (z > 1.002) { zoomed = true; cctx.save(); const cx = Math.max(300, Math.min(COMBAT_W - 300, zombieCombatX)), cy = 420; cctx.translate(cx, cy); cctx.scale(z, z); cctx.translate(-cx, -cy); }
        // }
        const cam = mode === 'combat' ? foe?.camera?.(fnow(gnow())) : null;   // V12.13: a boss can bring the picture closer for a moment (Ginger, at half health). Patricia's own zoom above stays switched off
        if (cam) { zoomed = true; const cx = Math.max(COMBAT_W / 2 / cam.z, Math.min(COMBAT_W - COMBAT_W / 2 / cam.z, COMBAT_W / 2 + (cam.x - COMBAT_W / 2) * Math.min(1, (cam.z - 1) * 6))), cy = Math.max(COMBAT_H / 2 / cam.z, Math.min(COMBAT_H - COMBAT_H / 2 / cam.z, cam.y)); cctx.save(); cctx.translate(COMBAT_W / 2, COMBAT_H / 2); cctx.scale(cam.z, cam.z); cctx.translate(-cx, -cy); }
        drawCombatBackground(cctx);
        foe?.drawBackdrop?.(cctx, fnow(gnow()));   // V12.13: her arena can change behind her
        if (foe?.backdropDim) { cctx.fillStyle = `rgba(12,6,30,${foe.backdropDim})`; cctx.fillRect(0, 0, COMBAT_W, COMBAT_H); }   // V12.06: a bright arena can be turned down a little behind an enemy (Ice Goth); she, Olly and the rings are drawn after this, at full strength
        const shakeNow = performance.now();
        if (shakeNow < shakeUntil) {   // screen shake: the whole arena jolts, then settles
            const p = 1 - (shakeNow - shakeStart) / Math.max(1, shakeUntil - shakeStart);
            cctx.save(); cctx.translate(Math.sin(shakeNow / 21) * shakeMag * p, Math.cos(shakeNow / 17) * shakeMag * .6 * p);
            drawCombatInner();
            cctx.restore();
        } else drawCombatInner();
        if (zoomed) cctx.restore();
        {   // V11.30: effects on top of the finished arena
            const nowFx = gnow(), fy = CHAIN_FLOOR_Y + (isBoss ? PAT_FLOOR_SHIFT : foe?.floorShift || 0);
            fx.combat(cctx, { noPetals: isPatriciaFight(), now: nowFx, floorY: fy, reflect: !LV, hurtUntil: playerHurtUntil, lights: [[player.x, fy - 130, 420, 1], [foe?.lightX?.() ?? zombieCombatX, fy - 130, 420, 1]] });
        }
    }
    function drawCombatInner() {
        const shift = isBoss ? PAT_FLOOR_SHIFT : foe?.floorShift || 0;   // V12.13: any boss can stand both fighters lower in her arena
        if (shift) { cctx.save(); cctx.translate(0, shift); }
        drawCombatInner2();
        if (shift) cctx.restore();
    }
    function drawCombatInner2() {

        const enemyX = zombieCombatX;
        const enemyY = COMBAT_GROUND_Y;
        const nowMs = gnow();
        const enemyType = target?.type || (isBoss ? 'chain' : 'shambler');

        if (combatAnimationUntil && nowMs >= combatAnimationUntil && combatAnimationState !== 'idle') {
            if (combatAnimationState === 'ko') {
                // Hold the final KO frame until the knockout flow moves to the
                // checkpoint/death screen.
                combatAnimationUntil = 0;
            } else if (combatAnimationState !== 'jump' || !jumping) {
                combatAnimationState = 'idle';
                combatAnimationUntil = 0;
            }
        }

        const anim = getCombatAnimationFrame(nowMs);
        const renderHurt = playerHurtUntil > nowMs;

        // V10.71: Level 2 only - a soft shadow on the grass under Olly and the Chain Goth. The forest
        // floor has no hard edges to "stand" on (Level 1 has its stone tiles), so without one they read
        // as floating and flat against the busy background.
        if (!LV && !isBoss && fxOn()) {   // V11.30: Level 1 stones get soft shadows too
            if (!foe?.hidesOlly()) { const up = Math.min(1, Math.abs(jumpOffset) / 220); groundShadow(cctx, player.x, CHAIN_FLOOR_Y - 4, 105 - 40 * up, .6 - .35 * up); }
            if (!zombieDeathStarted) groundShadow(cctx, enemyX, CHAIN_FLOOR_Y - 4, 120, .6);
        }
        if (LV && !isBoss) {
            const shadow = (sx, w, a) => {
                const g = cctx.createRadialGradient(sx, 0, 0, sx, 0, w);
                g.addColorStop(0, `rgba(0,8,6,${a})`); g.addColorStop(1, 'rgba(0,8,6,0)');
                cctx.save(); cctx.translate(0, CHAIN_FLOOR_Y - 4); cctx.scale(1, .2); cctx.fillStyle = g;
                cctx.beginPath(); cctx.arc(sx, 0, w, 0, Math.PI * 2); cctx.fill(); cctx.restore();
            };
            if (!foe?.hidesOlly() || foe?.ollyAlpha?.(fnow(nowMs)) > 0) { const up = Math.min(1, Math.abs(jumpOffset) / 220); shadow(player.x, 110 - 40 * up, .75 - .4 * up); }
            if (enemyType === 'chain' && !zombieDeathStarted) shadow(enemyX, 125, .75);
        }

        foe?.drawUnder?.(cctx, fnow(nowMs));   // V12.13: things on the floor, under both of them (Ginger's puddles and shadows)

        // V9.97: draw the zombie goth BEHIND Olly so the player character stays visible.
        // Boss fights (Patricia, Chain Goth) and Level-2 foes handle their own layering.
        if (!isBoss && !foe) {
            drawZombieCombat(cctx, enemyX, enemyY, nowMs);
        }

        // V10.88: while the veil is on, Olly himself glows (a soft lavender outline that breathes),
        // so it's obvious at a glance that he can't be hurt.
        const veilOn = nowMs < veilUntil;
        if (veilOn) { cctx.save(); cctx.shadowColor = 'rgba(205,175,255,.95)'; cctx.shadowBlur = 22 + 10 * Math.sin(nowMs / 160); }
        // V10.99: per Scarlett - a crouched Olly "gets lost behind her". Patricia is drawn after Olly, so she covered him; while he's
        // crouched in her fight he is now drawn after her (in front), so he's always visible.
        const ollyLate = isBoss && !drinkAnim && anim?.state === 'crouch';
        const drawOllyNow = () => {
            if (drinkAnim) drawOllyDrink(cctx, player.x, player.y, nowMs);
            else if (isBoss) {   // V9.30: Olly is smaller next to Patricia (scaled around his feet)
                const fy = player.y + OLLY_DRAW_FOOT_OFFSET + 20, k = PAT_OLLY_SCALE;
                cctx.save(); cctx.translate(player.x, fy); cctx.scale(k, k); cctx.translate(-player.x, -fy);
                drawOllyWorldCombat(cctx, player.x, player.y, anim, nowMs / 1000, renderHurt, jumpOffset);
                cctx.restore();
            }
            else if (!foe?.hidesOlly() || foe?.ollyAlpha?.(fnow(nowMs)) > 0) {   // V11.22: Sophia's after-fight scene cross-fades Olly between his poses (foe.ollyAlpha 0..1)
                const oa = foe?.ollyAlpha ? foe.ollyAlpha(fnow(nowMs)) : 1;   // 1 = fully drawn, 0 = hidden
                const os = foe?.ollyScale ? foe.ollyScale(fnow(nowMs)) : 1;   // V11.55: Devil's Fingers' grab shrinks him to the clip's Olly size while they swap
                const fy2 = player.y + OLLY_DRAW_FOOT_OFFSET + 20;
                const down = foe?.ollyNudge || 0; if (down) { cctx.save(); cctx.translate(0, down); }   // V12.13: a small drop so his soles meet her floor line
                if (oa < 1 || os !== 1) { cctx.save(); cctx.globalAlpha *= oa; if (os !== 1) { cctx.translate(player.x, fy2); cctx.scale(os, os); cctx.translate(-player.x, -fy2); } }
                drawOllyWorldCombat(cctx, player.x, player.y, anim, nowMs / 1000, renderHurt, jumpOffset);
                if (oa < 1 || os !== 1) cctx.restore();
                if (down) cctx.restore();
            }   // V9.96: hidden while Devil's Fingers' grab clip (which has him in it) plays
        };
        if (!ollyLate) drawOllyNow();
        if (veilOn) cctx.restore();
        // V10.88: the countdowns over Olly's head stack one above the other, same size and style, so the
        // veil timer and the "Out of breath" timer never sit on top of each other.
        const timers = [];
        if (veilOn) timers.push({ text: `Veil ${(Math.max(0, veilUntil - nowMs) / 1000).toFixed(1)}s`, color: '#e4d4ff' });
        if (nowMs < attackCooldownUntil && !playerDeathTriggered) timers.push({ text: `Out of breath ${((attackCooldownUntil - nowMs) / 1000).toFixed(1)}s`, color: '#ffd9e6' });   // V9.19: make the punch rest impossible to miss
        { const gn = gnow(); if (gn < heavyTooEarlyUntil && gn < heavyAttackCooldownUntil && !playerDeathTriggered) timers.push({ text: `Heavy attack ${((heavyAttackCooldownUntil - gn) / 1000).toFixed(1)}s`, color: '#ffcf9e' }); }   // V11.86: only shown after pressing Heavy too early
        { const tm = playerDeathTriggered ? null : foe?.ollyTimer?.(fnow(nowMs)); if (tm) timers.push(tm); }   // V12.13: 'Smitten'
        timers.forEach((tm, i) => {
            cctx.save(); cctx.textAlign = 'center'; cctx.font = '700 24px system-ui, sans-serif';
            cctx.lineWidth = 5; cctx.strokeStyle = 'rgba(10,6,14,.85)'; cctx.fillStyle = tm.color;
            const tx = player.x, big = Math.max(1, window.ggTextScale?.() || 1), ty = player.y - 320 + (big - 1) * 170 + jumpOffset - i * (big > 1 ? 28 * big : 32);   // V11.90: bigger words sit closer to his head, clear of the HUD
            cctx.strokeText(tm.text, tx, ty); cctx.fillText(tm.text, tx, ty);
            cctx.restore();
        });
        if (!isBoss && target?.type === 'shambler' && !zombieIntroActive) {
            const heavyRing = zombieCombatAttackType === 'heavyKick';
            const ringKind = heavyRing ? 'red' : 'pink', ringR = heavyRing ? 235 : 165, ringY = COMBAT_GROUND_Y + RING_FLOOR_OFFSET;
            if (zombieCombatState === 'windup')
                drawAttackRing(cctx, enemyX, ringY, ringR, ringKind, (nowMs - zombieCombatStateStart) / (heavyRing ? BITE_WINDUP_MS : S.clawWindup()), false, nowMs, heavyRing ? BITE_WINDUP_MS : S.clawWindup());   // V10.96: tutorial's pink ring stays up longer
            else if (zombieCombatState === 'claw' || zombieCombatState === 'heavyKick')
                drawAttackRing(cctx, enemyX, ringY, ringR, ringKind, 1, true, nowMs);
        }
        if (foe) { foe.draw(cctx, fnow(nowMs)); drawFoeFrost(cctx, nowMs); foe.drawOver(cctx, fnow(nowMs)); fightBow.draw(cctx); }   // V9.96 (V10.95: fnow = the foe's own clock, which stops while she's frozen by fairy dust)
        // V9.97: zombie goth was drawn earlier (behind Olly); boss/foe draws here (they handle their own layering)
        else if (isBoss) drawZombieCombat(cctx, enemyX, enemyY, nowMs);
        if (ollyLate) {   // V10.99: crouched Olly in front of her (with the veil glow if it's on)
            if (veilOn) { cctx.save(); cctx.shadowColor = 'rgba(205,175,255,.95)'; cctx.shadowBlur = 22 + 10 * Math.sin(nowMs / 160); }
            drawOllyNow();
            if (veilOn) cctx.restore();
        }
        drawRuneFx(cctx, nowMs);
        drawHornFx(cctx, nowMs);   // V11.85: the flying horn
        if (veilOn) drawVeilCover(cctx, player.x, player.y + jumpOffset + OLLY_DRAW_FOOT_OFFSET, nowMs, veilUntil - nowMs);   // 22 Dec: the visible Moth-Eaten Veil
        if (foe?.stunMeter) updateFoeStunMeter(fnow(nowMs));
        drawZombieCountdown(cctx, nowMs);

        // (Olly's HP now lives in the HTML HUD top-left, so the old canvas panel is gone.)

        // Readable but not boring attack telegraph. It sits high enough to avoid
        // covering either fighter and pulses only during the wind-up.
        // (The old "ATTACK INCOMING" banner is replaced by the floor rings.)

        updateComboHud(nowMs);
    }

    // Olly's punch meter lives in his HUD (next to HP): 3 pips fill, then a 5s cooldown.
    let comboHudKey = '';
    function updateComboHud(nowMs) {
        const el = document.getElementById('combo-hud');
        if (!el) return;
        const cooling = nowMs < attackCooldownUntil;
        const secs = cooling ? Math.ceil((attackCooldownUntil - nowMs) / 100) / 10 : 0;
        const shown = (!cooling && nowMs - lastAttackAt > COMBO_WINDOW_MS) ? 0 : comboCount;   // V11.84: pips clear once the combo has run out, not only on the next swing
        const key = (cooling ? 'c' + secs : 'n' + shown) + (mode === 'combat' ? 'm' : 'x');
        if (key === comboHudKey) return;
        comboHudKey = key;
        el.style.display = mode === 'combat' ? 'flex' : 'none';
        el.classList.toggle('tired', cooling);
        el.querySelectorAll('.combo-pips i').forEach((pip, i) => pip.classList.toggle('on', !cooling && i < shown));
        el.querySelector('#combo-text').textContent = cooling ? `Resting ${secs.toFixed(1)}s` : 'Combo';
    }

    // 22 Dec: the Moth-Eaten Veil is now something you can SEE: a pale lavender gauze that wraps round Olly like a cloak of netting, with ragged moth-holes
    // you can see him through, a bright rim that breathes, a band of light that sweeps across it every second, and sparkles drifting round it.
    // In its last 2 seconds it flickers faster so you know it is about to give out. Everything here is drawn by code (no art needed).
    const VEIL_HOLES = [[-.45, -.55, .17], [.35, -.2, .13], [-.2, .15, .11], [.5, .45, .15], [-.5, .5, .1], [.05, -.8, .09], [.15, .75, .12]];   // [x, y, size] as fractions of the veil's width/height
    function drawVeilCover(c, x, footY, nowMs, leftMs) {
        const rx = crouching ? 120 : 112, ry = crouching ? 118 : 178, cy = footY - ry + 8;
        const warn = leftMs < 2000 ? (Math.sin(nowMs / 55) > 0 ? .45 : 1) : 1;   // the flicker in the last 2 s
        const breathe = .75 + .25 * Math.sin(nowMs / 190);
        c.save(); c.translate(x, cy);
        const gauze = new Path2D();
        // the cloth's edge is wavy and torn (a ragged hem at the bottom), not a clean oval; the holes are jagged too
        for (let i = 0; i <= 48; i++) {
            const a = i / 48 * Math.PI * 2, low = Math.sin(a) > 0 ? Math.sin(a) : 0;   // low = how far round the bottom half we are
            const r = 1 + .035 * Math.sin(a * 7 + nowMs / 500) + low * .05 * Math.sin(a * 19 + nowMs / 260 + i);
            gauze[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * r, Math.sin(a) * ry * r);
        }
        gauze.closePath();
        VEIL_HOLES.forEach(([hx, hy, hs], n) => {
            const dx = Math.sin(nowMs / 900 + hx * 9) * 4, dy = Math.cos(nowMs / 1100 + hy * 7) * 4;
            for (let k = 0; k < 9; k++) { const an = k / 9 * Math.PI * 2, rr = hs * (k % 2 ? .6 : 1.05) * (.8 + .4 * ((k * 5 + n * 3) % 4) / 3); gauze[k ? 'lineTo' : 'moveTo'](hx * rx + dx + Math.cos(an) * rr * rx, hy * ry + dy + Math.sin(an) * rr * ry * .85); }
            gauze.closePath();
        });
        c.globalAlpha = warn;
        const g = c.createRadialGradient(0, 0, ry * .15, 0, 0, ry);   // nearly clear in the middle, milky at the edge
        g.addColorStop(0, 'rgba(215,190,255,.10)'); g.addColorStop(.7, 'rgba(205,175,255,.30)'); g.addColorStop(1, 'rgba(235,215,255,.55)');
        c.fillStyle = g; c.fill(gauze, 'evenodd');
        c.save(); c.clip(gauze, 'evenodd');   // the sweeping band of light, clipped to the gauze
        const sweep = ((nowMs / 1100) % 1) * (rx * 2.6) - rx * 1.3;
        const sg = c.createLinearGradient(sweep - 50, -ry, sweep + 50, ry);
        sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        c.globalCompositeOperation = 'lighter'; c.fillStyle = sg; c.fillRect(-rx - 60, -ry - 10, rx * 2 + 120, ry * 2 + 20);
        c.restore();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = `rgba(225,200,255,${.55 * breathe})`; c.lineWidth = 3.5; c.shadowColor = 'rgba(205,175,255,1)'; c.shadowBlur = 16;
        c.stroke(gauze);   // the bright, breathing rim (and the edges of the holes)
        c.shadowBlur = 0;
        for (let i = 0; i < 16; i++) {   // sparkles twinkling round and across the veil
            const a = nowMs / (1700 + (i % 5) * 230) + i * 2.4, rr = .55 + .5 * ((i * .37) % 1), tw = .5 + .5 * Math.sin(nowMs / 90 + i * 5);
            const px = Math.cos(a) * rx * rr, py = Math.sin(a * 1.3) * ry * rr, sz = 3 + 4 * tw;
            c.fillStyle = `rgba(255,245,255,${.9 * tw})`; c.beginPath();
            for (let k = 0; k < 8; k++) { const r2 = k % 2 ? sz * .3 : sz, an = k * Math.PI / 4; c.lineTo(px + Math.cos(an) * r2, py + Math.sin(an) * r2); }
            c.closePath(); c.fill();
        }
        c.restore();
    }

    function drawOllyWorldCombat(c, px, py, anim, t, hurt, offsetY=0) {
        c.save();
        const visualY = py + offsetY + (anim?.visualOffsetY || 0) + OLLY_DRAW_FOOT_OFFSET;

        let drawX = px;
        if (anim?.state === 'ko') {
            const elapsed = nowForReaction(gnow(), combatAnimationStart);
            const p = Math.max(0, Math.min(1, elapsed / OLLY_KO_TOTAL_MS));
            drawX += playerHurtDirection * 18 * Math.min(1, p * 1.4);
            c.translate(drawX, visualY);
        } else if (hurt) {
            const elapsed = nowForReaction(gnow(), playerHurtStart);
            const p = Math.max(0, Math.min(1, elapsed / OLLY_HURT_TOTAL_MS));
            const recoil = playerHurtDirection * 16 * (1 - p);
            const shake = Math.sin(gnow() / 28) * 3.5 * (1 - p);
            drawX += recoil + shake;
            c.translate(drawX, visualY);
        } else {
            c.translate(drawX, visualY);
        }
        // Keep the shadow on the actual combat floor, separate from the animation pose.
        const glowBlur = c.shadowBlur; c.shadowBlur = 0;   // V10.88: the veil glow is for Olly, not his floor shadow
        c.fillStyle = SH(.28);
        c.beginPath();
        c.ellipse(0, 20 - offsetY, 46, 10, 0, 0, Math.PI * 2);
        c.fill();
        c.shadowBlur = glowBlur;
        // V11.65: acid delirium - Olly leans and shuffles dizzily (the floor shadow above stays put), and gets spiral eyes (drawn below)
        const trip = foe?.acidTrip ? foe.acidTrip(fnow(gnow())) : 0;   // 0 = clear-headed, up to 1 = fully tripping
        if (trip > 0 && anim?.state !== 'ko') { const sw = acidSway(gnow(), trip); c.translate(sw.shift, 0); c.rotate(sw.tilt); }
        const img = anim?.img;
        if (img && img.complete && img.naturalWidth) {
            const dir = anim.drawDir || combatFacing;
            let finalW, finalH;
            if (anim.kScale) {
                finalW = img.naturalWidth * anim.kScale;
                finalH = img.naturalHeight * anim.kScale;
            } else if (anim.targetWidth) {
                const naturalScale = anim.targetWidth / img.naturalWidth;
                finalW = anim.targetWidth;
                finalH = img.naturalHeight * naturalScale;
            } else {
                const targetH = anim.height || OLLY_IDLE_HEIGHT;
                const naturalScale = targetH / img.naturalHeight;
                finalW = img.naturalWidth * naturalScale;
                finalH = targetH;
            }
            c.save();
            c.translate((anim?.shiftX || 0) * (dir === 'left' ? -1 : 1), anim?.feetNudge || 0);   // V10.4: nudges the pose only, shadow stays pinned
            c.scale(dir === 'left' ? -1 : 1, 1);
            if (anim.crouchSlices) {
                // V10.99: per Scarlett - at the right crouch height he looked "shrunk rather than lowered" (the whole picture was
                // scaled down, so his head and body got smaller). Now the top part (head, arms, chest) is drawn at close to his
                // standing size, and only the legs are squashed, so he reads as bent at the knees. The total height is the same
                // as before, so the spray still passes over his head.
                const nh = img.naturalHeight, nw = img.naturalWidth;
                const split = Math.round(nh * .52);   // roughly his waist
                const kx = .37;                        // head/torso scale (standing is about .43 on this art)
                const upH = split * kx, lowH = finalH - upH;
                const wUp = nw * kx;
                c.drawImage(img, 0, 0, nw, split, -wUp / 2, -finalH, wUp, upH + 1);
                c.drawImage(img, 0, split, nw, nh - split, -wUp / 2, -lowH, wUp, lowH);
                if (trip > 0) drawAcidEyes(c, img, -wUp / 2, -finalH, wUp, nh * kx, trip, gnow());   // V11.65: his head is the top slice, so measure from there
            } else {
                c.drawImage(img, -finalW / 2, -finalH, finalW, finalH);
                if (trip > 0 && anim.state !== 'ko') drawAcidEyes(c, img, -finalW / 2, -finalH, finalW, finalH, trip, gnow());   // V11.65: spiral eyes
            }
            c.restore();
        }
        c.restore();
    }

    function nowForReaction(nowMs, startMs) {
        return Math.max(0, nowMs - startMs);
    }

    function startCombat(bossFight, resume = false) {
        loadCombatAssets([target?.type]);
        loadDrinkFrames();   // V11.93: fetched as the fight starts, so the drink (and the after-fight tea) is ready when needed
        // V12.34 (Scarlett, 2 Jan): a playlist picked at the DJ booth keeps playing through Level 3's fights, Arabella's included. No pick = the normal fight music.
        if (L3 && djPlaylist()) playMusic('map');
        else playMusic(target?.music || (bossFight || target?.boss ? 'boss' : 'fight'));   // V10.91: a boss with her own song (Sophia) uses it   // V9.30: Patricia gets her own track (PatriciaBoss.mp3); falls back to the fight music until it exists
        preloadSfx(['punch-1', 'punch-2', 'punch-3', 'goth-pain', ...GOTH_HURT_SFX, 'olly-hurt', 'olly-hurt-heavy', 'olly-ko', 'olly-thud', 'olly-attack', 'olly-heavy-attack', 'olly-jump', 'olly-land', 'olly-dodge-grunt', 'chain-clatter', 'chain-drop', 'chain-rattle', 'chain-spin', 'chain-impact', 'chain-impact-spin', 'breath-recovery', 'countdown-tick', 'fight-shout', 'zombie-death', 'pickup', 'interact', 'tutorial', 'olly-ko']);
        if (!retryingFight) veilBeforeFight = veilCharges;   // V11.22: remember the veil count at the FIRST start of a fight (a Try Again start must not overwrite it)
        isBoss = bossFight;
        if (target?.arena) combatBackgroundImage.src = target.arena;   // Level 4: each enemy has her own arena (bright side / corrupted side)
        mode = 'combat';
        combatMax = bossFight ? PAT_HP : (target?.maxHp || 50);
        combatHp = combatMax;
        resetCombatVisual();
        foe = (!bossFight && target?.foe) ? createFoe(target.foe, foeApi) : null;   // V9.96
        fightBow.listen(!!(foe && inventory.bow));   // 25 Dec: Olly's bow works in every fight once he has it
        tuning.enter(bossFight ? 'patricia' : foe ? target.foe : target?.type === 'chain' && LV ? 'chain2' : target?.type, target?.name, gnow());   // fight tuning panel: which enemy's sliders apply
        if (bossFight) initPatricia(resume);
        if (!bossFight && (target?.type === 'shambler' || target?.type === 'chain' || foe)) {
            const introStart = gnow();
            setZombieIntroNew(target?.type === 'shambler' && (zombieIntroMode === 'new' || (zombieIntroMode === 'random' && Math.random() < .5)));   // V9.40
            zombieCombatX = COMBAT_W - 320;
            zombieIntroActive = true;
            zombieIntroStart = introStart;
            zombieIntroEndAt = introStart + introTotalMs();
            zombieCombatState = 'intro';
            zombieCombatStateStart = introStart;
            zombieCombatNextDecision = Infinity;
            enemyAttackPhase = 'intro';
            chainPatternStep = 0;
            chainSpinHitsDone = 0;
            chainSlamHitSound = false;
            chainHurtHeavy = false;
            chainSparks = [];
            chainLastFrameKey = '';
            chainLastPack = '';
            chainLastIndex = -1;
            chainStunHits = 0;
            chainStunLastHit = -1e9;
        }
        if (foe) {
            foe.start(gnow());
            clearFoeFreeze(); setEnemyHudVisible(true);
            if (target?.deathCutscene) preloadCutscene(target.deathCutscene);   // V11.02
            // V10.95: a boss with a spoken intro (Sophia) holds the 3-2-1 back until she's said her piece -
            // except on a half-health retry, which goes straight to the countdown like Patricia's
            if (foeResumeHalf) foe.resumeHalf?.(gnow());
            const pre = foeResumeHalf ? 0 : (foe.preIntroMs || 0);
            foeIntroPending = 0;
            if (pre) { zombieIntroStart = zombieIntroEndAt = Infinity; foeIntroPending = pre; }   // the clock starts on the first frame actually drawn (her art can take a moment to load)
        }
        S.combatTutorial.start();   // V10.68: only does anything in the first Zombie Goth fight
        unlockControl('attack', 'dodge');   // V10.70: the first fight introduces punch and dodge (Settings > Controls lists them from now on)
        ui.combatName.textContent = bossFight ? 'PATRICIA • THE CLASSIC GOTH' : target?.name || 'ZOMBIE GOTH';
        try {   // V9.34: a marker at 50% on Patricia's bar so the half-health point is visible
            const bar = ui.enemyHp.parentElement; bar.style.position = 'relative'; bar.classList.remove('pat-enraged', 'charging', 'low'); bar.classList.toggle('battery', !!foe?.batteryBar); ui.enemyHp.style.background = '';
            bar.querySelectorAll('.pat-half-tick').forEach(n => n.remove());
            if (bossFight && !resume) { const t = document.createElement('div'); t.className = 'pat-half-tick'; t.style.cssText = 'position:absolute;left:50%;top:-2px;bottom:-2px;width:3px;margin-left:-1px;background:#fff;box-shadow:0 0 6px #fff;pointer-events:none;z-index:2'; bar.appendChild(t); }
            else if (bossFight && resume) { ui.enemyHp.style.background = 'linear-gradient(90deg,#8e1230,#ff3d6e)'; }
        } catch (e) {}
        ui.enemyHp.style.width = (combatHp / combatMax * 100) + '%';
        ui.enemyStunWrap.classList.toggle('hidden', !(bossFight || target?.type === 'chain' || foe?.stunMeter));   // 23 Dec: Sophia has a stun bar too
        ui.enemyStun.style.width = '0%'; stunMeterW = ''; stunMeterFull = null;
        ui.enemyStunWrap.classList.remove('full');
        ui.enemyStunLabel.textContent = 'STUN';
        ui.enemyHpText.textContent = `${combatHp} / ${combatMax}`;
        ui.combatStatus.textContent =
            (target?.type === 'chain' && !LV)
                ? 'The Chain Goth is quick. Defeat both Level 1 Goths to unlock Heavy Attack. Make it count.'
                : (bossFight ? (resume ? 'Patricia is on her second wind. GET READY...' : 'Patricia is waiting.') : 'GET READY...');
        ui.combat.classList.remove('hidden');
        clearInterval(enemyTimer);
        enemyTimer = null;
        cancelAnimationFrame(combatRaf);
        combatLastFrame = gnow();
        const loop = () => {
            if (mode !== 'combat')
                return;
            tickSlowMo();   // V10.75: tutorial slow motion (does nothing at normal speed)
            const t = gnow();
            if (pendingTutorial && performance.now() >= pendingTutorial.at) {
                const kind = pendingTutorial.kind; pendingTutorial = null;
                if (!playerDeathTriggered && !zombieDeathStarted) showRingTutorial(kind, () => { held.up = held.down = held.left = held.right = false; });
                else { window.__ggTutorialOpen = false; releaseTutorialHold(); }
            }
            const dt = Math.min(.033, (t - combatLastFrame) / 1000 || 0);
            combatLastFrame = t;
            updatePrefight(t);
            updateCombatMovement(dt);
            if (enemyLeaving) {   // walk off-screen after a KO
                zombieCombatX += enemyLeaving.dir * 150 * dt;
                zombieCombatWalkIndex += dt * 1000;
            }
            setLoopSfx('chain-drag', isChainFight() && zombieCombatState === 'chase' && !zombieIntroActive && !zombieDeathStarted && !playerDeathTriggered, .5);
            setLoopSfx('footsteps', (held.left !== held.right) && !jumping && !zombieIntroActive && !playerDeathTriggered && t >= dodgeUntil, .8);
            S.combatTutorial.update(dt, t);   // V10.68
            if (zombieIntroActive) ollyReader.reset(t, player.x);   // nothing he does before FIGHT! counts
            else ollyReader.update(t, dt, { x: player.x, enemyX: zombieCombatX, punchAt: lastAttackAt, dodgeAt: lastDodgeStart, jumpAt: lastJumpStart, crouching, tired: t < attackCooldownUntil });   // V11.99
            const edt = enemyFrameTime(t, dt);
            updateZombieAI(edt, t);
            updateChainAI(edt, t);
            updatePatriciaAI(edt, t);
            updateFoe(edt, t, dt);
            resolveCombatBodyCollision(t);
            resolveHeavyStrike(t);
            drawCombat();
            combatRaf = requestAnimationFrame(loop);
        };
        combatRaf = requestAnimationFrame(loop);
    }
    // Fight tuning panel (js/fight-tuning.js): the enemy lives on her own clock, which the sliders speed up or slow down.
    // Level 2 and 3 enemies read that clock through fnow(). Zombie Goth, Chain Goth and Patricia read the game clock, so for them
    // the start time of whatever they are doing is nudged instead, which comes to the same thing. At 100% this changes nothing.
    function enemyFrameTime(t, dt) {
        const hold = zombieIntroActive || zombieDeathStarted || playerDeathTriggered || !!enemyLeaving || foeFrozen(t) || zombieCombatState === 'stage2';
        const e = tuning.tick(t, dt, hold);
        if (e.gained && !foe) {
            const back = v => Math.min(t, v - e.gained);   // never later than now
            zombieCombatStateStart = back(zombieCombatStateStart);
            zombieCombatNextDecision -= e.gained;
            if (zombieCombatState === 'hit') { zombieHitReactionStart = back(zombieHitReactionStart); zombieHitStaggerUntil -= e.gained; }
            patShiftClock(back);
        }
        return isPatriciaFight() && zombieCombatState === 'lightning' ? e.dt : e.moveDt;   // her lightning uses frame time for its damage, which only the Damage slider may change
    }
    let lastGruntAt = 0;
    let pendingTutorial = null, chainSwipeAim = 1;
    let enemyLeaving = null;   // set when an enemy has knocked Olly out and is walking away
    function queueRingTutorial(kind) {   // the ring is drawn first, then the pop-up appears a moment later
        if (pendingTutorial || pausedAt || ringTutorialSeen(kind) || playerDeathTriggered || zombieDeathStarted) return;
        // Step 1: the ring appears and the fight freezes with it on screen for 1s. Step 2: 1s held still. Step 3: the pop-up.
        holdForTutorial(); window.__ggTutorialOpen = true;
        pendingTutorial = { kind, at: pausedAt + (kind === 'stun' ? 650 : 2000) };
        playSfx('tutorial', .8);   // so the freeze reads as intentional, not a crash
    }
    function combatAttack() {
        if (patReward) { patChestInteract(); return; }   // V9.42: after Patricia falls, attack / click = open the chest
        if (pausedAt) return;
        if (foe && mode === 'combat' && !zombieIntroActive && !playerDeathTriggered && foe.consumePunch?.(fnow(gnow()))) return;   // V9.96: mashing out of Devil's Fingers' grab
        if (mode !== 'combat' || zombieIntroActive || patFrozen() || foe?.holdsFight?.() || playerDeathTriggered)
            return;

        const nowMs = gnow();
        if (nowMs < playerStunUntil) return;   // V9.82: stunned by standing in the lightning zone too long
        if (foe?.blocks?.('punch', fnow(nowMs))) return;
        const free = foe?.freePunch?.(fnow(nowMs));   // true, or 'left' / 'right' when he punches something other than her
        if (free) {   // V12.13: Ginger's hammer rally: a real punch that never uses up his combo and cannot reach her
            if (nowMs - lastAttackAt < 334) return;
            combatFacing = typeof free === 'string' ? free : foe.punchFace?.() ?? (zombieCombatX < player.x ? 'left' : 'right'); lastAttackAt = nowMs; attackAnimUntil = nowMs + 334;   // V12.24: punchFace = he punches the way he is already facing
            combatAnimationState = 'punch'; combatAnimationStart = nowMs; combatAnimationUntil = nowMs + 334;
            foe.onPunch?.(fnow(nowMs));
            return;
        }
        if (nowMs < attackCooldownUntil) {
            const seconds = Math.ceil((attackCooldownUntil - nowMs) / 1000);
            ui.combatStatus.textContent = `⏳ Combo recovering. ${seconds}s.`;
            return;
        }

        // Universal punch cadence. Every enemy now obeys the same minimum
        // interval, so Zombie Goth cannot be click-spammed.
        if (nowMs - lastAttackAt < 334)
            return;

        const enemyX = zombieCombatX,
            enemyY = COMBAT_GROUND_Y,
            dx = enemyX - player.x,
            dy = enemyY - (player.y + jumpOffset);

        combatFacing = dx < 0 ? 'left' : 'right';
        if (nowMs - lastAttackAt > COMBO_WINDOW_MS) comboCount = 0;   // a pause resets the combo
        lastAttackAt = nowMs;
        if (nowMs - lastGruntAt > 1500) { lastGruntAt = nowMs; playSfx('olly-attack', .8); }   // effort grunt, not on every punch
        attackAnimUntil = nowMs + 334;
        combatAnimationState = 'punch';
        combatAnimationStart = nowMs;
        combatAnimationUntil = nowMs + 334;
        try { foe?.onPunch?.(fnow(nowMs)); } catch (e) {}   // 23 Dec: Arabella's runes and Evil Olly react to every real punch (the punch still plays and can still hit her)

        const horizontalDistance = Math.abs(dx);
        const verticalDistance = Math.abs(dy);
        const hit = isAIFight()
            ? horizontalDistance <= (isPatriciaFight() ? 260 : (isChainFight() ? 280 : foe ? foe.hitRange : 205)) && verticalDistance <= 105 && !patGone() && !patInvuln() && !foe?.untargetable(fnow(nowMs))
            : Math.hypot(dx, dy) <= 180;

        if (hit) {
            const stunBonus = (isPatriciaFight() && patStunning) || !!foe?.stunned?.(fnow(nowMs));   // V9.99: bonus damage when Patricia is stunned; 23 Dec: and when Sophia is
            const sneakBonus = !stunBonus && crouching;   // V10.46: landed a hit while still crouched (ducked an attack, then countered without standing up first) - per Scarlett, reward that with bonus damage, same idea as the stun bonus
            const damage = meleeDmg(stunBonus ? 10 : sneakBonus ? 8 : 5);   // V11.85: x1.25 once Arabella's Fury is taken   // V9.92: punch damage tuning, per Scarlett - was 10; V9.99: double during stun; V10.46: sneak attack +60%
            if (S.combatTutorial?.invincible()) S.combatTutorial.noteHit();   // V10.96: tutorial warm-up - she reacts, her bar doesn't move
            else combatHp = Math.max(0, combatHp - foeDmg(damage));
            fx.hit(enemyX, enemyY - 230, damage >= 10);   // V11.30
            ui.enemyHp.style.width = (combatHp / combatMax * 100) + '%';
            ui.enemyHpText.textContent = `${combatHp} / ${combatMax}`;
            comboCount++;
            playRandomSfx(['punch-1', 'punch-2', 'punch-3']);
            ui.combatStatus.textContent = stunBonus ? `⚡ STUN BONUS! ${damage} damage!` : sneakBonus ? `🗡️ SNEAK ATTACK! ${damage} damage!` : `👊 HIT! ${damage} damage.`;
            if (combatHp <= 0) {
                if (target?.type === 'shambler')
                    triggerZombieDeath(nowMs);
                else if (isChainFight())
                    triggerChainDeath(nowMs);
                else if (isPatriciaFight())
                    triggerPatriciaDefeat(nowMs);
                else if (foe)
                    triggerFoeDeath(nowMs);
                else
                    setTimeout(() => endCombat(true), 180);
                return;
            }
            triggerZombieHitReaction(nowMs, false, false);
        } else if (foe?.shieldHit && horizontalDistance <= foe.hitRange && verticalDistance <= 105 && foe.shieldHit(fnow(nowMs), false)) {
            comboCount++; playRandomSfx(['punch-1', 'punch-2', 'punch-3']);   // Ice Goth's wall takes the punch
        } else {
            ui.combatStatus.textContent = (patInvuln() || foe?.untargetable(fnow(nowMs))) ? '🛡️ Untouchable right now. Get out of the way!' : '👊 Too far. Get closer.';
            if (isPatriciaFight()) patSay('trying-hard', { cd: 12000, chance: .6 });   // V9.31: his punch missed
            comboCount++;   // a miss still uses up a punch, so you can't spam to dodge the cooldown
        }

        if (comboCount >= COMBO_PUNCHES) {
            comboCount = COMBO_PUNCHES;
            attackCooldownUntil = nowMs + 10000;   // V9.92: punch cooldown tuning, per Scarlett - was 5000
            playSfx('breath-recovery', .85);
            ui.combatStatus.textContent += ' ⚠️ Combo complete. 10s cooldown!';
        }
    }

    function combatHeavyAttack() {
        if (foe?.passive) return;   // V10.95: the after-fight scene (pick-ups, bow practice) has nothing to hit
        if (patReward) return;
        if (pausedAt) return;
        if (mode !== 'combat' || zombieIntroActive || patFrozen() || foe?.holdsFight?.() || playerDeathTriggered)
            return;

        // v7.4: Heavy Attack unlocks after both Level 1 Goths have been defeated,
        // regardless of which Goth was fought first. Boss fights still permit Heavy.
        const heavyAvailable = heavyUnlocked || !!isBoss;
        if (!heavyAvailable) {
            ui.combatStatus.textContent = '🔒 Heavy Attack unlocks after you defeat both Level 1 Goths.';
            return;
        }

        const nowMs = gnow();
        if (nowMs < heavyAttackCooldownUntil) {
            const seconds = Math.ceil((heavyAttackCooldownUntil - nowMs) / 1000);
            ui.combatStatus.textContent = `💥 Heavy attack recovering. ${seconds}s.`;
            heavyTooEarlyUntil = nowMs + 1200;   // V11.86: keep the timer above his head for 1.2 s after each early press
            return;
        }
        if (jumping || nowMs < attackAnimUntil || nowMs < dodgeUntil)
            return;
        if (foe?.blocks?.('heavy', fnow(nowMs))) return;

        foe?.onHeavyStart?.(fnow(nowMs));   // V12.24
        const enemyX = foe?.aimX?.() ?? zombieCombatX,   // V12.24: aimX = the copy he is squaring up to, when there are several of her
            playerMinX = 140,
            playerMaxX = COMBAT_W - 140,
            dx = enemyX - player.x;
        combatFacing = dx < 0 ? 'left' : 'right';

        heavyAttackCooldownUntil = nowMs + 60000 * heavyCdMul;   // V9.92: heavy attack tuning, per Scarlett - once a minute, was 20s
        playSfx('olly-heavy-attack', 1);
        heavyAttackAnimUntil = nowMs + 620;
        combatAnimationState = 'heavy';
        combatAnimationStart = nowMs;
        combatAnimationUntil = nowMs + 620;
        heavyStrikeApplied = false;
        jumpOffset = 0;
        jumping = false;

        heavyLungeStartX = player.x;
        // Bring the player to a reliable attack position. This makes the 15s
        // heavy attack useful without requiring the player to stand on the Goth.
        heavyLungeTargetX = dx >= 0
            ? Math.min(enemyX - 145, playerMaxX)
            : Math.max(enemyX + 145, playerMinX);
        ui.combatStatus.textContent = '💥 HEAVY ATTACK!';
    }

    function resolveHeavyStrike(nowMs) {
        if (heavyStrikeApplied || heavyAttackAnimUntil <= 0 || nowMs < heavyAttackAnimUntil - 300)
            return;

        heavyStrikeApplied = true;
        if (foe?.heavyOn?.(fnow(nowMs))) { playSfx('punch-2', 1); kickShake(12, 300); return; }   // V12.24: it landed on something that is not her
        const enemyX = zombieCombatX,
            enemyY = COMBAT_GROUND_Y,
            distance = Math.hypot(enemyX - player.x, enemyY - player.y);

        if (distance <= 265 && !patGone() && !patInvuln() && !foe?.untargetable(fnow(nowMs))) {   // V9.80: a touch more reach so a committed heavy really lands
            const heavyStunBonus = (isPatriciaFight() && patStunning) || !!foe?.stunned?.(fnow(nowMs));   // V9.99: bonus damage when Patricia is stunned; 23 Dec: and when Sophia is
            const damage = meleeDmg(heavyStunBonus ? 35 : 20);   // V11.85: x1.25 once Arabella's Fury is taken   // V9.99: 75% bonus during stun (was flat 20)
            if (S.combatTutorial?.invincible()) S.combatTutorial.noteHit();
            else combatHp = Math.max(0, combatHp - foeDmg(damage));
            fx.hit(enemyX, enemyY - 230, damage >= 10);   // V11.30
            ui.enemyHp.style.width = (combatHp / combatMax * 100) + '%';
            ui.enemyHpText.textContent = `${combatHp} / ${combatMax}`;
            playSfx('punch-2', 1); playSfx('olly-hurt-heavy', .5, 1.3);   // a meatier thump so it reads as a big hit
            kickShake(12, 300);
            ui.combatStatus.textContent = heavyStunBonus
                ? `⚡ STUN BONUS! HEAVY HIT! ${damage} damage! Heavy attack on cooldown for ${Math.ceil(60 * heavyCdMul)}s.`
                : `💥 HEAVY HIT! ${damage} damage. Heavy attack on cooldown for ${Math.ceil(60 * heavyCdMul)}s.`;   // V9.92/V9.99
            if (combatHp <= 0) {
                if (target?.type === 'shambler')
                    triggerZombieDeath(nowMs);
                else if (isChainFight())
                    triggerChainDeath(nowMs);
                else if (isPatriciaFight())
                    triggerPatriciaDefeat(nowMs);
                else if (foe)
                    triggerFoeDeath(nowMs);
                else
                    setTimeout(() => endCombat(true), 180);
            } else {
                triggerZombieHitReaction(nowMs, true);
            }
        } else if (foe?.shieldHit && distance <= 330 && foe.shieldHit(fnow(nowMs), true)) {   // her wall keeps him further out than her body does
            playSfx('punch-2', 1); kickShake(12, 300);
        } else {
            ui.combatStatus.textContent = (patInvuln() ? '🛡️ She\'s untouchable right now - heavy attack bounced off.' : '💥 Heavy attack missed.');
        }
    }
    function combatDodge() {
        if (patReward) return;
        if (foe?.passive) return;   // V10.95: right-click draws the bow in the after-fight scene, it doesn't roll
        if (pausedAt) return;
        if (mode !== 'combat' || zombieIntroActive || patFrozen() || foe?.holdsFight?.() || playerDeathTriggered)
            return;
        const nowMs = gnow();
        if (foe?.hidesOlly?.(fnow(nowMs)) || foe?.holdsOlly?.()) return;   // V10.36: same grab-state input lock as Jump (V11.02: grab only)
        if (nowMs < zombieBiteHoldUntil) return;
        if (nowMs < dodgeUntil) {
            ui.combatStatus.textContent = '↪ Dodge is still recovering.';
            return;
        }
        if (foe?.blocks?.('dodge', fnow(nowMs))) return;

        const enemyX = zombieCombatX,
            playerMinX = 140,
            playerMaxX = COMBAT_W - 140;
        // V9.94: dodge goes the direction the player is pressing. If no direction is held,
        // fall back to dodging away from the enemy. The old code always dodged away regardless
        // of input, which felt unresponsive ("he dodges the wrong way").
        let direction;
        if (held.left && !held.right) direction = -1;
        else if (held.right && !held.left) direction = 1;
        else direction = player.x <= enemyX ? -1 : 1;   // no key / both keys: away from enemy
        if (held.left !== held.right && foe?.swapsControls?.(fnow(nowMs))) direction = -direction;   // V12.13: smitten: his roll goes the wrong way too
        const room = direction < 0 ? player.x - playerMinX : playerMaxX - player.x;
        let distance = 180;
        if (room < 110 && Math.abs(enemyX - player.x) <= 340) { direction = -direction; distance = Math.abs(enemyX - player.x) + 170; }   // cornered next to her: roll through to the other side
        combatDodgeDirection = direction;
        player.x = Math.max(playerMinX, Math.min(playerMaxX, player.x + direction * distance));
        combatFacing = foe?.neutralFacing?.() ? (direction < 0 ? 'left' : 'right') : enemyX >= player.x ? 'right' : 'left';   // keep facing her (V12.24: unless that would give away which one is real)
        player.y = COMBAT_GROUND_Y;
        player.invuln = nowMs + 600;
        dodgeUntil = nowMs + 600;
        lastDodgeStart = nowMs;
        playSfx('olly-jump', .8);          // whoosh
        // V9.31: no grunt on dodge (it sounded like he was hurt)
        combatAnimationState = 'dodge';
        combatAnimationStart = nowMs;
        combatAnimationUntil = nowMs + 409; // v6.5.16d: 20% faster dodge animation
        jumpOffset = 0;
        ui.combatStatus.textContent = '↪ DODGE!';
        foe?.onDodge(fnow(nowMs));   // V9.96
    }
    // V9.85: the Moth-Eaten Veil (Patricia's chest reward) - 3 total charges, no recharge, ever. Each press
    // buys 5 real seconds of true invincibility (V9.99f: was 3s, bumped to match Scarlett's item text)
    // (reuses the same player.invuln the dodge i-frame uses, just much longer), so it works against
    // anything - sword, lightning, future bosses, all of it.
    // V10.16: held Crouch. Works on the map (slows him down - updateMovement()) and in a fight
    // (just sets the flag; nothing reads it yet since the purple-glass-spark hazard he's meant
    // to duck under doesn't exist yet). No distinct crouch sprite yet either way - Scarlett's
    // crouch-walk footage still needs turning into a sprite sheet - so for now this is the
    // mechanic wired up and ready, without new art to show for it.
    function setCrouch(down) {
        crouching = !!down;
        // V10.99: per Scarlett - after a hit Olly kept playing his hurt reaction even once crouch was pressed, so he looked (and felt) exposed
        // while the spray kept going. Pressing crouch now cuts the hurt reaction short and drops him straight into the crouch.
        if (down && mode === 'combat' && !playerDeathTriggered && combatAnimationState === 'hurt') { playerHurtUntil = 0; combatAnimationState = 'idle'; combatAnimationUntil = 0; }
    }
    // V10.16: potion quick-deploy (Up / D-pad Up, fight only - see js/game.js and js/gamepad.js).
    // Instant chug-and-continue rather than the staged sip animation the pre-fight drink choice
    // uses: a split-second decision mid-fight reads better as immediate than as a mini-cutscene.
    function combatPotionQuick() {
        if (patReward) return;
        if (pausedAt) return;
        if (mode !== 'combat' || (zombieIntroActive && !foe) || patFrozen() || foe?.holdsFight?.() || playerDeathTriggered)   // V11.02: Sophia's long intro no longer swallows the key
            return;
        if (!inventory.potion) { ui.combatStatus.textContent = 'No potion to drink.'; return; }
        if (hp >= maxHp) { ui.combatStatus.textContent = 'Already at full health. The potion stays in your bag.'; return; }   // V11.15: don't waste it
        // V11.43: per Scarlett - the quick potion now shows Olly actually drinking (his drink animation, sped up 2.5x = about 1 second),
        // and the whole fight is frozen while he does it (same freeze the backpack uses), so Patricia can't hit him mid-sip.
        // The animation runs on the real clock (performance.now) because the fight clock (gnow) is the thing that is frozen.
        inventory.potion = 0;
        refreshInventoryUI();
        loadDrinkFrames();
        drinkAnim = { start: performance.now(), asked: performance.now(), healed: false, quick: true };
        holdForBag();
        playSfx('Drinking_potion', 1, 1, POTION_SFX_MAX_MS);
        ui.combatStatus.textContent = '🧪 Glug glug...';
    }
    function combatVeil() {
        if (patReward) return;
        if (pausedAt) return;
        if (mode !== 'combat' || zombieIntroActive || patFrozen() || foe?.holdsFight?.() || playerDeathTriggered)
            return;
        if (veilCharges <= 0) { ui.combatStatus.textContent = 'The veil has no uses left.'; return; }   // V11.15: say so instead of silently doing nothing
        const nowMs = gnow();
        if (nowMs < veilUntil) return;   // already shimmering: can't stack another charge on top
        veilCharges--;
        veilUntil = nowMs + VEIL_IMMUNITY_MS;
        player.invuln = nowMs + VEIL_IMMUNITY_MS;
        playSfx('moth-veil', .9);   // V11.75: Scarlett's own Moth-Eaten Veil sound (was a borrowed jump sound)
        ui.combatStatus.textContent = `🕸️ VEIL! True invincibility - ${VEIL_IMMUNITY_MS / 1000}s. (${veilCharges} use${veilCharges === 1 ? '' : 's'} left)`;
        refreshInventoryUI();   // V11.15: the "VEIL ×N" label in the bag and the fight strip count down at once
    }
    // V11.15: pressing a quick key (K / D-pad up = slot 1, P / D-pad down = slot 2) uses WHATEVER item sits in that slot.
    // The player chooses the contents by dragging items around the backpack.
    function quickSlotUse(i) {
        if (mode !== 'combat' || patReward) return;
        const item = bagSlots[i];
        if (item === 'veil') combatVeil();
        else if (item === 'potion') combatPotionQuick();
        else if (item === 'fairyDust') { if (!pausedAt && !zombieIntroActive && !playerDeathTriggered) useFairyDust(); }
        else if (item === 'horn') { if (!pausedAt && !zombieIntroActive && !playerDeathTriggered) useHorn(); }   // V11.85
        else if (item === 'vial') { if (!pausedAt && !zombieIntroActive && !playerDeathTriggered) drinkVial(); }
        else ui.combatStatus.textContent = item ? 'That item does nothing in a fight.' : 'Nothing in that quick slot. Open your backpack to put something there.';
    }
    // V10.50: Veil and the Potion quick-deploy now share one key (see js/game.js/js/gamepad.js) -
    // per Scarlett, they're "the same thing" (an emergency item used mid-fight), so one press
    // should just use whichever's appropriate rather than needing two separate buttons. Veil
    // fires first if it's available and off cooldown (it's the rarer, boss-fight-specific panic
    // button); Potion is the fallback. NOTE for Scarlett: if you ever have both at once and want
    // Potion to take priority instead (e.g. so a near-death hit gets healed rather than dodged),
    // flip the order here - this was a judgment call, not something you asked for explicitly.
    function combatQuickItem() { quickSlotUse(0); }   // V11.15: kept for old callers; the quick slots decide now
    function showHeavyAttackReward() {
        heavyUnlocked = true;
        unlockControl('heavy');   // V10.70
        mode = 'reward';

        const overlay = document.createElement('div');
        overlay.id = 'level1-heavy-reward-overlay';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(9,7,13,.97);display:flex;align-items:center;justify-content:center;overflow:auto;padding:24px;box-sizing:border-box;';

        const box = document.createElement('div');
        box.style.cssText = 'width:min(1000px,94vw);max-height:94vh;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:16px;background:#18101d;border:1px solid #6f4a61;border-radius:18px;padding:20px 26px;box-sizing:border-box;box-shadow:0 18px 70px rgba(0,0,0,.55);overflow:auto;';
        overlay.appendChild(box);

        const title = document.createElement('div');   // V9.80: title first
        title.textContent = 'HEAVY ATTACK UNLOCKED';
        title.style.cssText = 'color:#f3c6d6;font:900 clamp(24px,3.4vw,40px) Georgia,serif;text-align:center;letter-spacing:.01em;';
        box.appendChild(title);

        const img = document.createElement('img');
        img.src = 'assets/encounters/level1/heavy-attack-reward.webp?v=12350';
        img.alt = 'Heavy Attack reward artwork';
        img.style.cssText = 'display:block;max-width:100%;max-height:54vh;object-fit:contain;border-radius:12px;';
        box.appendChild(img);

        const copy = document.createElement('div');   // V9.80: compacted
        copy.innerHTML = '<em>Well, look at you \u2014 you\'ve finally learnt to put some weight behind those swings.</em><br><strong>Press ' + hintHTML('heavy') + '</strong> to unleash your heavy attack. It\u2019s got some <em>kick</em> to it \u2014 20 damage &middot; 60s cooldown.';   // V9.92: text updated to match the new 60s cooldown
        copy.style.cssText = 'color:#f5eaf0;font:700 clamp(16px,2vw,21px) Georgia,serif;text-align:center;line-height:1.55;max-width:860px;';
        box.appendChild(copy);

        const controlsNote = document.createElement('div');   // V10.50: Heavy now has its own dedicated key/button - point to where it (and everything else) can be rebound, instead of hardcoding a device-specific line that can go stale
        controlsNote.textContent = 'Controls can be found and adjusted in Settings.';
        controlsNote.style.cssText = 'color:#cdb8c7;font:600 clamp(12px,1.3vw,14px) Georgia,serif;text-align:center;opacity:.85;';
        box.appendChild(controlsNote);

        // V10.98: two screens. Screen 1 explains and ends on NEXT; screen 2 is Olly + the gravestone on black.
        const btnCss = 'padding:13px 28px;border:1px solid #d98ba8;border-radius:12px;background:#382132;color:#f8eaf0;font:700 17px Georgia,serif;cursor:pointer;';
        const next = document.createElement('button');
        next.textContent = 'NEXT';
        next.style.cssText = btnCss;
        box.appendChild(next);

        let stopPractice = () => {};
        document.body.appendChild(overlay);
        next.addEventListener('click', () => {
            overlay.style.background = '#000';
            overlay.style.padding = '0';
            box.remove();
            const stage = document.createElement('div');
            overlay.appendChild(stage);
            const button = document.createElement('button');
            button.textContent = 'KEEP EXPLORING';
            button.style.cssText = btnCss + 'visibility:hidden;';
            stopPractice = mountHeavyPractice(stage, () => { button.style.visibility = 'visible'; button.focus({ preventScroll: true }); });
            stage.appendChild(button);
            button.addEventListener('click', () => {
                stopPractice();
                overlay.remove();
                mode = 'map';
                ui.dialogue.textContent = 'The cemetery is going to regret that.';
                stats();
            }, { once:true });
        }, { once:true });
    }

    let completionNextAction = null;
    function showCompletionScreen(image, alt, title, copy, buttonLabel, nextAction = null, fallbackImage = null) {
        completionNextAction = nextAction;
        // Fail cards (nextAction 'fp-retry') get a second button, KEEP EXPLORING, next to TRY AGAIN. Every other card keeps its one button.
        let second = document.getElementById('completion-secondary');
        if (!second) {
            second = document.createElement('button');
            second.id = 'completion-secondary';
            second.type = 'button';
            second.textContent = 'KEEP EXPLORING';
            second.addEventListener('click', () => {
                if (mode !== 'completion') return;
                ui.completion.classList.add('hidden');
                completionNextAction = null;
                mode = 'map';
                stats();
            });
            ui.completionContinue.parentNode.appendChild(second);
        }
        second.style.display = nextAction === 'fp-retry' ? '' : 'none';
        // V11.76: a card may name a stand-in picture in case its own file is missing (never a broken image)
        ui.completionImage.onerror = fallbackImage ? () => { ui.completionImage.onerror = null; ui.completionImage.src = fallbackImage; } : null;
        ui.completionImage.src = image;
        ui.completionImage.alt = alt;
        ui.completionTitle.textContent = title;
        ui.completionCopy.textContent = copy;
        ui.completionContinue.textContent = buttonLabel;
        ui.completion.classList.remove('hidden');
        mode = 'completion';
    }
    function continueCompletion() {
        if (mode !== 'completion') return;
        ui.completion.classList.add('hidden');
        const nextAction = completionNextAction;
        completionNextAction = null;
        if (nextAction === 'heavy-reward') { showHeavyAttackReward(); return; }
        if (nextAction === 'fp-retry') { mode = 'map'; startFindPrincess(); return; }   // V10.85
        if (nextAction === 'quit-after-boss') { mode = 'map'; saveAndQuit(); return; }   // V11.84: Arabella's placeholder defeat card
        mode = 'map';
        stats();
    }

    function endCombat(won) {
        S.combatTutorial.stop();   // V10.68
        patDeathCleanup();
        fightBow.listen(false);
        try { foe?.stop?.(); } catch (e) {}   // 23 Dec: lets Arabella drop her rune listeners and the chanting loop
        foe = null;   // V9.96 (a retry makes a fresh one)
        comboCount = 0; attackCooldownUntil = 0; lastAttackAt = 0;   // V9.28: combo resets when a fight ends
        { const ch = document.getElementById('combo-hud'); if (ch) ch.style.display = 'none'; comboHudKey = ''; }
        setLoopSfx('chain-drag', false);
        clearInterval(enemyTimer);
        enemyTimer = null;
        cancelAnimationFrame(combatRaf);
        ui.combat.classList.add('hidden');
        playMusic('map');
        mode = 'map';
        // V11.01: after the Devil's Fingers fight Olly drifted backwards on the map with no key pressed - a movement key held during
        // the fight (or released while a pop-up had the keyboard) stayed "held" for the map. Starting the map with nothing held fixes it.
        held.up = held.down = held.left = held.right = false; walkPulse = 0;
        if (won) {
            if (isBoss) {
                hp = maxHp;
                patriciaDefeated = true;   // V9.90: persisted below so a save taken on this win screen can restore it
                stats();
                ui.win.classList.remove('hidden');
                return;
            }
            if (target?.boss) {   // V9.96: Sophia (Level 2's boss) - straight to the Level 2 complete screen
                target.dead = true;
                target = null;
                foe = null;
                hp = maxHp;
                patriciaDefeated = true;   // the saved "boss beaten" flag (for Level 2 it means Sophia)
                if (L3) {   // V11.84: Arabella has no death clip: at 0 HP the defeat cutscene plays. PLACEHOLDER card until Scarlett's cutscene exists.
                    // V11.98: back on the map in the Ritual Chamber, her cauldron waiting: Olly has to walk up to it (see l3Doors / l3Activate 'cauldron')
                    if (currentRoom !== 'ritual') applyRoom('ritual', Object.keys(LV.rooms.ritual.entries)[0]);
                    x = CAULDRON_SPOT.x - 150; y = CAULDRON_SPOT.y;
                    stats(); saveGame(true);
                    ui.dialogue.textContent = 'Arabella is gone. Her cauldron is not. It is bubbling in a way that suggests it has opinions.';
                    return;
                }
                discover('item:bow');   // V10.65: Tom's Journal - she leaves her bow behind
                stats();
                ui.win.classList.remove('hidden');
                return;
            }
            if (target) {
                const defeatedType = target.type;
                target.dead = true;
                target.hp = 0;
                if (!target.optional) kills++;   // V11.69: side-quest fights (Soul Vault Zombie Goth) do not count towards the club's goth counter
                target = null;

                const bothLevel1GothsDefeated = enemies.every(e => e.dead);
                const isZombie = defeatedType === 'shambler' || defeatedType === 'zombie';
                const lvDefeat = LV && LV.defeat[defeatedType];   // V9.94: Level 2's own screens
                const defeatArt = lvDefeat ? lvDefeat.image : isZombie
                    ? 'assets/encounters/level1/zombie-goth-defeated.webp?v=12350'
                    : 'assets/encounters/level1/chain-goth-defeated.webp?v=12350';
                const defeatTitle = lvDefeat ? lvDefeat.title : isZombie ? 'ZOMBIE GOTH DEFEATED!' : 'CHAIN GOTH DEFEATED!';
                const defeatCopy = lvDefeat ? lvDefeat.copy : isZombie
                    ? "The Zombie Goth collapses at last. Her quest for fishnets has been cut short, and you've narrowly avoided becoming tonight's dinner. A productive evening all round."
                    : "As the Chain Goth takes her last breath, her weapon clatters to the floor with a thud. You've survived, barely. May lady luck stay on your side and the goths stay far, far away.";

                if (bothLevel1GothsDefeated && !heavyUnlocked) {
                    heavyUnlocked = true;
                    stats();
                    showCompletionScreen(defeatArt, defeatTitle, defeatTitle, defeatCopy, 'CONTINUE', 'heavy-reward', lvDefeat && lvDefeat.fallbackImage);
                    return;
                }

                showCompletionScreen(defeatArt, defeatTitle, defeatTitle, defeatCopy, 'KEEP EXPLORING', null, lvDefeat && lvDefeat.fallbackImage);
                return;
            }
        }
        else {
            hp = Math.max(1, Math.ceil(maxHp * 0.5));
            const deathTitle = ui.death?.querySelector('.death-title');
            if (deathTitle) deathTitle.textContent = 'KNOCKED OUT';
            ui.deathText.textContent = "You wake with a pounding headache. You're alive, if somewhat worse for wear. You're not entirely sure what the Goths did while you were out, and frankly, you're not sure you want to know.";
            { const bossLoss = true; if (ui.backMap) { ui.backMap.textContent = bossLoss ? 'SAVE AND QUIT' : 'BACK TO MAP'; ui.backMap.dataset.mode = bossLoss ? 'quit' : ''; } }   // V9.31: after Patricia the choice is Try Again / Save and Quit
            ui.death.classList.remove('hidden');
            mode = 'dead';
        }
        stats();
    }
    let retryPending = false;
    let retryingFight = false;   // V11.22: true only while Try Again is restarting a fight
    // V11.22: after a knock-out the veil goes back to what it was before the fight (the player only keeps spent uses if they WIN)
    function restoreVeilAfterKO() {
        if (veilBeforeFight !== null) { veilCharges = veilBeforeFight; veilUntil = -1e9; player.invuln = 0; refreshInventoryUI(); }
    }
    function retryCombat() {
        if (retryPending) return;   // V10.75: the screen stays up 0.1s longer now - don't let a double-click start two fights
        // V10.75: the KNOCKED OUT screen now stays up until the fight screen is back. Hiding it first
        // uncovered the map (the fight screen was already closed) for the 100ms before the restart -
        // that was the "map flashes" Scarlett still saw after the V10.46 fix.
        const restarting = !!(target || isBoss);
        if (!restarting) ui.death.classList.add('hidden');
        kickAudio();   // V9.80: SFX were vanishing on a retry
        hp = Math.max(1, Math.ceil(maxHp * 0.5));
        restoreVeilAfterKO();   // V11.22
        stats();
        if (combatCheckpoint) {
            x = combatCheckpoint.x;
            y = combatCheckpoint.y;
            reveal();
        }
        // V10.46: this used to set mode = 'map' unconditionally, then restart combat 100ms later -
        // so when we WERE about to drop straight back into a fight (target || isBoss, the normal
        // Try Again case), the map screen would render for that 100ms gap first, reading as a crash/
        // flash. Only go to 'map' when we're actually not restarting combat; otherwise leave mode as
        // it is ('dead') until startCombat flips it straight to 'combat'.
        if (restarting)
            { retryPending = true; setTimeout(() => {
                retryPending = false;
                foeResumeHalf = !!(target?.boss && foeHalfCheckpoint);   // V10.95: Sophia's half-health checkpoint
                retryingFight = true;
                try { startCombat(isBoss, isBoss && patCheckpoint); } finally { retryingFight = false; }   // V11.22
                if (isBoss && !LV && !patCheckpoint) beginBossPrefight();   // V10.99: dying before half health = back to the very start: her talk, the potion chance, 3-2-1 (after half health you still resume the second half)
                if (foeResumeHalf) { combatHp = Math.ceil(combatMax / 2); ui.enemyHp.style.width = '50%'; ui.enemyHpText.textContent = `${combatHp} / ${combatMax}`; }
                foeResumeHalf = false;
                ui.death.classList.add('hidden');
            }, 100); }
        else
            mode = 'map';
    }
    function backToMap() {
        ui.death.classList.add('hidden');
        kickAudio();
        // Knockout recovery: Olly always re-enters the map at 50 HP.
        hp = Math.max(1, Math.ceil(maxHp * 0.5));
        restoreVeilAfterKO();   // V11.22: leaving a lost fight also gives the veil uses back
        if (combatCheckpoint) {
            x = combatCheckpoint.x;
            y = combatCheckpoint.y;
            reveal();
        }
        mode = 'map';
        ui.dialogue.textContent = LV ? LV.dialogue.retreat : 'You retreat to the checkpoint. The goths are still waiting.';
        stats();
    }

    function shootAtPointer() {
        if (mode === 'combat')
            combatAttack();
    }

    // ---- V9.27 "Would You" game: 7 rounds, decoy "Would you..." phrases, a smaller target each round, a miss restarts the ramble ----
    const WY_ROUNDS = 10;
    const WY_DURATION = [3000, 2750, 2500, 2300, 2100, 1900, 1750, 1600, 1450, 1300];
    const WY_ZONE_START = [.78, .80, .82, .83, .84, .86, .88, .89, .90, .91];
    const WY_ZONE_WIDTH = [.12, .11, .10, .095, .09, .08, .07, .065, .06, .055];
    const WY_SCRIPTS = [
        [[0, '“Can I ask you a question...”'], [.2, '“Have you ever...”'], [.4, '“Do you like...”'], [.6, '“What was I going to say?”']],
        [[0, '“Okay, so, hypothetically...”'], [.2, '“If I were to say...”'], [.4, '“Would you rather... no, wait.”'], [.62, '“Hang on.”']],
        [[0, '“Do you ever think about...”'], [.2, '“Would you mind if...”'], [.42, '“Sorry. Ignore me.”'], [.62, '“Where was I?”']],
        [[0, '“I had a really good point...”'], [.2, '“Would you ever...”'], [.4, '“Actually, never mind.”'], [.6, '“That was stupid. Forget it.”']],
        [[0, '“So the other day I was thinking...”'], [.18, '“Would you consider...”'], [.38, '“Would you like to...”'], [.58, '“No. Wrong question.”'], [.72, '“Hang on, hang on...”']],
        [[0, '“Don’t laugh, but...”'], [.16, '“Would you... could you...”'], [.34, '“Would you maybe... no.”'], [.52, '“I lost it. It’s gone.”'], [.7, '“Hold on...”']],
        [[0, '“Right. This is it. Properly.”'], [.14, '“Would you...”'], [.3, '“Would you... ugh.”'], [.46, '“Would you... um...”'], [.62, '“Shh, I’m concentrating.”'], [.78, '“Wait for it...”']],
        [[0, '“Okay. Okay. Deep breath.”'], [.15, '“Would you... no.”'], [.3, '“I’m doing it wrong.”'], [.48, '“Would you ever... hang on.”'], [.66, '“Nearly there...”']],
        [[0, '“You’re going to laugh at this.”'], [.14, '“Would you kindly...”'], [.3, '“That’s not what I meant.”'], [.46, '“Would you... eventually...”'], [.64, '“Don’t look at me.”']],
        [[0, '“Final one. I promise.”'], [.12, '“Would you possibly...”'], [.28, '“Would you... oh, come on.”'], [.44, '“Why is this so hard?”'], [.6, '“Would you... almost...”'], [.74, '“Steady...”']]
    ];
    let wyLine = '';
    function wyZone(round = relationshipRound) {
        return { start: WY_ZONE_START[round] ?? .9, width: WY_ZONE_WIDTH[round] ?? .06 };
    }
    function renderWouldPips() {
        const el = document.getElementById('would-pips');
        if (!el) return;
        el.innerHTML = '';
        for (let i = 0; i < WY_ROUNDS; i++) {
            const d = document.createElement('i');
            if (i < relationshipStep) d.className = 'done';
            else if (i === relationshipStep) d.className = 'now';
            el.appendChild(d);
        }
    }
    function startRelationship() {
        mode = 'relationship';
        relationshipRound = 0;
        relationshipStep = 0;
        relationshipDuration = WY_DURATION[0];
        relationshipStart = gnow();
        wyLine = '';
        ui.relationship.classList.remove('hidden');
        const relationshipImage = ui.relationship.querySelector('.relationship-image');
        matchArtworkLetterboxing(relationshipImage);
        const relationshipCopy = ui.relationship.querySelector('.ironic-copy');
        if (relationshipCopy) {
            relationshipCopy.textContent = 'Objective: say WOULD YOU? in perfect unison. Press as the marker meets the pink zone. Anticipation is advised; reaction alone has a poor success rate.';   // V10.75: Scarlett's pick (14 Dec)
            relationshipCopy.style.textAlign = 'center';
            relationshipCopy.style.whiteSpace = 'pre-line';
            relationshipCopy.style.setProperty('line-height', '1.22', 'important');
            relationshipCopy.style.setProperty('margin-bottom', '2px', 'important');
            relationshipCopy.style.width = '100%';
            relationshipCopy.style.boxSizing = 'border-box';
            relationshipCopy.style.marginLeft = 'auto';
            relationshipCopy.style.marginRight = 'auto';
        }
        ui.wouldFeedback.textContent = '';
        ui.wouldDisplay.textContent = WY_SCRIPTS[0][0][1];
        ui.wouldDisplay.classList.remove('would-now');
        renderWouldPips();
        animateRelationship();
    }
    function animateRelationship() {
        cancelAnimationFrame(relationshipRAF);
        const tick = t => {
            if (mode !== 'relationship')
                return;
            const elapsed = gnow() - relationshipStart;
            const pct = Math.min(1, elapsed / relationshipDuration);
            const { start: zoneStart, width: zoneWidth } = wyZone();
            ui.timingCursor.style.left = `${pct * 100}%`;
            ui.timingZone.style.left = `${zoneStart * 100}%`;
            ui.timingZone.style.width = `${zoneWidth * 100}%`;
            let line = WY_SCRIPTS[relationshipRound][0][1];
            for (const [at, text] of WY_SCRIPTS[relationshipRound]) if (pct >= at && pct < zoneStart) line = text;
            const now = pct >= zoneStart;
            if (now) line = '“WOULD YOU?”';
            if (line !== wyLine) { wyLine = line; ui.wouldDisplay.textContent = line; }
            ui.wouldDisplay.classList.toggle('would-now', now);
            if (pct >= 1) {
                relationshipStart = gnow();
                ui.wouldFeedback.textContent = 'Too late. She rambles again.';
            }
            relationshipRAF = requestAnimationFrame(tick);
        };
        relationshipRAF = requestAnimationFrame(tick);
    }
    function completeRelationship() {
        if (mode !== 'relationship' || pausedAt)
            return;
        const elapsed = gnow() - relationshipStart;
        const pct = elapsed / relationshipDuration;
        const { start: zoneStart, width: zoneWidth } = wyZone();
        const zoneEnd = zoneStart + zoneWidth;
        if (pct >= zoneStart && pct <= zoneEnd) {
            relationshipStep++;
            if (relationshipStep >= WY_ROUNDS) {
                relationshipDone = true;
                mode = 'map';
                cancelAnimationFrame(relationshipRAF);
                ui.relationship.classList.add('hidden');
                renderWouldPips();
                stats();
                playSfx('minigame-win', 1.6);
                showCompletionScreen('assets/encounters/level1/relationship-challenge-completed.webp?v=12350', 'Relationship Challenge complete', 'CHALLENGE COMPLETE!', "You've successfully endured this highly scientific test of patience. What it's actually proved remains unclear, but you've passed, and that's what matters. Probably.", 'KEEP EXPLORING');
            } else {
                relationshipRound++;
                relationshipDuration = WY_DURATION[relationshipRound] || 1500;
                relationshipStart = gnow();
                wyLine = '';
                renderWouldPips();
                playSfx('round-ok', 1.5);
                ui.wouldFeedback.innerHTML = '<span class="wy-ok">✓</span>';
            }
        } else {
            // A miss: she loses the thread and starts the ramble again from the top.
            relationshipStart = gnow();
            wyLine = '';
            ui.wouldFeedback.innerHTML = '<span class="wy-miss">✗</span> ' + (pct < zoneStart ? 'Too early. Decoy. Starting again.' : 'Too late. Starting again.');   // V9.30: no buzz here (the wrong-answer sound is for the Princess Question only)
        }
    }
    // V9.84: Scarlett's own voice lines for the Princess Question, one random pick per
    // press from whichever pool matches (right/wrong) - layered on top of the existing
    // quiz-win/wrong-buzz stinger rather than replacing it.
    const PRINCESS_Q_RIGHT_LINES = ['princess-q-right-1', 'princess-q-right-2'];
    const PRINCESS_Q_WRONG_LINES = ['princess-q-wrong-1', 'princess-q-wrong-2', 'princess-q-wrong-3'];
    let lastPrincessWrong = '';
    let princessWrongShuffle = null;   // V9.85: set fresh each time openPrincessQuestion() runs - see there
    function answerPuzzle(answer, slot) {
        if (mode !== 'puzzle')
            return;
        if (answer === 'correct') {
            puzzleSolved = true;
            mode = 'map';
            ui.puzzle.classList.add('hidden');
            stats();
            playSfx('quiz-win', 1.6);
            playVoiceLine(PRINCESS_Q_RIGHT_LINES[Math.floor(Math.random() * PRINCESS_Q_RIGHT_LINES.length)], 1.1);
            if (LV) showCompletionScreen('assets/encounters/level1/princess-question-completed.webp?v=12350', 'Princess Question complete', LV.princessQuestionData.completedTitle, LV.princessQuestionData.completedCopy, 'KEEP EXPLORING');
            else showCompletionScreen('assets/encounters/level1/princess-question-completed.webp?v=12350', 'Princess Question complete', 'CONGRATULATIONS!', "You've answered the Princess Question correctly, proving that love and intelligence can, on rare occasions, coexist. Princess Scarlett would be proud. Try not to let it go to your head.", 'KEEP EXPLORING');
        } else {
            playSfx('wrong-buzz', 1.4);
            // V9.85: 'slot' is which of the (up to 3) wrong buttons was actually clicked, 0-indexed in
            // DOM order - falls back to a plain random pick if it's missing for any reason.
            // V11.63: any wrong answer plays one of Scarlett's 3 wrong-answer recordings at random, never the same one twice running.
            const choices = PRINCESS_Q_WRONG_LINES.filter(n => n !== lastPrincessWrong);
            const line = choices[Math.floor(Math.random() * choices.length)];
            lastPrincessWrong = line;
            playVoiceLine(line, 1.1);
            // V11.61: Level 3 has its own cheeky reaction per wrong answer (wrong buttons keep their config order, so slot = which one).
            const wrongData = LV ? LV.princessQuestionData.answers.filter(a => !a.correct) : null;
            const react = wrongData && Number.isInteger(slot) ? wrongData[slot]?.reaction : null;
            ui.puzzleFeedback.textContent = '';   // Scarlett 23 Dec: a wrong answer is just the sound and the voice line, no commentary under the question
        }
    }
    let bossIntroPending = false;   // true while the Patricia screen is up (also saved, so Load Game brings it back)
    function showBossIntro() {
        bossIntroPending = true;
        mode = 'bossintro';
        if (!L3 && !L4 && !L5 && !L6) discover('sophia');   // V10.15: Tom's Journal unlocks Sophia's entry once she's encountered
        playMusic('map');
        if (L4) preloadGinger();   // V12.13: her art starts loading under her card
        if (L5) preloadTiktokGoth();
        if (!LV) loadPatriciaAssets();   // V9.44: safety net in case the early (level-open) preload hasn't fired yet - gives her one more head start before the player hits "fight"
        ui.bossIntro.classList.remove('hidden');
    }
    let patResumeFromSave = false;
    // V11.23: every level frozen so far, plus this one as it stands now (without its own copy of the others, so nothing nests).
    function freezeThisLevel() { const { frozen, ...snap } = buildState(); return { ...frozenLevels, [LV ? LV.number : 1]: snap }; }   // V11.75: was [LV ? 2 : 1], which would have frozen Level 3 over Level 2
    // V11.85: true while Olly is in (or has just lost) a level boss fight: Patricia (isBoss), or Sophia / any later Queen Goth (target.boss).
    // The old test only knew about Patricia, so Save and Quit after Sophia killed Olly saved a plain map and her fight could not be re-entered.
    const inBossFight = () => (isBoss || !!target?.boss) && mode !== 'map' && mode !== 'bossintro';
    let foeHalfFromSave = false;   // V11.85: loaded from a save made after Sophia was already at half health
    function saveAndQuit() {
        if (inBossFight()) bossIntroPending = true;   // quitting during / after a boss fight: Load Game brings you back to that boss's screen
        saveGame(true);
        location.reload();   // back to the title screen; Load Game returns to this screen
    }
    function startBoss() {
        if (L4 && !LV.boss.fight) {   // only if her fight is ever switched off (fight: null). I'M READY shows her finished animations, then comes back to her card.
            ui.bossIntro.classList.add('hidden');
            showBossPreview(LV.bossPreview, showBossIntro);
            return;
        }
        if (L3) {
            djState.locked = true;
            startLevel2Boss();   // her entrance cutscene has already played, straight after the fall (see playL3GateCutscene)
            return;
        }   // V11.84: Arabella's real fight (was the stand-in screen, startSatanistStandIn, still here for reference)
        if (LV) { startLevel2Boss(); return; }   // V9.94: Sophia, the Chaos Fairy Goth
        bossIntroPending = false;
        ui.bossReady?.classList.add('hidden');
        ui.bossIntro.classList.add('hidden');
        target = null;
        combatCheckpoint = {
            x,
            y
        };
        // V9.93: loaded from a save made after she hit half health -> go straight into the second half
        // (she is at half HP, Olly keeps the HP he saved with, and the potion is exactly as he left it),
        // the same way "Try Again" does, with no speech / potion scene.
        const resumeSecondHalf = patResumeFromSave; patResumeFromSave = false;
        patCheckpoint = resumeSecondHalf;
        startCombat(true, resumeSecondHalf);
        if (!resumeSecondHalf) beginBossPrefight();
    }

    // ---- V9.22 pre-fight: Patricia talks, the potion appears in the bag, then Drink / Save for later -> 3-2-1 -> fight ----
    let prefight = null, prefightHold = false, prefightToken = 0, drinkAnim = null;
    let patSpeech = null;   // V9.30: { text, start, until } speech bubble over Patricia's head
    function setBagGlow(on) { document.getElementById('inventory-button')?.classList.toggle('inv-glow', !!on); }
    function closeBag() {
        releaseBagHold();   // V10.99: closing the bag (by any route) resumes a fight the bag had paused
        ui.inventory?.classList.add('hidden');
        ui.inventory?.setAttribute('aria-hidden', 'true');
        hideItemPanel();
        hideInvTip();
    }
    function beginBossPrefight() {
        const token = ++prefightToken;
        prefight = { ready: false };
        prefightHold = true;
        drinkAnim = null;
        zombieIntroActive = true;
        zombieIntroStart = gnow();
        zombieIntroEndAt = Infinity;
        loadDrinkFrames();
        preloadSfx(['patricia-unfair-fight', 'patricia-check-backpack']);
        ui.combatStatus.textContent = '';
        // V9.94: wait for the intro atlas to finish loading before starting speech / timers.
        // Without this, her voice lines fired while she was still invisible (the atlas hadn't
        // downloaded yet), and the half-health cutscene could start before the fight even began.
        function startPrefightSequence() {
            if (token !== prefightToken || mode !== 'combat') return;
            // Reset the intro state start so the animation begins at frame 0 from NOW
            zombieCombatStateStart = gnow();
            const later = (ms, fn) => setTimeout(() => { if (token === prefightToken && mode === 'combat') fn(); }, ms);
            // V9.30: she speaks in a bubble over her head. 2 s after the fight loads she says line 1; line 2 only starts once line 1 has finished (they used to overlap).
            const L1 = 2690, L2 = 1910, GAP = 450, PAT_SPEECH_DELAY = 2000;   // V9.31: 2 s after the fight loads (was 1 s)
            patSpeech = null;
            later(PAT_SPEECH_DELAY, () => { patSpeech = { text: 'I wouldn\'t enjoy an unfair fight...', start: gnow(), until: Infinity }; ui.combatStatus.textContent = ''; playVoiceLine('patricia-unfair-fight', 1); });
            later(PAT_SPEECH_DELAY + L1 + GAP, () => {
                patSpeech = { text: 'Check your backpack.', start: gnow(), until: Infinity };
                playVoiceLine('patricia-check-backpack', 1);
                if (!inventory.potion) inventory.potion = 1;
                refreshInventoryUI();
            });
            later(PAT_SPEECH_DELAY + L1 + GAP + L2 + 500, () => {
                patSpeech = null;
                if (prefight) prefight.ready = true;
                unlockControl('potion');   // V10.70: the potion is introduced here
                ui.combatStatus.textContent = 'Press ' + actionHint('inventory') + ' to open your backpack.';
                setBagGlow(true);
            });
        }
        // V9.95: gate on BOTH intro AND jab loaded — the intro state's fallback (patStand)
        // returns jab frame 0, so if only intro is loaded but jab isn't, Patricia is STILL invisible.
        // V10.60: also gate on 'dialogue' now that her pre-fight talking uses its own separate
        // pack (see preloadPatriciaEssentials) - without this she could start talking before that
        // clip finished loading and briefly fall back to a jab pose mid-dialogue.
        // V10.99: now waits for EVERY one of her clips (walk, lunge, smoke, lightning, hurt, half-health...) to be fully ready, so skipping
        // the cutscene can't drop you into a fight while her art is still downloading. Gives up waiting after 40s so it can never hang.
        const patWaitStart = performance.now();
        loadPatriciaAssets();
        function patEssentialsReady() {
            if (performance.now() - patWaitStart > 40000) return true;
            return Object.values(patAtlas).every(pk => pk?.img?.complete && pk.img.naturalWidth && (!pk.needsDespill || pk.bmp || typeof createImageBitmap !== 'function'));
        }
        if (patEssentialsReady()) {
            startPrefightSequence();
        } else {
            ui.combatStatus.textContent = 'Loading...';
            const poll = setInterval(() => {
                if (token !== prefightToken || mode !== 'combat') { clearInterval(poll); return; }
                // V9.95: keep the combat clock frozen while we're waiting — otherwise gnow() advances
                // and the intro animation jumps to the middle of its timeline the instant she appears.
                combatLastFrame = gnow();
                if (patEssentialsReady()) {
                    clearInterval(poll);
                    startPrefightSequence();
                }
            }, 50);
        }
    }
    function potionChoice(drink) {
        const note = document.querySelector('#inventory-item-panel .inv-panel-note');
        if (prefight) {
            if (!prefight.ready) { if (note) note.textContent = 'Let her finish...'; return; }
            closeBag(); setBagGlow(false);
            prefight.ready = false;
            if (drink) { drinkAnim = { start: gnow(), healed: false }; inventory.potion = 0; refreshInventoryUI(); playSfx('Drinking_potion', 1, 1, DRINK_ANIM_SFX_MS); }
            else { startPrefightCountdown(); ui.combatStatus.textContent = 'Saved for later. Press ' + actionHint('potion') + ' mid-fight to drink it in a hurry.'; }   // V10.70
            return;
        }
        if (mode === 'map' && drink) {   // outside the boss fight: just heal
            hp = maxHp; inventory.potion = 0; closeBag(); stats(); playSfx('Drinking_potion', 1, 1, POTION_SFX_MAX_MS);
            ui.dialogue.textContent = 'You drink the potion. Full HP again.';
            return;
        }
        // V10.99: per Scarlett - mid-fight the bag said "Not now" and the fight carried on. Now the bag pauses the fight (see
        // bagPause) and DRINK works: full HP, bag closes, fight carries on from exactly where it stopped.
        if (mode === 'combat' && drink && !playerDeathTriggered && !patReward && inventory.potion) {
            closeBag();
            inventory.potion = 0; hp = maxHp; refreshInventoryUI(); stats();
            playSfx('Drinking_potion', 1, 1, POTION_SFX_MAX_MS);
            ui.combatStatus.textContent = '🧪 Potion! Full HP again.';
            return;
        }
        if (note) note.textContent = drink ? 'Not now.' : 'It stays in your bag.';
    }
    // V10.99: called by game.js whenever the backpack opens or closes. Pauses the fight clock while it's open (not during
    // Patricia's pre-fight potion scene or the drink animation, which run their own timing).
    function bagPause(open) {
        if (open) { if (mode === 'combat' && !prefight && !drinkAnim && !playerDeathTriggered) holdForBag(); }
        else releaseBagHold();
    }
    // V10.96: the tutorial warm-up is over and she's back in her spot: play the proper 3-2-1 FIGHT! again.
    function restartZombieCountdown(t) {
        setZombieIntroNew(true);
        zombieIntroActive = true; zombieIntroStart = t; zombieIntroEndAt = t + introTotalMs();
        zombieCombatState = 'intro'; zombieCombatStateStart = t; zombieCombatNextDecision = Infinity; enemyAttackPhase = 'intro';
        ui.combatStatus.textContent = 'GET READY...';
    }
    function startPrefightCountdown() {
        const t = gnow();
        prefightHold = false;
        zombieIntroStart = t;
        zombieIntroEndAt = t + introTotalMs();
        ui.combatStatus.textContent = 'GET READY...';
    }
    function updatePrefight(t) {
        if (drinkAnim && drinkAnim.quick) {   // V11.43: the mid-fight quick potion (real clock, fight frozen meanwhile)
            const tr = performance.now();
            if (!drinkReady(false) && tr - drinkAnim.asked < 4000) drinkAnim.start = tr;   // pictures still loading: wait a moment
            const el = (tr - drinkAnim.start) * ((drinkData?.total || QUICK_DRINK_MS) / QUICK_DRINK_MS);   // position in the full-speed animation
            if (el >= (drinkData?.healMs || 0) && !drinkAnim.healed) { drinkAnim.healed = true; drinkAnim.healT = tr; hp = maxHp; stats(); ui.combatStatus.textContent = '🧪 Potion! Full HP again.'; }
            if (el >= (drinkData?.total || 0)) { drinkAnim = null; releaseBagHold(); }
            return;
        }
        if (drinkAnim) {
            if (!drinkReady(drinkAnim.tea) && performance.now() - (drinkAnim.asked ??= performance.now()) < 4000) drinkAnim.start = t;
            const el = t - drinkAnim.start, healMs = drinkData?.healMs || 0, endMs = (drinkData?.total || 0) + DRINK_END_PAUSE_MS;
            if (drinkAnim.tea) {   // the reward tea: permanent max HP 150, and no 3-2-1 afterwards
                if (el >= healMs && !drinkAnim.healed) { drinkAnim.healed = true; drinkAnim.healT = t; giveBossReward('tea'); }
                if (el >= endMs) { const d = drinkAnim.done; drinkAnim = null; d?.(); }
                return;
            }
            if (el >= healMs && !drinkAnim.healed) { drinkAnim.healed = true; drinkAnim.healT = t; hp = maxHp; stats(); }
            if (el >= endMs) { drinkAnim = null; startPrefightCountdown(); }
        }
        if (isBoss && zombieIntroActive && !prefightHold && t >= zombieIntroEndAt) {
            zombieIntroActive = false;
            prefight = null;
            ui.combatStatus.textContent = 'FIGHT!';   // V10.88: the "Heavy Attack is ready" reminder is gone (Scarlett: not needed)
        }
    }
    function drawOllyDrink(c, px, py, t) {
        let el = t - drinkAnim.start;
        if (drinkAnim.quick) { t = performance.now(); el = (t - drinkAnim.start) * ((drinkData?.total || QUICK_DRINK_MS) / QUICK_DRINK_MS); }   // V11.43: quick potion runs on the real clock
        c.save();
        c.translate(px, py + OLLY_DRAW_FOOT_OFFSET);
        c.fillStyle = SH(.28);
        c.beginPath(); c.ellipse(0, 20, 46, 10, 0, 0, Math.PI * 2); c.fill();
        if (drinkAnim.healed) {   // soft green glow after the first sip lands
            const a = Math.max(0, 1 - (t - drinkAnim.healT) / 900);
            if (a > 0) {
                const g = c.createRadialGradient(0, -150, 20, 0, -150, 190);
                g.addColorStop(0, `rgba(140,255,120,${.45 * a})`); g.addColorStop(1, 'rgba(140,255,120,0)');
                c.fillStyle = g; c.fillRect(-220, -360, 440, 440);
            }
        }
        if (drinkReady(drinkAnim.tea)) {
            const d = drinkData;
            let n = 0, left = el;
            while (n < d.ms.length - 1 && left >= d.ms[n]) left -= d.ms[n++];   // which picture are we on
            const [sx, sy, w, h, ox, oy, sheet] = d.rects[(drinkAnim.tea ? d.tea : d.potion)[n]];
            const k = 1 / d.scale;
            c.drawImage(drinkSheets[sheet], sx, sy, w, h, (ox - d.origin[0]) * k, (oy - d.origin[1]) * k, w * k, h * k);
        } else if (ollyCombatSprites.idle.naturalWidth) {   // stand-in while the pictures load: he just stands there
            const im = ollyCombatSprites.idle, w = im.naturalWidth * 300 / im.naturalHeight;
            c.drawImage(im, -w / 2, -300, w, 300);
        }
        c.restore();
    }
    // ---- V9.94 Level 2 activities --------------------------------------------------------
    // Find the Princess (Level 2's relationship challenge) - runs full screen from level2.js.
    function startFindPrincess() {
        mode = 'relationship';
        if (L4) { startKisses(); return; }
        if (L5) { startPerfectPhoto(); return; }
        if (L3) { startBurrito(); return; }   // V11.40: Level 3's relationship challenge is Princess Burrito
        extras.runFindPrincess(r => {
            mode = 'map';
            if (r.passed) {
                relationshipDone = true;
                stats();
                const c = LV.findPrincessCompleted;
                showCompletionScreen(c.image, 'Find the Princess complete', c.title, c.copy, 'KEEP EXPLORING');
            } else if (r.finished) {
                // V10.85: a fail gets the same result screen as everything else, with Try Again
                const f = LV.findPrincessFailed;
                showCompletionScreen(f.image, 'Find the Princess failed', f.title, f.copy.replace('{score}', r.score).replace('{total}', r.total).replace('{need}', r.need), 'TRY AGAIN', 'fp-retry');
            } else {
                ui.dialogue.textContent = 'You leave the mushrooms to it. For now.';
                stats();
            }
        });
    }
    // V9.96: Devil's Fingers and Sophia are normal fights on this fight screen now (see level2-foes.js).
    function startCustomFight(enemy) {
        target = enemy;
        combatCheckpoint = combatCheckpoint || { x, y };
        startCombat(false);
    }
    const level2Boss = LV?.boss ? { type: LV.boss.fight, foe: LV.boss.fight, boss: true, music: LV.boss.music, deathCutscene: LV.boss.deathCutscene, name: LV.boss.combatName, hp: LV.boss.maxHp, maxHp: LV.boss.maxHp, dead: false } : null;
    function startLevel2Boss() {
        bossIntroPending = false;
        foeHalfCheckpoint = false;   // V10.95: a fresh fight from the map always starts from the top
        ui.bossIntro.classList.add('hidden');
        isBoss = false;
        target = level2Boss;
        combatCheckpoint = { x, y };
        // V11.85: a save made after she reached half health resumes the second half, exactly like Try Again does
        const resumeHalf = foeHalfFromSave; foeHalfFromSave = false;
        if (resumeHalf) { foeHalfCheckpoint = true; foeResumeHalf = true; }
        startCombat(false);
        if (resumeHalf) { combatHp = Math.ceil(combatMax / 2); ui.enemyHp.style.width = '50%'; ui.enemyHpText.textContent = `${combatHp} / ${combatMax}`; foeResumeHalf = false; }
    }
    // V10.82: meeting Tom, Stardew-Valley style (per Scarlett): the short wordless video still plays
    // first, full screen; then the map comes back, Olly can walk about, Tom stands in the corner and
    // the conversation types out in a box along the bottom with speech beeps (js/engine/tom-talk.js).
    // While it's going, tomTalking is on: Tom waits by the hollow and nothing else on the map opens.
    function playTomCutscene() {
        let started = false;
        const talk = () => {
            if (started) return; started = true;
            mode = 'map';
            tomTalking = true;
            TALK_BOUNDS = LV.tomBounds || null;
            tomX = LV.tomJournal.x + 34; tomY = LV.tomJournal.y + 22;   // he's standing by his hollow
            playMusic('tom', 1200);   // V11.00: the map song fades out and Tom's own song fades in
            playTomTalk({
                lines: LV.tomDialogue,
                portraits: { Tom: 'assets/characters/tom/tom-front.webp', Olly: 'assets/characters/olly-portrait.webp' },   // V11.43: the corner picture follows who is speaking
                onDone: () => {
                    playMusic('map', 1200);   // V11.00: and back to the map song
                    tomTalking = false;
                    TALK_BOUNDS = null;
                    metTom = true;
                    stats();
                    ui.dialogue.textContent = 'Tom the Puffle hops along beside you, journal tucked under one arm.';
                }
            });
        };
        if (!LV.tomCutscenePlaysFirst || !LV.tomCutscene) { talk(); return; }
        mode = 'cutscene2';
        const overlay = document.createElement('div');
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#09070d;display:flex;align-items:center;justify-content:center;';
        const video = document.createElement('video');
        video.playsInline = true; video.preload = 'auto';
        video.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#09070d;';
        overlay.appendChild(video);
        const skip = document.createElement('button');
        skip.type = 'button'; skip.textContent = 'SKIP CUTSCENE ▸';
        skip.style.cssText = 'position:absolute;right:22px;bottom:22px;padding:8px 16px;border:1px solid rgba(255,255,255,.35);border-radius:10px;background:rgba(0,0,0,.55);color:#fff;font:700 13px Georgia,serif;cursor:pointer;';
        overlay.appendChild(skip);
        document.body.appendChild(overlay);
        playMusic('');
        const toTalk = () => { try { video.pause(); } catch (e) {} overlay.remove(); talk(); };
        skip.addEventListener('click', toTalk);
        video.addEventListener('ended', toTalk, { once: true });
        video.addEventListener('error', toTalk, { once: true });
        video.addEventListener('canplay', () => { video.play().catch(() => {}); }, { once: true });
        video.src = LV.tomCutscene;
        video.load();
    }
    // V11.23: the save, built as a plain object. saveGame() writes it to the slot; carryState() also uses it to freeze a
    // level's progress when Olly moves on, so a later version can put him back exactly where he was in that level.
    function buildState() {
            return {
                version: 8,   // V9.90: added patriciaDefeated; V11.23: added frozen (the finished levels' progress)
                savedAt: new Date().toISOString(),
                level: LV ? LV.number : 1,
                room: currentRoom,   // V11.40: Level 3 - which room Olly is in
                dj: djState,   // V11.61: Level 3 - the DJ's chosen playlist and whether the boss gate has locked it in
                fun: L6 ? funState : undefined,   // Level 6 - the funhouse: which pieces of the rune he has
                vault: vaultState,   // V11.40: Level 3 - the optional Lost Souls Vault (visited / finished)
                metTom,   // V9.94 (Level 2)
                x,
                y,
                hp,
                maxHp,
                heavyCdMul,
                veilCharges,
                veilEverGiven,
                bagSlots: bagSlots.slice(),
                bagCapacity,
                kills,
                relationshipDone,
                puzzleSolved,
                keyCollected,
                gateOpened,
                bossIntroPending: bossIntroPending || inBossFight(),   // V11.85: also true mid-fight, so even an autosave during a boss fight returns to that boss's screen
                foeHalf: !!(target?.boss && foeHalfCheckpoint && (bossIntroPending || inBossFight())),   // V11.85: Sophia was already past half health
                patCheckpoint: (bossIntroPending || inBossFight()) && patCheckpoint,   // V9.93: she was already at half health when you saved - Load Game resumes the second half instead of restarting
                heavyUnlocked,
                patriciaDefeated,
                inventory,
                journalSeen,   // V10.15: Tom's Journal - which entries have been uncovered
                frozen: frozenLevels,   // V11.23: the other levels' progress, kept for when Olly can travel back
                checkpoint,
                fog: FOG_COVER ? { cells: revealed.map(r => r.map(v => v ? 1 : 0).join('')), fade: fogPatchFade.map(f => Math.round(f * 100) / 100) } : undefined,   // V11.84: which fog is cleared, so Load Game and coming back to the level keep it cleared
                roomFog: ROOM_FOG ? Object.fromEntries(Object.entries(roomFogs).map(([id, f]) => [id, f.cells.join('')])) : undefined,   // V12.34: Level 3, the haze he has cleared in each room
                enemies: enemies.map(e => ({
                    dead: e.dead,
                    hp: e.hp
                }))
            };
    }
    function saveGame(silent = false) {
        try {
            const state = buildState();
            localStorage.setItem(activeKey(), JSON.stringify(state));
            if (!silent) ui.dialogue.textContent = '💾 Game saved. The Goths will have to wait.';
            return true;
        } catch (err) {
            console.error('Goodbye Goth save failed', err);
            return false;
        }
    }
    function loadGame() {
        const state = safeParseSave();
        if (!state || ![2, 3, 4, 5, 6, 7, 8].includes(state.version))
            return false;
        if (lvOf(state) !== (LV ? LV.number : 1)) return false;   // V9.94: a save belongs to one level
        try {
            if (ROOMS && state.room && LV.rooms[state.room]) applyRoom(state.room);   // V11.40: back into the right room BEFORE the position is checked against its walls
            if (L6 && state.fun && typeof state.fun === 'object') { funState = { ...funState, ...state.fun, got: [0, 1, 2, 3].map(i => !!state.fun.got?.[i]) }; fun.enter(currentRoom); }
            if (L3) vaultSeen = false;
            if (L3 && state.vault && typeof state.vault === 'object') { vaultState = { ...vaultState, ...state.vault }; if (vaultState.discovered || vaultState.visited) vaultSeen = true; }   // V11.96: old saves that already visited the vault count as having found it
            if (L3 && state.dj && typeof state.dj === 'object') { djState = { pick: DJ_PLAYLISTS.some(p => p.id === state.dj.pick) ? state.dj.pick : null, locked: !!state.dj.locked }; applyDjMusic(); }
            x = Number.isFinite(state.x) ? Math.min(WORLD_W - 40, Math.max(40, state.x)) : x;
            y = Number.isFinite(state.y) ? Math.min(WORLD_H - 40, Math.max(40, state.y)) : y;
            { const safe = nearestWalkable(x, y); x = safe.x; y = safe.y; }   // V9.23: old saves may be on a spot that is now blocked
            maxHp = Number.isFinite(state.maxHp) ? Math.max(100, state.maxHp) : 100;
            heavyCdMul = Number.isFinite(state.heavyCdMul) ? Math.max(.3, Math.min(1, state.heavyCdMul)) : 1;
            if (heavyCdMul < 1) heavyCdMul = Math.min(heavyCdMul, .5);   // V11.86: old saves with the -25% reward get the new -50% (30 s)
            veilEverGiven = !!state.veilEverGiven;
            bagSlots = Array.isArray(state.bagSlots) ? state.bagSlots.map(v => (typeof v === 'string' && ITEM_INFO[v] ? v : null)) : [];   // V11.15: older saves have no layout; syncBag fills it in the default order
            bagCapacity = Number.isFinite(state.bagCapacity) ? Math.max(BAG_CAPACITY, state.bagCapacity) : BAG_CAPACITY;
            veilCharges = state.version >= 6 && Number.isFinite(state.veilCharges) ? Math.max(0, Math.min(3, state.veilCharges)) : 0;   // V9.85: older saves never had the veil - treat as 0, not 3
            if (state.version >= 4) {
                hp = Number.isFinite(state.hp) ? state.hp : maxHp;
            }
            else {
                const legacyHearts = Number.isFinite(state.hp) ? state.hp : 5;
                hp = Math.round(Math.max(0, Math.min(5, legacyHearts)) / 5 * maxHp);
            }
            kills = Number.isFinite(state.kills) ? state.kills : kills;
            relationshipDone = !!state.relationshipDone;
            puzzleSolved = !!state.puzzleSolved;
            keyCollected = !!state.keyCollected;
            gateOpened = !!state.gateOpened;
            keySpawnAnnounced = keyCollected;
            keyChimePending = false;   // V11.84: a loaded save never re-chimes a key that had already dropped
            inventory = state.inventory && typeof state.inventory === 'object' ? state.inventory : {};
            frozenLevels = state.frozen && typeof state.frozen === 'object' ? { ...state.frozen } : {};   // V11.23: older saves have none, and {} is right for them
            journalSeen = state.journalSeen && typeof state.journalSeen === 'object' ? { ...state.journalSeen } : {};   // V10.15: older saves predate this - an empty journal is correct for them
            if (keyCollected && !gateOpened) inventory.key = 1; else inventory.key = 0;   // V9.30: a used key is gone
            checkpoint = state.checkpoint || 'cemetery-entrance';
            if (Array.isArray(state.enemies)) {
                state.enemies.forEach((saved, i) => {
                    if (enemies[i]) {
                        enemies[i].dead = !!saved.dead;
                        if (Number.isFinite(saved.hp))
                            enemies[i].hp = saved.hp;
                    }
                })
            }
            heavyUnlocked = state.version >= 5 ? !!state.heavyUnlocked : false;
            if (enemies.every(e => e.dead))
                heavyUnlocked = true;
            if (LV) { heavyUnlocked = true; metTom = L3 || L4 || L5 || L6 || !!state.metTom; tomX = x; tomY = y; }   // V9.94
            patriciaDefeated = state.version >= 7 && !!state.patriciaDefeated;   // V9.90: old saves predate this - nothing to restore, false is correct for them
            // V10.70: a loaded game shows every control that save has already been taught.
            if (enemies.some(e => e.dead) || LV) unlockControl('attack', 'dodge');
            if (heavyUnlocked) unlockControl('heavy');
            if (patriciaDefeated || LV) unlockControl('crouch', 'potion');
            if (veilCharges > 0 || ((patriciaDefeated || LV) && state.veilCharges !== undefined)) unlockControl('veil');
            mode = 'map';
            target = null;
            bossRoomEntered = false;
            cameraX = x;
            cameraY = y - CAM_LEAD_Y;
            stats();
            // V11.84: put the cleared fog back exactly as it was saved (old saves have none: only the area round Olly opens, as before).
            if (ROOM_FOG) loadRoomFogs(state.roomFog);
            if (FOG_COVER && state.fog && Array.isArray(state.fog.cells)) {
                state.fog.cells.slice(0, ROWS).forEach((str, r) => { for (let c = 0; c < COLS; c++) if (str && str[c] === '1') revealed[r][c] = true; });
                if (Array.isArray(state.fog.fade)) state.fog.fade.slice(0, FOG_PATCHES.length).forEach((f, i) => { if (Number.isFinite(f) && f > 0) { fogPatchFade[i] = 1; fogPatchApplied[i] = 1; fogPatchClearing[i] = null; } });
                rebuildFog();
            }
            lastFogRevealX = null;
            lastFogRevealY = null;
            revealAround(x, y, true);
            ui.dialogue.textContent = LV ? LV.dialogue.loaded : '📂 Game loaded. Welcome back to the cemetery.';
            patResumeFromSave = !!(state.bossIntroPending && state.patCheckpoint);   // V9.93
            foeHalfFromSave = !!(state.bossIntroPending && state.foeHalf && LV);   // V11.85
            if (state.bossIntroPending) { gateOpened = true; showBossIntro(); }
            // V9.90: she was already beaten when this save was made, but nothing before this persisted
            // that - loading just dropped you on a finished-looking map with no way to actually move on.
            // Put the win screen straight back up so "Ready" / "Save and Quit" are reachable again.
            else if (patriciaDefeated && L3) { hp = maxHp; stats(); if (vaultState.cauldronDone) arabellaComplete(); }   // V11.98: Level 3: the cauldron waits on the map until it has been opened; after that, the level-complete card returns
            else if (patriciaDefeated) { isBoss = true; hp = maxHp; stats(); ui.win.classList.remove('hidden'); }
            return true;
        } catch (err) {
            console.error('Goodbye Goth load failed', err);
            return false;
        }
    }
    // V11.84: KEY-DROP CHIME (every level; this file runs Levels 1-3). The key "drops" the moment the last task is done, which is usually while a
    // completion screen is still showing. So stats() only sets keyChimePending; this check runs every frame and plays the chime once the player has
    // been standing on a completely clear map (no card, backpack, journal, settings, chat, cutscene or fight) for half a second in a row.
    let keyChimeClearFor = 0;
    function mapIsClear() {
        if (mode !== 'map' || l3Busy || tomTalking || document.hidden) return false;
        if (ui.inventory && !ui.inventory.classList.contains('hidden')) return false;                      // backpack
        const jb = document.querySelector('.tj-book'); if (jb && !jb.closest('.hidden')) return false;     // Tom's Journal
        if (document.querySelector('.gg-settings.open, .gg-special.on')) return false;                      // settings, special discovery card
        if (document.getElementById('level1-cutscene2-overlay') || document.getElementById('level2-gate-cutscene-overlay')) return false;
        return true;
    }
    function tickKeyChime(dt) {
        if (!keyChimePending) { keyChimeClearFor = 0; return; }
        if (!mapIsClear()) { keyChimeClearFor = 0; return; }   // anything on screen restarts the half-second wait
        keyChimeClearFor += dt;
        if (keyChimeClearFor >= .5) { keyChimePending = false; keyChimeClearFor = 0; playKeyChime(1); }
    }
    function start() {
        gateEncounterShown = false;
        cameraX = x;
        cameraY = y - CAM_LEAD_Y;
        stats();
        cancelAnimationFrame(relationshipRAF);
        clearInterval(enemyTimer);
        cancelAnimationFrame(raf);
        const loop = t => {
            const dt = Math.min(0.05, (t - (now || t)) / 1000);
            now = t;
            if (mode === 'map' && (!LV || mapBg.ggReady))   // V10.82: no walking about unseen while the map loads
                { if (!fun || !funhouseTakesOver(dt)) updateMovement(dt); l3WalkThroughDoors(dt); }
            tickKeyChime(dt);
            setLoopSfx('ambience', mode === 'map', .3);
            setLoopSfx('footsteps', mode === 'map' && (held.up || held.down || held.left || held.right) && !ui.inventory?.matches?.(':not(.hidden)'), .8);
            drawWorld(t, dt);
            if (walkPulse > 0)
                walkPulse = 0;
            raf = requestAnimationFrame(loop)
        };
        raf = requestAnimationFrame(loop);
        // V9.31: autosave into the slot you are playing in: every 15 s on the map, and whenever the tab is hidden / closed.
        clearInterval(autosaveTimer);
        autosaveTimer = setInterval(() => { if (mode === 'map') saveGame(true); }, 15000);
        // a brand-new slot gets its first save right away (V9.94: so does a slot that still holds the previous level)
        setTimeout(() => { const sv = safeParseSave(); if (!stopped && mode === 'map' && (!sv || lvOf(sv) !== (LV ? LV.number : 1))) saveGame(true); }, 2500);
        const flush = () => { if (stopped) return; if (mode === 'map' || mode === 'bossintro') saveGame(true); };   // V9.94: a finished level never saves over the next one
        window.removeEventListener('pagehide', window.__ggFlush || (() => {}));
        window.__ggFlush = flush; window.addEventListener('pagehide', flush);
        if (onVisFlush) document.removeEventListener('visibilitychange', onVisFlush);
        onVisFlush = () => { if (document.hidden) flush(); };
        document.addEventListener('visibilitychange', onVisFlush);
    }
    let onVisFlush = null;
    let autosaveTimer = null;
    function primaryAction() {
        if (mode === 'combat') { if (patReward) patChestInteract(); else jump(); }
        else if (mode === 'map')
            checkTriggers()
    }

    const cheat = {
        setIntro: m => { setZombieIntroMode(m); },
        // V11.75: Vault shortcuts (Level 3 only): collect the clues, stand at the vault door with the guard beaten, open the prison, hand over the Soul Turner
        vaultClues: () => { if (!L3) return false; vault.dev.allClues(); ui.dialogue.textContent = 'All three vault clues collected.'; return true; },
        corridor: () => { if (!L3 || mode !== 'map' || l3Busy) return false; applyRoom('corridor', 'fromClub'); return true; },
        // V11.85: 'room ritual' / 'room club' / 'room prison' ... stands Olly at the first entrance of any Level 3 room (testing shortcut)
        funhousePiece: () => L6 && mode === 'map' && fun.solve(),   // Level 6: finish the funhouse room he is standing in
        joystick: () => {   // Level 6: joystick in the bag, standing in front of the giant cabinet
            if (!L6 || !cheat.givePendant()) return false;
            gateOpened = false; cabinetAt = -1e9; applyRoom('gate', 'fromArcade'); x = LV.gateNear.x; y = LV.gateNear.y + 40; tomX = x; tomY = y; refreshInventoryUI(); return true;
        },
        clownRune: () => { inventory.clownRune = 1; refreshInventoryUI(); stats(); return true; },
        funhouseDebug: () => fun?.debug(),
        lensOfDesire: () => {   // stand Olly in the Filming Room, a few steps from the camera
            if (!L5 || mode !== 'map' || l3Busy) return false;
            applyRoom(LV.lensOfDesire.room); x = 760; y = 735; cameraX = x; cameraY = y - CAM_LEAD_Y; tomX = x; tomY = y; return true;
        },
        goRoom: id => { if (!ROOMS || mode !== 'map' || l3Busy || !LV.rooms[id]) return false; const R = LV.rooms[id]; applyRoom(id, Object.keys(R.entries)[0]); return true; },
        arabellaCutscene: () => { if (!L3 || mode !== 'map' || l3Busy) return false; if (currentRoom !== 'ritual') applyRoom('ritual', Object.keys(LV.rooms.ritual.entries)[0]); keyCollected = true; gateOpened = false; playL3GateCutscene(); return true; },   // 24 Dec: watch the fall + entrance cutscene, then her card
        vaultDoor: () => { if (!L3 || mode !== 'map' || l3Busy) return false; const z = enemies.find(e => e.type === 'soulzombie'); if (z) { z.dead = true; z.hp = 0; } applyRoom('vault', 'fromCorridor'); x = 770; y = 640; saveGame(true); return true; },   // stands just in front of the round door
        vaultPrison: () => { if (!L3 || mode !== 'map' || l3Busy) return false; vault.dev.openPrison(); return true; },
        vaultRelease: () => { if (!L3 || currentRoom !== 'prison' || mode !== 'map' || l3Busy) return false; vault.dev.release(); return true; },   // V11.85: test the souls leaving (stand in the Soul Room first)
        giveTurner: () => { inventory.soulTurner = 1; refreshInventoryUI(); saveGame(true); return true; },
        isGod: () => cheatGod,
        setGod: v => { cheatGod = !!v; },
        refillHp: () => { hp = maxHp; stats(); },
        unlockHeavy: () => { heavyUnlocked = true; stats(); },
        giveArabellaGifts: () => { inventory.arabellaFury = 1; inventory.horn = HORN_USES; inventory.vial = 1; syncBag(); refreshInventoryUI(); stats(); return true; },   // V11.85 test shortcut
        inFight: () => mode === 'combat' && !playerDeathTriggered,
        winFight: () => {
            if (mode !== 'combat' || playerDeathTriggered) return false;
            document.querySelector('#gg-ring-tutorial-overlay button')?.click();   // V11.78: an open ring pop-up is closed first (its own GOT IT), so the fight can end
            const nowMs = gnow();
            if (pendingTutorial) { pendingTutorial = null; window.__ggTutorialOpen = false; releaseTutorialHold(); }   // V11.78: a queued ring pop-up must not freeze the fight we are ending
            zombieIntroActive = false;   // "win" typed during the 3-2-1 used to leave the enemy at 0 HP, still attacking
            combatHp = 0;
            ui.enemyHp.style.width = '0%';
            ui.enemyHpText.textContent = `0 / ${combatMax}`;
            if (isPatriciaFight()) { prefightToken++; prefight = null; prefightHold = false; zombieIntroActive = false; patSpeech = null; triggerPatriciaDefeat(nowMs); }
            else if (target?.type === 'shambler') triggerZombieDeath(nowMs);
            else if (isChainFight()) triggerChainDeath(nowMs);
            else if (foe) triggerFoeDeath(nowMs);
            else setTimeout(() => endCombat(true), 180);
            return true;
        },
        // V9.32: knock Olly out (shows the KNOCKED OUT screen)
        loseFight: () => {
            if (mode !== 'combat' || playerDeathTriggered) return false;
            if (isPatriciaFight()) { prefightToken++; prefight = null; prefightHold = false; zombieIntroActive = false; patSpeech = null; }
            hp = 0; stats(); triggerPlayerKO(gnow(), true);
            return true;
        },
        // V9.32: start a fight straight from the map. kind: 'zombie' | 'chain' | 'patricia' | 'sophia' | 'df'. skipIntro (Patricia only) = no speech / potion scene.
        // V10.55: 'sophia' is its own kind now, not folded into 'patricia' - see cheats.js. Needs
        // Level 2's own LV context (the Level 2 map) to actually find her; same as 'patricia' needs
        // Level 1's.
        startFight: (kind, skipIntro = false) => {
            if (mode === 'bossintro' && kind === 'patricia') { startBoss(); }
            else if (mode !== 'map') return false;
            else if (kind === 'arabella') { if (!L3) return false; inventory.bow = 1; preloadArabella(); startBoss(); }   // V11.84 test shortcut: straight to her fight
            else if (kind === 'ginger') { if (!L4) return false; preloadGinger(); startBoss(); }   // V12.13 test shortcut
            else if (kind === 'tiktok') { if (!L5) return false; preloadTiktokGoth(); startBoss(); }   // V12.25 test shortcut
            else if (kind === 'patricia' || kind === 'sophia') { if (!!LV !== (kind === 'sophia')) return false; startBoss(); }
            else {
                // V9.94: find the enemy by type (Level 2 has no Zombie Goth, and has Devil's Fingers)
                const want = kind === 'zombie' ? 'shambler' : kind === 'df' ? 'devilsfingers' : (L3 && kind === 'chain') || kind === 'firegoth' ? 'firegoth' : kind === 'icegoth' ? 'icegoth' : kind === 'fireice' ? 'fireice' : kind === 'russianbot' || kind === 'phonezombie' ? kind : kind === 'soulzombie' ? 'soulzombie' : 'chain';
                const found = enemies.find(e => e.type === want);
                if (!found) return false;
                if (kind === 'phonezombie') inventory.bow = 1;   // V12.29 test shortcut: her pop-up ads need the bow
                target = found;
                combatCheckpoint = { x, y };
                startCombat(false);
            }
            // V10.64: removed the second playMusic('boss') that was here in V10.63 — it created a race
            // condition where two boss audio elements were started, one got orphaned, and both played.
            // The orphan tracking in playMusic() now handles the autoplay-policy case too.
            // V10.64: stopVoiceLine kills any voice line/SFX that leaked from beginBossPrefight;
            // bumped initial delay from 300ms to 1200ms so she doesn't attack the instant the fight loads.
            if (kind === 'patricia' && skipIntro) {
                // V11.77: per Scarlett - jumping straight to Patricia with the cheat caused loading problems. The jump skipped the wait that normal play does
                // (beginBossPrefight waits for all her clips), so she could start fighting with art still downloading. Now it holds the fight on the intro
                // state (nothing moves) until every one of her clips is ready (or 40 seconds pass), then starts the fight 1.2s later, as before.
                prefightToken++; const tk = prefightToken; prefight = null; prefightHold = false; patSpeech = null; stopVoiceLine(); setBagGlow(false);
                loadPatriciaAssets();
                const t0 = performance.now();
                const artReady = () => performance.now() - t0 > 40000 || Object.values(patAtlas).every(pk => pk?.img?.complete && pk.img.naturalWidth && (!pk.needsDespill || pk.bmp || typeof createImageBitmap !== 'function'));
                const go = () => { zombieIntroActive = false; zombieCombatState = 'chase'; zombieCombatStateStart = gnow(); zombieCombatNextDecision = gnow() + 1200; ui.combatStatus.textContent = ''; };
                if (artReady()) go();
                else {
                    zombieIntroActive = true; zombieIntroEndAt = Infinity; ui.combatStatus.textContent = 'Loading...';
                    const poll = setInterval(() => {
                        if (tk !== prefightToken || mode !== 'combat') { clearInterval(poll); return; }
                        combatLastFrame = gnow();
                        if (artReady()) { clearInterval(poll); go(); }
                    }, 100);
                }
            }
            return true;
        },
        mode: () => mode,
        level: () => (LV ? LV.number : 1),
        // V9.94 Level 2 test shortcuts
        playFindPrincess: () => { if (!LV || mode !== 'map') return false; startFindPrincess(); return true; },
        playTom: () => { if (!LV || mode !== 'map') return false; playTomCutscene(); return true; },
        openPrincessQuestion: () => { if (mode !== 'map') return false; openPrincessQuestion(); return true; },
        lastWaltz: () => {   // stand Olly beside the music box and open it
            if (!L4 || mode !== 'map' || l3Busy) return false;
            x = LV.lastWaltz.x - 95; y = LV.lastWaltz.y + 28; cameraX = x; cameraY = y - CAM_LEAD_Y; tomX = x; tomY = y; revealAround(x, y, true);
            return openLastWaltz();
        },
        russianBot: () => {   // Level 5: stand Olly beside the Russian Bot Goth in the garden
            if (!L5 || mode !== 'map' || l3Busy) return false;
            const e = enemies.find(z => z.type === 'russianbot');
            applyRoom('garden', 'fromLibrary');
            x = e.x - 100; y = e.y + 53; cameraX = x; cameraY = y - CAM_LEAD_Y; tomX = x; tomY = y; revealAround(x, y, true);
            return true;
        },
        phoneZombie: () => {   // Level 5: stand Olly beside the iPhone Zombie Goth in the Filming Room
            if (!L5 || mode !== 'map' || l3Busy) return false;
            const e = enemies.find(z => z.type === 'phonezombie');
            applyRoom('filming', 'fromLiving');
            x = e.x + 235; y = e.y + 30; cameraX = x; cameraY = y - CAM_LEAD_Y; tomX = x + 130; tomY = y + 20; revealAround(x, y, true);
            return true;
        },
        level4Dock: boss => {   // Level 4: everything done, syrup in the bag, standing on the dock (boss = straight to her card)
            if (!L4 || !cheat.givePendant()) return false;
            x = LV.gateNear.x; y = LV.gateNear.y; cameraX = x; cameraY = y - CAM_LEAD_Y; revealAround(x, y, true);
            if (boss) { gateOpened = true; inventory.key = 0; refreshInventoryUI(); showBossIntro(); }
            return true;
        },
        givePendant: () => {
            if (mode !== 'map') return false;
            enemies.forEach(e => { e.dead = true; e.hp = 0; }); kills = enemies.filter(e => !e.optional).length;
            relationshipDone = true; puzzleSolved = true; metTom = true; tomX = x; tomY = y;
            keyCollected = true; inventory.key = 1; keySpawnAnnounced = true;
            stats(); return true;
        },
        winFindPrincess: () => { if (!LV || mode !== 'map') return false; relationshipDone = true; stats(); return true; },   // V9.94
        // V9.84-preview: jump straight to the real end-of-Level-1 screen (Congratulations /
        // Ready for Level 2? / Save and Quit) without playing out Patricia's death
        // cutscene, chest and reward popup first - for testing the Level 1 -> Level 2
        // handoff itself, quickly and repeatably.
        showWinScreen: () => {
            cancelAnimationFrame(combatRaf);
            clearInterval(enemyTimer); enemyTimer = null;
            ui.combat.classList.add('hidden');
            ui.encounter.classList.add('hidden');
            ui.completion.classList.add('hidden');
            ui.puzzle.classList.add('hidden');
            ui.bossIntro.classList.add('hidden');
            mode = 'map';
            hp = maxHp; stats();
            playMusic('map');
            ui.win.classList.remove('hidden');
            return true;
        }
    };

    // V9.84-preview: stops Level 1's own map loop and timers. Level 1 was never built to
    // be torn down mid-session (it used to be the only level, running until a page
    // reload) - this exists so the new win-ready -> mountLevel2() handoff doesn't leave
    // a second full map-draw loop quietly burning CPU in the background forever after.
    let stopped = false;
    function stop() {
        stopped = true;
        cancelAnimationFrame(raf); raf = 0;
        cancelAnimationFrame(relationshipRAF);
        cancelAnimationFrame(combatRaf);
        clearInterval(enemyTimer); enemyTimer = null;
        clearInterval(autosaveTimer); autosaveTimer = null;
        clearInterval(vialTimer); vialTimer = 0;   // V11.85
        try { dj?.destroy?.(); guestList?.destroy?.(); lastWaltz?.destroy?.(); lens?.destroy?.(); perfectPhoto?.stop(); funShowEnd?.(); } catch (e) {}   // 22 Dec: close Level 3's DJ pop-up / guest list quietly
        try { extras?.dispose?.(); } catch (e) {}   // 22 Dec: also stop the hosted Find the Princess loop and its overlay
        setLoopSfx('footsteps', false); setLoopSfx('ambience', false);   // 22 Dec: a stopped level must not leave its walking / ambience loops running
        if (onVisFlush) document.removeEventListener('visibilitychange', onVisFlush);
    }


    // ------------------------------------------------------------------
    // V10.67: the three fights now live in their own files (js/bosses/). S is the
    // shared fight state they all read and write: each "get x / set x" line below
    // lets a boss file use one of this file's variables as S.x, so both sides
    // always see the same value. The plain names after them are functions and
    // fixed values the boss files borrow from here.
    // ------------------------------------------------------------------
    const S = {
        get mode() { return mode; }, set mode(v) { mode = v; },
        get crouching() { return crouching; }, set crouching(v) { crouching = v; },
        get hp() { return hp; },
        get heavyUnlocked() { return heavyUnlocked; },   // V10.76: read by the combat tutorial
        get inLevel2() { return !!LV; },
        olly: ollyReader,   // V11.99
        get heavyCdMul() { return heavyCdMul; }, set heavyCdMul(v) { heavyCdMul = v; },
        get veilCharges() { return veilCharges; }, set veilCharges(v) { veilCharges = v; },
        get target() { return target; }, set target(v) { target = v; },
        get isBoss() { return isBoss; }, set isBoss(v) { isBoss = v; },
        get combatHp() { return combatHp; }, set combatHp(v) { combatHp = v; },
        get enemyAttackPhase() { return enemyAttackPhase; }, set enemyAttackPhase(v) { enemyAttackPhase = v; },
        get zombieCombatX() { return zombieCombatX; }, set zombieCombatX(v) { zombieCombatX = v; },
        get zombieCombatState() { return zombieCombatState; }, set zombieCombatState(v) { zombieCombatState = v; },
        get zombieCombatStateStart() { return zombieCombatStateStart; }, set zombieCombatStateStart(v) { zombieCombatStateStart = v; },
        get zombieCombatAttackType() { return zombieCombatAttackType; }, set zombieCombatAttackType(v) { zombieCombatAttackType = v; },
        get zombieAttackCycle() { return zombieAttackCycle; }, set zombieAttackCycle(v) { zombieAttackCycle = v; },
        get zombieCombatAttackHit() { return zombieCombatAttackHit; }, set zombieCombatAttackHit(v) { zombieCombatAttackHit = v; },
        get zombieCombatNextDecision() { return zombieCombatNextDecision; }, set zombieCombatNextDecision(v) { zombieCombatNextDecision = v; },
        get zombieRecoveryDuration() { return zombieRecoveryDuration; }, set zombieRecoveryDuration(v) { zombieRecoveryDuration = v; },
        get zombieCombatWalkIndex() { return zombieCombatWalkIndex; }, set zombieCombatWalkIndex(v) { zombieCombatWalkIndex = v; },
        get zombieBiteCaughtAt() { return zombieBiteCaughtAt; }, set zombieBiteCaughtAt(v) { zombieBiteCaughtAt = v; },
        get lastDodgeStart() { return lastDodgeStart; }, set lastDodgeStart(v) { lastDodgeStart = v; },
        get lastJumpStart() { return lastJumpStart; }, set lastJumpStart(v) { lastJumpStart = v; },
        get zombieBiteEvaded() { return zombieBiteEvaded; }, set zombieBiteEvaded(v) { zombieBiteEvaded = v; },
        get zombieBiteHoldUntil() { return zombieBiteHoldUntil; }, set zombieBiteHoldUntil(v) { zombieBiteHoldUntil = v; },
        get zombieBiteHoldX() { return zombieBiteHoldX; }, set zombieBiteHoldX(v) { zombieBiteHoldX = v; },
        get zombieCombatPrevX() { return zombieCombatPrevX; }, set zombieCombatPrevX(v) { zombieCombatPrevX = v; },
        get zombieHitStaggerUntil() { return zombieHitStaggerUntil; }, set zombieHitStaggerUntil(v) { zombieHitStaggerUntil = v; },
        get zombieHitReactionStart() { return zombieHitReactionStart; }, set zombieHitReactionStart(v) { zombieHitReactionStart = v; },
        get zombieHitDirection() { return zombieHitDirection; }, set zombieHitDirection(v) { zombieHitDirection = v; },
        get zombieHitStrength() { return zombieHitStrength; }, set zombieHitStrength(v) { zombieHitStrength = v; },
        get zombieHitFlashUntil() { return zombieHitFlashUntil; }, set zombieHitFlashUntil(v) { zombieHitFlashUntil = v; },
        get zombieLastDrawImg() { return zombieLastDrawImg; }, set zombieLastDrawImg(v) { zombieLastDrawImg = v; },
        get zombieXfade() { return zombieXfade; }, set zombieXfade(v) { zombieXfade = v; },
        get zombieDeathStarted() { return zombieDeathStarted; }, set zombieDeathStarted(v) { zombieDeathStarted = v; },
        get zombieDeathEndAt() { return zombieDeathEndAt; }, set zombieDeathEndAt(v) { zombieDeathEndAt = v; },
        get playerStunUntil() { return playerStunUntil; }, set playerStunUntil(v) { playerStunUntil = v; },
        get zombieHitLong() { return zombieHitLong; }, set zombieHitLong(v) { zombieHitLong = v; },
        get zombieIntroActive() { return zombieIntroActive; }, set zombieIntroActive(v) { zombieIntroActive = v; },
        get zombieIntroStart() { return zombieIntroStart; }, set zombieIntroStart(v) { zombieIntroStart = v; },
        get zombieIntroEndAt() { return zombieIntroEndAt; }, set zombieIntroEndAt(v) { zombieIntroEndAt = v; },
        get playerDeathTriggered() { return playerDeathTriggered; }, set playerDeathTriggered(v) { playerDeathTriggered = v; },
        get comboCount() { return comboCount; }, set comboCount(v) { comboCount = v; },
        get attackCooldownUntil() { return attackCooldownUntil; }, set attackCooldownUntil(v) { attackCooldownUntil = v; },
        get jumpT() { return jumpT; }, set jumpT(v) { jumpT = v; },
        get jumping() { return jumping; }, set jumping(v) { jumping = v; },
        get jumpOffset() { return jumpOffset; }, set jumpOffset(v) { jumpOffset = v; },
        get dodgeUntil() { return dodgeUntil; }, set dodgeUntil(v) { dodgeUntil = v; },
        get combatFacing() { return combatFacing; }, set combatFacing(v) { combatFacing = v; },
        get player() { return player; }, set player(v) { player = v; },
        get chainHurtHeavy() { return chainHurtHeavy; }, set chainHurtHeavy(v) { chainHurtHeavy = v; },
        get chainPatternStep() { return chainPatternStep; }, set chainPatternStep(v) { chainPatternStep = v; },
        get chainStunHits() { return chainStunHits; }, set chainStunHits(v) { chainStunHits = v; },
        get chainStunLastHit() { return chainStunLastHit; }, set chainStunLastHit(v) { chainStunLastHit = v; },
        get chainSparks() { return chainSparks; }, set chainSparks(v) { chainSparks = v; },
        get chainLastFrameKey() { return chainLastFrameKey; }, set chainLastFrameKey(v) { chainLastFrameKey = v; },
        get chainLastPack() { return chainLastPack; }, set chainLastPack(v) { chainLastPack = v; },
        get chainLastIndex() { return chainLastIndex; }, set chainLastIndex(v) { chainLastIndex = v; },
        get chainSpinHitsDone() { return chainSpinHitsDone; }, set chainSpinHitsDone(v) { chainSpinHitsDone = v; },
        get chainSlamHitSound() { return chainSlamHitSound; }, set chainSlamHitSound(v) { chainSlamHitSound = v; },
        get patCheckpoint() { return patCheckpoint; }, set patCheckpoint(v) { patCheckpoint = v; },
        get patEvadeLog() { return patEvadeLog; }, set patEvadeLog(v) { patEvadeLog = v; },
        get patStunning() { return patStunning; }, set patStunning(v) { patStunning = v; },
        get patLastStunAt() { return patLastStunAt; }, set patLastStunAt(v) { patLastStunAt = v; },
        get patReward() { return patReward; }, set patReward(v) { patReward = v; },
        get chainSwipeAim() { return chainSwipeAim; }, set chainSwipeAim(v) { chainSwipeAim = v; },
        get enemyLeaving() { return enemyLeaving; }, set enemyLeaving(v) { enemyLeaving = v; },
        get prefight() { return prefight; }, set prefight(v) { prefight = v; },
        get prefightHold() { return prefightHold; }, set prefightHold(v) { prefightHold = v; },
        get patSpeech() { return patSpeech; }, set patSpeech(v) { patSpeech = v; },
        CHAIN_FLOOR_Y, COMBAT_W, applyZombieDamage, discover, drawCombatImage, drawSpeechBubble, endCombat,
        held, isChainFight, isPatriciaFight, queueRingTutorial, ui, updateChainStunMeter,
    };
    S.combatTutorial = createCombatTutorial(S);   // V10.68
    S.restartCountdown = restartZombieCountdown;   // V10.96
    const zombieGoth = createZombieGothFight(S);
    Object.assign(S, zombieGoth);
    const { drawZombieCombat, triggerZombieDeath, updateZombieAI } = zombieGoth;
    const chainGoth = createChainGothFight(S);
    Object.assign(S, chainGoth);
    const { startChainStun, triggerChainDeath, updateChainAI } = chainGoth;
    const patricia = createPatriciaFight(S);
    Object.assign(S, patricia);
    const { initPatricia, onPatriciaHit, patChestInteract, patDeathCleanup, patFrozen, patGone, patInvuln, patNote, patSay, patShiftClock, triggerPatriciaDefeat, updatePatriciaAI } = patricia;

    return {
        cheat,
        start,
        stop,
        move,
        setMoveKey,
        levelNumber: LV ? LV.number : 1,
        // V9.94: what carries over into the next level
        carryState: () => ({ maxHp, heavyCdMul, veilCharges, veilEverGiven, bagSlots: bagSlots.slice(), bagCapacity, god: cheatGod, inventory: { ...inventory }, frozen: freezeThisLevel(), journalSeen: { ...journalSeen } }),   // V11.10: god = the No Damage cheat survives the jump to Level 2
        primaryAction,
        interact,
        confirmEncounter,
        closeEncounter,
        combatAttack,
        combatHeavyAttack,
        combatDodge,
        combatVeil,
        combatPotionQuick,
        quickSlotUse,
        bagPause,
        combatQuickItem,
        setCrouch,
        shootAtPointer,
        retryCombat,
        backToMap,
        continueCompletion,
        completeRelationship,
        answerPuzzle,
        startBoss,
        saveAndQuit,
        saveGame,
        loadGame: () => { const ok = loadGame(); if (!fogPainted) rebuildFog(); return ok; },
        // V10.15: Tom's Journal - what's been uncovered so far, for the journal screen to render against
        journalStatus: () => (syncJournalItems(), {
            metTom,
            heavyCdMul,
            seen: { ...journalSeen },
            enemyDead: Object.fromEntries(enemies.map(e => [e.type, !!e.dead])),
            bossDefeated: !!patriciaDefeated
        })
    };
}

