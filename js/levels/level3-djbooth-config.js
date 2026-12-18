/* Goodbye Goth V11.61 - the DJ booth in the Lost Souls Club (Level 3): everything you will want to swap lives HERE, in this one file.

   HOW IT WORKS: walk up to the booth in the Main Club and press the interact key (Enter / Space / controller A), or click it. The DJ says
   "Any requests?" and shows the playlists below. The one you pick becomes the club's music. You can come back and change it as often
   as you like, right up until you go through the gate into the boss fight, which locks the choice in.

   TO ADD YOUR REAL PLAYLISTS LATER: edit the DJ_PLAYLISTS list below (name, blurb, file). Nothing else in the game needs touching.
     - file = a path inside assets/audio/music/ (an MP3). Until the file exists the game plays one of the normal map songs instead,
       so every placeholder still sounds different and you can test the whole mechanism.
     - You can have any number of playlists (the menu grows), though 5 fits the screen nicely.
   TO ADD THE DJ PICTURE: put the file in assets/characters/dj/ and set DJ_IMAGE below. Until then a placeholder DJ is drawn by code. */

export const DJ_IMAGE = null;   // e.g. 'assets/characters/dj/dj.webp'  (recommended: transparent PNG/WebP, 1024 x 1024, DJ from the waist up)

export const DJ_PLAYLISTS = [
    { id: 'p1', name: 'PLACEHOLDER 1: Brooding Synth Classics', blurb: 'Eleven minutes of one man being sad at a keyboard.',      file: 'club/playlist-1.mp3' },
    { id: 'p2', name: 'PLACEHOLDER 2: Eyeliner & Sorrow',       blurb: 'Reliable. Moody. Slightly smudged.',                       file: 'club/playlist-2.mp3' },
    { id: 'p3', name: 'PLACEHOLDER 3: Industrial Brunch',       blurb: 'Clanking, but with a lovely poached egg.',                 file: 'club/playlist-3.mp3' },
    { id: 'p4', name: 'PLACEHOLDER 4: Deathrock for Dancing',   blurb: 'Technically for dancing. Nobody has ever managed it.',     file: 'club/playlist-4.mp3' },
    { id: 'p5', name: 'PLACEHOLDER 5: Slow Dance of the Damned', blurb: 'For when the evening needs a bit more existential dread.', file: 'club/playlist-5.mp3' }
];

// Where the booth is in the Main Club (world pixels on the 1536 x 864 room; the DJ's purple glow is drawn at 668, 214),
// and how close Olly has to stand. Use ?level=3&walk=1 to see where he can walk.
export const DJ_BOOTH = { x: 668, y: 335, room: 'club', hint: 'The DJ booth', reach: 175 };

// The words (Goth Girl Guide voice). {name} is the playlist's name.
export const DJ_TEXT = {
    greeting:    'Any requests?',
    greetingAgain: 'Changed your mind? Everyone does. Any requests?',
    prompt:      'Pick a playlist. Up and down to choose, Enter or A to confirm.',
    picked:      'Good choice. Ish. {name} it is.',
    stay:        'Keep what is playing',
    leave:       'Right. Carry on.',
    sameAgain:   'You picked the same one. Brave. Consistent. Slightly dull.',
    lockedLine:  'No more requests. Boss time, mate. The set is locked.',
    lockedSub:   'The DJ has put the headphones on and will not be taking questions.',
    heard:       'The DJ lifts one earcup, looks at you, and lowers it again. Request noted.',
    lockedMap:   'The DJ has locked the set. It is a bit late for requests now.'
};
