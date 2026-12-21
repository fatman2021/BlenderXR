import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stepEntityPhysics,
  simulateTntDetonation,
  stepEdgeDoorMechanism,
  stepBellMechanism,
  NOTE_BLOCK_INSTRUMENTS,
  getNoteBlockInfo,
  stepRailMinecart,
  evaluatePistonPushChain,
  checkJavaQuasiConnectivity,
  stepHopperTransfer,
  stepHopperMinecart,
  triggerDropperOrDispenser,
  COMMAND_BLOCK_MODES,
} from './redstoneMechanisms';
import {
  simulateRedstoneCircuit,
  type RedstoneCell,
  type RedstoneCircuitState,
} from './redstoneFundamentals';
import {
  createMinecraftWorld,
  interactMinecraftCell,
  stepMinecraftTick,
} from './minecraftSimulator';

function makeGrid(rows: number, cols: number): RedstoneCircuitState {
  const grid: RedstoneCell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      base: 'stone',
      top: 'none',
      dir: 'E',
      active: false,
      inverted: false,
      comparatorSubtract: false,
      repeaterDelay: 1,
      containerFill: 0,
      elevation: 0,
      ceilingBlock: 'none',
      overheadWire: false,
      latchedOn: false,
    }))
  );
  return { presetId: 'piston_dynamic', rows, cols, skyLight: 15, grid };
}

test('Ch.4 Entities & TNT: Opposing water currents hold 0 drift; submerged TNT causes 0 block damage', () => {
  const item = {
    id: 'item1',
    kind: 'dropped_item' as const,
    x: 4,
    y: 0,
    z: 2,
    vx: 0,
    vy: 0,
    vz: 0,
    submergedInWater: true,
  };
  const balanced = stepEntityPhysics(item, {
    gravity: 0,
    waterCurrentX: 0.5,
    opposingCurrentX: -0.5,
    waterCurrentZ: -0.3,
    opposingCurrentZ: 0.3,
  });
  assert.equal(balanced.x, 4);
  assert.equal(balanced.z, 2);
  assert.equal(balanced.vx, 0);

  const submergedBlast = simulateTntDetonation({
    submergedInWater: true,
    litSeconds: 4.0,
    nearbyBlocks: [
      { id: 'stone', distance: 1.5 },
      { id: 'wood', distance: 2.0 },
    ],
    nearbyEntities: [
      { ...item, x: 6, y: 1, z: 2, kind: 'lit_tnt' },
    ],
    origin: { x: 4, y: 0, z: 2 },
  });
  assert.equal(submergedBlast.detonated, true);
  assert.equal(submergedBlast.waterSuppressedDamage, true);
  assert.equal(submergedBlast.blocksDestroyed, 0);
  assert.ok(submergedBlast.propelledEntities[0].vx > 0);

  const dryBlast = simulateTntDetonation({
    submergedInWater: false,
    litSeconds: 4.0,
    nearbyBlocks: [
      { id: 'stone', distance: 1.5 },
      { id: 'obsidian', distance: 1.5 },
    ],
    nearbyEntities: [],
    origin: { x: 0, y: 0, z: 0 },
  });
  assert.equal(dryBlast.blocksDestroyed, 1);
  assert.deepEqual(dryBlast.destroyedBlockIds, ['stone']);
});

test('Ch.4 Edge-triggered Doors, Iron Door manual rejection, Upper-half power, and Bell', () => {
  // Wooden door opens on rising edge, can be closed manually while still powered, ignores held power until falling/rising edge
  const r1 = stepEdgeDoorMechanism({
    state: { kind: 'door', open: false, wasPowered: false },
    bottomPowered: true,
  });
  assert.equal(r1.nextState.open, true);
  assert.equal(r1.transition, 'rising_open');

  const r2 = stepEdgeDoorMechanism({
    state: r1.nextState,
    bottomPowered: true,
    manualToggle: true,
  });
  assert.equal(r2.nextState.open, false);
  assert.equal(r2.transition, 'manual_toggle');

  const r3 = stepEdgeDoorMechanism({
    state: r2.nextState,
    bottomPowered: true,
  });
  assert.equal(r3.nextState.open, false);
  assert.equal(r3.transition, 'none');

  // Iron door rejects manual toggle, accepts upper half power
  const ironManual = stepEdgeDoorMechanism({
    state: { kind: 'iron_door', open: false, wasPowered: false },
    bottomPowered: false,
    manualToggle: true,
  });
  assert.equal(ironManual.nextState.open, false);
  assert.equal(ironManual.transition, 'rejected_iron_manual');

  const ironTop = stepEdgeDoorMechanism({
    state: { kind: 'iron_door', open: false, wasPowered: false },
    bottomPowered: false,
    topPowered: true,
  });
  assert.equal(ironTop.effectivePowered, true);
  assert.equal(ironTop.nextState.open, true);

  // Bell rings only on rising edge or manual click
  assert.equal(stepBellMechanism(false, true).rang, true);
  assert.equal(stepBellMechanism(true, true).rang, false);
  assert.equal(stepBellMechanism(true, false).rang, false);
  assert.equal(stepBellMechanism(false, false, true).villagersAlerted, true);
});

test('Ch.4 Note Blocks: 16 instruments, F#3-F#5 pitch range, and solid top muting', () => {
  assert.equal(NOTE_BLOCK_INSTRUMENTS.length, 16);
  const goldHigh = getNoteBlockInfo('gold_block', 24, false);
  assert.equal(goldHigh.instrumentId, 'bell');
  assert.equal(goldHigh.noteLabel, 'F#5');
  assert.equal(goldHigh.audiblePlayerRangeBlocks, 48);
  assert.equal(goldHigh.mobAlertRangeBlocks, 16);
  assert.equal(goldHigh.muted, false);

  const muted = getNoteBlockInfo('stone', 0, true);
  assert.equal(muted.instrumentId, 'bass_drum');
  assert.equal(muted.noteLabel, 'F#3');
  assert.equal(muted.muted, true);
  assert.equal(muted.audiblePlayerRangeBlocks, 0);
});

test('Ch.4 Rails Trio: Powered Rail launch/spread, Regular Rail T-curve, Activator Rail TNT (0 rail dmg) & Hopper Cart', () => {
  // Mid-track powered rail without OCB launch does NOT move stationary cart
  const midTrack = stepRailMinecart({
    railKind: 'powered_rail',
    railPowered: true,
    distanceFromPowerSource: 2,
    adjacentOCBLaunch: false,
    cartKind: 'minecart',
    cartSpeed: 0,
  });
  assert.equal(midTrack.nextSpeed, 0);
  assert.equal(midTrack.canCurve, false);

  // Powered rail with OCB launch at distance 8 succeeds; distance 9 fails spread
  const launchOk = stepRailMinecart({
    railKind: 'powered_rail',
    railPowered: true,
    distanceFromPowerSource: 8,
    adjacentOCBLaunch: true,
    cartKind: 'minecart',
    cartSpeed: 0,
  });
  assert.equal(launchOk.effectiveRailPowered, true);
  assert.equal(launchOk.nextSpeed, 8);
  assert.equal(launchOk.cartLaunchedFromStandstill, true);

  const tooFar = stepRailMinecart({
    railKind: 'powered_rail',
    railPowered: true,
    distanceFromPowerSource: 9,
    adjacentOCBLaunch: true,
    cartKind: 'minecart',
    cartSpeed: 4,
  });
  assert.equal(tooFar.effectiveRailPowered, false);
  assert.equal(tooFar.nextSpeed, 0);

  // Regular rail switches curve
  const tCurve = stepRailMinecart({
    railKind: 'rail',
    railPowered: true,
    distanceFromPowerSource: 0,
    adjacentOCBLaunch: false,
    cartKind: 'minecart',
    cartSpeed: 4,
  });
  assert.equal(tCurve.canCurve, true);
  assert.equal(tCurve.tJunctionBranch, 'curved_alternate');

  // Activator rail ignites TNT minecart with 0 rail block destruction and disables hopper minecart
  const actTnt = stepRailMinecart({
    railKind: 'activator_rail',
    railPowered: true,
    distanceFromPowerSource: 5,
    adjacentOCBLaunch: false,
    cartKind: 'tnt_minecart',
    cartSpeed: 8,
  });
  assert.equal(actTnt.tntMinecartIgnited, true);
  assert.equal(actTnt.railBlocksDestroyed, 0);

  const actHopper = stepRailMinecart({
    railKind: 'activator_rail',
    railPowered: true,
    distanceFromPowerSource: 5,
    adjacentOCBLaunch: false,
    cartKind: 'hopper_minecart',
    cartSpeed: 8,
  });
  assert.equal(actHopper.hopperCartActive, false);
});

test('Ch.4 Pistons: 12-block limit passes, 13+ stalls, immovable/fragile blocks, front-face immunity & Java QC', () => {
  const push12 = evaluatePistonPushChain(Array(12).fill('stone'));
  assert.equal(push12.canExtend, true);
  assert.equal(push12.pushedBlocks, 12);

  const push13 = evaluatePistonPushChain(Array(13).fill('stone'));
  assert.equal(push13.canExtend, false);
  assert.equal(push13.blockedReason, 'over_limit_12');

  const blockedObsidian = evaluatePistonPushChain(['stone', 'obsidian']);
  assert.equal(blockedObsidian.canExtend, false);
  assert.equal(blockedObsidian.blockedReason, 'immovable');
  assert.equal(blockedObsidian.blockingBlockId, 'obsidian');

  const caneBreak = evaluatePistonPushChain(['stone', 'sugar_cane', 'stone']);
  assert.equal(caneBreak.canExtend, true);
  assert.equal(caneBreak.pushedBlocks, 2);
  assert.deepEqual(caneBreak.brokenFragileBlocks, ['sugar_cane']);

  assert.equal(checkJavaQuasiConnectivity(false, true), true);

  // Grid integration: Piston front-face exclusion & diagonal-above Java QC
  const s = makeGrid(4, 6);
  // Piston [0,1] facing E, powered ONLY on front face [0,2] -> must NOT extend!
  s.grid[0][1].top = 'piston';
  s.grid[0][1].dir = 'E';
  s.grid[0][2].top = 'lever';
  s.grid[0][2].active = true;
  s.grid[0][2].dir = 'W';

  // Piston [2,2] facing E at elev=0, diagonal-above Lever [1,2] at elev=1 -> Java QC extends!
  s.grid[1][2].top = 'lever';
  s.grid[1][2].active = true;
  s.grid[1][2].elevation = 1;
  s.grid[2][2].top = 'piston';
  s.grid[2][2].dir = 'E';
  s.grid[2][2].elevation = 0;

  const sim = simulateRedstoneCircuit(s);
  assert.equal(sim.cells[0][1].mechanismActive, false);
  assert.equal(sim.cells[2][2].quasiConnectivityPowered, true);
  assert.equal(sim.cells[2][2].mechanismActive, true);
});

test('Ch.4 Inverted Hoppers, Hopper Minecart, Droppers/Dispensers, and Command Blocks', () => {
  const activeHopper = stepHopperTransfer({
    hopperPowered: false,
    sourceAboveKind: 'item_on_bottom_slab',
    sourceItems: ['coal'],
    pushDirection: 'side',
    targetKind: 'furnace',
  });
  assert.equal(activeHopper.active, true);
  assert.equal(activeHopper.pulledItem, 'coal');
  assert.equal(activeHopper.pushedTo, 'furnace_fuel_side');

  const lockedHopper = stepHopperTransfer({
    hopperPowered: true,
    sourceAboveKind: 'chest',
    sourceItems: ['iron_ore'],
    pushDirection: 'down',
    targetKind: 'furnace',
  });
  assert.equal(lockedHopper.active, false);
  assert.equal(lockedHopper.lockedByRedstone, true);

  const upBlocked = stepHopperTransfer({
    hopperPowered: false,
    sourceAboveKind: 'chest',
    sourceItems: ['iron_ore'],
    pushDirection: 'up',
    targetKind: 'chest',
  });
  assert.equal(upBlocked.pushedTo, 'blocked_upward');

  const hCart = stepHopperMinecart({
    onPoweredActivatorRail: false,
    itemsAboveSolidBlock: ['stone'],
    itemsAdjacentSide: ['dirt'],
    hopperBelowPresent: true,
  });
  assert.equal(hCart.canPushDirectlyToChestOrFurnace, false);
  assert.deepEqual(hCart.pulledItems, ['stone', 'dirt']);

  const dispWater = triggerDropperOrDispenser({
    kind: 'dispenser',
    prevPowered: false,
    nextPowered: true,
    slots: ['water_bucket'],
  });
  assert.equal(dispWater.action, 'poured_water_source');

  const dropperPush = triggerDropperOrDispenser({
    kind: 'dropper',
    prevPowered: false,
    nextPowered: true,
    slots: ['arrow'],
    facingContainerPresent: true,
  });
  assert.equal(dropperPush.action, 'pushed_to_container');

  assert.equal(COMMAND_BLOCK_MODES.length, 3);
});

test('Ch.3 & Ch.4 Preset Worlds Integration: charged_blocks_lab & mechanisms_lab', () => {
  const ch3World = createMinecraftWorld('charged_blocks_lab', 'modern');
  assert.equal(ch3World.lastSimResult.cells[0][2].chargeStrength, 'weak');
  assert.equal(ch3World.lastSimResult.cells[0][3].wirePower, 0);
  assert.equal(ch3World.lastSimResult.cells[1][2].mechanismActive, true);
  assert.equal(ch3World.lastSimResult.cells[0][7].chargeStrength, 'strong');
  assert.equal(ch3World.lastSimResult.cells[0][9].mechanismActive, true);
  assert.equal(ch3World.lastSimResult.cells[4][2].isOCB, false);
  assert.equal(ch3World.lastSimResult.cells[5][7].chargeStrength, 'none');

  const ch4World = createMinecraftWorld('mechanisms_lab', 'modern');
  // Oak door [0,1] open while powered; manual toggle closes it; Iron door [0,2] rejects manual toggle!
  assert.equal(ch4World.lastSimResult.cells[0][1].mechanismActive, true);
  interactMinecraftCell(ch4World, 0, 1);
  assert.equal(ch4World.meta[0][1].doorManualOpen, false);
  assert.equal(ch4World.lastSimResult.cells[0][1].mechanismActive, false);

  interactMinecraftCell(ch4World, 0, 2);
  assert.equal(ch4World.lastSimResult.cells[0][2].mechanismActive, true);
  assert.match(ch4World.lastLog, /cannot be opened by hand/i);

  // Hopper [2,7] unpowered -> active; toggle Lever [1,7] -> locked!
  assert.equal(ch4World.lastSimResult.cells[2][7].isPowered, false);
  assert.equal(ch4World.lastSimResult.cells[2][7].mechanismActive, true);
  interactMinecraftCell(ch4World, 1, 7);
  assert.equal(ch4World.lastSimResult.cells[2][7].isPowered, true);
  assert.equal(ch4World.lastSimResult.cells[2][7].mechanismActive, false);

  // Java QC piston [2,6] powered diagonally above by [1,6]
  assert.equal(ch4World.lastSimResult.cells[2][6].quasiConnectivityPowered, true);
  assert.equal(ch4World.lastSimResult.cells[2][6].mechanismActive, true);

  // Water-submerged TNT button [4,0] -> 80t fuse (8t per step -> 10 steps) -> 0 block damage!
  interactMinecraftCell(ch4World, 4, 0);
  assert.equal(ch4World.meta[4][2].tntFuseTicks, 80);
  for (let i = 0; i < 10; i++) stepMinecraftTick(ch4World);
  assert.equal(ch4World.meta[4][2].tntFuseTicks, 0);
  assert.equal(ch4World.meta[4][2].ore, 'water');
  assert.match(ch4World.lastLog, /0 block damage/i);
});
