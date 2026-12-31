/* Goodbye Goth - Level 6 settings: the abandoned fairground. So far: the fairground map and the FUNHOUSE side quest.

   The same room system as Levels 3 and 5 (js/levels/level1.js, block "ROOMS"): each room is one of Scarlett's pictures with its own walk grid.

        FAIRGROUND --(the clown's mouth)--> [the dollhouse peek] --> TUNNEL --> CLOWNS --(up the stairs)--> MIRRORS --> SEE-SAW --(the slide)--> FAIRGROUND

   The gap in the front rail of every funhouse room is a quick way back out to the fairground.
   What happens INSIDE the funhouse rooms (the spinning barrel, the clowns' eyes, the mirrors, the see-saw) is js/levels/funhouse.js,
   and every difficulty number is in FUNHOUSE below.

   Coordinates are world pixels: the fairground is 1536 x 1024, the funhouse rooms 1536 x 864. Walk grids: tools/build_level6_walk.py (see them with ?level=6&walk=1).

   There are no fights, relationship challenge or boss yet, and the arcade has no games yet. Those things sit in a room called NOWHERE.

        FAIRGROUND --(arcade doors)--> ARCADE --(behind the puppet stage curtains)--> BACK ROOM = the gate: the giant cabinet that needs its joystick */
import { LEVEL6_WALK_FAIRGROUND, LEVEL6_WALK_TUNNEL, LEVEL6_WALK_CLOWNS, LEVEL6_WALK_MIRRORS, LEVEL6_WALK_SEESAW, LEVEL6_WALK_ARCADE, LEVEL6_WALK_GATE } from './level6-walk.js?v=12170';

const IMG = 'assets/environment/level6/';
const NOWHERE = { x: -9999, y: -9999, room: 'nowhere' };
const WAY_OUT = { id: 'out', kind: 'passage', x: 768, y: 850, rect: [600, 822, 936, 900], to: 'fairground', entry: 'fromFunhouse' };   // the gap in the front rail
// Olly's size in a funhouse room: [how far down the room, size]. He is most of a doorway's height at the back wall and grows towards the front, like the floor tiles do.
const SIZES = [[390, 1.5], [800, 1.95]];
const TO_PIER = { ...WAY_OUT, entry: 'fromArcade' };   // the arcade's front gap and its double doors both lead back to the fairground
// Things in the arcade Olly can stand behind. [where it meets the floor, then its outline x, y, x, y...] in the pixels of Scarlett's picture; that part of the picture is drawn over him when his shoes are further back.
const CAB = [   // the left-hand row of cabinets, nearest first; the right-hand row is the same thing mirrored
    [527, 470, 500, 470, 470, 482, 440, 480, 385, 530, 352, 566, 370, 562, 420, 588, 440, 586, 505, 556, 526],
    [470, 526, 352, 552, 336, 602, 350, 603, 398, 626, 415, 624, 450, 600, 460, 586, 505, 562, 420, 566, 370],
    [430, 563, 330, 590, 314, 638, 326, 636, 372, 655, 390, 652, 412, 626, 432, 626, 415, 603, 398, 602, 350],
    [396, 607, 312, 618, 302, 662, 308, 664, 350, 682, 366, 680, 385, 655, 392, 636, 372, 638, 326],
    [508, 612, 455, 630, 449, 650, 458, 648, 470, 638, 475, 648, 505, 614, 505, 626, 475, 614, 470],
    [472, 643, 422, 662, 416, 680, 425, 678, 438, 668, 442, 678, 470, 647, 470, 657, 442, 645, 438],
    [434, 671, 390, 690, 384, 707, 393, 705, 405, 694, 410, 704, 432, 676, 432, 684, 410, 673, 405]];
const ARCADE_COVERS = [...CAB, ...CAB.map(p => p.map((v, i) => i % 2 ? 1550 - v : v)),
    [745, 525, 565, 605, 555, 612, 570, 625, 562, 684, 560, 690, 640, 722, 690, 718, 735, 655, 742, 640, 715, 580, 757, 528, 715],   // pinball
    [735, 783, 655, 795, 600, 855, 598, 860, 588, 912, 588, 918, 598, 985, 598, 1000, 655, 985, 690, 975, 735, 808, 735, 800, 690],   // air hockey
    [735, 1070, 690, 1072, 650, 1098, 585, 1098, 550, 1130, 535, 1208, 545, 1205, 585, 1220, 650, 1218, 695, 1168, 742],   // coin pusher
    [776, 1028, 732, 1050, 724, 1094, 740, 1086, 774, 1046, 778],   // popcorn
    [740, 12, 520, 60, 490, 310, 472, 362, 500, 364, 526, 350, 545, 350, 625, 392, 640, 418, 668, 414, 758, 320, 800, 110, 830, 40, 805],   // prize counter
    [592, 1334, 540, 1332, 500, 1350, 484, 1370, 500, 1368, 540, 1356, 548, 1356, 575, 1372, 592, 1332, 592, 1346, 575, 1346, 548],   // candles by the theatre
    [490, 1536, 445, 1640, 455, 1640, 492, 1628, 492, 1536, 470], [540, 1508, 478, 1628, 494, 1628, 540, 1612, 540, 1508, 505], [572, 1480, 508, 1610, 526, 1608, 572, 1590, 572, 1480, 536], [620, 1456, 545, 1590, 566, 1588, 620, 1570, 620, 1562, 604, 1476, 590, 1474, 598, 1460, 598]];   // benches

/* THE FUNHOUSE'S DIFFICULTY. `easy` is used after 3 goes that went wrong in the same room. Times are seconds, speeds are world pixels a second (Olly walks at 240). */
export const FUNHOUSE = {
    failsForEasy: 3,
    tunnel: {   // drag = how hard the floor pulls (it gets from the first number to the second the longer he stays on), turn = how often it changes direction, window = how long the piece is within reach, gap = wait between pieces
        normal: { drag: [165, 228], turn: [1.3, 2.6], window: .7, gap: 1.3 },
        easy: { drag: [70, 95], turn: [2.4, 3.4], window: 1.5, gap: .7 }
    },
    clowns: {   // dark = safe to move, warn = eyes flickering, watch = he must stand still, grace = how long he has to stop
        normal: { dark: [1.2, 2.5], warn: .42, watch: [1.1, 2.3], grace: .2 },
        easy: { dark: [2.6, 3.8], warn: .9, watch: [.9, 1.3], grace: .45 }
    },
    mirrors: {   // one list per round: what the odd reflection might do. steps = walks when he stands still, opposite = goes the other way, back = turned the wrong way round, late = half a second behind
        normal: [['steps', 'opposite'], ['back', 'opposite'], ['late']],
        easy: [['steps', 'opposite']]
    },
    seesaw: {   // crates = how many it takes to hold the plank, every = seconds between barrels, warn = how long the shadow shows first, roll = barrel speed
        normal: { crates: 3, every: 2, warn: .8, roll: 270 },
        easy: { crates: 2, every: 3.6, warn: 1.2, roll: 190 }
    }
};

export const LEVEL6 = {
    number: 6,
    name: 'THE FAIRGROUND',   // PLACEHOLDER name
    loadingText: 'Loading...',
    worldH: 864,
    mapZoom: 1.9,
    startRoom: 'fairground',
    vignette: .35,
    bigOlly: true,   // his feet stay on his spot and Tom keeps his distance when Olly is drawn bigger or smaller than normal
    mapBg: IMG + 'fairground.webp?v=12170',
    walkRle: LEVEL6_WALK_FAIRGROUND,
    start: { x: 1290, y: 925 },

    // zoom .1 = the whole room always fits the screen. worldH = this room's picture height. walkSpeed = 1 is normal.
    rooms: {
        fairground: {
            name: 'The Fairground', img: IMG + 'fairground.webp?v=12170', walk: LEVEL6_WALK_FAIRGROUND, worldH: 1024, zoom: 2.2, sizes: [[150, .3], [480, .52], [925, .7]], walkSpeed: .8,   // sized against the clown's mouth, the arcade door and the benches
           
            entries: { start: { x: 1290, y: 925 }, fromFunhouse: { x: 742, y: 528 }, fromArcade: { x: 1215, y: 745 } },
            doors: [{ id: 'funhouse', kind: 'passage', x: 737, y: 470, r: 26, pad: 80, to: 'tunnel', entry: 'fromFairground' },
                { id: 'arcade', kind: 'passage', x: 1227, y: 682, r: 24, pad: 90, to: 'arcade', entry: 'fromFairground' }]
        },
        // THE ARCADE HALL. No games to play yet (Scarlett has not picked them), and the puppet show has no story yet.
        // To move the way through to the back room, change `x, y, rect` on the 'toGate' door.
        arcade: {
            name: 'The Arcade', img: IMG + 'arcade.webp?v=12170', walk: LEVEL6_WALK_ARCADE, zoom: .1, sizes: [[240, .92], [300, 1.12], [450, 1.42], [710, 1.8]],
            entries: { fromFairground: { x: 170, y: 335 }, fromGate: { x: 1333, y: 463 } },
            doors: [{ ...TO_PIER, id: 'pier', x: 135, y: 290, rect: [60, 270, 200, 306] }, TO_PIER,
                { id: 'toGate', kind: 'passage', x: 1392, y: 345, rect: [1350, 330, 1430, 358], to: 'gate', entry: 'fromArcade' }],   // the red curtains on the puppet stage
            covers: ARCADE_COVERS
        },
        // THE BACK ROOM = this level's GATE: the giant cabinet with no joystick.
        gate: {
            name: 'The Back Room', img: IMG + 'gate.webp?v=12170', walk: LEVEL6_WALK_GATE, zoom: .1, sizes: SIZES,
            entries: { fromArcade: { x: 768, y: 740 } },
            doors: [{ ...WAY_OUT, to: 'arcade', entry: 'fromGate' }, { id: 'cabinet', kind: 'gate', x: 768, y: 256, pad: 330 }],
            covers: [[612, 655, 612, 672, 470, 657, 440, 680, 380, 690, 205, 660, 182, 658, 108, 735, 58, 836, 40, 935, 58, 1014, 108, 1012, 182, 984, 205, 992, 380, 1015, 440, 1000, 470, 1010, 612]]
        },
        tunnel: {
            name: 'The Funhouse', img: IMG + 'tunnel.webp?v=12170', walk: LEVEL6_WALK_TUNNEL, zoom: .1, sizes: [[295, .98], [365, 1.05], [460, 1.5], [800, 1.95]],
            entries: { fromFairground: { x: 768, y: 760 }, fromClowns: { x: 1391, y: 480 } },
            doors: [WAY_OUT,
                { id: 'joke', kind: 'passage', x: 145, y: 300, rect: [90, 280, 200, 316] },
                { id: 'toClowns', kind: 'passage', x: 1391, y: 300, rect: [1336, 280, 1446, 316], to: 'clowns', entry: 'fromTunnel', needs: 0 }]
        },
        clowns: {
            name: 'The Funhouse', img: IMG + 'clowns.webp?v=12170', walk: LEVEL6_WALK_CLOWNS, zoom: .1, sizes: SIZES,
            entries: { fromTunnel: { x: 172, y: 470 }, fromMirrors: { x: 1345, y: 490 } },
            doors: [WAY_OUT,
                { id: 'toTunnel', kind: 'passage', x: 172, y: 385, rect: [110, 360, 235, 400], to: 'tunnel', entry: 'fromClowns' },
                { id: 'toMirrors', kind: 'passage', x: 1375, y: 375, rect: [1280, 330, 1480, 398], to: 'mirrors', entry: 'fromClowns', needs: 1 }]
        },
        mirrors: {
            name: 'The Funhouse', img: IMG + 'mirrors.webp?v=12170', walk: LEVEL6_WALK_MIRRORS, zoom: .1, sizes: SIZES,
            entries: { fromClowns: { x: 1375, y: 510 }, fromSeesaw: { x: 150, y: 480 } },
            doors: [WAY_OUT,
                { id: 'toClowns', kind: 'passage', x: 1470, y: 390, rect: [1430, 340, 1536, 410], to: 'clowns', entry: 'fromMirrors' },
                { id: 'toSeesaw', kind: 'passage', x: 150, y: 385, rect: [90, 360, 210, 400], to: 'seesaw', entry: 'fromMirrors', needs: 2 }]
        },
        seesaw: {
            name: 'The Funhouse', img: IMG + 'seesaw.webp?v=12170', walk: LEVEL6_WALK_SEESAW, zoom: .1, sizes: SIZES,
            entries: { fromMirrors: { x: 1394, y: 460 } },
            doors: [WAY_OUT,
                { id: 'toMirrors', kind: 'passage', x: 1394, y: 385, rect: [1335, 360, 1455, 396], to: 'mirrors', entry: 'fromSeesaw' },
                { id: 'slide', kind: 'passage', x: 180, y: 390, rect: [90, 330, 290, 405], to: 'fairground', entry: 'fromFunhouse', needs: 3 }]
        }
    },

    enemies: () => [],
    relationshipChallenge: NOWHERE,
    princessQuestion: { x: 612, y: 884, room: 'fairground' },   // on the path in front of the food stalls
    // What has to be done before the joystick drops. Only what exists so far: ADD 'relationship' AND 'fights' HERE WHEN THEY ARE BUILT (see objectivesComplete in level1.js).
    tasks: ['question'],
    key: { x: 462, y: 726, room: 'arcade' },   // the joystick: on the carpet beside the prize counter
    gate: NOWHERE,
    gateNear: { x: 768, y: 585, r: 215, room: 'gate' },   // in front of the giant cabinet
    socket: { x: 718, y: 370, width: 74 },   // the hole in its control panel
    screen: [[672, 187], [866, 187], [871, 256], [866, 325], [671, 325], [666, 256]],
    chainHard: null,
    combatBackground: null,
    keyItem: { id: 'key', name: 'The Joystick', label: 'JOYSTICK', img: IMG + 'pieces/joystick.webp', size: 58,   // STAND-IN picture and PLACEHOLDER wording
        tip: 'A joystick.',
        desc: 'A joystick, with no machine attached.' },
    encounters: {
        princessQuestion: {
            role: 'princessQuestion', name: 'PRINCESS QUESTION',
            image: 'assets/encounters/level1/princess-question-encounter.webp',
            text: 'Are you ready?'
        },
        lockedGate: { role: 'lockedGate', name: 'THE GATE', image: IMG + 'gate.webp?v=12170', text: 'A very large arcade machine. Part of it is missing.' }   // PLACEHOLDER wording
    },
    // Scarlett's question and answers (28 Dec). shuffle: the four answers change places each time it opens.
    princessQuestionData: {
        image: 'assets/encounters/level1/princess-question-art.webp?v=12170',
        shuffle: true,
        question: 'Which date would a goth girl actually enjoy?',
        answers: [
            { text: 'Mini golf', correct: false },
            { text: 'A pint at Spoons', correct: false },
            { text: 'Cheeky Nando\u2019s', correct: false },
            { text: 'Costa Coffee', correct: true }
        ],
        completedTitle: 'CONGRATULATIONS!',
        completedCopy: 'Correct.'   // PLACEHOLDER wording
    },
    defeat: {},
    journalPlaces: [],
    boss: null,

    // PLACEHOLDER wording, kept plain on purpose.
    dialogue: { walking: '', start: 'Level 6.', loaded: 'Game loaded.', retreat: '',
        keyAppears: 'Something clatters onto a carpet.', keyPickup: 'A joystick. You put it in your backpack ({inv}).',
        gateLocked: 'Open your backpack ({inv}), select the joystick and press USE.', gateOpened: 'The machine switches itself on.' },
    funhouseText: {
        trouble: 'You seem to be having a bit of trouble. Have an easier one.',
        rune: { kicker: 'SIDE QUEST COMPLETE \u00b7 LEVEL 6', name: 'THE CLOWN RUNE', line: 'One extra life.' }
    }
};
