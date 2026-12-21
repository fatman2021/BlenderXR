import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BED_HOLE_CENTER,
  RABBIT_HOLE_CENTER,
  UNDERWORLD_FLOOR_Y,
  WATER_LEVEL,
  WORLD_BIOME_LANDMARKS,
  WORLD_MIN_Y,
  attackEndlessMob,
  ensureEndlessEntitiesInRadius,
  getBaseVoxelAt,
  getEndlessSurfaceHeightAt,
  getVoxelAt,
  isBedHoleShaftXZ,
  isBedroomHouseXZ,
  isCoreArenaXZ,
  isRabbitHoleShaftXZ,
  mineEndlessVoxel,
  placeEndlessVoxel,
  raycastEndlessVoxels,
  sampleEndlessColumn,
  stepEndlessEntities,
} from './minecraftEndlessWorld';
import { createMinecraftWorld } from './minecraftSimulator';

test('endless procedural terrain generates oceans, lakes, rivers, valleys, and mountains across large coordinates', () => {
  const seed = 4242;
  const seenBiomes = new Set<string>();

  // Check curated landmarks around origin
  for (const lm of WORLD_BIOME_LANDMARKS) {
    const col = sampleEndlessColumn(seed, Math.floor(lm.x), Math.floor(lm.z));
    seenBiomes.add(col.biome);
  }

  // Sample widely across hundreds of blocks to verify infinite biome & elevation diversity
  let maxTopY = -999;
  let minTopY = 999;
  for (let wx = -420; wx <= 420; wx += 17) {
    for (let wz = -420; wz <= 420; wz += 17) {
      const col = sampleEndlessColumn(seed, wx, wz);
      seenBiomes.add(col.biome);
      if (col.topY > maxTopY) maxTopY = col.topY;
      if (col.topY < minTopY) minTopY = col.topY;
    }
  }

  assert.ok(seenBiomes.has('deep_ocean'), 'Should generate deep oceans');
  assert.ok(seenBiomes.has('lake'), 'Should generate lakes');
  assert.ok(seenBiomes.has('river'), 'Should generate rivers');
  assert.ok(seenBiomes.has('valley') || seenBiomes.has('forest'), 'Should generate valleys/forests');
  assert.ok(seenBiomes.has('mountains') || seenBiomes.has('snow_peaks'), 'Should generate mountains');
  assert.ok(maxTopY >= 11, `Mountain peaks should rise high, got ${maxTopY}`);
  assert.ok(minTopY <= -3, `Ocean basins should dip deep below water level, got ${minTopY}`);
});

test('core [0..5]x[0..9] arena stays aligned at y=1.0 and water level fills rivers/lakes/oceans', () => {
  const world = createMinecraftWorld('plate_door_house', 'modern');
  assert.equal(isCoreArenaXZ(-5, -3), true);
  assert.equal(isCoreArenaXZ(4, 2), true);
  assert.equal(isCoreArenaXZ(-6, -3), false);

  const arenaSurf = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, -3.5, 0.5);
  assert.equal(arenaSurf.groundY, 1.0);
  assert.equal(arenaSurf.inWater, false);

  // River & Ocean landmarks contain water
  const riverLm = WORLD_BIOME_LANDMARKS.find((l) => l.id === 'river_valley')!;
  const riverSurf = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, riverLm.x, riverLm.z);
  assert.equal(riverSurf.inWater, true);

  const oceanLm = WORLD_BIOME_LANDMARKS.find((l) => l.id === 'ocean')!;
  const oceanSurf = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, oceanLm.x, oceanLm.z);
  assert.equal(oceanSurf.inWater, true);
  assert.ok(oceanSurf.waterSurfaceY !== null && oceanSurf.waterSurfaceY <= WATER_LEVEL + 1);

  // Near-origin River Valley bank should be lush valley/forest grass rather than desert sand beach
  const riverBankCol = sampleEndlessColumn(world.endlessSeed, -9, -12);
  assert.notEqual(riverBankCol.biome, 'beach', 'Inland river bank should be grassy valley/forest, not beach');
});

test('universal mining works on endless world terrain, mountain stone/ores, trees, sand, and riverbed clay', () => {
  const world = createMinecraftWorld('survival_day1_meadow', 'modern');
  world.player.pickaxe = 'iron';

  // Find a mountain stone block, a grass/dirt valley block, and an ocean sand/clay block
  const mtnCol = sampleEndlessColumn(world.endlessSeed, -25, -25);
  const mtnMine = mineEndlessVoxel(world, -25, mtnCol.topY, -25);
  assert.equal(mtnMine.mined, true);
  assert.ok((world.player.inventory[mtnMine.droppedItem!] ?? 0) > 0);
  assert.equal(getVoxelAt(world.endlessSeed, world.endlessDeltas, -25, mtnCol.topY, -25), 'air');

  // Mine a deep valley grass block at distant coordinates (+120, +95)
  const farCol = sampleEndlessColumn(world.endlessSeed, 120, 95);
  const farBase = getBaseVoxelAt(world.endlessSeed, 120, farCol.topY, 95);
  assert.notEqual(farBase, 'air');
  const farMine = mineEndlessVoxel(world, 120, farCol.topY, 95);
  assert.equal(farMine.mined, true);

  // Place a cobblestone block at that mined slot
  world.player.inventory.cobblestone = (world.player.inventory.cobblestone || 0) + 2;
  const placed = placeEndlessVoxel(world, 120, farCol.topY, 95, 'cobblestone');
  assert.equal(placed.placed, true);
  assert.equal(getVoxelAt(world.endlessSeed, world.endlessDeltas, 120, farCol.topY, 95), 'cobblestone');

  // Deep abyss bedrock cannot be mined
  const bedRes = mineEndlessVoxel(world, 120, WORLD_MIN_Y, 95);
  assert.equal(bedRes.mined, false);
});

test('3D DDA voxel raycaster accurately hits distant endless world blocks and returns normal', () => {
  const world = createMinecraftWorld('plate_door_house', 'modern');
  const col = sampleEndlessColumn(world.endlessSeed, 12, 8);
  const hit = raycastEndlessVoxels(
    world.endlessSeed,
    world.endlessDeltas,
    12.5,
    col.topY + 4.5,
    8.5,
    0,
    -1,
    0,
    12
  );
  assert.ok(hit !== null);
  assert.equal(hit.wx, 12);
  assert.equal(hit.wz, 8);
  assert.deepEqual(hit.normal, [0, 1, 0]);
});

test('autonomous entities animate, flee from player, chase & attack player, and drop loot on defeat', () => {
  const world = createMinecraftWorld('survival_day1_meadow', 'modern');
  world.circuit.skyLight = 2; // Night time aggro
  world.survival.entities = [
    {
      id: 'test_rabbit',
      kind: 'rabbit',
      row: 3,
      col: 1,
      hp: 4,
      maxHp: 4,
      hostile: false,
      x: 12.0,
      z: 10.0,
      behavior: 'timid_flee',
    },
    {
      id: 'test_zombie',
      kind: 'zombie',
      row: 3,
      col: 1,
      hp: 16,
      maxHp: 16,
      hostile: true,
      x: 18.0,
      z: 10.0,
      behavior: 'hostile_chase',
    },
  ];

  const px = 10.0;
  const pz = 10.0;
  const py = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, px, pz).groundY;

  const initRabbitDist = Math.hypot(12.0 - px, 10.0 - pz);
  const initZombieDist = Math.hypot(18.0 - px, 10.0 - pz);

  for (let i = 0; i < 20; i++) {
    stepEndlessEntities(world, 0.05, px, py, pz);
  }

  const rabbit = world.survival.entities.find((e) => e.id === 'test_rabbit')!;
  const zombie = world.survival.entities.find((e) => e.id === 'test_zombie')!;

  const finalRabbitDist = Math.hypot(rabbit.x! - px, rabbit.z! - pz);
  const finalZombieDist = Math.hypot(zombie.x! - px, zombie.z! - pz);

  assert.equal(rabbit.aiState, 'flee');
  assert.ok(finalRabbitDist > initRabbitDist, 'Rabbit should flee farther away from approaching player');
  assert.ok(finalZombieDist < initZombieDist, 'Zombie should chase closer to the player');
  assert.ok((zombie.animPhase ?? 0) > 1.0, 'Entity animation phase should advance continuously');

  // Put zombie directly in melee strike range and verify windup -> attack damage & Shield block
  zombie.x = px + 1.0;
  zombie.y = py;
  zombie.z = pz;
  const startHp = world.survival.health;
  let sawAttack = false;
  for (let i = 0; i < 25; i++) {
    const fb = stepEndlessEntities(world, 0.05, px, py, pz);
    if (fb.playerDamaged) sawAttack = true;
  }
  assert.equal(sawAttack, true, 'Zombie should wind up and attack player in melee range');
  assert.ok(world.survival.health < startHp, 'Player HP should drop from unblocked zombie attack');

  // Verify Shield blocks 100% of zombie attack
  world.survival.shieldEquipped = true;
  world.survival.shieldRaised = true;
  const hpWithShield = world.survival.health;
  let sawBlock = false;
  for (let i = 0; i < 40; i++) {
    const fb = stepEndlessEntities(world, 0.05, px, py, pz);
    if (fb.blockedByShield) sawBlock = true;
  }
  assert.equal(sawBlock, true, 'Shield should block zombie melee strikes');
  assert.equal(world.survival.health, hpWithShield);

  // Verify attacking zombie reduces HP -> KO -> drops rotten_flesh
  world.survival.swordTier = 'iron';
  for (let hit = 0; hit < 4; hit++) {
    attackEndlessMob(world, 'test_zombie', px, pz);
  }
  assert.equal(zombie.aiState, 'ko');
  assert.ok((world.player.inventory.rotten_flesh ?? 0) >= 1);

  // Verify dynamic biome spawning populates nearby sectors
  ensureEndlessEntitiesInRadius(world, 45, -35);
  assert.ok(world.survival.entities.length >= 4);
});

test('White Rabbit NPC spawns near Spawn, guides player toward Rabbit Hole, and both Y<0 shafts drop cleanly', () => {
  assert.equal(UNDERWORLD_FLOOR_Y, -12);
  assert.ok(WORLD_MIN_Y < UNDERWORLD_FLOOR_Y);
  assert.equal(isRabbitHoleShaftXZ(RABBIT_HOLE_CENTER.x, RABBIT_HOLE_CENTER.z), true);
  assert.equal(isRabbitHoleShaftXZ(0, 0), false);

  assert.equal(isBedroomHouseXZ(-10, -5), true);
  assert.equal(isBedroomHouseXZ(0, 0), false);
  assert.equal(isBedHoleShaftXZ(BED_HOLE_CENTER.x, BED_HOLE_CENTER.z), true);
  assert.equal(isBedHoleShaftXZ(-8, -5), true);
  assert.equal(isBedHoleShaftXZ(-10, -5), false);

  const world = createMinecraftWorld('plate_door_house', 'modern');
  // Verify Bedroom House interior & open Bedside chute down to UNDERWORLD_FLOOR_Y + 1
  assert.equal(getBaseVoxelAt(world.endlessSeed, -10, 0, -5), 'oak_planks');
  assert.equal(getBaseVoxelAt(world.endlessSeed, -10, 1, -5), 'air');
  assert.equal(getBaseVoxelAt(world.endlessSeed, -10, 2, -5), 'air');
  // East doorway facing Spawn
  assert.equal(getBaseVoxelAt(world.endlessSeed, -6, 2, -3), 'air');
  for (let wy = 1; wy >= UNDERWORLD_FLOOR_Y + 1; wy--) {
    assert.equal(
      getBaseVoxelAt(world.endlessSeed, BED_HOLE_CENTER.x, wy, BED_HOLE_CENTER.z),
      'air',
      `Bedside hole must remain open air at Y=${wy}`
    );
    assert.equal(
      getBaseVoxelAt(world.endlessSeed, RABBIT_HOLE_CENTER.x, wy, RABBIT_HOLE_CENTER.z),
      'air',
      `Rabbit hole must remain open air at Y=${wy}`
    );
  }

  // White Rabbit should spawn in front of player Spawn (-3.5, 0.5)
  ensureEndlessEntitiesInRadius(world, -3.5, 0.5);
  const rabbitNpc = world.survival.entities.find((e) => e.id === 'npc_white_rabbit');
  assert.ok(rabbitNpc, 'npc_white_rabbit should spawn near Overworld Spawn');
  assert.equal(rabbitNpc.kind, 'rabbit');
  assert.ok((rabbitNpc.x ?? 99) < 0, 'White Rabbit starts near Spawn (west of x=0) to greet player');

  const startDistToHole = Math.hypot(RABBIT_HOLE_CENTER.x - (rabbitNpc.x ?? 0), RABBIT_HOLE_CENTER.z - (rabbitNpc.z ?? 0));
  // Player walks behind the White Rabbit as it guides East toward the Rabbit Hole
  for (let i = 0; i < 30; i++) {
    const px = (rabbitNpc.x ?? 0) - 2.0;
    const pz = (rabbitNpc.z ?? 0) + 0.5;
    const stepResult = stepEndlessEntities(world, 0.05, px, 1, pz);
    assert.equal(stepResult.playerDamaged, false);
  }
  const endDistToHole = Math.hypot(RABBIT_HOLE_CENTER.x - (rabbitNpc.x ?? 0), RABBIT_HOLE_CENTER.z - (rabbitNpc.z ?? 0));
  assert.ok(endDistToHole < startDistToHole, 'White Rabbit should actively hop closer to RABBIT_HOLE_CENTER while guiding player');
});


