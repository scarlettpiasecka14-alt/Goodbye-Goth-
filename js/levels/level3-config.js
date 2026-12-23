/* Goodbye Goth V11.40 - Level 3 settings: "The Lost Souls Club".

   Level 3 runs on the SAME engine as Levels 1 and 2 (js/levels/level1.js, createLevel1(ui, { level: 3 })), so walking, the
   Princess Question, fights, the backpack, the journal, saving and the interaction icons all behave exactly as before.
   The one new idea is ROOMS: this level is four rooms that each have their own picture and walk grid, and Olly passes
   between them through doors with a short fade. The engine keeps one set of progress flags for the whole level, so nothing
   resets when he changes room (see "enterRoom" / "changeRoom" in level1.js).

   All coordinates are WORLD pixels on a 1536 x 864 room (the art is 1672 x 941, scaled by 0.9187).
   To see where Olly can walk, open the game with ?level=3&walk=1 (green = walkable).

   PLACEHOLDERS (marked "placeholder"): Fire Goth is Chain Goth's fight in disguise until Scarlett's Fire Goth art/animation exists,
   the Lost Souls Vault has no art yet, and the Satanist Goth fight is a stand-in screen. */
import { LEVEL3_WALK_CLUB, LEVEL3_WALK_CORRIDOR, LEVEL3_WALK_RITUAL, LEVEL3_WALK_VAULT, LEVEL3_WALK_PRISON } from './level3-walk.js?v=11810';

const IMG = 'assets/environment/level3/';
const ENC = 'assets/encounters/level1/';   // placeholder: Level 1's encounter screens until Level 3's own art exists

// The Fading Guest List curiosity: where it lies (world px). V11.85 (Scarlett, 22 Dec): moved from the Main Club to the Corridor, on the floor to the right of the rug. reach is set in js/engine/guest-list.js.
export const GUEST_LIST_SPOT = { x: 1075, y: 610, room: 'corridor', hint: 'A guest list' };

// V11.86: set dressing from Scarlett's pixel-art pack (assets/level3/props/*.png). x,y = bottom-centre of the piece in world px, h = how tall it is drawn.
// Only placed OUTSIDE the walkable floor (or at its far corners) so nothing blocks Olly, and away from every inspectable. Missing pictures are simply skipped.
const PROP = 'assets/level3/props/';
export const L3_PROPS = {
    club: [ { img: 'chest', x: 190, y: 835, h: 90 }, { img: 'cauldron', x: 1400, y: 830, h: 120 } ],
    corridor: [ { img: 'candles-a', x: 62, y: 850, h: 70 }, { img: 'brazier', x: 1480, y: 850, h: 80 } ],
    ritual: [ { img: 'altar', x: 770, y: 452, h: 190 }, { img: 'candles-b', x: 92, y: 800, h: 90 }, { img: 'candles-a', x: 1448, y: 800, h: 90 } ]
};
export const L3_PROP_DIR = PROP;

export const LEVEL3 = {
    number: 3,
    name: 'THE LOST SOULS CLUB',
    rooms3: true,            // tells the engine this level is made of rooms
    noFog: true,             // an indoor level: no cemetery mist
    mapZoom: 1.5,   // V11.85: the default framing = Level 1's (1.5). It was 1.05, which made Olly look 30% smaller on screen than in Level 1 (Level 2 uses 2.05). Each room can set its own `zoom` below.
    ollyMapScale: 1.0,   // (not used any more: V11.78 gave Olly one map size on every level, see OLLY_MAP_DRAW_SCALE in level1.js)
    startRoom: 'club',
    mapBg: IMG + 'club.webp?v=11420',   // the first room (the engine's "mapBg" slot); later rooms are loaded when Olly goes there
    walkRle: LEVEL3_WALK_CLUB,
    start: { x: 700, y: 575 },           // middle of the Main Club, just below the pentagram (Scarlett, 20 Dec)
    combatBackground: IMG + 'fire-goth-arena.webp?v=11401',   // Scarlett's Fire Goth arena (16:9, same shape as the fight screen)
    worldH: 864,

    // ---- the rooms ----------------------------------------------------------------------------
    // entries = where Olly appears when he arrives from somewhere. doors = clickable things on the room's map
    // (same bobbing icon + "walk up and click" rule as every other icon in the game).
    rooms: {
        club: {
            name: 'The Main Club', img: IMG + 'club.webp?v=11420', walk: LEVEL3_WALK_CLUB, zoom: 1.5,
            entries: { start: { x: 700, y: 575 }, fromCorridor: { x: 1452, y: 392 } },
            doors: [
                { id: 'toCorridor', kind: 'passage', x: 1452, y: 365, to: 'corridor', entry: 'fromClub', hint: 'To the Corridor' }
            ]
        },
        corridor: {
            name: 'The Corridor', img: IMG + 'corridor.webp?v=11790', walk: LEVEL3_WALK_CORRIDOR, zoom: 1.45,
            entries: { fromClub: { x: 770, y: 735 }, fromRitual: { x: 810, y: 520 }, fromVault: { x: 1370, y: 745 } },
            doors: [
                { id: 'toClub', kind: 'passage', x: 770, y: 806, to: 'club', entry: 'fromCorridor', hint: 'Back to the Main Club', down: true },
                { id: 'toRitual', kind: 'passage', x: 810, y: 468, to: 'ritual', entry: 'fromCorridor', hint: 'To the Ritual Chamber' },
                { id: 'whipping', kind: 'whipping', x: 222, y: 648, hint: 'The Whipping Room',
                  keySprite: { img: 'assets/level3/corridor-key-whip.webp?v=11794', x: 271, y: 362, w: 93, h: 92, cx: 317, cy: 408 } },   // V11.79: the whip-handle key sits in the lock (x,y = top-left of the picture, cx,cy = where you click),
                { id: 'toVault', kind: 'vaultDoor', x: 1392, y: 690, to: 'vault', entry: 'fromCorridor', hint: 'The Lost Souls Vault',
                  keySprite: { img: 'assets/level3/corridor-key-vault.webp?v=11794', x: 1360, y: 391, w: 83, h: 54, cx: 1401, cy: 418 } }   // the birdcage key in the vault lock
            ]
        },
        ritual: {
            name: 'The Ritual Chamber', img: IMG + 'ritual.webp?v=11420', walk: LEVEL3_WALK_RITUAL, zoom: 1.4,
            entries: { fromCorridor: { x: 770, y: 790 } },
            doors: [
                { id: 'toCorridor', kind: 'passage', x: 770, y: 812, to: 'corridor', entry: 'fromRitual', hint: 'Back to the Corridor', down: true }
            ]
        },
        vault: {   // the vault ANTECHAMBER (Scarlett's round-door picture): the Zombie Goth guards it; the round door leads on to the prison of souls (an overlay, see js/engine/vault.js)
            name: 'The Vault Door', img: 'assets/level3/vault-antechamber.webp?v=11750', walk: LEVEL3_WALK_VAULT, zoom: 1.45,
            entries: { fromCorridor: { x: 770, y: 780 }, fromPrison: { x: 770, y: 640 } },
            doors: [
                { id: 'toCorridor', kind: 'passage', x: 770, y: 812, to: 'corridor', entry: 'fromVault', hint: 'Back to the Corridor', down: true }
            ]
        },
        // V11.85 (Scarlett, 22 Dec): the Soul Room (prison of souls) is a real walkable room, not a full-screen picture. The four cage padlocks and the look-at objects are added by code
        // (see js/engine/vault.js cageDoors and `looks` below); the souls' picture is drawn over the empty-cage room until they are freed.
        prison: {
            name: 'The Soul Room', img: 'assets/level3/vault-prison-empty.webp?v=11850', walk: LEVEL3_WALK_PRISON, zoom: 1.3,
            entries: { fromVault: { x: 770, y: 790 } },
            doors: [
                { id: 'toVault', kind: 'passage', x: 770, y: 840, to: 'vault', entry: 'fromPrison', hint: 'Back to the Vault Door', down: true }
            ],
            // things to look at on the floor (Tom comments; nothing is collected). PLACEHOLDER wording: tone thread to review.
            looks: [
                { id: 'books', x: 262, y: 800, name: 'The books',
                  tom: [{ speaker: 'Tom', text: 'Books on running a cult, every one of them dog-eared at the dull parts. Somebody has been writing in the margins. None of it is kind.' }] },
                { id: 'compass', x: 770, y: 770, name: 'The compass rose',
                  tom: [{ speaker: 'Tom', text: 'A compass rose set into the floor, pointing at nothing in particular. All the decoration in the world and not one useful direction.' }] }
            ]
        }
    },

    // The things Olly interacts with, and the room each lives in (the engine only draws / clicks the ones in the current room).
    enemies: () => [

        // Fire Goth: her own foe (js/bosses/fire-goth.js). Stands guard at the right-hand entrance to the Corridor (Scarlett, 20 Dec)
        { x: 1370, y: 395, type: 'firegoth', name: 'FIRE GOTH', hp: 100, maxHp: 100, dead: false, pattern: 'Flame Claw • Ring of Fire', foe: 'firegoth', room: 'club' },
        // V11.69: the Soul Vault Zombie Goth (side quest finale): a harder Zombie Goth (js/bosses/soul-zombie.js). `optional` = does not count towards the club's goth counter.
        // PLACEHOLDER spot in the vault room: when the Soul Vault quest is built, this fight starts at its end.
        { x: 770, y: 700, type: 'soulzombie', name: 'ZOMBIE GOTH • SOUL VAULT', hp: 160, maxHp: 160, dead: false, optional: true, pattern: 'Claw Combo • Ankle Bite • Lava Scratch', foe: 'soulzombie', room: 'vault' }
    ],
    relationshipChallenge: { x: 770, y: 740, room: 'club' },   // Princess Burrito: now in the main club hall (Scarlett, 21 Dec; was the corridor)
    princessQuestion: { x: 560, y: 700, room: 'corridor' },         // now in the corridor (Scarlett, 21 Dec; was the club floor)
    key: { x: 900, y: 545, room: 'corridor' },                     // V11.78 (Scarlett, 21 Dec): the crimson pin drops in the corridor beside the door to the Ritual Chamber (the end away from the vault door) once the Princess Question, the Fire Goth fight and the Princess Burrito are all done (the DJ and the Vault are optional)
    gate: { x: 770, y: 610, room: 'ritual' },                       // THE GATE: the occult star in the Ritual Chamber (the "boss" mechanism in the engine's words). Scarlett: "gate" = whatever takes Olly to the boss fight - L1 gate, L2 portal, L3 the star he pricks his finger on
    gateNear: { x: 770, y: 650, r: 230 },
    gateCutsceneBeats: [   // PLACEHOLDER words for the gate cutscene (Olly pricks his finger, the floor opens, he falls into the dungeon, Arabella's intro)
        'Olly pricks his finger on the pin.',
        'The star drinks one small drop and blazes red.',
        'The floor opens.',
        'He falls.',
        '(Placeholder cutscene. Arabella\'s intro goes here.)'
    ],
    vault: { x: 768, y: 551, room: 'vault' },                       // the round vault door (click it from the floor in front)
    // V11.75: the three vault clues (Scarlett, 21 Dec). Each is a small picture lying on the map, in its own room. Inspect it: it is collected, vanishes, Tom comments and
    // it goes in his Journal (never the backpack). Together they spell the vault code 752AD. x, y = world pixels on the 1536 x 864 room.
    vaultClues: [
        { id: 'watch', room: 'club', x: 520, y: 420, h: 56, img: 'assets/level3/clues/clue-watch-seven.webp', journalKey: 'curio:vaultWatch', name: 'A WATCH STOPPED AT SEVEN',
          tom: [{ speaker: 'Tom', text: 'A watch that doesn\'t work. How useful. Still, seven seems rather prominent. I\'ll make a note.' }] },
        { id: 'key', room: 'corridor', x: 588, y: 570, h: 56, img: 'assets/level3/clues/clue-room-key-52a.webp', journalKey: 'curio:vaultKey', name: 'A ROOM KEY MARKED 52A',
          tom: [{ speaker: 'Tom', text: 'Hmm. A rather peculiar room key. I wonder what 52A refers to. Best hold onto this.' }] },
        { id: 'keychain', room: 'ritual', x: 1400, y: 560, h: 56, img: 'assets/level3/clues/clue-keychain-d.webp', journalKey: 'curio:vaultKeychain', name: 'A KEYCHAIN WITH A LETTER D',
          tom: [{ speaker: 'Tom', text: 'A single letter? How mysterious. Perhaps somebody\'s rather unimaginative initials. Let\'s keep it anyway.' }] }
    ],
    // The star's glow is drawn by code over the picture: five points of the pentagram (world px) and its circle.
    star: { cx: 770, cy: 608, circle: { rx: 455, ry: 160 },
        pts: [[770, 482], [1042, 524], [1034, 690], [502, 688], [503, 524]] },   // top, upper-right, lower-right, lower-left, upper-left

    chainHard: { speed: 1.15, damage: 1.15, recover: .8, windup: .95, followUp: .3, pattern: ['swipe', 'slam', 'swipe', 'swipe', 'slam'] },

    dialogue: {
        walking: 'The bass is doing something unpleasant to your ribcage. Nobody here seems to mind.',
        start: 'You come to in the middle of a goth club, standing on a pentagram, which feels like a bad sign. The DJ has not acknowledged you. The souls in the cages have, but only to sigh.',
        keyAppears: '📍 Something crimson has clattered onto the pentagram in the middle of the club. The club, it seems, considers your chores done. Go and have a look.',
        keyPickup: '📍 A crimson pin, ribbon and all, with a ruby on the end and a point that is very much a point. This is exactly what a ritual would be missing. Keep it in your backpack ({inv}).',
        gateLocked: 'The star waits, and the pin is in your bag. Open your backpack ({inv}), select the pin and press USE while standing beside the star.',
        gateOpened: 'The floor has opened and swallowed Olly. Something down here has been expecting him.',
        loaded: '📂 Game loaded. The club is exactly as loud as you left it.',
        retreat: 'You retreat to the dance floor. The Goths are still waiting.'
    },

    keyItem: { id: 'key', name: 'The Crimson Pin', label: 'PIN', img: 'assets/items/crimson-pin-icon.webp', mapImg: 'assets/items/crimson-pin.webp',   // Scarlett's art: backpack icon (square) + map sprite (wide)
        tip: 'A crimson pin with a pentagram, a red ribbon and a ruby orb. It looks hungry.',
        desc: 'A crimson pin with a pentagram, a ribbon and a ruby orb. Olly has to prick his finger on it. Stand by the star in the Ritual Chamber and USE it.' },

    encounters: {
        fireGoth: {
            role: 'fireGoth', name: 'FIRE GOTH', species: 'Gothica Incendia (placeholder name)',
            image: 'assets/characters/firegoth/fire-goth-members-only.webp',   // Scarlett's encounter card ("MEMBERS ONLY.")
            fallbackImage: 'assets/characters/firegoth/fire-goth-encounter.webp?v=11420',   // stand-in if the card above is missing (her pose over the arena)
            text: "Something is on fire, and it is wearing eyeliner. She has a ring of flame and a very short temper. Stay out of the yellow ring. Are you ready?"
        },
        soulZombie: {
            role: 'soulZombie', name: 'ZOMBIE GOTH • SOUL VAULT', species: 'Gothica Putrefacta, the vengeful kind',
            image: 'assets/characters/soulzombie/soul-zombie-encounter.webp?v=11780',   // V11.78: Scarlett's "NO HUMAN ALLOWED" card in the vault antechamber
            fallbackImage: 'assets/characters/soulzombie/soul-zombie-pose.webp?v=11690',   // stand-in if the card is missing (her still from the scratch clip)
            text: "She has been down here with the souls for a very long time, and it has not improved her mood. She scratches, she bites, and the floor does not stay a floor. Break free of the lava with a dodge-roll or a jump. Are you ready?"
        },
        relationshipChallenge: {
            role: 'relationshipChallenge', name: 'RELATIONSHIP CHALLENGE',
            image: ENC + 'relationship-challenge-encounter.webp',   // PLACEHOLDER art
            text: "Princess Burrito: orders come in, then the order is hidden. Build each burrito from memory before the timer runs out, then press Serve. It's a test of love, listening, and how much sour cream the Princess can legally have. Are you ready?"
        },
        princessQuestion: {
            role: 'princessQuestion', name: 'PRINCESS QUESTION',
            image: ENC + 'princess-question-encounter.webp',
            text: 'Answer it correctly or the pin stays wherever pins go to be mysterious. Are you ready?'
        },
        vaultQuest: {   // V11.78: shown when Olly clicks the vault door in the corridor (Scarlett's card; wording is MINE, awaiting approval)
            role: 'vaultQuest', name: "YOU'VE ENCOUNTERED THE LOST SOULS SIDE QUEST",
            image: 'assets/level3/vault-quest-card.webp',
            fallbackImage: 'assets/level3/vault-antechamber.webp',   // stand-in if the card is missing, never a blank screen
            text: "A very large, very round door, and faint sighing from behind it. Side quests are optional: skip it and the story carries on without you. Begin?"
        },
        // V11.79: Scarlett's picture (Olly stepping into the occult star). Shown for BOTH "tasks not done" and "tasks done but no pin yet"; only KEEP EXPLORING.
        // If the picture is missing, the old ritual-room still stands in, so it is never a blank screen.
        lockedGate: { role: 'lockedGate', name: 'THE GATE', image: 'assets/environment/level3/star-step-in.webp',
            fallbackImage: 'assets/environment/level3/ritual.webp',
            text: 'You step into the occult star, hold your breath and wait for the inevitable, only... nothing happens. All there is, is a simple spellbook. Wait... is that Latin for \'requires blood\'? Strange, you must be missing something.' }
    },

    // V11.61: the final Princess Question (Scarlett's wording and answers; reactions are in the Goth Girl Guide voice).
    // 'reaction' is the cheeky line shown under the question when that wrong answer is clicked.
    princessQuestionData: {
        image: ENC + 'princess-question-art.webp?v=501',
        question: 'Select the best chocolate, and remember: princesses are never wrong.',
        answers: [
            { text: 'Galaxy Ripple', correct: false,
              reaction: "Galaxy Ripple. A bold choice, in the sense that it has already been eaten by someone else on the way here. The Princess is unmoved." },
            { text: 'Bounty', correct: false,
              reaction: "Bounty. Coconut. The Goth Girl Guide lists this under 'things that should have stayed in the Christmas tin'. Incorrect." },
            { text: 'Dairy Milk', correct: false,
              reaction: "Dairy Milk. Perfectly respectable, which is exactly the problem. The Princess did not ask for respectable." },
            { text: 'Milk Chocolate Lindor', correct: true }
        ],
        completedTitle: 'CONGRATULATIONS!',
        completedCopy: "Milk Chocolate Lindor. Correct, obviously. The Princess is never wrong, and today she was merely early. Meanwhile, something has hit the corridor floor with a small, significant clink."
    },
    relationshipCompleted: {
        image: ENC + 'relationship-challenge-completed.webp',
        title: 'CHALLENGE COMPLETE!',
        copy: "Every burrito served, every order remembered. The Princess would be proud, and slightly full."
    },
    relationshipFailed: {
        image: ENC + 'relationship-challenge-encounter.webp',
        title: 'NOT THIS TIME',
        copy: "You served {score} of {total} orders correctly. The queue is restless and one customer is crying quietly into a tortilla. You need {need} to pass."
    },
    burritoPass: 6,

    starMissingTalk: [
        { speaker: 'Olly', text: 'Right. A big glowing star on the floor. That cannot be good.' },
        { speaker: 'Tom', text: 'It is not glowing. It is waiting. Look: there is a small hollow right in the middle. Something sharp is meant to go there.' },
        { speaker: 'Olly', text: 'Something sharp. Brilliant. That narrows it down to every object in the building.' },
        { speaker: 'Tom', text: 'Then I suggest we finish the club\'s chores. I suspect it hands things over once you have.' }
    ],
    // The cages in the Vault (placeholder until the Vault's puzzles, challenges and Zombie Goth are built).
    // V11.75: the vault door and the prison behind it (wording marked MINE is my draft; the clue lines are Scarlett's).
    vaultDoorTalk: {
        zombie: [   // MINE: the Zombie Goth is still standing in front of it
            { speaker: 'Olly', text: 'Big round door. Very vault. I would like a look at the lock.' },
            { speaker: 'Tom', text: 'The lady standing in front of it has views on that. Possibly several, and all of them scratchy.' }
        ],
        clues: n => [   // 0/3, 1/3, 2/3 (the wording follows Scarlett's brief; the lines are MINE)
            { speaker: 'Tom', text: n === 0 ? 'Clues found: 0/3. The vault is locked, and it will not open for politeness. Explore the club and look for anything that does not belong.'
                : n === 1 ? 'Clues found: 1/3. The vault is still locked. More clues are needed, so keep exploring the club.'
                : 'Clues found: 2/3. The vault is still locked, but only one clue remains. It is in here somewhere.' }
        ],
        code: [{ speaker: 'Tom', text: 'Clues found: 3/3. The door wants a code. Whatever year the club was founded, that is a good place to start.' }],
        open: [{ speaker: 'Olly', text: 'Seven hundred and fifty-two A.D. That is a very old club.' }, { speaker: 'Tom', text: 'And a very old door. In we go.' }]
    },
    vaultCodeQuestion: 'What year was the Lost Souls Club founded?',
    vaultCodeHints: [   // optional, Tom says them when the hint icon is clicked (never a pop-up)
        'Three trinkets were left lying about. If I were forgetful, I would hide the code in a place I could not forget to look. I have been writing them down.',
        'A watch stopped at seven, a key marked 52A, a single letter D. Put them side by side, the way one writes a date, and see what the club thinks it is celebrating.'
    ],
    vaultSoulTalk: [   // the first soul, cage 1 (moon): MINE
        { speaker: 'Soul', text: 'Oh. Oh, thank goodness. Somebody with a pulse. Or the general look of one.' },
        { speaker: 'Olly', text: 'I am Olly. Are you all right?' },
        { speaker: 'Soul', text: 'Define all right. We are in cages, we are slightly see-through, and the club is eating us.' },
        { speaker: 'Tom', text: 'Eating them? In the literal sense?' },
        { speaker: 'Soul', text: 'Slowly, a little every night. The club is alive, you see. It collects men who fell for a goth, keeps them down here, and drains them. The chaps further along are nearly gone.' },
        { speaker: 'Olly', text: 'That is horrible.' },
        { speaker: 'Soul', text: 'Rather. The locks answer to puzzles, one for each cage. Solve them and we are free. Please. It has been a very long few centuries.' },
        { speaker: 'Tom', text: 'I shall take notes. Nobody tell the club.' }
    ],
    vaultReleaseTalk: [   // after the release scene: MINE
        { speaker: 'Tom', text: 'They are gone. Every one of them. I would like it noted that I was not crying, merely allergic to something old and purple.' },
        { speaker: 'Olly', text: 'You did that on purpose.' },
        { speaker: 'Tom', text: 'No, I did not. Hush. Something is glinting.' }
    ],
    soulTurner: { name: 'THE SOUL TURNER', img: 'assets/level3/hourglass-reward.webp',
        text: 'Gold, ornate and faintly warm. It turns souls over, and time seems to follow. USE it from the backpack to go back to a place you have been.' },

    // Whipping Room: not a room, just a conversation (placeholder wording - Scarlett's real script goes here).
    whippingTalk: [
        { speaker: 'Olly', text: 'Right. "Whipping Room." Well, that\'s clear enough.' },
        { speaker: 'Tom', text: 'Absolutely not. We are not going in there.' },
        { speaker: 'Olly', text: 'I was only going to look.' },
        { speaker: 'Tom', text: 'That is what everyone says, and then there is a very long silence, and the book gets a new chapter.' },
        { speaker: 'Olly', text: '...Fair. Moving on.' }
    ],

    defeat: {
        firegoth: { image: 'assets/characters/firegoth/fire-goth-defeated.webp?v=11780', fallbackImage: 'assets/characters/firegoth/fire-goth-encounter.webp?v=11420', title: 'FIRE GOTH DEFEATED!',
            copy: "The Fire Goth goes out with a sulky little hiss. The DJ, to his credit, does not miss a beat." },
        soulzombie: { image: 'assets/encounters/level1/zombie-goth-defeated.webp?v=2', fallbackImage: 'assets/characters/soulzombie/soul-zombie-pose.webp?v=11690', title: 'SOUL VAULT ZOMBIE GOTH DEFEATED!',
            copy: "She finally lies still. The souls in the vault applaud politely, in the way of the dead. Somewhere, something old and sandy stirs, but not yet." }
    },

    fogPatches: [],
    journalPlaces: [],

    boss: {
        name: 'Arabella, The Satanist Goth', species: 'Gothicus Infernum666',
        image: 'assets/level3/arabella-encounter.webp',   // Scarlett's encounter card
        fallbackImage: ENC + 'gate-interaction.webp',       // stand-in if the card above is missing
        text: "The floor has dropped you into a dungeon, and she has clearly been expecting company. She is in no hurry, and she finds your little flinch adorable. (Placeholder wording: Arabella's real intro text goes here. Her fight is built in its own thread.)",
        fight: 'satanist', music: 'map', deathCutscene: null, aftermath: null,
        combatName: 'THE SATANIST GOTH', maxHp: 360
    },
    complete: {
        image: 'assets/story/level2-complete.webp',
        big: 'Congratulations',
        sub: 'The ritual is done and the gate is open. The Satanist Goth fight arrives in the next build.',
        ask: 'Level 3.5 is still being built.'
    }
};
