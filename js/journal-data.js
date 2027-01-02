/* Goodbye Goth V10.64 - Tom's Journal: the words.

   Everything Tom has written lives here, so it can be edited without touching the journal's code
   (js/journal.js draws it). Two tabs only, per the December design (master context v10, s.23):

     THE INHABITANTS  - one profile per character or creature. Attacks and abilities live INSIDE
                        the profile (never a tab of their own) and can unlock one at a time.
     THE GOTH ABYSS   - three smaller categories: Places, Items & Equipment, Curiosities.

   How an entry unlocks
   --------------------
   `unlock(s)` gets the level's journal status and returns true once Olly has actually met / found
   / reached the thing. `s.seen` is the saved discovery list (journalSeen in level1.js), keyed:
     'chainGoth', 'devilsFingers', 'sophia'      - met them (the encounter screen opened)
     'atk:<who>:<attack>'                        - saw that attack for the first time
     'place:<id>'                                - walked near that spot on the map
     'item:<id>'                                 - got hold of that item
     'curio:<id>'                                - inspected that curiosity (not built yet)
   `key` is the discovery key that, when it first turns up, gets the NEW JOURNAL ENTRY pop-up.
   Things from Level 1 are simply `always` - the journal only exists in Level 2, and nobody gets
   to Level 2 without having met all of them.

   Writing: Tom's voice throughout - curious, a bit pedantic, knowledgeable but not omniscient,
   occasionally wrong, gently exasperated. Useful without being a walkthrough. */

const always = () => true;
// V11.75: the Lost Souls Vault clues (Level 3). How many of the three Olly has collected, for the running "Clues found: n/3" line.
const VAULT_CLUE_KEYS = ['curio:vaultWatch', 'curio:vaultKey', 'curio:vaultKeychain'];
const vaultClues = s => VAULT_CLUE_KEYS.filter(k => s.seen?.[k]).length;
const clueLine = s => `Clues found: ${vaultClues(s)}/3. `;
const seen = key => s => !!s.seen?.[key];

// Attack ring colours, so a profile can show the same coloured dot the fight does.
// pink = dodge or jump (or hit first), red = get out of the way, yellow = jump, purple = special, duck = crouch
export const RINGS = {
    pink: { label: 'Pink ring', rgb: '236,110,170' },
    red: { label: 'Red ring', rgb: '255,66,86' },
    yellow: { label: 'Yellow ring', rgb: '255,208,64' },
    purple: { label: 'Purple ring', rgb: '176,84,255' },
    duck: { label: 'Pink ring (crouch)', rgb: '236,110,170' }
};

export const JOURNAL = {
    intro: "Property of Tom the Puffle. If found, return to Tom. If you are Olly, you are only borrowing it, and you are holding it upside down.",

    // ------------------------------------------------------------------------------------------
    inhabitants: [
        {
            id: 'olly', name: 'OLLY', type: 'Homo sapiens (Boyfriendus persistentus)',
            image: 'assets/characters/olly.webp', imageFit: 'contain', unlock: always,
            status: () => 'STILL STANDING',
            about: "A young man from Bath, currently a very long way from Bath. Arrived in the Goth Abyss in his pyjama-adjacent outfit, with a backpack, no plan and one (1) objective: get his princess back. Fluent in FIFA. Has no idea why any of this is happening, which makes two of us.",
            abilities: [
                { id: 'punch', name: 'Punch Combo', unlock: always,
                    text: "Three swings, then he has to stop and catch his breath for a good ten seconds. A well-timed punch interrupts a pink-ring attack entirely. Three is the limit. I have counted. Repeatedly." },
                { id: 'heavy', name: 'Heavy Attack', unlock: always,
                    text: s => `A proper wallop: 20 damage, and then a ${s.heavyCdMul && s.heavyCdMul < 1 ? Math.round(60 * s.heavyCdMul) : 60}-second wait before he can do it again. He learnt it in the cemetery. He will tell you about it.` },
                { id: 'dodge', name: 'Dodge', unlock: always,
                    text: "A quick sidestep. Works on almost everything, and is the only sensible answer to a red ring." },
                { id: 'jump', name: 'Jump', unlock: always,
                    text: "Gets him off the floor, which matters when the floor itself is the attack. Yellow rings, mostly." },
                { id: 'crouch', name: 'Crouch', unlock: always,
                    text: "For when something is aimed at head height. Hitting back while still crouched counts as a sneak attack, and sneak attacks hurt more. He is very pleased with himself about this." }
            ],
            tom: "Asked me what a Puffle was within ten seconds of meeting me. Then asked how I wrote a book with no hands. I have hands. He is, however, the only person to come through that cemetery in a very long time, so I am reserving judgement. Mostly."
        },
        {
            id: 'tom', name: 'TOM THE PUFFLE', type: 'Pufflus domesticus (allegedly)',
            image: 'assets/characters/tom/tom-front.webp', imageFit: 'contain', unlock: always,
            status: () => 'AUTHOR',
            about: "A Puffle. Round, black, extremely fluffy, and the author of this journal. Lived quietly in a hollow in the Enchanted Forest, writing things down, until a large boy picked up his book without asking. Knows the Goth Abyss better than most. Not all of it. Most.",
            abilities: [
                { id: 'notes', name: 'Taking Notes', unlock: always,
                    text: "Very small, very neat handwriting. You're reading it." },
                { id: 'g', name: 'Splitting the G', unlock: always,
                    text: "Requires hands. I have them. That's all I'm prepared to say." },
                { id: 'fighting', name: 'Fighting', unlock: always,
                    text: "No. I provide advice, lore and moral support from a safe and sensible distance. Somebody has to survive to finish the book." }
            ],
            tom: "My family aren't here. I don't want to talk about it. (I will, at length, later. Probably when it's least convenient.)"
        },
        {
            id: 'scarlett', name: 'PRINCESS SCARLETT', type: 'Princessa abducta',
            image: 'assets/encounters/level1/princess-question-encounter.webp', imagePos: '42% 60%', unlock: always,
            status: () => 'KIDNAPPED',
            about: "Olly's princess, and the reason any of this is happening. Taken from her bed in the night by the Goths, who have been dragging her deeper into the Abyss ever since. Leaves Princess Questions behind wherever she's held, presumably to check that whoever's coming to rescue her has been paying attention.",
            abilities: [
                { id: 'questions', name: 'Princess Questions', unlock: always,
                    text: "Answer correctly or stay hopelessly lost. Every answer is in The Goth Girl Guide, which I'm told she wrote herself. Peer-reviewed by her, in her head." },
                { id: 'hiding', name: 'Hiding Under Mushrooms', unlock: seen('relationshipChallenge'),
                    text: "Discovered in the fairy ring. Keep your eyes on the right mushroom. I have no further notes. I don't think anybody does." }
            ],
            tom: "I asked Olly why the Goths took her. He doesn't know. I'd say that worries me, but he seems to be worrying enough for both of us."
        },
        {
            id: 'zombieGoth', name: 'ZOMBIE GOTH', type: 'Gothica putrefacta',
            image: 'assets/encounters/level1/zombie-goth-encounter.webp', imagePos: '70% 40%', unlock: always,
            status: () => 'DEFEATED',
            about: "A cemetery regular, in every sense. Shambles about between the graves complaining about the burning sun, which is quite brave given there isn't one. The first Goth Olly ever fought, according to Olly, who has told me about it more than once.",
            abilities: [
                { id: 'claw', name: 'Claw', ring: 'pink', unlock: always,
                    text: "Her everyday swipe. Dodge it, jump it, or get a punch in first." },
                { id: 'bite', name: 'Bite', ring: 'red', unlock: always,
                    text: "Every third attack or so she lunges for a bite. You can't punch your way out of this one. Get out of the way." }
            ],
            weakness: "Sunlight, reportedly. In the meantime, punching.",
            tom: "Olly says she smelled the worst of all of them. I'm taking his word for it. Already dealt with, thankfully; I can't say I fancied meeting her myself."
        },
        {
            id: 'chainGoth', name: 'CHAIN GOTH', type: 'Gothica catenata',
            image: 'assets/encounters/level2/chain-goth-encounter.webp', imagePos: '72% 45%', unlock: always,
            status: s => s.enemyDead?.chain ? 'DEFEATED (AGAIN)' : 'AT LARGE (AGAIN)',
            about: "Olly beat her in the cemetery. She followed him out, which is the sort of commitment I'd admire in anybody else. She has come to the forest with a bigger chain and a smaller amount of patience.",
            abilities: [
                { id: 'swipe', name: 'Chain Swipe', ring: 'red', unlock: always,
                    text: "She whips the chain low along the floor. Dodge it." },
                { id: 'slam', name: 'Chain Slam', ring: 'yellow', unlock: always,
                    text: "Two shockwaves, one each way. You can't dodge them and you can't hit her while she does it, so jump." },
                { id: 'encore', name: 'The Encore', ring: 'red', unlock: seen('atk:chainGoth:encore'),
                    text: "New in the forest: sometimes she whips the chain straight back for a second go. Don't celebrate the first dodge." },
                { id: 'stun', name: 'Seeing Stars', unlock: always,
                    text: "Enough clean hits in a row fills her stun bar, and she stops for a moment to reconsider her choices. Use the moment." }
            ],
            weakness: "Gets dizzy if you keep hitting her. Don't let her finish her sentences; she gets ideas.",
            tom: "I asked what the bigger chain was for. I deeply regret finding out."
        },
        {
            id: 'patricia', name: 'PATRICIA, THE CLASSIC GOTH', type: 'Gothicus tradicionalis',
            image: 'assets/story/patricia-encounter.webp', imagePos: '50% 30%', unlock: always,
            status: () => 'DEFEATED',
            about: "Queen Goth of the cemetery. Black lace, a corset, boots heavy enough to summon the Victorian dead and a parasol she uses for things parasols were never meant for. Habitat: graveyards, fog, anywhere with cobblestones. Has been like this since 2007. Do not ask if it's a phase.",
            abilities: [
                { id: 'jab', name: 'Umbrella Jab', ring: 'duck', unlock: always,
                    text: "Flies dead level at head height. Jumping won't help. Crouch under it, then hit back before you stand up." },
                { id: 'vanish', name: 'Vanishing Act', ring: 'purple', unlock: always,
                    text: "Disappears in a puff of smoke and comes back behind you with a sword. You can't hit smoke. Watch where she reappears." },
                { id: 'lightning', name: 'Lightning', ring: 'yellow', unlock: always,
                    text: "Once she's lost her temper, the whole floor becomes the problem. Jump." }
            ],
            weakness: "Can be stunned, like the Chain Goth. Very proud, which isn't a weakness in combat, but is in conversation.",
            tom: "Olly won't stop talking about her. She called him 'adorable' mid-fight, apparently, which by his account was worse than being hit. Left a chest behind when she lost. Very Classic. Very dramatic."
        },
        {
            id: 'devilsFingers', name: "DEVIL'S FINGERS", type: 'Clathrus archeri', key: 'devilsFingers', quip: "It's a mushroom. I want that on record.",
            image: 'assets/encounters/level2/devils-fingers-encounter.webp', imagePos: '60% 40%', unlock: seen('devilsFingers'),
            status: s => s.enemyDead?.devilsfingers ? 'DEFEATED' : 'AT LARGE',
            about: "It's a mushroom. I want that on record. A real one, too: it grows out of an egg, unfurls into red tentacles, and smells of rotting meat so that flies will carry its spores about. This one lives at the foot of the mushroom waterfall and has opinions about visitors. Technically not a Goth at all, but nobody consulted me on the guest list.",
            abilities: [
                { id: 'burrow', name: 'Burrowing', ring: 'red', unlock: seen('atk:devilsFingers:burrow'),
                    text: "Sinks into the earth and comes up somewhere else, underneath you if she can manage it. Keep moving." },
                { id: 'crawl', name: 'Crawling', ring: 'red', unlock: seen('atk:devilsFingers:crawl'),
                    text: "Hauls herself across the ground towards you on her fingers. It's every bit as unpleasant as it sounds." },
                { id: 'flick', name: 'Tentacle Swipe', ring: 'red', unlock: seen('atk:devilsFingers:flick'),
                    text: "The tentacles coil back, then come round. A long reach. Dodge." },
                { id: 'acid', name: 'Acid Bombs: The Trip', ring: 'red', unlock: seen('atk:devilsFingers:acid'),
                    text: "Spits acid. If it lands, everything goes a bit whirly for a while. I would not lick anything near the waterfall." },
                { id: 'grab', name: 'Grab', ring: 'red', unlock: seen('atk:devilsFingers:grab'),
                    text: "Reaches out to grab you. If she gets hold, punch, and keep punching until she lets go. Best not to get grabbed." }
            ],
            weakness: "She can't do much about you while she's busy with her own fingers. Pick your moment.",
            tom: "She sprays acid and ruins your whole afternoon. I've lived in this forest a long time and I still give the waterfall a wide berth."
        },
        {
            id: 'sophia', name: 'SOPHIA, THE CHAOS FAIRY GOTH', type: 'Gothica chaotica', key: 'sophia', quip: "Oh no. She's smiling.",
            image: 'assets/encounters/level2/sophia-encounter.webp?v=12330', imagePos: '50% 30%', unlock: seen('sophia'),
            status: s => s.bossDefeated ? 'DEFEATED' : 'AT LARGE',
            about: "Queen Goth of the forest, waiting behind the glowing doorway. Floaty dress, glitter, questionable footwear, a bow and a quiver. Forages for mushrooms, knows six types of hex, will braid your hair and then emotionally devastate you. Approach with caution. And snacks.",
            abilities: [
                { id: 'shot', name: 'Arrow', ring: 'red', unlock: seen('atk:sophia:shot'),
                    text: "An ordinary arrow, fired with extraordinary enthusiasm. Dodge." },
                { id: 'heavy', name: 'Glowing Arrow', ring: 'red', unlock: seen('atk:sophia:heavy'),
                    text: "When her hand starts glowing, a big slow arrow is coming. It hurts a great deal more than the ordinary sort." },
                { id: 'electric', name: 'Lightning Arrow', ring: 'red', unlock: seen('atk:sophia:electric'),
                    text: "The air crackles first. Then the arrow arrives very, very quickly." },
                { id: 'twirl', name: 'The Twirl', ring: 'purple', unlock: seen('atk:sophia:twirl'),
                    text: "Twirls into a cloud of dust and pops up somewhere else. The twirl leaves her dizzy, though, and a dizzy fairy is a punchable fairy." },
                { id: 'storm', name: 'Dust Storm', unlock: seen('atk:sophia:storm'),
                    text: "Where she twirled, a little storm of glitter hangs about and nips at you. Don't stand in it." }
            ],
            weakness: "Doesn't like to be cornered, and has to stop to draw her bow.",
            tom: "She's lovely, in the way a landmine is lovely right before you step on it. Brought her favourite toy, apparently, and smiled the whole time she mentioned it. I've decided not to think about the toy."
        }
    ],

    // ------------------------------------------------------------------------------------------
    abyss: {
        places: [
            {
                id: 'haunted-cemetery', name: 'THE HAUNTED CEMETERY', where: 'Level 1',
                image: 'assets/journal/places/haunted-cemetery.webp', unlock: always,
                about: "Cobblestones, candles, weeping angels and far more roses than any cemetery strictly needs. Where Olly woke up, and where the Goths first made their intentions clear. Prime Classic Goth habitat: fog, graves and somewhere to sigh dramatically.",
                tom: "Olly describes it as 'peaceful, apart from all the Goths'. I've never been. I've no plans to."
            },
            {
                id: 'heart-gate', name: 'THE HEART GATE', where: 'Level 1',
                image: 'assets/journal/places/heart-gate.webp', unlock: always,
                about: "The cemetery's great iron gate, with a heart worked into the bars. It stays locked until the cemetery has had its fun with you. Beyond it, Patricia was waiting, which nobody thought to put on a sign.",
                tom: "A heart on a gate in a cemetery. Somebody here has a sense of humour, and I'm not convinced it's a nice one."
            },
            {
                id: 'mystical-forest', name: 'THE ENCHANTED FOREST', where: 'Level 2',
                image: 'assets/journal/places/mystical-forest.webp', unlock: always,
                about: "Wisteria, glowing mushrooms, little lantern-lit houses and a lot of things watching you from the trees. Chaos Fairy Goth country. It hums to itself at night. It's always night.",
                tom: "Home. It used to be quieter. I'd like it on record that the forest was perfectly respectable before the glitter arrived."
            },
            {
                id: 'hollow', name: 'THE HOLLOW', where: 'Level 2', key: 'place:hollow', quip: "Home. Wipe your feet.",
                image: 'assets/journal/places/hollow.webp', unlock: s => !!s.metTom || !!s.seen?.['place:hollow'],
                about: "A cosy, lantern-lit cave under a tangle of roots and wisteria on the west side of the forest. Dry, warm and well hidden. Where this journal was written, mostly, and where it was very nearly stolen.",
                tom: "Picked up. Not stolen. I'm told the distinction matters."
            },
            {
                id: 'great-tree', name: 'THE GREAT TREE', where: 'Level 2', key: 'place:great-tree', quip: "Don't knock.",
                image: 'assets/journal/places/great-tree.webp', unlock: seen('place:great-tree'),
                about: "A vast old tree in the middle of the forest with a house grown into its trunk, two storeys of it, lights always on. Nobody answers the door.",
                tom: "Somebody lives there. I've heard them moving about. I've decided I don't need to know who."
            },
            {
                id: 'gazebo', name: 'THE GAZEBO', where: 'Level 2', key: 'place:gazebo', quip: "Lovely spot. Suspiciously lovely.",
                image: 'assets/journal/places/gazebo.webp', unlock: seen('place:gazebo'),
                about: "A pretty wooden gazebo with a lantern hanging in the middle. The princess left one of her questions here. Lovely spot for a picnic, if you could get a single Goth to agree to one in daylight.",
                tom: "Under 'Romantic Locations' in the Guide, a gazebo appears nowhere. Neither does daylight."
            },
            {
                id: 'fairy-ring', name: 'THE FAIRY RING', where: 'Level 2', key: 'place:fairy-ring', quip: "Do NOT step in it. ...He stepped in it.",
                image: 'assets/journal/places/fairy-ring.webp', unlock: seen('place:fairy-ring'),
                about: "A circle of standing stones and glowing mushrooms around a shining rune. Fairy rings are, by long tradition, where you get tricked, lost or both. This one went for 'hide the princess under a mushroom'.",
                tom: "Do not step into a fairy ring. Everybody knows that. Olly stepped into the fairy ring."
            },
            {
                id: 'moon-cottage', name: 'THE MOON COTTAGE', where: 'Level 2', key: 'place:moon-cottage', quip: "The banner is new. I don't like it.",
                image: 'assets/journal/places/moon-cottage.webp', unlock: seen('place:moon-cottage'),
                about: "A snug cottage with a crescent moon banner over the door, and a little stone archway out the front. The Chain Goth has taken a liking to the archway.",
                tom: "The banner is new. Somebody's trying to make the place look friendly. It isn't working."
            },
            {
                id: 'mushroom-falls', name: 'THE MUSHROOM FALLS', where: 'Level 2', key: 'place:mushroom-falls', quip: "Pretty. Don't drink it.",
                image: 'assets/journal/places/mushroom-falls.webp', unlock: seen('place:mushroom-falls'),
                about: "Glowing blue water tumbling down past giant violet mushrooms on the east side of the forest. Beautiful, if you can get past the smell, which you can't, because of what lives at the bottom.",
                tom: "Nobody drinks from it. Nobody has said why. I think we all know why."
            },
            {
                id: 'standing-arches', name: 'THE STANDING ARCHES', where: 'Level 2', key: 'place:standing-arches', quip: "Who keeps lighting those candles?",
                image: 'assets/journal/places/standing-arches.webp', unlock: seen('place:standing-arches'),
                about: "Three ruined stone arches in the north-east, with a ring of candles around a glowing rune circle. The candles are always lit. I have never seen anybody light them.",
                tom: "Chaos Fairy Goths frolic in forests. The Guide also says Satanist Goths use them for ritual sacrifice. I have chosen to believe this is a frolicking circle."
            },
            {
                id: 'glowing-doorway', name: 'THE GLOWING DOORWAY', where: 'Level 2', key: 'place:glowing-doorway', quip: "It hums. I don't trust things that hum.",
                image: 'assets/journal/places/glowing-doorway.webp', unlock: seen('place:glowing-doorway'),
                about: "A doorway grown out of two great trees at the top of the forest, with a glowing star-shaped orb at its heart. Touch it uninvited and it throws you back across the grass. It wants something before it will open.",
                tom: "It hums. I don't like things that hum. I'd stock up on potions before you knock."
            }
        ],

        items: [
            {
                id: 'toms-journal', name: "TOM'S JOURNAL", where: 'The Hollow',
                image: 'assets/icons/tom-journal.webp', imageFit: 'contain', unlock: always,
                about: "This book. Burgundy cover, small neat handwriting, increasingly full of Olly. Everything we find goes in here.",
                tom: "Please stop folding the corners down."
            },
            {
                id: 'golden-key', name: 'THE CEMETERY KEY', where: 'The Haunted Cemetery',
                image: 'assets/items/golden-key.webp', imageFit: 'contain', unlock: always,
                about: "A little key that appeared in the cemetery once it had been dealt with. It opened the Heart Gate, and it was gone once the gate swung open.",
                tom: "Olly called it 'a sensible piece of game design'. I have no idea what he means."
            },
            {
                id: 'potion', name: 'POTION', where: 'Patricia, of all people', key: 'item:potion',
                image: 'assets/items/potion-vial.webp', imageFit: 'contain', unlock: seen('item:potion'),
                about: "A small vial of something red. Drink it to restore Olly to full health. One only, so it's best saved for when things are going really badly.",
                tom: "Patricia gave him this before she fought him. 'I wouldn't enjoy an unfair fight.' I find that more unsettling than if she'd just been horrible."
            },
            {
                id: 'veil', name: 'MOTH-EATEN VEIL', where: "Patricia's chest", key: 'item:veil',
                image: 'assets/items/moth-eaten-veil.webp', imageFit: 'contain', unlock: seen('item:veil'),
                about: "A black lace veil with more holes than veil. Put it on in a fight and nothing can touch Olly for ten seconds. Three uses, and then the moths win.",
                tom: "Very Classic Goth: protective, dramatic and slightly falling apart."
            },
            {
                id: 'heavycd', name: 'HEAVY ATTACK RECHARGE', where: "Patricia's chest", key: 'item:heavycd',
                image: 'assets/items/heavy-attack-reward.webp', imageFit: 'contain', unlock: seen('item:heavycd'),
                about: "Not so much an item as all that fighting finally paying off. Olly's Heavy Attack is ready again 50% sooner: every 30 seconds, rather than every minute.",
                tom: "He has asked me to write that it's because of his 'natural athleticism'. There. Written."
            },
            {
                id: 'pendant', name: 'THE GLOWING PENDANT', where: 'The Standing Arches', key: 'item:pendant', quip: "Also hums. Draw your own conclusions.",
                image: 'assets/items/pendant.png', imageFit: 'contain', unlock: seen('item:pendant'),
                about: "Appeared on the rune circle under the Standing Arches once the forest had finished testing Olly. It hums whenever he faces the Glowing Doorway.",
                tom: "Things in this forest that hum: the doorway, the pendant, the forest. Draw your own conclusions."
            },
            {
                id: 'bow', name: "SOPHIA'S BOW", where: 'Sophia, reluctantly', key: 'item:bow', quip: "It's a trap. I've said it's a trap.",
                image: 'assets/items/sophia-bow.webp', imageFit: 'contain', unlock: seen('item:bow'),
                about: "Sophia left it behind when she lost. A fairy's hunting bow, light and very pretty, and it still smells faintly of mushrooms.",
                tom: "She left it on purpose. Nobody leaves a weapon behind by accident. It feels like a trap. I've said so. Nobody listens."
            }
        ],

        // Optional environmental lore (master context v10, s.23.4-23.6). The inspect-and-glow system
        // isn't built yet - entries added here unlock from 'curio:<id>' once it is.
        curiosities: [
            {
                id: 'cemetery-bat', name: 'BORIS THE CEMETERY BAT', where: 'Level 1 · The Haunted Cemetery', key: 'curio:cemeteryBat',
                quip: "Fond of visitors. I have decided not to ask why.",
                image: 'assets/characters/bat/bat-fly.webp', imageFit: 'contain', unlock: seen('curio:cemeteryBat'),
                about: "A peculiar little creature called Boris, found wandering the cemetery. He seems rather fond of visitors, although whether this is friendliness or an indication of something more sinister remains to be seen. It leaves a trail of strange purple particles wherever it goes.",
                tom: "I suspect magic may be involved. I have not yet investigated. I would like that noted somewhere official."
            },
            {
                id: 'vault-watch', name: 'A Watch Stuck at Seven', where: 'Level 3 · The Main Club', key: 'curio:vaultWatch',
                quip: "Time has clearly given up.",
                image: 'assets/level3/clues/clue-watch-seven.webp', imageFit: 'contain', unlock: seen('curio:vaultWatch'),
                about: s => clueLine(s) + "A pocket watch found near the DJ's corner of the club. It looks as though it has been stopped for a very long time.",
                tom: "A watch stuck on 7 o'clock. How mysterious. Best hold on to that."
            },
            {
                id: 'vault-key', name: 'A Room Key Marked 52A', where: 'Level 3 · The Corridor', key: 'curio:vaultKey',
                quip: "A key to a room I have not been shown.",
                image: 'assets/level3/clues/clue-room-key-52a.webp', imageFit: 'contain', unlock: seen('curio:vaultKey'),
                about: s => clueLine(s) + "An ornate brass key with a tag reading 52A, found on the floor of the Corridor beside the sofa. Nobody has yet explained which room it belongs to.",
                tom: "Hmm. A rather peculiar room key. I wonder what 52A refers to. Maybe it unlocks something, or maybe not. I'll keep a hold of it."
            },
            {
                id: 'vault-keychain', name: 'A Keychain with a Letter D', where: 'Level 3 · The Ritual Chamber', key: 'curio:vaultKeychain',
                quip: "Somebody's initials. Possibly.",
                image: 'assets/level3/clues/clue-keychain-d.webp', imageFit: 'contain', unlock: seen('curio:vaultKeychain'),
                about: s => clueLine(s) + "A large letter D on a chain with a little bat and a ruby, left in the Ritual Chamber. It was not hidden well.",
                tom: "A single letter? How mysterious. Perhaps somebody's rather unimaginative initials. Another clue... they all seem to go together, but I'm not sure how."
            },
            {
                id: 'lost-souls-club-history', name: 'THE LOST SOULS CLUB: A BRIEF HISTORY', where: 'Level 3 · The Lost Souls Club', key: 'curio:vaultHistory',
                quip: "I have done some investigating. You are welcome.",
                image: 'assets/level3/club-crest.webp', imageFit: 'contain', unlock: s => vaultClues(s) >= 3 && seen('curio:vaultHistory')(s),
                about: "I've been doing some investigating. Apparently, the club was founded in 752 AD. Interestingly, the Goths seem to have left reminders of the vault's access code scattered around the premises: a watch stuck at seven, a room key marked 52A, and a rather conspicuous letter D. Put them together and you get 752AD.",
                tom: "I suspect they hid these objects in case one of them forgot the code. Which, frankly, seems entirely plausible."
            },
            {
                id: 'bound-dagger', name: 'THE BOUND DAGGER', where: 'Level 2 · The Great Tree', key: 'curio:boundDagger',
                quip: "It snapped. I'm told that is normal.",
                image: 'assets/items/bound-dagger-broken.webp', imageFit: 'contain', unlock: seen('curio:boundDagger'),
                about: "An unusual fairy blade discovered among the roots of the Great Tree. The dagger appears to be bound to its original owner through an enchantment. When Olly attempted to remove it, the binding reacted, causing the blade to fracture. Such objects cannot simply be claimed by another. The weapon will remain here until its rightful owner returns. Who that owner might be, and what happened to them, remains a mystery.",
                tom: "Best not to touch strange enchanted weapons. Apparently."
            },
            {
                id: 'fading-guest-list', name: 'THE FADING GUEST LIST', where: 'Level 3 · The Lost Souls Club', key: 'curio:guestList',
                quip: "The names appear to change when nobody is looking.",
                image: 'assets/items/guest-list/guest-list-before.webp', imageFit: 'contain', unlock: seen('curio:guestList'),
                about: "A rather peculiar guest list. The names appear to change when nobody is looking. I could have sworn one of them was still there a moment ago. I wonder where the previous guests have gone\u2026"
            },
            {   // PLACEHOLDER wording: waiting for Scarlett's own lines
                id: 'last-waltz', name: 'THE LAST WALTZ', where: 'Level 4 · Candyland', key: 'curio:lastWaltz',
                quip: "(Placeholder.)",
                image: 'assets/items/last-waltz/music-box.webp', imageFit: 'contain', unlock: seen('curio:lastWaltz'),
                about: "(Placeholder: Tom's entry for the music box goes here.)"
            },
            {   // PLACEHOLDER wording: waiting for Scarlett's own lines
                id: 'lens-of-desire', name: 'THE LENS OF DESIRE', where: 'Level 5 · The Content House', key: 'curio:lensOfDesire',
                quip: "(Placeholder.)",
                image: 'assets/items/lens-of-desire/camera.webp', imageFit: 'contain', unlock: seen('curio:lensOfDesire'),
                about: "(Placeholder: Tom's entry for the magic camera goes here.)"
            }
        ]
    },

    // Shown when a category has nothing in it at all yet
    empty: {
        curiosities: "Nothing odd enough to write down yet. Give it time. This place is mostly odd."
    }
};
