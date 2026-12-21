import test from 'node:test';
import assert from 'node:assert/strict';
import {
  simulateSignalRangeLine,
  signalRangeToDiorama,
  evaluateContainerComparator,
  canPickaxeMineRedstone,
  REDSTONE_ACQUISITION_METHODS,
  REDSTONE_CRAFTING_RECIPES,
} from './redstoneGuide';

test('Signal range line decays 15 -> 1 and turns off on the 16th dust block unless boosted by Repeater', () => {
  const unboosted = simulateSignalRangeLine(true, []);
  // Index 0 = source (15), Index 1 = dust #1 (15), Index 15 = dust #15 (1), Index 16 = dust #16 (0), Index 17 = lamp (0)
  assert.equal(unboosted.blocks[0].power, 15);
  assert.equal(unboosted.blocks[1].power, 15);
  assert.equal(unboosted.blocks[15].power, 1);
  assert.equal(unboosted.blocks[16].power, 0);
  assert.equal(unboosted.blocks[16].lostPowerAt16, true);
  assert.equal(unboosted.lampLit, false);

  // Insert Repeater at block 10 with 3-tick delay -> boosts back to 15 and powers lamp at block 18!
  const boosted = simulateSignalRangeLine(true, [10], { 10: 3 });
  assert.equal(boosted.blocks[9].kind, 'repeater');
  assert.equal(boosted.blocks[9].power, 15);
  assert.equal(boosted.blocks[17].kind, 'lamp');
  assert.equal(boosted.lampLit, true);
  assert.equal(boosted.totalDelayTicks, 3);
  assert.equal(boosted.totalDelaySeconds, 0.3);

  const diorama = signalRangeToDiorama(boosted, true);
  assert.equal(diorama.colorGrid.length, 3);
  assert.equal(diorama.colorGrid[0].length, 18);
  assert.equal(diorama.diorama.cols, 18);
});

test('Comparator reads container fill levels (0..15) and evaluates Compare vs Subtract mode', () => {
  const empty = evaluateContainerComparator(0, 0, false);
  assert.equal(empty.rearSignal, 0);
  assert.equal(empty.outputSignal, 0);

  const fullCompareBlocked = evaluateContainerComparator(50, 12, false);
  assert.equal(fullCompareBlocked.rearSignal, 8);
  assert.equal(fullCompareBlocked.outputSignal, 0);

  const subtract = evaluateContainerComparator(100, 5, true);
  assert.equal(subtract.rearSignal, 15);
  assert.equal(subtract.outputSignal, 10);
});

test('Pickaxe tier check requires Iron, Diamond, or Netherite for Redstone Ore', () => {
  assert.equal(canPickaxeMineRedstone('wood').allowed, false);
  assert.equal(canPickaxeMineRedstone('stone').allowed, false);
  assert.equal(canPickaxeMineRedstone('iron').allowed, true);
  assert.equal(canPickaxeMineRedstone('diamond').allowed, true);
  assert.equal(canPickaxeMineRedstone('netherite').allowed, true);
  assert.equal(REDSTONE_ACQUISITION_METHODS.length, 3);
});

test('Crafting catalog includes all 11 Circuits, Machines, and Tools recipes with valid 3x3 grids', () => {
  const names = REDSTONE_CRAFTING_RECIPES.map((r) => r.name);
  for (const required of [
    'Redstone Torch',
    'Redstone Repeater',
    'Redstone Comparator',
    'Block of Redstone',
    'Piston',
    'Dispenser',
    'Dropper',
    'Powered Rail (×6)',
    'Clock',
    'Compass',
    'Target Block',
  ]) {
    assert.ok(names.includes(required), `Missing recipe: ${required}`);
  }
  for (const r of REDSTONE_CRAFTING_RECIPES) {
    assert.equal(r.grid3x3.length, 9);
  }
});
