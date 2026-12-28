// Pure Survival Progression, Recipe, Smelting, Hunger/Biome & Enchanting Engine
// Implements the 6-Step Minecraft Survival Guide + 2026 Multi-Biome Start mechanics.

export type SurvivalBiomeId = 'oak_meadow' | 'village' | 'desert' | 'snowy_taiga';

export type MobKind =
  | 'cow'
  | 'sheep'
  | 'pig'
  | 'rabbit'
  | 'fish'
  | 'iron_golem'
  | 'zombie'
  | 'skeleton'
  | 'spider'
  | 'wolf'
  | 'villager';

export type MobAIState = 'wander' | 'flee' | 'chase' | 'windup' | 'attack' | 'swim' | 'ko';

export type MobBehaviorPolicy =
  | 'passive_flee_on_hit'
  | 'timid_flee'
  | 'aquatic_dart'
  | 'hostile_chase'
  | 'protector';

export interface WorldEntity {
  id: string;
  kind: MobKind;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  baby?: boolean;
  fenced?: boolean;
  heartsTicks?: number;
  // Continuous open-world transform & real-time animated AI fields
  x?: number;
  y?: number;
  z?: number;
  vx?: number;
  vz?: number;
  yaw?: number;
  biologicalSex?: 'female' | 'male';
  lastSpokenLine?: string;
  lastSpokenTimer?: number;
  animPhase?: number;
  aiState?: MobAIState;
  behavior?: MobBehaviorPolicy;
  fleeTimer?: number;
  hurtTimer?: number;
  windupTimer?: number;
  attackCooldown?: number;
  koTimer?: number;
  targetX?: number;
  targetZ?: number;
  repathTimer?: number;
  homeX?: number;
  homeZ?: number;
  homeRadius?: number;
  droppedLoot?: boolean;
  biomeSpawned?: string;
  tamed?: boolean;
  profession?: 'unemployed' | 'librarian';
  offeredEnchant?: string;
  offeredCost?: number;
}

export interface FurnaceState {
  inputId: string | null;
  inputCount: number;
  fuelId: string | null;
  fuelCount: number;
  fuelTicksLeft: number;
  progress: number; // 0..4 ticks to finish 1 item
  outputId: string | null;
  outputCount: number;
}

export interface SurvivalChecklistState {
  step1WoodAndStone: boolean;
  step2FoodSecured: boolean;
  step3ShelterAndLight: boolean;
  step4CaveIronMined: boolean;
  step5ShieldAndArmor: boolean;
  step6FarmBreedEnchant: boolean;
}

export interface SurvivalSimState {
  biome: SurvivalBiomeId;
  health: number; // 0..20
  hunger: number; // 0..20
  saturation: number; // 0..20 official hidden saturation bar
  exhaustion: number; // 0..4 official exhaustion accumulator
  armorPoints: number; // 0..15
  shieldEquipped: boolean;
  shieldRaised: boolean;
  xp: number;
  xpLevel: number;
  axeTier: 'none' | 'wood' | 'stone' | 'iron';
  swordTier: 'none' | 'wood' | 'stone' | 'iron' | 'diamond';
  hoeTier: 'none' | 'stone';
  enchantments: {
    pickaxe: string | null;
    sword: string | null;
    armor: string | null;
    mending?: boolean;
  };
  airBubbles: number; // 0..10 diving oxygen
  spawnMarker: {
    row: number;
    col: number;
    x: number;
    z: number;
    commemoratedBlock: string | null;
  };
  librarianTrade: {
    profession: 'unemployed' | 'librarian';
    enchant: string;
    emeraldCost: number;
    rerolls: number;
    locked: boolean;
  };
  spawnerSecured: boolean;
  stripMineCount: number;
  furnace: FurnaceState;
  entities: WorldEntity[];
  checklist: SurvivalChecklistState;
  hasSlept: boolean;
  bedFallPending?: boolean;
  lastSurvivalTip: string;
}

export interface FiftyThingsMilestone {
  id: string;
  chapter: string;
  label: string;
  current: number;
  target: number;
  done: boolean;
}

export interface SurvivalRecipeDef {
  id: string;
  name: string;
  stepTag: 'Setup' | 'Food' | 'Shelter' | 'Mining' | 'Gear' | 'Base & Enchant';
  outputKey: string;
  outputCount: number;
  ingredients: Record<string, number>;
  placeableItemId?: string;
  note: string;
}

export const SURVIVAL_CRAFTING_RECIPES: SurvivalRecipeDef[] = [
  {
    id: 'surv_planks',
    name: 'Oak Planks (×4)',
    stepTag: 'Setup',
    outputKey: 'planks',
    outputCount: 4,
    ingredients: { oak_log: 1 },
    placeableItemId: 'base_wood',
    note: 'Leave a few Oak Logs un-planked to smelt into Charcoal!',
  },
  {
    id: 'surv_sticks',
    name: 'Sticks (×4)',
    stepTag: 'Setup',
    outputKey: 'stick',
    outputCount: 4,
    ingredients: { planks: 2 },
    note: 'Used for tool handles, torches, and fences.',
  },
  {
    id: 'surv_craft_table',
    name: 'Crafting Table',
    stepTag: 'Setup',
    outputKey: 'crafting_table',
    outputCount: 1,
    ingredients: { planks: 4 },
    placeableItemId: 'crafting_table',
    note: 'Unlocks 3×3 tools, furnace, door, bed, and shield recipes.',
  },
  {
    id: 'surv_wood_pick',
    name: 'Wooden Pickaxe',
    stepTag: 'Setup',
    outputKey: 'wood_pickaxe',
    outputCount: 1,
    ingredients: { planks: 3, stick: 2 },
    note: 'Mine your first 6–16 Stone blocks, then upgrade straight to Stone tools.',
  },
  {
    id: 'surv_stone_pick',
    name: 'Stone Pickaxe',
    stepTag: 'Setup',
    outputKey: 'stone_pickaxe',
    outputCount: 1,
    ingredients: { cobblestone: 3, stick: 2 },
    note: 'Required to mine Coal Ore & cream Iron Ore (cannot mine Redstone/Diamond).',
  },
  {
    id: 'surv_stone_axe',
    name: 'Stone Axe',
    stepTag: 'Setup',
    outputKey: 'stone_axe',
    outputCount: 1,
    ingredients: { cobblestone: 3, stick: 2 },
    note: 'Chops a full stack of 64 logs much faster than punching trees.',
  },
  {
    id: 'surv_stone_sword',
    name: 'Stone Sword',
    stepTag: 'Setup',
    outputKey: 'stone_sword',
    outputCount: 1,
    ingredients: { cobblestone: 2, stick: 1 },
    note: 'Hunt passive animals for meat & defend against night zombies.',
  },
  {
    id: 'surv_stone_shovel',
    name: 'Stone Shovel',
    stepTag: 'Setup',
    outputKey: 'stone_shovel',
    outputCount: 1,
    ingredients: { cobblestone: 1, stick: 2 },
    note: 'Completes your 14-cobblestone stone kit (2 sword + 1 shovel + 3 axe + 8 furnace)!',
  },
  {
    id: 'surv_furnace',
    name: 'Furnace',
    stepTag: 'Mining',
    outputKey: 'furnace',
    outputCount: 1,
    ingredients: { cobblestone: 8 },
    placeableItemId: 'furnace',
    note: '8 Cobblestone. Smelt Raw Iron, cook raw meat, or make Charcoal from logs.',
  },
  {
    id: 'surv_torch_coal',
    name: 'Torches (×4, Coal)',
    stepTag: 'Shelter',
    outputKey: 'torch',
    outputCount: 4,
    ingredients: { coal: 1, stick: 1 },
    placeableItemId: 'torch',
    note: 'Lights dark caves & prevents hostile zombies spawning near your base.',
  },
  {
    id: 'surv_torch_charcoal',
    name: 'Torches (×4, Charcoal)',
    stepTag: 'Shelter',
    outputKey: 'torch',
    outputCount: 4,
    ingredients: { charcoal: 1, stick: 1 },
    placeableItemId: 'torch',
    note: 'Craftable Day 1 without coal by smelting Oak Logs in a Furnace.',
  },
  {
    id: 'surv_door',
    name: 'Oak Door (×3)',
    stepTag: 'Shelter',
    outputKey: 'door',
    outputCount: 3,
    ingredients: { planks: 6 },
    placeableItemId: 'door',
    note: 'Entryway for your shelter—barricade outside if zombies bang on it!',
  },
  {
    id: 'surv_bed',
    name: 'Bed',
    stepTag: 'Shelter',
    outputKey: 'bed',
    outputCount: 1,
    ingredients: { wool: 3, planks: 3 },
    placeableItemId: 'bed',
    note: '3 Wool + 3 Planks. Place and press [E] at Dusk/Night to skip to Dawn.',
  },
  {
    id: 'surv_bread',
    name: 'Bread',
    stepTag: 'Food',
    outputKey: 'bread',
    outputCount: 1,
    ingredients: { wheat: 3 },
    note: 'Craft from village hay bales or wheat farmland (+5 Hunger).',
  },
  {
    id: 'surv_shield',
    name: 'Shield',
    stepTag: 'Gear',
    outputKey: 'shield',
    outputCount: 1,
    ingredients: { iron_ingot: 1, planks: 5 },
    note: '1 Iron + 5 Planks. Hold [Q] to block 100% of zombie & skeleton hits!',
  },
  {
    id: 'surv_iron_pick',
    name: 'Iron Pickaxe',
    stepTag: 'Gear',
    outputKey: 'iron_pickaxe',
    outputCount: 1,
    ingredients: { iron_ingot: 3, stick: 2 },
    note: 'Unlocks Diamonds, Redstone Ore, Lapis Lazuli, and Gold!',
  },
  {
    id: 'surv_iron_sword',
    name: 'Iron Sword',
    stepTag: 'Gear',
    outputKey: 'iron_sword',
    outputCount: 1,
    ingredients: { iron_ingot: 2, stick: 1 },
    note: 'High melee damage against night monsters.',
  },
  {
    id: 'surv_iron_armor',
    name: 'Iron Chestplate & Helm',
    stepTag: 'Gear',
    outputKey: 'iron_armor',
    outputCount: 1,
    ingredients: { iron_ingot: 8 },
    note: 'Equips Iron Armor (+10 armor protection against damage).',
  },
  {
    id: 'surv_bucket',
    name: 'Iron Bucket',
    stepTag: 'Base & Enchant',
    outputKey: 'water_bucket',
    outputCount: 1,
    ingredients: { iron_ingot: 3 },
    placeableItemId: 'water',
    note: '3 Iron Ingots. Scoop water to hydrate a 4-block Farmland crop radius!',
  },
  {
    id: 'surv_stone_hoe',
    name: 'Stone Hoe',
    stepTag: 'Base & Enchant',
    outputKey: 'stone_hoe',
    outputCount: 1,
    ingredients: { cobblestone: 2, stick: 2 },
    note: 'Plow grass/dirt within 4 blocks of water to plant Wheat Seeds.',
  },
  {
    id: 'surv_shears',
    name: 'Iron Shears',
    stepTag: 'Gear',
    outputKey: 'shears',
    outputCount: 1,
    ingredients: { iron_ingot: 2 },
    note: '2 Iron Ingots. Shear Sheep peacefully for 3 Wool to craft a Bed early!',
  },
  {
    id: 'surv_diamond_pick',
    name: 'Diamond Pickaxe',
    stepTag: 'Gear',
    outputKey: 'diamond_pickaxe',
    outputCount: 1,
    ingredients: { diamond: 3, stick: 2 },
    note: '3 of your first 5 Diamonds! Unlocks Obsidian mining (save 2 Diamonds for Enchanting Table).',
  },
  {
    id: 'surv_book',
    name: 'Book',
    stepTag: 'Base & Enchant',
    outputKey: 'book',
    outputCount: 1,
    ingredients: { leather: 1, sugar_cane: 3 },
    note: '1 Leather + 3 Sugar Cane (Paper). Craft 45 Books for 15 Lv.30 Bookshelves!',
  },
  {
    id: 'surv_bookshelf',
    name: 'Bookshelf',
    stepTag: 'Base & Enchant',
    outputKey: 'bookshelf',
    outputCount: 1,
    ingredients: { planks: 6, leather: 1, sugar_cane: 3 },
    placeableItemId: 'bookshelf',
    note: 'Surround your Enchanting Table with 15 Bookshelves for Level 30 enchants.',
  },
  {
    id: 'surv_lectern',
    name: 'Lectern (Librarian Trade)',
    stepTag: 'Base & Enchant',
    outputKey: 'lectern',
    outputCount: 1,
    ingredients: { planks: 4, bookshelf: 1 },
    placeableItemId: 'lectern',
    note: '4 Planks + 1 Bookshelf. Place & break beside an unemployed Villager to reroll until Mending!',
  },
  {
    id: 'surv_enchant_table',
    name: 'Enchanting Table',
    stepTag: 'Base & Enchant',
    outputKey: 'enchanting_table',
    outputCount: 1,
    ingredients: { obsidian: 4, diamond: 2, leather: 1, sugar_cane: 3 },
    placeableItemId: 'enchanting_table',
    note: '4 Obsidian + 2 Diamonds + Book. Combine with Lapis + XP to enchant gear!',
  },
  {
    id: 'surv_mace',
    name: 'Mace (1.21 Heavy Core)',
    stepTag: 'Gear',
    outputKey: 'mace',
    outputCount: 1,
    ingredients: { heavy_core: 1, breeze_rod: 1 },
    note: '1 Heavy Core (from Trial Vault) + 1 Breeze Rod. Deals crushing melee damage!',
  },
];

export interface FoodSpec {
  id: string;
  label: string;
  hungerRestore: number;
  healthBonus: number;
  rawWarning?: boolean;
}

export const SURVIVAL_FOOD_CATALOG: FoodSpec[] = [
  { id: 'cooked_beef', label: 'Cooked Steak', hungerRestore: 8, healthBonus: 2 },
  { id: 'cooked_salmon', label: 'Cooked Salmon', hungerRestore: 6, healthBonus: 2 },
  { id: 'cooked_cod', label: 'Cooked Fish', hungerRestore: 6, healthBonus: 1 },
  { id: 'bread', label: 'Bread', hungerRestore: 5, healthBonus: 1 },
  { id: 'sweet_berries', label: 'Sweet Berries', hungerRestore: 3, healthBonus: 0 },
  { id: 'raw_beef', label: 'Raw Beef', hungerRestore: 3, healthBonus: 0, rawWarning: true },
  { id: 'raw_salmon', label: 'Raw Salmon', hungerRestore: 2, healthBonus: 0, rawWarning: true },
  { id: 'raw_cod', label: 'Raw Fish', hungerRestore: 2, healthBonus: 0, rawWarning: true },
  { id: 'raw_rabbit', label: 'Raw Rabbit', hungerRestore: 3, healthBonus: 0, rawWarning: true },
  { id: 'raw_chicken', label: 'Raw Chicken', hungerRestore: 2, healthBonus: -2, rawWarning: true },
];

export interface SmeltRule {
  inputId: string;
  outputId: string;
  label: string;
  xpGain: number;
}

export const FURNACE_SMELT_RULES: SmeltRule[] = [
  { inputId: 'oak_log', outputId: 'charcoal', label: 'Oak Log -> Charcoal', xpGain: 2 },
  { inputId: 'raw_iron', outputId: 'iron_ingot', label: 'Raw Iron -> Iron Ingot', xpGain: 4 },
  { inputId: 'raw_beef', outputId: 'cooked_beef', label: 'Raw Beef -> Cooked Steak', xpGain: 3 },
  { inputId: 'raw_cod', outputId: 'cooked_cod', label: 'Raw Fish -> Cooked Fish', xpGain: 3 },
  { inputId: 'raw_salmon', outputId: 'cooked_salmon', label: 'Raw Salmon -> Cooked Salmon', xpGain: 3 },
  { inputId: 'raw_rabbit', outputId: 'cooked_beef', label: 'Raw Rabbit -> Roast Meat', xpGain: 2 },
];

export const FURNACE_FUEL_TICKS: Record<string, number> = {
  coal: 8,
  charcoal: 8,
  planks: 2,
  stick: 1,
};

export function createInitialSurvivalState(biome: SurvivalBiomeId): SurvivalSimState {
  const entities: WorldEntity[] = [];
  if (biome === 'oak_meadow') {
    entities.push(
      { id: 'cow_1', kind: 'cow', row: 1, col: 2, hp: 10, maxHp: 10, hostile: false },
      { id: 'cow_2', kind: 'cow', row: 2, col: 3, hp: 10, maxHp: 10, hostile: false },
      { id: 'sheep_1', kind: 'sheep', row: 4, col: 2, hp: 8, maxHp: 8, hostile: false },
      { id: 'sheep_2', kind: 'sheep', row: 5, col: 3, hp: 8, maxHp: 8, hostile: false }
    );
  } else if (biome === 'village') {
    entities.push(
      { id: 'golem_1', kind: 'iron_golem', row: 2, col: 6, hp: 40, maxHp: 40, hostile: false },
      { id: 'cow_v1', kind: 'cow', row: 4, col: 2, hp: 10, maxHp: 10, hostile: false, fenced: true },
      { id: 'cow_v2', kind: 'cow', row: 4, col: 3, hp: 10, maxHp: 10, hostile: false, fenced: true },
      { id: 'sheep_v1', kind: 'sheep', row: 5, col: 2, hp: 8, maxHp: 8, hostile: false, fenced: true },
      { id: 'sheep_v2', kind: 'sheep', row: 5, col: 3, hp: 8, maxHp: 8, hostile: false, fenced: true }
    );
  } else if (biome === 'desert') {
    entities.push(
      { id: 'rabbit_1', kind: 'rabbit', row: 1, col: 4, hp: 4, maxHp: 4, hostile: false },
      { id: 'rabbit_2', kind: 'rabbit', row: 3, col: 3, hp: 4, maxHp: 4, hostile: false },
      { id: 'fish_d1', kind: 'fish', row: 2, col: 7, hp: 3, maxHp: 3, hostile: false },
      { id: 'fish_d2', kind: 'fish', row: 3, col: 7, hp: 3, maxHp: 3, hostile: false }
    );
  } else if (biome === 'snowy_taiga') {
    entities.push(
      { id: 'fish_1', kind: 'fish', row: 2, col: 7, hp: 3, maxHp: 3, hostile: false },
      { id: 'fish_2', kind: 'fish', row: 3, col: 8, hp: 3, maxHp: 3, hostile: false },
      { id: 'sheep_s1', kind: 'sheep', row: 4, col: 2, hp: 8, maxHp: 8, hostile: false }
    );
  }

  return {
    biome,
    health: 20,
    hunger: 18,
    saturation: 5,
    exhaustion: 0,
    armorPoints: 0,
    shieldEquipped: false,
    shieldRaised: false,
    xp: 0,
    xpLevel: 0,
    axeTier: 'none',
    swordTier: 'none',
    hoeTier: 'none',
    enchantments: {
      pickaxe: null,
      sword: null,
      armor: null,
      mending: false,
    },
    airBubbles: 10,
    spawnMarker: {
      row: 3,
      col: 1,
      x: -3.5,
      z: 0.5,
      commemoratedBlock: null,
    },
    librarianTrade: {
      profession: 'unemployed',
      enchant: 'None (place Lectern)',
      emeraldCost: 14,
      rerolls: 0,
      locked: false,
    },
    spawnerSecured: false,
    stripMineCount: 0,
    furnace: {
      inputId: null,
      inputCount: 0,
      fuelId: null,
      fuelCount: 0,
      fuelTicksLeft: 0,
      progress: 0,
      outputId: null,
      outputCount: 0,
    },
    entities,
    checklist: {
      step1WoodAndStone: false,
      step2FoodSecured: false,
      step3ShelterAndLight: false,
      step4CaveIronMined: false,
      step5ShieldAndArmor: false,
      step6FarmBreedEnchant: false,
    },
    hasSlept: false,
    bedFallPending: false,
    lastSurvivalTip: 'Step 1: Commemorate your spawn, chop Oak Logs, craft a Table + Wood Pick, and mine 3 + 14 Cobblestone!',
  };
}

export const LIBRARIAN_TRADE_POOL: Array<{ enchant: string; cost: number }> = [
  { enchant: 'Efficiency IV', cost: 16 },
  { enchant: 'Unbreaking III', cost: 12 },
  { enchant: 'Fortune III', cost: 20 },
  { enchant: 'Silk Touch', cost: 18 },
  { enchant: 'Mending', cost: 14 },
];

export function evaluateFiftyThingsMilestones(
  inventory: Record<string, number>,
  survival: SurvivalSimState,
  placedBookshelves: number,
  hasLectern: boolean
): FiftyThingsMilestone[] {
  const ironCount = (inventory.iron_ingot ?? 0) + (inventory.raw_iron ?? 0);
  const diamondCount = inventory.diamond ?? 0;
  const obsidianCount = inventory.obsidian ?? 0;
  const totalBookshelves = placedBookshelves + (inventory.bookshelf ?? 0);
  const cobbleEquiv =
    (inventory.cobblestone ?? 0) +
    ((inventory.furnace ?? 0) > 0 ? 8 : 0) +
    (survival.axeTier !== 'none' ? 3 : 0) +
    (survival.swordTier !== 'none' ? 2 : 0) +
    (inventory.stone_shovel ? 1 : 0);

  return [
    {
      id: 'spawn_cobble_kit',
      chapter: 'Ch 1–2',
      label: 'Spawn Mark + 14 Cobble Kit',
      current: Math.min(14, cobbleEquiv),
      target: 14,
      done: Boolean(survival.spawnMarker.commemoratedBlock) || cobbleEquiv >= 14,
    },
    {
      id: 'wool_bed_food',
      chapter: 'Ch 2',
      label: '3 Wool Bed + Diving/Meat Food',
      current: Math.min(3, inventory.wool ?? 0) + ((inventory.bed ?? 0) > 0 ? 3 : 0),
      target: 3,
      done: survival.checklist.step2FoodSecured && ((inventory.wool ?? 0) >= 3 || (inventory.bed ?? 0) >= 1 || survival.hasSlept),
    },
    {
      id: 'iron_36_goal',
      chapter: 'Ch 3',
      label: '36 Iron (Tools + Armor + Bucket)',
      current: Math.min(36, ironCount + (survival.armorPoints > 0 ? 8 : 0) + (survival.shieldEquipped ? 1 : 0)),
      target: 36,
      done: ironCount >= 36 || (survival.armorPoints > 0 && (inventory.water_bucket ?? 0) >= 1 && survival.shieldEquipped),
    },
    {
      id: 'wolf_cane_explore',
      chapter: 'Ch 4',
      label: 'Sugar Cane + Tame Wolf Companion',
      current: Math.min(12, inventory.sugar_cane ?? 0),
      target: 12,
      done: (inventory.sugar_cane ?? 0) >= 6 && survival.entities.some((e) => e.kind === 'wolf' && e.tamed),
    },
    {
      id: 'diamonds_obsidian',
      chapter: 'Ch 6',
      label: '5 Diamonds & 14 Obsidian',
      current: Math.min(5, diamondCount) + Math.min(14, obsidianCount),
      target: 19,
      done: diamondCount >= 5 && obsidianCount >= 14,
    },
    {
      id: 'spawner_xp_farm',
      chapter: 'Ch 8',
      label: 'Mob Spawner XP Farm & Strip Mine',
      current: (survival.spawnerSecured ? 1 : 0) + (survival.xpLevel >= 3 ? 1 : 0),
      target: 2,
      done: survival.spawnerSecured && survival.xpLevel >= 3,
    },
    {
      id: 'bookshelf_15_lv30',
      chapter: 'Ch 7',
      label: '15 Bookshelves (Lv.30 Enchant)',
      current: Math.min(15, totalBookshelves),
      target: 15,
      done: totalBookshelves >= 15 && Boolean(survival.enchantments.pickaxe || survival.enchantments.sword),
    },
    {
      id: 'lectern_mending',
      chapter: 'Ch 9',
      label: 'Lectern Mending Villager Trade',
      current: survival.enchantments.mending ? 1 : hasLectern ? 0 : 0,
      target: 1,
      done: Boolean(survival.enchantments.mending),
    },
  ];
}

export function evaluateSurvivalChecklist(
  inventory: Record<string, number>,
  pickaxeTier: string,
  survival: SurvivalSimState,
  worldHasTorchOrBed: boolean,
  worldHasFarmOrEnchant: boolean
): SurvivalChecklistState {
  const hasWood = (inventory.oak_log ?? 0) + (inventory.planks ?? 0) >= 8;
  const hasCraft = (inventory.crafting_table ?? 0) >= 1 || pickaxeTier !== 'wood';
  const step1WoodAndStone = hasWood && hasCraft && (pickaxeTier !== 'wood' || (inventory.stone_pickaxe ?? 0) >= 1 || (inventory.cobblestone ?? 0) >= 6);

  const foodTotal =
    (inventory.cooked_beef ?? 0) +
    (inventory.cooked_cod ?? 0) +
    (inventory.bread ?? 0) +
    (inventory.raw_beef ?? 0) +
    (inventory.sweet_berries ?? 0);
  const step2FoodSecured = foodTotal >= 4 || (inventory.hay_bale ?? 0) >= 1;

  const step3ShelterAndLight =
    survival.hasSlept ||
    worldHasTorchOrBed ||
    ((inventory.torch ?? 0) >= 2 && ((inventory.door ?? 0) >= 1 || (inventory.bed ?? 0) >= 1));

  const step4CaveIronMined =
    (inventory.raw_iron ?? 0) >= 2 ||
    (inventory.iron_ingot ?? 0) >= 3 ||
    pickaxeTier === 'iron' ||
    pickaxeTier === 'diamond' ||
    pickaxeTier === 'netherite';

  const step5ShieldAndArmor =
    survival.shieldEquipped && (survival.armorPoints > 0 || survival.swordTier === 'iron' || survival.swordTier === 'diamond');

  const step6FarmBreedEnchant =
    worldHasFarmOrEnchant ||
    Boolean(survival.enchantments.pickaxe || survival.enchantments.sword || survival.enchantments.armor) ||
    survival.entities.some((e) => e.baby);

  return {
    step1WoodAndStone,
    step2FoodSecured,
    step3ShelterAndLight,
    step4CaveIronMined,
    step5ShieldAndArmor,
    step6FarmBreedEnchant,
  };
}

export function getNextSurvivalGuideHint(checklist: SurvivalChecklistState): {
  stepNumber: number;
  title: string;
  guidance: string;
} {
  if (!checklist.step1WoodAndStone) {
    return {
      stepNumber: 1,
      title: 'Step 1 · Setup Wood & Stone Tools',
      guidance: 'Chop Oak Logs, craft Planks + Crafting Table + Wooden Pickaxe, mine Stone, and upgrade to a Stone Axe & Pickaxe (save some logs!).',
    };
  }
  if (!checklist.step2FoodSecured) {
    return {
      stepNumber: 2,
      title: 'Step 2 · Secure Food Before Sunset',
      guidance: 'Hunt Cows/Sheep/Rabbits/Fish and cook meat in a Furnace, gather Sweet Berries, or harvest Village Hay Bales for Bread.',
    };
  }
  if (!checklist.step3ShelterAndLight) {
    return {
      stepNumber: 3,
      title: 'Step 3 · Shelter, Torches & Bed',
      guidance: 'Smelt spare Oak Logs into Charcoal (or mine Coal) to craft Torches, place a Door (barricade outside!), or sleep in a 3-Wool Bed.',
    };
  }
  if (!checklist.step4CaveIronMined) {
    return {
      stepNumber: 4,
      title: 'Step 4 · Cave Coal & Cream Iron Ore',
      guidance: 'Explore a cave with Torches: mine black Coal Ore & cream Iron Ore (skip Copper!). Smelt Raw Iron in a Furnace.',
    };
  }
  if (!checklist.step5ShieldAndArmor) {
    return {
      stepNumber: 5,
      title: 'Step 5 · Shield, Iron Gear & Safe Base',
      guidance: 'Craft a Shield (1 Iron + 5 Planks, hold [Q] to block 100% damage), Iron Pickaxe, Iron Sword & Iron Armor.',
    };
  }
  if (!checklist.step6FarmBreedEnchant) {
    return {
      stepNumber: 6,
      title: 'Step 6 · Water Farm, Breeding & Enchanting',
      guidance: 'Use an Iron Bucket + Stone Hoe to plant Wheat, breed two Cows/Sheep, replant Saplings, and enchant gear with Lapis + XP!',
    };
  }
  return {
    stepNumber: 7,
    title: 'Master Survivor Ready!',
    guidance: 'You conquered all 6 beginner survival pillars—now venture deeper for Diamonds or automate farms with Redstone!',
  };
}

export function consumeBestFood(
  inventory: Record<string, number>,
  survival: SurvivalSimState
): { ate: boolean; itemLabel: string; message: string } {
  if (survival.hunger >= 20 && survival.health >= 20) {
    return { ate: false, itemLabel: '', message: 'Hunger and Health are already full (20/20)!' };
  }
  for (const spec of SURVIVAL_FOOD_CATALOG) {
    const qty = inventory[spec.id] ?? 0;
    if (qty <= 0) continue;
    inventory[spec.id] = qty - 1;
    survival.hunger = Math.min(20, survival.hunger + spec.hungerRestore);
    const satGain = spec.rawWarning ? 1.2 : spec.hungerRestore * 1.2;
    survival.saturation = Math.min(survival.hunger, (survival.saturation ?? 5) + satGain);
    survival.health = Math.max(1, Math.min(20, survival.health + spec.healthBonus));
    const msg = spec.rawWarning
      ? `Ate ${spec.label} (+${spec.hungerRestore} hunger) — tip: cook meat in a Furnace for way more saturation!`
      : `Ate ${spec.label} (+${spec.hungerRestore} hunger, Sat ${survival.saturation.toFixed(1)}, Health ${survival.health}/20).`;
    return { ate: true, itemLabel: spec.label, message: msg };
  }
  return {
    ate: false,
    itemLabel: '',
    message: 'No food in inventory! Hunt animals, harvest Wheat/Berries, or smelt raw meat in the Furnace.',
  };
}

export function stepFurnaceSmelting(
  furnace: FurnaceState,
  inventory: Record<string, number>
): { smeltedItem: string | null; xpGain: number } {
  if (!furnace.inputId || furnace.inputCount <= 0) {
    furnace.progress = 0;
    return { smeltedItem: null, xpGain: 0 };
  }
  const rule = FURNACE_SMELT_RULES.find((r) => r.inputId === furnace.inputId);
  if (!rule) {
    furnace.progress = 0;
    return { smeltedItem: null, xpGain: 0 };
  }
  if (furnace.fuelTicksLeft <= 0) {
    if (furnace.fuelId && furnace.fuelCount > 0) {
      const burn = FURNACE_FUEL_TICKS[furnace.fuelId] ?? 2;
      furnace.fuelCount -= 1;
      furnace.fuelTicksLeft = burn;
      if (furnace.fuelCount <= 0) furnace.fuelId = null;
    } else {
      return { smeltedItem: null, xpGain: 0 };
    }
  }

  furnace.fuelTicksLeft = Math.max(0, furnace.fuelTicksLeft - 1);
  furnace.progress += 1;
  if (furnace.progress >= 2) {
    furnace.progress = 0;
    furnace.inputCount -= 1;
    if (furnace.inputCount <= 0) furnace.inputId = null;
    inventory[rule.outputId] = (inventory[rule.outputId] ?? 0) + 1;
    furnace.outputId = rule.outputId;
    furnace.outputCount += 1;
    return { smeltedItem: rule.outputId, xpGain: rule.xpGain };
  }
  return { smeltedItem: null, xpGain: 0 };
}

export function addXpToSurvival(survival: SurvivalSimState, amount: number): void {
  survival.xp += amount;
  survival.xpLevel = Math.floor(survival.xp / 10);
}
