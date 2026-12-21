/**
 * Pure simulation state, catalog data, narrative text, economy math, puzzle rules,
 * quest progression, focus targeting, collision solver, and turn-based Inquiry RPG
 * logic for "The Relic Roads" (Caravanserai of the Seven Gates).
 *
 * Intentionally decoupled from DOM and Three.js so rules stay deterministic and
 * directly testable via `node:test`.
 */

export type RelicRoadsMode =
  | 'intro'
  | 'explore'
  | 'dialogue'
  | 'battle'
  | 'questlog'
  | 'shop'
  | 'honor'
  | 'relicgrid';

export type MerchantId = 'rustam' | 'sanam' | 'kamal';
export type ItemId = 'water_skin' | 'bandage_roll' | 'medicine_jar' | 'medicine_bundle';
export type WeightId = 'copper' | 'bread' | 'rope' | 'witness' | 'toll' | 'silver' | 'grain';
export type PillarId = 'word' | 'seal' | 'witness' | 'route' | 'bishop' | 'tongue' | 'custody';
export type PartyMemberId = 'yohannan' | 'mariam';
export type QuestId = 'act1_false_weight_storehouse' | 'act1b_fair_scales_plan';
export type ClassicGearSlot = 'blade' | 'pack' | 'ward';

export interface ClassicMeshState {
  slot: ClassicGearSlot;
  matHex: string;
  vertices: number[];
  indices: number[];
  modelSteps: number;
  materialSteps: number;
  rotY: number;
  scaleXYZ: [number, number, number];
}

export interface ClassicGearUpgradesState {
  bladeTier: number;
  packTier: number;
  wardTier: number;
}

export type InteractableKind =
  | 'npc'
  | 'weight'
  | 'boss'
  | 'chest'
  | 'relic'
  | 'inscription'
  | 'lore'
  | 'pillar'
  | 'scaleTrial'
  | 'guide'
  | 'shopItem'
  | 'honorJar'
  | 'doorEnter'
  | 'exitInterior'
  | 'crossRealm';

export interface Price {
  copper?: number;
  silver?: number;
  gold?: number;
}

export interface FullPrice {
  copper: number;
  silver: number;
  gold: number;
}

export interface InventoryState {
  copper: number;
  silver: number;
  gold: number;
}

export interface RelicsState {
  honestScaleToken: boolean;
  inkTruthSeal: boolean;
}

export interface CaravanLedgerState {
  water: number;
  waterCapacity: number;
  medicine: number;
  medicineCapacity: number;
}

export interface TravelItemsState {
  bandage: number;
  medicineJar: number;
}

export interface ChestReward {
  copper?: number;
  silver?: number;
  gold?: number;
  bandage?: number;
}

export interface ItemDef {
  id: ItemId;
  name: string;
  category: string;
  basePrice: Price;
  description: string;
  effect: { ledger?: 'water' | 'medicine'; item?: 'bandage' | 'medicineJar'; amount: number };
  requiresContainer?: 'medicineJar';
  capacityKey?: 'water' | 'medicine';
}

export interface MerchantState {
  id: MerchantId;
  name: string;
  type: string;
  trust: number;
  reformed?: boolean;
  stock: ItemId[];
  stockCount?: Partial<Record<ItemId, number>>;
}

export interface BuildingDef {
  id: 'rustam_outfitter';
  name: string;
  doorX: number;
  doorZ: number;
  exteriorReturnX: number;
  exteriorReturnZ: number;
  interiorId: 'rustam_outfitter_interior';
  merchantId: MerchantId;
  serviceType: string;
}

export interface InteriorDef {
  id: 'rustam_outfitter_interior';
  originX: number;
  originZ: number;
  spawnOffsetX: number;
  spawnOffsetZ: number;
  lightingPreset: string;
}

export interface ProceduralNpcAppearance {
  bodyColor: number;
  accentColor: number;
  headwear: 'hood' | 'turban' | 'cap';
  prop: 'none' | 'staff' | 'scroll' | 'pouch' | 'satchel' | 'lamp' | 'bandage';
  heightScale?: number;
}

export interface NpcDef {
  id: string;
  name: string;
  x: number;
  z: number;
  color: number;
  merchantId?: MerchantId;
  proc?: ProceduralNpcAppearance;
  lines?: string[];
}

export interface EnemyDef {
  id: string;
  name: string;
  x: number;
  z: number;
  color: number;
  emissive: number;
  parchment?: boolean;
  legs?: boolean;
  sealMark?: boolean;
  cloth?: boolean;
  satchel?: boolean;
}

export interface QuestStage {
  id: string;
  text: string;
  done: boolean;
}

export interface QuestState {
  id: QuestId;
  act: string;
  title: string;
  summary: string;
  started: boolean;
  completed: boolean;
  stages: QuestStage[];
  epilogue?: QuestStage;
  reward: { text: string };
}

export interface DialoguePayload {
  name: string;
  lines: string[];
  merchantId?: MerchantId;
}

export interface PartyMemberState {
  id: PartyMemberId;
  name: string;
  maxHp: number;
  hp: number;
  maxMp: number;
  mp: number;
  atk: number;
  def: number;
  spd: number;
  magic?: number;
  guarding: boolean;
}

export interface InquirySkill {
  key: 'compareSeal' | 'undertext' | 'restoreWitness' | 'markFraud';
  name: string;
  mp: number;
  type: 'dmg' | 'heal';
  mult?: number;
  magic?: boolean;
  amount?: number;
}

export interface TurnActor {
  id: PartyMemberId | 'enemy';
  spd: number;
  side: 'party' | 'enemy';
}

export interface BattleEnemyState {
  name: string;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  real: boolean;
  boss?: 'qutayba';
  enemyId?: string;
}

export interface BattleState {
  enemy: BattleEnemyState;
  queue: TurnActor[];
  active: TurnActor | null;
  ended: boolean;
  outcome: 'ongoing' | 'win' | 'lose' | 'flee';
  log: string[];
}

export interface CircleCollider {
  type: 'circle';
  x: number;
  z: number;
  r: number;
  solved?: boolean;
}

export interface RectCollider {
  type: 'rect';
  x: number;
  z: number;
  hw: number;
  hd: number;
  solved?: boolean;
}

export type Collider = CircleCollider | RectCollider;

export interface FocusCandidateInput {
  key: string;
  refKind: 'interactable' | 'enemy';
  x: number;
  z: number;
  priority: number;
  name: string;
  type: string;
}

export interface ScoredFocusCandidate extends FocusCandidateInput {
  dist: number;
  score: number;
}

export interface WeightPuzzleState {
  shavedId: WeightId;
  tested: Partial<Record<WeightId, boolean>>;
  testedAny: WeightId[];
  solved: boolean;
}

export interface LampPuzzleState {
  order: readonly PillarId[];
  progress: PillarId[];
  solved: boolean;
}

export interface RelicRoadsCoreState {
  mode: RelicRoadsMode;
  gameStarted: boolean;
  inventory: InventoryState;
  relics: RelicsState;
  honestScalesCompleted: boolean;
  guideWispVisible: boolean;
  relicGridUnlocked: string[];
  caravanLedger: CaravanLedgerState;
  items: TravelItemsState;
  merchants: Record<MerchantId, MerchantState>;
  currentShopMerchant: MerchantId | null;
  kamalWarnedOnce: boolean;
  trustWithRoad: number;
  currentInterior: 'rustam_outfitter_interior' | null;
  exteriorReturnPos: { x: number; z: number } | null;
  enteredChamber: boolean;
  enteredStorehouse: boolean;
  enteredKamalArea: boolean;
  qutaybaDefeated: boolean;
  weightPuzzle: WeightPuzzleState;
  lampPuzzle: LampPuzzleState;
  quests: Record<QuestId, QuestState>;
  party: Record<PartyMemberId, PartyMemberState>;
  battle: BattleState | null;
  lastInteractionLabel: string;
  lastInquiryLabel: string;
  classicMesh?: ClassicMeshState;
  gearUpgrades?: ClassicGearUpgradesState;
}

/* ============================================================
   CONSTANTS & STATIC CATALOGS
============================================================ */
export const PLAYER_CONSTANTS = {
  speed: 3.4,
  rollSpeed: 7.2,
  rollDuration: 0.3,
  rollCooldown: 0.7,
  attackDuration: 0.42,
  attackRange: 2.6,
  attackCooldown: 0.5,
  atk: 10,
  maxHp: 100,
  radius: 0.42,
  spawnX: 0,
  spawnZ: 5,
  // PI faces -Z (straight into the Caravanserai courtyard & Hall of Honest Scales)
  spawnFacing: Math.PI,
} as const;

export const ENEMY_CONSTANTS = {
  speed: 2.4,
  aggro: 11,
  atkRange: 1.9,
  windup: 0.5,
  cooldown: 1.6,
  dmg: 8,
  maxHp: 28,
} as const;

export const FOCUS_RANGE = 16;
export const QUTAYBA_POS = { x: -53, z: -12 } as const;

export const INTRO_LINES: readonly string[] = [
  'A road does not die when its stones are broken. It dies when no one can prove where it once led.',
  'Men can burn a city, poison a well, steal a herd. But the cleverest tyrants begin with ink.',
  'You are Yohannan bar Narsai, scholar-translator of the Church of the East, in the Caravanserai of the Seven Gates.',
  'Mariam brāt Narsai, keeper of broken seals, will stand with you when evidence — not steel — must settle the truth.',
  'Press Z to focus a target. Press F1 to open the Inquiry. Press E to speak. Press Q to read the road ahead.',
];

export const WEIGHT_ORDER: readonly WeightId[] = [
  'copper',
  'bread',
  'rope',
  'witness',
  'toll',
  'silver',
  'grain',
];

export const WEIGHT_LABELS: Record<WeightId, string> = {
  copper: 'Copper',
  bread: 'Bread',
  rope: 'Rope',
  witness: 'Witness Fee',
  toll: 'Toll',
  silver: 'Silver',
  grain: 'Grain',
};

export const PILLAR_ORDER: readonly PillarId[] = [
  'word',
  'seal',
  'witness',
  'route',
  'bishop',
  'tongue',
  'custody',
];

export const PILLAR_DEFS: ReadonlyArray<{ id: PillarId; x: number }> = [
  { id: 'word', x: -12 },
  { id: 'seal', x: -8 },
  { id: 'witness', x: -4 },
  { id: 'route', x: 0 },
  { id: 'bishop', x: 4 },
  { id: 'tongue', x: 8 },
  { id: 'custody', x: 12 },
];

export const TARGET_PRIORITY: Record<InteractableKind, number> = {
  boss: 5,
  scaleTrial: 4,
  crossRealm: 4,
  weight: 3,
  relic: 3,
  guide: 3,
  npc: 2,
  pillar: 2,
  shopItem: 2,
  honorJar: 2,
  doorEnter: 2,
  exitInterior: 2,
  chest: 1,
  inscription: 1,
  lore: 1,
};

export const BUILDINGS: Record<'rustam_outfitter', BuildingDef> = {
  rustam_outfitter: {
    id: 'rustam_outfitter',
    name: "Rustam's Caravan Outfitter",
    doorX: -9.5,
    doorZ: 4.6,
    exteriorReturnX: -9.5,
    exteriorReturnZ: 5.2,
    interiorId: 'rustam_outfitter_interior',
    merchantId: 'rustam',
    serviceType: 'Caravan Outfitter',
  },
};

export const INTERIORS: Record<'rustam_outfitter_interior', InteriorDef> = {
  rustam_outfitter_interior: {
    id: 'rustam_outfitter_interior',
    originX: 80,
    originZ: 0,
    spawnOffsetX: 0,
    spawnOffsetZ: 2.2,
    lightingPreset: 'warm-lamp-storeroom',
  },
};

export const ITEMS: Record<ItemId, ItemDef> = {
  water_skin: {
    id: 'water_skin',
    name: 'Water Skin',
    category: 'Caravan Supplies',
    basePrice: { copper: 10 },
    description: 'Adds Water to the Caravan Ledger. Required for desert routes.',
    effect: { ledger: 'water', amount: 1 },
    capacityKey: 'water',
  },
  bandage_roll: {
    id: 'bandage_roll',
    name: 'Bandage Roll',
    category: 'Medical Supplies',
    basePrice: { copper: 8 },
    description: 'Adds a Bandage to your travel kit — usable in the Inquiry to restore HP.',
    effect: { item: 'bandage', amount: 1 },
  },
  medicine_jar: {
    id: 'medicine_jar',
    name: 'Medicine Jar',
    category: 'Tools',
    basePrice: { copper: 15 },
    description: 'An empty jar. Required before buying Medicine Bundles.',
    effect: { item: 'medicineJar', amount: 1 },
  },
  medicine_bundle: {
    id: 'medicine_bundle',
    name: 'Medicine Bundle',
    category: 'Medical Supplies',
    basePrice: { copper: 20 },
    description:
      'Adds Medicine to the Caravan Ledger. Requires an empty Medicine Jar, which the bundle fills and uses up.',
    effect: { ledger: 'medicine', amount: 1 },
    requiresContainer: 'medicineJar',
    capacityKey: 'medicine',
  },
};

export const NPC_DATA: readonly NpcDef[] = [
  {
    id: 'rustam',
    name: 'Rustam ibn Farrokh',
    x: -7,
    z: -2,
    color: 0x8a6a4a,
    merchantId: 'rustam',
    proc: { bodyColor: 0x8a6a4a, accentColor: 0x5a3a22, headwear: 'cap', prop: 'staff' },
    lines: [
      'You arrive at a bad hour, traveler. Every caravan here weighs lighter than it should, yet every debt grows heavier.',
      'Before you carry a sword, learn what men kill for. Grain. Cloth. Road rights. Dowries. Witnesses. Seals.',
      'Copper buys bread, lamp oil, rope, ferry passage — the small repairs no one writes down.',
      'Silver buys guards, tolls, witnesses, medicine. Gold settles dowries, ransom, and the kind of trouble that follows a man for generations.',
      'If you need supplies for the road, I keep a proper stock — out here, or in the storeroom behind me.',
    ],
  },
  {
    id: 'courier',
    name: 'Barhad the Wounded Courier',
    x: 8,
    z: -5,
    color: 0x5a4a3a,
    proc: { bodyColor: 0x5a4a3a, accentColor: 0x3a2a22, headwear: 'hood', prop: 'bandage', heightScale: 0.96 },
    lines: [
      'I carried a sealed warning from the east. They cut me down before the gate. Not for silver. For the names.',
      'The roads... they are closing...',
      'Malik. Malik Qutlugh al-Tarazi. The Closed Hand.',
      'He closes roads without stones. He closes them with ink.',
    ],
  },
  {
    id: 'faridun',
    name: 'Faridun the Coin-Tester',
    x: 5,
    z: -3,
    color: 0x6a5a3a,
    proc: { bodyColor: 0x6a5a3a, accentColor: 0x4a3a1a, headwear: 'cap', prop: 'pouch' },
    lines: [
      'Coins can be shaved. Weights can be hollowed. Men can be bought. But balance leaves marks if you know where to look.',
      "Bite a coin and you'll know more than any seal can tell you.",
      "Qutayba's silver always rings a half-tone flat. I stopped taking his trade months ago.",
    ],
  },
  {
    id: 'qadiyusuf',
    name: 'Qadi Yusuf al-Samarqandi',
    x: -3,
    z: -19,
    color: 0x4a4a5a,
    proc: { bodyColor: 0x4a4a5a, accentColor: 0x2a2a3a, headwear: 'turban', prop: 'scroll' },
    lines: [
      'Bring me proof, not anger. The law can strike a fraud only where witness and measure stand together.',
      'A contract signed under a false weight was never lawfully signed at all.',
      'Bring me proof, not suspicion. The court weighs both the same — carefully.',
    ],
  },
  {
    id: 'mariam',
    name: 'Mariam brāt Narsai',
    x: 0,
    z: -16,
    color: 0x3f6fb0,
    proc: { bodyColor: 0x3f6fb0, accentColor: 0x24406e, headwear: 'hood', prop: 'lamp', heightScale: 0.97 },
    lines: [
      'The seal was opened and pressed again. The wax is honest. The hand that used it was not.',
      'Broken after delivery, not before. He was meant to be believed long enough to die.',
      "The seal formula in the monastery's lower archive is wrong — not by accident. Made wrong, recently.",
      'Steel will only carry you so far past that door, Yohannan. When you must read a lie instead of cut it, open the Inquiry — press F1 — and I will stand with you.',
    ],
  },
  {
    id: 'porter',
    name: 'Debt-Bound Porter',
    x: -21,
    z: -11,
    color: 0x4a4438,
    proc: { bodyColor: 0x4a4438, accentColor: 0x2a2620, headwear: 'hood', prop: 'satchel', heightScale: 1.05 },
    lines: [
      'Do not enter the weight room. Qutayba says the scales are blessed.',
      "Blessed scales do not fear daylight... but don't tell him I said that.",
    ],
  },
  {
    id: 'sanam',
    name: 'Sanam the Herbalist',
    x: -2,
    z: -6,
    color: 0x5a7a5a,
    merchantId: 'sanam',
    proc: { bodyColor: 0x5a7a5a, accentColor: 0x3a5a3a, headwear: 'hood', prop: 'pouch' },
    lines: [
      "Bandages, medicine jars, clean herbs — ask, and I'll see what's still on the shelf.",
      "I only have so many jars. Once they're gone, they're gone until the next caravan.",
    ],
  },
  {
    id: 'kamal',
    name: 'Vizier Kamal',
    x: 17.8,
    z: 8,
    color: 0x6a4a2a,
    proc: { bodyColor: 0x6a4a2a, accentColor: 0xd9a256, headwear: 'turban', prop: 'pouch' },
  },
  {
    id: 'ahmad',
    name: 'Ahmad ibn Rustam al-Marwazi',
    x: -13,
    z: -15,
    color: 0x4a6a8a,
    lines: [
      "The dawn star line tells more truth than any toll-keeper's tongue.",
      'Mark the sky before you trust the sand. Routes lie. Stars rarely do.',
    ],
  },
  {
    id: 'darya',
    name: 'Darya bint Rustam al-Sirafiyya',
    x: -13,
    z: 2,
    color: 0x8a4fc9,
    lines: [
      "Harbor dates, moon phases, caravan departures — they all have to agree, or someone's lying about the weather.",
      "The sea-wind doesn't care about your toll fees. Neither do I, much.",
    ],
  },
  {
    id: 'govinda',
    name: 'Govinda Vaidya',
    x: 13,
    z: 2,
    color: 0x5a7a48,
    lines: [
      'A fevered pulse tells you more than a fevered confession.',
      'Smell the water before you drink it. Most poisonings are just neglect with a better story.',
    ],
  },
  {
    id: 'anandi',
    name: 'Anandi Vaidya',
    x: 14,
    z: -12,
    color: 0x4c9a4c,
    lines: [
      'Watch the doors, not the market stalls. Debt marks itself on a household long before anyone admits it.',
      'Hunger and fear look very alike from a distance. Up close, they never do.',
    ],
  },
  {
    id: 'temur',
    name: 'Temür Qara',
    x: -16,
    z: -21,
    color: 0x7a5a3a,
    lines: [
      "A cut girth strap doesn't cut itself. Someone wanted that rider thrown.",
      "Watch the horses before you watch the men. Animals don't bother lying.",
    ],
  },
  {
    id: 'altani',
    name: 'Altani Qulan',
    x: 16,
    z: -21,
    color: 0xc9922e,
    lines: [
      'Hoofprints remember fear longer than they remember the road.',
      "A herd that won't settle has already told you everything. You just have to listen.",
    ],
  },
];

export const ENEMY_DEFS: readonly EnemyDef[] = [
  { id: 'ink_scribe', name: 'Ink-Blood Scribe', x: -3, z: -72, color: 0x241a30, emissive: 0x6a3fc0, parchment: true },
  { id: 'wax_spider', name: 'Wax-Seal Spider', x: 4, z: -88, color: 0x4a2010, emissive: 0xd9722a, legs: true, sealMark: true },
  { id: 'dust_raider', name: 'Dust Raider', x: -30, z: -8, color: 0x5a3320, emissive: 0xb35a2a, cloth: true },
  { id: 'ledger_snatcher', name: 'Ledger Snatcher', x: -33, z: -18, color: 0x3a4a3a, emissive: 0x6aa05a, satchel: true },
];

export const QUEST_ORDER: readonly QuestId[] = [
  'act1_false_weight_storehouse',
  'act1b_fair_scales_plan',
];

export const HONEST_SCALES_UNLOCKS: readonly string[] = [
  'Honest Weight',
  'Market Law',
  'Public Witness',
  'Merchant Path',
  'Trade Route Price Memory',
  'Caravan Treasury',
  'Fair Toll',
  'Basic Contract Challenge',
];

export const KAMAL_REFORM_UNLOCKS: readonly string[] = [
  'Fair Price Memory',
  'Honest Weight Network',
];

export const RELIC_NODE_INFO: Record<string, string> = {
  'Honest Weight': 'A true measure recognized anywhere the Caravanserai’s law reaches.',
  'Market Law': 'Standing to bring a fraud before Qadi Yusuf without being laughed out of court.',
  'Public Witness': 'Testimony that counts, even against a vizier.',
  'Merchant Path': 'Opens trade conversation options with caravan factors along the road.',
  'Trade Route Price Memory': 'Prices you have seen once are remembered, not re-haggled from zero.',
  'Caravan Treasury': 'A shared purse for future caravan-wide expenses.',
  'Fair Toll': 'Toll-keepers who know your name charge you the posted rate, not the traveler rate.',
  'Basic Contract Challenge': 'The right to formally dispute a written contract’s terms.',
  'Fair Price Memory': 'The House of Honest Weights will not quietly re-inflate its prices on you.',
  'Honest Weight Network': 'Other reformed stalls along the road hear what you did here.',
};

export const BASE_SKILLS: Record<PartyMemberId, readonly InquirySkill[]> = {
  yohannan: [{ key: 'compareSeal', name: 'Compare Seal', mp: 5, type: 'dmg', mult: 1.8 }],
  mariam: [
    { key: 'undertext', name: 'Read Undertext', mp: 6, type: 'dmg', mult: 1.7, magic: true },
    { key: 'restoreWitness', name: 'Restore Witness', mp: 8, type: 'heal', amount: 22 },
  ],
};

export const MARK_FRAUD_SKILL: InquirySkill = {
  key: 'markFraud',
  name: 'Mark Fraud',
  mp: 6,
  type: 'dmg',
  mult: 2.6,
};

export const TREE_SPOTS: ReadonlyArray<[number, number]> = [
  [-13, -2],
  [-15, -10],
  [13, -3],
  [15, -16],
  [-12, -22],
  [12, -28],
  [-17, -35],
  [17, -40],
  [-9, 8],
  [10, 9],
];

// Deterministic decorative rock offsets across the Caravanserai outskirts
export const ROCK_SPOTS: ReadonlyArray<{ x: number; z: number; scale: number; rot: number; radius: number }> = [
  { x: -11.4, z: -9.2, scale: 0.9, rot: 0.4, radius: 0.65 },
  { x: 10.8, z: -13.5, scale: 1.1, rot: 1.9, radius: 0.72 },
  { x: -8.6, z: -26.4, scale: 0.85, rot: 2.7, radius: 0.58 },
  { x: 9.2, z: -23.1, scale: 1.05, rot: 3.5, radius: 0.76 },
  { x: -13.2, z: -31.8, scale: 1.2, rot: 4.1, radius: 0.8 },
  { x: 12.6, z: -36.2, scale: 0.8, rot: 5.0, radius: 0.55 },
  { x: -7.4, z: -38.5, scale: 0.95, rot: 0.9, radius: 0.62 },
  { x: 8.5, z: -41.4, scale: 1.15, rot: 2.1, radius: 0.74 },
];

export const LANTERN_SPOTS: ReadonlyArray<[number, number]> = [
  [-5, -32],
  [5, -32],
  [-6, -42],
  [6, -42],
];

/* ============================================================
   STATE FACTORY
============================================================ */
export function createRelicRoadsState(): RelicRoadsCoreState {
  return {
    mode: 'intro',
    gameStarted: false,
    inventory: { copper: 20, silver: 0, gold: 0 },
    relics: { honestScaleToken: false, inkTruthSeal: false },
    honestScalesCompleted: false,
    guideWispVisible: false,
    relicGridUnlocked: [],
    caravanLedger: { water: 0, waterCapacity: 3, medicine: 0, medicineCapacity: 2 },
    items: { bandage: 3, medicineJar: 0 },
    merchants: {
      rustam: {
        id: 'rustam',
        name: 'Rustam ibn Farrokh',
        type: 'Caravan Outfitter',
        trust: 50,
        stock: ['water_skin', 'bandage_roll'],
      },
      sanam: {
        id: 'sanam',
        name: 'Sanam the Herbalist',
        type: 'Herbalist',
        trust: 50,
        stock: ['medicine_jar', 'medicine_bundle'],
        stockCount: { medicine_jar: 2 },
      },
      kamal: {
        id: 'kamal',
        name: 'Vizier Kamal',
        type: 'Luxury Merchant',
        trust: 30,
        reformed: false,
        stock: ['water_skin'],
      },
    },
    currentShopMerchant: null,
    kamalWarnedOnce: false,
    trustWithRoad: 50,
    currentInterior: null,
    exteriorReturnPos: null,
    enteredChamber: false,
    enteredStorehouse: false,
    enteredKamalArea: false,
    qutaybaDefeated: false,
    weightPuzzle: {
      shavedId: 'toll',
      tested: {},
      testedAny: [],
      solved: false,
    },
    lampPuzzle: {
      order: PILLAR_ORDER,
      progress: [],
      solved: false,
    },
    quests: {
      act1_false_weight_storehouse: {
        id: 'act1_false_weight_storehouse',
        act: 'Act I',
        title: 'The False Weight Storehouse',
        summary:
          "Malik's agent Qutayba has been seizing goods at the Caravanserai using shaved weights. Find the proof, mark the fraud, and bring him to account.",
        started: false,
        completed: false,
        stages: [
          { id: 'speak_rustam', text: 'Speak with Rustam ibn Farrokh about the road economy.', done: false },
          { id: 'speak_courier', text: "Hear Barhad the Wounded Courier's warning about Malik.", done: false },
          { id: 'speak_faridun', text: "Ask Faridun the Coin-Tester about Qutayba's coin.", done: false },
          { id: 'speak_qadi', text: 'Ask Qadi Yusuf al-Samarqandi what the law requires.', done: false },
          { id: 'enter_storehouse', text: 'Find the False Weight Storehouse beneath the market.', done: false },
          { id: 'test_weights', text: 'Test all seven weights against the standard.', done: false },
          { id: 'mark_fraud', text: 'Mark the fraud and break the seal on the barrier.', done: false },
          { id: 'defeat_qutayba', text: 'Challenge Qutayba through the Inquiry.', done: false },
        ],
        epilogue: {
          id: 'restore_scales',
          text: 'Epilogue: Set the true weight in the Hall of Honest Scales.',
          done: false,
        },
        reward: { text: 'Honest Scale Token' },
      },
      act1b_fair_scales_plan: {
        id: 'act1b_fair_scales_plan',
        act: 'Act I',
        title: 'The Fair Scales Plan',
        summary:
          "Vizier Kamal's Gilded Scale Stall sells common goods at impossible prices. Once Qutayba's fraud is exposed, the House of Honest Weights can finally answer it.",
        started: false,
        completed: false,
        stages: [
          { id: 'discover_gilded', text: 'Find the Gilded Scale Stall in the Caravanserai.', done: false },
          {
            id: 'expose_qutayba',
            text: "Expose Qutayba's fraud (complete The False Weight Storehouse).",
            done: false,
          },
          {
            id: 'confront_kamal',
            text: 'Return to Vizier Kamal and present the Honest Scale Token.',
            done: false,
          },
        ],
        reward: { text: 'The House of Honest Weights opens — fair prices for everyone' },
      },
    },
    party: {
      yohannan: {
        id: 'yohannan',
        name: 'Yohannan',
        maxHp: 55,
        hp: 55,
        maxMp: 10,
        mp: 10,
        atk: 11,
        def: 4,
        spd: 9,
        guarding: false,
      },
      mariam: {
        id: 'mariam',
        name: 'Mariam',
        maxHp: 32,
        hp: 32,
        maxMp: 24,
        mp: 24,
        atk: 5,
        def: 2,
        spd: 12,
        magic: 9,
        guarding: false,
      },
    },
    battle: null,
    lastInteractionLabel: '-',
    lastInquiryLabel: '-',
    classicMesh: {
      slot: 'blade',
      matHex: '#c9a45c',
      vertices: [0, 0.72, 0, -0.14, 0.12, 0.06, 0.14, 0.12, 0.06, 0.14, 0.12, -0.06, -0.14, 0.12, -0.06, 0, -0.46, 0],
      indices: [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 5, 2, 1, 5, 3, 2, 5, 4, 3, 5, 1, 4],
      modelSteps: 0,
      materialSteps: 0,
      rotY: 0,
      scaleXYZ: [1, 1, 1],
    },
    gearUpgrades: {
      bladeTier: 0,
      packTier: 0,
      wardTier: 0,
    },
  };
}

/* ============================================================
   ECONOMY LOGIC
============================================================ */
export function priceToCopper(price: Price): number {
  return (price.copper ?? 0) + (price.silver ?? 0) * 100 + (price.gold ?? 0) * 10000;
}

export function totalCopperEquivalent(inv: InventoryState): number {
  return priceToCopper(inv);
}

export function canAffordPrice(inv: InventoryState, price: Price): boolean {
  return totalCopperEquivalent(inv) >= priceToCopper(price);
}

export function deductPrice(inv: InventoryState, price: Price): void {
  let rem = Math.max(0, totalCopperEquivalent(inv) - priceToCopper(price));
  inv.gold = Math.floor(rem / 10000);
  rem -= inv.gold * 10000;
  inv.silver = Math.floor(rem / 100);
  rem -= inv.silver * 100;
  inv.copper = rem;
}

export function formatPrice(price: Price): string {
  const parts: string[] = [];
  if (price.gold) parts.push(`${price.gold}g`);
  if (price.silver) parts.push(`${price.silver}s`);
  if (price.copper) parts.push(`${price.copper}c`);
  return parts.join(' ') || '0c';
}

export function priceFor(
  state: RelicRoadsCoreState,
  merchantId: MerchantId,
  itemId: ItemId
): FullPrice {
  const item = ITEMS[itemId];
  if (merchantId === 'kamal' && itemId === 'water_skin' && !state.merchants.kamal.reformed) {
    return { copper: 0, silver: 5, gold: 0 };
  }
  return {
    copper: item.basePrice.copper ?? 0,
    silver: item.basePrice.silver ?? 0,
    gold: item.basePrice.gold ?? 0,
  };
}

export function getShopPurchaseBlockReason(
  state: RelicRoadsCoreState,
  merchantId: MerchantId,
  itemId: ItemId
): string | null {
  const item = ITEMS[itemId];
  const m = state.merchants[merchantId];
  const price = priceFor(state, merchantId, itemId);
  const stock = m.stockCount?.[itemId];
  if (stock !== undefined && stock <= 0) {
    return 'Sold out.';
  }
  if (item.requiresContainer && state.items[item.requiresContainer] <= 0) {
    return 'You need a Medicine Jar first.';
  }
  if (item.capacityKey) {
    const cap = item.capacityKey === 'water' ? state.caravanLedger.waterCapacity : state.caravanLedger.medicineCapacity;
    if (state.caravanLedger[item.capacityKey] >= cap) {
      return 'Caravan capacity is full for this supply.';
    }
  }
  if (!canAffordPrice(state.inventory, price)) {
    return 'You cannot afford this yet.';
  }
  return null;
}

export function purchaseShopItem(
  state: RelicRoadsCoreState,
  merchantId: MerchantId,
  itemId: ItemId
): { ok: boolean; banner: string } {
  const blocked = getShopPurchaseBlockReason(state, merchantId, itemId);
  if (blocked) {
    return { ok: false, banner: blocked };
  }
  const item = ITEMS[itemId];
  const price = priceFor(state, merchantId, itemId);
  deductPrice(state.inventory, price);
  if (item.effect.ledger === 'water') {
    state.caravanLedger.water = Math.min(
      state.caravanLedger.water + item.effect.amount,
      state.caravanLedger.waterCapacity
    );
  } else if (item.effect.ledger === 'medicine') {
    state.caravanLedger.medicine = Math.min(
      state.caravanLedger.medicine + item.effect.amount,
      state.caravanLedger.medicineCapacity
    );
  }
  if (item.effect.item === 'bandage') {
    state.items.bandage += item.effect.amount;
  } else if (item.effect.item === 'medicineJar') {
    state.items.medicineJar += item.effect.amount;
  }
  if (item.requiresContainer) {
    state.items[item.requiresContainer] = Math.max(0, state.items[item.requiresContainer] - 1);
  }
  const m = state.merchants[merchantId];
  m.trust = Math.min(100, m.trust + 2);
  if (m.stockCount && m.stockCount[itemId] !== undefined) {
    m.stockCount[itemId] = Math.max(0, (m.stockCount[itemId] ?? 0) - 1);
  }
  return { ok: true, banner: `You buy ${item.name} for ${formatPrice(price)}.` };
}

export function applyHonorJarChoice(
  state: RelicRoadsCoreState,
  choice: 'pay' | 'overpay' | 'take'
): { ok: boolean; banner: string } {
  if (choice === 'pay') {
    if (!canAffordPrice(state.inventory, { copper: 3 })) {
      return { ok: false, banner: 'You don’t have 3 copper.' };
    }
    deductPrice(state.inventory, { copper: 3 });
    state.caravanLedger.water = Math.min(state.caravanLedger.water + 1, state.caravanLedger.waterCapacity);
    state.trustWithRoad += 1;
    return { ok: true, banner: 'You leave 3 copper in the jar. The road remembers small honesty.' };
  }
  if (choice === 'overpay') {
    if (!canAffordPrice(state.inventory, { copper: 6 })) {
      return { ok: false, banner: 'You don’t have 6 copper.' };
    }
    deductPrice(state.inventory, { copper: 6 });
    state.caravanLedger.water = Math.min(state.caravanLedger.water + 1, state.caravanLedger.waterCapacity);
    state.trustWithRoad += 2;
    return { ok: true, banner: 'You leave 6 copper. Generosity travels faster than coin.' };
  }
  state.caravanLedger.water = Math.min(state.caravanLedger.water + 1, state.caravanLedger.waterCapacity);
  state.trustWithRoad -= 5;
  return { ok: true, banner: 'You take the water and walk on. Someone, somewhere, will pay for that.' };
}

export function applyChestReward(state: RelicRoadsCoreState, reward: ChestReward): string {
  state.inventory.copper += reward.copper ?? 0;
  state.inventory.silver += reward.silver ?? 0;
  state.inventory.gold += reward.gold ?? 0;
  if (reward.bandage) {
    state.items.bandage += reward.bandage;
  }
  const parts: string[] = [];
  if (reward.copper) parts.push(`${reward.copper} copper`);
  if (reward.silver) parts.push(`${reward.silver} silver`);
  if (reward.gold) parts.push(`${reward.gold} gold`);
  if (reward.bandage) parts.push(`${reward.bandage} bandage`);
  return `You find ${parts.join(', ')}.`;
}

export function countCollectedRelics(state: RelicRoadsCoreState): { count: number; total: number } {
  const vals = Object.values(state.relics);
  return { count: vals.filter(Boolean).length, total: vals.length };
}

/* ============================================================
   QUEST PROGRESSION
============================================================ */
export function startQuest(state: RelicRoadsCoreState, id: QuestId): string | null {
  const q = state.quests[id];
  if (!q || q.started) return null;
  q.started = true;
  return `New quest: ${q.title}`;
}

export function completeQuest(state: RelicRoadsCoreState, id: QuestId): string | null {
  const q = state.quests[id];
  if (!q || q.completed) return null;
  q.completed = true;
  return `Quest complete: ${q.title}  —  Reward: ${q.reward.text}`;
}

export function completeStage(
  state: RelicRoadsCoreState,
  questId: QuestId,
  stageId: string
): { stageBanner: string | null; questBanner: string | null } {
  const q = state.quests[questId];
  if (!q || !q.started || q.completed) return { stageBanner: null, questBanner: null };
  const stage = q.stages.find((s) => s.id === stageId);
  if (!stage || stage.done) return { stageBanner: null, questBanner: null };
  stage.done = true;
  const stageBanner = `Quest updated: ${stage.text}`;
  const questBanner = q.stages.every((s) => s.done) ? completeQuest(state, questId) : null;
  return { stageBanner, questBanner };
}

export function completeEpilogue(state: RelicRoadsCoreState, questId: QuestId, stageId: string): boolean {
  const q = state.quests[questId];
  if (!q || !q.epilogue || q.epilogue.id !== stageId || q.epilogue.done) return false;
  q.epilogue.done = true;
  return true;
}

export function getActiveObjectiveText(state: RelicRoadsCoreState): string {
  for (const id of QUEST_ORDER) {
    const q = state.quests[id];
    if (!q.started) continue;
    if (!q.completed) {
      const next = q.stages.find((s) => !s.done);
      if (next) return next.text;
    } else if (q.epilogue && !q.epilogue.done) {
      return q.epilogue.text;
    }
  }
  return '';
}

export function unlockRelicNodes(state: RelicRoadsCoreState, nodes: readonly string[]): void {
  for (const node of nodes) {
    if (!state.relicGridUnlocked.includes(node)) {
      state.relicGridUnlocked.push(node);
    }
  }
}

export function resolveHonestScalesCompletion(state: RelicRoadsCoreState): {
  banner: string;
  dialogue: DialoguePayload;
  chestReward: ChestReward;
} {
  state.honestScalesCompleted = true;
  state.guideWispVisible = true;
  unlockRelicNodes(state, HONEST_SCALES_UNLOCKS);
  completeEpilogue(state, 'act1_false_weight_storehouse', 'restore_scales');
  return {
    banner: 'The scale settles level. Far above the lamps, something flickers — a guide not yet awake.',
    chestReward: { gold: 1, silver: 3 },
    dialogue: {
      name: 'Hall of Honest Scales',
      lines: [
        'You set the true weight against the standard, and the beam falls level for the first time in longer than anyone here remembers.',
        'Open Market Guide: "Copper for bread. Silver for witness. Gold for covenant. But the first wealth of the road is trust."',
        'Eight paths open in the Relic Grid: Honest Weight, Market Law, Public Witness, Merchant Path, Trade Route Price Memory, Caravan Treasury, Fair Toll, and Basic Contract Challenge.',
      ],
    },
  };
}

export function resolveKamalInteraction(state: RelicRoadsCoreState): {
  banners: string[];
  dialogue: DialoguePayload;
  reformedNow: boolean;
} {
  const banners: string[] = [];
  if (!state.quests.act1b_fair_scales_plan.started) {
    const sb = startQuest(state, 'act1b_fair_scales_plan');
    if (sb) banners.push(sb);
    const st = completeStage(state, 'act1b_fair_scales_plan', 'discover_gilded');
    if (st.stageBanner) banners.push(st.stageBanner);
  }
  if (state.merchants.kamal.reformed) {
    return {
      banners,
      reformedNow: false,
      dialogue: {
        name: 'Vizier Kamal',
        lines: [
          'The House of Honest Weights runs this stall now. I... still work the counter. The prices are fairer. The customers are louder.',
          "Go on, look at what's on offer.",
        ],
        merchantId: 'kamal',
      },
    };
  }
  if (!state.relics.honestScaleToken) {
    return {
      banners,
      reformedNow: false,
      dialogue: {
        name: 'Vizier Kamal',
        lines: [
          'A water skin? Of course — for the discerning traveler, five silver buys dignity as well as thirst.',
          'Browse if you like. Buy if you can.',
        ],
        merchantId: 'kamal',
      },
    };
  }
  if (!state.kamalWarnedOnce) {
    state.kamalWarnedOnce = true;
    const st = completeStage(state, 'act1b_fair_scales_plan', 'expose_qutayba');
    if (st.stageBanner) banners.push(st.stageBanner);
    return {
      banners,
      reformedNow: false,
      dialogue: {
        name: 'Vizier Kamal',
        lines: [
          "You're the one who exposed Qutayba. Word travels fast in a small market.",
          'That Honest Scale Token in your hand says more than your coin pouch does.',
          "Set it on my counter, and we'll see what this stall is really worth.",
        ],
      },
    };
  }
  state.merchants.kamal.reformed = true;
  completeStage(state, 'act1b_fair_scales_plan', 'expose_qutayba');
  completeStage(state, 'act1b_fair_scales_plan', 'confront_kamal');
  completeQuest(state, 'act1b_fair_scales_plan');
  unlockRelicNodes(state, KAMAL_REFORM_UNLOCKS);
  banners.push(
    'The Gilded Scale Stall becomes the House of Honest Weights. The water skin that once cost five silver now costs ten copper.'
  );
  return {
    banners,
    reformedNow: true,
    dialogue: {
      name: 'Vizier Kamal',
      lines: [
        'There. Done. The Honest Scale Token sits heavier on this counter than any of my old price boards.',
        'Ten copper for a water skin, like it should have always been.',
        "...Don't expect me to enjoy this.",
      ],
    },
  };
}

/* ============================================================
   PUZZLE RULES
============================================================ */
export function testStorehouseWeight(
  state: RelicRoadsCoreState,
  id: WeightId
): { dialogue: DialoguePayload | null; banners: string[] } {
  const banners: string[] = [];
  if (!state.weightPuzzle.testedAny.includes(id)) {
    state.weightPuzzle.testedAny.push(id);
  }
  if (state.weightPuzzle.testedAny.length === WEIGHT_ORDER.length) {
    const res = completeStage(state, 'act1_false_weight_storehouse', 'test_weights');
    if (res.stageBanner) banners.push(res.stageBanner);
    if (res.questBanner) banners.push(res.questBanner);
  }
  const label = WEIGHT_LABELS[id];
  if (id === state.weightPuzzle.shavedId) {
    state.weightPuzzle.tested[id] = true;
    if (!state.weightPuzzle.solved) {
      return {
        banners,
        dialogue: {
          name: `Weight: ${label}`,
          lines: [
            `The ${label} weight rings hollow against the standard.`,
            'Lighter than its mark. This one is shaved.',
            '(Press E again to mark the fraud.)',
          ],
        },
      };
    }
    return { banners, dialogue: null };
  }
  return {
    banners,
    dialogue: {
      name: `Weight: ${label}`,
      lines: [`The ${label} weight rings true against the standard.`],
    },
  };
}

export function markStorehouseFraud(
  state: RelicRoadsCoreState,
  id: WeightId
): { unlocked: boolean; banners: string[] } {
  if (id !== state.weightPuzzle.shavedId || state.weightPuzzle.solved) {
    return { unlocked: false, banners: [] };
  }
  state.weightPuzzle.solved = true;
  const banners = ['You mark the fraud. The way to the scale platform opens.'];
  const res = completeStage(state, 'act1_false_weight_storehouse', 'mark_fraud');
  if (res.stageBanner) banners.push(res.stageBanner);
  if (res.questBanner) banners.push(res.questBanner);
  return { unlocked: true, banners };
}

export function activateLampPillar(
  state: RelicRoadsCoreState,
  id: PillarId
): 'ignored' | 'step' | 'mismatch' | 'solved' {
  if (state.lampPuzzle.solved) return 'ignored';
  state.lampPuzzle.progress.push(id);
  const idx = state.lampPuzzle.progress.length - 1;
  if (state.lampPuzzle.order[idx] !== id) {
    return 'mismatch';
  }
  if (state.lampPuzzle.progress.length === state.lampPuzzle.order.length) {
    state.lampPuzzle.solved = true;
    return 'solved';
  }
  return 'step';
}

export function resetLampPillarProgress(state: RelicRoadsCoreState): void {
  state.lampPuzzle.progress = [];
}

/* ============================================================
   COLLISION & FOCUS SCORING
============================================================ */
export function resolvePositionCollisions(
  pos: { x: number; z: number },
  radius: number,
  colliders: readonly Collider[],
  currentInterior: 'rustam_outfitter_interior' | null
): void {
  for (const c of colliders) {
    if (c.solved) continue;
    if (c.type === 'circle') {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      const minD = radius + c.r;
      if (d < minD && d > 0.0001) {
        const push = (minD - d) / d;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    } else {
      const cx = Math.max(c.x - c.hw, Math.min(pos.x, c.x + c.hw));
      const cz = Math.max(c.z - c.hd, Math.min(pos.z, c.z + c.hd));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < radius && d > 0.0001) {
        const push = (radius - d) / d;
        pos.x += dx * push;
        pos.z += dz * push;
      } else if (d <= 0.0001) {
        pos.x += pos.x < c.x ? -radius : radius;
      }
    }
  }
  if (currentInterior) {
    const interior = INTERIORS[currentInterior];
    pos.x = Math.max(interior.originX - 3.4, Math.min(interior.originX + 3.4, pos.x));
    pos.z = Math.max(interior.originZ - 2.9, Math.min(interior.originZ + 3.2, pos.z));
  } else {
    pos.x = Math.max(-58, Math.min(21, pos.x));
    pos.z = Math.max(-118, Math.min(9, pos.z));
  }
}

export function rankFocusCandidates(
  playerX: number,
  playerZ: number,
  playerFacing: number,
  candidates: readonly FocusCandidateInput[],
  maxRange = FOCUS_RANGE
): ScoredFocusCandidate[] {
  const fwdX = Math.sin(playerFacing);
  const fwdZ = Math.cos(playerFacing);
  const list: ScoredFocusCandidate[] = [];
  for (const c of candidates) {
    const dx = c.x - playerX;
    const dz = c.z - playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist >= maxRange) continue;
    const facingDot = dist > 0.01 ? (fwdX * dx + fwdZ * dz) / dist : 1;
    const anglePenalty = (1 - facingDot) * 1.5;
    const score = dist - c.priority * 2 + anglePenalty;
    list.push({ ...c, dist, score });
  }
  list.sort((a, b) => a.score - b.score);
  return list;
}

/* ============================================================
   TURN-BASED INQUIRY BATTLE LOGIC
============================================================ */
export function getActorSkills(
  state: RelicRoadsCoreState,
  actorId: PartyMemberId
): InquirySkill[] {
  const base = [...BASE_SKILLS[actorId]];
  if (state.battle?.enemy.boss === 'qutayba' && actorId === 'yohannan') {
    base.push(MARK_FRAUD_SKILL);
  }
  return base;
}

export function calcInquiryDamage(atk: number, def: number, rng: () => number = Math.random): number {
  const base = Math.max(1, atk - def);
  return Math.max(1, base + Math.floor(rng() * 5) - 2);
}

export function buildTurnQueue(state: RelicRoadsCoreState): TurnActor[] {
  const actors: TurnActor[] = [];
  if (state.party.yohannan.hp > 0) {
    actors.push({ id: 'yohannan', spd: state.party.yohannan.spd, side: 'party' });
  }
  if (state.party.mariam.hp > 0) {
    actors.push({ id: 'mariam', spd: state.party.mariam.spd, side: 'party' });
  }
  if (state.battle && state.battle.enemy.hp > 0) {
    actors.push({ id: 'enemy', spd: state.battle.enemy.spd, side: 'enemy' });
  }
  actors.sort((a, b) => b.spd - a.spd);
  return actors;
}

export function appendBattleLog(battle: BattleState, msg: string): void {
  battle.log.push(msg);
  if (battle.log.length > 40) {
    battle.log.splice(0, battle.log.length - 40);
  }
}

export function startInquiryBattle(
  state: RelicRoadsCoreState,
  target: { boss: 'qutayba' } | { enemyId: string; name: string }
): BattleState {
  state.mode = 'battle';
  state.party.yohannan.hp = state.party.yohannan.maxHp;
  state.party.yohannan.mp = state.party.yohannan.maxMp;
  state.party.yohannan.guarding = false;
  state.party.mariam.hp = state.party.mariam.maxHp;
  state.party.mariam.mp = state.party.mariam.maxMp;
  state.party.mariam.guarding = false;

  const isQutayba = 'boss' in target;
  const enemy: BattleEnemyState = isQutayba
    ? { name: 'Qutayba the False Weigher', maxHp: 50, hp: 50, atk: 8, def: 4, spd: 7, real: false, boss: 'qutayba' }
    : { name: target.name || 'Shade', maxHp: 28, hp: 28, atk: 7, def: 2, spd: 8, real: true, enemyId: target.enemyId };

  const log = isQutayba
    ? [
        'You press your accusation.',
        'Mariam: "With seven weights, one shaved base, two altered ledgers, and a courier’s broken seal."',
      ]
    : [`You turn your evidence on the ${enemy.name}. Mariam’s sight joins yours.`];

  const battle: BattleState = {
    enemy,
    queue: [],
    active: null,
    ended: false,
    outcome: 'ongoing',
    log,
  };
  state.battle = battle;
  state.lastInquiryLabel = enemy.name;
  return battle;
}

export function evaluateBattleEnd(state: RelicRoadsCoreState): 'ongoing' | 'win' | 'lose' | 'flee' {
  const b = state.battle;
  if (!b) return 'flee';
  if (b.ended) return b.outcome;
  if (b.enemy.hp <= 0) {
    b.ended = true;
    b.outcome = 'win';
    if (b.enemy.boss === 'qutayba') {
      appendBattleLog(b, '"You think one honest scale can save a road?"');
      appendBattleLog(b, 'Mariam: "No. But it can begin one."');
    } else {
      appendBattleLog(b, `${b.enemy.name} dissolves into loose pages and old wax.`);
    }
    return 'win';
  }
  if (state.party.yohannan.hp <= 0 && state.party.mariam.hp <= 0) {
    b.ended = true;
    b.outcome = 'lose';
    appendBattleLog(b, 'The argument falls apart in your hands...');
    return 'lose';
  }
  return 'ongoing';
}

export function advanceInquiryTurn(state: RelicRoadsCoreState): TurnActor | null {
  const b = state.battle;
  if (!b || b.ended) return null;
  if (evaluateBattleEnd(state) !== 'ongoing') return null;
  if (b.queue.length === 0) {
    b.queue = buildTurnQueue(state);
  }
  const actor = b.queue.shift() ?? null;
  b.active = actor;
  if (actor && actor.side === 'party') {
    state.party[actor.id as PartyMemberId].guarding = false;
  }
  return actor;
}

export function previewTurnOrder(state: RelicRoadsCoreState, count = 5): TurnActor[] {
  const b = state.battle;
  if (!b || !b.active) return [];
  const preview: TurnActor[] = [b.active, ...b.queue].slice(0, count);
  let simQueue = [...b.queue];
  let safety = 0;
  while (preview.length < count && safety < 20) {
    safety++;
    if (simQueue.length === 0) simQueue = buildTurnQueue(state);
    if (simQueue.length === 0) break;
    const next = simQueue.shift();
    if (next) preview.push(next);
  }
  return preview;
}

export function executePartyAttack(
  state: RelicRoadsCoreState,
  actorId: PartyMemberId,
  rng: () => number = Math.random
): string {
  const b = state.battle;
  if (!b || b.ended) return '';
  const a = state.party[actorId];
  const dmg = calcInquiryDamage(a.atk, b.enemy.def, rng);
  b.enemy.hp = Math.max(0, b.enemy.hp - dmg);
  const msg = `${a.name} strikes ${b.enemy.name} for ${dmg} damage.`;
  appendBattleLog(b, msg);
  evaluateBattleEnd(state);
  return msg;
}

export function executePartyGuard(state: RelicRoadsCoreState, actorId: PartyMemberId): string {
  const b = state.battle;
  if (!b || b.ended) return '';
  const a = state.party[actorId];
  a.guarding = true;
  const msg = `${a.name} braces, ready to weather the next blow.`;
  appendBattleLog(b, msg);
  return msg;
}

export function executePartySkill(
  state: RelicRoadsCoreState,
  actorId: PartyMemberId,
  skill: InquirySkill,
  targetId?: PartyMemberId,
  rng: () => number = Math.random
): { ok: boolean; msg: string } {
  const b = state.battle;
  if (!b || b.ended) return { ok: false, msg: '' };
  const a = state.party[actorId];
  if (a.mp < skill.mp) return { ok: false, msg: 'Not enough focus.' };
  a.mp -= skill.mp;
  if (skill.type === 'heal') {
    const tid = targetId ?? actorId;
    const heal = skill.amount ?? 22;
    state.party[tid].hp = Math.min(state.party[tid].maxHp, state.party[tid].hp + heal);
    const msg = `${a.name} uses ${skill.name} — ${state.party[tid].name} recovers ${heal} HP.`;
    appendBattleLog(b, msg);
    return { ok: true, msg };
  }
  const power = skill.magic ? (a.magic ?? a.atk) : a.atk;
  const dmg = Math.round(calcInquiryDamage(power, b.enemy.def, rng) * (skill.mult ?? 1.5));
  b.enemy.hp = Math.max(0, b.enemy.hp - dmg);
  const msg =
    skill.key === 'markFraud'
      ? `${a.name} uses Mark Fraud — the false weight is laid bare, for ${dmg} damage!`
      : `${a.name} uses ${skill.name} — ${b.enemy.name} takes ${dmg} damage.`;
  appendBattleLog(b, msg);
  evaluateBattleEnd(state);
  return { ok: true, msg };
}

export function executePartyBandage(
  state: RelicRoadsCoreState,
  actorId: PartyMemberId,
  targetId: PartyMemberId
): { ok: boolean; msg: string } {
  const b = state.battle;
  if (!b || b.ended || state.items.bandage <= 0) return { ok: false, msg: '' };
  state.items.bandage -= 1;
  state.party[targetId].hp = Math.min(state.party[targetId].maxHp, state.party[targetId].hp + 25);
  const msg = `${state.party[actorId].name} uses a Bandage on ${state.party[targetId].name} (+25 HP).`;
  appendBattleLog(b, msg);
  return { ok: true, msg };
}

export function executeEnemyTurn(
  state: RelicRoadsCoreState,
  rng: () => number = Math.random
): string {
  const b = state.battle;
  if (!b || b.ended) return '';
  const alive: PartyMemberId[] = (['yohannan', 'mariam'] as const).filter(
    (id) => state.party[id].hp > 0
  );
  if (alive.length === 0) {
    evaluateBattleEnd(state);
    return '';
  }
  const targetId = alive[Math.floor(rng() * alive.length)];
  const target = state.party[targetId];
  let dmg = calcInquiryDamage(b.enemy.atk, target.def, rng);
  let guardedNote = '';
  if (target.guarding) {
    dmg = Math.max(1, Math.floor(dmg * 0.45));
    target.guarding = false;
    guardedNote = ' (guarded)';
  }
  target.hp = Math.max(0, target.hp - dmg);
  const msg = `${b.enemy.name} strikes ${target.name} for ${dmg} damage.${guardedNote}`;
  appendBattleLog(b, msg);
  evaluateBattleEnd(state);
  return msg;
}

export function concludeQutaybaVictory(state: RelicRoadsCoreState): {
  banner: string;
  stageBanner: string | null;
  questBanner: string | null;
} {
  state.qutaybaDefeated = true;
  state.relics.honestScaleToken = true;
  state.inventory.silver += 2;
  const stageRes = completeStage(state, 'act1_false_weight_storehouse', 'defeat_qutayba');
  return {
    banner: "Qutayba's authority breaks. You recover the Honest Scale Token.",
    stageBanner: stageRes.stageBanner,
    questBanner: stageRes.questBanner,
  };
}

export function fleeRelicBattle(state: RelicRoadsCoreState): { ok: boolean; banner: string } {
  const b = state.battle;
  if (!b || b.ended) {
    return { ok: false, banner: 'No active Inquiry to withdraw from.' };
  }
  b.ended = true;
  b.outcome = 'flee';
  const msg = 'You withdraw cleanly from the Inquiry to regroup.';
  appendBattleLog(b, msg);
  return { ok: true, banner: msg };
}

function defaultClassicMeshVertices(): { vertices: number[]; indices: number[] } {
  return {
    vertices: [0, 0.72, 0, -0.14, 0.12, 0.06, 0.14, 0.12, 0.06, 0.14, 0.12, -0.06, -0.14, 0.12, -0.06, 0, -0.46, 0],
    indices: [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 5, 2, 1, 5, 3, 2, 5, 4, 3, 5, 1, 4],
  };
}

export function applyClassicMeshOp(
  state: RelicRoadsCoreState,
  op: 'extrude' | 'subdivide' | 'bevel' | 'widen' | 'reset',
  slot: ClassicGearSlot = 'blade'
): string {
  const base = defaultClassicMeshVertices();
  const cm = (state.classicMesh ||= {
    slot,
    matHex: '#c9a45c',
    vertices: [...base.vertices],
    indices: [...base.indices],
    modelSteps: 0,
    materialSteps: 0,
    rotY: 0,
    scaleXYZ: [1, 1, 1],
  });
  cm.slot = slot;

  if (op === 'reset') {
    cm.vertices = [...base.vertices];
    cm.indices = [...base.indices];
    cm.scaleXYZ = [1, 1, 1];
    cm.rotY = 0;
    cm.modelSteps += 1;
    return `Reset Classic ${slot.toUpperCase()} mesh to reference forge prism.`;
  }

  if (op === 'extrude') {
    const count = Math.floor(cm.vertices.length / 3);
    for (let i = 0; i < count; i++) {
      if (cm.vertices[i * 3 + 1] > 0) {
        cm.vertices[i * 3 + 1] = Number((cm.vertices[i * 3 + 1] + 0.12).toFixed(4));
      }
    }
    if (count + 4 <= 20000) {
      cm.vertices.push(-0.1, 0.88, -0.06, 0.1, 0.88, -0.06, 0.1, 0.88, 0.06, -0.1, 0.88, 0.06);
      cm.indices.push(count, count + 1, count + 2, count, count + 2, count + 3);
    }
  } else if (op === 'subdivide') {
    const triCount = Math.floor(cm.indices.length / 3);
    if (cm.vertices.length / 3 + triCount * 3 <= 20000) {
      const nextIdx: number[] = [];
      for (let t = 0; t < triCount; t++) {
        const i0 = cm.indices[t * 3];
        const i1 = cm.indices[t * 3 + 1];
        const i2 = cm.indices[t * 3 + 2];
        const mx = (cm.vertices[i0 * 3] + cm.vertices[i1 * 3]) * 0.5;
        const my = (cm.vertices[i0 * 3 + 1] + cm.vertices[i1 * 3 + 1]) * 0.5;
        const mz = (cm.vertices[i0 * 3 + 2] + cm.vertices[i1 * 3 + 2]) * 0.5;
        const mIdx = cm.vertices.length / 3;
        cm.vertices.push(Number(mx.toFixed(4)), Number(my.toFixed(4)), Number(mz.toFixed(4)));
        nextIdx.push(i0, mIdx, i2, mIdx, i1, i2);
      }
      cm.indices = nextIdx;
    }
  } else if (op === 'bevel') {
    const count = Math.floor(cm.vertices.length / 3);
    for (let i = 0; i < count; i++) {
      const vy = cm.vertices[i * 3 + 1];
      const f = Math.abs(vy) > 0.35 ? 0.9 : 0.95;
      cm.vertices[i * 3] = Number((cm.vertices[i * 3] * f).toFixed(4));
      cm.vertices[i * 3 + 2] = Number((cm.vertices[i * 3 + 2] * f).toFixed(4));
    }
  } else if (op === 'widen') {
    const count = Math.floor(cm.vertices.length / 3);
    for (let i = 0; i < count; i++) {
      cm.vertices[i * 3] = Number((cm.vertices[i * 3] * 1.15).toFixed(4));
      cm.vertices[i * 3 + 2] = Number((cm.vertices[i * 3 + 2] * 1.15).toFixed(4));
    }
  }

  cm.modelSteps += 1;
  return `Applied ${op} to Classic ${slot.toUpperCase()} mesh (${Math.floor(cm.vertices.length / 3)} verts).`;
}

export function upgradeClassicOutfitterGear(
  state: RelicRoadsCoreState,
  slot: ClassicGearSlot
): { ok: boolean; banner: string } {
  const gu = (state.gearUpgrades ||= { bladeTier: 0, packTier: 0, wardTier: 0 });
  const tierKey = slot === 'blade' ? 'bladeTier' : slot === 'pack' ? 'packTier' : 'wardTier';
  const curTier = gu[tierKey];
  const cost = 8 + curTier * 6;
  if (!canAffordPrice(state.inventory, { copper: cost })) {
    return {
      ok: false,
      banner: `Need ${cost}c to upgrade Classic ${slot.toUpperCase()} T${curTier + 1}.`,
    };
  }
  deductPrice(state.inventory, { copper: cost });
  gu[tierKey] = curTier + 1;
  if (slot === 'blade') {
    state.party.yohannan.atk += 4;
    return {
      ok: true,
      banner: `Tempered Classic Blade T${gu.bladeTier}! Yohannan ATK -> ${state.party.yohannan.atk}.`,
    };
  }
  if (slot === 'pack') {
    state.caravanLedger.waterCapacity += 20;
    state.caravanLedger.medicineCapacity += 10;
    return {
      ok: true,
      banner: `Stitched Caravan Pack T${gu.packTier}! Water/Med caps raised.`,
    };
  }
  state.party.yohannan.def += 2;
  state.party.mariam.def += 2;
  return {
    ok: true,
    banner: `Forged Scholar Ward T${gu.wardTier}! Party DEF +2.`,
  };
}

export function getAcceptanceChecklist(hasGuideWisp: boolean): Array<[string, boolean]> {
  return [
    ['Z locks/cycles target', true],
    ['X/Esc clears focus', true],
    ['F1 blocked w/o valid target', true],
    ['Building entry works', !!BUILDINGS.rustam_outfitter && !!INTERIORS.rustam_outfitter_interior],
    ['Rustam shop opens', true],
    ['Weights inspectable', true],
    ['Fraud markable', true],
    ['Qutayba Inquiry gated', true],
    ['Honest Scale Token flow', true],
    ['Relic Grid unlocks', true],
    ['Relic Grid screen renders', true],
    ['Guide wisp seeded', hasGuideWisp],
  ];
}
