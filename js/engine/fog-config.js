/* Goodbye Goth - FOG SETTINGS, ONE BLOCK PER LEVEL (V11.67).
   This is the only file you need to open to change how fog looks and feels.
   To give a future level its own fog, copy one block, change the number (4, 5, ...) and tweak the values.
   Colours are "red,green,blue" (0-255). Everything else is a plain number.

   THE BIG KNOBS (try these first):
     density  - how thick the fog is.            1 = normal, 1.4 = thick, 0.6 = thin
     motion   - how much the fog moves.          0 = frozen like before V11.67, 1 = normal, 2 = very lively
     pulse    - how much the fog "breathes".     0 = none, 0.1 = gentle, 0.25 = strong
     parting  - how far fog wisps shy away from Olly (map pixels). 0 = they ignore him, 90 = they clearly part
   COVER vs HAZE:
     cover: true  = proper fog of war (hides the map until Olly walks through it, like Levels 1 and 2)
     cover: false = no hiding, just drifting haze for atmosphere (Level 3, the club, is indoors)
   HAZE (any level): set hazePatches above 0 to add drifting mist clouds that never hide anything.
     veil / mistAlpha / wispAlpha make the mist more or less visible. */

export const FOG = {
    // ---- LEVEL 1: the haunted cemetery (cold, pale lilac-grey fog; thick; slow to clear) ----
    1: {
        cover: true,
        density: 1.4,           // V11.61 value (Scarlett wanted things properly hidden)
        revealRadius: 100,      // how big a hole Olly wipes as he walks
        startRadius: 120,       // the hole around him at the very start
        pathWidth: 84,          // width of the trail he wipes behind him
        clearSeconds: 4.2,      // how long a fog bank takes to melt once he touches it
        motion: 1,
        pulse: 0.07,
        pulseSeconds: 7,        // one slow breath every 7 seconds
        parting: 70,
        colour:  '186,160,188', // main fog
        colour2: '166,142,172', // fog, middle ring
        colour3: '140,116,150', // fog, soft edge
        mist1: '236,214,234',   // the pale veil that drifts over the fog
        mist2: '214,190,214',
        wisp: '240,218,238',    // the long curly wisps
        wispAlpha: 1,           // 1 = as before, 1.5 = wispier, 0.5 = fewer visible wisps
        ground: {               // GROUND FOG: thick banks rolling along the floor from Olly's feet outward
            count: 30,          // how many clouds (more = thicker fog)
            alpha: .75,         // how solid each cloud looks (0.3 = wispy, 1 = solid)
            size: 1.1,          // how big the clouds are
            drift: 1,           // how fast they roll sideways
            push: 90,           // how far they slide away from Olly (0 = they ignore him)
            reachX: 560, reachDown: 300,   // how far sideways / downward the fog extends from Olly
        },
        ghost: 0.30,            // a second, slower copy of the fog drifting through the first (makes it billow). 0 = off
    },
    // ---- LEVEL 2: the enchanted forest (blue-green, glowy, light and airy) ----
    2: {
        cover: true,
        density: 0.84,          // same thickness as before, only the colour changes
        revealRadius: 128,
        startRadius: 225,
        pathWidth: 104,
        clearSeconds: 1.5,
        motion: 1.3,            // forest fog is livelier
        pulse: 0.10,
        pulseSeconds: 5,
        parting: 85,
        colour:  '150,214,196',
        colour2: '122,190,176',
        colour3: '92,162,160',
        mist1: '206,255,232',
        mist2: '168,236,212',
        wisp: '222,255,240',
        wispAlpha: 1.8,
        smallWisps: true,       // V11.85: small drifting wisps instead of the long S-shaped lines (Level 1 keeps its long ones)
        ground: {
            count: 34, alpha: .8, size: 1.15, drift: 1.3, push: 100, reachX: 560, reachDown: 300,
        },
        ghost: 0.35,
        veil: 2.5,              // the soft pale glow of the mist (1 = as before). Higher = more visible
        mistAlpha: .75,         // overall strength of the drifting mist layer (was .55)
        hazePatches: 9,         // extra drifting mist clouds that fill the forest floor (they never hide anything)
        hazeFrom: 0.2,
        hazeStrength: 1.5,
    },
    // ---- LEVEL 3: the Lost Souls Club (no hiding: a low purple-pink club haze that clears where Olly walks and stays gone) ----
    3: {
        cover: false,
        roomClearRadius: 150,   // how far around Olly the haze melts (a bit further in the rooms where he is drawn bigger)
        roomClearAt: 0.6,       // once he has been near this share of a room's floor, the rest of that room's haze fades away too (1 = he must visit every corner)
        density: 1,
        motion: 1.1,
        pulse: 0.15,
        pulseSeconds: 4,        // quick, like a bass beat
        parting: 110,
        colour:  '176,80,190',
        colour2: '150,66,176',
        colour3: '120,50,150',
        mist1: '255,150,236',
        mist2: '214,106,230',
        wisp: '255,176,244',
        wispAlpha: 0.9,
        ground: {               // CLUB SMOKE: pours from the stage, drifts over the floor, flickers pink and purple
            count: 40, alpha: .7, size: 1.3, drift: 1.2, push: 110, reachX: 620, reachDown: 280,
            colours: ['236,90,200', '150,80,230'],   // two stage-light colours (pink, purple); clouds swap between them
            stage: { x: 420, y: 235, room: 'club' }, // where the smoke machines are
            stageShare: .35,    // share of the clouds that pour from the stage (the rest drift near Olly)
            stageBoost: 1.3,    // stage smoke is thicker
            // V11.72: spots the smoke must not bury: the jukebox and the DJ stage. Inside r px of a spot the cloud fades down to `min` of its normal strength.
            keepClear: [ { x: 426, y: 300, r: 190, min: .12 }, { x: 420, y: 235, r: 200, min: .3 } ],
        },
        ghost: 0,
        veil: 3,
        mistAlpha: .8,
        hazePatches: 10,         // (haze) how many drifting clouds fill each room
        hazeFrom: 0.45,         // (haze) clouds sit in the lower part of the room: 0 = from the top, 0.45 = from just below the middle
        hazeStrength: 2,        // (haze) 0.5 = faint, 1.5 = heavy
    },
    // ---- LEVEL 4: Candyland (hides the map like Levels 1 and 2; same feel as Level 2, in candyfloss pink) ----
    4: {
        cover: true, density: 0.9, revealRadius: 128, startRadius: 225, pathWidth: 104, clearSeconds: 1.5,
        motion: 1.2, pulse: 0.10, pulseSeconds: 5, parting: 85,
        colour: '244,190,222', colour2: '222,160,206', colour3: '190,130,190',
        mist1: '255,224,242', mist2: '240,190,226', wisp: '255,232,246', wispAlpha: 1.4, smallWisps: true,
        ground: { count: 30, alpha: .6, size: 1.1, drift: 1.1, push: 100, reachX: 560, reachDown: 300 },
        ghost: 0.35, veil: 1.6, mistAlpha: .6,
    },
    // ---- LEVEL 5: the content house (no fog at all; delete `off: true` and copy Level 3's numbers to give it some) ----
    5: { off: true, cover: false, density: 1, colour: '176,80,190', colour2: '150,66,176', colour3: '120,50,150', mist1: '255,150,236', mist2: '214,106,230', wisp: '255,176,244' },

    // ---- LEVEL 6: the abandoned fairground (off, like Level 5) ----
    6: { off: true, cover: false, density: 1, colour: '110,70,170', colour2: '90,60,160', colour3: '70,45,130', mist1: '190,160,255', mist2: '150,110,230', wisp: '205,180,255' },
};

// Levels with no block of their own borrow Level 1's.
export const fogFor = n => FOG[n] || FOG[1];
