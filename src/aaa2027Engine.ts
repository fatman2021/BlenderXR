/**
 * Pure 2027 AAA Game Design & Production Systems Engine (zero DOM or Three.js dependencies).
 * Implements:
 *  - Dense handcrafted worlds with NPC daily routines & reputation memory
 *  - Vertical & phase-based combat mobility with soul-manipulation energy
 *  - Temporal manipulation & 50-year multi-era city/timeline mutations
 *  - Handcrafted environmental storytelling ("Frozen Stories")
 *  - Controllable airship overworld traversal & playable tactical card duel mini-game
 *  - Engine target profiles (UE5, RE Engine, 4A Engine, ForzaTech, Blender XR)
 *  - Backend AI vs Human-Crafted provenance trust scoring & PC-first / LiveOps pipeline audit
 *  - Real SceneDescription3D builders so every 2027 vignette spawns in 3D & Physics Playground
 */

import type { SceneDescription3D, SceneObject3D } from './procedural3dSceneBuilder';

// ---------- 1. Dense Handcrafted Worlds & Reactive Villagers ----------

export type TimeOfDaySlot = 'dawn' | 'day' | 'dusk' | 'night';

export interface VillagerProfile {
  id: string;
  name: string;
  role: string;
  district: string;
  voiceTrait: string;
  schedule: Record<TimeOfDaySlot, string>;
  baseDisposition: number; // -100..100
  sensitivity: number; // how strongly reputation shifts attitude (0.5..1.8)
  memoryTag: string;
}

export interface VillagerReaction {
  villagerId: string;
  name: string;
  activity: string;
  attitude: 'revered' | 'warm' | 'guarded' | 'hostile';
  effectiveScore: number;
  line: string;
  priceModifier: number; // 0.8 (discount) .. 1.35 (markup)
}

export const HANDCRAFTED_VILLAGE_ROSTER: VillagerProfile[] = [
  {
    id: 'mira_smith',
    name: 'Mira Thornfield',
    role: 'Master Blacksmith',
    district: 'Foundry Row',
    voiceTrait: 'Warm contralto, dry humor',
    schedule: {
      dawn: 'Stoking the hearth & inspecting iron billets',
      day: 'Forging blades and tempering plate armor at the anvil',
      dusk: 'Sweeping soot & sharing ale by the cooling trough',
      night: 'Locking the forge vault & sketching commissions',
    },
    baseDisposition: 12,
    sensitivity: 1.2,
    memoryTag: 'Remembers rescued apprentices & unpaid debts',
  },
  {
    id: 'alden_archivist',
    name: 'Alden Crest',
    role: 'Clocktower Archivist',
    district: 'Brass Quarter',
    voiceTrait: 'Measured tenor, meticulous',
    schedule: {
      dawn: 'Winding the district chimes & cataloging ledgers',
      day: 'Debating civic treaties with visiting scholars',
      dusk: 'Lighting amber gas lamps across the courtyard',
      night: 'Cross-referencing timeline anomalies in the loft',
    },
    baseDisposition: 4,
    sensitivity: 1.4,
    memoryTag: 'Tracks every era paradox left unresolved',
  },
  {
    id: 'sora_captain',
    name: 'Captain Sora Vale',
    role: 'Sky-Dock Harbor Master',
    district: 'Highwind Pier',
    voiceTrait: 'Brisk alto, commanding',
    schedule: {
      dawn: 'Checking barometric wind vanes on Pier Two',
      day: 'Dispatching cargo airships & clearing manifests',
      dusk: 'Inspecting lantern beacons along the breakwater',
      night: 'Playing lane-card duels with off-duty riggers',
    },
    baseDisposition: 0,
    sensitivity: 1.0,
    memoryTag: 'Remembers smuggling favors & storm rescues',
  },
  {
    id: 'tomas_innkeeper',
    name: 'Tomas Bramble',
    role: 'Innkeeper & Rumor Broker',
    district: 'Market Square',
    voiceTrait: 'Jovial baritone, observant',
    schedule: {
      dawn: 'Baking rye loaves & trading gossip with farmers',
      day: 'Hosting card tournaments at the corner oak table',
      dusk: 'Serving stew as laborers return from the docks',
      night: 'Closing the shutters & noting who stayed late',
    },
    baseDisposition: 18,
    sensitivity: 1.35,
    memoryTag: 'Recalls generous tips & tavern brawls alike',
  },
  {
    id: 'elin_watch',
    name: 'Elin Ward',
    role: 'District Constable',
    district: 'Gatehouse Arch',
    voiceTrait: 'Crisp mezzo, vigilant',
    schedule: {
      dawn: 'Relieving the night post at the stone bridge',
      day: 'Patrolling stalls & questioning outsiders',
      dusk: 'Reviewing curfew rosters under the arch',
      night: 'Scanning rooftops with signal flares',
    },
    baseDisposition: -4,
    sensitivity: 1.6,
    memoryTag: 'Logs trespassing, stealth alarms & bounties',
  },
  {
    id: 'kenji_mechanic',
    name: 'Kenji Sato',
    role: 'Chrono-Horologist',
    district: 'Foundry Row',
    voiceTrait: 'Soft-spoken, curious',
    schedule: {
      dawn: 'Polishing brass escapements in morning sun',
      day: 'Repairing pocket watches & storefront automata',
      dusk: 'Testing harmonic springs in the alleyway',
      night: 'Tuning temporal pendulums behind velvet drapes',
    },
    baseDisposition: 8,
    sensitivity: 1.15,
    memoryTag: 'Notices altered storefronts immediately',
  },
];

export function resolveVillagerReaction(
  villager: VillagerProfile,
  slot: TimeOfDaySlot,
  playerReputation: number
): VillagerReaction {
  const rep = Math.max(-100, Math.min(100, Number.isFinite(playerReputation) ? playerReputation : 0));
  const effectiveScore = Math.round(
    Math.max(-100, Math.min(100, villager.baseDisposition + rep * villager.sensitivity))
  );
  let attitude: VillagerReaction['attitude'] = 'guarded';
  let line = `${villager.name} nods cautiously and keeps working.`;
  let priceModifier = 1.05;

  if (effectiveScore >= 55) {
    attitude = 'revered';
    line = `${villager.name} greets you warmly: "Always a room and fair steel for a friend of ${villager.district}."`;
    priceModifier = 0.82;
  } else if (effectiveScore >= 15) {
    attitude = 'warm';
    line = `${villager.name} smiles across the lane: "Good to see you back while we're ${villager.schedule[slot].toLowerCase()}."`;
    priceModifier = 0.94;
  } else if (effectiveScore < -35) {
    attitude = 'hostile';
    line = `${villager.name} closes the shutters: "Keep moving — ${villager.district} remembers what you did."`;
    priceModifier = 1.35;
  }

  return {
    villagerId: villager.id,
    name: villager.name,
    activity: villager.schedule[slot],
    attitude,
    effectiveScore,
    line,
    priceModifier,
  };
}

export function evaluateDistrictDensityScore(params: {
  uniqueLandmarks: number;
  namedNpcs: number;
  frozenStories: number;
  mapAreaKm2: number;
  proceduralFillPct: number;
}): { score: number; label: string } {
  const area = Math.max(0.25, params.mapAreaKm2);
  const rawPerKm2 = (params.uniqueLandmarks * 8 + params.namedNpcs * 1.4 + params.frozenStories * 6) / area;
  const craftBonus = (100 - Math.max(0, Math.min(100, params.proceduralFillPct))) * 0.35;
  const score = Math.round(Math.max(0, Math.min(100, rawPerKm2 * 0.65 + craftBonus)));
  const label = score >= 80 ? 'Handcrafted Benchmark' : score >= 55 ? 'Dense Systemic Hub' : 'Sparse Open Map';
  return { score, label };
}

// ---------- 2. Vertical & Phase-Based Combat Mobility ----------

export type CombatPhaseState = 'grounded' | 'jumping' | 'aerial_combo' | 'phase_dive' | 'soul_surge';
export type VerticalCombatAction = 'jump' | 'air_slash' | 'phase_slam' | 'soul_pulse' | 'tick';

export interface CombatMobilityState {
  phase: CombatPhaseState;
  elevationM: number;
  verticalVel: number;
  aerialComboCount: number;
  soulEnergy: number; // 0..100
  damageMultiplier: number;
  lastMoveLabel: string;
}

export function createCombatMobilityState(): CombatMobilityState {
  return {
    phase: 'grounded',
    elevationM: 0,
    verticalVel: 0,
    aerialComboCount: 0,
    soulEnergy: 45,
    damageMultiplier: 1.0,
    lastMoveLabel: 'Ready Stance',
  };
}

export function stepVerticalCombat(
  state: CombatMobilityState,
  action: VerticalCombatAction,
  dtSec = 0.25
): CombatMobilityState {
  const dt = Math.max(0.02, Math.min(1.0, Number.isFinite(dtSec) ? dtSec : 0.25));
  let { phase, elevationM, verticalVel, aerialComboCount, soulEnergy, damageMultiplier, lastMoveLabel } = state;

  if (action === 'jump') {
    elevationM = Math.max(elevationM, 2.2);
    verticalVel = 6.5;
    phase = 'jumping';
    damageMultiplier = 1.15;
    lastMoveLabel = 'Dedicated Vault Jump';
  } else if (action === 'air_slash') {
    if (elevationM < 0.4) {
      elevationM = 2.0;
    } else {
      elevationM = Math.min(8.5, elevationM + 0.55);
    }
    verticalVel = 1.8;
    aerialComboCount = Math.min(12, aerialComboCount + 1);
    soulEnergy = Math.min(100, soulEnergy + 14);
    phase = 'aerial_combo';
    damageMultiplier = Math.round((1.25 + aerialComboCount * 0.14) * 100) / 100;
    lastMoveLabel = `Aerial Combo ×${aerialComboCount}`;
  } else if (action === 'phase_slam') {
    const heightBonus = elevationM * 0.28;
    elevationM = 0;
    verticalVel = 0;
    phase = 'phase_dive';
    soulEnergy = Math.min(100, soulEnergy + 20);
    damageMultiplier = Math.round((1.65 + heightBonus + aerialComboCount * 0.1) * 100) / 100;
    aerialComboCount = 0;
    lastMoveLabel = `Air-to-Ground Phase Slam (${damageMultiplier}×)`;
  } else if (action === 'soul_pulse') {
    if (soulEnergy >= 40) {
      soulEnergy = Math.max(0, soulEnergy - 40);
      phase = 'soul_surge';
      damageMultiplier = Math.round((2.4 + aerialComboCount * 0.15) * 100) / 100;
      lastMoveLabel = 'Soul Manipulation Surge';
    } else {
      lastMoveLabel = `Insufficient Soul Energy (${Math.round(soulEnergy)}/40)`;
    }
  } else {
    // Passive gravity tick
    if (elevationM > 0 || verticalVel > 0) {
      verticalVel -= 14.0 * dt;
      elevationM = Math.max(0, elevationM + verticalVel * dt);
      if (elevationM === 0) {
        verticalVel = 0;
        phase = 'grounded';
        aerialComboCount = 0;
        damageMultiplier = 1.0;
        lastMoveLabel = 'Landed — Ready Stance';
      }
    } else if (phase === 'phase_dive' || phase === 'soul_surge') {
      phase = 'grounded';
      damageMultiplier = 1.0;
    }
  }

  return {
    phase,
    elevationM: Math.round(elevationM * 100) / 100,
    verticalVel: Math.round(verticalVel * 100) / 100,
    aerialComboCount,
    soulEnergy: Math.round(soulEnergy * 100) / 100,
    damageMultiplier,
    lastMoveLabel,
  };
}

// ---------- 3. Temporal Manipulation & Multi-Era Timelines ----------

export interface TimelineEraSpec {
  id: string;
  year: number;
  cityName: string;
  label: string;
  accentHex: string;
  horizonHex: string;
  zenithHex: string;
  sunColorHex: string;
  architectureNote: string;
  storefrontBase: string;
  storefrontAltered: string;
}

export const TIMELINE_ERAS: TimelineEraSpec[] = [
  {
    id: '1977_origin',
    year: 1977,
    cityName: 'Shinjuku Harbor',
    label: '1977 — Analog Origin',
    accentHex: '#f59e0b',
    horizonHex: '#c08457',
    zenithHex: '#2f3e60',
    sunColorHex: '#ffd79b',
    architectureNote: 'Timber awnings, sodium lamps, cassette kiosks & brick alleys',
    storefrontBase: 'Quiet Tea House & Watch Shop',
    storefrontAltered: 'Underground Jazz & Press Foundry',
  },
  {
    id: '1995_industrial',
    year: 1995,
    cityName: 'Kobe Ironworks',
    label: '1995 — Steel Expansion',
    accentHex: '#38bdf8',
    horizonHex: '#94a3b8',
    zenithHex: '#1e293b',
    sunColorHex: '#e2e8f0',
    architectureNote: 'Riveted steel skybridges, neon kanji signage & CRT arcades',
    storefrontBase: 'Industrial Arcade & Parts Depot',
    storefrontAltered: 'Civic Clockmakers Guildhall',
  },
  {
    id: '2008_revival',
    year: 2008,
    cityName: 'Kyoto Terrace',
    label: '2008 — Lantern Revival',
    accentHex: '#fb7185',
    horizonHex: '#f4a261',
    zenithHex: '#312e81',
    sunColorHex: '#fed7aa',
    architectureNote: 'Restored pagoda roofs beside glass rail hubs & warm LEDs',
    storefrontBase: 'Glass Boutique & Rail Plaza',
    storefrontAltered: 'Heritage Courtyard & Botanical Conservatory',
  },
  {
    id: '2027_modern',
    year: 2027,
    cityName: 'Yokohama Core',
    label: '2027 — Reactive Metropolis',
    accentHex: '#2dd4bf',
    horizonHex: '#64748b',
    zenithHex: '#0f172a',
    sunColorHex: '#fef3c7',
    architectureNote: 'Dense vertical districts, clean solar facades & airship docks',
    storefrontBase: 'Automated Transit Exchange',
    storefrontAltered: 'Artisan Sky-Market & Community Square',
  },
  {
    id: '2042_future',
    year: 2042,
    cityName: 'Aether Citadel',
    label: '2042 — Echo Horizon',
    accentHex: '#a78bfa',
    horizonHex: '#475569',
    zenithHex: '#090d16',
    sunColorHex: '#c4b5fd',
    architectureNote: 'Living biophilic towers, brass chronometers & orbital tethers',
    storefrontBase: 'Corporate Spire Annex',
    storefrontAltered: 'Restored Open Commons & Chrono-Observatory',
  },
];

export interface TemporalState {
  eraIndex: number; // 0..TIMELINE_ERAS.length-1
  pastAltered: boolean;
  dualAgeMode: 'young' | 'elder';
}

export function evaluateTimelineMutation(state: TemporalState): {
  era: TimelineEraSpec;
  activeStorefront: string;
  materialWeathering: number; // 0..1
  traversabilityHint: string;
  agePerspectiveNote: string;
} {
  const idx = Math.max(0, Math.min(TIMELINE_ERAS.length - 1, Math.round(state.eraIndex)));
  const era = TIMELINE_ERAS[idx];
  const activeStorefront = state.pastAltered ? era.storefrontAltered : era.storefrontBase;
  const materialWeathering =
    state.dualAgeMode === 'elder'
      ? Math.min(1, 0.45 + idx * 0.12)
      : Math.max(0.05, 0.12 + (TIMELINE_ERAS.length - 1 - idx) * 0.08);
  const traversabilityHint = state.pastAltered
    ? 'Altered past unlocked elevated skylight bridges & friendly artisan stalls.'
    : 'Original timeline retains barricaded service doors & higher guard density.';
  const agePerspectiveNote =
    state.dualAgeMode === 'elder'
      ? 'Elder timeline: weathered stone, collapsed stairs, deeper lore echoes.'
      : 'Younger timeline: intact aqueducts, nimble rooftop leaps, bright acoustics.';
  return { era, activeStorefront, materialWeathering: Math.round(materialWeathering * 100) / 100, traversabilityHint, agePerspectiveNote };
}

// ---------- 4. Handcrafted Environmental Storytelling ("Frozen Stories") ----------

export interface FrozenStoryVignette {
  id: string;
  title: string;
  district: string;
  props: string[];
  clues: string[];
  summary: string;
}

export const FROZEN_STORY_VIGNETTES: FrozenStoryVignette[] = [
  {
    id: 'watchtower_tea',
    title: 'Abandoned Watchtower Tea',
    district: 'Gatehouse Arch',
    props: ['Warm brass kettle', 'Two porcelain cups', 'Unsealed courier ledger'],
    clues: [
      'Second teacup is untouched — the visitor fled mid-sentence.',
      'Ledger ink ends abruptly with the stamp "NORTH PIER".',
      'Window latch was forced from the inside toward the harbor.',
    ],
    summary: 'Two sentries intercepted a secret dispatch minutes before the storm alarm.',
  },
  {
    id: 'halted_horologist',
    title: "Clockmaker's Halted Bench",
    district: 'Foundry Row',
    props: ['Stopped pocket chronometer', 'Scattered ruby bearings', 'Chalked gear ratio'],
    clues: [
      'Every clock in the room froze at 04:17 except the brass floor pendulum.',
      'A charred glove rests beside an unlatched temporal escapement.',
      'Fresh sawdust forms a neat semicircle around an empty stool.',
    ],
    summary: 'The horologist triggered a localized rewind and stepped through to fix an earlier fire.',
  },
  {
    id: 'metro_turnstile',
    title: 'Frozen Metro Turnstile',
    district: 'Underground Platform',
    props: ['Rusted fare gate', 'Child’s paper crane', 'Chalk tally marks on pillar'],
    clues: [
      'Seventeen chalk tallies stop on the day the tunnel floodgates sealed.',
      'Paper crane sits gently atop an upturned brass ticket punch.',
      'Emergency lantern still glows softly from a hand-cranked capacitor.',
    ],
    summary: 'Survivors maintained a quiet waystation here long after the main rail shut down.',
  },
  {
    id: 'atlantis_map_table',
    title: 'Tidal Cartographer’s Table',
    district: 'Sunken Observatory',
    props: ['Carved stone astrolabe', 'Weathered sea compass', 'Coral-encrusted brass calipers'],
    clues: [
      'Concentric depth rings align with both young and elder coastline notches.',
      'Calipers lock precisely onto a submerged western causeway.',
      'Barnacle growth proves the lower chamber re-floods every 12 years.',
    ],
    summary: 'Two generations of explorers mapped the same rising vault decades apart.',
  },
];

// ---------- 5. Controllable Airship & Tactical Card Duel Mini-Game ----------

export interface AirshipTraversalState {
  altitudeM: number;
  headingDeg: number;
  throttle: number; // -1..1
  docked: boolean;
  regionName: string;
}

export function createAirshipState(): AirshipTraversalState {
  return {
    altitudeM: 0,
    headingDeg: 90,
    throttle: 0,
    docked: true,
    regionName: 'Highwind Pier',
  };
}

export function stepAirshipTraversal(
  state: AirshipTraversalState,
  command: 'launch' | 'ascend' | 'descend' | 'turn_left' | 'turn_right' | 'dock' | 'cruise'
): AirshipTraversalState {
  let { altitudeM, headingDeg, throttle, docked, regionName } = state;
  if (command === 'launch') {
    docked = false;
    altitudeM = Math.max(24, altitudeM);
    throttle = 0.65;
  } else if (command === 'ascend') {
    docked = false;
    altitudeM = Math.min(240, altitudeM + 20);
  } else if (command === 'descend') {
    altitudeM = Math.max(0, altitudeM - 20);
    if (altitudeM === 0) {
      docked = true;
      throttle = 0;
    }
  } else if (command === 'turn_left') {
    headingDeg = (headingDeg + 330) % 360;
  } else if (command === 'turn_right') {
    headingDeg = (headingDeg + 30) % 360;
  } else if (command === 'cruise') {
    docked = false;
    throttle = 1.0;
    altitudeM = Math.max(40, altitudeM);
  } else if (command === 'dock') {
    docked = true;
    altitudeM = 0;
    throttle = 0;
  }
  regionName =
    altitudeM === 0
      ? 'Highwind Pier'
      : headingDeg < 90
        ? 'Sunspire Cliffs'
        : headingDeg < 180
          ? 'Brass Archipelago'
          : headingDeg < 270
            ? 'Mistwood Canopy'
            : 'Aether Channel';
  return { altitudeM, headingDeg, throttle, docked, regionName };
}

export interface TacticalCard {
  id: string;
  name: string;
  power: number;
  suit: 'brass' | 'soul' | 'wind';
}

export interface CardDuelState {
  round: number;
  maxRounds: number;
  playerScore: number;
  rivalScore: number;
  hand: TacticalCard[];
  lastOutcome: string;
  finished: boolean;
  winner: 'player' | 'rival' | 'draw' | null;
}

export function createCardDuelState(): CardDuelState {
  return {
    round: 1,
    maxRounds: 4,
    playerScore: 0,
    rivalScore: 0,
    hand: [
      { id: 'c_highwind', name: 'Highwind Captain', power: 6, suit: 'wind' },
      { id: 'c_horologist', name: 'Chrono-Keeper', power: 5, suit: 'brass' },
      { id: 'c_laufey', name: 'Soul Valkyrie', power: 7, suit: 'soul' },
      { id: 'c_ranger', name: 'Lantern Scout', power: 4, suit: 'wind' },
    ],
    lastOutcome: 'Play a card from your hand to contest the lane.',
    finished: false,
    winner: null,
  };
}

export function playCardDuelRound(state: CardDuelState, cardIndex: number): CardDuelState {
  if (state.finished || cardIndex < 0 || cardIndex >= state.hand.length) return state;
  const chosen = state.hand[cardIndex];
  const rivalPowers = [5, 4, 6, 5];
  const rivalCardPower = rivalPowers[(state.round - 1) % rivalPowers.length];
  const suitBonus = chosen.suit === 'soul' && state.round === state.maxRounds ? 2 : chosen.suit === 'wind' && state.round % 2 === 1 ? 1 : 0;
  const effectivePower = chosen.power + suitBonus;

  let playerScore = state.playerScore + effectivePower;
  let rivalScore = state.rivalScore + rivalCardPower;
  const hand = state.hand.filter((_, i) => i !== cardIndex);
  const finished = state.round >= state.maxRounds || hand.length === 0;
  const winner: CardDuelState['winner'] = finished
    ? playerScore > rivalScore
      ? 'player'
      : rivalScore > playerScore
        ? 'rival'
        : 'draw'
    : null;
  const outcomeTag = effectivePower > rivalCardPower ? 'won' : effectivePower < rivalCardPower ? 'lost' : 'tied';
  const lastOutcome = `R${state.round}: ${chosen.name} (${effectivePower}${suitBonus ? ' +synergy' : ''}) vs Rival (${rivalCardPower}) — ${outcomeTag} lane${finished ? ` · Match: ${winner?.toUpperCase()}` : ''}.`;

  return {
    round: finished ? state.round : state.round + 1,
    maxRounds: state.maxRounds,
    playerScore,
    rivalScore,
    hand,
    lastOutcome,
    finished,
    winner,
  };
}

// ---------- 6. 2027 Technical & Production Trends ----------

export type EngineTargetId = 'blender_xr' | 'unreal_5' | 're_engine' | 'four_a_rt' | 'forzatech';

export interface EngineTargetProfile {
  id: EngineTargetId;
  label: string;
  strength: string;
  lightingPipeline: string;
  targetFps: number;
  switch2Ready: boolean;
}

export const ENGINE_TARGET_PROFILES: Record<EngineTargetId, EngineTargetProfile> = {
  blender_xr: {
    id: 'blender_xr',
    label: 'Blender XR Custom (WebGL/Rapier)',
    strength: 'Instant browser authoring, live physics & multi-workspace sync',
    lightingPipeline: 'ACES Filmic + PMREM + Bloom + Screen-Space AO',
    targetFps: 60,
    switch2Ready: true,
  },
  unreal_5: {
    id: 'unreal_5',
    label: 'Unreal Engine 5',
    strength: 'Virtualised geometry & sprawling cross-platform action RPGs',
    lightingPipeline: 'Lumen GI + Nanite + Hardware RT Reflections',
    targetFps: 60,
    switch2Ready: true,
  },
  re_engine: {
    id: 're_engine',
    label: 'RE Engine',
    strength: 'Photorealistic characters, crisp gore/cloth & tight indoor framing',
    lightingPipeline: 'Deferred PBR + Subsurface Skin + Volumetrics',
    targetFps: 60,
    switch2Ready: true,
  },
  four_a_rt: {
    id: 'four_a_rt',
    label: '4A Engine (Ray-Traced)',
    strength: 'Atmospheric frozen-story interiors & global-illumination horror',
    lightingPipeline: 'Full Ray-Traced GI + Dynamic Dust/Smoke Scatter',
    targetFps: 60,
    switch2Ready: false,
  },
  forzatech: {
    id: 'forzatech',
    label: 'ForzaTech',
    strength: 'High-density handcrafted village worlds with dynamic seasons',
    lightingPipeline: 'Procedural Sky GI + Photogrammetry Materials',
    targetFps: 60,
    switch2Ready: false,
  },
};

export interface ProvenanceTrustReport {
  trustScore: number; // 0..100
  badge: 'Human-Crafted Verified' | 'Balanced Backend AI' | 'High Asset Gen Risk';
  summary: string;
}

/**
 * Models 2027 industry trust dynamics:
 * backend AI for research (73%) and coding (56%) preserves trust, while
 * replacing final visible art with generated assets (8% avg) lowers player trust.
 */
export function evaluateProvenanceTrust(input: {
  humanCraftedArtPct: number;
  aiResearchPct: number;
  aiCodePct: number;
  aiFinalAssetPct: number;
}): ProvenanceTrustReport {
  const human = Math.max(0, Math.min(100, input.humanCraftedArtPct));
  const finalAi = Math.max(0, Math.min(100, input.aiFinalAssetPct));
  const research = Math.max(0, Math.min(100, input.aiResearchPct));
  const code = Math.max(0, Math.min(100, input.aiCodePct));

  const trustScore = Math.round(
    Math.max(0, Math.min(100, human * 0.85 - finalAi * 0.9 + research * 0.1 + code * 0.12))
  );
  const badge: ProvenanceTrustReport['badge'] =
    finalAi <= 10 && human >= 75
      ? 'Human-Crafted Verified'
      : finalAi <= 30
        ? 'Balanced Backend AI'
        : 'High Asset Gen Risk';
  const summary = `Art: ${Math.round(human)}% human / ${Math.round(finalAi)}% gen · Backend AI: ${Math.round(research)}% research, ${Math.round(code)}% code.`;
  return { trustScore, badge, summary };
}

export interface ProductionReadinessInput {
  pcFirst: boolean;
  switch2DayOne: boolean;
  coDevPartnerPct: number; // 0..100
  liveOpsArchReady: boolean;
  webStorefrontConnected: boolean;
}

export function evaluateProductionReadiness(input: ProductionReadinessInput): {
  score: number;
  status: string;
} {
  let score = 0;
  if (input.pcFirst) score += 28;
  if (input.switch2DayOne) score += 16;
  if (input.liveOpsArchReady) score += 24;
  if (input.webStorefrontConnected) score += 14;
  // Optimal co-dev blend around 25-65%
  const partner = Math.max(0, Math.min(100, input.coDevPartnerPct));
  score += partner >= 15 && partner <= 70 ? 18 : 8;
  score = Math.min(100, score);
  const status = score >= 85 ? '2027 AAA Launch Ready' : score >= 55 ? 'Co-Dev Staging' : 'Early Pre-Production';
  return { score, status };
}

// ---------- 7. Export 2027 AAA Vignettes as Real SceneDescription3D ----------

export type Aaa2027ScenePreset = 'village_square' | 'vertical_arena' | 'temporal_street' | 'airship_pier';

export function buildAaa2027Scene3D(
  preset: Aaa2027ScenePreset,
  temporal: TemporalState = { eraIndex: 3, pastAltered: false, dualAgeMode: 'young' }
): SceneDescription3D {
  const mutation = evaluateTimelineMutation(temporal);
  const era = mutation.era;
  const objects: SceneObject3D[] = [];

  if (preset === 'village_square') {
    objects.push(
      { name: 'Foundry_Forge_House', type: 'house', pos: [-6.5, 0, -4.5], rot: [0, 22, 0], scale: [1.8, 1.8, 1.8], material: { colorHex: '#7c5c43', metalness: 0.1, roughness: 0.85, texture: 'wood' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 100, friction: 0.8, restitution: 0.1 } },
      { name: 'Clocktower_Arch', type: 'arch', pos: [0, 0, -8.5], rot: [0, 0, 0], scale: [2.2, 2.5, 1.4], material: { colorHex: '#94a3b8', metalness: 0.25, roughness: 0.65, texture: 'stone' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 120, friction: 0.8, restitution: 0.1 } },
      { name: 'Tavern_Building', type: 'building', pos: [7.2, 0, -4.2], rot: [0, -28, 0], scale: [2.0, 1.9, 1.9], material: { colorHex: '#64748b', metalness: 0.2, roughness: 0.72, texture: 'brick' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 120, friction: 0.8, restitution: 0.1 } },
      { name: 'Blacksmith_Mira', type: 'npc_character', pos: [-3.8, 0, -1.6], rot: [0, 35, 0], scale: [1.0, 1.0, 1.0], material: { colorHex: '#d97706', metalness: 0.35, roughness: 0.55, texture: 'fabric' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 80, friction: 0.6, restitution: 0.1 } },
      { name: 'Archivist_Alden', type: 'npc_character', pos: [0.4, 0, -3.5], rot: [0, 0, 0], scale: [1.0, 1.0, 1.0], material: { colorHex: '#38bdf8', metalness: 0.25, roughness: 0.6, texture: 'fabric' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 80, friction: 0.6, restitution: 0.1 } },
      { name: 'Constable_Elin', type: 'player_character', pos: [3.9, 0, -1.5], rot: [0, -30, 0], scale: [1.0, 1.0, 1.0], material: { colorHex: '#10b981', metalness: 0.4, roughness: 0.45, texture: 'metal' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 85, friction: 0.6, restitution: 0.1 } },
      { name: 'Square_Lantern_W', type: 'gothic_lantern', pos: [-2.4, 0, 1.6], rot: [0, 0, 0], scale: [1.0, 1.0, 1.0], material: { colorHex: era.accentHex, metalness: 0.7, roughness: 0.3, emissiveHex: era.accentHex, emissiveIntensity: 1.4, texture: 'metal' }, animation: 'none', grounded: true },
      { name: 'Square_Lantern_E', type: 'gothic_lantern', pos: [2.4, 0, 1.6], rot: [0, 0, 0], scale: [1.0, 1.0, 1.0], material: { colorHex: era.accentHex, metalness: 0.7, roughness: 0.3, emissiveHex: era.accentHex, emissiveIntensity: 1.4, texture: 'metal' }, animation: 'none', grounded: true },
      { name: 'Market_Crate_1', type: 'box', pos: [-1.4, 0.7, 2.2], rot: [0, 12, 0], scale: [0.8, 0.8, 0.8], material: { colorHex: '#a16207', metalness: 0.05, roughness: 0.85, texture: 'wood' }, animation: 'none', grounded: false, physics: { bodyType: 'dynamic', mass: 2.0, friction: 0.65, restitution: 0.15 } },
      { name: 'Market_Crate_2', type: 'box', pos: [1.2, 0.7, 2.4], rot: [0, -18, 0], scale: [0.75, 0.75, 0.75], material: { colorHex: '#b45309', metalness: 0.05, roughness: 0.85, texture: 'wood' }, animation: 'none', grounded: false, physics: { bodyType: 'dynamic', mass: 1.8, friction: 0.65, restitution: 0.15 } },
      { name: 'Pine_Back_W', type: 'pine_tree', pos: [-11, 0, -9], rot: [0, 18, 0], scale: [1.9, 2.1, 1.9], material: { colorHex: '#15803d', metalness: 0.0, roughness: 0.85, texture: 'bark' }, animation: 'sway', grounded: true },
      { name: 'Pine_Back_E', type: 'pine_tree', pos: [11, 0, -8.5], rot: [0, -24, 0], scale: [2.0, 2.2, 2.0], material: { colorHex: '#166534', metalness: 0.0, roughness: 0.85, texture: 'bark' }, animation: 'sway', grounded: true }
    );
  } else if (preset === 'vertical_arena') {
    objects.push(
      { name: 'Hero_Vanguard', type: 'player_character', pos: [-2.8, 0, 0], rot: [0, 90, 0], scale: [1.1, 1.1, 1.1], material: { colorHex: '#38bdf8', metalness: 0.55, roughness: 0.3, texture: 'metal' }, animation: 'none', grounded: true },
      { name: 'Airborne_Boss', type: 'mythical_creature', pos: [2.8, 2.4, 0], rot: [0, -90, 0], scale: [1.25, 1.25, 1.25], material: { colorHex: '#f43f5e', metalness: 0.3, roughness: 0.4, emissiveHex: '#be123c', emissiveIntensity: 0.6, texture: 'none' }, animation: 'float', grounded: false },
      { name: 'Soul_Pillar_1', type: 'column', pos: [-6, 0, -4.5], rot: [0, 0, 0], scale: [1.2, 3.2, 1.2], material: { colorHex: '#475569', metalness: 0.3, roughness: 0.6, texture: 'stone' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 90, friction: 0.7, restitution: 0.1 } },
      { name: 'Soul_Pillar_2', type: 'column', pos: [6, 0, -4.5], rot: [0, 0, 0], scale: [1.2, 3.2, 1.2], material: { colorHex: '#475569', metalness: 0.3, roughness: 0.6, texture: 'stone' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 90, friction: 0.7, restitution: 0.1 } },
      { name: 'Soul_Crystal_Core', type: 'prism_crystal', pos: [0, 2.8, -4.5], rot: [0, 0, 0], scale: [1.3, 1.8, 1.3], material: { colorHex: '#a855f7', metalness: 0.15, roughness: 0.12, emissiveHex: '#9333ea', emissiveIntensity: 1.5, transmission: 0.5, texture: 'glass' }, animation: 'pulse', grounded: false },
      { name: 'Arena_Debris_1', type: 'sphere', pos: [-0.8, 1.2, 1.8], rot: [0, 0, 0], scale: [0.65, 0.65, 0.65], material: { colorHex: '#f59e0b', metalness: 0.85, roughness: 0.25, texture: 'metal' }, animation: 'none', grounded: false, physics: { bodyType: 'dynamic', mass: 3.0, friction: 0.4, restitution: 0.55 } },
      { name: 'Arena_Debris_2', type: 'box', pos: [1.1, 1.2, 1.9], rot: [0, 25, 0], scale: [0.85, 0.85, 0.85], material: { colorHex: '#64748b', metalness: 0.2, roughness: 0.75, texture: 'stone' }, animation: 'none', grounded: false, physics: { bodyType: 'dynamic', mass: 2.8, friction: 0.6, restitution: 0.2 } }
    );
  } else if (preset === 'temporal_street') {
    const storeColor = temporal.pastAltered ? '#0f766e' : '#7f1d1d';
    const roofScaleY = temporal.dualAgeMode === 'elder' ? 1.5 : 2.1;
    objects.push(
      { name: `Storefront_${era.year}_Main`, type: 'building', pos: [0, 0, -5.5], rot: [0, 0, 0], scale: [3.2, roofScaleY, 2.0], material: { colorHex: storeColor, metalness: 0.25, roughness: 0.55, texture: temporal.pastAltered ? 'glass' : 'brick' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 120, friction: 0.8, restitution: 0.1 } },
      { name: 'Chrono_Portal_Ring', type: 'portal_ring', pos: [0, 2.2, 0.5], rot: [0, 0, 0], scale: [1.8, 1.8, 1.8], material: { colorHex: era.accentHex, metalness: 0.8, roughness: 0.2, emissiveHex: era.accentHex, emissiveIntensity: 1.6, texture: 'metal' }, animation: 'spin_y', grounded: false },
      { name: 'Era_Bridge', type: 'bridge', pos: [-6.5, 0, -2.0], rot: [0, 90, 0], scale: [1.6, 1.3, 1.6], material: { colorHex: '#64748b', metalness: 0.35, roughness: 0.6, texture: 'stone' }, animation: 'none', grounded: true },
      { name: 'Clockwork_Gear_Icon', type: 'clockwork_gear', pos: [5.5, 1.8, -1.5], rot: [90, 0, 0], scale: [1.6, 1.6, 1.6], material: { colorHex: '#f59e0b', metalness: 0.9, roughness: 0.25, texture: 'metal' }, animation: 'spin_y', grounded: false },
      { name: 'Frozen_Story_Table', type: 'table', pos: [2.2, 0, 2.0], rot: [0, -15, 0], scale: [1.2, 1.0, 1.2], material: { colorHex: '#78350f', metalness: 0.08, roughness: 0.78, texture: 'wood' }, animation: 'none', grounded: true },
      { name: 'Era_Lantern', type: 'lamp_post', pos: [-3.2, 0, 2.4], rot: [0, 0, 0], scale: [1.2, 1.2, 1.2], material: { colorHex: era.accentHex, metalness: 0.6, roughness: 0.35, emissiveHex: era.accentHex, emissiveIntensity: 1.2, texture: 'metal' }, animation: 'none', grounded: true }
    );
  } else {
    // airship_pier
    objects.push(
      { name: 'Highwind_Airship', type: 'airship', pos: [0, 4.2, -2.5], rot: [0, 22, 0], scale: [2.2, 2.2, 2.2], material: { colorHex: '#d97706', metalness: 0.55, roughness: 0.35, texture: 'metal' }, animation: 'float', grounded: false },
      { name: 'Pier_Lighthouse', type: 'lighthouse', pos: [-8.5, 0, -6.5], rot: [0, 0, 0], scale: [1.8, 2.2, 1.8], material: { colorHex: '#e2e8f0', metalness: 0.15, roughness: 0.6, texture: 'stone' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 160, friction: 0.8, restitution: 0.1 } },
      { name: 'Dock_Bridge', type: 'bridge', pos: [0, 0, 2.5], rot: [0, 0, 0], scale: [2.2, 1.1, 1.5], material: { colorHex: '#7c5c43', metalness: 0.05, roughness: 0.85, texture: 'wood' }, animation: 'none', grounded: true },
      { name: 'Captain_Sora', type: 'npc_character', pos: [-1.8, 0, 1.2], rot: [0, 20, 0], scale: [1.0, 1.0, 1.0], material: { colorHex: '#38bdf8', metalness: 0.35, roughness: 0.45, texture: 'fabric' }, animation: 'none', grounded: true },
      { name: 'Pier_Crate_A', type: 'box', pos: [2.2, 0.7, 1.5], rot: [0, 10, 0], scale: [0.9, 0.9, 0.9], material: { colorHex: '#b45309', metalness: 0.08, roughness: 0.82, texture: 'wood' }, animation: 'none', grounded: false, physics: { bodyType: 'dynamic', mass: 2.2, friction: 0.65, restitution: 0.15 } },
      { name: 'Distant_Mountain_W', type: 'mountain', pos: [-16, 0, -18], rot: [0, 15, 0], scale: [4.2, 4.0, 4.2], material: { colorHex: '#475569', metalness: 0.05, roughness: 0.95, texture: 'stone' }, animation: 'none', grounded: true },
      { name: 'Distant_Mountain_E', type: 'mountain', pos: [16, 0, -19], rot: [0, -25, 0], scale: [4.5, 4.4, 4.5], material: { colorHex: '#334155', metalness: 0.05, roughness: 0.95, texture: 'stone' }, animation: 'none', grounded: true }
    );
  }

  const titleMap: Record<Aaa2027ScenePreset, string> = {
    village_square: `Handcrafted Village Hub (${era.year})`,
    vertical_arena: `Vertical Phase Combat Arena`,
    temporal_street: `${era.cityName} · ${era.year}${temporal.pastAltered ? ' (Altered)' : ''}`,
    airship_pier: `Highwind Airship Overworld Pier`,
  };

  return {
    title: titleMap[preset],
    summary: `${mutation.activeStorefront} — ${era.architectureNote}`,
    environment: preset === 'vertical_arena' ? 'night' : 'sunset',
    aspectRatio: '16:9',
    sky: {
      zenithHex: era.zenithHex,
      horizonHex: era.horizonHex,
      groundHex: '#1e293b',
      cloudDensity: 0.35,
      stars: preset === 'vertical_arena',
    },
    fog: {
      colorHex: era.horizonHex,
      density: 0.01,
    },
    ground: {
      type: preset === 'airship_pier' ? 'water' : 'concrete',
      colorHex: preset === 'airship_pier' ? '#0f3d5e' : '#334155',
      roughness: preset === 'airship_pier' ? 0.25 : 0.85,
      waveHeight: preset === 'airship_pier' ? 0.14 : 0,
      size: 120,
    },
    lighting: {
      sunColorHex: era.sunColorHex,
      sunIntensity: 2.6,
      sunElevationDeg: preset === 'vertical_arena' ? 22 : 18,
      sunAzimuthDeg: 38,
      hemiSkyHex: era.accentHex,
      hemiGroundHex: '#1e293b',
      hemiIntensity: 0.72,
      ambientIntensity: 0.24,
      exposure: 1.05,
      pointLights: [
        { colorHex: era.accentHex, intensity: 14, pos: [0, 3.2, 1.5], distance: 22 },
      ],
    },
    camera: {
      position: [11, 5.5, 13.5],
      target: [0, 1.8, -2.0],
      fov: 46,
      motion: 'orbit',
      orbitSpeed: 0.18,
    },
    objects,
  };
}
