/**
 * Pure-TS Living Actors Simulation Engine:
 *   - Explicit biological sex ('female' | 'male') on EVERY character, sentry, enemy, mob, and boss
 *   - Strict biological-sex-respecting synthesized speech voice selection & acoustic pitch clamping
 *   - Full written & spoken dialogue sets (greeting, banter, combat taunt, hurt, victory, defeat)
 *   - Autonomous roaming in BOTH Overworld and Underworld (plus cross-realm traversal)
 *   - Actor-to-actor conversations, faction-driven fighting, and narrative killing (HP -> 0 -> slain)
 *
 * Zero DOM / Three.js dependencies so all mechanics are directly unit-testable via node:test.
 */

import { WONDERLAND_CHARACTERS, type WonderlandCharacterId } from './wonderlandCharacters';

export type BiologicalSex = 'female' | 'male';

export type ActorRealm = 'overworld' | 'underworld';

export type ActorRole = 'character' | 'sentry' | 'mob' | 'enemy' | 'boss';

export type ActorFaction =
  | 'wonderland_court'
  | 'wonderland_heroes'
  | 'looking_glass_red'
  | 'looking_glass_white'
  | 'tulgey_beasts'
  | 'sentry_patrol'
  | 'overworld_civilian'
  | 'overworld_hostile'
  | 'overworld_guardian'
  | 'arena_boss';

export type ActorAIMode = 'roam' | 'talk' | 'fight' | 'flee' | 'dead';

export interface BiologicalVoiceProfile {
  biologicalSex: BiologicalSex;
  genderHint: 'female' | 'male';
  pitch: number;
  rate: number;
  volume: number;
  styleTag: string;
}

export interface ActorDialogueBank {
  greetings: string[];
  banter: string[];
  combatTaunts: string[];
  hurtLines: string[];
  victoryLines: string[];
  defeatLines: string[];
}

export interface LivingActorRecord {
  id: string;
  name: string;
  charId?: WonderlandCharacterId;
  sentryIndex?: number;
  mobKind?: string;
  bossPolicy?: string;
  role: ActorRole;
  biologicalSex: BiologicalSex;
  faction: ActorFaction;
  realm: ActorRealm;
  roomCoords: [number, number];
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  attackDamage: number;
  attackRange: number;
  aggroRange: number;
  moveSpeed: number;
  alive: boolean;
  isBoss: boolean;
  isEnemy: boolean;
  aiMode: ActorAIMode;
  targetActorId: string | null;
  talkPartnerId: string | null;
  attackCooldown: number;
  talkCooldown: number;
  hurtFlash: number;
  wanderTimer: number;
  wanderAngle: number;
  portalCooldown: number;
  lastSpokenLine: string;
  lastSpokenTimer: number;
  defeatedBy: string | null;
  kills: number;
  voice: BiologicalVoiceProfile;
  dialogues: ActorDialogueBank;
  colorHex: string;
  accentHex: string;
}

export interface LivingActorEvent {
  kind: 'talk' | 'combat_start' | 'hit' | 'kill' | 'realm_cross' | 'spawn' | 'player_talk' | 'player_hit';
  actorId: string;
  actorName: string;
  actorSex: BiologicalSex;
  actorRole: ActorRole;
  targetId?: string;
  targetName?: string;
  line: string;
  mood: string;
  voice: BiologicalVoiceProfile;
  damage?: number;
  realm: ActorRealm;
  roomCoords: [number, number];
}

export interface LivingActorsState {
  actors: LivingActorRecord[];
  simClock: number;
  eventLog: LivingActorEvent[];
  totalKills: number;
  totalChats: number;
}

// ---------------------------------------------------------------------------
// 1. BIOLOGICAL SEX ASSIGNMENT & STRICT VOICE SELECTION
// ---------------------------------------------------------------------------

/** Explicit biological sex mapping for every named Wonderland & Looking-Glass character. */
export const WONDERLAND_BIOLOGICAL_SEX: Record<WonderlandCharacterId, BiologicalSex> = {
  white_rabbit: 'male',
  alice: 'female',
  caterpillar: 'male',
  cheshire_cat: 'female',
  mad_hatter: 'male',
  march_hare: 'male',
  dormouse: 'female',
  queen_of_hearts: 'female',
  mock_turtle: 'male',
  red_queen: 'female',
  white_queen: 'female',
  humpty_dumpty: 'male',
  tweedledum: 'male',
  tweedledee: 'male',
  white_knight: 'male',
  jabberwock: 'male',
};

/** Faction assignment driving organic alliances, banter, fights, and narrative kills. */
export const WONDERLAND_FACTIONS: Record<WonderlandCharacterId, ActorFaction> = {
  white_rabbit: 'wonderland_court',
  alice: 'wonderland_heroes',
  caterpillar: 'wonderland_heroes',
  cheshire_cat: 'wonderland_heroes',
  mad_hatter: 'wonderland_heroes',
  march_hare: 'wonderland_heroes',
  dormouse: 'wonderland_heroes',
  queen_of_hearts: 'wonderland_court',
  mock_turtle: 'wonderland_heroes',
  red_queen: 'looking_glass_red',
  white_queen: 'looking_glass_white',
  humpty_dumpty: 'looking_glass_red',
  tweedledum: 'looking_glass_red',
  tweedledee: 'looking_glass_white',
  white_knight: 'looking_glass_white',
  jabberwock: 'tulgey_beasts',
};

/** Deterministic balanced hash so dynamically spawned mobs/enemies have both female & male actors. */
export function assignBiologicalSexForId(id: string): BiologicalSex {
  const lower = id.toLowerCase();
  // Explicitly named overrides
  if (lower in WONDERLAND_BIOLOGICAL_SEX) {
    return WONDERLAND_BIOLOGICAL_SEX[lower as WonderlandCharacterId];
  }
  if (/cow|queen|valkyrie|warden_prime|boss_w4|siren|duchess|matron|alice|dormouse|cheshire|sentry_0|sentry-1/.test(lower)) {
    return 'female';
  }
  if (/king|knight|hatter|rabbit|mech|boss_w8|jabberwock|bull|titan|sentry_1|sentry-2/.test(lower)) {
    return 'male';
  }
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 2 === 0 ? 'female' : 'male';
}

/** Clamps acoustic pitch strictly into a recognizable band matching biological sex. */
export function clampPitchForBiologicalSex(pitch: number, sex: BiologicalSex): number {
  if (sex === 'female') {
    return Math.max(1.12, Math.min(1.68, pitch));
  }
  return Math.max(0.42, Math.min(0.95, pitch));
}

const FEMALE_VOICE_RE =
  /\b(samantha|victoria|karen|zira|hazel|serena|tessa|moira|fiona|martha|libby|sonia|aria|jenny|susan|ava|allison|nicky|kate|emma|amy|joanna|ivy|salli|kendra|kimberly|female|woman|amanda|hannah|olivia|claire|natalie)\b|google uk english female|google us english female/i;

const MALE_VOICE_RE =
  /\b(daniel|george|alex|david|fred|thomas|oliver|arthur|gordon|ryan|guy|mark|aaron|albert|bruce|ralph|matthew|joey|justin|brian|russell|male|man|adam|jacob|michael|james|william|henry|nathan)\b|google uk english male|google us english male/i;

/**
 * Pure voice-selection helper ensuring synthesized speech ALWAYS respects biological sex.
 * Falls back cleanly while keeping pitch strictly sex-differentiated when no named voice matches.
 */
export function selectVoiceForBiologicalSex<T extends { name: string; lang?: string }>(
  voices: T[],
  sex: BiologicalSex
): T | undefined {
  if (!voices || voices.length === 0) return undefined;
  const english = voices.filter((v) => !v.lang || v.lang.toLowerCase().startsWith('en'));
  const pool = english.length > 0 ? english : voices;
  const targetRe = sex === 'female' ? FEMALE_VOICE_RE : MALE_VOICE_RE;
  const oppositeRe = sex === 'female' ? MALE_VOICE_RE : FEMALE_VOICE_RE;

  const exact = pool.find((v) => targetRe.test(v.name) && !oppositeRe.test(v.name));
  if (exact) return exact;

  const loose = pool.find((v) => targetRe.test(v.name));
  if (loose) return loose;

  // Never deliberately pick a voice explicitly labeled as the opposite biological sex if another exists
  const nonOpposite = pool.find((v) => !oppositeRe.test(v.name));
  return nonOpposite ?? pool[0];
}

export function buildBiologicalVoiceProfile(
  sex: BiologicalSex,
  rawPitch: number,
  rate: number,
  volume: number,
  styleTag: string
): BiologicalVoiceProfile {
  return {
    biologicalSex: sex,
    genderHint: sex,
    pitch: clampPitchForBiologicalSex(rawPitch, sex),
    rate: Math.max(0.65, Math.min(1.45, rate)),
    volume: Math.max(0.1, Math.min(1.0, volume)),
    styleTag,
  };
}

// ---------------------------------------------------------------------------
// 2. COMPLETE WRITTEN & SPOKEN DIALOGUES FOR ALL ENEMIES, BOSSES, MOBS & SENTRIES
// ---------------------------------------------------------------------------

export function getDialogueBankForMobOrEnemy(
  kind: string,
  sex: BiologicalSex,
  label: string
): ActorDialogueBank {
  const k = kind.toLowerCase();
  if (k.includes('redstone_mech_boss') || k.includes('mech')) {
    return {
      greetings: [
        `${label} online! Every circuit in both realms belongs to my iron furnace!`,
        `You dare step before the Redstone Mech? My piston fists shake the bedrock itself!`,
      ],
      banter: [
        `Check my repeater array! Fourteen ticks of pure thunder run through my chest plate!`,
        `Neither the Queen's cards nor the White Knight's tin sword can pierce my copper hull!`,
      ],
      combatTaunts: [
        `Engaging redstone overdrive! Feel the full fury of my mechanical hammer!`,
        `Power level maximum! Step forward and meet your circuit breaker!`,
      ],
      hurtLines: [
        `Warning! Armor plating breached — rerouting emergency power!`,
        `Sparks flying in sector three! That blow actually stung!`,
      ],
      victoryLines: [
        `Target neutralized. Another challenger falls to superior engineering!`,
      ],
      defeatLines: [
        `Core overheating... pistons locking... my redstone heart is fading out...`,
      ],
    };
  }
  if (k.includes('trial_warden_boss') || k.includes('warden')) {
    return {
      greetings: [
        `I am ${label}, keeper of the sealed vaults! State your business or draw steel!`,
        `Step lightly across my arena floor — I hear every heartbeat and every whisper!`,
      ],
      banter: [
        `I have guarded these chambers since before the White Rabbit dropped his first watch.`,
        `Silence carries further than any shout in the deep stone corridors.`,
      ],
      combatTaunts: [
        `Your trial begins now! Hold your shield high if you wish to survive!`,
        `By order of the Deep Court, you shall not pass this chamber!`,
      ],
      hurtLines: [
        `A sharp strike! My sonic crown rings with that impact!`,
        `Well struck, traveler — now answer my shockwave!`,
      ],
      victoryLines: [
        `The vault remains sealed under my watch!`,
      ],
      defeatLines: [
        `My lantern dims... the trial is yours... walk safely through the deep...`,
      ],
    };
  }
  if (k.includes('sentry')) {
    return sex === 'female'
      ? {
          greetings: [
            `Valkyrie Sentry online! Sub-grid security perimeter active across this chamber!`,
            `Optical sensors locked! Show your logic clearance or stand clear!`,
          ],
          banter: [
            `My telemetry detects unusual Wonderland chatter in the neighboring sectors.`,
            `Battery charge ninety-eight percent. All wire gates verified clean.`,
          ],
          combatTaunts: [
            `Hostile signal detected! Deploying stun arc!`,
            `Perimeter breach! Intercepting intruder immediately!`,
          ],
          hurtLines: [
            `Chassis impact detected! Stabilizing gyroscopes!`,
            `Armor scuffed! Returning electrostatic fire!`,
          ],
          victoryLines: [
            `Sector secured. Resuming patrol vector.`,
          ],
          defeatLines: [
            `Battery critically depleted... powering down... patrol offline...`,
          ],
        }
      : {
          greetings: [
            `Titan Sentry active! Sub-grid heavy patrol holding the conduit line!`,
            `Halt! Identify your circuit signature before crossing this threshold!`,
          ],
          banter: [
            `Checking power rails from the Sewer junction to the Wonderland vault.`,
            `Heavy plating holding steady — no monster slips past my scanner.`,
          ],
          combatTaunts: [
            `Threat confirmed! Charging heavy pulse emitter!`,
            `Clear the conduit or get deflected!`,
          ],
          hurtLines: [
            `Hull strike registered! Rerouting shield bus!`,
            `Direct hit! Engaging counter-protocols!`,
          ],
          victoryLines: [
            `Threat eliminated. Conduit safe.`,
          ],
          defeatLines: [
            `Main capacitor blown... systems failing... shutting down...`,
          ],
        };
  }
  if (k.includes('zombie')) {
    return sex === 'female'
      ? {
          greetings: [
            `Graaah... who wanders so close to the shadow line?`,
            `Hungry... so cold beneath the stone sky...`,
          ],
          banter: [
            `The moonlight burns my shoulders, yet the tunnel calls me onward...`,
            `I remember a tea table once... before the lantern went dark...`,
          ],
          combatTaunts: [
            `Run if you like! I never tire of chasing!`,
            `Step closer and share the cold earth with me!`,
          ],
          hurtLines: [
            `Argh! That blade bites deep!`,
            `Hsss! Back off before I grab your shield!`,
          ],
          victoryLines: [
            `Silence at last... another wanders no more.`,
          ],
          defeatLines: [
            `The cold finally claims me... rest... at last...`,
          ],
        }
      : {
          greetings: [
            `Gruuuh... fresh footsteps echoing down the lane!`,
            `Stay right there... I am coming for you!`,
          ],
          banter: [
            `My boots are heavy with grave mud, yet I keep marching.`,
            `Hear that rattling? The skeletons are up early tonight.`,
          ],
          combatTaunts: [
            `No wall can hide you from my reach!`,
            `Feel the weight of the risen dead!`,
          ],
          hurtLines: [
            `Urrgh! Strong swing!`,
            `You cracked my jawbone!`,
          ],
          victoryLines: [
            `The shadows take another victory!`,
          ],
          defeatLines: [
            `Falling back into dust... dark... quiet...`,
          ],
        };
  }
  if (k.includes('skeleton')) {
    return {
      greetings: [
        `Clack-clack! Watch your step — my bowstring is drawn tight!`,
        `Bones dry as parchment and aim sharp as frost!`,
      ],
      banter: [
        `Even without lungs, I whistle better than that Hatter fellow.`,
        `Keep your ribs together — this breeze chills right through the marrow.`,
      ],
      combatTaunts: [
        `Hold still! This arrow has your name carved on the shaft!`,
        `Drawing straight! Let's see your shield catch this!`,
      ],
      hurtLines: [
        `My collarbone! Careful where you swing that thing!`,
        `Hey! You just chipped my favorite rib!`,
      ],
      victoryLines: [
        `Bullseye! Rattling good shot!`,
      ],
      defeatLines: [
        `Clatter... scattering into bones... good shot, rival...`,
      ],
    };
  }
  if (k.includes('spider')) {
    return {
      greetings: [
        `Hssss... eight eyes watching every twitch in the dark!`,
        `Careful where you tread — silk holds tighter than iron wire!`,
      ],
      banter: [
        `The Queen's guards keep sweeping away my finest parlor webs.`,
        `Best perch is always right above the doorway.`,
      ],
      combatTaunts: [
        `Leaping straight at you! Fangs ready!`,
        `You tangled with the wrong spinner!`,
      ],
      hurtLines: [
        `Skreee! Mind the legs!`,
        `Hiss! That hurt my carapace!`,
      ],
      victoryLines: [
        `Wrapped up nice and neat!`,
      ],
      defeatLines: [
        `Curled... silk snaps... lights going dark...`,
      ],
    };
  }
  if (k.includes('breeze')) {
    return {
      greetings: [
        `Whoosh! Try catching a gale that laughs as it flies!`,
        `Wind spins faster than any clockwork down in this chamber!`,
      ],
      banter: [
        `I love swirling hats right off the Mad Hatter's crown!`,
        `No wall stops a gust that knows where the cracks hide.`,
      ],
      combatTaunts: [
        `Spinning charge! Let's see you stand against this whirlwind!`,
        `Caught in the draft now!`,
      ],
      hurtLines: [
        `Whoa! You sliced straight through my slipstream!`,
        `Sharp strike — knocked me off balance!`,
      ],
      victoryLines: [
        `Blown right away! Ha!`,
      ],
      defeatLines: [
        `The storm calms... falling to a gentle whisper...`,
      ],
    };
  }
  if (k.includes('iron_golem')) {
    return {
      greetings: [
        `I stand guard over the meadow and its village. Peace to honest travelers.`,
        `My iron arms were forged to protect the gentle folk here.`,
      ],
      banter: [
        `A single poppy flower means more to me than a vault of emeralds.`,
        `Keep watch for zombies near the hedgerow after sunset.`,
      ],
      combatTaunts: [
        `Hostile creature! Stand behind me, villagers!`,
        `You shall not harm this sanctuary!`,
      ],
      hurtLines: [
        `My plates dent, yet I will not yield!`,
        `Heavy blow — holding the line!`,
      ],
      victoryLines: [
        `The village rests safely once more.`,
      ],
      defeatLines: [
        `Iron yields... forgive me... guard the poppies...`,
      ],
    };
  }
  if (k.includes('wolf')) {
    return {
      greetings: [
        `Woof! Ears up — I catch every scent across the meadow!`,
        `Yip! Friend or foe? Show a kind hand and we run as a pack!`,
      ],
      banter: [
        `Bones crunch best after a brisk chase past the oak trees.`,
        `Wait till I smell the Cheshire Cat — never know where she is hiding.`,
      ],
      combatTaunts: [
        `Grrr! Stay back from my pack!`,
        `Snapping fangs! Turn around while you can!`,
      ],
      hurtLines: [
        `Yelp! Watch your claws!`,
        `Grr! That stung my shoulder!`,
      ],
      victoryLines: [
        `Awoo! Pack stands tall!`,
      ],
      defeatLines: [
        `Whine... curling up by the roots...`,
      ],
    };
  }
  if (k.includes('villager')) {
    return sex === 'female'
      ? {
          greetings: [
            `Good day, traveler! The meadow trade winds feel lively today.`,
            `Hmm! Have you seen a frantic white rabbit carrying a brass watch?`,
          ],
          banter: [
            `My neighbor swears she heard singing drifting up from the bedroom chute.`,
            `Fresh bread and sturdy iron make any adventure much safer!`,
          ],
          combatTaunts: [
            `Away with you, monster! Leave our village alone!`,
            `Help! Guard the lane!`,
          ],
          hurtLines: [
            `Oh! Mind your manners — that really hurt!`,
            `Stay back!`,
          ],
          victoryLines: [
            `Whew! What a relief that menace is gone!`,
          ],
          defeatLines: [
            `Oh dear... tell the village I tried to hold out...`,
          ],
        }
      : {
          greetings: [
            `Hello there! Need emeralds, tools, or a warning about the hole in the hill?`,
            `Hrmm! Busy morning in the Oak Meadow market!`,
          ],
          banter: [
            `Keep your shield handy if zombies wander past the fence.`,
            `Funny sort of queens strutting around under the cellar lately.`,
          ],
          combatTaunts: [
            `Clear off, beast! This road belongs to honest folk!`,
            `Iron Golem, to my side!`,
          ],
          hurtLines: [
            `Ow! Hey, watch it!`,
            `Mercy! That strike bruised straight through my coat!`,
          ],
          victoryLines: [
            `Fair trade — threat sent packing!`,
          ],
          defeatLines: [
            `Alas... mind the village for me...`,
          ],
        };
  }
  if (k.includes('cow')) {
    return {
      greetings: [
        `Moo! Lovely clover growing right beside the redstone lamp.`,
        `Moo-ooo! Quiet mornings suit me best, thank you kindly.`,
      ],
      banter: [
        `I chewed on a dandelion that tasted faintly of marmalade.`,
        `Do not rush so fast — grass tastes better when you pause.`,
      ],
      combatTaunts: [
        `MOO! Lowering horns — back off!`,
      ],
      hurtLines: [
        `Mooo! Hey, no poking!`,
      ],
      victoryLines: [
        `Moo! Meadow quiet again.`,
      ],
      defeatLines: [
        `Soft moo... lying down in the clover...`,
      ],
    };
  }
  if (k.includes('sheep')) {
    return {
      greetings: [
        `Baa! Fresh fluffy wool — keeps out the chilly cavern breeze!`,
        `Baa-aa! Hello, friend! Did you drop a pair of shears?`,
      ],
      banter: [
        `The White Queen says wool turns into knitting faster on Tuesdays.`,
        `Watch out for wolves near the birch edge!`,
      ],
      combatTaunts: [`Baa! Stay back from my flock!`],
      hurtLines: [`Baa-ouch! That tugged my fleece!`],
      victoryLines: [`Baa! Safe grazing!`],
      defeatLines: [`Soft baa... drifting to sleep...`],
    };
  }
  if (k.includes('pig')) {
    return {
      greetings: [
        `Oink! Smell any carrots hiding in that hotbar?`,
        `Snort-oink! Mud keeps the sun off nicely today!`,
      ],
      banter: [
        `That Duchess's kitchen makes me mighty nervous, honestly.`,
        `Nothing beats a sunny puddle by the garden path.`,
      ],
      combatTaunts: [`Oink! Charging snout-first!`],
      hurtLines: [`Squeal! Watch where you swing!`],
      victoryLines: [`Oink! Victory snout!`],
      defeatLines: [`Quiet squeal... down in the mud...`],
    };
  }
  if (k.includes('rabbit')) {
    return {
      greetings: [
        `Eep! Hopping fast — never keep a hungry fox waiting!`,
        `Twitch-twitch! Lovely hole over by the big clock tree!`,
      ],
      banter: [
        `My cousin in the waistcoat insists he is perpetually two days late.`,
        `Carrots crunch sweetest right after dawn.`,
      ],
      combatTaunts: [`Eep! Thumping feet — stay away!`],
      hurtLines: [`Squeak! Careful with my ears!`],
      victoryLines: [`Hop-hop! Safe burrow!`],
      defeatLines: [`Tiny squeak... tucking into the grass...`],
    };
  }
  if (k.includes('fish')) {
    return {
      greetings: [
        `Blub-blub! Cool clear currents right under the wooden bridge!`,
        `Splash! Mind the lily pads when you cast a line!`,
      ],
      banter: [
        `The Mock Turtle tells the saddest songs whenever he visits the shore.`,
      ],
      combatTaunts: [`Splash! Darting clear!`],
      hurtLines: [`Blub! Scales rattled!`],
      victoryLines: [`Blub! Calm water.`],
      defeatLines: [`Final bubble drifting upward...`],
    };
  }

  return {
    greetings: [`Greetings, traveler! I am ${label}.`],
    banter: [`Strange currents flow between the meadow and the underworld today.`],
    combatTaunts: [`Draw and defend yourself!`],
    hurtLines: [`A sharp blow!`],
    victoryLines: [`The duel is decided!`],
    defeatLines: [`I fall... the story moves onward...`],
  };
}

export function getVoiceProfileForActorKind(kind: string, sex: BiologicalSex): BiologicalVoiceProfile {
  const k = kind.toLowerCase();
  if (k.includes('redstone_mech_boss')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.18 : 0.48, 0.86, 1.0, 'boss-mech');
  }
  if (k.includes('trial_warden_boss')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.16 : 0.52, 0.82, 1.0, 'boss-warden');
  }
  if (k.includes('sentry')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.32 : 0.62, 1.04, 0.94, 'sentry');
  }
  if (k.includes('zombie')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.15 : 0.54, 0.78, 0.92, 'zombie');
  }
  if (k.includes('skeleton')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.28 : 0.74, 1.06, 0.92, 'skeleton');
  }
  if (k.includes('spider')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.42 : 0.78, 1.16, 0.9, 'spider');
  }
  if (k.includes('breeze')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.46 : 0.88, 1.18, 0.92, 'breeze');
  }
  if (k.includes('iron_golem')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.12 : 0.48, 0.74, 0.98, 'golem');
  }
  if (k.includes('wolf')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.28 : 0.72, 1.06, 0.92, 'wolf');
  }
  if (k.includes('villager')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.26 : 0.82, 0.96, 0.92, 'villager');
  }
  if (k.includes('cow')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.14 : 0.66, 0.82, 0.9, 'cow');
  }
  if (k.includes('sheep')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.34 : 0.84, 0.92, 0.9, 'sheep');
  }
  if (k.includes('pig')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.28 : 0.78, 0.98, 0.9, 'pig');
  }
  if (k.includes('rabbit')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.54 : 0.92, 1.24, 0.88, 'rabbit');
  }
  if (k.includes('fish')) {
    return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.44 : 0.88, 1.02, 0.86, 'fish');
  }
  return buildBiologicalVoiceProfile(sex, sex === 'female' ? 1.28 : 0.78, 1.0, 0.92, 'default');
}

// ---------------------------------------------------------------------------
// 3. FACTION HOSTILITY RULES (DRIVES REAL INTER-CHARACTER FIGHTING & KILLING)
// ---------------------------------------------------------------------------

export function areFactionsHostile(a: ActorFaction, b: ActorFaction): boolean {
  if (a === b) return false;
  const pair = [a, b].sort().join('|');
  return (
    pair === 'looking_glass_red|looking_glass_white' ||
    pair === 'tulgey_beasts|looking_glass_white' ||
    pair === 'tulgey_beasts|wonderland_heroes' ||
    pair === 'tulgey_beasts|wonderland_court' ||
    pair === 'overworld_hostile|overworld_guardian' ||
    pair === 'overworld_hostile|overworld_civilian' ||
    pair === 'overworld_hostile|sentry_patrol' ||
    pair === 'overworld_hostile|wonderland_heroes' ||
    pair === 'arena_boss|wonderland_heroes' ||
    pair === 'arena_boss|overworld_guardian' ||
    pair === 'arena_boss|looking_glass_white' ||
    pair === 'arena_boss|sentry_patrol' ||
    pair === 'wonderland_court|wonderland_heroes'
  );
}

// ---------------------------------------------------------------------------
// 4. STATE INITIALIZATION & ACTOR SPAWNING (BOTH OVERWORLD & UNDERWORLD)
// ---------------------------------------------------------------------------

function makeWonderlandDialogueBank(charId: WonderlandCharacterId): ActorDialogueBank {
  const spec = WONDERLAND_CHARACTERS.find((c) => c.id === charId)!;
  const baseTaunt =
    charId === 'queen_of_hearts'
      ? ['Off with their heads! Nobody defies the Court of Hearts!', 'Guards! Seize that insolent challenger!']
      : charId === 'jabberwock'
        ? ['*WHIFFLE-ROAR!* My eyes of flame lock straight upon you!', 'Beware the claws that catch!']
        : charId === 'white_knight'
          ? ['For the White Queen and a very clever invention, en garde!', 'My Vorpal blade stands ready!']
          : charId === 'red_queen'
            ? ['Faster! Faster! No dawdling on my chessboard!', 'Draw up to the eighth square and face me!']
            : charId === 'alice'
              ? ['You are nothing but a pack of cards — I am not afraid of you!', 'Stand back! That is quite unfair!']
              : [`Stand your ground! ${spec.name} answers this challenge!`, `You pushed me too far — prepare yourself!`];

  const defeatLine =
    charId === 'jabberwock'
      ? ['*SNICKER-SNACK!* The flame fades from my eyes... the Tulgey Wood falls quiet...']
      : charId === 'queen_of_hearts'
        ? ['My royal decree... ignored at last... the painted roses tumble down...']
        : [`${spec.name}: Farewell... the dream carries on without me...`];

  return {
    greetings: [spec.openingGreeting],
    banter: spec.idleBarks.length > 0 ? spec.idleBarks : [spec.openingGreeting],
    combatTaunts: baseTaunt,
    hurtLines: [`Ouch! That struck hard!`, `Careful! ${spec.name} does not yield lightly!`],
    victoryLines: [`Victory belongs to ${spec.name}!`, `The field is clear!`],
    defeatLines: defeatLine,
  };
}

function wonderlandVoiceFor(charId: WonderlandCharacterId, sex: BiologicalSex): BiologicalVoiceProfile {
  const pitchMap: Partial<Record<WonderlandCharacterId, number>> = {
    white_rabbit: 0.92,
    alice: 1.38,
    caterpillar: 0.56,
    cheshire_cat: 1.24,
    mad_hatter: 0.86,
    march_hare: 0.94,
    dormouse: 1.54,
    queen_of_hearts: 1.14,
    mock_turtle: 0.62,
    red_queen: 1.18,
    white_queen: 1.46,
    humpty_dumpty: 0.72,
    tweedledum: 0.88,
    tweedledee: 0.93,
    white_knight: 0.76,
    jabberwock: 0.44,
  };
  const rateMap: Partial<Record<WonderlandCharacterId, number>> = {
    white_rabbit: 1.26,
    alice: 1.02,
    caterpillar: 0.72,
    cheshire_cat: 0.88,
    mad_hatter: 1.2,
    march_hare: 1.28,
    dormouse: 0.74,
    queen_of_hearts: 1.16,
    mock_turtle: 0.78,
    red_queen: 1.3,
    white_queen: 1.08,
    humpty_dumpty: 0.9,
    tweedledum: 1.14,
    tweedledee: 1.12,
    white_knight: 0.94,
    jabberwock: 0.78,
  };
  return buildBiologicalVoiceProfile(
    sex,
    pitchMap[charId] ?? (sex === 'female' ? 1.28 : 0.78),
    rateMap[charId] ?? 1.0,
    charId === 'queen_of_hearts' || charId === 'jabberwock' ? 1.0 : 0.94,
    charId
  );
}

export function createInitialLivingActorsState(underworldFloorY = -12): LivingActorsState {
  const actors: LivingActorRecord[] = [];

  // All 16 Wonderland & Looking-Glass characters (6 female, 10 male)
  for (const spec of WONDERLAND_CHARACTERS) {
    const sex = WONDERLAND_BIOLOGICAL_SEX[spec.id];
    const isBossChar = spec.id === 'jabberwock' || spec.id === 'queen_of_hearts' || spec.id === 'red_queen';
    const isEnemyChar = spec.id === 'jabberwock' || spec.id === 'queen_of_hearts';
    const maxHp = isBossChar ? 90 : spec.id === 'white_knight' ? 75 : 55;
    actors.push({
      id: `char:${spec.id}`,
      name: spec.name,
      charId: spec.id,
      role: isBossChar ? 'boss' : 'character',
      biologicalSex: sex,
      faction: WONDERLAND_FACTIONS[spec.id],
      realm: 'underworld',
      roomCoords: [spec.roomCoords[0], spec.roomCoords[1]],
      x: spec.roomCoords[0] * 20 + spec.localPos[0],
      y: underworldFloorY,
      z: spec.roomCoords[1] * 12 + spec.localPos[1],
      vx: 0,
      vz: 0,
      yaw: spec.facingRad,
      hp: maxHp,
      maxHp,
      attackDamage: spec.id === 'jabberwock' ? 16 : isBossChar ? 11 : spec.id === 'white_knight' ? 12 : 7,
      attackRange: spec.id === 'jabberwock' ? 2.8 : 2.1,
      aggroRange: isBossChar ? 6.5 : 5.0,
      moveSpeed: spec.id === 'red_queen' ? 2.4 : spec.id === 'caterpillar' ? 0.45 : 1.35,
      alive: true,
      isBoss: isBossChar,
      isEnemy: isEnemyChar,
      aiMode: 'roam',
      targetActorId: null,
      talkPartnerId: null,
      attackCooldown: 0.8,
      talkCooldown: 2.0 + Math.random() * 2.5,
      hurtFlash: 0,
      wanderTimer: 0.8,
      wanderAngle: spec.facingRad,
      portalCooldown: 6,
      lastSpokenLine: spec.openingGreeting,
      lastSpokenTimer: 0,
      defeatedBy: null,
      kills: 0,
      voice: wonderlandVoiceFor(spec.id, sex),
      dialogues: makeWonderlandDialogueBank(spec.id),
      colorHex: `#${spec.primaryColorHex.toString(16).padStart(6, '0')}`,
      accentHex: `#${spec.accentColorHex.toString(16).padStart(6, '0')}`,
    });
  }

  // Two distinct Underworld Sentries: 1 Female (Valkyrie) + 1 Male (Titan)
  const sentries: Array<{ idx: number; name: string; sex: BiologicalSex; x: number; z: number; color: string }> = [
    { idx: 0, name: 'Valkyrie Sentry-1', sex: 'female', x: 14.5, z: 3.5, color: '#ec4899' },
    { idx: 1, name: 'Titan Sentry-2', sex: 'male', x: 5.5, z: 8.5, color: '#f97316' },
  ];
  for (const s of sentries) {
    actors.push({
      id: `sentry:${s.idx}`,
      name: s.name,
      sentryIndex: s.idx,
      role: 'sentry',
      biologicalSex: s.sex,
      faction: 'sentry_patrol',
      realm: 'underworld',
      roomCoords: [0, 0],
      x: s.x,
      y: underworldFloorY,
      z: s.z,
      vx: 0,
      vz: 0,
      yaw: 0,
      hp: 65,
      maxHp: 65,
      attackDamage: 10,
      attackRange: 2.4,
      aggroRange: 6.5,
      moveSpeed: 1.5,
      alive: true,
      isBoss: false,
      isEnemy: true,
      aiMode: 'roam',
      targetActorId: null,
      talkPartnerId: null,
      attackCooldown: 0.6,
      talkCooldown: 3.0,
      hurtFlash: 0,
      wanderTimer: 1.2,
      wanderAngle: s.idx === 0 ? 1.57 : -1.57,
      portalCooldown: 8,
      lastSpokenLine: getDialogueBankForMobOrEnemy('sentry', s.sex, s.name).greetings[0],
      lastSpokenTimer: 0,
      defeatedBy: null,
      kills: 0,
      voice: getVoiceProfileForActorKind('sentry', s.sex),
      dialogues: getDialogueBankForMobOrEnemy('sentry', s.sex, s.name),
      colorHex: s.color,
      accentHex: '#14f53c',
    });
  }

  return {
    actors,
    simClock: 0,
    eventLog: [],
    totalKills: 0,
    totalChats: 0,
  };
}

/** Spawns a named Boss (female Trial Warden Prime or male Redstone Mech MK-VIII) into either realm. */
export function spawnNamedBossActor(
  state: LivingActorsState,
  bossKind: 'trial_warden_boss' | 'redstone_mech_boss',
  realm: ActorRealm,
  x: number,
  y: number,
  z: number,
  roomCoords: [number, number] = [0, 0]
): LivingActorRecord {
  const isFemale = bossKind === 'trial_warden_boss';
  const sex: BiologicalSex = isFemale ? 'female' : 'male';
  const id = `boss:${bossKind}:${Math.floor(state.simClock * 100) + state.actors.length}`;
  const name = isFemale ? 'Trial Warden Prime' : 'Redstone Mech MK-VIII';
  const dialogues = getDialogueBankForMobOrEnemy(bossKind, sex, name);
  const rec: LivingActorRecord = {
    id,
    name,
    bossPolicy: bossKind,
    role: 'boss',
    biologicalSex: sex,
    faction: 'arena_boss',
    realm,
    roomCoords: [roomCoords[0], roomCoords[1]],
    x,
    y,
    z,
    vx: 0,
    vz: 0,
    yaw: 0,
    hp: isFemale ? 110 : 135,
    maxHp: isFemale ? 110 : 135,
    attackDamage: isFemale ? 14 : 18,
    attackRange: 2.8,
    aggroRange: 9.0,
    moveSpeed: isFemale ? 1.8 : 1.45,
    alive: true,
    isBoss: true,
    isEnemy: true,
    aiMode: 'roam',
    targetActorId: null,
    talkPartnerId: null,
    attackCooldown: 0.7,
    talkCooldown: 0.5,
    hurtFlash: 0,
    wanderTimer: 0.6,
    wanderAngle: Math.random() * Math.PI * 2,
    portalCooldown: 6,
    lastSpokenLine: dialogues.greetings[0],
    lastSpokenTimer: 4,
    defeatedBy: null,
    kills: 0,
    voice: getVoiceProfileForActorKind(bossKind, sex),
    dialogues,
    colorHex: isFemale ? '#0ea5e9' : '#ef4444',
    accentHex: isFemale ? '#f472b6' : '#facc15',
  };
  state.actors.push(rec);
  state.eventLog.unshift({
    kind: 'spawn',
    actorId: rec.id,
    actorName: rec.name,
    actorSex: rec.biologicalSex,
    actorRole: rec.role,
    line: dialogues.greetings[0],
    mood: 'Boss entered the realm!',
    voice: rec.voice,
    realm,
    roomCoords: [roomCoords[0], roomCoords[1]],
  });
  return rec;
}

/** Spawns a male or female Overworld/Underworld enemy mob into the living actor pool. */
export function spawnEnemyActor(
  state: LivingActorsState,
  mobKind: 'zombie' | 'skeleton' | 'spider' | 'breeze_kiter',
  sex: BiologicalSex,
  realm: ActorRealm,
  x: number,
  y: number,
  z: number,
  roomCoords: [number, number] = [0, 0]
): LivingActorRecord {
  const titlePrefix = sex === 'female' ? 'Matron' : 'Raider';
  const pretty =
    mobKind === 'breeze_kiter'
      ? `${sex === 'female' ? 'Gale' : 'Tempest'} Breeze`
      : `${titlePrefix} ${mobKind.charAt(0).toUpperCase()}${mobKind.slice(1)}`;
  const id = `enemy:${mobKind}:${sex}:${state.actors.length}:${Math.floor(state.simClock * 10)}`;
  const dialogues = getDialogueBankForMobOrEnemy(mobKind, sex, pretty);
  const rec: LivingActorRecord = {
    id,
    name: pretty,
    mobKind,
    role: 'enemy',
    biologicalSex: sex,
    faction: 'overworld_hostile',
    realm,
    roomCoords: [roomCoords[0], roomCoords[1]],
    x,
    y,
    z,
    vx: 0,
    vz: 0,
    yaw: 0,
    hp: mobKind === 'spider' ? 36 : mobKind === 'skeleton' ? 38 : 44,
    maxHp: mobKind === 'spider' ? 36 : mobKind === 'skeleton' ? 38 : 44,
    attackDamage: mobKind === 'spider' ? 7 : 8,
    attackRange: mobKind === 'skeleton' ? 3.8 : 1.9,
    aggroRange: 7.5,
    moveSpeed: mobKind === 'spider' ? 2.2 : mobKind === 'breeze_kiter' ? 2.0 : 1.5,
    alive: true,
    isBoss: false,
    isEnemy: true,
    aiMode: 'roam',
    targetActorId: null,
    talkPartnerId: null,
    attackCooldown: 0.6,
    talkCooldown: 1.0,
    hurtFlash: 0,
    wanderTimer: 0.6,
    wanderAngle: Math.random() * Math.PI * 2,
    portalCooldown: 6,
    lastSpokenLine: dialogues.greetings[0],
    lastSpokenTimer: 3.5,
    defeatedBy: null,
    kills: 0,
    voice: getVoiceProfileForActorKind(mobKind, sex),
    dialogues,
    colorHex:
      mobKind === 'zombie'
        ? '#4d7c0f'
        : mobKind === 'skeleton'
          ? '#e2e8f0'
          : mobKind === 'spider'
            ? '#334155'
            : '#38bdf8',
    accentHex: sex === 'female' ? '#f472b6' : '#38bdf8',
  };
  state.actors.push(rec);
  state.eventLog.unshift({
    kind: 'spawn',
    actorId: rec.id,
    actorName: rec.name,
    actorSex: rec.biologicalSex,
    actorRole: rec.role,
    line: dialogues.greetings[0],
    mood: 'Hostile actor emerged',
    voice: rec.voice,
    realm,
    roomCoords: [roomCoords[0], roomCoords[1]],
  });
  return rec;
}

/** Moves an actor physically between Overworld and Underworld (narrative cross-realm roaming). */
export function moveActorBetweenRealms(
  state: LivingActorsState,
  actorId: string,
  targetRealm: ActorRealm,
  x: number,
  y: number,
  z: number,
  roomCoords: [number, number] = [0, 0]
): LivingActorEvent | null {
  const actor = state.actors.find((a) => a.id === actorId);
  if (!actor || !actor.alive) return null;
  actor.realm = targetRealm;
  actor.x = x;
  actor.y = y;
  actor.z = z;
  actor.roomCoords = [roomCoords[0], roomCoords[1]];
  actor.portalCooldown = 12;
  const line =
    targetRealm === 'overworld'
      ? `${actor.name}: Up through the hatch into the open Meadow daylight!`
      : `${actor.name}: Down into the Y=-12 Underworld chambers!`;
  actor.lastSpokenLine = line;
  actor.lastSpokenTimer = 4.5;
  const ev: LivingActorEvent = {
    kind: 'realm_cross',
    actorId: actor.id,
    actorName: actor.name,
    actorSex: actor.biologicalSex,
    actorRole: actor.role,
    line,
    mood: `Crossed to ${targetRealm}`,
    voice: actor.voice,
    realm: targetRealm,
    roomCoords: [roomCoords[0], roomCoords[1]],
  };
  state.eventLog.unshift(ev);
  if (state.eventLog.length > 40) state.eventLog.length = 40;
  return ev;
}

/** Applies direct player attack damage to any living actor (NPC, enemy, sentry, or boss). */
export function applyPlayerAttackToActor(
  state: LivingActorsState,
  actorId: string,
  damage: number
): LivingActorEvent | null {
  const actor = state.actors.find((a) => a.id === actorId);
  if (!actor || !actor.alive) return null;
  actor.hp = Math.max(0, actor.hp - Math.max(1, damage));
  actor.hurtFlash = 0.35;
  if (actor.hp <= 0) {
    actor.alive = false;
    actor.aiMode = 'dead';
    actor.defeatedBy = 'Player';
    state.totalKills += 1;
    const line = actor.dialogues.defeatLines[0];
    actor.lastSpokenLine = line;
    actor.lastSpokenTimer = 6.0;
    const ev: LivingActorEvent = {
      kind: 'kill',
      actorId: actor.id,
      actorName: actor.name,
      actorSex: actor.biologicalSex,
      actorRole: actor.role,
      targetName: 'Player',
      line,
      mood: `Defeated by Player`,
      voice: actor.voice,
      damage,
      realm: actor.realm,
      roomCoords: [actor.roomCoords[0], actor.roomCoords[1]],
    };
    state.eventLog.unshift(ev);
    if (state.eventLog.length > 40) state.eventLog.length = 40;
    return ev;
  }
  const line = actor.dialogues.hurtLines[Math.floor(state.simClock * 3) % actor.dialogues.hurtLines.length];
  actor.lastSpokenLine = line;
  actor.lastSpokenTimer = 3.5;
  const ev: LivingActorEvent = {
    kind: 'player_hit',
    actorId: actor.id,
    actorName: actor.name,
    actorSex: actor.biologicalSex,
    actorRole: actor.role,
    line,
    mood: `Struck (${actor.hp}/${actor.maxHp} HP)`,
    voice: actor.voice,
    damage,
    realm: actor.realm,
    roomCoords: [actor.roomCoords[0], actor.roomCoords[1]],
  };
  state.eventLog.unshift(ev);
  if (state.eventLog.length > 40) state.eventLog.length = 40;
  return ev;
}

/** Revives a slain actor for replay / narrative resets. */
export function reviveLivingActor(state: LivingActorsState, actorId: string): boolean {
  const actor = state.actors.find((a) => a.id === actorId);
  if (!actor) return false;
  actor.hp = actor.maxHp;
  actor.alive = true;
  actor.aiMode = 'roam';
  actor.defeatedBy = null;
  actor.targetActorId = null;
  return true;
}

// ---------------------------------------------------------------------------
// 5. PURE REAL-TIME ROAMING, NPC CONVERSATION, FIGHTING & KILLING LOOP
// ---------------------------------------------------------------------------

function pickLine(pool: string[], seed: number): string {
  if (pool.length === 0) return '...';
  return pool[Math.abs(Math.floor(seed)) % pool.length];
}

export function stepLivingActorsSimulation(
  state: LivingActorsState,
  dt: number,
  opts?: {
    underworldFloorY?: number;
    overworldFloorY?: number;
    overworldBounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
    allowInterActorCombat?: boolean;
    allowInterActorTalk?: boolean;
    allowPortalCrossing?: boolean;
  }
): LivingActorEvent[] {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  state.simClock += clampedDt;
  const allowCombat = opts?.allowInterActorCombat !== false;
  const allowTalk = opts?.allowInterActorTalk !== false;
  const allowPortal = opts?.allowPortalCrossing === true;
  const owBounds = opts?.overworldBounds ?? { minX: -12, maxX: 12, minZ: -12, maxZ: 12 };
  const emitted: LivingActorEvent[] = [];

  for (const a of state.actors) {
    a.hurtFlash = Math.max(0, a.hurtFlash - clampedDt);
    a.attackCooldown = Math.max(0, a.attackCooldown - clampedDt);
    a.talkCooldown = Math.max(0, a.talkCooldown - clampedDt);
    a.lastSpokenTimer = Math.max(0, a.lastSpokenTimer - clampedDt);
    a.portalCooldown = Math.max(0, a.portalCooldown - clampedDt);

    if (!a.alive) {
      a.aiMode = 'dead';
      a.vx = 0;
      a.vz = 0;
      continue;
    }

    // Optional autonomous portal traversal (Rabbit Hole at ~5.35, -2.0 <-> Underworld Rm (0,0) hub)
    if (allowPortal && a.portalCooldown <= 0) {
      if (a.realm === 'underworld' && a.roomCoords[0] === 0 && a.roomCoords[1] === 0) {
        const distHub = Math.hypot(a.x - 10, a.z - 6);
        if (distHub < 1.3 && Math.random() < clampedDt * 0.04) {
          const ev = moveActorBetweenRealms(state, a.id, 'overworld', 2.5 + Math.random() * 2, opts?.overworldFloorY ?? 1, -1.5 + Math.random() * 2);
          if (ev) emitted.push(ev);
          continue;
        }
      } else if (a.realm === 'overworld') {
        const distHole = Math.hypot(a.x - 5.35, a.z + 2.0);
        if (distHole < 1.4 && Math.random() < clampedDt * 0.04) {
          const ev = moveActorBetweenRealms(state, a.id, 'underworld', 10 + (Math.random() - 0.5) * 2, opts?.underworldFloorY ?? -12, 6 + (Math.random() - 0.5) * 2, [0, 0]);
          if (ev) emitted.push(ev);
          continue;
        }
      }
    }

    // Find nearest hostile target & nearest friendly chat partner in same realm & room
    let nearestEnemy: LivingActorRecord | null = null;
    let nearestEnemyDist = Infinity;
    let nearestFriend: LivingActorRecord | null = null;
    let nearestFriendDist = Infinity;

    for (const b of state.actors) {
      if (b.id === a.id || !b.alive) continue;
      if (b.realm !== a.realm) continue;
      if (a.realm === 'underworld' && (b.roomCoords[0] !== a.roomCoords[0] || b.roomCoords[1] !== a.roomCoords[1])) {
        continue;
      }
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      if (allowCombat && areFactionsHostile(a.faction, b.faction)) {
        if (d < a.aggroRange && d < nearestEnemyDist) {
          nearestEnemyDist = d;
          nearestEnemy = b;
        }
      } else if (allowTalk && d < 3.6 && d < nearestFriendDist) {
        nearestFriendDist = d;
        nearestFriend = b;
      }
    }

    if (nearestEnemy) {
      const wasFighting = a.aiMode === 'fight' && a.targetActorId === nearestEnemy.id;
      a.aiMode = 'fight';
      a.targetActorId = nearestEnemy.id;
      const dx = nearestEnemy.x - a.x;
      const dz = nearestEnemy.z - a.z;
      const dist = Math.max(0.001, Math.hypot(dx, dz));
      a.yaw = Math.atan2(dx, dz);

      if (!wasFighting && a.talkCooldown <= 0) {
        a.talkCooldown = 6.5;
        const line = pickLine(a.dialogues.combatTaunts, state.simClock * 7 + a.x);
        a.lastSpokenLine = line;
        a.lastSpokenTimer = 4.2;
        emitted.push({
          kind: 'combat_start',
          actorId: a.id,
          actorName: a.name,
          actorSex: a.biologicalSex,
          actorRole: a.role,
          targetId: nearestEnemy.id,
          targetName: nearestEnemy.name,
          line,
          mood: `Engaged ${nearestEnemy.name}`,
          voice: a.voice,
          realm: a.realm,
          roomCoords: [a.roomCoords[0], a.roomCoords[1]],
        });
      }

      if (dist > a.attackRange * 0.82) {
        a.vx = (dx / dist) * a.moveSpeed;
        a.vz = (dz / dist) * a.moveSpeed;
      } else {
        a.vx = 0;
        a.vz = 0;
        if (a.attackCooldown <= 0) {
          a.attackCooldown = 1.45;
          nearestEnemy.hp = Math.max(0, nearestEnemy.hp - a.attackDamage);
          nearestEnemy.hurtFlash = 0.35;
          if (nearestEnemy.hp <= 0) {
            nearestEnemy.alive = false;
            nearestEnemy.aiMode = 'dead';
            nearestEnemy.defeatedBy = a.name;
            a.kills += 1;
            state.totalKills += 1;
            const defeatLine = pickLine(nearestEnemy.dialogues.defeatLines, state.simClock);
            nearestEnemy.lastSpokenLine = defeatLine;
            nearestEnemy.lastSpokenTimer = 6.0;
            emitted.push({
              kind: 'kill',
              actorId: nearestEnemy.id,
              actorName: nearestEnemy.name,
              actorSex: nearestEnemy.biologicalSex,
              actorRole: nearestEnemy.role,
              targetId: a.id,
              targetName: a.name,
              line: defeatLine,
              mood: `Slain by ${a.name}`,
              voice: nearestEnemy.voice,
              damage: a.attackDamage,
              realm: nearestEnemy.realm,
              roomCoords: [nearestEnemy.roomCoords[0], nearestEnemy.roomCoords[1]],
            });
            const vicLine = pickLine(a.dialogues.victoryLines, state.simClock + 1);
            a.lastSpokenLine = vicLine;
            a.lastSpokenTimer = 4.5;
            emitted.push({
              kind: 'talk',
              actorId: a.id,
              actorName: a.name,
              actorSex: a.biologicalSex,
              actorRole: a.role,
              line: vicLine,
              mood: `Defeated ${nearestEnemy.name}`,
              voice: a.voice,
              realm: a.realm,
              roomCoords: [a.roomCoords[0], a.roomCoords[1]],
            });
          } else if (nearestEnemy.talkCooldown <= 0) {
            nearestEnemy.talkCooldown = 3.6;
            const hLine = pickLine(nearestEnemy.dialogues.hurtLines, state.simClock * 5);
            nearestEnemy.lastSpokenLine = hLine;
            nearestEnemy.lastSpokenTimer = 2.8;
            emitted.push({
              kind: 'hit',
              actorId: nearestEnemy.id,
              actorName: nearestEnemy.name,
              actorSex: nearestEnemy.biologicalSex,
              actorRole: nearestEnemy.role,
              targetId: a.id,
              targetName: a.name,
              line: hLine,
              mood: `Struck by ${a.name} (${nearestEnemy.hp}/${nearestEnemy.maxHp} HP)`,
              voice: nearestEnemy.voice,
              damage: a.attackDamage,
              realm: nearestEnemy.realm,
              roomCoords: [nearestEnemy.roomCoords[0], nearestEnemy.roomCoords[1]],
            });
          }
        }
      }
    } else if (nearestFriend && a.talkCooldown <= 0 && nearestFriend.talkCooldown <= 0) {
      a.aiMode = 'talk';
      a.talkPartnerId = nearestFriend.id;
      a.vx = 0;
      a.vz = 0;
      a.yaw = Math.atan2(nearestFriend.x - a.x, nearestFriend.z - a.z);
      nearestFriend.yaw = Math.atan2(a.x - nearestFriend.x, a.z - nearestFriend.z);
      a.talkCooldown = 8.5;
      nearestFriend.talkCooldown = 4.0;
      state.totalChats += 1;
      const line = pickLine(a.dialogues.banter, state.simClock * 3 + a.z);
      a.lastSpokenLine = line;
      a.lastSpokenTimer = 4.5;
      emitted.push({
        kind: 'talk',
        actorId: a.id,
        actorName: a.name,
        actorSex: a.biologicalSex,
        actorRole: a.role,
        targetId: nearestFriend.id,
        targetName: nearestFriend.name,
        line,
        mood: `Conversing with ${nearestFriend.name}`,
        voice: a.voice,
        realm: a.realm,
        roomCoords: [a.roomCoords[0], a.roomCoords[1]],
      });
    } else {
      a.aiMode = 'roam';
      a.targetActorId = null;
      a.talkPartnerId = null;
      a.wanderTimer -= clampedDt;
      if (a.wanderTimer <= 0) {
        a.wanderTimer = 2.0 + Math.random() * 2.5;
        a.wanderAngle += (Math.random() - 0.5) * Math.PI * 0.9;
      }
      a.vx = Math.sin(a.wanderAngle) * a.moveSpeed * 0.58;
      a.vz = Math.cos(a.wanderAngle) * a.moveSpeed * 0.58;
      a.yaw = a.wanderAngle;
    }

    // Integrate movement & keep cleanly inside realm bounds
    let nx = a.x + a.vx * clampedDt;
    let nz = a.z + a.vz * clampedDt;
    if (a.realm === 'underworld') {
      const baseX = a.roomCoords[0] * 20;
      const baseZ = a.roomCoords[1] * 12;
      if (nx < baseX + 1.8 || nx > baseX + 18.2) {
        a.wanderAngle = Math.PI - a.wanderAngle;
        nx = Math.max(baseX + 1.8, Math.min(baseX + 18.2, nx));
      }
      if (nz < baseZ + 1.8 || nz > baseZ + 10.2) {
        a.wanderAngle = -a.wanderAngle;
        nz = Math.max(baseZ + 1.8, Math.min(baseZ + 10.2, nz));
      }
    } else {
      if (nx < owBounds.minX || nx > owBounds.maxX) {
        a.wanderAngle = Math.PI - a.wanderAngle;
        nx = Math.max(owBounds.minX, Math.min(owBounds.maxX, nx));
      }
      if (nz < owBounds.minZ || nz > owBounds.maxZ) {
        a.wanderAngle = -a.wanderAngle;
        nz = Math.max(owBounds.minZ, Math.min(owBounds.maxZ, nz));
      }
    }
    // Doorway/wall corner unstuck guard (Chapter 12: prevent actors pinning on edges)
    if (a.realm === 'underworld') {
      const baseX = a.roomCoords[0] * 20;
      const baseZ = a.roomCoords[1] * 12;
      const nudged = applyActorUnstuckGuard(a, nx, nz, baseX + 1.8, baseX + 18.2, baseZ + 1.8, baseZ + 10.2);
      nx = nudged.x;
      nz = nudged.z;
    } else {
      const nudged = applyActorUnstuckGuard(a, nx, nz, owBounds.minX, owBounds.maxX, owBounds.minZ, owBounds.maxZ);
      nx = nudged.x;
      nz = nudged.z;
    }
    a.x = nx;
    a.z = nz;
  }

  for (const ev of emitted) {
    state.eventLog.unshift(ev);
  }
  if (state.eventLog.length > 40) state.eventLog.length = 40;
  return emitted;
}

/**
 * Deterministic doorway/corner unstuck nudge so actors never stay wedged at walls or tight doorways.
 */
export function applyActorUnstuckGuard(
  actor: Pick<LivingActorRecord, 'x' | 'z' | 'vx' | 'vz' | 'wanderAngle' | 'aiMode'>,
  nextX: number,
  nextZ: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number
): { x: number; z: number; nudged: boolean } {
  const prevDist = Math.hypot(nextX - actor.x, nextZ - actor.z);
  const speed = Math.hypot(actor.vx, actor.vz);
  const margin = 0.35;
  const nearWallX = nextX <= minX + margin || nextX >= maxX - margin;
  const nearWallZ = nextZ <= minZ + margin || nextZ >= maxZ - margin;
  if (actor.aiMode === 'roam' && speed > 0.2 && ((nearWallX && nearWallZ) || prevDist < 0.002)) {
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const toCenter = Math.atan2(cx - actor.x, cz - actor.z);
    actor.wanderAngle = toCenter;
    const outX = Math.max(minX, Math.min(maxX, nextX + Math.sin(toCenter) * 0.28));
    const outZ = Math.max(minZ, Math.min(maxZ, nextZ + Math.cos(toCenter) * 0.28));
    return { x: outX, z: outZ, nudged: true };
  }
  return { x: nextX, z: nextZ, nudged: false };
}
