/* Goodbye Goth V11.61 - the DJ booth in the Lost Souls Club (Level 3): everything you will want to swap lives HERE, in this one file.

   HOW IT WORKS: walk up to the DJ icon in the Main Club and click it (or press Enter / Space / controller A). Like every other encounter, a
   "You've encountered..." card appears; NEXT, then the DJ says "Any requests?"; NEXT again shows the playlists below, each with a PREVIEW button. The one you pick becomes the club's music. You can come back and change it as often
   as you like, right up until you go through the gate into the boss fight, which locks the choice in.

   TO ADD YOUR REAL PLAYLISTS LATER: edit the DJ_PLAYLISTS list below (name, blurb, file, the DJ's reaction line, still = what his expression should be, and image = the still of the DJ reacting; if that picture file does not exist yet the normal DJ picture is shown instead). Nothing else in the game needs touching. There are 4 playlists.
     - file = a path inside assets/audio/music/ (an MP3). Until the file exists the game plays one of the normal map songs instead,
       so every placeholder still sounds different and you can test the whole mechanism.
     - You can have any number of playlists (the menu grows), though 5 fits the screen nicely.
   TO ADD THE DJ PICTURE: put the file in assets/characters/dj/ and set DJ_IMAGE below. Until then a placeholder DJ is drawn by code. */

export const DJ_IMAGE = 'assets/characters/dj/dj-encounter.webp';   // the DJ encounter still (16:9, 1672 x 941). Reaction stills use playlist.image below.

export const DJ_PLAYLISTS = [
    { id: 'p1', narration: "The DJ is extremely concerned. His eyebrows go up, one hand goes to his chest, and he says, \"Bro... it gets better.\"", name: 'Metal Meltdown', blurb: 'Heavy metal. Loud, sincere and slightly sweaty.', file: 'club/playlist-1.mp3', preview: 'club/preview-1.mp3', image: 'assets/characters/dj/reaction-1.webp',
      reaction: "Bro... it gets better.",
      still: "Extremely concerned: eyebrows raised, eyes wide, one hand pressed dramatically to his chest, as if about to stage an intervention." },
    { id: 'p2', narration: "The DJ approves. He gives a smug little grin and a nod of respect, and says, \"Oh, good choice, bro.\"", name: 'After Hours', blurb: 'Moody late-night R&B. A nod to a certain T-shirt.', file: 'club/playlist-2.mp3', preview: 'club/preview-2.mp3', image: 'assets/characters/dj/reaction-2.webp',
      reaction: "Oh, good choice, bro.",
      still: "Very approving: smug grin, one eyebrow raised, a little nod of respect." },
    { id: 'p3', narration: "The DJ is overcome. Hand over heart, eyes full of stars, he gives you a small respectful bow and says, \"Wow. A British icon. Respect.\"", name: 'The British Invasion', blurb: 'The Beatles and friends. Tea optional.', file: 'club/playlist-3.mp3', preview: 'club/preview-3.mp3', image: 'assets/characters/dj/reaction-3.webp',
      reaction: "Wow. A British icon. Respect.",
      still: "Over-the-top admiration: hand over heart, starry eyes, perhaps a little respectful bow." },
    { id: 'p4', narration: "The DJ loves this song. He looks at you enthusiastically and says, \"This is my jam. Come back anytime.\"", name: 'Digital Heartbreak', blurb: 'Hyperpop. Glitter, glitches and feelings.', file: 'club/playlist-4.mp3', preview: 'club/preview-4.mp3', image: 'assets/characters/dj/reaction-4.webp',
      reaction: "THIS IS MY JAM!",
      still: "Absolutely ecstatic: huge grin, sparkling eyes, headphones lifted, one arm thrown into the air. The greatest moment of his afterlife." }
];

// Where the booth is in the Main Club (world pixels on the 1536 x 864 room; the DJ's purple glow is drawn at 668, 214),
// and how close Olly has to stand. Use ?level=3&walk=1 to see where he can walk.
export const DJ_ICON = 'assets/characters/dj/jukebox.webp';   // Scarlett's neon goth jukebox: the map icon you click to meet the DJ
export const DJ_ICON_H = 92;                                  // how tall it is drawn in the club (world px)
// x, y = the CENTRE of the jukebox (it stands on the floor just in front of and left of the DJ stage, where Scarlett marked it); reach = how close Olly must be.
export const DJ_BOOTH = { x: 426, y: 300, room: 'club', hint: 'The Jukebox', reach: 190 };

// The words (Goth Girl Guide voice). {name} is the playlist's name.
export const DJ_TEXT = {
    encounter:   "You've encountered the DJ. He has not looked up since 1999, but apparently he is taking requests.\n\n\"Hey, cutie. Any requests?\"",
    species:     'Discus Jockeyus Miserabilis',
    next:        'NEXT',
    greeting:    'Any requests?',
    listTitle:   'Pick a playlist',
    listPrompt:  'PREVIEW lets you hear a bit first. Click the name to choose it.',
    newPlaylist: 'PICK A NEW PLAYLIST',
    preview:     '▶ PREVIEW',
    previewStop: '■ STOP',
    keepExploring: 'KEEP EXPLORING',
    greetingAgain: 'Changed your mind? Everyone does. Any requests?',
    prompt:      'Pick a playlist. Up and down to choose, Enter or A to confirm.',
    picked:      'Good choice. Ish. {name} it is.',
    stay:        'Keep what is playing',
    leave:       'Right. Carry on.',
    lockedLine:  'No more requests. Boss time, mate. The set is locked.',
    lockedSub:   'The DJ has put the headphones on and will not be taking questions.',
    heard:       'The DJ lifts one earcup, looks at you, and lowers it again. Request noted.',
    lockedMap:   'The DJ has locked the set. It is a bit late for requests now.'
};

// The "You've encountered..." card (same card the Goths and challenges use). image is filled in by code with the placeholder DJ until DJ_IMAGE is set.
export const DJ_ENCOUNTER = { role: 'djBooth', name: 'THE DJ', species: DJ_TEXT.species, image: DJ_IMAGE, text: DJ_TEXT.encounter };
