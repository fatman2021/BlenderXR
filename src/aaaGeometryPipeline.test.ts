import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AAA_ASSET_BUDGETS,
  AAA_FRAME_BUDGET,
  GEOMETRY_PIPELINE_PROFILES,
  evaluateSceneGeometryBudget,
  formatCompactTriCount,
  inferAssetBudgetTier,
  resolveGeometryPipelineMode,
  selectLodLevel,
} from './aaaGeometryPipeline';

test('AAA frame and asset budgets match modern production triangle benchmarks', () => {
  assert.equal(AAA_FRAME_BUDGET.typicalVisibleMinTris, 2_000_000);
  assert.equal(AAA_FRAME_BUDGET.typicalVisibleMaxTris, 4_000_000);
  assert.equal(AAA_FRAME_BUDGET.denseFpsVisibleTris, 8_000_000);
  assert.equal(AAA_FRAME_BUDGET.totalLevelGeometryMinTris, 10_000_000);

  assert.ok(AAA_ASSET_BUDGETS.hero_character.traditionalMinTris >= 80_000);
  assert.ok(AAA_ASSET_BUDGETS.hero_character.traditionalMaxTris >= 250_000);
  assert.ok(AAA_ASSET_BUDGETS.npc.traditionalMinTris >= 50_000);
  assert.ok(AAA_ASSET_BUDGETS.vehicle.traditionalMaxTris >= 150_000);
  assert.ok(AAA_ASSET_BUDGETS.hero_weapon.traditionalMaxTris >= 50_000);
  assert.ok(AAA_ASSET_BUDGETS.hero_structure.virtualizedMaxTris >= 1_500_000);
  assert.ok(AAA_ASSET_BUDGETS.env_prop.virtualizedMaxTris >= 600_000);
  assert.ok(
    GEOMETRY_PIPELINE_PROFILES.virtualized_clusters.radialSegMultiplier >
      GEOMETRY_PIPELINE_PROFILES.traditional_lod.radialSegMultiplier
  );
});

test('selectLodLevel scales discrete LOD0-LOD4 and virtualized clusters by screen coverage', () => {
  const closeTrad = selectLodLevel(4, 2.5, 'traditional_lod', 120_000);
  const midTrad = selectLodLevel(22, 2.5, 'traditional_lod', 120_000);
  const farTrad = selectLodLevel(180, 2.5, 'traditional_lod', 120_000);

  assert.equal(closeTrad.lodLevel, 0);
  assert.equal(closeTrad.triangleRatio, 1.0);
  assert.ok(midTrad.lodLevel >= 1 && midTrad.lodLevel <= 3);
  assert.equal(farTrad.lodLevel, 4);
  assert.ok(farTrad.triangleRatio < midTrad.triangleRatio);

  const closeVirt = selectLodLevel(4, 2.5, 'virtualized_clusters', 600_000);
  const farVirt = selectLodLevel(180, 2.5, 'virtualized_clusters', 600_000);
  assert.ok(closeVirt.clusterCount > farVirt.clusterCount);
  assert.equal(closeVirt.triangleRatio, 1.0);
  assert.ok(farVirt.triangleRatio <= 0.18);
});

test('evaluateSceneGeometryBudget tracks instancing, culling, and real GPU bottlenecks', () => {
  // Instanced 10M-tri scene stays balanced with low draw calls
  const instancedReport = evaluateSceneGeometryBudget(
    [
      { name: 'Alpine Ridge', baseTris: 400_000, instanceCount: 6, distanceMeters: 18, boundingRadiusMeters: 8 },
      { name: 'Pine Forest', baseTris: 20_000, instanceCount: 300, distanceMeters: 28, boundingRadiusMeters: 3 },
      { name: 'Hidden Prop', baseTris: 500_000, instanceCount: 4, inFrustum: false },
    ],
    'virtualized_clusters',
    2
  );
  assert.ok(instancedReport.totalLevelTris >= 10_000_000);
  assert.equal(instancedReport.culledObjects, 4);
  assert.equal(instancedReport.drawCalls, 2); // collapsed via instancing!
  assert.ok(instancedReport.instancedTris > 0);
  assert.equal(instancedReport.bottleneck, 'balanced');

  // Heavy transparency overdraw flags overdraw even with modest tris
  const overdrawReport = evaluateSceneGeometryBudget(
    Array.from({ length: 10 }, (_, i) => ({
      name: `Cloud_${i}`,
      baseTris: 2_000,
      transparent: true,
    })),
    'traditional_lod',
    1
  );
  assert.equal(overdrawReport.bottleneck, 'overdraw');

  // Excessive shadow-casting lights flag shadow_lights
  const shadowReport = evaluateSceneGeometryBudget(
    [{ name: 'Hero House', baseTris: 12_000 }],
    'traditional_lod',
    8
  );
  assert.equal(shadowReport.bottleneck, 'shadow_lights');

  // Excessive uninstanced draw calls flag draw_calls
  const drawCallReport = evaluateSceneGeometryBudget(
    Array.from({ length: 1800 }, (_, i) => ({ name: `Crate_${i}`, baseTris: 120 })),
    'traditional_lod',
    1
  );
  assert.equal(drawCallReport.bottleneck, 'draw_calls');

  assert.equal(inferAssetBudgetTier('Snow Peak 1'), 'terrain_cluster');
  assert.equal(inferAssetBudgetTier('Headland Lighthouse'), 'hero_structure');
  assert.equal(inferAssetBudgetTier('Harbor Patrol Ship'), 'vehicle');
  assert.equal(formatCompactTriCount(2_450_000), '2.45M');
  assert.equal(formatCompactTriCount(114_000), '114.0k');
  assert.equal(resolveGeometryPipelineMode('virtualized_clusters'), 'virtualized_clusters');
  assert.equal(resolveGeometryPipelineMode('unknown'), 'traditional_lod');
});
