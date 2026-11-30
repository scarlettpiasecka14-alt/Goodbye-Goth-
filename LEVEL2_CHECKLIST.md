# Level 2 checklist

Non-combat polish only (agreed order: finish this before touching Level 2
combat). Combat feedback lives in BUGS.md instead, under its own Level 2
sections, and isn't being worked on yet.

Check things off by telling me "yep that's good" / "still not right" once
you've actually seen it in-game — I'll keep this updated as we go either way.

---

## ✅ Done (shipped to Testing5 + Level2-dev)
- [x] Tom's Journal ground-icon — 50% larger (V10.27)
- [x] "You've encountered..." only shown for real fights; challenges (Princess
      Question, relationship challenges) just show their plain title instead (V10.27)
- [x] Encounter text no longer forces every sentence onto its own centered
      line — collapsed into normal paragraphs so it fits the screen (V10.27)
- [x] "Are you ready?" confirmed consistent everywhere and kept (V10.27)
- [x] Devil's Fingers encounter screen: "YOU'VE ENCOUNTERED... A MUSHROOM?"
      is now the big bold headline, real name/species smaller underneath (V10.27)
- [x] Chain Goth Level 2 encounter screen: was showing her name 3x — now
      "YOU'VE ENCOUNTERED THE CHAIN GOTH!" (no "...") is the headline,
      "(Gothica Catenata)" smaller underneath (V10.28)
- [x] Tom's map-follower sprite — 50% smaller next to Olly (V10.27)
- [x] Find the Princess mushroom-swap reveal — she now stays visible across
      most of the hop and only ducks right at the end, under the mushroom
      she's actually swapping TO, instead of vanishing mid-hop over the one
      she left (V10.27)
- [x] Unblocked Chaos Fairy testing without needing to beat the mushroom
      game — `find princess` cheat code already exists (Option/Alt or Cmd+S
      to open the panel)

## 🔧 In progress
- [ ] Tom/Olly hollow dialogue — real script received, building the
      click-through exchange now (replacing the thin cutscene-video version)

## ⏳ Waiting on art/content from you
- [ ] Hollow encounter art (with the book + Olly in it)
- [ ] Tom's Journal flip-book pages — built in Canva, one PNG per page
      (enemy image + Olly image + description) → I build the Next/Back
      pager (keyboard, D-pad, LB/RB) around whatever you send
- [ ] Find the Princess minigame background + art

## ❓ Open decision (defaulting for now, easy to flip)
- [ ] Keep the existing Tom cutscene video as a short *wordless* cold open
      before the text exchange, or drop it entirely? Defaulting to **drop
      it** for now (the new text exchange already covers that beat, so
      playing both would repeat the same joke twice) — say the word if you'd
      rather keep a short silent clip in front of it.

## 🐛 Combat — logged, not started (see BUGS.md for full detail)
- [ ] Level-2-specific floor offset so Olly/Chain Goth/Devil's Fingers read
      as standing on the ground, not floating
- [ ] Devil's Fingers burrow/disappear attack should visibly travel instead
      of teleporting her x-position
- [ ] Jump input-lock bug: Jump + its sound still fire while Olly is in the
      grab's "thrown down" state
- [ ] Re-check needed: is Devil's Fingers' size and the grab's missing
      reach/catch/pull-in sequence actually fixed now that V10.26+ is live
      for you? (your last screenshots were on the stale V10.25 build)
- [ ] Chain Goth "lower quality" art in Level 2 vs Level 1 — no code
      difference found, likely just contrast against the new background;
      open to revisit once positioning's sorted
