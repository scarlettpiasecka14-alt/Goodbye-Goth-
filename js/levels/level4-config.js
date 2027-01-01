/* Goodbye Goth - Level 4 settings: "Candyland".

   Level 4 runs on the SAME engine as Levels 1 to 3 (js/levels/level1.js, createLevel1(ui, { level: 4 })). This file only holds what is
   different: where things are, the words and the pictures.

   The map is Scarlett's two pictures side by side: bright (x 0 to 1536) then corrupted (x 1536 to 3072), 1024 tall, walked straight across.
   All coordinates are world pixels on that joined map. Walkable paths come from tools/build_level4_walk.py (see them with ?level=4&walk=1).

   PLACEHOLDER marks everything waiting for Scarlett's art or wording. */
import { LEVEL4_WALK_RLE } from './level4-walk.js?v=12330';

const ENC1 = 'assets/encounters/level1/', ENC4 = 'assets/encounters/level4/';

export const LEVEL4 = {
    number: 4,
    name: 'CANDYLAND',   // PLACEHOLDER name
    loadingText: 'Loading...',
    mapBg: 'assets/environment/level4-map-bg.webp?v=12330',
    walkRle: LEVEL4_WALK_RLE,
    worldW: 3072,
    seamX: 1536,          // where the bright picture meets the corrupted one (a soft code mist hides the join)
    mapZoom: 1.5,         // same framing as Level 1
    start: { x: 410, y: 580 },
    combatBackground: 'assets/arenas/level4-arena-bright.webp?v=12330',

    // Each enemy names its own arena: the bright one on the left half of the map, the corrupted one on the right.
    enemies: () => [
        { x: 1390, y: 860, type: 'icegoth', name: 'ICE GOTH', hp: 100, maxHp: 100, dead: false, pattern: 'Falling Daggers • Blizzard • Stomp • Ice Wall', foe: 'icegoth', arena: 'assets/arenas/level4-arena-bright.webp?v=12330' },
        // The second fight: both of them at once, in the corrupted arena (js/bosses/fire-ice-goth.js). hp = 60 each; the fight keeps a bar for each goth.
        { x: 2155, y: 740, type: 'fireice', name: 'FIRE GOTH & ICE GOTH', hp: 120, maxHp: 120, dead: false, pattern: 'Freeze and Fry • Steam Cloud • Tornado • Human Slingshot', foe: 'fireice', arena: 'assets/arenas/level4-arena-corrupted.webp?v=12330' }
    ],
    chainHard: null,
    relationshipChallenge: { x: 1175, y: 425 },
    princessQuestion: { x: 1800, y: 435 },
    key: { x: 2560, y: 325 },                      // the syrup, in front of the factory
    gate: { x: 2745, y: 800 },                     // the boat (its icon is drawn 58 px above this, like the Level 1 lock)
    gateNear: { x: 2650, y: 765, r: 130 },         // where Olly has to stand to use the syrup: on the dock
    gateIcon: ENC4 + 'boat-gate-icon-placeholder.svg?v=12330',   // PLACEHOLDER

    fogPatches: [
        // one bank over each thing to find
        { x: 1175, y: 420, rx: 180, ry: 125, a: .92, seed: .3 },
        { x: 1390, y: 860, rx: 180, ry: 125, a: .92, seed: 1.1 },
        { x: 1800, y: 425, rx: 180, ry: 125, a: .92, seed: 1.9 },
        { x: 2155, y: 740, rx: 180, ry: 130, a: .92, seed: 2.7 },
        { x: 2560, y: 310, rx: 200, ry: 130, a: .92, seed: 3.5 },
        { x: 2690, y: 720, rx: 230, ry: 150, a: .94, seed: 4.3 },
        // general banks, left to right
        { x: 760, y: 360, rx: 170, ry: 120, a: .7, seed: 5.1 }, { x: 640, y: 830, rx: 190, ry: 130, a: .7, seed: 5.9 }, { x: 950, y: 660, rx: 190, ry: 125, a: .72, seed: 6.7 },
        { x: 900, y: 960, rx: 200, ry: 100, a: .68, seed: 7.5 }, { x: 1420, y: 280, rx: 170, ry: 120, a: .7, seed: 8.3 }, { x: 1430, y: 620, rx: 160, ry: 110, a: .7, seed: 9.1 },
        { x: 1640, y: 620, rx: 170, ry: 115, a: .7, seed: 9.9 }, { x: 1950, y: 600, rx: 180, ry: 120, a: .7, seed: 10.7 }, { x: 2160, y: 360, rx: 170, ry: 115, a: .7, seed: 11.5 },
        { x: 2450, y: 590, rx: 190, ry: 120, a: .7, seed: 12.3 }, { x: 1720, y: 900, rx: 210, ry: 120, a: .72, seed: 13.1 }, { x: 2330, y: 850, rx: 170, ry: 110, a: .66, seed: 13.9 },
        { x: 700, y: 120, rx: 260, ry: 120, a: .5, seed: 14.7 }, { x: 200, y: 850, rx: 200, ry: 140, a: .5, seed: 15.5 }, { x: 1700, y: 170, rx: 240, ry: 130, a: .55, seed: 16.3 },
        { x: 2880, y: 300, rx: 210, ry: 170, a: .6, seed: 17.1 }, { x: 2900, y: 900, rx: 210, ry: 130, a: .55, seed: 17.9 }
    ],
    lastWaltz: { x: 2432, y: 300 },                // The Last Waltz music box (curiosity), beside the path in front of the factory
    journalPlaces: [],

    // PLACEHOLDER wording, kept plain on purpose: Scarlett has not approved any of these lines.
    dialogue: {
        walking: 'You walk on.',
        start: 'Level 4.',
        keyAppears: 'Something has appeared.',
        keyPickup: 'You pick up a carton of syrup.',
        gateLocked: 'The boat is here. Open your backpack ({inv}).',
        gateOpened: 'The boat sets off.',
        loaded: 'Game loaded.',
        retreat: 'You retreat. The Goths are still waiting.',
        kissesLeft: 'You leave. For now.'
    },

    keyItem: { id: 'key', name: 'Carton of Syrup', label: 'SYRUP', img: 'assets/items/level4-syrup-placeholder.svg',   // PLACEHOLDER picture and wording
        tip: 'A carton of syrup.',
        desc: 'A carton of syrup.' },

    encounters: {
        iceGoth: {
            role: 'iceGoth', name: 'ICE GOTH', species: 'Gothica Glacialis (placeholder name)',
            image: 'assets/encounters/level4/ice-goth-encounter.webp?v=12330',   // Scarlett's card (picture 2); she may send a redraw: replace the file
            text: '(Placeholder wording for Ice Goth.) Are you ready?'
        },
        fireIceGoth: {
            role: 'fireIceGoth', name: 'FIRE GOTH & ICE GOTH', species: '(Placeholder name)',
            image: 'assets/encounters/level4/fire-ice-encounter.webp?v=12330',   // Scarlett's card (picture 4); a version with a speech bubble may follow: replace the file
            text: '(Placeholder wording for the two of them together.) Are you ready?'
        },
        relationshipChallenge: {
            role: 'relationshipChallenge', name: 'RELATIONSHIP CHALLENGE',
            image: ENC1 + 'relationship-challenge-encounter.webp',   // PLACEHOLDER: the standard card until 100 Kisses has its own
            text: '100 Kisses: ten kisses in each place, in the right order. Count them yourself. Lose all five hearts and she storms off. Are you ready?'
        },
        princessQuestion: {
            role: 'princessQuestion', name: 'PRINCESS QUESTION',
            image: ENC1 + 'princess-question-encounter.webp',
            text: 'Are you ready?'
        },
        lockedGate: {
            role: 'lockedGate', name: 'THE GATE',
            image: ENC4 + 'boat-gate-placeholder.webp?v=12330',   // PLACEHOLDER: Scarlett's own map, cropped to the boat
            text: 'A boat, tied to the dock. It will not start.'
        }
    },

    // Scarlett's question and answers (23 Dec). shuffle: the four answers change places each time it opens.
    princessQuestionData: {
        image: ENC1 + 'princess-question-art.webp?v=12330',
        shuffle: true,
        question: "What's the best way to flirt with a goth? (Not that you should be, you scandalous rake. You've got a missus, you know.)",
        answers: [
            { text: "You look sad, what's wrong?", correct: false },
            { text: 'I, too, hate the sun.', correct: true },
            { text: 'Get your kit off, mate.', correct: false },
            { text: 'Wanna grab a drink sometime?', correct: false }
        ],
        completedTitle: 'CONGRATULATIONS!',
        completedCopy: 'Correct.'   // PLACEHOLDER wording
    },

    relationshipCompleted: {   // PLACEHOLDER picture and wording
        image: ENC1 + 'relationship-challenge-completed.webp',
        title: 'CHALLENGE COMPLETE!',
        copy: '100 kisses, every one of them in the right place.'
    },
    relationshipFailed: {
        image: ENC1 + 'relationship-challenge-encounter.webp',
        title: 'NOT THIS TIME',
        copy: 'She has stormed off.'
    },

    defeat: {
        icegoth: { image: 'assets/encounters/level4/ice-goth-defeated.webp?v=12330', title: 'ICE GOTH DEFEATED!', copy: '(Placeholder wording.)' },   // Scarlett's card (picture 3); the wording is still to come
        fireice: { image: 'assets/characters/firegoth/fire-ice-defeated.webp?v=12330', title: 'FIRE GOTH AND ICE GOTH DEFEATED!', copy: '(Placeholder wording.)' }   // PLACEHOLDER card: the last frames of their death clips
    },

    // USE on the syrup, standing on the dock. PLACEHOLDER until the boat cutscene exists: put its path in gateCutsceneVideo and it plays instead of this still.
    gateCutsceneVideo: null,
    gateCutsceneStill: ENC4 + 'boat-gate-placeholder.webp?v=12330',
    gateCutsceneBeats: ['(Placeholder: the boat cutscene goes here.)'],

    boss: {
        name: 'The Pink Princess Goth', species: 'Gothica Pastellus',
        image: ENC4 + 'boss-card-placeholder.webp?v=12330',   // PLACEHOLDER: Scarlett's concept picture over her corrupted arena
        text: '(Placeholder: her encounter card is still to come.)',
        fight: 'ginger', music: 'boss', deathCutscene: null, aftermath: null, combatName: 'THE PINK PRINCESS GOTH', maxHp: 380
    },
    bossPreview: {   // her two finished animations. Only shown if fight above is set back to null
        backdrop: 'assets/arenas/level4-arena-corrupted.webp?v=12330',
        clips: [
            { src: 'assets/characters/pinkprincess/preview/walk.webp?v=12330', w: 413, h: 560, cols: 8, n: 61, fps: 12, moves: true },
            { src: 'assets/characters/pinkprincess/preview/dance.webp?v=12330', w: 411, h: 560, cols: 8, n: 61, fps: 12, moves: false }
        ]
    },
    complete: {   // PLACEHOLDER until her defeat cutscene and the Level 4 Complete picture exist
        image: ENC4 + 'boss-card-placeholder.webp?v=12330', big: 'Congratulations', sub: '(Placeholder.)', ask: 'Ready for Level 5?'
    }
};
