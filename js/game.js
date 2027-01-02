import { StoryController } from './story.js?v=12350';
import { createLevel1, resetRingTutorials, warmLevel } from './levels/level1.js?v=12350';
import { LEVEL2 } from './levels/level2-config.js?v=12350';   // V9.94: Level 2 runs on the Level 1 engine
import { LEVEL6 } from './levels/level6-config.js?v=12350';   // Level 6 (the abandoned fairground): its map and the funhouse so far
import { LEVEL5 } from './levels/level5-config.js?v=12350';   // Level 5 (the content house): only its map so far
import { LEVEL4 } from './levels/level4-config.js?v=12350';   // Level 4 (Candyland), same engine again
import { LEVEL3 } from './levels/level3-config.js?v=12350';   // V11.40: Level 3 (The Lost Souls Club) also runs on the Level 1 engine
import { createLevel3 } from './levels/level3.js?v=12350';
import { playMusic, setLoopSfx, playSfx, audioNeedsClick, playVoiceLine, stopVoiceLine } from './audio.js?v=12350';
import { initSettings, openSettings } from './settings.js?v=12350';
import { resetUnlocks, actionForKey, hintHTML, keyLabel, padLabel, getBindings, getPadBindings, isUsingPad } from './controls.js?v=12350';
import { initCheats, registerCheats } from './cheats.js?v=12350';
import { initGamepad } from './gamepad.js?v=12350';
import { createJournal } from './journal.js?v=12350';
import { SLOT_COUNT, MAX_POINTS, activeKey, getActiveSlot, setActiveSlot, readSlot, clearSlot, slotSummary, anySave, readPoints, addPoint, loadPoint, pointLabel } from './saves.js?v=12350';

const root = document.getElementById('game-root');

function startNewGame(slot){
  setActiveSlot(slot);
  clearSlot(slot);        // only the slot you picked (and confirmed) is wiped
  resetRingTutorials();   // a new game shows the pink / red / yellow ring tutorials again
  resetUnlocks();         // V10.70: ...and introduces the controls one at a time again
  showIntro();
}

function loadSavedGame(slot){
  if(!readSlot(slot)){
    showTitleMessage('That slot is empty.');
    return;
  }
  setActiveSlot(slot);
  setLoopSfx('ambience', false);
  mountLevel1(true, [2, 3, 4, 5, 6].includes(readSlot(slot)?.level) ? readSlot(slot).level : 1);   // V9.94: a slot remembers which level it's on
}

// V11.75: the Soul Turner. level1.js builds the full save of the level Olly is going back to; it becomes the slot's latest save and loads like Load Game.
window.ggRevisit = state => { try { const slot = getActiveSlot(); localStorage.setItem(activeKey(), JSON.stringify(state)); loadSavedGame(slot); } catch(e) {} };

// V11.22: going back to a save point. The point becomes the slot's latest save (see loadPoint in saves.js), then the
// slot loads exactly as "Load Game" does.
function loadSavePoint(slot, id){
  if(!loadPoint(slot, id)){ showTitleMessage('That save point is gone.'); return; }
  loadSavedGame(slot);
}

// V9.31: save slots (five since V11.22). mode 'new' = pick where a new game goes (asks before replacing a save), 'load' = pick a save to continue.
function showSlotPicker(mode){
  const wrap = root.querySelector('.perfect-title-wrap') || root;
  wrap.querySelector('.slot-picker')?.remove();
  const box = document.createElement('div');
  box.className = 'slot-picker';
  const cards = [];
  for(let n=1;n<=SLOT_COUNT;n++){
    const info = slotSummary(n);
    const label = info ? `Level ${info.level || 1} · ${info.kills}/2 Goths beaten${info.points ? ' · ' + info.points + ' save point' + (info.points > 1 ? 's' : '') : ''}${info.when ? ' · ' + info.when : ''}` : 'Empty';
    cards.push(`<button type="button" class="slot-card${info?'':' empty'}" data-slot="${n}" ${mode==='load'&&!info?'disabled':''}><span class="slot-n">SLOT ${n}</span><span class="slot-info">${label}</span></button>`);
  }
  box.innerHTML = `<div class="slot-box"><div class="slot-title">${mode==='new'?'♥ NEW GAME — PICK A SLOT ♥':'♥ LOAD GAME ♥'}</div>${cards.join('')}<div class="slot-confirm" hidden></div><button type="button" class="slot-back">BACK</button></div>`;
  wrap.appendChild(box);
  const confirmBox = box.querySelector('.slot-confirm');
  box.querySelector('.slot-back').addEventListener('click', () => box.remove());
  box.querySelectorAll('.slot-card').forEach(b => b.addEventListener('click', () => {
    const n = +b.dataset.slot;
    if(mode==='load'){
      const pts = readPoints(n);
      if(!pts.length){ box.remove(); loadSavedGame(n); return; }
      // V11.22: this slot has save points: carry on from the latest, or go back to an earlier one
      const sb = box.querySelector('.slot-box');
      sb.innerHTML = `<div class="slot-title">♥ SLOT ${n} ♥</div><div class="slot-points"><button type="button" class="slot-card" data-pt="">CONTINUE<span class="slot-info">${readSlot(n) ? 'Latest · ' + pointLabel({ level: readSlot(n).level, savedAt: readSlot(n).savedAt }) : 'Latest progress'}</span></button>${pts.map(p => `<button type="button" class="slot-card" data-pt="${p.id}">SAVE POINT<span class="slot-info">${pointLabel(p)}</span></button>`).join('')}</div><button type="button" class="slot-back">BACK</button>`;
      sb.querySelector('.slot-back').addEventListener('click', () => { box.remove(); showSlotPicker('load'); });
      sb.querySelectorAll('[data-pt]').forEach(pb => pb.addEventListener('click', () => { const id = pb.dataset.pt; box.remove(); if(id) loadSavePoint(n, id); else loadSavedGame(n); }));
      return;
    }
    const go = () => { document.getElementById('title-screen')?.classList.add('title-leaving'); box.remove(); setTimeout(() => startNewGame(n), 420); };
    if(!readSlot(n)){ go(); return; }
    confirmBox.hidden = false;
    confirmBox.innerHTML = `<div>Slot ${n} already has a saved game. Start over and <b>delete it</b>?</div><div class="slot-confirm-btns"><button type="button" class="slot-yes">YES, REPLACE IT</button><button type="button" class="slot-no">NO, KEEP IT</button></div>`;
    confirmBox.querySelector('.slot-yes').addEventListener('click', go);
    confirmBox.querySelector('.slot-no').addEventListener('click', () => { confirmBox.hidden = true; });
  }));
}

function quitGame(){
  // Browsers generally refuse window.close() unless this tab was script-opened.
  window.close();
  setTimeout(() => {
    root.innerHTML = `
      <section class="quit-screen" aria-label="Game quit">
        <div class="quit-card">
          <div class="quit-skull">☠</div>
          <h1>GOODBYE, GOTH</h1>
          <p>The game has been quit.</p>
          <p class="small">Your browser may not allow a webpage to close its own tab. You can close this tab normally.</p>
        </div>
      </section>`;
  }, 120);
}

function showTitleMessage(message){
  const existing=document.getElementById('title-message');
  if(existing) existing.textContent=message;
  else {
    const el=document.createElement('div');
    el.id='title-message';
    el.className='title-message';
    el.textContent=message;
    root.querySelector('.perfect-title-wrap')?.appendChild(el);
  }
}

// V9.80: new boot flow -> loading bat -> funny disclaimer/credits -> title screen
function showBoot(){
  // V9.80: only show the loading bat + disclaimer on the first load of the session.
  // Save & Quit reloads the page, and should drop straight to the title screen.
  try { if (sessionStorage.getItem('gg_booted')) { playMusic('menu'); showTitle(); return; } sessionStorage.setItem('gg_booted', '1'); } catch (e) {}
  setLoopSfx('ambience', false);
  root.innerHTML = `
    <section class="gg-boot" aria-label="Loading">
      <img class="gg-boot-bat" src="assets/story/loading-bat.webp" alt="">
      <p class="gg-boot-loading">loading the abyss...</p>
    </section>`;
  let done = false;
  const go = () => { if (done) return; done = true; showDisclaimer(); };
  // advance once the key art is ready (or after a short beat, whichever comes first)
  const bat = root.querySelector('.gg-boot-bat');
  if (bat && bat.complete) setTimeout(go, 1300); else { bat?.addEventListener('load', () => setTimeout(go, 900)); setTimeout(go, 2600); }
}

function showDisclaimer(){
  // V9.81: no more boxed card - full-screen rolling credits (the lines scroll up like a film's),
  // and the closing line no longer says "go find your princess" (it was spoiling the later kidnap reveal).
  // V9.82: it now rolls up and SETTLES centered instead of continuing to scroll off the top, so there's time to read it.
  // V9.84: Scarlett's own voice reading the disclaimer plays over a vintage-jazz bed; both
  // fade out into the title screen's menu music once the person moves on.
  // V9.86: the voice used to start the instant this screen rendered - before the credits text had
  // even scrolled up into view - and the button let you skip past it while it was still talking
  // (or, if it had overlapped itself, while TWO copies were talking). Now it waits for the text to
  // arrive, and "ENTER THE ABYSS" / Enter / Space are locked out until the line has genuinely finished.
  root.innerHTML = `
    <section class="gg-boot gg-disclaimer" aria-label="Disclaimer">
      <div class="gg-credits-roll" id="gg-credits-roll">
        <h1 class="gg-disclaimer-title">A Few Solemn Words</h1>
        <p>Goodbye Goth is a work of fiction. Any resemblance to real goths, people or puffles is purely coincidental.</p>
        <p>No eyeliner was wasted in the making of this game. Side effects may include an unexpected urge to listen to The Cure, mild fishnet envy, and a seemingly irrational fear of pale women. Play responsibly.</p>
        <p class="gg-disclaimer-credit">Lovingly handcrafted for Olly.</p>
      </div>
      <button id="gg-disclaimer-go" class="primary gg-disclaimer-skip" type="button" disabled>ENTER THE ABYSS &#9654;</button>
    </section>`;
  playMusic('disclaimer');
  const btn = document.getElementById('gg-disclaimer-go');
  let voiceDone = false;
  const markVoiceDone = () => { if (voiceDone) return; voiceDone = true; btn.disabled = false; };
  // .gg-credits-roll rolls up from below the screen over 4.6s (see css/game.css); with its
  // ease-out curve the text is already readable well before that settles, so 1.5s is a beat
  // after render but still well ahead of the full roll finishing.
  const TEXT_APPEAR_MS = 1500;
  const voiceTimer = setTimeout(() => playVoiceLine('disclaimer-voice', 1, markVoiceDone), TEXT_APPEAR_MS);
  // Safety net: the real clip is ~19.4s. If it's blocked outright (or missing) and never actually
  // plays, don't leave the player stuck forever unable to continue - unlock anyway after a
  // generous ceiling.
  const safetyTimer = setTimeout(markVoiceDone, TEXT_APPEAR_MS + 22000);
  const go = () => {
    if (!voiceDone) return;   // can't enter the abyss until she's finished speaking
    clearTimeout(voiceTimer); clearTimeout(safetyTimer);
    window.removeEventListener('keydown', onKey);
    stopVoiceLine(); playMusic('menu', 1200); showTitle();
  };
  const onKey = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  btn.addEventListener('click', go, { once:true });
  window.addEventListener('keydown', onKey);
}

function showTitle(){
  setLoopSfx('ambience', false);
  root.innerHTML = `
    <section id="title-screen" class="panel title-screen perfect-title-screen" aria-label="Goodbye Goth title screen">
      <div class="perfect-title-wrap">
        <img class="perfect-title-art" src="assets/story/title-screen-perfect.webp" alt="Goodbye Goth title screen">
        <button id="title-art-new" class="title-art-hit" type="button" aria-label="New game"></button>
        <div class="title-menu" role="menu" aria-label="Main menu">
          <button id="title-load" class="title-menu-btn" type="button">LOAD GAME</button>
          <button id="title-settings" class="title-menu-btn" type="button">SETTINGS</button>
          <button id="title-quit" class="title-menu-btn" type="button">QUIT</button>
        </div>
      </div>
    </section>`;

  // Once the title picture is up, quietly fetch the map for whichever level gets opened next: the newest save's level, or Level 1 for a new game.
  const art = root.querySelector('.perfect-title-art'), warm = () => setTimeout(() => {
    const saves = Array.from({ length: SLOT_COUNT }, (_, i) => readSlot(i + 1)).filter(Boolean).sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
    warmLevel(saves[0]?.level || 1);
  }, 600);
  if(art.complete) warm(); else { art.addEventListener('load', warm, { once:true }); art.addEventListener('error', warm, { once:true }); }

  document.getElementById('title-art-new').addEventListener('click', () => showSlotPicker('new'));
  document.getElementById('title-load').addEventListener('click', () => showSlotPicker('load'));
  document.getElementById('title-settings').addEventListener('click', openSettings);
  document.getElementById('title-quit').addEventListener('click', quitGame, { once:true });
}

function showIntro(){
  warmLevel(1);   // a new game: Level 1's map downloads during the intro
  playMusic('', 2500);                        // title song fades out slowly as the intro begins
  setLoopSfx('ambience', true, .4);    // dark ambience under the intro; stops when the cutscene starts
  const story = new StoryController(root, showGothAbyss);
  story.render();
}

function showGothAbyss() {
  playMusic('');   // the cutscene has its own sound
  setLoopSfx('ambience', false);
  root.innerHTML = `
    <section class="abyss-video-screen" id="abyss-video-screen" aria-label="Goth Abyss cutscene">
      <video
        id="abyss-video"
        class="abyss-video"
        src="assets/video/cutscene-intro.mp4"
        playsinline
        preload="auto"
      ></video>
      <button class="skip-cutscene-btn" id="skip-cutscene-btn" type="button">SKIP CUTSCENE →</button>
      <button class="video-play-btn" id="video-play-btn" hidden type="button">▶ PLAY CUTSCENE</button>
    </section>
  `;

  const video = document.getElementById('abyss-video');
  const skipButton = document.getElementById('skip-cutscene-btn');
  const playButton = document.getElementById('video-play-btn');

  const finishCutscene = () => {
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    showAbyssWelcome();
  };

  skipButton.addEventListener('click', finishCutscene, { once: true });
  video.addEventListener('ended', finishCutscene, { once: true });

  video.play().catch(() => {
    playButton.hidden = false;
  });

  playButton.addEventListener('click', () => {
    playButton.hidden = true;
    video.play().catch(() => {
      playButton.hidden = false;
    });
  }, { once: true });
}

function showImageTransitionScreen(image, alt, onContinue, label) {
  root.innerHTML = `
    <section class="full-art-screen" aria-label="${label}">
      <button class="full-art-button" id="full-art-continue" type="button" aria-label="Continue">
        <img class="full-art-image" src="${image}" alt="${alt}">
      </button>
    </section>`;
  // V11.85: ignore clicks for the first half second, so the press that opened this card (a held Enter / Space / controller button) cannot also skip straight through it
  const shownAt = performance.now();
  const cont = document.getElementById('full-art-continue');
  cont.addEventListener('click', function go(e){ if(performance.now() - shownAt < 500) return; cont.removeEventListener('click', go); onContinue(e); });
  // V11.74: if the picture is missing, show a plain text card instead of a broken image (the whole screen is still click-to-continue)
  const img = root.querySelector('.full-art-image');
  img?.addEventListener('error', () => {
    const card = document.createElement('div');
    card.style.cssText = 'display:flex;align-items:center;justify-content:center;width:100%;min-height:60vh;padding:8vw;text-align:center;background:#120a16;color:#f5dce7;font:italic 30px Georgia,serif;';
    card.textContent = alt;
    img.replaceWith(card);
  }, { once: true });
}

function showAbyssWelcome(){
  playMusic('map');   // V9.23: the map music starts as the cutscene ends and the Welcome screen appears
  showImageTransitionScreen(
    'assets/story/goth-abyss-welcome.webp',
    'Welcome to the Goth Abyss screen.',
    showAbyssObjective,
    'Welcome to the Goth Abyss'
  );
}

function showAbyssObjective(){
  showImageTransitionScreen(
    'assets/story/goth-abyss-objective.webp',
    'The Goths have stolen Scarlett. Explore, defeat and solve to rescue her.',
    showControls,
    'Game objective'
  );
}

// V10.52: two explicit tabs (Keyboard / Controller) instead of one auto-detected list - a
// controller player who hasn't touched their controller yet (so isUsingPad() hasn't flipped on)
// would otherwise land on this very first screen seeing keyboard keys and think they need to dig
// into Settings to find controller controls. Defaults to whichever device's already been detected
// in use so far this session, but either tab is one click away regardless.
// V10.70: map basics only. Fight controls are taught in the first fight (the Zombie Goth tutorial),
// and later ones (Heavy, crouch, potion, veil) when the game first needs them.
function controlsRowsHTML(mode){
  const kb = getBindings(), pad = getPadBindings();
  const rows = mode === 'pad'
    ? [
        ['LEFT STICK', 'Move'],
        [padLabel(pad.jump), 'Interact / select'],
        [padLabel(pad.inventory), 'Open inventory (backpack)'],
        ['START', 'Settings'],
        ['IN SETTINGS', 'Save / quit']
      ]
    : [
        ['WASD / ARROWS', 'Move'],
        ['LEFT CLICK / ENTER', 'Pick up / interact'],
        [keyLabel(kb.inventory), 'Open inventory (backpack)'],
        ['O / ⚙ BUTTON', 'Settings'],
        ['IN SETTINGS', 'Save / quit']
      ];
  return rows.map(([key, label]) => `<div class="control-item"><span class="control-key">${key}</span><span class="control-action">${label}</span></div>`).join('');
}
function showControls(){
  let mode = isUsingPad() ? 'pad' : 'kb';
  root.innerHTML = `
    <section class="controls-screen" aria-label="Controls">
      <div class="controls-card">
        <div class="controls-decor" aria-hidden="true">☠ ♥ ☠</div>
        <h1>CONTROLS</h1>
        <div class="controls-tabs">
          <button id="controls-tab-kb" class="controls-tab" type="button">⌨ KEYBOARD</button>
          <button id="controls-tab-pad" class="controls-tab" type="button">🎮 CONTROLLER</button>
        </div>
        <div class="controls-list" id="controls-list"></div>
        <button id="controls-next" class="controls-next" type="button">CLICK TO CONTINUE →</button>
      </div>
    </section>`;
  const list = document.getElementById('controls-list');
  const tabKb = document.getElementById('controls-tab-kb'), tabPad = document.getElementById('controls-tab-pad');
  const render = () => {
    list.innerHTML = controlsRowsHTML(mode);
    tabKb.classList.toggle('active', mode === 'kb');
    tabPad.classList.toggle('active', mode === 'pad');
  };
  tabKb.addEventListener('click', () => { mode = 'kb'; render(); });
  tabPad.addEventListener('click', () => { mode = 'pad'; render(); });
  render();
  document.getElementById('controls-next').addEventListener('click', showLevel1Intro, { once: true });
}

function showLevel1Intro(){
  showImageTransitionScreen(
    'assets/story/level1-entrance.webp?v=12350',
    'Level 1: The Cemetery. Enter if you dare.',
    mountLevel1,
    'Level 1 entrance'
  );
}

// V9.96: the Level 2 title card - shown once, straight after Level 1's Ready button,
// before the Mystical Forest map itself mounts. Mirrors showLevel1Intro's pattern.
function showLevel2Intro(carryOver){
  playMusic('');
  showImageTransitionScreen(
    'assets/story/level2-entrance.webp',
    'Level 2: The Enchanted Forest. Enter if you dare.',
    () => { playMusic('map'); mountLevel1(false, 2, carryOver); },
    'Level 2 entrance'
  );
}

// V11.74: the Level 3 title card (Scarlett's art), shown before the Lost Souls Club map mounts. Same pattern as the Level 2 card:
// the whole picture is the continue button, and a plain text card stands in if the file is missing.
function showLevel3Intro(carryOver){
  playMusic('');
  showImageTransitionScreen(
    'assets/story/level3-entrance.webp',
    'Level 3: The Lost Souls Club. Enter if you dare.',
    () => { playMusic('map'); mountLevel1(false, 3, carryOver); },
    'Level 3 entrance'
  );
}

// Level 5's title card (Scarlett's art, 1 Jan). To use her gold version instead, change this to 'assets/story/level5-entrance-gold.webp'.
const LEVEL5_TITLE_CARD = 'assets/story/level5-entrance.webp';
function showLevel5Intro(carryOver){
  playMusic('');
  showImageTransitionScreen(
    LEVEL5_TITLE_CARD,
    'Level 5: The Content House. Enter if you dare.',
    () => { playMusic('map'); mountLevel1(false, 5, carryOver); },
    'Level 5 entrance'
  );
}

// Level 4's title card (Scarlett's art, 1 Jan).
function showLevel4Intro(carryOver){
  playMusic('');
  showImageTransitionScreen(
    'assets/story/level4-entrance.webp',
    'Level 4: Candyland. Enter if you dare.',
    () => { playMusic('map'); mountLevel1(false, 4, carryOver); },
    'Level 4 entrance'
  );
}

// V9.94: listeners from the previous level are removed when the next one mounts.
let levelListeners = null;
function mountLevel1(loadSaved=false, levelNum=1, carry=null){
  levelListeners?.abort();
  levelListeners = new AbortController();
  const listen = { signal: levelListeners.signal };
  const L2 = { 2: LEVEL2, 3: LEVEL3, 4: LEVEL4, 5: LEVEL5, 6: LEVEL6 }[levelNum] || null;   // V11.40: (named L2 for history: it is whichever of Levels 2/3/4 this is)
  root.innerHTML = `
    <section class="panel game-screen" style="position:relative">
      <div class="game-head">
        <div><strong>LEVEL ${L2 ? L2.number : 1}</strong><div class="small">${L2 ? L2.name : 'THE HAUNTED CEMETERY'}</div></div>
        <div class="stats">
          <span class="pill">🧟 <span id="goth-count">0/2</span></span>
          <span class="pill">🧩 <span id="rel-state">Locked</span></span>
          <span class="pill">♥ <span id="puzzle-state">Locked</span></span>
        </div>
      </div>

      <div id="player-hud" class="player-hud" aria-label="Olly health">
        <div class="player-hud-name">OLLY</div>
        <div class="player-hud-bar" style="position:relative"><div id="player-hp-fill" class="player-hp-fill"></div><div id="player-vial-fill" style="position:absolute;right:0;top:0;height:100%;width:0;background:linear-gradient(90deg,#9b0f2c,#e0173f);pointer-events:none;transition:width .6s"></div></div>
        <div id="player-hp-text" class="player-hp-text">100 / 100 HP</div>
        <div class="hud-btn-row">
          <button id="inventory-button" type="button" style="min-height:34px;padding:6px 10px;font-size:12px;">🎒 BACKPACK <span id="inventory-count">0/6</span></button>
          <button id="hud-gear" class="hud-gear" type="button" title="Settings (O)" aria-label="Settings">⚙</button>
        </div>
        <div id="combo-hud" class="combo-hud" style="display:none" aria-label="Punch combo"><span class="combo-pips"><i></i><i></i><i></i></span><span id="combo-text" class="combo-text"></span></div>
      </div>
      <div class="game-layout">
        <div class="play-column">
          <div class="world-wrap">
            <canvas id="world" width="1536" height="1024" tabindex="0" aria-label="${L2 ? (L2.number === 6 ? 'Level 6 the abandoned fairground' : L2.number === 5 ? 'Level 5 the content house' : L2.number === 4 ? 'Level 4 Candyland' : L2.number === 3 ? 'Level 3 the Lost Souls Club' : 'Level 2 enchanted forest') : 'Level 1 haunted cemetery'}"></canvas>
          </div>
          <div id="dialogue" class="dialogue" aria-live="polite">${L2 ? L2.dialogue.start : 'You wake up somewhere very dark...'}</div>
        </div>
      </div>

      <div id="inventory" class="overlay hidden" style="z-index:40">
        <div class="overlay-box center inventory-box">
          <div class="story-title">OLLY'S BACKPACK</div>
          <div class="inventory-slots" aria-label="Inventory slots">
            <div class="inventory-slot">01</div><div class="inventory-slot">02</div><div class="inventory-slot">03</div>
            <div class="inventory-slot">04</div><div class="inventory-slot">05</div><div class="inventory-slot">06</div>
          </div>
          <p class="inventory-empty-copy">Nothing in here yet. A suspiciously empty bag.</p>
          <button id="journal-open-button" type="button" class="hidden inventory-journal-button"><img src="assets/icons/tom-journal.webp" alt="" draggable="false"><span>TOM'S JOURNAL</span></button>
          <button id="inventory-close" type="button" class="primary inventory-close-button">CLOSE</button>
        </div>
      </div>

      <div id="journal" class="overlay hidden tj-overlay" style="z-index:40" aria-hidden="true"></div>   <!-- V10.65: Tom's Journal - js/journal.js builds the book inside this -->

      <div id="encounter" class="overlay hidden"><div class="overlay-box center encounter-box">
        <img id="encounter-image" class="encounter-art" alt="Encounter artwork">
        <div id="encounter-name" class="story-title">ENCOUNTER</div>
        <div id="encounter-species" class="encounter-species"></div>
        <p id="encounter-text" class="encounter-copy"></p>
        <div class="encounter-actions">
          <button id="encounter-ready" class="primary" type="button">I'M READY</button>
          <button id="encounter-explore" type="button">KEEP EXPLORING</button>
        </div>
      </div></div>

      <div id="combat" class="overlay hidden"><div class="overlay-box combat-box">
        <div class="combat-topline">
          <strong id="combat-name">ZOMBIE GOTH</strong>
          <div class="combat-enemy-hp-wrap">
            <div class="combat-enemy-hp-label">HP <span id="enemy-hp-text">50 / 50</span></div>
            <div class="bar"><div id="enemy-hp"></div></div>
          </div>
          <div id="enemy-stun-wrap" class="combat-stun-wrap hidden">
            <div class="combat-enemy-hp-label"><span id="enemy-stun-label">STUN</span></div>
            <div class="bar stun-bar"><div id="enemy-stun"></div></div>
          </div>
        </div>

        <div class="combat-arena"><canvas id="combat-canvas" width="1440" height="810" aria-label="Combat arena"></canvas></div>

        <div id="combat-status" class="combat-note">The Goth is staring you down.</div>
      </div></div>

      <div id="death" class="overlay hidden"><div class="overlay-box center death-card">
        <div class="death-title">YOU DIED</div>
        <img id="death-image" class="completion-art death-art" src="assets/characters/combat/olly-after-knockout.webp?v=12350" alt="Olly recovering after being knocked out">
        <p id="death-text">The Goths have won this round.</p>
        <div class="story-actions"><button id="retry-combat" class="primary">TRY AGAIN</button><button id="back-map">BACK TO MAP</button></div>
      </div></div>

      <div id="completion" class="overlay hidden"><div class="overlay-box center completion-card">
        <img id="completion-image" class="completion-art" alt="">
        <div id="completion-title" class="story-title completion-title"></div>
        <p id="completion-copy" class="completion-copy"></p>
        <div class="story-actions"><button id="completion-continue" class="primary">KEEP EXPLORING</button></div>
      </div></div>

      <div id="relationship" class="overlay hidden"><div class="overlay-box center relationship-box ironic-box">
        <canvas id="relationship-canvas" width="1" height="1" hidden></canvas>
        <img class="story-art relationship-image" src="assets/story/would-you.webp" alt="Scarlett and Olly in bed, with the words Would You?" />
        <div class="story-title">WOULD YOU...</div>
        <div class="ironic-copy">Sometimes princesses have far too much going on in their heads to get their words out right. In cases like these one can either 1. try to be helpful or 2. take the piss. You chose the latter. Press WOULD YOU? at the correct time to complete the puzzle.</div>
        <div id="would-display" class="minigame-display">“Can I ask you a question... have you ever...”</div>
        <div class="timing-track"><div id="timing-zone" class="timing-zone"></div><div id="timing-cursor" class="timing-cursor"></div></div>
        <button id="would-tap" class="primary timing-button">WOULD YOU?</button>
        <p id="would-feedback" class="small">Listen for the phrase. The timing gets quicker each round.</p>
        <div id="would-pips" class="would-pips" aria-label="Rounds completed"></div>
      </div></div>

      <div id="puzzle" class="overlay hidden"><div class="overlay-box center quiz-box">
        <img class="story-art quiz-image" src="assets/story/princess-quiz.webp" alt="Scarlett, the kidnapped princess, with a warning about getting the answer right">
        
        <p class="quiz-question">What is the correct way to ask a princess to undress?</p>
        <div class="answers quiz-answers">
          <button data-answer="wrong"><strong>A.</strong> “Your Highness, may I assist you with your attire?”</button>
          <button data-answer="wrong"><strong>B.</strong> “Would you kindly remove your garments?”</button>
          <button data-answer="correct"><strong>C.</strong> “Get your kit off, mate.”</button>
          <button data-answer="wrong"><strong>D.</strong> “Princess, the time has come to retire your dress.”</button>
        </div>
        <p id="puzzle-feedback" class="small quiz-feedback" aria-live="polite"></p>
      </div></div>

      <div id="boss-intro" class="overlay hidden patricia-screen">
        <img class="patricia-art" src="assets/story/patricia-encounter.webp" alt="Patricia, the Classic Goth">
        <div class="patricia-card">
          <div class="patricia-title">You've encountered Patricia, The Classic Goth <span class="patricia-species">(Gothicus Tradicionalis)</span>.</div>
          <p>She loves watching you squirm and thinks you're rather adorable. She's terribly bored, so she'll humour you with a fight. Not that you stand much chance of surviving.</p>
          <div class="patricia-btns"><button id="boss-start" class="primary" type="button">I'M READY</button><button id="boss-save-quit" type="button">SAVE AND QUIT</button></div>
        </div>
      </div>

      <div id="win" class="overlay hidden" style="z-index:60;background:#07040a;align-items:center;justify-content:center;overflow:auto"><div class="level-complete">
        <img class="level-complete-art" src="assets/story/level1-complete.webp?v=12350" alt="Level 1 complete: Olly stands victorious while Patricia sits defeated on the cobbles.">
        <div class="level-complete-text" id="win-text"><h2 class="lc-big">Congratulations</h2><p class="lc-sub">You've defeated 1 (one) absolutely terrifying, fishnet-clad, eyeliner-obsessed menace of a woman. At least she didn't make you listen to The Cure. You're one step closer to finding your princess... maybe.</p><p class="lc-ask">Ready for Level 2?</p></div>
        <div class="level-complete-btns"><button id="win-ready" class="primary" type="button">I'M READY</button><button id="win-save-quit" type="button">SAVE AND QUIT</button></div>
      </div></div>
    </section>`;

  if(L2 && L2.boss){   // V9.94: Level 2's boss screen (Sophia) and its end-of-level screen
    const bi = document.getElementById('boss-intro');
    const art = bi?.querySelector('.patricia-art');
    if(art){ art.onerror = L2.boss.fallbackImage ? () => { art.onerror = null; art.src = L2.boss.fallbackImage; } : null; art.src = L2.boss.image; art.alt = L2.boss.name; if(L2.number === 2) art.style.filter = 'saturate(.8)'; }   // V11.77: a boss card may name a stand-in picture; the saturation tweak is Sophia's only   // V11.02: Scarlett found Sophia's picture slightly over-saturated
    const bt = bi?.querySelector('.patricia-title');
    if(bt) bt.innerHTML = `You've encountered ${L2.boss.name} <span class="patricia-species">(${L2.boss.species})</span>.`;
    const bp = bi?.querySelector('.patricia-card p');
    if(bp) bp.innerHTML = L2.boss.text.split('\n\n').map(line => line.replace(/\n/g, '<br>')).join('<br><br>');
    const win = document.getElementById('win');
    const wa = win?.querySelector('.level-complete-art');
    if(wa){ wa.src = L2.complete.image; wa.alt = `Level ${L2.number} complete`; }
    const set = (sel, txt) => { const el = win?.querySelector(sel); if(el) el.textContent = txt; };
    set('.lc-big', L2.complete.big); set('.lc-sub', L2.complete.sub); set('.lc-ask', L2.complete.ask);
  }

  const ui = {
    canvas:document.getElementById('world'), dialogue:document.getElementById('dialogue'),
    hpEl:document.getElementById('player-hp-text'), hpFill:document.getElementById('player-hp-fill'), vialFill:document.getElementById('player-vial-fill'), gothEl:document.getElementById('goth-count'), relEl:document.getElementById('rel-state'), puzzleEl:document.getElementById('puzzle-state'),
    inventory:document.getElementById('inventory'), inventoryButton:document.getElementById('inventory-button'), inventoryClose:document.getElementById('inventory-close'),
    journal:document.getElementById('journal'), journalOpenButton:document.getElementById('journal-open-button'),
    encounter:document.getElementById('encounter'), encounterImage:document.getElementById('encounter-image'), encounterName:document.getElementById('encounter-name'), encounterSpecies:document.getElementById('encounter-species'), encounterText:document.getElementById('encounter-text'), encounterReady:document.getElementById('encounter-ready'), encounterExplore:document.getElementById('encounter-explore'),
    combat:document.getElementById('combat'), combatCanvas:document.getElementById('combat-canvas'), combatName:document.getElementById('combat-name'), enemyHp:document.getElementById('enemy-hp'), enemyHpText:document.getElementById('enemy-hp-text'), enemyStunWrap:document.getElementById('enemy-stun-wrap'), enemyStun:document.getElementById('enemy-stun'), enemyStunLabel:document.getElementById('enemy-stun-label'), combatStatus:document.getElementById('combat-status'),
    death:document.getElementById('death'), deathText:document.getElementById('death-text'), retryCombat:document.getElementById('retry-combat'), backMap:document.getElementById('back-map'),
    completion:document.getElementById('completion'), completionImage:document.getElementById('completion-image'), completionTitle:document.getElementById('completion-title'), completionCopy:document.getElementById('completion-copy'), completionContinue:document.getElementById('completion-continue'),
    relationship:document.getElementById('relationship'), relationshipCanvas:document.getElementById('relationship-canvas'), wouldDisplay:document.getElementById('would-display'), wouldTap:document.getElementById('would-tap'), wouldFeedback:document.getElementById('would-feedback'), timingZone:document.getElementById('timing-zone'), timingCursor:document.getElementById('timing-cursor'),
    puzzle:document.getElementById('puzzle'), puzzleFeedback:document.getElementById('puzzle-feedback'), bossIntro:document.getElementById('boss-intro'), bossStart:document.getElementById('boss-start'), win:document.getElementById('win'), replay:document.getElementById('replay')
  };

  initSettings();
  playMusic('map');   // map + story music (assets/audio/music/map.mp3); starts after the first click
  const level = createLevel1(ui, { level: levelNum, carry, loading: loadSaved });
  ui.encounterReady.addEventListener('click',()=>level.confirmEncounter());
  ui.encounterExplore.addEventListener('click',()=>level.closeEncounter());
  ui.retryCombat.addEventListener('click',()=>level.retryCombat());
  ui.backMap.addEventListener('click',()=>{ if(ui.backMap.dataset.mode==='quit') level.saveAndQuit(); else level.backToMap(); });
  ui.completionContinue.addEventListener('click',()=>level.continueCompletion());
  ui.wouldTap.addEventListener('click',()=>level.completeRelationship());
  ui.bossStart.addEventListener('click',()=>level.startBoss());
  document.getElementById('boss-save-quit')?.addEventListener('click',()=>level.saveAndQuit());
  document.getElementById('win-save-quit')?.addEventListener('click',()=>level.saveAndQuit());
  // V9.84-preview: Ready now genuinely progresses into the Level 2 preview (mountLevel2,
  // same screen the ?level=2 debug entry point shows) instead of the old "Coming Soon"
  // stub - Scarlett asked to test the real end-of-Level-1 handoff itself, cheat-triggered
  // via "level2" in the cheat console rather than only reachable by beating Patricia.
  // Note this swaps the REAL win-ready button too, not just the cheat path, since they're
  // the same button - so actually finishing Level 1 for real now leads here as well.
  // V9.94: Level 1's Ready goes into the real Level 2 (same engine), carrying Olly's rewards over.
  // Level 2's Ready: Level 3 isn't built yet.
  document.getElementById('win-ready')?.addEventListener('click',()=>{
    if(L2 && L2.number === 2){ const carryOver = level.carryState?.(); level.stop(); playMusic('map'); mountLevel1(false, 3, carryOver); return; }   // Level 2's Ready goes on to Level 3 (same hand-over as the 'club' cheat)
    if(L2 && L2.number === 3){ const carryOver = level.carryState?.(); level.stop(); showLevel4Intro(carryOver); return; }   // Level 3's Ready goes on to Level 4, through its title card
    if(L2 && L2.number === 4){ const carryOver = level.carryState?.(); level.stop(); showLevel5Intro(carryOver); return; }   // Level 4's Ready goes on to Level 5, through its title card
    if(L2 && L2.number === 5){ const carryOver = level.carryState?.(); level.stop(); playMusic('map'); mountLevel1(false, 6, carryOver); return; }   // V12.25: Level 5's Ready goes on to Level 6, the same way
    if(L2){ const a = document.querySelector('#win .lc-ask'); if(a) a.textContent = `Level ${L2.number + 1} is still being built. Save and Quit for now - your progress is kept.`; return; }
    const carryOver = level.carryState?.();
    level.stop();
    showLevel2Intro(carryOver);   // V9.96: title card plays before the Level 2 map mounts
  });
  // V9.85: pass which wrong button this is (0,1,2 in DOM order) so each one gets its own stable
  // voice line for the life of one Princess Question, instead of a fresh random pick every click.
  // V9.94: worked out at click time, because Level 2 relabels the answers when its question opens.
  document.querySelectorAll('[data-answer]').forEach(b=>b.addEventListener('click',()=>{
    const wrongBtns = [...document.querySelectorAll('#puzzle [data-answer="wrong"]')];
    level.answerPuzzle(b.dataset.answer, b.dataset.answer==='wrong' ? Math.max(0, wrongBtns.indexOf(b)) : undefined);
  }));
  ui.combatCanvas.addEventListener('mousedown',e=>{
    if(e.button!==2) return;   // V9.31: punching is the X key only (left-click is kept free for shooting arrows later)
    e.preventDefault();
    e.stopPropagation();
    if(e.button===2){
      level.combatDodge();
    }
  });
  ui.combatCanvas.addEventListener('contextmenu',e=>e.preventDefault());
  ui.combatCanvas.addEventListener('auxclick',e=>e.preventDefault());
  function toggleInventory(){
    if(!ui.inventory) return;
    const open = ui.inventory.classList.toggle('hidden') === false;
    if(open){
      level.setMoveKey?.('w',false); level.setMoveKey?.('a',false); level.setMoveKey?.('s',false); level.setMoveKey?.('d',false);
      ui.inventory.setAttribute('aria-hidden','false');
      playSfx('backpack-open');   // V11.75: Scarlett's zip sound, only when the bag OPENS (closing and using an item stay silent)
      if(isInFight()) level.bagPause?.(true);   // V10.99: the backpack pauses a fight while it's open
    } else {
      ui.inventory.setAttribute('aria-hidden','true');
      level.bagPause?.(false);
    }
  }
  ui.inventoryButton?.addEventListener('click',()=>toggleInventory(true));
  document.getElementById('hud-gear')?.addEventListener('click',e=>{ e.currentTarget.blur(); openSettings(); });
  ui.inventoryClose?.addEventListener('click',()=>toggleInventory(false));

  // V10.65: Tom's Journal rebuilt to the two-tab design (The Inhabitants / The Goth Abyss) - the
  // book lives in js/journal.js and its words in js/journal-data.js. It's rebuilt from
  // level.journalStatus() every time it opens, so it always shows exactly what's been found.
  // level1.js calls ui.journalNotify(key) the first time something's discovered (once Tom's
  // handed the journal over) for the small NEW JOURNAL ENTRY / ENTRY UPDATED pop-up.
  const journal = createJournal({
    root: ui.journal,
    getStatus: () => level.journalStatus?.() || {},
    inFight: () => isInFight(),
    onOpen: () => { level.setMoveKey?.('w',false); level.setMoveKey?.('a',false); level.setMoveKey?.('s',false); level.setMoveKey?.('d',false); }
  });
  ui.journalNotify = key => journal.notify(key);
  const toggleJournal = open => journal.toggle(open);
  window.ggTurnJournalPage = dir => journal.turn(dir);   // so gamepad.js (LB/RB) can flip entries without importing this module
  // V10.18: Tom's Journal opens from inside the backpack (a HUD button of its own kept clipping
  // off the right edge of the screen) - so opening it also closes the inventory first.
  ui.journalOpenButton?.addEventListener('click',()=>{ toggleInventory(false); toggleJournal(true); });
  ui.journal?.addEventListener('click',e=>{ if(e.target.closest('#journal-close')) toggleJournal(false); });

  const MOVE_KEY = { up:'w', down:'s', left:'a', right:'d' };
  // V10.50: Punch and Heavy Attack are separate keys now (no more tap-vs-hold on one key) - each
  // just fires immediately on keydown. If Heavy isn't unlocked yet, combatHeavyAttack() itself
  // shows the "locked" message and does nothing, same as it always has.
  function isInFight(){ return !ui.combat.classList.contains('hidden'); }   // V9.94: Devil's Fingers / Sophia have their own arena
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey || e.metaKey || e.altKey) return;
    const act = actionForKey(e.key);
    if(!ui.journal?.classList.contains('hidden')){   // V10.15: Tom's Journal - no map/combat input while it's open (V10.65: checked before the bound-key filter, so the arrows/Escape always work here)
      if(act==='inventory' && !e.repeat){ e.preventDefault(); toggleJournal(false); return; }
      if(e.key==='Escape') toggleJournal(false);
      else if(e.key==='ArrowLeft') journal.turn(-1);      // V10.50: page the book with the arrow keys
      else if(e.key==='ArrowRight') journal.turn(1);
      else if(e.key==='ArrowUp') { e.preventDefault(); journal.cycleSection(-1); }   // V10.65: Up/Down flip between the sections
      else if(e.key==='ArrowDown') { e.preventDefault(); journal.cycleSection(1); }
      return;
    }
    // V11.10: Escape closes the backpack, like it already closes Settings and the journal
    if(e.key==='Escape' && ui.inventory && !ui.inventory.classList.contains('hidden') && !document.querySelector('.gg-settings.open')){ e.preventDefault(); toggleInventory(); return; }
    if(!act) return;
    if(act==='inventory' && !e.repeat){ e.preventDefault(); toggleInventory(); return; }
    if(!ui.inventory?.classList.contains('hidden')) return;
    const inFight = isInFight();
    if(act==='dodge' && inFight){
      e.preventDefault();
      if(!e.repeat) level.combatDodge?.();
      return;
    }
    if((act==='crouch' || (act==='down' && e.isTrusted)) && inFight){   // V10.69: S / Down arrow crouches in a fight too (real keyboard only, so pushing the controller stick down doesn't)
      e.preventDefault();
      if(!e.repeat) level.setCrouch?.(true);
      return;
    }
    if(act==='attack' && inFight){
      e.preventDefault();
      if(!e.repeat) level.combatAttack?.();
      return;
    }
    if(act==='heavy' && inFight){
      e.preventDefault();
      if(!e.repeat) level.combatHeavyAttack?.();
      return;
    }
    // V11.15: these two keys are the QUICK-DEPLOY slots now: 'veil' action = quick slot 1 (K / D-pad up), 'potion' action = quick slot 2 (P / D-pad down).
    // They use whatever item the player has put in that slot of the backpack (see quickSlotUse in level1.js).
    if((act==='veil' || act==='potion') && inFight){
      e.preventDefault();
      if(!e.repeat) level.quickSlotUse?.(act==='veil' ? 0 : 1);
      return;
    }
    if(MOVE_KEY[act]){ e.preventDefault(); level.setMoveKey?.(MOVE_KEY[act],true); return; }
    if(act==='jump'){ e.preventDefault(); if(!e.repeat) level.primaryAction(); return; }
  }, listen);
  // Save lives in Settings now: the Settings window calls this.
  // V11.22: SAVE POINT = a normal save, plus a copy kept as a save point in the slot you are playing in.
  window.ggSaveGame = () => { try { const ok = !!level.saveGame(); if(ok){ const slot = getActiveSlot(); addPoint(slot, readSlot(slot), 'manual'); } return ok; } catch(e) { return false; } };
  window.ggListPoints = () => readPoints(getActiveSlot()).map(p => ({ id: p.id, label: pointLabel(p) }));
  window.ggMaxPoints = MAX_POINTS;
  window.ggLoadPoint = id => { try { level.stop(); loadSavePoint(getActiveSlot(), id); return true; } catch(e) { return false; } };
  window.ggSaveAndQuit = () => { try { level.saveAndQuit(); } catch(e) {} };
  window.addEventListener('keyup',e=>{
    const act = actionForKey(e.key);
    if(act==='crouch' || act==='down') level.setCrouch?.(false);
    if(MOVE_KEY[act]) level.setMoveKey?.(MOVE_KEY[act],false);
  }, listen);
  // V10.3: "stuck walking in place" bug - if the window/tab loses focus while a direction is
  // held (switching apps, clicking another window, a held modifier combo swallowing the
  // keyup), the browser never sends that key's keyup and setMoveKey never hears about it, so
  // Olly reads as permanently "moving" in that direction until the same key happens to be
  // pressed and released again. Clear every direction whenever the window loses focus or the
  // tab is hidden, so a missed keyup can never leave him walking against nothing.
  // V10.16: the same missed-keyup risk applies to crouch (he'd be stuck crouched).
  const clearAllMoveKeys = () => {
    for (const k of Object.values(MOVE_KEY)) level.setMoveKey?.(k, false);
    level.setCrouch?.(false);
  };
  window.addEventListener('blur', clearAllMoveKeys);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearAllMoveKeys(); });
  // V10.70: lets the "sophia" cheat work from Level 1 - drops you straight onto the Level 2 map
  // (no title card), carrying Olly's stats over, the same way finishing Level 1 would.
  if(levelNum !== 1) level.cheat.goToLevel1 = () => { const c = level.carryState?.(); level.stop(); playMusic('map'); mountLevel1(false, 1, c); return true; };   // V11.72: the cheat menu can go back to Level 1
  if(levelNum !== 2) level.cheat.goToLevel2 = () => { const c = level.carryState?.(); level.stop(); playMusic('map'); mountLevel1(false, 2, c); return true; };
  // V11.40: the "club" cheat code drops you into Level 3 (The Lost Souls Club), carrying Olly's stats over
  if(levelNum !== 3) level.cheat.goToLevel3 = () => { const c = level.carryState?.(); level.stop(); showLevel3Intro(c); return true; };   // V11.74: through the Level 3 title card, like Level 2
  if(levelNum !== 4) level.cheat.goToLevel4 = () => { const c = level.carryState?.(); level.stop(); playMusic('map'); mountLevel1(false, 4, c); return true; };
  if(levelNum !== 5) level.cheat.goToLevel5 = () => { const c = level.carryState?.(); level.stop(); playMusic('map'); mountLevel1(false, 5, c); return true; };
  if(levelNum !== 6) level.cheat.goToLevel6 = () => { const c = level.carryState?.(); level.stop(); playMusic('map'); mountLevel1(false, 6, c); return true; };
  if(levelNum !== 4) level.cheat.titleLevel4 = () => { const c = level.carryState?.(); level.stop(); showLevel4Intro(c); return true; };   // "go level 4" shows the title card first
  if(levelNum !== 5) level.cheat.titleLevel5 = () => { const c = level.carryState?.(); level.stop(); showLevel5Intro(c); return true; };   // "go level 5" shows the title card first; the other Level 5 cheats still jump straight in
  registerCheats(level.cheat);
  level.start();
  if(loadSaved){
    requestAnimationFrame(() => {
      const ok = level.loadGame();
      if(!ok) showTitleMessage('No saved game found.');
    });
  }
}

// V9.85-preview: Level 3 has no theme/map of its own yet, so this is just the relocated
// "Princess Burrito" minigame (see level3.js) shown full-screen, reachable the same
// debug-only way as Level 2 (?level=3). Not reachable from normal play, nothing here is
// committed/pushed until reviewed.
function mountLevel3(){
  root.innerHTML = `
    <section class="panel game-screen" style="position:relative">
      <div class="game-head">
        <div><strong>LEVEL 3 (PREVIEW)</strong><div class="small">THEME TBD - the relocated Princess Burrito minigame, work in progress</div></div>
      </div>
      <div class="game-layout">
        <div class="play-column">
          <div class="world-wrap">
            <canvas id="world3" width="1536" height="1024" tabindex="0" aria-label="Level 3 preview minigame"></canvas>
          </div>
        </div>
      </div>
      <div style="position:absolute;top:10px;right:10px;z-index:50">
        <button id="l3-exit" type="button" style="min-height:34px;padding:6px 10px;font-size:12px;">EXIT PREVIEW</button>
      </div>
    </section>`;

  const ui3 = { canvas: document.getElementById('world3'), onExit: () => exitLevel3() };
  const level3 = createLevel3(ui3);

  function exitLevel3(){
    level3.stop();
    document.getElementById('l3-exit')?.removeEventListener('click', exitLevel3);
    showBoot();
  }
  document.getElementById('l3-exit')?.addEventListener('click', exitLevel3);

  level3.start();
}

// One click sound for every menu / story / dialogue button. Map icons, pickups and fights have their own sounds.
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button, [role="button"]');
  if (b && !b.disabled && !b.closest('#combat .combat-arena') && !b.closest('#journal') && b.id !== 'journal-open-button') playSfx('click');   // 21 Dec: the journal has its own sounds (book open / page turn / close)
}, true);
initSettings();
initCheats();
initGamepad();
// Browsers will not play sound until the page has been clicked once. If Sound is remembered as ON, say so on the title screen.
if (audioNeedsClick()) {
  const hint = document.createElement('div');
  hint.textContent = '🔊 CLICK ANYWHERE TO START THE MUSIC';
  hint.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:800;padding:6px 14px;border-radius:999px;background:rgba(20,12,24,.7);color:#e9c9d8;font:700 12px Georgia,serif;letter-spacing:.18em;pointer-events:none;animation:ggPulse 1.6s ease-in-out infinite';
  const st = document.createElement('style'); st.textContent = '@keyframes ggPulse{0%,100%{opacity:.45}50%{opacity:1}}';
  document.head.appendChild(st); document.body.appendChild(hint);
  window.addEventListener('pointerdown', () => hint.remove(), { once: true });
  window.addEventListener('keydown', () => hint.remove(), { once: true });
}
// V9.84: menu music used to start here unconditionally, underneath the loading bat AND
// the disclaimer screen, which left the disclaimer with no music bed of its own. Now the
// disclaimer starts its own jazz bed (see showDisclaimer) and fades into 'menu' itself
// when the person moves on, so this only needs to kick off music for the debug previews
// below, which skip the boot flow (and its music) entirely.
// V9.84-preview: debug-only entry straight into the Level 2 scaffolding via ?level=2 in
// the URL, so Scarlett can look at it without this touching the real title -> Level 1 ->
// "Coming Soon" flow at all. Remove this (and mountLevel2/level2.js) once Level 2 is ready
// to be the real handoff target.
{
  const debugLevel = new URLSearchParams(location.search).get('level');
  if (debugLevel === '1') { playMusic('map'); mountLevel1(false, 1); }   // V11.40: straight into Level 1 (for testing)
  else if (debugLevel === '2') { playMusic('map'); mountLevel1(false, 2); }   // V9.94: straight into the real Level 2 (for testing)
  else if (debugLevel === '3') { playMusic('map'); mountLevel1(false, 3); }   // V11.40: the real Level 3 (The Lost Souls Club)
  else if (debugLevel === '4') { playMusic('map'); mountLevel1(false, 4); }   // Level 4 (Candyland)
  else if (debugLevel === '5') { playMusic('map'); mountLevel1(false, 5); }   // Level 5 (the content house, map only)
  else if (debugLevel === '6') { playMusic('map'); mountLevel1(false, 6); }   // Level 6 (the fairground and the funhouse)
  else if (debugLevel === 'burrito') { playMusic('menu'); mountLevel3(); }   // the old stand-alone Princess Burrito preview
  else showBoot();   // V9.80: loading bat -> disclaimer (own music) -> title
}
