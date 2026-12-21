/**
 * Authentic, original-book Character Definitions, Personalities, Dialogue Trees,
 * and Autonomous Behavior Kinematics for:
 *   1) Alice's Adventures in Wonderland (Lewis Carroll, 1865)
 *   2) Through the Looking-Glass, and What Alice Found There (Lewis Carroll, 1871)
 *
 * Every character is a distinct in-world NPC with bespoke 3D composite geometry,
 * room placement across the Y = -12 Underworld & Overworld Rabbit Meadow,
 * continuous behavioral animation, and interactive book-accurate conversations.
 */

export type WonderlandBookId = 'wonderland_1865' | 'looking_glass_1871';

export type WonderlandCharacterId =
  // Alice's Adventures in Wonderland (1865)
  | 'white_rabbit'
  | 'alice'
  | 'caterpillar'
  | 'cheshire_cat'
  | 'mad_hatter'
  | 'march_hare'
  | 'dormouse'
  | 'queen_of_hearts'
  | 'mock_turtle'
  // Through the Looking-Glass (1871)
  | 'red_queen'
  | 'white_queen'
  | 'humpty_dumpty'
  | 'tweedledum'
  | 'tweedledee'
  | 'white_knight'
  | 'jabberwock';

export type WonderlandBehaviorKind =
  | 'pace_watch'
  | 'curious_tilt'
  | 'hookah_sway'
  | 'fading_grin'
  | 'tea_fidget'
  | 'hare_twitch'
  | 'sleepy_nod'
  | 'imperious_march'
  | 'sobbing_sway'
  | 'run_in_place'
  | 'backward_fluster'
  | 'wall_wobble'
  | 'twin_argue_dum'
  | 'twin_argue_dee'
  | 'knight_tilt'
  | 'tulgey_prowl';

export interface WonderlandDialogueOption {
  label: string;
  responseLine: string;
  moodAfter: string;
  effect?:
    | 'shrink_mushroom'
    | 'grow_mushroom'
    | 'normal_size'
    | 'rotate_tea_seat'
    | 'wake_dormouse'
    | 'fade_cheshire'
    | 'believe_impossible'
    | 'grant_vorpal_blade'
    | 'pacify_jabberwock'
    | 'knight_invention';
}

export interface WonderlandCharacterSpec {
  id: WonderlandCharacterId;
  name: string;
  shortTag: string;
  book: WonderlandBookId;
  bookTitle: string;
  chapterRef: string;
  personalitySummary: string;
  roomCoords: [number, number]; // Underworld room (rx, rz)
  localPos: [number, number]; // Tile X (0..19), Z (0..11) inside room
  facingRad: number;
  behavior: WonderlandBehaviorKind;
  primaryColorHex: number;
  secondaryColorHex: number;
  accentColorHex: number;
  openingGreeting: string;
  idleBarks: string[];
  options: WonderlandDialogueOption[];
}

export interface WonderlandNarrativeState {
  activeCharId: WonderlandCharacterId | null;
  metCharIds: WonderlandCharacterId[];
  conversationCount: Record<string, number>;
  lastSpeakerLine: string;
  lastPlayerChoice: string;
  currentMood: string;
  teaPartySeatOffset: number;
  dormouseAwakeTimer: number;
  cheshireGrinOnly: boolean;
  impossibleThingsCount: number;
  hasVorpalBlade: boolean;
  jabberwockPacified: boolean;
  rosesPaintedRed: boolean;
  activeSize: 'small' | 'normal' | 'large';
  masteredLessonIds: WonderlandCharacterId[];
}

export interface WonderlandPoseOutput {
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  yawOffset: number;
  bodyPitch: number;
  bodyRoll: number;
  headTilt: number;
  armSwing: number;
  legSwing: number;
  bodyOpacity: number;
  grinOpacity: number;
}

export const WONDERLAND_CHARACTERS: WonderlandCharacterSpec[] = [
  // =========================================================================
  // BOOK 1: ALICE'S ADVENTURES IN WONDERLAND (1865)
  // =========================================================================
  {
    id: 'white_rabbit',
    name: 'The White Rabbit',
    shortTag: 'WR',
    book: 'wonderland_1865',
    bookTitle: "Alice's Adventures in Wonderland (1865)",
    chapterRef: 'Ch. 1, 2, 4, 11–12',
    personalitySummary:
      'Perpetually flustered, punctually frantic, terrified of keeping the Duchess or Queen waiting; clutches a brass pocket watch (two days wrong), white kid gloves, and fan.',
    roomCoords: [0, 0],
    localPos: [8.0, 5.2],
    facingRad: -0.6,
    behavior: 'pace_watch',
    primaryColorHex: 0xf8fafc,
    secondaryColorHex: 0xdc2626,
    accentColorHex: 0xfbbf24,
    openingGreeting:
      '"Oh dear! Oh dear! I shall be too late! My ears and whiskers — if I keep the Duchess waiting, she’ll have me executed, as sure as ferrets are ferrets!"',
    idleBarks: [
      '"Four o’clock already? Why, my watch is two days wrong!"',
      '"Why, Mary Ann, what are you doing out here? Fetch my gloves and fan this instant!"',
      '"The Queen! The Queen! Make way for the procession!"',
    ],
    options: [
      {
        label: 'Ask why he is in such a hurry',
        responseLine:
          '"The Duchess! The Duchess! Oh my dear paws! Oh my fur and whiskers! She’ll get me executed if you linger blocking the rabbit-hole!"',
        moodAfter: 'Frantically checking brass pocket watch',
      },
      {
        label: 'Point out you are not Mary Ann',
        responseLine:
          '"Run home this moment and fetch me a pair of gloves and a fan! Quick, now — no time to explain Wonderland manners!"',
        moodAfter: 'Twitching pink-lined ears impatiently',
      },
      {
        label: 'Offer to tell him the real time',
        responseLine:
          '"Two days slow again! I told the Hatter butter wouldn’t suit the works — crumbs got inside too!"',
        moodAfter: 'Shaking watch beside his ear',
      },
    ],
  },
  {
    id: 'alice',
    name: 'Alice',
    shortTag: 'AL',
    book: 'wonderland_1865',
    bookTitle: "Alice's Adventures in Wonderland (1865)",
    chapterRef: 'Ch. 1–12',
    personalitySummary:
      'Polite, fiercely curious, practical Victorian girl who tries to recall schoolroom geography and verses amidst absurdity, sighing "Curiouser and curiouser!" as her height shifts.',
    roomCoords: [0, 0],
    localPos: [10.4, 4.2],
    facingRad: 0.25,
    behavior: 'curious_tilt',
    primaryColorHex: 0x38bdf8,
    secondaryColorHex: 0xf8fafc,
    accentColorHex: 0xfde047,
    openingGreeting:
      '"Curiouser and curiouser! Wait — let me see if I know all the things I used to know: four times five is twelve, and four times six is thirteen... oh dear, I shall never get to twenty at that rate!"',
    idleBarks: [
      '"What is the use of a book without pictures or conversations?"',
      '"Who in the world am I? Ah, that’s the great puzzle!"',
      '"Why, sometimes I’ve believed as many as six impossible things before breakfast."',
    ],
    options: [
      {
        label: 'Ask how she fell down the Rabbit-Hole',
        responseLine:
          '"Down, down, down! Would the fall never come to an end? I even plucked a jar labelled ORANGE MARMALADE off a cupboard shelf on the way down — though it was empty!"',
        moodAfter: 'Smoothing her blue pinafore thoughtfully',
      },
      {
        label: 'Ask her to recite "How doth the little busy bee"',
        responseLine:
          '"How doth the little crocodile improve his shining tail, and pour the waters of the Nile on every golden scale... oh dear, I’m quite sure those are the wrong words!"',
        moodAfter: 'Puzzled over muddled lessons',
      },
      {
        label: 'Suggest trying to be your normal size',
        responseLine:
          '"It is really dreadful the way all the creatures argue about sizes! Let us steady ourselves back to proper height."',
        moodAfter: 'Curtseying politely',
        effect: 'normal_size',
      },
    ],
  },
  {
    id: 'caterpillar',
    name: 'The Caterpillar',
    shortTag: 'CT',
    book: 'wonderland_1865',
    bookTitle: "Alice's Adventures in Wonderland (1865)",
    chapterRef: 'Ch. 5 · Advice from a Caterpillar',
    personalitySummary:
      'Languid, curt, unhurried blue caterpillar lounging atop a mushroom with his hookah; speaks in sleepy syllables, snaps "Keep your temper," and guards the size-changing mushroom.',
    roomCoords: [0, 0],
    localPos: [4.2, 4.2],
    facingRad: 0.9,
    behavior: 'hookah_sway',
    primaryColorHex: 0x2563eb,
    secondaryColorHex: 0xdc2626,
    accentColorHex: 0xfef3c7,
    openingGreeting:
      '(Takes the hookah out of its mouth in a languid, sleepy voice.) "Who are YOU?"',
    idleBarks: [
      '"Keep your temper."',
      '"Explain yourself!"',
      '"One side will make you grow taller, and the other side will make you grow shorter."',
    ],
    options: [
      {
        label: 'Answer: "I hardly know, sir, I’ve changed so many times"',
        responseLine:
          '"What do you mean by that? Explain yourself! Being three inches high is a very good height indeed — I am exactly three inches high myself."',
        moodAfter: 'Puffing blue smoke rings sternly',
      },
      {
        label: 'Break a nibble from the RIGHT-hand mushroom side (Shrink 0.45x)',
        responseLine:
          '"Mind which hand is which on a round mushroom. Wait until your chin stops knocking your shoes — now you can slip right through the tiny Keyhole Door."',
        moodAfter: 'Nodding lazily over the hookah',
        effect: 'shrink_mushroom',
      },
      {
        label: 'Break a nibble from the LEFT-hand mushroom side (Grow 1.65x)',
        responseLine:
          '"One side taller, one side shorter. Keep your temper and watch your neck doesn’t rise above the treetops like a serpent."',
        moodAfter: 'Settling back onto the red mushroom cap',
        effect: 'grow_mushroom',
      },
    ],
  },
  {
    id: 'cheshire_cat',
    name: 'The Cheshire Cat',
    shortTag: 'CC',
    book: 'wonderland_1865',
    bookTitle: "Alice's Adventures in Wonderland (1865)",
    chapterRef: 'Ch. 6 & 8 · Pig and Pepper / Croquet',
    personalitySummary:
      'Serenely detached, paradoxical tabby who grins from ear to ear ("We’re all mad here"), proves madness syllogistically, and vanishes tail-first leaving only a floating crescent grin.',
    roomCoords: [0, 0],
    localPos: [14.6, 3.2],
    facingRad: -0.75,
    behavior: 'fading_grin',
    primaryColorHex: 0xa855f7,
    secondaryColorHex: 0xf472b6,
    accentColorHex: 0xfef08a,
    openingGreeting:
      '"Cheshire Puss — would you tell me which way to go?" "That depends a good deal on where you want to get to. In THAT direction lives a Hatter; and in THAT direction lives a March Hare. Visit either you like: they’re both mad."',
    idleBarks: [
      '"We’re all mad here. I’m mad. You’re mad."',
      '"Did you say pig, or fig?"',
      '"Well! I’ve often seen a cat without a grin, but a grin without a cat! It’s the most curious thing I ever saw!"',
    ],
    options: [
      {
        label: 'Ask how it knows you are mad',
        responseLine:
          '"You must be, or you wouldn’t have come here. A dog growls when it’s angry and wags its tail when pleased; I growl when I’m pleased and wag my tail when I’m angry."',
        moodAfter: 'Grinning wickedly from ear to ear',
      },
      {
        label: 'Ask it not to vanish quite so suddenly',
        responseLine:
          '"All right." (And this time it vanishes quite slowly, beginning with the end of the tail, and ending with the grin, which remains some time after the rest has gone.)',
        moodAfter: 'Suspended in mid-air as a pure luminous grin',
        effect: 'fade_cheshire',
      },
      {
        label: 'Ask where to find the Hatter & Queen',
        responseLine:
          '"Walk straight East into the Tea-Party Lawn for the Hatter, Hare, and Dormouse — or follow the painted roses south-east to the Queen of Hearts’ croquet court."',
        moodAfter: 'Purring in the boughs',
      },
    ],
  },
  {
    id: 'mad_hatter',
    name: 'The Mad Hatter',
    shortTag: 'MH',
    book: 'wonderland_1865',
    bookTitle: "Alice's Adventures in Wonderland (1865)",
    chapterRef: 'Ch. 7 & 11 · A Mad Tea-Party',
    personalitySummary:
      'Abrasive, manic, personally feuding with Time ever since the Queen accused him of "murdering the time" during Twinkle Twinkle Little Bat; wears a 10/6 top hat and yells "Clean cup, move down!"',
    roomCoords: [1, 0],
    localPos: [5.2, 4.0],
    facingRad: 1.57,
    behavior: 'tea_fidget',
    primaryColorHex: 0x16a34a,
    secondaryColorHex: 0x7c3aed,
    accentColorHex: 0xfde047,
    openingGreeting:
      '"No room! No room! Your hair wants cutting. Why is a raven like a writing-desk? Have you guessed the riddle yet?"',
    idleBarks: [
      '"It’s always six o’clock now — always tea-time, and we’ve no time to wash the things between whiles!"',
      '"If you knew Time as well as I do, you wouldn’t talk about wasting IT. It’s HIM!"',
      '"I want a clean cup! Let’s all move one place on!"',
    ],
    options: [
      {
        label: 'Try answering: "Why is a raven like a writing-desk?"',
        responseLine:
          '"I believe I can guess THAT... No, I give it up — what IS the answer?" "I haven’t the slightest idea! Nor had I ever meant there to be one at first!"',
        moodAfter: 'Rattling saucer while eyeing his broken watch',
      },
      {
        label: 'Shout "Clean cup! Move down!" around the table',
        responseLine:
          '"Now we all shift one chair clockwise! Only the March Hare gets a fresh cup while I still get the used ones, which isn’t very fair on me — or him!"',
        moodAfter: 'Shuffling around the six-o’clock tea table',
        effect: 'rotate_tea_seat',
      },
      {
        label: 'Ask why the pocket watch only tells days of the month',
        responseLine:
          '"Does YOUR watch tell you what year it is? Time and I quarrelled last March — just before the Hare went mad, at the great concert given by the Queen of Hearts!"',
        moodAfter: 'Glaring grimly at the marmalade clock',
      },
    ],
  },
  {
    id: 'march_hare',
    name: 'The March Hare',
    shortTag: 'MR',
    book: 'wonderland_1865',
    bookTitle: "Alice's Adventures in Wonderland (1865)",
    chapterRef: 'Ch. 7 · A Mad Tea-Party',
    personalitySummary:
      'Frantic, wildly contradictory host with crooked ears and straw tucked near his collar; insists you "Have some wine!" when there isn’t any, and excuses oiling watches with "It was the BEST butter!"',
    roomCoords: [1, 0],
    localPos: [8.8, 4.0],
    facingRad: -1.57,
    behavior: 'hare_twitch',
    primaryColorHex: 0xb45309,
    secondaryColorHex: 0xfef3c7,
    accentColorHex: 0xfbbf24,
    openingGreeting:
      '"Have some wine! ... Well, there isn’t any! Still, it wasn’t very civil of you to sit down without being invited!"',
    idleBarks: [
      '"It was the BEST butter, you know!"',
      '"Take some more tea!"',
      '"Never imagine yourself not to be otherwise — no wait, dip the watch in the tea again!"',
    ],
    options: [
      {
        label: '"I don’t see any wine on the table!"',
        responseLine:
          '"There isn’t any! That is no reason not to be hospitable — try taking more tea before you’ve even had any!"',
        moodAfter: 'Frantically sloshing an empty wine bottle',
      },
      {
        label: 'Ask why he smeared butter inside the Hatter’s watch',
        responseLine:
          '"I told you, it was the BEST butter! How was I to know the Hatter used the bread-knife and got crumbs inside the cogwheels?"',
        moodAfter: 'Dipping the brass watch nervously into his teacup',
      },
      {
        label: 'Suggest letting the Dormouse finish his story',
        responseLine:
          '"Wake up, Dormouse! Tell the visitor about the treacle-well or we’ll pinch you both sides at once!"',
        moodAfter: 'Leaning toward the teapot with crooked ears twitching',
        effect: 'wake_dormouse',
      },
    ],
  },
  {
    id: 'dormouse',
    name: 'The Dormouse',
    shortTag: 'DM',
    book: 'wonderland_1865',
    bookTitle: "Alice's Adventures in Wonderland (1865)",
    chapterRef: 'Ch. 7 & 11 · A Mad Tea-Party / Trial',
    personalitySummary:
      'Half-asleep inside a large porcelain teapot cushioned between Hatter and Hare; only wakes on a sharp pinch to murmur absurd tales of treacle-wells, three sisters, and things beginning with M.',
    roomCoords: [1, 0],
    localPos: [7.0, 3.3],
    facingRad: 0,
    behavior: 'sleepy_nod',
    primaryColorHex: 0x94a3b8,
    secondaryColorHex: 0xec4899,
    accentColorHex: 0xe2e8f0,
    openingGreeting:
      '(Rubbing its eyes dimly from inside the teapot.) "I wasn’t asleep... I heard every word you fellows were saying... Twinkle, twinkle, twinkle, twinkle..."',
    idleBarks: [
      '"Once upon a time there were three little sisters — Elsie, Lacie, and Tillie — and they lived at the bottom of a well..."',
      '"Treacle. They lived on treacle, very ill of course, learning to draw everything that begins with an M — mouse-traps, moon, memory, and muchness..."',
      '"Zzz... twinkle, twinkle, little bat..."',
    ],
    options: [
      {
        label: 'Gently wake him from the teapot to tell his story',
        responseLine:
          '"Once upon a time there were three little sisters, and their names were Elsie, Lacie, and Tillie; and they lived at the bottom of a treacle-well — learning to draw muchness!"',
        moodAfter: 'Blinking sleepily above the teapot rim',
        effect: 'wake_dormouse',
      },
      {
        label: 'Ask how they could live at the bottom of a treacle-well',
        responseLine:
          '"You can draw water out of a water-well, so I should think you could draw treacle out of a treacle-well — eh, stupid? ... Wait, give me another cushion... zzz..."',
        moodAfter: 'Resting chin back onto the rim',
      },
    ],
  },
  {
    id: 'queen_of_hearts',
    name: 'The Queen of Hearts',
    shortTag: 'QH',
    book: 'wonderland_1865',
    bookTitle: "Alice's Adventures in Wonderland (1865)",
    chapterRef: 'Ch. 8, 11–12 · The Queen’s Croquet-Ground',
    personalitySummary:
      'Apoplectic, crimson-gowned playing-card tyrant whose single solution to every problem — lost croquet balls, unpainted roses, stolen tarts — is roaring "Off with their heads!"',
    roomCoords: [1, 0],
    localPos: [15.4, 8.2],
    facingRad: -0.9,
    behavior: 'imperious_march',
    primaryColorHex: 0xef4444,
    secondaryColorHex: 0x0f172a,
    accentColorHex: 0xfacc15,
    openingGreeting:
      '(Turns crimson with fury, glaring like a wild beast.) "Who is THIS? Can you play croquet? Get to your places! Off with their heads!"',
    idleBarks: [
      '"Sentence first — verdict afterwards!"',
      '"Leave no white roses standing! Paint them red at once!"',
      '"Silence! Or I’ll have you executed on the spot!"',
    ],
    options: [
      {
        label: 'Answer boldly: "My name is Alice — you are nothing but a pack of cards!"',
        responseLine:
          '"Stuff and nonsense! Hold your tongue! Nobody asks YOUR opinion — wait, why are the flamingo mallets unrolling their necks and the hedgehogs crawling away?!"',
        moodAfter: 'Turning scarlet with indignation',
      },
      {
        label: 'Ask about the White Rose Bush painted red',
        responseLine:
          '"Two, Five, and Seven planted a white rose-tree by mistake and tried painting it crimson before I saw it! Off with their heads — oh, wait, the Executioner says you can’t cut off a head unless there’s a body to cut it from!"',
        moodAfter: 'Inspecting the freshly painted crimson rose-tree',
      },
      {
        label: 'Challenge the order of the Knave’s Tarts trial',
        responseLine:
          '"Sentence first — verdict afterwards! That is Royal Wonderland Jurisprudence! Now swing your flamingo before I shout again!"',
        moodAfter: 'Swinging golden heart scepter imperiously',
      },
    ],
  },
  {
    id: 'mock_turtle',
    name: 'The Mock Turtle',
    shortTag: 'MT',
    book: 'wonderland_1865',
    bookTitle: "Alice's Adventures in Wonderland (1865)",
    chapterRef: 'Ch. 9 & 10 · The Mock Turtle’s Story / Lobster Quadrille',
    personalitySummary:
      'Melancholic calf-headed turtle sighing deeply as though his heart would break; fondly remembers sea-school lessons (Reeling, Writhing, Ambition, Distraction, Uglification, Derision) and sobs over "Beautiful Soup".',
    roomCoords: [-1, 0],
    localPos: [5.2, 8.2],
    facingRad: 0.75,
    behavior: 'sobbing_sway',
    primaryColorHex: 0x0d9488,
    secondaryColorHex: 0x854d0e,
    accentColorHex: 0xbae6fd,
    openingGreeting:
      '(Sighs deeply and wipes tears with the back of one flipper.) "Once... I was a real Turtle. We went to school in the sea; the master was an old Turtle — we called him Tortoise because he taught us!"',
    idleBarks: [
      '"Beau—ootiful Soo—oop! Soup of the e—e—evening, beautiful Soup!"',
      '"Reeling and Writhing, of course, to begin with, and then the different branches of Arithmetic — Ambition, Distraction, Uglification, and Derision."',
      '"Will you walk a little faster, said a whiting to a snail..."',
    ],
    options: [
      {
        label: 'Ask what subjects he studied at school in the sea',
        responseLine:
          '"Only the regular course: Reeling and Writhing, Ambition, Distraction, Uglification, and Derision! Plus the Classical master was an old crab who taught Laughing and Grief."',
        moodAfter: 'Dabbing watery eyes with heavy nostalgia',
      },
      {
        label: 'Ask him to demonstrate the Lobster Quadrille',
        responseLine:
          '"You may not have lived much under the sea, so you can have no idea what a delightful thing a Lobster Quadrille is — advance twice, set to partners, and throw the lobsters as far out to sea as you can!"',
        moodAfter: 'Sighing through tears over Beautiful Soup',
      },
    ],
  },

  // =========================================================================
  // BOOK 2: THROUGH THE LOOKING-GLASS, AND WHAT ALICE FOUND THERE (1871)
  // =========================================================================
  {
    id: 'red_queen',
    name: 'The Red Queen',
    shortTag: 'RQ',
    book: 'looking_glass_1871',
    bookTitle: 'Through the Looking-Glass (1871)',
    chapterRef: 'Ch. 2 & 9 · Garden of Live Flowers / Queen Alice',
    personalitySummary:
      'Brisk, upright Victorian governess chess queen who demands curtseys and rapid speech ("Speak when you’re spoken to!"), and drags runners furiously forward merely to remain beneath the exact same tree.',
    roomCoords: [0, -1],
    localPos: [10.0, 3.8],
    facingRad: Math.PI,
    behavior: 'run_in_place',
    primaryColorHex: 0x991b1b,
    secondaryColorHex: 0xfef2f2,
    accentColorHex: 0xfacc15,
    openingGreeting:
      '"Where do you come from? And where are you going? Look up, speak nicely, and don’t twiddle your fingers! Curtsey while you’re thinking what to say — it saves time!"',
    idleBarks: [
      '"Faster! Faster! Don’t try to talk!"',
      '"Now, here, you see, it takes all the running you can do, to keep in the same place. If you want to get somewhere else, you must run at least twice as fast as that!"',
      '"No, no! The hills here are valleys compared to some hills I could show you!"',
    ],
    options: [
      {
        label: 'Ask why you are still under the same tree after running so fast',
        responseLine:
          '"A slow sort of country! Now, HERE, you see, it takes all the running YOU can do, to keep in the same place. If you want to cross the brooks from the Second to the Eighth Square, run twice as fast!"',
        moodAfter: 'Pumping elbows upright at blinding speed without moving an inch',
      },
      {
        label: 'Curtsey briskly and ask about becoming a Queen on the Eighth Square',
        responseLine:
          '"A pawn goes two squares in its first move, remember! Speak in French when you can’t think of the English for a thing, turn out your toes as you walk, and remember who you are!"',
        moodAfter: 'Checking chessboard square rank stiffly',
      },
    ],
  },
  {
    id: 'white_queen',
    name: 'The White Queen',
    shortTag: 'WQ',
    book: 'looking_glass_1871',
    bookTitle: 'Through the Looking-Glass (1871)',
    chapterRef: 'Ch. 5 & 9 · Wool and Water / Queen Alice',
    personalitySummary:
      'Untidy, fluttering white chess queen whose shawl keeps blowing crooked; lives backwards in time (screaming and bandaging before the pin pricks her) and practices believing six impossible things before breakfast.',
    roomCoords: [0, -1],
    localPos: [5.4, 3.8],
    facingRad: 0.35,
    behavior: 'backward_fluster',
    primaryColorHex: 0xf8fafc,
    secondaryColorHex: 0xcbd5e1,
    accentColorHex: 0x60a5fa,
    openingGreeting:
      '"Oh, oh, oh! My finger’s bleeding! Wait — I haven’t pricked it YET, that comes next when the brooch unfastens! That’s the effect of living backwards, you know!"',
    idleBarks: [
      '"It’s a poor sort of memory that only works backwards."',
      '"The rule is, jam to-morrow and jam yesterday — but never jam to-day."',
      '"Sometimes I’ve believed as many as six impossible things before breakfast!"',
    ],
    options: [
      {
        label: 'Ask how living backwards across the Looking-Glass works',
        responseLine:
          '"Memory works both ways! The King’s Messenger is in prison now, being punished: the trial doesn’t even begin till next Wednesday, and of course the crime comes last of all!"',
        moodAfter: 'Straightening crooked white shawl nervously',
      },
      {
        label: 'Practice believing an impossible thing before breakfast',
        responseLine:
          '"Dare say you haven’t had much practice! When I was your age, I always did it for half-an-hour a day. Shut your eyes, draw a long breath — there, that makes one more impossible thing!"',
        moodAfter: 'Glowing serenely over impossible arithmetic',
        effect: 'believe_impossible',
      },
      {
        label: 'Ask for some of her bread-and-jam',
        responseLine:
          '"Jam to-morrow and jam yesterday — but NEVER jam to-day! You see, to-day isn’t any other day, so it must come to jam to-morrow sometimes... except to-day is always to-day!"',
        moodAfter: 'Waving brooch pin safely clear of her thumb',
      },
    ],
  },
  {
    id: 'humpty_dumpty',
    name: 'Humpty Dumpty',
    shortTag: 'HD',
    book: 'looking_glass_1871',
    bookTitle: 'Through the Looking-Glass (1871)',
    chapterRef: 'Ch. 6 · Humpty Dumpty',
    personalitySummary:
      'Huge, supercilious egg perched dangerously on a narrow wall; obsessed with unbirthday presents (364 days a year!), insists words mean whatever he pays them to mean, and boasts of his cravat.',
    roomCoords: [0, -1],
    localPos: [15.2, 4.0],
    facingRad: -0.7,
    behavior: 'wall_wobble',
    primaryColorHex: 0xfef3c7,
    secondaryColorHex: 0xb91c1c,
    accentColorHex: 0x3b82f6,
    openingGreeting:
      '(Sits with legs crossed on top of the narrow brick wall.) "Don’t stand there chattering to yourself like that — tell me your name and your business! And mind you don’t call me an egg, it’s very provoking!"',
    idleBarks: [
      '"When I use a word, it means just what I choose it to mean — neither more nor less!"',
      '"There are three hundred and sixty-four days when you might get un-birthday presents — and only ONE for birthday presents, you know. There’s glory for you!"',
      '"Impenetrability! That’s what I say!"',
    ],
    options: [
      {
        label: 'Notice how dangerously narrow his brick wall is',
        responseLine:
          '"Why, if ever I DID fall off — which there’s no chance of — the King has promised me with his very own mouth to send all his horses and all his men! Now don’t call THIS a belt, it is a cravat!"',
        moodAfter: 'Wobbling loftily on his brick perch',
      },
      {
        label: 'Ask what "glory" and the words of Jabberwocky mean',
        responseLine:
          '"By ‘glory’ I mean ‘there’s a nice knock-down argument for you!’ And in Jabberwocky, ‘slithy’ is a portmanteau word — two meanings packed up into one word: lithe and slimy!"',
        moodAfter: 'Beaming smugly about word-wages',
      },
      {
        label: 'Ask about his 364 Unbirthday presents',
        responseLine:
          '"Seven times fifty-two minus one! Impenetrability — meaning we’ve had enough of that subject, and it would be just as well if you mentioned what you mean to do next!"',
        moodAfter: 'Tapping his blue cravat imperiously',
      },
    ],
  },
  {
    id: 'tweedledum',
    name: 'Tweedledum',
    shortTag: 'TD',
    book: 'looking_glass_1871',
    bookTitle: 'Through the Looking-Glass (1871)',
    chapterRef: 'Ch. 4 · Tweedledum and Tweedledee',
    personalitySummary:
      'Plump, round schoolboy twin wearing "DUM" on his collar; insists on waxwork admission etiquette, recites The Walrus and the Carpenter, and demands a mock battle when his nice new rattle is spoiled.',
    roomCoords: [0, 1],
    localPos: [6.2, 4.2],
    facingRad: 1.57,
    behavior: 'twin_argue_dum',
    primaryColorHex: 0xfef08a,
    secondaryColorHex: 0xdc2626,
    accentColorHex: 0x0f172a,
    openingGreeting:
      '"If you think we’re wax-works, you ought to pay, you know! Wax-works weren’t made to be looked at for nothing — nohow!"',
    idleBarks: [
      '"He’s spoiled my nice new rattle! We MUST have a bit of a fight!"',
      '"The Walrus and the Carpenter were walking close at hand — the time has come, the Walrus said, to talk of many things!"',
      '"Nohow!"',
    ],
    options: [
      {
        label: 'Ask why he is quarreling with Tweedledee',
        responseLine:
          '"Only look at that nice new rattle! He broke it this very morning — of course I’m angry, so help me tie this bolster and saucepan on for a helmet before six o’clock!"',
        moodAfter: 'Adjusting bolster armor & tin saucepan beside Tweedledee',
      },
      {
        label: 'Ask to hear "The Walrus and the Carpenter"',
        responseLine:
          '"Of shoes — and ships — and sealing-wax — of cabbages — and kings! Wait, which did you like best, the Walrus who wept for the oysters, or the Carpenter who ate just as many?"',
        moodAfter: 'Reciting stanza by stanza in unison with his brother',
      },
    ],
  },
  {
    id: 'tweedledee',
    name: 'Tweedledee',
    shortTag: 'TE',
    book: 'looking_glass_1871',
    bookTitle: 'Through the Looking-Glass (1871)',
    chapterRef: 'Ch. 4 · Tweedledum and Tweedledee',
    personalitySummary:
      'Mirror-twin wearing "DEE" on his collar; champions "Contrariwise!" logic ("if it was so, it might be... that’s logic") and insists the Red King’s snoring dream sustains everyone in the wood.',
    roomCoords: [0, 1],
    localPos: [8.6, 4.2],
    facingRad: -1.57,
    behavior: 'twin_argue_dee',
    primaryColorHex: 0xfef08a,
    secondaryColorHex: 0x2563eb,
    accentColorHex: 0x0f172a,
    openingGreeting:
      '"Contrariwise! If it was so, it might be; and if it were so, it would be; but as it isn’t, it ain’t. That’s logic!"',
    idleBarks: [
      '"Contrariwise!"',
      '"Don’t wake the Red King — why, you’re only one of the things in his dream! If he left off dreaming about you, you’d go out — bang! — just like a candle!"',
      '"Wait — is that a monstrous Crow coming?!"',
    ],
    options: [
      {
        label: 'Dispute being just a figure in the Red King’s dream',
        responseLine:
          '"Contrariwise! You’re not real — if the Red King there wakes up, you’d go out, bang! just like a candle! No tears won’t make you a bit realer!"',
        moodAfter: 'Pointing triumphantly at his own Contrariwise syllogism',
      },
      {
        label: 'Offer to help settle the broken-rattle battle',
        responseLine:
          '"We don’t really WANT to fight, you know — wait! Look up! A monstrous crow as black as a tar-barrel! Let’s run behind an umbrella, Dum!"',
        moodAfter: 'Ducking nervously for the black crow',
      },
    ],
  },
  {
    id: 'white_knight',
    name: 'The White Knight',
    shortTag: 'WK',
    book: 'looking_glass_1871',
    bookTitle: 'Through the Looking-Glass (1871)',
    chapterRef: 'Ch. 8 · It’s My Own Invention',
    personalitySummary:
      'Kind, absent-minded, endlessly inventive knight on a white steed bristling with mousetraps, beehives, shark-proof anklets, and an upside-down pudding dish; falls gently off his horse yet carries the day.',
    roomCoords: [0, 1],
    localPos: [14.5, 7.6],
    facingRad: -0.65,
    behavior: 'knight_tilt',
    primaryColorHex: 0xe2e8f0,
    secondaryColorHex: 0x94a3b8,
    accentColorHex: 0xf59e0b,
    openingGreeting:
      '(Slides gently head-first off the saddle and scrambles back up cheerfully.) "You’re my prisoner! Wait — no, let me see you safe to the end of the wood first. See my little tin box? It’s upside-down so the rain can’t get in — It’s my own invention!"',
    idleBarks: [
      '"It’s my own invention! Mousetraps on the horse keep the mice from eating the honey in the beehive!"',
      '"The name of the song is called ‘Haddocks’ Eyes’... though the song itself really IS ‘Ways and Means’, or ‘A-sitting on a Gate’."',
      '"No matter how often one tumbles off, one just climbs right back up!"',
    ],
    options: [
      {
        label: 'Ask about all the strange contraptions tied to his saddle',
        responseLine:
          '"Brass anklets round the horse’s feet against the bites of sharks! And an upside-down plum-pudding dish — though the sandwiches all fell out, so it wasn’t quite watertight!"',
        moodAfter: 'Tipping helmet visor with gentle pride',
        effect: 'knight_invention',
      },
      {
        label: 'Borrow his trusty Vorpal Blade for the Tulgey Wood',
        responseLine:
          '"Ah, you are venturing West into the Tulgey Wood? Take this keen Vorpal Blade I invented — just mind you don’t hold it upside-down! It hums snicker-snack near a burbling Jabberwock!"',
        moodAfter: 'Handing over the gleaming Vorpal Blade',
        effect: 'grant_vorpal_blade',
      },
    ],
  },
  {
    id: 'jabberwock',
    name: 'The Jabberwock',
    shortTag: 'JW',
    book: 'looking_glass_1871',
    bookTitle: 'Through the Looking-Glass (1871)',
    chapterRef: 'Ch. 1 · Jabberwocky',
    personalitySummary:
      'Fearsome, winged Looking-Glass dragon with flaming eyes and jaws that bite, prowling the dark Tulgey Wood amidst slithy toves and mome raths; burbles portmanteau poetry until met by a Vorpal Blade.',
    roomCoords: [-1, 0],
    localPos: [14.8, 3.8],
    facingRad: 0.65,
    behavior: 'tulgey_prowl',
    primaryColorHex: 0x15803d,
    secondaryColorHex: 0x7c2d12,
    accentColorHex: 0xf97316,
    openingGreeting:
      '(Steps whiffling out from the shadowy Tulgey trees with eyes of flame, burbling darkly!) "’Twas brillig, and the slithy toves did gyre and gimble in the wabe! Beware the jaws that bite, the claws that catch!"',
    idleBarks: [
      '"All mimsy were the borogoves, and the mome raths outgrabe!"',
      '"Beware the Jubjub bird, and shun the frumious Bandersnatch!"',
      '"*Whiffle-burble!* Who dares tread the Tumtum tree?"',
    ],
    options: [
      {
        label: 'Stand beneath the Tumtum tree in uffish thought',
        responseLine:
          '"*Burbles fiercely, eyes glowing amber!* Only a true hero of the Looking-Glass poem — or a keen Vorpal Blade — makes a Jabberwock step aside!"',
        moodAfter: 'Circling the Tumtum tree with snapping jaws',
      },
      {
        label: 'Draw the Vorpal Blade: "One, two! One, two! And through and through!"',
        responseLine:
          '"SNICKER-SNACK! O frabjous day! Callooh! Callay! The Jabberwock folds its great wings and bows respectfully beside the Tulgey Wood, leaving the path clear!"',
        moodAfter: 'Pacified beneath the Tumtum tree (Callooh! Callay!)',
        effect: 'pacify_jabberwock',
      },
    ],
  },
];

export function createWonderlandNarrativeState(): WonderlandNarrativeState {
  return {
    activeCharId: null,
    metCharIds: [],
    conversationCount: {},
    lastSpeakerLine:
      'Follow the White Rabbit into the Rabbit Hole, or speak directly with any character from Wonderland (1865) and Through the Looking-Glass (1871).',
    lastPlayerChoice: '',
    currentMood: 'Exploring Wonderland & Looking-Glass',
    teaPartySeatOffset: 0,
    dormouseAwakeTimer: 0,
    cheshireGrinOnly: false,
    impossibleThingsCount: 0,
    hasVorpalBlade: false,
    jabberwockPacified: false,
    rosesPaintedRed: false,
    activeSize: 'normal',
    masteredLessonIds: [],
  };
}

export function getWonderlandCharacterById(id: WonderlandCharacterId): WonderlandCharacterSpec {
  return WONDERLAND_CHARACTERS.find((c) => c.id === id) ?? WONDERLAND_CHARACTERS[0];
}

export function getWonderlandCharactersInRoom(rx: number, rz: number): WonderlandCharacterSpec[] {
  return WONDERLAND_CHARACTERS.filter((c) => c.roomCoords[0] === rx && c.roomCoords[1] === rz);
}

export interface WonderlandInteractionResult {
  character: WonderlandCharacterSpec;
  line: string;
  mood: string;
  sizeChanged?: 'small' | 'normal' | 'large';
  logSummary: string;
}

export function interactWithWonderlandCharacter(
  state: WonderlandNarrativeState,
  charId: WonderlandCharacterId,
  optionIndex?: number
): WonderlandInteractionResult {
  const spec = getWonderlandCharacterById(charId);
  state.activeCharId = charId;
  if (!state.metCharIds.includes(charId)) {
    state.metCharIds.push(charId);
  }
  const prevCount = state.conversationCount[charId] ?? 0;
  state.conversationCount[charId] = prevCount + 1;

  let line = spec.openingGreeting;
  let mood = spec.personalitySummary;
  let sizeChanged: 'small' | 'normal' | 'large' | undefined;

  if (optionIndex !== undefined && spec.options[optionIndex]) {
    const opt = spec.options[optionIndex];
    state.lastPlayerChoice = opt.label;
    mood = opt.moodAfter;

    if (opt.effect === 'shrink_mushroom') {
      sizeChanged = 'small';
      state.activeSize = 'small';
      line = opt.responseLine;
    } else if (opt.effect === 'grow_mushroom') {
      sizeChanged = 'large';
      state.activeSize = 'large';
      line = opt.responseLine;
    } else if (opt.effect === 'normal_size') {
      sizeChanged = 'normal';
      state.activeSize = 'normal';
      line = opt.responseLine;
    } else if (opt.effect === 'rotate_tea_seat') {
      state.teaPartySeatOffset = (state.teaPartySeatOffset + 1) % 3;
      line = `${opt.responseLine} (Seat shift #${state.teaPartySeatOffset + 1})`;
    } else if (opt.effect === 'wake_dormouse') {
      state.dormouseAwakeTimer = 10.0;
      line = opt.responseLine;
    } else if (opt.effect === 'fade_cheshire') {
      state.cheshireGrinOnly = !state.cheshireGrinOnly;
      line = state.cheshireGrinOnly
        ? opt.responseLine
        : '"All right — I’ll reappear bit by bit from ears to tail, since you insist on company!"';
      mood = state.cheshireGrinOnly ? 'Grin-only phantom in the branches' : 'Full Cheshire Cat purring calmly';
    } else if (opt.effect === 'believe_impossible') {
      state.impossibleThingsCount += 1;
      line = `${opt.responseLine} (Impossible things before breakfast: ${state.impossibleThingsCount}/6)`;
    } else if (opt.effect === 'grant_vorpal_blade') {
      state.hasVorpalBlade = true;
      line = opt.responseLine;
    } else if (opt.effect === 'pacify_jabberwock') {
      if (state.hasVorpalBlade) {
        state.jabberwockPacified = true;
        line = opt.responseLine;
      } else {
        line =
          '"*SNARL!* You have no Vorpal Blade yet! Visit the gentle White Knight in Room (0,1) south of the hall — he invented one for travelers!"';
        mood = 'Baring flaming eyes until you carry the Vorpal Blade';
      }
    } else {
      line = opt.responseLine;
    }
  } else {
    state.lastPlayerChoice = '';
    if (prevCount > 0) {
      line = spec.idleBarks[(prevCount - 1) % spec.idleBarks.length];
    }
  }

  state.lastSpeakerLine = line;
  state.currentMood = mood;
  return {
    character: spec,
    line,
    mood,
    sizeChanged,
    logSummary: `${spec.name}: ${line}`,
  };
}

/**
 * Pure kinematic pose evaluator shared by tests and the Three.js frame loop (zero allocations).
 */
export function computeCharacterPose(
  spec: WonderlandCharacterSpec,
  state: WonderlandNarrativeState,
  elapsedSec: number
): WonderlandPoseOutput {
  const t = elapsedSec;
  let offsetX = 0;
  let offsetY = 0;
  let offsetZ = 0;
  let yawOffset = 0;
  let bodyPitch = 0;
  let bodyRoll = 0;
  let headTilt = 0;
  let armSwing = 0;
  let legSwing = 0;
  let bodyOpacity = 1;
  const grinOpacity = 1;

  switch (spec.behavior) {
    case 'pace_watch':
      offsetY = Math.abs(Math.sin(t * 4.2)) * 0.12;
      offsetX = Math.sin(t * 1.6) * 0.42;
      yawOffset = Math.sin(t * 1.6) * 0.45;
      armSwing = Math.sin(t * 6.0) * 0.35;
      headTilt = Math.sin(t * 5.0) * 0.14;
      break;
    case 'curious_tilt':
      headTilt = Math.sin(t * 1.9) * 0.22;
      armSwing = Math.sin(t * 2.2) * 0.12;
      break;
    case 'hookah_sway':
      bodyPitch = Math.sin(t * 1.1) * 0.08;
      headTilt = Math.cos(t * 1.4) * 0.12;
      offsetY = Math.sin(t * 2.2) * 0.03;
      break;
    case 'fading_grin': {
      if (state.cheshireGrinOnly) {
        bodyOpacity = 0.05;
      } else {
        const wave = 0.5 + 0.5 * Math.cos(t * 0.95);
        bodyOpacity = Math.max(0.06, Math.min(1, wave * 1.15 - 0.1));
      }
      offsetY = Math.sin(t * 1.6) * 0.08;
      headTilt = Math.sin(t * 1.2) * 0.14;
      break;
    }
    case 'tea_fidget':
      offsetY = Math.abs(Math.sin(t * 3.1)) * 0.06;
      yawOffset = (state.teaPartySeatOffset * (Math.PI * 2)) / 3 + Math.sin(t * 1.5) * 0.18;
      armSwing = Math.sin(t * 4.5) * 0.42;
      break;
    case 'hare_twitch':
      offsetY = Math.abs(Math.sin(t * 5.2)) * 0.1;
      headTilt = Math.sin(t * 7.8) * 0.2;
      armSwing = Math.sin(t * 6.4) * 0.5;
      break;
    case 'sleepy_nod':
      if (state.dormouseAwakeTimer > 0) {
        offsetY = Math.abs(Math.sin(t * 5.0)) * 0.14;
        headTilt = Math.sin(t * 4.0) * 0.18;
      } else {
        bodyPitch = 0.28 + Math.sin(t * 1.1) * 0.18;
        offsetY = -0.05;
      }
      break;
    case 'imperious_march':
      offsetZ = Math.sin(t * 1.4) * 0.48;
      yawOffset = Math.cos(t * 1.4) > 0 ? 0 : Math.PI * 0.15;
      legSwing = Math.sin(t * 4.4) * 0.45;
      armSwing = Math.cos(t * 4.4) * 0.35;
      break;
    case 'sobbing_sway':
      bodyRoll = Math.sin(t * 1.8) * 0.12;
      bodyPitch = 0.12 + Math.abs(Math.sin(t * 2.1)) * 0.08;
      armSwing = Math.sin(t * 2.1) * 0.28;
      break;
    case 'run_in_place':
      // "Takes all the running you can do, to keep in the same place!" -> zero net XZ displacement!
      offsetX = 0;
      offsetZ = 0;
      offsetY = Math.abs(Math.sin(t * 9.5)) * 0.11;
      legSwing = Math.sin(t * 11.0) * 0.85;
      armSwing = -Math.sin(t * 11.0) * 0.72;
      bodyPitch = 0.12;
      break;
    case 'backward_fluster':
      armSwing = Math.sin(t * 5.5) * 0.45;
      bodyRoll = Math.sin(t * 2.7) * 0.1;
      headTilt = -Math.sin(t * 3.1) * 0.2;
      break;
    case 'wall_wobble':
      bodyRoll = Math.sin(t * 2.1) * 0.22;
      bodyPitch = Math.cos(t * 1.5) * 0.08;
      legSwing = Math.sin(t * 2.1) * 0.15;
      break;
    case 'twin_argue_dum':
      bodyPitch = Math.sin(t * 3.6) * 0.14;
      armSwing = Math.sin(t * 5.2) * 0.48;
      yawOffset = Math.sin(t * 2.0) * 0.15;
      break;
    case 'twin_argue_dee':
      bodyPitch = -Math.sin(t * 3.6) * 0.14;
      armSwing = -Math.sin(t * 5.2) * 0.48;
      yawOffset = -Math.sin(t * 2.0) * 0.15;
      break;
    case 'knight_tilt':
      // Slides precariously forward/sideways in the saddle and rights himself
      bodyRoll = Math.sin(t * 1.7) * 0.26;
      bodyPitch = Math.max(0, Math.sin(t * 0.85)) * 0.22;
      offsetY = Math.sin(t * 2.8) * 0.04;
      break;
    case 'tulgey_prowl':
      if (state.jabberwockPacified) {
        bodyPitch = 0.35;
        offsetY = -0.15;
        headTilt = Math.sin(t * 1.0) * 0.08;
      } else {
        offsetX = Math.sin(t * 1.2) * 0.55;
        offsetY = Math.abs(Math.sin(t * 3.0)) * 0.14;
        bodyPitch = Math.sin(t * 3.0) * 0.12;
        armSwing = Math.sin(t * 4.2) * 0.55;
      }
      break;
  }

  return {
    offsetX,
    offsetY,
    offsetZ,
    yawOffset,
    bodyPitch,
    bodyRoll,
    headTilt,
    armSwing,
    legSwing,
    bodyOpacity,
    grinOpacity,
  };
}
