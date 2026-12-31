/* Goodbye Goth - Level 6 settings: the abandoned fairground. So far: the fairground map and the FUNHOUSE side quest.

   The same room system as Levels 3 and 5 (js/levels/level1.js, block "ROOMS"): each room is one of Scarlett's pictures with its own walk grid.

        FAIRGROUND --(the clown's mouth)--> [the dollhouse peek] --> TUNNEL --> CLOWNS --(up the stairs)--> MIRRORS --> SEE-SAW --(the slide)--> FAIRGROUND

   The gap in the front rail of every funhouse room is a quick way back out to the fairground.
   What happens INSIDE the funhouse rooms (the spinning barrel, the clowns' eyes, the mirrors, the see-saw) is js/levels/funhouse.js,
   and every difficulty number is in FUNHOUSE below.

   Coordinates are world pixels: the fairground is 1536 x 1024, the funhouse rooms 1536 x 864. Walk grids: tools/build_level6_walk.py (see them with ?level=6&walk=1).

   There are no fights, challenges, item, gate or boss yet, and the ARCADE has no picture yet, so its door does nothing. Those things sit in a room called NOWHERE. */
import { LEVEL6_WALK_FAIRGROUND, LEVEL6_WALK_TUNNEL, LEVEL6_WALK_CLOWNS, LEVEL6_WALK_MIRRORS, LEVEL6_WALK_SEESAW } from './level6-walk.js?v=12160';

const IMG = 'assets/environment/level6/';
const NOWHERE = { x: -9999, y: -9999, room: 'nowhere' };
const WAY_OUT = { id: 'out', kind: 'passage', x: 768, y: 850, rect: [600, 822, 936, 900], to: 'fairground', entry: 'fromFunhouse' };   // the gap in the front rail
// Olly's size in a funhouse room: [how far down the room, size]. He is most of a doorway's height at the back wall and grows towards the front, like the floor tiles do.
const SIZES = [[390, 1.5], [800, 1.95]];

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
    mapBg: IMG + 'fairground.webp?v=12160',
    walkRle: LEVEL6_WALK_FAIRGROUND,
    start: { x: 1290, y: 925 },

    // zoom .1 = the whole room always fits the screen. worldH = this room's picture height. walkSpeed = 1 is normal.
    rooms: {
        fairground: {
            name: 'The Fairground', img: IMG + 'fairground.webp?v=12160', walk: LEVEL6_WALK_FAIRGROUND, worldH: 1024, zoom: 2.2, sizes: [[150, .3], [480, .52], [925, .7]], walkSpeed: .8,   // sized against the clown's mouth, the arcade door and the benches
           
            entries: { start: { x: 1290, y: 925 }, fromFunhouse: { x: 742, y: 528 } },
            doors: [{ id: 'funhouse', kind: 'passage', x: 737, y: 470, r: 26, pad: 80, to: 'tunnel', entry: 'fromFairground' }]
        },
        tunnel: {
            name: 'The Funhouse', img: IMG + 'tunnel.webp?v=12160', walk: LEVEL6_WALK_TUNNEL, zoom: .1, sizes: [[295, .98], [365, 1.05], [460, 1.5], [800, 1.95]],
            entries: { fromFairground: { x: 768, y: 760 }, fromClowns: { x: 1391, y: 480 } },
            doors: [WAY_OUT,
                { id: 'joke', kind: 'passage', x: 145, y: 300, rect: [90, 280, 200, 316] },
                { id: 'toClowns', kind: 'passage', x: 1391, y: 300, rect: [1336, 280, 1446, 316], to: 'clowns', entry: 'fromTunnel', needs: 0 }]
        },
        clowns: {
            name: 'The Funhouse', img: IMG + 'clowns.webp?v=12160', walk: LEVEL6_WALK_CLOWNS, zoom: .1, sizes: SIZES,
            entries: { fromTunnel: { x: 172, y: 470 }, fromMirrors: { x: 1345, y: 490 } },
            doors: [WAY_OUT,
                { id: 'toTunnel', kind: 'passage', x: 172, y: 385, rect: [110, 360, 235, 400], to: 'tunnel', entry: 'fromClowns' },
                { id: 'toMirrors', kind: 'passage', x: 1375, y: 375, rect: [1280, 330, 1480, 398], to: 'mirrors', entry: 'fromClowns', needs: 1 }]
        },
        mirrors: {
            name: 'The Funhouse', img: IMG + 'mirrors.webp?v=12160', walk: LEVEL6_WALK_MIRRORS, zoom: .1, sizes: SIZES,
            entries: { fromClowns: { x: 1375, y: 510 }, fromSeesaw: { x: 150, y: 480 } },
            doors: [WAY_OUT,
                { id: 'toClowns', kind: 'passage', x: 1470, y: 390, rect: [1430, 340, 1536, 410], to: 'clowns', entry: 'fromMirrors' },
                { id: 'toSeesaw', kind: 'passage', x: 150, y: 385, rect: [90, 360, 210, 400], to: 'seesaw', entry: 'fromMirrors', needs: 2 }]
        },
        seesaw: {
            name: 'The Funhouse', img: IMG + 'seesaw.webp?v=12160', walk: LEVEL6_WALK_SEESAW, zoom: .1, sizes: SIZES,
            entries: { fromMirrors: { x: 1394, y: 460 } },
            doors: [WAY_OUT,
                { id: 'toMirrors', kind: 'passage', x: 1394, y: 385, rect: [1335, 360, 1455, 396], to: 'mirrors', entry: 'fromSeesaw' },
                { id: 'slide', kind: 'passage', x: 180, y: 390, rect: [90, 330, 290, 405], to: 'fairground', entry: 'fromFunhouse', needs: 3 }]
        }
    },

    // Nothing to do on the fairground itself yet (see the note at the top).
    enemies: () => [],
    relationshipChallenge: NOWHERE,
    princessQuestion: NOWHERE,
    key: NOWHERE,
    gate: NOWHERE,
    gateNear: { ...NOWHERE, r: 0 },
    chainHard: null,
    combatBackground: null,
    keyItem: null,
    encounters: {},
    defeat: {},
    journalPlaces: [],
    boss: null,

    // PLACEHOLDER wording, kept plain on purpose.
    dialogue: { walking: '', start: 'Level 6.', loaded: 'Game loaded.', retreat: '' },
    funhouseText: {
        trouble: 'You seem to be having a bit of trouble. Have an easier one.',
        rune: { kicker: 'SIDE QUEST COMPLETE \u00b7 LEVEL 6', name: 'THE CLOWN RUNE', line: 'One extra life.' }
    }
};
