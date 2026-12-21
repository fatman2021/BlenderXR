export type EntityKind =
  | 'player'
  | 'mob'
  | 'dropped_item'
  | 'lit_tnt'
  | 'minecart'
  | 'hopper_minecart'
  | 'tnt_minecart'
  | 'boat'
  | 'arrow';

export interface RedstoneEntity {
  id: string;
  kind: EntityKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  submergedInWater: boolean;
  fuseTicksRemaining?: number;
  hopperCartActive?: boolean;
  inventory?: Array<{ itemId: string; count: number }>;
}

export interface EntityEnvironmentForces {
  gravity?: number;
  waterCurrentX?: number;
  waterCurrentZ?: number;
  opposingCurrentX?: number;
  opposingCurrentZ?: number;
  explosionImpulse?: { dx: number; dy: number; dz: number };
}

export function stepEntityPhysics(
  entity: RedstoneEntity,
  forces: EntityEnvironmentForces = {}
): RedstoneEntity {
  const gravity = forces.gravity ?? 0.08;
  const netWaterX = (forces.waterCurrentX ?? 0) + (forces.opposingCurrentX ?? 0);
  const netWaterZ = (forces.waterCurrentZ ?? 0) + (forces.opposingCurrentZ ?? 0);
  const expX = forces.explosionImpulse?.dx ?? 0;
  const expY = forces.explosionImpulse?.dy ?? 0;
  const expZ = forces.explosionImpulse?.dz ?? 0;

  // Entities fall under gravity unless buoyed or launched; opposing water currents hold position at 0 net drift.
  const nextVx = entity.submergedInWater ? netWaterX + expX : entity.vx * 0.92 + expX;
  const nextVz = entity.submergedInWater ? netWaterZ + expZ : entity.vz * 0.92 + expZ;
  const nextVy = (entity.y > 0 ? entity.vy - gravity : Math.max(0, entity.vy)) + expY;

  const nextX = Number((entity.x + nextVx).toFixed(3));
  const nextY = Math.max(0, Number((entity.y + nextVy).toFixed(3)));
  const nextZ = Number((entity.z + nextVz).toFixed(3));

  return {
    ...entity,
    vx: Number(nextVx.toFixed(3)),
    vy: Number(nextVy.toFixed(3)),
    vz: Number(nextVz.toFixed(3)),
    x: nextX,
    y: nextY,
    z: nextZ,
  };
}

export const TNT_FUSE_SECONDS = 4.0;
export const TNT_FUSE_TICKS = 80; // 20 game ticks/sec * 4s = 80 ticks

export interface TntDetonationInput {
  submergedInWater: boolean;
  litSeconds: number;
  nearbyBlocks: Array<{ id: string; distance: number; hardness?: number }>;
  nearbyEntities: RedstoneEntity[];
  origin: { x: number; y: number; z: number };
}

export interface TntDetonationResult {
  detonated: boolean;
  isEntityState: boolean;
  blocksDestroyed: number;
  destroyedBlockIds: string[];
  propelledEntities: RedstoneEntity[];
  waterSuppressedDamage: boolean;
}

export function simulateTntDetonation(input: TntDetonationInput): TntDetonationResult {
  const detonated = input.litSeconds >= TNT_FUSE_SECONDS;
  if (!detonated) {
    return {
      detonated: false,
      isEntityState: input.litSeconds > 0,
      blocksDestroyed: 0,
      destroyedBlockIds: [],
      propelledEntities: input.nearbyEntities,
      waterSuppressedDamage: false,
    };
  }

  // Water-submerged TNT explodes without destroying any blocks while propelling entities outward (TNT cannon).
  const destroyedBlockIds: string[] = [];
  if (!input.submergedInWater) {
    for (const blk of input.nearbyBlocks) {
      const blastResistant = blk.id === 'obsidian' || blk.id === 'bedrock' || blk.id === 'water';
      if (!blastResistant && blk.distance <= 4.0) {
        destroyedBlockIds.push(blk.id);
      }
    }
  }

  const propelledEntities = input.nearbyEntities.map((ent) => {
    const dx = ent.x - input.origin.x;
    const dy = ent.y - input.origin.y + 0.5;
    const dz = ent.z - input.origin.z;
    const dist = Math.max(0.5, Math.hypot(dx, dy, dz));
    if (dist > 8) return ent;
    const strength = (1 - dist / 8) * (input.submergedInWater ? 3.4 : 2.6);
    return stepEntityPhysics(ent, {
      gravity: 0,
      explosionImpulse: {
        dx: Number(((dx / dist) * strength).toFixed(3)),
        dy: Number(((dy / dist) * strength + 0.65).toFixed(3)),
        dz: Number(((dz / dist) * strength).toFixed(3)),
      },
    });
  });

  return {
    detonated: true,
    isEntityState: true,
    blocksDestroyed: destroyedBlockIds.length,
    destroyedBlockIds,
    propelledEntities,
    waterSuppressedDamage: input.submergedInWater,
  };
}

export type EdgeDoorKind = 'door' | 'iron_door' | 'trapdoor' | 'fence_gate';

export interface EdgeDoorState {
  kind: EdgeDoorKind;
  open: boolean;
  wasPowered: boolean;
}

export interface EdgeDoorStepInput {
  state: EdgeDoorState;
  bottomPowered: boolean;
  topPowered?: boolean; // 2-block tall doors check both lower and upper halves
  manualToggle?: boolean;
}

export interface EdgeDoorStepResult {
  nextState: EdgeDoorState;
  effectivePowered: boolean;
  transition: 'rising_open' | 'falling_close' | 'manual_toggle' | 'rejected_iron_manual' | 'none';
}

export function stepEdgeDoorMechanism(input: EdgeDoorStepInput): EdgeDoorStepResult {
  const { state, bottomPowered, topPowered = false, manualToggle = false } = input;
  const effectivePowered = state.kind === 'door' || state.kind === 'iron_door'
    ? bottomPowered || topPowered
    : bottomPowered;

  if (manualToggle) {
    if (state.kind === 'iron_door') {
      return {
        nextState: { ...state, wasPowered: effectivePowered },
        effectivePowered,
        transition: 'rejected_iron_manual',
      };
    }
    return {
      nextState: {
        kind: state.kind,
        open: !state.open,
        wasPowered: effectivePowered,
      },
      effectivePowered,
      transition: 'manual_toggle',
    };
  }

  // Rising edge -> open; falling edge -> close. Staying powered does not force open if closed manually.
  if (!state.wasPowered && effectivePowered) {
    return {
      nextState: { kind: state.kind, open: true, wasPowered: true },
      effectivePowered,
      transition: 'rising_open',
    };
  }
  if (state.wasPowered && !effectivePowered) {
    return {
      nextState: { kind: state.kind, open: false, wasPowered: false },
      effectivePowered,
      transition: 'falling_close',
    };
  }

  return {
    nextState: { ...state, wasPowered: effectivePowered },
    effectivePowered,
    transition: 'none',
  };
}

export interface BellStepResult {
  rang: boolean;
  villagersAlerted: boolean;
  wasPowered: boolean;
}

export function stepBellMechanism(
  prevPowered: boolean,
  nextPowered: boolean,
  manualRing = false
): BellStepResult {
  const risingEdge = !prevPowered && nextPowered;
  const rang = risingEdge || manualRing;
  return {
    rang,
    villagersAlerted: rang,
    wasPowered: nextPowered,
  };
}

export interface NoteBlockInstrumentSpec {
  id: string;
  instrument: string;
  underBlocks: string[];
  exampleBlockLabel: string;
  waveType: OscillatorType;
  octaveShift: number;
}

export const NOTE_BLOCK_INSTRUMENTS: NoteBlockInstrumentSpec[] = [
  { id: 'bass_drum', instrument: 'Bass Drum', underBlocks: ['stone', 'cobblestone', 'obsidian'], exampleBlockLabel: 'Stone', waveType: 'triangle', octaveShift: -2 },
  { id: 'bass', instrument: 'Bass', underBlocks: ['wood', 'oak_log', 'oak_planks', 'barrel', 'crafting_table'], exampleBlockLabel: 'Wood / Planks', waveType: 'sawtooth', octaveShift: -1 },
  { id: 'clicks_sticks', instrument: 'Clicks and Sticks', underBlocks: ['glass'], exampleBlockLabel: 'Glass', waveType: 'square', octaveShift: 2 },
  { id: 'pling', instrument: 'Pling', underBlocks: ['glowstone'], exampleBlockLabel: 'Glowstone', waveType: 'triangle', octaveShift: 0 },
  { id: 'harp', instrument: 'Harp', underBlocks: ['dirt', 'grass', 'oak_leaves', 'air'], exampleBlockLabel: 'Dirt / Any Other', waveType: 'triangle', octaveShift: 0 },
  { id: 'snare', instrument: 'Snare Drum', underBlocks: ['sand', 'gravel'], exampleBlockLabel: 'Sand', waveType: 'square', octaveShift: 1 },
  { id: 'bell', instrument: 'Bell', underBlocks: ['gold_block'], exampleBlockLabel: 'Block of Gold', waveType: 'sine', octaveShift: 1 },
  { id: 'chime', instrument: 'Chime', underBlocks: ['ice', 'packed_ice'], exampleBlockLabel: 'Packed Ice', waveType: 'sine', octaveShift: 2 },
  { id: 'bit', instrument: 'Bit (Chiptune)', underBlocks: ['emerald_ore', 'emerald_block'], exampleBlockLabel: 'Block of Emerald', waveType: 'square', octaveShift: 0 },
  { id: 'banjo', instrument: 'Banjo', underBlocks: ['hay_bale'], exampleBlockLabel: 'Hay Bale', waveType: 'sawtooth', octaveShift: 0 },
  { id: 'guitar', instrument: 'Guitar', underBlocks: ['wool'], exampleBlockLabel: 'Wool', waveType: 'triangle', octaveShift: -1 },
  { id: 'xylophone', instrument: 'Xylophone', underBlocks: ['bone_block', 'quartz_block'], exampleBlockLabel: 'Bone Block', waveType: 'sine', octaveShift: 1 },
  { id: 'iron_xylophone', instrument: 'Iron Xylophone', underBlocks: ['iron_block'], exampleBlockLabel: 'Block of Iron', waveType: 'sine', octaveShift: 0 },
  { id: 'flute', instrument: 'Flute', underBlocks: ['clay'], exampleBlockLabel: 'Clay', waveType: 'sine', octaveShift: 1 },
  { id: 'cow_bell', instrument: 'Cow Bell', underBlocks: ['soul_sand'], exampleBlockLabel: 'Soul Sand', waveType: 'triangle', octaveShift: 1 },
  { id: 'didgeridoo', instrument: 'Didgeridoo', underBlocks: ['pumpkin'], exampleBlockLabel: 'Pumpkin', waveType: 'sawtooth', octaveShift: -2 },
];

const NOTE_NAMES_F_SHARP_TO_F_SHARP = [
  'F#3', 'G3', 'G#3', 'A3', 'A#3', 'B3',
  'C4', 'C#4', 'D4', 'D#4', 'E4', 'F4', 'F#4',
  'G4', 'G#4', 'A4', 'A#4', 'B4',
  'C5', 'C#5', 'D5', 'D#5', 'E5', 'F5', 'F#5',
];

export interface NoteBlockInfo {
  instrumentId: string;
  instrumentName: string;
  pitchStep: number;
  noteLabel: string;
  freqHz: number;
  muted: boolean;
  audiblePlayerRangeBlocks: number;
  mobAlertRangeBlocks: number;
  waveType: OscillatorType;
}

export function getNoteBlockInfo(
  underBlockId: string,
  pitchStep: number,
  topBlocked: boolean
): NoteBlockInfo {
  const clampedStep = ((Math.round(pitchStep) % 25) + 25) % 25;
  const spec =
    NOTE_BLOCK_INSTRUMENTS.find((inst) => inst.underBlocks.includes(underBlockId)) ??
    NOTE_BLOCK_INSTRUMENTS.find((inst) => inst.id === 'harp')!;
  const baseFreq = 185.0 * Math.pow(2, clampedStep / 12); // F#3 = 185 Hz -> F#5 = 740 Hz
  const freqHz = Number((baseFreq * Math.pow(2, spec.octaveShift * 0.5)).toFixed(2));
  return {
    instrumentId: spec.id,
    instrumentName: spec.instrument,
    pitchStep: clampedStep,
    noteLabel: NOTE_NAMES_F_SHARP_TO_F_SHARP[clampedStep] ?? 'F#4',
    freqHz,
    muted: topBlocked,
    audiblePlayerRangeBlocks: topBlocked ? 0 : 48,
    mobAlertRangeBlocks: topBlocked ? 0 : 16,
    waveType: spec.waveType,
  };
}

let sharedNoteAudioCtx: AudioContext | null = null;
export function playNoteBlockTone(info: NoteBlockInfo): void {
  if (info.muted || typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    if (!sharedNoteAudioCtx) {
      sharedNoteAudioCtx = new AudioCtx();
    }
    if (sharedNoteAudioCtx.state === 'suspended') {
      void sharedNoteAudioCtx.resume();
    }
    const now = sharedNoteAudioCtx.currentTime;
    const osc = sharedNoteAudioCtx.createOscillator();
    const gain = sharedNoteAudioCtx.createGain();
    osc.type = info.waveType;
    osc.frequency.setValueAtTime(info.freqHz, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(sharedNoteAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  } catch {
    // Ignore autoplay errors in sandboxed/headless environments
  }
}

export const MAX_RAIL_POWER_SPREAD = 8;

export type RailKind = 'powered_rail' | 'rail' | 'activator_rail';
export type MinecartKind = 'minecart' | 'hopper_minecart' | 'tnt_minecart';

export interface RailStepInput {
  railKind: RailKind;
  railPowered: boolean;
  distanceFromPowerSource: number;
  adjacentOCBLaunch: boolean;
  cartKind: MinecartKind;
  cartSpeed: number;
}

export interface RailStepResult {
  effectiveRailPowered: boolean;
  canCurve: boolean;
  tJunctionBranch: 'straight' | 'curved_alternate';
  nextSpeed: number;
  cartLaunchedFromStandstill: boolean;
  cartBraked: boolean;
  tntMinecartIgnited: boolean;
  railBlocksDestroyed: number; // Activator rail + TNT minecart destroys 0 rail blocks in Java Edition
  hopperCartActive: boolean;
}

export function stepRailMinecart(input: RailStepInput): RailStepResult {
  const withinSpread = input.distanceFromPowerSource <= MAX_RAIL_POWER_SPREAD;
  const effectiveRailPowered = input.railPowered && withinSpread;

  if (input.railKind === 'powered_rail') {
    let nextSpeed = input.cartSpeed;
    let cartLaunchedFromStandstill = false;
    let cartBraked = false;

    if (!effectiveRailPowered) {
      nextSpeed = 0;
      cartBraked = input.cartSpeed > 0;
    } else if (input.cartSpeed === 0 && input.adjacentOCBLaunch) {
      nextSpeed = 8;
      cartLaunchedFromStandstill = true;
    } else if (input.cartSpeed > 0) {
      nextSpeed = 8;
    } else {
      // Mid-track powered rail without an OCB behind does NOT start a stationary cart.
      nextSpeed = 0;
    }

    return {
      effectiveRailPowered,
      canCurve: false,
      tJunctionBranch: 'straight',
      nextSpeed,
      cartLaunchedFromStandstill,
      cartBraked,
      tntMinecartIgnited: false,
      railBlocksDestroyed: 0,
      hopperCartActive: true,
    };
  }

  if (input.railKind === 'rail') {
    return {
      effectiveRailPowered,
      canCurve: true,
      tJunctionBranch: effectiveRailPowered ? 'curved_alternate' : 'straight',
      nextSpeed: input.cartSpeed,
      cartLaunchedFromStandstill: false,
      cartBraked: false,
      tntMinecartIgnited: false,
      railBlocksDestroyed: 0,
      hopperCartActive: true,
    };
  }

  // Activator Rail: spreads up to 8 rails each way, ignites TNT Minecart (0 rail damage in Java), deactivates Hopper Minecart
  const tntMinecartIgnited = effectiveRailPowered && input.cartKind === 'tnt_minecart';
  const hopperCartActive = input.cartKind === 'hopper_minecart' ? !effectiveRailPowered : true;

  return {
    effectiveRailPowered,
    canCurve: false,
    tJunctionBranch: 'straight',
    nextSpeed: input.cartSpeed,
    cartLaunchedFromStandstill: false,
    cartBraked: false,
    tntMinecartIgnited,
    railBlocksDestroyed: 0,
    hopperCartActive,
  };
}

export const PISTON_MAX_PUSH_BLOCKS = 12;

export const IMMOVABLE_PISTON_BLOCKS = new Set([
  'obsidian',
  'bedrock',
  'mob_spawner',
  'hopper',
  'dispenser',
  'dropper',
  'chest',
  'furnace',
  'command_block',
]);

export const PISTON_BREAK_FRAGILE_BLOCKS = new Set([
  'sugar_cane',
  'redstone_dust',
  'torch',
  'redstone_torch',
  'lever',
  'button',
  'pressure_plate',
  'ladder',
]);

export interface PistonPushEvaluation {
  canExtend: boolean;
  pushedBlocks: number;
  brokenFragileBlocks: string[];
  blockedReason: 'none' | 'immovable' | 'over_limit_12';
  blockingBlockId?: string;
}

export function evaluatePistonPushChain(blocksInFront: string[]): PistonPushEvaluation {
  const brokenFragileBlocks: string[] = [];
  let pushedCount = 0;

  for (const rawId of blocksInFront) {
    if (rawId === 'none' || rawId === 'air') {
      break;
    }
    if (IMMOVABLE_PISTON_BLOCKS.has(rawId)) {
      return {
        canExtend: false,
        pushedBlocks: 0,
        brokenFragileBlocks: [],
        blockedReason: 'immovable',
        blockingBlockId: rawId,
      };
    }
    if (PISTON_BREAK_FRAGILE_BLOCKS.has(rawId)) {
      brokenFragileBlocks.push(rawId);
      // Fragile blocks break into items rather than staying attached to the piston chain
      continue;
    }
    pushedCount++;
    if (pushedCount > PISTON_MAX_PUSH_BLOCKS) {
      return {
        canExtend: false,
        pushedBlocks: pushedCount,
        brokenFragileBlocks: [],
        blockedReason: 'over_limit_12',
      };
    }
  }

  return {
    canExtend: true,
    pushedBlocks: pushedCount,
    brokenFragileBlocks,
    blockedReason: 'none',
  };
}

export function checkJavaQuasiConnectivity(
  powerDirectlyAbove: boolean,
  powerDiagonallyAbove: boolean
): boolean {
  return powerDirectlyAbove || powerDiagonallyAbove;
}

export const HOPPER_ITEMS_PER_SECOND = 2.5;

export interface HopperTransferInput {
  hopperPowered: boolean;
  sourceAboveKind: 'none' | 'chest' | 'item_entity' | 'item_on_bottom_slab';
  sourceItems: string[];
  pushDirection: 'down' | 'side' | 'up';
  targetKind: 'chest' | 'furnace' | 'none';
}

export interface HopperTransferResult {
  active: boolean;
  lockedByRedstone: boolean;
  pulledItem: string | null;
  pushedTo: 'chest' | 'furnace_smelt_top' | 'furnace_fuel_side' | 'furnace_output_bottom' | 'blocked_upward' | 'held_in_hopper';
}

export function stepHopperTransfer(input: HopperTransferInput): HopperTransferResult {
  // Inverted Redstone behavior: Hopper works when UNPOWERED, locked when POWERED.
  if (input.hopperPowered) {
    return {
      active: false,
      lockedByRedstone: true,
      pulledItem: null,
      pushedTo: 'held_in_hopper',
    };
  }

  const canPullFromAbove =
    input.sourceAboveKind === 'chest' ||
    input.sourceAboveKind === 'item_entity' ||
    input.sourceAboveKind === 'item_on_bottom_slab';

  const pulledItem = canPullFromAbove && input.sourceItems.length > 0 ? input.sourceItems[0] : null;

  if (input.pushDirection === 'up') {
    return {
      active: true,
      lockedByRedstone: false,
      pulledItem,
      pushedTo: 'blocked_upward',
    };
  }

  if (input.targetKind === 'furnace') {
    return {
      active: true,
      lockedByRedstone: false,
      pulledItem,
      pushedTo: input.pushDirection === 'down' ? 'furnace_smelt_top' : 'furnace_fuel_side',
    };
  }

  if (input.targetKind === 'chest') {
    return {
      active: true,
      lockedByRedstone: false,
      pulledItem,
      pushedTo: 'chest',
    };
  }

  return {
    active: true,
    lockedByRedstone: false,
    pulledItem,
    pushedTo: 'held_in_hopper',
  };
}

export interface HopperMinecartInput {
  onPoweredActivatorRail: boolean;
  itemsAboveSolidBlock: string[];
  itemsAdjacentSide: string[];
  hopperBelowPresent: boolean;
}

export interface HopperMinecartResult {
  active: boolean;
  pulledItems: string[];
  canPushDirectlyToChestOrFurnace: false;
  unloadsViaBottomHopper: boolean;
}

export function stepHopperMinecart(input: HopperMinecartInput): HopperMinecartResult {
  const active = !input.onPoweredActivatorRail;
  const pulledItems = active
    ? [...input.itemsAboveSolidBlock, ...input.itemsAdjacentSide]
    : [];

  return {
    active,
    pulledItems,
    canPushDirectlyToChestOrFurnace: false,
    unloadsViaBottomHopper: input.hopperBelowPresent,
  };
}

export type DispenserActionType =
  | 'pushed_to_container'
  | 'dropped_item_entity'
  | 'shot_arrow'
  | 'poured_water_source'
  | 'sheared_sheep'
  | 'deployed_boat'
  | 'equipped_armor'
  | 'empty_click';

export interface ContainerTriggerInput {
  kind: 'dropper' | 'dispenser';
  prevPowered: boolean;
  nextPowered: boolean;
  slots: Array<string | null>;
  facingContainerPresent?: boolean;
  rng?: () => number;
}

export interface ContainerTriggerResult {
  triggered: boolean;
  selectedSlot: number | null;
  itemId: string | null;
  action: DispenserActionType;
}

export function triggerDropperOrDispenser(input: ContainerTriggerInput): ContainerTriggerResult {
  const risingEdge = !input.prevPowered && input.nextPowered;
  if (!risingEdge) {
    return {
      triggered: false,
      selectedSlot: null,
      itemId: null,
      action: 'empty_click',
    };
  }

  const occupied = input.slots
    .map((item, idx) => ({ item, idx }))
    .filter((entry): entry is { item: string; idx: number } => Boolean(entry.item));

  if (occupied.length === 0) {
    return {
      triggered: true,
      selectedSlot: null,
      itemId: null,
      action: 'empty_click',
    };
  }

  const pickIndex = Math.min(
    occupied.length - 1,
    Math.floor((input.rng ? input.rng() : Math.random()) * occupied.length)
  );
  const chosen = occupied[pickIndex];

  if (input.kind === 'dropper') {
    return {
      triggered: true,
      selectedSlot: chosen.idx,
      itemId: chosen.item,
      action: input.facingContainerPresent ? 'pushed_to_container' : 'dropped_item_entity',
    };
  }

  let action: DispenserActionType = 'dropped_item_entity';
  if (chosen.item === 'arrow') action = 'shot_arrow';
  else if (chosen.item === 'water_bucket') action = 'poured_water_source';
  else if (chosen.item === 'shears') action = 'sheared_sheep';
  else if (chosen.item === 'boat') action = 'deployed_boat';
  else if (chosen.item === 'armor' || chosen.item === 'iron_chestplate') action = 'equipped_armor';

  return {
    triggered: true,
    selectedSlot: chosen.idx,
    itemId: chosen.item,
    action,
  };
}

export interface CommandBlockSpec {
  mode: 'impulse' | 'chain' | 'repeating';
  label: string;
  color: string;
  triggerBehavior: string;
  requiresCreativeOrCheats: boolean;
}

export const COMMAND_BLOCK_MODES: CommandBlockSpec[] = [
  {
    mode: 'impulse',
    label: 'Impulse Command Block',
    color: '#d98c58',
    triggerBehavior: 'Executes command once per rising edge when powered.',
    requiresCreativeOrCheats: true,
  },
  {
    mode: 'chain',
    label: 'Chain Command Block',
    color: '#63b49b',
    triggerBehavior: 'Executes in sequence after the previous command block pointing into it.',
    requiresCreativeOrCheats: true,
  },
  {
    mode: 'repeating',
    label: 'Repeating Command Block',
    color: '#7f6bc4',
    triggerBehavior: 'Executes command continuously every game tick while powered.',
    requiresCreativeOrCheats: true,
  },
];
