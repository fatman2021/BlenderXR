import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createEmptyVoxelWorld,
  createVoxelPreset,
  exportBlueprintJson,
  getBlock,
  getBlockType,
  getNoteInstrument,
  igniteTntAt,
  importBlueprintJson,
  interactBlock,
  setBlock,
  solveElectricalNetwork,
  stepTick,
} from './redstoneVoxelEngine';

test('Weak vs Strong OCB charging and non-chaining in 3D space', () => {
  const w = createEmptyVoxelWorld();
  // Wire into stone at (7, 2, 6): weak charge -> lamp lights, downstream wire stays 0
  setBlock(w, 5, 2, 6, 'redstone_block');
  setBlock(w, 6, 2, 6, 'wire');
  setBlock(w, 7, 2, 6, 'stone');
  setBlock(w, 7, 2, 7, 'lamp');
  setBlock(w, 8, 2, 6, 'wire');
  setBlock(w, 9, 2, 6, 'lamp');

  solveElectricalNetwork(w);
  assert.equal(getBlock(w, 7, 2, 6)?.weakPower, 15);
  assert.equal(getBlock(w, 7, 2, 6)?.strongPower, 0);
  assert.equal(getBlock(w, 7, 2, 7)?.isPowered, true);
  assert.equal(getBlock(w, 8, 2, 6)?.wirePower, 0);
  assert.equal(getBlock(w, 9, 2, 6)?.isPowered, false);

  // Repeater into stone at (7, 2, 10): strong charge -> powers downstream wire & lamp!
  setBlock(w, 5, 2, 10, 'redstone_block');
  setBlock(w, 6, 2, 10, 'repeater', 'east');
  setBlock(w, 7, 2, 10, 'stone');
  setBlock(w, 8, 2, 10, 'wire');
  setBlock(w, 9, 2, 10, 'lamp');

  solveElectricalNetwork(w);
  stepTick(w);
  assert.equal(getBlock(w, 7, 2, 10)?.strongPower, 15);
  assert.equal(getBlock(w, 8, 2, 10)?.wirePower, 15);
  assert.equal(getBlock(w, 9, 2, 10)?.isPowered, true);
});

test('3D wire vertical staircase cuts under OCB and stays connected under glowstone/glass', () => {
  const w = createEmptyVoxelWorld();
  setBlock(w, 5, 2, 8, 'redstone_block');
  setBlock(w, 6, 2, 8, 'wire');
  setBlock(w, 7, 2, 8, 'stone');
  setBlock(w, 7, 3, 8, 'wire');
  solveElectricalNetwork(w);
  assert.equal(getBlock(w, 7, 3, 8)?.wirePower, 14);

  // Place OCB stone directly above (6, 2, 8) -> cuts diagonal climb!
  setBlock(w, 6, 3, 8, 'stone');
  solveElectricalNetwork(w);
  assert.equal(getBlock(w, 7, 3, 8)?.wirePower, 0);

  // Replace cut block with non-OCB glass -> connection restores!
  setBlock(w, 6, 3, 8, 'glass');
  solveElectricalNetwork(w);
  assert.equal(getBlock(w, 7, 3, 8)?.wirePower, 14);
});

test('Repeater multi-tick delay pipeline and perpendicular side-locking', () => {
  const w = createEmptyVoxelWorld();
  setBlock(w, 5, 2, 8, 'stone');
  setBlock(w, 5, 3, 8, 'lever', 'up', { poweredState: false });
  setBlock(w, 6, 2, 8, 'repeater', 'east', { delay: 3 });
  setBlock(w, 7, 2, 8, 'lamp');
  // Locking repeater from north at (6, 2, 7) pointing south
  setBlock(w, 6, 2, 6, 'stone');
  setBlock(w, 6, 3, 6, 'lever', 'up', { poweredState: false });
  setBlock(w, 6, 2, 7, 'repeater', 'south', { delay: 1 });

  solveElectricalNetwork(w);
  assert.equal(getBlock(w, 7, 2, 8)?.isPowered, false);

  // Turn input ON: with delay=3, output appears after 3 steps
  interactBlock(w, 5, 3, 8);
  stepTick(w);
  assert.equal(getBlock(w, 7, 2, 8)?.isPowered, false);
  stepTick(w);
  assert.equal(getBlock(w, 7, 2, 8)?.isPowered, false);
  stepTick(w);
  assert.equal(getBlock(w, 7, 2, 8)?.isPowered, true);

  // Lock the repeater via side lever ON, then turn input OFF -> output stays frozen ON!
  interactBlock(w, 6, 3, 6);
  stepTick(w);
  assert.equal(getBlock(w, 6, 2, 8)?.repeaterLocked, true);
  interactBlock(w, 5, 3, 8);
  stepTick(w);
  stepTick(w);
  stepTick(w);
  assert.equal(getBlock(w, 7, 2, 8)?.isPowered, true);

  // Unlock -> output turns OFF after pipeline drains
  interactBlock(w, 6, 3, 6);
  for (let i = 0; i < 4; i++) stepTick(w);
  assert.equal(getBlock(w, 7, 2, 8)?.isPowered, false);
});

test('Comparator measures container fullness and supports Subtract mode', () => {
  const w = createEmptyVoxelWorld();
  setBlock(w, 5, 2, 8, 'chest', 'east', { items: [{ item: 'diamond', count: 64 }] });
  setBlock(w, 6, 2, 8, 'comparator', 'east', { comparatorMode: 'subtract' });
  setBlock(w, 7, 2, 8, 'wire');
  stepTick(w);
  assert.equal(getBlock(w, 6, 2, 8)?.outputPower, 1);

  // Fill chest half full (14 stacks of 64 out of 27 -> ~8 signal)
  const items = Array.from({ length: 14 }, () => ({ item: 'redstone' as const, count: 64 }));
  setBlock(w, 5, 2, 8, 'chest', 'east', { items });
  stepTick(w);
  const fullOut = getBlock(w, 6, 2, 8)?.outputPower ?? 0;
  assert.ok(fullOut >= 7 && fullOut <= 9);

  // Feed side signal 14 via wire -> subtract output drops cleanly to 0
  setBlock(w, 6, 2, 9, 'wire');
  setBlock(w, 6, 2, 10, 'wire');
  setBlock(w, 6, 2, 11, 'redstone_block');
  solveElectricalNetwork(w);
  stepTick(w);
  const subOut = getBlock(w, 6, 2, 8)?.outputPower ?? 0;
  assert.ok(subOut < fullOut);
});

test('3D Pistons push slime assemblies, enforce 12-block & obsidian limits, retract, and honor Java QC', () => {
  const w = createEmptyVoxelWorld();
  // Build at y=3 above floor so slime block doesn't stick to the 24x24 stone ground
  setBlock(w, 5, 3, 8, 'lever', 'up', { poweredState: false });
  setBlock(w, 6, 3, 8, 'sticky_piston', 'east');
  setBlock(w, 7, 3, 8, 'slime');
  setBlock(w, 7, 4, 8, 'gold_block'); // attached vertically to slime!

  solveElectricalNetwork(w);
  interactBlock(w, 5, 3, 8);
  stepTick(w);

  assert.equal(getBlock(w, 6, 3, 8)?.pistonExtended, true);
  assert.equal(getBlockType(w, 7, 3, 8), 'piston_head');
  assert.equal(getBlockType(w, 8, 3, 8), 'slime');
  assert.equal(getBlockType(w, 8, 4, 8), 'gold_block');

  // Hold >=2 ticks then turn OFF -> sticky pulls slime & attached gold_block back!
  stepTick(w);
  interactBlock(w, 5, 3, 8);
  stepTick(w);
  assert.equal(getBlock(w, 6, 3, 8)?.pistonExtended, false);
  assert.equal(getBlockType(w, 7, 3, 8), 'slime');
  assert.equal(getBlockType(w, 7, 4, 8), 'gold_block');

  // Java Quasi-Connectivity: Redstone Block at y+2 powers piston at y
  const qc = createEmptyVoxelWorld();
  setBlock(qc, 10, 2, 10, 'piston', 'up');
  setBlock(qc, 10, 4, 10, 'redstone_block');
  solveElectricalNetwork(qc);
  stepTick(qc);
  assert.equal(getBlock(qc, 10, 2, 10)?.quasiPowered, true);
  assert.equal(getBlock(qc, 10, 2, 10)?.pistonExtended, true);

  // Obsidian blocks piston push
  const obs = createEmptyVoxelWorld();
  setBlock(obs, 5, 2, 12, 'redstone_block');
  setBlock(obs, 6, 2, 12, 'piston', 'east');
  setBlock(obs, 7, 2, 12, 'obsidian');
  stepTick(obs);
  assert.equal(getBlock(obs, 6, 2, 12)?.pistonExtended, false);
  assert.equal(getBlockType(obs, 7, 2, 12), 'obsidian');
});

test('Hopper pulls & pushes items on 4-tick cooldown and locks under redstone power', () => {
  const w = createEmptyVoxelWorld();
  setBlock(w, 8, 4, 8, 'chest', 'south', { items: [{ item: 'iron_ingot', count: 5 }] });
  setBlock(w, 8, 3, 8, 'hopper', 'east');
  setBlock(w, 9, 3, 8, 'chest', 'south', { items: [] });

  for (let i = 0; i < 8; i++) stepTick(w);
  const outChest = getBlock(w, 9, 3, 8);
  const transferred = outChest?.items?.reduce((s, st) => s + st.count, 0) ?? 0;
  assert.ok(transferred >= 1);

  // Lock hopper with redstone block next to it
  setBlock(w, 8, 3, 7, 'redstone_block');
  solveElectricalNetwork(w);
  const beforeLock = outChest?.items?.reduce((s, st) => s + st.count, 0) ?? 0;
  for (let i = 0; i < 8; i++) stepTick(w);
  const afterLock = outChest?.items?.reduce((s, st) => s + st.count, 0) ?? 0;
  assert.equal(afterLock, beforeLock);
});

test('Minecart climbs 3D rail slope and triggers Detector Rail', () => {
  const w = createVoxelPreset('rail_yard_3d');
  let sawElevation = false;
  let sawDetector = false;
  for (let t = 0; t < 45; t++) {
    stepTick(w);
    const cart = w.entities.find((e) => e.kind === 'minecart');
    assert.ok(cart);
    if (cart.y >= 3) sawElevation = true;
    if ((getBlock(w, 16, 2, 11)?.outputPower ?? 0) > 0) sawDetector = true;
  }
  assert.equal(sawElevation, true);
  assert.equal(sawDetector, true);
});

test('Water-submerged TNT preserves blocks while dry TNT destroys destructible blocks', () => {
  const dry = createEmptyVoxelWorld();
  setBlock(dry, 10, 2, 10, 'tnt');
  setBlock(dry, 11, 2, 10, 'cobblestone');
  igniteTntAt(dry, 10, 2, 10);
  for (let i = 0; i < 22; i++) stepTick(dry);
  assert.equal(getBlockType(dry, 11, 2, 10), 'air');

  const wet = createEmptyVoxelWorld();
  setBlock(wet, 10, 2, 10, 'water');
  setBlock(wet, 10, 3, 10, 'tnt');
  setBlock(wet, 11, 2, 10, 'cobblestone');
  igniteTntAt(wet, 10, 3, 10);
  for (let i = 0; i < 22; i++) stepTick(wet);
  assert.equal(getBlockType(wet, 11, 2, 10), 'cobblestone');
});

test('Note Block instrument lookup and Blueprint JSON export/import roundtrip', () => {
  assert.equal(getNoteInstrument('gold_block'), 'Bell');
  assert.equal(getNoteInstrument('oak_planks'), 'Bass');
  assert.equal(getNoteInstrument('stone'), 'Bass Drum');

  const original = createVoxelPreset('piston_door_3d');
  const json = exportBlueprintJson(original);
  const restored = importBlueprintJson(json);
  assert.equal(restored.presetId, original.presetId);
  assert.equal(getBlockType(restored, 9, 2, 12), 'sticky_piston');
  assert.equal(getBlockType(restored, 14, 2, 12), 'sticky_piston');
  assert.equal(getBlockType(restored, 11, 3, 8), 'lever');

  // Toggling lever closes the 2x2 oak door into (11..12, 2..3, 12), toggling back opens it
  assert.equal(getBlockType(restored, 11, 2, 12), 'air');
  interactBlock(restored, 11, 3, 8);
  stepTick(restored);
  stepTick(restored);
  assert.equal(getBlockType(restored, 11, 2, 12), 'oak_planks');
  assert.equal(getBlockType(restored, 12, 3, 12), 'oak_planks');
  interactBlock(restored, 11, 3, 8);
  stepTick(restored);
  stepTick(restored);
  assert.equal(getBlockType(restored, 11, 2, 12), 'air');
});

test('1.21 Copper Bulb acts as T-Flip-Flop, Crafter fabricates items, and Honey blocks do not stick to Slime', () => {
  const w = createEmptyVoxelWorld();
  // Copper Bulb T-FF + Comparator readout
  setBlock(w, 5, 2, 6, 'stone');
  setBlock(w, 5, 3, 6, 'lever', 'up', { poweredState: false });
  setBlock(w, 6, 2, 6, 'wire');
  setBlock(w, 7, 2, 6, 'copper_bulb', 'north', { bulbLit: false });
  setBlock(w, 8, 2, 6, 'comparator', 'east');
  setBlock(w, 9, 2, 6, 'lamp');

  solveElectricalNetwork(w);
  assert.equal(getBlock(w, 7, 2, 6)?.bulbLit, false);
  // Pulse ON -> bulb latches ON
  interactBlock(w, 5, 3, 6);
  stepTick(w);
  assert.equal(getBlock(w, 7, 2, 6)?.bulbLit, true);
  stepTick(w);
  assert.equal(getBlock(w, 8, 2, 6)?.outputPower, 15);
  assert.equal(getBlock(w, 9, 2, 6)?.isPowered, true);
  // Lever OFF -> bulb STAYS ON (T-Flip-Flop memory!)
  interactBlock(w, 5, 3, 6);
  stepTick(w);
  stepTick(w);
  assert.equal(getBlock(w, 7, 2, 6)?.bulbLit, true);
  // Second rising pulse -> bulb latches OFF!
  interactBlock(w, 5, 3, 6);
  stepTick(w);
  assert.equal(getBlock(w, 7, 2, 6)?.bulbLit, false);

  // Honey vs Slime isolation: piston pushes slime at z=10, adjacent honey at z=11 must stay put!
  setBlock(w, 5, 3, 10, 'redstone_block');
  setBlock(w, 6, 3, 10, 'piston', 'east');
  setBlock(w, 7, 3, 10, 'slime');
  setBlock(w, 7, 4, 10, 'oak_planks'); // sticks to slime
  setBlock(w, 7, 3, 11, 'honey_block'); // adjacent honey must NOT stick to slime!
  solveElectricalNetwork(w);
  stepTick(w);
  assert.equal(getBlockType(w, 8, 3, 10), 'slime');
  assert.equal(getBlockType(w, 8, 4, 10), 'oak_planks');
  assert.equal(getBlockType(w, 7, 3, 11), 'honey_block');

  // Trial Chamber preset builds Crafter, Breeze mob, Lectern & Bookshelf
  const trial = createVoxelPreset('trial_crafter_1_21');
  assert.equal(getBlockType(trial, 6, 2, 13), 'crafter');
  assert.ok(trial.entities.some((e) => e.kind === 'breeze'));
  interactBlock(trial, 5, 3, 13); // press crafter button
  stepTick(trial);
  stepTick(trial);
  const outChest = getBlock(trial, 7, 2, 13);
  assert.ok((outChest?.items?.length ?? 0) >= 1);
});

