/**
 * Pure AAA Acquisition Pacing, Equipment Slot Granularity, Upgrade Economy,
 * and Traversal/Mount Calibration Engine (zero DOM or Three.js dependencies).
 *
 * Tuned by genre loop rather than a single fixed metric:
 *   - Consumables & Basic Items:    30s – 3m (main travel paths, destructibles, standard drops)
 *   - Weapons & Armor (Loot-Driven): 10m – 25m (tiered drops, mini-bosses, chests, quests)
 *   - Weapons & Armor (Curated):     1.5h – 4h (dungeons, story chapters, regional bosses)
 *   - First Mount Unlock:            1h – 3h (post-tutorial, calibrated to >2–3m on-foot runs)
 *   - Additional Mounts / Upgrades:  4h – 10h+ (regions, faction reputation, biome shifts)
 */

export type GenreEconomyId =
  | 'open_world_action'
  | 'looter_arpg'
  | 'curated_soulslike'
  | 'mmorpg_sandbox';

export type AcquisitionCategoryId =
  | 'consumables'
  | 'loot_gear'
  | 'curated_gear'
  | 'first_mount'
  | 'mount_upgrades';

export type EquipmentSlotMode = 'unified_3' | 'granular_12';

export type GearRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type MountTierId =
  | 'on_foot'
  | 'field_steed'
  | 'climb_harness'
  | 'gale_glider'
  | 'sky_airship';

export type PacingTierKind =
  | 'consumables'
  | 'materials_upgrade'
  | 'loot_gear'
  | 'curated_gear'
  | 'mount_progression';

export type UnifiedSlotId = 'weapon' | 'outfit' | 'relic';

export type GranularSlotId =
  | 'head'
  | 'chest'
  | 'hands'
  | 'legs'
  | 'feet'
  | 'cloak'
  | 'ring_1'
  | 'ring_2'
  | 'amulet'
  | 'main_hand'
  | 'off_hand'
  | 'trinket';

export type EquipmentSlotId = UnifiedSlotId | GranularSlotId;

export const UNIFIED_SLOTS: ReadonlyArray<UnifiedSlotId> = ['weapon', 'outfit', 'relic'];

export const GRANULAR_SLOTS: ReadonlyArray<GranularSlotId> = [
  'head',
  'chest',
  'hands',
  'legs',
  'feet',
  'cloak',
  'ring_1',
  'ring_2',
  'amulet',
  'main_hand',
  'off_hand',
  'trinket',
];

export interface AcquisitionIntervalSpec {
  category: AcquisitionCategoryId;
  label: string;
  minSec: number;
  maxSec: number;
  targetSec: number;
  primaryMechanism: string;
}

export interface MountTierSpec {
  id: MountTierId;
  label: string;
  speedMult: number;
  traversalCapability: string;
  unlockMinHours: number;
  requiresTutorialDone: boolean;
  requiresRegionCount: number;
  requiresFactionRep: number;
}

export interface GenreEconomyProfile {
  id: GenreEconomyId;
  label: string;
  shortLabel: string;
  summary: string;
  defaultSlotMode: EquipmentSlotMode;
  /** 0 = pure frequent gear drops, 1 = pure crafting/upgrade materials */
  defaultUpgradeVsDropBias: number;
  /** Respawn multiplier applied to world loot stations */
  stationRespawnMult: number;
  /** Loot drop cadence multiplier (higher = more frequent incremental gear) */
  dropFrequencyMult: number;
  /** Per-piece stat weight multiplier (higher = each piece feels transformative) */
  itemStatWeightMult: number;
  /** On-foot objective travel seconds that trigger base mount availability */
  mountRunTimeThresholdSec: number;
  /** Standard player running speed in meters/second for spacing calibration */
  footSpeedMps: number;
  /** Interval bands tuned to this genre economy */
  intervals: Record<AcquisitionCategoryId, AcquisitionIntervalSpec>;
  /** Rarity weight distribution summing to 1.0 */
  rarityWeights: Record<GearRarity, number>;
}

export interface ProgressionPacingConfig {
  genre: GenreEconomyId;
  slotMode: EquipmentSlotMode;
  /** 0 (drop-driven) .. 1 (material-upgrade driven) */
  upgradeVsDropBias: number;
}

export interface EquipmentPieceSummary {
  id: string;
  name: string;
  slot: EquipmentSlotId;
  rarity: GearRarity;
  power: number;
  upgradeLevel: number;
  source: 'drop' | 'curated' | 'crafted';
}

export interface PacingDropDecision {
  tier: PacingTierKind;
  rewardMode: 'consumable' | 'upgrade_material' | 'gear_drop' | 'curated_relic' | 'mount_unlock';
  rarity: GearRarity;
  materialBonusQty: number;
  suggestedSlot: EquipmentSlotId;
  statWeightMult: number;
  respawnSec: number;
  note: string;
}

export interface MountCalibrationInput {
  elapsedHours: number;
  tutorialComplete: boolean;
  objectiveDistanceM: number;
  regionsCleared: number;
  factionRep: number; // 0..100
  genre?: GenreEconomyId;
}

export interface MountUnlockStatus {
  activeMount: MountTierSpec;
  unlockedMounts: MountTierSpec[];
  nextLockedMount: MountTierSpec | null;
  objectiveRunTimeSec: number;
  exceedsFootFatigueThreshold: boolean;
  thresholdSec: number;
  firstMountReady: boolean;
  reason: string;
}

export interface WorldSpatialSpacing {
  genre: GenreEconomyId;
  footSpeedMps: number;
  consumableSpacingM: number;
  materialNodeSpacingM: number;
  lootChestSpacingM: number;
  curatedLandmarkSpacingM: number;
  mountStableTriggerM: number;
  expectedConsumablesPerHour: number;
  expectedLootGearPerHour: number;
  expectedCuratedGearPerHour: number;
}

export interface PacingTimelineSummary {
  genre: GenreEconomyId;
  slotMode: EquipmentSlotMode;
  slotCount: number;
  upgradeVsDropBias: number;
  durationHours: number;
  consumablesExpected: number;
  upgradeMaterialCachesExpected: number;
  gearDropsExpected: number;
  curatedGearExpected: number;
  perSlotUpgradeWeight: number;
  firstMountHour: number;
  nextMountUpgradeHour: number;
}

export const AAA_PACING_BANDS: Readonly<
  Record<AcquisitionCategoryId, { minSec: number; maxSec: number; label: string }>
> = {
  consumables: { minSec: 30, maxSec: 180, label: 'Consumables & Basic Items' },
  loot_gear: { minSec: 600, maxSec: 1500, label: 'Weapons & Armor (Loot-Driven)' },
  curated_gear: { minSec: 5400, maxSec: 14400, label: 'Weapons & Armor (Curated/Action)' },
  first_mount: { minSec: 3600, maxSec: 10800, label: 'First Mount Unlock' },
  mount_upgrades: { minSec: 14400, maxSec: 36000, label: 'Additional Mounts / Upgrades' },
};

export const MOUNT_TIERS: ReadonlyArray<MountTierSpec> = [
  {
    id: 'on_foot',
    label: 'On Foot (Exploration)',
    speedMult: 1.0,
    traversalCapability: 'Standard run, jump & base climb',
    unlockMinHours: 0,
    requiresTutorialDone: false,
    requiresRegionCount: 0,
    requiresFactionRep: 0,
  },
  {
    id: 'field_steed',
    label: 'Swift Field Steed',
    speedMult: 1.85,
    traversalCapability: 'High-speed road & plain travel (prevents 2–3 min fatigue)',
    unlockMinHours: 1.0,
    requiresTutorialDone: true,
    requiresRegionCount: 0,
    requiresFactionRep: 0,
  },
  {
    id: 'climb_harness',
    label: 'Ridge Climber Rig',
    speedMult: 2.1,
    traversalCapability: 'Steep cliff ascent & wet-surface grip boost',
    unlockMinHours: 4.0,
    requiresTutorialDone: true,
    requiresRegionCount: 1,
    requiresFactionRep: 25,
  },
  {
    id: 'gale_glider',
    label: 'Gale Soaring Glider',
    speedMult: 2.6,
    traversalCapability: 'Thermal updraft gliding across canyons & biomes',
    unlockMinHours: 6.5,
    requiresTutorialDone: true,
    requiresRegionCount: 2,
    requiresFactionRep: 50,
  },
  {
    id: 'sky_airship',
    label: 'Highwind Skyship',
    speedMult: 3.4,
    traversalCapability: 'Unrestricted late-game aerial & cross-biome travel',
    unlockMinHours: 10.0,
    requiresTutorialDone: true,
    requiresRegionCount: 4,
    requiresFactionRep: 75,
  },
];

export const GENRE_ECONOMY_PROFILES: Readonly<Record<GenreEconomyId, GenreEconomyProfile>> = {
  open_world_action: {
    id: 'open_world_action',
    label: 'Open-World Action',
    shortLabel: 'Open-World',
    summary: 'Balanced exploration consumables, material upgrades, and post-tutorial mount calibration.',
    defaultSlotMode: 'unified_3',
    defaultUpgradeVsDropBias: 0.55,
    stationRespawnMult: 1.0,
    dropFrequencyMult: 1.0,
    itemStatWeightMult: 1.35,
    mountRunTimeThresholdSec: 150, // 2.5 min on-foot threshold
    footSpeedMps: 6.0,
    intervals: {
      consumables: {
        category: 'consumables',
        label: 'Consumables & Basic Items',
        minSec: 30,
        maxSec: 180,
        targetSec: 75,
        primaryMechanism: 'Travel paths, pots/crates, foraging & standard enemy drops',
      },
      loot_gear: {
        category: 'loot_gear',
        label: 'Weapons & Armor (Field Drops)',
        minSec: 600,
        maxSec: 1500,
        targetSec: 1140, // 19m
        primaryMechanism: 'Overworld camps, chests & mini-boss encounters',
      },
      curated_gear: {
        category: 'curated_gear',
        label: 'Weapons & Armor (Curated)',
        minSec: 5400,
        maxSec: 14400,
        targetSec: 8100, // 2.25h
        primaryMechanism: 'Shrines, dungeons, story chapters & regional bosses',
      },
      first_mount: {
        category: 'first_mount',
        label: 'First Mount Unlock',
        minSec: 3600,
        maxSec: 10800,
        targetSec: 5400, // 1.5h
        primaryMechanism: 'Unlocked once opening plateau clears & runs exceed 2.5 min',
      },
      mount_upgrades: {
        category: 'mount_upgrades',
        label: 'Additional Mounts / Upgrades',
        minSec: 14400,
        maxSec: 36000,
        targetSec: 21600, // 6h
        primaryMechanism: 'Regional biomes, climbing rigs, gliders & side-quest chains',
      },
    },
    rarityWeights: { common: 0.42, uncommon: 0.30, rare: 0.17, epic: 0.08, legendary: 0.03 },
  },

  looter_arpg: {
    id: 'looter_arpg',
    label: 'Looter ARPG / Shooter',
    shortLabel: 'Looter ARPG',
    summary: 'High-frequency tiered drops across 12 individual equipment slots with constant stat comparison.',
    defaultSlotMode: 'granular_12',
    defaultUpgradeVsDropBias: 0.2,
    stationRespawnMult: 0.65,
    dropFrequencyMult: 1.85,
    itemStatWeightMult: 0.72,
    mountRunTimeThresholdSec: 120, // 2.0 min threshold
    footSpeedMps: 7.0,
    intervals: {
      consumables: {
        category: 'consumables',
        label: 'Consumables & Basic Items',
        minSec: 30,
        maxSec: 180,
        targetSec: 40,
        primaryMechanism: 'Dense enemy drops, barrels & breakable chests',
      },
      loot_gear: {
        category: 'loot_gear',
        label: 'Weapons & Armor (Loot-Driven)',
        minSec: 600,
        maxSec: 1500,
        targetSec: 660, // 11m
        primaryMechanism: 'Tiered Common→Legendary drops from elites, chests & quests',
      },
      curated_gear: {
        category: 'curated_gear',
        label: 'Unique / Set Milestones',
        minSec: 5400,
        maxSec: 14400,
        targetSec: 5400, // 1.5h
        primaryMechanism: 'Dungeon boss guarantees & pinnacle bounty caches',
      },
      first_mount: {
        category: 'first_mount',
        label: 'First Mount Unlock',
        minSec: 3600,
        maxSec: 10800,
        targetSec: 3600, // 1h
        primaryMechanism: 'Immediate post-prologue zone access for rapid farming runs',
      },
      mount_upgrades: {
        category: 'mount_upgrades',
        label: 'Additional Mounts / Upgrades',
        minSec: 14400,
        maxSec: 36000,
        targetSec: 16200, // 4.5h
        primaryMechanism: 'Endgame region clears, vendor upgrades & seasonal tracks',
      },
    },
    rarityWeights: { common: 0.26, uncommon: 0.30, rare: 0.24, epic: 0.14, legendary: 0.06 },
  },

  curated_soulslike: {
    id: 'curated_soulslike',
    label: 'Curated Action / Soulslike',
    shortLabel: 'Curated Action',
    summary: 'Sparse hand-placed weapons spaced hours apart, unified slots & campfire material upgrades.',
    defaultSlotMode: 'unified_3',
    defaultUpgradeVsDropBias: 0.85,
    stationRespawnMult: 1.45,
    dropFrequencyMult: 0.55,
    itemStatWeightMult: 1.9,
    mountRunTimeThresholdSec: 180, // 3.0 min threshold
    footSpeedMps: 5.5,
    intervals: {
      consumables: {
        category: 'consumables',
        label: 'Consumables & Basic Items',
        minSec: 30,
        maxSec: 180,
        targetSec: 140,
        primaryMechanism: 'Curated shortcuts, destructibles & crafting shards',
      },
      loot_gear: {
        category: 'loot_gear',
        label: 'Upgrade Materials & Relics',
        minSec: 600,
        maxSec: 1500,
        targetSec: 1440, // 24m
        primaryMechanism: 'Mini-boss tempering stones & hand-placed side alcoves',
      },
      curated_gear: {
        category: 'curated_gear',
        label: 'Weapons & Armor (Curated)',
        minSec: 5400,
        maxSec: 14400,
        targetSec: 12600, // 3.5h
        primaryMechanism: 'Hand-placed dungeon milestones & boss soul forging',
      },
      first_mount: {
        category: 'first_mount',
        label: 'First Mount Unlock',
        minSec: 3600,
        maxSec: 10800,
        targetSec: 9000, // 2.5h
        primaryMechanism: 'Awarded once player masters on-foot landmarks & hub gates',
      },
      mount_upgrades: {
        category: 'mount_upgrades',
        label: 'Additional Mounts / Upgrades',
        minSec: 14400,
        maxSec: 36000,
        targetSec: 32400, // 9h
        primaryMechanism: 'Optional late-game legacy regions & secret bosses',
      },
    },
    rarityWeights: { common: 0.45, uncommon: 0.25, rare: 0.16, epic: 0.09, legendary: 0.05 },
  },

  mmorpg_sandbox: {
    id: 'mmorpg_sandbox',
    label: 'MMO / Progression Sandbox',
    shortLabel: 'MMO Sandbox',
    summary: '12-slot faction economy pairing timed loot runs, trade crafting & multi-tier flying mounts.',
    defaultSlotMode: 'granular_12',
    defaultUpgradeVsDropBias: 0.45,
    stationRespawnMult: 0.85,
    dropFrequencyMult: 1.4,
    itemStatWeightMult: 0.95,
    mountRunTimeThresholdSec: 150, // 2.5 min threshold
    footSpeedMps: 6.5,
    intervals: {
      consumables: {
        category: 'consumables',
        label: 'Consumables & Basic Items',
        minSec: 30,
        maxSec: 180,
        targetSec: 65,
        primaryMechanism: 'Open-field harvesting, vendor stalls & daily routes',
      },
      loot_gear: {
        category: 'loot_gear',
        label: 'Weapons & Armor (Dungeon/Quest)',
        minSec: 600,
        maxSec: 1500,
        targetSec: 900, // 15m
        primaryMechanism: 'Quest chains, instance bosses & crafting tokens',
      },
      curated_gear: {
        category: 'curated_gear',
        label: 'Raid / Faction Milestones',
        minSec: 5400,
        maxSec: 14400,
        targetSec: 10800, // 3h
        primaryMechanism: 'Weekly raid lockouts & exalted reputation quartermasters',
      },
      first_mount: {
        category: 'first_mount',
        label: 'First Mount Unlock',
        minSec: 3600,
        maxSec: 10800,
        targetSec: 7200, // 2h
        primaryMechanism: 'Starter zone completion once travel exceeds 2.5 min on foot',
      },
      mount_upgrades: {
        category: 'mount_upgrades',
        label: 'Additional Mounts / Upgrades',
        minSec: 14400,
        maxSec: 36000,
        targetSec: 28800, // 8h
        primaryMechanism: 'Faction reputation tiers, climbing & flying license unlocks',
      },
    },
    rarityWeights: { common: 0.34, uncommon: 0.30, rare: 0.21, epic: 0.11, legendary: 0.04 },
  },
};

export const GENRE_ECONOMY_ORDER: ReadonlyArray<GenreEconomyId> = [
  'open_world_action',
  'looter_arpg',
  'curated_soulslike',
  'mmorpg_sandbox',
];

export function createDefaultPacingConfig(genre: GenreEconomyId = 'open_world_action'): ProgressionPacingConfig {
  const profile = GENRE_ECONOMY_PROFILES[genre] ?? GENRE_ECONOMY_PROFILES.open_world_action;
  return {
    genre: profile.id,
    slotMode: profile.defaultSlotMode,
    upgradeVsDropBias: profile.defaultUpgradeVsDropBias,
  };
}

export function getSlotsForMode(mode: EquipmentSlotMode): ReadonlyArray<EquipmentSlotId> {
  return mode === 'granular_12' ? GRANULAR_SLOTS : UNIFIED_SLOTS;
}

/**
 * Per-slot stat weight multiplier: unified 3-slot setups pack far more weight per piece
 * than 12 individual equipment slots where upgrades are distributed incrementally.
 */
export function getSlotStatWeight(config: ProgressionPacingConfig): number {
  const profile = GENRE_ECONOMY_PROFILES[config.genre];
  const slotFactor = config.slotMode === 'unified_3' ? 2.4 : 0.75;
  return Math.round(profile.itemStatWeightMult * slotFactor * 100) / 100;
}

/**
 * Classifies any world loot station kind (all 111+ kinds across Zelda, FFX, Minecraft,
 * Roblox, Wartune, LoA, and Modern AAA) into its canonical pacing tier.
 */
export function classifyWorldLootPacingTier(kind: string): PacingTierKind {
  const k = kind.toLowerCase();
  if (
    k.includes('airship') ||
    k.includes('chocobo') ||
    k.includes('season_monolith') ||
    k.includes('companion_horn')
  ) {
    return 'mount_progression';
  }
  if (
    k.includes('boss') ||
    k.includes('locked_chest') ||
    k.includes('destruction_sphere') ||
    k.includes('aeon_duel') ||
    k.includes('titan_obelisk') ||
    k.includes('arena_conquest') ||
    k.includes('zodiac_altar') ||
    k.includes('great_fairy') ||
    k.includes('reality_rift')
  ) {
    return 'curated_gear';
  }
  if (
    k.includes('forge') ||
    k.includes('anvil') ||
    k.includes('smithing') ||
    k.includes('crucible') ||
    k.includes('gem_converter') ||
    k.includes('salvage') ||
    k.includes('ore_vein') ||
    k.includes('distill') ||
    k.includes('alchemy') ||
    k.includes('brewing') ||
    k.includes('stonecutter') ||
    k.includes('composter') ||
    k.includes('campfire')
  ) {
    return 'materials_upgrade';
  }
  if (
    k.includes('chest') ||
    k.includes('mimic') ||
    k.includes('overkill') ||
    k.includes('bounty') ||
    k.includes('trial_spawner') ||
    k.includes('wantz') ||
    k.includes('loadout_rack') ||
    k.includes('marketplace') ||
    k.includes('auction') ||
    k.includes('steal_cache') ||
    k.includes('eternal_spire') ||
    k.includes('crypt_brazier')
  ) {
    return 'loot_gear';
  }
  return 'consumables';
}

/**
 * Calibrates a station's base respawn duration against the active genre economy and
 * slot granularity (12-slot looter loops cycle faster than 3-slot curated setups).
 */
export function computeCalibratedRespawnSec(
  kind: string,
  baseRespawnSec: number | null,
  config: ProgressionPacingConfig
): number | null {
  if (baseRespawnSec === null || !Number.isFinite(baseRespawnSec) || baseRespawnSec <= 0) {
    return null;
  }
  const profile = GENRE_ECONOMY_PROFILES[config.genre];
  const tier = classifyWorldLootPacingTier(kind);
  const slotPaceMult = config.slotMode === 'granular_12' ? 0.85 : 1.1;
  const tierMult =
    tier === 'consumables'
      ? 1.0
      : tier === 'materials_upgrade'
        ? 0.9 + (1 - config.upgradeVsDropBias) * 0.25
        : tier === 'loot_gear'
          ? 1.15
          : tier === 'curated_gear'
            ? 1.5
            : 1.35;
  return Math.max(8, Math.round(baseRespawnSec * profile.stationRespawnMult * slotPaceMult * tierMult));
}

export function rollTieredRarity(
  config: ProgressionPacingConfig,
  tier: PacingTierKind,
  rng: () => number = Math.random
): GearRarity {
  const profile = GENRE_ECONOMY_PROFILES[config.genre];
  const base = profile.rarityWeights;
  const r = Math.max(0, Math.min(0.999999, rng()));
  // Curated and mount progression nodes shift weights upward toward higher tiers
  const luckShift =
    tier === 'curated_gear'
      ? 0.28
      : tier === 'mount_progression'
        ? 0.22
        : tier === 'loot_gear'
          ? 0.08
          : 0;
  const shifted = Math.min(0.999999, r + luckShift);

  let acc = 0;
  const order: GearRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  for (const rarity of order) {
    acc += base[rarity];
    if (shifted < acc) return rarity;
  }
  return 'legendary';
}

export function getRarityMultiplier(rarity: GearRarity): number {
  switch (rarity) {
    case 'legendary':
      return 2.15;
    case 'epic':
      return 1.65;
    case 'rare':
      return 1.32;
    case 'uncommon':
      return 1.12;
    default:
      return 1.0;
  }
}

/**
 * Evaluates a single loot acquisition event using genre economy, slot granularity,
 * and upgrade-vs-drop substitution.
 */
export function resolvePacingDropOutcome(
  kind: string,
  baseRespawnSec: number | null,
  config: ProgressionPacingConfig,
  rng: () => number = Math.random
): PacingDropDecision {
  const tier = classifyWorldLootPacingTier(kind);
  const rarity = rollTieredRarity(config, tier, rng);
  const slots = getSlotsForMode(config.slotMode);
  const slotIdx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * slots.length);
  const suggestedSlot = slots[slotIdx];
  const statWeightMult = getSlotStatWeight(config);
  const respawnSec = computeCalibratedRespawnSec(kind, baseRespawnSec, config) ?? 20;

  let rewardMode: PacingDropDecision['rewardMode'] = 'consumable';
  let materialBonusQty = 0;
  let note = 'Consumable drop sustaining active travel loop.';

  if (tier === 'mount_progression') {
    rewardMode = 'mount_unlock';
    materialBonusQty = 1;
    note = 'Traversal milestone / mount upgrade progress.';
  } else if (tier === 'curated_gear') {
    rewardMode = 'curated_relic';
    materialBonusQty = config.upgradeVsDropBias >= 0.5 ? 2 : 1;
    note = `Curated ${rarity.toUpperCase()} milestone (${suggestedSlot}, ×${statWeightMult} weight).`;
  } else if (tier === 'materials_upgrade') {
    rewardMode = 'upgrade_material';
    materialBonusQty = 1 + Math.round(config.upgradeVsDropBias * 2);
    note = `Crafting material cache (+${materialBonusQty} bonus) for upgrading equipped gear.`;
  } else if (tier === 'loot_gear') {
    // High upgradeVsDropBias substitutes frequent gear swaps with crafting materials
    const substituteWithMaterial = rng() < config.upgradeVsDropBias;
    if (substituteWithMaterial) {
      rewardMode = 'upgrade_material';
      materialBonusQty = 2;
      note = `Converted duplicate drop → +${materialBonusQty} upgrade materials (preserve equipped ${suggestedSlot}).`;
    } else {
      rewardMode = 'gear_drop';
      materialBonusQty = rarity === 'rare' || rarity === 'epic' || rarity === 'legendary' ? 1 : 0;
      note = `${rarity.toUpperCase()} ${suggestedSlot} drop (×${statWeightMult} stat weight).`;
    }
  } else {
    rewardMode = 'consumable';
    materialBonusQty = config.upgradeVsDropBias >= 0.65 && rng() < 0.4 ? 1 : 0;
    note =
      materialBonusQty > 0
        ? 'Consumable + spare crafting material.'
        : 'Field consumable spaced along travel path.';
  }

  return {
    tier,
    rewardMode,
    rarity,
    materialBonusQty,
    suggestedSlot,
    statWeightMult,
    respawnSec,
    note,
  };
}

/**
 * Calibrates mount availability from real objective travel distance (2–3 min on-foot
 * fatigue threshold), tutorial completion, elapsed hours, region clears & faction rep.
 */
export function evaluateMountUnlockStatus(input: MountCalibrationInput): MountUnlockStatus {
  const genre = input.genre ?? 'open_world_action';
  const profile = GENRE_ECONOMY_PROFILES[genre];
  const distanceM = Math.max(0, Number.isFinite(input.objectiveDistanceM) ? input.objectiveDistanceM : 0);
  const objectiveRunTimeSec = Math.round((distanceM / profile.footSpeedMps) * 10) / 10;
  const exceedsFootFatigueThreshold = objectiveRunTimeSec >= profile.mountRunTimeThresholdSec;
  const hours = Math.max(0, Number.isFinite(input.elapsedHours) ? input.elapsedHours : 0);
  const regions = Math.max(0, Math.floor(Number.isFinite(input.regionsCleared) ? input.regionsCleared : 0));
  const rep = Math.max(0, Math.min(100, Number.isFinite(input.factionRep) ? input.factionRep : 0));

  const unlockedMounts: MountTierSpec[] = [];
  let nextLockedMount: MountTierSpec | null = null;

  for (const tier of MOUNT_TIERS) {
    if (tier.id === 'on_foot') {
      unlockedMounts.push(tier);
      continue;
    }
    const timeOk = hours >= tier.unlockMinHours;
    const isBaseMount = tier.id === 'field_steed';
    // Base mount unlocks either at its hour target OR once tutorial finishes and objectives > 2–3 min run
    const baseTrigger =
      isBaseMount && input.tutorialComplete && (exceedsFootFatigueThreshold || timeOk);
    const upgradeTrigger =
      !isBaseMount &&
      input.tutorialComplete &&
      timeOk &&
      regions >= tier.requiresRegionCount &&
      rep >= tier.requiresFactionRep;

    if (baseTrigger || upgradeTrigger) {
      unlockedMounts.push(tier);
    } else if (!nextLockedMount) {
      nextLockedMount = tier;
    }
  }

  const activeMount = unlockedMounts[unlockedMounts.length - 1];
  const firstMountReady = unlockedMounts.some((m) => m.id === 'field_steed');

  let reason = 'Keep exploring on foot through the opening tutorial zone.';
  if (firstMountReady && activeMount.id === 'field_steed') {
    reason = exceedsFootFatigueThreshold
      ? `Base mount unlocked: objective run (${objectiveRunTimeSec}s) exceeds ${profile.mountRunTimeThresholdSec}s on-foot threshold.`
      : 'Base mount unlocked after opening tutorial zone.';
  } else if (unlockedMounts.length > 2) {
    reason = `Upgraded traversal active (${activeMount.label}, ${activeMount.speedMult}× speed) via biome & faction progression.`;
  } else if (exceedsFootFatigueThreshold && !input.tutorialComplete) {
    reason = `Objectives exceed ${profile.mountRunTimeThresholdSec}s on foot — finish opening tutorial to claim first mount.`;
  }

  return {
    activeMount,
    unlockedMounts,
    nextLockedMount,
    objectiveRunTimeSec,
    exceedsFootFatigueThreshold,
    thresholdSec: profile.mountRunTimeThresholdSec,
    firstMountReady,
    reason,
  };
}

/**
 * Translates time-based AAA acquisition intervals into real world-space meters
 * for procedural scene placement and Overworld density tuning.
 */
export function computeWorldSpatialSpacing(config: ProgressionPacingConfig): WorldSpatialSpacing {
  const profile = GENRE_ECONOMY_PROFILES[config.genre];
  const v = profile.footSpeedMps;
  const consSec = profile.intervals.consumables.targetSec;
  const matSec = Math.max(90, Math.round(consSec * (2.6 - config.upgradeVsDropBias * 1.1)));
  const slotCadenceFactor = config.slotMode === 'granular_12' ? 0.72 : 1.15;
  const lootSec = Math.round(
    (profile.intervals.loot_gear.targetSec * slotCadenceFactor) / profile.dropFrequencyMult
  );
  const clampedLootSec = Math.max(300, lootSec);
  const curatedSec = profile.intervals.curated_gear.targetSec;

  return {
    genre: profile.id,
    footSpeedMps: v,
    consumableSpacingM: Math.round(v * consSec * 0.14), // compressed playable diorama scale
    materialNodeSpacingM: Math.round(v * matSec * 0.10),
    lootChestSpacingM: Math.round(v * Math.min(clampedLootSec, 900) * 0.04),
    curatedLandmarkSpacingM: Math.round(v * Math.min(curatedSec, 7200) * 0.012),
    mountStableTriggerM: Math.round(v * profile.mountRunTimeThresholdSec),
    expectedConsumablesPerHour: Math.round(3600 / consSec),
    expectedLootGearPerHour: Math.round((3600 / clampedLootSec) * 10) / 10,
    expectedCuratedGearPerHour: Math.round((3600 / curatedSec) * 100) / 100,
  };
}

/**
 * Projects full campaign acquisition counts across N hours for a given genre,
 * slot granularity, and upgrade-vs-drop setting.
 */
export function simulatePacingTimeline(
  config: ProgressionPacingConfig,
  durationHours = 10
): PacingTimelineSummary {
  const hours = Math.max(0.5, Number.isFinite(durationHours) ? durationHours : 10);
  const totalSec = hours * 3600;
  const profile = GENRE_ECONOMY_PROFILES[config.genre];
  const slotCount = getSlotsForMode(config.slotMode).length;
  const slotMult = config.slotMode === 'granular_12' ? 1.45 : 0.78;
  const bias = Math.max(0, Math.min(1, config.upgradeVsDropBias));

  const consumablesExpected = Math.round(totalSec / profile.intervals.consumables.targetSec);
  const rawLootEvents = (totalSec / profile.intervals.loot_gear.targetSec) * slotMult * profile.dropFrequencyMult;
  const gearDropsExpected = Math.max(1, Math.round(rawLootEvents * (1 - bias)));
  const upgradeMaterialCachesExpected = Math.round(
    rawLootEvents * bias + consumablesExpected * bias * 0.35
  );
  const curatedGearExpected = Math.max(1, Math.round(totalSec / profile.intervals.curated_gear.targetSec));

  return {
    genre: config.genre,
    slotMode: config.slotMode,
    slotCount,
    upgradeVsDropBias: bias,
    durationHours: hours,
    consumablesExpected,
    upgradeMaterialCachesExpected,
    gearDropsExpected,
    curatedGearExpected,
    perSlotUpgradeWeight: getSlotStatWeight(config),
    firstMountHour: Math.round((profile.intervals.first_mount.targetSec / 3600) * 10) / 10,
    nextMountUpgradeHour: Math.round((profile.intervals.mount_upgrades.targetSec / 3600) * 10) / 10,
  };
}

// ==================== SPATIAL, POI, CUTSCENE & LEVEL PACING ====================

export type NarrativeArchitecture = 'linear_action' | 'open_world_aaa';

export type NarrativeBeatKind =
  | 'poi_weenie'
  | 'walk_and_talk'
  | 'combat_arena'
  | 'puzzle_room'
  | 'cutscene'
  | 'act_cinematic'
  | 'hub_vista'
  | 'set_piece_boss';

export type SceneDirectorBeatClass = 'micro_banter' | 'standard_cutscene' | 'act_cinematic';

export type AdrenalineIntensity = 'high_combat' | 'low_explore_puzzle';

export interface NarrativeIntervalBand {
  min: number;
  max: number;
  target: number;
}

export interface NarrativePacingProfile {
  architecture: NarrativeArchitecture;
  label: string;
  shortLabel: string;
  cutsceneIntervalMin: NarrativeIntervalBand;
  standardCutsceneSec: NarrativeIntervalBand;
  actCinematicSec: NarrativeIntervalBand;
  walkAndTalkIntervalMin: NarrativeIntervalBand;
  poiTravelIntervalSec: NarrativeIntervalBand;
  poiSpacingM: NarrativeIntervalBand;
  chapterLengthMin: NarrativeIntervalBand;
  majorHubIntervalMin: NarrativeIntervalBand;
  adrenalineWaveMin: NarrativeIntervalBand;
  setPieceBossIntervalMin: NarrativeIntervalBand;
  fastTravelCompressesHubs: boolean;
}

export const NARRATIVE_PACING_PROFILES: Readonly<Record<NarrativeArchitecture, NarrativePacingProfile>> = {
  linear_action: {
    architecture: 'linear_action',
    label: 'Linear / Semi-Linear AAA',
    shortLabel: 'Linear AAA',
    cutsceneIntervalMin: { min: 15, max: 25, target: 20 },
    standardCutsceneSec: { min: 60, max: 180, target: 120 },
    actCinematicSec: { min: 300, max: 660, target: 420 },
    walkAndTalkIntervalMin: { min: 3, max: 7, target: 5 },
    poiTravelIntervalSec: { min: 180, max: 300, target: 240 }, // 3–5 min vista reveals
    poiSpacingM: { min: 120, max: 320, target: 180 },
    chapterLengthMin: { min: 30, max: 60, target: 45 },
    majorHubIntervalMin: { min: 60, max: 120, target: 90 }, // 1–2 hrs
    adrenalineWaveMin: { min: 5, max: 10, target: 7.5 },
    setPieceBossIntervalMin: { min: 90, max: 150, target: 120 }, // 1.5–2.5 hrs
    fastTravelCompressesHubs: false,
  },
  open_world_aaa: {
    architecture: 'open_world_aaa',
    label: 'Open-World AAA',
    shortLabel: 'Open-World AAA',
    cutsceneIntervalMin: { min: 30, max: 60, target: 45 },
    standardCutsceneSec: { min: 60, max: 180, target: 120 },
    actCinematicSec: { min: 300, max: 660, target: 420 },
    walkAndTalkIntervalMin: { min: 3, max: 7, target: 5 },
    poiTravelIntervalSec: { min: 30, max: 45, target: 40 }, // "40-Second Rule"
    poiSpacingM: { min: 150, max: 400, target: 240 }, // horizon "weenies"
    chapterLengthMin: { min: 20, max: 45, target: 32 },
    majorHubIntervalMin: { min: 90, max: 240, target: 150 }, // 1.5–4 hrs (fast travel compresses)
    adrenalineWaveMin: { min: 5, max: 10, target: 7.5 },
    setPieceBossIntervalMin: { min: 90, max: 150, target: 120 }, // 1.5–2.5 hrs
    fastTravelCompressesHubs: true,
  },
};

export interface SpatialPoiEvaluation {
  architecture: NarrativeArchitecture;
  travelDistanceM: number;
  travelSpeedMps: number;
  travelTimeSec: number;
  meets40SecondRule: boolean;
  within150To400mBand: boolean;
  recommendedSpacingM: number;
  nextLandmarkVisibleOnHorizon: boolean;
}

export interface AdrenalineWaveResult {
  elapsedMinInMission: number;
  waveDurationMin: number;
  nextIntensity: AdrenalineIntensity;
  shouldSwapWave: boolean;
  recommendedBeat: Extract<NarrativeBeatKind, 'combat_arena' | 'puzzle_room'>;
}

export interface NarrativeBeatEvent {
  timestampMin: number;
  beatKind: NarrativeBeatKind;
  intensity: AdrenalineIntensity;
  targetDurationSec: number;
  nextLandmarkDistM: number;
  label: string;
}

export function getNarrativeArchitectureForGenre(genre: GenreEconomyId): NarrativeArchitecture {
  return genre === 'curated_soulslike' ? 'linear_action' : 'open_world_aaa';
}

export function getNarrativeProfileForGenre(genre: GenreEconomyId): NarrativePacingProfile {
  return NARRATIVE_PACING_PROFILES[getNarrativeArchitectureForGenre(genre)];
}

/**
 * Evaluates whether a POI spacing obeys the Open-World "40-Second Rule"
 * (30–45s travel, 150–400m physical separation so the next "weenie" sits on the horizon)
 * or Linear vista cadence (3–5m reveals).
 */
export function evaluateSpatialPoiRule(
  travelDistanceM: number,
  genre: GenreEconomyId
): SpatialPoiEvaluation {
  const architecture = getNarrativeArchitectureForGenre(genre);
  const econ = GENRE_ECONOMY_PROFILES[genre];
  const narr = NARRATIVE_PACING_PROFILES[architecture];
  const distM = Math.max(0, Number.isFinite(travelDistanceM) ? travelDistanceM : 0);
  const speed = Math.max(1, econ.footSpeedMps);
  const travelTimeSec = Math.round((distM / speed) * 10) / 10;

  const within150To400mBand = distM >= 150 && distM <= 400;
  const meets40SecondRule =
    architecture === 'open_world_aaa'
      ? travelTimeSec >= narr.poiTravelIntervalSec.min &&
        travelTimeSec <= narr.poiTravelIntervalSec.max
      : travelTimeSec >= narr.poiTravelIntervalSec.min &&
        travelTimeSec <= narr.poiTravelIntervalSec.max;

  const recommendedSpacingM =
    architecture === 'open_world_aaa'
      ? Math.max(150, Math.min(400, Math.round(speed * narr.poiTravelIntervalSec.target)))
      : Math.max(
          narr.poiSpacingM.min,
          Math.min(narr.poiSpacingM.max, Math.round(distM || narr.poiSpacingM.target))
        );

  // Horizon sightline "weenie" holds up to ~400m on open worlds, ~320m in linear corridors
  const maxSightlineM = architecture === 'open_world_aaa' ? 400 : 320;
  const nextLandmarkVisibleOnHorizon = distM > 0 && distM <= maxSightlineM;

  return {
    architecture,
    travelDistanceM: distM,
    travelSpeedMps: speed,
    travelTimeSec,
    meets40SecondRule,
    within150To400mBand,
    recommendedSpacingM,
    nextLandmarkVisibleOnHorizon,
  };
}

/**
 * Classifies a scripted scene duration into passive micro-banter (< 60s),
 * standard punchy AAA cutscene (1–3 min / 60–180s), or act-transition / boss / ending
 * cinematic (5–10+ min / 300–600+s).
 */
export function classifySceneDirectorBeat(
  durationSec: number,
  isActTransition = false
): SceneDirectorBeatClass {
  const sec = Math.max(0, Number.isFinite(durationSec) ? durationSec : 0);
  if (isActTransition || sec >= 300) {
    return 'act_cinematic';
  }
  if (sec < 60) {
    return 'micro_banter';
  }
  return 'standard_cutscene';
}

/**
 * Alternates high-intensity combat arenas with low-intensity exploration/puzzle
 * beats every 5–10 minutes inside a mission to manage adrenaline and cognitive load.
 */
export function evaluateAdrenalineWave(
  elapsedMinInMission: number,
  lastIntensity: AdrenalineIntensity
): AdrenalineWaveResult {
  const elapsed = Math.max(0, Number.isFinite(elapsedMinInMission) ? elapsedMinInMission : 0);
  const swapThresholdMin = 5;
  const shouldSwapWave = elapsed >= swapThresholdMin;
  const nextIntensity: AdrenalineIntensity = shouldSwapWave
    ? lastIntensity === 'high_combat'
      ? 'low_explore_puzzle'
      : 'high_combat'
    : lastIntensity;
  const recommendedBeat = nextIntensity === 'high_combat' ? 'combat_arena' : 'puzzle_room';

  return {
    elapsedMinInMission: elapsed,
    waveDurationMin: Math.min(10, Math.max(5, Math.round(elapsed || 7.5))),
    nextIntensity,
    shouldSwapWave,
    recommendedBeat,
  };
}

/**
 * Generates a deterministic beat-by-beat narrative & spatial pacing timeline
 * across totalRuntimeMin for the selected genre economy.
 */
export function generateBeatTimeline(
  genre: GenreEconomyId,
  totalRuntimeMin = 180
): NarrativeBeatEvent[] {
  const runtime = Math.max(10, Math.min(1440, Number.isFinite(totalRuntimeMin) ? totalRuntimeMin : 180));
  const profile = getNarrativeProfileForGenre(genre);
  const events: NarrativeBeatEvent[] = [];

  const poiEveryMin =
    profile.architecture === 'open_world_aaa'
      ? profile.poiTravelIntervalSec.target / 60 // ~0.667 min (40s)
      : profile.poiTravelIntervalSec.target / 60; // 4 min vistas
  const walkEveryMin = profile.walkAndTalkIntervalMin.target; // 5 min
  const waveEveryMin = profile.adrenalineWaveMin.target; // 7.5 min
  const cutsceneEveryMin = profile.cutsceneIntervalMin.target; // 20m linear / 45m open-world
  const hubEveryMin = profile.majorHubIntervalMin.target; // 90m linear / 150m open-world
  const bossEveryMin = profile.setPieceBossIntervalMin.target; // 120m (2h)

  // Step through in canonical cadence windows; avoid flooding ultra-long open-world runs
  // by emitting POI beats every 40s for the opening 10 min, then sampling every 4m vista beat.
  let nextPoi = poiEveryMin;
  let nextWalk = walkEveryMin;
  let nextWave = waveEveryMin;
  let nextCutscene = cutsceneEveryMin;
  let nextHub = hubEveryMin;
  let nextBoss = bossEveryMin;
  let currentIntensity: AdrenalineIntensity = 'low_explore_puzzle';

  const round1 = (v: number) => Math.round(v * 10) / 10;

  while (
    Math.min(nextPoi, nextWalk, nextWave, nextCutscene, nextHub, nextBoss) <= runtime
  ) {
    if (nextBoss <= runtime && nextBoss <= Math.min(nextHub, nextCutscene, nextWave, nextWalk, nextPoi)) {
      events.push({
        timestampMin: round1(nextBoss),
        beatKind: 'set_piece_boss',
        intensity: 'high_combat',
        targetDurationSec: profile.actCinematicSec.target,
        nextLandmarkDistM: profile.poiSpacingM.target,
        label: 'Major Set-Piece & Multi-Phase Boss',
      });
      nextBoss += bossEveryMin;
      currentIntensity = 'high_combat';
      continue;
    }

    if (nextHub <= runtime && nextHub <= Math.min(nextCutscene, nextWave, nextWalk, nextPoi)) {
      events.push({
        timestampMin: round1(nextHub),
        beatKind: 'hub_vista',
        intensity: 'low_explore_puzzle',
        targetDurationSec: profile.standardCutsceneSec.target,
        nextLandmarkDistM: profile.poiSpacingM.max,
        label: profile.fastTravelCompressesHubs
          ? 'Major Regional Hub / Biome (Fast-Travel Unlocked)'
          : 'Major Chapter Hub / Distinct Biome',
      });
      nextHub += hubEveryMin;
      currentIntensity = 'low_explore_puzzle';
      continue;
    }

    if (nextCutscene <= runtime && nextCutscene <= Math.min(nextWave, nextWalk, nextPoi)) {
      const isActTransition = nextCutscene >= runtime - cutsceneEveryMin * 0.5 || nextCutscene % (bossEveryMin) === 0;
      events.push({
        timestampMin: round1(nextCutscene),
        beatKind: isActTransition ? 'act_cinematic' : 'cutscene',
        intensity: 'low_explore_puzzle',
        targetDurationSec: isActTransition ? profile.actCinematicSec.target : profile.standardCutsceneSec.target,
        nextLandmarkDistM: profile.poiSpacingM.target,
        label: isActTransition ? 'Act Transition Cinematic (5–10m)' : 'Story Cutscene Beat (1–3m)',
      });
      nextCutscene += cutsceneEveryMin;
      continue;
    }

    if (nextWave <= runtime && nextWave <= Math.min(nextWalk, nextPoi)) {
      const wave = evaluateAdrenalineWave(waveEveryMin, currentIntensity);
      currentIntensity = wave.nextIntensity;
      events.push({
        timestampMin: round1(nextWave),
        beatKind: wave.recommendedBeat,
        intensity: currentIntensity,
        targetDurationSec: Math.round(waveEveryMin * 60),
        nextLandmarkDistM: profile.poiSpacingM.min,
        label:
          currentIntensity === 'high_combat'
            ? 'Combat Arena Checkpoint'
            : 'Exploration / Puzzle Breather',
      });
      nextWave += waveEveryMin;
      continue;
    }

    if (nextWalk <= runtime && nextWalk <= nextPoi) {
      events.push({
        timestampMin: round1(nextWalk),
        beatKind: 'walk_and_talk',
        intensity: 'low_explore_puzzle',
        targetDurationSec: 45,
        nextLandmarkDistM: profile.poiSpacingM.target,
        label: 'Walk-and-Talk / Radio Banter (No Control Loss)',
      });
      nextWalk += walkEveryMin;
      continue;
    }

    if (nextPoi <= runtime) {
      events.push({
        timestampMin: round1(nextPoi),
        beatKind: 'poi_weenie',
        intensity: currentIntensity,
        targetDurationSec: profile.poiTravelIntervalSec.target,
        nextLandmarkDistM: profile.poiSpacingM.target,
        label:
          profile.architecture === 'open_world_aaa'
            ? 'Horizon POI Landmark ("40-Second Rule")'
            : 'Vista Reveal / Environmental Story Beat',
      });
      // Keep the opening 10 min dense at the exact 40s rule, then sample at 4m intervals
      // so long-campaign timelines remain crisp and scannable.
      nextPoi += profile.architecture === 'open_world_aaa' && nextPoi >= 10 ? 4 : poiEveryMin;
    }
  }

  return events;
}

