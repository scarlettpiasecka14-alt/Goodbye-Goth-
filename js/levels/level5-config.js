/* Goodbye Goth - Level 5 settings: the content house. MAP ONLY so far.

   Five rooms on the SAME engine and the same room system as Level 3 (js/levels/level1.js, createLevel1(ui, { level: 5 }), block "ROOMS"):
   each room is one of Scarlett's pictures with its own walk grid, camera zoom and Olly size, and walking into a doorway fades to the next room.

        upstairs:       FILMING ROOM --- LIFT ROOM (the lift = this level's GATE to the boss)
                             |
                          (stairs)
                             |
        ground floor:   LIVING ROOM --- LIBRARY --- GARDEN

   All coordinates are world pixels on a 1536 x 864 room (the art is 1672 x 941, scaled by 0.9187).
   Walk grids come from tools/build_level5_walk.py (see them with ?level=5&walk=1).

   There are no fights, challenges, items or boss yet: those need Scarlett's decisions. Until then the things every level is expected to have
   sit in a room called NOWHERE, so they are never drawn and never clickable. To add one, give it real x, y and room (as in level3-config.js). */
import { LEVEL5_WALK_LIVING, LEVEL5_WALK_LIBRARY, LEVEL5_WALK_GARDEN, LEVEL5_WALK_FILMING, LEVEL5_WALK_LIFT } from './level5-walk.js?v=12010';

const IMG = 'assets/environment/level5/';
const NOWHERE = { x: -9999, y: -9999, room: 'nowhere' };

export const LEVEL5 = {
    number: 5,
    name: 'THE CONTENT HOUSE',   // PLACEHOLDER name
    loadingText: 'Loading...',
    worldH: 864,
    mapZoom: 1.4,
    startRoom: 'living',
    mapBg: IMG + 'living-room.webp?v=12010',   // only the first room loads with the level; the others load when Olly is next door to them
    walkRle: LEVEL5_WALK_LIVING,
    start: { x: 768, y: 700 },

    // ollyScale = Olly's size. With ollyScaleFront as well, he is ollyScale at the back wall (y 640) and grows to ollyScaleFront at the front edge (y 828),
    // so his head stays above the chairs wherever he stands and he still fits the doors.
    // entries = where Olly appears when he arrives. doors = where walking takes him through (r = how close he has to get, 70 if not given).
    rooms: {
        living: {
            name: 'The Living Room', img: IMG + 'living-room.webp?v=12010', walk: LEVEL5_WALK_LIVING, zoom: 1.05, ollyScale: 2.6, ollyScaleFront: 3.55,
            // fronts = furniture Olly can walk BEHIND: that piece of the room picture is drawn again on top of him while his feet are above `base` (world y).
            // The outlines are in the picture's own pixels (1672 x 941).
            fronts: [
                { base: 712, outline: [[1333,640],[1334,628],[1344,622],[1374,622],[1384,614],[1404,612],[1406,602],[1422,595],[1444,594],[1470,604],[1490,622],[1500,645],[1508,672],[1510,690],[1506,762],[1448,766],[1446,776],[1434,776],[1432,762],[1350,712],[1338,708]] },   // right sofa
                { base: 716, outline: [[1496,586],[1500,580],[1508,582],[1512,618],[1516,618],[1516,576],[1522,568],[1530,576],[1530,618],[1534,618],[1535,584],[1541,580],[1548,586],[1548,622],[1552,628],[1548,642],[1531,650],[1531,752],[1548,766],[1548,778],[1500,778],[1500,766],[1516,752],[1516,650],[1498,642],[1494,628]] }   // the candle stand
            ],
            entries: { start: { x: 768, y: 700 }, fromFilming: { x: 768, y: 590 }, fromLibrary: { x: 1335, y: 536 } },
            doors: [
                { id: 'toFilming', kind: 'passage', x: 768, y: 440, r: 60, to: 'filming', entry: 'fromLiving', hint: 'Up the stairs' },
                { id: 'toLibrary', kind: 'passage', x: 1478, y: 545, r: 50, to: 'library', entry: 'fromLiving', hint: 'To the Library' }
            ]
        },
        library: {
            name: 'The Library', img: IMG + 'library.webp?v=12010', walk: LEVEL5_WALK_LIBRARY, zoom: 1.05, ollyScale: 2.6, ollyScaleFront: 3.55,
            entries: { fromLiving: { x: 150, y: 672 }, fromGarden: { x: 1350, y: 660 } },
            doors: [
                { id: 'toLiving', kind: 'passage', x: 66, y: 608, to: 'living', entry: 'fromLibrary', hint: 'Back to the Living Room' },
                { id: 'toGarden', kind: 'passage', x: 1470, y: 608, to: 'garden', entry: 'fromLibrary', hint: 'To the Garden' }
            ]
        },
        garden: {
            name: 'The Garden', img: IMG + 'garden.webp?v=12010', walk: LEVEL5_WALK_GARDEN, zoom: 1.05, ollyScale: 2.6, ollyScaleFront: 3.55,
            entries: { fromLibrary: { x: 785, y: 735 } },
            doors: [
                { id: 'toLibrary', kind: 'passage', x: 785, y: 845, to: 'library', entry: 'fromGarden', hint: 'Back to the Library', down: true }
            ]
        },
        filming: {
            name: 'The Filming Room', img: IMG + 'filming-room.webp?v=12010', walk: LEVEL5_WALK_FILMING, zoom: 1.05, ollyScale: 2.6, ollyScaleFront: 3.55,
            entries: { fromLiving: { x: 768, y: 735 }, fromLift: { x: 1384, y: 664 } },
            doors: [
                { id: 'toLiving', kind: 'passage', x: 768, y: 845, to: 'living', entry: 'fromFilming', hint: 'Back down the stairs', down: true },   // the picture has no stairs, so the way down is the bottom edge (like Level 3's Corridor)
                { id: 'toLift', kind: 'passage', x: 1384, y: 572, r: 48, to: 'lift', entry: 'fromFilming', hint: 'To the Lift Room' }
            ]
        },
        lift: {
            name: 'The Lift Room', img: IMG + 'lift-room.webp?v=12010', walk: LEVEL5_WALK_LIFT, zoom: 1.05, ollyScale: 2.6, ollyScaleFront: 3.55,
            entries: { fromFilming: { x: 185, y: 710 } },
            doors: [
                { id: 'toFilming', kind: 'passage', x: 70, y: 655, to: 'filming', entry: 'fromLift', hint: 'Back to the Filming Room' },
                { id: 'gate', kind: 'gate', x: 768, y: 440, pad: 190, hint: 'The VIP lift' }   // THE GATE (Scarlett, 25 Dec: the VIP lift is this level's portal). Clicked, never walked through
            ]
        }
    },

    // Nothing to do here yet (see the note at the top).
    enemies: () => [],
    relationshipChallenge: NOWHERE,
    princessQuestion: NOWHERE,
    key: NOWHERE,
    gate: { x: 768, y: 440, room: 'lift' },
    gateNear: { ...NOWHERE, r: 0 },
    chainHard: null,
    combatBackground: null,
    keyItem: null,
    encounters: {
        // PLACEHOLDER picture (Scarlett's lift room) and wording. Shown until Olly has this level's item, which is not decided yet.
        lockedGate: { role: 'lockedGate', name: 'THE GATE', image: IMG + 'lift-room.webp?v=12010', text: 'A lift. The doors are shut.' }
    },
    defeat: {},
    journalPlaces: [],
    boss: null,

    // PLACEHOLDER wording, kept plain on purpose.
    dialogue: { walking: '', start: 'Level 5.', loaded: 'Game loaded.', retreat: '' }
};
