// Pure Computational & Interactive Redstone Fundamentals Engine
// Covers: Power Sources, Power Transmitters (Wire, Repeaters, Charged Blocks),
// Signal Manipulators (Torch Inverters, Repeaters, Comparators), Mechanisms,
// Structural Components, and Dynamic Components.

export type RedstoneComponentCategory =
  | 'power_source'
  | 'power_transmitter'
  | 'signal_manipulator'
  | 'mechanism'
  | 'structural'
  | 'dynamic';

export type StructuralBaseType =
  | 'stone'
  | 'wood'
  | 'dirt'
  | 'slime'
  | 'glass'
  | 'glowstone'
  | 'leaves'
  | 'ice'
  | 'slab'
  | 'stairs'
  | 'air';

export type ChargeStrength = 'none' | 'weak' | 'strong';

export type TopComponentType =
  | 'none'
  | 'wire'
  | 'lever'
  | 'pressure_plate'
  | 'button'
  | 'redstone_torch'
  | 'redstone_block'
  | 'daylight_detector'
  | 'observer'
  | 'sculk_sensor'
  | 'target_block'
  | 'chest'
  | 'repeater'
  | 'comparator'
  | 'lamp'
  | 'door'
  | 'dispenser'
  | 'dropper'
  | 'piston'
  | 'sticky_piston'
  | 'slime'
  | 'tnt'
  | 'note_block'
  | 'powered_rail'
  | 'rail'
  | 'activator_rail'
  | 'iron_door'
  | 'trapdoor'
  | 'fence_gate'
  | 'bell'
  | 'hopper'
  | 'command_block';

export type CardinalDir = 'N' | 'E' | 'S' | 'W';

export interface RedstoneComponentInfo {
  id: string;
  label: string;
  category: RedstoneComponentCategory;
  secondaryCategory?: RedstoneComponentCategory;
  placeTarget: 'base' | 'top';
  baseType?: StructuralBaseType;
  topType?: TopComponentType;
  badge: string;
  color: string;
  summary: string;
}

export const REDSTONE_CATEGORY_META: Record<
  RedstoneComponentCategory,
  { label: string; color: string; summary: string }
> = {
  power_source: {
    label: 'Power Sources',
    color: '#ef4444',
    summary: 'Generate redstone power (Levers, Pressure Plates, Buttons, Torches, Redstone Blocks, Daylight Detectors, Observers, Sculk Sensors, Target Blocks, Tripwire Hooks, Trapped Chests, Lecterns, Detector Rails).',
  },
  power_transmitter: {
    label: 'Power Transmitters',
    color: '#f97316',
    summary: 'Carry power from A to B (Redstone Wire/Dust drops 1 per block up to 15, Repeaters boost to 15, and Charged solid blocks).',
  },
  signal_manipulator: {
    label: 'Signal Manipulators',
    color: '#a855f7',
    summary: 'Alter signal properties: invert ON/OFF (Redstone Torch), extend/delay 1–4 ticks (Repeater), or read containers & compare/subtract (Comparator).',
  },
  mechanism: {
    label: 'Redstone Mechanisms',
    color: '#eab308',
    summary: 'Trigger when powered (Doors, Trapdoors, Fence Gates, Lamps, Dispensers, Droppers, Hoppers, Pistons, Sticky Pistons, TNT, Note Blocks, Powered & Activator Rails, Bells, Command Blocks).',
  },
  structural: {
    label: 'Structural (Non-Redstone)',
    color: '#94a3b8',
    summary: 'Provide surfaces to hold redstone parts (Stone, Wood, Dirt can charge; Glass is transparent and blocks charging; Air cannot hold wire).',
  },
  dynamic: {
    label: 'Dynamic (Non-Redstone)',
    color: '#22c55e',
    summary: 'Move or store items/entities (Slime Blocks, Container Chests for Comparators, Minecarts on Rails, Water).',
  },
};

export const REDSTONE_COMPONENT_CATALOG: RedstoneComponentInfo[] = [
  // Power Sources
  {
    id: 'lever',
    label: 'Lever',
    category: 'power_source',
    placeTarget: 'top',
    topType: 'lever',
    badge: 'SRC',
    color: '#ef4444',
    summary: 'Toggleable switch outputting strength 15 and strongly charging the structural block beneath it.',
  },
  {
    id: 'pressure_plate',
    label: 'Wooden Pressure Plate',
    category: 'power_source',
    placeTarget: 'top',
    topType: 'pressure_plate',
    badge: 'SRC',
    color: '#d97706',
    summary: 'Generates power (15) when stepped on; removes power when stepped off.',
  },
  {
    id: 'button',
    label: 'Stone Button',
    category: 'power_source',
    placeTarget: 'top',
    topType: 'button',
    badge: 'SRC',
    color: '#9ca3af',
    summary: 'Emits a brief pulse (strength 15) when pressed.',
  },
  {
    id: 'redstone_torch',
    label: 'Redstone Torch',
    category: 'power_source',
    secondaryCategory: 'signal_manipulator',
    placeTarget: 'top',
    topType: 'redstone_torch',
    badge: 'SRC/NOT',
    color: '#f87171',
    summary: 'Constant power source (15) that turns OFF when its supporting input is powered (NOT inverter).',
  },
  {
    id: 'redstone_block',
    label: 'Redstone Block',
    category: 'power_source',
    placeTarget: 'top',
    topType: 'redstone_block',
    badge: 'SRC',
    color: '#b91c1c',
    summary: 'Always outputs power 15 in all directions; movable by pistons.',
  },
  {
    id: 'daylight_detector',
    label: 'Daylight Detector',
    category: 'power_source',
    placeTarget: 'top',
    topType: 'daylight_detector',
    badge: 'SRC',
    color: '#38bdf8',
    summary: 'Outputs signal based on sky light (or inverted Nighttime mode where darkness activates lamps).',
  },
  {
    id: 'observer',
    label: 'Observer',
    category: 'power_source',
    placeTarget: 'top',
    topType: 'observer',
    badge: 'OBS',
    color: '#fb7185',
    summary: 'Watches the block behind it and emits a sharp strength-15 pulse when that block changes or triggers.',
  },
  {
    id: 'sculk_sensor',
    label: 'Sculk Sensor',
    category: 'power_source',
    placeTarget: 'top',
    topType: 'sculk_sensor',
    badge: 'SLK',
    color: '#06b6d4',
    summary: 'Detects nearby footsteps, pistons, or vibrations and emits a redstone signal without needing physical contact.',
  },
  {
    id: 'target_block',
    label: 'Target Block',
    category: 'power_source',
    secondaryCategory: 'power_transmitter',
    placeTarget: 'top',
    topType: 'target_block',
    badge: 'TGT',
    color: '#f43f5e',
    summary: 'Outputs signal (up to 15 at bullseye) when struck by an arrow/projectile and redirects adjacent wire.',
  },

  // Power Transmitters
  {
    id: 'wire',
    label: 'Redstone Wire (Dust)',
    category: 'power_transmitter',
    placeTarget: 'top',
    topType: 'wire',
    badge: 'WIRE',
    color: '#dc2626',
    summary: 'Redstone dust placed on a solid structural block acts like wire (strength decays 1 per block, max 15). Removing a piece breaks the circuit.',
  },
  {
    id: 'repeater',
    label: 'Redstone Repeater',
    category: 'power_transmitter',
    secondaryCategory: 'signal_manipulator',
    placeTarget: 'top',
    topType: 'repeater',
    badge: 'REP',
    color: '#fb923c',
    summary: '1-way directional transmitter: boosts any incoming signal back to 15 with 1-4 ticks of delay.',
  },

  // Signal Manipulators
  {
    id: 'comparator',
    label: 'Redstone Comparator',
    category: 'signal_manipulator',
    secondaryCategory: 'power_source',
    placeTarget: 'top',
    topType: 'comparator',
    badge: 'CMP',
    color: '#c084fc',
    summary: 'Compares or subtracts rear signal vs side signal while preserving analog strength (0..15).',
  },

  // Mechanisms
  {
    id: 'lamp',
    label: 'Redstone Lamp',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'lamp',
    badge: 'MECH',
    color: '#facc15',
    summary: 'Illuminates warm golden light when activated by redstone power.',
  },
  {
    id: 'door',
    label: 'Door (Oak / Iron)',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'door',
    badge: 'MECH',
    color: '#b45309',
    summary: 'Swings open when powered by adjacent pressure plate, charged block, or wire; closes when unpowered.',
  },
  {
    id: 'piston',
    label: 'Piston',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'piston',
    badge: 'MECH',
    color: '#94a3b8',
    summary: 'Extends forward when energized to push adjacent dynamic/movable blocks.',
  },
  {
    id: 'sticky_piston',
    label: 'Sticky Piston',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'sticky_piston',
    badge: 'MECH',
    color: '#84cc16',
    summary: 'Extends and retracts attached dynamic blocks like Slime Blocks.',
  },
  {
    id: 'tnt',
    label: 'TNT',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'tnt',
    badge: 'MECH',
    color: '#ef4444',
    summary: 'Primes and arms when receiving a redstone signal.',
  },
  {
    id: 'note_block',
    label: 'Note Block',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'note_block',
    badge: 'MECH',
    color: '#f472b6',
    summary: 'Plays a pitched musical note when triggered by redstone power.',
  },
  {
    id: 'powered_rail',
    label: 'Powered Rail',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'powered_rail',
    badge: 'RAIL',
    color: '#fbbf24',
    summary: 'Accelerates dynamic Minecarts along tracks when powered.',
  },
  {
    id: 'dispenser',
    label: 'Dispenser',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'dispenser',
    badge: 'DISP',
    color: '#9ca3af',
    summary: 'Fires arrows, potions, water/lava, or fireworks forward when receiving a redstone pulse.',
  },
  {
    id: 'dropper',
    label: 'Dropper',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'dropper',
    badge: 'DROP',
    color: '#a8a29e',
    summary: 'Ejects random occupied slot onto ground or transfers into facing container on rising edge; obeys Java Quasi-Connectivity.',
  },
  {
    id: 'iron_door',
    label: 'Iron Door',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'iron_door',
    badge: 'MECH',
    color: '#e2e8f0',
    summary: 'Security door that responds strictly to redstone power transitions (top or bottom half); ignores manual hand-clicks.',
  },
  {
    id: 'trapdoor',
    label: 'Oak Trapdoor',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'trapdoor',
    badge: 'MECH',
    color: '#b45309',
    summary: 'Edge-triggered hatch: opens on rising edge and closes on falling edge; can still be flipped manually.',
  },
  {
    id: 'fence_gate',
    label: 'Oak Fence Gate',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'fence_gate',
    badge: 'MECH',
    color: '#a16207',
    summary: 'Edge-triggered gate synced with doors and redstone edges; manually toggleable even while powered.',
  },
  {
    id: 'bell',
    label: 'Village Bell',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'bell',
    badge: 'MECH',
    color: '#eab308',
    summary: 'Rings once on every rising redstone edge (or click) to signal a village alarm.',
  },
  {
    id: 'hopper',
    label: 'Hopper',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'hopper',
    badge: 'HOPR',
    color: '#64748b',
    summary: 'Inverted rule: pulls/pushes items down or sideways at 2.5/s when UNPOWERED; locks immediately when POWERED.',
  },
  {
    id: 'rail',
    label: 'Regular Rail (Switch)',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'rail',
    badge: 'RAIL',
    color: '#cbd5e1',
    summary: 'Carries minecarts around corners; powering at a T-junction flips the curved branch direction.',
  },
  {
    id: 'activator_rail',
    label: 'Activator Rail',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'activator_rail',
    badge: 'RAIL',
    color: '#f87171',
    summary: 'Spreads power +/-8 rails; ignites TNT Minecarts (0 rail damage in Java) and disables Hopper Minecarts.',
  },
  {
    id: 'command_block',
    label: 'Command Block',
    category: 'mechanism',
    placeTarget: 'top',
    topType: 'command_block',
    badge: 'CMD',
    color: '#d98c58',
    summary: 'Creative/Adventure mechanism executing server commands in Impulse, Chain, or Repeating mode.',
  },

  // Dynamic
  {
    id: 'slime',
    label: 'Slime Block',
    category: 'dynamic',
    placeTarget: 'top',
    topType: 'slime',
    badge: 'DYN',
    color: '#4ade80',
    summary: 'Dynamic block that sticks to Sticky Pistons and glides forward/back when actuated.',
  },
  {
    id: 'chest',
    label: 'Chest (Container)',
    category: 'dynamic',
    placeTarget: 'top',
    topType: 'chest',
    badge: 'CHST',
    color: '#d97706',
    summary: 'Container read by an adjacent Redstone Comparator to output signal strength 0–15 based on item fill level.',
  },

  // Structural
  {
    id: 'base_stone',
    label: 'Stone Block (Conductive)',
    category: 'structural',
    secondaryCategory: 'power_transmitter',
    placeTarget: 'base',
    baseType: 'stone',
    badge: 'BASE',
    color: '#64748b',
    summary: 'Solid structural block: supports wire and can become a Charged Block transmitting power over 1 block.',
  },
  {
    id: 'base_wood',
    label: 'Wood Plank (Conductive)',
    category: 'structural',
    secondaryCategory: 'power_transmitter',
    placeTarget: 'base',
    baseType: 'wood',
    badge: 'BASE',
    color: '#a16207',
    summary: 'Solid structural block: supports levers, plates, wire, and acts as a Charged Block.',
  },
  {
    id: 'base_slime',
    label: 'Slime Block (OCB Chargeable)',
    category: 'structural',
    secondaryCategory: 'power_transmitter',
    placeTarget: 'base',
    baseType: 'slime',
    badge: 'OCB',
    color: '#4ade80',
    summary: 'Visually translucent, yet functions as an Opaque Cubic Block (OCB): CAN be weakly or strongly charged!',
  },
  {
    id: 'base_glowstone',
    label: 'Glowstone (Non-OCB)',
    category: 'structural',
    placeTarget: 'base',
    baseType: 'glowstone',
    badge: 'NON-OCB',
    color: '#fbbf24',
    summary: 'Visually opaque, yet functionally transparent (Non-OCB): CANNOT become a Charged Block!',
  },
  {
    id: 'base_leaves',
    label: 'Oak Leaves (Non-OCB)',
    category: 'structural',
    placeTarget: 'base',
    baseType: 'leaves',
    badge: 'NON-OCB',
    color: '#22c55e',
    summary: 'Transparent foliage block (Non-OCB): cannot be charged or pass block power.',
  },
  {
    id: 'base_ice',
    label: 'Ice Block (Non-OCB)',
    category: 'structural',
    placeTarget: 'base',
    baseType: 'ice',
    badge: 'NON-OCB',
    color: '#7dd3fc',
    summary: 'Translucent non-OCB: cannot hold redstone block charge.',
  },
  {
    id: 'base_slab',
    label: 'Stone Slab (Non-Cubic)',
    category: 'structural',
    placeTarget: 'base',
    baseType: 'slab',
    badge: 'SLAB',
    color: '#94a3b8',
    summary: 'Half-height non-cubic block (Non-OCB): cannot become a Charged Block.',
  },
  {
    id: 'base_stairs',
    label: 'Oak Stairs (Non-Cubic)',
    category: 'structural',
    placeTarget: 'base',
    baseType: 'stairs',
    badge: 'STAIR',
    color: '#b45309',
    summary: 'Stepped non-cubic block (Non-OCB): cannot become a Charged Block.',
  },
  {
    id: 'base_glass',
    label: 'Glass (Non-OCB)',
    category: 'structural',
    placeTarget: 'base',
    baseType: 'glass',
    badge: 'GLASS',
    color: '#38bdf8',
    summary: 'Transparent structural block: holds wire visually, but cannot become a Charged Block.',
  },
  {
    id: 'base_air',
    label: 'Remove Structural Block (Air)',
    category: 'structural',
    placeTarget: 'base',
    baseType: 'air',
    badge: 'AIR',
    color: '#1e293b',
    summary: 'Removes structural support underneath! Redstone wire cannot exist or conduct without a supporting block.',
  },
];

export type CeilingBlockType = 'none' | 'stone' | 'wood' | 'slime' | 'glass' | 'glowstone' | 'slab';

export type WireShapeKind = 'none' | 'dot' | 'line_ns' | 'line_ew' | 'corner' | 't_junction' | 'cross';

export interface WireRoutingInfo {
  N: boolean;
  E: boolean;
  S: boolean;
  W: boolean;
  shape: WireShapeKind;
  cutDirs: CardinalDir[];
}

export interface RedstoneCell {
  base: StructuralBaseType;
  top: TopComponentType;
  dir: CardinalDir;
  active: boolean; // Lever ON, Pressure Plate stepped on, Button pressed, Observer/Sculk triggered, Target hit
  inverted?: boolean; // Daylight detector Night mode
  comparatorSubtract?: boolean;
  repeaterDelay?: 1 | 2 | 3 | 4;
  containerFill?: number; // 0..15 for chest container
  lecternSignal?: number; // 0..15 when a Lectern overlay emits book page / pulse power
  elevation?: number; // vertical block stack height (0 = ground level y=1, 1 = y=2, ...)
  ceilingBlock?: CeilingBlockType; // block directly above this cell (+1.5Y), cutting staircase wire edges if solid
  overheadWire?: boolean; // redstone wire routed across the top face of this block/mechanism
  latchedOn?: boolean; // latches true when caught in a repeater feedback loop
}

export type FundamentalsPresetId =
  | 'ex1_plate_door'
  | 'ex2_lever_charged_lamp'
  | 'torch_inverter'
  | 'night_daylight_lamp'
  | 'piston_dynamic'
  | 'observer_sculk_contraption';

export interface RedstoneCircuitState {
  presetId: FundamentalsPresetId;
  rows: number;
  cols: number;
  skyLight: number; // 0..15 (daylight detector input)
  grid: RedstoneCell[][];
  enableJavaQuasiConnectivity?: boolean;
}

export interface SimulatedCellState {
  row: number;
  col: number;
  base: StructuralBaseType;
  top: TopComponentType;
  dir: CardinalDir;
  active: boolean;
  inverted: boolean;
  elevation: number;
  ceilingBlock: CeilingBlockType;
  overheadWire: boolean;
  wirePower: number; // 0..15 emitted/carried signal at this tile
  chargedBlock: boolean; // whether block is acting as a Charged Block (weak or strong)
  chargedPower: number; // 0..15
  chargeStrength: ChargeStrength; // 'none' | 'weak' | 'strong'
  baseChargedStrength: ChargeStrength; // charge state of supporting base block beneath top component
  baseChargedPower: number; // 0..15 charge power on supporting base block
  isPowered: boolean; // whether block/mechanism is receiving power
  isActivated: boolean; // whether mechanism/source is triggered/lit/open/extended (inverted for Hopper!)
  quasiConnectivityPowered?: boolean; // powered via Java Edition diagonal-above QC rule
  pistonPushCount?: number; // blocks in push line for Piston / Sticky Piston
  isOCB: boolean; // Opaque Cubic Block rule (stone, wood, dirt, slime, lamp)
  torchLit: boolean;
  mechanismActive: boolean;
  unsupportedWarning: boolean;
  pushedOffsetCol: number; // 0 or +1 when pushed by piston
  repeaterDelay: 1 | 2 | 3 | 4;
  containerFill: number;
  wireConnections: WireRoutingInfo;
  feedbackLoop: boolean;
}

export interface RedstoneSimulationResult {
  cells: SimulatedCellState[][];
  poweredWireCount: number;
  chargedBlockCount: number;
  weakChargedCount: number;
  strongChargedCount: number;
  activeMechanisms: string[];
  circuitBrokenHints: string[];
  minecartActive: boolean;
  feedbackLoopDetected?: boolean;
  noteTriggers: Array<{ row: number; col: number; pitch: number }>;
}

function makeCell(
  base: StructuralBaseType = 'stone',
  top: TopComponentType = 'none',
  opts?: Partial<Omit<RedstoneCell, 'base' | 'top'>>
): RedstoneCell {
  return {
    base,
    top,
    dir: opts?.dir ?? 'E',
    active: opts?.active ?? false,
    inverted: opts?.inverted ?? false,
    comparatorSubtract: opts?.comparatorSubtract ?? false,
    repeaterDelay: opts?.repeaterDelay ?? 1,
    containerFill: opts?.containerFill ?? 11,
    elevation: opts?.elevation ?? 0,
    ceilingBlock: opts?.ceilingBlock ?? 'none',
    overheadWire: opts?.overheadWire ?? false,
  };
}

export function isOpaqueCubicBlock(base: StructuralBaseType): boolean {
  // Slime looks translucent in 3D, yet acts as a chargeable OCB.
  // Glowstone looks opaque, yet acts as transparent (non-OCB). Glass, Leaves, Ice, Slab, Stairs, Air are non-OCBs.
  return base === 'stone' || base === 'wood' || base === 'dirt' || base === 'slime';
}

export function isSolidConductiveBase(base: StructuralBaseType): boolean {
  return isOpaqueCubicBlock(base);
}

export function dirToDelta(dir: CardinalDir): [number, number] {
  switch (dir) {
    case 'N':
      return [-1, 0];
    case 'E':
      return [0, 1];
    case 'S':
      return [1, 0];
    case 'W':
      return [0, -1];
  }
}

export function oppositeDir(dir: CardinalDir): CardinalDir {
  switch (dir) {
    case 'N':
      return 'S';
    case 'S':
      return 'N';
    case 'E':
      return 'W';
    case 'W':
      return 'E';
  }
}

export function createFundamentalsPreset(presetId: FundamentalsPresetId): RedstoneCircuitState {
  const rows = 6;
  const cols = 10;
  const grid: RedstoneCell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => makeCell('stone', 'none'))
  );

  let skyLight = 12;

  switch (presetId) {
    case 'ex1_plate_door': {
      // Top track (Row 1): Direct "Electrical Outlet" — Pressure Plate right next to Door
      grid[1][2] = makeCell('wood', 'pressure_plate', { active: false });
      grid[1][3] = makeCell('wood', 'door', { active: false });
      // Bottom track (Row 3): "Extension Cord" — Pressure Plate -> 4x Redstone Wire -> Door
      grid[3][1] = makeCell('wood', 'pressure_plate', { active: false });
      grid[3][2] = makeCell('stone', 'wire');
      grid[3][3] = makeCell('stone', 'wire');
      grid[3][4] = makeCell('stone', 'wire');
      grid[3][5] = makeCell('stone', 'wire');
      grid[3][6] = makeCell('stone', 'door');
      break;
    }

    case 'ex2_lever_charged_lamp': {
      // Top path (Row 1): Lever -> Charged Stone Block -> Redstone Wire -> Redstone Lamp
      grid[1][1] = makeCell('stone', 'lever', { active: true, dir: 'E' });
      grid[1][2] = makeCell('stone', 'none'); // Stone block becomes a Charged Block!
      grid[1][3] = makeCell('stone', 'wire');
      grid[1][4] = makeCell('stone', 'wire');
      grid[1][5] = makeCell('stone', 'lamp');
      // Bottom comparison path (Row 4): Lever -> Glass (Non-Conductive Structural Block) -> Wire -> Lamp
      grid[4][1] = makeCell('stone', 'lever', { active: true, dir: 'E' });
      grid[4][2] = makeCell('glass', 'none'); // Glass does NOT carry block charge!
      grid[4][3] = makeCell('stone', 'wire');
      grid[4][4] = makeCell('stone', 'lamp');
      break;
    }

    case 'torch_inverter': {
      // Lever -> Wire -> Charged Stone Block -> Redstone Torch Inverter -> Wire -> Lamp
      grid[2][1] = makeCell('stone', 'lever', { active: false, dir: 'E' });
      grid[2][2] = makeCell('stone', 'wire');
      grid[2][3] = makeCell('stone', 'none'); // Input block feeding Torch inverter
      grid[2][4] = makeCell('stone', 'redstone_torch', { dir: 'E' });
      grid[2][5] = makeCell('stone', 'wire');
      grid[2][6] = makeCell('stone', 'wire');
      grid[2][7] = makeCell('stone', 'lamp');
      break;
    }

    case 'night_daylight_lamp': {
      // Nighttime configuration: skyLight = 2 -> Inverted Daylight Detector powers Lamp at night!
      skyLight = 2;
      grid[2][2] = makeCell('wood', 'daylight_detector', { inverted: true });
      grid[2][3] = makeCell('wood', 'wire');
      grid[2][4] = makeCell('wood', 'wire');
      grid[2][5] = makeCell('wood', 'wire');
      grid[2][6] = makeCell('wood', 'lamp');
      // Daytime contrast (Row 4): Non-inverted Daylight Detector + Lamp
      grid[4][2] = makeCell('stone', 'daylight_detector', { inverted: false });
      grid[4][3] = makeCell('stone', 'wire');
      grid[4][4] = makeCell('stone', 'lamp');
      break;
    }

    case 'piston_dynamic': {
      // Top: Lever -> Wire -> Repeater (E) -> Sticky Piston (E) -> Slime Block
      grid[1][1] = makeCell('stone', 'lever', { active: true, dir: 'E' });
      grid[1][2] = makeCell('stone', 'wire');
      grid[1][3] = makeCell('stone', 'repeater', { dir: 'E', repeaterDelay: 2 });
      grid[1][4] = makeCell('stone', 'sticky_piston', { dir: 'E' });
      grid[1][5] = makeCell('stone', 'slime');
      // Bottom: Redstone Block -> Powered Rails (Dynamic Track) -> Note Block
      grid[4][1] = makeCell('stone', 'redstone_block');
      grid[4][2] = makeCell('stone', 'powered_rail');
      grid[4][3] = makeCell('stone', 'powered_rail');
      grid[4][4] = makeCell('stone', 'powered_rail');
      grid[4][5] = makeCell('stone', 'powered_rail');
      grid[4][6] = makeCell('stone', 'note_block');
      break;
    }

    case 'observer_sculk_contraption': {
      // Top: Sculk Sensor -> Wire -> Dispenser & Target Block -> Wire -> Lamp
      grid[1][1] = makeCell('stone', 'sculk_sensor', { active: true });
      grid[1][2] = makeCell('stone', 'wire');
      grid[1][3] = makeCell('stone', 'wire');
      grid[1][4] = makeCell('stone', 'dispenser', { dir: 'E' });
      grid[1][6] = makeCell('stone', 'target_block', { active: true });
      grid[1][7] = makeCell('stone', 'wire');
      grid[1][8] = makeCell('stone', 'lamp');
      // Bottom: Chest (fill 11) -> Comparator -> Wire -> Dropper & Observer -> Piston
      grid[4][1] = makeCell('wood', 'chest', { containerFill: 11 });
      grid[4][2] = makeCell('stone', 'comparator', { dir: 'E' });
      grid[4][3] = makeCell('stone', 'wire');
      grid[4][4] = makeCell('stone', 'dropper', { dir: 'E' });
      grid[4][6] = makeCell('stone', 'observer', { active: true, dir: 'E' });
      grid[4][7] = makeCell('stone', 'wire');
      grid[4][8] = makeCell('stone', 'piston', { dir: 'E' });
      break;
    }
  }

  return { presetId, rows, cols, skyLight, grid };
}

function isCellWireLike(cell: RedstoneCell): boolean {
  return cell.top === 'wire' || Boolean(cell.overheadWire);
}

function isCellUnsupported(cell: RedstoneCell): boolean {
  return cell.base === 'air' && cell.top !== 'none' && cell.top !== 'redstone_block' && cell.top !== 'slime';
}

function isEdgeCutBetween(
  grid: RedstoneCell[][],
  r1: number,
  c1: number,
  r2: number,
  c2: number
): boolean {
  const cA = grid[r1][c1];
  const cB = grid[r2][c2];
  const eA = cA.elevation ?? 0;
  const eB = cB.elevation ?? 0;
  if (Math.abs(eA - eB) > 1) return true;
  if (eB === eA + 1) {
    const ceil = cA.ceilingBlock ?? 'none';
    if (ceil === 'stone' || ceil === 'wood' || ceil === 'slime') return true;
  }
  if (eA === eB + 1) {
    const ceil = cB.ceilingBlock ?? 'none';
    if (ceil === 'stone' || ceil === 'wood' || ceil === 'slime') return true;
  }
  return false;
}

function doesNeighborPullWire(
  grid: RedstoneCell[][],
  r: number,
  c: number,
  dir: CardinalDir
): { pulls: boolean; cut: boolean } {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const [dr, dc] = dirToDelta(dir);
  const nr = r + dr;
  const nc = c + dc;
  if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return { pulls: false, cut: false };
  const nb = grid[nr][nc];
  if (isCellUnsupported(nb)) return { pulls: false, cut: false };

  const cur = grid[r][c];
  const eCur = cur.elevation ?? 0;
  const eNb = nb.elevation ?? 0;
  if (Math.abs(eCur - eNb) > 1) return { pulls: false, cut: false };

  const cut = isEdgeCutBetween(grid, r, c, nr, nc);
  if (cut) {
    return { pulls: false, cut: isCellWireLike(nb) };
  }

  if (isCellWireLike(nb)) return { pulls: true, cut: false };

  // Power sources and target block always connect visually/electrically to adjacent dust
  if (
    eCur === eNb &&
    (nb.top === 'lever' ||
      nb.top === 'pressure_plate' ||
      nb.top === 'button' ||
      nb.top === 'redstone_torch' ||
      nb.top === 'redstone_block' ||
      nb.top === 'daylight_detector' ||
      nb.top === 'sculk_sensor' ||
      nb.top === 'target_block' ||
      (nb.lecternSignal ?? 0) > 0)
  ) {
    return { pulls: true, cut: false };
  }

  // Observer only connects from its output back face
  if (eCur === eNb && nb.top === 'observer') {
    const [fdr, fdc] = dirToDelta(nb.dir);
    return { pulls: nr + fdr === r && nc + fdc === c, cut: false };
  }

  // Repeaters and comparators only pull dust along their front-back axis!
  if (eCur === eNb && (nb.top === 'repeater' || nb.top === 'comparator')) {
    return { pulls: nb.dir === dir || nb.dir === oppositeDir(dir), cut: false };
  }

  return { pulls: false, cut: false };
}

export function computeWireConnections(
  grid: RedstoneCell[][],
  r: number,
  c: number
): WireRoutingInfo {
  const cell = grid[r]?.[c];
  if (!cell || !isCellWireLike(cell) || isCellUnsupported(cell)) {
    return { N: false, E: false, S: false, W: false, shape: 'none', cutDirs: [] };
  }

  const dirs: CardinalDir[] = ['N', 'E', 'S', 'W'];
  const raw: Record<CardinalDir, boolean> = { N: false, E: false, S: false, W: false };
  const cutDirs: CardinalDir[] = [];

  for (const d of dirs) {
    const res = doesNeighborPullWire(grid, r, c, d);
    raw[d] = res.pulls;
    if (res.cut) cutDirs.push(d);
  }

  const activeDirs = dirs.filter((d) => raw[d]);
  if (activeDirs.length === 0) {
    // Quirk 1: Single isolated dot of dust renders as a dot AND connects electrically on all 4 sides!
    return { N: true, E: true, S: true, W: true, shape: 'dot', cutDirs };
  }

  if (activeDirs.length === 1) {
    // Only 1 side connects -> wire runs straight through to the opposite side (e.g. head-on into a Lamp!)
    const d = activeDirs[0];
    const opp = oppositeDir(d);
    const out: Record<CardinalDir, boolean> = { N: false, E: false, S: false, W: false };
    out[d] = true;
    out[opp] = true;
    const shape: WireShapeKind = d === 'N' || d === 'S' ? 'line_ns' : 'line_ew';
    return { ...out, shape, cutDirs };
  }

  // 2+ adjacent redstone neighbors -> Quirks 2, 3, 4: connects only to pulled redstone neighbors!
  let shape: WireShapeKind = 'corner';
  if (activeDirs.length === 4) {
    shape = 'cross';
  } else if (activeDirs.length === 3) {
    shape = 't_junction';
  } else if (raw.N && raw.S) {
    shape = 'line_ns';
  } else if (raw.E && raw.W) {
    shape = 'line_ew';
  }

  return {
    N: raw.N,
    E: raw.E,
    S: raw.S,
    W: raw.W,
    shape,
    cutDirs,
  };
}

export function simulateRedstoneCircuit(state: RedstoneCircuitState): RedstoneSimulationResult {
  const { rows, cols, skyLight, grid } = state;

  const wirePower: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  const strongCharged: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  const weakCharged: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  // Charge held by the supporting OCB base block directly underneath a non-'none' top component (at height = elevation)
  const baseStrongCharged: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  const baseWeakCharged: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  const torchLit: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const unsupported: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const wireConns: WireRoutingInfo[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => computeWireConnections(grid, r, c))
  );

  const inBounds = (r: number, c: number) => r >= 0 && r < rows && c >= 0 && c < cols;
  const isChargeableSameElevCell = (cell: RedstoneCell): boolean =>
    (cell.top === 'none' && !cell.overheadWire && isOpaqueCubicBlock(cell.base)) ||
    cell.top === 'lamp';
  const isSourceBlock = (t: TopComponentType): boolean =>
    t === 'lever' || t === 'pressure_plate' || t === 'button' || t === 'redstone_torch';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (isCellUnsupported(cell)) {
        unsupported[r][c] = true;
      }
      if (cell.top === 'redstone_torch' && !unsupported[r][c]) {
        torchLit[r][c] = true;
      }
    }
  }

  const getDirectSourcePower = (r: number, c: number): number => {
    if (unsupported[r][c]) return 0;
    const cell = grid[r][c];
    switch (cell.top) {
      case 'lever':
      case 'pressure_plate':
      case 'button':
      case 'observer':
      case 'sculk_sensor':
      case 'target_block':
        return cell.active ? 15 : 0;
      case 'redstone_block':
        return 15;
      case 'daylight_detector': {
        const clampedSky = Math.max(0, Math.min(15, Math.round(skyLight)));
        return cell.inverted ? Math.max(0, 15 - clampedSky) : clampedSky;
      }
      case 'redstone_torch':
        return torchLit[r][c] ? 15 : 0;
      default:
        return Math.max(0, Math.min(15, Math.round(cell.lecternSignal ?? 0)));
    }
  };

  const CARDINALS: CardinalDir[] = ['N', 'E', 'S', 'W'];

  // Iterative solver with inverter stabilization passes
  for (let outer = 0; outer < 3; outer++) {
    for (let r = 0; r < rows; r++) {
      wirePower[r].fill(0);
      strongCharged[r].fill(0);
      weakCharged[r].fill(0);
      baseStrongCharged[r].fill(0);
      baseWeakCharged[r].fill(0);
    }

    // Seed direct power sources & latched repeaters + Strongly Charged Blocks
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        const eCur = cell.elevation ?? 0;
        const srcPwr = getDirectSourcePower(r, c);
        if (srcPwr > 0) {
          wirePower[r][c] = Math.max(wirePower[r][c], srcPwr);
          if (isSourceBlock(cell.top)) {
            // Active non-cubic power sources are strongly charged themselves
            if (cell.top !== 'redstone_torch') {
              strongCharged[r][c] = Math.max(strongCharged[r][c], srcPwr);
            }
            // Strongly charge supporting OCB directly underneath lever/pressure_plate/button
            if (cell.top !== 'redstone_torch' && isOpaqueCubicBlock(cell.base)) {
              baseStrongCharged[r][c] = Math.max(baseStrongCharged[r][c], srcPwr);
            }
            // Also strongly charge attached wall/lamp OCB in cell.dir (same elevation)
            if (cell.top !== 'pressure_plate') {
              const [dr, dc] = dirToDelta(cell.dir);
              const nr = r + dr;
              const nc = c + dc;
              if (
                inBounds(nr, nc) &&
                !unsupported[nr][nc] &&
                (grid[nr][nc].elevation ?? 0) === eCur &&
                isChargeableSameElevCell(grid[nr][nc])
              ) {
                strongCharged[nr][nc] = Math.max(strongCharged[nr][nc], srcPwr);
              }
            }
          }
        }
        if (cell.top === 'repeater' && cell.latchedOn && !unsupported[r][c]) {
          wirePower[r][c] = 15;
        }
      }
    }

    // Propagate Wire (including staircases & overheadWire), Repeaters, Comparators, Charged Blocks (6-dir)
    for (let pass = 0; pass < 36; pass++) {
      let changed = false;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (unsupported[r][c]) continue;
          const cell = grid[r][c];
          const eCur = cell.elevation ?? 0;

          // 1A. Charge the supporting OCB base block (y = eCur) underneath top components & vertical inputs
          if (isOpaqueCubicBlock(cell.base)) {
            // Overhead wire / top wire sitting directly on this base OCB weakly charges the base OCB
            if (cell.top === 'wire' && wirePower[r][c] > baseWeakCharged[r][c]) {
              baseWeakCharged[r][c] = wirePower[r][c];
              changed = true;
            }
            // Adjacent neighbor at elevation = eCur - 1 pointing horizontally into this column's base block (y = eCur)
            for (const dir of CARDINALS) {
              const [dr, dc] = dirToDelta(dir);
              const pr = r + dr;
              const pc = c + dc;
              if (!inBounds(pr, pc) || unsupported[pr][pc]) continue;
              const neighbor = grid[pr][pc];
              const eNb = neighbor.elevation ?? 0;
              if (eNb === eCur - 1) {
                const opp = oppositeDir(dir);
                if (isCellWireLike(neighbor) && wirePower[pr][pc] > 0 && wireConns[pr][pc][opp]) {
                  if (wirePower[pr][pc] > baseWeakCharged[r][c]) {
                    baseWeakCharged[r][c] = wirePower[pr][pc];
                    changed = true;
                  }
                } else if (neighbor.top === 'repeater' || neighbor.top === 'comparator') {
                  const [fdr, fdc] = dirToDelta(neighbor.dir);
                  if (pr + fdr === r && pc + fdc === c && wirePower[pr][pc] > baseStrongCharged[r][c]) {
                    baseStrongCharged[r][c] = wirePower[pr][pc];
                    changed = true;
                  }
                } else if (
                  (neighbor.top === 'lever' || neighbor.top === 'button') &&
                  wirePower[pr][pc] > 0
                ) {
                  const [fdr, fdc] = dirToDelta(neighbor.dir);
                  if (pr + fdr === r && pc + fdc === c && wirePower[pr][pc] > baseStrongCharged[r][c]) {
                    baseStrongCharged[r][c] = wirePower[pr][pc];
                    changed = true;
                  }
                }
              }
            }
          }

          // 1B. Charged Block propagation (same elevation OCB `none` or `lamp`, plus vertical feed from base OCB below)
          if (isChargeableSameElevCell(cell)) {
            // If this cell is a Lamp sitting atop a charged OCB base block (y = eCur), wait:
            // ONLY wire/repeater/active source directly charging this Lamp makes the Lamp charged!
            // A merely charged base block beneath the Lamp powers/activates the Lamp without making the Lamp itself charged (no chaining!).
            if (cell.top === 'lamp' && cell.overheadWire && wirePower[r][c] > weakCharged[r][c]) {
              weakCharged[r][c] = wirePower[r][c];
              changed = true;
            }

            for (const dir of CARDINALS) {
              const [dr, dc] = dirToDelta(dir);
              const pr = r + dr;
              const pc = c + dc;
              if (!inBounds(pr, pc) || unsupported[pr][pc]) continue;
              const neighbor = grid[pr][pc];
              const eNb = neighbor.elevation ?? 0;

              if (eNb === eCur) {
                if (isCellWireLike(neighbor) && wirePower[pr][pc] > 0) {
                  const opp = oppositeDir(dir);
                  if (wireConns[pr][pc][opp] && wirePower[pr][pc] > weakCharged[r][c]) {
                    weakCharged[r][c] = wirePower[pr][pc];
                    changed = true;
                  }
                } else if (neighbor.top === 'repeater' || neighbor.top === 'comparator') {
                  const [fdr, fdc] = dirToDelta(neighbor.dir);
                  if (pr + fdr === r && pc + fdc === c && wirePower[pr][pc] > 0) {
                    if (wirePower[pr][pc] > strongCharged[r][c]) {
                      strongCharged[r][c] = wirePower[pr][pc];
                      changed = true;
                    }
                  }
                }
              }
            }

            if (cell.top === 'none') {
              if (baseStrongCharged[r][c] > strongCharged[r][c]) {
                strongCharged[r][c] = baseStrongCharged[r][c];
                changed = true;
              }
              if (baseWeakCharged[r][c] > weakCharged[r][c]) {
                weakCharged[r][c] = baseWeakCharged[r][c];
                changed = true;
              }
            }
          }

          // 2. Wire propagation (ground wire OR overheadWire on top of mechanisms + vertical above/below strongly-charged OCBs)
          if (isCellWireLike(cell)) {
            // Wire sitting directly atop a STRONGLY-charged OCB base (y = eCur) receives strong charge upward!
            if (baseStrongCharged[r][c] > wirePower[r][c]) {
              wirePower[r][c] = baseStrongCharged[r][c];
              changed = true;
            }

            const myConn = wireConns[r][c];
            for (const dir of CARDINALS) {
              const [dr, dc] = dirToDelta(dir);
              const pr = r + dr;
              const pc = c + dc;
              if (!inBounds(pr, pc) || unsupported[pr][pc]) continue;
              const neighbor = grid[pr][pc];
              const eNb = neighbor.elevation ?? 0;
              if (Math.abs(eCur - eNb) > 1) continue;

              // Wire adjacent at eNb === eCur + 1 (touching neighbor's y = eCur + 1 base OCB block horizontally!):
              // Strongly-charged base OCBs (e.g. under an active lever or fed by a repeater at y=eCur+1) power adjacent wire!
              // Weakly-charged base OCBs do NOT power adjacent wire!
              if (eNb === eCur + 1 && isOpaqueCubicBlock(neighbor.base)) {
                const nbBaseStrong =
                  neighbor.top === 'none' ? strongCharged[pr][pc] : baseStrongCharged[pr][pc];
                if (nbBaseStrong > wirePower[r][c]) {
                  wirePower[r][c] = nbBaseStrong;
                  changed = true;
                }
              }

              if (!myConn[dir]) continue;

              let incoming = 0;
              if (isCellWireLike(neighbor)) {
                const opp = oppositeDir(dir);
                if (!isEdgeCutBetween(grid, r, c, pr, pc) && wireConns[pr][pc][opp]) {
                  incoming = Math.max(0, wirePower[pr][pc] - 1);
                }
              } else if (
                eNb === eCur &&
                (neighbor.top === 'lever' ||
                  neighbor.top === 'pressure_plate' ||
                  neighbor.top === 'button' ||
                  neighbor.top === 'redstone_torch' ||
                  neighbor.top === 'redstone_block' ||
                  neighbor.top === 'daylight_detector' ||
                  neighbor.top === 'sculk_sensor' ||
                  neighbor.top === 'target_block')
              ) {
                incoming = wirePower[pr][pc];
              } else if (eNb === eCur && neighbor.top === 'observer') {
                const [fdr, fdc] = dirToDelta(neighbor.dir);
                if (pr + fdr === r && pc + fdc === c) {
                  incoming = wirePower[pr][pc];
                }
              } else if (eNb === eCur && (neighbor.lecternSignal ?? 0) > 0) {
                incoming = wirePower[pr][pc];
              } else if (
                eNb === eCur &&
                isChargeableSameElevCell(neighbor) &&
                strongCharged[pr][pc] > 0
              ) {
                // Only STRONGLY-charged OCBs can power adjacent wire; weakly-charged OCBs cannot!
                incoming = strongCharged[pr][pc];
              } else if (eNb === eCur && (neighbor.top === 'repeater' || neighbor.top === 'comparator')) {
                const [fdr, fdc] = dirToDelta(neighbor.dir);
                if (pr + fdr === r && pc + fdc === c) {
                  incoming = wirePower[pr][pc];
                }
              }

              if (incoming > wirePower[r][c]) {
                wirePower[r][c] = incoming;
                changed = true;
              }
            }
          }

          // 3. Repeater propagation (1-way diode: reads Weak or Strong charged blocks at back, above/below, boosts to 15)
          if (cell.top === 'repeater') {
            const [bdr, bdc] = dirToDelta(oppositeDir(cell.dir));
            const br = r + bdr;
            const bc = c + bdc;
            let nextOut = cell.latchedOn ? 15 : 0;
            // Repeater sitting atop a charged OCB base receives power from below!
            if (Math.max(baseStrongCharged[r][c], baseWeakCharged[r][c]) > 0) {
              nextOut = 15;
            }
            if (inBounds(br, bc) && !unsupported[br][bc]) {
              const rearCell = grid[br][bc];
              const eNb = rearCell.elevation ?? 0;
              if (eNb === eCur) {
                const rearDirect =
                  !isCellWireLike(rearCell) || wireConns[br][bc][cell.dir]
                    ? wirePower[br][bc]
                    : 0;
                const inPwr = Math.max(rearDirect, strongCharged[br][bc], weakCharged[br][bc]);
                if (inPwr > 0) nextOut = 15;
              } else if (eNb === eCur + 1 && isOpaqueCubicBlock(rearCell.base)) {
                const nbBase = Math.max(
                  strongCharged[br][bc],
                  weakCharged[br][bc],
                  baseStrongCharged[br][bc],
                  baseWeakCharged[br][bc]
                );
                if (nbBase > 0) nextOut = 15;
              }
            }
            if (nextOut > wirePower[r][c]) {
              wirePower[r][c] = nextOut;
              changed = true;
            }
          }

          // 4. Comparator propagation (Compare or Subtract, including Chest Container fill & Weak/Strong charged blocks)
          if (cell.top === 'comparator') {
            const [bdr, bdc] = dirToDelta(oppositeDir(cell.dir));
            const br = r + bdr;
            const bc = c + bdc;
            let rearPwr = Math.max(baseStrongCharged[r][c], baseWeakCharged[r][c]);
            if (inBounds(br, bc) && !unsupported[br][bc]) {
              const rearCell = grid[br][bc];
              const eNb = rearCell.elevation ?? 0;
              if (eNb === eCur) {
                if (rearCell.top === 'chest') {
                  rearPwr = Math.max(rearPwr, Math.max(0, Math.min(15, Math.round(rearCell.containerFill ?? 11))));
                } else {
                  const rearWireOk = !isCellWireLike(rearCell) || wireConns[br][bc][cell.dir];
                  rearPwr = Math.max(
                    rearPwr,
                    rearWireOk ? wirePower[br][bc] : 0,
                    strongCharged[br][bc],
                    weakCharged[br][bc]
                  );
                }
              } else if (eNb === eCur + 1 && isOpaqueCubicBlock(rearCell.base)) {
                rearPwr = Math.max(
                  rearPwr,
                  strongCharged[br][bc],
                  weakCharged[br][bc],
                  baseStrongCharged[br][bc],
                  baseWeakCharged[br][bc]
                );
              }
            }
            const sideDirs: CardinalDir[] =
              cell.dir === 'E' || cell.dir === 'W' ? ['N', 'S'] : ['W', 'E'];
            let maxSide = 0;
            for (const sdir of sideDirs) {
              const [sdr, sdc] = dirToDelta(sdir);
              const sr = r + sdr;
              const sc = c + sdc;
              if (inBounds(sr, sc) && !unsupported[sr][sc] && (grid[sr][sc].elevation ?? 0) === eCur) {
                const sCell = grid[sr][sc];
                const sWireOk = !isCellWireLike(sCell) || wireConns[sr][sc][oppositeDir(sdir)];
                maxSide = Math.max(
                  maxSide,
                  sWireOk ? wirePower[sr][sc] : 0,
                  strongCharged[sr][sc],
                  weakCharged[sr][sc]
                );
              }
            }
            const nextOut = cell.comparatorSubtract
              ? Math.max(0, rearPwr - maxSide)
              : rearPwr >= maxSide
                ? rearPwr
                : 0;
            if (nextOut !== wirePower[r][c]) {
              wirePower[r][c] = nextOut;
              changed = true;
            }
          }
        }
      }
      if (!changed) break;
    }

    // Update Redstone Torch inversion from their input side (-dir) or charged base below
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].top === 'redstone_torch' && !unsupported[r][c]) {
          const eCur = grid[r][c].elevation ?? 0;
          const [bdr, bdc] = dirToDelta(oppositeDir(grid[r][c].dir));
          const br = r + bdr;
          const bc = c + bdc;
          let inputPwr = Math.max(baseStrongCharged[r][c], baseWeakCharged[r][c]);
          if (inBounds(br, bc)) {
            const eNb = grid[br][bc].elevation ?? 0;
            if (eNb === eCur) {
              inputPwr = Math.max(
                inputPwr,
                wirePower[br][bc],
                strongCharged[br][bc],
                weakCharged[br][bc]
              );
            } else if (eNb === eCur + 1 && isOpaqueCubicBlock(grid[br][bc].base)) {
              inputPwr = Math.max(
                inputPwr,
                strongCharged[br][bc],
                weakCharged[br][bc],
                baseStrongCharged[br][bc],
                baseWeakCharged[br][bc]
              );
            }
          }
          torchLit[r][c] = inputPwr === 0;
        }
      }
    }
  }

  // Detect Repeater Feedback Loops (a repeater whose output signal can walk forward back to its own input)
  const feedbackLoopGrid: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const traceRepeaterEdges = (r: number, c: number): [number, number][] => {
    const out: [number, number][] = [];
    const cell = grid[r][c];
    const eCur = cell.elevation ?? 0;
    if (cell.top === 'repeater' || cell.top === 'comparator') {
      const [fdr, fdc] = dirToDelta(cell.dir);
      const nr = r + fdr;
      const nc = c + fdc;
      if (inBounds(nr, nc) && !unsupported[nr][nc] && (grid[nr][nc].elevation ?? 0) === eCur) {
        out.push([nr, nc]);
      }
    } else if (isCellWireLike(cell)) {
      const conn = wireConns[r][c];
      for (const d of CARDINALS) {
        if (!conn[d]) continue;
        const [dr, dc] = dirToDelta(d);
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc) || unsupported[nr][nc]) continue;
        const nb = grid[nr][nc];
        if (isCellWireLike(nb)) {
          if (!isEdgeCutBetween(grid, r, c, nr, nc)) out.push([nr, nc]);
        } else if ((nb.top === 'repeater' || nb.top === 'comparator') && (nb.elevation ?? 0) === eCur) {
          if (nb.dir === d) out.push([nr, nc]); // entering repeater back
        }
      }
    } else if (cell.top === 'none' && isOpaqueCubicBlock(cell.base)) {
      for (const d of CARDINALS) {
        const [dr, dc] = dirToDelta(d);
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc) || (grid[nr][nc].elevation ?? 0) !== eCur) continue;
        const nb = grid[nr][nc];
        if (isCellWireLike(nb) || (nb.top === 'repeater' && nb.dir === d)) {
          out.push([nr, nc]);
        }
      }
    }
    return out;
  };

  let feedbackLoopDetected = false;
  for (let sr = 0; sr < rows; sr++) {
    for (let sc = 0; sc < cols; sc++) {
      if (grid[sr][sc].top !== 'repeater' || unsupported[sr][sc]) continue;
      const visited = new Set<string>();
      const [fdr, fdc] = dirToDelta(grid[sr][sc].dir);
      const startR = sr + fdr;
      const startC = sc + fdc;
      if (!inBounds(startR, startC) || (grid[startR][startC].elevation ?? 0) !== (grid[sr][sc].elevation ?? 0)) {
        continue;
      }
      const queue: [number, number][] = [[startR, startC]];
      while (queue.length > 0) {
        const [cr, cc] = queue.shift()!;
        if (cr === sr && cc === sc) {
          feedbackLoopGrid[sr][sc] = true;
          feedbackLoopDetected = true;
          break;
        }
        const key = `${cr},${cc}`;
        if (visited.has(key)) continue;
        visited.add(key);
        for (const nxt of traceRepeaterEdges(cr, cc)) {
          queue.push(nxt);
        }
      }
    }
  }

  const chargedPower: number[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => Math.max(strongCharged[r][c], weakCharged[r][c]))
  );
  const baseChargedPower: number[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => Math.max(baseStrongCharged[r][c], baseWeakCharged[r][c]))
  );

  // Evaluate Mechanisms & Dynamic outcomes (checking all 6 directions: NSEW + base below + overhead wire above)
  const cells: SimulatedCellState[][] = [];
  let poweredWireCount = 0;
  let chargedBlockCount = 0;
  let weakChargedCount = 0;
  let strongChargedCount = 0;
  const activeMechanisms: string[] = [];
  const circuitBrokenHints: string[] = [];
  let minecartActive = false;

  const isMechanism = (t: TopComponentType) =>
    t === 'lamp' ||
    t === 'door' ||
    t === 'iron_door' ||
    t === 'trapdoor' ||
    t === 'fence_gate' ||
    t === 'bell' ||
    t === 'hopper' ||
    t === 'dispenser' ||
    t === 'dropper' ||
    t === 'piston' ||
    t === 'sticky_piston' ||
    t === 'tnt' ||
    t === 'note_block' ||
    t === 'powered_rail' ||
    t === 'rail' ||
    t === 'activator_rail' ||
    t === 'command_block';

  const isPistonImmovableTop = (t: TopComponentType) =>
    t === 'hopper' || t === 'dispenser' || t === 'dropper' || t === 'chest' || t === 'command_block';

  const mechanismActiveGrid: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const qcPoweredGrid: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const pistonPushCountGrid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  const slimePushedCols: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  const allowJavaQc = state.enableJavaQuasiConnectivity !== false;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      const eCur = cell.elevation ?? 0;

      if (unsupported[r][c]) {
        circuitBrokenHints.push(
          `(${r},${c}) ${cell.top} has no structural block underneath — power cannot pass!`
        );
      }
      if (feedbackLoopGrid[r][c]) {
        circuitBrokenHints.push(
          `(${r},${c}) Repeater feedback loop — output feeds back into input!`
        );
      }
      if (wireConns[r][c].cutDirs.length > 0) {
        circuitBrokenHints.push(
          `(${r},${c}) Solid block above cuts redstone staircase wire toward ${wireConns[r][c].cutDirs.join(', ')}!`
        );
      }
      if (!isOpaqueCubicBlock(cell.base) && cell.base !== 'air' && cell.top === 'none' && !cell.overheadWire) {
        for (const dir of CARDINALS) {
          const [dr, dc] = dirToDelta(dir);
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && wirePower[nr][nc] > 0) {
            circuitBrokenHints.push(
              `(${r},${c}) ${cell.base.toUpperCase()} is a Non-OCB and cannot become a Charged Block.`
            );
            break;
          }
        }
      }
      if (isCellWireLike(cell) && wirePower[r][c] > 0) poweredWireCount++;
      const effectiveStrong = strongCharged[r][c] > 0 || (cell.top !== 'none' && baseStrongCharged[r][c] > 0);
      const effectiveWeak = !effectiveStrong && (weakCharged[r][c] > 0 || (cell.top !== 'none' && baseWeakCharged[r][c] > 0));
      if (effectiveStrong) {
        chargedBlockCount++;
        strongChargedCount++;
      } else if (effectiveWeak) {
        chargedBlockCount++;
        weakChargedCount++;
      }

      if (!unsupported[r][c] && isMechanism(cell.top)) {
        const isPiston = cell.top === 'piston' || cell.top === 'sticky_piston';
        // 1. Overhead wire across top OR charged OCB base block directly underneath powers mechanism!
        let powered =
          Boolean(cell.overheadWire && wirePower[r][c] > 0) || baseChargedPower[r][c] > 0;

        if (!powered) {
          for (const dir of CARDINALS) {
            const [dr, dc] = dirToDelta(dir);
            const nr = r + dr;
            const nc = c + dc;
            if (!inBounds(nr, nc) || unsupported[nr][nc]) continue;
            const neighbor = grid[nr][nc];
            const eNb = neighbor.elevation ?? 0;

            // Pistons cannot be powered from their extending front face (cell.dir) at the same elevation
            if (isPiston && dir === cell.dir && eNb === eCur) {
              continue;
            }

            if (eNb === eCur) {
              if (neighbor.top === 'repeater' || neighbor.top === 'comparator') {
                const [fdr, fdc] = dirToDelta(neighbor.dir);
                if (nr + fdr === r && nc + fdc === c && wirePower[nr][nc] > 0) {
                  powered = true;
                }
              } else if (isCellWireLike(neighbor)) {
                // Route wire INTO base (must point head-on toward mechanism — running alongside does NOT power!)
                const fromNbToMech = oppositeDir(dir);
                if (wirePower[nr][nc] > 0 && wireConns[nr][nc][fromNbToMech]) {
                  powered = true;
                }
              } else if (wirePower[nr][nc] > 0 || chargedPower[nr][nc] > 0) {
                powered = true;
              }
            } else if (
              eNb === eCur + 1 &&
              isOpaqueCubicBlock(neighbor.base) &&
              !(isPiston || cell.top === 'dispenser' || cell.top === 'dropper')
            ) {
              if (
                chargedPower[nr][nc] > 0 ||
                baseChargedPower[nr][nc] > 0
              ) {
                powered = true;
              }
            }
          }
        }

        // 2. Java Edition Quasi-Connectivity: Pistons, Droppers, Dispensers check space 1 block diagonally above
        if (
          !powered &&
          allowJavaQc &&
          (isPiston || cell.top === 'dispenser' || cell.top === 'dropper')
        ) {
          for (const dir of CARDINALS) {
            const [dr, dc] = dirToDelta(dir);
            const nr = r + dr;
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const neighbor = grid[nr][nc];
            const eNb = neighbor.elevation ?? 0;
            if (eNb === eCur + 1) {
              const qcEnergy =
                wirePower[nr][nc] > 0 ||
                chargedPower[nr][nc] > 0 ||
                baseChargedPower[nr][nc] > 0 ||
                neighbor.top === 'redstone_block' ||
                ((neighbor.top === 'lever' || neighbor.top === 'button' || neighbor.top === 'pressure_plate') &&
                  neighbor.active);
              if (qcEnergy) {
                powered = true;
                qcPoweredGrid[r][c] = true;
                break;
              }
            }
          }
        }

        // 3. Enforce 12-block Piston push limit and immovable blocks along push axis
        if (isPiston && powered) {
          const [fdr, fdc] = dirToDelta(cell.dir);
          let pushCount = 0;
          let stalled = false;
          for (let step = 1; step <= 13; step++) {
            const sr = r + fdr * step;
            const sc = c + fdc * step;
            if (!inBounds(sr, sc)) break;
            const ahead = grid[sr][sc];
            const aheadElev = ahead.elevation ?? 0;
            if (ahead.top === 'none' && aheadElev <= eCur) {
              break;
            }
            if (isPistonImmovableTop(ahead.top)) {
              stalled = true;
              circuitBrokenHints.push(
                `(${r},${c}) Piston blocked by immovable ${ahead.top} at (${sr},${sc}).`
              );
              break;
            }
            pushCount++;
            if (pushCount > 12) {
              stalled = true;
              circuitBrokenHints.push(
                `(${r},${c}) Piston push limit exceeded (13+ blocks > max 12).`
              );
              break;
            }
          }
          pistonPushCountGrid[r][c] = pushCount;
          if (stalled) {
            powered = false;
          }
        }

        mechanismActiveGrid[r][c] = powered;
      }
    }
  }

  // Spread powered & activator rail energy across contiguous same-type rails (up to 8 rails each side)
  for (let pass = 0; pass < 8; pass++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const railType = grid[r][c].top;
        if (
          (railType === 'powered_rail' || railType === 'activator_rail') &&
          !mechanismActiveGrid[r][c] &&
          !unsupported[r][c]
        ) {
          for (const dir of CARDINALS) {
            const [dr, dc] = dirToDelta(dir);
            const nr = r + dr;
            const nc = c + dc;
            if (inBounds(nr, nc) && grid[nr][nc].top === railType && mechanismActiveGrid[nr][nc]) {
              mechanismActiveGrid[r][c] = true;
            }
          }
        }
      }
    }
  }

  // Track dynamic slime pushes & active mechanisms
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      const mechOn = cell.top === 'hopper' ? !mechanismActiveGrid[r][c] : mechanismActiveGrid[r][c];
      if (mechOn) {
        activeMechanisms.push(`${cell.top}@(${r},${c})`);
        if (cell.top === 'powered_rail') minecartActive = true;
        if ((cell.top === 'piston' || cell.top === 'sticky_piston') && mechanismActiveGrid[r][c]) {
          const [fdr, fdc] = dirToDelta(cell.dir);
          const sr = r + fdr;
          const sc = c + fdc;
          if (inBounds(sr, sc) && grid[sr][sc].top === 'slime') {
            slimePushedCols[sr][sc] = fdc;
          }
        }
      }
    }
  }

  for (let r = 0; r < rows; r++) {
    const rowCells: SimulatedCellState[] = [];
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      const cs: ChargeStrength =
        strongCharged[r][c] > 0 ? 'strong' : weakCharged[r][c] > 0 ? 'weak' : 'none';
      const bcs: ChargeStrength =
        baseStrongCharged[r][c] > 0 ? 'strong' : baseWeakCharged[r][c] > 0 ? 'weak' : 'none';
      const isMech = isMechanism(cell.top);
      const isSrc = isSourceBlock(cell.top) || cell.top === 'redstone_block' || cell.top === 'observer' || cell.top === 'sculk_sensor' || cell.top === 'target_block' || cell.top === 'daylight_detector';
      const powered =
        isMech
          ? mechanismActiveGrid[r][c]
          : cs !== 'none' || bcs !== 'none' || wirePower[r][c] > 0;
      const hopperActive = cell.top === 'hopper' ? !unsupported[r][c] && !mechanismActiveGrid[r][c] : false;
      const activated = isMech
        ? cell.top === 'hopper'
          ? hopperActive
          : mechanismActiveGrid[r][c]
        : cell.top === 'redstone_torch'
          ? torchLit[r][c]
          : isSrc
            ? wirePower[r][c] > 0
            : (cell.top === 'repeater' || cell.top === 'comparator') && wirePower[r][c] > 0;

      rowCells.push({
        row: r,
        col: c,
        base: cell.base,
        top: cell.top,
        dir: cell.dir,
        active: cell.active,
        inverted: Boolean(cell.inverted),
        elevation: cell.elevation ?? 0,
        ceilingBlock: cell.ceilingBlock ?? 'none',
        overheadWire: Boolean(cell.overheadWire),
        wirePower: wirePower[r][c],
        chargedBlock: chargedPower[r][c] > 0,
        chargedPower: chargedPower[r][c],
        chargeStrength: cs,
        baseChargedStrength: bcs,
        baseChargedPower: baseChargedPower[r][c],
        isPowered: powered,
        isActivated: activated,
        quasiConnectivityPowered: qcPoweredGrid[r][c] || undefined,
        pistonPushCount: pistonPushCountGrid[r][c] || undefined,
        isOCB: isOpaqueCubicBlock(cell.base) || cell.top === 'lamp',
        torchLit: torchLit[r][c],
        mechanismActive: cell.top === 'hopper' ? hopperActive : mechanismActiveGrid[r][c],
        unsupportedWarning: unsupported[r][c],
        pushedOffsetCol: slimePushedCols[r][c],
        repeaterDelay: cell.repeaterDelay ?? 1,
        containerFill: cell.containerFill ?? 11,
        wireConnections: wireConns[r][c],
        feedbackLoop: feedbackLoopGrid[r][c],
      });
    }
    cells.push(rowCells);
  }

  return {
    cells,
    poweredWireCount,
    chargedBlockCount,
    weakChargedCount,
    strongChargedCount,
    activeMechanisms,
    circuitBrokenHints,
    minecartActive,
    feedbackLoopDetected,
    noteTriggers: [],
  };
}

export function simulatedGridToColorMatrix(sim: RedstoneSimulationResult): string[][] {
  return sim.cells.map((row) =>
    row.map((c) => {
      if (c.top === 'lamp') return c.mechanismActive ? '#fde047' : '#451a03';
      if (c.top === 'door') return c.mechanismActive ? '#38bdf8' : '#78350f';
      if (c.top === 'iron_door') return c.mechanismActive ? '#f1f5f9' : '#94a3b8';
      if (c.top === 'trapdoor' || c.top === 'fence_gate') return c.mechanismActive ? '#f59e0b' : '#78350f';
      if (c.top === 'bell') return c.mechanismActive ? '#fde047' : '#ca8a04';
      if (c.top === 'hopper') return c.isPowered ? '#dc2626' : '#64748b';
      if (c.top === 'dispenser') return c.mechanismActive ? '#f97316' : '#64748b';
      if (c.top === 'dropper') return c.mechanismActive ? '#38bdf8' : '#57534e';
      if (c.top === 'piston' || c.top === 'sticky_piston') return c.mechanismActive ? '#a3e635' : '#64748b';
      if (c.top === 'slime') return '#22c55e';
      if (c.top === 'chest') return '#b45309';
      if (c.top === 'tnt') return c.mechanismActive ? '#f87171' : '#b91c1c';
      if (c.top === 'powered_rail') return c.mechanismActive ? '#fbbf24' : '#52525b';
      if (c.top === 'rail') return c.mechanismActive ? '#e2e8f0' : '#71717a';
      if (c.top === 'activator_rail') return c.mechanismActive ? '#ef4444' : '#7f1d1d';
      if (c.top === 'command_block') return c.mechanismActive ? '#fb923c' : '#9a3412';
      if (c.top === 'lever' || c.top === 'pressure_plate' || c.top === 'button' || c.top === 'observer' || c.top === 'target_block') {
        return c.active ? '#ef4444' : '#475569';
      }
      if (c.top === 'sculk_sensor') return c.active ? '#06b6d4' : '#0e7490';
      if (c.top === 'redstone_torch') return c.torchLit ? '#ff453a' : '#3f1d1d';
      if (c.top === 'redstone_block') return '#dc2626';
      if (c.top === 'daylight_detector') return c.wirePower > 0 ? '#38bdf8' : '#1e3a8a';
      if (c.top === 'wire' || c.top === 'repeater' || c.top === 'comparator') {
        return c.wirePower > 0 ? '#ef4444' : '#3f3f46';
      }
      if (c.chargeStrength === 'strong') return '#4ade80';
      if (c.chargeStrength === 'weak') return '#15803d';
      if (c.chargedBlock) return '#f97316';
      if (c.base === 'glass') return '#0ea5e9';
      if (c.base === 'glowstone') return '#fbbf24';
      if (c.base === 'slime') return '#22c55e';
      if (c.base === 'leaves') return '#166534';
      if (c.base === 'ice') return '#7dd3fc';
      if (c.base === 'slab' || c.base === 'stairs') return '#64748b';
      if (c.base === 'air') return '#09090b';
      return '#1e293b';
    })
  );
}

export function classifyRedstoneTileRole(
  cell: SimulatedCellState,
  ore?: string
): { roleLabel: string; category: RedstoneComponentCategory; detail: string } {
  if (cell.unsupportedWarning) {
    return {
      roleLabel: 'Unsupported (Needs Block Below)',
      category: 'structural',
      detail: 'No solid structural surface beneath this component — circuit broken.',
    };
  }
  if (cell.wireConnections.cutDirs.length > 0) {
    return {
      roleLabel: 'Staircase Cut (Solid Block Above)',
      category: 'power_transmitter',
      detail: `Overhanging solid block cuts diagonal staircase wire toward ${cell.wireConnections.cutDirs.join(', ')}. Mine the top block!`,
    };
  }
  if (cell.feedbackLoop) {
    return {
      roleLabel: 'Feedback Loop Repeater',
      category: 'signal_manipulator',
      detail: 'Repeater output feeds back into its input — circuit stays latched until broken/rotated.',
    };
  }
  if (cell.overheadWire) {
    return {
      roleLabel: cell.mechanismActive ? 'Top-Wired Mechanism (ACTIVE)' : 'Top-Wired Mechanism',
      category: 'mechanism',
      detail: 'Redstone wire routed across the top face powers this block and carries signal onward.',
    };
  }
  if (ore === 'lectern') {
    return {
      roleLabel: cell.wirePower > 0 ? 'Power Source (Lectern Pulse)' : 'Power Source (Lectern)',
      category: 'power_source',
      detail: 'Turn a page ([E]) to emit a brief Redstone pulse or connect a Comparator.',
    };
  }
  if (ore === 'water') {
    return {
      roleLabel: 'Dynamic (Non-Redstone Water)',
      category: 'dynamic',
      detail: 'Dynamic fluid interacting with farms, diving, and redstone channels.',
    };
  }
  if (cell.top === 'wire') {
    const shapeHint =
      cell.wireConnections.shape === 'dot'
        ? 'Dot (=Cross)'
        : cell.wireConnections.shape.replace(/_/g, ' ');
    return {
      roleLabel: cell.wirePower > 0 ? `Wire (${shapeHint} ${cell.wirePower}/15)` : `Wire (${shapeHint})`,
      category: 'power_transmitter',
      detail: 'Decays -1 per block (max 15). Weakly charges adjacent/supporting OCBs — never strongly.',
    };
  }
  if (cell.top === 'repeater') {
    return {
      roleLabel: `Repeater ->${cell.dir} (${cell.repeaterDelay}t)`,
      category: 'signal_manipulator',
      detail: `1-way diode boosting Weak/Strong input to 15 & strongly charging OCB ahead. Press [R] to rotate.`,
    };
  }
  if (cell.top === 'comparator') {
    return {
      roleLabel: 'Signal Manipulator / Source',
      category: 'signal_manipulator',
      detail: 'Reads container fill or Weak/Strong charged blocks and strongly charges OCB ahead.',
    };
  }
  if (cell.top === 'redstone_torch') {
    return {
      roleLabel: 'Power Source / Manipulator (NOT)',
      category: 'signal_manipulator',
      detail: 'Constant source (15) that inverts OFF when its supporting block is weakly/strongly charged.',
    };
  }
  if (cell.top === 'target_block') {
    return {
      roleLabel: 'Power Source / Transmitter',
      category: 'power_source',
      detail: 'Emits signal on projectile hit and redirects adjacent redstone wire.',
    };
  }
  if (
    cell.top === 'lever' ||
    cell.top === 'pressure_plate' ||
    cell.top === 'button' ||
    cell.top === 'redstone_block' ||
    cell.top === 'daylight_detector' ||
    cell.top === 'observer' ||
    cell.top === 'sculk_sensor'
  ) {
    return {
      roleLabel:
        cell.active && (cell.top === 'lever' || cell.top === 'pressure_plate' || cell.top === 'button')
          ? 'Power Source (Self-Charged + Charges Host OCB)'
          : 'Power Source',
      category: 'power_source',
      detail: 'Generates power, acts as a strongly-charged block, and strongly charges its attached OCB.',
    };
  }
  if (cell.top === 'lamp') {
    const chargeTag =
      cell.chargeStrength === 'strong'
        ? 'STRONGLY CHARGED'
        : cell.chargeStrength === 'weak'
          ? 'WEAKLY CHARGED'
          : 'NOT CHARGED';
    return {
      roleLabel: cell.mechanismActive
        ? `Lamp (POWERED + ACTIVATED · ${chargeTag})`
        : 'Redstone Lamp (UNPOWERED)',
      category: 'mechanism',
      detail:
        cell.chargeStrength === 'strong'
          ? 'Powered + Activated + Strongly-Charged OCB: lights adjacent lamps AND adjacent redstone wire!'
          : cell.chargeStrength === 'weak'
            ? 'Powered + Activated + Weakly-Charged OCB: lights adjacent lamps/repeaters, NOT wire.'
            : cell.mechanismActive
              ? 'Powered + Activated (by a Charged Block) WITHOUT becoming Charged — next lamp stays OFF!'
              : 'Opaque Cubic mechanism: can be Powered, Activated, and Charged independently.',
    };
  }
  if (cell.top === 'hopper') {
    return {
      roleLabel: cell.isPowered ? 'Hopper (POWERED · LOCKED)' : 'Hopper (UNPOWERED · TRANSFERRING 2.5/s)',
      category: 'mechanism',
      detail: 'Inverted Redstone rule: active ONLY when unpowered. Pulls from above (including slabs) and pushes down/sideways (never up).',
    };
  }
  if (cell.top === 'bell') {
    return {
      roleLabel: cell.mechanismActive ? 'Village Bell (RINGING)' : 'Village Bell',
      category: 'mechanism',
      detail: 'Rings once per rising redstone edge or manual click, alerting villagers.',
    };
  }
  if (cell.top === 'iron_door') {
    return {
      roleLabel: cell.mechanismActive ? 'Iron Door (OPEN · REDSTONE ONLY)' : 'Iron Door (CLOSED · LOCKED)',
      category: 'mechanism',
      detail: 'Cannot be opened by hand — requires redstone power into top or bottom half.',
    };
  }
  if (cell.top === 'trapdoor' || cell.top === 'fence_gate') {
    return {
      roleLabel: cell.mechanismActive ? `${cell.top === 'trapdoor' ? 'Trapdoor' : 'Fence Gate'} (RISING EDGE OPEN)` : `${cell.top === 'trapdoor' ? 'Trapdoor' : 'Fence Gate'}`,
      category: 'mechanism',
      detail: 'Edge-triggered mechanism (opens on rising edge, closes on falling edge) and manually toggleable anytime.',
    };
  }
  if (cell.top === 'rail' || cell.top === 'activator_rail') {
    return {
      roleLabel: cell.top === 'activator_rail'
        ? (cell.mechanismActive ? 'Activator Rail (POWERED +/-8)' : 'Activator Rail')
        : (cell.mechanismActive ? 'Regular Rail (T-SWITCH FLIPPED)' : 'Regular Rail'),
      category: 'mechanism',
      detail: cell.top === 'activator_rail'
        ? 'Spreads power +/-8 rails; ignites TNT Minecarts (0 rail damage in Java) and disables Hopper Minecarts.'
        : 'T-junction curve flips to alternate branch when receiving redstone power.',
    };
  }
  if (cell.top === 'command_block') {
    return {
      roleLabel: cell.mechanismActive ? 'Command Block (EXECUTED)' : 'Command Block (Impulse/Chain/Repeat)',
      category: 'mechanism',
      detail: 'Creative/Adventure mechanism running commands on Impulse, Chain, or Repeating schedule.',
    };
  }
  if (
    cell.top === 'door' ||
    cell.top === 'dispenser' ||
    cell.top === 'dropper' ||
    cell.top === 'piston' ||
    cell.top === 'sticky_piston' ||
    cell.top === 'tnt' ||
    cell.top === 'note_block' ||
    cell.top === 'powered_rail'
  ) {
    const qcTag = cell.quasiConnectivityPowered ? ' · JAVA QC!' : '';
    return {
      roleLabel: cell.mechanismActive ? `Redstone Mechanism (POWERED + ACTIVATED${qcTag})` : 'Redstone Mechanism',
      category: 'mechanism',
      detail: cell.quasiConnectivityPowered
        ? 'Activated via Java Edition Quasi-Connectivity from 1 block diagonally above!'
        : 'Powered by wire head-on/overhead, repeater, active source, or any Charged Block (weak or strong). Note: Pistons cannot be powered from their front face and cap at 12 blocks.',
    };
  }
  if (cell.top === 'slime' || cell.top === 'chest') {
    return {
      roleLabel: 'Dynamic (Non-Redstone)',
      category: 'dynamic',
      detail: 'Movable slime or container chest read by redstone contraptions.',
    };
  }
  if (cell.chargedBlock) {
    const isStrong = cell.chargeStrength === 'strong';
    return {
      roleLabel: isStrong
        ? `Strongly-Charged Block (${cell.chargedPower}/15)`
        : `Weakly-Charged Block (${cell.chargedPower}/15)`,
      category: 'power_transmitter',
      detail: isStrong
        ? 'Charged by Repeater/Comparator/Lever: powers mechanisms, repeaters, AND wire in 6 directions (never other blocks).'
        : 'Charged by Redstone Wire: powers adjacent mechanisms & repeaters in 6 directions, NEVER wire or other blocks.',
    };
  }
  if (cell.base === 'glass') {
    return {
      roleLabel: 'Structural (Non-Conductive Glass · Non-OCB)',
      category: 'structural',
      detail: 'Transparent Non-OCB — cannot become a Charged Block or cut staircase wire.',
    };
  }
  if (cell.base === 'glowstone') {
    return {
      roleLabel: 'Glowstone (Transparent Rule · Non-OCB)',
      category: 'structural',
      detail: 'Looks opaque, yet functions as transparent — CANNOT become a Charged Block!',
    };
  }
  if (cell.base === 'leaves' || cell.base === 'ice' || cell.base === 'slab' || cell.base === 'stairs') {
    return {
      roleLabel: `${cell.base[0].toUpperCase() + cell.base.slice(1)} (Non-OCB)`,
      category: 'structural',
      detail: 'Transparent or non-cubic block — CANNOT carry block charge.',
    };
  }
  if (cell.base === 'slime') {
    return {
      roleLabel: 'Slime Block (Opaque Rule · OCB)',
      category: 'structural',
      detail: 'Looks translucent, yet acts as an Opaque Cubic Block (OCB) — CAN be weakly or strongly charged!',
    };
  }
  return {
    roleLabel: 'Structural OCB (Chargeable)',
    category: 'structural',
    detail: 'Opaque Cubic Block (Stone/Wood/Dirt/Slime): can be weakly charged (wire) or strongly charged (repeater/lever).',
  };
}

