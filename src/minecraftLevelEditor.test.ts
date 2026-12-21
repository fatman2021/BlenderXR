import test from 'node:test';
import assert from 'node:assert/strict';
import {
  craftSurvivalItem,
  createMinecraftWorld,
  interactMinecraftCell,
  setMinecraftTimeOfDay,
  stepMinecraftTick,
} from './minecraftSimulator';
import {
  applyLevelEditorAt,
  createLevelEditorState,
  cycleVoxelRepeaterDelay,
  exportMinecraftLevelJson,
  exportVoxelSchematicJson,
  generateMinecraftTerrainPreset,
  importMinecraftLevelJson,
  importVoxelSchematicJson,
  paintVoxelSliceCell,
  redoLevelEdit,
  rotateVoxelSchematicCW,
  sampleVoxelOscilloscope,
  stampMinecraftStructure,
  toggleCrafterSlot,
  toggleVoxelComparatorMode,
  undoLevelEdit,
} from './minecraftLevelEditor';
import { consumeBestFood } from './minecraftSurvivalGuide';
import { createVoxelPreset, getBlock, getBlockType, setBlock } from './redstoneVoxelEngine';

test('Minecraft Overworld Level Editor brushes, fill/hollow box, undo/redo, generators, stamps & JSON roundtrip', () => {
  const world = createMinecraftWorld('flat_sandbox');
  const ed = createLevelEditorState();

  // 3x3 Paint brush + Undo/Redo
  ed.brushSize = 3;
  ed.tool = 'paint';
  ed.paintBase = 'wood';
  ed.paintOverlay = 'copper_block';
  applyLevelEditorAt(ed, world, 2, 5);
  assert.equal(world.meta[2][5].ore, 'copper_block');
  assert.equal(world.meta[1][4].ore, 'copper_block');

  undoLevelEdit(ed, world);
  assert.equal(world.meta[2][5].ore, 'none');

  redoLevelEdit(ed, world);
  assert.equal(world.meta[2][5].ore, 'copper_block');

  // 2-click Hollow Box + Fill + Replace
  ed.tool = 'hollow_box';
  ed.paintBase = 'stone';
  ed.paintOverlay = 'obsidian';
  applyLevelEditorAt(ed, world, 0, 0);
  applyLevelEditorAt(ed, world, 3, 3);
  assert.equal(world.meta[0][0].ore, 'obsidian');
  assert.notEqual(world.meta[1][1].ore, 'obsidian');

  // Spawn point & Mob spawner tools
  ed.tool = 'spawn_point';
  applyLevelEditorAt(ed, world, 4, 8);
  assert.equal(world.survival.spawnMarker.row, 4);
  assert.equal(world.survival.spawnMarker.col, 8);

  ed.tool = 'mob_spawner';
  applyLevelEditorAt(ed, world, 5, 8);
  assert.equal(world.meta[5][8].ore, 'mob_spawner');

  // Terrain generator modes & structure stamps
  generateMinecraftTerrainPreset(ed, world, 'sky_island');
  assert.equal(world.circuit.grid[0][0].base, 'air');
  assert.equal(world.circuit.grid[2][2].base, 'dirt');
  assert.equal(world.circuit.grid[2][2].elevation, 2);

  stampMinecraftStructure(ed, world, 'nether_portal', 3, 5);
  assert.equal(world.meta[3][5].ore, 'obsidian');
  assert.equal(world.meta[2][5].ore, 'amethyst_block');

  // JSON Export & Import roundtrip
  const json = exportMinecraftLevelJson(world);
  const freshWorld = createMinecraftWorld('flat_sandbox');
  const freshEd = createLevelEditorState();
  const imp = importMinecraftLevelJson(freshEd, freshWorld, json);
  assert.equal(imp.ok, true);
  assert.equal(freshWorld.meta[3][5].ore, 'obsidian');
  assert.equal(freshWorld.meta[2][5].ore, 'amethyst_block');
});

test('Official 1.21 TimeOfDay cycle, Saturation regen, Trial Chamber & Mace progression', () => {
  const world = createMinecraftWorld('trial_chamber_121');
  assert.equal(world.meta[0][0].ore, 'tuff_bricks');
  assert.equal(world.meta[2][7].ore, 'trial_vault');

  // TimeOfDay Noon vs Midnight light levels
  const noonSky = setMinecraftTimeOfDay(world, 6000);
  assert.equal(noonSky, 15);
  const midnightSky = setMinecraftTimeOfDay(world, 18000);
  assert.equal(midnightSky, 0);
  setMinecraftTimeOfDay(world, 6000);

  // Saturation drains before hunger and restores health at full hunger
  world.survival.hunger = 20;
  world.survival.saturation = 6;
  world.survival.health = 16;
  stepMinecraftTick(world);
  assert.equal(world.survival.health, 17);
  assert.ok(world.survival.saturation < 6);

  world.survival.hunger = 10;
  world.survival.saturation = 0;
  const ate = consumeBestFood(world.player.inventory, world.survival);
  assert.equal(ate.ate, true);
  assert.ok(world.survival.saturation > 0);

  // Trial Vault yields Heavy Core + Breeze Rods -> craft 1.21 Mace
  world.player.inventory.trial_key = 1;
  interactMinecraftCell(world, 2, 7);
  assert.ok((world.player.inventory.heavy_core ?? 0) >= 1);
  assert.ok((world.player.inventory.breeze_rod ?? 0) >= 2);
  const maceRes = craftSurvivalItem(world, 'surv_mace');
  assert.equal(maceRes.crafted, true);
  assert.equal(world.player.inventory.mace, 1);
});

test('Volumetric Redstone 2D Layer Schematic, 90° rotation, Crafter 3x3 slots, Oscilloscope & JSON', () => {
  const vw = createVoxelPreset('trial_crafter_1_21');
  assert.equal(getBlockType(vw, 6, 2, 13), 'crafter');

  // Toggle Crafter slot 0 & slot 4
  assert.equal(toggleCrafterSlot(vw, 6, 2, 13, 0), true);
  assert.equal(toggleCrafterSlot(vw, 6, 2, 13, 4), true);
  assert.equal(getBlock(vw, 6, 2, 13)?.crafterDisabledMask, (1 << 0) | (1 << 4));

  // Paint 2D Y-layer slice & Repeater/Comparator helpers
  const modified = paintVoxelSliceCell(vw, 2, 4, 4, 'repeater', 'east', 1);
  assert.equal(modified, 1);
  assert.equal(cycleVoxelRepeaterDelay(vw, 4, 2, 4), 2);
  setBlock(vw, 4, 2, 5, 'comparator', 'north');
  assert.equal(toggleVoxelComparatorMode(vw, 4, 2, 5), 'subtract');

  // Oscilloscope sampling
  setBlock(vw, 4, 2, 6, 'redstone_block', 'up');
  setBlock(vw, 4, 2, 7, 'wire', 'north');
  paintVoxelSliceCell(vw, 2, 4, 8, 'lamp', 'north', 1);
  const sample = sampleVoxelOscilloscope(vw, [[4, 2, 6], [4, 2, 7], [4, 2, 8], [0, 2, 0]]);
  assert.equal(sample.channels.length, 4);
  assert.equal(sample.channels[0], 15);
  assert.ok(sample.channels[1] >= 14);

  // JSON Export/Import & CW 90° Rotation
  const raw = exportVoxelSchematicJson(vw);
  const vw2 = createVoxelPreset('flat_plot');
  const imp = importVoxelSchematicJson(vw2, raw);
  assert.equal(imp.ok, true);
  assert.equal(getBlock(vw2, 4, 2, 4)?.delay, 2);
  assert.equal(getBlock(vw2, 6, 2, 13)?.crafterDisabledMask, (1 << 0) | (1 << 4));

  const moved = rotateVoxelSchematicCW(vw2);
  assert.ok(moved > 5);
});
