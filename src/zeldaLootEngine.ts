/**
 * 3D Legend of Zelda Item-Acquisition, Inventory, Crafting, Trading & Progression Engine.
 * Covers all 20 core methods from Ocarina of Time through Tears of the Kingdom across 4 categories:
 *   1. Exploration & World Interaction (7 methods)
 *   2. Combat & Enemies (3 methods)
 *   3. NPCs, Quests & Commerce (5 methods)
 *   4. Crafting, Upgrades & Special Mechanics (5 methods)
 *
 * Pure TypeScript (zero DOM / Three.js / Node dependencies) so browser HUDs and node:test suites
 * share identical deterministic logic.
 */

import {
  GENRE_ECONOMY_PROFILES,
  createDefaultPacingConfig,
  evaluateMountUnlockStatus,
  getSlotStatWeight,
  getSlotsForMode,
  type EquipmentSlotMode,
  type GenreEconomyId,
  type MountTierId,
  type MountUnlockStatus,
} from './progressionPacingEngine';

export type LootCategoryId = 'exploration' | 'combat' | 'commerce' | 'crafting';

export type LootMethodId =
  | 'treasure_chest'
  | 'destructible_objects'
  | 'grass_and_trees'
  | 'digging_burrowing'
  | 'wildlife_harvesting'
  | 'magnetism_remote'
  | 'melt_burn_obstacles'
  | 'defeat_enemies_bosses'
  | 'steal_from_enemies'
  | 'mini_bosses_threats'
  | 'shops_merchants'
  | 'trading_sequence'
  | 'side_quests_minigames'
  | 'story_npc_gifts'
  | 'auctions_raffles'
  | 'cooking_brewing'
  | 'craft_upgrade_gear'
  | 'fuse_and_build'
  | 'shrines_trials'
  | 'scan_amiibo';

export type ZeldaGameCode = 'OoT' | 'MM' | 'WW' | 'TP' | 'SS' | 'BotW' | 'TotK';

export interface LootMethodMeta {
  id: LootMethodId;
  category: LootCategoryId;
  title: string;
  actionLabel: string;
  summary: string;
  examples: string;
  titles: ReadonlyArray<ZeldaGameCode>;
}

export interface ZeldaWeaponItem {
  id: string;
  name: string;
  baseDamage: number;
  bonusDamage: number;
  durability: number;
  maxDurability: number;
  fusedWith?: string;
  upgradeLevel: number;
}

export interface ZeldaActiveBuff {
  name: string;
  effect: string;
  potency: number;
}

export interface LootLogEntry {
  methodId: LootMethodId;
  title: string;
  detail: string;
  rewards: string[];
}

export interface ShopCatalogItem {
  id: string;
  vendor: 'Town Bazaar' | 'Potion Shop' | 'Beedle' | 'Malo Mart';
  name: string;
  costRupees: number;
  kind: 'material' | 'bottle_potion' | 'key' | 'upgrade' | 'weapon';
  materialKey?: string;
  qty?: number;
  description: string;
}

export interface CookingRecipe {
  id: string;
  name: string;
  station: 'Cooking Pot' | 'Witch Shop';
  ingredients: Record<string, number>;
  heartsRestored: number;
  buff?: ZeldaActiveBuff;
}

export interface TradeSequenceStep {
  step: number;
  npc: string;
  give: string;
  receive: string;
  note: string;
}

export interface ZeldaInventoryState {
  rupees: number;
  hearts: number;
  maxHearts: number;
  heartPieces: number;
  spiritOrbs: number;
  lightOfBlessing: number;
  smallKeys: number;
  bottles: {
    total: number;
    empty: number;
    fairy: number;
    redPotion: number;
    greenElixir: number;
  };
  quiverLevel: number;
  bombBagLevel: number;
  tradeStepIndex: number;
  storyGiftIndex: number;
  amiiboScanCount: number;
  weapons: ZeldaWeaponItem[];
  equippedWeaponId: string;
  shields: string[];
  armor: string[];
  questRelics: string[];
  runesAndTools: string[];
  materials: Record<string, number>;
  activeBuffs: ZeldaActiveBuff[];
  completedMethods: Partial<Record<LootMethodId, number>>;
  recentLog: LootLogEntry[];
  genreEconomy?: GenreEconomyId;
  slotMode?: EquipmentSlotMode;
  upgradeVsDropBias?: number;
  elapsedPlayMin?: number;
  objectiveDistanceM?: number;
  tutorialComplete?: boolean;
  regionsCleared?: number;
  factionRep?: number;
  activeMountId?: MountTierId;
  equippedSlots?: Record<string, string>;
}

export interface LootActionOutcome {
  ok: boolean;
  headline: string;
  detail: string;
  rewards: string[];
  methodId: LootMethodId;
}

export const ZELDA_CATEGORIES: ReadonlyArray<{ id: LootCategoryId; label: string; accent: string }> = [
  { id: 'exploration', label: 'Exploration & World', accent: '#34d399' },
  { id: 'combat', label: 'Combat & Enemies', accent: '#f87171' },
  { id: 'commerce', label: 'NPCs, Quests & Commerce', accent: '#fbbf24' },
  { id: 'crafting', label: 'Crafting, Upgrades & Trials', accent: '#60a5fa' },
];

export const ZELDA_LOOT_METHODS: ReadonlyArray<LootMethodMeta> = [
  // Exploration & World Interaction (7)
  {
    id: 'treasure_chest',
    category: 'exploration',
    title: 'Opening Treasure Chests',
    actionLabel: 'Open Chest',
    summary: 'Standard, locked (uses Small Key), and puzzle-locked chests yielding dungeon items, Heart Pieces, and rare gear.',
    examples: 'Standard Chest · Locked Chest · Puzzle-Locked Chest',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'destructible_objects',
    category: 'exploration',
    title: 'Breaking Destructible Objects',
    actionLabel: 'Smash Pots / Crates',
    summary: 'Smash clay pots, wooden crates, barrels, and cracked rocks for Rupees, hearts, arrows, and bombs.',
    examples: 'Pots · Crates · Barrels · Cracked Rocks',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'grass_and_trees',
    category: 'exploration',
    title: 'Cutting Grass & Trees',
    actionLabel: 'Slash Grass / Fell Tree',
    summary: 'Slash tall grass or chop down timber for consumables, fairies, wood bundles, and tree branches.',
    examples: 'Tall Grass · Oak/Cedar Trees · Fairies & Branches',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'digging_burrowing',
    category: 'exploration',
    title: 'Digging & Burrowing',
    actionLabel: 'Dig Soil Spot',
    summary: 'Use the Shovel, Iron Boots, Digging Mitts, or Wolf Senses to unearth buried Rupees, hearts, and relics.',
    examples: 'Shovel · Digging Mitts · Wolf Link Sense',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS'],
  },
  {
    id: 'wildlife_harvesting',
    category: 'exploration',
    title: 'Catching Wildlife & Harvesting',
    actionLabel: 'Harvest / Catch',
    summary: 'Bottle fairies, catch bugs and fish by hand, and forage wild mushrooms, herbs, and sky fruits.',
    examples: 'Fairies · Bugs · Fish · Mushrooms · Herbs · Fruits',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'magnetism_remote',
    category: 'exploration',
    title: 'Magnetism & Remote Manipulation',
    actionLabel: 'Pull Sunken Loot',
    summary: 'Reel in distant pickups and sunken iron chests using Hookshot, Clawshot, Boomerang, Magnesis, or Ultrahand.',
    examples: 'Hookshot · Clawshot · Boomerang · Magnesis · Ultrahand',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'melt_burn_obstacles',
    category: 'exploration',
    title: 'Melting Ice & Burning Obstacles',
    actionLabel: 'Burn Web / Melt Ice',
    summary: 'Fire arrows, lanterns, and torches clear frozen blocks and spiderwebs to expose sealed treasure caches.',
    examples: 'Fire Arrows · Lantern · Torch',
    titles: ['OoT', 'TP', 'SS', 'BotW', 'TotK'],
  },
  // Combat & Enemies (3)
  {
    id: 'defeat_enemies_bosses',
    category: 'combat',
    title: 'Defeating Enemies & Bosses',
    actionLabel: 'Defeat Monster / Boss',
    summary: 'Slain monsters drop hearts, Rupees, ammo, and parts; dungeon bosses drop Heart Containers and quest relics.',
    examples: 'Monsters · Dungeon Bosses · Heart Containers',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'steal_from_enemies',
    category: 'combat',
    title: 'Stealing from Enemies',
    actionLabel: 'Disarm / Snatch',
    summary: 'Grappling Hook, Whip, or electric disarm strips held weapons, shields, and spoils straight off foes.',
    examples: 'Grappling Hook · Whip · Electric Disarm',
    titles: ['WW', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'mini_bosses_threats',
    category: 'combat',
    title: 'Defeating Mini-Bosses & Threats',
    actionLabel: 'Slay Overworld Threat',
    summary: 'Roaming Hinoxes, Lynels, and Guardians drop high-tier armaments, Lynel horns, and ancient cores.',
    examples: 'Hinox · Lynel · Guardian',
    titles: ['BotW', 'TotK'],
  },
  // NPCs, Quests & Commerce (5)
  {
    id: 'shops_merchants',
    category: 'commerce',
    title: 'Shops & Traveling Merchants',
    actionLabel: 'Visit Bazaar / Beedle',
    summary: 'Spend Rupees at town bazaars, potion shops, Malo Mart, and Beedle for supplies, gear, and expansions.',
    examples: 'Town Bazaar · Potion Shop · Beedle · Malo Mart',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'trading_sequence',
    category: 'commerce',
    title: 'Trading Sequences',
    actionLabel: 'Advance Trade Chain',
    summary: 'Multi-step NPC item exchange ending with the legendary unbreakable Biggoron’s Sword.',
    examples: 'Pocket Egg → Odd Mushroom → Claim Check → Biggoron’s Sword',
    titles: ['OoT', 'MM', 'WW'],
  },
  {
    id: 'side_quests_minigames',
    category: 'commerce',
    title: 'Side Quests & Minigames',
    actionLabel: 'Play Minigame / Errand',
    summary: 'Archery galleries, races, fishing ponds, and errands reward Pieces of Heart, bottles, and bag upgrades.',
    examples: 'Archery Gallery · Fishing Pond · Quiver / Bomb Bag',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'story_npc_gifts',
    category: 'commerce',
    title: 'Story & NPC Gifts',
    actionLabel: 'Claim Milestone Gift',
    summary: 'Narrative milestones grant essential tools: Ocarina of Time, Wind Waker, Tunics, and Sheikah/Zonai Runes.',
    examples: 'Ocarina · Wind Waker · Zora Tunic · Runes',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'auctions_raffles',
    category: 'commerce',
    title: 'Auctions & Raffles',
    actionLabel: 'Bid / Open Raffle Chest',
    summary: 'Bid in Windfall Night Auctions or risk Rupees in the Treasure Chest Shop for rare drops and Heart Pieces.',
    examples: 'Night Auction · Treasure Chest Shop',
    titles: ['OoT', 'MM', 'WW', 'BotW'],
  },
  // Crafting, Upgrades & Special Mechanics (5)
  {
    id: 'cooking_brewing',
    category: 'crafting',
    title: 'Cooking & Potion Brewing',
    actionLabel: 'Cook / Brew',
    summary: 'Combine monster parts, insects, herbs, and mushrooms at cooking pots or witch shops for meals and buffs.',
    examples: 'Hearty Simmer · Hasty Elixir · Red Potion',
    titles: ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'craft_upgrade_gear',
    category: 'crafting',
    title: 'Crafting & Upgrading Gear',
    actionLabel: 'Upgrade Equipped Weapon',
    summary: 'Spend collected ores and monster parts at Great Fairy Fountains or the Scrap Shop to enhance gear.',
    examples: 'Great Fairy Fountain · Scrap Shop',
    titles: ['SS', 'BotW', 'TotK'],
  },
  {
    id: 'fuse_and_build',
    category: 'crafting',
    title: 'Fusing & Building',
    actionLabel: 'Fuse / Zonai Dispenser',
    summary: 'Fuse weapons with monster horns or boulders for bonus attack & durability, or dispense Zonai devices.',
    examples: 'Fuse · Ultrahand · Zonai Dispenser',
    titles: ['TotK'],
  },
  {
    id: 'shrines_trials',
    category: 'crafting',
    title: 'Shrines, Temples & Spiritual Trials',
    actionLabel: 'Complete Shrine Trial',
    summary: 'Clear spiritual trials to earn Spirit Orbs and Light of Blessing (trade 4 Orbs for +1 Heart Container).',
    examples: 'Spirit Orbs · Light of Blessing · Sacred Runes',
    titles: ['OoT', 'SS', 'BotW', 'TotK'],
  },
  {
    id: 'scan_amiibo',
    category: 'crafting',
    title: 'Scanning Amiibo',
    actionLabel: 'Tap Amiibo Figure',
    summary: 'Spawns a sky treasure chest loaded with fresh ingredients, specialty weapons, and legacy armor sets.',
    examples: 'Sky Chest · Legacy Tunic · Star Fragment',
    titles: ['TP', 'BotW', 'TotK'],
  },
];

export const SHOP_CATALOG: ReadonlyArray<ShopCatalogItem> = [
  {
    id: 'bazaar_arrows',
    vendor: 'Town Bazaar',
    name: 'Arrow Bundle (×10)',
    costRupees: 20,
    kind: 'material',
    materialKey: 'arrows',
    qty: 10,
    description: 'Standard wooden arrows for targets and switches.',
  },
  {
    id: 'bazaar_bombs',
    vendor: 'Town Bazaar',
    name: 'Bomb Pack (×5)',
    costRupees: 35,
    kind: 'material',
    materialKey: 'bombs',
    qty: 5,
    description: 'Cracks walls, boulders, and buried grottos.',
  },
  {
    id: 'potion_red',
    vendor: 'Potion Shop',
    name: 'Red Potion',
    costRupees: 30,
    kind: 'bottle_potion',
    description: 'Fills an empty bottle to restore hearts in combat.',
  },
  {
    id: 'beedle_key',
    vendor: 'Beedle',
    name: 'Dungeon Small Key',
    costRupees: 40,
    kind: 'key',
    description: 'Unlocks locked dungeon doors and locked treasure chests.',
  },
  {
    id: 'malo_shield',
    vendor: 'Malo Mart',
    name: 'Hylian Shield',
    costRupees: 80,
    kind: 'weapon',
    description: 'Sturdy steel crest shield revered across Hyrule.',
  },
];

export const COOKING_RECIPES: ReadonlyArray<CookingRecipe> = [
  {
    id: 'hearty_mushroom_skewer',
    name: 'Hearty Mushroom Skewer',
    station: 'Cooking Pot',
    ingredients: { mushroom: 1, herb: 1 },
    heartsRestored: 4,
    buff: { name: 'Hearty Vitality', effect: 'Restores +4 Hearts & fortifies resolve', potency: 2 },
  },
  {
    id: 'hasty_elixir',
    name: 'Hasty Speed Elixir',
    station: 'Witch Shop',
    ingredients: { bug: 1, monster_part: 1 },
    heartsRestored: 2,
    buff: { name: 'Hasty Stride', effect: '+25% movement & climb cadence', potency: 1 },
  },
  {
    id: 'mighty_simmer',
    name: 'Mighty Forest Simmer',
    station: 'Cooking Pot',
    ingredients: { fruit: 1, herb: 1, monster_part: 1 },
    heartsRestored: 3,
    buff: { name: 'Attack Up', effect: '+25% strike damage', potency: 2 },
  },
  {
    id: 'red_witch_tonic',
    name: 'Witch Shop Red Tonic',
    station: 'Witch Shop',
    ingredients: { herb: 2, berry: 1 },
    heartsRestored: 6,
  },
];

export const BIGGORON_TRADE_CHAIN: ReadonlyArray<TradeSequenceStep> = [
  { step: 1, npc: 'Cucco Lady', give: 'Kindness', receive: 'Pocket Egg', note: 'Hatch the egg in Kakariko Village.' },
  { step: 2, npc: 'Talon', give: 'Pocket Cucco', receive: 'Cojiro', note: 'Wake Talon and trade for the blue Cucco.' },
  { step: 3, npc: 'Grog', give: 'Cojiro', receive: 'Odd Mushroom', note: 'Delivered from the Lost Woods.' },
  { step: 4, npc: 'Potion Hag', give: 'Odd Mushroom', receive: 'Odd Potion', note: 'Brewed swiftly before it spoils.' },
  { step: 5, npc: 'Biggoron', give: 'Eyedrops', receive: 'Claim Check', note: 'Wait for the master smith to temper the blade.' },
  { step: 6, npc: 'Biggoron', give: 'Claim Check', receive: "Biggoron's Sword", note: 'Legendary two-handed blade unlocked!' },
];

export const STORY_MILESTONE_GIFTS: ReadonlyArray<{ tool: string; from: string; note: string }> = [
  { tool: 'Ocarina of Time', from: 'Princess Zelda', note: 'Unlocks time-shaping songs and temple seals.' },
  { tool: 'Wind Waker', from: 'King of Red Lions', note: 'Conducts wind currents across the Great Sea.' },
  { tool: 'Zora Tunic', from: 'King Zora', note: 'Permits effortless underwater breathing.' },
  { tool: 'Sheikah Rune Slate', from: 'Old Man', note: 'Grants Magnesis, Cryonis, Bombs, and Stasis.' },
  { tool: 'Purah Pad (Ultrahand + Fuse)', from: 'Rauru & Purah', note: 'Enables remote assembly and weapon fusing.' },
];

export const INVENTORY_STYLE_COMPARISON: ReadonlyArray<{
  aspect: string;
  classic: string;
  openWorld: string;
}> = [
  {
    aspect: 'Progression Gates',
    classic: 'Key items (Hookshot, Boomerang, Iron Boots) unlock dungeon paths permanently.',
    openWorld: 'Core runes unlocked early; shrines & exploration expand hearts, stamina, and gear.',
  },
  {
    aspect: 'Weapon Lifecycle',
    classic: 'Permanent upgrades (Kokiri → Master → Biggoron’s Sword).',
    openWorld: 'Consumable durability balanced by high drop rates, Fuse bonuses, and crafting.',
  },
  {
    aspect: 'Consumables & Recovery',
    classic: 'Bottles hold fairies, potions, and bugs; basic hearts drop in grass.',
    openWorld: 'Open cooking pot & elixir recipes grant flexible healing and timed buffs.',
  },
  {
    aspect: 'Economy & Exploration',
    classic: 'Heart Pieces, Skulltulas, and fixed town shop inventories.',
    openWorld: 'Ores, monster parts, roaming Beedle, Zonai dispensers, and Amiibo drops.',
  },
];

export const MATERIAL_LABELS: Record<string, string> = {
  arrows: 'Arrows',
  bombs: 'Bombs',
  wood: 'Wood Bundle',
  branch: 'Tree Branch',
  mushroom: 'Wild Mushroom',
  herb: 'Hyrule Herb',
  fruit: 'Sky Fruit',
  berry: 'Hearty Berry',
  bug: 'Energetic Beetle',
  fish: 'Hyrule Bass',
  monster_part: 'Monster Part',
  lynel_horn: 'Lynel Horn',
  ancient_core: 'Ancient Core',
  amber_ore: 'Amber Ore',
  zonai_charge: 'Zonai Charge',
  star_fragment: 'Star Fragment',
};

const FUSE_BONUSES: ReadonlyArray<{ material: string; label: string; dmg: number; dur: number }> = [
  { material: 'lynel_horn', label: 'Lynel Horn', dmg: 14, dur: 16 },
  { material: 'ancient_core', label: 'Ancient Core', dmg: 10, dur: 14 },
  { material: 'amber_ore', label: 'Amber Ore', dmg: 5, dur: 10 },
  { material: 'branch', label: 'Tree Branch', dmg: 2, dur: 4 },
  { material: 'monster_part', label: 'Monster Fang', dmg: 6, dur: 8 },
];

function randPick<T>(items: ReadonlyArray<T>, rng: () => number): T {
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * items.length);
  return items[idx];
}

function addMaterial(state: ZeldaInventoryState, key: string, amount: number): void {
  state.materials[key] = (state.materials[key] ?? 0) + amount;
}

function grantHeartPieces(state: ZeldaInventoryState, count: number): string[] {
  const notes: string[] = [];
  state.heartPieces += count;
  notes.push(`+${count} Piece${count === 1 ? '' : 's'} of Heart`);
  while (state.heartPieces >= 4) {
    state.heartPieces -= 4;
    state.maxHearts += 1;
    state.hearts = state.maxHearts;
    notes.push('4/4 Pieces → +1 Max Heart Container (Full Heal!)');
  }
  return notes;
}

function addLog(state: ZeldaInventoryState, entry: LootLogEntry): void {
  state.completedMethods[entry.methodId] = (state.completedMethods[entry.methodId] ?? 0) + 1;
  state.recentLog.unshift(entry);
  if (state.recentLog.length > 10) {
    state.recentLog.length = 10;
  }
}

export function createInitialZeldaInventory(): ZeldaInventoryState {
  return {
    rupees: 95,
    hearts: 4,
    maxHearts: 5,
    heartPieces: 2,
    spiritOrbs: 3,
    lightOfBlessing: 1,
    smallKeys: 1,
    bottles: {
      total: 2,
      empty: 1,
      fairy: 1,
      redPotion: 0,
      greenElixir: 0,
    },
    quiverLevel: 1,
    bombBagLevel: 1,
    tradeStepIndex: 0,
    storyGiftIndex: 0,
    amiiboScanCount: 0,
    weapons: [
      {
        id: 'w_traveler_blade',
        name: "Traveler's Sword",
        baseDamage: 12,
        bonusDamage: 0,
        durability: 18,
        maxDurability: 20,
        upgradeLevel: 0,
      },
    ],
    equippedWeaponId: 'w_traveler_blade',
    shields: ['Wooden Buckler'],
    armor: ['Hylian Tunic'],
    questRelics: [],
    runesAndTools: ['Shovel', 'Hookshot'],
    materials: {
      arrows: 10,
      bombs: 3,
      wood: 2,
      branch: 1,
      mushroom: 2,
      herb: 3,
      fruit: 2,
      berry: 1,
      bug: 2,
      fish: 1,
      monster_part: 3,
      lynel_horn: 0,
      ancient_core: 0,
      amber_ore: 2,
      zonai_charge: 1,
      star_fragment: 0,
    },
    activeBuffs: [],
    completedMethods: {},
    recentLog: [],
    genreEconomy: 'open_world_action',
    slotMode: 'unified_3',
    upgradeVsDropBias: 0.55,
    elapsedPlayMin: 18,
    objectiveDistanceM: 420,
    tutorialComplete: false,
    regionsCleared: 0,
    factionRep: 10,
    activeMountId: 'on_foot',
    equippedSlots: {
      weapon: "Traveler's Sword",
      outfit: 'Hylian Tunic',
      relic: 'Shovel',
    },
  };
}

export function cloneZeldaInventory(state: ZeldaInventoryState): ZeldaInventoryState {
  return {
    ...state,
    bottles: { ...state.bottles },
    weapons: state.weapons.map((w) => ({ ...w })),
    shields: [...state.shields],
    armor: [...state.armor],
    questRelics: [...state.questRelics],
    runesAndTools: [...state.runesAndTools],
    materials: { ...state.materials },
    activeBuffs: state.activeBuffs.map((b) => ({ ...b })),
    completedMethods: { ...state.completedMethods },
    recentLog: state.recentLog.map((e) => ({ ...e, rewards: [...e.rewards] })),
    ...(state.equippedSlots ? { equippedSlots: { ...state.equippedSlots } } : {}),
  };
}

export function setZeldaPacingConfig(
  input: ZeldaInventoryState,
  patch: {
    genreEconomy?: GenreEconomyId;
    slotMode?: EquipmentSlotMode;
    upgradeVsDropBias?: number;
    objectiveDistanceM?: number;
    tutorialComplete?: boolean;
  }
): ZeldaInventoryState {
  const state = cloneZeldaInventory(input);
  if (patch.genreEconomy) {
    state.genreEconomy = patch.genreEconomy;
    const defaults = createDefaultPacingConfig(patch.genreEconomy);
    if (!patch.slotMode) state.slotMode = defaults.slotMode;
    if (patch.upgradeVsDropBias === undefined) state.upgradeVsDropBias = defaults.upgradeVsDropBias;
  }
  if (patch.slotMode) state.slotMode = patch.slotMode;
  if (typeof patch.upgradeVsDropBias === 'number') {
    state.upgradeVsDropBias = Math.max(0, Math.min(1, patch.upgradeVsDropBias));
  }
  if (typeof patch.objectiveDistanceM === 'number') {
    state.objectiveDistanceM = Math.max(0, patch.objectiveDistanceM);
  }
  if (typeof patch.tutorialComplete === 'boolean') {
    state.tutorialComplete = patch.tutorialComplete;
  }
  const mount = evaluateZeldaPacingStatus(state).mount;
  state.activeMountId = mount.activeMount.id;
  return state;
}

export function evaluateZeldaPacingStatus(state: ZeldaInventoryState): {
  genre: GenreEconomyId;
  genreLabel: string;
  slotMode: EquipmentSlotMode;
  slotCount: number;
  slotStatWeight: number;
  upgradeVsDropBias: number;
  mount: MountUnlockStatus;
} {
  const genre: GenreEconomyId = state.genreEconomy ?? 'open_world_action';
  const profile = GENRE_ECONOMY_PROFILES[genre];
  const slotMode: EquipmentSlotMode = state.slotMode ?? profile.defaultSlotMode;
  const upgradeVsDropBias = state.upgradeVsDropBias ?? profile.defaultUpgradeVsDropBias;
  const mount = evaluateMountUnlockStatus({
    genre,
    elapsedHours: (state.elapsedPlayMin ?? 0) / 60,
    tutorialComplete: Boolean(state.tutorialComplete || state.storyGiftIndex >= 1),
    objectiveDistanceM: state.objectiveDistanceM ?? 420,
    regionsCleared: state.regionsCleared ?? state.questRelics.length,
    factionRep: state.factionRep ?? Math.min(100, state.tradeStepIndex * 18 + state.questRelics.length * 15),
  });
  return {
    genre,
    genreLabel: profile.shortLabel,
    slotMode,
    slotCount: getSlotsForMode(slotMode).length,
    slotStatWeight: getSlotStatWeight({ genre, slotMode, upgradeVsDropBias }),
    upgradeVsDropBias,
    mount,
  };
}

export function getEquippedWeapon(state: ZeldaInventoryState): ZeldaWeaponItem | null {
  return state.weapons.find((w) => w.id === state.equippedWeaponId) ?? state.weapons[0] ?? null;
}

export function getCatalogProgress(state: ZeldaInventoryState): {
  usedCount: number;
  totalMethods: number;
  completionPct: number;
} {
  const usedCount = ZELDA_LOOT_METHODS.filter((m) => (state.completedMethods[m.id] ?? 0) > 0).length;
  const totalMethods = ZELDA_LOOT_METHODS.length;
  return {
    usedCount,
    totalMethods,
    completionPct: Math.round((usedCount / totalMethods) * 100),
  };
}

export function exchangeSpiritOrbsForHeart(input: ZeldaInventoryState): {
  nextState: ZeldaInventoryState;
  outcome: LootActionOutcome;
} {
  const state = cloneZeldaInventory(input);
  if (state.spiritOrbs < 4) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        methodId: 'shrines_trials',
        headline: 'Need 4 Spirit Orbs',
        detail: `You currently have ${state.spiritOrbs}/4 Spirit Orbs. Complete another Shrine Trial first.`,
        rewards: [],
      },
    };
  }
  state.spiritOrbs -= 4;
  state.maxHearts += 1;
  state.hearts = state.maxHearts;
  const rewards = ['−4 Spirit Orbs', '+1 Heart Container (Full Heal!)'];
  return {
    nextState: state,
    outcome: {
      ok: true,
      methodId: 'shrines_trials',
      headline: 'Goddess Statue Blessing',
      detail: 'Exchanged 4 Spirit Orbs for an extra Heart Container.',
      rewards,
    },
  };
}

export function buyShopItem(
  input: ZeldaInventoryState,
  itemId: string
): { nextState: ZeldaInventoryState; outcome: LootActionOutcome } {
  const state = cloneZeldaInventory(input);
  const item = SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        methodId: 'shops_merchants',
        headline: 'Item Not Found',
        detail: `Unknown shop item "${itemId}".`,
        rewards: [],
      },
    };
  }
  if (state.rupees < item.costRupees) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        methodId: 'shops_merchants',
        headline: 'Not Enough Rupees',
        detail: `${item.name} costs ${item.costRupees} Rupees (you have ${state.rupees}).`,
        rewards: [],
      },
    };
  }
  if (item.kind === 'bottle_potion' && state.bottles.empty <= 0) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        methodId: 'shops_merchants',
        headline: 'No Empty Bottle',
        detail: 'Win an extra bottle from a side quest or free a bottled fairy first.',
        rewards: [],
      },
    };
  }

  state.rupees -= item.costRupees;
  const rewards: string[] = [`−${item.costRupees} Rupees`];
  if (item.kind === 'material' && item.materialKey) {
    addMaterial(state, item.materialKey, item.qty ?? 1);
    rewards.push(`+${item.qty ?? 1} ${MATERIAL_LABELS[item.materialKey] ?? item.materialKey}`);
  } else if (item.kind === 'bottle_potion') {
    state.bottles.empty -= 1;
    state.bottles.redPotion += 1;
    rewards.push('+1 Bottled Red Potion');
  } else if (item.kind === 'key') {
    state.smallKeys += 1;
    rewards.push('+1 Dungeon Small Key');
  } else if (item.kind === 'weapon') {
    if (!state.shields.includes(item.name)) state.shields.push(item.name);
    rewards.push(`+${item.name}`);
  }

  addLog(state, {
    methodId: 'shops_merchants',
    title: `${item.vendor}: ${item.name}`,
    detail: item.description,
    rewards,
  });
  return {
    nextState: state,
    outcome: {
      ok: true,
      methodId: 'shops_merchants',
      headline: `Purchased from ${item.vendor}`,
      detail: `Obtained ${item.name}.`,
      rewards,
    },
  };
}

export function brewRecipe(
  input: ZeldaInventoryState,
  recipeId: string
): { nextState: ZeldaInventoryState; outcome: LootActionOutcome } {
  const state = cloneZeldaInventory(input);
  const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        methodId: 'cooking_brewing',
        headline: 'Unknown Recipe',
        detail: `No cooking recipe named "${recipeId}".`,
        rewards: [],
      },
    };
  }
  for (const [key, need] of Object.entries(recipe.ingredients)) {
    if ((state.materials[key] ?? 0) < need) {
      return {
        nextState: state,
        outcome: {
          ok: false,
          methodId: 'cooking_brewing',
          headline: 'Missing Ingredients',
          detail: `Need ${need} ${MATERIAL_LABELS[key] ?? key} to brew ${recipe.name}.`,
          rewards: [],
        },
      };
    }
  }
  for (const [key, need] of Object.entries(recipe.ingredients)) {
    addMaterial(state, key, -need);
  }
  state.hearts = Math.min(state.maxHearts, state.hearts + recipe.heartsRestored);
  const rewards = [`+${recipe.heartsRestored} Hearts`, recipe.name];
  if (recipe.buff) {
    state.activeBuffs = [recipe.buff, ...state.activeBuffs.filter((b) => b.name !== recipe.buff!.name)].slice(0, 3);
    rewards.push(`Buff: ${recipe.buff.name}`);
  }
  addLog(state, {
    methodId: 'cooking_brewing',
    title: `${recipe.station}: ${recipe.name}`,
    detail: recipe.buff ? recipe.buff.effect : 'Restores vital hearts immediately.',
    rewards,
  });
  return {
    nextState: state,
    outcome: {
      ok: true,
      methodId: 'cooking_brewing',
      headline: `Crafted ${recipe.name}`,
      detail: `Prepared at the ${recipe.station}.`,
      rewards,
    },
  };
}

export function fuseEquippedWeaponWithMaterial(
  input: ZeldaInventoryState,
  materialId?: string
): { nextState: ZeldaInventoryState; outcome: LootActionOutcome } {
  const state = cloneZeldaInventory(input);
  const weapon = getEquippedWeapon(state);
  if (!weapon) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        methodId: 'fuse_and_build',
        headline: 'No Weapon Equipped',
        detail: 'Obtain a sword or weapon first before fusing.',
        rewards: [],
      },
    };
  }
  const choice = materialId
    ? FUSE_BONUSES.find((f) => f.material === materialId && (state.materials[f.material] ?? 0) > 0)
    : FUSE_BONUSES.find((f) => (state.materials[f.material] ?? 0) > 0);
  if (!choice) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        methodId: 'fuse_and_build',
        headline: 'No Fuse Material Available',
        detail: 'Gather a Lynel Horn, Ancient Core, Amber Ore, Tree Branch, or Monster Part first.',
        rewards: [],
      },
    };
  }

  addMaterial(state, choice.material, -1);
  weapon.fusedWith = choice.label;
  weapon.bonusDamage = Math.max(weapon.bonusDamage, choice.dmg);
  weapon.maxDurability += choice.dur;
  weapon.durability = weapon.maxDurability;
  const rewards = [
    `Fused ${choice.label}`,
    `Attack: ${weapon.baseDamage + weapon.bonusDamage}`,
    `Durability: ${weapon.durability}/${weapon.maxDurability}`,
  ];
  addLog(state, {
    methodId: 'fuse_and_build',
    title: `Fuse: ${weapon.name} + ${choice.label}`,
    detail: 'Combined material directly onto the equipped blade for extra attack and durability.',
    rewards,
  });
  return {
    nextState: state,
    outcome: {
      ok: true,
      methodId: 'fuse_and_build',
      headline: `Fused ${choice.label}!`,
      detail: `${weapon.name} now hits for ${weapon.baseDamage + weapon.bonusDamage} damage.`,
      rewards,
    },
  };
}

export function upgradeEquippedWeapon(input: ZeldaInventoryState): {
  nextState: ZeldaInventoryState;
  outcome: LootActionOutcome;
} {
  const state = cloneZeldaInventory(input);
  const weapon = getEquippedWeapon(state);
  if (!weapon) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        methodId: 'craft_upgrade_gear',
        headline: 'No Weapon Equipped',
        detail: 'Equip a weapon before visiting the Great Fairy Fountain / Scrap Shop.',
        rewards: [],
      },
    };
  }
  const oreNeed = 1 + weapon.upgradeLevel;
  const partNeed = 1;
  if ((state.materials.amber_ore ?? 0) < oreNeed || (state.materials.monster_part ?? 0) < partNeed) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        methodId: 'craft_upgrade_gear',
        headline: 'Insufficient Materials',
        detail: `Need ${oreNeed} Amber Ore & ${partNeed} Monster Part to forge +${weapon.upgradeLevel + 1}.`,
        rewards: [],
      },
    };
  }
  addMaterial(state, 'amber_ore', -oreNeed);
  addMaterial(state, 'monster_part', -partNeed);
  weapon.upgradeLevel += 1;
  weapon.baseDamage += 4;
  weapon.maxDurability += 6;
  weapon.durability = weapon.maxDurability;
  const rewards = [`${weapon.name} +${weapon.upgradeLevel}`, `+4 Base DMG`, `+6 Max Durability`];
  addLog(state, {
    methodId: 'craft_upgrade_gear',
    title: `Great Fairy / Scrap Shop Upgrade`,
    detail: `Reinforced ${weapon.name} using ore and monster materials.`,
    rewards,
  });
  return {
    nextState: state,
    outcome: {
      ok: true,
      methodId: 'craft_upgrade_gear',
      headline: `Upgraded to +${weapon.upgradeLevel}!`,
      detail: `${weapon.name} now has ${weapon.baseDamage + weapon.bonusDamage} total power.`,
      rewards,
    },
  };
}

export function advanceTradingSequence(input: ZeldaInventoryState): {
  nextState: ZeldaInventoryState;
  outcome: LootActionOutcome;
} {
  const state = cloneZeldaInventory(input);
  if (state.tradeStepIndex >= BIGGORON_TRADE_CHAIN.length) {
    state.rupees += 50;
    const rewards = ['+50 Rupees (Smithy Appreciation)'];
    addLog(state, {
      methodId: 'trading_sequence',
      title: 'Biggoron Trade Chain Complete',
      detail: "You already forged Biggoron's Sword!",
      rewards,
    });
    return {
      nextState: state,
      outcome: {
        ok: true,
        methodId: 'trading_sequence',
        headline: 'Trade Chain Already Complete',
        detail: 'Biggoron handed you 50 Rupees for dropping by.',
        rewards,
      },
    };
  }
  const step = BIGGORON_TRADE_CHAIN[state.tradeStepIndex];
  state.tradeStepIndex += 1;
  const rewards = [`Step ${step.step}/6: Received ${step.receive}`];
  if (step.step === BIGGORON_TRADE_CHAIN.length) {
    const swordId = 'w_biggoron_sword';
    if (!state.weapons.some((w) => w.id === swordId)) {
      state.weapons.push({
        id: swordId,
        name: "Biggoron's Sword",
        baseDamage: 32,
        bonusDamage: 0,
        durability: 60,
        maxDurability: 60,
        upgradeLevel: 0,
      });
      state.equippedWeaponId = swordId;
    }
    rewards.push("Equipped Biggoron's Sword (32 DMG!)");
  }
  addLog(state, {
    methodId: 'trading_sequence',
    title: `Trade ${step.step}/6: ${step.npc}`,
    detail: step.note,
    rewards,
  });
  return {
    nextState: state,
    outcome: {
      ok: true,
      methodId: 'trading_sequence',
      headline: `Traded with ${step.npc}`,
      detail: `${step.give} → ${step.receive}`,
      rewards,
    },
  };
}

export function executeZeldaLootAction(
  input: ZeldaInventoryState,
  methodId: LootMethodId,
  options: {
    chestVariant?: 'standard' | 'locked' | 'puzzle';
    shopItemId?: string;
    recipeId?: string;
    fuseMaterialId?: string;
    raffleBid?: number;
    rng?: () => number;
  } = {}
): { nextState: ZeldaInventoryState; outcome: LootActionOutcome } {
  const rng = options.rng ?? Math.random;

  if (methodId === 'shops_merchants') {
    return buyShopItem(input, options.shopItemId ?? SHOP_CATALOG[0].id);
  }
  if (methodId === 'cooking_brewing') {
    return brewRecipe(input, options.recipeId ?? COOKING_RECIPES[0].id);
  }
  if (methodId === 'craft_upgrade_gear') {
    return upgradeEquippedWeapon(input);
  }
  if (methodId === 'fuse_and_build') {
    if ((options.fuseMaterialId ?? '') === 'zonai') {
      const state = cloneZeldaInventory(input);
      addMaterial(state, 'zonai_charge', 2);
      const rewards = ['+2 Zonai Charge', 'Assembled Wing Glider Blueprint'];
      addLog(state, {
        methodId,
        title: 'Zonai Dispenser & Ultrahand',
        detail: 'Dispensed capsules and snapped parts into a gliding rig.',
        rewards,
      });
      return {
        nextState: state,
        outcome: { ok: true, methodId, headline: 'Zonai Device Built', detail: 'Ultrahand rig added.', rewards },
      };
    }
    return fuseEquippedWeaponWithMaterial(input, options.fuseMaterialId);
  }
  if (methodId === 'trading_sequence') {
    return advanceTradingSequence(input);
  }

  const state = cloneZeldaInventory(input);
  let headline = '';
  let detail = '';
  let rewards: string[] = [];

  switch (methodId) {
    case 'treasure_chest': {
      const variant = options.chestVariant ?? 'standard';
      if (variant === 'locked') {
        if (state.smallKeys <= 0) {
          return {
            nextState: state,
            outcome: {
              ok: false,
              methodId,
              headline: 'Chest Is Locked',
              detail: 'Requires 1 Dungeon Small Key. Buy one from Beedle or open a standard chest.',
              rewards: [],
            },
          };
        }
        state.smallKeys -= 1;
        state.rupees += 100;
        addMaterial(state, 'amber_ore', 2);
        rewards = ['−1 Small Key', '+100 Rupees', '+2 Amber Ore', ...grantHeartPieces(state, 1)];
        headline = 'Unlocked Rare Dungeon Chest';
        detail = 'Ancient tumblers popped open to reveal rare treasure.';
      } else if (variant === 'puzzle') {
        state.rupees += 50;
        state.smallKeys += 1;
        addMaterial(state, 'ancient_core', 1);
        rewards = ['+50 Rupees', '+1 Small Key', '+1 Ancient Core'];
        headline = 'Solved Puzzle Chest Seal';
        detail = 'The glowing seal dissolved with the classic chime.';
      } else {
        state.rupees += 30;
        addMaterial(state, 'arrows', 5);
        addMaterial(state, 'amber_ore', 1);
        rewards = ['+30 Rupees', '+5 Arrows', '+1 Amber Ore'];
        headline = 'Opened Treasure Chest';
        detail = 'Found dungeon supplies inside a sturdy oak chest.';
      }
      break;
    }
    case 'destructible_objects': {
      const obj = randPick(['Clay Pot', 'Wooden Crate', 'Ship Barrel', 'Cracked Rock'], rng);
      const rupeeAmt = 5 + Math.floor(rng() * 16);
      state.rupees += rupeeAmt;
      rewards.push(`+${rupeeAmt} Rupees`);
      if (obj === 'Cracked Rock') {
        addMaterial(state, 'amber_ore', 1);
        rewards.push('+1 Amber Ore');
      } else if (obj === 'Wooden Crate') {
        addMaterial(state, 'arrows', 5);
        rewards.push('+5 Arrows');
      } else if (obj === 'Ship Barrel') {
        addMaterial(state, 'bombs', 2);
        rewards.push('+2 Bombs');
      } else {
        state.hearts = Math.min(state.maxHearts, state.hearts + 1);
        rewards.push('+1 Heart');
      }
      headline = `Smashed ${obj}`;
      detail = 'Debris burst apart revealing handy field supplies.';
      break;
    }
    case 'grass_and_trees': {
      const cutTree = rng() >= 0.45;
      if (cutTree) {
        addMaterial(state, 'wood', 2);
        addMaterial(state, 'branch', 1);
        addMaterial(state, 'fruit', 1);
        rewards = ['+2 Wood Bundle', '+1 Tree Branch', '+1 Sky Fruit'];
        headline = 'Felled Timber Tree';
        detail = 'Harvested firewood, a climbable branch, and fresh fruit.';
      } else {
        state.rupees += 10;
        if (state.bottles.empty > 0) {
          state.bottles.empty -= 1;
          state.bottles.fairy += 1;
          rewards = ['+10 Rupees', 'Bottled 1 Fairy!'];
        } else {
          state.hearts = Math.min(state.maxHearts, state.hearts + 1);
          rewards = ['+10 Rupees', '+1 Recovery Heart'];
        }
        headline = 'Slashed Tall Grass';
        detail = 'A bright flutter jumped straight out of the blades.';
      }
      break;
    }
    case 'digging_burrowing': {
      const tool = randPick(['Shovel', 'Digging Mitts', 'Iron Boots', 'Wolf Link Sense'], rng);
      const rupeeAmt = 20 + Math.floor(rng() * 31);
      state.rupees += rupeeAmt;
      addMaterial(state, 'amber_ore', 1);
      rewards = [`+${rupeeAmt} Buried Rupees`, '+1 Amber Ore'];
      if (rng() > 0.6) rewards.push(...grantHeartPieces(state, 1));
      headline = `Dug Up Treasure (${tool})`;
      detail = 'Uncovered glinting loot buried beneath soft earth.';
      break;
    }
    case 'wildlife_harvesting': {
      const pick = randPick(['mushroom', 'herb', 'fruit', 'bug', 'fish'], rng);
      addMaterial(state, pick, 2);
      rewards = [`+2 ${MATERIAL_LABELS[pick]}`];
      if (pick === 'bug' && state.bottles.empty > 0) {
        state.bottles.empty -= 1;
        state.bottles.fairy += 1;
        rewards.push('Captured Bonus Fairy in Bottle!');
      }
      headline = `Harvested ${MATERIAL_LABELS[pick]}`;
      detail = 'Gathered fresh wildlife & botanical ingredients from the wilds.';
      break;
    }
    case 'magnetism_remote': {
      const tool = randPick(['Hookshot', 'Clawshot', 'Boomerang', 'Magnesis', 'Ultrahand'], rng);
      state.rupees += 35;
      addMaterial(state, 'ancient_core', 1);
      rewards = ['+35 Rupees', '+1 Ancient Core (Sunken Chest)'];
      headline = `Pulled Loot via ${tool}`;
      detail = 'Dragged a distant metallic chest straight to shore.';
      break;
    }
    case 'melt_burn_obstacles': {
      const tool = randPick(['Fire Arrow', 'Lantern', 'Torch'], rng);
      state.rupees += 25;
      addMaterial(state, 'amber_ore', 1);
      addMaterial(state, 'berry', 2);
      rewards = ['+25 Rupees', '+1 Amber Ore', '+2 Hearty Berry'];
      headline = `Cleared Obstacle with ${tool}`;
      detail = 'Melted solid ice / burned thick cobwebs to expose a secret cache.';
      break;
    }
    case 'defeat_enemies_bosses': {
      const isBoss = rng() > 0.68;
      if (isBoss) {
        state.maxHearts += 1;
        state.hearts = state.maxHearts;
        const relic = `Medallion #${state.questRelics.length + 1}`;
        state.questRelics.push(relic);
        addMaterial(state, 'monster_part', 3);
        rewards = ['+1 Full Heart Container!', `+Quest Relic: ${relic}`, '+3 Monster Parts'];
        headline = 'Dungeon Boss Defeated!';
        detail = 'The temple guardian vanished, leaving a glowing Heart Container.';
      } else {
        state.rupees += 18;
        addMaterial(state, 'monster_part', 2);
        addMaterial(state, 'arrows', 5);
        rewards = ['+18 Rupees', '+2 Monster Parts', '+5 Arrows'];
        headline = 'Defeated Monster Patrol';
        detail = 'Collected Rupees, arrows, and spoils from the fallen foes.';
      }
      break;
    }
    case 'steal_from_enemies': {
      const tool = randPick(['Grappling Hook', 'Whip', 'Electric Disarm'], rng);
      addMaterial(state, 'monster_part', 2);
      const id = `w_stolen_${state.weapons.length + 1}`;
      state.weapons.push({
        id,
        name: 'Royal Broadsword',
        baseDamage: 20,
        bonusDamage: 0,
        durability: 22,
        maxDurability: 22,
        upgradeLevel: 0,
      });
      rewards = [`Disarmed via ${tool}`, '+2 Monster Parts', '+Royal Broadsword (20 DMG)'];
      headline = `Snatched Spoils (${tool})`;
      detail = 'Yank! Knocked an enemy’s held weapon right into your pack.';
      break;
    }
    case 'mini_bosses_threats': {
      const foe = randPick(['Hinox', 'Silver Lynel', 'Guardian Stalker'], rng);
      state.rupees += 60;
      addMaterial(state, 'lynel_horn', foe === 'Silver Lynel' ? 2 : 1);
      addMaterial(state, 'ancient_core', foe === 'Guardian Stalker' ? 2 : 1);
      rewards = [
        '+60 Rupees',
        `+${foe === 'Silver Lynel' ? 2 : 1} Lynel Horn`,
        `+${foe === 'Guardian Stalker' ? 2 : 1} Ancient Core`,
      ];
      headline = `Toppled ${foe}!`;
      detail = 'Overworld threat felled — recovered high-tier parts and ancient tech.';
      break;
    }
    case 'side_quests_minigames': {
      const event = randPick(['Archery Gallery', 'Cucco Race', 'Fishing Pond', 'Town Errand'], rng);
      if (event === 'Archery Gallery') {
        state.quiverLevel += 1;
        addMaterial(state, 'arrows', 15);
        rewards = [`Quiver Lv.${state.quiverLevel}`, '+15 Arrows'];
      } else if (event === 'Cucco Race') {
        state.bombBagLevel += 1;
        addMaterial(state, 'bombs', 10);
        rewards = [`Bomb Bag Lv.${state.bombBagLevel}`, '+10 Bombs'];
      } else if (event === 'Fishing Pond') {
        state.bottles.total += 1;
        state.bottles.empty += 1;
        rewards = ['+1 Extra Empty Bottle!'];
      } else {
        rewards = grantHeartPieces(state, 1);
      }
      headline = `Cleared ${event}`;
      detail = 'Beat the challenge target and claimed the prize.';
      break;
    }
    case 'story_npc_gifts': {
      if (state.storyGiftIndex < STORY_MILESTONE_GIFTS.length) {
        const gift = STORY_MILESTONE_GIFTS[state.storyGiftIndex];
        state.storyGiftIndex += 1;
        if (!state.runesAndTools.includes(gift.tool)) state.runesAndTools.push(gift.tool);
        rewards = [`+${gift.tool}`];
        headline = `Gift from ${gift.from}`;
        detail = gift.note;
      } else {
        state.rupees += 50;
        rewards = ['+50 Rupees (Royal Stipend)'];
        headline = 'All Key Milestone Gifts Claimed';
        detail = 'Zelda thanked you with a pouch of Rupees.';
      }
      break;
    }
    case 'auctions_raffles': {
      const bid = Math.max(10, Math.min(state.rupees, options.raffleBid ?? 20));
      if (state.rupees < 10) {
        return {
          nextState: state,
          outcome: {
            ok: false,
            methodId,
            headline: 'Need at least 10 Rupees',
            detail: 'Break pots or cut grass before entering the Auction / Treasure Chest Shop.',
            rewards: [],
          },
        };
      }
      state.rupees -= bid;
      const win = rng() >= 0.35;
      if (win) {
        const payout = bid * 2;
        state.rupees += payout;
        rewards = [`−${bid} Bid`, `+${payout} Rupees Won!`, ...grantHeartPieces(state, 1)];
        headline = 'Won Night Auction / Chest Raffle!';
        detail = 'Crowd cheered as you claimed the grand prize chest.';
      } else {
        state.rupees += 1;
        rewards = [`−${bid} Bid`, '+1 Green Rupee (Consolation)'];
        headline = 'Treasure Chest Shop Miss';
        detail = 'Try another chest on the next round!';
      }
      break;
    }
    case 'shrines_trials': {
      state.spiritOrbs += 1;
      state.lightOfBlessing += 1;
      rewards = [`+1 Spirit Orb (${state.spiritOrbs}/4)`, `+1 Light of Blessing`];
      headline = 'Shrine Trial Completed';
      detail = 'Collect 4 Spirit Orbs to claim a full Heart Container.';
      break;
    }
    case 'scan_amiibo': {
      state.amiiboScanCount += 1;
      addMaterial(state, 'star_fragment', 1);
      addMaterial(state, 'fruit', 2);
      const legacy = randPick(['Hero of Time Cap', 'Twilight Tunic', 'Fierce Deity Mask'], rng);
      if (!state.armor.includes(legacy)) state.armor.push(legacy);
      rewards = ['+1 Star Fragment', '+2 Sky Fruit', `+Legacy Gear: ${legacy}`];
      headline = `Amiibo Sky Chest #${state.amiiboScanCount}`;
      detail = 'A shimmering chest tumbled down from above.';
      break;
    }
  }

  // Advance deterministic pacing clock based on acquisition category
  const timeDeltaMin =
    methodId === 'shrines_trials' || methodId === 'mini_bosses_threats'
      ? 24
      : methodId === 'defeat_enemies_bosses' || methodId === 'treasure_chest' || methodId === 'story_npc_gifts'
        ? 14
        : 2;
  state.elapsedPlayMin = (state.elapsedPlayMin ?? 0) + timeDeltaMin;
  if (methodId === 'story_npc_gifts') state.tutorialComplete = true;
  if (methodId === 'shrines_trials' || methodId === 'mini_bosses_threats') {
    state.objectiveDistanceM = (state.objectiveDistanceM ?? 420) + 180;
    state.factionRep = Math.min(100, (state.factionRep ?? 10) + 8);
  }
  const prevMount = state.activeMountId ?? 'on_foot';
  const mountStatus = evaluateZeldaPacingStatus(state).mount;
  state.activeMountId = mountStatus.activeMount.id;
  if (mountStatus.activeMount.id !== prevMount && mountStatus.activeMount.id !== 'on_foot') {
    rewards.push(`Mount Unlocked: ${mountStatus.activeMount.label} (${mountStatus.activeMount.speedMult}×)`);
  }

  addLog(state, { methodId, title: headline, detail, rewards });
  return {
    nextState: state,
    outcome: { ok: true, methodId, headline, detail, rewards },
  };
}
