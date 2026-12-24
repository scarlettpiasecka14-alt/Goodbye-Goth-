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
- 🛠 Keyboard Heavy Attack is now its own dedicated key (**Z** by default,
  rebindable in Settings → Controls → Customise), separate from Punch (**X**).
  Controller gets the same split: **LB** is Heavy Attack by default (also
  rebindable), Y is Punch only. Pushed V10.50. **Needs you to check both.**
- 🛠 Moth-Eaten Veil and the Potion quick-deploy now share one key/button
  instead of two (**K** on keyboard, **RS click** on controller) — per your
  note that they're really the same kind of action. One press uses Veil if
  you have a charge available, otherwise falls back to Potion (see the
  comment on `combatQuickItem()` in level1.js if you ever want that order
  flipped). The old "potion on the Move Up key" special-case is gone.
  Pushed V10.50. **Needs you to check both items still trigger correctly.**
- 🛠 Controller movement is left stick only now; the D-pad is freed up
  entirely (no longer doubles as movement or as the old potion-on-D-pad-Up).
  Pushed V10.50. **Needs you to check movement still feels right on a stick.**
- 🛠 The in-game "CONTROLS" popup (shown once at the start of the game) was
  showing stale/mixed text — fixed to show Heavy Attack and the Veil/Potion
  key as their own correct, per-device lines instead of outdated tap/hold
  phrasing. Settings → Controls → Default tab also had two leftover lines
  from an old control scheme ("LEFT CLICK: Attack", a duplicate "R: Dodge")
  that didn't match anything the game actually does anymore — removed,
  replaced with the real fixed bindings (left click/Enter to interact, arrow
  keys also move). Pushed V10.50. **Needs you to check both screens.**
- 🛠 "HEAVY ATTACK UNLOCKED" popup: the "Press ___ to unleash your heavy
  attack" line already auto-adapts per device (keyboard shows Z, controller
  shows LB) now that Heavy has its own real binding to read - before this
  fix it was actually broken (literally showed "Press UNDEFINED", since
  there was no separate Heavy binding for it to read), so this was worse
  than "wrong depending on device", it just didn't work at all. Kept that
  line since it's now accurate, and added the requested line underneath:
  "Controls can be found and adjusted in Settings." Pushed V10.50.
  **Needs you to check it next time you unlock Heavy Attack.**
- 🛠 The one-time intro CONTROLS screen no longer lists Heavy Attack or
  Veil/Potion - you're right that showing them there spoils that they
  exist before they're earned. It now only shows Move, Jump, Dodge,
  Crouch, Punch, Pick up/interact, Inventory and Settings. Pushed V10.51.
  **Needs you to check it still reads fine with those two rows gone.**
- 🛠 The intro CONTROLS screen now has two explicit tabs - ⌨ KEYBOARD and
  🎮 CONTROLLER - instead of silently guessing which to show. It defaults
  to whichever device's already been used so far that session, but either
  tab is one click away regardless, so a controller player who hasn't
  touched their controller yet never lands on a keyboard-only screen and
  thinks they have to dig through Settings. Pushed V10.52.
  **Needs you to check both tabs show the right keys/buttons, and that the
  default tab picks sensibly when you launch with a controller already in
  hand vs. not.**
- ❓ Flagging, not fixed yet: Settings → Controls still lists "Heavy Attack
  (once earned)" and "Moth-Eaten Veil / Potion (if earned, in a fight)" as
  rebindable actions from the very start of the game, same spoiler problem
  as the intro screen had. Didn't touch this since you only asked about
  the intro screen and fixing it properly means Settings needs to know
  whether you've actually unlocked Heavy/Veil yet to decide whether to show
  them - more involved than the one-line fix above. Let me know if you want
  that built too.

### Cheat codes
- 🛠 (Dec 3) Sophia's cheat code didn't work for Scarlett, and she asked for
  a Patricia-style one explicitly spelled "Sophia." Root cause: js/cheats.js's
  `who` ternary had no branch for "sophia"/"chaos fairy"/"fairy" - none of
  them start with "chain"/"zombie"/"devil" and none equals "df", so they all
  silently fell through to the final `'patricia'` branch, even though
  "sophia" etc. were already valid regex matches and listed in the HELP
  text. In practice it would still start Sophia's fight if you were already
  on the Level 2 map (since startBoss() itself branches on the level), but
  it printed "patricia fight started" while doing it, and would start the
  wrong boss outright from anywhere else. Gave "sophia"/"chaos fairy"/
  "fairy" their own real `'sophia'` kind in cheats.js, and taught
  startFight() in level1.js to handle it (reusing startBoss(), with a guard
  so "patricia"/"sophia" only fire on the level they actually belong to).
  Not yet pushed/confirmed in-game.

### Tom's Journal
- 🛠 Rebuilt from one long scrolling list into an actual page-by-page book,
  per your request - one entry per page, with a page counter and Prev/Next.
  Keyboard: Left/Right arrow keys turn the page, Escape still closes it.
  Controller: LB/RB turn the page, B closes it (fixed, like Start - not
  shown in Settings to rebind, since it's book-specific rather than a
  general action). Pushed V10.50. **Needs you to check it in-game.**
- 🆕 (Dec 3) This is a different interaction to the above - the hollow/Tom
  scene itself (playTomCutscene) is wrong, not the journal book UI. Per
  Scarlett's correction: it must NOT be a full-screen black modal with a
  locked video and a "NEXT" button (that's what it currently does, and
  it reads as "locked into a black screen," not what she wants). The
  real design: Olly should be able to move freely around the hollow's own
  background art while a bottom text bar (like the existing dialogue UI)
  shows Tom/Olly's lines to click through; Tom sits in place as a
  stationary bouncing sprite (not yet following the player); the book
  itself isn't shown anymore since it's already been picked up. The
  interaction ends once all the dialogue's been clicked through. Not
  rebuilt yet - current playTomCutscene() needs replacing with this
  movable-scene + bottom-bar pattern instead of its full-screen overlay.
- 🆕 (Dec 3) Full written design spec received for the journal's actual
  discovery/unlock/notification system (tabs, locked-entry presentation,
  Level-1-before-journal handling, persistence, visual style) — saved in
  full under "Design specs to implement later" below. Not started.

### Olly's bow (Level 2 feature, not built yet)
- 🆕 Confirmed: unlocks at the end of Level 2 - Sofia (Chaos Fairy) fights
  with a bow and arrow, and once she's defeated Olly takes it from her.
  Not Level 3 as my notes had said - corrected.
- Not a bug — the control scheme for it was already decided (26 Nov) and
  nothing needed to change: **controller** - hold LT to draw/nock, aim with
  the left stick, tap RB for a quick snap-shot or hold RB to keep aiming
  longer (capped) before it fires; **keyboard/mouse** - hold right-click to
  draw+aim (mouse moves the aim), release to fire, same tap-vs-hold-longer
  logic on the one button. The actual shooting mechanic itself (aiming,
  arrow physics, hit detection) isn't built yet - that's its own feature,
  separate from this controls pass, for whenever Level 2's ending/Sofia's
  defeat sequence is being built.

### Find the Princess (Level 2 minigame)
- 🆕 (Dec 3) The challenge-complete screen shouldn't be a card overlaid on
  the live forest background - it should match Level 1's own pattern
  (fade to black, then show "Keep Exploring" or "Try Again" depending on
  outcome). Root cause found: the PASS path already calls the shared
  showCompletionScreen() black-background pattern correctly (via
  startFindPrincess() in level1.js), but level2.js's own drawFpEnd()
  draws its own redundant hand-drawn end-card on the live canvas first,
  and the FAIL path never calls showCompletionScreen() at all - it only
  ever shows level2.js's own card. Not fixed yet: needs drawFpEnd()
  removed/suppressed and a FAIL path added that calls
  showCompletionScreen() the same way the PASS path does.
- 🛠 (Dec 14, V10.70: switching is now its own visible hop, fewer/slower swaps; needs Scarlett's playtest) (Dec 3) Fairness question: single-type
  3-mushroom rounds felt fine, but multi-mushroom and "tall mushroom"
  rounds felt completely unclear/unfair - the princess appeared to switch
  which mushroom she's under with no visible transition at all. Could be
  a genuine bug (a swap happening off-screen/instantly with no animation)
  or just a difficulty/pacing issue (too fast to track). Needs checking
  against SHELL_ROUNDS' actual swap counts/speeds for those round types
  specifically - if it's a bug, fix it; if it's just difficulty, slow it
  down.

### Level 1 map - reverted from the 4x upscale to the 2x upscale
- 🛠 Root cause of the "feels too smooth/photoshopped," shifted icons and
  broken collision from your Dec 3 playtest: the 4x Upscayl pass you did on
  Nov 24 wasn't a clean pixel upscale - it genuinely redrew parts of the
  scene (a lamp post and fairy-lights near the gate that don't exist in the
  original art; a reshaped bench and shifted candle near the entrance -
  confirmed by cropping the same spot from the original, the 2x, and the
  4x image and comparing them directly). Collision and the map icons were
  baked against the original composition, so anywhere the 4x pass quietly
  moved something, you'd get stuck on a "clearly a path" or find an icon
  off-center - exactly what you ran into.
  Switched the live map back to your 2x upscale (`level1-map-bg-2x.webp`),
  which matches the original pixel-for-pixel in composition (just cleaner)
  in every spot checked - collision and icon positions should be back to
  normal. Pushed V10.53. **Needs you to confirm you're not getting stuck
  anywhere and the icons line up again.** If you still want 4K-scale art
  for the eventual TV build, that needs a different upscale pass (or
  model/settings in Upscayl) that doesn't add or move content - not
  something to solve mid-playtest, happy to dig into it separately.
- Didn't touch fog thickness or add grain back - the "too smooth" feeling
  was almost certainly the 4x pass's doing, so it may just resolve itself
  now that it's gone. Have a look once you're back in and let me know if
  fog/grain still needs adjusting on the 2x version.
- Confirmed (Dec 3) - the 2x map now visually reads as "just the old map,
  not upscaled at all," which checks out (that's the 2x pass, correctly
  faithful to the original). Collision/walking confirmed working again.
  Scarlett's going to try a fresh upscale attempt herself and send it over
  for a check (crops compared against the original, like this one was)
  before it goes anywhere near the live game - no action needed from this
  side until that arrives.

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
- 🆕 Not floating exactly - per Scarlett (Dec 2), it's that she and Olly both read as too high
  up / off-center in the arena, same root issue as Chain Goth's Level 2 rematch below. Needs
  fixing in both fights.
- 🆕 Her burrow/disappear attack doesn't visibly travel between where she sinks and where she
  resurfaces - she just jumps straight to the new spot without using her own sunk-underground
  moment, so it reads as her randomly teleporting around rather than burrowing over to you.
- 🆕 During the grab's "thrown down" state, Olly can still press Jump and the jump sound plays,
  even though he's visually down and the fight is supposed to have taken control away from you -
  an input-lock bug specific to that state.
- 🆕 General: this fight is hard to properly critique right now because several things are
  happening on top of each other (size + grounding + the grab's missing middle) - worth a fresh
  look together once the above are sorted, rather than trying to judge it as one pass now.
- 🆕 (Dec 3) Still feels too small (separate from the V10.26 size pass above - that one may not
  have been enough, or regressed). No combat AI/logic yet at all - expected at this stage, needs
  deciding and building. The "crawl along the screen" animation is conceptually the right idea
  but looks visually bad as-is.
- 🆕 (Dec 3) **Two Ollys bug**: during the grab cutscene there are visibly two Ollys on screen at
  once - the player's own sprite was never hidden/separated from the cutscene's own version of
  Olly, so both draw simultaneously. Needs the player sprite suppressed for the duration of the
  grab cutscene.
- 🆕 (Dec 3) Full intended design for the grab attack, per Scarlett (her best guess on the colour,
  not certain): a warning flash (likely purple, possibly yellow) appears under the player just
  before the grab fires. Dodging in time cancels the whole attack. Failing to dodge means getting
  grabbed and held - the player has to mash the attack button (X on keyboard, Y/equivalent on
  controller) to escape; succeeding drops the player to the floor, failing means getting swallowed
  and spat back out. None of this (warning flash, dodge-to-cancel, mash-to-escape) exists yet -
  currently "completely random" disappear/reappear with no real logic. Also needs: a 3-2-1
  fight-intro animation, a death animation, and a slightly larger sprite scale on top of the size
  fix above. Scarlett can send the original reference clip if the grab needs re-animating.

### Chain Goth fight (Level 2 - the harder rematch)
- 🆕 Olly and Chain Goth both look too high up / off-center, same as Devil's Fingers above
  (confirmed by Scarlett, Dec 2, needs fixing in both). I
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
- Not a bug (decided Dec 2) — Olly walking over map icons instead of them
  blocking him is intentional: if icons physically blocked him, he could get
  boxed in with no way past (there's a "keep exploring" option that needs the
  map to stay freely walkable). Leaving this as-is.

### Zombie Goth fight
- 🆕 Walk animation needs a full redo, not another patch — green-screen
  background is still visibly present in it. Update (Dec 3): the
  recreated walk footage has arrived and is clean green-screen, no issue
  with the source. Chroma-keying and wiring it in as her map walk now -
  not done yet, will flag when it's in to check.
  Update (Dec 3, later): confirmed still not in-game - the new walk
  footage has NOT been chroma-keyed/wired in yet (not a separate bug,
  just hadn't gotten to it). **Tabled along with everything else below
  while focus is on Patricia** - will pick back up once she's done.
- 🆕 (Dec 3) Hurt reaction: a bit of her head looks like it's missing
  during this animation - sounds like a cropping/frame issue rather than
  a chroma-key one. Not investigated yet.
  Update (Dec 3, later): Scarlett's going to resend the reference video
  so the head can be fixed and this animation properly re-keyed - needs
  that video before this can be redone.
- 🆕 (Dec 3) During the 3-2-1 fight-intro, the "3" is missing entirely -
  it goes straight from "2" to "1", and the "3" sound effect doesn't
  play either. Possibly a loading issue (Scarlett's connection was
  unstable during this playtest and several things failed to load - see
  below) rather than a real bug, but flagging in case it recurs.
  Not investigated yet.
- 🆕 (Dec 3) The "Are you ready?" image (part of the same 3-2-1 intro
  sequence) also failed to load during this playtest. Same loading-issue
  caveat as the missing "3" above - could be her connection, could be a
  real asset issue (possibly related to the amount of asset churn from
  recent chroma-key/map-upscale work bloating load). Not investigated
  yet - worth re-checking on a stable connection before assuming it's a
  real bug.
- 🆕 (Dec 3) Her scratch attack has a thick black outline that shouldn't
  be there - per Scarlett, this is one of the original sprite-sheet-
  generated attacks (not a chroma-keyed video), so it shouldn't need any
  outline cleanup at all. Not investigated yet.

### Chain Goth fight
- 🛠 Sound effects (not music) can silently drop out after the yellow
  attack-tutorial popup appears and the fight resumes, and stay gone until
  the game is paused and unpaused again. Root cause: the tab-switch pause and
  the tutorial's own pause were sharing one hold flag, so switching tabs
  while the hold was already set could silently skip re-enabling audio.
  Split into its own dedicated flag. Pushed V10.44. **Needs you to check.**
- 🆕 (Dec 3) Her new 3-2-1 image has its transparency fixed (the earlier
  green-outline fix held), but the floor she's standing on and her boots
  now have a green outline of their own. Not investigated yet - same
  chroma-key family of bug as everything in the green-outline list below,
  just on a different asset.

### Olly
- 🛠 Crouch and drink animations rendered smaller than his other poses.
  Drink: measured directly against the idle pose's own art - the draw-height
  math was chasing a camera-scale wrapper (PAT_OLLY_SCALE) that drinking
  never actually goes through, so it was ~6% short of the 300px standard no
  matter what that scale was set to. Fixed to match 300px exactly. Crouch:
  the .78 height multiplier was an unmeasured guess: checked the actual
  crouch footage against idle and it's only ~3-5% shorter in real pixels, not
  22%, so bumped to .88. This one's a judgment call, not a clean measured
  fix like drink - **needs your eyes on it in-game**, may need further tuning.
- 🆕 (Dec 3) Green-screen outline, not fixed yet on several of his poses:
  his map walk in every direction (all of them except the static idle
  image - the actual walking frames all show it, mostly in his hair), his
  combat running animation (same, mostly hair), and his crouch, which on
  top of the outline also still reads as too small even after the .88
  bump above. All need a proper re-run of the despill/cleanup pass
  (the two-stage core-blob + dilate approach used on Patricia's
  half-health rebuild this session, not the older single-threshold
  method) rather than another guess at the multiplier. Not started.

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
- 🆕 (Dec 3, screenshot received) The stray line off the speech bubble is
  during the 3-2-1 intro - a near-horizontal white/pale line running
  right across her face and through her hair, well below the bubble
  itself. Not the tail (that reads fine in the screenshot) - this is a
  separate stray line, somewhere else in the intro draw.
  Update (Dec 3, same day): a stray line of the same general *family*
  turned up again, now on the sword-swipe clip (see "Patricia — the
  vanish/sword-swipe" below) - traced that one to a draw-time atlas-edge
  bleed, not a per-pixel colour defect, and fixed it in shared code used
  by every one of her clips (V10.58). This one may well have cleared up
  as a side effect, since it's the same shared draw path - **not
  confirmed either way yet**, needs your eyes on the 3-2-1 intro
  specifically next time you're through it.
- 🆕 (Dec 3) Green/translucent-grey outline is still visible on the 3-2-1
  intro - confirmed again via screenshot, worst in her hair. This is the
  same outline that's been through three rounds already (see above) -
  the V10.43 revert (despill-only, no baked black outline) was supposed
  to have settled this but evidently hasn't. Needs the actual two-stage
  despill pass re-run on this atlas, checked by extracting and inspecting
  real frames before calling it done (not just by eye in a code diff) -
  per Scarlett, this exact category of bug has now come up enough times
  that it needs to stop being guessed at.
  Update (Dec 4): per Scarlett - "the intro has an outline, which isn't
  how I want it to look... there is no outline in her walk. That's how I
  want it to look." She also pointed out the real underlying problem: her
  intro and 3-2-1 countdown were sharing one single clip this whole time
  (`pat-intro.webp`), which is why every outline/despill patch kept
  landing on it and kept failing to fully fix it - it was never just a
  key-quality issue, it was also carrying two different jobs it was never
  shot for. 🛠 Re-keyed this pack entirely from scratch from her raw
  Pat321.mp4 footage (not patched again) with a new pipeline
  (`tools/build_patricia_newclips.py`): background colour measured from a
  large sampled region rather than a corner pixel, a proper linear-unmix
  key, then an alpha "choke" + small blur to collapse the soft
  compression-blend edge band that was the real source of the pale
  halo (confirmed via side-by-side zoomed pixel comparison - the old key's
  math was already colour-correct, the edge band itself was just too
  wide/soft against dark backgrounds). She also sent a fresh clip
  (Intro-backpack.mp4) to use for the dialogue half specifically - see the
  "intro/3-2-1 split" item below. **Needs your eyes on it** (not yet
  confirmed live in-game this session - no browser available to test).
- 🆕 Half-health transition: confirmed again (Dec 3) - she's still too big,
  same green/translucent outline as the intro, and the voice line has a
  sync gap: "going to pay for that" is in time with her mouth, but "you
  are" (the start of the line) plays with no mouth movement at all -
  sounds like frames are missing for that part rather than a timing
  issue. Three separate things to fix on this one clip: size, outline,
  and the missing mouth frames.
- 🛠 (Dec 4) Per Scarlett - "right now the same clip is used for her intro
  and her 3-2-1 fight, I think we should change that." Confirmed: her
  pre-fight talking (the dialogue lines before the countdown) and the
  actual 3-2-1 countdown were playing off the exact same `pat-intro.webp`
  clip the whole time, just at different points along it - which is also
  part of why that pack kept being hard to fix (see the outline entry
  above): two different beats sharing one asset. Split them into two real
  packs: `pat-intro.webp` re-keyed from scratch from her Pat321.mp4 clip
  (used during the literal 3-2-1 countdown, i.e. once
  `zombieIntroActive` flips true), and a brand-new `pat-dialogue.webp`
  built from the fresh Intro-backpack.mp4 clip she sent (used for the
  talking that comes before it). Both chroma-keyed with the new pipeline
  (see outline entry above), sized to match her usual ~440px on-screen
  height, and excluded from the cross-fade-blend logic the same way the
  old intro pack always was (so switching between them is a clean cut,
  not a dissolve - they're different clips, not frames of one animation).
  The umbrella-twirl smoke effect (previously tied to the shared intro
  pack) is now gated to just the countdown half, since the new dialogue
  footage has her hands free with no umbrella to swirl it around.
  **Needs your eyes on both halves of the pre-fight sequence** (not yet
  confirmed live in-game this session - no browser available to test).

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
  Update (24 Dec, V11.89): Scarlett heard it on 5 of 8 starts, after pressing
  Try Again. The death video was being secretly played on mute as the fight
  opened, then paused and un-muted; if the browser reported that muted start as
  failed, the code un-muted it without pausing it. Never reproduced naturally
  (Chromium and WebKitGTK, real sound recorded), only by forcing that failure.
  Fixed by never playing it before she is beaten. **Needs Scarlett's Try Again
  test on her own browser.**

### Patricia — combat/collision
- 🆕 (Dec 3) Her hurt reaction only seems to play roughly every 5th hit -
  the rest of the time she just stands there with no visible reaction at
  all, which reads as a glitch ("like you didn't actually hit her").
  Fine to have different-sized reactions for different hits (that was
  discussed before), but every hit needs *some* reaction - right now most
  hits get none. Not investigated yet.
  Update (Dec 4): root cause found - `canFlinch` (the flag that gates her
  actual hurt-POSE reaction, not just the little camera-kick wobble that
  always played) was only ever true during the jab attack's own
  windup/active phases. The by-far-commonest case - hitting her while
  she's just standing, chasing, or recovering between attacks - played no
  hurt pose at all, which is exactly the "only every 5th hit" pattern
  (only landing during a jab window looked like it). 🛠 Added those idle
  states to `canFlinch` (V10.60) so she now strikes a hurt pose on every
  landed hit, same as the kick wobble already did. A committed "red"
  attack (the sword lunge's actual swing) still can't be interrupted, same
  as before - it still does damage and still gets the wobble. She also
  sent a second hurt-reaction clip, which now alternates at random with
  the original one on each hit (see "intro/3-2-1 split" below) so repeat
  hits don't all look identical either. **Needs your eyes on it** (not
  yet confirmed live in-game this session - no browser available to test).
- 🆕 (Dec 3) The heavy-attack/lightning stun sequence looks glitchy - she
  appears to spin, spin back, spin back again, then flop to the floor,
  and she looks too big during it. Wasn't doing this last time Scarlett
  played it, so something may have regressed, or the speed of the
  lightning animation specifically may have changed. Not investigated yet.
- 🛠 Could run behind her and hide there during her attacks (confirmed by
  screenshot — Olly fully hidden behind her). Root cause: her sword lunge
  and vanish-strike were deliberately built (V9.80) to only hit in the
  direction she's facing, so standing behind her was a permanent, built-in
  safe zone - not a glitch, an old design choice that's now the wrong call.
  Removed that exemption. Jumping over her is untouched and still works
  (it's a separate check). Pushed. **Needs you to check.**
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
- 🛠 Sword lunge doesn't visually land near Olly's head — a previous pass
  already nudged the strike down once (V9.90, +72px-equivalent) but it's
  still landing too high. Pushed a further nudge (72 → 115) on Dec 2 - this
  is tuned by eye, not measured from anything, so **needs a playtest check**,
  and may need another pass either way. (Note: may become moot if the
  standalone sword-swipe attack is scrapped per below; the
  purple-cloud-into-sword-swipe combo version would still need this checked.)
  Update (Dec 3): confirmed still off - now goes halfway through his head
  rather than landing above/beside it, the opposite direction from the
  115px nudge above. Likely tangled up with the next item (her whole
  sprite sitting lower on screen than intended) rather than needing its
  own further nudge in isolation - worth re-checking this once that's
  sorted rather than nudging it again blind.
- 🆕 (Dec 3) Her sprite now sits lower on screen than before - confirmed
  fine if that's deliberate (it reads as going with the more
  compressed/crouched look discussed earlier, rather than just an
  accident), but the reappear-after-teleport ring wasn't moved to match,
  so she pops back in at the old height and then the rest of her sprite
  is lower than where the ring said she'd be. Needs the ring's spawn
  position lowered by the same amount. Not investigated yet.

### Patricia — the jab / "pink" attack
- 🛠 Was still firing as one orb, not a spray — rebuilt in V10.35 as several
  small glass shards leaving the umbrella together (see makePatSpray),
  fanned across the same chest-height band, instead of one ball. Same
  speed/damage/duck-window as before (not a balance change, just the
  shape). Preview screenshots + a GIF sent to Scarlett; not yet confirmed
  live in-game against a real crouch input now that crouch has visible
  feedback (see the crouch fix above) — worth a real playtest next.
  Update (Dec 3, playtested): two real problems found.
  - It was spawning at roughly Olly's knee height (only ~75px above his
    own ground line out of his 300px standing height), nowhere near the
    umbrella tip, so it looked like it came out of nowhere rather than
    the umbrella and didn't line up with a believable duck. V10.54's
    first attempt moved it to a flat estimated height relative to Olly -
    **Scarlett correctly rejected this**: the issue was never the height
    in isolation, it's the height *relative to the umbrella* - a flat
    guess could never make it look like it leaves the tip. ✅ Properly
    fixed in V10.55: measured the real umbrella-tip pixel directly off
    assets/characters/patricia/atlas/pat-jab.webp at the exact atlas
    frame the hit already lands on (frame 26 - the comment on
    PATRICIA_ATLAS_DATA.jab calls this out as "lands at idx 26"),
    the same way PAT_INTRO_TIP_DX/DY are measured off her 3-2-1 clip for
    the smoke puffs. Verified visually (not just in code) by compositing
    that exact frame at the exact scale the game draws it and plotting
    the computed spawn point over it — it lands exactly on the umbrella
    tip. Still worth Scarlett's own in-game confirmation once she's back
    in the fight, since the measurement is against the static frame, not
    a live capture of the actual animation.
  - It still doesn't read as the constant beam/spray that was asked for
    (per Scarlett: "like a lightsaber - a constant beam of glass") - it
    currently reads as a handful of shards that drift out and then fall,
    which doesn't look duckable even once the height's right.
    ✅ Addressed in V10.56, along with a separate colour complaint: per
    Scarlett, it was reading as 3 pink shards of glass, not a spray of
    purple - two different things. Rather than try to fix "pink glass
    reading as purple," swapped the whole visual for rolling purple
    smoke instead (same gothic gradient palette as patPuffs/drawOrbWisps
    - her teleport and 3-2-1 twirl smoke, which she already confirmed
    works), since smoke is also what naturally reads as one continuous
    flowing spray rather than a handful of discrete falling objects.
    The impact-hit burst was updated to match (soft smoke bloom instead
    of a glass-shard explosion), so the whole attack is visually
    consistent start to finish now.
    Update (Dec 3, still not right): looked better but "very short" -
    per Scarlett, the whole mechanic was never meant to be a quick pass
    you dodge once, it's meant to be a sustained threat you have to stay
    ducked under for a real stretch of time - her comparison: Ninja
    Warrior's swinging barriers, or standing under a hose that's actively
    spraying. "It's not just a thing that shoots out and goes away."
    ✅ Rebuilt properly in V10.57: this is no longer several things
    travelling a distance at all - it's one continuous band that shoots
    out to its full reach almost immediately (~110ms), then HOLDS there,
    flowing, for the rest of the attack (~515ms - tied to how long
    she's still actually in the strike pose, not an arbitrary number),
    then collapses back (~160ms). Olly has to hold crouch for that whole
    ~785ms window, not duck one quick pass - the hit-check runs
    continuously the entire time it's extended, same as a real hose/
    barrier would. Checked by rendering the actual drawing/timing code
    in a real browser across that whole window (not guessed) - it snaps
    out, holds as one solid flowing band, then retracts, exactly as
    intended. **Still needs Scarlett's own in-game look** - a synthetic
    render proves the shape/timing but not the in-fight feel; if it's
    still not right, she's offered to send a reference video of a purple
    spray to animate to directly instead.
    Update (Dec 3, playtested again, screenshots received): four more
    things, the most important being a real miss. ✅ All addressed in
    V10.58:
    - **The attack completely missed Olly, even standing still.** Root
      cause: the stream's near edge used to start AT the umbrella tip
      (~384px out from her), and only extended further away from there -
      but her own windup-tracking only closes the gap to ~220px, so Olly
      stood well inside that 384px dead zone and the stream, which never
      covered the space between her and the tip, sailed past him every
      time. The screenshot showed exactly this - a visible gap between
      the umbrella and the beam, with Olly standing right next to her.
      Fixed by changing the stream's actual span (both the hit-check and
      the drawing) to start close to her torso instead of the umbrella
      tip - the umbrella tip is now only a small glow accent layered on
      top, not where the beam itself begins. Verified with a rendered
      filmstrip: the beam now visibly covers Olly from the very first
      instant it fires.
    - Still "far too blocky." Replaced the flat rect-filled band with a
      loose tube of many overlapping, jittered soft blobs (varying size,
      a bit of up/down wobble, no straight edges anywhere) - reads as an
      actual cloud of spray now, not a coloured bar.
    - "Too short... hold her in that last position with the umbrella up
      for a lot longer." The post-strike hold (previously 200ms) is now
      950ms (PAT_JAB_HOLD_MS), and the stream's own duration is
      recalculated from the same constant so the two can never drift out
      of sync.
    - "She hasn't been moved forward... there's a reason for him to
      crouch." Added a second, tighter closing step in the last 150ms of
      the windup (closes to a 130px gap, up to 160px/s - noticeably
      faster than the earlier 220px/90px·s tracking), mirroring how the
      sword-lunge attack already leans in before it strikes, so she
      visibly reaches toward Olly right before firing.
    - "The pink ring should flash for longer... when the spray is coming
      out, it's unclear that it's still pink." The ring used to be purely
      a windup telegraph (by design, shared machinery with every other
      attack's ring) and hard-stopped the instant the strike went active.
      Added a separate, continuously-pulsing version of the same ring,
      drawn underneath her for as long as the stream is actually still
      out - it doesn't vanish until the spray itself does.
    All four checked via rendered output (a filmstrip of the new beam
    shape/reach at several points in its lifetime), not just read in the
    code - still worth your own in-game pass, especially the "feel" of
    the longer hold and the closer lean-in.
- 🆕 (Dec 3) When Olly lands a hit on Patricia during this attack, nothing
  visibly happens - no stop, no reaction, it just keeps going. Per
  Scarlett, a "pink" attack's whole point is that a hit stops it (not a
  stun, a stop) - right now hitting her during the spray doesn't
  interrupt it at all.
  Update (Dec 3, V10.58 tested, found the real bug): turned out to be
  the OPPOSITE problem too. Testing with the no-damage cheat, Scarlett
  found the spray was ending the INSTANT it touched Olly - which it was
  never supposed to do ("once it's hit u she stops, which she shouldn't
  ... the point is u need to stay crouched to avoid it"). That early
  cutoff, combined with the closer lean-in V10.58 added, meant the beam
  died within a frame or two of appearing - too fast to ever read as a
  stream, which is also almost certainly why it "seems to have gone
  back to the orb animation" (all that was actually visible was the
  tiny impact-burst) and why it seemed to fire "before she ever raised
  her umbrella" (the windup/fire-frame timing was checked directly and
  is correct - 26/39 frames in, matching the atlas's own "lands at idx
  26" - it was just too brief to read properly). ✅ Fixed in V10.59,
  both halves at once: the spray no longer ends when it touches Olly
  (it still only damages him once per spray, but now keeps flowing for
  its full duration regardless); and hitting HER during the live spray
  (not just during the windup, as before) now does stop it, same as the
  wind-up already could. **Not yet confirmed in-game** - this should
  also resolve the "orb" look and the mistimed-fire perception as a
  side effect, but worth specifically re-checking both of those too.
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
- 🛠 Scrap the sword-swipe as its own standalone attack entirely — it's
  "incredibly glitchy and laggy" and the art looks bad, a month of attempted
  fixes hasn't resolved it. Fold the sword swipe into the purple-cloud attack
  only (purple cloud → disappearing into a sword swipe), which already looks
  good. Removed 'lunge' from the weighted attack chooser entirely (it was
  never referenced by anything else live - two older pattern arrays that
  also listed it standalone, PAT_PATTERN_1/2, turned out to be dead code,
  deleted). The vanish/smoke combo's own strike ('vstrike') is a separate,
  untouched code path, so it keeps working exactly as before. Caught and
  fixed a knock-on issue while doing this: the sword-height fix from
  earlier today only applied to the now-unreachable standalone 'lunge'
  state, not 'vstrike' - extended it to cover vstrike too, or it would
  never have actually run in real gameplay. Pushed. **Needs you to check**
  (both that the standalone swipe never happens any more, and that the
  combo version still looks right). A replacement third attack may come
  later (her idea, TBD).
  Update (Dec 3, playtested, screenshot of "VANISH STRIKE blocked"
  received): three things, per Scarlett standing still and letting the
  combo's sword strike ('vstrike') hit her. ✅ All addressed in V10.58:
  - "The sword is nowhere near me... she's jumping over me, her hands
    are what hits you and the sword isn't... she has to do that attack
    from further back." Root cause: `patBehindX()` (where she reappears
    after vanishing) was only placing her 150px from Olly - and the
    attack's own in-state tracking is a no-op below 200px, so she stayed
    essentially on top of him for the whole swing regardless. Pushed the
    reappear distance to 300px (still comfortably inside her 360px hit
    range, so the hit itself still lands fine) - the swing now has to
    visibly cross real ground to reach him, and her own tracking will
    pull her in a bit further as it plays.
  - "The red ring still needs to flash underneath her when she's doing
    the actual swipe... otherwise it's unclear to the player she's going
    to attack." There was no ring at all for 'vstrike' - the vanish/
    reappear combo only ever drew the purple rings for the vanish itself
    (see 'smoke' above), nothing for the sword swing after she reappears.
    Added a normal flashing red telegraph through her short reappear
    windup, then (same treatment as the jab's pink ring, above) a
    continuously-pulsing red ring for the actual swing, so it stays lit
    the whole time the sword is live.
  - She confirmed herself, without needing a fix, that "disappearing and
    reappearing in the exact same spot" was because she hadn't moved
    Olly during that test - tracking does follow his live position once
    he moves. No action needed on that part.
  Not yet confirmed in-game - worth a check specifically on whether the
  longer reappear distance still reads as "right next to him" rather
  than overshooting into feeling disconnected.
  Update (Dec 3, V10.58 tested): "the sword swipe is better but she
  still seems a bit too close to him" - per Scarlett, if Olly stands
  still, Patricia's aimed-for position should put the *last third of
  the blade* on him, like a real sword swing (full contact is a design
  ask here, not just "close enough"; she was explicit that a moving
  player not getting the perfect position is fine, damage should still
  land - it's specifically the AI's own ideal/aimed-for spot that
  needed to be right). 300px was still a guess, not a measurement, so
  this time ✅ actually measured it in V10.59: cropped the real
  hit-instant frame of the swing (atlas frame 43 of pat-lunge.webp, the
  exact frame drawn when the hit fires) and found the hilt and the
  blade's tip directly off the pixels, converted to world distance the
  same way the umbrella-tip math already does. That puts the blade's
  last third at roughly 417-493px out from her, centre ≈450px - nowhere
  near 300px. Updated patBehindX (now 450px), the in-attack tracking
  threshold (now re-aims for 450px if Olly moves, instead of pulling
  all the way to 200px), and PAT_LUNGE_RANGE itself (360px → 480px -
  the old value was actually SHORTER than the new ideal distance, so
  even the "right" position would have mechanically whiffed before
  this). **Not yet confirmed in-game.**
- 🆕 (Dec 3, screenshot received) A "purple line" stray chroma-key-style
  artifact visible on the vanish-strike (sword swipe) clip, after the
  speech bubble had already disappeared - same bug *family* as the
  longstanding stray line on the 3-2-1 intro (see above), but now
  confirmed on the sword/lunge atlas too. Investigated properly this
  time rather than guessed at: extracted and inspected the actual pixel
  data for every frame of the sword swing directly from
  `pat-lunge.webp` (not eyeballed) - every one of them came back clean,
  no stray colour, no isolated fringe far from her silhouette. That
  ruled out a leftover chroma-key defect in the source frames
  themselves, and points instead at a draw-time issue: all of her clips
  are packed as many frames tightly side-by-side on one sheet with no
  gap between them, and the scaled draw was sampling straight off that
  shared sheet with smoothing on - which can bleed in a sliver of
  whatever's packed right next to the frame being drawn (here, more of
  her own purple dress/smoke from a neighbouring frame), especially at
  the odd intermediate scale she's drawn at. 🛠 Fixed in V10.58 by
  having every one of her clips copy each frame to its own small,
  padding-free canvas the first time it's actually used (cached from
  then on), then drawing the scaled frame from that isolated copy
  instead of the shared sheet directly - nothing else exists at its
  edges any more to bleed in from. This is shared drawing code used by
  every one of her packs, so if the diagnosis is right it should also
  quietly clear the older, separate stray-line report on the 3-2-1
  intro (logged above) as a bonus - **not yet confirmed either way**,
  needs your eyes on both clips. If the line is still there on either
  one, she's offered to resend the frames and that would point at
  something else entirely.
  Update (Dec 3, V10.58 tested): confirmed still there on both ("outline
  and purple line on speech bubble are still there"). Went back and
  checked properly rather than guessing again - scanned every single
  frame of BOTH the intro pack and the lunge pack directly (not by eye,
  the actual pixel data, the same dilated-silhouette check from the
  V10.58 fix) and found zero contamination in either - nothing in the
  source frames themselves, on any frame. That, plus the atlas-bleed
  fix not having cleared it, means my V10.58 diagnosis for this
  specific artifact was wrong (or it's being caused by something
  outside the character-sprite drawing path altogether - possibly the
  speech-bubble shape/stroke itself, given she describes it as being on
  the bubble). 🆕 **Need a fresh, tightly zoomed-in screenshot** of
  exactly where the line/outline sits (ideally paused on the frame
  where it's clearest) before trying another fix "blind" a fourth time
  - the pixel data genuinely doesn't show anything wrong, so I need to
  see exactly what you're seeing to find the real cause.
  Update (Dec 4): you clarified it directly - "it's not a bleed... it's a
  speech bubble... I don't like the line. I don't want the line here."
  That whole chroma-key/atlas-bleed investigation above was chasing the
  wrong thing - the "purple line" was never a pixel artifact at all, it
  was the speech bubble's own tail/pointer (the little triangle that ran
  from the bottom of the bubble down to her), which you just don't want
  on the bubble regardless of colour. 🛠 Removed the tail entirely from
  `drawSpeechBubble` (V10.60) - it's now a plain rounded card with no line
  connecting it to her. **Needs your eyes on it** (not yet confirmed
  in-game this session - no browser available to test live).

  The separate 3-2-1-intro outline/halo report right below this one is a
  real, different bug (confirmed via zoomed pixel inspection, see that
  entry's V10.60 update) - don't conflate the two any more; this entry is
  closed out to the tail removal above.

### Patricia — half-health cutscene
- 🆕 If Patricia is cornered when the half-health trigger fires, the
  cutscene/zoom plays with her off-screen (happened when Scarlett hit her
  while cornered) — wants her to stumble toward the middle/past Olly first
  if she's cornered, so the cutscene is never off-screen.
- 🛠 Decided (Dec 2) — the zoom-in-then-immediately-zoom-back-out reads as a
  pointless camera shake rather than a cutscene beat because the beat itself
  is too short for a zoom to read well right now. Removed for now (code
  left in place, commented out) rather than reworked. Revisit properly once
  the stage2 beat's own timing (see PAT_STAGE2_SEG) is settled. Pushed.

### Rewards & items
- 🆕 (Dec 3) Chest-opening cutscene: a bit of green screen is still
  visible in the left corner of the chest when it opens. Death sequence
  itself is fine - this is just the corner of the chest clip. Per
  Scarlett, please don't re-key the whole chest animation to fix this (it
  was a real faff to get right the first time, and re-keying would also
  mean re-fixing that corner being cut off) - a smaller/local patch would
  be much preferred if one's possible; if it genuinely isn't, that's okay
  too, just say so rather than redoing the whole thing. Not investigated
  yet.
- 🛠 "Try Again" (after dying, in ANY fight — Zombie Goth, Chain Goth,
  Patricia) briefly flashed the map screen before dropping back into the
  fight. Root cause: it switched to map mode immediately, then restarted
  combat 100ms later - so the map rendered for that whole gap every time.
  Now only switches to map mode when it's NOT about to restart a fight.
  Pushed. **Needs you to check.** (Note: this is a *different*, now-fixed
  bug from the earlier "try again" bug, which is confirmed fixed — see
  Verified below.)
- 🛠 Reward-choice screen: icons were only drawn at 72px, too small to make
  out clearly. Bumped to 112px (plenty of room in the card, no layout change
  needed). Pushed. **Needs you to check.**
- ✅ Moth-Eaten Veil: duration bumped from 5s to 10s per use (decided —
  5s felt too short to matter), and the description text rewritten to
  "Grants 10 seconds of immunity during combat when deployed (3 uses)."
  Pushed V10.37.
- 🛠 Chest spawn position: confirmed by Scarlett (Dec 2) this does need
  fixing. Root cause: it always spawned at the exact dead-centre of the
  arena with zero regard for where Olly actually was, so whenever he
  happened to already be near the centre (common), the chest landed right
  on top of him. Keeps that same centre spot as the default, but now pushes
  off to whichever side has more room if Olly's standing too close when it
  spawns. Pushed. **Needs you to check.**
- ✅ New (Dec 2) — Sneak attack: landing a punch while still crouched (duck
  an attack, counter without standing back up) now deals 8 damage instead
  of the normal 5, same style as the existing stun bonus. Duck ring-tutorial
  text updated to describe it. Pushed. Still outstanding: duck's own picture
  (`ring-duck.webp` - Scarlett's art, not a bug) and a non-"Pink Ring" label.

---

## Design specs to implement later (not bugs)
*(full written specs from Scarlett, saved verbatim-in-substance for when we
actually build these — not started, no code changes yet)*

### Tom's Journal — full design (received Dec 3)
An in-game notebook/field guide, not a conventional menu — should feel like
Tom's actual notebook, matching the gothic storybook aesthetic and keeping
his voice/humour in his own notes on each entry.

- **Two main tabs:**
  - **THE INHABITANTS** — one profile per character/creature (Patricia,
    Sophia, the Satanist Goth, Zombie Goths, the Devil's Fingers, etc.):
    illustration, name + type, description/background, attacks & abilities
    (folded into the profile, not a separate section), weaknesses/useful
    combat info where relevant, and Tom's personal observations.
  - **THE GOTH ABYSS** — three sub-categories: **Places** (locations/
    landmarks Olly's explored + lore), **Items & Equipment** (weapons,
    upgrades, discovered objects), **Curiosities** (optional environmental
    discoveries — strange plants/mushrooms/objects/phenomena, pure
    world-building with no gameplay function; these matter because they let
    us add world-building without making every discovery mandatory).
- **Entries are locked until actually discovered in-game** — no spoilers.
  Each entry has its own unlock condition (meeting a character, witnessing
  a specific attack for the first time so it gets added to an existing
  profile, picking up an item, reaching a location, inspecting a curiosity).
  So one profile can grow over multiple unlocks (e.g. an enemy's basic
  profile unlocks on first encounter, individual attacks unlock as Olly
  sees each one for the first time).
- **Locked entries are still visible as entries**, just contentless — a
  blank/faded illustration, a question mark or obscured title, "Not yet
  discovered." The point is the player can see there's more to find without
  it being a spoiler.
- **New-entry notification** on unlock — small, brief, non-interrupting:
  e.g. "NEW JOURNAL ENTRY — THE DEVIL'S FINGERS — Added to The Inhabitants."
  or "...Added to The Goth Abyss → Curiosities." An entry that gets *updated*
  (not newly created) should say so ("entry updated"), not be announced as
  a brand new entry.
- **The journal itself isn't given to Olly until Level 2** (Tom hands it
  over), but discoveries made beforehand (Level 1) must still be tracked in
  the background even though the player can't see the journal yet — see the
  "Optional Lore Discoveries" spec below for exactly how that Level 1 flow
  should read (Tom's specific line, etc). Once Tom hands over the journal in
  Level 2, every already-made discovery should auto-populate into it
  immediately — the journal should never start empty for someone who
  explored in Level 1.
- **Persistence**: unlocked entries stay unlocked forever (no relocking on
  level exit), survive save/reload, and should ride on the game's existing
  save/progression system rather than a separate save mechanism of its own.
- **Visual design**: burgundy leather-ish cover, warm aged-parchment pages,
  handwritten-style headings/annotations, small decorative sketches, subtle
  gothic details (stars, crescent moons, ivy, ornamental borders) — feels
  collected/annotated, not a polished corporate menu. Each character
  profile should have a prominent illustration with text arranged around/
  under it. Readability and clarity about what's locked vs. unlocked always
  wins over the decoration.
- Design principles to hold onto throughout: reward exploration without
  making it compulsory; never reveal undiscovered content; grow gradually
  with progress; keep Tom's voice in his notes; give useful (not
  walkthrough-level) combat info; integrate with existing save/progression;
  stay easy to navigate.
  (NB: a basic page-by-page journal UI already exists and was rebuilt in
  V10.50 per the earlier entry above — this spec is the full discovery/
  unlock/notification system around it, which is the part not built yet.)

### Optional lore discoveries — interactive environmental objects (received Dec 3)
Small inspectable objects placed in the existing level art, feeding entries
into Tom's Journal above. Meant to make the world feel alive and reward
exploring, without being a compulsory collectible hunt and **without
requiring the existing map art to be rebuilt** (maps are flat PNGs — this
has to layer on top of them, not inside them).

- **Spotting them**: small glowing particles (gently floating/sparkling/
  pulsing) around the specific object in the existing map art — noticeable
  but not a big loud quest-marker, and the same particle style everywhere
  so players learn to recognise "this can be inspected" on sight. Example
  given: a specific gravestone in the Level 1 graveyard with subtle purple
  particles around it.
- **Interacting**: walking up to/near a discoverable object shows an
  INSPECT prompt. Choosing Inspect: shows the lore text, marks it
  discovered (saved to progression data immediately, in the background),
  fires the appropriate notification, and removes the particles + prompt
  for good (it's now "inspected").
- **Before the journal exists (Level 1)**: the lore text still displays
  immediately on inspection and the discovery still saves in the
  background — but since Olly doesn't have the journal yet, the
  interaction should end with Tom saying, verbatim: **"Hmm... how
  interesting. If only you had a way to keep track of your discoveries."**
  — a deliberate bit of foreshadowing, not an explanation of the journal
  itself.
- **From Level 2 onward** (once Tom's given Olly the journal): new
  discoveries auto-add to the correct journal section immediately, and the
  player gets a notification saying the entry's been added and can now be
  read in the journal (distinct from the Level-1-era Tom line above, which
  only plays before the journal exists).
- **Implementation notes from Scarlett directly**: maps are flat PNGs, so
  discoverable spots should be separate interactive hit-areas positioned
  over the relevant part of the existing map art (not drawn into the map
  itself), with the glow particles as a separate overlay/animation layered
  on top of that hit-area. Each discovery needs its own persistent
  discovered/undiscovered flag. Discoveries made before the journal is
  unlocked must be retained and still show up once it is. This whole
  system is optional flavour — it must never gate or affect level
  completion/progression.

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
  style, or move to "one guaranteed reward + one choice between two"? Still
  open - separate from the icon-size fix above, which is just cosmetic.
- ✅ **Decided (Dec 2)** — Patricia's half-health zoom: cut for now (see
  Patricia — half-health cutscene above), revisit once the beat's timing is
  settled.
- ✅ **Decided (Dec 2)** — Turn Zombie Goth into a real controls tutorial:
  yes. Scope agreed: the fight itself never shows device-specific text
  (no "press Spacebar"/"press A") - only generic cues like the existing
  ring pop-ups already use ("dodge", "jump"). Physical key/button bindings
  live only on the unified Controls screen (see below), so in-fight text
  never has to branch by input device. First-time-only: Zombie Goth holds
  back her later attacks (yellow/purple) until the player's successfully
  reacted to the earlier ones, using the per-kind "seen" flag the ring
  tutorials already track (`ringTutorialSeen`) - every fight after the
  first, including replays/new saves past that point, runs at full speed.
  Not built yet.
- Unified Controls screen: smaller build than first scoped - per Scarlett,
  all the bindings already exist, this is just one screen showing them with
  a keyboard/controller toggle, not new control logic. Not built yet.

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
- ✅ V10.45 — Hair transparency bug in Chain Goth's 3-2-1 intro sequence —
  confirmed fixed in Level 1 by Scarlett (Dec 2).
- ✅ Pickup/interact range being too generous — confirmed fixed in Level 1
  by Scarlett (Dec 2).
