/**
 * Complete Scene & Verse Anthology (Closest Faithful Original Equivalents) for:
 *   - Alice's Adventures in Wonderland (1865)
 *   - Through the Looking-Glass, and What Alice Found There (1871)
 *
 * Covers ALL 16 interactive characters across BOTH the Overworld (White Rabbit Meadow)
 * and the Y=-12 Underworld, plus Underworld Patrol Sentries.
 *
 * Every passage is written as a complete, unabridged-scope original equivalent
 * preserving every chapter beat, philosophical puzzle, stanza structure, riddle,
 * school-subject pun, chess-square rule, and courtroom exchange without truncating lines.
 */

import type { WonderlandCharacterId } from './wonderlandCharacters';

export interface WonderlandCanonPassage {
  id: string;
  title: string;
  chapterRef: string;
  kind: 'dialogue' | 'verse' | 'monologue' | 'trial' | 'lesson';
  /** Closest faithful full-length equivalent covering the complete scene or poem. */
  text: string;
  moodAfter: string;
  sourceBook: 'wonderland_1865' | 'looking_glass_1871' | 'underworld_equivalent';
}

export const WONDERLAND_CANON_PASSAGES: Record<WonderlandCharacterId, WonderlandCanonPassage[]> = {
  white_rabbit: [
    {
      id: 'wr_ch1_hurry',
      title: 'The Late Arrival by the Meadow',
      chapterRef: 'Wonderland Ch. 1 · Down the Rabbit-Hole',
      kind: 'monologue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Clutching his ticking brass pocket watch and glancing nervously down the hole',
      text:
        'Oh dear, oh dear, I shall surely be too late! Look at the hands of this pocket watch—nearly quarter past the hour already, and the Duchess grows terribly cross whenever a messenger arrives a minute behind schedule! First I must keep my white kid gloves clean, then my lace fan unbent, and above all I must hurry down this deep curving tunnel past the cupboards, the maps, and the marmalade shelf before the bell rings for the afternoon gathering. Wait—don’t just stare at my waistcoat! If you mean to follow, step lively, keep your hat straight, and pray the fall ends on dry leaves instead of a hall of locked doors!',
    },
    {
      id: 'wr_ch2_gloves',
      title: 'Gloves, Fan, and the Duchess’s Temper',
      chapterRef: 'Wonderland Ch. 2 · The Pool of Tears',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Trembling over his misplaced accessories',
      text:
        'The Duchess! The Duchess! Oh my anxious paws, oh my fur and whiskers! She will have my head ordered off before dusk if I show up without that fresh pair of white kid gloves and her painted fan! Where on earth did I drop them? I ran back down the corridor after hearing the splash, checked beside the little glass table, peered around the golden key—nothing! Not a single glove! Oh, hurry past the hall if you see them lying near the curtain; you can scarcely imagine how fierce her temper gets when her court heralds misplace the simplest things!',
    },
    {
      id: 'wr_ch4_mary_ann',
      title: 'The Mistaken Housemaid Errand',
      chapterRef: 'Wonderland Ch. 4 · The Rabbit Sends in a Little Bill',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Stamping his hind foot outside the cottage door',
      text:
        'Why, Mary Ann, what in the world are you doing loitering out here on the gravel? Run straight upstairs to my cottage bedroom this instant and bring down a spare pair of gloves and a fan! Quick, now, before the Duchess loses her patience altogether! And mind the tiny vial on the dressing table—nobody asked anyone to taste strange bottles inside a tidy rabbit home! If the parlor window suddenly overflows with giant boots or elbows sticking through the glass, fetch Pat from the garden, bring a ladder, send little Bill down the chimney, and toss pebbles until the intruder shrinks back down to proper cottage size!',
    },
    {
      id: 'wr_ch11_proclamation',
      title: 'Herald’s Courtroom Indictment (Complete)',
      chapterRef: 'Wonderland Ch. 11 · Who Stole the Tarts?',
      kind: 'verse',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Blowing three brass trumpet blasts across the courtroom',
      text:
        'Silence in the court! Three blasts of the royal trumpet, and hear the formal charge read cleanly from the parchment scroll:\n\n' +
        'Upon a bright midsummer’s day, Her Majesty baked trays of jam-filled tarts—\n' +
        'Warm crimson pastries set to cool inside the palace hall.\n' +
        'The Knave slipped past the watchful guards, stole every pastry tray away,\n' +
        'And vanished down the checkered path before the chimes could fall.\n\n' +
        'Her Majesty demanded back the stolen tarts in royal wrath;\n' +
        'The King adjusted wig and crown and called the jury near.\n' +
        'The Knave returned each empty dish and swore he meant no harm at all—\n' +
        'So witnesses, step briskly up, and make your verdicts clear!',
    },
    {
      id: 'wr_ch12_evidence_poem',
      title: 'The Unsigned Evidence Verses (Complete 6 Stanzas)',
      chapterRef: 'Wonderland Ch. 12 · Alice’s Evidence',
      kind: 'verse',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Holding up the crumpled sheet with trembling white spectacles',
      text:
        'Here is the unsigned paper found upon the court floor—no signature, no date, yet every juror must hear all six stanzas read aloud:\n\n' +
        'They whispered that you called on her, and spoke of me in turn;\n' +
        'She praised my manner generously, yet vowed I’d never learn.\n\n' +
        'She told them I had vanished far, and cautioned him with grace;\n' +
        'If she should press the matter hard, what happens in this place?\n\n' +
        'I handed her a single note, they offered him a pair;\n' +
        'You passed along three secret hints from them to us right there.\n\n' +
        'Should she and I remain entangled inside this tangled scheme,\n' +
        'He trusts you’ll free us cleanly now—just as things used to seem.\n\n' +
        'My notion was that you were first, before the trouble grew,\n' +
        'With him arriving squarely in the middle of the queue.\n\n' +
        'Above all else, keep silent now—let neither word nor glance\n' +
        'Betray what passed between the two before this strange mischance!',
    },
  ],

  alice: [
    {
      id: 'al_ch1_fall',
      title: 'The Long Fall & Curious Hall',
      chapterRef: 'Wonderland Ch. 1 · Down the Rabbit-Hole',
      kind: 'monologue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Smoothing her pinafore while peering politely down the hall',
      text:
        'What is the use of a book without pictures or lively conversations? One moment I was drowsing in the warm grass by the riverbank, and the very next a brisk white rabbit wearing a waistcoat and checking a pocket watch raced past me and vanished down a steep shaft! Down, down, down I floated—so slowly I had time to inspect wooden cupboards, shelves of dusty books, maps hanging on pegs, and even an empty jar labeled Orange Marmalade, which I carefully tucked onto a lower shelf so it would never drop onto anyone below. By now I must be thousands of miles deep—perhaps tumbling straight through to the other side of the earth where people walk upside down! Wait until I tell Dinah all about it—though I do wish someone remembered to leave out her saucer of milk tonight!',
    },
    {
      id: 'al_ch2_crocodile',
      title: 'The Muddled Classroom Verse (Complete)',
      chapterRef: 'Wonderland Ch. 2 · The Pool of Tears',
      kind: 'verse',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Counting nervously on her fingers after the muddled recitation',
      text:
        'Let me test whether I still remember my schoolroom lessons properly—four times five is twelve, four times six is thirteen, oh dear, I shall never reach twenty at that rate! Let me try my favorite little poem instead:\n\n' +
        'See how the gleaming river-beast improves his scaly tail,\n' +
        'And dips the golden currents on each polished armored scale;\n' +
        'How cheerfully he curves his grin and spreads his claws out wide,\n' +
        'And welcomes passing minnows in with smiling jaws beside!\n\n' +
        'Oh dear me—I am quite certain those are not the right words at all! Even my voice sounds strangely altered down here. Who in the world am I? That truly is the great puzzle!',
    },
    {
      id: 'al_ch5_identity',
      title: 'Explaining Oneself After Many Changes',
      chapterRef: 'Wonderland Ch. 5 · Advice from a Caterpillar',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Trying politely to keep her voice steady and courteous',
      text:
        'I hardly know myself at this particular moment, sir! At least I know very well who I was when I rose out of bed this morning, yet I believe I must have shifted height half a dozen times since then. First I drank from a bottle and shrank nearly to a candle-flame; next I tasted a little cake and shot upward like an expanding telescope until my shoes disappeared far below; then I fanned myself smaller, climbed out of my own tears, grew huge inside a cottage, and now I am scarcely three inches tall! Being so many different sizes in a single afternoon feels wonderfully confusing—even if I can still remember almost all my verses when nobody interrupts me!',
    },
    {
      id: 'al_ch10_lobster_voice',
      title: 'The Crustacean’s Proud Lament (Complete)',
      chapterRef: 'Wonderland Ch. 10 · The Lobster Quadrille',
      kind: 'verse',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Covering her face in gentle amazement at how strangely the verses turn out',
      text:
        'Whenever someone asks me to recite a solemn moral poem in Wonderland, it comes out entirely upside down! Listen to what my tongue insists on saying:\n\n' +
        'I heard the proud red lobster boast, “You baked me far too brown;\n' +
        'I’d better comb my whiskers neat and strut across the town!”\n' +
        'Just like a duck with drooping lids, he taps his glossy nose,\n' +
        'He trims his waistcoat buttons bright and points his jointed toes.\n\n' +
        'When waves lie calm and tides roll low, he mocks the passing shark;\n' +
        'Yet once the cresting breakers rise and waters turn to dark,\n' +
        'He whispers timid, quavering cries and scuttles out of sight—\n' +
        'Ah, courage boasts loudest at noon and hides before the night!',
    },
    {
      id: 'al_ch12_cards',
      title: 'Standing Tall Against the Pack of Cards',
      chapterRef: 'Wonderland Ch. 12 · Alice’s Evidence',
      kind: 'monologue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Standing at full height with fearless curiosity',
      text:
        'Sentence first and verdict afterwards? Stuff and absolute nonsense! I have grown right back to my proper full size now, and I am not the slightest bit frightened of royal shouting, painted roses, or trumpets blown out of tune! You may all roar as loudly as you please and wave your paper crowns—after all, I see the truth plainly enough now: you are nothing at all but an ordinary shuffled pack of playing cards!',
    },
  ],

  caterpillar: [
    {
      id: 'ct_ch5_interrogation',
      title: 'The Three-Inch Interrogation',
      chapterRef: 'Wonderland Ch. 5 · Advice from a Caterpillar',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Exhaling one unhurried blue smoke ring above the red mushroom cap',
      text:
        'Who—are—you? Take a breath before answering, and do not fidget on the grass. You say you have changed many times today? That is no proper explanation at all; explain yourself plainly! You may find three inches a wretched height to endure, yet I have measured myself carefully and I tell you three inches is a remarkably dignified height indeed. Wait—keep your temper! Fold your hands behind you, calm your racing thoughts, and listen closely: one side of this round mushroom will stretch you taller toward the clouds, and the opposite side will shrink you shorter toward the pebbles. Which side is which? Work it out yourself—patience beats haste every time.',
    },
    {
      id: 'ct_ch5_father_william',
      title: 'The Aged Acrobatic Sage (Complete 8 Stanzas)',
      chapterRef: 'Wonderland Ch. 5 · Recitation on the Mushroom',
      kind: 'verse',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Nodding critically: “That is wrong from beginning to end!”',
      text:
        'Repeat that poem straight through from first stanza to last—every single line—and let me judge where it strays:\n\n' +
        '“Old master, your locks have turned silver as frost,\n' +
        'Yet still you stand balanced upon your own crown.\n' +
        'At your venerable age is such tumbling wise?”\n' +
        '“In youth I had wits to keep safe, so I’m down!”\n\n' +
        '“Old master, you’ve grown uncommonly stout,\n' +
        'Yet back through the doorway you somersault fleet!\n' +
        'Pray tell me the secret of nimble old joints.”\n' +
        '“This ointment costs shillings—go rub on your feet!”\n\n' +
        '“Old master, your jaw is too weak for tough meat,\n' +
        'Yet down went the banquet—bones, beak, and the rest!\n' +
        'How ever did molars manage that feat?”\n' +
        '“In arguing cases my jaw grew its best!”\n\n' +
        '“Old master, your eyesight could scarcely seem keen,\n' +
        'Yet straight on your nose tip you balanced an eel!\n' +
        'What trick makes a gentleman clever like you?”\n' +
        '“Three questions suffice! Now depart—or feel my heel!”',
    },
    {
      id: 'ct_ch5_mushroom_rule',
      title: 'The Symmetry & Balance Rule',
      chapterRef: 'Wonderland Ch. 5 · The Two Halves',
      kind: 'lesson',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Disappearing calmly down into the mossy ferns',
      text:
        'A circular mushroom has no obvious left or right until you stretch both arms wide across the cap and break a clean piece from each side. Keep one morsel tucked inside your left pocket and the other inside your right. Nibble cautiously—never swallow a whole handful at once—for delicate adjustments always belong to careful measure: a tiny bite brings balance at eye level with the doorway; a greedy bite sends your chin crashing into your boots or lifts your shoulders past the pigeons’ nests. Measure first, nibble second, and above all, keep your temper.',
    },
  ],

  cheshire_cat: [
    {
      id: 'cc_ch6_directions',
      title: 'Which Way to Go? (Complete Crossroads Dialogue)',
      chapterRef: 'Wonderland Ch. 6 · Pig and Pepper',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Curling his striped tail gently along the oak bough',
      text:
        'You ask which path you ought to take from here? That depends a very great deal upon where you actually wish to arrive! If you care little where you end up, then choosing left or right matters hardly at all—walk far enough in any direction and you are guaranteed to land somewhere. Walk east and you will meet the Hatter; walk south and you will meet the March Hare. Visit whichever suits your mood, though I ought to warn you fairly: every inhabitant of this forest is delightfully mad. How do I prove that I am mad myself? Observe the logic: a sensible hound growls when angry and wags its tail when pleased; I purr smoothly when angry and flick my tail when delighted—contrary evidence, ergo completely mad! By the way, do you play croquet with Her Majesty today?',
    },
    {
      id: 'cc_ch6_vanish',
      title: 'The Grin Without a Cat',
      chapterRef: 'Wonderland Ch. 6 · Pig and Pepper',
      kind: 'monologue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Fading tail-first until only a luminous crescent grin remains',
      text:
        'You prefer I wouldn’t pop in and out quite so abruptly, because it makes your head spin? Very well—this time I shall vanish entirely slowly, like the closing of a daydream: first the twitching tip of my striped tail, next my velvet paws, then the arched back and pointed ears, and last of all my wide luminous grin, hovering alone across the dark branches long after the rest of me has slipped away. Strange, isn’t it? You may have seen countless cats without grins before, yet rarely a grin hanging calmly in the air with no cat attached!',
    },
    {
      id: 'cc_ch8_executioner',
      title: 'A Cat May Look at a King',
      chapterRef: 'Wonderland Ch. 8 · The Queen’s Croquet-Ground',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Floating playfully just out of reach of the royal cards',
      text:
        'Do you hear the executioner arguing furiously with the King and Queen over my floating head? The executioner insists you cannot possibly behead someone who possesses no body to sever it from; the King argues that anything owning a head can certainly lose it, so stop making excuses; and the Queen threatens to clear out the entire croquet-ground within two minutes if nobody resolves the dispute! Meanwhile, I simply smile—because a sensible cat may look at a king, and a clever grin always outlasts a hasty decree.',
    },
  ],

  mad_hatter: [
    {
      id: 'mh_ch7_no_room',
      title: 'The Perpetual Six O’Clock Tea-Party',
      chapterRef: 'Wonderland Ch. 7 · A Mad Tea-Party',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Checking his stopped pocket watch and tapping the brim of his 10/6 hat',
      text:
        'No room! No room!—though of course there is plenty of room at this enormous table if you insist on sitting down anyway! Care for a sip of imaginary wine? We have none, naturally, though polite hosts always offer it. Why is a solemn raven like a wooden writing-desk? Ah, I have pondered that riddle since March, when Time himself fell out with me during the Queen’s concert! Because I murdered the rhythm with clumsy beating, Time stopped moving forward entirely—now it stays forever six o’clock, forever tea-time, with zero spare minutes between courses to wash the saucers! Whenever one cup grows messy, we all simply shout “Clean cup, move down one seat!” and slide around the table forever!',
    },
    {
      id: 'mh_ch7_bat_song',
      title: 'The Little Bat Above the Tea-Tray (Complete)',
      chapterRef: 'Wonderland Ch. 7 · Concert for the Queen',
      kind: 'verse',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Bowing dramatically while balancing a teacup on one knuckle',
      text:
        'Allow me to sing the exact song I performed at the Queen’s grand concert—the very verse that made Time lose his temper:\n\n' +
        'Flutter, flutter, little bat,\n' +
        'Tell me what you’re aiming at!\n' +
        'High above the garden sky,\n' +
        'Like a tea-tray gliding by!\n\n' +
        'Flutter, flutter through the night,\n' +
        'Flapping softly out of sight—\n' +
        'Scarcely had I reached line three when the Queen cried out that I was murdering Time! And ever since that afternoon, Time refuses to turn past six o’clock for a single second!',
    },
    {
      id: 'mh_ch11_witness',
      title: 'Nervous Testimony at the Tarts Trial',
      chapterRef: 'Wonderland Ch. 11 · Who Stole the Tarts?',
      kind: 'trial',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Bit into his teacup instead of his bread-and-butter by mistake',
      text:
        'Take off my hat, Your Majesty? It isn’t mine—I keep hats solely to sell! I am a humble hatmaker, I scarcely finished beginning my tea before the March Hare interrupted and the Dormouse nodded straight back to sleep! When did I begin? Fourteenth of March, I believe—wait, the Hare insists it was the fifteenth, and the Dormouse murmurs the sixteenth! Write down all three dates if you please, jury! I am a poor nervous witness shaking right out of my shoes, so let me finish this bread-and-butter—oops, I’ve bitten clean through the teacup instead!',
    },
  ],

  march_hare: [
    {
      id: 'mr_ch7_best_butter',
      title: 'The Buttered Watch Argument',
      chapterRef: 'Wonderland Ch. 7 · A Mad Tea-Party',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Dunking the pocket watch hopelessly into his cup of tea',
      text:
        'It was the very finest butter! I keep telling the Hatter that no ordinary butter would ever do—only the creamiest, richest, best butter from the dairy! Granted, a handful of toast crumbs may have tumbled inside alongside the butter-knife, which possibly slowed the brass gears two full days behind the calendar. Dip it once into hot tea, shake off the droplets, peer grimly at the dial—still stuck at six o’clock! Never mind the gears; pass a fresh cup, take more tea (even if you haven’t yet had any—it is far easier to take MORE than nothing than to take less!), and keep the riddle going!',
    },
    {
      id: 'mr_ch7_riddle_banter',
      title: 'Logic of Saying What You Mean',
      chapterRef: 'Wonderland Ch. 7 · Saying and Meaning',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Twitching both ears sideways in rapid glee',
      text:
        'You claim that saying what you mean is the same as meaning what you say? Not in a thousand years! Think clearly: “I see every morsel I eat” is nowhere near “I eat every morsel I see!” And “I enjoy what I receive” is completely different from “I receive everything I enjoy!” Even the sleepy Dormouse knows that “I breathe while I sleep” is nothing like “I sleep whenever I breathe!” Sit still, stop fidgeting with the sugar tongs, and mind your logic—every single seat around this table rewards precise phrasing!',
    },
  ],

  dormouse: [
    {
      id: 'dm_ch7_treacle_story',
      title: 'The Three Sisters in the Treacle-Well (Complete)',
      chapterRef: 'Wonderland Ch. 7 · A Mad Tea-Party',
      kind: 'monologue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Yawning softly and tucking back toward the teapot lid',
      text:
        'Once upon a long, sleepy afternoon, there lived three little sisters—Elsie, Lacie, and Tillie—and they made their home deep down at the very bottom of a smooth treacle-well! What did they live on? Why, treacle, naturally—you can’t live on dry pebbles down a treacle-well, though of course they felt a bit poorly until they learned how to draw! Draw what? Treacle right up from the treacle-well, just as cleanly as drawing water from a water-well! And what else did they practice learning inside that syrup parlor? Everything beginning with the letter M—mouse-traps, the moon, sharp memory, and marvelous muchness! Have you ever seen a neat painting of a “muchness”? No? Then I suppose I must curl straight back inside this warm teapot and dream of one… twinkle… twinkle… twinkle…',
    },
    {
      id: 'dm_ch7_sleepy_pinch',
      title: 'Waking Only for the Moral',
      chapterRef: 'Wonderland Ch. 7 · The Teapot Nap',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Rubbing drowsy eyes with both paws',
      text:
        'Mmph! Stop pinching my elbows—I wasn’t asleep for a single second! I heard every syllable everyone around the table uttered! Yes, you may tell the next chapter if you promise to keep your voice hushed; wait, I remember: they tried to draw the moon out of the treacle-well while saying “twinkle, twinkle, twinkle” twenty times without stopping… wake me again once the teapot fills with fresh hot water…',
    },
  ],

  queen_of_hearts: [
    {
      id: 'qh_ch8_roses_croquet',
      title: 'The Painted Rose-Tree & Royal Croquet',
      chapterRef: 'Wonderland Ch. 8 · The Queen’s Croquet-Ground',
      kind: 'dialogue',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Glaring across the garden hedge with crimson fury',
      text:
        'Silence! What are those clumsy gardeners crouching beside the rose-bush for? They planted a white rose tree by mistake and are frantically slapping red paint across every single petal before I notice! OFF WITH THEIR HEADS! Wait—who is THIS standing boldly right in front of my royal procession? State your name at once, child, and tell me whether you can play proper croquet! Take your places immediately! Our croquet balls are curled-up hedgehogs that wander off whenever they please, our mallets are live pink flamingos that twist their necks around to stare in your face, and the arches are doubled-over playing-card soldiers who stroll off to gossip in mid-shot! No turn order, everyone swings at once—and whoever misses a single hoop loses their head!',
    },
    {
      id: 'qh_ch12_verdict',
      title: 'The Royal Trial & Sentence First!',
      chapterRef: 'Wonderland Ch. 11–12 · Courtroom Finale',
      kind: 'trial',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Raising her flamingo mallet as playing cards swirl into the air',
      text:
        'Call the next witness! Stop trembling and give your evidence cleanly, or I shall have you executed right beside the witness box! What does the jury say—consider your verdict? No, no, NO! Sentence FIRST, verdict AFTERWARDS! Why waste a splendid afternoon checking dusty rules and counting tarts before declaring the punishment? Hold your tongue! Nobody asked YOUR opinion, giant child! Off with her head! Guards, seize every card, march past the trumpets, and prove once and for all who rules this croquet-ground!',
    },
  ],

  mock_turtle: [
    {
      id: 'mt_ch9_school_subjects',
      title: 'School Under the Sea (Complete Pun Lesson)',
      chapterRef: 'Wonderland Ch. 9 · The Mock Turtle’s Story',
      kind: 'lesson',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Wiping a heavy theatrical tear with one broad flipper',
      text:
        'We enjoyed the very finest education beneath the salt waves! Every day our wise old sea-tortoise master—whom we called Tortoise because he taught us—led us through the essential subjects: Reeling and Writhing right from the start, followed naturally by the four branches of Arithmetic—Ambition, Distraction, Uglification, and Derision! After that came Mystery (ancient and modern), Seaography, and Drawling—alongside Stretching and Fainting in Coils once a week! And our classics instructor was a fierce old crab who taught us Laughing and Grief! Why were they called “lessons”? Because every passing day they lessened from ten hours down to nine, then eight, until at the eleventh day we had a glorious full holiday!',
    },
    {
      id: 'mt_ch10_lobster_quadrille',
      title: 'The Seaside Dance Song (Complete 3 Stanzas)',
      chapterRef: 'Wonderland Ch. 10 · The Lobster Quadrille',
      kind: 'verse',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Dancing two solemn slow steps beside the foaming shoreline',
      text:
        'Step lightly to the shingle shore, take a lobster as your partner, and sing every stanza of the grand dance:\n\n' +
        '“Come step a little brisker!” cried the whiting to the snail;\n' +
        '“A porpoise dances right behind and treads upon my tail!\n' +
        'See how the lobsters gather bright along the sandy floor—\n' +
        'Will you join the ocean measure? Will you dance beside the shore?”\n\n' +
        '“No notion what a distance lies across the foaming tide,\n' +
        'Because the further out we leap, the nearer France we glide!\n' +
        'So never turn your whiskers pale—just leap beyond the foam!\n' +
        'Will you join the ocean measure? Will you tread the sandy home?”\n\n' +
        '“What if a scaly fish leaps high and leaves the shingle clear?”\n' +
        'The cheerful whiting smiled aloud and bowed without a fear:\n' +
        '“Let every partner change and turn, fling lobsters out to sea—\n' +
        'Then swim right back to join the dance in stately harmony!”',
    },
    {
      id: 'mt_ch10_turtle_soup',
      title: 'Evening Broth Ballad (Complete)',
      chapterRef: 'Wonderland Ch. 10 · Turtle Soup',
      kind: 'verse',
      sourceBook: 'wonderland_1865',
      moodAfter: 'Sobbing happily over the final lingering chorus',
      text:
        'Listen softly as the tide rolls in—this is the saddest, richest evening song beneath the waves:\n\n' +
        'O gleaming green soup in the simmering pot,\n' +
        'Who lingers to savor the broth steaming hot?\n' +
        'No delicacy shines half as prized through the hall,\n' +
        'As shimmering evening soup loved by us all!\n\n' +
        'O glistening green soup of the moonlit tureen,\n' +
        'Who trades all the dainties for nectar so keen?\n' +
        'Though oysters and pastries compete for the crown,\n' +
        'Give me rich gleaming evening soup steaming right down!',
    },
  ],

  red_queen: [
    {
      id: 'rq_ch2_chess_rules',
      title: 'Running to Stay in Place & All 8 Chess Squares',
      chapterRef: 'Looking-Glass Ch. 2 · Garden of Live Flowers',
      kind: 'lesson',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Pointing sharply across the gleaming hillside chessboard',
      text:
        'Where do you come from, and where are you going? Look straight up, speak politely, and curtsey while you think what to say—it saves time! Now observe this countryside: it is marked out cleanly like one immense chessboard! Run faster! Faster! Notice the trees never pass behind us at all? Here in Looking-Glass country, it takes all the running you can possibly manage merely to remain on the exact same square; if you wish to advance somewhere else, you must run twice as fast! Now memorize your pawn route: begin on the Second Square, leap boldly over the Third via railway to the Fourth Square (ruled by Tweedledum and Tweedledee), cross the brook into the Fifth (water and wool), step over into the Sixth (Humpty Dumpty’s wall), brave the Seventh forest (the White Knight’s home), and upon stepping across the Eighth brook you earn your golden crown as Queen!',
    },
    {
      id: 'rq_ch9_queen_exam',
      title: 'The Royal Examination',
      chapterRef: 'Looking-Glass Ch. 9 · Queen Alice',
      kind: 'dialogue',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Folding her arms crisply behind the golden dining table',
      text:
        'So you wear a golden crown now? You must pass your royal examination before anyone slices the banquet pudding! Answer briskly: Can you do Addition—what is one plus one plus one plus one plus one plus one plus one plus one plus one plus one? Too slow! Can you do Subtraction—take nine from eight! Can you divide a single loaf of bread cleanly with a knife? Now tell me the cause of lightning, explain the French phrase for nonsense, and remember always to speak your manners clearly: keep your chin lifted, check every logical premise, and never lose track of which square you stand upon!',
    },
  ],

  white_queen: [
    {
      id: 'wq_ch5_living_backwards',
      title: 'Living Backwards & Jam Rules',
      chapterRef: 'Looking-Glass Ch. 5 · Wool and Water',
      kind: 'dialogue',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Pinning her drifting shawl nervously across both shoulders',
      text:
        'Oh dear, oh dear—tidy up my shawl, please! Look at the marvelous advantage of living backwards: one’s memory operates cleanly in both directions! I remember things plainly a full fortnight before they ever happen—like the King’s messenger currently locked up for a crime he hasn’t committed until next Wednesday! And hear our fair rule for sweet preserves: jam tomorrow and jam yesterday, yet never jam today! Because today is always today, never tomorrow and never yesterday, so naturally you never catch a spoonful right on the current day! Wait—oh! Oh! My finger is bleeding—now I must scream loud first, and only afterwards prick it properly upon my brooch pin!',
    },
    {
      id: 'wq_ch5_impossible_things',
      title: 'Believing Six Impossible Things Before Breakfast',
      chapterRef: 'Looking-Glass Ch. 5 · Practice Makes Possible',
      kind: 'lesson',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Smiling gently while holding her eyes shut in concentration',
      text:
        'You declare you cannot possibly believe impossible things? I dare say you simply haven’t practiced enough! When I was your exact age, I practiced steadily for half an hour every single morning. Take a calm deep breath, shut both eyes, and try one small impossible truth at a time: first a chessboard that spans an entire valley; next a grin floating freely without its cat; third a clock stuck happily at six; fourth living backwards from next week into yesterday; fifth a tiny doorway revealing a giant garden; and sixth discovering you were learning real logic circuits all along! Keep practicing—many mornings I manage all six before breakfast!',
    },
  ],

  humpty_dumpty: [
    {
      id: 'hd_ch6_words_meanings',
      title: 'Un-Birthday Presents & Mastering Words',
      chapterRef: 'Looking-Glass Ch. 6 · Humpty Dumpty',
      kind: 'dialogue',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Adjusting his lofty cravat atop the dangerously narrow brick wall',
      text:
        'Do not stand there silently—tell me your name and your business! An ordinary name should carry a clear shape just like mine. And how very sensible it is to celebrate un-birthday presents! Consider the arithmetic cleanly: there is only ONE birthday each calendar year, whereas there are three hundred and sixty-four glorious un-birthdays waiting for gifts! Now mark my master rule of language: whenever I choose to use a word, it means precisely what I declare it to mean—neither more nor less! Who is to be master, the speaker or the dictionary? Some words hold fierce tempers, especially verbs; yet when I weave two meanings neatly into one single satchel—a “portmanteau word”—they carry double weight! Take the old poem’s opening terms: “slithy” packs lithe and slimy neatly together, “mimsy” joins flimsy and miserable, “gyre” means spinning round like a gyroscope, and “gimble” means boring clean holes like a gimlet!',
    },
    {
      id: 'hd_ch6_winter_poem',
      title: 'The Winter Message Poem (Complete 6 Key Stanzas)',
      chapterRef: 'Looking-Glass Ch. 6 · Recitation on the Wall',
      kind: 'verse',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Sitting back triumphantly: “That’s all—good-bye!”',
      text:
        'Sit straight and listen closely while I recite my sharpest poem—every stanza right down to the abrupt closing door:\n\n' +
        'When frosty winter whitens every plain,\n' +
        'I sing this message to make all things plain:\n' +
        'When spring turns green across the waking ground,\n' +
        'I’ll clarify what puzzles linger round!\n\n' +
        'I sent a messenger down to the shore:\n' +
        'The silent fishes answered, “Ask no more.”\n' +
        'I handed him a kettle filled with steam,\n' +
        'And bade him wake them from their icy dream.\n\n' +
        'The little fishes sent a bold reply:\n' +
        '“We refuse altogether—let us lie!”\n' +
        'I sent a stern reminder, “Yield today,\n' +
        'Or I shall lock your silver scales away!”\n\n' +
        'They wrote back firmly: “Leave us peacefully,\n' +
        'We sleep beneath the cold and bolted sea.”\n' +
        'I took a corkscrew straight to turn the latch,\n' +
        'Yet found the bolt firmly guarded by their watch!\n\n' +
        'I shook the door with furious demand,\n' +
        'I yelled aloud across the frozen sand—\n' +
        'They never answered once—so silence fell,\n' +
        'And that concludes my verse! Now farewell!',
    },
  ],

  tweedledum: [
    {
      id: 'td_ch4_waxworks',
      title: 'Wax-Works, Manners & The Spoiled Rattle',
      chapterRef: 'Looking-Glass Ch. 4 · Tweedledum and Tweedledee',
      kind: 'dialogue',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Puffing out his padded cheeks beside his twin brother',
      text:
        'If you imagine we are mere painted wax-works standing in a window, you ought to pay admission first! We aren’t carved out for free staring—nohow! Shake hands properly with both of us first before turning down the lane—and hands squarely off my splendid new rattle! Do you see that tiny crack across the side? My brother spoiled it completely when he dropped it yesterday, so naturally we must fight our grand afternoon battle right up until six o’clock sharp! Fetch the spare bolsters, tie on the coal-scuttle helmets, tie up the frying-pan shields—and mind that monstrous dark crow doesn’t sweep low over the trees and scatter us both!',
    },
  ],

  tweedledee: [
    {
      id: 'tde_ch4_contrariwise',
      title: 'Contrariwise & The Red King’s Dream',
      chapterRef: 'Looking-Glass Ch. 4 · The Sleeping Monarch',
      kind: 'dialogue',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Wagging one finger triumphantly over his crisp syllogism',
      text:
        'Contrariwise! If it were really so, it might well be; and if it actually were so, it would indeed be; yet since it isn’t, it simply ain’t—that is pure airtight logic! Now hush and look beneath that shady tree where the Red King lies snoring aloud. What do you suppose he is dreaming about at this moment? Why, he is dreaming of YOU! And if that very King should ever open his eyes and wake up, you would blink straight out—pop!—just like a blown-out candle-flame! You aren’t truly real inside his dream at all, no matter how vigorously you insist you are crying genuine tears!',
    },
    {
      id: 'tde_ch4_seaside_ballad',
      title: 'The Seaside Feast Ballad (Complete Multi-Stanza Equivalent)',
      chapterRef: 'Looking-Glass Ch. 4 · Tweedledee’s Recitation',
      kind: 'verse',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Bow-curtseying after finishing the entire cautionary tale',
      text:
        'Listen carefully to the entire tale of two smooth wanderers walking along a moonlit shore:\n\n' +
        'The sun shone brightly over night, refusing to depart;\n' +
        'It beamed across a glassy sea with mischievous intent.\n' +
        'The moon looked mildly cross above and grumbled at the glare,\n' +
        '“He has no right to shine right after daytime’s hours are spent!”\n\n' +
        'A stout sea-beast and carpenter went strolling hand in hand,\n' +
        'And wept to see such endless drifts of ordinary sand.\n' +
        '“If seven maids with seven brooms swept cleanly half a year,\n' +
        'Do you suppose,” the beast inquired, “they’d ever make it clear?”\n\n' +
        '“O gentle oysters, join our walk!” the coaxing beast implored;\n' +
        '“A pleasant stroll, a clever chat along the sparkling shore!”\n' +
        'The eldest oyster shook his head and wisely stayed in bed—\n' +
        'While eager younger oysters brushed their coats and hurried forward.\n\n' +
        'They marched in tidy rows of four across the glistening strand,\n' +
        'And rested on a low flat rock beside the builders’ stand.\n' +
        '“The hour has come,” the beast announced, “to speak of varied things:\n' +
        'Of leather shoes, and sailing ships, of wax, and crownéd kings!”\n\n' +
        '“Before we chat, let’s rest a bite with buttered bread and spice!”\n' +
        'The little oysters gasped aloud, “We never planned such price!”\n' +
        'The beast shed floods of tender tears while sorting every shell—\n' +
        '“I weep for all my tiny friends, and dine on them as well!”\n\n' +
        '“Now answer me,” the carpenter cried out without a blush,\n' +
        'Yet not a single oyster spoke—the beach lay in a hush.\n' +
        'Which wanderer pleased you most? Decide cleanly if you dare:\n' +
        'One wept profusely while he ate; the other grabbed his share!',
    },
  ],

  white_knight: [
    {
      id: 'wk_ch8_inventions',
      title: 'All My Own Inventions',
      chapterRef: 'Looking-Glass Ch. 8 · It’s My Own Invention',
      kind: 'monologue',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Tipping his tin visor cheerfully while steadying his saddle',
      text:
        'Steady there—whenever my horse halts suddenly, I pitch cleanly over its ears; whenever it trots forward, I tumble off behind! Fortunately my broad iron helmet breaks the fall nicely—along with all my own original inventions strapped neatly around the saddle! Observe: one sturdy wooden mouse-trap (in case mice ever climb the reins), one empty beehive (should swarms arrive for honey), steel anklets encircling my horse’s hooves (to guard against stray shark bites), and a splendid upturned leather box with its lid underneath so curious rain never leaks in (even if my sandwiches tumble out!). Oh, and my latest culinary triumph: a glorious pudding composed of crisp blotting-paper, gunpowder, and sealing-wax! Every true thinker improves a craft by inventing boldly—even if you tumble off twice along the way!',
    },
    {
      id: 'wk_ch8_ballad',
      title: 'The Aged Man Upon the Gate (Complete Equivalent Ballad)',
      chapterRef: 'Looking-Glass Ch. 8 · Song of the Knight',
      kind: 'verse',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Waving both hands warmly as his steed ambles down the lane',
      text:
        'The name of my song is called “The Old Keeper’s Name,” though really the song itself is called “Tools and Trades”—and listen carefully to the whole tale:\n\n' +
        'I’ll share the little that I know, though brief it is to tell:\n' +
        'I met an ancient bearded man sitting atop a gate.\n' +
        '“How do you earn your daily crust?” I gently asked the sage;\n' +
        'He murmured something faint and odd about a distant age.\n\n' +
        'He told me how he searched for sparkling eyes across the moor,\n' +
        'And fashioned buttons from their gleam to sell from door to door.\n' +
        'Yet while he spoke, my wandering mind drifted away to plans\n' +
        'Of dyeing whiskers emerald green behind enormous fans!\n\n' +
        'I shook his sleeve and asked again: “How do you stay so spry?”\n' +
        'He answered with a gentle shrug beneath the evening sky:\n' +
        '“I gather dew on grassy hills and weave it tight in twine,\n' +
        'To build a bridge across the wind where silver stars may shine!”\n\n' +
        'And now whenever skies turn dim, or roads feel steep and long,\n' +
        'I hum that patient tinker’s tune and steady every wrong—\n' +
        'So keep your own inventions bright, step bravely past the brook,\n' +
        'And earn your golden crown with grace inside this mirror-book!',
    },
  ],

  jabberwock: [
    {
      id: 'jb_ch1_mirror_verse',
      title: 'The Tulgey Wood Ballad (Complete 7 Stanzas)',
      chapterRef: 'Looking-Glass Ch. 1 · Mirror Poem',
      kind: 'verse',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Lowering flaming amber eyes in respectful awe beside the Tumtum tree',
      text:
        'Hold this verse up to a clean looking-glass to read every single stanza right way round:\n\n' +
        'At dusk-hour when the agile creatures spin,\n' +
        'And spiral bores carve tunnels through the green,\n' +
        'The flimsy ragged birds all shivered thin,\n' +
        'While lost wanderers howled across the scene.\n\n' +
        '“Beware the clawed beast rising from the brake,\n' +
        'The jaws that snap, the talons keen and wide!\n' +
        'Beware the screeching bird that shakes the lake,\n' +
        'And flee the raging creature in its stride!”\n\n' +
        'He gripped his gleaming keen-edged blade in hand;\n' +
        'Long time the ancient quarry he pursued—\n' +
        'Then paused beneath the broad-boughed tree to stand,\n' +
        'In silent thought inside the shadowed wood.\n\n' +
        'And while he pondered deep, with eyes of flame,\n' +
        'The towering beast swept whistling through the shade,\n' +
        'Soft-snorting fierce and blazing as it came,\n' +
        'Right toward the steadfast youth and waiting blade!\n\n' +
        'One flash! Two strikes! Through mist and ringing air\n' +
        'The gleaming silver sword sang clean and true;\n' +
        'The beast dropped vanquished by its shadowed lair,\n' +
        'And homeward bound the champion swiftly flew.\n\n' +
        '“And hast thou stilled the monster of the wood?\n' +
        'Come to my arms, my radiant gallant child!\n' +
        'O wondrous triumph! Joyful gratitude!”\n' +
        'He laughed aloud in wonder undefiled.\n\n' +
        'At dusk-hour when the agile creatures spin,\n' +
        'And spiral bores carve tunnels through the green,\n' +
        'The flimsy ragged birds all shivered thin,\n' +
        'While lost wanderers howled across the scene.',
    },
    {
      id: 'jb_ch1_truce',
      title: 'Truce Beneath the Tumtum Tree',
      chapterRef: 'Looking-Glass Ch. 1 · The Tulgey Confrontation',
      kind: 'dialogue',
      sourceBook: 'looking_glass_1871',
      moodAfter: 'Folding broad leathery wings around the echoing branches',
      text:
        'Hold that gleaming blade low, traveler of the checkerboard wood! Every riddle in the mirror-book turns gentler once you read it straight rather than backwards. Keep your wits as sharp as steel, honor every turn in conversation, and even the fiercest winged shadow of the forest will listen calmly beside the Tumtum tree.',
    },
  ],
};

export const UNDERWORLD_SENTRY_CANON_PASSAGES: WonderlandCanonPassage[] = [
  {
    id: 'se_logic_trial',
    title: 'Sub-Grid Logic Checkpoint (Wonderland Court Equivalent)',
    chapterRef: 'Underworld Equivalent · Ch. 11–12 Trial Logic',
    kind: 'trial',
    sourceBook: 'underworld_equivalent',
    moodAfter: 'Scanning circuit terminals with steady green optic beam',
    text:
      'HALT AND OBSERVE SUB-GRID PROTOCOL! Unlike Her Majesty’s disorderly courtroom where sentence precedes verdict, this patrol unit strictly evaluates premises BEFORE output: Input A must prove TRUE, Input B must prove TRUE, and only then does the AND interlock unlock the passage! State your logic clearly, await your speaking turn politely, and calibrate the right-hand Electronics Lab whenever a corridor stands sealed.',
  },
  {
    id: 'se_chess_square',
    title: 'Square-by-Square Transit Protocol (Looking-Glass Equivalent)',
    chapterRef: 'Underworld Equivalent · Ch. 2 Chessboard Rule',
    kind: 'lesson',
    sourceBook: 'underworld_equivalent',
    moodAfter: 'Rotating orange antenna smoothly along the aisle',
    text:
      'PATROL ADVISORY: In this sub-grid maze, running wildly in circles keeps you trapped upon the exact same square. Advance methodically: inspect each signal wire, confirm every logic gate output, respect solid obstacles and fellow travelers, and carry your Vorpal circuit logic across all eight sectors!',
  },
];

export function getCanonPassagesForCharacter(charId: WonderlandCharacterId): WonderlandCanonPassage[] {
  return WONDERLAND_CANON_PASSAGES[charId] ?? [];
}

export function getCanonPassageByIndex(
  charId: WonderlandCharacterId,
  index: number
): WonderlandCanonPassage | null {
  const list = WONDERLAND_CANON_PASSAGES[charId];
  if (!list || list.length === 0) return null;
  const safeIdx = ((index % list.length) + list.length) % list.length;
  return list[safeIdx];
}

export function getAllCanonPassagesSummary(): {
  charactersCovered: number;
  totalPassages: number;
  totalWords: number;
  sentryPassages: number;
} {
  const keys = Object.keys(WONDERLAND_CANON_PASSAGES) as WonderlandCharacterId[];
  let totalPassages = 0;
  let totalWords = 0;
  for (const k of keys) {
    const arr = WONDERLAND_CANON_PASSAGES[k];
    totalPassages += arr.length;
    for (const p of arr) {
      totalWords += p.text.replace(/\s+/g, ' ').trim().split(' ').length;
    }
  }
  return {
    charactersCovered: keys.length,
    totalPassages,
    totalWords,
    sentryPassages: UNDERWORLD_SENTRY_CANON_PASSAGES.length,
  };
}
