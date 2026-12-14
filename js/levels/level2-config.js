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
import { LEVEL2_WALK_RLE } from './level2-walk.js?v=10190';

const ENC = 'assets/encounters/level2/';

export const LEVEL2 = {
    number: 2,
    name: 'THE ENCHANTED FOREST',
    mapBg: 'assets/environment/level2-map-bg-5x.webp?v=10460',   // V10.48: Scarlett's free Upscayl 5x pass (same picture, 5x the pixels) - built for the eventual 4K/TV app build
    walkRle: LEVEL2_WALK_RLE,
    mapZoom: 1.9,              // Scarlett asked for the closer framing on this map
    ollyMapScale: .92,         // V10.5: matched to Level 1's size, per Scarlett's request
    // V10.4: moved to match Scarlett's hand-drawn X on her latest screenshot - up and left of
    // the old spot, under the big mossy archway near the top of the map.
    // V10.38: nudged down slightly - he was reading as floating above the ground at the start spot.
    start: { x: 460, y: 185 },
    combatBackground: 'assets/environment/combat-background-level2.webp',

    // Map enemies. Same shape as Level 1's list. 'devilsfingers' is fought through level2.js.
    enemies: () => [
        // V10.6: moved to the small stone archway by the moon-banner cabin (bottom-right), per
        // Scarlett's hand-drawn green X on her annotated map screenshot.
        { x: 920, y: 905, type: 'chain', name: 'CHAIN GOTH', hp: 100, maxHp: 100, dead: false, pattern: 'Whip • Chain Slam' },   // V10.12: re-measured - the small stone archway is here (on the open ground just in front of it, since the archway itself is blocked), not at the old (1109,932) which landed in open grass well past it
        // V9.97: moved onto the mushroom waterfall on the right (Scarlett: Olly has to climb/jump
        // the waterfall to reach her). No new climb/jump mechanic exists yet - for now this is a
        // normal walkable point at the foot of the falls; see the chat reply re: scoping that properly.
        { x: 1335, y: 450, type: 'devilsfingers', name: "DEVIL'S FINGERS", hp: 200, maxHp: 200, dead: false, pattern: 'Burrow • Grab • Acid', foe: 'devilsfingers' }   // V9.96: fought on Level 1's fight screen (level2-foes.js) // V10.13: moved onto the falling water itself per Scarlett's mark
    ],
    relationshipChallenge: { x: 610, y: 818 },   // V10.13: nudged onto the exact center of the fairy ring per Scarlett's mark
    princessQuestion: { x: 1020, y: 375 },        // V10.13: nudged to the middle of the gazebo floor per Scarlett's mark
    key: { x: 1293, y: 228 },                     // V10.6: moved to the triple stone arches' candle-lit ritual circle, per Scarlett's hand-drawn pink X
    gate: { x: 782, y: 123 },                     // V10.17: measured directly against the baked-in star glow's true bright centre (was 790,120 - a few px right/up of it)
    gateNear: { x: 790, y: 245, r: 150 },         // where Olly has to stand to use the pendant
    tomJournal: { x: 167, y: 553 },                // V10.4: moved up-left to the lantern-lit hollow, per Scarlett's screenshot X
    tomCutscene: 'assets/video/tom-cutscene/tom-cutscene.mp4',   // V10.29.2: the video is too short to fit the whole exchange - it plays first (Olly picks up the book, Tom's "that's my book, give it back"), then the text dialogue below picks up straight after it, starting from "Olly: Huh? Who are you?"
    tomCutscenePlaysFirst: true,

    // Fog: patches over each objective (the rest of the fog banks are shared with Level 1's layout).
    fogPatches: [
        { x: 920, y: 905, rx: 175, ry: 125, a: .9, seed: .2 },
        { x: 1335, y: 450, rx: 190, ry: 135, a: .94, seed: 1.7 },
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
        keyAppears: '✨ Something has started glowing among the standing stones. Go and find it.',
        keyPickup: '✨ A glowing pendant lies on the rune circle. You put it on. Take it to the glowing doorway at the top of the forest: open your backpack ({inv}), select the pendant and press USE.',
        gateLocked: '🔒 The doorway hums and pushes you back. Open your backpack ({inv}), select the pendant and press USE while standing in front of it.',
        gateOpened: '✨ The doorway swallows the pendant\'s glow and lets you through...',
        loaded: '📂 Game loaded. Welcome back to the forest.',
        retreat: 'You retreat into the trees. The forest is still waiting.'
    },

    keyItem: { id: 'key', name: 'Glowing Pendant', label: 'PENDANT', img: 'assets/items/pendant.png',
        tip: 'A glowing pendant. The doorway at the top of the forest wants it.',
        desc: 'It hums when you face the glowing doorway at the top of the forest. Stand in front of it and press USE.' },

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
            image: ENC + 'hollow-interaction.webp?v=2',   // V10.30: Scarlett's real art - Olly crouched reaching for the glowing journal
            text: "A battered little journal lies in the grass outside a hollow. It's covered in tiny, very neat handwriting. Somebody clearly loves this book. Do you pick it up?"
        }
    },
    // V10.29: Scarlett's real Olly/Tom hollow exchange. Click-through, Stardew-Valley style -
    // Olly has no spoken voice but DOES have written lines; Tom has neither. Plain string = a
    // continuing line with no speaker tag shown (the pickup/narration beats); {speaker, text}
    // = a tagged line. The last two entries are the item-pickup card, shown with its own look.
    tomDialogue: [
        { speaker: 'Olly', text: 'Huh? Who are you? What are you doing here?' },
        { speaker: 'Tom', text: "I literally just told you. I'm Tom the Puffle." },
        { speaker: 'Olly', text: 'What the hell is a Puffle?' },
        { speaker: 'Tom', text: '...That’s rather rude.' },
        { speaker: 'Olly', text: 'How did you write a book? You have no hands.' },
        { speaker: 'Tom', text: 'I have hands!' },
        { speaker: 'Olly', text: 'I’m looking at you. You have no hands.' },
        { speaker: 'Tom', text: 'They’re just under all my fluff. Do you want to see?' },
        { speaker: 'Olly', text: 'No, keep your hands to yourself, mate.' },
        { speaker: 'Tom', text: 'Of course I have hands! How else would I be able to split the G?' },
        { speaker: 'Olly', text: 'I’m not going to ask.' },
        { speaker: 'Olly', text: 'Right. So where are we? What’s going on?' },
        { speaker: 'Tom', text: 'I really don’t have time to explain that to you. We have to get out of this forest.' },
        { speaker: 'Olly', text: 'Fine. You can explain along the way.' },
        { speaker: 'Tom', text: 'Fine, I guess you can carry my book. It was getting rather heavy anyway.' },
        { item: true, title: "NEW ITEM: TOM'S JOURNAL", text: "Tom's notes have been added to your inventory. Read Tom's Journal to learn more about the Goths, enemies and the goth abyss." }
    ],

    princessQuestionData: {
        image: 'assets/encounters/level1/princess-question-art.webp?v=501',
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

    findPrincessCompleted: {
        image: 'assets/minigames/find-the-princess/princess-found-peek.webp?v=2',   // V10.32: Scarlett's real "Challenge Complete!" art
        title: 'CHALLENGE COMPLETE!',
        copy: "You found her. She was under a mushroom the whole time, which honestly says a lot about both of you."
    },

    defeat: {
        chain: { image: 'assets/encounters/level1/chain-goth-defeated.webp?v=2', title: 'CHAIN GOTH DEFEATED!',
            copy: "Chain Goth number two goes down. Her chain clatters into the moss, and somewhere in the trees you're fairly sure you hear a third one taking notes." },
        devilsfingers: { image: ENC + 'devils-fingers-placeholder.webp', title: "DEVIL'S FINGERS DEFEATED!",
            copy: "Devil's Fingers curls up and sinks back into the earth, leaving nothing but a smell you'll be thinking about for weeks." }
    },

    // V10.15: Tom's Journal - the in-game compendium. "Pick it up" from the hollow, accessible
    // from the HUD once Tom's with you. Written entirely in Tom's voice (not Olly's, not a narrator's).
    // Each entry unlocks to its real "lore" once that foe's been encountered (see journalSeen in
    // level1.js); until then it shows "teaser" instead. "always" entries (Patricia, Zombie Goth) are
    // unlocked from the start - Tom wasn't there for Level 1, but Olly told him everything, and you
    // can't be in Level 2 at all without having already beaten them. "defeated" on those is likewise
    // just stated outright rather than checked live, for the same reason. The last two entries never
    // unlock on their own ('future' is set) - they're just Tom being ominous about what's still coming.
    journal: [
        {
            key: 'patricia', name: 'PATRICIA, THE CLASSIC GOTH', species: 'Gothicus Tradicionalis',
            image: 'assets/story/patricia-encounter.webp', always: true, defeated: true,
            lore: "Tom's notes: Olly won't shut up about her. Called him 'adorable' mid-fight, apparently, which by his account is somehow worse than being hit. She's the whole reason any of us are out here looking for his princess. Make of that what you will."
        },
        {
            key: 'zombieGoth', name: 'ZOMBIE GOTH', species: 'Gothica Putrefacta',
            image: 'assets/encounters/level1/zombie-goth-encounter.webp', always: true, defeated: true,
            lore: "Tom's notes: The first one Olly ever fought, by his own account, and reportedly also the one that smelled the worst. Sun-sensitive, allergic to subtlety, moans at length about 'the burning sun.' Already dealt with, thankfully - I can't say I fancied meeting her myself."
        },
        {
            key: 'chainGoth', name: 'CHAIN GOTH', species: 'Gothica Catenata',
            image: ENC + 'chain-goth-encounter.webp', always: true, enemyType: 'chain',
            lore: "Tom's notes: Old news to Olly, new problem for us. She followed him out of the cemetery, apparently, and forest air has only improved her mood for revenge. I asked what the bigger chain was for and deeply regret finding out. Don't let her finish her sentences - she gets ideas."
        },
        {
            key: 'devilsFingers', name: "DEVIL'S FINGERS", species: 'Clathrus archeri',
            image: ENC + 'devils-fingers-encounter.webp', enemyType: 'devilsfingers',
            teaser: "Tom's notes: There's a smell near the waterfall I don't love. Could be nothing. Probably isn't nothing.",
            lore: "Tom's notes: It's a mushroom. I want that on record. A mushroom that sprays acid and ruins your whole afternoon. Technically not a Goth at all, but nobody consulted me on the guest list."
        },
        {
            key: 'sophia', name: 'SOPHIA, THE CHAOS FAIRY GOTH', species: 'Gothica Chaotica',
            image: 'assets/story/sophia-encounter.png',
            teaser: "Tom's notes: Something's waiting behind that glowing doorway, and it is by all accounts delighted about it. I'd stock up on potions before you knock.",
            lore: "Tom's notes: She's lovely, in the way a landmine is lovely right before you step on it. Brought her favourite toy, apparently, and smiled the whole time she mentioned it. I've decided not to think about the toy."
        },
        {
            key: 'tease1', name: '???', future: true,
            teaser: "Tom's notes: There are older pages in this journal than mine. Whoever kept it before me wrote about something past the forest. I haven't got further than the words 'do NOT'. Charming."
        },
        {
            key: 'tease2', name: '???', future: true,
            teaser: "Tom's notes: Olly, if we ever actually reach the princess, I have a horrible feeling this won't be the last fight. Call it a professional hunch."
        }
    ],

    boss: {
        name: 'Sophia, The Chaos Fairy Goth', species: 'Gothica Chaotica',
        image: 'assets/story/sophia-encounter.png',   // V10.14: Scarlett's real encounter-screen art
        text: "Sophia seems... sweet?\n\nAnd somehow, that's all the more terrifying.\n\nYou get the sense she rather enjoys games.\n\nShe also seems to have brought her favourite toy.\n\nHow lovely.",
        fight: 'cfg',
        combatName: 'SOPHIA • THE CHAOS FAIRY GOTH',
        maxHp: 320   // PROVISIONAL - Patricia (Level 1's boss) is 300, Sophia needs to beat that
    },
    complete: {
        image: 'assets/arenas/cfg-arena.webp',   // placeholder
        big: 'Congratulations',
        sub: "You've survived one (1) glittery, barefoot, mushroom-foraging agent of chaos. She's left you her bow, which feels like a trap. The princess is getting closer... probably.",
        ask: 'Level 3 is still being built.'
    }
};
