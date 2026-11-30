# Bug tracker

How this works: just tell me what you hit, whenever you hit it, in whatever
words — you never have to re-describe something once it's in here. I log
every report the moment you mention it, even ones I haven't started on, so
nothing gets lost across sessions. We don't have to fix things in the order
you found them; I'll pick a sensible order (usually: fast, sure fixes first,
then the ones that need real investigation) and say what I'm picking up next.

**Status key:**
- 🆕 reported — logged, not yet looked at
- 🔍 investigating — looking into root cause
- 🛠 fix pushed — code changed and pushed to Testing5, not yet confirmed in-game
- ✅ verified — you (or I, via direct testing) confirmed it in the actual game

A fix only becomes ✅ after it's actually been seen working, not just reasoned
about — if I mark something 🛠 and you play it and it's still broken, tell me
and it goes back to 🔍, same bug, no need to re-explain it from scratch.

---

## Open

### Patricia fight
- 🆕 Green/translucent outline on her sprite
- 🆕 Can walk straight through her while she's mid-attack
- 🆕 Sword lunge doesn't visually land near Olly's head
- 🆕 Jab attack still looks like the old orb, not the "purple glass spray" effect originally asked for
- 🛠 Intro clip looped with a hard cut (snapped back to frame 1, looked stuck) → now plays forward then reverses (ping-pong) instead of cutting. Pushed V10.25. **Needs you to check it actually looks fluid now.**

### Map / movement
*(nothing open right now)*

### Other
*(nothing open right now)*

---

## Verified fixed
*(kept here for history, not for action)*

- ✅ V10.23 — Crouch no longer usable on the map; combat-only now, like Punch/Heavy Attack
- ✅ V10.23 — Jab attack's warning-ring popup reverted to the original approved pink text/image
- ✅ V10.21 — Map ground-shadow under Olly removed (was reading as him floating)
- ✅ V10.21 — Side-walk cycle sped up so his feet match his stride
- ✅ V10.21 — Crouch-walk sprite built from Scarlett's Vidu clip
