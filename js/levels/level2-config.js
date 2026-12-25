/* Goodbye Goth V9.94 - Level 2 settings: "The Enchanted Forest" (was Mystical Forest until V10.64).

   Level 2 runs on the SAME engine as Level 1 (js/levels/level1.js, createLevel1(ui, { level: 2 })),
   so the map, fog, collision, "Are you ready?" screens, Princess Question, saving, knockouts,
   the 3-2-1 intros and Chain Goth's fight all behave exactly like Level 1. This file only holds
   what is DIFFERENT about Level 2: where things are, the words, the art, and how much harder
   Chain Goth is. Find the Princess is borrowed from js/levels/level2.js; Devil's Fingers and Sophia the Chaos
   Fairy Goth fight on Level 1's fight screen through js/levels/level2-foes.js (V9.96).

   Map coordinates are map pixels on assets/environment/level2-map-bg.webp (1536 x 1024).
   To check positions against the collision, open the game with ?level=2&walk=1.

   PLACEHOLDER ART is marked "placeholder" below - Scarlett is making the real screens. */
import { LEVEL2_WALK_RLE } from './level2-walk.js?v=11950';

const ENC = 'assets/encounters/level2/';

export const LEVEL2 = {
    number: 2,
    name: 'THE ENCHANTED FOREST',
    mapBg: 'assets/environment/level2-map-bg-3x.webp?v=11950',   // V10.82: Scarlett's 5x Upscayl pass scaled down to 3x. The 5x (7680x5120, ~157MB once decoded) was why the map took so long to appear; 3x is still sharper than the screen can show. The 5x file stays in the repo for a future 4K build.
    walkRle: LEVEL2_WALK_RLE,
    mapZoom: 2.05,   // V11.22: slightly closer (was 1.9 - to undo, change this one number back)
    // mapZoom: 1.9,              // Scarlett asked for the closer framing on this map
    // V10.82: .92 was Level 1's number, but this map is drawn zoomed in more (1.9 vs Level 1's 1.5), so he came
    // out 27% bigger on screen than in Level 1 and oversized next to the forest art. .73 x 1.9 = .92 x 1.5:
    // the same size on screen as Level 1, and smaller next to the cottages and mushrooms.
    ollyMapScale: .80,   // (not used any more: V11.78 gave Olly one map size on every level, see OLLY_MAP_DRAW_SCALE in level1.js)   // V11.00: Scarlett - a bit small, +10% (was .73)
    // V10.4: moved to match Scarlett's hand-drawn X on her latest screenshot - up and left of
    // the old spot, under the big mossy archway near the top of the map.
    // V10.38: nudged down slightly - he was reading as floating above the ground at the start spot.
    start: { x: 460, y: 185 },
    combatBackground: 'assets/environment/combat-background-level2.webp',

    // Map enemies. Same shape as Level 1's list. 'devilsfingers' is fought through level2.js.
    enemies: () => [
        // V10.6: moved to the small stone archway by the moon-banner cabin (bottom-right), per
        // Scarlett's hand-drawn green X on her annotated map screenshot.
        { x: 1293, y: 228, type: 'chain', name: 'CHAIN GOTH', hp: 100, maxHp: 100, dead: false, pattern: 'Whip • Chain Slam' },   // V10.12: re-measured - the small stone archway is here (on the open ground just in front of it, since the archway itself is blocked), not at the old (1109,932) which landed in open grass well past it
        // V9.97: moved onto the mushroom waterfall on the right (Scarlett: Olly has to climb/jump
        // the waterfall to reach her). No new climb/jump mechanic exists yet - for now this is a
        // normal walkable point at the foot of the falls; see the chat reply re: scoping that properly.
        { x: 1215, y: 778, type: 'devilsfingers', name: "DEVIL'S FINGERS", hp: 200, maxHp: 200, dead: false, pattern: 'Burrow • Grab • Acid', foe: 'devilsfingers' }   // V9.96: fought on Level 1's fight screen (level2-foes.js) // V10.13: moved onto the falling water itself per Scarlett's mark
    ],
    relationshipChallenge: { x: 650, y: 805 },   // V11.43: moved right to the middle of the fairy ring (Scarlett, 17 Dec; was 610,818)
    princessQuestion: { x: 1020, y: 375 },        // V10.13: nudged to the middle of the gazebo floor per Scarlett's mark
    key: { x: 270, y: 790 },   // V11.00: the pendant now drops by the waterfall pool (was the ritual circle, which is Chain Goth's spot now)
    gate: { x: 786, y: 124 },                     // V10.17: measured directly against the baked-in star glow's true bright centre (was 790,120 - a few px right/up of it)
    gateNear: { x: 790, y: 245, r: 150 },         // where Olly has to stand to use the pendant
    // V11.43: while Olly chats with Tom he can only roam this small patch (Scarlett): top = the treehouse above the stone ring, right = just past the ring's edge, bottom = above the waterfall pool. Left is the map edge.
    tomBounds: { minX: 36, maxX: 555, minY: 305, maxY: 610 },
    boundDagger: { x: 672, y: 618 },               // V11.26: the enchanted fairy dagger lying in the roots of the Great Tree (left of the door steps); special discovery
    tomJournal: { x: 167, y: 553 },                // V10.4: moved up-left to the lantern-lit hollow, per Scarlett's screenshot X
    tomCutscene: 'assets/video/tom-cutscene/tom-cutscene.mp4',   // V10.29.2: the video is too short to fit the whole exchange - it plays first (Olly picks up the book, Tom's "that's my book, give it back"), then the text dialogue below picks up straight after it, starting from "Olly: Huh? Who are you?"
    tomCutscenePlaysFirst: true,

    // Fog: patches over each objective (the rest of the fog banks are shared with Level 1's layout).
    fogPatches: [
        { x: 1293, y: 228, rx: 175, ry: 125, a: .9, seed: .2 },   // V11.00: Chain Goth now waits at the ritual circle (top right)
        { x: 270, y: 790, rx: 120, ry: 90, a: .6, seed: .8 },   // V11.00: the pendant now drops at the foot of the waterfall
        { x: 1215, y: 778, rx: 170, ry: 120, a: .94, seed: 1.7 },   // V11.22: Devil's Fingers moved between the two cottages (was the waterfall at 1335,450)
        { x: 610, y: 818, rx: 185, ry: 130, a: .9, seed: 3.1 },
        { x: 1020, y: 375, rx: 160, ry: 115, a: .9, seed: 4.5 },
        { x: 167, y: 553, rx: 170, ry: 125, a: .92, seed: 5.2 },
        { x: 1293, y: 228, rx: 150, ry: 110, a: .88, seed: 5.9 },
        { x: 790, y: 120, rx: 175, ry: 120, a: .96, seed: 6.6 },
        { x: 1300, y: 250, rx: 140, ry: 95, a: .6, seed: 7.3 },
        { x: 1100, y: 880, rx: 160, ry: 110, a: .62, seed: 8.0 },
        { x: 300, y: 900, rx: 150, ry: 100, a: .58, seed: 8.7 }
    ],

    // How much harder Chain Goth is here (Scarlett picked "noticeably harder"; same animations).
    chainHard: {
        speed: 1.25,       // walks/closes in 25% faster
        damage: 1.3,       // swipe 10 -> 13, slam 15 -> 20
        recover: .7,       // 30% less breathing room after each attack
        windup: .9,        // swipe wind-up 10% quicker (still readable)
        followUp: .4,      // 40% chance she whips the chain straight back for a second swipe
        pattern: ['swipe', 'swipe', 'slam', 'swipe', 'slam']
    },

    dialogue: {
        walking: 'The forest hums to itself. Something glittery is definitely watching you.',
        start: 'You step out of the trees into a clearing. Somewhere in this forest, a fairy is plotting.',
        keyAppears: '✨ Something has started glowing by the waterfall. Go and find it.',
        keyPickup: '✨ Hmm, a mysterious pendant. Its shape matches the orb glowing in the portal at the top of the forest... surely that means something.',
        gateLocked: '🔒 The portal hums and politely declines. Perhaps something in your backpack ({inv}) matches that glowing orb.',
        gateOpened: '✨ The pendant and the orb glow in perfect agreement. The portal lets you through...',
        loaded: '📂 Game loaded. Welcome back to the forest.',
        retreat: 'You retreat into the trees. The forest is still waiting.'
    },

    keyItem: { id: 'key', name: 'Glowing Pendant', label: 'PENDANT', img: 'assets/items/pendant-full.webp',   // V11.00: the whole necklace (chain, stones and star), not the cropped inventory picture
       
        tip: 'A mysterious pendant. Its shape matches the orb in the portal.',
        desc: 'Its shape matches the orb glowing in the portal at the top of the forest. It hums a little louder whenever you face it. Stand before the portal and WEAR it.' },

    encounters: {
        chainGoth: {
            // V10.33: back to Level 1's plain layout per Scarlett's reference screenshot -
            // big title ("CHAIN GOTH"), species italic underneath, then ordinary body text.
            // No bigLead/subtitle here any more - title already says who she is, so the body
            // just describes the encounter instead of repeating her name as a headline.
            role: 'chainGoth', name: 'CHAIN GOTH', species: 'Gothica Catenata',
            image: ENC + 'chain-goth-encounter.webp',
            text: "An old foe, and she doesn't look particularly pleased to see you. Wait... is that a BIGGER chain? Oh, brilliant. Here we go again. Are you ready?"
        },
        devilsFingers: {
            // V10.33: same plain Level 1 layout as Chain Goth now - title "DEVIL'S FINGERS",
            // Latin name small underneath, ordinary body text below. The "...A MUSHROOM?" joke
            // moves into the body copy itself (small, like the rest of the text) instead of
            // being blown up into its own giant headline.
            role: 'devilsFingers', name: "DEVIL'S FINGERS", species: 'Clathrus archeri',
            image: ENC + 'devils-fingers-encounter.webp',
            text: "YOU'VE ENCOUNTERED... A MUSHROOM? Wait... what? You step a little closer. What's that smell? Before you can investigate, acid suddenly spurts from the Devil's Fingers' core and straight into your face. Suddenly, everything feels a little... whirly. Are you ready?"
        },
        relationshipChallenge: {
            // V10.27: category name, not the specific challenge's name - matches Level 1's
            // "RELATIONSHIP CHALLENGE" / "Would You:" pattern. "You've encountered..." dropped
            // (it's not a fight) since the title above already says what this is.
            role: 'relationshipChallenge', name: 'RELATIONSHIP CHALLENGE',
            image: ENC + 'relationship-challenge-glade.webp',   // V10.32: Scarlett's real art
            text: "Find the Princess: the princess has hidden herself under a mushroom (as you do). Keep your eyes on her mushroom while they shuffle about, then find her. Mushroom, tall mushroom, big mushroom. Simple. Are you ready?"
        },
        princessQuestion: {
            role: 'princessQuestion', name: 'PRINCESS QUESTION',
            image: 'assets/encounters/level1/princess-question-encounter.webp',   // same art as Level 1 (Scarlett: "exactly the same")
            text: 'Answer it correctly or remain hopelessly lost in the woods. Are you ready?'
        },
        lockedGate: {
            role: 'lockedGate', name: 'THE GATE',
            image: 'assets/story/level2-gate-repels-olly.webp',   // V9.97: Scarlett's real art
            text: "You approach the glowing orb, reaching towards it, completely entranced.\nJust as your fingertips are about to touch the gate, an invisible force throws you backwards.\nStrange... there must be some way through.\nYou'll have to find it."
        },
        tomJournal: {
            role: 'tomJournal', name: 'THE HOLLOW',
            image: ENC + 'hollow-interaction.webp?v=11950',   // V10.30: Scarlett's real art - Olly crouched reaching for the glowing journal
            text: "A battered little journal lies in the grass outside a hollow. It's covered in tiny, very neat handwriting. Somebody clearly loves this book. Do you pick it up?"
        }
    },
    // V10.29: Scarlett's real Olly/Tom hollow exchange. Click-through, Stardew-Valley style -
    // Olly has no spoken voice but DOES have written lines; Tom has neither. Plain string = a
    // continuing line with no speaker tag shown (the pickup/narration beats); {speaker, text}
    // = a tagged line. The last two entries are the item-pickup card, shown with its own look.
    tomDialogue: [
        { speaker: 'Olly', text: 'Huh? Who are you? What are you doing here?' },
        { speaker: 'Tom', text: "I literally just told you I'm Tom the Puffle." },
        { speaker: 'Olly', text: 'What the hell is a Puffle?' },
        { speaker: 'Tom', text: 'That’s rather rude. Now give me back my book.' },
        { speaker: 'Olly', text: 'No, I’m keeping it. How did you write a book anyway? You don’t have any hands.' },
        { speaker: 'Tom', text: 'I have hands!' },
        { speaker: 'Olly', text: 'I’m looking at you. You have no hands.' },
        { speaker: 'Tom', text: 'They’re just under all my fluff. Do you want to see?' },
        { speaker: 'Olly', text: 'No, keep your hands to yourself, mate.' },
        { speaker: 'Tom', text: 'Of course I have hands! How else would I be able to split the G?' },
        { speaker: 'Olly', text: 'I’m not going to ask.' },
        { speaker: 'Olly', text: 'Right. So where are we? What’s going on?' },
        { speaker: 'Tom', text: 'I really don’t have time to explain that to you. We have to get out of this forest.' },
        { speaker: 'Olly', text: '“We”? Why would I go anywhere with you?' },   // V10.82: why they travel together (approved with Scarlett's wording below, 14 Dec)
        { speaker: 'Tom', text: 'Well, I’ve been through almost every inch of the Abyss. I know you’re searching for your princess, and… the Goths took something of mine too.' },   // Scarlett's wording, 14 Dec
        { speaker: 'Olly', text: '...Fine. You can explain along the way.' },
        { speaker: 'Tom', text: 'Fine, I guess you can carry my book. It was getting rather heavy anyway.' },
        { item: true, image: 'assets/icons/tom-journal.webp', title: "NEW ITEM: TOM'S JOURNAL", text: "Tom's Journal has been added to your inventory. Read Tom's Journal to learn more about the Goths, enemies and the goth abyss." }
    ],

    princessQuestionData: {
        image: 'assets/encounters/level1/princess-question-art.webp?v=11950',
        // V9.95: harder - every answer is something from the book, only one is the Guide's actual gift advice
        // (Chapter Four, Step Five: black roses + a vial of your own blood; a dagger pin for her fishnets also acceptable).
        question: 'According to The Goth Girl Guide™, which of these is an appropriate gift to give a goth?',
        answers: [
            { text: 'A Hello Kitty plush and a strawberry milk', correct: false },
            { text: 'A copy of Frankenstein and a midnight graveyard picnic', correct: false },
            { text: 'An iced Americano and a bag of ready salted crisps', correct: false },
            { text: 'A bouquet of black roses and a vial of your own blood', correct: true }
        ],
        completedTitle: 'CONGRATULATIONS!',
        completedCopy: "Correct. Black roses and a vial of your own blood: the only acceptable offering. The crisps are for aftercare, and the Frankenstein is a date, not a gift. Do keep up."
    },

    findPrincessFailed: {   // V10.85: the fail version of the result screen ({score}/{total}/{need} filled in)
        image: 'assets/journal/places/fairy-ring.webp',
        title: 'NOT THIS TIME',
        copy: "You found her {score} out of {total} times. She's still under a mushroom somewhere, looking very pleased with herself. You need {need} to pass."
    },
    findPrincessCompleted: {
        image: 'assets/minigames/find-the-princess/princess-found-peek.webp?v=11950',   // V10.32: Scarlett's real "Challenge Complete!" art
        title: 'CHALLENGE COMPLETE!',
        copy: "You found her. She was under a mushroom the whole time, which honestly says a lot about both of you."
    },

    defeat: {
        chain: { image: 'assets/encounters/level1/chain-goth-defeated.webp?v=11950', title: 'CHAIN GOTH DEFEATED!',
            copy: "Chain Goth number two goes down. Her chain clatters into the moss, and somewhere in the trees you're fairly sure you hear a third one taking notes." },
        devilsfingers: { image: ENC + 'devils-fingers-defeated.webp', title: "DEVIL'S FINGERS DEFEATED!",
            copy: "Devil's Fingers curls up and sinks back into the earth, leaving nothing but a smell you'll be thinking about for weeks." }
    },

    // V10.65: Tom's Journal's words moved to js/journal-data.js (two tabs: The Inhabitants / The
    // Goth Abyss). What stays here is where on THIS map each Place gets "discovered" - walk within
    // r map pixels of the spot and it's added to The Goth Abyss -> Places.
    journalPlaces: [
        { id: 'hollow', x: 167, y: 553, r: 190 },          // Tom's lantern-lit cave (west)
        { id: 'great-tree', x: 780, y: 560, r: 190 },      // the big tree-house in the middle
        { id: 'gazebo', x: 1020, y: 375, r: 170 },         // same spot as the Princess Question
        { id: 'fairy-ring', x: 610, y: 818, r: 170 },      // same spot as Find the Princess
        { id: 'moon-cottage', x: 1000, y: 820, r: 190 },   // moon-banner cottage + the Chain Goth's archway
        { id: 'mushroom-falls', x: 1335, y: 450, r: 180 }, // Devil's Fingers' waterfall
        { id: 'standing-arches', x: 1293, y: 228, r: 170 },// where the pendant appears
        { id: 'glowing-doorway', x: 790, y: 245, r: 170 }  // the gate (same spot as gateNear)
    ],

    boss: {
        name: 'Sophia, The Chaos Fairy Goth', species: 'Gothica Chaotica',
        image: 'assets/encounters/level2/sophia-encounter.webp?v=11950',   // V11.51: Scarlett's replacement encounter art (a more accurate Sophia)
        text: "Sophia seems... sweet? Somehow, that's far more terrifying. She clearly enjoys games, and she's brought her favourite toy. How lovely.",   // V10.85: one short paragraph (Scarlett: too many line breaks, had to scroll)
        fight: 'cfg',
        music: 'sophia',   // V10.91: her own fight song (assets/audio/music/SophiaFight1.mp3)
        deathCutscene: 'assets/video/sophia/sophia-death.mp4?v=11950',   // V10.91: plays the moment you land the final hit (V10.95)
        aftermath: {   // V10.95: what happens after her cutscene (js/engine/boss-aftermath.js)
            pickups: ['bow', 'basket'],   // V11.03: the basket holds Sophia's essence and the tea
            practice: true,
            bowClip: 'assets/characters/olly/bow/bow-transform',
            holdClip: 'assets/characters/olly/bow/bow-hold',
            awayClip: 'assets/characters/olly/bow/bow-away',   // V11.85: Scarlett's 'bow away' clip
            introClip: 'assets/characters/olly/bow/bow-ready',   // V11.85: Scarlett's Vidu clip: stands, takes the bow off his back, aims
            shootClip: 'assets/characters/olly/bow/bow-shoot',   // V11.03: bow practice uses Scarlett's draw/aim/release frames   // V11.03: Olly pulls the bow off his back and holds it up, then practice   // V11.02: Olly picks the bow up and it changes into his
            tom: { sprite: 'assets/characters/tom/tom-front.webp', cutscene: 'assets/video/tom/tom-backstory.mp4?v=11950' }
        },
        combatName: 'SOPHIA • THE CHAOS FAIRY GOTH',
        maxHp: 320   // PROVISIONAL - Patricia (Level 1's boss) is 300, Sophia needs to beat that
    },
    complete: {
        image: 'assets/story/level2-complete.webp',   // V11.14: Scarlett's real "Level 2 Complete" art (title is in the picture)
        big: 'Congratulations',
        sub: "You've survived one (1) glittery, barefoot, mushroom-foraging agent of chaos. She's left you her bow, which feels like a trap. The princess is getting closer... probably.",
        ask: 'Ready for Level 3?'
    }
};
