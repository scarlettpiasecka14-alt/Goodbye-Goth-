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
- 🛠 Green/translucent outline on her sprite — found and fixed the root
  cause (not a despill-quality problem, a timing one): despill already
  ran on every pack, but the draw code fell back to the RAW, un-despilled
  image whenever the despilled bitmap wasn't ready *yet*, gated only on
  "has the image downloaded" rather than "has despill finished." So the
  moment a pack's file finished downloading — before its despill pass and
  bitmap creation had actually completed — any frame from that pack could
  draw straight from the still-green source, explaining why it only
  showed on some frames/packs and not others (whichever happened to still
  be mid-pipeline at that moment). Fixed to hold the last good frame
  instead of ever drawing that raw source. Verified in a direct
  browser test by artificially delaying the despill pipeline by 4s and
  confirming zero green-spill pixels appear on the combat canvas at any
  point. Pushed V10.37 — needs your eyes on it in a real playthrough to
  move this to ✅, since the original trigger (a slow/contended load) is
  hard to force on purpose.
- 🔍 Intro clip "doesn't loop" / looks stagnant. The ping-pong fix (V10.25)
  checked out in a real local browser test: her frame index genuinely rises
  0→48 then falls 48→0 and repeats, no snap, exactly as designed. So the
  frame-selection logic is not the problem. Two real possibilities left:
  (1) Scarlett's browser was serving a stale/pre-V10.25 build when she
  tested (worth a hard refresh + checking the on-screen version badge
  matches what she's actually meant to be on); or (2) most of the clip's
  49 frames are very subtle (small hair/hand sway) with the one big gesture
  (the raised hand) concentrated near one end, so even with correct
  ping-pong math, a short look at the fight's opening may only ever show
  the subtle, near-static portion and read as "nothing's happening" rather
  than "it snaps." Need her to watch the full intro through at least one
  back-and-forth (several seconds) on a hard-refreshed V10.25+ build before
  this can be marked either way.
- 🆕 Her dialogue speech bubble: too big, floats oddly above her head rather
  than attached to her, and the pink pointer line down to her doesn't
  actually touch her, which looks wrong. First pass: drop the pink line
  entirely, shrink the bubble a bit, leave the position as-is for now and
  see how that reads before touching placement.
- 🆕 Half-health transition: she appears bigger than she should be (possibly
  from the recent rebuild) — needs checking against her normal in-fight size.

### Patricia — combat/collision
- 🆕 Can run behind her and hide there during her attacks (confirmed by
  screenshot — Olly fully hidden behind her). This should not be possible.
  Jumping over her should stay possible (consistent with every other fight
  teaching that mechanic) — it's specifically running-behind-and-hiding
  that's the problem, not jumping over.
- 🆕 Crouch (C) does not work at all in the Patricia fight right now, on
  V10.25 — confirmed by Scarlett directly, not just inferred. This blocks
  testing the jab/pink-attack redesign below, so worth checking first.
- 🆕 Sword lunge doesn't visually land near Olly's head — (note: may become
  moot if the standalone sword-swipe attack is scrapped per below; the
  purple-cloud-into-sword-swipe combo version would still need this checked.)

### Patricia — the jab / "pink" attack
- 🛠 Was still firing as one orb, not a spray — rebuilt in V10.35 as several
  small glass shards leaving the umbrella together (see makePatSpray),
  fanned across the same chest-height band, instead of one ball. Same
  speed/damage/duck-window as before (not a balance change, just the
  shape). Preview screenshots + a GIF sent to Scarlett; not yet confirmed
  live in-game or against a real crouch input (that still depends on the
  crouch-in-combat bug below). Depends on crouch actually working, since
  the dodge is "duck under the spray."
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
