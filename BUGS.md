# Bug tracker

How this works: just tell me what you hit, whenever you hit it, in whatever
words — you never have to re-describe something once it's in here. I log
every report the moment you mention it, even ones I haven't started on, so
nothing gets lost across sessions. We don't have to fix things in the order
you found them; I'll pick a sensible order (usually: fast, sure fixes first,
then the ones that need real investigation) and say what I'm picking up next.

Level 2 issues stay in the Level 2 chat, not here.

**Status key:**
- 🆕 reported — logged, not yet looked at
- 🔍 investigating — looking into root cause
- 🛠 fix pushed — code changed and pushed to Testing5, not yet confirmed in-game
- ✅ verified — you (or I, via direct testing) confirmed it in the actual game
- ❓ needs your decision — not a bug, a design/content choice I shouldn't make alone

A fix only becomes ✅ after it's actually been seen working, not just reasoned
about — if I mark something 🛠 and you play it and it's still broken, tell me
and it goes back to 🔍, same bug, no need to re-explain it from scratch.

---

## Open

### Controls (keyboard vs. controller)
- 🆕 Give keyboard its own dedicated Heavy Attack key (default **Z**,
  rebindable), separate from Punch — decided, see ❓ section for why.
  Controller is unaffected (stays Y: punch tap / heavy hold).
- 🆕 The in-game "CONTROLS" popup is showing mixed/wrong bindings — e.g. it
  lists "X: Punch (tap) / Heavy (hold)" (will need updating once Z exists).
  It also shows "C: Crouch" with no controller equivalent shown alongside it.
  Likely contributor to heavy attack "not working" in a recent session.
- 🆕 Whole CONTROLS screen needs rebuilding so keyboard and controller never
  show mixed together — either detect which you're using (like the live
  in-combat hint chips already do) or let you pick keyboard/controller when
  you open it, and always point to Settings → Controls as where to rebind.
- 🆕 "HEAVY ATTACK UNLOCKED" popup: remove the device-specific instruction
  line ("Press to unleash your heavy attack") since it's wrong depending on
  device. Keep "It's got some kick to it — 20 damage · 60s cooldown", and add
  a small line underneath: "Controls can be found and adjusted in Settings."

### Devil's Fingers fight
- 🛠 She rendered comically oversized (tentacles filling most of the screen) → all 6 animations
  were rebuilt from fresh footage with consistent cropping/scale, and RS recalibrated against
  Olly's own true height. Pushed V10.26. **Needs you to check it actually looks right now** -
  if she's still too big once V10.26 is actually live for you (not the cached V10.25 you were
  looking at), tell me and I'll cut the scale further.
- 🛠 The grab skipped straight from "walking" to "in her mouth" with the whole reach/catch/pull-in
  missing → the grab used to be one clip faked into two states via frame-index math, and the
  "reaching" state had no draw mapping at all (silently fell back to a default idle pose). Split
  into two real animations (catch, struggle) and wired the reach-in to actually play. Pushed
  V10.26. **Needs you to check the full sequence start to finish.**
- 🆕 She looks like she's floating above the ground rather than standing on it - same issue as
  Chain Goth's, see the Level 2 Chain Goth section below for the annotated screenshot and notes
  (it's one underlying issue, affecting both fights on this level).
- 🆕 Her burrow/disappear attack doesn't visibly travel between where she sinks and where she
  resurfaces - she just jumps straight to the new spot without using her own sunk-underground
  moment, so it reads as her randomly teleporting around rather than burrowing over to you.
- 🆕 During the grab's "thrown down" state, Olly can still press Jump and the jump sound plays,
  even though he's visually down and the fight is supposed to have taken control away from you -
  an input-lock bug specific to that state.
- 🆕 General: this fight is hard to properly critique right now because several things are
  happening on top of each other (size + grounding + the grab's missing middle) - worth a fresh
  look together once the above are sorted, rather than trying to judge it as one pass now.

### Chain Goth fight (Level 2 - the harder rematch)
- 🆕 Olly and Chain Goth both look too high up / floating, same as Devil's Fingers above. I
  checked the numbers: the floor height they're drawn at is the literal same constant used in
  Level 1 (where it looks fine), and measured against both background images directly, that
  height lines up with each image's own "where the ground starts" - so it's not simply wrong
  math. Scarlett sent an annotated screenshot marking roughly 90-100px lower (in screenshot
  pixels) as where she wants them. My read: Level 2's background is a wide-open grass field with
  no close-up texture or perspective lines near the bottom of frame (unlike Level 1's tiled
  stone floor), so there's nothing in the art itself giving a strong "this is the near-ground
  plane" cue - that's likely why a numerically-correct position still reads as floating here.
  Fix is probably a Level-2-specific floor offset (lower than Level 1's), tuned by eye against
  her actual markup rather than guessed from a photo of a screen. Not done yet.
- 🆕 Her animations/attacks look like lower quality in this fight than the same fight in Level 1,
  even though it's confirmed to be the exact same sprites/code running both times - not yet
  investigated why (candidates to check: something about the Level 2 background making her read
  worse by contrast, or a render setting that differs between the two levels' fight screens).

### Map / movement
- 🆕 Olly's map walk-cycle animation still reads as too slow vs. his actual
  movement speed, in **all directions**, not just side-on (side-on was sped
  up in V10.21). Ask: speed the whole map walk-cycle animation up ~20% across
  all directions.
- 🆕 Pickup/interact range is too generous — if an object is visible on
  screen, it can currently be clicked/picked up from far away (e.g. the key,
  screenshot: Olly nowhere near it). Should require being close/next to it.
- 🆕 Olly can currently walk straight over map icons (Chain Goth, Zombie
  Goth, the key, the question mark, the puzzle piece) instead of them
  blocking him. Wants: these act as real obstacles — must click to interact
  to get past that part of the map, and must be adjacent to click them (no
  starting a fight from across the map).

### Zombie Goth fight
- 🆕 Walk animation needs a full redo, not another patch — green-screen
  background is still visibly present in it.

### Chain Goth fight
- 🆕 Hair transparency bug in the 3-2-1 intro sequence — parts of her hair
  go transparent when they shouldn't. Happened too fast to screenshot;
  reproduce by watching the 3-2-1 intro closely (maybe frame-by-frame).
- 🆕 Sound effects (not music) can silently drop out after the yellow
  attack-tutorial popup appears and the fight resumes, and stay gone until
  the game is paused and unpaused again. Root cause isn't the pause itself —
  it's specifically tied to that tutorial popup.

### Patricia — visuals
- 🛠 Green/translucent outline on her sprite — three rounds, same bug:
  - V10.37 fixed a *timing* bug (a loading race could draw her raw,
    un-despilled image for a moment) — real, but not what you were
    actually seeing, per your screenshot.
  - V10.41: you sent the raw green-screen source clip, which confirmed
    there's no sage/green detailing on her actual costume at all — it was
    leftover chroma-key contamination along her edges. Fixed by baking a
    black outline around every edge of all 8 atlas sheets (same trick as
    Zombie Goth). Verified pixel-clean, zero green-excess pixels, but you
    called it back: "too cartoonish."
  - V10.43: reverted the baked outline on all 8 sheets (back to the
    original art, despill-only). The runtime despill fix (timing bug) and
    the tightened 90%→100% alpha fade both stay — those are real,
    low-risk improvements independent of the outline question. This still
    leaves some chroma fringe visible on the 7 packs with no raw source
    footage. Scarlett confirmed (Dec 2) the outline fringe was only ever
    visible on the intro pack — the other 7 are fine as despill-only, no
    re-key needed there. Needs her eyes on the despill-only intro look
    before this moves to ✅.
- 🆕 Re-key the intro animation from the raw green-screen clip
  (Pat321.mp4) as a proper from-scratch chroma-key extraction, replacing
  `pat-intro.webp`, instead of relying on despill/outline hacks. Scoped
  to intro only (confirmed Dec 2) — the other 7 packs don't need this.
  Biggest remaining item on her list — not started yet. Open question:
  the raw clip has 145 frames but the current atlas only has 49
  (subsampled ~1-in-3), so a re-key needs to either match that exact
  frame count/grid to avoid touching the atlas frame-coordinate tables
  elsewhere in the code, or deliberately redo those tables for a new
  layout.
- ✅ V10.43 — Intro ping-pong loop: you confirmed the loop itself reads
  fine now, just too fast. Slowed it down 20% (70ms/frame → 84ms/frame).
- ✅ V10.43 — Speech bubble: pink double-line border dropped entirely
  (plain dark-ink border now, matching the fill instead of standing out),
  bubble shrunk 20% across the board (font, padding, height, corner cut,
  star size). Position left as-is, per the original "first pass" plan.
  Verified in a live render.
- 🆕 Half-health transition: she appears bigger than she should be (possibly
  from the recent rebuild) — needs checking against her normal in-fight size.

### Patricia — fight entry
- 🔍 On loading into the fight: the wrong sprite shows (her walking sprite),
  it stays then shrinks, then her death-cutscene audio ("no it can't be,
  this isn't over") starts playing even though the fight hasn't begun.
  Investigated via an instrumented live test of a fresh walk-up-to-her
  entry: only a muted, self-correcting warm-up blip of the death video
  fires at fight start, nothing audible, no wrong sprite - couldn't
  reproduce that way. Working theory: this happens specifically after
  Load Game / Try Again rather than a fresh approach, because of how the
  save flag that means "resume her at half health" (`bossIntroPending` +
  `patCheckpoint`) never gets cleared by actually beating her - if a save
  ever lands during the death cutscene or the reward screen (before the
  game's fully back on the map), loading it could resume the fight
  mid-stage-2 instead of a clean restart. Waiting on Scarlett to confirm
  whether her repro was a fresh approach or a loaded save before digging
  further in the right place.

### Patricia — combat/collision
- 🆕 Can run behind her and hide there during her attacks (confirmed by
  screenshot — Olly fully hidden behind her). This should not be possible.
  Jumping over her should stay possible (consistent with every other fight
  teaching that mechanic) — it's specifically running-behind-and-hiding
  that's the problem, not jumping over.
- 🛠 Crouch (C) "does not work at all" in the Patricia fight — confirmed
  by Scarlett directly on V10.25, still reported again on a later build.
  Investigated end-to-end: the underlying mechanism (crouching flag,
  `setCrouch`, the jab-spray collision-skip) tested clean via a
  controlled headless browser run — holding crouch reliably blocked a
  forced jab (100hp → 100hp) while not holding it took the hit (100hp →
  86hp). The real bug found: **holding Crouch in combat gave zero visual
  feedback** — Olly's sprite never changed pose, there was no distinct
  combat-crouch art at all, so from the player's side the button looked
  completely dead even though it was quietly doing its job. V10.43:
  reused the existing map crouch-walk clip as a combat crouch pose
  (scaled ~78% of his idle height) so holding Crouch now visibly ducks
  him. Verified in a live render — he clearly crouches now. Scarlett
  confirmed (Dec 2) she's on keyboard, which is exactly the input path
  tested clean above, so V10.43 should resolve this for her directly.
  The fix isn't input-specific either way (it just makes the existing
  `crouching` flag visible, however it gets set), so it should hold for
  gamepad too if that's ever used. Needs a real playtest on V10.43+ to
  confirm before this moves to ✅.
- 🆕 Sword lunge doesn't visually land near Olly's head — (note: may become
  moot if the standalone sword-swipe attack is scrapped per below; the
  purple-cloud-into-sword-swipe combo version would still need this checked.)

### Patricia — the jab / "pink" attack
- 🛠 Was still firing as one orb, not a spray — rebuilt in V10.35 as several
  small glass shards leaving the umbrella together (see makePatSpray),
  fanned across the same chest-height band, instead of one ball. Same
  speed/damage/duck-window as before (not a balance change, just the
  shape). Preview screenshots + a GIF sent to Scarlett; not yet confirmed
  live in-game against a real crouch input now that crouch has visible
  feedback (see the crouch fix above) — worth a real playtest next.
- ✅ Fixed (V10.38) — "it hits me even when I try to jump over it": the
  tutorial card was the culprit. It had been reverted to the generic
  'pink' card ("Dodge or jump in whichever direction you fancy"), but this
  attack can only be ducked, not jumped. Rewired to the already-written,
  correct 'duck' card ("jumping won't help you here - hold Crouch to duck
  underneath it"). Ring still draws pink (duck shares its colour); only
  the pop-up text changed.
- 🆕 The orb/pink attack is supposed to be the easiest attack but is
  currently the most punishing — it tracks and hits even when jumped over
  or when Patricia's already been hit. Should feel fairer now it's a
  spray rather than a single precise ball, but not a balance pass on its
  own — will reassess once crouch works and this can actually be played.
- 🆕 Scrap the sword-swipe as its own standalone attack entirely — it's
  "incredibly glitchy and laggy" and the art looks bad, a month of attempted
  fixes hasn't resolved it. Fold the sword swipe into the purple-cloud attack
  only (purple cloud → disappearing into a sword swipe), which already looks
  good. A replacement third attack may come later (her idea, TBD).

### Patricia — half-health cutscene
- 🆕 If Patricia is cornered when the half-health trigger fires, the
  cutscene/zoom plays with her off-screen (happened when Scarlett hit her
  while cornered) — wants her to stumble toward the middle/past Olly first
  if she's cornered, so the cutscene is never off-screen.
- 🆕 The zoom-in-then-immediately-zoom-back-out reads as a pointless camera
  shake rather than a cutscene beat. Open to fixing it properly or scrapping
  it outright — wants my take on which.

### Rewards & items
- 🆕 "Try Again" (after dying, in ANY fight — Zombie Goth, Chain Goth,
  Patricia) briefly flashes the map screen before dropping back into the
  fight, instead of going straight back in. Small, but reads as the game
  crashing. (Note: this is a *different*, still-open bug from the earlier
  "try again" bug, which is confirmed fixed — see Verified below.)
- 🆕 Reward-choice screen: the chest/card size is fine, but the reward icons
  themselves are too small to make out clearly.
- ✅ Moth-Eaten Veil: duration bumped from 5s to 10s per use (decided —
  5s felt too short to matter), and the description text rewritten to
  "Grants 10 seconds of immunity during combat when deployed (3 uses)."
  Pushed V10.37.
- 🆕 Chest spawn position: appeared right at Olly's feet on a recent Patricia
  win instead of somewhere he'd walk to and discover — unclear if this is a
  real bug or just where the fight happened to end. Needs the actual chest
  placement logic checked and explained; shouldn't always spawn directly on
  top of the player either way.

---

## ❓ Needs your decision (not bugs — product/content questions)
- ✅ **Decided** — Heavy Attack key: keyboard gets its own dedicated,
  rebindable key (default **Z**), separate from Punch. The hold-on-one-key
  trick was only ever needed on the **controller**, where buttons are
  scarce (jump/crouch/dodge/punch/heavy competing for A/B/X/Y) — keyboard
  has plenty of free keys and rebindable controls already, so there's no
  reason to force the same trick there. Controller keeps Y = punch (tap) /
  heavy (hold), since it's already short a button. Not yet implemented —
  this is a real code change (new `heavy` action, Controls-screen rebuild
  depends on it), logged as a 🆕 below, not done yet.
- Boss chest rewards: keep the current "two options, pick one (or Take All)"
  style, or move to "one guaranteed reward + one choice between two"?
- Patricia's half-health zoom: rework it, or cut it entirely?
- 🔍 Turn the Zombie Goth fight (the first fight in the game) into a real
  controls tutorial, not just the current pink/red ring pop-ups. Plan
  sketched out with Scarlett; needs her sign-off on scope before building
  — see "Zombie Goth as tutorial" note below.

## Reference requests (not bugs)
- 🆕 Wants a written list of every Patricia attack with its damage value —
  will put together once the attack roster settles down a bit (the jab
  rework and the sword-swipe removal both change it).

---

## Verified fixed
*(kept here for history, not for action)*

- ✅ Save-and-quit, across all fights — confirmed fixed by Scarlett.
- ✅ The *original* "try again" bug — confirmed fixed by Scarlett. (Not to be
  confused with the still-open map-flash issue above, which is a separate
  bug on the same button.)
- ✅ V10.23 — Crouch no longer usable on the map; combat-only now, like
  Punch/Heavy Attack. (Note: now conflicts with the newly reported "crouch
  doesn't work in combat at all" bug above — needs checking, since combat is
  the one place it's supposed to work.)
- ✅ V10.23 — Jab attack's warning-ring popup reverted to the original
  approved pink text/image
- ✅ V10.21 — Map ground-shadow under Olly removed (was reading as him
  floating)
- ✅ V10.21 — Side-walk cycle sped up so his feet match his stride
- ✅ V10.21 — Crouch-walk sprite built from Scarlett's Vidu clip
