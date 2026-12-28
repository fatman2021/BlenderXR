import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APOLLO_1985_WORKSTATIONS,
  GRAPHICS_QUALITY_PROFILES,
  QUEST_1985_DEMO_META,
  buildTangentNormalFromHeight,
  distributeRenderTilesAcrossApolloFarm,
  refractRay,
  resolveGraphicsProfile,
  schlickFresnel,
} from './apolloGraphicsStandard';

test('Apollo 1985 lineup includes DN550, DN560, DN660A, and DN330 with authentic specs', () => {
  const models = APOLLO_1985_WORKSTATIONS.map((w) => w.model);
  assert.deepEqual(models, ['DN550', 'DN560', 'DN660A', 'DN330']);
  const dn660a = APOLLO_1985_WORKSTATIONS.find((w) => w.model === 'DN660A')!;
  const dn330 = APOLLO_1985_WORKSTATIONS.find((w) => w.model === 'DN330')!;
  assert.equal(dn660a.maxRamMb, 16);
  assert.equal(dn660a.colorMode, 'color');
  assert.equal(dn330.colorMode, 'monochrome');
  assert.equal(QUEST_1985_DEMO_META.nodeCountMin, 100);
  assert.equal(QUEST_1985_DEMO_META.nodeCountMax, 108);
});

test('Modern AAA Target profile strictly exceeds Apollo 1985 minimum baseline', () => {
  const target = resolveGraphicsProfile('aaa_production');
  const minDn550 = GRAPHICS_QUALITY_PROFILES.apollo_dn550;
  assert.equal(target.tier, 'target_aaa');
  assert.equal(minDn550.tier, 'minimum_apollo_1985');
  assert.ok(target.textureSize > minDn550.textureSize);
  assert.ok(target.shadowMapSize > minDn550.shadowMapSize);
  assert.ok(target.waterSegments > minDn550.waterSegments);
  assert.equal(target.enableNormalMaps, true);
  assert.equal(target.enableRoughnessMaps, true);
  assert.equal(target.enablePhysicalMaterials, true);
  assert.equal(target.enableSoftboxLights, true);
  assert.equal(target.enableBloomComposer, true);
  assert.equal(resolveGraphicsProfile('unknown_tier').id, 'aaa_production');
});

test('distributeRenderTilesAcrossApolloFarm covers entire frame deterministically', () => {
  const tiles = distributeRenderTilesAcrossApolloFarm(640, 360, 128, 104);
  assert.equal(tiles.length, 5 * 3);
  const coveredPixels = tiles.reduce((sum, t) => sum + t.width * t.height, 0);
  assert.equal(coveredPixels, 640 * 360);
  assert.ok(tiles.some((t) => t.nodeModel === 'DN550'));
  assert.ok(tiles.some((t) => t.nodeModel === 'DN660A'));
  assert.ok(tiles.every((t) => t.nodeId.startsWith('domain-')));
});

test('schlickFresnel and refractRay satisfy physical optical laws', () => {
  const fNormal = schlickFresnel(1.0, 1.5);
  const fGrazing = schlickFresnel(0.0, 1.5);
  assert.ok(Math.abs(fNormal - 0.04) < 0.002);
  assert.ok(Math.abs(fGrazing - 1.0) < 0.001);

  const straight = refractRay([0, -1, 0], [0, 1, 0], 1 / 1.5);
  assert.ok(straight !== null);
  assert.ok(Math.abs(straight![1] + 1) < 1e-5);

  // Total internal reflection when exiting glass at shallow grazing angle
  const tir = refractRay([0.95, 0.312, 0], [0, -1, 0], 1.5);
  assert.equal(tir, null);
});

test('buildTangentNormalFromHeight generates unit-length tangent normals', () => {
  const w = 4;
  const h = 4;
  const flat = new Float32Array(w * h).fill(0.5);
  const nrmFlat = buildTangentNormalFromHeight(flat, w, h, 2.0);
  assert.equal(nrmFlat.length, w * h * 4);
  // Flat surface points straight up (+Z): RGB ~(128, 128, 255)
  assert.ok(Math.abs(nrmFlat[0] - 128) <= 1);
  assert.ok(Math.abs(nrmFlat[1] - 128) <= 1);
  assert.equal(nrmFlat[2], 255);

  const ramp = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) ramp[y * w + x] = x / (w - 1);
  }
  const nrmRamp = buildTangentNormalFromHeight(ramp, w, h, 2.0);
  assert.notEqual(nrmRamp[4], 128);
});
