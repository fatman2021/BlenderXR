import {
  type CardinalDir,
  type CeilingBlockType,
  type RedstoneCell,
  type RedstoneCircuitState,
  type RedstoneSimulationResult,
  type StructuralBaseType,
  type TopComponentType,
  simulateRedstoneCircuit,
} from './redstoneFundamentals';
import {
  canPickaxeMineRedstone,
  REDSTONE_CRAFTING_RECIPES,
  type PickaxeTier,
} from './redstoneGuide';
import {
  getTactileSoundProfile,
  type BlockAudioMaterial,
  type BlockTextureStyle,
  type CopperStage,
} from './minecraftBlockCraft';
import type {
  Redstone3DDioramaCell,
  RedstoneColorMatrixPayload,
} from './viewportTabSync';
import {
  TNT_FUSE_TICKS,
  getNoteBlockInfo,
  playNoteBlockTone,
  stepBellMechanism,
  stepEdgeDoorMechanism,
  stepRailMinecart,
  simulateTntDetonation,
  triggerDropperOrDispenser,
  COMMAND_BLOCK_MODES,
} from './redstoneMechanisms';

import type {
  ArchitecturalProp,
  BuildComparisonId,
} from './minecraftBuildCraft';
import {
  addXpToSurvival,
  consumeBestFood,
  createInitialSurvivalState,
  evaluateSurvivalChecklist,
  LIBRARIAN_TRADE_POOL,
  stepFurnaceSmelting,
  SURVIVAL_CRAFTING_RECIPES,
  type SurvivalBiomeId,
  type SurvivalSimState,
} from './minecraftSurvivalGuide';
import {
  ensureEndlessEntitiesInRadius,
  type WorldVoxelKind,
} from './minecraftEndlessWorld';

export type MinecraftWorldPresetId =
  | 'plate_door_house'
  | 'redstone_tower_challenge'
  | 'tx_quirks_lab'
  | 'charged_blocks_lab'
  | 'mechanisms_lab'
  | 'hidden_textures_gallery'
  | 'survival_50_world'
  | 'survival_day1_meadow'
  | 'survival_village_farm'
  | 'survival_desert_tundra'
  | 'survival_enchant_base'
  | 'build_rules_cottage'
  | 'gradient_studio_yard'
  | 'lever_lamp_lab'
  | 'torch_inverter'
  | 'repeater_lock_bridge'
  | 'piston_minecart_yard'
  | 'dropper_comparator_vault'
  | 'jungle_temple_trap'
  | 'ancient_city_sculk'
  | 'trial_chamber_121'
  | 'flat_sandbox';

export type WorldBlockOverlay =
  | 'none'
  | 'redstone_ore'
  | 'deepslate_redstone_ore'
  | 'copper_block'
  | 'amethyst_block'
  | 'smithing_table'
  | 'composter'
  | 'loom'
  | 'barrel'
  | 'smoker'
  | 'blast_furnace'
  | 'stonecutter'
  | 'daylight_detector_block'
  | 'andesite'
  | 'red_mushroom_block'
  | 'mushroom_pores'
  | 'glow_lichen'
  | 'sculk_vein'
  | 'painting_back'
  | 'bee_nest'
  | 'jungle_planks'
  | 'gold_block'
  | 'beehive'
  | 'chiseled_bookshelf'
  | 'moss_block'
  | 'azalea_bush'
  | 'shulker_box'
  | 'oak_planks'
  | 'quartz_pillar'
  | 'calcite'
  | 'polished_diorite'
  | 'pale_oak_log'
  | 'mushroom_stem'
  | 'resin_block'
  | 'terracotta'
  | 'red_terracotta'
  | 'cobblestone'
  | 'mossy_cobblestone'
  | 'deepslate_bricks'
  | 'dark_oak_planks'
  | 'spruce_planks'
  | 'emerald_ore'
  | 'lantern'
  | 'red_flowers'
  | 'oak_log'
  | 'oak_leaves'
  | 'crafting_table'
  | 'furnace'
  | 'torch'
  | 'bed'
  | 'coal_ore'
  | 'iron_ore'
  | 'copper_ore'
  | 'diamond_ore'
  | 'lapis_ore'
  | 'water'
  | 'farmland'
  | 'wheat_crop'
  | 'hay_bale'
  | 'short_grass'
  | 'sweet_berries'
  | 'ice_block'
  | 'sand'
  | 'bookshelf'
  | 'enchanting_table'
  | 'oak_sapling'
  | 'obsidian'
  | 'sugar_cane'
  | 'lectern'
  | 'mob_spawner'
  | 'tuff_bricks'
  | 'trial_vault';

export type BlockFaceOrientation = 'normal' | 'ceiling_flip' | 'floor_inverted' | 'reversed_back';
export type BlockSurfaceOverlay = 'none' | 'glow_lichen' | 'sculk_vein';

export interface MinecraftCellMeta {
  ore: WorldBlockOverlay;
  copperStage: CopperStage;
  copperAgeTicks: number;
  flippedCeiling: boolean;
  faceOrientation: BlockFaceOrientation;
  surfaceOverlay: BlockSurfaceOverlay;
  repeaterLocked: boolean;
  buttonTicksRemaining: number;
  observerPulseTicks: number;
  sculkPulseTicks: number;
  targetPulseTicks: number;
  oreGlowTicks: number;
  prevNeighborSignature: string;
  doorManualOpen?: boolean;
  prevMechPowered?: boolean;
  notePitch?: number;
  tntFuseTicks?: number;
  hopperBuffer?: number;
  commandMode?: 'impulse' | 'chain' | 'repeating';
}

export interface MinecraftWorldPresetMeta {
  id: MinecraftWorldPresetId;
  label: string;
  biome: string;
  description: string;
}

export const MINECRAFT_WORLD_PRESETS: MinecraftWorldPresetMeta[] = [
  {
    id: 'plate_door_house',
    label: 'Cottage Entry & Ore Vein',
    biome: 'Overworld Meadow',
    description: 'Walk onto wooden pressure plates to open oak doors, flip ceiling workstations, and mine redstone ore.',
  },
  {
    id: 'redstone_tower_challenge',
    label: 'Redstone Tower Challenge (West vs East)',
    biome: 'Twin-Tower Signal Lab',
    description: 'Debug the West Broken Tower against the lit East Reference Tower: clear the staircase-cutting stone block [2,3], rotate the backwards repeater [1,2] with [R], and fix the Quirk-4 stray wire [4,1]!',
  },
  {
    id: 'tx_quirks_lab',
    label: 'Power Transmission & 4 Quirks Lab',
    biome: 'Wiring Engineering Yard',
    description: 'Experiment live with 15-block decay, backwards Repeaters, Staircase Edge-Cutting, overhead Ceiling Lamps, Quirk 1 (Dot -> 3 Lamps), Quirk 3 (Alongside Bypass), and Quirk 4 (Turn-Away)!',
  },
  {
    id: 'charged_blocks_lab',
    label: 'Ch.3 Charged Blocks & Weak/Strong Lab',
    biome: 'Conduction & OCB Bench',
    description: 'Compare Weakly-Charged (Wire) vs Strongly-Charged (Repeater/Lever) OCBs, Slime (OCB) vs Glowstone/Glass/Slab (Non-OCB), 3-Lamp Terminology Nightmare, Non-Chaining, and 6-Dir Pedestal Power!',
  },
  {
    id: 'mechanisms_lab',
    label: 'Ch.4 Mechanisms, Hoppers & Rails Lab',
    biome: 'Mechanisms Proving Ground',
    description: 'Test Edge Doors vs Iron Doors, Bells, Note Block 16-instruments, Pistons (12-block limit & Java QC), Inverted Hoppers, Dropper/Dispenser, Water-Submerged TNT Cannon & Rails Trio!',
  },
  {
    id: 'hidden_textures_gallery',
    label: 'Hidden Textures & Build Tricks',
    biome: 'Block Studio Gallery',
    description: 'Explore overhead Smithing/Crafting ceilings, Barrel & Spiral Shulker floors, Backwards Furnace, Observer 4-faces, peeled Mushroom Pores, and Glow Lichen overlays.',
  },
  {
    id: 'survival_50_world',
    label: 'First 50 Things Survival: Cane, Wolf & Mending',
    biome: 'Overworld Starter Hub',
    description: 'Complete 50-Things survival setup: Spawn marker, Sugar Cane + River diving, tameable Wolf, Diamond Pick & Obsidian, Torch-secured Mob Spawner, 15 Bookshelves & Mending Villager!',
  },
  {
    id: 'survival_day1_meadow',
    label: 'Survival Day 1: Wood, Cave & Sheep',
    biome: 'Oak Meadow & Cave',
    description: 'Step 1–4 Survival start: chop Oak Logs, craft tools, cook meat/charcoal in Furnace, place Torches & Bed, and mine Coal + cream Iron Ore.',
  },
  {
    id: 'survival_village_farm',
    label: 'Survival Village: Hay, Golem & Crops',
    biome: 'Village Outskirts',
    description: 'Harvest Hay Bales for Bread, shelter behind Doors (barricade against night zombies!), farm Wheat near Water, and meet the Iron Golem.',
  },
  {
    id: 'survival_desert_tundra',
    label: 'Harsh Biomes: Desert & Snowy Ice',
    biome: 'Desert / Taiga Split',
    description: 'Hunt Desert Rabbits, harvest Sweet Berry bushes, and break Frozen River Ice to catch Raw Fish for cooking.',
  },
  {
    id: 'survival_enchant_base',
    label: 'Upgraded Base: Farm, Pen & Enchanting',
    biome: 'Fortified Base',
    description: 'Step 5–6 Base: Bucket Water + Hoe Farmland, fenced Cow/Sheep breeding pen, Sapling grove, and Bookshelf-ringed Enchanting Table.',
  },
  {
    id: 'build_rules_cottage',
    label: '3-Rule Cozy Cottage (Before/After)',
    biome: 'Builder Workshop',
    description: 'Compare a 3-Rule Cottage (shaded copper roof overhang, ridge fences, shutters, matching red flowers & lanterns) against plain/vomit boxes.',
  },
  {
    id: 'gradient_studio_yard',
    label: 'Gradient, Dithering & Glass Yard',
    biome: 'Color Theory Arena',
    description: 'Walk around shaded rock gradients, Froglight Sun highlights, checkerboard dithering, Resonance/Resin blends, and tinted glass overlays.',
  },
  {
    id: 'lever_lamp_lab',
    label: 'Conductive Block & Glass Test',
    biome: 'Stone Redstone Yard',
    description: 'Compare charged stone vs transparent glass conduction with live levers and redstone lamps.',
  },
  {
    id: 'torch_inverter',
    label: 'Torch Inverter & Night Lamp',
    biome: 'Dusk Courtyard',
    description: 'Redstone torch NOT inverter paired with a nighttime-inverted daylight sensor streetlamp.',
  },
  {
    id: 'repeater_lock_bridge',
    label: 'Repeater Delay & Side-Lock',
    biome: 'Bridge Overpass',
    description: 'Side-powered repeaters lock output state; adjust 1–4 tick delays and observe 15-block wire decay.',
  },
  {
    id: 'piston_minecart_yard',
    label: 'Piston Slime & Rail Yard',
    biome: 'Minecart Depot',
    description: 'Sticky pistons extend slime blocks while powered rails propel an active minecart across the yard.',
  },
  {
    id: 'dropper_comparator_vault',
    label: 'Dropper -> Chest Comparator',
    biome: 'Storage Vault',
    description: 'Press the button to push items from a Dropper into a Chest; the Comparator outputs analog fill level.',
  },
  {
    id: 'jungle_temple_trap',
    label: 'Jungle Temple Trap',
    biome: 'Jungle Temple',
    description: 'Pressure plates arm dispensers firing toward a bullseye Target Block and TNT chamber.',
  },
  {
    id: 'ancient_city_sculk',
    label: 'Ancient City Sculk Lab',
    biome: 'Deep Dark (-59)',
    description: 'Player footsteps vibrate Sculk Sensors wirelessly; mine Deepslate Redstone Ore with Iron+ pickaxes.',
  },
  {
    id: 'trial_chamber_121',
    label: '1.21 Trial Chambers & Breeze Vault',
    biome: 'Copper Trial Chamber',
    description: 'Tuff Bricks & Copper Chamber with Trial Spawner, Pressure-Plate Trap, Redstone Lamp, and Trial Vault (unlocks Heavy Core for Mace!).',
  },
  {
    id: 'flat_sandbox',
    label: 'Flat Creative Sandbox',
    biome: 'Superflat Stone',
    description: 'Open 10x6 chunk ready for custom redstone builds, crafting tests, and block palettes.',
  },
];

export interface MinecraftPlaceableItem {
  id: string;
  label: string;
  badge: string;
  kind: 'top' | 'base' | 'ore';
  topType?: TopComponentType;
  baseType?: StructuralBaseType;
  oreType?: WorldBlockOverlay;
  color: string;
}

export const MINECRAFT_PLACEABLE_ITEMS: MinecraftPlaceableItem[] = [
  { id: 'wire', label: 'Redstone Dust', badge: 'DUST', kind: 'top', topType: 'wire', color: '#dc2626' },
  { id: 'lever', label: 'Lever', badge: 'LEV', kind: 'top', topType: 'lever', color: '#ef4444' },
  { id: 'pressure_plate', label: 'Pressure Plate', badge: 'PLT', kind: 'top', topType: 'pressure_plate', color: '#d97706' },
  { id: 'button', label: 'Stone Button', badge: 'BTN', kind: 'top', topType: 'button', color: '#9ca3af' },
  { id: 'redstone_torch', label: 'Redstone Torch', badge: 'TOR', kind: 'top', topType: 'redstone_torch', color: '#f87171' },
  { id: 'redstone_block', label: 'Redstone Block', badge: 'RBLK', kind: 'top', topType: 'redstone_block', color: '#b91c1c' },
  { id: 'repeater', label: 'Repeater', badge: 'REP', kind: 'top', topType: 'repeater', color: '#fb923c' },
  { id: 'comparator', label: 'Comparator', badge: 'CMP', kind: 'top', topType: 'comparator', color: '#c084fc' },
  { id: 'lamp', label: 'Redstone Lamp', badge: 'LMP', kind: 'top', topType: 'lamp', color: '#facc15' },
  { id: 'door', label: 'Oak Door', badge: 'DOOR', kind: 'top', topType: 'door', color: '#b45309' },
  { id: 'iron_door', label: 'Iron Door', badge: 'IDOR', kind: 'top', topType: 'iron_door', color: '#cbd5e1' },
  { id: 'trapdoor', label: 'Oak Trapdoor', badge: 'TRAP', kind: 'top', topType: 'trapdoor', color: '#92400e' },
  { id: 'fence_gate', label: 'Oak Fence Gate', badge: 'GATE', kind: 'top', topType: 'fence_gate', color: '#a16207' },
  { id: 'bell', label: 'Village Bell', badge: 'BELL', kind: 'top', topType: 'bell', color: '#eab308' },
  { id: 'hopper', label: 'Hopper', badge: 'HOP', kind: 'top', topType: 'hopper', color: '#475569' },
  { id: 'piston', label: 'Piston', badge: 'PST', kind: 'top', topType: 'piston', color: '#64748b' },
  { id: 'sticky_piston', label: 'Sticky Piston', badge: 'SPST', kind: 'top', topType: 'sticky_piston', color: '#84cc16' },
  { id: 'slime', label: 'Slime Block', badge: 'SLM', kind: 'top', topType: 'slime', color: '#4ade80' },
  { id: 'dispenser', label: 'Dispenser', badge: 'DISP', kind: 'top', topType: 'dispenser', color: '#6b7280' },
  { id: 'dropper', label: 'Dropper', badge: 'DROP', kind: 'top', topType: 'dropper', color: '#52525b' },
  { id: 'chest', label: 'Chest', badge: 'CHST', kind: 'top', topType: 'chest', color: '#a16207' },
  { id: 'observer', label: 'Observer', badge: 'OBS', kind: 'top', topType: 'observer', color: '#fb7185' },
  { id: 'sculk_sensor', label: 'Sculk Sensor', badge: 'SLK', kind: 'top', topType: 'sculk_sensor', color: '#06b6d4' },
  { id: 'daylight_detector', label: 'Daylight Sensor', badge: 'DAY', kind: 'top', topType: 'daylight_detector', color: '#38bdf8' },
  { id: 'target_block', label: 'Target Block', badge: 'TGT', kind: 'top', topType: 'target_block', color: '#f43f5e' },
  { id: 'powered_rail', label: 'Powered Rail', badge: 'PRAIL', kind: 'top', topType: 'powered_rail', color: '#f59e0b' },
  { id: 'rail', label: 'Regular Rail', badge: 'RAIL', kind: 'top', topType: 'rail', color: '#94a3b8' },
  { id: 'activator_rail', label: 'Activator Rail', badge: 'ARAIL', kind: 'top', topType: 'activator_rail', color: '#ef4444' },
  { id: 'note_block', label: 'Note Block', badge: 'NOTE', kind: 'top', topType: 'note_block', color: '#78350f' },
  { id: 'tnt', label: 'TNT', badge: 'TNT', kind: 'top', topType: 'tnt', color: '#dc2626' },
  { id: 'command_block', label: 'Command Block', badge: 'CMD', kind: 'top', topType: 'command_block', color: '#d98c58' },
  { id: 'base_glass', label: 'Glass Block (Non-OCB)', badge: 'GLS', kind: 'base', baseType: 'glass', color: '#38bdf8' },
  { id: 'base_wood', label: 'Oak Planks (OCB)', badge: 'WOOD', kind: 'base', baseType: 'wood', color: '#a16207' },
  { id: 'base_stone', label: 'Stone Block (OCB)', badge: 'STN', kind: 'base', baseType: 'stone', color: '#64748b' },
  { id: 'base_dirt', label: 'Dirt Block (OCB)', badge: 'DRT', kind: 'base', baseType: 'dirt', color: '#784e30' },
  { id: 'base_slime', label: 'Slime Base (OCB)', badge: 'SLM', kind: 'base', baseType: 'slime', color: '#4ade80' },
  { id: 'base_glowstone', label: 'Glowstone (Non-OCB)', badge: 'GLW', kind: 'base', baseType: 'glowstone', color: '#fde047' },
  { id: 'base_leaves', label: 'Oak Leaves (Non-OCB)', badge: 'LEAV', kind: 'base', baseType: 'leaves', color: '#22c55e' },
  { id: 'base_ice', label: 'Ice Block (Non-OCB)', badge: 'ICE', kind: 'base', baseType: 'ice', color: '#7dd3fc' },
  { id: 'base_slab', label: 'Stone Slab (Non-OCB)', badge: 'SLAB', kind: 'base', baseType: 'slab', color: '#94a3b8' },
  { id: 'base_stairs', label: 'Oak Stairs (Non-OCB)', badge: 'STR', kind: 'base', baseType: 'stairs', color: '#b45309' },
  { id: 'copper_block', label: 'Copper Block', badge: 'COP', kind: 'ore', oreType: 'copper_block', color: '#ea580c' },
  { id: 'resin_block', label: 'Resin Bricks', badge: 'RSN', kind: 'ore', oreType: 'resin_block', color: '#eb6f1f' },
  { id: 'terracotta', label: 'Terracotta', badge: 'TER', kind: 'ore', oreType: 'terracotta', color: '#985d45' },
  { id: 'red_terracotta', label: 'Red Terracotta', badge: 'RTER', kind: 'ore', oreType: 'red_terracotta', color: '#8e3b31' },
  { id: 'cobblestone', label: 'Cobblestone', badge: 'COB', kind: 'ore', oreType: 'cobblestone', color: '#7a7a7a' },
  { id: 'mossy_cobblestone', label: 'Mossy Cobble', badge: 'MOS', kind: 'ore', oreType: 'mossy_cobblestone', color: '#596e4b' },
  { id: 'deepslate_bricks', label: 'Deepslate Bricks', badge: 'DEP', kind: 'ore', oreType: 'deepslate_bricks', color: '#3b3c44' },
  { id: 'dark_oak_planks', label: 'Dark Oak Planks', badge: 'DRK', kind: 'ore', oreType: 'dark_oak_planks', color: '#462c18' },
  { id: 'spruce_planks', label: 'Spruce Planks', badge: 'SPR', kind: 'ore', oreType: 'spruce_planks', color: '#6e4c2a' },
  { id: 'lantern', label: 'Warm Lantern', badge: 'LAN', kind: 'ore', oreType: 'lantern', color: '#fbbf24' },
  { id: 'red_flowers', label: 'Red Poppy Flowers', badge: 'FLW', kind: 'ore', oreType: 'red_flowers', color: '#ef4444' },
  { id: 'redstone_ore', label: 'Redstone Ore', badge: 'ORE', kind: 'ore', oreType: 'redstone_ore', color: '#ef4444' },
  { id: 'emerald_ore', label: 'Emerald Ore', badge: 'EMR', kind: 'ore', oreType: 'emerald_ore', color: '#22c55e' },
  { id: 'smithing_table', label: 'Smithing Table', badge: 'SMT', kind: 'ore', oreType: 'smithing_table', color: '#475569' },
  { id: 'composter', label: 'Composter', badge: 'CMPB', kind: 'ore', oreType: 'composter', color: '#8b5e34' },
  { id: 'loom', label: 'Loom', badge: 'LOOM', kind: 'ore', oreType: 'loom', color: '#9c7853' },
  { id: 'barrel', label: 'Barrel', badge: 'BRL', kind: 'ore', oreType: 'barrel', color: '#835933' },
  { id: 'smoker', label: 'Smoker', badge: 'SMK', kind: 'ore', oreType: 'smoker', color: '#5a524a' },
  { id: 'blast_furnace', label: 'Blast Furnace', badge: 'BLST', kind: 'ore', oreType: 'blast_furnace', color: '#4f5259' },
  { id: 'stonecutter', label: 'Stonecutter', badge: 'SCUT', kind: 'ore', oreType: 'stonecutter', color: '#85858a' },
  { id: 'shulker_box', label: 'Shulker Box', badge: 'SHLK', kind: 'ore', oreType: 'shulker_box', color: '#7e3f98' },
  { id: 'chiseled_bookshelf', label: 'Chiseled Bookshelf', badge: 'CHSL', kind: 'ore', oreType: 'chiseled_bookshelf', color: '#8d6840' },
  { id: 'bee_nest', label: 'Bee Nest', badge: 'BNST', kind: 'ore', oreType: 'bee_nest', color: '#d4a14a' },
  { id: 'beehive', label: 'Beehive', badge: 'BHIV', kind: 'ore', oreType: 'beehive', color: '#b38953' },
  { id: 'red_mushroom_block', label: 'Red Mushroom Block', badge: 'MSHM', kind: 'ore', oreType: 'red_mushroom_block', color: '#b92b27' },
  { id: 'glow_lichen', label: 'Glow Lichen Overlay', badge: 'LICH', kind: 'ore', oreType: 'glow_lichen', color: '#6ea88f' },
  { id: 'sculk_vein', label: 'Sculk Vein Overlay', badge: 'VEIN', kind: 'ore', oreType: 'sculk_vein', color: '#0d4a5a' },
  { id: 'painting_back', label: 'Painting Back', badge: 'PNT', kind: 'ore', oreType: 'painting_back', color: '#946f47' },
  { id: 'azalea_bush', label: 'Azalea Bush', badge: 'AZAL', kind: 'ore', oreType: 'azalea_bush', color: '#4f7d2f' },
  { id: 'moss_block', label: 'Moss Block', badge: 'MOSS', kind: 'ore', oreType: 'moss_block', color: '#55792d' },
  { id: 'andesite', label: 'Andesite', badge: 'AND', kind: 'ore', oreType: 'andesite', color: '#848688' },
  { id: 'jungle_planks', label: 'Jungle Planks', badge: 'JNGL', kind: 'ore', oreType: 'jungle_planks', color: '#a27452' },
  { id: 'gold_block', label: 'Gold Block', badge: 'GOLD', kind: 'ore', oreType: 'gold_block', color: '#f5c736' },
  { id: 'amethyst_block', label: 'Amethyst Block', badge: 'AMY', kind: 'ore', oreType: 'amethyst_block', color: '#a855f7' },
  { id: 'oak_log', label: 'Oak Log', badge: 'LOG', kind: 'ore', oreType: 'oak_log', color: '#634527' },
  { id: 'crafting_table', label: 'Crafting Table', badge: 'TBL', kind: 'ore', oreType: 'crafting_table', color: '#a8814a' },
  { id: 'furnace', label: 'Furnace', badge: 'FRN', kind: 'ore', oreType: 'furnace', color: '#64748b' },
  { id: 'torch', label: 'Torch', badge: 'TRC', kind: 'ore', oreType: 'torch', color: '#fbbf24' },
  { id: 'bed', label: 'Bed', badge: 'BED', kind: 'ore', oreType: 'bed', color: '#ef4444' },
  { id: 'water', label: 'Water Bucket', badge: 'WTR', kind: 'ore', oreType: 'water', color: '#2563eb' },
  { id: 'wheat_crop', label: 'Wheat Seeds', badge: 'SEED', kind: 'ore', oreType: 'wheat_crop', color: '#eab308' },
  { id: 'oak_sapling', label: 'Oak Sapling', badge: 'SAP', kind: 'ore', oreType: 'oak_sapling', color: '#4ade80' },
  { id: 'bookshelf', label: 'Bookshelf', badge: 'BKS', kind: 'ore', oreType: 'bookshelf', color: '#92400e' },
  { id: 'enchanting_table', label: 'Enchanting Table', badge: 'ENC', kind: 'ore', oreType: 'enchanting_table', color: '#7e22ce' },
  { id: 'sugar_cane', label: 'Sugar Cane', badge: 'CANE', kind: 'ore', oreType: 'sugar_cane', color: '#84cc16' },
  { id: 'lectern', label: 'Lectern', badge: 'LECT', kind: 'ore', oreType: 'lectern', color: '#b45309' },
  { id: 'obsidian', label: 'Obsidian', badge: 'OBSD', kind: 'ore', oreType: 'obsidian', color: '#3b0764' },
  { id: 'mob_spawner', label: 'Mob Spawner', badge: 'SPWN', kind: 'ore', oreType: 'mob_spawner', color: '#0f766e' },
  { id: 'tuff_bricks', label: 'Tuff Bricks (1.21)', badge: 'TUFF', kind: 'ore', oreType: 'tuff_bricks', color: '#5c6158' },
  { id: 'trial_vault', label: 'Trial Vault (1.21)', badge: 'VALT', kind: 'ore', oreType: 'trial_vault', color: '#0e7490' },
  { id: 'dirt', label: 'Dirt Block', badge: 'DRT', kind: 'ore', oreType: 'short_grass', color: '#784e30' },
  { id: 'snow_block', label: 'Snow Block', badge: 'SNW', kind: 'ore', oreType: 'ice_block', color: '#f1f5f9' },
];

export interface MinecraftPlayerState {
  row: number;
  col: number;
  facing: CardinalDir;
  crouching: boolean;
  mode: 'survival' | 'creative';
  pickaxe: PickaxeTier;
  selectedSlot: number;
  hotbar: string[];
  inventory: Record<string, number>;
}

export interface MinecraftWorldState {
  presetId: MinecraftWorldPresetId;
  circuit: RedstoneCircuitState;
  meta: MinecraftCellMeta[][];
  player: MinecraftPlayerState;
  minecart: { row: number; col: number; dirCol: 1 | -1; speed: number } | null;
  tickCount: number;
  timeOfDay: number; // 0..23999 official MC ticks (0=Dawn, 6000=Noon, 12500=Sunset, 18000=Midnight)
  autoDayNight: boolean;
  playing: boolean;
  textureStyle: BlockTextureStyle;
  lastSimResult: RedstoneSimulationResult;
  lastSound: { material: BlockAudioMaterial; event: 'step' | 'place' | 'mine'; label: string };
  lastLog: string;
  droppedArrows: number;
  architecturalProps?: ArchitecturalProp[];
  buildComparisonMode?: BuildComparisonId;
  survival: SurvivalSimState;
  endlessSeed: number;
  endlessDeltas: Record<string, WorldVoxelKind>;
  endlessDeltaRevision: number;
}

function toBlockAudioMaterial(name: string): BlockAudioMaterial {
  if (name === 'amethyst' || name === 'amethyst_block') return 'amethyst';
  if (
    name === 'grass' ||
    name === 'grass_block' ||
    name === 'dirt' ||
    name === 'base_dirt' ||
    name === 'slime' ||
    name === 'base_slime' ||
    name === 'leaves' ||
    name === 'base_leaves' ||
    name === 'moss_block' ||
    name === 'azalea_bush' ||
    name === 'glow_lichen'
  ) {
    return 'grass';
  }
  if (name === 'copper' || name === 'copper_block' || name === 'gold_block' || name === 'bell' || name === 'iron_door' || name === 'hopper') return 'copper';
  if (name === 'quartz' || name === 'quartz_pillar' || name === 'glowstone' || name === 'base_glowstone' || name === 'ice' || name === 'base_ice') return 'quartz';
  if (
    name === 'wood' ||
    name === 'stairs' ||
    name === 'base_stairs' ||
    name === 'oak_planks' ||
    name === 'jungle_planks' ||
    name === 'smithing_table' ||
    name === 'composter' ||
    name === 'loom' ||
    name === 'barrel' ||
    name === 'crafting_table' ||
    name === 'beehive' ||
    name === 'bee_nest' ||
    name === 'chiseled_bookshelf' ||
    name === 'painting_back' ||
    name === 'red_mushroom_block' ||
    name === 'mushroom_pores' ||
    name === 'pale_oak_log' ||
    name === 'mushroom_stem' ||
    name === 'chest' ||
    name === 'bookshelf' ||
    name === 'lectern' ||
    name === 'sugar_cane' ||
    name === 'door' ||
    name === 'trapdoor' ||
    name === 'fence_gate' ||
    name === 'pressure_plate' ||
    name === 'note_block' ||
    name === 'base_wood'
  ) {
    return 'wood';
  }
  return 'stone';
}

const DEFAULT_HOTBAR = [
  'wire',
  'lever',
  'pressure_plate',
  'repeater',
  'comparator',
  'lamp',
  'door',
  'piston',
  'copper_block',
];

function createDefaultMeta(): MinecraftCellMeta {
  return {
    ore: 'none',
    copperStage: 0,
    copperAgeTicks: 0,
    flippedCeiling: false,
    faceOrientation: 'normal',
    surfaceOverlay: 'none',
    repeaterLocked: false,
    buttonTicksRemaining: 0,
    observerPulseTicks: 0,
    sculkPulseTicks: 0,
    targetPulseTicks: 0,
    oreGlowTicks: 0,
    prevNeighborSignature: '',
  };
}

function makeEmptyGrid(rows: number, cols: number, base: StructuralBaseType = 'stone'): RedstoneCell[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, (): RedstoneCell => ({
      base,
      top: 'none',
      dir: 'E',
      active: false,
      inverted: false,
      comparatorSubtract: false,
      repeaterDelay: 1,
      containerFill: 0,
      elevation: 0,
      ceilingBlock: 'none' as CeilingBlockType,
      overheadWire: false,
      latchedOn: false,
    }))
  );
}

function createInitialInventory(): Record<string, number> {
  return {
    redstone_dust: 18,
    stick: 16,
    stone: 24,
    cobblestone: 12,
    planks: 12,
    oak_log: 4,
    coal: 2,
    charcoal: 0,
    raw_iron: 0,
    iron_ingot: 4,
    gold_ingot: 12,
    diamond: 2,
    lapis: 4,
    obsidian: 4,
    sugar_cane: 6,
    leather: 2,
    book: 0,
    bone: 4,
    shears: 1,
    stone_shovel: 0,
    diamond_pickaxe: 0,
    lectern: 1,
    mob_spawner: 1,
    wool: 3,
    wheat: 3,
    wheat_crop: 4,
    raw_beef: 2,
    cooked_beef: 2,
    raw_cod: 0,
    cooked_cod: 0,
    raw_salmon: 0,
    cooked_salmon: 0,
    raw_rabbit: 0,
    bread: 1,
    sweet_berries: 2,
    torch: 4,
    bed: 1,
    furnace: 1,
    crafting_table: 1,
    water: 1,
    water_bucket: 1,
    stone_hoe: 1,
    oak_sapling: 2,
    bookshelf: 2,
    enchanting_table: 1,
    quartz: 6,
    emerald: 18,
    bow: 2,
    hay_bale: 2,
    wire: 16,
    lever: 4,
    pressure_plate: 4,
    button: 4,
    redstone_torch: 6,
    redstone_block: 2,
    repeater: 4,
    comparator: 3,
    lamp: 6,
    door: 3,
    iron_door: 2,
    trapdoor: 4,
    fence_gate: 3,
    bell: 2,
    hopper: 4,
    piston: 3,
    sticky_piston: 2,
    slime: 4,
    dispenser: 2,
    dropper: 2,
    chest: 2,
    observer: 2,
    sculk_sensor: 2,
    daylight_detector: 2,
    target_block: 2,
    powered_rail: 6,
    rail: 8,
    activator_rail: 4,
    note_block: 2,
    tnt: 2,
    command_block: 1,
    copper_block: 6,
    redstone_ore: 4,
    smithing_table: 2,
    composter: 2,
    loom: 2,
    barrel: 4,
    smoker: 2,
    blast_furnace: 2,
    stonecutter: 2,
    shulker_box: 2,
    chiseled_bookshelf: 3,
    bee_nest: 2,
    beehive: 3,
    red_mushroom_block: 4,
    glow_lichen: 6,
    sculk_vein: 6,
    painting_back: 2,
    azalea_bush: 4,
    moss_block: 4,
    andesite: 8,
    jungle_planks: 8,
    gold_block: 4,
    amethyst_block: 4,
    resin_block: 8,
    terracotta: 8,
    red_terracotta: 6,
    mossy_cobblestone: 6,
    deepslate_bricks: 8,
    dark_oak_planks: 8,
    spruce_planks: 8,
    lantern: 4,
    red_flowers: 6,
    emerald_ore: 2,
    clock: 1,
    compass: 1,
    base_glass: 8,
    base_wood: 12,
    base_stone: 16,
    base_dirt: 12,
    base_slime: 6,
    base_glowstone: 6,
    base_leaves: 6,
    base_ice: 6,
    base_slab: 6,
    base_stairs: 6,
    tuff_bricks: 12,
    trial_vault: 1,
    trial_key: 1,
    breeze_rod: 1,
    heavy_core: 0,
    mace: 0,
  };
}

function computeNeighborSignature(grid: RedstoneCircuitState['grid'], r: number, c: number): string {
  const cell = grid[r][c];
  const dirs: [number, number][] = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
  ];
  const [dr, dc] =
    cell.dir === 'N'
      ? [1, 0]
      : cell.dir === 'S'
        ? [-1, 0]
        : cell.dir === 'E'
          ? [0, -1]
          : [0, 1];
  const br = r + dr;
  const bc = c + dc;
  const back =
    br >= 0 && br < grid.length && bc >= 0 && bc < grid[0].length
      ? `${grid[br][bc].base}:${grid[br][bc].top}:${grid[br][bc].active}`
      : 'void';
  void dirs;
  return back;
}

export function createMinecraftWorld(
  presetId: MinecraftWorldPresetId = 'plate_door_house',
  textureStyle: BlockTextureStyle = 'modern'
): MinecraftWorldState {
  const rows = 6;
  const cols = 10;
  const grid = makeEmptyGrid(rows, cols, 'stone');
  const meta: MinecraftCellMeta[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => createDefaultMeta())
  );

  let skyLight = 13;
  let playerRow = 3;
  let playerCol = 0;
  let minecart: MinecraftWorldState['minecart'] = null;
  let log = 'World chunk loaded. Use WASD / Arrows or click tiles to walk, mine, build, and power redstone.';

  let architecturalProps: ArchitecturalProp[] = [];
  let buildComparisonMode: BuildComparisonId = 'cottage_upgraded';
  let biomeId: SurvivalBiomeId = 'oak_meadow';
  let initialPickaxe: PickaxeTier = 'iron';

  switch (presetId) {
    case 'plate_door_house': {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r === 0 || r === 5) grid[r][c].base = 'dirt';
          if (c >= 4 && c <= 8 && r >= 1 && r <= 4) grid[r][c].base = 'wood';
        }
      }
      grid[1][2] = { ...grid[1][2], base: 'wood', top: 'pressure_plate', active: false };
      grid[1][3] = { ...grid[1][3], base: 'wood', top: 'door' };

      grid[3][1] = { ...grid[3][1], base: 'wood', top: 'pressure_plate', active: false };
      grid[3][2] = { ...grid[3][2], top: 'wire' };
      grid[3][3] = { ...grid[3][3], top: 'wire' };
      grid[3][4] = { ...grid[3][4], top: 'wire' };
      grid[3][5] = { ...grid[3][5], top: 'door' };
      grid[2][7] = { ...grid[2][7], top: 'lamp' };
      grid[2][6] = { ...grid[2][6], top: 'lever', active: false };

      meta[0][7].ore = 'redstone_ore';
      meta[0][8].ore = 'deepslate_redstone_ore';
      meta[4][7].ore = 'smithing_table';
      meta[4][8].ore = 'copper_block';
      // Cozy roof overhang & red lantern/flower accents on the starter cottage
      architecturalProps = [
        { row: 1, col: 5, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'dark_oak_planks' },
        { row: 1, col: 8, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'dark_oak_planks' },
        { row: 4, col: 5, elevation: 1.0, kind: 'flower_box', blockTexId: 'red_flowers' },
        { row: 2, col: 5, elevation: 1.85, kind: 'lantern', blockTexId: 'lantern' },
        { row: 1, col: 5, elevation: 2.0, kind: 'stair_roof', blockTexId: 'copper_block' },
        { row: 1, col: 6, elevation: 2.0, kind: 'stair_roof', blockTexId: 'copper_block' },
        { row: 1, col: 7, elevation: 2.0, kind: 'stair_roof', blockTexId: 'terracotta' },
        { row: 1, col: 8, elevation: 2.0, kind: 'stair_roof', blockTexId: 'copper_block' },
        { row: 2, col: 6, elevation: 2.65, kind: 'ridge_fence', blockTexId: 'dark_oak_planks' },
        { row: 2, col: 7, elevation: 2.65, kind: 'ridge_fence', blockTexId: 'dark_oak_planks' },
      ];
      playerRow = 3;
      playerCol = 0;
      log = 'Cottage loaded: step East onto [3,1] Pressure Plate to power wire & swing open Door [3,5].';
      break;
    }

    case 'redstone_tower_challenge': {
      // Twin-tower Chapter 2 Challenge: Broken West Tower (cols 0..3) vs Working East Reference Tower (cols 6..9)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (c === 4 || c === 5) {
            grid[r][c].base = r === 5 ? 'dirt' : 'stone';
          }
        }
      }

      // === WEST BROKEN TOWER (cols 0..3): 3 real Chapter-2 bugs ===
      grid[4][3] = { ...grid[4][3], base: 'stone', top: 'lever', active: true, dir: 'N', elevation: 0 };
      grid[4][2] = { ...grid[4][2], base: 'wood', top: 'door', dir: 'S', elevation: 0 };
      grid[3][3] = { ...grid[3][3], base: 'stone', top: 'wire', elevation: 0 };
      // BUG 1: Overhanging solid Stone block above [2,3] cuts the diagonal climb to [1,3] (elevation 1 -> 2)
      grid[2][3] = { ...grid[2][3], base: 'stone', top: 'wire', elevation: 1, ceilingBlock: 'stone' };
      grid[1][3] = { ...grid[1][3], base: 'stone', top: 'wire', elevation: 2 };
      // BUG 2: Backwards Repeater at [1,2] facing East ('E') blocks W-bound signal (press [R] to face 'W')
      grid[1][2] = { ...grid[1][2], base: 'stone', top: 'repeater', dir: 'E', repeaterDelay: 1, elevation: 2 };
      grid[1][1] = { ...grid[1][1], base: 'stone', top: 'wire', elevation: 2 };
      // Mid-tower overhead-wired Lamp [0,1] (lights once Bug 1 & Bug 2 are solved)
      grid[0][1] = { ...grid[0][1], base: 'stone', top: 'lamp', elevation: 2, overheadWire: true };
      grid[1][0] = { ...grid[1][0], base: 'stone', top: 'wire', elevation: 3 };
      grid[2][0] = { ...grid[2][0], base: 'stone', top: 'wire', elevation: 3 };
      grid[3][0] = { ...grid[3][0], base: 'stone', top: 'wire', elevation: 3 };
      grid[3][1] = { ...grid[3][1], base: 'stone', top: 'wire', elevation: 3 };
      // BUG 3 (Quirk 4): Stray dust [4,1] pulls [3,1] South away from Crown Beacon Lamp [3,2]
      grid[4][1] = { ...grid[4][1], base: 'stone', top: 'wire', elevation: 3 };
      grid[3][2] = { ...grid[3][2], base: 'stone', top: 'lamp', elevation: 3, overheadWire: false };
      // Elevated corner structural masonry
      grid[5][0] = { ...grid[5][0], base: 'stone', top: 'none', elevation: 1 };
      grid[4][0] = { ...grid[4][0], base: 'stone', top: 'none', elevation: 2 };

      // === EAST WORKING REFERENCE TOWER (cols 6..9): fully lit mirror ===
      grid[4][6] = { ...grid[4][6], base: 'stone', top: 'lever', active: true, dir: 'N', elevation: 0 };
      grid[4][7] = { ...grid[4][7], base: 'wood', top: 'door', dir: 'S', elevation: 0 };
      grid[3][6] = { ...grid[3][6], base: 'stone', top: 'wire', elevation: 0 };
      // Glass above [2,6] demonstrates transparent blocks do NOT cut redstone staircases
      grid[2][6] = { ...grid[2][6], base: 'stone', top: 'wire', elevation: 1, ceilingBlock: 'glass' };
      grid[1][6] = { ...grid[1][6], base: 'stone', top: 'wire', elevation: 2 };
      grid[1][7] = { ...grid[1][7], base: 'stone', top: 'repeater', dir: 'E', repeaterDelay: 1, elevation: 2 };
      grid[1][8] = { ...grid[1][8], base: 'stone', top: 'wire', elevation: 2 };
      grid[0][8] = { ...grid[0][8], base: 'stone', top: 'lamp', elevation: 2, overheadWire: true };
      grid[1][9] = { ...grid[1][9], base: 'stone', top: 'wire', elevation: 3 };
      grid[2][9] = { ...grid[2][9], base: 'stone', top: 'wire', elevation: 3 };
      grid[3][9] = { ...grid[3][9], base: 'stone', top: 'wire', elevation: 3 };
      grid[3][8] = { ...grid[3][8], base: 'stone', top: 'wire', elevation: 3 };
      grid[3][7] = { ...grid[3][7], base: 'stone', top: 'lamp', elevation: 3, overheadWire: false };
      grid[4][8] = { ...grid[4][8], base: 'stone', top: 'none', elevation: 3 };
      grid[5][9] = { ...grid[5][9], base: 'stone', top: 'none', elevation: 1 };
      grid[4][9] = { ...grid[4][9], base: 'stone', top: 'none', elevation: 2 };

      architecturalProps = [
        { row: 5, col: 4, elevation: 1.0, kind: 'lantern', blockTexId: 'lantern' },
        { row: 5, col: 5, elevation: 1.0, kind: 'lantern', blockTexId: 'lantern' },
      ];
      playerRow = 5;
      playerCol = 4;
      log =
        'Redstone Tower Challenge: East Tower is LIT! Fix 3 West Tower bugs: mine Stone Block above [2,3], [R] Rotate Repeater [1,2] West, and remove Quirk-4 wire [4,1] (or place Repeater at [3,1] E)!';
      break;
    }

    case 'tx_quirks_lab': {
      // Row 0: Signal propagation + Backwards Repeater [0,4] + Overhead Lamp [0,8] + Neighbor Lamp [0,9] + Quirk-3 alongside Lamp [1,1]
      grid[0][0] = { ...grid[0][0], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[0][1] = { ...grid[0][1], base: 'stone', top: 'wire' };
      grid[1][1] = { ...grid[1][1], base: 'stone', top: 'lamp' }; // Quirk 3: wire [0,1] runs alongside without turning South!
      grid[0][2] = { ...grid[0][2], base: 'stone', top: 'wire' };
      grid[0][3] = { ...grid[0][3], base: 'stone', top: 'wire' };
      grid[0][4] = { ...grid[0][4], base: 'stone', top: 'repeater', dir: 'W', repeaterDelay: 2 }; // Backwards! Rotate [R] to 'E'
      grid[0][5] = { ...grid[0][5], base: 'stone', top: 'wire' };
      grid[0][6] = { ...grid[0][6], base: 'stone', top: 'wire' };
      grid[0][7] = { ...grid[0][7], base: 'stone', top: 'wire' };
      grid[0][8] = { ...grid[0][8], base: 'stone', top: 'lamp', overheadWire: true };
      grid[0][9] = { ...grid[0][9], base: 'stone', top: 'lamp' };

      // Row 2: Staircase Climb (e0 -> e1 -> e2) blocked by solid Stone ceilingBlock above [2,1]
      grid[2][0] = { ...grid[2][0], base: 'stone', top: 'lever', active: true, dir: 'E', elevation: 0 };
      grid[2][1] = { ...grid[2][1], base: 'stone', top: 'wire', elevation: 0, ceilingBlock: 'stone' };
      grid[2][2] = { ...grid[2][2], base: 'stone', top: 'wire', elevation: 1 };
      grid[2][3] = { ...grid[2][3], base: 'stone', top: 'wire', elevation: 2 };
      grid[2][4] = { ...grid[2][4], base: 'stone', top: 'lamp', elevation: 2, overheadWire: true };

      // Row 4 West: Quirk 1 — Lever [4,0] -> Charged Stone [4,1] -> single isolated Dot [4,2] lighting 3 Lamps ([3,2], [4,3], [5,2])
      grid[4][0] = { ...grid[4][0], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[4][1] = { ...grid[4][1], base: 'stone', top: 'none' }; // Strongly charged stone block
      grid[4][2] = { ...grid[4][2], base: 'stone', top: 'wire' }; // Isolated Dot (= cross)
      grid[3][2] = { ...grid[3][2], base: 'stone', top: 'lamp' };
      grid[4][3] = { ...grid[4][3], base: 'stone', top: 'lamp' };
      grid[5][2] = { ...grid[5][2], base: 'stone', top: 'lamp' };

      // Row 4 East: Quirk 4 — Stray wire [5,6] turns [4,6] South away from Middle Lamp [4,7]
      grid[4][5] = { ...grid[4][5], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[4][6] = { ...grid[4][6], base: 'stone', top: 'wire' };
      grid[4][7] = { ...grid[4][7], base: 'stone', top: 'lamp' };
      grid[5][6] = { ...grid[5][6], base: 'stone', top: 'wire' };
      grid[5][8] = { ...grid[5][8], base: 'glass', top: 'none' };

      playerRow = 3;
      playerCol = 5;
      log =
        'Chapter 2 Quirks Lab: Notice Dot [4,2] lights 3 Lamps, [1,1] stays OFF alongside live wire, [2,1] Stone cuts staircase, [0,4] Repeater is backwards ([R] Rotate), & [5,6] bends power away from [4,7]!';
      break;
    }

    case 'charged_blocks_lab': {
      // Clear glass walkway on separator rows 1 and 3 so circuits stay cleanly isolated
      for (let c = 0; c < cols; c++) {
        grid[1][c].base = 'glass';
        grid[3][c].base = 'glass';
      }

      // Row 0 West: WEAKLY-CHARGED Block (Wire -> Stone -> Wire OFF, but adjacent Lamp [1,2] ON!)
      grid[0][0] = { ...grid[0][0], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[0][1] = { ...grid[0][1], base: 'stone', top: 'wire' };
      grid[0][2] = { ...grid[0][2], base: 'stone', top: 'none' }; // Weakly-Charged Stone
      grid[0][3] = { ...grid[0][3], base: 'stone', top: 'wire' }; // Remains OFF (weak block cannot power wire)
      grid[1][2] = { ...grid[1][2], base: 'stone', top: 'lamp' }; // Mechanism Lamp IS powered by Weak Stone!
      grid[0][4] = { ...grid[0][4], base: 'glass', top: 'none' };

      // Row 0 East: STRONGLY-CHARGED Block (Repeater -> Stone -> Wire ON -> Lamp ON)
      grid[0][5] = { ...grid[0][5], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[0][6] = { ...grid[0][6], base: 'stone', top: 'repeater', dir: 'E', repeaterDelay: 1 };
      grid[0][7] = { ...grid[0][7], base: 'stone', top: 'none' }; // Strongly-Charged Stone
      grid[0][8] = { ...grid[0][8], base: 'stone', top: 'wire' }; // LIT (strong block powers wire)
      grid[0][9] = { ...grid[0][9], base: 'stone', top: 'lamp' }; // LIT

      // Row 2 West: Translucent OCB (Slime Block charges Strongly & powers Wire/Lamp!)
      grid[2][0] = { ...grid[2][0], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[2][1] = { ...grid[2][1], base: 'stone', top: 'repeater', dir: 'E', repeaterDelay: 1 };
      grid[2][2] = { ...grid[2][2], base: 'slime', top: 'none' }; // Translucent OCB!
      grid[2][3] = { ...grid[2][3], base: 'stone', top: 'wire' }; // LIT!
      grid[2][4] = { ...grid[2][4], base: 'stone', top: 'lamp' }; // LIT!

      // Row 2 East: Terminology Nightmare (Lever -> Lamp 1 -> Lamp 2 -> Lamp 3)
      grid[2][5] = { ...grid[2][5], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[2][6] = { ...grid[2][6], base: 'stone', top: 'lamp' }; // Powered + Activated + Strongly-Charged
      grid[2][7] = { ...grid[2][7], base: 'stone', top: 'lamp' }; // Powered + Activated + NOT Charged
      grid[2][8] = { ...grid[2][8], base: 'stone', top: 'lamp' }; // Unpowered + Not Activated + Not Charged
      grid[2][9] = { ...grid[2][9], base: 'glass', top: 'none' };

      // Row 4 West: Opaque-Looking Non-OCB (Glowstone NEVER charges -> Wire & Lamp stay OFF)
      grid[4][0] = { ...grid[4][0], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[4][1] = { ...grid[4][1], base: 'stone', top: 'repeater', dir: 'E', repeaterDelay: 1 };
      grid[4][2] = { ...grid[4][2], base: 'glowstone', top: 'none' }; // Transparent Non-OCB rule!
      grid[4][3] = { ...grid[4][3], base: 'stone', top: 'wire' }; // OFF
      grid[4][4] = { ...grid[4][4], base: 'stone', top: 'lamp' }; // OFF

      // Row 4 East: 6-Dir Vertical Pedestal (Lever Y+1 strongly charges pedestal -> Wire & Lamp below ON!)
      grid[4][5] = { ...grid[4][5], base: 'stone', top: 'lever', active: true, dir: 'E', elevation: 1 };
      grid[4][6] = { ...grid[4][6], base: 'stone', top: 'wire', elevation: 0 };
      grid[4][7] = { ...grid[4][7], base: 'stone', top: 'lamp', elevation: 0 };
      grid[4][8] = { ...grid[4][8], base: 'slab', top: 'none' };
      grid[4][9] = { ...grid[4][9], base: 'stairs', top: 'none' };

      // Row 5 West: Reference Non-OCBs (Leaves, Ice) + East: Non-Chaining (Stone 1 -> Stone 2 fails!)
      grid[5][0] = { ...grid[5][0], base: 'leaves', top: 'none' };
      grid[5][1] = { ...grid[5][1], base: 'ice', top: 'none' };
      grid[5][2] = { ...grid[5][2], base: 'dirt', top: 'none' };
      grid[5][3] = { ...grid[5][3], base: 'glass', top: 'none' };
      grid[5][4] = { ...grid[5][4], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[5][5] = { ...grid[5][5], base: 'stone', top: 'repeater', dir: 'E', repeaterDelay: 1 };
      grid[5][6] = { ...grid[5][6], base: 'stone', top: 'none' }; // Strongly-Charged
      grid[5][7] = { ...grid[5][7], base: 'stone', top: 'none' }; // Never chains from [5,6]!
      grid[5][8] = { ...grid[5][8], base: 'stone', top: 'lamp' }; // Remains OFF
      grid[5][9] = { ...grid[5][9], base: 'glass', top: 'none' };

      playerRow = 3;
      playerCol = 4;
      log =
        'Ch.3 Charged Blocks Lab: Weak Stone [0,2] powers Lamp [1,2] but NOT Wire [0,3]; Strong [0,7] & Slime [2,2] power Wire; Glowstone [4,2] fails; inspect Lamps [2,6..8] & Stone-to-Stone [5,6->5,7]!';
      break;
    }

    case 'mechanisms_lab': {
      // Row 0 West: Edge Doors + Iron Door + Trapdoor + Fence Gate + Bell driven by Levers
      grid[0][0] = { ...grid[0][0], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[0][1] = { ...grid[0][1], base: 'wood', top: 'door', dir: 'S' };
      grid[0][2] = { ...grid[0][2], base: 'stone', top: 'iron_door', dir: 'S' };
      grid[0][3] = { ...grid[0][3], base: 'wood', top: 'trapdoor', dir: 'S' };
      grid[0][4] = { ...grid[0][4], base: 'wood', top: 'fence_gate', dir: 'S' };
      grid[0][5] = { ...grid[0][5], base: 'stone', top: 'bell', dir: 'S' };
      meta[0][1].doorManualOpen = true;
      meta[0][1].prevMechPowered = true;
      meta[0][2].doorManualOpen = true;
      meta[0][2].prevMechPowered = true;
      meta[0][3].doorManualOpen = true;
      meta[0][3].prevMechPowered = true;
      meta[0][4].doorManualOpen = true;
      meta[0][4].prevMechPowered = true;
      grid[1][2] = { ...grid[1][2], base: 'stone', top: 'lever', active: true, dir: 'N' };

      // Row 0 East: 4-Instrument Note Block Bar (Stone/Bass Drum, Wood/Bass, Glowstone/Pling, Slime/Harp)
      grid[0][6] = { ...grid[0][6], base: 'stone', top: 'note_block' };
      meta[0][6].notePitch = 0;
      grid[0][7] = { ...grid[0][7], base: 'wood', top: 'note_block' };
      meta[0][7].notePitch = 7;
      grid[0][8] = { ...grid[0][8], base: 'glowstone', top: 'note_block' };
      meta[0][8].notePitch = 12;
      grid[0][9] = { ...grid[0][9], base: 'dirt', top: 'note_block', ceilingBlock: 'stone' };
      meta[0][9].notePitch = 16;

      // Row 2 West: Sticky Piston + Slime + Sugar Cane farm + Java QC Diagonal Pedestal
      grid[2][0] = { ...grid[2][0], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[2][1] = { ...grid[2][1], base: 'stone', top: 'sticky_piston', dir: 'E' };
      grid[2][2] = { ...grid[2][2], base: 'stone', top: 'slime' };
      meta[2][3].ore = 'sugar_cane';
      grid[2][4] = { ...grid[2][4], base: 'glass', top: 'none' };
      grid[1][6] = { ...grid[1][6], base: 'stone', top: 'lever', active: true, dir: 'S', elevation: 1 };
      grid[2][6] = { ...grid[2][6], base: 'stone', top: 'piston', dir: 'S', elevation: 0 };

      // Row 2 East: Inverted Hopper + Chest + Dropper + Dispenser + Command Block
      grid[2][7] = { ...grid[2][7], base: 'stone', top: 'hopper', dir: 'E' };
      meta[2][7].hopperBuffer = 5;
      grid[2][8] = { ...grid[2][8], base: 'wood', top: 'chest', containerFill: 6 };
      grid[1][7] = { ...grid[1][7], base: 'stone', top: 'lever', active: false, dir: 'S' };
      grid[2][9] = { ...grid[2][9], base: 'stone', top: 'command_block', dir: 'E' };
      meta[2][9].commandMode = 'repeating';

      // Row 4 West: Water-submerged TNT Cannon vs Chest & Dropper
      grid[4][0] = { ...grid[4][0], base: 'stone', top: 'button', active: false, dir: 'E' };
      grid[4][1] = { ...grid[4][1], base: 'stone', top: 'wire' };
      grid[4][2] = { ...grid[4][2], base: 'stone', top: 'tnt' };
      meta[4][2].ore = 'water'; // Submerged TNT cannon: 0 block damage!
      meta[4][3].ore = 'obsidian';
      grid[4][5] = { ...grid[4][5], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[4][6] = { ...grid[4][6], base: 'stone', top: 'dropper', dir: 'E' };
      grid[4][7] = { ...grid[4][7], base: 'wood', top: 'chest', containerFill: 4 };
      grid[4][8] = { ...grid[4][8], base: 'stone', top: 'dispenser', dir: 'E' };
      grid[4][9] = { ...grid[4][9], base: 'stone', top: 'target_block' };

      // Row 5: Rails Trio (Powered Rail -> Regular Rail -> Activator Rail) + live Minecart
      grid[5][0] = { ...grid[5][0], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[5][1] = { ...grid[5][1], base: 'stone', top: 'powered_rail' };
      grid[5][2] = { ...grid[5][2], base: 'stone', top: 'powered_rail' };
      grid[5][3] = { ...grid[5][3], base: 'stone', top: 'powered_rail' };
      grid[5][4] = { ...grid[5][4], base: 'stone', top: 'rail' };
      grid[5][5] = { ...grid[5][5], base: 'stone', top: 'rail' };
      grid[5][6] = { ...grid[5][6], base: 'stone', top: 'activator_rail' };
      grid[5][7] = { ...grid[5][7], base: 'stone', top: 'activator_rail' };
      grid[5][8] = { ...grid[5][8], base: 'stone', top: 'powered_rail' };
      grid[5][9] = { ...grid[5][9], base: 'stone', top: 'lever', active: true, dir: 'W' };
      minecart = { row: 5, col: 2, dirCol: 1, speed: 1 };

      playerRow = 3;
      playerCol = 3;
      log =
        'Ch.4 Mechanisms Lab: Click Oak Door [0,1] vs Iron Door [0,2] while powered, chime Note Blocks [0,6..9], test Hopper lock [1,7->2,7], Java QC Piston [2,6], Water TNT [4,2], & Rails Row 5!';
      break;
    }

    case 'survival_50_world': {
      biomeId = 'oak_meadow';
      initialPickaxe = 'stone';
      skyLight = 13;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r][c].base = c >= 5 ? 'stone' : 'dirt';
        }
      }
      // Starter hub + Sugar Cane beside River Water + Chest + Furnace + Crafting Table + Bed
      meta[0][1].ore = 'oak_log';
      meta[0][2].ore = 'oak_leaves';
      meta[1][1].ore = 'crafting_table';
      meta[1][2].ore = 'furnace';
      grid[1][3] = { ...grid[1][3], base: 'wood', top: 'chest', containerFill: 8 };
      meta[0][3].ore = 'bed';
      meta[2][3].ore = 'water';
      meta[3][3].ore = 'water';
      meta[2][2].ore = 'sugar_cane';
      meta[3][2].ore = 'sugar_cane';
      meta[4][2].ore = 'farmland';
      meta[4][3].ore = 'wheat_crop';
      // Cave & Dungeon Spawner + Obsidian + Diamond/Iron/Coal + Enchanting Hall & Lectern
      meta[0][7].ore = 'coal_ore';
      meta[0][8].ore = 'iron_ore';
      meta[1][7].ore = 'obsidian';
      meta[1][8].ore = 'diamond_ore';
      meta[2][7].ore = 'mob_spawner';
      meta[2][8].ore = 'lapis_ore';
      meta[3][5].ore = 'bookshelf';
      meta[3][6].ore = 'bookshelf';
      meta[3][7].ore = 'bookshelf';
      meta[4][6].ore = 'enchanting_table';
      meta[4][7].ore = 'bookshelf';
      meta[5][5].ore = 'lectern';
      architecturalProps = [
        { row: 0, col: 1, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'oak_log' },
        { row: 4, col: 7, elevation: 1.85, kind: 'lantern', blockTexId: 'lantern' },
      ];
      playerRow = 3;
      playerCol = 1;
      log =
        'First 50 Things Survival: Harvest Sugar Cane [2,2], tame Wolf [4,1] with Bone, torch Mob Spawner [2,7], mine Obsidian with Diamond Pick, and reroll Lectern [5,5] for Mending!';
      break;
    }

    case 'survival_day1_meadow': {
      biomeId = 'oak_meadow';
      initialPickaxe = 'stone';
      skyLight = 14;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r][c].base = c >= 6 ? 'stone' : 'dirt';
        }
      }
      // Oak trees + Short grass (seeds) + Crafting bench & Furnace + Cave vein (Coal + cream Iron vs Copper)
      meta[0][1].ore = 'oak_log';
      meta[0][2].ore = 'oak_leaves';
      meta[5][1].ore = 'oak_log';
      meta[5][2].ore = 'oak_leaves';
      meta[2][1].ore = 'short_grass';
      meta[3][2].ore = 'short_grass';
      meta[2][4].ore = 'crafting_table';
      meta[3][4].ore = 'furnace';
      meta[1][4].ore = 'torch';
      meta[4][4].ore = 'bed';
      // Cave opening on East side
      meta[1][7].ore = 'coal_ore';
      meta[1][8].ore = 'coal_ore';
      meta[2][8].ore = 'iron_ore';
      meta[3][8].ore = 'iron_ore';
      meta[4][8].ore = 'copper_ore';
      meta[5][8].ore = 'cobblestone';
      architecturalProps = [
        { row: 0, col: 1, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'oak_log' },
        { row: 5, col: 1, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'oak_log' },
      ];
      playerRow = 3;
      playerCol = 1;
      log = 'Day 1 Survival Start! Chop Oak Logs, mine Coal + cream Iron Ore (skip Copper!), cook Meat/Charcoal, and sleep before night.';
      break;
    }

    case 'survival_village_farm': {
      biomeId = 'village';
      initialPickaxe = 'stone';
      skyLight = 11;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r][c].base = c >= 4 && c <= 8 && r >= 1 && r <= 3 ? 'wood' : 'dirt';
        }
      }
      // Village house with Door, Chest, Bed, Hay Bales, Water + Wheat Farm
      grid[2][4] = { ...grid[2][4], base: 'wood', top: 'door' };
      grid[1][6] = { ...grid[1][6], base: 'wood', top: 'chest', containerFill: 10 };
      meta[1][7].ore = 'bed';
      meta[1][5].ore = 'torch';
      meta[0][2].ore = 'hay_bale';
      meta[0][3].ore = 'hay_bale';
      meta[4][6].ore = 'water';
      meta[4][5].ore = 'wheat_crop';
      meta[4][7].ore = 'wheat_crop';
      meta[5][6].ore = 'farmland';
      meta[5][7].ore = 'wheat_crop';
      architecturalProps = [
        { row: 1, col: 4, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'oak_log' },
        { row: 3, col: 4, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'oak_log' },
        { row: 1, col: 5, elevation: 2.0, kind: 'stair_roof', blockTexId: 'spruce_planks' },
        { row: 1, col: 6, elevation: 2.0, kind: 'stair_roof', blockTexId: 'spruce_planks' },
        { row: 1, col: 7, elevation: 2.0, kind: 'stair_roof', blockTexId: 'spruce_planks' },
        { row: 1, col: 8, elevation: 2.0, kind: 'stair_roof', blockTexId: 'spruce_planks' },
      ];
      playerRow = 2;
      playerCol = 1;
      log = 'Village Outskirts: Harvest Hay Bales for Bread, check Chests, shelter inside Door [2,4] (place block outside if Zombies come!).';
      break;
    }

    case 'survival_desert_tundra': {
      biomeId = 'desert';
      initialPickaxe = 'stone';
      skyLight = 14;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r][c].base = c < 5 ? 'dirt' : 'stone';
          meta[r][c].ore = c < 5 ? 'sand' : 'ice_block';
        }
      }
      // Desert vs Taiga Frozen River framed clearly ahead of player
      meta[0][1].ore = 'oak_log';
      meta[2][2].ore = 'short_grass';
      meta[2][4].ore = 'sweet_berries';
      meta[3][4].ore = 'sweet_berries';
      meta[1][6].ore = 'ice_block';
      meta[2][6].ore = 'water';
      meta[2][7].ore = 'water';
      meta[3][7].ore = 'ice_block';
      meta[3][8].ore = 'ice_block';
      meta[5][7].ore = 'furnace';
      playerRow = 2;
      playerCol = 1;
      log = 'Harsh Biomes: Hunt Rabbits in Desert Sand (West), pick Sweet Berries, and break Ice (East) to catch & cook Raw Fish!';
      break;
    }

    case 'survival_enchant_base': {
      biomeId = 'oak_meadow';
      initialPickaxe = 'iron';
      skyLight = 13;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r][c].base = c <= 4 && r >= 1 && r <= 4 ? 'wood' : 'dirt';
        }
      }
      // Complete Upgraded Base: Trench entrance + Torches + Water/Wheat Farm + Saplings + Enchanting Table + Bookshelves + Deep Gems
      grid[4][4] = { ...grid[4][4], base: 'wood', top: 'door' };
      grid[4][5].base = 'air'; // Zombie trench in front of door!
      meta[1][3].ore = 'enchanting_table';
      meta[0][2].ore = 'bookshelf';
      meta[0][3].ore = 'bookshelf';
      meta[1][4].ore = 'bookshelf';
      meta[1][1].ore = 'bed';
      meta[2][3].ore = 'furnace';
      meta[4][1].ore = 'crafting_table';
      meta[3][3].ore = 'torch';
      meta[1][6].ore = 'water';
      meta[1][7].ore = 'wheat_crop';
      meta[2][6].ore = 'wheat_crop';
      meta[2][7].ore = 'farmland';
      meta[5][2].ore = 'oak_sapling';
      meta[5][3].ore = 'oak_sapling';
      meta[4][8].ore = 'diamond_ore';
      meta[5][8].ore = 'lapis_ore';
      architecturalProps = [
        { row: 1, col: 4, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'dark_oak_planks' },
        { row: 3, col: 4, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'dark_oak_planks' },
        { row: 2, col: 4, elevation: 1.85, kind: 'lantern', blockTexId: 'lantern' },
        { row: 1, col: 3, elevation: 2.0, kind: 'stair_roof', blockTexId: 'copper_block' },
        { row: 1, col: 4, elevation: 2.0, kind: 'stair_roof', blockTexId: 'copper_block' },
      ];
      playerRow = 3;
      playerCol = 1;
      log = 'Upgraded Base: Zombie trench at Door [4,4], Water/Wheat Farm, Oak Saplings, Diamond/Lapis Ores & Bookshelf Enchanting Table!';
      break;
    }

    case 'build_rules_cottage': {
      buildComparisonMode = 'cottage_upgraded';
      // Ground weathered mossy/deepslate foundation + lush lawn & timber porch
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r === 0 || r === 5) grid[r][c].base = 'dirt';
          if (c >= 4 && c <= 8 && r >= 1 && r <= 4) grid[r][c].base = 'wood';
        }
      }
      // Redstone pressure-plate door + lantern light switch
      grid[3][1] = { ...grid[3][1], base: 'wood', top: 'pressure_plate', active: false };
      grid[3][2] = { ...grid[3][2], top: 'wire' };
      grid[3][3] = { ...grid[3][3], top: 'wire' };
      grid[3][4] = { ...grid[3][4], top: 'wire' };
      grid[3][5] = { ...grid[3][5], top: 'door' };
      grid[2][6] = { ...grid[2][6], top: 'lever', active: true };
      grid[2][7] = { ...grid[2][7], top: 'lamp' };

      // Rule 1 & 2: Weathered dark base -> warm wood midtone -> sunlit copper/resin roof overhang + matching red plants
      meta[1][5].ore = 'deepslate_bricks';
      meta[1][8].ore = 'deepslate_bricks';
      meta[4][5].ore = 'mossy_cobblestone';
      meta[4][6].ore = 'mossy_cobblestone';
      meta[4][8].ore = 'smithing_table';
      meta[2][8].ore = 'spruce_planks';
      meta[3][8].ore = 'pale_oak_log';
      meta[0][5].ore = 'red_flowers';
      meta[5][5].ore = 'red_flowers';
      meta[5][7].ore = 'red_flowers';
      meta[0][7].ore = 'lantern';

      architecturalProps = [
        // 2-story dark timber framing pillars
        { row: 1, col: 5, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'dark_oak_planks' },
        { row: 1, col: 8, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'dark_oak_planks' },
        { row: 4, col: 5, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'dark_oak_planks' },
        { row: 4, col: 8, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'dark_oak_planks' },
        // Rule 2: Water stains directly beneath windows/flower boxes to break flat walls
        { row: 4, col: 6, elevation: 0.96, kind: 'water_stain', blockTexId: 'mossy_cobblestone', facing: 'S' },
        { row: 4, col: 7, elevation: 0.96, kind: 'water_stain', blockTexId: 'deepslate_bricks', facing: 'S' },
        { row: 2, col: 5, elevation: 0.96, kind: 'water_stain', blockTexId: 'mossy_cobblestone', facing: 'W' },
        // Rule 3: Windows, paired Shutters, Shelves, Flower Boxes & Azalea Leaf Bushes
        { row: 2, col: 5, elevation: 1.08, kind: 'window_pane', blockTexId: 'glass', facing: 'W' },
        { row: 2, col: 5, elevation: 1.1, kind: 'shutter_trapdoor', blockTexId: 'spruce_planks', facing: 'W' },
        { row: 4, col: 6, elevation: 1.08, kind: 'window_pane', blockTexId: 'glass', facing: 'S' },
        { row: 4, col: 6, elevation: 1.0, kind: 'flower_box', blockTexId: 'red_flowers', facing: 'S' },
        { row: 4, col: 7, elevation: 1.0, kind: 'flower_box', blockTexId: 'red_flowers', facing: 'S' },
        { row: 1, col: 6, elevation: 1.25, kind: 'shelf', blockTexId: 'pale_oak_log', facing: 'N' },
        { row: 0, col: 6, elevation: 1.0, kind: 'leaf_bush', blockTexId: 'oak_leaves' },
        { row: 5, col: 6, elevation: 1.0, kind: 'leaf_bush', blockTexId: 'oak_leaves' },
        // Shaded overhang eaves (darker terracotta under-eave -> bright copper -> sunlit resin upper crest)
        { row: 1, col: 4, elevation: 1.92, kind: 'slab_eave', blockTexId: 'terracotta' },
        { row: 4, col: 4, elevation: 1.92, kind: 'slab_eave', blockTexId: 'terracotta' },
        { row: 1, col: 5, elevation: 2.0, kind: 'stair_roof', blockTexId: 'terracotta' },
        { row: 1, col: 6, elevation: 2.0, kind: 'stair_roof', blockTexId: 'copper_block' },
        { row: 1, col: 7, elevation: 2.0, kind: 'stair_roof', blockTexId: 'resin_block' },
        { row: 1, col: 8, elevation: 2.0, kind: 'stair_roof', blockTexId: 'copper_block' },
        { row: 4, col: 5, elevation: 2.0, kind: 'stair_roof', blockTexId: 'terracotta' },
        { row: 4, col: 6, elevation: 2.0, kind: 'stair_roof', blockTexId: 'copper_block' },
        { row: 4, col: 7, elevation: 2.0, kind: 'stair_roof', blockTexId: 'resin_block' },
        { row: 4, col: 8, elevation: 2.0, kind: 'stair_roof', blockTexId: 'copper_block' },
        { row: 2, col: 4, elevation: 2.28, kind: 'slab_eave', blockTexId: 'terracotta' },
        { row: 3, col: 4, elevation: 2.28, kind: 'slab_eave', blockTexId: 'terracotta' },
        { row: 2, col: 5, elevation: 2.45, kind: 'slab_eave', blockTexId: 'copper_block' },
        { row: 3, col: 5, elevation: 2.45, kind: 'slab_eave', blockTexId: 'copper_block' },
        // Roof crest ridge fences + stone chimney + warm lanterns
        { row: 2, col: 6, elevation: 2.75, kind: 'ridge_fence', blockTexId: 'dark_oak_planks' },
        { row: 2, col: 7, elevation: 2.75, kind: 'ridge_fence', blockTexId: 'dark_oak_planks' },
        { row: 3, col: 6, elevation: 2.75, kind: 'ridge_fence', blockTexId: 'dark_oak_planks' },
        { row: 3, col: 7, elevation: 2.75, kind: 'ridge_fence', blockTexId: 'dark_oak_planks' },
        { row: 1, col: 8, elevation: 2.2, kind: 'chimney', blockTexId: 'cobblestone' },
        { row: 3, col: 4, elevation: 1.85, kind: 'lantern', blockTexId: 'lantern' },
        { row: 0, col: 5, elevation: 1.55, kind: 'lantern', blockTexId: 'lantern' },
      ];
      playerRow = 3;
      playerCol = 0;
      log = '3-Rule Cozy Cottage: Weathered mossy base & window water stains, deep Copper/Resin roof overhang, Chimney, Shutters, Ridge Fences & matching Red Flowers!';
      break;
    }

    case 'gradient_studio_yard': {
      buildComparisonMode = 'resin_harmonized';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r === 0 || r === 5) grid[r][c].base = 'dirt';
        }
      }
      // Saturation Fade & Terrain Gradient Row along row 1 (Deepslate -> Terracotta -> Copper -> Resin -> Stone)
      meta[1][2].ore = 'deepslate_bricks';
      meta[1][3].ore = 'red_terracotta';
      meta[1][4].ore = 'terracotta';
      meta[1][5].ore = 'copper_block';
      meta[1][6].ore = 'resin_block';
      meta[1][7].ore = 'lantern';
      meta[1][8].ore = 'calcite';

      // Close-vs-Far Scale Test (Emerald Ore vs Copper vs Cobblestone cracks) along row 4
      meta[4][3].ore = 'cobblestone';
      meta[4][4].ore = 'mossy_cobblestone';
      meta[4][5].ore = 'emerald_ore';
      meta[4][6].ore = 'copper_block';
      meta[4][7].ore = 'resin_block';

      // Froglight Sun reference + Stained Glass Smoothing Panes in front of gradient
      architecturalProps = [
        { row: 1, col: 6, elevation: 2.2, kind: 'froglight_sun', blockTexId: 'lantern' },
        { row: 2, col: 4, elevation: 1.0, kind: 'glass_overlay_pane', blockTexId: 'glass', colorHex: '#f59e0b' },
        { row: 2, col: 5, elevation: 1.0, kind: 'glass_overlay_pane', blockTexId: 'glass', colorHex: '#f59e0b' },
        { row: 2, col: 6, elevation: 1.0, kind: 'glass_overlay_pane', blockTexId: 'glass', colorHex: '#22d3ee' },
        { row: 2, col: 7, elevation: 1.0, kind: 'glass_overlay_pane', blockTexId: 'glass', colorHex: '#475569' },
        { row: 1, col: 2, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'deepslate_bricks' },
        { row: 1, col: 5, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'terracotta' },
        { row: 1, col: 8, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'calcite' },
      ];
      grid[3][2] = { ...grid[3][2], top: 'lever', active: true };
      grid[3][3] = { ...grid[3][3], top: 'wire' };
      grid[3][4] = { ...grid[3][4], top: 'lamp' };
      playerRow = 3;
      playerCol = 0;
      log = 'Gradient & Glass Yard: Inspect Froglight Sun shading, Resin->Copper midtones, and tinted Stained Glass overlays.';
      break;
    }

    case 'lever_lamp_lab': {
      grid[1][1].top = 'lever';
      grid[1][1].active = true;
      grid[1][2].base = 'stone';
      grid[1][3].top = 'wire';
      grid[1][4].top = 'wire';
      grid[1][5].top = 'lamp';

      grid[4][1].top = 'lever';
      grid[4][1].active = true;
      grid[4][2].base = 'glass';
      grid[4][3].top = 'wire';
      grid[4][4].top = 'lamp';

      meta[0][8].ore = 'copper_block';
      meta[5][8].ore = 'quartz_pillar';
      playerRow = 2;
      playerCol = 1;
      log = 'Solid stone [1,2] conducts power into Lamp [1,5], while transparent glass [4,2] cannot charge.';
      break;
    }

    case 'torch_inverter': {
      skyLight = 2;
      grid[1][1].top = 'lever';
      grid[1][1].active = false;
      grid[1][2].top = 'wire';
      grid[1][3].base = 'stone';
      grid[1][4] = { ...grid[1][4], top: 'redstone_torch', dir: 'E' };
      grid[1][5].top = 'wire';
      grid[1][6].top = 'wire';
      grid[1][7].top = 'lamp';

      grid[4][2] = { ...grid[4][2], top: 'daylight_detector', inverted: true };
      grid[4][3].top = 'wire';
      grid[4][4].top = 'wire';
      grid[4][5].top = 'lamp';
      playerRow = 2;
      playerCol = 1;
      log = 'Nighttime sky light (2): inverted Daylight Detector lights [4,5]; toggle Lever [1,1] to invert Torch [1,4].';
      break;
    }

    case 'repeater_lock_bridge': {
      grid[2][0].top = 'lever';
      grid[2][0].active = true;
      grid[2][1].top = 'wire';
      grid[2][2].top = 'wire';
      grid[2][3] = { ...grid[2][3], top: 'repeater', dir: 'E', repeaterDelay: 2 };
      grid[2][4].top = 'wire';
      grid[2][5] = { ...grid[2][5], top: 'repeater', dir: 'E', repeaterDelay: 3 };
      grid[2][6].top = 'wire';
      grid[2][7].top = 'lamp';

      // Side-locking repeater feeding north into [2,5]
      grid[0][5].top = 'lever';
      grid[0][5].active = true;
      grid[1][5] = { ...grid[1][5], top: 'repeater', dir: 'S', repeaterDelay: 1 };
      playerRow = 3;
      playerCol = 2;
      log = 'Repeater Lock Bridge: side Repeater [1,5] locks Repeater [2,5] while active.';
      break;
    }

    case 'piston_minecart_yard': {
      grid[1][1].top = 'lever';
      grid[1][1].active = true;
      grid[1][2].top = 'wire';
      grid[1][3] = { ...grid[1][3], top: 'repeater', dir: 'E', repeaterDelay: 2 };
      grid[1][4] = { ...grid[1][4], top: 'sticky_piston', dir: 'E' };
      grid[1][5].top = 'slime';
      grid[1][7] = { ...grid[1][7], top: 'observer', dir: 'W' };
      grid[1][8].top = 'lamp';

      grid[4][1].top = 'redstone_block';
      for (let c = 2; c <= 7; c++) {
        grid[4][c].top = 'powered_rail';
      }
      grid[4][8].top = 'note_block';
      minecart = { row: 4, col: 3, dirCol: 1, speed: 1 };
      playerRow = 2;
      playerCol = 2;
      log = 'Piston pushes Slime Block while Powered Rails drive the live Minecart back and forth!';
      break;
    }

    case 'dropper_comparator_vault': {
      grid[2][1].top = 'button';
      grid[2][2].top = 'wire';
      grid[2][3] = { ...grid[2][3], top: 'dropper', dir: 'E' };
      grid[2][4] = { ...grid[2][4], top: 'chest', containerFill: 6 };
      grid[2][5] = { ...grid[2][5], top: 'comparator', dir: 'E' };
      grid[2][6].top = 'wire';
      grid[2][7].top = 'wire';
      grid[2][8].top = 'lamp';
      meta[4][4].ore = 'amethyst_block';
      meta[4][6].ore = 'composter';
      playerRow = 3;
      playerCol = 1;
      log = 'Press Button [2,1] to fire Dropper [2,3] into Chest [2,4]; Comparator [2,5] reads fill strength!';
      break;
    }

    case 'jungle_temple_trap': {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r === 0 || r === 5) grid[r][c].base = 'wood';
        }
      }
      grid[2][1].top = 'pressure_plate';
      grid[2][2].top = 'wire';
      grid[2][3].top = 'wire';
      grid[2][4] = { ...grid[2][4], top: 'dispenser', dir: 'E' };
      grid[2][6].top = 'target_block';
      grid[2][7].top = 'wire';
      grid[2][8].top = 'tnt';
      grid[4][3].top = 'chest';
      grid[4][3].containerFill = 12;
      grid[4][4] = { ...grid[4][4], top: 'comparator', dir: 'E' };
      grid[4][5].top = 'lamp';
      playerRow = 2;
      playerCol = 0;
      log = 'Jungle Temple: step onto plate [2,1] to fire Dispenser [2,4] into Target Block [2,6]!';
      break;
    }

    case 'ancient_city_sculk': {
      skyLight = 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r][c].base = 'stone';
        }
      }
      grid[2][4].top = 'sculk_sensor';
      grid[2][5].top = 'wire';
      grid[2][6].top = 'wire';
      grid[2][7].top = 'lamp';
      grid[4][4] = { ...grid[4][4], top: 'comparator', dir: 'E' };
      meta[1][2].ore = 'deepslate_redstone_ore';
      meta[1][7].ore = 'deepslate_redstone_ore';
      meta[3][2].ore = 'amethyst_block';
      meta[4][8].ore = 'loom';
      playerRow = 2;
      playerCol = 0;
      log = 'Ancient City (-59): walk within 3 tiles of Sculk Sensor [2,4] to trigger wireless vibration signal.';
      break;
    }

    case 'hidden_textures_gallery': {
      skyLight = 14;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r][c].base = r <= 1 ? 'wood' : 'stone';
        }
      }

      // Zone A (Row 0-1): Floor previews + Overhead Ceiling Canopy (smithing, composter, loom, daylight, crafting hidden inside oak ceiling!)
      architecturalProps = [
        { row: 0, col: 1, elevation: 2.35, kind: 'overhead_ceiling_block', blockTexId: 'smithing_table' },
        { row: 0, col: 2, elevation: 2.35, kind: 'overhead_ceiling_block', blockTexId: 'composter' },
        { row: 0, col: 3, elevation: 2.35, kind: 'overhead_ceiling_block', blockTexId: 'loom' },
        { row: 0, col: 4, elevation: 2.35, kind: 'overhead_ceiling_block', blockTexId: 'daylight_detector' },
        { row: 0, col: 5, elevation: 2.35, kind: 'overhead_ceiling_block', blockTexId: 'oak_planks' },
        { row: 0, col: 6, elevation: 2.35, kind: 'overhead_ceiling_block', blockTexId: 'crafting_table' },
        { row: 1, col: 9, elevation: 1.0, kind: 'painting_back', blockTexId: 'painting_back', facing: 'W' },
        { row: 2, col: 9, elevation: 1.0, kind: 'sign_frame', blockTexId: 'oak_planks', facing: 'W' },
        { row: 5, col: 8, elevation: 2.0, kind: 'azalea_bush_prop', blockTexId: 'azalea_bush' },
      ];

      // Row 0 floor: Matching ceiling workstations below for inspection + floor-flipped crafting/oak comparison
      meta[0][1].ore = 'smithing_table';
      meta[0][2].ore = 'composter';
      meta[0][3].ore = 'loom';
      meta[0][4].ore = 'daylight_detector_block';
      meta[0][5].ore = 'oak_planks';
      meta[0][6].ore = 'crafting_table';
      meta[0][6].faceOrientation = 'floor_inverted';
      meta[0][6].flippedCeiling = true;

      // Zone B (Row 2): Rotatable Floors & Industrial Utility Blocks
      meta[2][0].ore = 'barrel';
      meta[2][0].faceOrientation = 'floor_inverted';
      meta[2][0].flippedCeiling = true;
      meta[2][1].ore = 'shulker_box';
      meta[2][1].faceOrientation = 'floor_inverted';
      meta[2][1].flippedCeiling = true;
      meta[2][2].ore = 'blast_furnace';
      meta[2][3].ore = 'smoker';
      meta[2][4].ore = 'stonecutter';
      meta[2][5].ore = 'furnace';
      meta[2][5].faceOrientation = 'reversed_back';
      grid[2][6] = { ...grid[2][6], top: 'observer', dir: 'S' };
      meta[2][6].faceOrientation = 'reversed_back';
      grid[2][7] = { ...grid[2][7], top: 'observer', dir: 'S' };
      meta[2][7].faceOrientation = 'normal';
      grid[2][8] = { ...grid[2][8], top: 'piston', dir: 'N' };

      // Zone C (Row 4-5): Mushroom peeling, Glow Lichen/Sculk overlays, Bee gradient, Moss + Azalea
      meta[4][0].ore = 'jungle_planks';
      meta[4][1].ore = 'bee_nest';
      meta[4][2].ore = 'gold_block';
      meta[4][3].ore = 'beehive';
      meta[4][4].ore = 'chiseled_bookshelf';

      // Adjacent Mushroom blocks ready to peel + already-peeled pores sample
      meta[4][6].ore = 'red_mushroom_block';
      meta[4][7].ore = 'red_mushroom_block';
      meta[4][8].ore = 'mushroom_pores';

      // 2 base rocks -> 4 distinct variants via Glow Lichen & Sculk Vein overlays
      meta[5][0].ore = 'none'; // plain stone
      meta[5][1].ore = 'none';
      meta[5][1].surfaceOverlay = 'glow_lichen';
      meta[5][2].ore = 'andesite';
      meta[5][3].ore = 'andesite';
      meta[5][3].surfaceOverlay = 'glow_lichen';
      meta[5][4].ore = 'cobblestone';
      meta[5][4].surfaceOverlay = 'sculk_vein';

      // Azalea + Moss hedge pair
      meta[5][7].ore = 'moss_block';
      meta[5][8].ore = 'moss_block';
      meta[5][9].ore = 'azalea_bush';

      playerRow = 3;
      playerCol = 0;
      log = 'Hidden Textures Gallery: Look up at ceiling workstations, right-click Barrels/Shulkers/Furnaces to flip faces, or mine adjacent Red Mushroom [4,6] to peel Mushroom Pores!';
      break;
    }

    case 'trial_chamber_121': {
      biomeId = 'oak_meadow';
      initialPickaxe = 'iron';
      skyLight = 11;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r][c].base = 'stone';
          if (r === 0 || r === rows - 1) meta[r][c].ore = 'tuff_bricks';
        }
      }
      meta[0][2].ore = 'copper_block';
      meta[0][7].ore = 'copper_block';
      meta[5][2].ore = 'copper_block';
      meta[5][7].ore = 'copper_block';
      grid[2][2] = { ...grid[2][2], base: 'stone', top: 'pressure_plate', active: false };
      grid[2][3] = { ...grid[2][3], base: 'stone', top: 'wire' };
      grid[2][4] = { ...grid[2][4], base: 'stone', top: 'dispenser', dir: 'E' };
      grid[3][2] = { ...grid[3][2], base: 'stone', top: 'lever', active: true, dir: 'E' };
      grid[3][3] = { ...grid[3][3], base: 'stone', top: 'lamp' };
      meta[2][5].ore = 'mob_spawner';
      meta[2][7].ore = 'trial_vault';
      grid[3][7] = { ...grid[3][7], base: 'wood', top: 'chest', containerFill: 10 };
      architecturalProps = [
        { row: 0, col: 2, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'copper_block' },
        { row: 0, col: 7, elevation: 1.0, kind: 'wall_pillar', blockTexId: 'copper_block' },
        { row: 2, col: 7, elevation: 1.85, kind: 'lantern', blockTexId: 'lantern' },
      ];
      playerRow = 3;
      playerCol = 1;
      log = '1.21 Trial Chamber loaded: Use Trial Vault [2,7] with a Trial Key for a Heavy Core & Breeze Rods, then craft a Mace!';
      break;
    }

    case 'flat_sandbox':
    default: {
      grid[2][2].top = 'lever';
      grid[2][3].top = 'wire';
      grid[2][4].top = 'lamp';
      meta[4][2].ore = 'redstone_ore';
      meta[4][4].ore = 'copper_block';
      meta[4][6].ore = 'smithing_table';
      playerRow = 3;
      playerCol = 1;
      log = 'Flat Sandbox ready. Place any component from Hotbar or switch to Mine / Wire tool.';
      break;
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      meta[r][c].prevNeighborSignature = computeNeighborSignature(grid, r, c);
    }
  }

  const circuit: RedstoneCircuitState = {
    presetId: presetId === 'lever_lamp_lab'
      ? 'ex2_lever_charged_lamp'
      : presetId === 'torch_inverter'
        ? 'torch_inverter'
        : presetId === 'piston_minecart_yard'
          ? 'piston_dynamic'
          : 'ex1_plate_door',
    rows,
    cols,
    skyLight,
    grid,
    enableJavaQuasiConnectivity: true,
  };

  const survival = createInitialSurvivalState(biomeId);
  survival.spawnMarker = {
    row: playerRow,
    col: playerCol,
    x: playerCol - 4.5,
    z: playerRow - 2.5,
    commemoratedBlock: null,
  };
  if (presetId === 'survival_50_world') {
    survival.entities.push(
      { id: 'wolf_starter', kind: 'wolf', row: 4, col: 1, hp: 12, maxHp: 12, hostile: false, tamed: false },
      {
        id: 'villager_starter',
        kind: 'villager',
        row: 5,
        col: 6,
        hp: 20,
        maxHp: 20,
        hostile: false,
        profession: 'librarian',
        offeredEnchant: LIBRARIAN_TRADE_POOL[0].enchant,
        offeredCost: LIBRARIAN_TRADE_POOL[0].cost,
      },
      { id: 'fish_river', kind: 'fish', row: 2, col: 3, hp: 3, maxHp: 3, hostile: false }
    );
    survival.librarianTrade = {
      profession: 'librarian',
      enchant: LIBRARIAN_TRADE_POOL[0].enchant,
      emeraldCost: LIBRARIAN_TRADE_POOL[0].cost,
      rerolls: 1,
      locked: false,
    };
  } else if (presetId === 'survival_village_farm') {
    survival.entities.push({
      id: 'villager_village',
      kind: 'villager',
      row: 2,
      col: 5,
      hp: 20,
      maxHp: 20,
      hostile: false,
      profession: 'unemployed',
    });
  } else if (presetId === 'redstone_tower_challenge' || presetId === 'tx_quirks_lab') {
    survival.entities = [];
  }

  let presetSeed = 1337;
  for (let i = 0; i < presetId.length; i++) {
    presetSeed = (presetSeed * 31 + presetId.charCodeAt(i)) | 0;
  }

  const initialTimeOfDay =
    skyLight <= 5 ? 16000 : presetId === 'torch_inverter' ? 13000 : skyLight >= 14 ? 6000 : 1500;

  const world: MinecraftWorldState = {
    presetId,
    circuit,
    meta,
    player: {
      row: playerRow,
      col: playerCol,
      facing: 'E',
      crouching: false,
      mode: 'survival',
      pickaxe: initialPickaxe,
      selectedSlot: 0,
      hotbar: [...DEFAULT_HOTBAR],
      inventory: createInitialInventory(),
    },
    minecart,
    tickCount: 0,
    timeOfDay: initialTimeOfDay,
    autoDayNight: false,
    playing: false,
    textureStyle,
    lastSimResult: simulateRedstoneCircuit(circuit),
    lastSound: { material: 'stone', event: 'step', label: getTactileSoundProfile('stone', 'step').label },
    lastLog: log,
    droppedArrows: 0,
    architecturalProps,
    buildComparisonMode,
    survival,
    endlessSeed: Math.abs(presetSeed) + 101,
    endlessDeltas: {},
    endlessDeltaRevision: 0,
  };

  ensureEndlessEntitiesInRadius(world, playerCol - 4.5, playerRow - 2.5);
  refreshSurvivalChecklist(world);
  world.lastSimResult = recomputeMinecraftCircuit(world);
  return world;
}

export function setMinecraftTimeOfDay(world: MinecraftWorldState, ticks: number): number {
  const norm = ((Math.round(ticks) % 24000) + 24000) % 24000;
  world.timeOfDay = norm;
  // Peak noon = 6000 (15), Midnight = 18000 (0)
  const rad = ((norm - 6000) / 24000) * Math.PI * 2;
  const sky = Math.max(0, Math.min(15, Math.round(7.5 + 7.5 * Math.cos(rad))));
  world.circuit.skyLight = sky;
  recomputeMinecraftCircuit(world);
  return sky;
}

export function refreshSurvivalChecklist(world: MinecraftWorldState): void {
  let hasTorchOrBed = false;
  let hasFarmOrEnchant = false;
  for (let r = 0; r < world.circuit.rows; r++) {
    for (let c = 0; c < world.circuit.cols; c++) {
      const o = world.meta[r][c].ore;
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

export function recomputeMinecraftCircuit(world: MinecraftWorldState): RedstoneSimulationResult {
  const { circuit, meta } = world;
  const rows = circuit.rows;
  const cols = circuit.cols;

  // Apply active pulse timers directly into cell active states for pulse emitters
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = circuit.grid[r][c];
      const m = meta[r][c];
      if (cell.top === 'button') {
        cell.active = m.buttonTicksRemaining > 0;
      } else if (cell.top === 'observer') {
        cell.active = m.observerPulseTicks > 0;
      } else if (cell.top === 'sculk_sensor') {
        cell.active = m.sculkPulseTicks > 0;
      } else if (cell.top === 'target_block') {
        cell.active = m.targetPulseTicks > 0;
      } else if (cell.top === 'pressure_plate') {
        cell.active = world.player.row === r && world.player.col === c;
      }
      if (m.ore === 'lectern') {
        cell.lecternSignal = m.buttonTicksRemaining > 0 ? 15 : 0;
      } else if (cell.lecternSignal) {
        cell.lecternSignal = 0;
      }
    }
  }

  // First pass simulation
  let sim = simulateRedstoneCircuit(circuit);

  // Synchronize rising/falling edge-triggered doors, trapdoors, fence gates, iron doors, bells, TNT & note blocks
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = circuit.grid[r][c];
      const simCell = sim.cells[r][c];
      const m = meta[r][c];
      const prevPow = Boolean(m.prevMechPowered);
      const nextPow = Boolean(simCell.isPowered);

      if (
        cell.top === 'door' ||
        cell.top === 'iron_door' ||
        cell.top === 'trapdoor' ||
        cell.top === 'fence_gate'
      ) {
        const currentOpen = m.doorManualOpen ?? nextPow;
        const step = stepEdgeDoorMechanism({
          state: { kind: cell.top, open: currentOpen, wasPowered: prevPow },
          bottomPowered: nextPow,
          topPowered: cell.top === 'door' || cell.top === 'iron_door' ? Boolean(simCell.quasiConnectivityPowered) : false,
        });
        m.doorManualOpen = step.nextState.open;
        m.prevMechPowered = step.nextState.wasPowered;
        simCell.mechanismActive = step.nextState.open;
        simCell.isActivated = step.nextState.open;
      } else if (cell.top === 'bell') {
        const res = stepBellMechanism(prevPow, nextPow, false);
        m.prevMechPowered = res.wasPowered;
        if (res.rang) {
          m.targetPulseTicks = 4;
        }
        simCell.mechanismActive = m.targetPulseTicks > 0;
      } else if (cell.top === 'note_block') {
        if (!prevPow && nextPow) {
          m.targetPulseTicks = 3;
          const info = getNoteBlockInfo(cell.base, m.notePitch ?? 6, cell.ceilingBlock !== 'none');
          if (!info.muted) {
            playNoteBlockTone(info);
          }
        }
        m.prevMechPowered = nextPow;
        simCell.mechanismActive = m.targetPulseTicks > 0 || nextPow;
      } else if (cell.top === 'tnt') {
        if (!prevPow && nextPow && (m.tntFuseTicks ?? 0) === 0) {
          m.tntFuseTicks = TNT_FUSE_TICKS;
        }
        m.prevMechPowered = nextPow;
        simCell.mechanismActive = (m.tntFuseTicks ?? 0) > 0 || nextPow;
      } else if (cell.top === 'dropper' || cell.top === 'dispenser') {
        m.prevMechPowered = nextPow;
      } else {
        m.prevMechPowered = nextPow;
      }
    }
  }

  // Sync feedback-loop repeater hysteresis so latches hold ON after input drops, and release immediately if broken
  let latchChanged = false;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = circuit.grid[r][c];
      const simCell = sim.cells[r][c];
      if (cell.top === 'repeater') {
        const nextLatch = simCell.feedbackLoop && simCell.wirePower > 0 ? true : simCell.feedbackLoop ? Boolean(cell.latchedOn) : false;
        if (Boolean(cell.latchedOn) !== nextLatch) {
          cell.latchedOn = nextLatch;
          latchChanged = true;
        }
      } else if (cell.latchedOn) {
        cell.latchedOn = false;
        latchChanged = true;
      }
    }
  }
  if (latchChanged) {
    sim = simulateRedstoneCircuit(circuit);
  }

  // Check Repeater Locking (side-powered repeater/comparator locks target repeater)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = circuit.grid[r][c];
      const m = meta[r][c];
      if (cell.top !== 'repeater') {
        m.repeaterLocked = false;
        continue;
      }
      let locked = false;
      const eCur = cell.elevation ?? 0;
      const sideDirs: Array<[number, number, CardinalDir]> =
        cell.dir === 'E' || cell.dir === 'W'
          ? [
              [-1, 0, 'S'],
              [1, 0, 'N'],
            ]
          : [
              [0, -1, 'E'],
              [0, 1, 'W'],
            ];
      for (const [dr, dc, reqFacing] of sideDirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const nCell = sim.cells[nr][nc];
        if (
          nCell.elevation === eCur &&
          (nCell.top === 'repeater' || nCell.top === 'comparator') &&
          nCell.dir === reqFacing &&
          nCell.wirePower > 0
        ) {
          locked = true;
          break;
        }
      }
      m.repeaterLocked = locked;
    }
  }

  world.lastSimResult = sim;
  return sim;
}

export function moveMinecraftPlayer(
  world: MinecraftWorldState,
  dr: number,
  dc: number
): RedstoneSimulationResult {
  const nextR = Math.max(0, Math.min(world.circuit.rows - 1, world.player.row + dr));
  const nextC = Math.max(0, Math.min(world.circuit.cols - 1, world.player.col + dc));

  if (dr < 0) world.player.facing = 'N';
  else if (dr > 0) world.player.facing = 'S';
  else if (dc > 0) world.player.facing = 'E';
  else if (dc < 0) world.player.facing = 'W';

  const prevR = world.player.row;
  const prevC = world.player.col;
  world.player.row = nextR;
  world.player.col = nextC;

  // Touching redstone ore triggers glow; entering water ticks diving air bubbles!
  const mHere = world.meta[nextR][nextC];
  if (mHere.ore === 'bed' && world.circuit.skyLight > 11) {
    world.survival.bedFallPending = true;
    world.lastLog = 'Stepped off Starter Bed during daytime — tumbling down into the Y < 0 Robot Odyssey Underworld!';
  }
  if (mHere.ore === 'redstone_ore' || mHere.ore === 'deepslate_redstone_ore') {
    mHere.oreGlowTicks = 8;
  }
  if (mHere.ore === 'water') {
    world.survival.airBubbles = Math.max(0, world.survival.airBubbles - 1);
  } else if (world.survival.airBubbles < 10) {
    world.survival.airBubbles = 10;
  }

  // Footstep vibration triggers Sculk Sensors within radius <= 3 unless crouching
  if (!world.player.crouching && (prevR !== nextR || prevC !== nextC)) {
    for (let r = 0; r < world.circuit.rows; r++) {
      for (let c = 0; c < world.circuit.cols; c++) {
        if (world.circuit.grid[r][c].top === 'sculk_sensor') {
          const dist = Math.abs(r - nextR) + Math.abs(c - nextC);
          if (dist <= 3) {
            world.meta[r][c].sculkPulseTicks = 5;
          }
        }
      }
    }
  }

  const base = world.circuit.grid[nextR][nextC].base;
  const matName = toBlockAudioMaterial(
    mHere.ore === 'amethyst_block'
      ? 'amethyst_block'
      : mHere.ore === 'copper_block'
        ? 'copper_block'
        : base === 'wood'
          ? 'wood'
          : base === 'dirt'
            ? 'grass'
            : 'stone'
  );
  const profile = getTactileSoundProfile(matName, 'step');
  world.lastSound = { material: matName, event: 'step', label: profile.label };

  const sim = recomputeMinecraftCircuit(world);
  const stoodCell = world.circuit.grid[nextR][nextC];
  if (stoodCell.top === 'pressure_plate') {
    world.lastLog = `Stepped onto Pressure Plate at [${nextR},${nextC}] -> Power 15 ON!`;
  } else if (mHere.ore === 'water') {
    world.lastLog = `Diving in Water [${nextR},${nextC}] · Air Bubbles ${world.survival.airBubbles}/10 (press [E] to catch Fish!).`;
  } else {
    world.lastLog = `Player moved to [${nextR},${nextC}] (${matName}).`;
  }
  refreshSurvivalChecklist(world);
  return sim;
}

function isCellLitByTorch(world: MinecraftWorldState, r: number, c: number): boolean {
  for (let rr = 0; rr < world.circuit.rows; rr++) {
    for (let cc = 0; cc < world.circuit.cols; cc++) {
      const ore = world.meta[rr][cc].ore;
      if (ore === 'torch' || ore === 'lantern' || ore === 'furnace') {
        if (Math.abs(rr - r) + Math.abs(cc - c) <= 3) return true;
      }
    }
  }
  return false;
}

export function interactMinecraftCell(
  world: MinecraftWorldState,
  row: number,
  col: number
): RedstoneSimulationResult {
  if (row < 0 || row >= world.circuit.rows || col < 0 || col >= world.circuit.cols) {
    return world.lastSimResult;
  }
  const cell = world.circuit.grid[row][col];
  const m = world.meta[row][col];

  // Check if an entity occupies this tile (tame Wolf, shear Sheep, trade Villager, breed Cows/Sheep)
  const entityAt = world.survival.entities.find((e) => e.row === row && e.col === col);
  if (entityAt && !entityAt.hostile) {
    if (entityAt.kind === 'wolf') {
      if (entityAt.tamed) {
        world.lastLog = 'Petted Tamed Wolf — loyal companion protects you from hostiles!';
      } else if (world.player.mode === 'creative' || (world.player.inventory.bone ?? 0) >= 1) {
        if (world.player.mode === 'survival') world.player.inventory.bone -= 1;
        entityAt.tamed = true;
        entityAt.behavior = 'protector';
        addXpToSurvival(world.survival, 2);
        world.lastLog = 'Tamed Wolf with 1× Bone! Red collar equipped — Wolf now fights hostiles!';
      } else {
        world.lastLog = 'Need 1× Bone (from Skeletons) to tame this Wolf!';
      }
      refreshSurvivalChecklist(world);
      return recomputeMinecraftCircuit(world);
    }
    if (entityAt.kind === 'villager') {
      if (
        world.survival.librarianTrade.profession === 'librarian' &&
        world.survival.librarianTrade.enchant === 'Mending'
      ) {
        buyMendingFromLibrarian(world);
      } else {
        rerollLecternVillager(world);
      }
      refreshSurvivalChecklist(world);
      return recomputeMinecraftCircuit(world);
    }
    if (entityAt.kind === 'sheep' && (world.player.inventory.shears ?? 0) >= 1) {
      world.player.inventory.wool = (world.player.inventory.wool || 0) + 2;
      addXpToSurvival(world.survival, 1);
      const profile = getTactileSoundProfile('grass', 'place');
      world.lastSound = { material: 'grass', event: 'place', label: profile.label };
      world.lastLog = 'Sheared Sheep with Shears -> +2 Wool (sheep stays alive)!';
      refreshSurvivalChecklist(world);
      return recomputeMinecraftCircuit(world);
    }
    if (entityAt.kind === 'cow' || entityAt.kind === 'sheep') {
      const res = breedOrFeedEntityAt(world, entityAt.kind);
      if (res.bred || res.fed) {
        refreshSurvivalChecklist(world);
        return recomputeMinecraftCircuit(world);
      }
    }
  }

  if (cell.top === 'lever') {
    cell.active = !cell.active;
    world.lastLog = `Lever [${row},${col}] flipped ${cell.active ? 'ON' : 'OFF'}.`;
  } else if (cell.top === 'button') {
    m.buttonTicksRemaining = 5;
    cell.active = true;
    world.lastLog = `Button [${row},${col}] pressed (5-tick pulse).`;
  } else if (cell.top === 'repeater') {
    cell.repeaterDelay = (((cell.repeaterDelay ?? 1) % 4) + 1) as 1 | 2 | 3 | 4;
    world.lastLog = `Repeater [${row},${col}] delay set to ${cell.repeaterDelay} tick(s).`;
  } else if (cell.top === 'daylight_detector') {
    cell.inverted = !cell.inverted;
    world.lastLog = `Daylight Sensor [${row},${col}] switched to ${cell.inverted ? 'Night' : 'Day'} mode.`;
  } else if (cell.top === 'comparator') {
    cell.comparatorSubtract = !cell.comparatorSubtract;
    world.lastLog = `Comparator [${row},${col}] set to ${cell.comparatorSubtract ? 'SUBTRACT' : 'COMPARE'} mode.`;
  } else if (cell.top === 'chest') {
    cell.containerFill = ((cell.containerFill ?? 0) + 3) % 16;
    world.player.inventory.bread = (world.player.inventory.bread || 0) + 1;
    world.player.inventory.iron_ingot = (world.player.inventory.iron_ingot || 0) + 1;
    world.lastLog = `Looted Chest [${row},${col}] (+1 Bread, +1 Iron Ingot) · Fill ${cell.containerFill}/15.`;
  } else if (cell.top === 'target_block') {
    m.targetPulseTicks = 4;
    cell.active = true;
    world.lastLog = `Target Block [${row},${col}] bullseye hit! Emitting pulse 15.`;
  } else if (cell.top === 'pressure_plate') {
    world.player.row = row;
    world.player.col = col;
    world.lastLog = `Player stood directly on Pressure Plate [${row},${col}].`;
  } else if (cell.top === 'door' || cell.top === 'trapdoor' || cell.top === 'fence_gate') {
    const currentPow = Boolean(world.lastSimResult.cells[row]?.[col]?.isPowered);
    const res = stepEdgeDoorMechanism({
      state: {
        kind: cell.top,
        open: m.doorManualOpen ?? currentPow,
        wasPowered: Boolean(m.prevMechPowered ?? currentPow),
      },
      bottomPowered: currentPow,
      manualToggle: true,
    });
    m.doorManualOpen = res.nextState.open;
    const label = cell.top.replace(/_/g, ' ');
    world.lastLog = `${label} [${row},${col}] toggled ${res.nextState.open ? 'OPEN' : 'CLOSED'} manually (edge-triggered: ignores steady redstone until power changes!).`;
  } else if (cell.top === 'iron_door') {
    world.lastLog = `Iron Door [${row},${col}] cannot be opened by hand — power bottom or top half with Redstone!`;
  } else if (cell.top === 'bell') {
    m.targetPulseTicks = 5;
    playNoteBlockTone(getNoteBlockInfo('gold_block', 18, false));
    world.lastLog = `Bell [${row},${col}] DING! Villagers alerted to seek shelter.`;
  } else if (cell.top === 'note_block') {
    const nextPitch = (((m.notePitch ?? 0) + 1) % 25);
    m.notePitch = nextPitch;
    m.targetPulseTicks = 3;
    const blockedTop = cell.ceilingBlock !== 'none';
    const info = getNoteBlockInfo(cell.base, nextPitch, blockedTop);
    playNoteBlockTone(info);
    world.lastLog = info.muted
      ? `Note Block [${row},${col}] tuned to ${info.noteLabel} (${info.instrumentName}) — MUTED by solid ${cell.ceilingBlock} overhead!`
      : `Note Block [${row},${col}] -> ${info.instrumentName} on ${cell.base.toUpperCase()} · ${info.noteLabel} (${info.freqHz} Hz · 48b audio).`;
  } else if (cell.top === 'hopper') {
    const simCell = world.lastSimResult.cells[row]?.[col];
    if (simCell?.isPowered) {
      world.lastLog = `Hopper [${row},${col}] is LOCKED by Redstone signal (Buffer: ${m.hopperBuffer ?? 0} items held).`;
    } else {
      m.hopperBuffer = (m.hopperBuffer ?? 4) + 1;
      world.lastLog = `Hopper [${row},${col}] ACTIVE (unpowered · 2.5 items/s) -> Buffer ${m.hopperBuffer} items flowing ${cell.dir}!`;
    }
  } else if (cell.top === 'command_block') {
    const modes: Array<'impulse' | 'chain' | 'repeating'> = ['impulse', 'chain', 'repeating'];
    const cur = modes.indexOf(m.commandMode ?? 'impulse');
    const nextMode = modes[(cur + 1) % modes.length];
    m.commandMode = nextMode;
    const spec = COMMAND_BLOCK_MODES.find((s) => s.mode === nextMode) ?? COMMAND_BLOCK_MODES[0];
    world.lastLog = `${spec.label} [${row},${col}]: ${spec.triggerBehavior}`;
  } else if (cell.top === 'tnt') {
    if ((m.tntFuseTicks ?? 0) > 0) {
      const submerged = m.ore === 'water';
      const blast = simulateTntDetonation({
        submergedInWater: submerged,
        litSeconds: 4.0,
        nearbyBlocks: [{ id: 'stone', distance: 2 }],
        nearbyEntities: [],
        origin: { x: col, y: 1, z: row },
      });
      m.tntFuseTicks = 0;
      if (!submerged) cell.top = 'none';
      world.lastLog = submerged
        ? `Water-Submerged TNT [${row},${col}] detonated -> ${blast.blocksDestroyed} blocks destroyed (TNT cannon ready)!`
        : `Dry TNT [${row},${col}] exploded -> destroyed nearby block!`;
    } else {
      m.tntFuseTicks = TNT_FUSE_TICKS;
      world.lastLog = `Lit TNT [${row},${col}] (4.0s / 80-tick entity fuse)! Click again or step ticks to detonate.`;
    }
  } else if (cell.top === 'sculk_sensor') {
    m.sculkPulseTicks = 5;
    world.lastLog = `Sculk Sensor [${row},${col}] triggered vibration pulse.`;
  } else if (m.ore === 'bed') {
    if (world.circuit.skyLight <= 11) {
      world.circuit.skyLight = 14;
      world.survival.hasSlept = true;
      world.survival.bedFallPending = false;
      world.survival.health = Math.min(20, world.survival.health + 6);
      world.survival.entities = world.survival.entities.filter((e) => !e.hostile);
      world.lastLog = 'Slept in Bed! Skipped Night -> Dawn (Sky 14/15), cleared night monsters & healed!';
    } else {
      world.survival.bedFallPending = true;
      world.lastLog = 'Fell out of Bed into the Y < 0 Robot Odyssey Underworld! (Daytime Bed-Fall active)';
    }
  } else if (m.ore === 'furnace') {
    const f = world.survival.furnace;
    const res = stepFurnaceSmelting(f, world.player.inventory);
    if (res.smeltedItem) {
      addXpToSurvival(world.survival, res.xpGain);
      world.lastLog = `Furnace finished smelting 1x ${res.smeltedItem.replace(/_/g, ' ')} (+${res.xpGain} XP)!`;
    } else if (f.inputId) {
      world.lastLog = `Furnace [${row},${col}] smelting ${f.inputId.replace(/_/g, ' ')}... open Survival Panel to load Fuel/Ore.`;
    } else {
      m.faceOrientation = m.faceOrientation === 'reversed_back' ? 'normal' : 'reversed_back';
      world.lastLog =
        m.faceOrientation === 'reversed_back'
          ? `Furnace [${row},${col}] flipped BACKWARDS — exposing clean lined smooth-stone wall texture (blast-furnace lookalike)!`
          : `Furnace [${row},${col}] rotated FRONT — classic hearth face exposed. Load Fuel/Ore in Survival Panel to smelt.`;
    }
  } else if (
    m.ore === 'barrel' ||
    m.ore === 'shulker_box' ||
    m.ore === 'blast_furnace' ||
    m.ore === 'smoker' ||
    m.ore === 'stonecutter' ||
    m.ore === 'crafting_table' ||
    m.ore === 'smithing_table' ||
    m.ore === 'composter' ||
    m.ore === 'loom' ||
    m.ore === 'daylight_detector_block' ||
    m.ore === 'bee_nest' ||
    m.ore === 'beehive' ||
    m.ore === 'chiseled_bookshelf' ||
    cell.top === 'observer' ||
    cell.top === 'piston' ||
    cell.top === 'sticky_piston'
  ) {
    const order: BlockFaceOrientation[] = ['normal', 'floor_inverted', 'reversed_back', 'ceiling_flip'];
    const curIdx = order.indexOf(m.faceOrientation);
    const nextOrientation = order[(curIdx + 1) % order.length];
    m.faceOrientation = nextOrientation;
    m.flippedCeiling = nextOrientation === 'floor_inverted' || nextOrientation === 'ceiling_flip';

    if (m.ore === 'shulker_box') {
      world.lastLog =
        m.flippedCeiling
          ? `Shulker Box [${row},${col}] UPSIDE-DOWN (${nextOrientation}): geometric spiral bottom texture forms decorative floor storage!`
          : `Shulker Box [${row},${col}] facing ${nextOrientation}.`;
    } else if (m.ore === 'barrel') {
      world.lastLog =
        m.flippedCeiling
          ? `Barrel [${row},${col}] rotated (${nextOrientation}): cross-plank banded bottom exposed as usable floor/ceiling!`
          : `Barrel [${row},${col}] rotated (${nextOrientation}): iron-hooped stave sides exposed.`;
    } else if (m.ore === 'crafting_table') {
      world.lastLog =
        m.flippedCeiling
          ? `Crafting Table [${row},${col}] UNDERSIDE UP: identical 16×16 Oak Planks pattern — blends seamlessly into ceilings!`
          : `Crafting Table [${row},${col}] upright: 3×3 grid top & tool sides exposed.`;
    } else if (cell.top === 'observer') {
      const faceDesc =
        nextOrientation === 'reversed_back'
          ? 'single redstone dot BACK face'
          : nextOrientation === 'floor_inverted' || nextOrientation === 'ceiling_flip'
            ? 'striped stone & top arrow face'
            : 'scowling face FRONT';
      world.lastLog = `Observer [${row},${col}] rotated (${nextOrientation}) -> ${faceDesc}!`;
    } else {
      const targetName = (m.ore !== 'none' ? m.ore : cell.top).replace(/_/g, ' ');
      world.lastLog = `Rotated ${targetName} [${row},${col}] -> orientation: ${nextOrientation.replace(/_/g, ' ')}.`;
    }
  } else if (m.ore === 'farmland') {
    if ((world.player.inventory.wheat_crop ?? 0) > 0 || world.player.mode === 'creative') {
      if (world.player.mode === 'survival') world.player.inventory.wheat_crop -= 1;
      m.ore = 'wheat_crop';
      world.lastLog = `Planted Wheat Seeds onto Farmland [${row},${col}]!`;
    } else {
      world.lastLog = 'Break Short Grass to collect Wheat Seeds before planting on Farmland!';
    }
  } else if (m.ore === 'sweet_berries') {
    world.player.inventory.sweet_berries = (world.player.inventory.sweet_berries || 0) + 2;
    world.lastLog = `Harvested +2 Sweet Berries from bush [${row},${col}]!`;
  } else if (m.ore === 'sugar_cane') {
    world.player.inventory.sugar_cane = (world.player.inventory.sugar_cane || 0) + 3;
    world.lastLog = `Harvested +3 Sugar Cane from [${row},${col}] (left root stalk to regrow)!`;
  } else if (m.ore === 'lectern') {
    m.buttonTicksRemaining = 5;
    rerollLecternVillager(world);
    world.lastLog = `${world.lastLog} (Lectern pulsed 15/15!)`;
  } else if (m.ore === 'mob_spawner') {
    secureOrGrindSpawner(world);
    if (world.presetId === 'trial_chamber_121') {
      world.player.inventory.trial_key = (world.player.inventory.trial_key || 0) + 1;
      world.player.inventory.breeze_rod = (world.player.inventory.breeze_rod || 0) + 1;
      world.lastLog = 'Cleared Trial Spawner -> +1 Trial Key & +1 Breeze Rod! Open the Trial Vault [2,7]!';
    }
  } else if (m.ore === 'trial_vault') {
    if (world.player.mode === 'creative' || (world.player.inventory.trial_key ?? 0) >= 1) {
      if (world.player.mode === 'survival') world.player.inventory.trial_key -= 1;
      world.player.inventory.heavy_core = (world.player.inventory.heavy_core || 0) + 1;
      world.player.inventory.breeze_rod = (world.player.inventory.breeze_rod || 0) + 2;
      world.player.inventory.emerald = (world.player.inventory.emerald || 0) + 4;
      addXpToSurvival(world.survival, 8);
      world.lastLog = 'Unlocked 1.21 Trial Vault -> +1 Heavy Core, +2 Breeze Rods, +4 Emeralds! Craft the Mace!';
    } else {
      world.lastLog = 'Trial Vault requires 1× Trial Key (activate Trial Spawner or loot Chamber Chest)!';
    }
  } else if (m.ore === 'water') {
    world.survival.airBubbles = Math.max(0, world.survival.airBubbles - 2);
    const caughtSalmon = (world.tickCount + row + col) % 2 === 1;
    const dropKey = caughtSalmon ? 'raw_salmon' : 'raw_cod';
    world.player.inventory[dropKey] = (world.player.inventory[dropKey] || 0) + 1;
    addXpToSurvival(world.survival, 2);
    if (world.survival.airBubbles === 0 && world.player.mode === 'survival') {
      world.survival.health = Math.max(1, world.survival.health - 2);
    }
    world.lastLog = `Dived in Water [${row},${col}] -> caught +1 ${caughtSalmon ? 'Raw Salmon' : 'Raw Cod'} (Air Bubbles ${world.survival.airBubbles}/10)!`;
  } else if (m.ore === 'enchanting_table') {
    const res = enchantPlayerGear(world, 'pickaxe');
    world.lastLog = res.message;
  } else if (m.ore === 'copper_block') {
    m.copperStage = ((m.copperStage + 1) % 4) as CopperStage;
    world.lastLog = `Copper Block [${row},${col}] oxidation stage -> ${m.copperStage}.`;
  } else if (m.ore === 'redstone_ore' || m.ore === 'deepslate_redstone_ore') {
    m.oreGlowTicks = 8;
    world.lastLog = `Redstone Ore [${row},${col}] glowing! Switch to Mine tool with Iron+ Pickaxe to harvest.`;
  } else if (cell.base === 'dirt' && world.survival.hoeTier !== 'none' && hasNearbyWater(world, row, col)) {
    m.ore = 'farmland';
    world.lastLog = `Stone Hoe tilled hydrated Farmland at [${row},${col}]! Right-click again to plant Wheat Seeds.`;
  } else {
    world.player.row = row;
    world.player.col = col;
    if (world.survival.airBubbles < 10) world.survival.airBubbles = 10;
    world.lastLog = `Moved to [${row},${col}] (${cell.top !== 'none' ? cell.top : cell.base}).`;
  }

  refreshSurvivalChecklist(world);
  return recomputeMinecraftCircuit(world);
}

function hasNearbyWater(world: MinecraftWorldState, row: number, col: number): boolean {
  for (let rr = Math.max(0, row - 4); rr <= Math.min(world.circuit.rows - 1, row + 4); rr++) {
    for (let cc = Math.max(0, col - 4); cc <= Math.min(world.circuit.cols - 1, col + 4); cc++) {
      if (world.meta[rr][cc].ore === 'water') return true;
    }
  }
  return false;
}

export function mineMinecraftCell(
  world: MinecraftWorldState,
  row: number,
  col: number
): { mined: boolean; droppedDust: number; result: RedstoneSimulationResult } {
  if (row < 0 || row >= world.circuit.rows || col < 0 || col >= world.circuit.cols) {
    return { mined: false, droppedDust: 0, result: world.lastSimResult };
  }

  // First check if an entity (cow/sheep/rabbit/fish/zombie/golem) occupies this cell to hunt/attack
  const entIdx = world.survival.entities.findIndex(
    (e) => e.id !== 'npc_white_rabbit' && e.row === row && e.col === col
  );
  if (entIdx !== -1) {
    const ent = world.survival.entities[entIdx];
    const maceBonus = (world.player.inventory.mace ?? 0) > 0 ? 11 : 0;
    const dmg = Math.max(
      maceBonus,
      world.survival.swordTier === 'diamond'
        ? 8
        : world.survival.swordTier === 'iron'
          ? 7
          : world.survival.swordTier === 'stone'
            ? 5
            : 3
    );
    ent.hp -= dmg;
    if (ent.hp <= 0) {
      world.survival.entities.splice(entIdx, 1);
      addXpToSurvival(world.survival, ent.hostile ? 5 : 2);
      if (ent.kind === 'cow') {
        world.player.inventory.raw_beef = (world.player.inventory.raw_beef || 0) + 2;
        world.player.inventory.leather = (world.player.inventory.leather || 0) + 1;
        world.lastLog = 'Hunted Cow -> +2 Raw Beef, +1 Leather! Cook Raw Beef in Furnace.';
      } else if (ent.kind === 'sheep') {
        world.player.inventory.wool = (world.player.inventory.wool || 0) + 2;
        world.player.inventory.raw_beef = (world.player.inventory.raw_beef || 0) + 1;
        world.lastLog = 'Hunted Sheep -> +2 Wool (needed: 3 Wool + 3 Planks for Bed!), +1 Meat.';
      } else if (ent.kind === 'rabbit') {
        world.player.inventory.raw_rabbit = (world.player.inventory.raw_rabbit || 0) + 1;
        world.lastLog = 'Caught Desert Rabbit -> +1 Raw Rabbit!';
      } else if (ent.kind === 'fish') {
        world.player.inventory.raw_cod = (world.player.inventory.raw_cod || 0) + 1;
        world.lastLog = 'Caught River Fish -> +1 Raw Fish! Cook it in your Furnace.';
      } else if (ent.kind === 'iron_golem') {
        world.player.inventory.iron_ingot = (world.player.inventory.iron_ingot || 0) + 4;
        world.lastLog = 'Defeated Village Iron Golem -> +4 Iron Ingots!';
      } else {
        world.lastLog = `Defeated Zombie! (+5 XP · Level ${world.survival.xpLevel})`;
      }
    } else {
      world.lastLog = `Hit ${ent.kind.replace(/_/g, ' ')} for ${dmg} dmg (${ent.hp}/${ent.maxHp} HP left).`;
    }
    const profile = getTactileSoundProfile('wood', 'mine');
    world.lastSound = { material: 'wood', event: 'mine', label: profile.label };
    refreshSurvivalChecklist(world);
    return { mined: true, droppedDust: 0, result: recomputeMinecraftCircuit(world) };
  }

  const cell = world.circuit.grid[row][col];
  const m = world.meta[row][col];
  let droppedDust = 0;

  // Peel overhanging staircase ceiling block first (restores cut staircase diagonals!)
  if (cell.ceilingBlock && cell.ceilingBlock !== 'none') {
    const prevCeil = cell.ceilingBlock;
    cell.ceilingBlock = 'none';
    if (world.player.mode === 'survival') {
      if (prevCeil === 'stone') {
        world.player.inventory.cobblestone = (world.player.inventory.cobblestone || 0) + 1;
      } else if (prevCeil === 'wood') {
        world.player.inventory.planks = (world.player.inventory.planks || 0) + 1;
      } else if (prevCeil === 'glass') {
        world.player.inventory.base_glass = (world.player.inventory.base_glass || 0) + 1;
      }
    }
    const audioMat = toBlockAudioMaterial(prevCeil);
    const profile = getTactileSoundProfile(audioMat, 'mine');
    world.lastSound = { material: audioMat, event: 'mine', label: profile.label };
    const sim = recomputeMinecraftCircuit(world);
    world.lastLog =
      prevCeil !== 'glass'
        ? `Mined overhanging ${prevCeil.toUpperCase()} block above [${row},${col}] — staircase signal restored!`
        : `Mined overhanging glass block above [${row},${col}].`;
    refreshSurvivalChecklist(world);
    return { mined: true, droppedDust: 0, result: sim };
  }

  // Peel overhead wire routed across top of a mechanism
  if (cell.overheadWire) {
    cell.overheadWire = false;
    if (world.player.mode === 'survival') {
      world.player.inventory.redstone_dust = (world.player.inventory.redstone_dust || 0) + 1;
    }
    const profile = getTactileSoundProfile('stone', 'mine');
    world.lastSound = { material: 'stone', event: 'mine', label: profile.label };
    world.lastLog = `Picked up overhead Redstone Wire from top of ${cell.top} at [${row},${col}].`;
    refreshSurvivalChecklist(world);
    return { mined: true, droppedDust: 0, result: recomputeMinecraftCircuit(world) };
  }

  if (m.ore === 'redstone_ore' || m.ore === 'deepslate_redstone_ore') {
    const check = canPickaxeMineRedstone(world.player.pickaxe);
    const prevOre = m.ore;
    m.ore = 'none';
    m.oreGlowTicks = 0;
    if (check.allowed) {
      droppedDust = 4;
      world.player.inventory.redstone_dust = (world.player.inventory.redstone_dust || 0) + droppedDust;
      addXpToSurvival(world.survival, 4);
      world.lastLog = `Mined ${prevOre} with ${world.player.pickaxe.toUpperCase()} pickaxe -> +${droppedDust} Redstone Dust!`;
    } else {
      world.lastLog = `${world.player.pickaxe.toUpperCase()} pickaxe broke ${prevOre} with 0 drops (requires Iron+ pickaxe)!`;
    }
    const profile = getTactileSoundProfile('stone', 'mine');
    world.lastSound = { material: 'stone', event: 'mine', label: profile.label };
    refreshSurvivalChecklist(world);
    return { mined: true, droppedDust, result: recomputeMinecraftCircuit(world) };
  }

  if (m.surfaceOverlay !== 'none') {
    const prevOverlay = m.surfaceOverlay;
    m.surfaceOverlay = 'none';
    if (world.player.mode === 'survival') {
      world.player.inventory[prevOverlay] = (world.player.inventory[prevOverlay] || 0) + 1;
    }
    const audioMat = toBlockAudioMaterial(prevOverlay);
    const profile = getTactileSoundProfile(audioMat, 'mine');
    world.lastSound = { material: audioMat, event: 'mine', label: profile.label };
    world.lastLog = `Peeled ${prevOverlay.replace(/_/g, ' ')} overlay off host block at [${row},${col}].`;
    refreshSurvivalChecklist(world);
    return { mined: true, droppedDust: 0, result: recomputeMinecraftCircuit(world) };
  }

  if (m.ore !== 'none') {
    const oreId = m.ore;
    m.ore = 'none';
    m.copperStage = 0;
    m.flippedCeiling = false;
    m.faceOrientation = 'normal';

    if (oreId === 'red_mushroom_block') {
      let peeledNeighbors = 0;
      const dirs: [number, number][] = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < world.circuit.rows && nc >= 0 && nc < world.circuit.cols) {
          if (world.meta[nr][nc].ore === 'red_mushroom_block') {
            world.meta[nr][nc].ore = 'mushroom_pores';
            peeledNeighbors++;
          }
        }
      }
      if (world.player.mode === 'survival') {
        world.player.inventory.red_mushroom_block = (world.player.inventory.red_mushroom_block || 0) + 1;
        if (peeledNeighbors > 0) {
          world.player.inventory.mushroom_pores = (world.player.inventory.mushroom_pores || 0) + peeledNeighbors;
        }
      }
      world.lastLog =
        peeledNeighbors > 0
          ? `Broke Red Mushroom [${row},${col}] -> peeled ${peeledNeighbors} touching mushroom block(s) into creamy Mushroom Pores!`
          : `Mined Red Mushroom Block at [${row},${col}]. Place 2 adjacent mushroom blocks and break one to peel pores!`;
    } else if (oreId === 'coal_ore') {
      world.player.inventory.coal = (world.player.inventory.coal || 0) + 2;
      addXpToSurvival(world.survival, 2);
      world.lastLog = 'Mined black Coal Ore -> +2 Coal & +2 XP! Craft Torches with Sticks.';
    } else if (oreId === 'iron_ore') {
      if (world.player.pickaxe === 'wood' && world.player.mode === 'survival') {
        world.lastLog = 'Wooden Pickaxe broke cream Iron Ore with 0 drops—upgrade to Stone Pickaxe!';
      } else {
        world.player.inventory.raw_iron = (world.player.inventory.raw_iron || 0) + 2;
        addXpToSurvival(world.survival, 3);
        world.lastLog = 'Mined cream Iron Ore -> +2 Raw Iron! Smelt in Furnace for Iron Ingots.';
      }
    } else if (oreId === 'copper_ore') {
      world.lastLog = 'Mined Copper Ore (orange-green decoy—use cream Iron Ore for tools/armor!).';
    } else if (oreId === 'diamond_ore') {
      const check = canPickaxeMineRedstone(world.player.pickaxe);
      if (check.allowed) {
        world.player.inventory.diamond = (world.player.inventory.diamond || 0) + 1;
        addXpToSurvival(world.survival, 6);
        world.lastLog = 'Mined Diamond Ore -> +1 Diamond & +6 XP!';
      } else {
        world.lastLog = 'Diamond Ore requires an Iron+ Pickaxe to drop Diamonds!';
      }
    } else if (oreId === 'lapis_ore') {
      world.player.inventory.lapis = (world.player.inventory.lapis || 0) + 3;
      addXpToSurvival(world.survival, 4);
      world.lastLog = 'Mined Lapis Lazuli Ore -> +3 Lapis for Enchanting!';
    } else if (oreId === 'oak_log') {
      const yieldQty = world.survival.axeTier === 'stone' || world.survival.axeTier === 'iron' ? 2 : 1;
      world.player.inventory.oak_log = (world.player.inventory.oak_log || 0) + yieldQty;
      world.lastLog = `Harvested +${yieldQty} Oak Log(s) (${world.survival.axeTier !== 'none' ? 'Axe speed boost!' : 'craft a Stone Axe for faster wood!'}).`;
    } else if (oreId === 'oak_leaves') {
      world.player.inventory.oak_sapling = (world.player.inventory.oak_sapling || 0) + 1;
      world.lastLog = 'Broke Oak Leaves -> +1 Oak Sapling (replant near your base!).';
    } else if (oreId === 'short_grass') {
      world.player.inventory.wheat_crop = (world.player.inventory.wheat_crop || 0) + 2;
      world.lastLog = 'Cleared Short Grass -> +2 Wheat Seeds!';
    } else if (oreId === 'hay_bale') {
      world.player.inventory.wheat = (world.player.inventory.wheat || 0) + 9;
      world.lastLog = 'Harvested Village Hay Bale -> +9 Wheat (crafts 3x Bread)!';
    } else if (oreId === 'wheat_crop') {
      world.player.inventory.wheat = (world.player.inventory.wheat || 0) + 2;
      world.player.inventory.wheat_crop = (world.player.inventory.wheat_crop || 0) + 1;
      world.lastLog = 'Harvested Wheat -> +2 Wheat & +1 Seeds!';
    } else if (oreId === 'sweet_berries') {
      world.player.inventory.sweet_berries = (world.player.inventory.sweet_berries || 0) + 3;
      world.lastLog = 'Harvested Sweet Berry Bush -> +3 Sweet Berries!';
    } else if (oreId === 'ice_block') {
      m.ore = 'water';
      world.player.inventory.raw_cod = (world.player.inventory.raw_cod || 0) + 1;
      world.lastLog = 'Broke Frozen River Ice -> revealed Water & caught +1 Raw Fish!';
    } else if (oreId === 'obsidian') {
      const hasDiamond = world.player.pickaxe === 'diamond' || world.player.pickaxe === 'netherite';
      if (hasDiamond || world.player.mode === 'creative') {
        world.player.inventory.obsidian = (world.player.inventory.obsidian || 0) + 1;
        addXpToSurvival(world.survival, 4);
        world.lastLog = 'Mined Obsidian with Diamond+ Pickaxe -> +1 Obsidian (14 needed for Portal + Table)!';
      } else {
        world.lastLog = `${world.player.pickaxe.toUpperCase()} Pickaxe broke Obsidian with 0 drops — requires Diamond Pickaxe!`;
      }
    } else if (oreId === 'bookshelf') {
      if (world.player.mode === 'survival') {
        world.player.inventory.book = (world.player.inventory.book || 0) + 3;
      }
      world.lastLog = 'Broke Bookshelf without Silk Touch -> +3 Books!';
    } else if (oreId === 'lectern') {
      if (world.player.mode === 'survival') {
        world.player.inventory.lectern = (world.player.inventory.lectern || 0) + 1;
      }
      if (!world.survival.librarianTrade.locked) {
        world.survival.librarianTrade.profession = 'unemployed';
        world.survival.librarianTrade.enchant = 'None (place Lectern)';
        for (const ent of world.survival.entities) {
          if (ent.kind === 'villager') ent.profession = 'unemployed';
        }
        world.lastLog = 'Broke Lectern -> Villager reset to Unemployed! Place Lectern again to reroll Librarian trade.';
      } else {
        world.lastLog = 'Picked up Lectern (Mending trade already locked!).';
      }
    } else if (oreId === 'sugar_cane') {
      if (world.player.mode === 'survival') {
        world.player.inventory.sugar_cane = (world.player.inventory.sugar_cane || 0) + 3;
      }
      world.lastLog = 'Harvested Sugar Cane -> +3 Sugar Cane (craft Paper/Books for Lv.30 Bookshelves)!';
    } else if (oreId === 'mob_spawner') {
      addXpToSurvival(world.survival, 10);
      world.lastLog = 'Destroyed Mob Spawner (+10 XP)! Tip: place a Torch next to a spawner to turn it into an XP Farm instead.';
    } else {
      if (world.player.mode === 'survival') {
        world.player.inventory[oreId] = (world.player.inventory[oreId] || 0) + 1;
      }
      world.lastLog = `Mined ${oreId.replace(/_/g, ' ')} at [${row},${col}].`;
    }
    if (!world.survival.spawnMarker.commemoratedBlock) {
      world.survival.spawnMarker.commemoratedBlock = oreId.replace(/_/g, ' ');
    }
    const audioMat = toBlockAudioMaterial(oreId);
    const profile = getTactileSoundProfile(audioMat, 'mine');
    world.lastSound = { material: audioMat, event: 'mine', label: profile.label };
    refreshSurvivalChecklist(world);
    return { mined: true, droppedDust: 0, result: recomputeMinecraftCircuit(world) };
  }

  if (cell.top !== 'none') {
    const prevTop = cell.top;
    cell.top = 'none';
    cell.active = false;
    cell.latchedOn = false;
    if (world.player.mode === 'survival') {
      if (prevTop === 'wire') {
        world.player.inventory.redstone_dust = (world.player.inventory.redstone_dust || 0) + 1;
      } else {
        world.player.inventory[prevTop] = (world.player.inventory[prevTop] || 0) + 1;
      }
    }
    const audioMat = toBlockAudioMaterial(prevTop);
    const profile = getTactileSoundProfile(audioMat, 'mine');
    world.lastSound = { material: audioMat, event: 'mine', label: profile.label };
    world.lastLog = `Picked up ${prevTop} from [${row},${col}].`;
    refreshSurvivalChecklist(world);
    return { mined: true, droppedDust: 0, result: recomputeMinecraftCircuit(world) };
  }

  if (cell.base !== 'air') {
    const prevBase = cell.base;
    const prevElev = cell.elevation ?? 0;
    if (prevElev > 0) {
      cell.elevation = prevElev - 1;
    } else {
      cell.base = 'air';
    }
    if (world.player.mode === 'survival') {
      if (prevBase === 'stone') {
        world.player.inventory.cobblestone = (world.player.inventory.cobblestone || 0) + 1;
      } else if (prevBase === 'wood') {
        world.player.inventory.planks = (world.player.inventory.planks || 0) + 1;
      } else if (prevBase === 'dirt') {
        world.player.inventory.dirt = (world.player.inventory.dirt || 0) + 1;
      } else {
        const key = `base_${prevBase}`;
        world.player.inventory[key] = (world.player.inventory[key] || 0) + 1;
      }
    }
    if (!world.survival.spawnMarker.commemoratedBlock) {
      world.survival.spawnMarker.commemoratedBlock = prevBase;
    }
    const audioMat = toBlockAudioMaterial(prevBase);
    const profile = getTactileSoundProfile(audioMat, 'mine');
    world.lastSound = { material: audioMat, event: 'mine', label: profile.label };
    world.lastLog =
      prevElev > 0
        ? `Lowered ${prevBase} column at [${row},${col}] to Y+${cell.elevation}!`
        : cell.top !== 'none' && cell.top !== 'redstone_block' && cell.top !== 'slime'
          ? `Removed structural ${prevBase} beneath ${cell.top} at [${row},${col}] — circuit unsupported!`
          : prevBase === 'stone'
            ? `Mined Stone block at [${row},${col}] -> +1 Cobblestone!`
            : prevBase === 'wood'
              ? `Mined Wood block at [${row},${col}] -> +1 Planks!`
              : `Mined ${prevBase} block at [${row},${col}] -> +1 ${prevBase}!`;
    refreshSurvivalChecklist(world);
    return { mined: true, droppedDust: 0, result: recomputeMinecraftCircuit(world) };
  }

  return { mined: false, droppedDust: 0, result: world.lastSimResult };
}

export function rotateMinecraftCell(
  world: MinecraftWorldState,
  row: number,
  col: number
): { rotated: boolean; result: RedstoneSimulationResult } {
  if (row < 0 || row >= world.circuit.rows || col < 0 || col >= world.circuit.cols) {
    return { rotated: false, result: world.lastSimResult };
  }
  const cell = world.circuit.grid[row][col];
  const m = world.meta[row][col];
  const rotatableTops: TopComponentType[] = [
    'repeater',
    'comparator',
    'observer',
    'piston',
    'sticky_piston',
    'door',
    'iron_door',
    'trapdoor',
    'fence_gate',
    'hopper',
    'rail',
    'powered_rail',
    'activator_rail',
    'dispenser',
    'dropper',
    'command_block',
    'lever',
    'button',
  ];
  if (rotatableTops.includes(cell.top)) {
    const order: CardinalDir[] = ['N', 'E', 'S', 'W'];
    const idx = order.indexOf(cell.dir);
    cell.dir = order[(idx + 1) % 4];
    if (cell.top === 'repeater') cell.latchedOn = false;
    const sim = recomputeMinecraftCircuit(world);
    world.lastLog = `Rotated ${cell.top.replace(/_/g, ' ')} [${row},${col}] -> facing ${cell.dir}.`;
    return { rotated: true, result: sim };
  }
  if (m.ore !== 'none') {
    const order: BlockFaceOrientation[] = ['normal', 'floor_inverted', 'reversed_back', 'ceiling_flip'];
    m.faceOrientation = order[(order.indexOf(m.faceOrientation) + 1) % order.length];
    m.flippedCeiling = m.faceOrientation === 'floor_inverted' || m.faceOrientation === 'ceiling_flip';
    world.lastLog = `Rotated ${m.ore.replace(/_/g, ' ')} [${row},${col}] -> ${m.faceOrientation.replace(/_/g, ' ')}.`;
    return { rotated: true, result: recomputeMinecraftCircuit(world) };
  }
  world.lastLog = `Nothing rotatable at [${row},${col}]. Target a Repeater, Comparator, Piston, Observer, or Lever and press [R].`;
  return { rotated: false, result: world.lastSimResult };
}

export function adjustCellElevation(
  world: MinecraftWorldState,
  row: number,
  col: number,
  delta: 1 | -1
): { changed: boolean; elevation: number; result: RedstoneSimulationResult } {
  if (row < 0 || row >= world.circuit.rows || col < 0 || col >= world.circuit.cols) {
    return { changed: false, elevation: 0, result: world.lastSimResult };
  }
  const cell = world.circuit.grid[row][col];
  const cur = cell.elevation ?? 0;
  const next = Math.max(0, Math.min(5, cur + delta));
  if (next === cur) {
    world.lastLog = `Column [${row},${col}] already at Y+${cur} (${delta > 0 ? 'max height' : 'ground level'}).`;
    return { changed: false, elevation: cur, result: world.lastSimResult };
  }
  if (delta > 0 && cell.base === 'air') cell.base = 'stone';
  cell.elevation = next;
  const sim = recomputeMinecraftCircuit(world);
  const audioMat = toBlockAudioMaterial(cell.base);
  const profile = getTactileSoundProfile(audioMat, delta > 0 ? 'place' : 'mine');
  world.lastSound = { material: audioMat, event: delta > 0 ? 'place' : 'mine', label: profile.label };
  world.lastLog = `${delta > 0 ? 'Stacked' : 'Lowered'} [${row},${col}] to elevation Y+${next}.`;
  return { changed: true, elevation: next, result: sim };
}

export function placeHotbarAtCell(
  world: MinecraftWorldState,
  row: number,
  col: number,
  explicitItemId?: string
): { placed: boolean; result: RedstoneSimulationResult } {
  if (row < 0 || row >= world.circuit.rows || col < 0 || col >= world.circuit.cols) {
    return { placed: false, result: world.lastSimResult };
  }
  const itemId = explicitItemId || world.player.hotbar[world.player.selectedSlot] || 'wire';
  const catalogItem = MINECRAFT_PLACEABLE_ITEMS.find((i) => i.id === itemId);
  if (!catalogItem) return { placed: false, result: world.lastSimResult };

  const invKey = itemId === 'wire' ? 'redstone_dust' : itemId;
  if (world.player.mode === 'survival') {
    const count = world.player.inventory[invKey] ?? 0;
    if (count <= 0) {
      world.lastLog = `Out of ${catalogItem.label} in Survival inventory! Craft more or switch to Creative.`;
      return { placed: false, result: world.lastSimResult };
    }
  }

  const cell = world.circuit.grid[row][col];
  const m = world.meta[row][col];
  let customLog = '';
  const overheadMechanisms: TopComponentType[] = [
    'lamp',
    'door',
    'iron_door',
    'trapdoor',
    'fence_gate',
    'bell',
    'hopper',
    'piston',
    'sticky_piston',
    'dispenser',
    'dropper',
    'note_block',
    'tnt',
    'command_block',
  ];

  if (itemId === 'glow_lichen' || itemId === 'sculk_vein') {
    if (cell.base === 'air') cell.base = 'stone';
    m.surfaceOverlay = itemId;
    const hostName = m.ore !== 'none' ? m.ore.replace(/_/g, ' ') : cell.base;
    customLog = `Layered ${catalogItem.label} over ${hostName} at [${row},${col}] — 2 base blocks now create 4 textured variants!`;
  } else if (
    catalogItem.kind === 'base' &&
    catalogItem.baseType &&
    catalogItem.baseType !== 'air' &&
    (cell.top === 'wire' || cell.overheadWire)
  ) {
    const b = catalogItem.baseType;
    cell.ceilingBlock =
      b === 'glass' || b === 'glowstone' || b === 'slab' || b === 'slime' || b === 'wood'
        ? b
        : 'stone';
    const isTransparentCeil =
      cell.ceilingBlock === 'glass' || cell.ceilingBlock === 'glowstone' || cell.ceilingBlock === 'slab';
    customLog = isTransparentCeil
      ? `Placed ${cell.ceilingBlock.toUpperCase()} above wire [${row},${col}] — Non-OCB transparent block lets diagonal staircases pass!`
      : `Placed solid OCB ${cell.ceilingBlock.toUpperCase()} above wire [${row},${col}] — cuts upward diagonal staircase connections!`;
  } else if (catalogItem.kind === 'base' && catalogItem.baseType) {
    cell.base = catalogItem.baseType;
  } else if (catalogItem.kind === 'ore' && catalogItem.oreType) {
    if (cell.base === 'air') cell.base = 'stone';
    m.ore = catalogItem.oreType;
    m.copperStage = 0;
    m.copperAgeTicks = 0;
    m.faceOrientation = 'normal';
    m.flippedCeiling = false;
  } else if (itemId === 'wire' && overheadMechanisms.includes(cell.top) && !cell.overheadWire) {
    cell.overheadWire = true;
    customLog = `Routed Redstone Wire across top of ${cell.top} at [${row},${col}] — top-powered & passes signal!`;
  } else if (catalogItem.kind === 'top' && catalogItem.topType) {
    if (cell.base === 'air') cell.base = 'stone';
    cell.top = catalogItem.topType;
    cell.active = false;
    cell.latchedOn = false;
    if (!overheadMechanisms.includes(catalogItem.topType)) {
      cell.overheadWire = false;
    }
    cell.dir = world.player.facing;
    if (catalogItem.topType === 'chest' && !cell.containerFill) cell.containerFill = 8;
  }

  if (world.player.mode === 'survival') {
    world.player.inventory[invKey] = Math.max(0, (world.player.inventory[invKey] ?? 0) - 1);
  }

  // Torch near Mob Spawner secures it from hostile spawns; Lectern assigns/rerolls Librarian trade!
  if (itemId === 'torch') {
    for (let r = 0; r < world.circuit.rows; r++) {
      for (let c = 0; c < world.circuit.cols; c++) {
        if (world.meta[r][c].ore === 'mob_spawner' && Math.abs(r - row) + Math.abs(c - col) <= 2) {
          world.survival.spawnerSecured = true;
          customLog = `Placed Torch beside Mob Spawner [${r},${c}] — Spawner SECURED for XP farming!`;
        }
      }
    }
  } else if (itemId === 'lectern' && !world.survival.librarianTrade.locked) {
    rerollLecternVillager(world);
    customLog = world.lastLog;
  }

  const audioMat = toBlockAudioMaterial(itemId);
  const profile = getTactileSoundProfile(audioMat, 'place');
  world.lastSound = { material: audioMat, event: 'place', label: profile.label };
  world.lastLog = customLog || `Placed ${catalogItem.label} at [${row},${col}].`;

  refreshSurvivalChecklist(world);
  return { placed: true, result: recomputeMinecraftCircuit(world) };
}

export function toggleCellWire(world: MinecraftWorldState, row: number, col: number): RedstoneSimulationResult {
  if (row < 0 || row >= world.circuit.rows || col < 0 || col >= world.circuit.cols) {
    return world.lastSimResult;
  }
  const cell = world.circuit.grid[row][col];
  if (cell.top === 'wire') {
    cell.top = 'none';
    if (world.player.mode === 'survival') {
      world.player.inventory.redstone_dust = (world.player.inventory.redstone_dust || 0) + 1;
    }
    world.lastLog = `Removed Redstone Wire at [${row},${col}] (circuit open!).`;
  } else {
    if (cell.base === 'air') cell.base = 'stone';
    cell.top = 'wire';
    if (world.player.mode === 'survival' && (world.player.inventory.redstone_dust || 0) > 0) {
      world.player.inventory.redstone_dust -= 1;
    }
    world.lastLog = `Placed Redstone Wire at [${row},${col}].`;
  }
  return recomputeMinecraftCircuit(world);
}

export function toggleCellBaseOrCeiling(
  world: MinecraftWorldState,
  row: number,
  col: number,
  mode: 'base' | 'ceiling'
): RedstoneSimulationResult {
  if (row < 0 || row >= world.circuit.rows || col < 0 || col >= world.circuit.cols) {
    return world.lastSimResult;
  }
  const cell = world.circuit.grid[row][col];
  const m = world.meta[row][col];
  if (mode === 'ceiling') {
    m.flippedCeiling = !m.flippedCeiling;
    world.lastLog = `Toggled ceiling/underside flip on [${row},${col}] (${m.flippedCeiling ? 'INVERTED' : 'NORMAL'}).`;
  } else {
    const order: StructuralBaseType[] = [
      'stone',
      'wood',
      'dirt',
      'slime',
      'glass',
      'glowstone',
      'leaves',
      'ice',
      'slab',
      'stairs',
      'air',
    ];
    const idx = order.indexOf(cell.base);
    cell.base = order[(idx + 1) % order.length];
    world.lastLog = `Structural base at [${row},${col}] set to ${cell.base.toUpperCase()}.`;
  }
  return recomputeMinecraftCircuit(world);
}

const TOKEN_TO_INV_KEY: Record<string, string> = {
  RD: 'redstone_dust',
  STK: 'stick',
  STN: 'stone',
  COB: 'cobblestone',
  PLK: 'planks',
  IRN: 'iron_ingot',
  GLD: 'gold_ingot',
  QTZ: 'quartz',
  BOW: 'bow',
  HAY: 'hay_bale',
  RT: 'redstone_torch',
};

export function craftMinecraftRecipe(
  world: MinecraftWorldState,
  recipeId: string
): { crafted: boolean; message: string } {
  const recipe = REDSTONE_CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { crafted: false, message: `Unknown recipe: ${recipeId}` };

  const outKey = recipe.workbenchBrushId || recipe.id.replace('recipe_', '');
  const outAmount = recipe.id === 'recipe_powered_rail' ? 6 : 1;

  if (world.player.mode === 'survival') {
    const needed: Record<string, number> = {};
    for (const tok of recipe.grid3x3) {
      if (!tok) continue;
      const invKey = TOKEN_TO_INV_KEY[tok] || tok.toLowerCase();
      needed[invKey] = (needed[invKey] || 0) + 1;
    }
    for (const [k, qty] of Object.entries(needed)) {
      if ((world.player.inventory[k] ?? 0) < qty) {
        return {
          crafted: false,
          message: `Missing ${qty}x ${k.replace(/_/g, ' ')} to craft ${recipe.name}.`,
        };
      }
    }
    for (const [k, qty] of Object.entries(needed)) {
      world.player.inventory[k] -= qty;
    }
  }

  world.player.inventory[outKey] = (world.player.inventory[outKey] || 0) + outAmount;
  if (!world.player.hotbar.includes(outKey) && MINECRAFT_PLACEABLE_ITEMS.some((i) => i.id === outKey)) {
    world.player.hotbar[world.player.selectedSlot] = outKey;
  }
  world.lastLog = `Crafted ${outAmount}x ${recipe.name} into Inventory.`;
  return { crafted: true, message: world.lastLog };
}

export function tradeEmeraldForRedstone(world: MinecraftWorldState): { traded: boolean; message: string } {
  if (world.player.mode === 'survival') {
    const em = world.player.inventory.emerald ?? 0;
    if (em < 1) {
      return { traded: false, message: 'No Emeralds left to trade with Cleric Villager.' };
    }
    world.player.inventory.emerald = em - 1;
  }
  world.player.inventory.redstone_dust = (world.player.inventory.redstone_dust || 0) + 2;
  world.lastLog = 'Traded 1 Emerald with Cleric Villager -> +2 Redstone Dust!';
  return { traded: true, message: world.lastLog };
}

export function stepMinecraftTick(world: MinecraftWorldState): RedstoneSimulationResult {
  world.tickCount += 1;
  const rows = world.circuit.rows;
  const cols = world.circuit.cols;

  if (world.autoDayNight) {
    setMinecraftTimeOfDay(world, (world.timeOfDay ?? 1000) + 250);
  }

  // 1. Update pulse counters & copper aging
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const m = world.meta[r][c];
      if (m.buttonTicksRemaining > 0) m.buttonTicksRemaining--;
      if (m.observerPulseTicks > 0) m.observerPulseTicks--;
      if (m.sculkPulseTicks > 0) m.sculkPulseTicks--;
      if (m.targetPulseTicks > 0) m.targetPulseTicks--;
      if (m.oreGlowTicks > 0) m.oreGlowTicks--;

      if (m.ore === 'copper_block' && m.copperStage < 3) {
        m.copperAgeTicks += 1;
        if (m.copperAgeTicks >= 24) {
          m.copperAgeTicks = 0;
          m.copperStage = (m.copperStage + 1) as CopperStage;
        }
      }

      // Observer watches block behind it for changes
      if (world.circuit.grid[r][c].top === 'observer') {
        const sig = computeNeighborSignature(world.circuit.grid, r, c);
        if (sig !== m.prevNeighborSignature) {
          m.prevNeighborSignature = sig;
          m.observerPulseTicks = 2;
        }
      }
    }
  }

  const sim = recomputeMinecraftCircuit(world);

  // 2. Active Dispenser / Dropper / Hopper / TNT Fuse actions
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const simCell = sim.cells[r][c];
      const m = world.meta[r][c];

      if (simCell.top === 'tnt' && (m.tntFuseTicks ?? 0) > 0) {
        m.tntFuseTicks = Math.max(0, (m.tntFuseTicks ?? 0) - 8);
        if (m.tntFuseTicks === 0) {
          const submerged = m.ore === 'water';
          const blast = simulateTntDetonation({
            submergedInWater: submerged,
            litSeconds: 4.0,
            nearbyBlocks: [{ id: 'stone', distance: 2 }],
            nearbyEntities: [],
            origin: { x: c, y: 1, z: r },
          });
          if (!submerged) world.circuit.grid[r][c].top = 'none';
          world.lastLog = submerged
            ? `Water TNT [${r},${c}] exploded (${blast.blocksDestroyed} block damage, entity impulse sent)!`
            : `TNT [${r},${c}] detonated cleanly!`;
        }
      }

      if (simCell.top === 'hopper' && simCell.mechanismActive && world.tickCount % 2 === 0) {
        const nc = Math.min(cols - 1, c + 1);
        if (world.circuit.grid[r][nc].top === 'chest') {
          world.circuit.grid[r][nc].containerFill = Math.min(
            15,
            (world.circuit.grid[r][nc].containerFill ?? 0) + 1
          );
        }
      }

      if (!simCell.mechanismActive) continue;
      if (simCell.top === 'dropper' && world.tickCount % 3 === 0) {
        const nc = Math.min(cols - 1, c + 1);
        const trig = triggerDropperOrDispenser({
          kind: 'dropper',
          prevPowered: false,
          nextPowered: true,
          slots: ['iron_ingot', 'redstone_dust', 'oak_planks'],
          facingContainerPresent: world.circuit.grid[r][nc].top === 'chest',
          rng: () => (world.tickCount % 3) / 3,
        });
        if (trig.action === 'pushed_to_container') {
          world.circuit.grid[r][nc].containerFill = Math.min(
            15,
            (world.circuit.grid[r][nc].containerFill ?? 0) + 1
          );
        }
      } else if (simCell.top === 'dispenser' && world.tickCount % 3 === 0) {
        world.droppedArrows += 1;
        for (let tc = c + 1; tc < cols; tc++) {
          if (world.circuit.grid[r][tc].top === 'target_block') {
            world.meta[r][tc].targetPulseTicks = 3;
            break;
          }
        }
      }
    }
  }

  // 3. Minecart movement along Powered Rail / Regular Rail / Activator Rail
  if (world.minecart) {
    const mc = world.minecart;
    const curCell = sim.cells[mc.row]?.[mc.col];
    const isRailTile =
      curCell?.top === 'powered_rail' || curCell?.top === 'rail' || curCell?.top === 'activator_rail';
    if (isRailTile) {
      const railRes = stepRailMinecart({
        railKind: curCell.top as 'powered_rail' | 'rail' | 'activator_rail',
        railPowered: curCell.mechanismActive,
        distanceFromPowerSource: 1,
        adjacentOCBLaunch: true,
        cartKind: 'minecart',
        cartSpeed: mc.speed,
      });
      mc.speed = railRes.nextSpeed;
      if (mc.speed > 0 || sim.minecartActive) {
        const nextCol = mc.col + mc.dirCol;
        const nextTop = world.circuit.grid[mc.row]?.[nextCol]?.top;
        if (
          nextCol >= 0 &&
          nextCol < cols &&
          (nextTop === 'powered_rail' || nextTop === 'rail' || nextTop === 'activator_rail')
        ) {
          mc.col = nextCol;
        } else {
          mc.dirCol = mc.dirCol === 1 ? -1 : 1;
        }
      }
    }
  }

  // 4. Survival Tick: Furnace smelting, Hunger/Regen, Sapling/Wheat growth & Night Zombie Spawns
  const smelted = stepFurnaceSmelting(world.survival.furnace, world.player.inventory);
  if (smelted.smeltedItem) {
    addXpToSurvival(world.survival, smelted.xpGain);
    world.lastLog = `Furnace smelted 1x ${smelted.smeltedItem.replace(/_/g, ' ')} (+${smelted.xpGain} XP)!`;
  }

  if (world.player.mode === 'survival') {
    world.survival.exhaustion = (world.survival.exhaustion ?? 0) + 0.5;
    if (world.survival.exhaustion >= 4) {
      world.survival.exhaustion -= 4;
      if ((world.survival.saturation ?? 0) > 0) {
        world.survival.saturation = Math.max(0, world.survival.saturation - 1);
      } else if (world.survival.hunger > 0) {
        world.survival.hunger = Math.max(0, world.survival.hunger - 1);
      }
    }
    if (world.survival.hunger === 20 && (world.survival.saturation ?? 0) > 0 && world.survival.health < 20) {
      world.survival.health = Math.min(20, world.survival.health + 1);
      world.survival.saturation = Math.max(0, world.survival.saturation - 1.5);
    } else if (world.survival.hunger >= 18 && world.survival.health < 20 && world.tickCount % 4 === 0) {
      world.survival.health = Math.min(20, world.survival.health + 1);
      world.survival.exhaustion += 1.5;
    } else if (world.survival.hunger === 0 && world.tickCount % 5 === 0) {
      world.survival.health = Math.max(1, world.survival.health - 1);
    }

    // Sapling regrows into full Oak Log after ~16 ticks
    if (world.tickCount % 16 === 0) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (world.meta[r][c].ore === 'oak_sapling') {
            world.meta[r][c].ore = 'oak_log';
            world.lastLog = `Oak Sapling at [${r},${c}] grew into a harvestable Oak Tree!`;
            break;
          }
        }
      }
    }

    // Night Monster Spawn & AI
    if (world.circuit.skyLight <= 5) {
      const zombies = world.survival.entities.filter((e) => e.hostile);
      if (zombies.length < 2 && world.tickCount % 6 === 0) {
        for (let r = 0; r < rows; r++) {
          if (!isCellLitByTorch(world, r, cols - 1) && world.circuit.grid[r][cols - 1].base !== 'air') {
            world.survival.entities.push({
              id: `zombie_${world.tickCount}_${r}`,
              kind: 'zombie',
              row: r,
              col: cols - 1,
              hp: 14,
              maxHp: 14,
              hostile: true,
            });
            world.lastLog = `Night Zombie spawned in dark tile [${r},${cols - 1}]! Craft Torches or sleep in a Bed!`;
            break;
          }
        }
      }
      if (world.tickCount % 2 === 0) {
        for (const z of world.survival.entities) {
          if (!z.hostile) continue;
          const dr = Math.sign(world.player.row - z.row);
          const dc = Math.sign(world.player.col - z.col);
          const nextR = Math.abs(world.player.row - z.row) >= Math.abs(world.player.col - z.col) ? z.row + dr : z.row;
          const nextC = nextR === z.row ? z.col + dc : z.col;
          const blockedByTrench = world.circuit.grid[nextR]?.[nextC]?.base === 'air';
          const blockedByDoor =
            world.circuit.grid[nextR]?.[nextC]?.top === 'door' && !world.lastSimResult.cells[nextR][nextC].mechanismActive;
          const blockedByBarricade =
            world.meta[nextR]?.[nextC]?.ore === 'cobblestone' || world.meta[nextR]?.[nextC]?.ore === 'oak_log';
          if (!blockedByTrench && !blockedByDoor && !blockedByBarricade) {
            z.row = nextR;
            z.col = nextC;
          }
          if (Math.abs(z.row - world.player.row) + Math.abs(z.col - world.player.col) <= 1) {
            if (world.survival.shieldRaised && world.survival.shieldEquipped) {
              world.lastLog = 'Blocked Zombie attack with Shield (0 damage)!';
            } else {
              const rawDmg = 3;
              const reduced = Math.max(1, rawDmg - Math.floor(world.survival.armorPoints / 5));
              world.survival.health = Math.max(1, world.survival.health - reduced);
              world.lastLog = `Zombie hit you (-${reduced} HP)! Press [Q] to raise Shield or sleep in Bed!`;
            }
          }
        }
      }
    }

    // Unsecured Mob Spawner periodic zombie spawn OR Water-channeled XP farm droplets
    let hasSpawner = false;
    let spawnerWaterFlow = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (world.meta[r][c].ore === 'mob_spawner') {
          hasSpawner = true;
          for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            if (world.meta[r + dr]?.[c + dc]?.ore === 'water') spawnerWaterFlow = true;
          }
          if (!world.survival.spawnerSecured && world.tickCount % 8 === 0) {
            const zombies = world.survival.entities.filter((e) => e.hostile);
            if (zombies.length < 3) {
              world.survival.entities.push({
                id: `spawner_z_${world.tickCount}`,
                kind: 'zombie',
                row: Math.min(rows - 1, r + 1),
                col: c,
                hp: 14,
                maxHp: 14,
                hostile: true,
              });
              world.lastLog = `Unsecured Mob Spawner [${r},${c}] spawned a Zombie! Place a Torch nearby to lock spawns!`;
            }
          }
        }
      }
    }
    if (hasSpawner && spawnerWaterFlow && world.tickCount % 6 === 0) {
      addXpToSurvival(world.survival, 1);
    }

    // Underwater Air Bubbles countdown when standing in Water tile
    const standingTile = world.meta[world.player.row]?.[world.player.col];
    if (standingTile?.ore === 'water') {
      world.survival.airBubbles = Math.max(0, world.survival.airBubbles - 1);
      if (world.survival.airBubbles === 0 && world.tickCount % 2 === 0) {
        world.survival.health = Math.max(1, world.survival.health - 1);
        world.lastLog = 'Out of Air Bubbles underwater — step onto land to breathe!';
      }
    } else if (world.survival.airBubbles < 10) {
      world.survival.airBubbles = 10;
    }
  }

  refreshSurvivalChecklist(world);
  return recomputeMinecraftCircuit(world);
}

export function craftSurvivalItem(
  world: MinecraftWorldState,
  recipeId: string
): { crafted: boolean; message: string } {
  const recipe = SURVIVAL_CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { crafted: false, message: `Unknown survival recipe: ${recipeId}` };

  if (world.player.mode === 'survival') {
    for (const [k, qty] of Object.entries(recipe.ingredients)) {
      if ((world.player.inventory[k] ?? 0) < qty) {
        return {
          crafted: false,
          message: `Need ${qty}× ${k.replace(/_/g, ' ')} (have ${world.player.inventory[k] ?? 0}) to craft ${recipe.name}.`,
        };
      }
    }
    for (const [k, qty] of Object.entries(recipe.ingredients)) {
      world.player.inventory[k] -= qty;
    }
  }

  world.player.inventory[recipe.outputKey] =
    (world.player.inventory[recipe.outputKey] || 0) + recipe.outputCount;

  // Auto-equip upgraded tools, armor & shield immediately
  if (recipe.outputKey === 'wood_pickaxe' && world.player.pickaxe === 'wood') {
    world.player.pickaxe = 'wood';
  } else if (recipe.outputKey === 'stone_pickaxe' && world.player.pickaxe === 'wood') {
    world.player.pickaxe = 'stone';
  } else if (recipe.outputKey === 'iron_pickaxe' && (world.player.pickaxe === 'wood' || world.player.pickaxe === 'stone')) {
    world.player.pickaxe = 'iron';
  } else if (recipe.outputKey === 'diamond_pickaxe') {
    world.player.pickaxe = 'diamond';
  } else if (recipe.outputKey === 'stone_axe') {
    world.survival.axeTier = 'stone';
  } else if (recipe.outputKey === 'stone_sword' && world.survival.swordTier === 'none') {
    world.survival.swordTier = 'stone';
  } else if (recipe.outputKey === 'iron_sword' && world.survival.swordTier !== 'diamond') {
    world.survival.swordTier = 'iron';
  } else if (recipe.outputKey === 'stone_hoe') {
    world.survival.hoeTier = 'stone';
  } else if (recipe.outputKey === 'shield') {
    world.survival.shieldEquipped = true;
  } else if (recipe.outputKey === 'iron_armor') {
    world.survival.armorPoints = 12;
  }

  if (
    recipe.placeableItemId &&
    !world.player.hotbar.includes(recipe.placeableItemId) &&
    MINECRAFT_PLACEABLE_ITEMS.some((i) => i.id === recipe.placeableItemId)
  ) {
    world.player.hotbar[world.player.selectedSlot] = recipe.placeableItemId;
  }

  addXpToSurvival(world.survival, 2);
  refreshSurvivalChecklist(world);
  world.lastLog = `Crafted ${recipe.outputCount}× ${recipe.name}!`;
  return { crafted: true, message: world.lastLog };
}

export function eatSurvivalFood(world: MinecraftWorldState): { ate: boolean; message: string } {
  const res = consumeBestFood(world.player.inventory, world.survival);
  world.lastLog = res.message;
  refreshSurvivalChecklist(world);
  return { ate: res.ate, message: res.message };
}

export function toggleSurvivalShield(world: MinecraftWorldState): boolean {
  if (!world.survival.shieldEquipped && (world.player.inventory.shield ?? 0) <= 0) {
    world.lastLog = 'Craft a Shield (1 Iron + 5 Planks) first to block night attacks!';
    return false;
  }
  world.survival.shieldEquipped = true;
  world.survival.shieldRaised = !world.survival.shieldRaised;
  world.lastLog = world.survival.shieldRaised
    ? 'Shield RAISED: blocking 100% of incoming zombie damage!'
    : 'Shield lowered.';
  return world.survival.shieldRaised;
}

export function loadFurnaceAndSmelt(
  world: MinecraftWorldState,
  inputId: string,
  fuelId: string
): { started: boolean; message: string } {
  const f = world.survival.furnace;
  if (world.player.mode === 'survival') {
    if ((world.player.inventory[inputId] ?? 0) < 1) {
      world.lastLog = `No ${inputId.replace(/_/g, ' ')} in inventory to smelt!`;
      return { started: false, message: world.lastLog };
    }
    if ((world.player.inventory[fuelId] ?? 0) < 1 && f.fuelTicksLeft <= 0) {
      world.lastLog = `No ${fuelId.replace(/_/g, ' ')} fuel available! Use Planks or Coal.`;
      return { started: false, message: world.lastLog };
    }
    world.player.inventory[inputId] -= 1;
    if (f.fuelTicksLeft <= 0) {
      world.player.inventory[fuelId] -= 1;
      f.fuelId = fuelId;
      f.fuelCount += 1;
    }
  }
  f.inputId = inputId;
  f.inputCount += 1;
  // Advance 2 smelting ticks immediately so user gets instant tactile feedback if they click Smelt Now
  const res = stepFurnaceSmelting(f, world.player.inventory);
  const res2 = res.smeltedItem ? res : stepFurnaceSmelting(f, world.player.inventory);
  if (res2.smeltedItem) {
    addXpToSurvival(world.survival, res2.xpGain);
    refreshSurvivalChecklist(world);
    world.lastLog = `Smelted ${inputId.replace(/_/g, ' ')} -> +1 ${res2.smeltedItem.replace(/_/g, ' ')} (+${res2.xpGain} XP)!`;
  } else {
    world.lastLog = `Loaded ${inputId.replace(/_/g, ' ')} + ${fuelId.replace(/_/g, ' ')} into Furnace.`;
  }
  return { started: true, message: world.lastLog };
}

export function breedOrFeedEntityAt(
  world: MinecraftWorldState,
  kind: 'cow' | 'sheep'
): { fed: boolean; bred: boolean; message: string } {
  const wheat = world.player.inventory.wheat ?? 0;
  if (wheat < 2 && world.player.mode === 'survival') {
    world.lastLog = `Need 2× Wheat (have ${wheat}) to feed two ${kind}s and breed a baby!`;
    return { fed: false, bred: false, message: world.lastLog };
  }
  const adults = world.survival.entities.filter((e) => e.kind === kind && !e.baby);
  if (adults.length < 2) {
    world.lastLog = `Need at least 2 adult ${kind}s in the yard/pen to breed!`;
    return { fed: false, bred: false, message: world.lastLog };
  }
  if (world.player.mode === 'survival') world.player.inventory.wheat = wheat - 2;
  world.survival.entities.push({
    id: `baby_${kind}_${world.tickCount}`,
    kind,
    row: Math.max(0, Math.min(world.circuit.rows - 1, adults[0].row)),
    col: Math.max(0, Math.min(world.circuit.cols - 1, adults[0].col + 1)),
    hp: 6,
    maxHp: 6,
    hostile: false,
    baby: true,
    fenced: adults[0].fenced,
  });
  addXpToSurvival(world.survival, 3);
  refreshSurvivalChecklist(world);
  world.lastLog = `Fed 2× Wheat to ${kind}s -> Baby ${kind} born (+3 XP)!`;
  return { fed: true, bred: true, message: world.lastLog };
}

export function countPlacedBookshelves(world: MinecraftWorldState): number {
  let count = 0;
  for (let r = 0; r < world.circuit.rows; r++) {
    for (let c = 0; c < world.circuit.cols; c++) {
      if (world.meta[r][c].ore === 'bookshelf') count++;
    }
  }
  return count;
}

export function hasPlacedLectern(world: MinecraftWorldState): boolean {
  for (let r = 0; r < world.circuit.rows; r++) {
    for (let c = 0; c < world.circuit.cols; c++) {
      if (world.meta[r][c].ore === 'lectern') return true;
    }
  }
  return false;
}

export function enchantPlayerGear(
  world: MinecraftWorldState,
  target: 'pickaxe' | 'sword' | 'armor'
): { enchanted: boolean; message: string } {
  const lapis = world.player.inventory.lapis ?? 0;
  if (world.player.mode === 'survival' && (lapis < 1 || world.survival.xpLevel < 1)) {
    world.lastLog = `Need 1× Lapis Lazuli (have ${lapis}) and Level 1 XP (have Lv.${world.survival.xpLevel}) to enchant!`;
    return { enchanted: false, message: world.lastLog };
  }
  const shelves = countPlacedBookshelves(world) + (world.player.inventory.bookshelf ?? 0);
  const tierRoman = shelves >= 15 ? 'IV' : shelves >= 3 ? 'III' : 'II';
  if (world.player.mode === 'survival') {
    world.player.inventory.lapis = Math.max(0, lapis - 1);
    world.survival.xp = Math.max(0, world.survival.xp - 10);
    world.survival.xpLevel = Math.floor(world.survival.xp / 10);
  }
  if (target === 'pickaxe') world.survival.enchantments.pickaxe = `Efficiency ${tierRoman}`;
  else if (target === 'sword') world.survival.enchantments.sword = `Sharpness ${tierRoman}`;
  else {
    world.survival.enchantments.armor = `Protection ${tierRoman}`;
    world.survival.armorPoints = Math.min(18, Math.max(10, world.survival.armorPoints + (shelves >= 15 ? 4 : 3)));
  }
  refreshSurvivalChecklist(world);
  world.lastLog = `Enchanted ${target} with ${world.survival.enchantments[target]} (${Math.min(15, shelves)}/15 Bookshelves)!`;
  return { enchanted: true, message: world.lastLog };
}

export function commemorateOrTeleportSpawn(
  world: MinecraftWorldState,
  action: 'mark' | 'return'
): { ok: boolean; message: string } {
  if (action === 'mark') {
    const mHere = world.meta[world.player.row]?.[world.player.col];
    const base = world.circuit.grid[world.player.row]?.[world.player.col]?.base ?? 'dirt';
    const label =
      mHere && mHere.ore !== 'none' ? mHere.ore.replace(/_/g, ' ') : `${base} (${world.player.row},${world.player.col})`;
    world.survival.spawnMarker = {
      row: world.player.row,
      col: world.player.col,
      x: world.player.col - 4.5,
      z: world.player.row - 2.5,
      commemoratedBlock: label,
    };
    world.lastLog = `Commemorated Spawn coordinates [${world.player.row},${world.player.col}] (${label})!`;
  } else {
    world.player.row = world.survival.spawnMarker.row;
    world.player.col = world.survival.spawnMarker.col;
    world.lastLog = `Returned to commemorated Spawn [${world.player.row},${world.player.col}]!`;
  }
  refreshSurvivalChecklist(world);
  return { ok: true, message: world.lastLog };
}

export function rerollLecternVillager(world: MinecraftWorldState): { enchant: string; cost: number; message: string } {
  const trade = world.survival.librarianTrade;
  if (trade.locked) {
    world.lastLog = `Librarian trade is already locked at ${trade.enchant} (${trade.emeraldCost} Emeralds)!`;
    return { enchant: trade.enchant, cost: trade.emeraldCost, message: world.lastLog };
  }
  const idx = trade.rerolls % LIBRARIAN_TRADE_POOL.length;
  const offer = LIBRARIAN_TRADE_POOL[idx];
  trade.profession = 'librarian';
  trade.enchant = offer.enchant;
  trade.emeraldCost = offer.cost;
  trade.rerolls += 1;

  let villager = world.survival.entities.find((e) => e.kind === 'villager');
  if (!villager) {
    villager = {
      id: `villager_lib_${world.tickCount}`,
      kind: 'villager',
      row: 5,
      col: 6,
      hp: 20,
      maxHp: 20,
      hostile: false,
    };
    world.survival.entities.push(villager);
  }
  villager.profession = 'librarian';
  villager.offeredEnchant = offer.enchant;
  villager.offeredCost = offer.cost;

  world.lastLog =
    offer.enchant === 'Mending'
      ? `JACKPOT! Librarian rolled MENDING Book for ${offer.cost} Emeralds! Buy it to lock trade!`
      : `Rerolled Lectern (#${trade.rerolls}) -> Librarian offers ${offer.enchant} (${offer.cost} Em). Reroll again for Mending!`;
  refreshSurvivalChecklist(world);
  return { enchant: offer.enchant, cost: offer.cost, message: world.lastLog };
}

export function buyMendingFromLibrarian(world: MinecraftWorldState): { bought: boolean; message: string } {
  const trade = world.survival.librarianTrade;
  if (trade.profession !== 'librarian' || trade.enchant !== 'Mending') {
    world.lastLog = `Librarian currently offers "${trade.enchant}" — reroll Lectern until Mending appears!`;
    return { bought: false, message: world.lastLog };
  }
  const em = world.player.inventory.emerald ?? 0;
  if (world.player.mode === 'survival' && em < trade.emeraldCost) {
    world.lastLog = `Need ${trade.emeraldCost}× Emeralds (have ${em}) to buy Mending Book!`;
    return { bought: false, message: world.lastLog };
  }
  if (world.player.mode === 'survival') {
    world.player.inventory.emerald = em - trade.emeraldCost;
  }
  trade.locked = true;
  world.survival.enchantments.mending = true;
  addXpToSurvival(world.survival, 8);
  world.lastLog = `Bought Mending Book from Librarian (${trade.emeraldCost} Em) & locked trade — gear self-repairs with XP!`;
  refreshSurvivalChecklist(world);
  return { bought: true, message: world.lastLog };
}

export function performStripMineStep(world: MinecraftWorldState): { foundDiamond: boolean; message: string } {
  world.survival.stripMineCount += 1;
  const step = world.survival.stripMineCount;
  const inv = world.player.inventory;
  inv.cobblestone = (inv.cobblestone || 0) + 3;
  if (step % 3 === 0) {
    const canDiamond = world.player.pickaxe === 'iron' || world.player.pickaxe === 'diamond' || world.player.pickaxe === 'netherite';
    if (canDiamond || world.player.mode === 'creative') {
      inv.diamond = (inv.diamond || 0) + 1;
      addXpToSurvival(world.survival, 6);
      world.lastLog = `Strip Mine Y=-58 Tunnel #${step}: struck Diamond Vein (+1 Diamond, +3 Cobble, +6 XP)!`;
      refreshSurvivalChecklist(world);
      return { foundDiamond: true, message: world.lastLog };
    }
    world.lastLog = `Strip Mine #${step}: spotted Diamond Ore, but requires Iron+ Pickaxe!`;
    refreshSurvivalChecklist(world);
    return { foundDiamond: false, message: world.lastLog };
  }
  if (step % 2 === 0) {
    inv.raw_iron = (inv.raw_iron || 0) + 2;
    addXpToSurvival(world.survival, 2);
    world.lastLog = `Strip Mine Y=-58 Tunnel #${step}: +2 Raw Iron, +3 Cobble!`;
  } else {
    inv.coal = (inv.coal || 0) + 2;
    inv.redstone_dust = (inv.redstone_dust || 0) + 2;
    addXpToSurvival(world.survival, 2);
    world.lastLog = `Strip Mine Y=-58 Tunnel #${step}: +2 Coal, +2 Redstone Dust, +3 Cobble!`;
  }
  refreshSurvivalChecklist(world);
  return { foundDiamond: false, message: world.lastLog };
}

export function secureOrGrindSpawner(world: MinecraftWorldState): { secured: boolean; xpGain: number; message: string } {
  if (!world.survival.spawnerSecured) {
    if (world.player.mode === 'survival') {
      if ((world.player.inventory.torch ?? 0) < 1) {
        world.lastLog = 'Need 1× Torch to lock the Mob Spawner before farming XP!';
        return { secured: false, xpGain: 0, message: world.lastLog };
      }
      world.player.inventory.torch -= 1;
    }
    world.survival.spawnerSecured = true;
    world.survival.entities = world.survival.entities.filter((e) => !e.hostile);
    addXpToSurvival(world.survival, 4);
    world.lastLog = 'Placed Torch on Mob Spawner — Spawner SECURED & ready for XP farming (+4 XP)!';
    refreshSurvivalChecklist(world);
    return { secured: true, xpGain: 4, message: world.lastLog };
  }
  const gain = 6;
  addXpToSurvival(world.survival, gain);
  world.player.inventory.rotten_flesh = (world.player.inventory.rotten_flesh || 0) + 1;
  world.player.inventory.bone = (world.player.inventory.bone || 0) + 1;
  world.lastLog = `Cleared Mob Spawner XP Farm funnel (+${gain} XP -> Lv.${world.survival.xpLevel}, +1 Bone)!`;
  refreshSurvivalChecklist(world);
  return { secured: true, xpGain: gain, message: world.lastLog };
}

export function worldToDioramaPayload(world: MinecraftWorldState): RedstoneColorMatrixPayload {
  const sim = world.lastSimResult;
  const cells: Redstone3DDioramaCell[] = [];
  const colorGrid: string[][] = [];

  for (let r = 0; r < world.circuit.rows; r++) {
    const rowHex: string[] = [];
    for (let c = 0; c < world.circuit.cols; c++) {
      const cell = sim.cells[r][c];
      const m = world.meta[r][c];

      let hex = '#475569';
      if (cell.base === 'air') hex = '#09090b';
      else if (cell.base === 'glass') hex = '#0ea5e9';
      else if (cell.base === 'glowstone') hex = '#fde047';
      else if (cell.base === 'slime') hex = cell.chargedBlock ? '#86efac' : '#4ade80';
      else if (cell.base === 'leaves') hex = '#15803d';
      else if (cell.base === 'ice') hex = '#7dd3fc';
      else if (cell.base === 'slab') hex = '#94a3b8';
      else if (cell.base === 'stairs') hex = '#92400e';
      else if (cell.base === 'wood') hex = cell.chargeStrength === 'strong' ? '#ea580c' : cell.chargeStrength === 'weak' ? '#9a3412' : '#854d0e';
      else if (cell.chargeStrength === 'strong') hex = '#f97316';
      else if (cell.chargeStrength === 'weak' || cell.chargedBlock) hex = '#b45309';

      if (m.ore === 'redstone_ore' || m.ore === 'deepslate_redstone_ore') {
        hex = m.oreGlowTicks > 0 ? '#ef4444' : '#7f1d1d';
      } else if (m.ore === 'copper_block') {
        hex = ['#c2410c', '#9a6b50', '#5e9f88', '#44b898'][m.copperStage];
      } else if (m.ore === 'amethyst_block') {
        hex = '#7e22ce';
      } else if (cell.top === 'wire') {
        hex = cell.wirePower >= 12 ? '#ff3b30' : cell.wirePower > 0 ? '#dc2626' : '#450a0a';
      } else if (cell.top === 'lamp') {
        hex = cell.mechanismActive ? '#fde047' : '#451a03';
      } else if (cell.top === 'door' || cell.top === 'trapdoor' || cell.top === 'fence_gate') {
        hex = cell.mechanismActive ? '#38bdf8' : '#92400e';
      } else if (cell.top === 'iron_door') {
        hex = cell.mechanismActive ? '#e2e8f0' : '#94a3b8';
      } else if (cell.top === 'bell') {
        hex = cell.mechanismActive ? '#fde047' : '#ca8a04';
      } else if (cell.top === 'hopper') {
        hex = cell.isPowered ? '#7f1d1d' : '#475569';
      } else if (cell.top === 'rail') {
        hex = '#94a3b8';
      } else if (cell.top === 'activator_rail') {
        hex = cell.mechanismActive ? '#ef4444' : '#64748b';
      } else if (cell.top === 'command_block') {
        const cm = m.commandMode ?? 'impulse';
        hex = cm === 'repeating' ? '#7f6bc4' : cm === 'chain' ? '#63b49b' : '#d98c58';
      } else if (cell.top === 'redstone_torch') {
        hex = cell.torchLit ? '#ff3b30' : '#3f1d1d';
      } else if (cell.top === 'pressure_plate') {
        hex = cell.active ? '#f97316' : '#a16207';
      } else if (cell.top === 'lever' || cell.top === 'redstone_block') {
        hex = cell.active || cell.top === 'redstone_block' ? '#ef4444' : '#64748b';
      } else if (cell.top === 'sculk_sensor') {
        hex = cell.active ? '#2dd4bf' : '#0f3d4c';
      }

      if (world.player.row === r && world.player.col === c) {
        hex = '#22d3ee';
      }
      rowHex.push(hex);

      cells.push({
        row: cell.row,
        col: cell.col,
        base: cell.base,
        top: cell.top,
        dir: cell.dir,
        active: cell.active,
        inverted: cell.inverted,
        wirePower: cell.wirePower,
        chargedBlock: cell.chargedBlock,
        chargeStrength: cell.chargeStrength,
        baseChargedStrength: cell.baseChargedStrength,
        isPowered: cell.isPowered,
        isActivated: cell.isActivated,
        isOCB: cell.isOCB,
        torchLit: cell.torchLit,
        mechanismActive: cell.mechanismActive,
        unsupportedWarning: cell.unsupportedWarning,
        pushedOffsetCol: cell.pushedOffsetCol,
        repeaterDelay: cell.repeaterDelay,
        ore: m.ore,
        copperStage: m.copperStage,
        flippedCeiling: m.flippedCeiling,
        faceOrientation: m.faceOrientation,
        surfaceOverlay: m.surfaceOverlay,
        repeaterLocked: m.repeaterLocked,
        oreLit: m.oreGlowTicks > 0,
        containerFill: cell.containerFill,
        elevation: cell.elevation,
        ceilingBlock: cell.ceilingBlock,
        overheadWire: cell.overheadWire,
        feedbackLoop: cell.feedbackLoop,
        notePitch: m.notePitch,
        tntFuseTicks: m.tntFuseTicks,
        commandMode: m.commandMode,
        wireConnections: cell.wireConnections,
      });
    }
    colorGrid.push(rowHex);
  }

  return {
    title: 'Redstone_Device_3D',
    subtitle: `${world.presetId} | T${world.tickCount} | Sky ${world.circuit.skyLight}/15 | ${sim.activeMechanisms.length} active`,
    colorGrid,
    diorama: {
      rows: world.circuit.rows,
      cols: world.circuit.cols,
      cells,
      minecartActive: sim.minecartActive,
      player: {
        row: world.player.row,
        col: world.player.col,
        facing: world.player.facing,
        crouching: world.player.crouching,
      },
      minecart: world.minecart ? { row: world.minecart.row, col: world.minecart.col } : null,
      skyLight: world.circuit.skyLight,
      textureStyle: world.textureStyle,
    },
  };
}
