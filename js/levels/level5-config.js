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

   There are two regular enemies (the Russian Bot Goth and the iPhone Zombie Goth) and no items or boss: those need Scarlett's decisions. Until then the things every level is expected to have
   sit in a room called NOWHERE, so they are never drawn and never clickable. To add one, give it real x, y and room (as in level3-config.js). */
import { LEVEL5_WALK_LIVING, LEVEL5_WALK_LIBRARY, LEVEL5_WALK_GARDEN, LEVEL5_WALK_FILMING, LEVEL5_WALK_LIFT, LEVEL5_PIECES_LIVING, LEVEL5_PIECES_GARDEN, LEVEL5_PIECES_LIBRARY, LEVEL5_PIECES_FILMING } from './level5-walk.js?v=12300';

const IMG = 'assets/environment/level5/';
const NOWHERE = { x: -9999, y: -9999, room: 'nowhere' };

export const LEVEL5 = {
    number: 5,
    name: 'THE CONTENT HOUSE',   // PLACEHOLDER name
    loadingText: 'Loading...',
    worldH: 864,
    mapZoom: 1.4,
    startRoom: 'living',
    vignette: .35,   // how dark the edges of the screen are on the map (1 = the same as the other levels)
    pieceDir: IMG + 'pieces/',
    mapBg: IMG + 'living-room.webp?v=12300',   // only the first room loads with the level; the others load when Olly is next door to them
    walkRle: LEVEL5_WALK_LIVING,
    start: { x: 768, y: 700 },

    // ollyScale = Olly's size. With ollyScaleFront as well, he is ollyScale at the back wall (y 640) and grows to ollyScaleFront at the front edge (y 828),
    // or he starts growing from ollyFar instead of 640 (the living room's floor goes back much further).
    // so his head stays above the chairs wherever he stands and he still fits the doors.
    // entries = where Olly appears when he arrives. doors = where walking takes him through (r = how close he has to get, 70 if not given).
    rooms: {
        living: {
            name: 'The Living Room', img: IMG + 'living-room.webp?v=12300', walk: LEVEL5_WALK_LIVING, zoom: 1.05, ollyFar: 440, ollyScale: 1.7, ollyScaleFront: 3.55,
            pieces: LEVEL5_PIECES_LIVING,   // separate furniture, so Olly can walk behind it. Sizes and places: PIECES in tools/build_level5_walk.py
            entries: { start: { x: 768, y: 700 }, fromFilming: { x: 768, y: 510 }, fromLibrary: { x: 1373, y: 570 } },
            doors: [
                { id: 'toFilming', kind: 'passage', x: 768, y: 330, r: 50, to: 'filming', entry: 'fromLiving', hint: 'Up the stairs' },
                { id: 'toLibrary', kind: 'passage', x: 1373, y: 455, r: 48, to: 'library', entry: 'fromLiving', hint: 'To the Library' }
            ]
        },
        library: {
            name: 'The Library', img: IMG + 'library.webp?v=12300', walk: LEVEL5_WALK_LIBRARY, zoom: 1.35, ollyFar: 440, ollyScale: 1.32, ollyScaleFront: 2.76,
            pieces: LEVEL5_PIECES_LIBRARY,   // the armchair, so he can walk behind it
            entries: { fromLiving: { x: 180, y: 645 }, fromGarden: { x: 1340, y: 645 } },
            doors: [
                { id: 'toLiving', kind: 'passage', x: 100, y: 545, r: 48, to: 'living', entry: 'fromLibrary', hint: 'Back to the Living Room' },
                { id: 'toGarden', kind: 'passage', x: 1428, y: 545, r: 48, to: 'garden', entry: 'fromLibrary', hint: 'To the Garden' }
            ]
        },
        garden: {
            name: 'The Garden', img: IMG + 'garden.webp?v=12300', walk: LEVEL5_WALK_GARDEN, zoom: 1.5, ollyFar: 349, ollyScale: 1.26, ollyScaleFront: 2.48,   // zoomed in more than the other rooms, so his numbers are smaller but he looks the same size on screen
            pieces: LEVEL5_PIECES_GARDEN,   // the fountain, so he can walk behind it
            entries: { fromLibrary: { x: 779, y: 700 } },
            doors: [
                { id: 'toLibrary', kind: 'passage', x: 779, y: 845, to: 'library', entry: 'fromGarden', hint: 'Back to the Library', down: true }
            ]
        },
        filming: {
            name: 'The Filming Room', img: IMG + 'filming-room.webp?v=12300', walk: LEVEL5_WALK_FILMING, zoom: 1.05, ollyScale: 2.6, ollyScaleFront: 3.55,
            pieces: LEVEL5_PIECES_FILMING,   // the flight case the Lens of Desire stands on
            entries: { fromLiving: { x: 768, y: 735 }, fromLift: { x: 1384, y: 664 } },
            doors: [
                { id: 'toLiving', kind: 'passage', x: 768, y: 845, to: 'living', entry: 'fromFilming', hint: 'Back down the stairs', down: true },   // the picture has no stairs, so the way down is the bottom edge (like Level 3's Corridor)
                { id: 'toLift', kind: 'passage', x: 1384, y: 572, r: 48, to: 'lift', entry: 'fromFilming', hint: 'To the Lift Room' }
            ]
        },
        lift: {
            name: 'The Lift Room', img: IMG + 'lift-room.webp?v=12300', walk: LEVEL5_WALK_LIFT, zoom: 1.35, ollyFar: 440, ollyScale: 1.32, ollyScaleFront: 2.76,
            entries: { fromFilming: { x: 215, y: 712 } },
            doors: [
                { id: 'toFilming', kind: 'passage', x: 100, y: 612, r: 50, to: 'filming', entry: 'fromLift', hint: 'Back to the Filming Room' },
                { id: 'gate', kind: 'gate', x: 772, y: 400, pad: 190, hint: 'The VIP lift' }   // THE GATE (Scarlett, 25 Dec: the VIP lift is this level's portal). Clicked, never walked through
            ]
        }
    },

    enemies: () => [
        // The Russian Bot Goth (Scarlett, 31 Dec): her fight is js/bosses/russian-bot.js.
        // 31 Dec: moved in front of the garden gate (Scarlett: too much going on by the glasshouse). The dark gate frames her, and the fountain is nearer than she is.
        // Her feet are at y + 27, like Olly's. She is drawn 150 px tall times Olly's size at that spot (`size`), so they match. hitUp / hitR = where clicking her works (her middle, and how wide).
        { x: 762, y: 317, type: 'russianbot', name: 'RUSSIAN BOT GOTH', hp: 120, maxHp: 120, dead: false, pattern: 'Arm Throw • Reply Guy • CAPTCHA • Fake Accounts', foe: 'russianbot', arena: 'assets/environment/level5/garden.webp?v=12300', room: 'garden', size: 1.26, hitUp: 70, hitR: 110 },
        // The iPhone Zombie Goth (Scarlett, 1 Jan): in the Filming Room, in front of the sofa she has just crawled off. Her fight is js/bosses/phone-zombie.js.
        // Clear of The Perfect Photo's icon (right) and the Lens of Desire's photos (left), and not on the spot where Olly comes up the stairs.
        { x: 608, y: 650, type: 'phonezombie', name: 'IPHONE ZOMBIE GOTH', hp: 130, maxHp: 130, dead: false, pattern: 'Doom Scroll • Bat Slipper • Duvet Burrito • Pop-up Ads', foe: 'phonezombie', arena: 'assets/arenas/haunted-studio.webp?v=12300', room: 'filming', size: 2.6, hitUp: 150, hitR: 130, reach: 190 }   // reach = how much further off than that Olly can stand and still click her (60 if not given): everyone is big in this room
    ],
    relationshipChallenge: { x: 1070, y: 735, room: 'filming' },   // The Perfect Photo (js/levels/perfect-photo.js), on the right of the rug
    princessQuestion: { x: 1050, y: 470, room: 'garden' },   // by the steps up to the candlelit table
    key: NOWHERE,
    gate: { x: 772, y: 400, room: 'lift' },
    gateNear: { ...NOWHERE, r: 0 },
    chainHard: null,
    combatBackground: null,
    keyItem: null,
    encounters: {
        russianBotGoth: {
            role: 'russianBotGoth', name: 'RUSSIAN BOT GOTH', species: 'Placeholder name',
            image: 'assets/characters/russianbot/russian-bot-encounter.webp?v=12300',   // PLACEHOLDER card: her own picture over the garden
            text: '(Placeholder wording for the Russian Bot Goth.) Are you ready?'
        },
        phoneZombieGoth: {
            role: 'phoneZombieGoth', name: 'IPHONE ZOMBIE GOTH', species: 'Placeholder name',
            image: 'assets/characters/phonezombie/encounter.webp?v=12300',   // PLACEHOLDER card: her own picture over her arena
            text: '(Placeholder wording for the iPhone Zombie Goth.) Are you ready?'
        },
        relationshipChallenge: {
            role: 'relationshipChallenge', name: 'RELATIONSHIP CHALLENGE',
            image: 'assets/encounters/level1/relationship-challenge-encounter.webp',   // PLACEHOLDER picture (the standard card) and wording
            text: 'The Perfect Photo: she poses, you take the picture. Fit her in the frame and snap before she moves. Every photo gets posted, so three bad ones and she takes her phone back. Are you ready?'
        },
        // PLACEHOLDER picture (Scarlett's lift room) and wording. Shown until Olly has this level's item, which is not decided yet.
        princessQuestion: {
            role: 'princessQuestion', name: 'PRINCESS QUESTION',
            image: 'assets/encounters/level1/princess-question-encounter.webp',
            text: 'Are you ready?'
        },
        lockedGate: { role: 'lockedGate', name: 'THE GATE', image: IMG + 'lift-room.webp?v=12300', text: 'A lift. The doors are shut.' }
    },
    // Scarlett's question and answers (28 Dec). shuffle: the four answers change places each time it opens.
    princessQuestionData: {
        image: 'assets/encounters/level1/princess-question-art.webp?v=12300',
        shuffle: true,
        question: 'What is the correct way to tell a princess you love her?',
        answers: [
            { text: 'I love you', correct: false },
            { text: 'Your butt is perfect', correct: false },
            { text: 'Alright mate', correct: false },
            { text: '*presents ring*', correct: true }
        ],
        completedTitle: 'CONGRATULATIONS!',
        completedCopy: 'Correct.'   // PLACEHOLDER wording
    },
    relationshipCompleted: {   // PLACEHOLDER picture and wording
        image: 'assets/encounters/level1/relationship-challenge-completed.webp', title: 'CHALLENGE COMPLETE!', copy: 'Six photos, all of them postable.'
    },
    relationshipFailed: {
        image: 'assets/encounters/level1/relationship-challenge-encounter.webp', title: 'NOT THIS TIME', copy: 'She has taken her phone back.'
    },
    defeat: {
        phonezombie: { image: 'assets/characters/phonezombie/defeated.webp?v=12300', title: 'IPHONE ZOMBIE GOTH DEFEATED!', copy: '(Placeholder wording.)' },   // PLACEHOLDER card: her picture, lying down in her arena
        russianbot: { image: 'assets/characters/russianbot/russian-bot-defeated.webp?v=12300', title: 'RUSSIAN BOT GOTH DEFEATED!', copy: '(Placeholder wording.)' }   // PLACEHOLDER card: the end of her death clip in the garden
    },
    // The Lens of Desire (curiosity): x, y = the floor in front of its flight case, shelf = the top of the case, rests = where the two photos land
    // (Olly's, then Tom's), noticeR = how near Olly comes before it wakes, reach = how near he must be to pick up a photo,
    // tomMinX = Tom never sits further left than this in here, so he is not on top of the photos.
    lensOfDesire: {
        room: 'filming', x: 312, y: 745, shelf: 604, width: 196, photo: 122, noticeR: 345, reach: 420, tomMinX: 530,
        rests: [{ x: 262, y: 796, rot: -.08 }, { x: 398, y: 790, rot: .13 }],
        lines: [   // Scarlett's words, 27 Dec: do not change
            { speaker: 'Olly', text: "Cheer up, mate. We\u2019ll get your family back." },
            { speaker: 'Tom', text: "Huh? \u2026 Oh, what, no! I know we\u2019ll get my family back. I was thinking about the fact that Tottenham is never going to win the league." },
            { speaker: 'Olly', text: 'Of course you were.' }
        ]
    },
    journalPlaces: [],
    boss: {   // Reached by the cheat 'tiktok' for now: the key and the gate (the lift) still need Scarlett's decisions
        name: 'The TikTok Goth', species: 'Gothica TikTokica',
        image: 'assets/encounters/level5/boss-card-placeholder.webp?v=12300',   // PLACEHOLDER: her picture over the Filming Room
        text: '(Placeholder: her encounter card is still to come.)',
        fight: 'tiktok', music: 'boss', deathCutscene: null, aftermath: null, combatName: 'THE TIKTOK GOTH', maxHp: 340
    },
    complete: {   // PLACEHOLDER until her defeat cutscene and the Level 5 Complete picture exist
        image: 'assets/encounters/level5/boss-card-placeholder.webp?v=12300', big: 'Congratulations', sub: '(Placeholder.)', ask: 'Ready for Level 6?'
    },

    // PLACEHOLDER wording, kept plain on purpose.
    dialogue: { walking: '', start: 'Level 5.', loaded: 'Game loaded.', retreat: '', photoLeft: 'You leave. For now.' }
};
