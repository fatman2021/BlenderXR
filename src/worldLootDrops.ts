/**
 * Pure organic world-loot acquisition logic wired directly into Redstone Lab's
 * real survival inventory, health, hunger, XP, and quest/milestone checklist.
 * Zero DOM or Three.js dependencies.
 */

import { addXpToSurvival, evaluateSurvivalChecklist } from './minecraftSurvivalGuide';
import type { MinecraftWorldState } from './minecraftSimulator';
import {
  CHARACTER_BUILDS,
  ECOSYSTEM_WEATHER_MODS,
  OPEN_ZONE_APPROACHES,
  cycleCharacterBuild,
  cycleCompanionPacing,
  evaluateCombatSynergy,
  resolveBossPhase,
  toggleParallelReality,
} from './aaaSystemsEngine';
import {
  classifyWorldLootPacingTier,
  resolvePacingDropOutcome,
  type PacingDropDecision,
  type PacingTierKind,
  type ProgressionPacingConfig,
} from './progressionPacingEngine';

export type WorldLootRealm = 'overworld' | 'underworld';

export type WorldLootKind =
  | 'standard_chest'
  | 'locked_chest'
  | 'puzzle_chest'
  | 'clay_pot'
  | 'wooden_crate'
  | 'supply_barrel'
  | 'tall_grass'
  | 'wild_mushroom'
  | 'dig_spot'
  | 'ice_cache'
  | 'campfire_pot'
  | 'shrine_relic'
  | 'traveling_cart'
  | 'forge_anvil'
  | 'trade_post'
  | 'overkill_drop'
  | 'steal_cache'
  | 'bribe_tribute'
  | 'distill_node'
  | 'magic_urn'
  | 'mimic_chest'
  | 'albhed_chest'
  | 'destruction_sphere'
  | 'field_primer'
  | 'airship_beacon'
  | 'npc_gift'
  | 'merchant_patron'
  | 'arena_conquest'
  | 'lightning_rod'
  | 'butterfly_cluster'
  | 'cactuar_totem'
  | 'aeon_duel_pedestal'
  | 'ore_vein'
  | 'sunken_chest'
  | 'goddess_cube'
  | 'korok_pinwheel'
  | 'boss_reliquary'
  | 'bargainer_statue'
  | 'auction_block'
  | 'great_fairy'
  | 'mail_postbox'
  | 'archery_target'
  | 'zonai_dispenser'
  | 'legacy_bottle'
  | 'jecht_sphere'
  | 'village_hound'
  | 'blitz_trophy'
  | 'chocobo_gate'
  | 'omega_chest'
  | 'wantz_pack'
  | 'campaign_card'
  | 'blitz_hourglass'
  | 'titan_obelisk'
  | 'crypt_brazier'
  | 'mystery_wheel'
  | 'guild_ledger'
  | 'synthesis_crucible'
  | 'gem_converter'
  | 'salvage_grinder'
  | 'ancient_tree'
  | 'mineral_cart'
  | 'bounty_board'
  | 'erebus_rift'
  | 'zodiac_altar'
  | 'eternal_spire'
  | 'elemental_shrine'
  | 'twilight_banner'
  | 'angel_tavern'
  | 'gemology_board'
  | 'alchemy_alembic'
  | 'angel_quiz'
  | 'tycoon_vault'
  | 'prismatic_wheel'
  | 'djinni_lamp'
  | 'suspicious_sand'
  | 'fishing_pier'
  | 'bee_nest'
  | 'composter_bin'
  | 'brewing_stand'
  | 'smithing_table'
  | 'stonecutter_saw'
  | 'piglin_barter'
  | 'trial_spawner'
  | 'dripstone_cauldron'
  | 'sniffer_nest'
  | 'item_display'
  | 'marketplace_rack'
  | 'free_ugc_plinth'
  | 'promo_terminal'
  | 'event_hub_gate'
  | 'hunt_badge_stand'
  | 'timed_gift_box'
  | 'ugc_prize_wheel'
  | 'gift_card_stand'
  | 'limited_trader'
  | 'ugc_studio_desk'
  | 'egg_hatchery'
  | 'login_streak_clock'
  | 'stealth_barrel'
  | 'disguise_wardrobe'
  | 'signal_jammer'
  | 'weather_vane'
  | 'parry_dummy'
  | 'oil_brazier'
  | 'boss_totem'
  | 'reality_rift'
  | 'loadout_rack'
  | 'companion_horn'
  | 'accessibility_bell'
  | 'season_monolith';

export interface WorldLootMeta {
  prompt: string;
  actionVerb: string;
  respawnSec: number | null;
  colorHex: string;
}

export const WORLD_LOOT_META: Record<WorldLootKind, WorldLootMeta> = {
  standard_chest: { prompt: 'Open Chest', actionVerb: 'Opened', respawnSec: 28, colorHex: '#fbbf24' },
  locked_chest: { prompt: 'Unlock Chest (1 Trial Key)', actionVerb: 'Unlocked', respawnSec: null, colorHex: '#f59e0b' },
  puzzle_chest: { prompt: 'Solve Relic Chest', actionVerb: 'Solved', respawnSec: 40, colorHex: '#38bdf8' },
  clay_pot: { prompt: 'Smash Pot', actionVerb: 'Smashed', respawnSec: 12, colorHex: '#fb923c' },
  wooden_crate: { prompt: 'Break Crate', actionVerb: 'Broke', respawnSec: 14, colorHex: '#d97706' },
  supply_barrel: { prompt: 'Crack Barrel', actionVerb: 'Cracked', respawnSec: 16, colorHex: '#f59e0b' },
  tall_grass: { prompt: 'Harvest Grass & Herbs', actionVerb: 'Harvested', respawnSec: 10, colorHex: '#34d399' },
  wild_mushroom: { prompt: 'Pick Wild Mushrooms', actionVerb: 'Picked', respawnSec: 14, colorHex: '#f472b6' },
  dig_spot: { prompt: 'Dig Loose Soil', actionVerb: 'Dug', respawnSec: 18, colorHex: '#fde047' },
  ice_cache: { prompt: 'Melt Frozen Cache', actionVerb: 'Melted', respawnSec: 22, colorHex: '#7dd3fc' },
  campfire_pot: { prompt: 'Cook Meal / Stew', actionVerb: 'Cooked', respawnSec: null, colorHex: '#4ade80' },
  shrine_relic: { prompt: 'Commune with Shrine', actionVerb: 'Blessed', respawnSec: 30, colorHex: '#60a5fa' },
  traveling_cart: { prompt: 'Barter Supplies (3 Emerald)', actionVerb: 'Bartered', respawnSec: null, colorHex: '#34d399' },
  forge_anvil: { prompt: 'Forge / Refine Gear', actionVerb: 'Forged', respawnSec: null, colorHex: '#fb7185' },
  trade_post: { prompt: 'Trade Chain Exchange', actionVerb: 'Traded', respawnSec: null, colorHex: '#facc15' },
  overkill_drop: { prompt: 'Overkill Spoils (2× Drop)', actionVerb: 'Claimed', respawnSec: 24, colorHex: '#fb7185' },
  steal_cache: { prompt: 'Steal / Mug Rare Goods', actionVerb: 'Stole', respawnSec: 18, colorHex: '#c084fc' },
  bribe_tribute: { prompt: 'Bribe Tribute (4 Emerald)', actionVerb: 'Bribed', respawnSec: 22, colorHex: '#fbbf24' },
  distill_node: { prompt: 'Distill Sphere Materials', actionVerb: 'Distilled', respawnSec: 16, colorHex: '#f87171' },
  magic_urn: { prompt: 'Tap Magic Urn Eye', actionVerb: 'Tapped', respawnSec: 20, colorHex: '#a855f7' },
  mimic_chest: { prompt: 'Steal Omega Chest (Mimic?)', actionVerb: 'Opened', respawnSec: 26, colorHex: '#38bdf8' },
  albhed_chest: { prompt: 'Decode Al Bhed Chest', actionVerb: 'Decoded', respawnSec: 32, colorHex: '#22d3ee' },
  destruction_sphere: { prompt: 'Channel Destruction Sphere', actionVerb: 'Channeled', respawnSec: 36, colorHex: '#a78bfa' },
  field_primer: { prompt: 'Collect Field Primer / Sphere', actionVerb: 'Collected', respawnSec: 30, colorHex: '#34d399' },
  airship_beacon: { prompt: 'Scan Hidden Coordinates', actionVerb: 'Scanned', respawnSec: 38, colorHex: '#60a5fa' },
  npc_gift: { prompt: 'Accept Pilgrim Gift', actionVerb: 'Accepted', respawnSec: 35, colorHex: '#4ade80' },
  merchant_patron: { prompt: 'Sponsor Merchant (2 Emerald)', actionVerb: 'Sponsored', respawnSec: 18, colorHex: '#f59e0b' },
  arena_conquest: { prompt: 'Claim Conquest Bounty', actionVerb: 'Conquered', respawnSec: 34, colorHex: '#fb923c' },
  lightning_rod: { prompt: 'Dodge Lightning Bolt', actionVerb: 'Dodged', respawnSec: 14, colorHex: '#fde047' },
  butterfly_cluster: { prompt: 'Catch Blue Butterflies', actionVerb: 'Caught', respawnSec: 18, colorHex: '#38bdf8' },
  cactuar_totem: { prompt: 'Inspect Cactuar Stone', actionVerb: 'Solved', respawnSec: 28, colorHex: '#4ade80' },
  aeon_duel_pedestal: { prompt: 'Challenge Aeon Seal', actionVerb: 'Defeated', respawnSec: 42, colorHex: '#f43f5e' },
  ore_vein: { prompt: 'Mine Ore Deposit', actionVerb: 'Mined', respawnSec: 16, colorHex: '#f59e0b' },
  sunken_chest: { prompt: 'Salvage Sunken Chest', actionVerb: 'Salvaged', respawnSec: 26, colorHex: '#2dd4bf' },
  goddess_cube: { prompt: 'Strike Goddess Cube', actionVerb: 'Awakened', respawnSec: 30, colorHex: '#93c5fd' },
  korok_pinwheel: { prompt: 'Inspect Hidden Pinwheel', actionVerb: 'Found', respawnSec: 24, colorHex: '#4ade80' },
  boss_reliquary: { prompt: 'Claim Boss Reliquary', actionVerb: 'Claimed', respawnSec: 45, colorHex: '#f43f5e' },
  bargainer_statue: { prompt: 'Trade Dark Goods (2 Redstone)', actionVerb: 'Bargained', respawnSec: 20, colorHex: '#c084fc' },
  auction_block: { prompt: 'Bid at Auction (3 Emerald)', actionVerb: 'Won', respawnSec: 24, colorHex: '#fbbf24' },
  great_fairy: { prompt: 'Offer to Fairy Fountain (3 Emerald)', actionVerb: 'Blessed', respawnSec: 28, colorHex: '#f472b6' },
  mail_postbox: { prompt: 'Check Postbox Mail', actionVerb: 'Collected', respawnSec: 22, colorHex: '#fb923c' },
  archery_target: { prompt: 'Hit Target Prize', actionVerb: 'Scored', respawnSec: 18, colorHex: '#f87171' },
  zonai_dispenser: { prompt: 'Dispense Parts (2 Redstone)', actionVerb: 'Dispensed', respawnSec: 14, colorHex: '#2dd4bf' },
  legacy_bottle: { prompt: 'Open Drift Bottle / Relic', actionVerb: 'Opened', respawnSec: 28, colorHex: '#60a5fa' },
  jecht_sphere: { prompt: 'Inspect Jecht Sphere', actionVerb: 'Viewed', respawnSec: 32, colorHex: '#60a5fa' },
  village_hound: { prompt: 'Pet Village Hound', actionVerb: 'Befriended', respawnSec: 22, colorHex: '#fbbf24' },
  blitz_trophy: { prompt: 'Claim Blitzball Prize', actionVerb: 'Won', respawnSec: 34, colorHex: '#38bdf8' },
  chocobo_gate: { prompt: 'Run Chocobo Gate Trial', actionVerb: 'Cleared', respawnSec: 28, colorHex: '#fde047' },
  omega_chest: { prompt: 'Open Omega Ruins Chest (12-RNG)', actionVerb: 'Opened', respawnSec: 22, colorHex: '#818cf8' },
  wantz_pack: { prompt: 'Buy 4-Slot Kit (3 Emerald)', actionVerb: 'Acquired', respawnSec: 24, colorHex: '#fb923c' },
  campaign_card: { prompt: 'Flip Campaign Loot Card', actionVerb: 'Drew', respawnSec: 24, colorHex: '#c084fc' },
  blitz_hourglass: { prompt: 'Blitz Campaign (2 Hunger)', actionVerb: 'Blitzed', respawnSec: 18, colorHex: '#fbbf24' },
  titan_obelisk: { prompt: 'Claim Nightmare Raid Drop', actionVerb: 'Claimed', respawnSec: 40, colorHex: '#f43f5e' },
  crypt_brazier: { prompt: 'Clear Catacomb Floor', actionVerb: 'Cleared', respawnSec: 26, colorHex: '#fb923c' },
  mystery_wheel: { prompt: 'Refresh Mystery Bargain (2 Emerald)', actionVerb: 'Bought', respawnSec: 20, colorHex: '#38bdf8' },
  guild_ledger: { prompt: 'Redeem Guild Tribute (2 Gold)', actionVerb: 'Redeemed', respawnSec: 22, colorHex: '#facc15' },
  synthesis_crucible: { prompt: 'Merge / Fuse Gems & Ore', actionVerb: 'Fused', respawnSec: null, colorHex: '#a78bfa' },
  gem_converter: { prompt: 'Transmute Gem Type', actionVerb: 'Converted', respawnSec: null, colorHex: '#2dd4bf' },
  salvage_grinder: { prompt: 'Salvage Surplus Stone / Gear', actionVerb: 'Salvaged', respawnSec: null, colorHex: '#94a3b8' },
  ancient_tree: { prompt: 'Energize Tree of Ancients', actionVerb: 'Harvested', respawnSec: 26, colorHex: '#4ade80' },
  mineral_cart: { prompt: 'Loot Battleground Cart', actionVerb: 'Collected', respawnSec: 22, colorHex: '#f59e0b' },
  bounty_board: { prompt: 'Claim Bounty Quest Pack', actionVerb: 'Claimed', respawnSec: 30, colorHex: '#60a5fa' },
  erebus_rift: { prompt: 'Clear Erebus Rift', actionVerb: 'Cleared', respawnSec: 28, colorHex: '#a855f7' },
  zodiac_altar: { prompt: 'Challenge Zodiac Constellation', actionVerb: 'Conquered', respawnSec: 34, colorHex: '#93c5fd' },
  eternal_spire: { prompt: 'Ascend Eternal Spire', actionVerb: 'Climbed', respawnSec: 24, colorHex: '#38bdf8' },
  elemental_shrine: { prompt: 'Harvest Elemental Zone', actionVerb: 'Channeled', respawnSec: 26, colorHex: '#2dd4bf' },
  twilight_banner: { prompt: 'Claim Twilight Clash Honor', actionVerb: 'Claimed', respawnSec: 28, colorHex: '#fb7185' },
  angel_tavern: { prompt: 'Recruit at Tavern (3 Emerald)', actionVerb: 'Recruited', respawnSec: 26, colorHex: '#fbbf24' },
  gemology_board: { prompt: 'Play Gemology Match', actionVerb: 'Matched', respawnSec: 18, colorHex: '#f472b6' },
  alchemy_alembic: { prompt: 'Run Daily Alchemy', actionVerb: 'Transmuted', respawnSec: 20, colorHex: '#facc15' },
  angel_quiz: { prompt: 'Answer Angel Quiz', actionVerb: 'Solved', respawnSec: 24, colorHex: '#60a5fa' },
  tycoon_vault: { prompt: 'Claim Tycoon Milestone', actionVerb: 'Claimed', respawnSec: 32, colorHex: '#fbbf24' },
  prismatic_wheel: { prompt: 'Spin Prismatic Wheel', actionVerb: 'Spun', respawnSec: 20, colorHex: '#c084fc' },
  djinni_lamp: { prompt: 'Rub Djinni Lamp', actionVerb: 'Summoned', respawnSec: 28, colorHex: '#fde047' },
  suspicious_sand: { prompt: 'Brush Suspicious Sand', actionVerb: 'Excavated', respawnSec: 20, colorHex: '#fde047' },
  fishing_pier: { prompt: 'Cast Fishing Rod', actionVerb: 'Caught', respawnSec: 18, colorHex: '#38bdf8' },
  bee_nest: { prompt: 'Harvest Honey Nest', actionVerb: 'Harvested', respawnSec: 22, colorHex: '#f59e0b' },
  composter_bin: { prompt: 'Compost Plants → Bone Meal', actionVerb: 'Composted', respawnSec: null, colorHex: '#84cc16' },
  brewing_stand: { prompt: 'Brew Restorative Tonic', actionVerb: 'Brewed', respawnSec: null, colorHex: '#f472b6' },
  smithing_table: { prompt: 'Smith / Upgrade Gear', actionVerb: 'Smithed', respawnSec: null, colorHex: '#94a3b8' },
  stonecutter_saw: { prompt: 'Cut Stone / Bricks', actionVerb: 'Cut', respawnSec: null, colorHex: '#cbd5e1' },
  piglin_barter: { prompt: 'Barter with Piglin (1 Gold)', actionVerb: 'Bartered', respawnSec: 14, colorHex: '#fbbf24' },
  trial_spawner: { prompt: 'Trigger Trial Spawner', actionVerb: 'Cleared', respawnSec: 30, colorHex: '#2dd4bf' },
  dripstone_cauldron: { prompt: 'Collect Cauldron Yield', actionVerb: 'Collected', respawnSec: 20, colorHex: '#fb923c' },
  sniffer_nest: { prompt: 'Gather Shed Seeds & Gifts', actionVerb: 'Gathered', respawnSec: 22, colorHex: '#4ade80' },
  item_display: { prompt: 'Take Framed Display Relic', actionVerb: 'Retrieved', respawnSec: 28, colorHex: '#60a5fa' },
  marketplace_rack: { prompt: 'Buy Marketplace Gear (2 Emerald)', actionVerb: 'Purchased', respawnSec: 18, colorHex: '#38bdf8' },
  free_ugc_plinth: { prompt: 'Claim Free UGC Item', actionVerb: 'Claimed', respawnSec: 20, colorHex: '#4ade80' },
  promo_terminal: { prompt: 'Redeem Promo Code', actionVerb: 'Redeemed', respawnSec: 24, colorHex: '#a78bfa' },
  event_hub_gate: { prompt: 'Visit Code Hub Gate', actionVerb: 'Unlocked', respawnSec: 26, colorHex: '#2dd4bf' },
  hunt_badge_stand: { prompt: 'Claim Event Badge Reward', actionVerb: 'Earned', respawnSec: 30, colorHex: '#fbbf24' },
  timed_gift_box: { prompt: 'Unwrap Mystery Gift Box', actionVerb: 'Unwrapped', respawnSec: 24, colorHex: '#f472b6' },
  ugc_prize_wheel: { prompt: 'Spin UGC Limited Wheel', actionVerb: 'Spun', respawnSec: 22, colorHex: '#c084fc' },
  gift_card_stand: { prompt: 'Claim Rewards Card Pack', actionVerb: 'Claimed', respawnSec: 28, colorHex: '#fb923c' },
  limited_trader: { prompt: 'Swap Limited Goods (2 Gold/Iron)', actionVerb: 'Traded', respawnSec: null, colorHex: '#facc15' },
  ugc_studio_desk: { prompt: 'Craft & Upload UGC Item', actionVerb: 'Created', respawnSec: null, colorHex: '#60a5fa' },
  egg_hatchery: { prompt: 'Hatch Mystery Egg', actionVerb: 'Hatched', respawnSec: 20, colorHex: '#fde047' },
  login_streak_clock: { prompt: 'Claim Streak & AFK Bonus', actionVerb: 'Collected', respawnSec: 18, colorHex: '#34d399' },
  stealth_barrel: { prompt: 'Duck into Shadow Cover', actionVerb: 'Ambushed', respawnSec: 16, colorHex: '#64748b' },
  disguise_wardrobe: { prompt: 'Don Social Disguise', actionVerb: 'Disguised', respawnSec: 24, colorHex: '#a78bfa' },
  signal_jammer: { prompt: 'Pulse Alert Jammer', actionVerb: 'Jammed', respawnSec: 20, colorHex: '#38bdf8' },
  weather_vane: { prompt: 'Read Dynamic Ecosystem', actionVerb: 'Attuned', respawnSec: 22, colorHex: '#7dd3fc' },
  parry_dummy: { prompt: 'Practice Melee Synergy', actionVerb: 'Sparred', respawnSec: 14, colorHex: '#fb923c' },
  oil_brazier: { prompt: 'Trigger Oil + Fire Combo', actionVerb: 'Ignited', respawnSec: 18, colorHex: '#f97316' },
  boss_totem: { prompt: 'Challenge Multi-Phase Boss', actionVerb: 'Overcame', respawnSec: 36, colorHex: '#f43f5e' },
  reality_rift: { prompt: 'Shift Parallel Reality', actionVerb: 'Shifted', respawnSec: 26, colorHex: '#c084fc' },
  loadout_rack: { prompt: 'Swap Combat Build', actionVerb: 'Equipped', respawnSec: 18, colorHex: '#94a3b8' },
  companion_horn: { prompt: 'Rally Companion Duo', actionVerb: 'Rallied', respawnSec: 20, colorHex: '#fbbf24' },
  accessibility_bell: { prompt: 'Tune Adaptive Sanctuary', actionVerb: 'Attuned', respawnSec: 24, colorHex: '#4ade80' },
  season_monolith: { prompt: 'Claim Seasonal Challenge', actionVerb: 'Progressed', respawnSec: 28, colorHex: '#2dd4bf' },
};

export interface WorldLootDropItem {
  itemId: string;
  qty: number;
  label: string;
}

export interface WorldLootOutcome {
  ok: boolean;
  kind: WorldLootKind;
  realm: WorldLootRealm;
  headline: string;
  detail: string;
  itemsGranted: WorldLootDropItem[];
  usedItems: WorldLootDropItem[];
  xpGain: number;
  healthDelta: number;
  hungerDelta: number;
  colorHex: string;
  pacingDecision?: PacingDropDecision;
}

export const WORLD_LOOT_PACING_TIER: Record<WorldLootKind, PacingTierKind> = Object.fromEntries(
  (Object.keys(WORLD_LOOT_META) as WorldLootKind[]).map((kind) => [kind, classifyWorldLootPacingTier(kind)])
) as Record<WorldLootKind, PacingTierKind>;

const ITEM_LABELS: Record<string, string> = {
  oak_log: 'Oak Log',
  planks: 'Planks',
  stick: 'Stick',
  stone: 'Stone',
  cobblestone: 'Cobblestone',
  coal: 'Coal',
  raw_iron: 'Raw Iron',
  iron_ingot: 'Iron Ingot',
  gold_ingot: 'Gold Ingot',
  diamond: 'Diamond',
  lapis: 'Lapis',
  obsidian: 'Obsidian',
  emerald: 'Emerald',
  redstone_dust: 'Redstone Dust',
  quartz: 'Quartz',
  torch: 'Torch',
  lantern: 'Lantern',
  wheat: 'Wheat',
  wheat_crop: 'Wheat Crop',
  sugar_cane: 'Sugar Cane',
  sweet_berries: 'Sweet Berries',
  bread: 'Bread',
  raw_beef: 'Raw Beef',
  cooked_beef: 'Cooked Beef',
  leather: 'Leather',
  wool: 'Wool',
  bone: 'Bone',
  book: 'Book',
  bookshelf: 'Bookshelf',
  oak_sapling: 'Oak Sapling',
  red_mushroom_block: 'Mushroom Cap',
  glow_lichen: 'Glow Lichen',
  moss_block: 'Moss Block',
  deepslate_bricks: 'Deepslate Bricks',
  tuff_bricks: 'Tuff Bricks',
  copper_block: 'Copper Block',
  trial_key: 'Trial Key',
  breeze_rod: 'Breeze Rod',
  heavy_core: 'Heavy Core',
  mace: 'Mace',
  compass: 'Compass',
  clock: 'Clock',
};

function labelFor(itemId: string): string {
  return ITEM_LABELS[itemId] ?? itemId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function addItem(world: MinecraftWorldState, itemId: string, qty: number, list: WorldLootDropItem[]): void {
  if (qty <= 0) return;
  world.player.inventory[itemId] = (world.player.inventory[itemId] ?? 0) + qty;
  list.push({ itemId, qty, label: labelFor(itemId) });
}

function consumeItem(world: MinecraftWorldState, itemId: string, qty: number, list: WorldLootDropItem[]): boolean {
  const cur = world.player.inventory[itemId] ?? 0;
  if (cur < qty) return false;
  world.player.inventory[itemId] = cur - qty;
  list.push({ itemId, qty, label: labelFor(itemId) });
  return true;
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * arr.length);
  return arr[idx];
}

function syncSurvivalChecklist(world: MinecraftWorldState): void {
  let hasTorchOrBed = false;
  let hasFarmOrEnchant = false;
  for (let r = 0; r < world.circuit.rows; r++) {
    for (let c = 0; c < world.circuit.cols; c++) {
      const o = world.meta[r]?.[c]?.ore;
      if (o === 'torch' || o === 'bed' || o === 'lantern') hasTorchOrBed = true;
      if (o === 'farmland' || o === 'wheat_crop' || o === 'enchanting_table' || o === 'oak_sapling') {
        hasFarmOrEnchant = true;
      }
    }
  }
  world.survival.checklist = evaluateSurvivalChecklist(
    world.player.inventory,
    world.player.pickaxe,
    world.survival,
    hasTorchOrBed,
    hasFarmOrEnchant
  );
}

const TRADE_CHAIN_STEPS: Array<{
  give: { id: string; qty: number };
  get: { id: string; qty: number };
  note: string;
}> = [
  { give: { id: 'stick', qty: 4 }, get: { id: 'bread', qty: 2 }, note: 'Camp Provisions' },
  { give: { id: 'bread', qty: 1 }, get: { id: 'iron_ingot', qty: 3 }, note: 'Smithy Voucher' },
  { give: { id: 'iron_ingot', qty: 2 }, get: { id: 'emerald', qty: 5 }, note: 'Caravan Gem' },
  { give: { id: 'emerald', qty: 4 }, get: { id: 'trial_key', qty: 1 }, note: 'Vault Key' },
  { give: { id: 'gold_ingot', qty: 3 }, get: { id: 'diamond', qty: 2 }, note: 'Master Jewel' },
];

/**
 * Final Fantasy X Bribe success curve based on payment multiplier vs target HP:
 * 10× -> 25%, 15× -> 50%, 20× -> 75%, 25× -> 100%.
 */
export function calculateFfxBribeSuccessRate(hpMultiplier: number): number {
  if (!Number.isFinite(hpMultiplier) || hpMultiplier < 10) return 0;
  if (hpMultiplier >= 25) return 1;
  return Math.min(1, Math.max(0, 0.25 + ((hpMultiplier - 10) / 15) * 0.75));
}

/**
 * Pure League of Angels Eternal Spire floor progression tier (1..12) and drop multiplier.
 */
export function resolveEternalSpireFloorReward(floorInput: number): { floor: number; bonusQty: number } {
  const floor = Math.max(1, Math.min(12, Math.floor(Number.isFinite(floorInput) ? floorInput : 1)));
  return { floor, bonusQty: 1 + Math.floor((floor - 1) / 3) };
}

/**
 * Pure Resource Tycoon milestone tier (1..4) computed from real survival inventory wealth.
 */
export function calculateTycoonMilestoneTier(world: MinecraftWorldState): number {
  const inv = world.player.inventory;
  const score =
    (inv.diamond ?? 0) * 4 +
    (inv.emerald ?? 0) * 2 +
    (inv.gold_ingot ?? 0) * 2 +
    (inv.lapis ?? 0);
  if (score >= 80) return 4;
  if (score >= 45) return 3;
  if (score >= 20) return 2;
  return 1;
}

/**
 * Pure Roblox daily login streak / AFK reward tier (day 1..7) and bonus drop count.
 */
export function resolveRobloxLoginStreakTier(dayInput: number): { day: number; bonusQty: number } {
  const day = Math.max(1, Math.min(7, Math.floor(Number.isFinite(dayInput) ? dayInput : 1)));
  return { day, bonusQty: day >= 7 ? 3 : day >= 4 ? 2 : 1 };
}

export interface OmegaRuinsChestRollResult {
  safe: boolean;
  tier: number;
  nextStreak: number;
}

/**
 * Pure Final Fantasy X Omega Ruins 12-chest RNG sequence evaluator.
 * Safe openings escalate tier 1..12; trap rolls trigger a fiend ambush and reset streak to 0.
 */
export function resolveOmegaRuinsChestRoll(currentStreak: number, rng: () => number): OmegaRuinsChestRollResult {
  const safeStreak = Math.max(0, Math.min(11, Math.floor(Number.isFinite(currentStreak) ? currentStreak : 0)));
  const roll = Math.max(0, Math.min(0.999999, rng()));
  const trapThreshold = Math.min(0.45, 0.14 + safeStreak * 0.025);
  if (roll < trapThreshold) {
    return { safe: false, tier: safeStreak + 1, nextStreak: 0 };
  }
  const nextStreak = safeStreak + 1;
  return { safe: true, tier: nextStreak, nextStreak: nextStreak >= 12 ? 0 : nextStreak };
}

export function formatLootSummary(outcome: WorldLootOutcome): string {
  const parts: string[] = [];
  if (outcome.itemsGranted.length > 0) {
    parts.push(outcome.itemsGranted.map((d) => `+${d.qty} ${d.label}`).join(', '));
  }
  if (outcome.usedItems.length > 0) {
    parts.push(outcome.usedItems.map((d) => `-${d.qty} ${d.label}`).join(', '));
  }
  if (outcome.xpGain > 0) parts.push(`+${outcome.xpGain} XP`);
  if (outcome.healthDelta > 0) parts.push(`+${outcome.healthDelta} HP`);
  if (outcome.healthDelta < 0) parts.push(`${outcome.healthDelta} HP`);
  if (outcome.hungerDelta > 0) parts.push(`+${outcome.hungerDelta} Hunger`);
  return parts.join(' · ') || outcome.detail;
}

export function applyWorldLootToSurvivalPlayer(
  world: MinecraftWorldState,
  kind: WorldLootKind,
  realm: WorldLootRealm,
  rng: () => number = Math.random,
  pacingConfig?: ProgressionPacingConfig
): WorldLootOutcome {
  const meta = WORLD_LOOT_META[kind];
  const granted: WorldLootDropItem[] = [];
  const used: WorldLootDropItem[] = [];
  let ok = true;
  let headline = `${meta.actionVerb} ${realm === 'underworld' ? 'Underworld' : 'Overworld'} Find`;
  let detail = '';
  let xpGain = 0;
  let healthDelta = 0;
  let hungerDelta = 0;

  switch (kind) {
    case 'standard_chest': {
      headline = realm === 'underworld' ? 'Cavern Chest Opened' : 'Chest Opened';
      if (realm === 'underworld') {
        addItem(world, pick(['deepslate_bricks', 'obsidian', 'redstone_dust', 'quartz'] as const, rng), 3, granted);
        addItem(world, pick(['iron_ingot', 'gold_ingot', 'emerald'] as const, rng), 2, granted);
      } else {
        addItem(world, pick(['oak_log', 'planks', 'torch', 'cobblestone'] as const, rng), 3, granted);
        addItem(world, pick(['iron_ingot', 'bread', 'emerald'] as const, rng), 2, granted);
      }
      xpGain = 3;
      detail = 'Stored directly in your survival inventory.';
      break;
    }

    case 'locked_chest': {
      if (!consumeItem(world, 'trial_key', 1, used)) {
        ok = false;
        headline = 'Locked Vault Chest';
        detail = 'Requires 1 Trial Key (find Puzzle Chests, Shrines, or Trade Posts).';
        break;
      }
      headline = realm === 'underworld' ? 'Vault Chest Unlocked' : 'Locked Chest Unlocked';
      addItem(world, 'diamond', 2, granted);
      addItem(world, 'heavy_core', 1, granted);
      addItem(world, 'breeze_rod', 2, granted);
      addItem(world, 'emerald', 4, granted);
      xpGain = 10;
      detail = 'Rare quest components secured for crafting & milestones!';
      break;
    }

    case 'puzzle_chest': {
      headline = 'Ancient Relic Chest';
      addItem(world, 'trial_key', 1, granted);
      addItem(world, pick(['redstone_dust', 'lapis', 'quartz'] as const, rng), 4, granted);
      addItem(world, 'gold_ingot', 2, granted);
      xpGain = 6;
      detail = 'Trial Key & enchanting materials added to your bag.';
      break;
    }

    case 'clay_pot': {
      headline = 'Clay Pot Smashed';
      addItem(world, pick(['emerald', 'coal', 'stick', 'wheat_crop'] as const, rng), 2, granted);
      if (rng() > 0.45) addItem(world, pick(['bread', 'sweet_berries', 'bone'] as const, rng), 1, granted);
      xpGain = 1;
      detail = 'Recovered loose supplies from shattered pottery.';
      break;
    }

    case 'wooden_crate': {
      headline = 'Supply Crate Broken';
      addItem(world, pick(['oak_log', 'planks', 'torch', 'iron_ingot'] as const, rng), 2, granted);
      addItem(world, 'stick', 2, granted);
      xpGain = 1;
      detail = 'Salvaged timber and field supplies.';
      break;
    }

    case 'supply_barrel': {
      headline = 'Barrel Cracked Open';
      addItem(world, pick(['raw_beef', 'wheat_crop', 'sweet_berries', 'sugar_cane'] as const, rng), 2, granted);
      if (rng() > 0.5) addItem(world, 'emerald', 2, granted);
      xpGain = 1;
      detail = 'Provisions added to your pack.';
      break;
    }

    case 'tall_grass': {
      headline = 'Herbs & Grass Harvested';
      addItem(world, pick(['wheat', 'wheat_crop', 'sugar_cane', 'sweet_berries'] as const, rng), 2, granted);
      if (rng() > 0.65) addItem(world, 'oak_sapling', 1, granted);
      if (rng() > 0.55) addItem(world, 'stick', 1, granted);
      xpGain = 1;
      detail = 'Useful for farming, breeding, and baking bread.';
      break;
    }

    case 'wild_mushroom': {
      headline = 'Wild Mushrooms Gathered';
      addItem(world, 'red_mushroom_block', 1, granted);
      addItem(world, realm === 'underworld' ? 'glow_lichen' : 'sweet_berries', 2, granted);
      xpGain = 2;
      detail = realm === 'underworld' ? 'Cavern fungi & luminous lichen collected.' : 'Foraged woodland provisions.';
      break;
    }

    case 'dig_spot': {
      headline = 'Buried Cache Unearthed';
      if (realm === 'underworld') {
        addItem(world, pick(['obsidian', 'raw_iron', 'quartz', 'gold_ingot'] as const, rng), 2, granted);
      } else {
        addItem(world, pick(['raw_iron', 'coal', 'bone', 'emerald'] as const, rng), 2, granted);
      }
      if (rng() > 0.72) addItem(world, 'diamond', 1, granted);
      xpGain = 3;
      detail = 'Dug straight out of loose earth.';
      break;
    }

    case 'ice_cache': {
      headline = 'Frozen Cache Melted';
      addItem(world, pick(['raw_iron', 'lapis', 'redstone_dust', 'copper_block'] as const, rng), 3, granted);
      if (rng() > 0.55) addItem(world, 'diamond', 1, granted);
      xpGain = 4;
      detail = 'Revealed preserved ore inside the frost block.';
      break;
    }

    case 'campfire_pot': {
      if (consumeItem(world, 'raw_beef', 1, used)) {
        addItem(world, 'cooked_beef', 1, granted);
        headline = 'Steak Roasted at Campfire';
        healthDelta = 4;
        hungerDelta = 4;
        xpGain = 2;
        detail = 'Hearty meal cooked & restored health.';
      } else if (consumeItem(world, 'wheat_crop', 2, used)) {
        addItem(world, 'bread', 2, granted);
        headline = 'Bread Baked at Campfire';
        healthDelta = 2;
        hungerDelta = 3;
        xpGain = 2;
        detail = 'Fresh loaves baked for your journey.';
      } else {
        addItem(world, 'sweet_berries', 1, granted);
        headline = 'Warmed by the Fire';
        healthDelta = 2;
        hungerDelta = 2;
        detail = 'Rested briefly and gathered spare berries.';
      }
      break;
    }

    case 'shrine_relic': {
      headline = realm === 'underworld' ? 'Underworld Shrine Blessing' : 'Shrine Blessing';
      healthDelta = 6;
      hungerDelta = 4;
      xpGain = 8;
      if (rng() > 0.45) {
        addItem(world, 'trial_key', 1, granted);
      } else {
        addItem(world, 'emerald', 3, granted);
      }
      addItem(world, 'lapis', 2, granted);
      detail = 'Vitality restored and sacred relic bestowed.';
      break;
    }

    case 'traveling_cart': {
      if (!consumeItem(world, 'emerald', 3, used)) {
        ok = false;
        headline = 'Not Enough Emeralds';
        detail = 'Collect 3 Emeralds from chests, pots, or dig spots to barter.';
        break;
      }
      headline = 'Supplies Bartered';
      if (realm === 'underworld') {
        addItem(world, pick(['obsidian', 'lantern', 'cooked_beef', 'redstone_dust'] as const, rng), 2, granted);
      } else {
        addItem(world, pick(['iron_ingot', 'bookshelf', 'torch', 'bread'] as const, rng), 2, granted);
      }
      xpGain = 2;
      detail = 'Exchanged emeralds for useful expedition gear.';
      break;
    }

    case 'forge_anvil': {
      if (
        (world.player.inventory.breeze_rod ?? 0) >= 1 &&
        (world.player.inventory.heavy_core ?? 0) >= 1 &&
        (world.player.inventory.mace ?? 0) < 1
      ) {
        consumeItem(world, 'breeze_rod', 1, used);
        consumeItem(world, 'heavy_core', 1, used);
        addItem(world, 'mace', 1, granted);
        headline = 'Heavy Mace Forged!';
        xpGain = 15;
        detail = 'Combined Breeze Rod + Heavy Core into the Mace!';
      } else if (consumeItem(world, 'raw_iron', 1, used)) {
        addItem(world, 'iron_ingot', 1, granted);
        headline = 'Raw Iron Forged';
        xpGain = 3;
        detail = 'Refined raw ore into a ready-to-use Iron Ingot.';
      } else if (consumeItem(world, 'cobblestone', 2, used)) {
        addItem(world, 'stone', 2, granted);
        addItem(world, 'tuff_bricks', 2, granted);
        headline = 'Stone Shaped at Anvil';
        xpGain = 2;
        detail = 'Cut masonry blocks for building & upgrades.';
      } else {
        addItem(world, 'iron_ingot', 1, granted);
        headline = 'Salvaged Forge Scrap';
        xpGain = 1;
        detail = 'Bring Raw Iron or Breeze Rod + Heavy Core to forge gear.';
      }
      break;
    }

    case 'trade_post': {
      const idx = Math.floor(world.tickCount % TRADE_CHAIN_STEPS.length);
      const step = TRADE_CHAIN_STEPS[idx];
      if (!consumeItem(world, step.give.id, step.give.qty, used)) {
        // Fallback helpful trade if player lacks the rotating item
        addItem(world, 'stick', 2, granted);
        headline = `Trade Offer: ${step.give.qty} ${labelFor(step.give.id)} → ${step.get.qty} ${labelFor(step.get.id)}`;
        detail = `Picked up spare sticks. Return with ${labelFor(step.give.id)} to complete ${step.note}.`;
        break;
      }
      addItem(world, step.get.id, step.get.qty, granted);
      headline = `Trade Completed: ${step.note}`;
      xpGain = 4;
      detail = 'Exchanged goods along the realm trade chain.';
      break;
    }

    case 'overkill_drop': {
      headline = realm === 'underworld' ? 'Overkill Underworld Spoils (2×)' : 'Overkill Fiend Spoils (2×)';
      const common = realm === 'underworld'
        ? pick(['redstone_dust', 'quartz', 'obsidian', 'deepslate_bricks'] as const, rng)
        : pick(['raw_iron', 'bone', 'coal', 'leather'] as const, rng);
      const rare = realm === 'underworld'
        ? pick(['breeze_rod', 'gold_ingot', 'emerald'] as const, rng)
        : pick(['emerald', 'iron_ingot', 'lapis'] as const, rng);
      // Overkill doubles both common and rare drop counts
      addItem(world, common, 4, granted);
      addItem(world, rare, 2, granted);
      xpGain = 7;
      detail = 'Overkill threshold reached — dropped item quantities doubled!';
      break;
    }

    case 'steal_cache': {
      const masterThief = rng() > 0.62;
      if (masterThief) {
        headline = 'Master Thief Rare Steal!';
        addItem(world, realm === 'underworld' ? 'diamond' : 'gold_ingot', 1, granted);
        addItem(world, 'emerald', 3, granted);
        xpGain = 6;
        detail = 'Snatched a guaranteed rare item mid-encounter.';
      } else {
        headline = 'Steal / Mug Successful';
        addItem(world, pick(['lapis', 'redstone_dust', 'emerald', 'iron_ingot'] as const, rng), 2, granted);
        xpGain = 4;
        detail = 'Pickpocketed useful supplies straight into your bag.';
      }
      break;
    }

    case 'bribe_tribute': {
      const offer = 4;
      if (!consumeItem(world, 'emerald', offer, used)) {
        ok = false;
        headline = 'Bribe Tribute Needs 4 Emeralds';
        detail = 'Earn Emeralds from chests, pots, mimics, or overkill drops to bribe.';
        break;
      }
      // Tiered multiplier scaling (4 Emeralds maps to ~20× HP = 75% bulk success; extra rolls still yield partial goods)
      const successRate = calculateFfxBribeSuccessRate(20);
      if (rng() <= successRate) {
        headline = 'Bribe Accepted — Bulk Rare Haul!';
        addItem(world, realm === 'underworld' ? 'obsidian' : 'quartz', 6, granted);
        addItem(world, realm === 'underworld' ? 'redstone_dust' : 'iron_ingot', 5, granted);
        addItem(world, 'diamond', 1, granted);
        xpGain = 8;
        detail = 'Paid tribute to dismiss the encounter and claim bulk rare items.';
      } else {
        headline = 'Partial Bribe — Retried Tribute';
        addItem(world, 'lapis', 3, granted);
        addItem(world, 'gold_ingot', 2, granted);
        xpGain = 4;
        detail = 'Collected partial rare goods; higher tributes boost success up to 100%.';
      }
      break;
    }

    case 'distill_node': {
      const sphereKind = pick(['Power', 'Mana', 'Speed', 'Ability'] as const, rng);
      headline = `Distilled ${sphereKind} Sphere Yield`;
      if (sphereKind === 'Power') {
        addItem(world, 'raw_iron', 3, granted);
        addItem(world, 'redstone_dust', 2, granted);
      } else if (sphereKind === 'Mana') {
        addItem(world, 'lapis', 3, granted);
        addItem(world, 'quartz', 2, granted);
      } else if (sphereKind === 'Speed') {
        addItem(world, 'emerald', 2, granted);
        addItem(world, 'copper_block', 2, granted);
      } else {
        addItem(world, 'gold_ingot', 2, granted);
        addItem(world, 'lapis', 2, granted);
      }
      xpGain = 5;
      detail = 'Forced sphere-grade crafting materials from the encounter.';
      break;
    }

    case 'magic_urn': {
      const roll = rng();
      if (roll < 0.22) {
        headline = 'Magic Urn Self-Destruct Eye!';
        addItem(world, 'coal', 2, granted);
        healthDelta = -1;
        detail = 'Hit the decoy eye — brushed off minor soot and salvaged coal.';
      } else if (roll > 0.72) {
        headline = 'Magic Urn Jackpot Eye!';
        addItem(world, 'diamond', 1, granted);
        addItem(world, 'cooked_beef', 2, granted);
        addItem(world, 'emerald', 4, granted);
        xpGain = 9;
        detail = 'Golden eye rewarded a rare elixir-grade haul!';
      } else {
        headline = 'Magic Urn Blessing Eye';
        addItem(world, 'cooked_beef', 1, granted);
        addItem(world, 'gold_ingot', 2, granted);
        addItem(world, 'lapis', 2, granted);
        xpGain = 5;
        detail = 'Safe eye opened — provisions and metals added to your pack.';
      }
      break;
    }

    case 'mimic_chest': {
      if (rng() > 0.42) {
        headline = 'Mimic Defeated — Massive Bounty!';
        addItem(world, 'emerald', 6, granted);
        addItem(world, 'gold_ingot', 3, granted);
        if (realm === 'underworld') addItem(world, 'breeze_rod', 1, granted);
        xpGain = 9;
        detail = 'Outsmarted the disguised chest for a rich bounty!';
      } else {
        headline = 'Safe Omega Steal!';
        addItem(world, pick(['diamond', 'quartz', 'lapis'] as const, rng), 2, granted);
        addItem(world, 'emerald', 2, granted);
        xpGain = 5;
        detail = 'Stole rare treasure directly without waking the Mimic.';
      }
      break;
    }

    case 'albhed_chest': {
      headline = realm === 'underworld' ? 'Deep Al Bhed Chest Decoded' : 'Al Bhed Chest Decoded';
      addItem(world, 'copper_block', 2, granted);
      addItem(world, 'quartz', 3, granted);
      addItem(world, 'redstone_dust', 3, granted);
      if (rng() > 0.5) addItem(world, 'trial_key', 1, granted);
      else addItem(world, 'emerald', 3, granted);
      xpGain = 6;
      detail = 'Blue-lidded cipher lock cracked for rare technical goods.';
      break;
    }

    case 'destruction_sphere': {
      headline = 'Destruction Sphere Secret Unlocked!';
      addItem(world, 'diamond', 1, granted);
      addItem(world, 'trial_key', 1, granted);
      addItem(world, realm === 'underworld' ? 'obsidian' : 'lapis', 4, granted);
      if (rng() > 0.6) addItem(world, 'heavy_core', 1, granted);
      xpGain = 10;
      detail = 'Hidden Cloister relic unlocked from the pedestal.';
      break;
    }

    case 'field_primer': {
      headline = 'Al Bhed Primer & Sphere Found';
      addItem(world, 'book', 1, granted);
      addItem(world, 'lapis', 2, granted);
      addItem(world, rng() > 0.5 ? 'compass' : 'clock', 1, granted);
      xpGain = 6;
      detail = 'Recorded lost field knowledge directly into your pack.';
      break;
    }

    case 'airship_beacon': {
      headline = 'Hidden Coordinate Cache Located!';
      addItem(world, 'diamond', 2, granted);
      addItem(world, 'breeze_rod', 2, granted);
      addItem(world, 'emerald', 4, granted);
      xpGain = 10;
      detail = 'Secret coordinate reward salvaged for late-game crafting.';
      break;
    }

    case 'npc_gift': {
      headline = realm === 'underworld' ? 'Scout Supply Gift' : 'Pilgrim Milestone Gift';
      addItem(world, 'cooked_beef', 2, granted);
      addItem(world, 'emerald', 2, granted);
      addItem(world, rng() > 0.6 ? 'trial_key' : 'torch', rng() > 0.6 ? 1 : 4, granted);
      healthDelta = 4;
      xpGain = 4;
      detail = 'Received a free gift to aid your quests.';
      break;
    }

    case 'merchant_patron': {
      if (!consumeItem(world, 'emerald', 2, used)) {
        ok = false;
        headline = 'Patronage Needs 2 Emeralds';
        detail = 'Support the traveling merchant with 2 Emeralds for rare discounted bundles.';
        break;
      }
      headline = 'Merchant Patronage Bundle!';
      addItem(world, 'gold_ingot', 2, granted);
      addItem(world, 'bookshelf', 1, granted);
      addItem(world, realm === 'underworld' ? 'obsidian' : 'diamond', 1, granted);
      xpGain = 6;
      detail = 'Unlocked high-tier stock at a steep discount.';
      break;
    }

    case 'arena_conquest': {
      headline = 'Conquest Milestone Bounty!';
      addItem(world, realm === 'underworld' ? 'deepslate_bricks' : 'iron_ingot', 6, granted);
      addItem(world, 'redstone_dust', 4, granted);
      addItem(world, 'quartz', 4, granted);
      addItem(world, 'trial_key', 1, granted);
      xpGain = 10;
      detail = 'Bulk rare crafting stack awarded for area mastery.';
      break;
    }

    case 'lightning_rod': {
      headline = 'Lightning Bolt Dodged!';
      addItem(world, 'lapis', 3, granted);
      addItem(world, 'copper_block', 2, granted);
      addItem(world, 'emerald', 2, granted);
      if (rng() > 0.65) addItem(world, 'diamond', 1, granted);
      xpGain = 7;
      detail = 'Clean timing rewarded stat-sphere grade crystals!';
      break;
    }

    case 'butterfly_cluster': {
      headline = 'Blue Butterflies Caught!';
      addItem(world, 'sweet_berries', 2, granted);
      addItem(world, 'lapis', 3, granted);
      addItem(world, 'emerald', 2, granted);
      healthDelta = 4;
      hungerDelta = 3;
      xpGain = 6;
      detail = 'Caught glowing woodland butterflies before time ran out.';
      break;
    }

    case 'cactuar_totem': {
      headline = 'Cactuar Trial Complete!';
      addItem(world, 'emerald', 4, granted);
      addItem(world, 'trial_key', 1, granted);
      addItem(world, 'breeze_rod', 1, granted);
      xpGain = 8;
      detail = 'Decoded the Cactuar stone for desert quest spoils.';
      break;
    }

    case 'aeon_duel_pedestal': {
      headline = 'Aeon Duel Victory!';
      addItem(world, 'heavy_core', 1, granted);
      addItem(world, 'breeze_rod', 2, granted);
      addItem(world, 'diamond', 2, granted);
      healthDelta = 8;
      hungerDelta = 4;
      xpGain = 14;
      detail = 'Rare trial relics bestowed upon your first triumph.';
      break;
    }

    case 'ore_vein': {
      headline = realm === 'underworld' ? 'Deep Ore Deposit Mined' : 'Ore Deposit Mined';
      addItem(world, pick(['raw_iron', 'coal', 'lapis', 'quartz'] as const, rng), 3, granted);
      addItem(world, pick(['emerald', 'gold_ingot'] as const, rng), 1, granted);
      if (rng() > 0.62) addItem(world, 'diamond', 1, granted);
      xpGain = 4;
      detail = 'Cracked sparkling mineral vein for gems and ore.';
      break;
    }

    case 'sunken_chest': {
      headline = 'Sunken Treasure Salvaged';
      addItem(world, pick(['iron_ingot', 'copper_block', 'gold_ingot'] as const, rng), 2, granted);
      addItem(world, 'emerald', 3, granted);
      addItem(world, rng() > 0.5 ? 'compass' : 'clock', 1, granted);
      if (rng() > 0.65) addItem(world, 'diamond', 1, granted);
      xpGain = 6;
      detail = 'Hauled a waterlogged chest up from the depths.';
      break;
    }

    case 'goddess_cube': {
      headline = 'Goddess Cube Awakened!';
      addItem(world, 'trial_key', 1, granted);
      addItem(world, 'lapis', 3, granted);
      addItem(world, 'gold_ingot', 2, granted);
      if (rng() > 0.58) addItem(world, 'diamond', 1, granted);
      xpGain = 8;
      detail = 'Skyward beacon released rare treasure into your bag.';
      break;
    }

    case 'korok_pinwheel': {
      headline = 'Hidden Pinwheel Secret!';
      addItem(world, 'emerald', 2, granted);
      addItem(world, 'oak_sapling', 1, granted);
      addItem(world, 'stick', 3, granted);
      if (rng() > 0.6) addItem(world, 'trial_key', 1, granted);
      xpGain = 5;
      detail = 'Found a hidden woodland secret for your journey.';
      break;
    }

    case 'boss_reliquary': {
      headline = 'Boss Reliquary Claimed!';
      addItem(world, 'heavy_core', 1, granted);
      addItem(world, 'breeze_rod', 2, granted);
      addItem(world, 'diamond', 2, granted);
      healthDelta = 10;
      hungerDelta = 6;
      xpGain = 15;
      detail = 'Heart Container warmth & rare boss spoils restored!';
      break;
    }

    case 'bargainer_statue': {
      if (!consumeItem(world, 'redstone_dust', 2, used)) {
        ok = false;
        headline = 'Bargainer Wants 2 Redstone Dust';
        detail = 'Gather Redstone Dust in veins, chests, or underworld rooms to bargain.';
        break;
      }
      headline = 'Bargainer Exchange Complete';
      addItem(world, realm === 'underworld' ? 'obsidian' : 'lapis', 3, granted);
      addItem(world, pick(['trial_key', 'breeze_rod', 'gold_ingot'] as const, rng), 1, granted);
      if (rng() > 0.7) addItem(world, 'heavy_core', 1, granted);
      xpGain = 7;
      detail = 'Traded dark essence with the collector statue.';
      break;
    }

    case 'auction_block': {
      if (!consumeItem(world, 'emerald', 3, used)) {
        ok = false;
        headline = 'Auction Bid Needs 3 Emeralds';
        detail = 'Bring 3 Emeralds to win rare auctioned goods.';
        break;
      }
      headline = 'Winning Auction Bid!';
      addItem(world, pick(['diamond', 'bookshelf', 'heavy_core'] as const, rng), 1, granted);
      addItem(world, 'gold_ingot', 2, granted);
      xpGain = 7;
      detail = 'Outbid rival bidders for a rare relic.';
      break;
    }

    case 'great_fairy': {
      if (!consumeItem(world, 'emerald', 3, used)) {
        ok = false;
        headline = 'Fairy Fountain Wants 3 Emeralds';
        detail = 'Offer 3 Emeralds to restore full vitality & claim upgrade gems.';
        break;
      }
      headline = 'Great Fairy Blessing!';
      addItem(world, 'lapis', 3, granted);
      addItem(world, 'gold_ingot', 2, granted);
      addItem(world, 'diamond', 1, granted);
      healthDelta = 12;
      hungerDelta = 8;
      xpGain = 9;
      detail = 'Fully restored vitality and received enchanted crafting gems.';
      break;
    }

    case 'mail_postbox': {
      headline = 'Postbox Parcel Collected';
      addItem(world, 'cooked_beef', 1, granted);
      addItem(world, 'bread', 2, granted);
      addItem(world, 'book', 1, granted);
      addItem(world, 'emerald', 2, granted);
      xpGain = 4;
      detail = 'NPC delivery retrieved from the postbox.';
      break;
    }

    case 'archery_target': {
      headline = 'Target Bullseye Prize!';
      addItem(world, 'emerald', 3, granted);
      addItem(world, 'iron_ingot', 2, granted);
      if (rng() > 0.65) addItem(world, 'diamond', 1, granted);
      xpGain = 6;
      detail = 'Hit the range target and earned a prize pouch.';
      break;
    }

    case 'zonai_dispenser': {
      if (!consumeItem(world, 'redstone_dust', 2, used)) {
        ok = false;
        headline = 'Dispenser Needs 2 Redstone Dust';
        detail = 'Insert 2 Redstone Dust to vend contraption parts.';
        break;
      }
      headline = 'Device Parts Dispensed!';
      addItem(world, 'copper_block', 2, granted);
      addItem(world, 'lantern', 2, granted);
      addItem(world, pick(['compass', 'breeze_rod', 'trial_key'] as const, rng), 1, granted);
      xpGain = 5;
      detail = 'Capsule parts dropped into your inventory.';
      break;
    }

    case 'legacy_bottle': {
      headline = 'Legacy Relic Bottle Opened!';
      addItem(world, 'gold_ingot', 2, granted);
      addItem(world, 'cooked_beef', 2, granted);
      addItem(world, 'emerald', 3, granted);
      if (rng() > 0.6) addItem(world, 'trial_key', 1, granted);
      xpGain = 7;
      detail = 'Recovered a surprise legacy cache sealed inside.';
      break;
    }

    case 'jecht_sphere': {
      headline = realm === 'underworld' ? 'Deep Jecht Sphere Recorded' : 'Jecht Sphere Recorded';
      addItem(world, 'lapis', 3, granted);
      addItem(world, 'quartz', 2, granted);
      addItem(world, rng() > 0.5 ? 'trial_key' : 'breeze_rod', 1, granted);
      xpGain = 9;
      detail = 'Unlocked Overdrive-grade relics and memory fragments.';
      break;
    }

    case 'village_hound': {
      headline = 'Village Hound Fetch!';
      addItem(world, 'bone', 1, granted);
      addItem(world, 'sweet_berries', 2, granted);
      addItem(world, rng() > 0.55 ? 'emerald' : 'cooked_beef', 2, granted);
      healthDelta = 4;
      hungerDelta = 2;
      xpGain = 5;
      detail = 'Friendly hound dug up a hidden village keepsake!';
      break;
    }

    case 'blitz_trophy': {
      headline = 'Blitzball Tournament Prize!';
      addItem(world, 'emerald', 4, granted);
      addItem(world, 'lapis', 3, granted);
      addItem(world, rng() > 0.5 ? 'diamond' : 'gold_ingot', 1, granted);
      if (rng() > 0.65) addItem(world, 'heavy_core', 1, granted);
      xpGain = 10;
      detail = 'League victory awarded top-seed spheres and rare spoils.';
      break;
    }

    case 'chocobo_gate': {
      headline = 'Chocobo Race Trial Cleared!';
      addItem(world, 'gold_ingot', 2, granted);
      addItem(world, 'copper_block', 2, granted);
      addItem(world, 'emerald', 3, granted);
      if (rng() > 0.6) addItem(world, 'trial_key', 1, granted);
      xpGain = 8;
      detail = 'Clean run through the gates earned Sun Sigil-grade rewards.';
      break;
    }

    case 'omega_chest': {
      const priorStreak = Math.max(0, Math.floor((world.tickCount % 12)));
      const rollRes = resolveOmegaRuinsChestRoll(priorStreak, rng);
      if (!rollRes.safe) {
        headline = `Omega Ruins Trap Chest (Tier ${rollRes.tier}/12)!`;
        addItem(world, 'redstone_dust', 3, granted);
        addItem(world, 'raw_iron', 2, granted);
        healthDelta = -1;
        xpGain = 7;
        detail = 'Ambushed by a trap fiend — cleared it and salvaged ore.';
      } else if (rollRes.tier >= 12) {
        headline = 'Omega Ruins Grand Chest (12/12)!';
        addItem(world, 'diamond', 2, granted);
        addItem(world, 'heavy_core', 1, granted);
        addItem(world, 'breeze_rod', 2, granted);
        xpGain = 14;
        detail = 'Unbroken 12-chest streak unlocked maximum ruins loot!';
      } else {
        headline = `Omega Ruins Chest (${rollRes.tier}/12 Safe)`;
        addItem(world, realm === 'underworld' ? 'obsidian' : 'lapis', 2, granted);
        addItem(world, pick(['emerald', 'gold_ingot', 'quartz'] as const, rng), 2, granted);
        if (rollRes.tier >= 6) addItem(world, 'diamond', 1, granted);
        xpGain = 6 + Math.min(6, Math.floor(rollRes.tier / 2));
        detail = 'Pulled high-tier ruins treasure without triggering a trap.';
      }
      break;
    }

    case 'wantz_pack': {
      if (!consumeItem(world, 'emerald', 3, used)) {
        ok = false;
        headline = '4-Slot Kit Costs 3 Emeralds';
        detail = 'Earn 3 Emeralds to pick up a customizable 4-slot crafting kit.';
        break;
      }
      headline = 'Wantz 4-Slot Gear Kit!';
      addItem(world, 'iron_ingot', 4, granted);
      addItem(world, 'lapis', 2, granted);
      addItem(world, 'bookshelf', 1, granted);
      addItem(world, 'diamond', 1, granted);
      xpGain = 8;
      detail = 'Empty 4-slot-grade equipment materials ready for smithing.';
      break;
    }

    case 'campaign_card': {
      const highTier = rng() > 0.55;
      headline = highTier ? 'Purple Loot Card Drawn!' : 'Campaign Card Flipped';
      if (highTier) {
        addItem(world, 'quartz', 3, granted);
        addItem(world, 'lapis', 3, granted);
        addItem(world, 'gold_ingot', 2, granted);
        if (rng() > 0.5) addItem(world, 'diamond', 1, granted);
        xpGain = 9;
        detail = 'End-of-run card draw awarded epic Crystaloid-grade materials.';
      } else {
        addItem(world, pick(['raw_iron', 'copper_block', 'emerald'] as const, rng), 2, granted);
        addItem(world, 'redstone_dust', 2, granted);
        xpGain = 5;
        detail = 'Collected standard dungeon completion card rewards.';
      }
      break;
    }

    case 'blitz_hourglass': {
      if (world.survival.hunger < 6) {
        ok = false;
        headline = 'Low Stamina — Need 6 Hunger';
        detail = 'Eat food or visit the campfire before blitzing another heroic sweep.';
        break;
      }
      world.survival.hunger = Math.max(1, world.survival.hunger - 2);
      headline = 'Heroic Sweep Blitzed!';
      addItem(world, realm === 'underworld' ? 'deepslate_bricks' : 'cobblestone', 4, granted);
      addItem(world, 'iron_ingot', 2, granted);
      addItem(world, pick(['emerald', 'redstone_dust', 'lapis'] as const, rng), 2, granted);
      xpGain = 7;
      detail = 'Spent 2 stamina (hunger) for instant campaign clear drops.';
      break;
    }

    case 'titan_obelisk': {
      headline = 'Nightmare Raid Relic Drop!';
      addItem(world, 'obsidian', 3, granted);
      addItem(world, 'diamond', 1, granted);
      addItem(world, 'breeze_rod', 2, granted);
      if (rng() > 0.62) addItem(world, 'heavy_core', 1, granted);
      xpGain = 12;
      detail = 'High-difficulty raid spoils forged in Vulcan-grade heat.';
      break;
    }

    case 'crypt_brazier': {
      headline = realm === 'underworld' ? 'Deep Catacomb Floor Cleared' : 'Catacomb Floor Cleared';
      addItem(world, pick(['lapis', 'quartz', 'redstone_dust'] as const, rng), 3, granted);
      addItem(world, 'gold_ingot', 2, granted);
      if (rng() > 0.55) addItem(world, 'trial_key', 1, granted);
      else addItem(world, 'emerald', 3, granted);
      xpGain = 7;
      detail = 'Claimed gems, runestones, and crypt spoils from this floor.';
      break;
    }

    case 'mystery_wheel': {
      if (!consumeItem(world, 'emerald', 2, used)) {
        ok = false;
        headline = 'Mystery Bargain Needs 2 Emeralds';
        detail = 'Gather 2 Emeralds to refresh and buy discounted rare rotating stock.';
        break;
      }
      headline = 'Mystery Bargain Secured!';
      addItem(world, pick(['diamond', 'copper_block', 'bookshelf', 'lantern'] as const, rng), 1, granted);
      addItem(world, pick(['lapis', 'quartz', 'redstone_dust'] as const, rng), 3, granted);
      xpGain = 6;
      detail = 'Snagged a discounted rare bundle from the rotating peddler.';
      break;
    }

    case 'guild_ledger': {
      if (!consumeItem(world, 'gold_ingot', 2, used)) {
        ok = false;
        headline = 'Guild Tribute Needs 2 Gold Ingots';
        detail = 'Bring 2 Gold Ingots to redeem specialty Arena / Guild / Voyage supplies.';
        break;
      }
      headline = 'Guild & League Tribute Claimed!';
      addItem(world, 'trial_key', 1, granted);
      addItem(world, realm === 'underworld' ? 'obsidian' : 'iron_ingot', 3, granted);
      addItem(world, 'lapis', 2, granted);
      xpGain = 8;
      detail = 'Exchanged league tribute for high-tier synthesis materials.';
      break;
    }

    case 'synthesis_crucible': {
      if (consumeItem(world, 'raw_iron', 3, used)) {
        addItem(world, 'diamond', 1, granted);
        headline = 'Fused Raw Iron → Diamond!';
        xpGain = 8;
        detail = 'Synthesized lower-tier ore into a higher-tier gem.';
      } else if (consumeItem(world, 'quartz', 3, used)) {
        addItem(world, 'lapis', 2, granted);
        addItem(world, 'emerald', 1, granted);
        headline = 'Fused Quartz → Lapis & Emerald';
        xpGain = 6;
        detail = 'Merged shard crystals into refined enchantment gems.';
      } else if (consumeItem(world, 'coal', 4, used)) {
        addItem(world, 'raw_iron', 2, granted);
        headline = 'Fused Coal → Raw Iron';
        xpGain = 4;
        detail = 'Compacted fuel ore into smithing metal.';
      } else {
        addItem(world, 'quartz', 1, granted);
        headline = 'Crucible Ready (Need 3 Iron / 3 Quartz / 4 Coal)';
        detail = 'Collected stray crystal dust. Bring ore batches to fuse upward.';
      }
      break;
    }

    case 'gem_converter': {
      if (consumeItem(world, 'quartz', 2, used)) {
        addItem(world, 'lapis', 2, granted);
        headline = 'Converted Quartz → Lapis';
        xpGain = 4;
        detail = 'Transmuted crystal stat affinity at the converter.';
      } else if (consumeItem(world, 'lapis', 2, used)) {
        addItem(world, 'redstone_dust', 2, granted);
        headline = 'Converted Lapis → Redstone Dust';
        xpGain = 4;
        detail = 'Transmuted enchantment gem into circuit dust.';
      } else if (consumeItem(world, 'redstone_dust', 2, used)) {
        addItem(world, 'quartz', 2, granted);
        headline = 'Converted Redstone → Quartz';
        xpGain = 4;
        detail = 'Transmuted circuit dust into pure quartz crystal.';
      } else {
        addItem(world, 'lapis', 1, granted);
        headline = 'Converter Idle (Need 2 Quartz / Lapis / Redstone)';
        detail = 'Picked up a loose gem chip. Bring 2 matching gems to transmute.';
      }
      break;
    }

    case 'salvage_grinder': {
      if (consumeItem(world, 'deepslate_bricks', 4, used) || consumeItem(world, 'tuff_bricks', 4, used)) {
        addItem(world, 'gold_ingot', 1, granted);
        addItem(world, 'redstone_dust', 3, granted);
        headline = 'Salvaged Masonry → Gold & Dust';
        xpGain = 5;
        detail = 'Recycled surplus blocks into refinement materials.';
      } else if (consumeItem(world, 'cobblestone', 4, used)) {
        addItem(world, 'iron_ingot', 1, granted);
        addItem(world, 'redstone_dust', 2, granted);
        headline = 'Salvaged Cobble → Iron & Dust';
        xpGain = 4;
        detail = 'Dismantled spare stone into useful refined components.';
      } else if (consumeItem(world, 'copper_block', 2, used)) {
        addItem(world, 'gold_ingot', 2, granted);
        addItem(world, 'emerald', 1, granted);
        headline = 'Salvaged Copper → Gold & Emerald';
        xpGain = 5;
        detail = 'Extracted high-value alloys from surplus metal.';
      } else {
        addItem(world, 'redstone_dust', 1, granted);
        headline = 'Salvage Grinder Ready';
        detail = 'Bring 4 Cobble/Bricks or 2 Copper Blocks to extract refinement materials.';
      }
      break;
    }

    case 'ancient_tree': {
      headline = 'Tree of Ancients Energized!';
      addItem(world, 'oak_sapling', 1, granted);
      addItem(world, 'wheat_crop', 2, granted);
      addItem(world, 'gold_ingot', 1, granted);
      addItem(world, 'lapis', 2, granted);
      healthDelta = 4;
      hungerDelta = 3;
      xpGain = 6;
      detail = 'Harvested city-farm blessings from the glowing roots.';
      break;
    }

    case 'mineral_cart': {
      headline = 'Battleground Mineral Cart Looted';
      addItem(world, 'raw_iron', 3, granted);
      addItem(world, 'quartz', 2, granted);
      addItem(world, 'redstone_dust', 3, granted);
      addItem(world, 'emerald', 2, granted);
      xpGain = 6;
      detail = 'Cleared rich ore shards directly from the rail cart.';
      break;
    }

    case 'bounty_board': {
      headline = 'Bounty Quest Starter Pack!';
      addItem(world, 'bread', 2, granted);
      addItem(world, 'cooked_beef', 1, granted);
      addItem(world, 'iron_ingot', 2, granted);
      addItem(world, 'emerald', 3, granted);
      if (rng() > 0.55) addItem(world, 'trial_key', 1, granted);
      xpGain = 8;
      detail = 'Claimed milestone provisions and bounty chest supplies.';
      break;
    }

    case 'erebus_rift': {
      headline = realm === 'underworld' ? 'Deep Erebus Rift Cleared' : 'Erebus Rift Cleared';
      addItem(world, realm === 'underworld' ? 'obsidian' : 'deepslate_bricks', 3, granted);
      addItem(world, pick(['quartz', 'redstone_dust', 'iron_ingot'] as const, rng), 3, granted);
      if (rng() > 0.58) addItem(world, 'diamond', 1, granted);
      xpGain = 8;
      detail = 'Recovered dungeon gear pieces and synthesis stone.';
      break;
    }

    case 'zodiac_altar': {
      const sign = pick(['Aries', 'Taurus', 'Gemini', 'Leo', 'Libra', 'Orion'] as const, rng);
      headline = `Zodiac ${sign} Boss Cleared!`;
      addItem(world, 'lapis', 3, granted);
      addItem(world, 'gold_ingot', 2, granted);
      addItem(world, rng() > 0.5 ? 'trial_key' : 'breeze_rod', 1, granted);
      xpGain = 10;
      detail = 'Constellation trial granted Aegis-grade progression relics.';
      break;
    }

    case 'eternal_spire': {
      const spire = resolveEternalSpireFloorReward((world.tickCount % 12) + 1);
      headline = `Eternal Spire Floor ${spire.floor} Cleared!`;
      addItem(world, 'quartz', spire.bonusQty + 1, granted);
      addItem(world, 'redstone_dust', spire.bonusQty, granted);
      if (spire.floor >= 7) addItem(world, 'diamond', 1, granted);
      xpGain = 6 + spire.bonusQty * 2;
      detail = 'Higher spire floors yielded stronger Runestone-grade materials.';
      break;
    }

    case 'elemental_shrine': {
      headline = 'Elemental Zone & Mount Spoils';
      addItem(world, 'copper_block', 2, granted);
      addItem(world, 'lapis', 2, granted);
      addItem(world, 'leather', 2, granted);
      if (rng() > 0.6) addItem(world, 'emerald', 3, granted);
      xpGain = 7;
      detail = 'Collected elemental scroll and mount armament materials.';
      break;
    }

    case 'twilight_banner': {
      headline = 'Twilight Clash Honor Claimed!';
      addItem(world, 'gold_ingot', 3, granted);
      addItem(world, 'iron_ingot', 2, granted);
      if (rng() > 0.55) addItem(world, 'trial_key', 1, granted);
      else addItem(world, 'lapis', 3, granted);
      xpGain = 9;
      detail = 'Earned daily guild wages and emblem-grade spoils.';
      break;
    }

    case 'angel_tavern': {
      if (!consumeItem(world, 'emerald', 3, used)) {
        ok = false;
        headline = 'Tavern Recruitment Needs 3 Emeralds';
        detail = 'Earn 3 Emeralds to trade Herosoul-grade supplies at the Tavern.';
        break;
      }
      headline = 'Astral Tavern Bundle Claimed!';
      addItem(world, 'gold_ingot', 3, granted);
      addItem(world, 'lapis', 3, granted);
      addItem(world, 'cooked_beef', 2, granted);
      if (rng() > 0.45) addItem(world, 'diamond', 1, granted);
      healthDelta = 4;
      xpGain = 9;
      detail = 'Recruited top-tier companion supplies and provisions.';
      break;
    }

    case 'gemology_board': {
      headline = 'Gemology Match Streak!';
      addItem(world, pick(['lapis', 'quartz', 'emerald'] as const, rng), 3, granted);
      addItem(world, 'redstone_dust', 2, granted);
      if (rng() > 0.68) addItem(world, 'diamond', 1, granted);
      xpGain = 6;
      detail = 'Cleared a gem-matching board for enhancement stones.';
      break;
    }

    case 'alchemy_alembic': {
      headline = 'Daily Alchemy Complete!';
      addItem(world, 'gold_ingot', 3, granted);
      addItem(world, 'quartz', 2, granted);
      addItem(world, 'emerald', 2, granted);
      xpGain = 5;
      detail = 'Transmuted free daily reagents into gold and gems.';
      break;
    }

    case 'angel_quiz': {
      headline = 'Angel Quiz Trivia Reward!';
      addItem(world, 'book', 1, granted);
      addItem(world, 'gold_ingot', 2, granted);
      if (rng() > 0.62) addItem(world, 'diamond', 1, granted);
      else addItem(world, 'lapis', 3, granted);
      xpGain = 8;
      detail = 'Answered right and opened a bonus gem chest!';
      break;
    }

    case 'tycoon_vault': {
      const tier = calculateTycoonMilestoneTier(world);
      headline = `Resource Tycoon Tier ${tier} Chest!`;
      addItem(world, 'emerald', tier + 1, granted);
      addItem(world, 'gold_ingot', tier, granted);
      if (tier >= 3) addItem(world, 'diamond', 1, granted);
      if (tier >= 4) addItem(world, 'heavy_core', 1, granted);
      xpGain = 5 + tier * 3;
      detail = 'Bonus milestone cache scaled with your real inventory wealth.';
      break;
    }

    case 'prismatic_wheel': {
      const roll = rng();
      if (roll > 0.78) {
        headline = 'Prismatic Wheel Jackpot!';
        addItem(world, 'diamond', 2, granted);
        addItem(world, 'breeze_rod', 1, granted);
        addItem(world, 'emerald', 3, granted);
        xpGain = 11;
      } else if (roll > 0.35) {
        headline = 'Prismatic Wheel Gem Prize';
        addItem(world, 'lapis', 3, granted);
        addItem(world, 'gold_ingot', 2, granted);
        xpGain = 6;
      } else {
        headline = 'Prismatic Wheel Provisions';
        addItem(world, 'cooked_beef', 2, granted);
        addItem(world, 'bread', 2, granted);
        addItem(world, 'emerald', 2, granted);
        xpGain = 4;
      }
      detail = 'Spun the rotating event wheel for bonus treasure.';
      break;
    }

    case 'djinni_lamp': {
      headline = 'Djinni Lamp Wish Granted!';
      addItem(world, 'gold_ingot', 3, granted);
      addItem(world, 'diamond', 1, granted);
      addItem(world, rng() > 0.5 ? 'trial_key' : 'lantern', 1, granted);
      healthDelta = 6;
      hungerDelta = 4;
      xpGain = 10;
      detail = 'Golden smoke gifted rare event treasures and vitality.';
      break;
    }

    case 'suspicious_sand': {
      headline = 'Archaeology Artifact Excavated!';
      addItem(world, pick(['quartz', 'bone', 'gold_ingot', 'emerald'] as const, rng), 2, granted);
      if (rng() > 0.6) addItem(world, 'trial_key', 1, granted);
      else addItem(world, rng() > 0.5 ? 'compass' : 'clock', 1, granted);
      xpGain = 6;
      detail = 'Brushed buried relics out of suspicious sand.';
      break;
    }

    case 'fishing_pier': {
      headline = 'Caught Treasure from the Water!';
      addItem(world, rng() > 0.45 ? 'cooked_beef' : 'bread', 2, granted);
      addItem(world, pick(['emerald', 'lapis', 'book'] as const, rng), 1, granted);
      if (rng() > 0.72) addItem(world, 'diamond', 1, granted);
      hungerDelta = 2;
      xpGain = 5;
      detail = 'Reeled in fresh provisions and sunken treasure.';
      break;
    }

    case 'bee_nest': {
      headline = 'Honeycomb & Bottle Harvested!';
      addItem(world, 'sweet_berries', 2, granted);
      addItem(world, 'sugar_cane', 2, granted);
      if (rng() > 0.6) addItem(world, 'gold_ingot', 1, granted);
      healthDelta = 5;
      hungerDelta = 4;
      xpGain = 4;
      detail = 'Collected sweet nectar that restored health and hunger.';
      break;
    }

    case 'composter_bin': {
      if (
        consumeItem(world, 'wheat_crop', 2, used) ||
        consumeItem(world, 'sweet_berries', 2, used) ||
        consumeItem(world, 'sugar_cane', 2, used) ||
        consumeItem(world, 'oak_sapling', 1, used)
      ) {
        addItem(world, 'bone', 2, granted);
        addItem(world, 'emerald', 1, granted);
        headline = 'Composted Organics → Bone Meal!';
        xpGain = 4;
        detail = 'Converted surplus crops into bone meal fertilizer.';
      } else {
        addItem(world, 'wheat_crop', 1, granted);
        headline = 'Composter Ready (Add Crops/Saplings)';
        detail = 'Scraped spare seeds. Bring 2 crops or 1 sapling to compost.';
      }
      break;
    }

    case 'brewing_stand': {
      if (consumeItem(world, 'red_mushroom_block', 1, used) || consumeItem(world, 'quartz', 1, used)) {
        addItem(world, 'lapis', 2, granted);
        healthDelta = 8;
        hungerDelta = 4;
        headline = 'Healing Tonic Brewed!';
        xpGain = 6;
        detail = 'Distilled a restorative potion directly into vitality.';
      } else {
        addItem(world, 'redstone_dust', 2, granted);
        healthDelta = 3;
        headline = 'Brewing Stand Ready';
        detail = 'Collected leftover glow dust. Bring mushrooms or quartz to brew.';
      }
      break;
    }

    case 'smithing_table': {
      if (consumeItem(world, 'iron_ingot', 2, used) && consumeItem(world, 'diamond', 1, used)) {
        addItem(world, 'heavy_core', 1, granted);
        addItem(world, 'breeze_rod', 1, granted);
        headline = 'Gear Upgraded at Smithing Table!';
        xpGain = 12;
        detail = 'Tempered iron & diamond into high-tier trial hardware.';
      } else if (consumeItem(world, 'raw_iron', 2, used)) {
        addItem(world, 'iron_ingot', 2, granted);
        addItem(world, 'copper_block', 1, granted);
        headline = 'Smelted & Shaped at Smithing Table';
        xpGain = 5;
        detail = 'Refined raw ore into reinforced ingots.';
      } else {
        addItem(world, 'copper_block', 1, granted);
        headline = 'Smithing Table Ready';
        detail = 'Bring 2 Raw Iron or (2 Iron + 1 Diamond) to upgrade gear.';
      }
      break;
    }

    case 'stonecutter_saw': {
      if (consumeItem(world, 'cobblestone', 2, used)) {
        addItem(world, 'deepslate_bricks', 2, granted);
        addItem(world, 'tuff_bricks', 2, granted);
        headline = 'Stone Cut into Bricks!';
        xpGain = 3;
        detail = 'Precision-cut cobblestone into architectural bricks.';
      } else if (consumeItem(world, 'stone', 2, used)) {
        addItem(world, 'quartz', 2, granted);
        headline = 'Stone Shaped into Quartz Trim';
        xpGain = 3;
        detail = 'Refined smooth stone into decorative blocks.';
      } else {
        addItem(world, 'cobblestone', 2, granted);
        headline = 'Stonecutter Ready';
        detail = 'Gathered stone offcuts. Bring 2 Cobblestone or Stone to cut.';
      }
      break;
    }

    case 'piglin_barter': {
      if (!consumeItem(world, 'gold_ingot', 1, used)) {
        ok = false;
        headline = 'Piglin Wants 1 Gold Ingot';
        detail = 'Toss 1 Gold Ingot to barter for random Nether supplies.';
        break;
      }
      headline = 'Piglin Barter Trade!';
      addItem(world, pick(['obsidian', 'quartz', 'redstone_dust', 'breeze_rod', 'iron_ingot'] as const, rng), 3, granted);
      if (rng() > 0.65) addItem(world, 'trial_key', 1, granted);
      xpGain = 6;
      detail = 'Swapped shiny gold for rare underworld materials.';
      break;
    }

    case 'trial_spawner': {
      headline = realm === 'underworld' ? 'Ominous Trial Spawner Cleared!' : 'Trial Spawner Cleared!';
      addItem(world, 'trial_key', 1, granted);
      addItem(world, 'breeze_rod', 2, granted);
      addItem(world, 'copper_block', 2, granted);
      if (rng() > 0.62) addItem(world, 'heavy_core', 1, granted);
      xpGain = 11;
      detail = 'Conquered the trial cage and claimed its vault key!';
      break;
    }

    case 'dripstone_cauldron': {
      headline = 'Dripstone Cauldron Harvested';
      addItem(world, realm === 'underworld' ? 'obsidian' : 'cobblestone', 3, granted);
      addItem(world, pick(['coal', 'iron_ingot', 'copper_block'] as const, rng), 1, granted);
      xpGain = 4;
      detail = 'Collected renewable minerals formed beneath pointed dripstone.';
      break;
    }

    case 'sniffer_nest': {
      headline = 'Mob Nest Gifts Gathered!';
      addItem(world, 'oak_sapling', 1, granted);
      addItem(world, 'bone', 1, granted);
      addItem(world, 'sweet_berries', 2, granted);
      if (rng() > 0.55) addItem(world, 'emerald', 2, granted);
      xpGain = 5;
      detail = 'Collected shed seeds and friendly mob morning gifts.';
      break;
    }

    case 'item_display': {
      headline = 'Framed World Relic Taken!';
      addItem(world, pick(['compass', 'clock', 'book', 'gold_ingot'] as const, rng), 1, granted);
      if (rng() > 0.6) addItem(world, 'diamond', 1, granted);
      xpGain = 6;
      detail = 'Retrieved a prized artifact straight off the wall frame.';
      break;
    }

    case 'marketplace_rack': {
      if (!consumeItem(world, 'emerald', 2, used)) {
        ok = false;
        headline = 'Marketplace Rack Needs 2 Emeralds';
        detail = 'Gather 2 Emeralds to pick up avatar-grade gear and tools.';
        break;
      }
      headline = 'Marketplace Gear Purchased!';
      addItem(world, pick(['bookshelf', 'compass', 'clock', 'copper_block'] as const, rng), 1, granted);
      addItem(world, 'gold_ingot', 1, granted);
      if (rng() > 0.65) addItem(world, 'diamond', 1, granted);
      xpGain = 5;
      detail = 'Acquired equipped gear directly into your survival inventory.';
      break;
    }

    case 'free_ugc_plinth': {
      headline = 'Free Marketplace Item Claimed!';
      addItem(world, pick(['wool', 'leather', 'stick', 'sweet_berries'] as const, rng), 2, granted);
      if (rng() > 0.55) addItem(world, pick(['book', 'emerald'] as const, rng), 1, granted);
      xpGain = 3;
      detail = 'Claimed a permanently free community item into your bag.';
      break;
    }

    case 'promo_terminal': {
      headline = 'Promo Code Redeemed!';
      addItem(world, pick(['redstone_dust', 'lapis', 'quartz'] as const, rng), 2, granted);
      if (rng() > 0.62) addItem(world, 'trial_key', 1, granted);
      xpGain = 5;
      detail = 'Unlocked an exclusive promotional reward bundle.';
      break;
    }

    case 'event_hub_gate': {
      headline = realm === 'underworld' ? 'Deep Code Hub Unlocked!' : 'Experience Code Hub Reward!';
      addItem(world, 'emerald', 2, granted);
      addItem(world, pick(['gold_ingot', 'copper_block'] as const, rng), 2, granted);
      if (rng() > 0.6) addItem(world, 'breeze_rod', 1, granted);
      xpGain = 7;
      detail = 'Claimed promotional gear from the realm hub arch.';
      break;
    }

    case 'hunt_badge_stand': {
      headline = 'Event Quest Badge Earned!';
      addItem(world, 'trial_key', 1, granted);
      addItem(world, 'lapis', 2, granted);
      if (rng() > 0.55) addItem(world, 'diamond', 1, granted);
      healthDelta = 4;
      xpGain = 9;
      detail = 'Completed the platform event challenge and earned a badge drop.';
      break;
    }

    case 'timed_gift_box': {
      headline = 'Mystery Gift Box Unwrapped!';
      addItem(world, pick(['diamond', 'gold_ingot', 'cooked_beef', 'emerald'] as const, rng), 2, granted);
      addItem(world, 'bread', 1, granted);
      xpGain = 6;
      detail = 'Seasonal gift unwrapped into surprise supplies.';
      break;
    }

    case 'ugc_prize_wheel': {
      headline = 'UGC Limited Wheel Prize!';
      const roll = rng();
      if (roll > 0.78) {
        addItem(world, 'heavy_core', 1, granted);
        addItem(world, 'diamond', 1, granted);
      } else if (roll > 0.42) {
        addItem(world, 'breeze_rod', 1, granted);
        addItem(world, 'emerald', 2, granted);
      } else {
        addItem(world, 'lapis', 2, granted);
        addItem(world, 'gold_ingot', 1, granted);
      }
      xpGain = 8;
      detail = 'Won a limited-run drop directly from the spinning wheel.';
      break;
    }

    case 'gift_card_stand': {
      headline = 'Rewards Gift Card Claimed!';
      addItem(world, 'gold_ingot', 2, granted);
      addItem(world, 'emerald', 2, granted);
      addItem(world, 'book', 1, granted);
      if (rng() > 0.65) addItem(world, 'trial_key', 1, granted);
      xpGain = 5;
      detail = 'Redeemed promotional card value for survival supplies.';
      break;
    }

    case 'limited_trader': {
      if (consumeItem(world, 'gold_ingot', 2, used)) {
        addItem(world, 'diamond', 1, granted);
        addItem(world, 'emerald', 2, granted);
        headline = 'Limited Item Trade Complete!';
        xpGain = 7;
        detail = 'Swapped 2 Gold Ingots for a rare limited bundle.';
      } else if (consumeItem(world, 'iron_ingot', 2, used)) {
        addItem(world, 'lapis', 2, granted);
        addItem(world, 'quartz', 2, granted);
        headline = 'Limited Material Swap Complete!';
        xpGain = 5;
        detail = 'Swapped 2 Iron Ingots for enchanting minerals.';
      } else {
        ok = false;
        headline = 'Trader Needs 2 Gold or Iron Ingots';
        detail = 'Bring 2 Gold or Iron Ingots to swap for limited-tier items.';
      }
      break;
    }

    case 'ugc_studio_desk': {
      if (
        consumeItem(world, 'oak_log', 2, used) ||
        consumeItem(world, 'wool', 2, used) ||
        consumeItem(world, 'leather', 2, used)
      ) {
        addItem(world, 'bookshelf', 1, granted);
        addItem(world, 'emerald', 2, granted);
        headline = 'Custom UGC Item Created!';
        xpGain = 7;
        detail = 'Crafted and published a custom piece straight into your bag.';
      } else {
        addItem(world, 'book', 1, granted);
        addItem(world, 'stick', 1, granted);
        headline = 'Creator Desk Ready';
        detail = 'Grabbed sketch tools. Bring 2 Oak Logs, Wool, or Leather to craft.';
      }
      break;
    }

    case 'egg_hatchery': {
      headline = 'Mystery Egg Hatched!';
      addItem(world, pick(['raw_beef', 'cooked_beef', 'bone', 'emerald'] as const, rng), 2, granted);
      const rareRoll = rng();
      if (rareRoll > 0.8) {
        addItem(world, 'heavy_core', 1, granted);
      } else if (rareRoll > 0.52) {
        addItem(world, 'diamond', 1, granted);
      }
      xpGain = 6;
      detail = 'Rolled randomized rarity loot from the hatchery nest.';
      break;
    }

    case 'login_streak_clock': {
      const streak = resolveRobloxLoginStreakTier((world.tickCount % 7) + 1);
      headline = `Daily Streak & AFK Bonus (Day ${streak.day}/7)!`;
      addItem(world, 'bread', streak.bonusQty, granted);
      addItem(world, 'sweet_berries', 2, granted);
      addItem(world, 'emerald', streak.bonusQty, granted);
      if (streak.day >= 4) addItem(world, 'lapis', 2, granted);
      healthDelta = 4;
      hungerDelta = 4;
      xpGain = 5;
      detail = 'Accumulated check-in and time-based chamber rewards.';
      break;
    }

    case 'stealth_barrel': {
      const spec = OPEN_ZONE_APPROACHES.stealth;
      headline = `${spec.label} Ambush!`;
      addItem(world, 'arrow', 4, granted);
      addItem(world, 'feather', 2, granted);
      if (rng() > 0.45) addItem(world, 'emerald', 1, granted);
      xpGain = 6;
      detail = `Slipped past patrols (${Math.round(spec.stealthBonusDmg * 100)}% stealth strike bonus).`;
      break;
    }

    case 'disguise_wardrobe': {
      const spec = OPEN_ZONE_APPROACHES.disguise;
      headline = `${spec.label} Acquired!`;
      addItem(world, 'leather', 2, granted);
      addItem(world, 'wool', 2, granted);
      addItem(world, 'emerald', 2, granted);
      xpGain = 7;
      detail = `Detection dropped to ${Math.round(spec.detectionMult * 100)}% across open zones.`;
      break;
    }

    case 'signal_jammer': {
      headline = 'Faction Signal Jammed!';
      addItem(world, 'redstone_dust', 4, granted);
      addItem(world, 'iron_ingot', 1, granted);
      if (rng() > 0.5) addItem(world, 'lapis', 2, granted);
      xpGain = 7;
      detail = 'Suppressed alert relay and cooled nearby ecosystem hostility.';
      break;
    }

    case 'weather_vane': {
      const weatherKeys = ['clear', 'rain', 'fog', 'storm', 'night'] as const;
      const w = weatherKeys[world.tickCount % weatherKeys.length];
      const mod = ECOSYSTEM_WEATHER_MODS[w];
      headline = `Ecosystem Shift: ${w.toUpperCase()}!`;
      addItem(world, w === 'storm' || w === 'rain' ? 'quartz' : 'coal', 2, granted);
      addItem(world, 'emerald', 1, granted);
      xpGain = 5;
      detail = `Sight ×${mod.sightMult} · Sound ×${mod.soundMult} · Shock ×${mod.shockMult}.`;
      break;
    }

    case 'parry_dummy': {
      const syn = evaluateCombatSynergy({ comboChain: 3, fromStealth: true, attackElement: 'physical' });
      headline = `Melee Synergy Drill (${syn.multiplier}×)!`;
      addItem(world, 'stick', 2, granted);
      addItem(world, 'iron_ingot', 1, granted);
      if (rng() > 0.6) addItem(world, 'gold_ingot', 1, granted);
      xpGain = 6;
      detail = 'Sharpened poise parry timing and kinetic follow-through.';
      break;
    }

    case 'oil_brazier': {
      const syn = evaluateCombatSynergy({ comboChain: 2, targetOiled: true, attackElement: 'fire' });
      headline = `Environmental Combustion (${syn.multiplier}×)!`;
      addItem(world, 'coal', 3, granted);
      addItem(world, 'blaze_powder', 1, granted);
      addItem(world, 'cooked_beef', 1, granted);
      xpGain = 7;
      detail = 'Improvised an oil-plus-fire trap for bonus elemental stagger.';
      break;
    }

    case 'boss_totem': {
      const ratio = 0.25 + (world.tickCount % 3) * 0.3;
      const phase = resolveBossPhase(ratio);
      headline = `Phase ${phase.phase}: ${phase.name}!`;
      addItem(world, 'gold_ingot', 2, granted);
      addItem(world, 'emerald', 2, granted);
      if (phase.phase === 3) addItem(world, 'diamond', 1, granted);
      xpGain = 10;
      detail = `Weak to ${phase.weaknessElement} · zero static QTE prompts.`;
      break;
    }

    case 'reality_rift': {
      const next = toggleParallelReality((world.tickCount & 1) === 0 ? 'prime' : 'echo');
      headline = `Parallel Reality: ${next.toUpperCase()}!`;
      addItem(world, 'ender_pearl', 1, granted);
      addItem(world, 'quartz', 2, granted);
      if (next === 'echo') addItem(world, 'lapis', 2, granted);
      xpGain = 8;
      detail = `Shifted seamlessly into the ${next} layer mid-exploration.`;
      break;
    }

    case 'loadout_rack': {
      const builds = ['vanguard', 'infiltrator', 'arcanist', 'artisan'] as const;
      const nextBuild = cycleCharacterBuild(builds[world.tickCount % builds.length]);
      const spec = CHARACTER_BUILDS[nextBuild];
      headline = `Build Swapped: ${spec.label}!`;
      addItem(world, 'iron_ingot', 2, granted);
      addItem(world, 'leather', 1, granted);
      xpGain = 5;
      detail = `Speed ×${spec.speedMult} · Damage ×${spec.damageMult} · Stealth ×${spec.stealthMult}.`;
      break;
    }

    case 'companion_horn': {
      const pacing = cycleCompanionPacing('stay');
      headline = `Companion Rally (${pacing})!`;
      addItem(world, 'bread', 2, granted);
      addItem(world, 'bone', 2, granted);
      addItem(world, 'emerald', 1, granted);
      healthDelta = 2;
      xpGain = 6;
      detail = 'Broadcast a diegetic spatial-audio rally to sync duo tactics.';
      break;
    }

    case 'accessibility_bell': {
      headline = 'Sanctuary Bell Tuned!';
      addItem(world, 'sweet_berries', 3, granted);
      addItem(world, 'bread', 1, granted);
      healthDelta = 6;
      hungerDelta = 4;
      xpGain = 4;
      detail = 'Adaptive difficulty, safe-motion comfort, and auto-QTE ready.';
      break;
    }

    case 'season_monolith': {
      headline = 'Seasonal Challenge Progressed!';
      addItem(world, 'emerald', 2, granted);
      addItem(world, 'lapis', 2, granted);
      if (rng() > 0.55) addItem(world, 'diamond', 1, granted);
      xpGain = 9;
      detail = 'Advanced live-ops season tier and unlocked cosmetic credit.';
      break;
    }
  }

  let pacingDecision: PacingDropDecision | undefined;
  if (ok && pacingConfig) {
    pacingDecision = resolvePacingDropOutcome(kind, meta.respawnSec, pacingConfig, rng);
    if (pacingDecision.materialBonusQty > 0) {
      const matPool =
        realm === 'underworld'
          ? (['raw_iron', 'redstone_dust', 'quartz', 'obsidian'] as const)
          : (['raw_iron', 'iron_ingot', 'coal', 'lapis'] as const);
      addItem(world, pick(matPool, rng), pacingDecision.materialBonusQty, granted);
    }
    if (pacingDecision.rarity === 'legendary') xpGain += 6;
    else if (pacingDecision.rarity === 'epic') xpGain += 4;
    else if (pacingDecision.rarity === 'rare') xpGain += 2;
    detail = `${detail} [${pacingDecision.note}]`;
  }

  if (xpGain > 0) {
    addXpToSurvival(world.survival, xpGain);
  }
  if (healthDelta !== 0) {
    world.survival.health = Math.max(1, Math.min(20, world.survival.health + healthDelta));
  }
  if (hungerDelta > 0) {
    world.survival.hunger = Math.min(20, world.survival.hunger + hungerDelta);
    world.survival.saturation = Math.min(20, world.survival.saturation + Math.ceil(hungerDelta * 0.5));
  }

  syncSurvivalChecklist(world);

  const outcome: WorldLootOutcome = {
    ok,
    kind,
    realm,
    headline,
    detail,
    itemsGranted: granted,
    usedItems: used,
    xpGain,
    healthDelta,
    hungerDelta,
    colorHex: ok ? meta.colorHex : '#f87171',
    ...(pacingDecision ? { pacingDecision } : {}),
  };
  world.lastLog = `${headline}: ${formatLootSummary(outcome)}`;
  return outcome;
}
