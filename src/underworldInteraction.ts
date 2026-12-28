/**
 * Pure-TS Underworld Physical Interaction, Collision Separation, Facing Kinematics,
 * Proximity Auto-Greeting, and Spoken Voice Profile Engine.
 *
 * Covers ALL characters in the Y=-12 Underworld:
 *   - All 16 Wonderland (1865) & Through the Looking-Glass (1871) literary characters
 *   - Roaming Apple //e Robot Odyssey Underworld Sentries
 */

import {
  WONDERLAND_CHARACTERS,
  WonderlandCharacterId,
  WonderlandCharacterSpec,
  WonderlandPoseOutput,
  getWonderlandCharacterById,
} from './wonderlandCharacters';
import {
  UNDERWORLD_SENTRY_CANON_PASSAGES,
  getCanonPassageByIndex,
} from './wonderlandCanonDialogues';

import { type BiologicalSex } from './livingActorsEngine';
import {
  buildTtsCacheKey,
  getCharacterVoiceCasting,
} from './voiceCasting';

export interface UnderworldVoiceProfile {
  pitch: number; // 0.42 .. 1.68 (clamped by biologicalSex)
  rate: number; // 0.65 .. 1.45
  volume: number; // 0.0 .. 1.0
  genderHint: 'female' | 'male' | 'neutral' | 'robot';
  biologicalSex?: BiologicalSex;
  styleTag: string;
}

export interface UnderworldCharacterPhysicsProfile {
  id: WonderlandCharacterId;
  collisionRadius: number; // Solid body radius in world meters
  greetRadius: number; // Distance where character turns & auto-greets aloud
  talkRadius: number; // Distance where [E] or click engages conversation
  bumpCooldownSec: number;
  greetCooldownSec: number;
  bumpBounceStrength: number; // Pushback impulse magnitude on player
  bumpReactionLine: string;
  bumpMood: string;
  voice: UnderworldVoiceProfile;
  talkGestureEnergy: number; // 0.5 .. 1.8 multiplier for head-bob/arm gesture
}

export interface UnderworldSentryVoiceProfile {
  collisionRadius: number;
  greetRadius: number;
  bumpBounceStrength: number;
  alertLines: string[];
  bumpLines: string[];
  voice: UnderworldVoiceProfile;
}

export interface UnderworldEntityRuntimeState {
  id: string;
  x: number;
  z: number;
  yawOffset: number; // Dynamic turn offset toward player (radians)
  bumpTimer: number; // Seconds remaining in bump recoil animation
  bumpDirX: number;
  bumpDirZ: number;
  speakTimer: number; // Seconds remaining while actively talking/showing bubble
  greetCooldown: number; // Seconds before auto-greeting can re-trigger
  bumpCooldown: number; // Seconds before physical bump reaction can re-trigger
  activeSpeechLine: string;
  activeSpeechSpeaker: string;
  wasInGreetRange: boolean;
  lastLineIndex: number;
}

export interface UnderworldCollisionResult {
  collided: boolean;
  separatedX: number;
  separatedZ: number;
  normalX: number;
  normalZ: number;
  penetration: number;
  triggerBumpReaction: boolean;
}

export interface UnderworldInteractionEvent {
  entityKind: 'wonderland_character' | 'sentry' | 'player' | 'mob' | 'enemy' | 'boss';
  charId?: WonderlandCharacterId;
  sentryIndex?: number;
  actorId?: string;
  biologicalSex?: BiologicalSex;
  hp?: number;
  maxHp?: number;
  speakerName: string;
  line: string;
  mood: string;
  reason: 'auto_greet' | 'bump' | 'manual_talk' | 'choice_reply' | 'player_reply' | 'combat' | 'banter' | 'defeat';
  voice: UnderworldVoiceProfile;
  passageTitle?: string;
  chapterRef?: string;
}

export const PLAYER_VOICE_PROFILE: UnderworldVoiceProfile = {
  pitch: 0.92,
  rate: 1.06,
  volume: 0.9,
  genderHint: 'male',
  biologicalSex: 'male',
  styleTag: 'player-natural',
};

export type ConversationFloorPhase =
  | 'idle'
  | 'npc_speaking'
  | 'player_turn'
  | 'player_speaking'
  | 'pause';

export interface ConversationQueueItem {
  speakerKey: string;
  event: UnderworldInteractionEvent;
  durationSec: number;
  priority: 'normal' | 'reply';
}

export interface ConversationFloorState {
  phase: ConversationFloorPhase;
  activeSpeakerKey: string | null;
  activeEvent: UnderworldInteractionEvent | null;
  activeRemainingSec: number;
  pauseRemainingSec: number;
  lastNpcEvent: UnderworldInteractionEvent | null;
  playerTurnRemainingSec: number;
  playerTurnPaused: boolean;
  waitingQueue: ConversationQueueItem[];
  lastTurnEndedAtMs: number;
}

export const CONVERSATION_PAUSE_SEC = 0.42;
export const PLAYER_TURN_PATIENCE_SEC = 20.0;
export const MAX_CONVERSATION_QUEUE = 6;

export const PLAYER_UNDERWORLD_RADIUS = 0.42;

export const UNDERWORLD_CHARACTER_PHYSICS: Record<
  WonderlandCharacterId,
  UnderworldCharacterPhysicsProfile
> = {
  white_rabbit: {
    id: 'white_rabbit',
    collisionRadius: 0.58,
    greetRadius: 4.8,
    talkRadius: 3.6,
    bumpCooldownSec: 2.2,
    greetCooldownSec: 18,
    bumpBounceStrength: 1.4,
    bumpReactionLine:
      '"Oh! My ears and whiskers! Mind my brass pocket watch — you nearly bumped me two more days late!"',
    bumpMood: 'Flustered and dusting off his crimson waistcoat',
    voice: { pitch: 0.92, rate: 1.26, volume: 0.95, genderHint: 'male', biologicalSex: 'male', styleTag: 'frantic-tenor' },
    talkGestureEnergy: 1.55,
  },
  alice: {
    id: 'alice',
    collisionRadius: 0.56,
    greetRadius: 5.0,
    talkRadius: 3.8,
    bumpCooldownSec: 2.4,
    greetCooldownSec: 18,
    bumpBounceStrength: 0.9,
    bumpReactionLine:
      '"Oh! I do beg your pardon! Everyone in Wonderland rushes about so unexpectedly — are you quite alright?"',
    bumpMood: 'Polite and steadying her blue pinafore',
    voice: { pitch: 1.38, rate: 1.02, volume: 0.92, genderHint: 'female', biologicalSex: 'female', styleTag: 'bright-curious' },
    talkGestureEnergy: 1.05,
  },
  caterpillar: {
    id: 'caterpillar',
    collisionRadius: 0.88,
    greetRadius: 4.9,
    talkRadius: 4.0,
    bumpCooldownSec: 2.6,
    greetCooldownSec: 20,
    bumpBounceStrength: 1.1,
    bumpReactionLine:
      '"Keep your temper — and keep off my mushroom stalk! Do you think you can explain yourself?"',
    bumpMood: 'Puffing a cool ring of blue smoke in mild annoyance',
    voice: { pitch: 0.56, rate: 0.72, volume: 0.96, genderHint: 'male', biologicalSex: 'male', styleTag: 'languid-bass' },
    talkGestureEnergy: 0.75,
  },
  cheshire_cat: {
    id: 'cheshire_cat',
    collisionRadius: 0.68,
    greetRadius: 5.2,
    talkRadius: 4.2,
    bumpCooldownSec: 2.4,
    greetCooldownSec: 19,
    bumpBounceStrength: 0.8,
    bumpReactionLine:
      '"Prrrr — careful there! If you push right through me, you might only bump my grin!"',
    bumpMood: 'Purring wickedly while flickering along the oak bough',
    voice: { pitch: 1.24, rate: 0.88, volume: 0.92, genderHint: 'female', biologicalSex: 'female', styleTag: 'silky-sly' },
    talkGestureEnergy: 0.95,
  },
  mad_hatter: {
    id: 'mad_hatter',
    collisionRadius: 0.62,
    greetRadius: 5.0,
    talkRadius: 3.9,
    bumpCooldownSec: 2.2,
    greetCooldownSec: 17,
    bumpBounceStrength: 1.25,
    bumpReactionLine:
      '"Mind the porcelain! You nearly spilled six o’clock tea right into my 10/6 hat! Clean cup, move down!"',
    bumpMood: 'Rattling saucer wildly and adjusting top hat',
    voice: { pitch: 0.86, rate: 1.2, volume: 0.96, genderHint: 'male', biologicalSex: 'male', styleTag: 'manic-baritone' },
    talkGestureEnergy: 1.65,
  },
  march_hare: {
    id: 'march_hare',
    collisionRadius: 0.62,
    greetRadius: 5.0,
    talkRadius: 3.8,
    bumpCooldownSec: 2.1,
    greetCooldownSec: 17,
    bumpBounceStrength: 1.35,
    bumpReactionLine:
      '"Careful with my ears! I just oiled them with the BEST butter! Have some imaginary wine instead!"',
    bumpMood: 'Twitching crooked ears excitedly',
    voice: { pitch: 0.94, rate: 1.28, volume: 0.94, genderHint: 'male', biologicalSex: 'male', styleTag: 'jittery-high' },
    talkGestureEnergy: 1.7,
  },
  dormouse: {
    id: 'dormouse',
    collisionRadius: 0.66,
    greetRadius: 4.5,
    talkRadius: 3.6,
    bumpCooldownSec: 2.8,
    greetCooldownSec: 22,
    bumpBounceStrength: 0.75,
    bumpReactionLine:
      '"Mmph! Who pinched the teapot? I wasn’t asleep... Elsie, Lacie, and Tillie lived in a treacle-well..."',
    bumpMood: 'Startled awake atop the porcelain teapot rim',
    voice: { pitch: 1.54, rate: 0.74, volume: 0.85, genderHint: 'female', biologicalSex: 'female', styleTag: 'sleepy-murmur' },
    talkGestureEnergy: 0.65,
  },
  queen_of_hearts: {
    id: 'queen_of_hearts',
    collisionRadius: 0.72,
    greetRadius: 5.6,
    talkRadius: 4.2,
    bumpCooldownSec: 2.0,
    greetCooldownSec: 16,
    bumpBounceStrength: 1.6,
    bumpReactionLine:
      '"HOW DARE YOU BUMP INTO ROYALTY?! Drop that hedgehog mallet! OFF WITH THEIR HEAD!"',
    bumpMood: 'Turning scarlet with apoplectic fury',
    voice: { pitch: 1.14, rate: 1.16, volume: 1.0, genderHint: 'female', biologicalSex: 'female', styleTag: 'booming-tyrant' },
    talkGestureEnergy: 1.75,
  },
  mock_turtle: {
    id: 'mock_turtle',
    collisionRadius: 0.76,
    greetRadius: 5.0,
    talkRadius: 4.0,
    bumpCooldownSec: 2.6,
    greetCooldownSec: 20,
    bumpBounceStrength: 0.95,
    bumpReactionLine:
      '"*Sniffle!* Even my own shell gets bumped... oh, what sorrow! Still, mind the tide pool by my flippers."',
    bumpMood: 'Wiping a theatrical tear with one flipper',
    voice: { pitch: 0.62, rate: 0.78, volume: 0.9, genderHint: 'male', biologicalSex: 'male', styleTag: 'melancholic-deep' },
    talkGestureEnergy: 0.8,
  },
  red_queen: {
    id: 'red_queen',
    collisionRadius: 0.66,
    greetRadius: 5.5,
    talkRadius: 4.0,
    bumpCooldownSec: 2.0,
    greetCooldownSec: 16,
    bumpBounceStrength: 1.45,
    bumpReactionLine:
      '"Stand up straight and stop blocking the chess square! Run twice as fast if you want to pass me!"',
    bumpMood: 'Correcting posture briskly while pumping elbows in place',
    voice: { pitch: 1.18, rate: 1.3, volume: 0.98, genderHint: 'female', biologicalSex: 'female', styleTag: 'crisp-governess' },
    talkGestureEnergy: 1.5,
  },
  white_queen: {
    id: 'white_queen',
    collisionRadius: 0.64,
    greetRadius: 5.0,
    talkRadius: 3.9,
    bumpCooldownSec: 2.4,
    greetCooldownSec: 18,
    bumpBounceStrength: 0.9,
    bumpReactionLine:
      '"Oh! Oh! I already felt that bump yesterday before you even stepped here! Mind my brooch pin!"',
    bumpMood: 'Fluttering crooked shawl backwards in time',
    voice: { pitch: 1.46, rate: 1.08, volume: 0.9, genderHint: 'female', biologicalSex: 'female', styleTag: 'breathless-flutter' },
    talkGestureEnergy: 1.25,
  },
  humpty_dumpty: {
    id: 'humpty_dumpty',
    collisionRadius: 0.88,
    greetRadius: 5.2,
    talkRadius: 4.2,
    bumpCooldownSec: 2.2,
    greetCooldownSec: 18,
    bumpBounceStrength: 1.35,
    bumpReactionLine:
      '"WHOA! Stop shaking my narrow brick wall! If I fell off — well, I shan’t — mind the cravat!"',
    bumpMood: 'Wobbling precariously while glaring loftily',
    voice: { pitch: 0.72, rate: 0.9, volume: 0.97, genderHint: 'male', biologicalSex: 'male', styleTag: 'pompous-resonant' },
    talkGestureEnergy: 1.2,
  },
  tweedledum: {
    id: 'tweedledum',
    collisionRadius: 0.66,
    greetRadius: 4.8,
    talkRadius: 3.8,
    bumpCooldownSec: 2.2,
    greetCooldownSec: 17,
    bumpBounceStrength: 1.2,
    bumpReactionLine:
      '"Hey! You jostled my bolster armor! First you must pay for looking, nohow — and hands off my rattle!"',
    bumpMood: 'Puffing cheeks beside his twin',
    voice: { pitch: 0.88, rate: 1.14, volume: 0.94, genderHint: 'male', biologicalSex: 'male', styleTag: 'bouncing-boy' },
    talkGestureEnergy: 1.4,
  },
  tweedledee: {
    id: 'tweedledee',
    collisionRadius: 0.66,
    greetRadius: 4.8,
    talkRadius: 3.8,
    bumpCooldownSec: 2.2,
    greetCooldownSec: 17,
    bumpBounceStrength: 1.2,
    bumpReactionLine:
      '"Contrariwise! You didn’t bump me at all — I bumped you inside the Red King’s dream! That’s logic!"',
    bumpMood: 'Wagging finger triumphantly at his syllogism',
    voice: { pitch: 0.93, rate: 1.12, volume: 0.94, genderHint: 'male', biologicalSex: 'male', styleTag: 'mirror-twin' },
    talkGestureEnergy: 1.45,
  },
  white_knight: {
    id: 'white_knight',
    collisionRadius: 0.92,
    greetRadius: 5.5,
    talkRadius: 4.2,
    bumpCooldownSec: 2.5,
    greetCooldownSec: 19,
    bumpBounceStrength: 1.0,
    bumpReactionLine:
      '"Oops! Mind the mousetraps and beehive on my saddle — whenever someone bumps me, I tip forward. It’s my own invention!"',
    bumpMood: 'Tipping visor cheerfully after steadying his white steed',
    voice: { pitch: 0.76, rate: 0.94, volume: 0.94, genderHint: 'male', biologicalSex: 'male', styleTag: 'gentle-eccentric' },
    talkGestureEnergy: 1.15,
  },
  jabberwock: {
    id: 'jabberwock',
    collisionRadius: 0.98,
    greetRadius: 6.2,
    talkRadius: 4.6,
    bumpCooldownSec: 2.2,
    greetCooldownSec: 18,
    bumpBounceStrength: 1.85,
    bumpReactionLine:
      '"*WHIFFLE-ROAR!* Beware the claws that catch! Unless you carry a keen Vorpal Blade, give the Tumtum tree room!"',
    bumpMood: 'Eyes of flame flaring beside the Tulgey branches',
    voice: { pitch: 0.44, rate: 0.78, volume: 1.0, genderHint: 'male', biologicalSex: 'male', styleTag: 'dragon-growl' },
    talkGestureEnergy: 1.6,
  },
};

export const UNDERWORLD_SENTRY_PROFILE: UnderworldSentryVoiceProfile = {
  collisionRadius: 0.56,
  greetRadius: 4.4,
  bumpBounceStrength: 1.5,
  alertLines: [
    'HALT! SUB-GRID SENTRY ACTIVE — IDENTIFY YOUR CIRCUIT!',
    'SCANNING INTRUDER... WIRE A LOGIC GATE TO PROCEED!',
    'BEEP-BOOP! KEEP CLEAR OF THE UNDERWORLD CONDUIT!',
  ],
  bumpLines: [
    'CONTACT DETECTED! DEFLECTING — BATTERY PULSE DISCHARGED!',
    'COLLISION ALERT! STEP BACK FROM SENTRY CHASSIS!',
    'ZAP! UNAUTHORIZED TOUCH ON ROBOT ODYSSEY PATROL UNIT!',
  ],
  voice: { pitch: 0.62, rate: 1.04, volume: 0.92, genderHint: 'male', biologicalSex: 'male', styleTag: 'titan-sentry' },
};

export function getCharacterPhysicsProfile(
  charId: WonderlandCharacterId
): UnderworldCharacterPhysicsProfile {
  return UNDERWORLD_CHARACTER_PHYSICS[charId];
}

export function createEntityRuntimeState(
  id: string,
  x: number,
  z: number
): UnderworldEntityRuntimeState {
  return {
    id,
    x,
    z,
    yawOffset: 0,
    bumpTimer: 0,
    bumpDirX: 0,
    bumpDirZ: 0,
    speakTimer: 0,
    greetCooldown: 0,
    bumpCooldown: 0,
    activeSpeechLine: '',
    activeSpeechSpeaker: '',
    wasInGreetRange: false,
    lastLineIndex: 0,
  };
}

/**
 * Resolves solid physical contact between the player and a character in XZ space.
 * Returns separated player coordinates so the player never ghosts through NPCs.
 */
export function resolvePlayerCharacterCollision(
  playerX: number,
  playerZ: number,
  playerRadius: number,
  charX: number,
  charZ: number,
  charRadius: number,
  bumpCooldown: number
): UnderworldCollisionResult {
  const dx = playerX - charX;
  const dz = playerZ - charZ;
  const distSq = dx * dx + dz * dz;
  const minDist = playerRadius + charRadius;

  if (distSq >= minDist * minDist) {
    return {
      collided: false,
      separatedX: playerX,
      separatedZ: playerZ,
      normalX: 0,
      normalZ: 0,
      penetration: 0,
      triggerBumpReaction: false,
    };
  }

  const dist = Math.sqrt(Math.max(1e-8, distSq));
  const nx = dist > 1e-4 ? dx / dist : 0;
  const nz = dist > 1e-4 ? dz / dist : 1;
  const penetration = minDist - dist;

  return {
    collided: true,
    separatedX: charX + nx * (minDist + 0.015),
    separatedZ: charZ + nz * (minDist + 0.015),
    normalX: nx,
    normalZ: nz,
    penetration,
    triggerBumpReaction: bumpCooldown <= 0,
  };
}

/**
 * Shortest signed angular difference from angle `a` to angle `b` in [-PI, PI].
 */
export function shortestAngleDelta(fromRad: number, toRad: number): number {
  let d = (toRad - fromRad) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Computes world-space yaw (Three.js +Z forward convention) for a character to face the player.
 */
export function computeFacingYawToward(
  charX: number,
  charZ: number,
  targetX: number,
  targetZ: number
): number {
  return Math.atan2(targetX - charX, targetZ - charZ);
}

/**
 * Smoothly steps an entity's timers, facing angle toward the player, and proximity auto-greet.
 */
export function stepUnderworldCharacterInteraction(
  rt: UnderworldEntityRuntimeState,
  spec: WonderlandCharacterSpec,
  playerX: number,
  playerZ: number,
  dt: number,
  playerRadius = PLAYER_UNDERWORLD_RADIUS,
  canAutoSpeak = true,
  allowAutoGreet = false
): {
  collision: UnderworldCollisionResult;
  event: UnderworldInteractionEvent | null;
  inGreetRange: boolean;
  inTalkRange: boolean;
  distance: number;
} {
  const prof = getCharacterPhysicsProfile(spec.id);
  rt.bumpTimer = Math.max(0, rt.bumpTimer - dt);
  rt.speakTimer = Math.max(0, rt.speakTimer - dt);
  rt.greetCooldown = Math.max(0, rt.greetCooldown - dt);
  rt.bumpCooldown = Math.max(0, rt.bumpCooldown - dt);

  // Solid physical collision separation
  const collision = resolvePlayerCharacterCollision(
    playerX,
    playerZ,
    playerRadius,
    rt.x,
    rt.z,
    prof.collisionRadius,
    rt.bumpCooldown
  );

  const distAfter = Math.hypot(collision.separatedX - rt.x, collision.separatedZ - rt.z);
  const inGreetRange = distAfter <= prof.greetRadius;
  const inTalkRange = distAfter <= prof.talkRadius;

  // Smoothly rotate character to physically face the player when nearby
  const targetOffset = inGreetRange
    ? shortestAngleDelta(spec.facingRad, computeFacingYawToward(rt.x, rt.z, collision.separatedX, collision.separatedZ))
    : 0;
  const blend = Math.min(1, dt * 6.5);
  rt.yawOffset += shortestAngleDelta(rt.yawOffset, targetOffset) * blend;

  let event: UnderworldInteractionEvent | null = null;

  if (collision.triggerBumpReaction) {
    rt.bumpTimer = 0.65;
    rt.bumpDirX = -collision.normalX;
    rt.bumpDirZ = -collision.normalZ;
    rt.bumpCooldown = prof.bumpCooldownSec;
    rt.greetCooldown = Math.max(rt.greetCooldown, 6.0);
    if (canAutoSpeak) {
      rt.activeSpeechSpeaker = spec.name;
      rt.activeSpeechLine = prof.bumpReactionLine;
      rt.speakTimer = estimateSpeechDurationSec(prof.bumpReactionLine, prof.voice.rate);
    }
    event = {
      entityKind: 'wonderland_character',
      charId: spec.id,
      speakerName: spec.name,
      line: prof.bumpReactionLine,
      mood: prof.bumpMood,
      reason: 'bump',
      voice: prof.voice,
    };
  } else if (allowAutoGreet && inGreetRange && !rt.wasInGreetRange && rt.greetCooldown <= 0) {
    const useGreeting = rt.lastLineIndex === 0;
    const chosenLine = useGreeting
      ? spec.openingGreeting
      : spec.idleBarks[(rt.lastLineIndex - 1) % spec.idleBarks.length];
    rt.lastLineIndex += 1;
    rt.greetCooldown = prof.greetCooldownSec;
    if (canAutoSpeak) {
      rt.activeSpeechSpeaker = spec.name;
      rt.activeSpeechLine = chosenLine;
      rt.speakTimer = estimateSpeechDurationSec(chosenLine, prof.voice.rate);
    }
    event = {
      entityKind: 'wonderland_character',
      charId: spec.id,
      speakerName: spec.name,
      line: chosenLine,
      mood: spec.personalitySummary,
      reason: 'auto_greet',
      voice: prof.voice,
    };
  }

  rt.wasInGreetRange = inGreetRange;

  return {
    collision,
    event,
    inGreetRange,
    inTalkRange,
    distance: distAfter,
  };
}

/**
 * Estimates how long a character should animate speaking and keep their speech bubble up.
 * No upper cap: characters speak their entire line regardless of length.
 */
export function estimateSpeechDurationSec(text: string, rate = 1.0): number {
  const clean = text.replace(/\s+/g, ' ').trim();
  const words = clean ? clean.split(' ').length : 0;
  const wordsPerSec = 2.6 * Math.max(0.6, Math.min(1.6, rate));
  return Math.max(3.6, words / wordsPerSec + 1.8);
}

/**
 * Adds talking animation (head nod, arm gesture, mouth pulse) & bump recoil
 * on top of the character's base literary behavior pose.
 */
export function applyInteractionPoseOverlay(
  basePose: WonderlandPoseOutput,
  rt: UnderworldEntityRuntimeState,
  charId: WonderlandCharacterId,
  elapsedSec: number
): WonderlandPoseOutput & { mouthOpen: number; isSpeaking: boolean; isBumped: boolean } {
  const prof = getCharacterPhysicsProfile(charId);
  const isSpeaking = rt.speakTimer > 0 && rt.activeSpeechLine.length > 0;
  const isBumped = rt.bumpTimer > 0;

  let offsetX = basePose.offsetX;
  let offsetY = basePose.offsetY;
  let offsetZ = basePose.offsetZ;
  let bodyPitch = basePose.bodyPitch;
  let bodyRoll = basePose.bodyRoll;
  let headTilt = basePose.headTilt;
  let armSwing = basePose.armSwing;
  let mouthOpen = 0;

  if (isSpeaking) {
    const e = prof.talkGestureEnergy;
    const cadence = 10.5 * prof.voice.rate;
    mouthOpen = 0.25 + 0.75 * Math.abs(Math.sin(elapsedSec * cadence));
    headTilt += Math.sin(elapsedSec * 5.2 * prof.voice.rate) * 0.1 * e;
    bodyPitch += Math.sin(elapsedSec * 4.0) * 0.055 * e;
    armSwing += Math.sin(elapsedSec * 6.5 * prof.voice.rate) * 0.28 * e;
    offsetY += Math.abs(Math.sin(elapsedSec * 4.8)) * 0.045 * Math.min(1.3, e);
  }

  if (isBumped) {
    const t = Math.max(0, Math.min(1, rt.bumpTimer / 0.65));
    const impulse = Math.sin(t * Math.PI) * 0.34;
    offsetX += rt.bumpDirX * impulse;
    offsetZ += rt.bumpDirZ * impulse;
    offsetY += Math.sin(t * Math.PI) * 0.22;
    bodyPitch -= Math.sin(t * Math.PI) * 0.24;
    bodyRoll += Math.sin(t * Math.PI * 3.0) * 0.18 * t;
    armSwing += Math.sin(t * Math.PI) * 0.65;
  }

  return {
    ...basePose,
    offsetX,
    offsetY,
    offsetZ,
    yawOffset: rt.yawOffset,
    bodyPitch,
    bodyRoll,
    headTilt,
    armSwing,
    mouthOpen,
    isSpeaking,
    isBumped,
  };
}

/**
 * Finds the nearest Wonderland character in range for [E] key interaction.
 */
export function findNearestInteractableWonderlandCharacter(
  rigs: Array<{ spec: WonderlandCharacterSpec; baseX: number; baseZ: number }>,
  playerX: number,
  playerZ: number,
  extraRange = 0.6
): { spec: WonderlandCharacterSpec; distance: number } | null {
  let best: { spec: WonderlandCharacterSpec; distance: number } | null = null;
  for (const r of rigs) {
    const prof = getCharacterPhysicsProfile(r.spec.id);
    const d = Math.hypot(playerX - r.baseX, playerZ - r.baseZ);
    if (d <= prof.talkRadius + extraRange && (!best || d < best.distance)) {
      best = { spec: r.spec, distance: d };
    }
  }
  return best;
}

/**
 * Cleans literary stage-direction parentheses or asterisks so TTS reads spoken dialogue naturally.
 */
export function stripStageDirectionsForSpeech(text: string): string {
  return text
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\*[^*]*\*/g, ' ')
    .replace(/["“”]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface NeuralSpeechStatus {
  state: 'idle' | 'loading' | 'playing' | 'error';
  voice: string;
  model: string;
  personaLabel: string;
  biologicalSex: BiologicalSex;
  errorMessage?: string;
}

export interface SpeakUnderworldLineOptions {
  mood?: string;
  speakerName?: string;
  onNeuralMeta?: (meta: NeuralSpeechStatus) => void;
}

interface CachedClientAudio {
  audioBuffer: AudioBuffer | null;
  objectUrl: string | null;
  voice: string;
  model: string;
  personaLabel: string;
}

const MAX_CLIENT_AUDIO_CACHE = 128;
const clientAudioCache = new Map<string, CachedClientAudio>();
const clientInFlight = new Map<string, Promise<CachedClientAudio>>();

let sharedTtsAudioCtx: AudioContext | null = null;
let audioUnlockAttached = false;

function getOrCreateTtsAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedTtsAudioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      sharedTtsAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (!audioUnlockAttached) {
    audioUnlockAttached = true;
    const unlock = (): void => {
      if (sharedTtsAudioCtx && sharedTtsAudioCtx.state === 'suspended') {
        void sharedTtsAudioCtx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }
  if (sharedTtsAudioCtx.state === 'suspended') {
    void sharedTtsAudioCtx.resume().catch(() => {});
  }
  return sharedTtsAudioCtx;
}

let activeSpeechToken = 0;
let activeSpeechInProgress = false;
let activeAudioEl: HTMLAudioElement | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeGainNode: GainNode | null = null;
let activeAbortController: AbortController | null = null;
let activeNeuralStatus: NeuralSpeechStatus = {
  state: 'idle',
  voice: '',
  model: '',
  personaLabel: '',
  biologicalSex: 'male',
};

function touchClientCache(key: string, entry: CachedClientAudio): void {
  if (clientAudioCache.has(key)) {
    clientAudioCache.delete(key);
  }
  clientAudioCache.set(key, entry);
  while (clientAudioCache.size > MAX_CLIENT_AUDIO_CACHE) {
    const oldestKey = clientAudioCache.keys().next().value;
    if (oldestKey === undefined) break;
    const evicted = clientAudioCache.get(oldestKey);
    clientAudioCache.delete(oldestKey);
    if (evicted?.objectUrl && typeof URL !== 'undefined') {
      try {
        URL.revokeObjectURL(evicted.objectUrl);
      } catch {
        // Ignore revoke errors
      }
    }
  }
}

export function getActiveNeuralSpeechStatus(): NeuralSpeechStatus {
  return { ...activeNeuralStatus };
}

export interface SpeechChunkProgress {
  chunkIndex: number;
  totalChunks: number;
  chunkText: string;
  chunks: string[];
}

/**
 * Deterministically maps elapsed progress [0..1] across speech chunks weighted by
 * character length so 3D speech bubbles & dialog boxes auto-advance cleanly even
 * when voice audio is muted or loading.
 */
export function computeActiveChunkForProgress(
  chunks: string[],
  progress01: number
): SpeechChunkProgress {
  if (chunks.length === 0) {
    return { chunkIndex: 0, totalChunks: 0, chunkText: '', chunks: [] };
  }
  const p = Math.max(0, Math.min(1, progress01));
  const weights = chunks.map((c) => Math.max(12, c.length));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  const target = p * totalWeight;
  let running = 0;
  let chosen = chunks.length - 1;
  for (let i = 0; i < chunks.length; i++) {
    running += weights[i];
    if (target < running) {
      chosen = i;
      break;
    }
  }
  return {
    chunkIndex: chosen,
    totalChunks: chunks.length,
    chunkText: chunks[chosen],
    chunks,
  };
}

/**
 * Returns true while neural voice playback (fetching or playing) is active.
 * Used by the Conversation Floor so timers never cut off long utterances early.
 */
export function isUnderworldSpeechActive(): boolean {
  return activeSpeechInProgress;
}

/**
 * Splits long literary passages or multi-stanza verses into sentence/paragraph chunks
 * safe for responsive lookahead streaming without dropping or truncating a single word.
 */
export function splitSpeechIntoChunks(text: string, maxChunkLen = 170): string[] {
  const limit = Math.max(40, maxChunkLen);
  const paragraphs = text
    .split(/\n+/)
    .map((p) => stripStageDirectionsForSpeech(p))
    .filter((p) => p.length > 0);
  const chunks: string[] = [];

  for (const para of paragraphs) {
    if (para.length <= limit) {
      chunks.push(para);
      continue;
    }
    const sentences = para.match(/[^.!?;:]+[.!?;:]*\s*/g) ?? [para];
    let current = '';
    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();
      if (!sentence) continue;
      if (sentence.length <= limit) {
        if (!current) {
          current = sentence;
        } else if (current.length + 1 + sentence.length <= limit) {
          current = `${current} ${sentence}`;
        } else {
          chunks.push(current);
          current = sentence;
        }
      } else {
        if (current) {
          chunks.push(current);
          current = '';
        }
        const words = sentence.split(/\s+/);
        for (const word of words) {
          if (!current) {
            current = word;
          } else if (current.length + 1 + word.length <= limit) {
            current = `${current} ${word}`;
          } else {
            chunks.push(current);
            current = word;
          }
        }
      }
    }
    if (current) chunks.push(current);
  }
  return chunks;
}

/**
 * Splits a full line for lowest possible time-to-first-audio without dropping a single word:
 * - Chunk 0 breaks at the first natural sentence/clause boundary (<= firstChunkMax chars).
 * - Remaining chunks target <= restChunkMax chars so dual parallel workers stay ahead of playback.
 */
export function splitSpeechForFastPlayback(
  text: string,
  firstChunkMax = 80,
  restChunkMax = 115
): string[] {
  const full = splitSpeechIntoChunks(text, restChunkMax);
  if (full.length === 0) return [];

  const head = full[0];
  if (head.length <= firstChunkMax) return full;

  // Prefer breaking at the first complete sentence boundary inside head.
  const sentenceMatches = head.match(/[^.!?;:]+[.!?;:]+/g);
  if (sentenceMatches && sentenceMatches[0]) {
    const firstSentence = sentenceMatches[0].trim();
    if (firstSentence.length >= 8 && firstSentence.length <= firstChunkMax) {
      const remainder = head.slice(head.indexOf(firstSentence) + firstSentence.length).trim();
      const tail = remainder ? splitSpeechIntoChunks(remainder, restChunkMax) : [];
      return [firstSentence, ...tail, ...full.slice(1)];
    }
  }

  // Otherwise break at a natural clause boundary (em-dash, comma) within firstChunkMax.
  const slice = head.slice(0, firstChunkMax + 1);
  const clauseIdx = Math.max(slice.lastIndexOf('—'), slice.lastIndexOf(','), slice.lastIndexOf(' - '));
  if (clauseIdx >= 14) {
    const cutAt = clauseIdx + (slice[clauseIdx] === ' ' ? 3 : 1);
    const firstPart = head.slice(0, cutAt).trim();
    const restPart = head.slice(cutAt).trim();
    if (firstPart && restPart) {
      const tail = splitSpeechIntoChunks(restPart, restChunkMax);
      return [firstPart, ...tail, ...full.slice(1)];
    }
  }

  // Final word-boundary fallback (strictly lossless).
  const spaceIdx = slice.lastIndexOf(' ');
  if (spaceIdx >= 14) {
    const firstPart = head.slice(0, spaceIdx).trim();
    const restPart = head.slice(spaceIdx + 1).trim();
    if (firstPart && restPart) {
      const tail = splitSpeechIntoChunks(restPart, restChunkMax);
      return [firstPart, ...tail, ...full.slice(1)];
    }
  }

  return full;
}

const MIN_TTS_REQUEST_GAP_MS = 200;
const MAX_TTS_RATE_LIMIT_RETRIES = 3;
let lastTtsNetworkRequestMs = 0;

/** Parses an HTTP Retry-After header (seconds or HTTP-date) or JSON fallback into bounded ms. */
export function parseRetryAfterMs(
  headerValue: string | null | undefined,
  bodyRetryAfterSec?: unknown
): number {
  if (typeof headerValue === 'string' && headerValue.trim().length > 0) {
    const trimmed = headerValue.trim();
    const asNum = Number(trimmed);
    if (Number.isFinite(asNum) && asNum > 0) {
      return Math.min(30_000, Math.max(500, Math.round(asNum * 1000)));
    }
    const asDate = Date.parse(trimmed);
    if (Number.isFinite(asDate)) {
      return Math.min(30_000, Math.max(500, asDate - Date.now()));
    }
  }
  if (typeof bodyRetryAfterSec === 'number' && Number.isFinite(bodyRetryAfterSec) && bodyRetryAfterSec > 0) {
    return Math.min(30_000, Math.max(500, Math.round(bodyRetryAfterSec * 1000)));
  }
  return 2000;
}

function abortableSleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const onAbort = (): void => {
      window.clearTimeout(timer);
      cleanup();
      reject(new DOMException('Aborted', 'AbortError'));
    };
    const cleanup = (): void => {
      signal?.removeEventListener('abort', onAbort);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function fetchNeuralTtsChunk(params: {
  text: string;
  styleTag: string;
  biologicalSex: BiologicalSex;
  mood?: string;
  speakerName?: string;
  signal?: AbortSignal;
  urgent?: boolean;
}): Promise<CachedClientAudio> {
  const casting = getCharacterVoiceCasting(params.styleTag, params.biologicalSex);
  const cacheKey = buildTtsCacheKey(
    params.text,
    casting.voice,
    `${casting.speed.toFixed(2)}:${casting.dspPreset}`
  );

  const cached = clientAudioCache.get(cacheKey);
  if (cached) {
    touchClientCache(cacheKey, cached);
    return cached;
  }

  const inflight = clientInFlight.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const promise = (async () => {
    let lastError: Error | null = null;
    for (let attempt = 0; attempt <= MAX_TTS_RATE_LIMIT_RETRIES; attempt += 1) {
      if (!params.urgent || attempt > 0) {
        const gap = MIN_TTS_REQUEST_GAP_MS - (Date.now() - lastTtsNetworkRequestMs);
        if (gap > 0) {
          await abortableSleep(gap, params.signal);
        }
      }
      lastTtsNetworkRequestMs = Date.now();

      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: params.text,
          styleTag: params.styleTag,
          biologicalSex: params.biologicalSex,
          mood: params.mood ?? '',
          speakerName: params.speakerName ?? '',
        }),
        signal: params.signal,
      });

      if (resp.status === 429) {
        let retryBody: unknown;
        let errMsg = 'Rate limit reached — waiting to retry.';
        try {
          const json = (await resp.json()) as { error?: string; retryAfterSec?: number };
          if (json?.error) errMsg = json.error;
          retryBody = json?.retryAfterSec;
        } catch {
          // Ignore invalid JSON body
        }
        lastError = new Error(errMsg);
        if (attempt < MAX_TTS_RATE_LIMIT_RETRIES) {
          const waitMs = parseRetryAfterMs(resp.headers.get('Retry-After'), retryBody);
          await abortableSleep(waitMs, params.signal);
          continue;
        }
        throw lastError;
      }

      if (!resp.ok) {
        let errMsg = `HTTP ${resp.status}`;
        try {
          const json = (await resp.json()) as { error?: string };
          if (json?.error) errMsg = json.error;
        } catch {
          // Use HTTP status string
        }
        throw new Error(errMsg);
      }

      const returnedSex = resp.headers.get('X-TTS-Sex');
      if (returnedSex && returnedSex !== params.biologicalSex) {
        throw new Error(`Voice biological sex mismatch (${returnedSex} !== ${params.biologicalSex}).`);
      }

      const arrayBuffer = await resp.arrayBuffer();
      let audioBuffer: AudioBuffer | null = null;
      let objectUrl: string | null = null;
      const ctx = getOrCreateTtsAudioContext();
      if (ctx) {
        try {
          audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
        } catch {
          audioBuffer = null;
        }
      }
      if (!audioBuffer && typeof URL !== 'undefined') {
        const blob = new Blob([arrayBuffer], { type: resp.headers.get('Content-Type') || 'audio/wav' });
        objectUrl = URL.createObjectURL(blob);
      }

      const voice = resp.headers.get('X-TTS-Voice') || casting.displayVoice;
      const model = resp.headers.get('X-TTS-Model') || casting.preferredModel;
      const rawPersona = resp.headers.get('X-TTS-Persona');
      const personaLabel = rawPersona ? decodeURIComponent(rawPersona) : casting.personaLabel;

      const entry: CachedClientAudio = { audioBuffer, objectUrl, voice, model, personaLabel };
      touchClientCache(cacheKey, entry);
      return entry;
    }
    throw lastError ?? new Error('Voice synthesis rate limit exceeded.');
  })();

  clientInFlight.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    clientInFlight.delete(cacheKey);
  }
}

export function preloadUnderworldSpeechLine(
  text: string,
  profile: UnderworldVoiceProfile
): void {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  const chunks = splitSpeechForFastPlayback(text);
  if (chunks.length === 0) return;
  const effectiveSex: BiologicalSex =
    profile.biologicalSex ?? (profile.genderHint === 'female' ? 'female' : 'male');
  const casting = getCharacterVoiceCasting(profile.styleTag, effectiveSex);
  const cacheKey = buildTtsCacheKey(
    chunks[0],
    casting.voice,
    `${casting.speed.toFixed(2)}:${casting.dspPreset}`
  );
  if (clientAudioCache.has(cacheKey) || clientInFlight.has(cacheKey)) return;
  void fetchNeuralTtsChunk({
    text: chunks[0],
    styleTag: profile.styleTag,
    biologicalSex: effectiveSex,
  }).catch(() => {
    // Non-fatal speculative preload
  });
}

/**
 * Speaks a character's entire line aloud using the 100% local, offline
 * Kokoro-82M v1.0 Q8 neural TTS engine (24kHz studio mastered WAV audio) regardless of length.
 * Plays via Web Audio API AudioBufferSourceNode for near-zero (<1ms) audible start latency.
 */
export function speakUnderworldLine(
  text: string,
  profile: UnderworldVoiceProfile,
  enabled = true,
  onEnd?: () => void,
  onChunkChange?: (info: SpeechChunkProgress) => void,
  opts?: SpeakUnderworldLineOptions
): boolean {
  if (!enabled) return false;
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return false;
  }

  const chunks = splitSpeechForFastPlayback(text);
  if (chunks.length === 0) return false;

  const effectiveSex: BiologicalSex =
    profile.biologicalSex ?? (profile.genderHint === 'female' ? 'female' : 'male');
  const casting = getCharacterVoiceCasting(profile.styleTag, effectiveSex);

  stopUnderworldSpeech();
  activeSpeechToken += 1;
  const myToken = activeSpeechToken;
  activeSpeechInProgress = true;

  const controller = new AbortController();
  activeAbortController = controller;

  const emitMeta = (meta: NeuralSpeechStatus): void => {
    if (myToken !== activeSpeechToken) return;
    activeNeuralStatus = meta;
    opts?.onNeuralMeta?.(meta);
  };

  const triggerLookahead = (idx: number): void => {
    for (const lookahead of [idx + 1, idx + 2]) {
      if (lookahead < chunks.length) {
        fetchNeuralTtsChunk({
          text: chunks[lookahead],
          styleTag: profile.styleTag,
          biologicalSex: effectiveSex,
          mood: opts?.mood,
          speakerName: opts?.speakerName,
          signal: controller.signal,
        }).catch(() => {
          // Handled cleanly when that chunk's turn actually arrives
        });
      }
    }
  };

  const startEntryPlayback = (idx: number, entry: CachedClientAudio): void => {
    if (myToken !== activeSpeechToken) return;
    triggerLookahead(idx);

    const finishChunk = (): void => {
      if (myToken !== activeSpeechToken) return;
      if (idx + 1 < chunks.length) {
        void playChunk(idx + 1);
      } else {
        activeSpeechInProgress = false;
        activeAbortController = null;
        emitMeta({
          state: 'idle',
          voice: entry.voice,
          model: entry.model,
          personaLabel: entry.personaLabel,
          biologicalSex: effectiveSex,
        });
        onEnd?.();
      }
    };

    const ctx = entry.audioBuffer ? getOrCreateTtsAudioContext() : null;
    if (ctx && entry.audioBuffer) {
      let finished = false;
      const source = ctx.createBufferSource();
      const gainNode = ctx.createGain();
      source.buffer = entry.audioBuffer;
      gainNode.gain.value = Math.max(0.0, Math.min(1.0, profile.volume));
      source.connect(gainNode);
      gainNode.connect(ctx.destination);
      activeBufferSource = source;
      activeGainNode = gainNode;

      source.onended = () => {
        if (finished || myToken !== activeSpeechToken) return;
        finished = true;
        if (activeBufferSource === source) activeBufferSource = null;
        if (activeGainNode === gainNode) activeGainNode = null;
        try {
          source.disconnect();
          gainNode.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        finishChunk();
      };

      try {
        source.start(0);
        // Emit chunk sync & playing state synchronously with hardware AudioBufferSourceNode.start(0)
        onChunkChange?.({
          chunkIndex: idx,
          totalChunks: chunks.length,
          chunkText: chunks[idx],
          chunks,
        });
        emitMeta({
          state: 'playing',
          voice: entry.voice,
          model: entry.model,
          personaLabel: entry.personaLabel,
          biologicalSex: effectiveSex,
        });
      } catch (playErr) {
        finished = true;
        if (activeBufferSource === source) activeBufferSource = null;
        if (activeGainNode === gainNode) activeGainNode = null;
        activeSpeechInProgress = false;
        activeAbortController = null;
        const errMsg = playErr instanceof Error ? playErr.message : 'Web Audio playback failed.';
        emitMeta({
          state: 'error',
          voice: entry.voice,
          model: entry.model,
          personaLabel: entry.personaLabel,
          biologicalSex: effectiveSex,
          errorMessage: errMsg.slice(0, 120),
        });
      }
      return;
    }

    // HTML5 Audio fallback when AudioContext decoding is unavailable
    if (typeof Audio === 'undefined' || !entry.objectUrl) {
      activeSpeechInProgress = false;
      activeAbortController = null;
      emitMeta({
        state: 'error',
        voice: entry.voice,
        model: entry.model,
        personaLabel: entry.personaLabel,
        biologicalSex: effectiveSex,
        errorMessage: 'Browser audio playback unavailable.',
      });
      return;
    }
    const audio = new Audio(entry.objectUrl);
    audio.volume = Math.max(0.0, Math.min(1.0, profile.volume));
    audio.preload = 'auto';
    activeAudioEl = audio;

    let finished = false;
    audio.addEventListener(
      'ended',
      () => {
        if (finished || myToken !== activeSpeechToken) return;
        finished = true;
        if (activeAudioEl === audio) activeAudioEl = null;
        finishChunk();
      },
      { once: true }
    );
    audio.addEventListener(
      'error',
      () => {
        if (finished || myToken !== activeSpeechToken) return;
        finished = true;
        if (activeAudioEl === audio) activeAudioEl = null;
        activeSpeechInProgress = false;
        activeAbortController = null;
        emitMeta({
          state: 'error',
          voice: entry.voice,
          model: entry.model,
          personaLabel: entry.personaLabel,
          biologicalSex: effectiveSex,
          errorMessage: 'Browser audio playback failed.',
        });
      },
      { once: true }
    );

    void audio
      .play()
      .then(() => {
        if (finished || myToken !== activeSpeechToken) return;
        onChunkChange?.({
          chunkIndex: idx,
          totalChunks: chunks.length,
          chunkText: chunks[idx],
          chunks,
        });
        emitMeta({
          state: 'playing',
          voice: entry.voice,
          model: entry.model,
          personaLabel: entry.personaLabel,
          biologicalSex: effectiveSex,
        });
      })
      .catch((playErr) => {
        if (finished || myToken !== activeSpeechToken) return;
        finished = true;
        if (activeAudioEl === audio) activeAudioEl = null;
        activeSpeechInProgress = false;
        activeAbortController = null;
        const errMsg = playErr instanceof Error ? playErr.message : 'Playback blocked — click Replay (↺) to play.';
        emitMeta({
          state: 'error',
          voice: entry.voice,
          model: entry.model,
          personaLabel: entry.personaLabel,
          biologicalSex: effectiveSex,
          errorMessage: /interact|autoplay|notallowed/i.test(errMsg)
            ? 'Click ↺ Replay to unlock studio audio.'
            : errMsg.slice(0, 120),
        });
      });
  };

  const playChunk = async (idx: number): Promise<void> => {
    if (myToken !== activeSpeechToken) return;

    let entry: CachedClientAudio;
    try {
      entry = await fetchNeuralTtsChunk({
        text: chunks[idx],
        styleTag: profile.styleTag,
        biologicalSex: effectiveSex,
        mood: opts?.mood,
        speakerName: opts?.speakerName,
        signal: controller.signal,
        urgent: idx === 0,
      });
    } catch (err) {
      if (myToken !== activeSpeechToken || controller.signal.aborted) return;
      const msg = err instanceof Error ? err.message : 'Local neural voice synthesis failed.';
      activeSpeechInProgress = false;
      activeAudioEl = null;
      activeAbortController = null;
      emitMeta({
        state: 'error',
        voice: casting.displayVoice,
        model: casting.preferredModel,
        personaLabel: casting.personaLabel,
        biologicalSex: effectiveSex,
        errorMessage: msg.slice(0, 140),
      });
      return;
    }

    startEntryPlayback(idx, entry);
  };

  // Synchronous zero-latency path if chunk 0 is already decoded in browser RAM!
  const chunk0Key = buildTtsCacheKey(
    chunks[0],
    casting.voice,
    `${casting.speed.toFixed(2)}:${casting.dspPreset}`
  );
  const ramEntry = clientAudioCache.get(chunk0Key);
  if (ramEntry?.audioBuffer) {
    touchClientCache(chunk0Key, ramEntry);
    startEntryPlayback(0, ramEntry);
    return true;
  }

  emitMeta({
    state: 'loading',
    voice: casting.displayVoice,
    model: casting.preferredModel,
    personaLabel: casting.personaLabel,
    biologicalSex: effectiveSex,
  });

  void playChunk(0);
  return true;
}

export function stopUnderworldSpeech(): void {
  activeSpeechToken += 1;
  activeSpeechInProgress = false;
  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {
      // Ignore abort errors
    }
    activeAbortController = null;
  }
  if (activeBufferSource) {
    const src = activeBufferSource;
    activeBufferSource = null;
    try {
      src.onended = null;
      src.stop();
      src.disconnect();
    } catch {
      // Ignore already-stopped errors
    }
  }
  if (activeGainNode) {
    try {
      activeGainNode.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    activeGainNode = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.src = '';
    } catch {
      // Ignore audio element cleanup errors
    }
    activeAudioEl = null;
  }
  activeNeuralStatus = {
    state: 'idle',
    voice: '',
    model: '',
    personaLabel: '',
    biologicalSex: 'male',
  };
}

export function buildCharacterSpeechEvent(
  charId: WonderlandCharacterId,
  line: string,
  mood: string,
  reason: 'manual_talk' | 'choice_reply' | 'auto_greet' | 'bump',
  meta?: { passageTitle?: string; chapterRef?: string }
): UnderworldInteractionEvent {
  const spec = getWonderlandCharacterById(charId);
  const prof = getCharacterPhysicsProfile(charId);
  return {
    entityKind: 'wonderland_character',
    charId,
    speakerName: spec.name,
    line,
    mood,
    reason,
    voice: prof.voice,
    passageTitle: meta?.passageTitle,
    chapterRef: meta?.chapterRef,
  };
}

export function buildCharacterCanonPassageEvent(
  charId: WonderlandCharacterId,
  passageIndex: number,
  reason: 'manual_talk' | 'choice_reply' | 'auto_greet' = 'manual_talk'
): UnderworldInteractionEvent {
  const spec = getWonderlandCharacterById(charId);
  const prof = getCharacterPhysicsProfile(charId);
  const passage = getCanonPassageByIndex(charId, passageIndex);
  if (!passage) {
    return buildCharacterSpeechEvent(charId, spec.openingGreeting, spec.personalitySummary, reason);
  }
  return {
    entityKind: 'wonderland_character',
    charId,
    speakerName: spec.name,
    line: passage.text,
    mood: passage.moodAfter,
    reason,
    voice: prof.voice,
    passageTitle: passage.title,
    chapterRef: passage.chapterRef,
  };
}

export function buildSentryCanonPassageEvent(
  sentryIndex: number,
  passageIndex: number,
  reason: 'manual_talk' | 'auto_greet' = 'manual_talk'
): UnderworldInteractionEvent {
  const list = UNDERWORLD_SENTRY_CANON_PASSAGES;
  const safeIdx = ((passageIndex % list.length) + list.length) % list.length;
  const passage = list[safeIdx];
  return {
    entityKind: 'sentry',
    sentryIndex,
    speakerName: `SENTRY-${sentryIndex + 1}`,
    line: passage.text,
    mood: passage.moodAfter,
    reason,
    voice: UNDERWORLD_SENTRY_PROFILE.voice,
    passageTitle: passage.title,
    chapterRef: passage.chapterRef,
  };
}

export function getAllUnderworldCharactersCheck(): {
  wonderlandCount: number;
  profilesCount: number;
  allHaveVoice: boolean;
  allHaveCollision: boolean;
  allHaveBumpLine: boolean;
} {
  const ids = WONDERLAND_CHARACTERS.map((c) => c.id);
  const allHaveVoice = ids.every((id) => {
    const v = UNDERWORLD_CHARACTER_PHYSICS[id]?.voice;
    return Boolean(v && v.pitch >= 0.35 && v.rate >= 0.65 && v.volume > 0);
  });
  const allHaveCollision = ids.every((id) => {
    const p = UNDERWORLD_CHARACTER_PHYSICS[id];
    return Boolean(p && p.collisionRadius >= 0.45 && p.greetRadius > p.collisionRadius);
  });
  const allHaveBumpLine = ids.every((id) => {
    const p = UNDERWORLD_CHARACTER_PHYSICS[id];
    return Boolean(p && p.bumpReactionLine.length > 15);
  });
  return {
    wonderlandCount: ids.length,
    profilesCount: Object.keys(UNDERWORLD_CHARACTER_PHYSICS).length,
    allHaveVoice,
    allHaveCollision,
    allHaveBumpLine,
  };
}

/**
 * Pure Conversation Floor & Turn-Taking Engine.
 * Enforces:
 *   1. Single speaker at a time — all other characters wait in FIFO order.
 *   2. After EVERY character finishes speaking, the floor yields to the player
 *      ('player_turn') before the next waiting character may speak.
 *   3. When the player speaks, all characters listen quietly until the player
 *      finishes, then the addressed character replies in turn.
 */
export function createConversationFloorState(): ConversationFloorState {
  return {
    phase: 'idle',
    activeSpeakerKey: null,
    activeEvent: null,
    activeRemainingSec: 0,
    pauseRemainingSec: 0,
    lastNpcEvent: null,
    playerTurnRemainingSec: 0,
    playerTurnPaused: false,
    waitingQueue: [],
    lastTurnEndedAtMs: 0,
  };
}

export function getEventSpeakerKey(ev: UnderworldInteractionEvent): string {
  if (ev.entityKind === 'player') return 'player';
  if (ev.entityKind === 'sentry') {
    return `sentry:${ev.sentryIndex ?? ev.speakerName.toLowerCase()}`;
  }
  if (ev.entityKind === 'mob' || ev.entityKind === 'enemy' || ev.entityKind === 'boss') {
    return `actor:${ev.actorId ?? ev.speakerName.toLowerCase()}`;
  }
  return `char:${ev.charId ?? ev.speakerName.toLowerCase()}`;
}

export function requestConversationTurn(
  state: ConversationFloorState,
  ev: UnderworldInteractionEvent,
  opts?: { priority?: 'normal' | 'reply'; durationSec?: number }
): { started: boolean; queued: boolean; queuePosition: number } {
  const speakerKey = getEventSpeakerKey(ev);
  const durationSec = opts?.durationSec ?? estimateSpeechDurationSec(ev.line, ev.voice.rate);
  const priority = opts?.priority ?? 'normal';

  // If the floor is completely free, start speaking immediately!
  if (state.phase === 'idle') {
    state.phase = ev.entityKind === 'player' ? 'player_speaking' : 'npc_speaking';
    state.activeSpeakerKey = speakerKey;
    state.activeEvent = ev;
    state.activeRemainingSec = durationSec;
    if (ev.entityKind !== 'player') {
      state.lastNpcEvent = ev;
    }
    return { started: true, queued: false, queuePosition: 0 };
  }

  // Anyone else (or even the same NPC before their turn ends) waits politely in the queue
  const existingIdx = state.waitingQueue.findIndex((q) => q.speakerKey === speakerKey);
  if (existingIdx !== -1) {
    const existing = state.waitingQueue[existingIdx];
    existing.event = ev;
    existing.durationSec = durationSec;
    if (priority === 'reply' && existing.priority !== 'reply') {
      state.waitingQueue.splice(existingIdx, 1);
      state.waitingQueue.unshift(existing);
      existing.priority = 'reply';
      return { started: false, queued: true, queuePosition: 1 };
    }
    return { started: false, queued: true, queuePosition: existingIdx + 1 };
  }

  const item: ConversationQueueItem = { speakerKey, event: ev, durationSec, priority };
  if (priority === 'reply') {
    const firstAmbient = state.waitingQueue.findIndex((q) => q.priority !== 'reply');
    if (firstAmbient === -1) {
      state.waitingQueue.push(item);
    } else {
      state.waitingQueue.splice(firstAmbient, 0, item);
    }
  } else {
    state.waitingQueue.push(item);
  }

  if (state.waitingQueue.length > MAX_CONVERSATION_QUEUE) {
    // Drop oldest ambient request first so replies are never lost
    let dropIdx = -1;
    for (let i = state.waitingQueue.length - 1; i >= 0; i--) {
      if (state.waitingQueue[i].priority !== 'reply') {
        dropIdx = i;
        break;
      }
    }
    state.waitingQueue.splice(dropIdx !== -1 ? dropIdx : state.waitingQueue.length - 1, 1);
  }

  const queuePosition = state.waitingQueue.findIndex((q) => q.speakerKey === speakerKey) + 1;
  return { started: false, queued: true, queuePosition };
}

export function buildPlayerSpeechEvent(line: string, targetSpeakerName?: string): UnderworldInteractionEvent {
  const clean = line.replace(/\s+/g, ' ').trim();
  return {
    entityKind: 'player',
    speakerName: 'You',
    line: clean,
    mood: targetSpeakerName ? `Speaking to ${targetSpeakerName}` : 'Speaking aloud',
    reason: 'player_reply',
    voice: PLAYER_VOICE_PROFILE,
  };
}

/**
 * Player takes the floor to speak aloud. Every NPC waits quietly while the player speaks,
 * and if `replyEvent` is provided, it is placed at the front of the queue to respond next.
 */
export function submitPlayerTurn(
  state: ConversationFloorState,
  playerText: string,
  replyEvent?: UnderworldInteractionEvent | null,
  playerDurationSec?: number
): { playerEvent: UnderworldInteractionEvent; queuedReply: boolean } {
  const clean = playerText.replace(/\s+/g, ' ').trim();
  const targetName = replyEvent?.speakerName ?? state.lastNpcEvent?.speakerName;
  const playerEvent = buildPlayerSpeechEvent(clean, targetName);
  const dur = playerDurationSec ?? Math.max(2.0, estimateSpeechDurationSec(clean, PLAYER_VOICE_PROFILE.rate));

  state.phase = 'player_speaking';
  state.activeSpeakerKey = 'player';
  state.activeEvent = playerEvent;
  state.activeRemainingSec = dur;
  state.playerTurnRemainingSec = 0;
  state.playerTurnPaused = false;

  let queuedReply = false;
  if (replyEvent) {
    state.lastNpcEvent = replyEvent;
    requestConversationTurn(state, replyEvent, { priority: 'reply' });
    queuedReply = true;
  }
  return { playerEvent, queuedReply };
}

/**
 * Finishes the active speaker's utterance immediately (e.g. TTS onend or "Done Speaking").
 * NPC finishing -> yields floor to player ('player_turn').
 * Player finishing -> brief pause, then next queued speaker responds.
 */
export function finishActiveSpeech(state: ConversationFloorState): { enteredPlayerTurn: boolean; enteredPause: boolean } {
  if (state.phase === 'npc_speaking') {
    state.lastNpcEvent = state.activeEvent;
    state.activeSpeakerKey = null;
    state.activeEvent = null;
    state.activeRemainingSec = 0;
    state.phase = 'player_turn';
    state.playerTurnRemainingSec = PLAYER_TURN_PATIENCE_SEC;
    state.playerTurnPaused = false;
    return { enteredPlayerTurn: true, enteredPause: false };
  }
  if (state.phase === 'player_speaking') {
    state.activeSpeakerKey = null;
    state.activeEvent = null;
    state.activeRemainingSec = 0;
    state.phase = 'pause';
    state.pauseRemainingSec = CONVERSATION_PAUSE_SEC;
    return { enteredPlayerTurn: false, enteredPause: true };
  }
  return { enteredPlayerTurn: false, enteredPause: false };
}

/**
 * Player explicitly passes / yields their turn so waiting characters may speak immediately.
 */
export function passPlayerTurn(state: ConversationFloorState): { startedNpcEvent: UnderworldInteractionEvent | null } {
  state.playerTurnRemainingSec = 0;
  state.playerTurnPaused = false;
  state.activeSpeakerKey = null;
  state.activeEvent = null;
  state.activeRemainingSec = 0;
  const next = state.waitingQueue.shift();
  if (next) {
    state.phase = 'npc_speaking';
    state.activeSpeakerKey = next.speakerKey;
    state.activeEvent = next.event;
    state.activeRemainingSec = next.durationSec;
    if (next.event.entityKind !== 'player') {
      state.lastNpcEvent = next.event;
    }
    return { startedNpcEvent: next.event };
  }
  state.phase = 'idle';
  state.pauseRemainingSec = 0;
  return { startedNpcEvent: null };
}

export function clearConversationFloor(state: ConversationFloorState): void {
  state.phase = 'idle';
  state.activeSpeakerKey = null;
  state.activeEvent = null;
  state.activeRemainingSec = 0;
  state.pauseRemainingSec = 0;
  state.playerTurnRemainingSec = 0;
  state.playerTurnPaused = false;
  state.waitingQueue = [];
}

export function stepConversationFloor(
  state: ConversationFloorState,
  dt: number,
  holdActiveSpeech = false
): {
  startedNpcEvent: UnderworldInteractionEvent | null;
  enteredPlayerTurn: boolean;
  returnedIdle: boolean;
} {
  if (dt <= 0) {
    return { startedNpcEvent: null, enteredPlayerTurn: false, returnedIdle: false };
  }

  if (state.phase === 'npc_speaking') {
    state.activeRemainingSec = holdActiveSpeech
      ? Math.max(0.5, state.activeRemainingSec - dt)
      : Math.max(0, state.activeRemainingSec - dt);
    if (!holdActiveSpeech && state.activeRemainingSec <= 0) {
      finishActiveSpeech(state);
      return { startedNpcEvent: null, enteredPlayerTurn: true, returnedIdle: false };
    }
    return { startedNpcEvent: null, enteredPlayerTurn: false, returnedIdle: false };
  }

  if (state.phase === 'player_speaking') {
    state.activeRemainingSec = holdActiveSpeech
      ? Math.max(0.5, state.activeRemainingSec - dt)
      : Math.max(0, state.activeRemainingSec - dt);
    if (!holdActiveSpeech && state.activeRemainingSec <= 0) {
      finishActiveSpeech(state);
    }
    return { startedNpcEvent: null, enteredPlayerTurn: false, returnedIdle: false };
  }

  if (state.phase === 'player_turn') {
    if (!state.playerTurnPaused) {
      state.playerTurnRemainingSec = Math.max(0, state.playerTurnRemainingSec - dt);
      if (state.playerTurnRemainingSec <= 0) {
        if (state.waitingQueue.length > 0) {
          state.phase = 'pause';
          state.pauseRemainingSec = 0.25;
        } else {
          state.phase = 'idle';
          return { startedNpcEvent: null, enteredPlayerTurn: false, returnedIdle: true };
        }
      }
    }
    return { startedNpcEvent: null, enteredPlayerTurn: false, returnedIdle: false };
  }

  if (state.phase === 'pause') {
    state.pauseRemainingSec = Math.max(0, state.pauseRemainingSec - dt);
    if (state.pauseRemainingSec <= 0) {
      const next = state.waitingQueue.shift();
      if (next) {
        state.phase = next.event.entityKind === 'player' ? 'player_speaking' : 'npc_speaking';
        state.activeSpeakerKey = next.speakerKey;
        state.activeEvent = next.event;
        state.activeRemainingSec = next.durationSec;
        if (next.event.entityKind !== 'player') {
          state.lastNpcEvent = next.event;
        }
        return { startedNpcEvent: next.event, enteredPlayerTurn: false, returnedIdle: false };
      }
      state.phase = 'idle';
      return { startedNpcEvent: null, enteredPlayerTurn: false, returnedIdle: true };
    }
  }

  return { startedNpcEvent: null, enteredPlayerTurn: false, returnedIdle: false };
}

export function isSpeakerAllowedToSpeak(state: ConversationFloorState, speakerKey: string): boolean {
  return (
    (state.phase === 'npc_speaking' || state.phase === 'player_speaking') &&
    state.activeSpeakerKey === speakerKey
  );
}

/**
 * Generates an authentic, in-character reply to free-form player speech
 * for every single one of the 16 Wonderland & Looking-Glass characters.
 */
export function buildCharacterReplyToPlayer(
  charId: WonderlandCharacterId,
  playerText: string
): UnderworldInteractionEvent {
  const spec = getWonderlandCharacterById(charId);
  const prof = getCharacterPhysicsProfile(charId);
  const lower = playerText.toLowerCase();

  let line = '';
  let mood = spec.personalitySummary;

  if (/\b(bye|goodbye|farewell|later|see you|leave)\b/.test(lower)) {
    const byeByChar: Partial<Record<WonderlandCharacterId, string>> = {
      white_rabbit: '"Oh, don’t linger — I’m already far too late myself! Hurry along!"',
      alice: '"Goodbye! Do mind the rabbit-holes and keep your wits about you!"',
      caterpillar: '"Go, then. Remember — one side will make you grow taller, the other shorter."',
      cheshire_cat: '"Farewell! I’ll leave just my grin behind to see you off."',
      mad_hatter: '"Clean cup! Move down, then — we’ll be stuck at six o’clock when you return!"',
      queen_of_hearts: '"Dismissed! Mind you paint every white rose red on your way out!"',
      red_queen: '"Run faster as you leave — it takes all the running you can do to keep in the same place!"',
      white_knight: '"Farewell! Remember to carry a beehive on your saddle — just in case!"',
      jabberwock: '"Depart safely through the Tulgey wood, brave traveler..."',
    };
    line = byeByChar[charId] ?? `"Farewell for now!" says ${spec.name}, tipping politely.`;
    mood = 'Bidding you farewell';
  } else if (/\b(sorry|apologize|pardon|excuse)\b/.test(lower)) {
    line =
      charId === 'queen_of_hearts'
        ? '"Hmph! Well — perhaps I shan’t shout off with your head just this minute. Keep playing croquet!"'
        : charId === 'red_queen'
          ? '"Apology noted — now stand up straight and speak clearly when addressed!"'
          : `"Quite alright!" answers ${spec.name}. ${prof.bumpMood.split('.')[0]}.`;
    mood = 'Accepting your apology';
  } else if (/\b(hello|hi|hey|greetings|good morning|good afternoon|good evening)\b/.test(lower)) {
    line = spec.openingGreeting;
    mood = 'Greeting you warmly';
  } else if (/\b(thank|thanks|appreciate|grateful)\b/.test(lower)) {
    line =
      charId === 'alice'
        ? '"Oh, you are very welcome! It is so nice to talk with someone polite down here."'
        : charId === 'white_knight'
          ? '"No thanks needed! Wait until I tell you about my pudding made of blotting paper!"'
          : `"Think nothing of it," replies ${spec.name}. ${spec.idleBarks[0]}`;
    mood = 'Pleased by your politeness';
  } else if (/\b(recite|poem|verse|song|story|passage|scene|ballad|full)\b/.test(lower)) {
    const passage = getCanonPassageByIndex(charId, playerText.length);
    if (passage) {
      return {
        entityKind: 'wonderland_character',
        charId,
        speakerName: spec.name,
        line: passage.text,
        mood: passage.moodAfter,
        reason: 'choice_reply',
        voice: prof.voice,
        passageTitle: passage.title,
        chapterRef: passage.chapterRef,
      };
    }
    line = spec.openingGreeting;
  } else if (/\b(help|hint|logic|circuit|gate|how|what|why|where|who)\b/.test(lower)) {
    const pick = spec.options[0];
    line = pick ? pick.responseLine : spec.idleBarks[0];
    mood = pick?.moodAfter ?? spec.personalitySummary;
  } else if (/\b(tea|clock|time|hat|butter|watch)\b/.test(lower) && spec.options[1]) {
    line = spec.options[1].responseLine;
    mood = spec.options[1].moodAfter;
  } else if (/\b(grow|shrink|size|mushroom|drink|eat|vorpal|sword|blade|dream|chess|rose|croquet|tart)\b/.test(lower)) {
    const matched = spec.options.find((o) =>
      o.label.toLowerCase().split(/\W+/).some((tok) => tok.length > 3 && lower.includes(tok))
    ) ?? spec.options[spec.options.length - 1];
    line = matched ? matched.responseLine : spec.idleBarks[0];
    mood = matched?.moodAfter ?? spec.personalitySummary;
  } else {
    const idx = playerText.length % spec.idleBarks.length;
    const shortEcho = playerText.replace(/\s+/g, ' ').trim();
    line = `"${shortEcho}?" — ${spec.idleBarks[idx].replace(/^"|"$/g, '')}`;
    mood = `Considering what you just said`;
  }

  return {
    entityKind: 'wonderland_character',
    charId,
    speakerName: spec.name,
    line,
    mood,
    reason: 'choice_reply',
    voice: prof.voice,
  };
}

export function buildSentryReplyToPlayer(sentryIndex: number, playerText: string): UnderworldInteractionEvent {
  const lower = playerText.toLowerCase();
  let line = UNDERWORLD_SENTRY_PROFILE.alertLines[sentryIndex % UNDERWORLD_SENTRY_PROFILE.alertLines.length];
  if (/\b(pass|let me|clear|stand down|friend|alice|rabbit)\b/.test(lower)) {
    line = 'ACKNOWLEDGED. LOGIC AUTHORIZATION CHECK: KEEP YOUR CIRCUIT STABLE AND PROCEED.';
  } else if (/\b(gate|circuit|wire|logic|and|or|not|xor|help|hint)\b/.test(lower)) {
    line = 'QUERY RECEIVED. CHECK THE RIGHT-SIDE ELECTRONICS LAB TO WIRE AND VERIFY TRUTH TABLES.';
  } else if (/\b(sorry|oops|bump|excuse)\b/.test(lower)) {
    line = 'COLLISION LOG CLEARED. THANK YOU FOR MAINTAINING SAFE CHASSIS DISTANCE.';
  } else if (/\b(bye|goodbye|later)\b/.test(lower)) {
    line = 'RESUMING SUB-GRID PATROL. SAFE TRAVELS THROUGH Y MINUS TWELVE.';
  } else {
    const echo = playerText.replace(/\s+/g, ' ').trim().toUpperCase();
    line = `MESSAGE "${echo}" LOGGED. AWAITING NEXT COMMAND OR LOGIC INPUT.`;
  }
  return {
    entityKind: 'sentry',
    sentryIndex,
    speakerName: `SENTRY-${sentryIndex + 1}`,
    line,
    mood: 'Listening on sub-grid comms channel',
    reason: 'choice_reply',
    voice: UNDERWORLD_SENTRY_PROFILE.voice,
  };
}

/**
 * Pure Location Speech Gate:
 * Prevents the player from advancing to another room/realm until EVERY relevant
 * interactive character in the player's current location has finished speaking
 * their required lines in full.
 */
export interface LocationSpeechGateState {
  locationKey: string;
  locationLabel: string;
  requiredSpeakerKeys: string[];
  requiredSpeakerNames: Record<string, string>;
  completedSpeakerKeys: string[];
}

export function createLocationSpeechGate(
  locationKey: string,
  locationLabel: string,
  requiredSpeakers: Array<{ key: string; name: string }>
): LocationSpeechGateState {
  const keys: string[] = [];
  const names: Record<string, string> = {};
  for (const s of requiredSpeakers) {
    if (!keys.includes(s.key)) {
      keys.push(s.key);
      names[s.key] = s.name;
    }
  }
  return {
    locationKey,
    locationLabel,
    requiredSpeakerKeys: keys,
    requiredSpeakerNames: names,
    completedSpeakerKeys: [],
  };
}

export function markLocationSpeakerCompleted(
  gate: LocationSpeechGateState,
  speakerKey: string | null | undefined
): boolean {
  if (!speakerKey) return false;
  if (!gate.requiredSpeakerKeys.includes(speakerKey)) return false;
  if (gate.completedSpeakerKeys.includes(speakerKey)) return false;
  gate.completedSpeakerKeys.push(speakerKey);
  return true;
}

export function getLocationSpeechGateRemaining(
  gate: LocationSpeechGateState
): Array<{ key: string; name: string }> {
  return gate.requiredSpeakerKeys
    .filter((k) => !gate.completedSpeakerKeys.includes(k))
    .map((k) => ({ key: k, name: gate.requiredSpeakerNames[k] ?? k }));
}

export function isLocationSpeechGateClear(gate: LocationSpeechGateState): boolean {
  return gate.requiredSpeakerKeys.every((k) => gate.completedSpeakerKeys.includes(k));
}

export function formatLocationSpeechGateBlockMessage(gate: LocationSpeechGateState): string {
  const rem = getLocationSpeechGateRemaining(gate);
  if (rem.length === 0) return `${gate.locationLabel} complete — you may advance.`;
  const done = gate.completedSpeakerKeys.length;
  const total = gate.requiredSpeakerKeys.length;
  const names = rem.map((r) => r.name).join(', ');
  return `Wait in ${gate.locationLabel} (${done}/${total} heard) — still speaking: ${names}.`;
}
