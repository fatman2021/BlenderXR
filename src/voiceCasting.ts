/**
 * 100% Local Offline Studio Voice Casting Table for Kokoro-82M v1.0 (Neural TTS).
 * Pure TypeScript (zero DOM / Node / network deps) so server.ts, browser playback,
 * and node:test suites share the exact same casting definitions.
 *
 * Every voice ID below is bundled locally in node_modules/kokoro-js/voices/*.bin
 * and synthesized in-process by server.ts with zero external API calls.
 * Voice assignments strictly respect each character's biologicalSex ('female' | 'male').
 */

import type { BiologicalSex } from './livingActorsEngine';

export const VERIFIED_FEMALE_VOICES = [
  'bf_emma',
  'bf_isabella',
  'bf_alice',
  'bf_lily',
  'af_heart',
  'af_bella',
  'af_nicole',
  'af_aoede',
  'af_kore',
  'af_sarah',
  'af_sky',
  'af_nova',
] as const;

export const VERIFIED_MALE_VOICES = [
  'bm_george',
  'bm_fable',
  'bm_daniel',
  'bm_lewis',
  'am_fenrir',
  'am_puck',
  'am_michael',
  'am_onyx',
  'am_echo',
  'am_eric',
  'am_liam',
] as const;

export type LocalVoiceName =
  | (typeof VERIFIED_FEMALE_VOICES)[number]
  | (typeof VERIFIED_MALE_VOICES)[number];

export type VoiceDspPreset =
  | 'studio'
  | 'warm_intimate'
  | 'royal_hall'
  | 'armored_crisp'
  | 'boss_colossus'
  | 'dragon_cavern';

export interface VoiceCastingEntry {
  voice: LocalVoiceName;
  biologicalSex: BiologicalSex;
  /** Acting direction & characterization metadata */
  direction: string;
  /** Local neural TTS engine model identifier */
  preferredModel: 'kokoro-82m-local-q8';
  /** Character speaking rate multiplier (0.78 – 1.25) */
  speed: number;
  /** Tasteful local PCM mastering preset (zero robotic distortion) */
  dspPreset: VoiceDspPreset;
  /** Friendly voice actor display name for UI pills */
  displayVoice: string;
  /** Short actor label displayed in the dialog UI tooltip */
  personaLabel: string;
  /** Accent / locale tag */
  language: string;
}

const FEMALE_VOICE_SET = new Set<string>(VERIFIED_FEMALE_VOICES);
const MALE_VOICE_SET = new Set<string>(VERIFIED_MALE_VOICES);

export function isVoiceValidForBiologicalSex(voice: string, sex: BiologicalSex): boolean {
  return sex === 'female' ? FEMALE_VOICE_SET.has(voice) : MALE_VOICE_SET.has(voice);
}

/**
 * Character-specific local neural voice casting & performance direction.
 * Keys match UnderworldVoiceProfile.styleTag values across Wonderland characters,
 * Sentries, Overworld mobs/enemies, Arena bosses, and Player.
 */
export const VOICE_CASTING_BY_STYLE_TAG: Record<string, VoiceCastingEntry> = {
  // === WONDERLAND & LOOKING-GLASS CHARACTERS (16 — 6 distinct female, 10 distinct male) ===
  'bright-curious': {
    voice: 'bf_emma',
    biologicalSex: 'female',
    direction:
      'Polite, curious young British woman from Victorian Wonderland; clear crisp diction, wonder and gentle bewilderment, lively expressive storytelling cadence.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.0,
    dspPreset: 'studio',
    displayVoice: 'Emma',
    personaLabel: 'Alice · British Ingenue',
    language: 'en-GB',
  },
  'silky-sly': {
    voice: 'af_nicole',
    biologicalSex: 'female',
    direction:
      'Velvety, mischievous, amused female voice with a knowing purring smile; unhurried sly pacing, warm low-alto poise, playful philosophical pauses.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.94,
    dspPreset: 'warm_intimate',
    displayVoice: 'Nicole',
    personaLabel: 'Cheshire Cat · Sly Alto',
    language: 'en-GB',
  },
  'sleepy-murmur': {
    voice: 'af_aoede',
    biologicalSex: 'female',
    direction:
      'Soft, drowsy, gentle female voice drifting in and out of sleep inside a teapot; delicate hushed phrasing, calm unhurried cadence.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.9,
    dspPreset: 'warm_intimate',
    displayVoice: 'Aoede',
    personaLabel: 'Dormouse · Drowsy Soft',
    language: 'en-US',
  },
  'booming-tyrant': {
    voice: 'af_heart',
    biologicalSex: 'female',
    direction:
      'Grandiose, fiery, commanding theatrical Queen; dramatic intensity, royal indignation, snappy comedic fury, rich clear stage projection.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.98,
    dspPreset: 'royal_hall',
    displayVoice: 'Heart',
    personaLabel: 'Queen of Hearts · Theatrical Tyrant',
    language: 'en-US',
  },
  'crisp-governess': {
    voice: 'af_bella',
    biologicalSex: 'female',
    direction:
      'Brisk, aristocratic, razor-crisp female monarch and strict chess governess; clipped articulate cadence, impeccable poise, urgent authority.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.05,
    dspPreset: 'royal_hall',
    displayVoice: 'Bella',
    personaLabel: 'Red Queen · Crisp Aristocrat',
    language: 'en-US',
  },
  'breathless-flutter': {
    voice: 'bf_isabella',
    biologicalSex: 'female',
    direction:
      'Flustered, ethereal, kindhearted British royal woman experiencing time backwards; airy fluttering cadence, warm eccentric whimsy.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.99,
    dspPreset: 'royal_hall',
    displayVoice: 'Isabella',
    personaLabel: 'White Queen · Airy Eccentric',
    language: 'en-GB',
  },
  'frantic-tenor': {
    voice: 'am_puck',
    biologicalSex: 'male',
    direction:
      'Anxious, breathless, fidgety male rabbit checking his pocket watch; brisk hurried pacing, flustered panic, vivid animated timing.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.08,
    dspPreset: 'studio',
    displayVoice: 'Puck',
    personaLabel: 'White Rabbit · Frantic Tenor',
    language: 'en-US',
  },
  'languid-bass': {
    voice: 'bm_lewis',
    biologicalSex: 'male',
    direction:
      'Deep, languid, hookah-relaxed British male philosopher; unhurried resonant bass-baritone, dry deadpan dignity, deliberate pauses.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.9,
    dspPreset: 'warm_intimate',
    displayVoice: 'Lewis',
    personaLabel: 'Caterpillar · Languid Bass',
    language: 'en-GB',
  },
  'manic-baritone': {
    voice: 'bm_fable',
    biologicalSex: 'male',
    direction:
      'Exuberant, eccentric, unpredictable British theatrical mad tea-party host; sparkling wild energy, brisk comedic flair, dramatic storytelling.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.04,
    dspPreset: 'studio',
    displayVoice: 'Fable',
    personaLabel: 'Mad Hatter · Eccentric Showman',
    language: 'en-GB',
  },
  'jittery-high': {
    voice: 'am_eric',
    biologicalSex: 'male',
    direction:
      'Zany, jittery, lively male hare; sprightly tempo, twitchy enthusiastic bursts, bright comedic timing.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.08,
    dspPreset: 'studio',
    displayVoice: 'Eric',
    personaLabel: 'March Hare · Jittery Comic',
    language: 'en-US',
  },
  'melancholic-deep': {
    voice: 'am_michael',
    biologicalSex: 'male',
    direction:
      'Sorrowful, tender, dramatic male voice steeped in nostalgic grief; warm resonant baritone, gentle slow legato phrasing, poignant comedy.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.92,
    dspPreset: 'warm_intimate',
    displayVoice: 'Michael',
    personaLabel: 'Mock Turtle · Melancholic Baritone',
    language: 'en-US',
  },
  'pompous-resonant': {
    voice: 'bm_daniel',
    biologicalSex: 'male',
    direction:
      'Haughty, pompous, self-important British intellectual perched atop a brick wall; crisp condescending articulation, measured Victorian smugness.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.96,
    dspPreset: 'royal_hall',
    displayVoice: 'Daniel',
    personaLabel: 'Humpty Dumpty · Pompous Orator',
    language: 'en-GB',
  },
  'bouncing-boy': {
    voice: 'am_liam',
    biologicalSex: 'male',
    direction:
      'Bouncy, playful, slightly petulant young brother; lively sing-song bounce, animated storytelling excitement, bright clear projection.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.04,
    dspPreset: 'studio',
    displayVoice: 'Liam',
    personaLabel: 'Tweedledum · Playful Brother',
    language: 'en-US',
  },
  'mirror-twin': {
    voice: 'am_echo',
    biologicalSex: 'male',
    direction:
      'Cheeky, contrarian, briskly argumentative twin; snappy rhythmic delivery, grinning triumph on punchlines, energetic animated clarity.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.06,
    dspPreset: 'studio',
    displayVoice: 'Echo',
    personaLabel: 'Tweedledee · Contrarian Twin',
    language: 'en-US',
  },
  'gentle-eccentric': {
    voice: 'bm_george',
    biologicalSex: 'male',
    direction:
      'Warm, chivalrous, wistful older British inventor-knight; gentle affectionate baritone, earnest pride in silly inventions, dignified tenderness.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.95,
    dspPreset: 'studio',
    displayVoice: 'George',
    personaLabel: 'White Knight · Gentle Inventor',
    language: 'en-GB',
  },
  'dragon-growl': {
    voice: 'am_fenrir',
    biologicalSex: 'male',
    direction:
      'Menacing, ancient, mythic dragon voice; deep chesty resonance, deliberate chilling poise, fierce theatrical clarity.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.9,
    dspPreset: 'dragon_cavern',
    displayVoice: 'Fenrir',
    personaLabel: 'Jabberwock · Mythic Dragon',
    language: 'en-US',
  },

  // === SENTRIES & BOSSES ===
  'titan-sentry': {
    voice: 'am_onyx',
    biologicalSex: 'male',
    direction:
      'Crisp tactical armored male sentinel voice; steady authoritative cadence, disciplined calm precision, grounded clarity.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.98,
    dspPreset: 'armored_crisp',
    displayVoice: 'Onyx',
    personaLabel: 'Titan Sentry · Tactical Bass',
    language: 'en-US',
  },
  sentry: {
    voice: 'af_sarah',
    biologicalSex: 'female',
    direction:
      'Alert, disciplined female patrol sentinel; clear brisk tactical precision, poised focused urgency, crisp vocal clarity.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.03,
    dspPreset: 'armored_crisp',
    displayVoice: 'Sarah',
    personaLabel: 'Valkyrie Sentry · Tactical Alto',
    language: 'en-US',
  },
  'boss-mech': {
    voice: 'am_fenrir',
    biologicalSex: 'male',
    direction:
      'Colossal, intimidating industrial furnace juggernaut boss; thunderous deep timbre, heavy slow commanding delivery, booming theatrical power.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.84,
    dspPreset: 'boss_colossus',
    displayVoice: 'Fenrir',
    personaLabel: 'Redstone Mech · Colossus Bass',
    language: 'en-US',
  },
  'boss-warden': {
    voice: 'af_heart',
    biologicalSex: 'female',
    direction:
      'Formidable, regal, electrifying female Trial Warden boss; fierce soaring authority, sharp commanding resonance, dramatic cinematic gravitas.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.94,
    dspPreset: 'boss_colossus',
    displayVoice: 'Heart',
    personaLabel: 'Trial Warden · Sovereign Alto',
    language: 'en-US',
  },

  // === PLAYER ===
  'player-natural': {
    voice: 'am_michael',
    biologicalSex: 'male',
    direction:
      'Natural, warm, conversational explorer; clear relaxed articulation, attentive curiosity, genuine human presence.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.0,
    dspPreset: 'studio',
    displayVoice: 'Michael',
    personaLabel: 'Explorer · Natural',
    language: 'en-US',
  },

  // === OVERWORLD MOBS / ENEMIES ===
  zombie: {
    voice: 'am_onyx',
    biologicalSex: 'male',
    direction: 'Raspy, weary, low undead stalker voice; slow ominous rhythm, intelligible dramatic tension.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.84,
    dspPreset: 'warm_intimate',
    displayVoice: 'Onyx',
    personaLabel: 'Undead · Gravelly',
    language: 'en-US',
  },
  skeleton: {
    voice: 'am_echo',
    biologicalSex: 'male',
    direction: 'Dry, sharp-witted skeletal archer voice; crisp enunciation, eerie sly menace.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.04,
    dspPreset: 'armored_crisp',
    displayVoice: 'Echo',
    personaLabel: 'Marksman · Crisp Dry',
    language: 'en-US',
  },
  spider: {
    voice: 'af_nicole',
    biologicalSex: 'female',
    direction: 'Sibilant, agile, whispering ambush predator voice; taut quick cadence, quiet coiled intensity.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.06,
    dspPreset: 'warm_intimate',
    displayVoice: 'Nicole',
    personaLabel: 'Web Stalker · Whispering',
    language: 'en-US',
  },
  breeze: {
    voice: 'af_sky',
    biologicalSex: 'female',
    direction: 'Playful, buoyant, wind-swept elemental spirit; bright nimble pacing, teasing energetic lightness.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.12,
    dspPreset: 'studio',
    displayVoice: 'Sky',
    personaLabel: 'Wind Spirit · Nimble',
    language: 'en-US',
  },
  golem: {
    voice: 'bm_lewis',
    biologicalSex: 'male',
    direction: 'Massive, calm, stone-solid iron guardian; deep patient resonance, protective booming stillness.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.84,
    dspPreset: 'boss_colossus',
    displayVoice: 'Lewis',
    personaLabel: 'Iron Guardian · Deep Stone',
    language: 'en-US',
  },
  wolf: {
    voice: 'bm_george',
    biologicalSex: 'male',
    direction: 'Loyal, alert, rugged timber guardian voice; warm devotion, brisk watchful rhythm.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.0,
    dspPreset: 'studio',
    displayVoice: 'George',
    personaLabel: 'Timber Pack · Rugged',
    language: 'en-US',
  },
  villager: {
    voice: 'am_liam',
    biologicalSex: 'male',
    direction: 'Friendly, folksy, earnest village merchant; warm grounded conversational tone, gentle humor.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.99,
    dspPreset: 'studio',
    displayVoice: 'Liam',
    personaLabel: 'Villager · Warm Folksy',
    language: 'en-US',
  },
  cow: {
    voice: 'af_aoede',
    biologicalSex: 'female',
    direction: 'Gentle, serene, warm pastoral voice; calm slow meadow cadence, kind reassuring tone.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.92,
    dspPreset: 'warm_intimate',
    displayVoice: 'Aoede',
    personaLabel: 'Pasture · Gentle',
    language: 'en-US',
  },
  sheep: {
    voice: 'af_nova',
    biologicalSex: 'female',
    direction: 'Soft, breezy, cozy pastoral voice; light warmth, pleasant relaxed phrasing.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.95,
    dspPreset: 'studio',
    displayVoice: 'Nova',
    personaLabel: 'Flock · Cozy Soft',
    language: 'en-US',
  },
  pig: {
    voice: 'am_puck',
    biologicalSex: 'male',
    direction: 'Cheerful, plump, jovial barnyard optimist; bouncy friendly cadence, warm comedic charm.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.05,
    dspPreset: 'studio',
    displayVoice: 'Puck',
    personaLabel: 'Barnyard · Jovial',
    language: 'en-US',
  },
  rabbit: {
    voice: 'af_bella',
    biologicalSex: 'female',
    direction: 'Quick, bright, alert woodland rabbit; light sprightly delivery, charming curious bursts.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.12,
    dspPreset: 'studio',
    displayVoice: 'Bella',
    personaLabel: 'Hare · Sprightly',
    language: 'en-US',
  },
  fish: {
    voice: 'af_sky',
    biologicalSex: 'female',
    direction: 'Shimmering, calm, flowing aquatic voice; serene lyrical lightness, gentle rippling pace.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.93,
    dspPreset: 'warm_intimate',
    displayVoice: 'Sky',
    personaLabel: 'Stream · Lyrical',
    language: 'en-US',
  },
  default: {
    voice: 'af_heart',
    biologicalSex: 'female',
    direction: 'Expressive, clear, natural theatrical voice performance with crisp modern studio presence.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.0,
    dspPreset: 'studio',
    displayVoice: 'Heart',
    personaLabel: 'Narrator · Local Neural',
    language: 'en-US',
  },
};

const FEMALE_ACTOR_OVERRIDES: Partial<Record<string, VoiceCastingEntry>> = {
  'boss-mech': {
    voice: 'af_kore',
    biologicalSex: 'female',
    direction: 'Colossal armored female mech commander; fierce thunderous authority, heavy commanding cadence, dramatic steel intensity.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.88,
    dspPreset: 'boss_colossus',
    displayVoice: 'Kore',
    personaLabel: 'Iron Matriarch · Colossus Alto',
    language: 'en-US',
  },
  sentry: VOICE_CASTING_BY_STYLE_TAG.sentry,
  zombie: {
    voice: 'af_nicole',
    biologicalSex: 'female',
    direction: 'Hollow, raspy, eerie female undead stalker; deliberate chilling cadence, vivid theatrical presence.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.86,
    dspPreset: 'warm_intimate',
    displayVoice: 'Nicole',
    personaLabel: 'Undead · Eerie Alto',
    language: 'en-US',
  },
  skeleton: {
    voice: 'bf_alice',
    biologicalSex: 'female',
    direction: 'Sharp, quick, sardonic female skeletal archer; crisp menacing clarity, agile rhythm.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.05,
    dspPreset: 'armored_crisp',
    displayVoice: 'Alice',
    personaLabel: 'Marksman · Sharp Alto',
    language: 'en-US',
  },
  golem: {
    voice: 'af_aoede',
    biologicalSex: 'female',
    direction: 'Deep, steady, monumental female iron guardian; calm unwavering power, noble resonant presence.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.85,
    dspPreset: 'boss_colossus',
    displayVoice: 'Aoede',
    personaLabel: 'Iron Guardian · Noble Alto',
    language: 'en-US',
  },
  wolf: {
    voice: 'af_bella',
    biologicalSex: 'female',
    direction: 'Alert, fiercely loyal female alpha wolf; poised warm grit, protective intensity.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.0,
    dspPreset: 'studio',
    displayVoice: 'Bella',
    personaLabel: 'Alpha Wolf · Warm Grit',
    language: 'en-US',
  },
  villager: {
    voice: 'af_heart',
    biologicalSex: 'female',
    direction: 'Warm, neighborly, articulate village woman; friendly upbeat storytelling warmth.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.0,
    dspPreset: 'studio',
    displayVoice: 'Heart',
    personaLabel: 'Villager · Warm Friendly',
    language: 'en-US',
  },
  pig: {
    voice: 'af_nova',
    biologicalSex: 'female',
    direction: 'Cheerful, rosy, warm barnyard optimist; bouncy friendly phrasing.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.06,
    dspPreset: 'studio',
    displayVoice: 'Nova',
    personaLabel: 'Barnyard · Bright',
    language: 'en-US',
  },
};

const MALE_ACTOR_OVERRIDES: Partial<Record<string, VoiceCastingEntry>> = {
  'boss-warden': {
    voice: 'bm_daniel',
    biologicalSex: 'male',
    direction: 'Formidable, sovereign male Trial Warden boss; towering resonant authority, sharp dramatic gravitas.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.91,
    dspPreset: 'boss_colossus',
    displayVoice: 'Daniel',
    personaLabel: 'Trial Warden · Sovereign Baritone',
    language: 'en-US',
  },
  sentry: VOICE_CASTING_BY_STYLE_TAG['titan-sentry'],
  spider: {
    voice: 'am_eric',
    biologicalSex: 'male',
    direction: 'Hissing, coiled, sly male ambush hunter; swift tense cadence, crisp dangerous charm.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.08,
    dspPreset: 'warm_intimate',
    displayVoice: 'Eric',
    personaLabel: 'Web Stalker · Sly Tenor',
    language: 'en-US',
  },
  breeze: {
    voice: 'am_puck',
    biologicalSex: 'male',
    direction: 'Nimble, mischievous, gusty male wind spirit; sprightly energetic pacing, playful lightness.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.13,
    dspPreset: 'studio',
    displayVoice: 'Puck',
    personaLabel: 'Wind Spirit · Playful Tenor',
    language: 'en-US',
  },
  cow: {
    voice: 'bm_george',
    biologicalSex: 'male',
    direction: 'Calm, gentle, earthy male meadow guardian; warm relaxed cadence, reassuring rumble.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.9,
    dspPreset: 'warm_intimate',
    displayVoice: 'George',
    personaLabel: 'Pasture · Warm Rumble',
    language: 'en-US',
  },
  sheep: {
    voice: 'am_liam',
    biologicalSex: 'male',
    direction: 'Soft-spoken, cozy, gentle male pastoral friend; light relaxed warmth.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.95,
    dspPreset: 'studio',
    displayVoice: 'Liam',
    personaLabel: 'Flock · Gentle Tenor',
    language: 'en-US',
  },
  rabbit: {
    voice: 'am_puck',
    biologicalSex: 'male',
    direction: 'Quick, bright, alert woodland rabbit; lively curious bursts, crisp agility.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.13,
    dspPreset: 'studio',
    displayVoice: 'Puck',
    personaLabel: 'Hare · Quick Tenor',
    language: 'en-US',
  },
  fish: {
    voice: 'am_michael',
    biologicalSex: 'male',
    direction: 'Calm, flowing, serene aquatic male voice; gentle lyrical rhythm.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 0.93,
    dspPreset: 'warm_intimate',
    displayVoice: 'Michael',
    personaLabel: 'Stream · Serene',
    language: 'en-US',
  },
  default: {
    voice: 'am_michael',
    biologicalSex: 'male',
    direction: 'Expressive, clear, natural male theatrical voice performance with crisp modern studio presence.',
    preferredModel: 'kokoro-82m-local-q8',
    speed: 1.0,
    dspPreset: 'studio',
    displayVoice: 'Michael',
    personaLabel: 'Narrator · Local Neural',
    language: 'en-US',
  },
};

/**
 * Resolves the exact locally bundled Kokoro-82M voice ID, speaking speed, DSP preset,
 * and direction metadata for any speaker styleTag while strictly honoring biologicalSex.
 */
export function getCharacterVoiceCasting(
  styleTag: string | undefined,
  biologicalSex: BiologicalSex
): VoiceCastingEntry {
  const key = (styleTag ?? 'default').trim().toLowerCase();

  if (biologicalSex === 'female' && FEMALE_ACTOR_OVERRIDES[key]) {
    return FEMALE_ACTOR_OVERRIDES[key]!;
  }
  if (biologicalSex === 'male' && MALE_ACTOR_OVERRIDES[key]) {
    return MALE_ACTOR_OVERRIDES[key]!;
  }

  const base = VOICE_CASTING_BY_STYLE_TAG[key];
  if (base && isVoiceValidForBiologicalSex(base.voice, biologicalSex)) {
    return base;
  }

  if (biologicalSex === 'female') {
    const fallbackBase = base ?? VOICE_CASTING_BY_STYLE_TAG.default;
    return {
      ...fallbackBase,
      voice: 'af_heart',
      displayVoice: 'Heart',
      biologicalSex: 'female',
    };
  }
  return {
    ...(base ?? MALE_ACTOR_OVERRIDES.default!),
    voice: 'am_michael',
    displayVoice: 'Michael',
    biologicalSex: 'male',
  };
}

/** Deterministic cache key shared by client Blob cache and server LRU audio cache. */
export function buildTtsCacheKey(
  text: string,
  voice: string,
  direction: string
): string {
  const normText = text.replace(/\s+/g, ' ').trim();
  const normDir = direction.replace(/\s+/g, ' ').trim().slice(0, 120);
  return `${voice}::${normDir}::${normText}`;
}
