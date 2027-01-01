/**
 * Pure Modern AAA Gameplay Systems Engine (zero DOM or Three.js dependencies).
 * Implements open-zone approach modes, dynamic reactive ecosystems (weather +
 * faction alert tiers), physics-driven combat synergies, multi-phase boss
 * escalation, seamless perspective/build/parallel-reality switching, diegetic
 * spatial audio & companion pacing, granular accessibility with AI adaptive
 * difficulty, and live-ops seasonal challenge progression.
 */

export type OpenZoneApproach = 'stealth' | 'disguise' | 'direct_combat';
export type EcosystemWeather = 'clear' | 'rain' | 'fog' | 'storm' | 'night';
export type EcosystemAlertTier = 'calm' | 'suspicious' | 'hunted' | 'lockdown';
export type PerspectiveMode = 'fpv' | 'third_person';
export type CharacterBuildId = 'vanguard' | 'infiltrator' | 'arcanist' | 'artisan';
export type ParallelReality = 'prime' | 'echo';
export type CompanionPacing = 'stay' | 'stealth_shadow' | 'flank' | 'engage';
export type ElementalSynergy =
  | 'wet_shock'
  | 'oil_fire'
  | 'stealth_strike'
  | 'gravity_slam'
  | 'frost_shatter'
  | 'none';

export interface OpenZoneApproachSpec {
  id: OpenZoneApproach;
  label: string;
  detectionMult: number;
  noiseRadiusM: number;
  stealthBonusDmg: number;
  dispositionDeltaOnSuccess: number;
}

export const OPEN_ZONE_APPROACHES: Record<OpenZoneApproach, OpenZoneApproachSpec> = {
  stealth: {
    id: 'stealth',
    label: 'Shadow Stealth',
    detectionMult: 0.4,
    noiseRadiusM: 3.5,
    stealthBonusDmg: 2.25,
    dispositionDeltaOnSuccess: 2,
  },
  disguise: {
    id: 'disguise',
    label: 'Social Disguise',
    detectionMult: 0.25,
    noiseRadiusM: 6.0,
    stealthBonusDmg: 1.5,
    dispositionDeltaOnSuccess: 8,
  },
  direct_combat: {
    id: 'direct_combat',
    label: 'Direct Action',
    detectionMult: 1.6,
    noiseRadiusM: 22.0,
    stealthBonusDmg: 1.0,
    dispositionDeltaOnSuccess: -6,
  },
};

export interface WeatherReactivitySpec {
  sightMult: number;
  soundMult: number;
  fireMult: number;
  shockMult: number;
}

export const ECOSYSTEM_WEATHER_MODS: Record<EcosystemWeather, WeatherReactivitySpec> = {
  clear: { sightMult: 1.0, soundMult: 1.0, fireMult: 1.0, shockMult: 1.0 },
  rain: { sightMult: 0.72, soundMult: 0.65, fireMult: 0.65, shockMult: 1.45 },
  fog: { sightMult: 0.48, soundMult: 0.9, fireMult: 0.95, shockMult: 1.0 },
  storm: { sightMult: 0.55, soundMult: 0.45, fireMult: 0.55, shockMult: 1.75 },
  night: { sightMult: 0.6, soundMult: 1.05, fireMult: 1.15, shockMult: 1.0 },
};

export interface ReactiveEcosystemState {
  weather: EcosystemWeather;
  factionDisposition: number; // 0 (hostile) .. 100 (allied)
  alertLevel: number; // 0 .. 100
  alertTier: EcosystemAlertTier;
  activeApproach: OpenZoneApproach;
  jammerActive: boolean;
}

export function resolveEcosystemAlertTier(alertLevel: number): EcosystemAlertTier {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(alertLevel) ? alertLevel : 0));
  if (clamped >= 80) return 'lockdown';
  if (clamped >= 50) return 'hunted';
  if (clamped >= 20) return 'suspicious';
  return 'calm';
}

export function createReactiveEcosystemState(): ReactiveEcosystemState {
  return {
    weather: 'clear',
    factionDisposition: 50,
    alertLevel: 0,
    alertTier: 'calm',
    activeApproach: 'stealth',
    jammerActive: false,
  };
}

export function stepEcosystemAlert(
  state: ReactiveEcosystemState,
  noiseIntensity: number,
  spotted: boolean,
  dtSec: number
): ReactiveEcosystemState {
  const safeDt = Math.max(0, Number.isFinite(dtSec) ? dtSec : 0);
  const wMod = ECOSYSTEM_WEATHER_MODS[state.weather];
  const appMod = OPEN_ZONE_APPROACHES[state.activeApproach];
  const jammerMult = state.jammerActive ? 0.35 : 1.0;

  let delta = 0;
  if (spotted) {
    delta += 28 * appMod.detectionMult * wMod.sightMult * jammerMult * Math.max(0.2, safeDt);
  }
  if (noiseIntensity > 0) {
    delta += noiseIntensity * 12 * wMod.soundMult * jammerMult * Math.max(0.2, safeDt);
  }
  if (!spotted && noiseIntensity <= 0.1) {
    const decay = state.weather === 'fog' || state.weather === 'storm' ? 14 : 9;
    delta -= decay * (state.jammerActive ? 1.5 : 1.0) * Math.max(0.2, safeDt);
  }

  const nextAlert = Math.max(0, Math.min(100, state.alertLevel + delta));
  return {
    ...state,
    alertLevel: Math.round(nextAlert * 100) / 100,
    alertTier: resolveEcosystemAlertTier(nextAlert),
  };
}

export interface BossPhaseSpec {
  phase: 1 | 2 | 3;
  name: string;
  telegraphSpeedMult: number;
  weaknessElement: 'fire' | 'shock' | 'frost' | 'kinetic';
  usesQte: false;
}

/**
 * Multi-phase boss escalation resolver driven by HP ratio (never uses static QTEs).
 */
export function resolveBossPhase(hpRatioInput: number): BossPhaseSpec {
  const r = Math.max(0, Math.min(1, Number.isFinite(hpRatioInput) ? hpRatioInput : 1));
  if (r > 0.66) {
    return { phase: 1, name: 'Measured Duel', telegraphSpeedMult: 1.0, weaknessElement: 'kinetic', usesQte: false };
  }
  if (r > 0.33) {
    return { phase: 2, name: 'Volatile Shift', telegraphSpeedMult: 1.25, weaknessElement: 'shock', usesQte: false };
  }
  return { phase: 3, name: 'Desperate Crescendo', telegraphSpeedMult: 1.55, weaknessElement: 'fire', usesQte: false };
}

export interface CombatSynergyResult {
  synergy: ElementalSynergy;
  multiplier: number;
  staggerBonus: number;
}

/**
 * Physics-driven melee & environmental improvisation synergy calculator.
 */
export function evaluateCombatSynergy(input: {
  comboChain: number;
  targetWet?: boolean;
  targetOiled?: boolean;
  targetFrozen?: boolean;
  attackElement: 'physical' | 'fire' | 'shock' | 'heavy';
  fromStealth?: boolean;
  airborneDrop?: boolean;
  weather?: EcosystemWeather;
}): CombatSynergyResult {
  const chainBonus = 1 + Math.min(5, Math.max(0, input.comboChain)) * 0.08;
  const wMod = ECOSYSTEM_WEATHER_MODS[input.weather ?? 'clear'];

  if (input.targetWet && input.attackElement === 'shock') {
    return {
      synergy: 'wet_shock',
      multiplier: Math.round(chainBonus * 1.9 * wMod.shockMult * 100) / 100,
      staggerBonus: 28,
    };
  }
  if (input.targetOiled && input.attackElement === 'fire') {
    return {
      synergy: 'oil_fire',
      multiplier: Math.round(chainBonus * 2.1 * wMod.fireMult * 100) / 100,
      staggerBonus: 24,
    };
  }
  if (input.targetFrozen && input.attackElement === 'heavy') {
    return {
      synergy: 'frost_shatter',
      multiplier: Math.round(chainBonus * 2.25 * 100) / 100,
      staggerBonus: 36,
    };
  }
  if (input.fromStealth) {
    return {
      synergy: 'stealth_strike',
      multiplier: Math.round(chainBonus * 2.25 * 100) / 100,
      staggerBonus: 32,
    };
  }
  if (input.airborneDrop && input.attackElement === 'heavy') {
    return {
      synergy: 'gravity_slam',
      multiplier: Math.round(chainBonus * 1.75 * 100) / 100,
      staggerBonus: 30,
    };
  }
  return {
    synergy: 'none',
    multiplier: Math.round(chainBonus * 100) / 100,
    staggerBonus: 8,
  };
}

export interface CharacterBuildSpec {
  id: CharacterBuildId;
  label: string;
  speedMult: number;
  damageMult: number;
  stealthMult: number;
  craftingBonus: number;
}

export const CHARACTER_BUILDS: Record<CharacterBuildId, CharacterBuildSpec> = {
  vanguard: { id: 'vanguard', label: 'Vanguard', speedMult: 0.96, damageMult: 1.35, stealthMult: 0.85, craftingBonus: 1.0 },
  infiltrator: { id: 'infiltrator', label: 'Infiltrator', speedMult: 1.15, damageMult: 1.05, stealthMult: 1.65, craftingBonus: 1.0 },
  arcanist: { id: 'arcanist', label: 'Arcanist', speedMult: 1.0, damageMult: 1.25, stealthMult: 1.05, craftingBonus: 1.15 },
  artisan: { id: 'artisan', label: 'Artisan', speedMult: 1.02, damageMult: 0.95, stealthMult: 1.0, craftingBonus: 1.6 },
};

export interface PerspectiveBuildState {
  perspective: PerspectiveMode;
  build: CharacterBuildId;
  reality: ParallelReality;
}

const BUILD_ORDER: CharacterBuildId[] = ['vanguard', 'infiltrator', 'arcanist', 'artisan'];

export function cycleCharacterBuild(current: CharacterBuildId): CharacterBuildId {
  const idx = BUILD_ORDER.indexOf(current);
  return BUILD_ORDER[(idx + 1) % BUILD_ORDER.length];
}

export function toggleParallelReality(current: ParallelReality): ParallelReality {
  return current === 'prime' ? 'echo' : 'prime';
}

export function togglePerspectiveMode(current: PerspectiveMode): PerspectiveMode {
  return current === 'fpv' ? 'third_person' : 'fpv';
}

export interface SpatialAudioResult {
  effectiveRadiusM: number;
  audible: boolean;
  attenuationGain: number;
}

/**
 * Diegetic spatial audio attenuation for co-op voice & NPC hearing ranges.
 */
export function evaluateSpatialAudio(
  distanceM: number,
  voiceMode: 'whisper' | 'normal' | 'shout',
  occludedByWall = false
): SpatialAudioResult {
  const baseRadius = voiceMode === 'whisper' ? 4 : voiceMode === 'shout' ? 28 : 12;
  const effectiveRadiusM = Math.round(baseRadius * (occludedByWall ? 0.5 : 1.0) * 100) / 100;
  const d = Math.max(0, Number.isFinite(distanceM) ? distanceM : 0);
  if (d >= effectiveRadiusM) {
    return { effectiveRadiusM, audible: false, attenuationGain: 0 };
  }
  const gain = Math.max(0, Math.min(1, Math.pow(1 - d / effectiveRadiusM, 1.5)));
  return {
    effectiveRadiusM,
    audible: gain > 0.01,
    attenuationGain: Math.round(gain * 1000) / 1000,
  };
}

export const COMPANION_PACING_ORDER: CompanionPacing[] = ['stay', 'stealth_shadow', 'flank', 'engage'];

export function cycleCompanionPacing(current: CompanionPacing): CompanionPacing {
  const idx = COMPANION_PACING_ORDER.indexOf(current);
  return COMPANION_PACING_ORDER[(idx + 1) % COMPANION_PACING_ORDER.length];
}

export function canTriggerDuoAbility(
  playerCharge: number,
  companionCharge: number,
  distanceM: number
): boolean {
  return playerCharge >= 100 && companionCharge >= 100 && distanceM <= 14;
}

export interface AccessibilityProfile {
  enemyDamageMult: number; // 0.25 .. 2.0
  stealthForgiveness: number; // 0.5 .. 2.0 (higher = easier stealth)
  puzzleAssist: boolean;
  adaptiveDifficulty: boolean;
  motionSicknessSafe: boolean; // disables head-bob & FOV kicks
  autoCompleteQte: boolean;
  diegeticHudMinimal: boolean; // zero yellow paint / minimal quest markers
  keybindings: Record<string, string>;
}

export function createDefaultAccessibilityProfile(): AccessibilityProfile {
  return {
    enemyDamageMult: 1.0,
    stealthForgiveness: 1.0,
    puzzleAssist: false,
    adaptiveDifficulty: true,
    motionSicknessSafe: false,
    autoCompleteQte: true,
    diegeticHudMinimal: true,
    keybindings: {
      interact: 'KeyE',
      perspectiveToggle: 'KeyV',
      buildSwap: 'KeyB',
      realityShift: 'KeyR',
      companionCommand: 'KeyC',
      stealthCrouch: 'ControlLeft',
    },
  };
}

/**
 * AI-driven adaptive difficulty tuner adjusting enemy damage & stealth forgiveness
 * within safe modular accessibility bounds.
 */
export function adaptDifficulty(
  profile: AccessibilityProfile,
  recentDeaths: number,
  recentPerfectClears: number
): AccessibilityProfile {
  if (!profile.adaptiveDifficulty) return profile;
  let dmg = profile.enemyDamageMult;
  let stealth = profile.stealthForgiveness;
  if (recentDeaths >= 2) {
    dmg -= 0.15;
    stealth += 0.2;
  } else if (recentPerfectClears >= 3 && recentDeaths === 0) {
    dmg += 0.1;
    stealth -= 0.1;
  }
  return {
    ...profile,
    enemyDamageMult: Math.round(Math.max(0.25, Math.min(2.0, dmg)) * 100) / 100,
    stealthForgiveness: Math.round(Math.max(0.5, Math.min(2.0, stealth)) * 100) / 100,
  };
}

export function remapActionKey(
  profile: AccessibilityProfile,
  action: string,
  newKeyCode: string
): { profile: AccessibilityProfile; conflictWith: string | null } {
  const existing = Object.entries(profile.keybindings).find(
    ([act, code]) => act !== action && code === newKeyCode
  );
  if (existing) {
    return { profile, conflictWith: existing[0] };
  }
  return {
    profile: {
      ...profile,
      keybindings: { ...profile.keybindings, [action]: newKeyCode },
    },
    conflictWith: null,
  };
}

export interface SeasonalChallenge {
  id: string;
  label: string;
  category: 'stealth' | 'synergy' | 'exploration' | 'coop';
  target: number;
  progress: number;
  xpReward: number;
  completed: boolean;
}

export interface LiveOpsSeasonState {
  seasonId: string;
  tier: number;
  maxTier: number;
  xp: number;
  xpPerTier: number;
  cosmeticsUnlocked: string[];
  challenges: SeasonalChallenge[];
}

export function createDefaultSeasonState(): LiveOpsSeasonState {
  return {
    seasonId: 'S1_OPEN_ZONE',
    tier: 1,
    maxTier: 20,
    xp: 0,
    xpPerTier: 100,
    cosmeticsUnlocked: [],
    challenges: [
      { id: 'ch_stealth', label: 'Ghost Entry', category: 'stealth', target: 3, progress: 0, xpReward: 60, completed: false },
      { id: 'ch_synergy', label: 'Elemental Tactician', category: 'synergy', target: 4, progress: 0, xpReward: 75, completed: false },
      { id: 'ch_explore', label: 'Zero-Marker Scout', category: 'exploration', target: 5, progress: 0, xpReward: 80, completed: false },
      { id: 'ch_coop', label: 'Synchronized Duo', category: 'coop', target: 2, progress: 0, xpReward: 65, completed: false },
    ],
  };
}

export function advanceSeasonChallenge(
  state: LiveOpsSeasonState,
  challengeId: string,
  amount = 1
): LiveOpsSeasonState {
  let bonusXp = 0;
  const challenges = state.challenges.map((ch) => {
    if (ch.id !== challengeId || ch.completed) return ch;
    const progress = Math.min(ch.target, ch.progress + Math.max(0, amount));
    const completed = progress >= ch.target;
    if (completed) bonusXp += ch.xpReward;
    return { ...ch, progress, completed };
  });

  let xp = state.xp + bonusXp;
  let tier = state.tier;
  const cosmetics = [...state.cosmeticsUnlocked];
  while (xp >= state.xpPerTier && tier < state.maxTier) {
    xp -= state.xpPerTier;
    tier++;
    if (tier % 2 === 0) {
      cosmetics.push(`${state.seasonId}_tier_${tier}_cosmetic`);
    }
  }
  return { ...state, tier, xp, cosmeticsUnlocked: cosmetics, challenges };
}

// Unified systemic gameplay exports (reactive NPC routines, vertical/phase combat,
// multi-era temporal state, environmental lore vignettes, airship traversal,
// elemental chemistry rules, dynamic CTB turn queues, and node-board progression).
export {
  HANDCRAFTED_VILLAGE_ROSTER,
  TIMELINE_ERAS,
  FROZEN_STORY_VIGNETTES,
  ENGINE_TARGET_PROFILES,
  resolveVillagerReaction,
  evaluateDistrictDensityScore,
  createCombatMobilityState,
  stepVerticalCombat,
  evaluateTimelineMutation,
  createAirshipState,
  stepAirshipTraversal,
  createCardDuelState,
  playCardDuelRound,
  evaluateProvenanceTrust,
  evaluateProductionReadiness,
  buildAaa2027Scene3D,
} from './aaa2027Engine';
export type {
  TimeOfDaySlot,
  VillagerProfile,
  VillagerReaction,
  CombatPhaseState,
  VerticalCombatAction,
  CombatMobilityState,
  TimelineEraSpec,
  TemporalState,
  FrozenStoryVignette,
  AirshipTraversalState,
  TacticalCard,
  CardDuelState,
  EngineTargetId,
  EngineTargetProfile,
  ProvenanceTrustReport,
  ProductionReadinessInput,
  Aaa2027ScenePreset,
} from './aaa2027Engine';

export {
  DIVINE_BEASTS,
  SHRINE_BREAKDOWN,
  OPEN_WORLD_MEMORIES,
  CTB_ACTIONS,
  PILGRIMAGE_CHAPTERS,
  createChemistrySandboxCells,
  applyChemistryImpulse,
  applyRainWeather,
  createOpenWorldState,
  strikeWithActiveWeapon,
  redeemSpiritOrbs,
  discoverMemory,
  createCtbBattleState,
  previewCtbTurnOrder,
  swapCtbPartyMember,
  executeCtbAction,
  createSphereGridState,
  unlockSphereNode,
  simulateBlitzballMatch,
  buildGenreScene3D,
} from './genreSystemsEngine';
export type {
  ChemMaterial,
  ChemElement,
  ChemCell,
  ChemSimResult,
  DivineBeastSpec,
  WeaponGearItem,
  OpenWorldState,
  CtbCombatant,
  CtbActionSpec,
  CtbBattleState,
  SphereNode,
  SphereGridState,
  PilgrimageChapter,
} from './genreSystemsEngine';

export {
  AAA_PACING_BANDS,
  GENRE_ECONOMY_ORDER,
  GENRE_ECONOMY_PROFILES,
  GRANULAR_SLOTS,
  MOUNT_TIERS,
  NARRATIVE_PACING_PROFILES,
  UNIFIED_SLOTS,
  classifySceneDirectorBeat,
  classifyWorldLootPacingTier,
  computeCalibratedRespawnSec,
  computeWorldSpatialSpacing,
  createDefaultPacingConfig,
  evaluateAdrenalineWave,
  evaluateMountUnlockStatus,
  evaluateSpatialPoiRule,
  generateBeatTimeline,
  getNarrativeArchitectureForGenre,
  getNarrativeProfileForGenre,
  getRarityMultiplier,
  getSlotStatWeight,
  getSlotsForMode,
  resolvePacingDropOutcome,
  rollTieredRarity,
  simulatePacingTimeline,
} from './progressionPacingEngine';
export type {
  AcquisitionCategoryId,
  AcquisitionIntervalSpec,
  AdrenalineIntensity,
  AdrenalineWaveResult,
  EquipmentPieceSummary,
  EquipmentSlotId,
  EquipmentSlotMode,
  GearRarity,
  GenreEconomyId,
  GenreEconomyProfile,
  GranularSlotId,
  MountCalibrationInput,
  MountTierId,
  MountTierSpec,
  MountUnlockStatus,
  NarrativeArchitecture,
  NarrativeBeatEvent,
  NarrativeBeatKind,
  NarrativeIntervalBand,
  NarrativePacingProfile,
  PacingDropDecision,
  PacingTierKind,
  PacingTimelineSummary,
  ProgressionPacingConfig,
  SceneDirectorBeatClass,
  SpatialPoiEvaluation,
  UnifiedSlotId,
  WorldSpatialSpacing,
} from './progressionPacingEngine';



