/**
 * Volumetric 3D Redstone & Voxel Engineering Simulator Engine
 * Pure, deterministic, zero-DOM (x, y, z) simulation engine for real multi-layer
 * Minecraft Redstone circuitry, pistons, hoppers, containers, rails/carts, TNT,
 * note blocks, and electrical network propagation.
 */

export const VOXEL_W = 24;
export const VOXEL_H = 16;
export const VOXEL_D = 24;
export const MAX_PISTON_PUSH = 12;

export type Facing6 = 'north' | 'east' | 'south' | 'west' | 'up' | 'down';
export type Facing4 = 'north' | 'east' | 'south' | 'west';

export type VoxelBlockType =
  | 'air'
  | 'stone'
  | 'oak_planks'
  | 'cobblestone'
  | 'obsidian'
  | 'bedrock'
  | 'glass'
  | 'glowstone'
  | 'slab'
  | 'copper_block'
  | 'copper_grate'
  | 'tuff_bricks'
  | 'gold_block'
  | 'slime'
  | 'honey_block'
  | 'water'
  // Power & Inputs
  | 'lever'
  | 'button'
  | 'pressure_plate'
  | 'redstone_torch'
  | 'redstone_block'
  | 'daylight_detector'
  | 'target_block'
  | 'sculk_sensor'
  | 'calibrated_sculk_sensor'
  | 'lightning_rod'
  | 'lectern'
  | 'chiseled_bookshelf'
  // Transmission & Logic
  | 'wire'
  | 'repeater'
  | 'comparator'
  | 'observer'
  | 'copper_bulb'
  // Pistons
  | 'piston'
  | 'sticky_piston'
  | 'piston_head'
  // Logistics & Containers
  | 'chest'
  | 'hopper'
  | 'furnace'
  | 'dropper'
  | 'dispenser'
  | 'crafter'
  // Actuators & Mechanisms
  | 'lamp'
  | 'door'
  | 'iron_door'
  | 'trapdoor'
  | 'fence_gate'
  | 'note_block'
  | 'bell'
  | 'tnt'
  | 'command_block'
  // Rails
  | 'rail'
  | 'powered_rail'
  | 'detector_rail'
  | 'activator_rail';

export type BlockCategory =
  | 'inputs'
  | 'transmission'
  | 'pistons'
  | 'logistics'
  | 'actuators'
  | 'rails'
  | 'structural';

export interface BlockCatalogMeta {
  type: VoxelBlockType;
  label: string;
  shortLabel: string;
  category: BlockCategory;
  isOCB: boolean;
  isFullCube: boolean;
  isTransparentCut: boolean;
  isContainer: boolean;
  isMovable: boolean;
  isFragile: boolean;
  hasDirectionalFacing: 'none' | '4' | '6';
  colorHex: string;
  description: string;
}

export const BLOCK_CATALOG: Record<VoxelBlockType, BlockCatalogMeta> = {
  air: {
    type: 'air',
    label: 'Air',
    shortLabel: 'Air',
    category: 'structural',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#000000',
    description: 'Empty voxel space.',
  },
  stone: {
    type: 'stone',
    label: 'Smooth Stone (OCB)',
    shortLabel: 'Stone',
    category: 'structural',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#8d9299',
    description: 'Opaque Conductive Block (OCB). Holds weak/strong redstone charge; cuts diagonal wire.',
  },
  oak_planks: {
    type: 'oak_planks',
    label: 'Oak Planks (OCB)',
    shortLabel: 'Oak',
    category: 'structural',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#b8945f',
    description: 'Opaque Conductive Block; produces Bass instrument under Note Block.',
  },
  cobblestone: {
    type: 'cobblestone',
    label: 'Cobblestone (OCB)',
    shortLabel: 'Cobble',
    category: 'structural',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#73767a',
    description: 'Blast-resistant conductive block; Bass Drum under Note Block.',
  },
  obsidian: {
    type: 'obsidian',
    label: 'Obsidian (Immovable)',
    shortLabel: 'Obsidian',
    category: 'structural',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#251a36',
    description: 'Immovable OCB stop block for pistons and slime machines.',
  },
  bedrock: {
    type: 'bedrock',
    label: 'Bedrock',
    shortLabel: 'Bedrock',
    category: 'structural',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#3c3c40',
    description: 'Indestructible foundation block.',
  },
  glass: {
    type: 'glass',
    label: 'Glass (Non-OCB)',
    shortLabel: 'Glass',
    category: 'structural',
    isOCB: false,
    isFullCube: true,
    isTransparentCut: true,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#9ed9eb',
    description: 'Transparent Non-OCB. Never holds charge and never cuts diagonal dust.',
  },
  glowstone: {
    type: 'glowstone',
    label: 'Glowstone (Diode Non-OCB)',
    shortLabel: 'Glow',
    category: 'structural',
    isOCB: false,
    isFullCube: true,
    isTransparentCut: true,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#f5c76b',
    description: 'Luminous Non-OCB; ideal for compact upward vertical wire staircases without cutting.',
  },
  slab: {
    type: 'slab',
    label: 'Top Slab (Diode)',
    shortLabel: 'Slab',
    category: 'structural',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#adb2b8',
    description: 'Half-height Non-OCB diode slab that passes redstone upward without down-backflow.',
  },
  copper_block: {
    type: 'copper_block',
    label: 'Copper Block (OCB)',
    shortLabel: 'Copper',
    category: 'structural',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#c86f4d',
    description: 'Conductive OCB; oxidizes across 4 patina stages; Chime/Xylophone tone under Note Block.',
  },
  copper_grate: {
    type: 'copper_grate',
    label: 'Copper Grate (1.21 Non-OCB)',
    shortLabel: 'Grate',
    category: 'structural',
    isOCB: false,
    isFullCube: true,
    isTransparentCut: true,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#b36140',
    description: '1.21 Trial Chamber transparent Non-OCB grate; never cuts redstone dust.',
  },
  tuff_bricks: {
    type: 'tuff_bricks',
    label: 'Tuff Bricks (1.21 OCB)',
    shortLabel: 'TuffBrk',
    category: 'structural',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#5a605d',
    description: '1.21 Trial Chamber carved conductive masonry block.',
  },
  gold_block: {
    type: 'gold_block',
    label: 'Gold Block (Bell Tone)',
    shortLabel: 'Gold',
    category: 'structural',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#f4cc3e',
    description: 'Conductive OCB; produces clear Bell tone under Note Block.',
  },
  slime: {
    type: 'slime',
    label: 'Slime Block (Sticky)',
    shortLabel: 'Slime',
    category: 'pistons',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#73c75a',
    description: 'Sticks to adjacent movable blocks (except Honey Blocks) up to 12 blocks.',
  },
  honey_block: {
    type: 'honey_block',
    label: 'Honey Block (Sticky Isolated)',
    shortLabel: 'Honey',
    category: 'pistons',
    isOCB: false,
    isFullCube: true,
    isTransparentCut: true,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#efa62b',
    description: 'Non-OCB sticky block that does NOT stick to Slime Blocks; slows walking mobs.',
  },
  water: {
    type: 'water',
    label: 'Water Source',
    shortLabel: 'Water',
    category: 'structural',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#2f82e6',
    description: 'Water volume. Absorbs TNT block damage while preserving entity launch force.',
  },
  lever: {
    type: 'lever',
    label: 'Lever',
    shortLabel: 'Lever',
    category: 'inputs',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '6',
    colorHex: '#9b7b56',
    description: 'Latching switch (15 power). Strongly powers its mounted OCB.',
  },
  button: {
    type: 'button',
    label: 'Stone Button',
    shortLabel: 'Button',
    category: 'inputs',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '6',
    colorHex: '#a4a8ad',
    description: '10-tick momentary pulse switch. Strongly powers its mounted OCB.',
  },
  pressure_plate: {
    type: 'pressure_plate',
    label: 'Pressure Plate',
    shortLabel: 'Plate',
    category: 'inputs',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: 'none',
    colorHex: '#c69e63',
    description: 'Activates when toggled or stepped on by an entity; strongly charges block below.',
  },
  redstone_torch: {
    type: 'redstone_torch',
    label: 'Redstone Torch',
    shortLabel: 'Torch',
    category: 'inputs',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '6',
    colorHex: '#f03b2a',
    description: 'Inverter source (15). Strongly charges OCB directly above; turns OFF if host OCB is powered.',
  },
  redstone_block: {
    type: 'redstone_block',
    label: 'Block of Redstone',
    shortLabel: 'RS Blk',
    category: 'inputs',
    isOCB: false,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#cf261d',
    description: 'Movable permanent 15-strength power source. Pushable by pistons for compact clocks/T-FF.',
  },
  daylight_detector: {
    type: 'daylight_detector',
    label: 'Daylight Detector',
    shortLabel: 'Daylight',
    category: 'inputs',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#b3a388',
    description: 'Outputs analog signal 0..15 from world sunlight (click to invert for Night mode).',
  },
  target_block: {
    type: 'target_block',
    label: 'Target Block',
    shortLabel: 'Target',
    category: 'inputs',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#e6ded2',
    description: 'Conductive target; redirects adjacent dust and emits 4-tick pulse when hit.',
  },
  sculk_sensor: {
    type: 'sculk_sensor',
    label: 'Sculk Sensor',
    shortLabel: 'Sculk',
    category: 'inputs',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#155966',
    description: 'Detects nearby vibrations (pistons, note blocks, moving entities) and pulses 6 ticks.',
  },
  calibrated_sculk_sensor: {
    type: 'calibrated_sculk_sensor',
    label: 'Calibrated Sculk Sensor',
    shortLabel: 'CalSculk',
    category: 'inputs',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '4',
    colorHex: '#257c9c',
    description: 'Filters vibrations strictly matching rear input signal strength (1..15).',
  },
  lightning_rod: {
    type: 'lightning_rod',
    label: 'Lightning Rod',
    shortLabel: 'LightRod',
    category: 'inputs',
    isOCB: true,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: '6',
    colorHex: '#d47448',
    description: 'Emits 15-power 8-tick pulse when struck by lightning or triggered.',
  },
  lectern: {
    type: 'lectern',
    label: 'Lectern (Book Signal)',
    shortLabel: 'Lectern',
    category: 'inputs',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '4',
    colorHex: '#b38148',
    description: 'Outputs Comparator analog 1..15 from page number & emits 1-tick pulse on turn.',
  },
  chiseled_bookshelf: {
    type: 'chiseled_bookshelf',
    label: 'Chiseled Bookshelf',
    shortLabel: 'Bookshelf',
    category: 'inputs',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: '4',
    colorHex: '#946a42',
    description: '6-slot interactive shelf; Comparator outputs last interacted slot (1..6).',
  },
  wire: {
    type: 'wire',
    label: 'Redstone Dust',
    shortLabel: 'Dust',
    category: 'transmission',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: 'none',
    colorHex: '#dc1e1e',
    description: 'Carries signal 0..15 horizontally and up/down 1-block steps; weakly charges OCB below/ahead.',
  },
  repeater: {
    type: 'repeater',
    label: 'Redstone Repeater',
    shortLabel: 'Repeater',
    category: 'transmission',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '4',
    colorHex: '#9d9ea4',
    description: 'One-way diode boosting output to 15 with 1..4 tick delay. Lockable from either side.',
  },
  comparator: {
    type: 'comparator',
    label: 'Redstone Comparator',
    shortLabel: 'Compare',
    category: 'transmission',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '4',
    colorHex: '#b7a9a5',
    description: 'Analog Compare/Subtract gate; reads containers, Copper Bulbs, Lecterns & Bookshelves.',
  },
  observer: {
    type: 'observer',
    label: 'Observer',
    shortLabel: 'Observer',
    category: 'transmission',
    isOCB: false,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: '6',
    colorHex: '#575a61',
    description: 'Watches voxel at front face; emits 1-tick pulse of 15 out its back when front updates.',
  },
  copper_bulb: {
    type: 'copper_bulb',
    label: 'Copper Bulb (1.21 T-FF)',
    shortLabel: 'CopBulb',
    category: 'transmission',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#d47c4c',
    description: '1.21 Compact T-Flip-Flop! Toggles lit state on rising pulse; Comparator reads 15/0.',
  },
  piston: {
    type: 'piston',
    label: 'Piston',
    shortLabel: 'Piston',
    category: 'pistons',
    isOCB: false,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: '6',
    colorHex: '#9d8965',
    description: 'Pushes up to 12 movable blocks in any 3D direction. Supports Java Quasi-Connectivity.',
  },
  sticky_piston: {
    type: 'sticky_piston',
    label: 'Sticky Piston',
    shortLabel: 'Sticky',
    category: 'pistons',
    isOCB: false,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: '6',
    colorHex: '#7bc754',
    description: 'Pushes & retracts attached block (and slime assemblies); 1-tick pulses spit/toggle blocks.',
  },
  piston_head: {
    type: 'piston_head',
    label: 'Piston Head',
    shortLabel: 'Head',
    category: 'pistons',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '6',
    colorHex: '#c7a66d',
    description: 'Extended arm of an active Piston.',
  },
  chest: {
    type: 'chest',
    label: 'Chest',
    shortLabel: 'Chest',
    category: 'logistics',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: true,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '4',
    colorHex: '#aa773a',
    description: '27-slot item storage. Comparator measures fill ratio 0..15.',
  },
  hopper: {
    type: 'hopper',
    label: 'Hopper',
    shortLabel: 'Hopper',
    category: 'logistics',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: true,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '6',
    colorHex: '#50545c',
    description: 'Pulls items from above and pushes along facing every 4 ticks. Redstone power locks flow.',
  },
  furnace: {
    type: 'furnace',
    label: 'Furnace',
    shortLabel: 'Furnace',
    category: 'logistics',
    isOCB: false,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: true,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '4',
    colorHex: '#696d74',
    description: 'Smelts input ore/sand when fueled; feeds bottom output to hoppers.',
  },
  dropper: {
    type: 'dropper',
    label: 'Dropper',
    shortLabel: 'Dropper',
    category: 'logistics',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: true,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '6',
    colorHex: '#7d8087',
    description: 'On rising pulse, transfers 1 item into facing container or drops item entity.',
  },
  dispenser: {
    type: 'dispenser',
    label: 'Dispenser',
    shortLabel: 'Dispens',
    category: 'logistics',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: true,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '6',
    colorHex: '#6f737a',
    description: 'On rising pulse, fires arrows, wind charges, ignites TNT, or places minecarts.',
  },
  crafter: {
    type: 'crafter',
    label: 'Crafter (1.21 Auto-Craft)',
    shortLabel: 'Crafter',
    category: 'logistics',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: true,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '6',
    colorHex: '#7d695e',
    description: '1.21 Auto-Crafter! Comparator reads slot count 0..9; redstone pulse crafts & ejects item.',
  },
  lamp: {
    type: 'lamp',
    label: 'Redstone Lamp',
    shortLabel: 'Lamp',
    category: 'actuators',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#945f2c',
    description: 'Illuminates brightly when powered (strongly or weakly via adjacent OCB).',
  },
  door: {
    type: 'door',
    label: 'Oak Door',
    shortLabel: 'Door',
    category: 'actuators',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '4',
    colorHex: '#a57c4b',
    description: 'Opens on redstone power or manual click.',
  },
  iron_door: {
    type: 'iron_door',
    label: 'Iron Door',
    shortLabel: 'Iron Dr',
    category: 'actuators',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '4',
    colorHex: '#d5dae0',
    description: 'Secure door controlled exclusively by redstone power.',
  },
  trapdoor: {
    type: 'trapdoor',
    label: 'Trapdoor',
    shortLabel: 'Trapdr',
    category: 'actuators',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '4',
    colorHex: '#997445',
    description: 'Hinged hatch toggled by redstone power or interaction.',
  },
  fence_gate: {
    type: 'fence_gate',
    label: 'Fence Gate',
    shortLabel: 'Gate',
    category: 'actuators',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '4',
    colorHex: '#946e42',
    description: 'Passable gate opened by redstone.',
  },
  note_block: {
    type: 'note_block',
    label: 'Note Block',
    shortLabel: 'Note',
    category: 'actuators',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#7d4d32',
    description: 'Plays pitched note (0..24) on rising power if space above is clear; instrument set by block below.',
  },
  bell: {
    type: 'bell',
    label: 'Bell',
    shortLabel: 'Bell',
    category: 'actuators',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '4',
    colorHex: '#e4bc3b',
    description: 'Rings loudly when struck by redstone power or clicked.',
  },
  tnt: {
    type: 'tnt',
    label: 'TNT',
    shortLabel: 'TNT',
    category: 'actuators',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: true,
    isFragile: false,
    hasDirectionalFacing: 'none',
    colorHex: '#d2352c',
    description: 'Detonates 20 ticks after redstone ignition; water cancels block damage for TNT cannons.',
  },
  command_block: {
    type: 'command_block',
    label: 'Command Block',
    shortLabel: 'Command',
    category: 'actuators',
    isOCB: true,
    isFullCube: true,
    isTransparentCut: false,
    isContainer: false,
    isMovable: false,
    isFragile: false,
    hasDirectionalFacing: '6',
    colorHex: '#c67d57',
    description: 'Executes world commands (setblock, fill, summon, time) on redstone pulse.',
  },
  rail: {
    type: 'rail',
    label: 'Rail',
    shortLabel: 'Rail',
    category: 'rails',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '4',
    colorHex: '#a38968',
    description: 'Standard track supporting straight lines, 90° curves, and 1-block slopes.',
  },
  powered_rail: {
    type: 'powered_rail',
    label: 'Powered Rail',
    shortLabel: 'PwrRail',
    category: 'rails',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '4',
    colorHex: '#d9483b',
    description: 'Accelerates minecarts when powered; brakes/holds minecarts when unpowered.',
  },
  detector_rail: {
    type: 'detector_rail',
    label: 'Detector Rail',
    shortLabel: 'DetRail',
    category: 'rails',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '4',
    colorHex: '#944a42',
    description: 'Emits 15 redstone power when any minecart passes over it.',
  },
  activator_rail: {
    type: 'activator_rail',
    label: 'Activator Rail',
    shortLabel: 'ActRail',
    category: 'rails',
    isOCB: false,
    isFullCube: false,
    isTransparentCut: true,
    isContainer: false,
    isMovable: false,
    isFragile: true,
    hasDirectionalFacing: '4',
    colorHex: '#7d4039',
    description: 'Triggers TNT minecarts and locks/unlocks hopper minecarts.',
  },
};

export type ItemKind =
  | 'redstone'
  | 'iron_ingot'
  | 'coal'
  | 'diamond'
  | 'arrow'
  | 'tnt'
  | 'minecart'
  | 'oak_log'
  | 'gold_ingot';

export interface ItemStack {
  item: ItemKind;
  count: number;
}

export interface WireConnections {
  n: boolean;
  e: boolean;
  s: boolean;
  w: boolean;
  upN: boolean;
  upE: boolean;
  upS: boolean;
  upW: boolean;
}

export interface VoxelBlock {
  type: VoxelBlockType;
  facing: Facing6;
  // Persistent user / component state
  poweredState?: boolean; // lever active, pressure plate manual override, open state
  inverted?: boolean; // daylight night mode
  delay?: 1 | 2 | 3 | 4; // repeater delay
  comparatorMode?: 'compare' | 'subtract';
  notePitch?: number; // 0..24
  commandText?: string;
  items?: ItemStack[]; // container / hopper / dispenser / dropper
  furnaceFuel?: number;
  furnaceProgress?: number;
  // 1.21+ modern properties
  copperStage?: 0 | 1 | 2 | 3; // 0=Fresh, 1=Exposed, 2=Weathered, 3=Oxidized
  waxed?: boolean;
  bulbLit?: boolean;
  bookPage?: number; // lectern 1..15
  booksMask?: number; // chiseled_bookshelf 6-bit mask
  lastBookSlot?: number; // 1..6 comparator output
  crafterDisabledMask?: number; // 9-bit mask of disabled crafter slots
  vibrationFreq?: number; // 1..15 last sculk vibration frequency

  // Dynamic simulation state (computed/advanced per tick)
  buttonTimer?: number;
  pulseTimer?: number; // observer / target / sculk / lightning_rod / lectern pulse countdown
  cooldown?: number; // hopper cooldown
  repeaterPipe?: boolean[]; // delay pipeline queue
  repeaterOutput?: boolean;
  repeaterLocked?: boolean;
  comparatorOutput?: number;
  torchLit?: boolean;
  torchToggleHistory?: number[];
  torchBurnedOut?: boolean;
  pistonExtended?: boolean;
  stickyPulseTicks?: number; // tracks 1-tick sticky piston spit
  prevFrontSig?: string;
  prevPowered?: boolean; // edge detection for note_block / dropper / dispenser / crafter / copper_bulb
  lastTriggeredTick?: number;

  // Derived network fields refreshed every solve
  wirePower?: number; // 0..15 for wire
  weakPower?: number; // 0..15 for OCB
  strongPower?: number; // 0..15 for OCB
  outputPower?: number; // 0..15 active emitter output
  isPowered?: boolean; // effective powered status for mechanisms
  quasiPowered?: boolean; // Java QC flag for pistons/droppers/dispensers
  wireConnections?: WireConnections;
}

export type VoxelEntityKind =
  | 'minecart'
  | 'hopper_minecart'
  | 'tnt_minecart'
  | 'lit_tnt'
  | 'dropped_item'
  | 'arrow'
  | 'wind_charge'
  | 'pig'
  | 'cow'
  | 'zombie'
  | 'creeper'
  | 'breeze';

export interface VoxelEntity {
  id: string;
  kind: VoxelEntityKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw?: number;
  hp?: number;
  fuseTicks?: number;
  item?: ItemStack;
  inventory?: ItemStack[];
  ageTicks: number;
  locked?: boolean;
}

export interface VoxelPlayerState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  hunger: number;
  onGround: boolean;
  crouching: boolean;
  gameMode: 'creative' | 'survival';
}

export interface SimEvent {
  tick: number;
  kind: 'note' | 'explosion' | 'piston' | 'command' | 'bell' | 'burnout' | 'craft' | 'lightning' | 'vibration';
  x: number;
  y: number;
  z: number;
  detail: string;
  pitch?: number;
  instrument?: string;
}

export interface VoxelWorldState {
  width: number;
  height: number;
  depth: number;
  tick: number;
  daylightLevel: number; // 0..15
  presetId: string;
  presetName: string;
  blocks: (VoxelBlock | null)[]; // flat index = x + z*W + y*W*D
  entities: VoxelEntity[];
  player?: VoxelPlayerState;
  recentEvents: SimEvent[];
}

export interface BlockTelemetry {
  x: number;
  y: number;
  z: number;
  block: VoxelBlock;
  meta: BlockCatalogMeta;
  weakPower: number;
  strongPower: number;
  wirePower: number;
  outputPower: number;
  effectivePower: number;
  isPowered: boolean;
  quasiPowered: boolean;
  locked: boolean;
  noteInstrument: string;
  noteMuted: boolean;
  containerFillSignal: number;
  pistonPushCount: number;
  pistonBlocked: boolean;
}

export const HOTBAR_DEFAULT: VoxelBlockType[] = [
  'wire',
  'lever',
  'redstone_torch',
  'repeater',
  'comparator',
  'piston',
  'sticky_piston',
  'lamp',
  'stone',
];

export function inBounds(x: number, y: number, z: number, w = VOXEL_W, h = VOXEL_H, d = VOXEL_D): boolean {
  return x >= 0 && x < w && y >= 0 && y < h && z >= 0 && z < d;
}

export function voxIndex(x: number, y: number, z: number, w = VOXEL_W, d = VOXEL_D): number {
  return x + z * w + y * w * d;
}

export function dirDelta(facing: Facing6): [number, number, number] {
  switch (facing) {
    case 'north': return [0, 0, -1];
    case 'south': return [0, 0, 1];
    case 'east': return [1, 0, 0];
    case 'west': return [-1, 0, 0];
    case 'up': return [0, 1, 0];
    case 'down': return [0, -1, 0];
  }
}

export function oppositeFacing(f: Facing6): Facing6 {
  switch (f) {
    case 'north': return 'south';
    case 'south': return 'north';
    case 'east': return 'west';
    case 'west': return 'east';
    case 'up': return 'down';
    case 'down': return 'up';
  }
}

export function sideFacings4(f: Facing4): [Facing4, Facing4] {
  if (f === 'north' || f === 'south') return ['west', 'east'];
  return ['north', 'south'];
}

export const FACING_6_ORDER: Facing6[] = ['north', 'east', 'south', 'west', 'up', 'down'];
export const FACING_4_ORDER: Facing4[] = ['north', 'east', 'south', 'west'];

export function createBlock(type: VoxelBlockType, facing: Facing6 = 'north', overrides?: Partial<VoxelBlock>): VoxelBlock {
  const meta = BLOCK_CATALOG[type];
  let cleanFacing: Facing6 = facing;
  if (meta.hasDirectionalFacing === '4' && (facing === 'up' || facing === 'down')) {
    cleanFacing = 'north';
  }
  const block: VoxelBlock = {
    type,
    facing: cleanFacing,
    delay: type === 'repeater' ? 1 : undefined,
    comparatorMode: type === 'comparator' ? 'compare' : undefined,
    notePitch: type === 'note_block' ? 12 : undefined,
    torchLit: type === 'redstone_torch' ? true : undefined,
    pistonExtended: type === 'piston' || type === 'sticky_piston' ? false : undefined,
    items: meta.isContainer ? [] : undefined,
    commandText: type === 'command_block' ? 'setblock ~ ~2 ~ lamp' : undefined,
    copperStage: type === 'copper_block' || type === 'copper_bulb' || type === 'copper_grate' ? 0 : undefined,
    bulbLit: type === 'copper_bulb' ? false : undefined,
    bookPage: type === 'lectern' ? 1 : undefined,
    booksMask: type === 'chiseled_bookshelf' ? 0b000011 : undefined,
    lastBookSlot: type === 'chiseled_bookshelf' ? 2 : undefined,
    crafterDisabledMask: type === 'crafter' ? 0 : undefined,
    ...overrides,
  };
  return block;
}

export function createEmptyVoxelWorld(presetId = 'flat_plot', presetName = 'Empty Engineering Plot'): VoxelWorldState {
  const world: VoxelWorldState = {
    width: VOXEL_W,
    height: VOXEL_H,
    depth: VOXEL_D,
    tick: 0,
    daylightLevel: 15,
    presetId,
    presetName,
    blocks: new Array(VOXEL_W * VOXEL_H * VOXEL_D).fill(null),
    entities: [],
    player: {
      x: 11.5,
      y: 2.0,
      z: 18.5,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: -0.1,
      hp: 20,
      maxHp: 20,
      hunger: 20,
      onGround: true,
      crouching: false,
      gameMode: 'creative',
    },
    recentEvents: [],
  };
  // Base engineering floor: y=0 bedrock, y=1 smooth stone
  for (let z = 0; z < VOXEL_D; z++) {
    for (let x = 0; x < VOXEL_W; x++) {
      world.blocks[voxIndex(x, 0, z)] = createBlock('bedrock', 'up');
      world.blocks[voxIndex(x, 1, z)] = createBlock('stone', 'up');
    }
  }
  return world;
}

export function getBlock(world: VoxelWorldState, x: number, y: number, z: number): VoxelBlock | null {
  if (!inBounds(x, y, z, world.width, world.height, world.depth)) return null;
  return world.blocks[voxIndex(x, y, z, world.width, world.depth)];
}

export function getBlockType(world: VoxelWorldState, x: number, y: number, z: number): VoxelBlockType {
  return getBlock(world, x, y, z)?.type ?? 'air';
}

export function isOCBAt(world: VoxelWorldState, x: number, y: number, z: number): boolean {
  const t = getBlockType(world, x, y, z);
  return BLOCK_CATALOG[t].isOCB;
}

export function isSolidSurfaceAt(world: VoxelWorldState, x: number, y: number, z: number): boolean {
  const t = getBlockType(world, x, y, z);
  if (t === 'air' || t === 'water' || t === 'wire') return false;
  return BLOCK_CATALOG[t].isFullCube || t === 'slab' || t === 'hopper';
}

export function setBlock(
  world: VoxelWorldState,
  x: number,
  y: number,
  z: number,
  type: VoxelBlockType,
  facing: Facing6 = 'north',
  overrides?: Partial<VoxelBlock>
): boolean {
  if (!inBounds(x, y, z, world.width, world.height, world.depth)) return false;
  if (type === 'air') {
    world.blocks[voxIndex(x, y, z, world.width, world.depth)] = null;
  } else {
    world.blocks[voxIndex(x, y, z, world.width, world.depth)] = createBlock(type, facing, overrides);
  }
  return true;
}

export function removeBlock(world: VoxelWorldState, x: number, y: number, z: number): boolean {
  const existing = getBlock(world, x, y, z);
  if (!existing) return false;
  // If removing piston base while extended, clean piston head
  if ((existing.type === 'piston' || existing.type === 'sticky_piston') && existing.pistonExtended) {
    const [dx, dy, dz] = dirDelta(existing.facing);
    if (getBlockType(world, x + dx, y + dy, z + dz) === 'piston_head') {
      setBlock(world, x + dx, y + dy, z + dz, 'air');
    }
  }
  // If removing piston head, retract parent piston
  if (existing.type === 'piston_head') {
    const [dx, dy, dz] = dirDelta(oppositeFacing(existing.facing));
    const base = getBlock(world, x + dx, y + dy, z + dz);
    if (base && (base.type === 'piston' || base.type === 'sticky_piston')) {
      base.pistonExtended = false;
    }
  }
  world.blocks[voxIndex(x, y, z, world.width, world.depth)] = null;
  return true;
}

export function cloneWorld(world: VoxelWorldState): VoxelWorldState {
  return JSON.parse(JSON.stringify(world)) as VoxelWorldState;
}

export function exportBlueprintJson(world: VoxelWorldState): string {
  const sparse: Array<{ x: number; y: number; z: number; b: VoxelBlock }> = [];
  for (let y = 0; y < world.height; y++) {
    for (let z = 0; z < world.depth; z++) {
      for (let x = 0; x < world.width; x++) {
        const b = getBlock(world, x, y, z);
        if (b && b.type !== 'air') {
          sparse.push({ x, y, z, b });
        }
      }
    }
  }
  return JSON.stringify(
    {
      format: 'redstone-voxel-3d-v1',
      width: world.width,
      height: world.height,
      depth: world.depth,
      daylightLevel: world.daylightLevel,
      presetId: world.presetId,
      presetName: world.presetName,
      blocks: sparse,
      entities: world.entities,
    },
    null,
    2
  );
}

export function importBlueprintJson(jsonText: string): VoxelWorldState {
  const parsed = JSON.parse(jsonText);
  if (!parsed || parsed.format !== 'redstone-voxel-3d-v1' || !Array.isArray(parsed.blocks)) {
    throw new Error('Invalid 3D Redstone blueprint format.');
  }
  const world: VoxelWorldState = {
    width: VOXEL_W,
    height: VOXEL_H,
    depth: VOXEL_D,
    tick: 0,
    daylightLevel: typeof parsed.daylightLevel === 'number' ? parsed.daylightLevel : 15,
    presetId: String(parsed.presetId || 'imported'),
    presetName: String(parsed.presetName || 'Imported Blueprint'),
    blocks: new Array(VOXEL_W * VOXEL_H * VOXEL_D).fill(null),
    entities: Array.isArray(parsed.entities) ? parsed.entities : [],
    recentEvents: [],
  };
  for (const entry of parsed.blocks) {
    if (entry && inBounds(entry.x, entry.y, entry.z) && entry.b && BLOCK_CATALOG[entry.b.type as VoxelBlockType]) {
      world.blocks[voxIndex(entry.x, entry.y, entry.z)] = entry.b;
    }
  }
  solveElectricalNetwork(world);
  return world;
}

// ---------- Container & Note Block Helpers ----------

export function computeContainerSignal(block: VoxelBlock | null): number {
  if (!block) return 0;
  if (block.type === 'copper_bulb') return block.bulbLit ? 15 : 0;
  if (block.type === 'lectern') return Math.max(1, Math.min(15, block.bookPage ?? 1));
  if (block.type === 'chiseled_bookshelf') return Math.max(0, Math.min(6, block.lastBookSlot ?? 0));
  if (block.type === 'crafter') {
    const itemsCount = (block.items ?? []).length;
    let disabled = 0;
    const mask = block.crafterDisabledMask ?? 0;
    for (let i = 0; i < 9; i++) {
      if ((mask & (1 << i)) !== 0) disabled++;
    }
    return Math.min(9, itemsCount + disabled);
  }
  if (!BLOCK_CATALOG[block.type].isContainer) return 0;
  const maxSlots =
    block.type === 'chest' ? 27 :
    block.type === 'hopper' ? 5 :
    block.type === 'furnace' ? 3 : 9;
  const items = block.items ?? [];
  if (items.length === 0) return 0;
  let totalRatio = 0;
  for (let i = 0; i < Math.min(items.length, maxSlots); i++) {
    totalRatio += Math.min(1, Math.max(0, items[i].count) / 64);
  }
  const normalized = totalRatio / maxSlots;
  return normalized > 0 ? Math.min(15, 1 + Math.floor(14 * normalized)) : 0;
}

export function getNoteInstrument(belowType: VoxelBlockType): string {
  switch (belowType) {
    case 'stone':
    case 'cobblestone':
    case 'tuff_bricks':
    case 'obsidian':
    case 'bedrock':
      return 'Bass Drum';
    case 'oak_planks':
    case 'chiseled_bookshelf':
      return 'Bass';
    case 'glass':
    case 'copper_grate':
      return 'Clicks / Hat';
    case 'gold_block':
      return 'Bell';
    case 'copper_block':
    case 'copper_bulb':
      return 'Chime';
    case 'slime':
    case 'honey_block':
      return 'Flute';
    case 'glowstone':
      return 'Pling';
    default:
      return 'Harp';
  }
}

// ---------- Wire Connectivity & Network Solver ----------

function canDustConnectTo(world: VoxelWorldState, x: number, y: number, z: number, fromDir: Facing4): boolean {
  const b = getBlock(world, x, y, z);
  if (!b) return false;
  switch (b.type) {
    case 'wire':
    case 'lever':
    case 'button':
    case 'pressure_plate':
    case 'redstone_torch':
    case 'redstone_block':
    case 'target_block':
    case 'daylight_detector':
    case 'sculk_sensor':
    case 'calibrated_sculk_sensor':
    case 'lightning_rod':
    case 'lectern':
    case 'detector_rail':
    case 'observer':
      return b.type !== 'observer' || b.facing === fromDir;
    case 'repeater':
    case 'comparator':
      return b.facing === fromDir || oppositeFacing(b.facing) === fromDir;
    default:
      return false;
  }
}

export function computeWireConnections(world: VoxelWorldState, x: number, y: number, z: number): WireConnections {
  const conn: WireConnections = {
    n: false, e: false, s: false, w: false,
    upN: false, upE: false, upS: false, upW: false,
  };
  const blockedAbove = isOCBAt(world, x, y + 1, z);
  const dirs: Array<{ dir: Facing4; dx: number; dz: number; key: 'n' | 'e' | 's' | 'w'; upKey: 'upN' | 'upE' | 'upS' | 'upW' }> = [
    { dir: 'north', dx: 0, dz: -1, key: 'n', upKey: 'upN' },
    { dir: 'east', dx: 1, dz: 0, key: 'e', upKey: 'upE' },
    { dir: 'south', dx: 0, dz: 1, key: 's', upKey: 'upS' },
    { dir: 'west', dx: -1, dz: 0, key: 'w', upKey: 'upW' },
  ];
  for (const d of dirs) {
    const nx = x + d.dx;
    const nz = z + d.dz;
    if (canDustConnectTo(world, nx, y, nz, d.dir)) {
      conn[d.key] = true;
    }
    if (!blockedAbove && getBlockType(world, nx, y + 1, nz) === 'wire') {
      conn[d.key] = true;
      conn[d.upKey] = true;
    }
    if (!isOCBAt(world, nx, y, nz) && getBlockType(world, nx, y - 1, nz) === 'wire') {
      conn[d.key] = true;
    }
  }
  return conn;
}

function getEntityAt(world: VoxelWorldState, x: number, y: number, z: number, kinds?: VoxelEntityKind[]): VoxelEntity | undefined {
  return world.entities.find((e) => {
    if (kinds && !kinds.includes(e.kind)) return false;
    return Math.floor(e.x) === x && Math.floor(e.y) === y && Math.floor(e.z) === z;
  });
}

function isPlayerAt(world: VoxelWorldState, x: number, y: number, z: number): boolean {
  const p = world.player;
  if (!p) return false;
  return Math.floor(p.x) === x && Math.floor(p.y) === y && Math.floor(p.z) === z;
}

function emitterOutputAt(world: VoxelWorldState, x: number, y: number, z: number): number {
  const b = getBlock(world, x, y, z);
  if (!b) return 0;
  switch (b.type) {
    case 'redstone_block':
      return 15;
    case 'lever':
      return b.poweredState ? 15 : 0;
    case 'button':
      return (b.buttonTimer ?? 0) > 0 ? 15 : 0;
    case 'pressure_plate': {
      const ent = getEntityAt(world, x, y, z) || isPlayerAt(world, x, y, z);
      return b.poweredState || ent ? 15 : 0;
    }
    case 'redstone_torch':
      return (b.torchLit ?? true) && !b.torchBurnedOut ? 15 : 0;
    case 'repeater':
      return b.repeaterOutput ? 15 : 0;
    case 'comparator':
      return Math.max(0, Math.min(15, b.comparatorOutput ?? 0));
    case 'observer':
      return (b.pulseTimer ?? 0) > 0 ? 15 : 0;
    case 'target_block':
      return (b.pulseTimer ?? 0) > 0 ? 15 : 0;
    case 'sculk_sensor':
    case 'calibrated_sculk_sensor':
    case 'lightning_rod':
      return (b.pulseTimer ?? 0) > 0 ? 15 : 0;
    case 'lectern':
      return (b.pulseTimer ?? 0) > 0 ? 15 : 0;
    case 'daylight_detector':
      return b.inverted ? 15 - world.daylightLevel : world.daylightLevel;
    case 'detector_rail': {
      const cart = getEntityAt(world, x, y, z, ['minecart', 'hopper_minecart', 'tnt_minecart']);
      return cart ? 15 : 0;
    }
    default:
      return 0;
  }
}

/**
 * Full 3D steady-state electrical solver for the current tick.
 * Enforces:
 * - Strong vs Weak OCB charging (Weak NEVER powers adjacent wire; Strong DOES)
 * - No OCB-to-OCB chaining
 * - 0..15 wire decay over 3D Manhattan steps & upward/downward stairs
 * - Glowstone / Glass / Slab non-cutting upward stairs
 * - Java Quasi-Connectivity flags on Pistons, Droppers, Dispensers
 */
export function solveElectricalNetwork(world: VoxelWorldState): void {
  const total = world.width * world.height * world.depth;

  // Step 1: Reset transient network values and evaluate emitters
  for (let i = 0; i < total; i++) {
    const b = world.blocks[i];
    if (!b) continue;
    b.wirePower = 0;
    b.weakPower = 0;
    b.strongPower = 0;
    b.outputPower = 0;
    b.isPowered = false;
    b.quasiPowered = false;
    b.repeaterLocked = false;
  }

  for (let y = 0; y < world.height; y++) {
    for (let z = 0; z < world.depth; z++) {
      for (let x = 0; x < world.width; x++) {
        const b = getBlock(world, x, y, z);
        if (!b) continue;
        b.outputPower = emitterOutputAt(world, x, y, z);
        if (b.type === 'wire') {
          b.wireConnections = computeWireConnections(world, x, y, z);
        }
      }
    }
  }

  // Step 2: Apply STRONG power to OCBs from directional components & mounts
  // (Repeater/Comparator pointing into OCB, Torch directly below OCB, Lever/Button/Plate host OCB)
  for (let y = 0; y < world.height; y++) {
    for (let z = 0; z < world.depth; z++) {
      for (let x = 0; x < world.width; x++) {
        const b = getBlock(world, x, y, z);
        if (!b || !b.outputPower || b.outputPower <= 0) continue;

        if (b.type === 'repeater' || b.type === 'comparator') {
          const [dx, dy, dz] = dirDelta(b.facing);
          const target = getBlock(world, x + dx, y + dy, z + dz);
          if (target && BLOCK_CATALOG[target.type].isOCB) {
            target.strongPower = Math.max(target.strongPower ?? 0, b.outputPower);
          }
        } else if (b.type === 'observer') {
          const [dx, dy, dz] = dirDelta(oppositeFacing(b.facing));
          const target = getBlock(world, x + dx, y + dy, z + dz);
          if (target && BLOCK_CATALOG[target.type].isOCB) {
            target.strongPower = Math.max(target.strongPower ?? 0, b.outputPower);
          }
        } else if (b.type === 'redstone_torch') {
          const above = getBlock(world, x, y + 1, z);
          if (above && BLOCK_CATALOG[above.type].isOCB) {
            above.strongPower = Math.max(above.strongPower ?? 0, 15);
          }
        } else if (b.type === 'lever' || b.type === 'button') {
          // Host block is opposite of facing (or down by default)
          const hostDir = oppositeFacing(b.facing);
          const [dx, dy, dz] = dirDelta(hostDir);
          const host = getBlock(world, x + dx, y + dy, z + dz);
          if (host && BLOCK_CATALOG[host.type].isOCB) {
            host.strongPower = Math.max(host.strongPower ?? 0, 15);
          }
        } else if (b.type === 'pressure_plate' || b.type === 'detector_rail') {
          const below = getBlock(world, x, y - 1, z);
          if (below && BLOCK_CATALOG[below.type].isOCB) {
            below.strongPower = Math.max(below.strongPower ?? 0, 15);
          }
        }
      }
    }
  }

  // Step 3: Seed & propagate 3D Redstone Wire (Dijkstra/BFS max-power wave 15 -> 0)
  const queue: Array<{ x: number; y: number; z: number; power: number }> = [];

  const pushWire = (x: number, y: number, z: number, power: number) => {
    if (power <= 0) return;
    const b = getBlock(world, x, y, z);
    if (!b || b.type !== 'wire') return;
    if (power > (b.wirePower ?? 0)) {
      b.wirePower = power;
      queue.push({ x, y, z, power });
    }
  };

  for (let y = 0; y < world.height; y++) {
    for (let z = 0; z < world.depth; z++) {
      for (let x = 0; x < world.width; x++) {
        const b = getBlock(world, x, y, z);
        if (!b || b.type !== 'wire') continue;

        let seed = 0;
        for (const f of FACING_6_ORDER) {
          const [dx, dy, dz] = dirDelta(f);
          const nx = x + dx;
          const ny = y + dy;
          const nz = z + dz;
          const nb = getBlock(world, nx, ny, nz);
          if (!nb) continue;

          // Strong-powered OCB powers adjacent wire
          if (BLOCK_CATALOG[nb.type].isOCB && (nb.strongPower ?? 0) > 0) {
            seed = Math.max(seed, nb.strongPower ?? 0);
          }

          // Direct emitters power adjacent wire
          if ((nb.outputPower ?? 0) > 0) {
            if (nb.type === 'repeater' || nb.type === 'comparator') {
              if (x === nx + dirDelta(nb.facing)[0] && y === ny && z === nz + dirDelta(nb.facing)[2]) {
                seed = Math.max(seed, nb.outputPower ?? 0);
              }
            } else if (nb.type === 'observer') {
              const [ox, oy, oz] = dirDelta(oppositeFacing(nb.facing));
              if (x === nx + ox && y === ny + oy && z === nz + oz) {
                seed = Math.max(seed, nb.outputPower ?? 0);
              }
            } else {
              seed = Math.max(seed, nb.outputPower ?? 0);
            }
          }
        }
        if (seed > 0) pushWire(x, y, z, seed);
      }
    }
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const curBlock = getBlock(world, cur.x, cur.y, cur.z);
    if (!curBlock || cur.power < (curBlock.wirePower ?? 0) || cur.power <= 1) continue;
    const nextPower = cur.power - 1;
    const blockedAboveCur = isOCBAt(world, cur.x, cur.y + 1, cur.z);

    for (const dir of FACING_4_ORDER) {
      const [dx, _, dz] = dirDelta(dir);
      const nx = cur.x + dx;
      const nz = cur.z + dz;
      // Same Y
      pushWire(nx, cur.y, nz, nextPower);
      // Up 1 Y (blocked if OCB directly above cur)
      if (!blockedAboveCur) {
        pushWire(nx, cur.y + 1, nz, nextPower);
      }
      // Down 1 Y (blocked if OCB directly at (nx, cur.y, nz), EXCEPT glowstone/slab diode rule:
      // glowstone/slab allows signal UP, and non-OCB never cuts, wait: in Java, signal goes DOWN off OCB/glass/wire,
      // and on top slabs/glowstone signal goes UP only! Let's respect glowstone/slab diode: if cur sits on glowstone or slab, down-step only allowed from OCB/normal support, or allow standard unless slab/glowstone is specifically a diode)
      const supportType = getBlockType(world, cur.x, cur.y - 1, cur.z);
      const isDiodeSupport = supportType === 'slab' || supportType === 'glowstone';
      if (!isOCBAt(world, nx, cur.y, nz) && !isDiodeSupport) {
        pushWire(nx, cur.y - 1, nz, nextPower);
      }
    }
  }

  // Step 4: Wire weakly charges OCB directly beneath and OCB it points into (or dot/target)
  for (let y = 0; y < world.height; y++) {
    for (let z = 0; z < world.depth; z++) {
      for (let x = 0; x < world.width; x++) {
        const b = getBlock(world, x, y, z);
        if (!b || b.type !== 'wire' || (b.wirePower ?? 0) <= 0) continue;
        const p = b.wirePower ?? 0;

        const below = getBlock(world, x, y - 1, z);
        if (below && BLOCK_CATALOG[below.type].isOCB) {
          below.weakPower = Math.max(below.weakPower ?? 0, p);
        }

        const conn = b.wireConnections!;
        const checkTargetDir = (dir: Facing4) => {
          const [dx, _, dz] = dirDelta(dir);
          const adj = getBlock(world, x + dx, y, z + dz);
          if (adj && BLOCK_CATALOG[adj.type].isOCB) {
            adj.weakPower = Math.max(adj.weakPower ?? 0, p);
          }
        };
        const noHorizontalConn = !conn.n && !conn.e && !conn.s && !conn.w;
        if (noHorizontalConn) {
          for (const d of FACING_4_ORDER) checkTargetDir(d);
        } else {
          // Wire points along active line or into adjacent OCB if straight along axis
          if (conn.n || (!conn.e && !conn.w && conn.s)) checkTargetDir('north');
          if (conn.s || (!conn.e && !conn.w && conn.n)) checkTargetDir('south');
          if (conn.e || (!conn.n && !conn.s && conn.w)) checkTargetDir('east');
          if (conn.w || (!conn.n && !conn.s && conn.e)) checkTargetDir('west');
        }
      }
    }
  }

  // Step 5: Compute Repeater Lock status & Mechanism Activation + Java QC
  for (let y = 0; y < world.height; y++) {
    for (let z = 0; z < world.depth; z++) {
      for (let x = 0; x < world.width; x++) {
        const b = getBlock(world, x, y, z);
        if (!b) continue;

        if (b.type === 'repeater') {
          const [left, right] = sideFacings4(b.facing as Facing4);
          for (const sf of [left, right]) {
            const [dx, _, dz] = dirDelta(sf);
            const sideBlk = getBlock(world, x + dx, y, z + dz);
            if (
              sideBlk &&
              (sideBlk.type === 'repeater' || sideBlk.type === 'comparator') &&
              sideBlk.facing === oppositeFacing(sf) &&
              (sideBlk.outputPower ?? 0) > 0
            ) {
              b.repeaterLocked = true;
            }
          }
        }

        const directPower = getDirectPowerIntoBlock(world, x, y, z);
        b.isPowered = directPower > 0 || (b.strongPower ?? 0) > 0 || (b.weakPower ?? 0) > 0;

        // Quasi-Connectivity (y+1) for Pistons, Sticky Pistons, Droppers, Dispensers
        if (b.type === 'piston' || b.type === 'sticky_piston' || b.type === 'dropper' || b.type === 'dispenser') {
          const aboveDirect = y + 1 < world.height ? getDirectPowerIntoBlock(world, x, y + 1, z, true) : 0;
          const aboveBlk = getBlock(world, x, y + 1, z);
          const aboveOCBPower = aboveBlk ? Math.max(aboveBlk.strongPower ?? 0, aboveBlk.weakPower ?? 0) : 0;
          if ((aboveDirect > 0 || aboveOCBPower > 0) && !b.isPowered) {
            b.quasiPowered = true;
            b.isPowered = true;
          } else if (aboveDirect > 0 || aboveOCBPower > 0) {
            b.quasiPowered = true;
          }
        }
      }
    }
  }
}

/** Direct power received by a non-OCB or mechanism at (x, y, z) from 6 neighbors */
export function getDirectPowerIntoBlock(world: VoxelWorldState, x: number, y: number, z: number, allowEmpty = false): number {
  const self = getBlock(world, x, y, z);
  if (!self && !allowEmpty) return 0;
  let maxP = 0;
  for (const f of FACING_6_ORDER) {
    const [dx, dy, dz] = dirDelta(f);
    const nx = x + dx;
    const ny = y + dy;
    const nz = z + dz;
    const nb = getBlock(world, nx, ny, nz);
    if (!nb) continue;

    // 1. Any powered OCB adjacent powers mechanisms & blocks (EXCEPT wire, handled in wire step)
    if (BLOCK_CATALOG[nb.type].isOCB) {
      maxP = Math.max(maxP, nb.strongPower ?? 0, nb.weakPower ?? 0);
    }

    // 2. Wire at same height adjacent (or above) powers mechanisms
    if (nb.type === 'wire' && (nb.wirePower ?? 0) > 0) {
      if (f !== 'down') {
        maxP = Math.max(maxP, nb.wirePower ?? 0);
      }
    }

    // 3. Directional outputs pointing into (x, y, z)
    if ((nb.outputPower ?? 0) > 0) {
      if (nb.type === 'repeater' || nb.type === 'comparator') {
        if (x === nx + dirDelta(nb.facing)[0] && y === ny && z === nz + dirDelta(nb.facing)[2]) {
          maxP = Math.max(maxP, nb.outputPower ?? 0);
        }
      } else if (nb.type === 'observer') {
        const [ox, oy, oz] = dirDelta(oppositeFacing(nb.facing));
        if (x === nx + ox && y === ny + oy && z === nz + oz) {
          maxP = Math.max(maxP, nb.outputPower ?? 0);
        }
      } else if (nb.type === 'redstone_torch') {
        // Torch doesn't power the block it's attached to via its output? Actually torch powers all neighbors except its mount!
        const mountDir = oppositeFacing(nb.facing);
        if (oppositeFacing(f) !== mountDir) {
          maxP = Math.max(maxP, nb.outputPower ?? 0);
        }
      } else if (nb.type === 'piston' || nb.type === 'sticky_piston') {
        // Piston doesn't emit power
      } else {
        // Redstone block, lever, button, plate, target, sculk, daylight, detector_rail
        // Note: Piston doesn't get powered from its front facing side if Redstone Block is directly in front? In Java it actually does (creates rapid clock!)
        maxP = Math.max(maxP, nb.outputPower ?? 0);
      }
    }
  }
  return maxP;
}

function getDiodeRearSignal(world: VoxelWorldState, x: number, y: number, z: number, facing: Facing4, includeContainers: boolean): number {
  const backDir = oppositeFacing(facing);
  const [dx, _, dz] = dirDelta(backDir);
  const rx = x + dx;
  const rz = z + dz;
  const rear = getBlock(world, rx, y, rz);
  if (!rear) return 0;

  if (includeContainers) {
    if (BLOCK_CATALOG[rear.type].isContainer || rear.type === 'copper_bulb' || rear.type === 'lectern' || rear.type === 'chiseled_bookshelf') {
      return computeContainerSignal(rear);
    }
    if (rear.type === 'detector_rail') {
      const cart = getEntityAt(world, rx, y, rz, ['hopper_minecart']);
      if (cart) {
        const fakeChest = createBlock('chest', 'north', { items: cart.inventory ?? [] });
        return computeContainerSignal(fakeChest);
      }
    }
    // Comparator reading a container/bulb/lectern through 1 solid OCB
    if (BLOCK_CATALOG[rear.type].isOCB) {
      const behind2 = getBlock(world, rx + dx, y, rz + dz);
      if (behind2 && (BLOCK_CATALOG[behind2.type].isContainer || behind2.type === 'copper_bulb' || behind2.type === 'lectern' || behind2.type === 'chiseled_bookshelf')) {
        return Math.max(
          computeContainerSignal(behind2),
          rear.strongPower ?? 0,
          rear.weakPower ?? 0
        );
      }
    }
  }

  if (rear.type === 'wire') return rear.wirePower ?? 0;
  if (BLOCK_CATALOG[rear.type].isOCB) return Math.max(rear.strongPower ?? 0, rear.weakPower ?? 0);
  if (rear.type === 'repeater' || rear.type === 'comparator') {
    return rear.facing === facing ? (rear.outputPower ?? 0) : 0;
  }
  if (rear.type === 'observer') {
    return rear.facing === backDir ? (rear.outputPower ?? 0) : 0;
  }
  return rear.outputPower ?? 0;
}

function getComparatorSideMax(world: VoxelWorldState, x: number, y: number, z: number, facing: Facing4): number {
  const [left, right] = sideFacings4(facing);
  let maxSide = 0;
  for (const sf of [left, right]) {
    const [dx, _, dz] = dirDelta(sf);
    const sb = getBlock(world, x + dx, y, z + dz);
    if (!sb) continue;
    if (sb.type === 'wire') maxSide = Math.max(maxSide, sb.wirePower ?? 0);
    else if (sb.type === 'redstone_block') maxSide = 15;
    else if ((sb.type === 'repeater' || sb.type === 'comparator') && sb.facing === oppositeFacing(sf)) {
      maxSide = Math.max(maxSide, sb.outputPower ?? 0);
    }
  }
  return maxSide;
}

// ---------- 3D Piston Push / Pull Solver ----------

export interface PistonPlan {
  valid: boolean;
  coords: Array<[number, number, number]>;
}

export function planPistonPush(world: VoxelWorldState, px: number, py: number, pz: number, dir: Facing6): PistonPlan {
  const [dx, dy, dz] = dirDelta(dir);
  const startX = px + dx;
  const startY = py + dy;
  const startZ = pz + dz;
  if (!inBounds(startX, startY, startZ, world.width, world.height, world.depth)) {
    return { valid: false, coords: [] };
  }
  const first = getBlock(world, startX, startY, startZ);
  if (!first || first.type === 'air' || first.type === 'water' || BLOCK_CATALOG[first.type].isFragile) {
    return { valid: true, coords: first && BLOCK_CATALOG[first.type].isFragile ? [[startX, startY, startZ]] : [] };
  }

  const visited = new Set<string>();
  const toMove: Array<[number, number, number]> = [];
  const queue: Array<[number, number, number]> = [[startX, startY, startZ]];
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  visited.add(key(startX, startY, startZ));

  while (queue.length > 0) {
    const [cx, cy, cz] = queue.shift()!;
    const blk = getBlock(world, cx, cy, cz);
    if (!blk || blk.type === 'air' || blk.type === 'water') continue;
    if (BLOCK_CATALOG[blk.type].isFragile) continue; // fragile blocks break if pushed into, not pushed in chain
    if (!BLOCK_CATALOG[blk.type].isMovable) return { valid: false, coords: [] };
    if ((blk.type === 'piston' || blk.type === 'sticky_piston') && blk.pistonExtended) {
      return { valid: false, coords: [] };
    }

    toMove.push([cx, cy, cz]);
    if (toMove.length > MAX_PISTON_PUSH) return { valid: false, coords: [] };

    // Push block directly ahead in dir
    const nx = cx + dx;
    const ny = cy + dy;
    const nz = cz + dz;
    if (!inBounds(nx, ny, nz, world.width, world.height, world.depth)) return { valid: false, coords: [] };
    const ahead = getBlock(world, nx, ny, nz);
    if (ahead && ahead.type !== 'air' && ahead.type !== 'water' && !BLOCK_CATALOG[ahead.type].isFragile) {
      const nk = key(nx, ny, nz);
      if (!visited.has(nk)) {
        visited.add(nk);
        queue.push([nx, ny, nz]);
      }
    }

    // If current block is slime or honey_block, attach movable neighbors (slime & honey NEVER stick to each other!)
    if (blk.type === 'slime' || blk.type === 'honey_block') {
      for (const f of FACING_6_ORDER) {
        const [sx, sy, sz] = dirDelta(f);
        const ax = cx + sx;
        const ay = cy + sy;
        const az = cz + sz;
        if (ax === px && ay === py && az === pz) continue;
        if (!inBounds(ax, ay, az, world.width, world.height, world.depth)) continue;
        const ab = getBlock(world, ax, ay, az);
        if (!ab || ab.type === 'air' || ab.type === 'water' || BLOCK_CATALOG[ab.type].isFragile) continue;
        if (!BLOCK_CATALOG[ab.type].isMovable) continue;
        if (blk.type === 'slime' && ab.type === 'honey_block') continue;
        if (blk.type === 'honey_block' && ab.type === 'slime') continue;
        const ak = key(ax, ay, az);
        if (!visited.has(ak)) {
          visited.add(ak);
          queue.push([ax, ay, az]);
        }
      }
    }
  }

  return { valid: true, coords: toMove };
}

function executePistonExtend(world: VoxelWorldState, px: number, py: number, pz: number, piston: VoxelBlock): boolean {
  const dir = piston.facing;
  const plan = planPistonPush(world, px, py, pz, dir);
  if (!plan.valid) return false;
  const [dx, dy, dz] = dirDelta(dir);

  // Move blocks in reverse order along push direction so targets don't overwrite sources
  const sorted = [...plan.coords].sort((a, b) => {
    const pa = a[0] * dx + a[1] * dy + a[2] * dz;
    const pb = b[0] * dx + b[1] * dy + b[2] * dz;
    return pb - pa;
  });

  // Snapshot blocks and clear source cells first
  const snapshots = sorted.map(([cx, cy, cz]) => ({
    x: cx,
    y: cy,
    z: cz,
    blk: getBlock(world, cx, cy, cz),
  }));
  for (const s of snapshots) {
    world.blocks[voxIndex(s.x, s.y, s.z, world.width, world.depth)] = null;
  }
  for (const s of snapshots) {
    if (!s.blk || BLOCK_CATALOG[s.blk.type].isFragile) continue;
    const tx = s.x + dx;
    const ty = s.y + dy;
    const tz = s.z + dz;
    const dest = getBlock(world, tx, ty, tz);
    if (dest && BLOCK_CATALOG[dest.type].isFragile) {
      // Fragile block breaks cleanly
      world.blocks[voxIndex(tx, ty, tz, world.width, world.depth)] = null;
    }
    world.blocks[voxIndex(tx, ty, tz, world.width, world.depth)] = s.blk;
  }

  // Place piston head at px+dx, py+dy, pz+dz
  world.blocks[voxIndex(px + dx, py + dy, pz + dz, world.width, world.depth)] = createBlock('piston_head', dir, {
    poweredState: piston.type === 'sticky_piston',
  });
  piston.pistonExtended = true;

  // Move entities touching pushed blocks
  for (const ent of world.entities) {
    const ex = Math.floor(ent.x);
    const ey = Math.floor(ent.y);
    const ez = Math.floor(ent.z);
    if (sorted.some(([cx, cy, cz]) => cx === ex && cy === ey && cz === ez) || (ex === px + dx && ey === py + dy && ez === pz + dz)) {
      ent.x += dx;
      ent.y += dy;
      ent.z += dz;
    }
  }

  world.recentEvents.push({
    tick: world.tick,
    kind: 'piston',
    x: px,
    y: py,
    z: pz,
    detail: `${piston.type === 'sticky_piston' ? 'Sticky ' : ''}Piston extended ${dir} (${sorted.length} blk)`,
  });
  return true;
}

function executePistonRetract(world: VoxelWorldState, px: number, py: number, pz: number, piston: VoxelBlock, pullBlocks: boolean): void {
  const dir = piston.facing;
  const [dx, dy, dz] = dirDelta(dir);
  const hx = px + dx;
  const hy = py + dy;
  const hz = pz + dz;
  if (getBlockType(world, hx, hy, hz) === 'piston_head') {
    world.blocks[voxIndex(hx, hy, hz, world.width, world.depth)] = null;
  }
  piston.pistonExtended = false;

  if (!pullBlocks) return;

  // Sticky pull from (px + 2*dx, py + 2*dy, pz + 2*dz)
  const gx = px + dx * 2;
  const gy = py + dy * 2;
  const gz = pz + dz * 2;
  const grab = getBlock(world, gx, gy, gz);
  if (!grab || grab.type === 'air' || grab.type === 'water' || !BLOCK_CATALOG[grab.type].isMovable || BLOCK_CATALOG[grab.type].isFragile) {
    return;
  }

  // Gather slime-connected pull group (up to MAX_PISTON_PUSH)
  const visited = new Set<string>([`${gx},${gy},${gz}`]);
  const queue: Array<[number, number, number]> = [[gx, gy, gz]];
  const toPull: Array<[number, number, number]> = [];

  while (queue.length > 0) {
    const [cx, cy, cz] = queue.shift()!;
    const blk = getBlock(world, cx, cy, cz);
    if (!blk || !BLOCK_CATALOG[blk.type].isMovable || BLOCK_CATALOG[blk.type].isFragile) continue;
    toPull.push([cx, cy, cz]);
    if (toPull.length > MAX_PISTON_PUSH) return; // over limit -> abort pull

    if (blk.type === 'slime' || blk.type === 'honey_block') {
      for (const f of FACING_6_ORDER) {
        const [sx, sy, sz] = dirDelta(f);
        const ax = cx + sx;
        const ay = cy + sy;
        const az = cz + sz;
        if ((ax === px && ay === py && az === pz) || (ax === hx && ay === hy && az === hz)) continue;
        if (!inBounds(ax, ay, az, world.width, world.height, world.depth)) continue;
        const ab = getBlock(world, ax, ay, az);
        if (!ab || ab.type === 'air' || ab.type === 'water' || !BLOCK_CATALOG[ab.type].isMovable || BLOCK_CATALOG[ab.type].isFragile) continue;
        if (blk.type === 'slime' && ab.type === 'honey_block') continue;
        if (blk.type === 'honey_block' && ab.type === 'slime') continue;
        const ak = `${ax},${ay},${az}`;
        if (!visited.has(ak)) {
          visited.add(ak);
          queue.push([ax, ay, az]);
        }
      }
    }
  }

  // Verify destination cells (cx - dx, cy - dy, cz - dz) are clear or within pull set
  const pullSet = new Set(toPull.map(([cx, cy, cz]) => `${cx},${cy},${cz}`));
  for (const [cx, cy, cz] of toPull) {
    const tx = cx - dx;
    const ty = cy - dy;
    const tz = cz - dz;
    if (!inBounds(tx, ty, tz, world.width, world.height, world.depth)) return;
    if (pullSet.has(`${tx},${ty},${tz}`)) continue;
    const dest = getBlock(world, tx, ty, tz);
    if (dest && dest.type !== 'air' && dest.type !== 'water' && !BLOCK_CATALOG[dest.type].isFragile) {
      return; // obstructed
    }
  }

  const snapshots = toPull.map(([cx, cy, cz]) => ({ x: cx, y: cy, z: cz, blk: getBlock(world, cx, cy, cz)! }));
  for (const s of snapshots) {
    world.blocks[voxIndex(s.x, s.y, s.z, world.width, world.depth)] = null;
  }
  for (const s of snapshots) {
    world.blocks[voxIndex(s.x - dx, s.y - dy, s.z - dz, world.width, world.depth)] = s.blk;
  }

  world.recentEvents.push({
    tick: world.tick,
    kind: 'piston',
    x: px,
    y: py,
    z: pz,
    detail: `Sticky Piston pulled ${snapshots.length} blk`,
  });
}

// ---------- User Interactions on 3D Blocks ----------

export function interactBlock(world: VoxelWorldState, x: number, y: number, z: number): string {
  const b = getBlock(world, x, y, z);
  if (!b) return 'Empty space.';
  let msg = '';

  switch (b.type) {
    case 'lever':
      b.poweredState = !b.poweredState;
      msg = `Lever ${b.poweredState ? 'ON (15)' : 'OFF (0)'}`;
      break;
    case 'button':
      b.buttonTimer = 10;
      msg = 'Button pulsed (10 ticks)';
      break;
    case 'pressure_plate':
      b.poweredState = !b.poweredState;
      msg = `Pressure Plate ${b.poweredState ? 'PRESSED (15)' : 'RELEASED'}`;
      break;
    case 'daylight_detector':
      b.inverted = !b.inverted;
      msg = `Daylight Detector -> ${b.inverted ? 'Night Mode' : 'Day Mode'}`;
      break;
    case 'target_block':
      b.pulseTimer = 4;
      msg = 'Target Block hit! (4-tick pulse)';
      break;
    case 'sculk_sensor':
      b.pulseTimer = 6;
      b.vibrationFreq = 1;
      msg = 'Sculk Sensor triggered (freq 1 · 6-tick pulse)';
      break;
    case 'calibrated_sculk_sensor':
      b.pulseTimer = 6;
      b.vibrationFreq = Math.max(1, getDiodeRearSignal(world, x, y, z, b.facing as Facing4, false));
      msg = `Calibrated Sculk pulsed (filter freq=${b.vibrationFreq})`;
      break;
    case 'lightning_rod':
      triggerLightningAt(world, x, y, z);
      msg = 'Lightning struck Rod! (15-power pulse)';
      break;
    case 'copper_bulb':
      b.copperStage = (((b.copperStage ?? 0) + 1) % 4) as 0 | 1 | 2 | 3;
      b.waxed = true;
      msg = `Copper Bulb patina stage ${b.copperStage} (${b.bulbLit ? 'LIT' : 'UNLIT'})`;
      break;
    case 'copper_block':
    case 'copper_grate':
      b.copperStage = (((b.copperStage ?? 0) + 1) % 4) as 0 | 1 | 2 | 3;
      msg = `${BLOCK_CATALOG[b.type].shortLabel} oxidation stage ${b.copperStage}`;
      break;
    case 'lectern':
      b.bookPage = ((b.bookPage ?? 1) % 15) + 1;
      b.pulseTimer = 1;
      msg = `Lectern turned to Page ${b.bookPage} / 15`;
      break;
    case 'chiseled_bookshelf': {
      const nextSlot = ((b.lastBookSlot ?? 1) % 6) + 1;
      b.lastBookSlot = nextSlot;
      b.booksMask = (b.booksMask ?? 0) ^ (1 << (nextSlot - 1));
      msg = `Chiseled Bookshelf slot #${nextSlot} (${(b.booksMask & (1 << (nextSlot - 1))) ? 'filled' : 'removed'}) -> Comp=${nextSlot}`;
      break;
    }
    case 'crafter': {
      b.crafterDisabledMask = ((b.crafterDisabledMask ?? 0) + 1) & 0x1ff;
      msg = `Crafter pattern updated (Comp=${computeContainerSignal(b)}/9)`;
      break;
    }
    case 'repeater': {
      const nextDelay = (((b.delay ?? 1) % 4) + 1) as 1 | 2 | 3 | 4;
      b.delay = nextDelay;
      msg = `Repeater delay set to ${nextDelay}t`;
      break;
    }
    case 'comparator':
      b.comparatorMode = b.comparatorMode === 'subtract' ? 'compare' : 'subtract';
      msg = `Comparator mode -> ${b.comparatorMode.toUpperCase()}`;
      break;
    case 'note_block': {
      b.notePitch = ((b.notePitch ?? 0) + 1) % 25;
      const belowType = getBlockType(world, x, y - 1, z);
      const inst = getNoteInstrument(belowType);
      world.recentEvents.push({
        tick: world.tick,
        kind: 'note',
        x, y, z,
        pitch: b.notePitch,
        instrument: inst,
        detail: `${inst} #${b.notePitch}`,
      });
      msg = `Note Block tuned -> ${inst} #${b.notePitch}`;
      break;
    }
    case 'door':
    case 'trapdoor':
    case 'fence_gate':
      b.poweredState = !b.poweredState;
      msg = `${BLOCK_CATALOG[b.type].label} ${b.poweredState ? 'OPEN' : 'CLOSED'}`;
      break;
    case 'bell':
      world.recentEvents.push({ tick: world.tick, kind: 'bell', x, y, z, detail: 'Bell rung manually' });
      msg = 'Bell rung!';
      break;
    case 'tnt':
      igniteTntAt(world, x, y, z);
      msg = 'TNT ignited!';
      break;
    default:
      msg = `Selected ${BLOCK_CATALOG[b.type].label} at (${x}, ${y}, ${z})`;
      break;
  }
  solveElectricalNetwork(world);
  return msg;
}

export function triggerLightningAt(world: VoxelWorldState, x: number, y: number, z: number): void {
  const b = getBlock(world, x, y, z);
  if (!b || b.type !== 'lightning_rod') return;
  b.pulseTimer = 8;
  b.lastTriggeredTick = world.tick;
  world.recentEvents.push({
    tick: world.tick,
    kind: 'lightning',
    x, y, z,
    detail: 'Lightning Strike! Emitting 15 strong power',
  });
  // De-oxidize nearby copper up to 3 blocks away just like Minecraft!
  for (let dy = -2; dy <= 2; dy++) {
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nb = getBlock(world, x + dx, y + dy, z + dz);
        if (nb && !nb.waxed && (nb.type === 'copper_bulb' || nb.type === 'copper_block' || nb.type === 'copper_grate')) {
          nb.copperStage = 0;
        }
      }
    }
  }
}

export function igniteTntAt(world: VoxelWorldState, x: number, y: number, z: number): void {
  if (getBlockType(world, x, y, z) !== 'tnt') return;
  removeBlock(world, x, y, z);
  world.entities.push({
    id: `tnt_${world.tick}_${Math.random().toString(36).slice(2, 7)}`,
    kind: 'lit_tnt',
    x: x + 0.5,
    y: y + 0.1,
    z: z + 0.5,
    vx: 0,
    vy: 0.14,
    vz: 0,
    fuseTicks: 20,
    ageTicks: 0,
  });
}

// ---------- Container Transfer Helpers ----------

function pushItemToContainer(container: VoxelBlock, item: ItemKind, count = 1): boolean {
  if (!BLOCK_CATALOG[container.type].isContainer) return false;
  if (!container.items) container.items = [];
  const maxSlots =
    container.type === 'chest' ? 27 :
    container.type === 'hopper' ? 5 :
    container.type === 'furnace' ? 3 : 9;
  for (const s of container.items) {
    if (s.item === item && s.count < 64) {
      s.count += count;
      return true;
    }
  }
  if (container.items.length < maxSlots) {
    container.items.push({ item, count });
    return true;
  }
  return false;
}

function popOneItemFromContainer(container: VoxelBlock, preferLast = false): ItemKind | null {
  if (!container.items || container.items.length === 0) return null;
  const idx = preferLast ? container.items.length - 1 : 0;
  const stack = container.items[idx];
  const item = stack.item;
  stack.count -= 1;
  if (stack.count <= 0) container.items.splice(idx, 1);
  return item;
}

// ---------- Command Block Execution ----------

function executeCommand(world: VoxelWorldState, bx: number, by: number, bz: number, cmdRaw: string): void {
  const parts = cmdRaw.trim().split(/\s+/);
  const cmd = (parts[0] || '').toLowerCase();
  const parseCoord = (tok: string, origin: number): number => {
    if (!tok) return origin;
    if (tok.startsWith('~')) {
      const off = tok.length > 1 ? parseInt(tok.slice(1), 10) : 0;
      return origin + (Number.isFinite(off) ? off : 0);
    }
    const n = parseInt(tok, 10);
    return Number.isFinite(n) ? n : origin;
  };

  if (cmd === 'setblock' && parts.length >= 5) {
    const x = parseCoord(parts[1], bx);
    const y = parseCoord(parts[2], by);
    const z = parseCoord(parts[3], bz);
    const btype = parts[4] as VoxelBlockType;
    if (BLOCK_CATALOG[btype]) {
      setBlock(world, x, y, z, btype, (parts[5] as Facing6) || 'north');
    }
  } else if (cmd === 'summon' && parts.length >= 5) {
    const kind = parts[1] as VoxelEntityKind;
    const x = parseCoord(parts[2], bx) + 0.5;
    const y = parseCoord(parts[3], by) + 0.15;
    const z = parseCoord(parts[4], bz) + 0.5;
    world.entities.push({
      id: `cmd_${world.tick}_${Math.random().toString(36).slice(2, 6)}`,
      kind: kind || 'minecart',
      x, y, z, vx: 0.2, vy: 0, vz: 0,
      ageTicks: 0,
      fuseTicks: kind === 'lit_tnt' ? 20 : undefined,
    });
  } else if (cmd === 'time' && parts[1] === 'set') {
    world.daylightLevel = parts[2] === 'night' ? 2 : 15;
  }
  world.recentEvents.push({
    tick: world.tick,
    kind: 'command',
    x: bx, y: by, z: bz,
    detail: cmdRaw,
  });
}

// ---------- Main Simulation Tick Step ----------

function blockFrontSignature(world: VoxelWorldState, x: number, y: number, z: number): string {
  const b = getBlock(world, x, y, z);
  if (!b) return 'air';
  return `${b.type}:${b.facing}:${b.poweredState ? 1 : 0}:${b.isPowered ? 1 : 0}:${b.wirePower ?? 0}:${b.items?.length ?? 0}`;
}

export function stepTick(world: VoxelWorldState): void {
  world.tick += 1;
  if (world.recentEvents.length > 24) {
    world.recentEvents = world.recentEvents.slice(-24);
  }

  // 1. Update input timers, repeater pipelines, comparators, torches, observers
  const pendingTorchFlips: Array<{ b: VoxelBlock; nextLit: boolean; x: number; y: number; z: number }> = [];
  const pendingObservers: Array<VoxelBlock> = [];
  const pendingPistonChanges: Array<{ x: number; y: number; z: number; b: VoxelBlock; wantExtend: boolean }> = [];
  const pendingTriggeredActuators: Array<{ x: number; y: number; z: number; b: VoxelBlock }> = [];

  for (let y = 0; y < world.height; y++) {
    for (let z = 0; z < world.depth; z++) {
      for (let x = 0; x < world.width; x++) {
        const b = getBlock(world, x, y, z);
        if (!b) continue;

        if (b.type === 'button' && (b.buttonTimer ?? 0) > 0) {
          b.buttonTimer = (b.buttonTimer ?? 0) - 1;
        }
        if (
          (b.type === 'target_block' ||
            b.type === 'sculk_sensor' ||
            b.type === 'calibrated_sculk_sensor' ||
            b.type === 'lightning_rod' ||
            b.type === 'lectern' ||
            b.type === 'observer') &&
          (b.pulseTimer ?? 0) > 0
        ) {
          b.pulseTimer = (b.pulseTimer ?? 0) - 1;
        }

        // Repeater multi-tick pipeline
        if (b.type === 'repeater') {
          if (!b.repeaterLocked) {
            const delay = b.delay ?? 1;
            const targetLen = Math.max(0, delay - 1);
            const rearIn = getDiodeRearSignal(world, x, y, z, b.facing as Facing4, false) > 0;
            const pipe = b.repeaterPipe ? [...b.repeaterPipe] : [];
            while (pipe.length < targetLen) pipe.push(Boolean(b.repeaterOutput));
            pipe.push(rearIn);
            const out = pipe.shift() ?? false;
            b.repeaterPipe = targetLen > 0 ? pipe.slice(-targetLen) : [];
            b.repeaterOutput = out;
          }
        }

        // Comparator analog computation
        if (b.type === 'comparator') {
          const rear = getDiodeRearSignal(world, x, y, z, b.facing as Facing4, true);
          const side = getComparatorSideMax(world, x, y, z, b.facing as Facing4);
          if (b.comparatorMode === 'subtract') {
            b.comparatorOutput = Math.max(0, rear - side);
          } else {
            b.comparatorOutput = rear >= side ? rear : 0;
          }
        }

        // Redstone Torch mount inversion + burnout protection
        if (b.type === 'redstone_torch') {
          const [dx, dy, dz] = dirDelta(oppositeFacing(b.facing));
          const host = getBlock(world, x + dx, y + dy, z + dz);
          const hostPowered = host ? ((host.strongPower ?? 0) > 0 || (host.weakPower ?? 0) > 0) : false;
          const wantLit = !hostPowered;
          const currentLit = b.torchLit ?? true;
          if (wantLit !== currentLit) {
            pendingTorchFlips.push({ b, nextLit: wantLit, x, y, z });
          }
          if (b.torchBurnedOut) {
            const hist = (b.torchToggleHistory ?? []).filter((t) => world.tick - t < 40);
            b.torchToggleHistory = hist;
            if (hist.length < 4) {
              b.torchBurnedOut = false;
            }
          }
        }

        // Observer front voxel watch
        if (b.type === 'observer') {
          const [dx, dy, dz] = dirDelta(b.facing);
          const sig = blockFrontSignature(world, x + dx, y + dy, z + dz);
          if (b.prevFrontSig !== undefined && sig !== b.prevFrontSig && (b.pulseTimer ?? 0) === 0) {
            pendingObservers.push(b);
          }
          b.prevFrontSig = sig;
        }

        // Pistons (direct or QC)
        if (b.type === 'piston' || b.type === 'sticky_piston') {
          const wantExtend = Boolean(b.isPowered);
          const currentlyExtended = Boolean(b.pistonExtended);
          if (wantExtend) {
            b.stickyPulseTicks = (b.stickyPulseTicks ?? 0) + 1;
          }
          if (wantExtend !== currentlyExtended) {
            pendingPistonChanges.push({ x, y, z, b, wantExtend });
          } else if (!wantExtend) {
            b.stickyPulseTicks = 0;
          }
        }

        // Rising-edge actuators (including 1.21 Copper Bulb & Crafter!)
        const wasPowered = Boolean(b.prevPowered);
        const nowPowered = Boolean(b.isPowered);
        if (!wasPowered && nowPowered) {
          if (
            b.type === 'note_block' ||
            b.type === 'bell' ||
            b.type === 'dropper' ||
            b.type === 'dispenser' ||
            b.type === 'crafter' ||
            b.type === 'copper_bulb' ||
            b.type === 'tnt' ||
            b.type === 'command_block'
          ) {
            pendingTriggeredActuators.push({ x, y, z, b });
          }
        }
        b.prevPowered = nowPowered;

        // Hopper & Furnace logistics
        if (b.type === 'hopper') {
          if (nowPowered) continue; // Locked when powered
          b.cooldown = (b.cooldown ?? 0) - 1;
          if (b.cooldown <= 0) {
            b.cooldown = 4;
            let moved = false;
            // Push along facing
            const [dx, dy, dz] = dirDelta(b.facing);
            const target = getBlock(world, x + dx, y + dy, z + dz);
            if (target && BLOCK_CATALOG[target.type].isContainer && (b.items?.length ?? 0) > 0) {
              const popped = popOneItemFromContainer(b);
              if (popped) {
                if (!pushItemToContainer(target, popped, 1)) {
                  pushItemToContainer(b, popped, 1);
                } else {
                  moved = true;
                }
              }
            }
            // Pull from container or item entity above
            if (!moved) {
              const above = getBlock(world, x, y + 1, z);
              if (above && BLOCK_CATALOG[above.type].isContainer) {
                const preferLast = above.type === 'furnace';
                const pulled = popOneItemFromContainer(above, preferLast);
                if (pulled && !pushItemToContainer(b, pulled, 1)) {
                  pushItemToContainer(above, pulled, 1);
                }
              } else {
                const entIdx = world.entities.findIndex(
                  (e) => e.kind === 'dropped_item' && Math.floor(e.x) === x && Math.floor(e.y) === y + 1 && Math.floor(e.z) === z
                );
                if (entIdx >= 0) {
                  const ent = world.entities[entIdx];
                  if (ent.item && pushItemToContainer(b, ent.item.item, 1)) {
                    ent.item.count -= 1;
                    if (ent.item.count <= 0) world.entities.splice(entIdx, 1);
                  }
                }
              }
            }
          }
        }

        if (b.type === 'furnace' && b.items && b.items.length > 0) {
          const fuelIdx = b.items.findIndex((s) => s.item === 'coal' || s.item === 'oak_log');
          const smeltIdx = b.items.findIndex((s) => s.item === 'iron_ingot' || s.item === 'gold_ingot');
          if ((b.furnaceFuel ?? 0) <= 0 && fuelIdx >= 0 && smeltIdx >= 0) {
            b.items[fuelIdx].count -= 1;
            if (b.items[fuelIdx].count <= 0) b.items.splice(fuelIdx, 1);
            b.furnaceFuel = 24;
          }
          if ((b.furnaceFuel ?? 0) > 0) {
            b.furnaceFuel = (b.furnaceFuel ?? 0) - 1;
            b.furnaceProgress = (b.furnaceProgress ?? 0) + 1;
            if (b.furnaceProgress >= 8) {
              b.furnaceProgress = 0;
              pushItemToContainer(b, 'diamond', 1);
            }
          }
        }
      }
    }
  }

  // Apply deferred torch & observer pulses
  for (const tf of pendingTorchFlips) {
    const hist = (tf.b.torchToggleHistory ?? []).filter((t) => world.tick - t < 40);
    hist.push(world.tick);
    tf.b.torchToggleHistory = hist;
    if (hist.length >= 10) {
      tf.b.torchBurnedOut = true;
      tf.b.torchLit = false;
      world.recentEvents.push({
        tick: world.tick,
        kind: 'burnout',
        x: tf.x, y: tf.y, z: tf.z,
        detail: 'Redstone Torch burned out (rapid clock)',
      });
    } else if (!tf.b.torchBurnedOut) {
      tf.b.torchLit = tf.nextLit;
    }
  }
  for (const obs of pendingObservers) {
    obs.pulseTimer = 1;
  }

  // Apply triggered actuators (notes, droppers, dispensers, crafter, copper_bulb, tnt, command blocks)
  let vibrationFreqOccurred = 0;
  for (const act of pendingTriggeredActuators) {
    const { x, y, z, b } = act;
    if (b.type === 'copper_bulb') {
      b.bulbLit = !b.bulbLit;
      b.lastTriggeredTick = world.tick;
      vibrationFreqOccurred = 9;
    } else if (b.type === 'crafter') {
      const consumed = popOneItemFromContainer(b);
      if (consumed) {
        const craftedKind: ItemKind =
          consumed === 'redstone' ? 'redstone' :
          consumed === 'iron_ingot' ? 'minecart' :
          consumed === 'gold_ingot' ? 'diamond' : 'iron_ingot';
        const [dx, dy, dz] = dirDelta(b.facing);
        const tx = x + dx;
        const ty = y + dy;
        const tz = z + dz;
        const dest = getBlock(world, tx, ty, tz);
        b.lastTriggeredTick = world.tick;
        if (dest && BLOCK_CATALOG[dest.type].isContainer) {
          pushItemToContainer(dest, craftedKind, 1);
        } else {
          world.entities.push({
            id: `craft_${world.tick}_${Math.random().toString(36).slice(2, 6)}`,
            kind: 'dropped_item',
            x: tx + 0.5, y: ty + 0.4, z: tz + 0.5,
            vx: dx * 0.16, vy: 0.12, vz: dz * 0.16,
            item: { item: craftedKind, count: 1 },
            ageTicks: 0,
          });
        }
        world.recentEvents.push({
          tick: world.tick,
          kind: 'craft',
          x, y, z,
          detail: `Crafter fabricated 1× ${craftedKind} -> ${b.facing}`,
        });
        vibrationFreqOccurred = 12;
      }
    } else if (b.type === 'note_block') {
      const above = getBlockType(world, x, y + 1, z);
      if (above === 'air') {
        const inst = getNoteInstrument(getBlockType(world, x, y - 1, z));
        b.lastTriggeredTick = world.tick;
        world.recentEvents.push({
          tick: world.tick,
          kind: 'note',
          x, y, z,
          pitch: b.notePitch ?? 12,
          instrument: inst,
          detail: `${inst} #${b.notePitch ?? 12}`,
        });
        vibrationFreqOccurred = 6;
      }
    } else if (b.type === 'bell') {
      b.lastTriggeredTick = world.tick;
      world.recentEvents.push({ tick: world.tick, kind: 'bell', x, y, z, detail: 'Bell rung' });
      vibrationFreqOccurred = 10;
    } else if (b.type === 'tnt') {
      igniteTntAt(world, x, y, z);
      vibrationFreqOccurred = 15;
    } else if (b.type === 'command_block') {
      executeCommand(world, x, y, z, b.commandText || '');
    } else if (b.type === 'dropper' || b.type === 'dispenser') {
      const item = popOneItemFromContainer(b) ?? (b.type === 'dispenser' ? 'arrow' : null);
      if (item) {
        const [dx, dy, dz] = dirDelta(b.facing);
        const tx = x + dx;
        const ty = y + dy;
        const tz = z + dz;
        const dest = getBlock(world, tx, ty, tz);
        if (b.type === 'dropper' && dest && BLOCK_CATALOG[dest.type].isContainer) {
          pushItemToContainer(dest, item, 1);
        } else if (b.type === 'dispenser' && item === 'tnt') {
          world.entities.push({
            id: `disp_tnt_${world.tick}_${Math.random().toString(36).slice(2, 6)}`,
            kind: 'lit_tnt',
            x: tx + 0.5, y: ty + 0.25, z: tz + 0.5,
            vx: dx * 0.22, vy: Math.max(0.08, dy * 0.22), vz: dz * 0.22,
            fuseTicks: 20, ageTicks: 0,
          });
        } else if (b.type === 'dispenser' && item === 'arrow') {
          world.entities.push({
            id: `arrow_${world.tick}_${Math.random().toString(36).slice(2, 6)}`,
            kind: 'arrow',
            x: tx + 0.5, y: ty + 0.5, z: tz + 0.5,
            vx: dx * 0.85, vy: dy * 0.85 + 0.04, vz: dz * 0.85,
            ageTicks: 0,
          });
        } else if (b.type === 'dispenser' && item === 'minecart' && dest && (dest.type === 'rail' || dest.type === 'powered_rail')) {
          world.entities.push({
            id: `cart_${world.tick}_${Math.random().toString(36).slice(2, 6)}`,
            kind: 'minecart',
            x: tx + 0.5, y: ty + 0.15, z: tz + 0.5,
            vx: dx * 0.25, vy: 0, vz: dz * 0.25,
            ageTicks: 0,
          });
        } else {
          world.entities.push({
            id: `drop_${world.tick}_${Math.random().toString(36).slice(2, 6)}`,
            kind: 'dropped_item',
            x: tx + 0.5, y: ty + 0.4, z: tz + 0.5,
            vx: dx * 0.14, vy: 0.1, vz: dz * 0.14,
            item: { item, count: 1 },
            ageTicks: 0,
          });
        }
        vibrationFreqOccurred = 12;
      }
    }
  }

  // Apply piston motions
  for (const pc of pendingPistonChanges) {
    if (pc.wantExtend) {
      if (executePistonExtend(world, pc.x, pc.y, pc.z, pc.b)) {
        vibrationFreqOccurred = 11;
      }
    } else {
      const isSticky = pc.b.type === 'sticky_piston';
      const pull = isSticky && (pc.b.stickyPulseTicks ?? 2) >= 2;
      executePistonRetract(world, pc.x, pc.y, pc.z, pc.b, pull);
      pc.b.stickyPulseTicks = 0;
      vibrationFreqOccurred = 11;
    }
  }

  // Trigger nearby Sculk & Calibrated Sculk Sensors
  if (vibrationFreqOccurred > 0) {
    for (let y = 0; y < world.height; y++) {
      for (let z = 0; z < world.depth; z++) {
        for (let x = 0; x < world.width; x++) {
          const b = getBlock(world, x, y, z);
          if (!b || (b.pulseTimer ?? 0) > 0) continue;
          if (b.type === 'sculk_sensor') {
            b.pulseTimer = 6;
            b.vibrationFreq = vibrationFreqOccurred;
          } else if (b.type === 'calibrated_sculk_sensor') {
            const filterFreq = getDiodeRearSignal(world, x, y, z, b.facing as Facing4, false);
            if (filterFreq === 0 || filterFreq === vibrationFreqOccurred) {
              b.pulseTimer = 6;
              b.vibrationFreq = vibrationFreqOccurred;
            }
          }
        }
      }
    }
  }

  // 2. Step 3D Entities (Minecarts, Lit TNT, Arrows, Wind Charges, Mobs, Player, Dropped Items)
  stepEntities(world);

  // 3. Recompute steady-state 3D electrical network for the new world configuration
  solveElectricalNetwork(world);
}

function isRailAt(world: VoxelWorldState, x: number, y: number, z: number): boolean {
  const t = getBlockType(world, x, y, z);
  return t === 'rail' || t === 'powered_rail' || t === 'detector_rail' || t === 'activator_rail';
}

function stepEntities(world: VoxelWorldState): void {
  const survivors: VoxelEntity[] = [];
  const explosions: Array<{ x: number; y: number; z: number; underwater: boolean }> = [];

  for (const ent of world.entities) {
    ent.ageTicks += 1;
    const gx = Math.floor(ent.x);
    const gy = Math.floor(ent.y);
    const gz = Math.floor(ent.z);

    if (ent.kind === 'minecart' || ent.kind === 'hopper_minecart' || ent.kind === 'tnt_minecart') {
      const railBlk = getBlock(world, gx, gy, gz);
      const onRail = isRailAt(world, gx, gy, gz);

      if (onRail && railBlk) {
        if (railBlk.type === 'powered_rail') {
          if (railBlk.isPowered) {
            const spd = Math.hypot(ent.vx, ent.vz);
            if (spd < 0.04) {
              const [dx, _, dz] = dirDelta(railBlk.facing);
              ent.vx = dx * 0.42;
              ent.vz = dz * 0.42;
            } else {
              const s = Math.min(0.7, spd + 0.16);
              ent.vx = (ent.vx / spd) * s;
              ent.vz = (ent.vz / spd) * s;
            }
          } else {
            ent.vx *= 0.25;
            ent.vz *= 0.25;
          }
        } else if (railBlk.type === 'activator_rail' && railBlk.isPowered) {
          if (ent.kind === 'tnt_minecart') {
            explosions.push({ x: ent.x, y: ent.y, z: ent.z, underwater: getBlockType(world, gx, gy, gz) === 'water' });
            continue;
          } else if (ent.kind === 'hopper_minecart') {
            ent.locked = true;
          }
        } else if (railBlk.type === 'activator_rail' && !railBlk.isPowered && ent.kind === 'hopper_minecart') {
          ent.locked = false;
        }

        // Rail path guidance & automatic curve / slope following
        const spd = Math.hypot(ent.vx, ent.vz);
        if (spd > 0.01) {
          let dirX = Math.abs(ent.vx) >= Math.abs(ent.vz) ? Math.sign(ent.vx) : 0;
          let dirZ = dirX === 0 ? Math.sign(ent.vz) : 0;
          const nx = gx + dirX;
          const nz = gz + dirZ;

          // Check ahead same-Y, up-1, down-1; if none, turn onto perpendicular rail
          if (isRailAt(world, nx, gy, nz)) {
            // keep moving straight
          } else if (isRailAt(world, nx, gy + 1, nz)) {
            ent.y = gy + 1.15;
          } else if (isRailAt(world, nx, gy - 1, nz)) {
            ent.y = gy - 0.85;
          } else {
            // Curve 90 deg or bounce
            const perp: Array<[number, number]> = dirX !== 0 ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
            let turned = false;
            for (const [px, pz] of perp) {
              if (isRailAt(world, gx + px, gy, gz + pz) || isRailAt(world, gx + px, gy + 1, gz + pz) || isRailAt(world, gx + px, gy - 1, gz + pz)) {
                ent.vx = px * spd;
                ent.vz = pz * spd;
                ent.x = gx + 0.5;
                ent.z = gz + 0.5;
                turned = true;
                break;
              }
            }
            if (!turned) {
              // Bounce at end of track
              ent.vx = -ent.vx * 0.7;
              ent.vz = -ent.vz * 0.7;
            }
          }
        }
        ent.vx *= 0.985;
        ent.vz *= 0.985;
        ent.x += ent.vx;
        ent.z += ent.vz;
      } else {
        // Gravity off rail
        ent.vy -= 0.08;
        ent.x += ent.vx;
        ent.y += ent.vy;
        ent.z += ent.vz;
        const fy = Math.floor(ent.y - 0.05);
        if (isSolidSurfaceAt(world, Math.floor(ent.x), fy, Math.floor(ent.z))) {
          ent.y = fy + 1.05;
          ent.vy = 0;
          ent.vx *= 0.65;
          ent.vz *= 0.65;
        }
      }
      ent.x = Math.max(0.5, Math.min(world.width - 0.5, ent.x));
      ent.y = Math.max(1, Math.min(world.height - 0.5, ent.y));
      ent.z = Math.max(0.5, Math.min(world.depth - 0.5, ent.z));
      survivors.push(ent);
    } else if (ent.kind === 'lit_tnt') {
      const inWater = getBlockType(world, gx, gy, gz) === 'water';
      if (!inWater) {
        ent.vy -= 0.08;
      } else {
        ent.vy -= 0.025;
        ent.vx *= 0.9;
        ent.vz *= 0.9;
      }
      ent.x += ent.vx;
      ent.y += ent.vy;
      ent.z += ent.vz;

      const fy = Math.floor(ent.y - 0.05);
      if (isSolidSurfaceAt(world, Math.floor(ent.x), fy, Math.floor(ent.z))) {
        ent.y = fy + 1.05;
        ent.vy = 0;
        ent.vx *= 0.7;
        ent.vz *= 0.7;
      }

      ent.fuseTicks = (ent.fuseTicks ?? 20) - 1;
      if (ent.fuseTicks <= 0) {
        explosions.push({ x: ent.x, y: ent.y, z: ent.z, underwater: inWater });
        continue;
      }
      survivors.push(ent);
    } else if (ent.kind === 'arrow') {
      ent.vy -= 0.04;
      ent.x += ent.vx;
      ent.y += ent.vy;
      ent.z += ent.vz;
      const hx = Math.floor(ent.x);
      const hy = Math.floor(ent.y);
      const hz = Math.floor(ent.z);
      const hitBlk = getBlock(world, hx, hy, hz);
      if (hitBlk && hitBlk.type !== 'air' && hitBlk.type !== 'water') {
        if (hitBlk.type === 'target_block') {
          hitBlk.pulseTimer = 4;
        }
        if (hitBlk.type === 'button') {
          hitBlk.buttonTimer = 10;
        }
        continue; // despawn arrow on impact
      }
      if (ent.ageTicks < 60 && inBounds(hx, hy, hz, world.width, world.height, world.depth)) {
        survivors.push(ent);
      }
    } else if (ent.kind === 'wind_charge') {
      // 1.21 Breeze Wind Charge flips buttons, levers, doors, trapdoors & knocks entities!
      ent.x += ent.vx;
      ent.y += ent.vy;
      ent.z += ent.vz;
      const hx = Math.floor(ent.x);
      const hy = Math.floor(ent.y);
      const hz = Math.floor(ent.z);
      const hitBlk = getBlock(world, hx, hy, hz);
      if (hitBlk && hitBlk.type !== 'air' && hitBlk.type !== 'water') {
        if (hitBlk.type === 'button') hitBlk.buttonTimer = 10;
        else if (hitBlk.type === 'lever' || hitBlk.type === 'door' || hitBlk.type === 'trapdoor' || hitBlk.type === 'fence_gate') {
          hitBlk.poweredState = !hitBlk.poweredState;
        } else if (hitBlk.type === 'target_block') hitBlk.pulseTimer = 4;
        else if (hitBlk.type === 'bell') {
          hitBlk.lastTriggeredTick = world.tick;
          world.recentEvents.push({ tick: world.tick, kind: 'bell', x: hx, y: hy, z: hz, detail: 'Wind Charge rang bell' });
        }
        continue;
      }
      if (ent.ageTicks < 45 && inBounds(hx, hy, hz, world.width, world.height, world.depth)) {
        survivors.push(ent);
      }
    } else if (ent.kind === 'pig' || ent.kind === 'cow' || ent.kind === 'zombie' || ent.kind === 'creeper' || ent.kind === 'breeze') {
      // Autonomous Living Mob AI inside 3D Minecraft space
      const player = world.player;
      const hostile = ent.kind === 'zombie' || ent.kind === 'creeper' || ent.kind === 'breeze';
      let speed = ent.kind === 'breeze' ? 0.09 : hostile ? 0.065 : 0.045;
      const onHoney = getBlockType(world, gx, gy - 1, gz) === 'honey_block';
      if (onHoney) speed *= 0.4;

      if (hostile && player) {
        const dx = player.x - ent.x;
        const dz = player.z - ent.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.9 && d < 12) {
          ent.vx = (dx / d) * speed;
          ent.vz = (dz / d) * speed;
          ent.yaw = Math.atan2(dx, dz);
        }
        if (ent.kind === 'breeze' && d < 9 && ent.ageTicks % 24 === 0) {
          survivors.push({
            id: `wc_${world.tick}_${Math.random().toString(36).slice(2, 6)}`,
            kind: 'wind_charge',
            x: ent.x,
            y: ent.y + 0.9,
            z: ent.z,
            vx: (dx / Math.max(0.5, d)) * 0.55,
            vy: 0.02,
            vz: (dz / Math.max(0.5, d)) * 0.55,
            ageTicks: 0,
          });
        }
      } else if ((ent.ageTicks + Math.floor(ent.x * 7)) % 18 === 0) {
        const angle = ((world.tick * 73 + ent.x * 19 + ent.z * 31) % 360) * (Math.PI / 180);
        ent.vx = Math.sin(angle) * speed;
        ent.vz = Math.cos(angle) * speed;
        ent.yaw = angle;
      }

      const nx = ent.x + ent.vx;
      const nz = ent.z + ent.vz;
      if (!isSolidSurfaceAt(world, Math.floor(nx), gy, Math.floor(nz))) {
        ent.x = Math.max(1.2, Math.min(world.width - 1.2, nx));
        ent.z = Math.max(1.2, Math.min(world.depth - 1.2, nz));
      } else {
        ent.vx = -ent.vx;
        ent.vz = -ent.vz;
      }
      ent.vy -= 0.06;
      ent.y += ent.vy;
      const fy = Math.floor(ent.y - 0.05);
      if (isSolidSurfaceAt(world, Math.floor(ent.x), fy, Math.floor(ent.z))) {
        ent.y = fy + 1.0;
        ent.vy = 0;
      }
      if ((ent.hp ?? 10) > 0) survivors.push(ent);
    } else {
      // dropped_item
      ent.vy -= 0.06;
      ent.x += ent.vx;
      ent.y += ent.vy;
      ent.z += ent.vz;
      const fy = Math.floor(ent.y - 0.05);
      if (isSolidSurfaceAt(world, Math.floor(ent.x), fy, Math.floor(ent.z))) {
        ent.y = fy + 1.08;
        ent.vy = 0;
        ent.vx *= 0.7;
        ent.vz *= 0.7;
      }
      const plate = getBlock(world, Math.floor(ent.x), Math.floor(ent.y), Math.floor(ent.z));
      if (plate && plate.type === 'water') {
        ent.vy = 0.03;
      }
      if (ent.ageTicks < 300) {
        survivors.push(ent);
      }
    }
  }

  // Step Playable Avatar Physics (collisions + honey slowdown + gravity)
  if (world.player) {
    const p = world.player;
    const onHoney = getBlockType(world, Math.floor(p.x), Math.floor(p.y - 0.2), Math.floor(p.z)) === 'honey_block';
    const damp = onHoney ? 0.45 : 0.78;
    const nx = Math.max(0.6, Math.min(world.width - 0.6, p.x + p.vx));
    const nz = Math.max(0.6, Math.min(world.depth - 0.6, p.z + p.vz));
    if (!isSolidSurfaceAt(world, Math.floor(nx), Math.floor(p.y + 0.1), Math.floor(p.z))) {
      p.x = nx;
    }
    if (!isSolidSurfaceAt(world, Math.floor(p.x), Math.floor(p.y + 0.1), Math.floor(nz))) {
      p.z = nz;
    }
    p.vx *= damp;
    p.vz *= damp;
    p.vy -= 0.075;
    const ny = p.y + p.vy;
    const fy = Math.floor(ny - 0.02);
    if (isSolidSurfaceAt(world, Math.floor(p.x), fy, Math.floor(p.z)) && p.vy <= 0) {
      p.y = fy + 1.0;
      p.vy = 0;
      p.onGround = true;
    } else {
      p.y = Math.max(1.0, Math.min(world.height - 1.5, ny));
      p.onGround = false;
    }
  }

  world.entities = survivors;

  // Apply explosions
  for (const exp of explosions) {
    world.recentEvents.push({
      tick: world.tick,
      kind: 'explosion',
      x: Math.floor(exp.x),
      y: Math.floor(exp.y),
      z: Math.floor(exp.z),
      detail: exp.underwater ? 'Water-contained TNT impulse (0 block damage)' : 'TNT detonation destroyed blocks',
    });

    // Apply blast impulse to surviving entities
    for (const ent of world.entities) {
      const dx = ent.x - exp.x;
      const dy = ent.y - exp.y;
      const dz = ent.z - exp.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 6 && dist > 0.01) {
        const force = ((6 - dist) / 6) * 0.95;
        ent.vx += (dx / dist) * force;
        ent.vy += Math.max(0.28, (dy / dist) * force * 0.85);
        ent.vz += (dz / dist) * force;
      }
    }

    if (!exp.underwater) {
      const cx = Math.floor(exp.x);
      const cy = Math.floor(exp.y);
      const cz = Math.floor(exp.z);
      for (let y = cy - 2; y <= cy + 2; y++) {
        for (let z = cz - 2; z <= cz + 2; z++) {
          for (let x = cx - 2; x <= cx + 2; x++) {
            if (!inBounds(x, y, z, world.width, world.height, world.depth)) continue;
            const d = Math.hypot(x - cx, y - cy, z - cz);
            if (d > 2.6) continue;
            const t = getBlockType(world, x, y, z);
            if (t === 'bedrock' || t === 'obsidian' || t === 'water' || t === 'air') continue;
            if (t === 'tnt') {
              igniteTntAt(world, x, y, z);
            } else {
              removeBlock(world, x, y, z);
            }
          }
        }
      }
    }
  }
}

export function getBlockTelemetry(world: VoxelWorldState, x: number, y: number, z: number): BlockTelemetry | null {
  const b = getBlock(world, x, y, z);
  if (!b) return null;
  const meta = BLOCK_CATALOG[b.type];
  const direct = getDirectPowerIntoBlock(world, x, y, z);
  const weak = b.weakPower ?? 0;
  const strong = b.strongPower ?? 0;
  const wire = b.wirePower ?? 0;
  const output = b.outputPower ?? 0;
  const effective = Math.max(direct, weak, strong, wire, output);
  const noteInst = getNoteInstrument(getBlockType(world, x, y - 1, z));
  const noteMuted = b.type === 'note_block' && getBlockType(world, x, y + 1, z) !== 'air';
  let pushCount = 0;
  let pistonBlocked = false;
  if (b.type === 'piston' || b.type === 'sticky_piston') {
    const plan = planPistonPush(world, x, y, z, b.facing);
    pushCount = plan.coords.length;
    pistonBlocked = !plan.valid;
  }

  return {
    x, y, z,
    block: b,
    meta,
    weakPower: weak,
    strongPower: strong,
    wirePower: wire,
    outputPower: output,
    effectivePower: effective,
    isPowered: Boolean(b.isPowered),
    quasiPowered: Boolean(b.quasiPowered),
    locked: Boolean(b.repeaterLocked),
    noteInstrument: noteInst,
    noteMuted,
    containerFillSignal: computeContainerSignal(b),
    pistonPushCount: pushCount,
    pistonBlocked,
  };
}

// ---------- Rich 3D Engineering Machine Presets ----------

export interface VoxelPresetMeta {
  id: string;
  label: string;
  summary: string;
  build: () => VoxelWorldState;
}

function buildPistonDoor3D(): VoxelWorldState {
  const w = createEmptyVoxelWorld('piston_door_3d', 'Multi-Layer 3D Piston Door');
  // 2x2 Doorway opening at z=12, x=11..12, y=2..3 with front arch frame at z=13
  for (let y = 2; y <= 4; y++) {
    setBlock(w, 10, y, 13, 'stone');
    setBlock(w, 13, y, 13, 'stone');
  }
  for (let x = 10; x <= 13; x++) {
    setBlock(w, x, 4, 12, 'stone');
    setBlock(w, x, 4, 13, 'stone');
  }

  // Left & Right 2-tall Sticky Pistons pushing oak_planks door leaves into x=11..12, z=12
  setBlock(w, 9, 2, 12, 'sticky_piston', 'east');
  setBlock(w, 9, 3, 12, 'sticky_piston', 'east');
  setBlock(w, 10, 2, 12, 'oak_planks');
  setBlock(w, 10, 3, 12, 'oak_planks');

  setBlock(w, 14, 2, 12, 'sticky_piston', 'west');
  setBlock(w, 14, 3, 12, 'sticky_piston', 'west');
  setBlock(w, 13, 2, 12, 'oak_planks');
  setBlock(w, 13, 3, 12, 'oak_planks');

  // Power pillars on x=8 and x=15 (strongly charged -> powers lower & upper pistons!)
  setBlock(w, 8, 2, 12, 'stone');
  setBlock(w, 8, 3, 12, 'wire');
  setBlock(w, 8, 2, 11, 'wire');
  setBlock(w, 15, 2, 12, 'stone');
  setBlock(w, 15, 3, 12, 'wire');
  setBlock(w, 15, 2, 11, 'wire');

  // Shared bus behind z=10 with repeaters boosting left & right piston pillars
  for (let x = 8; x <= 15; x++) {
    setBlock(w, x, 2, 10, 'wire');
  }
  setBlock(w, 9, 2, 10, 'repeater', 'west', { delay: 1 });
  setBlock(w, 14, 2, 10, 'repeater', 'east', { delay: 1 });

  // Overhead indicator lamp wiring climbing up both sides of the arch
  setBlock(w, 8, 3, 13, 'stone');
  setBlock(w, 8, 4, 13, 'wire');
  setBlock(w, 9, 4, 13, 'stone');
  setBlock(w, 9, 5, 13, 'wire');
  setBlock(w, 10, 5, 13, 'wire');

  setBlock(w, 15, 3, 13, 'stone');
  setBlock(w, 15, 4, 13, 'wire');
  setBlock(w, 14, 4, 13, 'stone');
  setBlock(w, 14, 5, 13, 'wire');
  setBlock(w, 13, 5, 13, 'wire');

  // Central control pedestal with Lever + Indicator Lamps
  setBlock(w, 11, 2, 8, 'stone');
  setBlock(w, 11, 3, 8, 'lever', 'up', { poweredState: false });
  setBlock(w, 11, 2, 9, 'wire');
  setBlock(w, 12, 2, 9, 'lamp');
  setBlock(w, 11, 5, 13, 'lamp');
  setBlock(w, 12, 5, 13, 'lamp');

  solveElectricalNetwork(w);
  return w;
}

function buildClockCounter3D(): VoxelWorldState {
  const w = createEmptyVoxelWorld('clock_counter_3d', 'Comparator Clock & Repeater Pipeline');
  // Comparator subtraction fader/pulser clock on left (x=5..8, z=10..12)
  setBlock(w, 5, 2, 11, 'stone');
  setBlock(w, 5, 3, 11, 'lever', 'up', { poweredState: true });
  setBlock(w, 6, 2, 11, 'comparator', 'east', { comparatorMode: 'subtract' });
  setBlock(w, 7, 2, 11, 'wire');
  setBlock(w, 7, 2, 12, 'wire');
  setBlock(w, 6, 2, 12, 'wire');

  // Multi-stage Repeater Sequencer feeding stacked 3D Lamp Tower & Note Blocks
  setBlock(w, 8, 2, 11, 'wire');
  for (let i = 0; i < 6; i++) {
    const rx = 9 + i * 2;
    setBlock(w, rx, 2, 11, 'repeater', 'east', { delay: 2 });
    setBlock(w, rx + 1, 2, 11, 'wire');
    // Lamp column & Note Block above
    setBlock(w, rx + 1, 2, 12, 'lamp');
    setBlock(w, rx + 1, 3, 12, 'gold_block');
    setBlock(w, rx + 1, 4, 12, 'note_block', 'up', { notePitch: 4 + i * 3 });
  }

  // Side lockable repeater test lane at z=8
  setBlock(w, 8, 2, 8, 'stone');
  setBlock(w, 8, 3, 8, 'lever', 'up', { poweredState: true });
  setBlock(w, 9, 2, 8, 'repeater', 'east', { delay: 1 });
  setBlock(w, 10, 2, 8, 'repeater', 'east', { delay: 1 });
  setBlock(w, 10, 2, 7, 'repeater', 'south', { delay: 1 });
  setBlock(w, 10, 2, 6, 'stone');
  setBlock(w, 10, 3, 6, 'lever', 'up', { poweredState: false });
  setBlock(w, 11, 2, 8, 'lamp');

  solveElectricalNetwork(w);
  return w;
}

function buildAdder2Bit3D(): VoxelWorldState {
  const w = createEmptyVoxelWorld('adder_2bit_3d', '3D Half-Adder + Logic Bus (XOR & Carry)');
  // Input A at x=6, z=7; Input B at x=6, z=11
  setBlock(w, 6, 2, 7, 'copper_block');
  setBlock(w, 6, 3, 7, 'lever', 'up', { poweredState: true });
  setBlock(w, 6, 2, 11, 'copper_block');
  setBlock(w, 6, 3, 11, 'lever', 'up', { poweredState: false });

  // Input lines
  for (let x = 7; x <= 10; x++) {
    setBlock(w, x, 2, 7, 'wire');
    setBlock(w, x, 2, 11, 'wire');
  }

  // Carry-out AND gate (x=11..15, z=12..14) using inverted torches into bridge
  setBlock(w, 11, 2, 7, 'wire');
  setBlock(w, 11, 2, 8, 'wire');
  setBlock(w, 11, 2, 9, 'stone');
  setBlock(w, 11, 3, 9, 'redstone_torch', 'up');
  setBlock(w, 11, 2, 11, 'stone');
  setBlock(w, 11, 3, 11, 'redstone_torch', 'up');
  setBlock(w, 12, 3, 9, 'wire');
  setBlock(w, 12, 3, 10, 'wire');
  setBlock(w, 12, 3, 11, 'wire');
  setBlock(w, 13, 3, 10, 'stone');
  setBlock(w, 13, 4, 10, 'redstone_torch', 'up');
  setBlock(w, 14, 4, 10, 'lamp'); // CARRY bit elevated on layer y=4

  // Sum XOR using comparator subtract bridge on elevated y=3 platform (x=10..16, z=5)
  setBlock(w, 8, 2, 6, 'wire');
  setBlock(w, 8, 2, 5, 'wire');
  setBlock(w, 9, 2, 5, 'repeater', 'east', { delay: 1 });
  setBlock(w, 10, 2, 5, 'comparator', 'east', { comparatorMode: 'subtract' });
  setBlock(w, 10, 2, 12, 'wire');
  setBlock(w, 10, 2, 13, 'wire');
  setBlock(w, 11, 2, 13, 'wire');
  setBlock(w, 12, 2, 13, 'repeater', 'east', { delay: 1 });
  setBlock(w, 13, 2, 13, 'lamp'); // Raw B indicator

  // Mirror B over glass bridge onto Comparator side at (10,2,4)
  setBlock(w, 10, 2, 4, 'wire');
  setBlock(w, 10, 2, 3, 'wire');
  setBlock(w, 9, 2, 3, 'wire');
  setBlock(w, 8, 2, 3, 'wire');
  setBlock(w, 7, 2, 12, 'wire');
  setBlock(w, 7, 2, 13, 'wire');

  // Output Sum Lamp + Piston Flag
  setBlock(w, 11, 2, 5, 'wire');
  setBlock(w, 12, 2, 5, 'lamp');
  setBlock(w, 13, 2, 5, 'piston', 'up');

  solveElectricalNetwork(w);
  return w;
}

function buildHopperSorter3D(): VoxelWorldState {
  const w = createEmptyVoxelWorld('hopper_sorter_3d', '3D Hopper Auto-Sorter & Smelter');
  // Input chest at (6, 5, 11) -> Hopper feed line -> Comparator fill gauge -> Output Chest & Furnace
  setBlock(w, 6, 5, 11, 'chest', 'south', {
    items: [
      { item: 'diamond', count: 18 },
      { item: 'iron_ingot', count: 12 },
      { item: 'redstone', count: 24 },
    ],
  });
  setBlock(w, 6, 4, 11, 'hopper', 'east');
  setBlock(w, 7, 4, 11, 'hopper', 'east');
  setBlock(w, 8, 4, 11, 'hopper', 'down');
  setBlock(w, 8, 3, 11, 'chest', 'south', { items: [] });

  // Comparator reading hopper fill at (7, 4, 11) -> lights lamp bar
  setBlock(w, 7, 4, 12, 'comparator', 'south', { comparatorMode: 'compare' });
  setBlock(w, 7, 4, 13, 'stone');
  setBlock(w, 7, 5, 13, 'lamp');
  setBlock(w, 7, 4, 14, 'wire');
  setBlock(w, 8, 4, 14, 'lamp');

  // Locking lever on hopper (7,4,11)
  setBlock(w, 7, 4, 10, 'stone');
  setBlock(w, 7, 5, 10, 'lever', 'up', { poweredState: false });

  // Side automated Smelter + Dropper ejector
  setBlock(w, 12, 3, 11, 'furnace', 'south', {
    items: [
      { item: 'coal', count: 8 },
      { item: 'iron_ingot', count: 10 },
    ],
  });
  setBlock(w, 12, 2, 11, 'hopper', 'east');
  setBlock(w, 13, 2, 11, 'dropper', 'east');
  setBlock(w, 14, 2, 11, 'chest', 'south', { items: [] });
  setBlock(w, 13, 2, 10, 'stone');
  setBlock(w, 13, 3, 10, 'button', 'up');

  solveElectricalNetwork(w);
  return w;
}

function buildRailYard3D(): VoxelWorldState {
  const w = createEmptyVoxelWorld('rail_yard_3d', '3D Minecart Loop, Slopes & Detector Rails');
  // Closed 3D loop x=6..16, z=7..15 with an elevated bridge section on x=10..13!
  for (let x = 6; x <= 9; x++) {
    setBlock(w, x, 2, 7, x === 7 ? 'powered_rail' : 'rail', 'east');
  }
  // Elevated hill at y=3..4 on north track
  setBlock(w, 10, 2, 7, 'rail', 'east');
  setBlock(w, 11, 2, 7, 'stone');
  setBlock(w, 11, 3, 7, 'powered_rail', 'east');
  setBlock(w, 12, 2, 7, 'stone');
  setBlock(w, 12, 3, 7, 'stone');
  setBlock(w, 12, 4, 7, 'rail', 'east');
  setBlock(w, 13, 2, 7, 'stone');
  setBlock(w, 13, 3, 7, 'rail', 'east');
  for (let x = 14; x <= 16; x++) {
    setBlock(w, x, 2, 7, 'rail', 'east');
  }
  for (let z = 8; z <= 15; z++) {
    setBlock(w, 16, 2, z, z === 11 ? 'detector_rail' : 'rail', 'south');
  }
  for (let x = 6; x <= 15; x++) {
    setBlock(w, x, 2, 15, x === 11 ? 'powered_rail' : 'rail', 'west');
  }
  for (let z = 8; z <= 14; z++) {
    setBlock(w, 6, 2, z, 'rail', 'north');
  }

  // Redstone torches powering powered rails + detector rail triggering bell & lamp!
  setBlock(w, 7, 2, 6, 'redstone_torch', 'up');
  setBlock(w, 11, 3, 6, 'redstone_torch', 'up');
  setBlock(w, 11, 2, 16, 'redstone_torch', 'up');
  setBlock(w, 17, 2, 11, 'lamp');
  setBlock(w, 17, 3, 11, 'bell', 'west');

  w.entities.push({
    id: 'cart_main',
    kind: 'minecart',
    x: 7.5,
    y: 2.15,
    z: 7.5,
    vx: 0.35,
    vy: 0,
    vz: 0,
    ageTicks: 0,
  });

  solveElectricalNetwork(w);
  return w;
}

function buildTntCannon3D(): VoxelWorldState {
  const w = createEmptyVoxelWorld('tnt_cannon_3d', 'Water-Contained 3D TNT Cannon');
  // Cannon barrel along +X from x=5..13 at z=11, y=2..3
  for (let x = 5; x <= 13; x++) {
    setBlock(w, x, 2, 10, 'obsidian');
    setBlock(w, x, 2, 12, 'obsidian');
  }
  setBlock(w, 5, 2, 11, 'obsidian');
  setBlock(w, 13, 2, 11, 'slab'); // Half-slab barrel tip
  for (let x = 6; x <= 12; x++) {
    setBlock(w, x, 2, 11, 'water');
  }

  // Propellant TNT charges in water + Projectile TNT at barrel tip
  setBlock(w, 7, 3, 11, 'tnt');
  setBlock(w, 9, 3, 11, 'tnt');
  setBlock(w, 13, 3, 11, 'tnt');

  // Firing line: left obsidian wall ignites propellant immediately, right wall delays projectile by 4+4+4 ticks!
  setBlock(w, 4, 2, 11, 'stone');
  setBlock(w, 4, 3, 11, 'button', 'up');
  for (let x = 5; x <= 9; x++) {
    setBlock(w, x, 3, 10, 'wire');
  }
  setBlock(w, 5, 3, 12, 'wire');
  setBlock(w, 6, 3, 12, 'repeater', 'east', { delay: 4 });
  setBlock(w, 7, 3, 12, 'repeater', 'east', { delay: 4 });
  setBlock(w, 8, 3, 12, 'repeater', 'east', { delay: 4 });
  for (let x = 9; x <= 13; x++) {
    setBlock(w, x, 3, 12, 'wire');
  }

  // Target wall downrange at x=19
  for (let y = 2; y <= 5; y++) {
    for (let z = 9; z <= 13; z++) {
      setBlock(w, 19, y, z, y === 3 && z === 11 ? 'target_block' : 'cobblestone');
    }
  }

  solveElectricalNetwork(w);
  return w;
}

function buildNoteSequencer3D(): VoxelWorldState {
  const w = createEmptyVoxelWorld('note_sequencer_3d', '8-Note Polyphonic Sequencer');
  const instruments: Array<{ base: VoxelBlockType; pitch: number }> = [
    { base: 'gold_block', pitch: 6 },
    { base: 'copper_block', pitch: 8 },
    { base: 'slime', pitch: 10 },
    { base: 'gold_block', pitch: 13 },
    { base: 'glowstone', pitch: 15 },
    { base: 'copper_block', pitch: 17 },
    { base: 'gold_block', pitch: 18 },
    { base: 'oak_planks', pitch: 10 },
  ];
  setBlock(w, 4, 2, 11, 'stone');
  setBlock(w, 4, 3, 11, 'button', 'up');
  setBlock(w, 5, 2, 11, 'wire');

  instruments.forEach((cfg, idx) => {
    const x = 6 + idx * 2;
    setBlock(w, x, 2, 11, 'repeater', 'east', { delay: 2 });
    setBlock(w, x + 1, 2, 11, 'wire');
    setBlock(w, x + 1, 2, 12, cfg.base);
    setBlock(w, x + 1, 3, 12, 'note_block', 'up', { notePitch: cfg.pitch });
    setBlock(w, x + 1, 2, 10, 'lamp');
  });

  solveElectricalNetwork(w);
  return w;
}

function buildQuirksOcbRig3D(): VoxelWorldState {
  const w = createEmptyVoxelWorld('quirks_ocb_rig_3d', '3D OCB, Diode, QC & Lock Test Rig');

  // 1. Weak vs Strong OCB demonstration (z=6)
  setBlock(w, 5, 2, 6, 'stone');
  setBlock(w, 5, 3, 6, 'lever', 'up', { poweredState: true });
  setBlock(w, 6, 2, 6, 'wire');
  setBlock(w, 7, 2, 6, 'stone'); // Weakly charged by wire -> powers lamp, NOT wire at x=8!
  setBlock(w, 7, 2, 7, 'lamp');
  setBlock(w, 8, 2, 6, 'wire'); // Should stay 0!
  setBlock(w, 9, 2, 6, 'lamp'); // Unlit!

  // Strong charged OCB beside it (z=9)
  setBlock(w, 5, 2, 9, 'stone');
  setBlock(w, 5, 3, 9, 'lever', 'up', { poweredState: true });
  setBlock(w, 6, 2, 9, 'repeater', 'east', { delay: 1 });
  setBlock(w, 7, 2, 9, 'stone'); // Strongly charged by repeater -> powers wire at x=8!
  setBlock(w, 8, 2, 9, 'wire'); // Lit 15!
  setBlock(w, 9, 2, 9, 'lamp'); // Lit!

  // 2. Vertical Glowstone Diode Staircase vs Solid Stone OCB cut (z=13)
  setBlock(w, 5, 2, 13, 'stone');
  setBlock(w, 5, 3, 13, 'lever', 'up', { poweredState: true });
  setBlock(w, 6, 2, 13, 'wire');
  setBlock(w, 7, 2, 13, 'glowstone');
  setBlock(w, 7, 3, 13, 'wire');
  setBlock(w, 8, 3, 13, 'glowstone');
  setBlock(w, 8, 4, 13, 'wire');
  setBlock(w, 9, 4, 13, 'lamp');

  // 3. Java Quasi-Connectivity Piston at z=16
  setBlock(w, 6, 2, 16, 'piston', 'up');
  setBlock(w, 6, 4, 16, 'redstone_block'); // Powers y+2 -> triggers QC at y+1 -> piston extends!

  solveElectricalNetwork(w);
  return w;
}

function buildTrialCrafter121Preset(): VoxelWorldState {
  const w = createEmptyVoxelWorld('trial_crafter_1_21', '1.21 Trial Chamber, Copper Bulb & Crafter Factory');
  // Tuff bricks & Copper Grate Trial Chamber frame
  for (let x = 5; x <= 16; x++) {
    setBlock(w, x, 2, 7, 'tuff_bricks');
    setBlock(w, x, 5, 7, 'copper_grate');
  }

  // 1. Copper Bulb 2-Bit Binary Counter (T-Flip-Flop chain!)
  setBlock(w, 5, 3, 9, 'lever', 'up', { poweredState: false });
  setBlock(w, 5, 2, 9, 'tuff_bricks');
  setBlock(w, 6, 2, 9, 'wire');
  setBlock(w, 7, 2, 9, 'copper_bulb', 'north', { bulbLit: false, copperStage: 0 });
  setBlock(w, 8, 2, 9, 'comparator', 'east');
  setBlock(w, 9, 2, 9, 'copper_bulb', 'north', { bulbLit: false, copperStage: 1 });
  setBlock(w, 10, 2, 9, 'comparator', 'east');
  setBlock(w, 11, 2, 9, 'lamp');

  // 2. Automated 1.21 Crafter + Comparator + Clock
  setBlock(w, 6, 2, 13, 'crafter', 'east', {
    items: [
      { item: 'redstone', count: 16 },
      { item: 'iron_ingot', count: 12 },
    ],
  });
  setBlock(w, 7, 2, 13, 'chest', 'south', { items: [] });
  setBlock(w, 5, 2, 13, 'stone');
  setBlock(w, 5, 3, 13, 'button', 'up');
  setBlock(w, 6, 2, 14, 'comparator', 'south');
  setBlock(w, 6, 2, 15, 'lamp');

  // 3. Honey vs Slime non-sticking twin pistons side-by-side at y=3
  setBlock(w, 13, 3, 11, 'sticky_piston', 'east');
  setBlock(w, 14, 3, 11, 'slime');
  setBlock(w, 13, 3, 12, 'sticky_piston', 'east');
  setBlock(w, 14, 3, 12, 'honey_block');
  setBlock(w, 12, 3, 11, 'lever', 'west', { poweredState: false });
  setBlock(w, 12, 3, 12, 'wire');

  // 4. Calibrated Sculk Sensor + Lectern + Chiseled Bookshelf + Lightning Rod
  setBlock(w, 10, 2, 16, 'lectern', 'north', { bookPage: 11 });
  setBlock(w, 11, 2, 16, 'calibrated_sculk_sensor', 'east');
  setBlock(w, 12, 2, 16, 'lamp');
  setBlock(w, 15, 2, 16, 'chiseled_bookshelf', 'north');
  setBlock(w, 16, 2, 16, 'comparator', 'east');
  setBlock(w, 17, 2, 16, 'lightning_rod', 'up');

  // Spawn 1.21 Breeze mob in the arena!
  w.entities.push({
    id: 'breeze_trial',
    kind: 'breeze',
    x: 15.5,
    y: 2.0,
    z: 9.5,
    vx: 0,
    vy: 0,
    vz: 0,
    hp: 30,
    ageTicks: 0,
  });

  solveElectricalNetwork(w);
  return w;
}

export function stepPlayerControl(
  world: VoxelWorldState,
  forward: number,
  strafe: number,
  yaw: number,
  jump: boolean,
  crouch = false
): void {
  if (!world.player) {
    world.player = {
      x: 11.5, y: 2.0, z: 18.5,
      vx: 0, vy: 0, vz: 0,
      yaw, pitch: 0,
      hp: 20, maxHp: 20, hunger: 20,
      onGround: true, crouching: crouch, gameMode: 'creative',
    };
  }
  const p = world.player;
  p.yaw = yaw;
  p.crouching = crouch;
  const spd = crouch ? 0.12 : 0.24;
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  p.vx = (fx * forward + rx * strafe) * spd;
  p.vz = (fz * forward + rz * strafe) * spd;
  if (jump && p.onGround) {
    p.vy = 0.42;
    p.onGround = false;
  }
}

export const VOXEL_PRESETS: VoxelPresetMeta[] = [
  { id: 'piston_door_3d', label: 'Multi-Layer 3D Piston Door', summary: '2x2 Sticky Pistons with overhead lamp sync and subterranean wiring', build: buildPistonDoor3D },
  { id: 'trial_crafter_1_21', label: '1.21 Trial Chamber, Copper Bulb & Crafter', summary: 'Copper Bulb T-FF, Crafter, Honey/Slime isolation, Calibrated Sculk & Breeze', build: buildTrialCrafter121Preset },
  { id: 'clock_counter_3d', label: 'Comparator Clock & Pipeline', summary: 'Subtraction clock pulsing 6-stage repeaters, lamps & note blocks', build: buildClockCounter3D },
  { id: 'adder_2bit_3d', label: '3D Half-Adder (XOR + Carry)', summary: 'Multi-layer Carry bridge + comparator subtraction Sum stage', build: buildAdder2Bit3D },
  { id: 'hopper_sorter_3d', label: 'Hopper Auto-Sorter & Smelter', summary: 'Live item flow, comparator fill gauges, locking & furnace/dropper', build: buildHopperSorter3D },
  { id: 'rail_yard_3d', label: '3D Minecart Loop & Slopes', summary: 'Sloped powered rails, detector bells & moving minecart entity', build: buildRailYard3D },
  { id: 'tnt_cannon_3d', label: 'Water TNT Cannon', summary: 'Repeater-timed barrel launching projectile TNT toward target block', build: buildTntCannon3D },
  { id: 'note_sequencer_3d', label: '8-Note Instrument Sequencer', summary: 'Gold, Copper, Slime & Glowstone under-block instrument array', build: buildNoteSequencer3D },
  { id: 'quirks_ocb_rig_3d', label: 'OCB, Glowstone Diode & QC Rig', summary: 'Inspect Weak vs Strong OCBs, Glowstone staircases & Quasi-Connectivity', build: buildQuirksOcbRig3D },
  { id: 'flat_plot', label: 'Empty Engineering Plot', summary: 'Clean 24x16x24 volumetric build volume with bedrock & stone base', build: () => { const w = createEmptyVoxelWorld(); solveElectricalNetwork(w); return w; } },
];

export function createVoxelPreset(id: string): VoxelWorldState {
  const found = VOXEL_PRESETS.find((p) => p.id === id) ?? VOXEL_PRESETS[0];
  return found.build();
}
