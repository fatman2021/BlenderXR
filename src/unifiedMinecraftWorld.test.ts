import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UNIFIED_COMPOUNDS,
  UNIFIED_DISTRICT_LIST,
  evaluateDistrictGateStatuses,
  getUnifiedCompoundAtXZ,
  isAnyCompoundPadXZ,
  isCausewayColumnXZ,
  merchantsLocalToWorldXZ,
  relicLocalToWorldXZ,
  relicV56LocalToWorldXZ,
  sampleCompoundWalkHeightAt,
  validateCompoundNonOverlap,
  worldToMerchantsLocalXZ,
  worldToRelicLocalXZ,
  worldToRelicV56LocalXZ,
} from './unifiedMinecraftWorld.ts';
import { createVoxelPreset } from './redstoneVoxelEngine.ts';
import { createRobloxPlace } from './robloxEngine.ts';

test('all 9 physical compounds have pairwise non-overlapping bounds inside the Minecraft Overworld', () => {
  assert.equal(UNIFIED_DISTRICT_LIST.length, 9);
  const check = validateCompoundNonOverlap();
  assert.equal(check.valid, true, `Unexpected compound overlaps: ${check.overlaps.join(', ')}`);
});

test('getUnifiedCompoundAtXZ maps spawn points and origins cleanly to their respective districts', () => {
  for (const spec of UNIFIED_DISTRICT_LIST) {
    const atSpawn = getUnifiedCompoundAtXZ(spec.spawnX, spec.spawnZ);
    assert.equal(atSpawn?.id, spec.id, `Spawn for ${spec.id} did not resolve back to itself`);
    const atOrigin = getUnifiedCompoundAtXZ(spec.originX, spec.originZ);
    assert.equal(atOrigin?.id, spec.id, `Origin for ${spec.id} did not resolve back to itself`);
  }
  assert.equal(getUnifiedCompoundAtXZ(220, 220), null);
});

test('causeway paths and outer compound pads reserve flat chunk terrain for structures', () => {
  assert.equal(isCausewayColumnXZ(-10, 0), true);
  assert.equal(isCausewayColumnXZ(10, 0), true);
  assert.equal(isCausewayColumnXZ(-2, -25), true);
  assert.equal(isCausewayColumnXZ(61, -90), true);
  assert.equal(isCausewayColumnXZ(3, 28), true);
  assert.equal(isAnyCompoundPadXZ(UNIFIED_COMPOUNDS.robot_odyssey.originX, UNIFIED_COMPOUNDS.robot_odyssey.originZ), true);
  assert.equal(isAnyCompoundPadXZ(UNIFIED_COMPOUNDS.roblox_island.originX, UNIFIED_COMPOUNDS.roblox_island.originZ), true);
  assert.equal(isAnyCompoundPadXZ(UNIFIED_COMPOUNDS.worcester_campus.originX, UNIFIED_COMPOUNDS.worcester_campus.originZ), true);
  assert.equal(isAnyCompoundPadXZ(UNIFIED_COMPOUNDS.tri_realm_arena.originX, UNIFIED_COMPOUNDS.tri_realm_arena.originZ), true);
  assert.equal(isAnyCompoundPadXZ(UNIFIED_COMPOUNDS.relic_roads.originX, UNIFIED_COMPOUNDS.relic_roads.originZ), true);
  assert.equal(isAnyCompoundPadXZ(UNIFIED_COMPOUNDS.relic_roads_v56.originX, UNIFIED_COMPOUNDS.relic_roads_v56.originZ), true);
  assert.equal(isAnyCompoundPadXZ(UNIFIED_COMPOUNDS.merchants_journey.originX, UNIFIED_COMPOUNDS.merchants_journey.originZ), true);
  assert.equal(isAnyCompoundPadXZ(240, 240), false);

  const w = relicLocalToWorldXZ(-53, -12);
  const back = worldToRelicLocalXZ(w.x, w.z);
  assert.ok(Math.abs(back.x - -53) < 1e-6);
  assert.ok(Math.abs(back.z - -12) < 1e-6);

  const v56w = relicV56LocalToWorldXZ(0, 18);
  assert.ok(Math.abs(v56w.x - UNIFIED_COMPOUNDS.relic_roads_v56.spawnX) < 1e-6);
  assert.ok(Math.abs(v56w.z - UNIFIED_COMPOUNDS.relic_roads_v56.spawnZ) < 1e-6);
  const v56back = worldToRelicV56LocalXZ(v56w.x, v56w.z);
  assert.ok(Math.abs(v56back.x - 0) < 1e-6);
  assert.ok(Math.abs(v56back.z - 18) < 1e-6);

  const mw = merchantsLocalToWorldXZ(18.5, 30.5);
  assert.ok(Math.abs(mw.x - UNIFIED_COMPOUNDS.merchants_journey.spawnX) < 1e-6);
  assert.ok(Math.abs(mw.z - UNIFIED_COMPOUNDS.merchants_journey.spawnZ) < 1e-6);
  const mback = worldToMerchantsLocalXZ(mw.x, mw.z);
  assert.ok(Math.abs(mback.x - 18.5) < 1e-6);
  assert.ok(Math.abs(mback.z - 30.5) < 1e-6);
});

test('sampleCompoundWalkHeightAt computes walkable surface heights for volumetric lab and Roblox obby', () => {
  const vWorld = createVoxelPreset('copper_bulb_tff');
  const volComp = UNIFIED_COMPOUNDS.volumetric_lab;
  const volFloor = sampleCompoundWalkHeightAt(volComp.spawnX, volComp.spawnZ, 2, vWorld, null, null);
  assert.ok(volFloor !== null && volFloor >= volComp.floorY);

  const rbxPlace = createRobloxPlace('obby_tower_classic');
  const rbxComp = UNIFIED_COMPOUNDS.roblox_island;
  const rbxFloor = sampleCompoundWalkHeightAt(rbxComp.originX, rbxComp.originZ, 2, null, rbxPlace, null);
  assert.ok(rbxFloor !== null && rbxFloor >= rbxComp.floorY);
});

test('evaluateDistrictGateStatuses enforces physical task-gated corridor progression', () => {
  const lockedGates = evaluateDistrictGateStatuses({
    creativeMode: false,
    mcPoweredCount: 0,
    mcHasPickaxe: false,
    mcXp: 0,
    odysseyScore: 0,
    robloxCheckpoints: 0,
    relicRelics: 0,
    relicTrust: 0,
    relicV56Act: 0,
    merchantsGold: 100,
    voxelPoweredCount: 0,
  });
  assert.equal(lockedGates.minecraft_hub.unlocked, true);
  assert.equal(lockedGates.volumetric_lab.unlocked, false);
  assert.equal(lockedGates.robot_odyssey.unlocked, false);
  assert.equal(lockedGates.relic_roads.unlocked, false);
  assert.equal(lockedGates.relic_roads_v56.unlocked, false);
  assert.equal(lockedGates.merchants_journey.unlocked, false);

  const unlockedGates = evaluateDistrictGateStatuses({
    creativeMode: false,
    mcPoweredCount: 2,
    mcHasPickaxe: true,
    mcXp: 3,
    odysseyScore: 100,
    robloxCheckpoints: 2,
    relicRelics: 1,
    relicTrust: 2,
    relicV56Act: 1,
    merchantsGold: 200,
    voxelPoweredCount: 1,
  });
  for (const dist of UNIFIED_DISTRICT_LIST) {
    assert.equal(unlockedGates[dist.id].unlocked, true, `${dist.id} should unlock when task requirements are met`);
  }
});

