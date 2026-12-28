/**
 * Modern AAA Real-Time Geometry Budget, LOD0–LOD4 & Virtualized Geometry Pipeline Engine.
 * Pure, DOM-free domain module tracking triangle budgets, instancing, culling,
 * draw calls, shadow-casting lights, transparency overdraw, and bottleneck analysis.
 */

export type GeometryPipelineMode = 'traditional_lod' | 'virtualized_clusters';

export type AssetBudgetTier =
  | 'hero_character'
  | 'npc'
  | 'vehicle'
  | 'hero_weapon'
  | 'env_prop'
  | 'hero_structure'
  | 'terrain_cluster';

export interface AssetBudgetSpec {
  id: AssetBudgetTier;
  label: string;
  traditionalMinTris: number;
  traditionalMaxTris: number;
  virtualizedMinTris: number;
  virtualizedMaxTris: number;
  examples: string;
}

export const AAA_FRAME_BUDGET = {
  typicalVisibleMinTris: 2_000_000,
  typicalVisibleMaxTris: 4_000_000,
  denseFpsVisibleTris: 8_000_000,
  totalLevelGeometryMinTris: 10_000_000,
  maxDrawCallsOptimal: 1_500,
  maxDrawCallsWarning: 3_000,
  maxShadowCastingLightsOptimal: 4,
  maxTransparentOverdrawRatio: 0.25,
} as const;

export const AAA_ASSET_BUDGETS: Record<AssetBudgetTier, AssetBudgetSpec> = {
  hero_character: {
    id: 'hero_character',
    label: 'Hero Character',
    traditionalMinTris: 80_000,
    traditionalMaxTris: 250_000,
    virtualizedMinTris: 120_000,
    virtualizedMaxTris: 400_000,
    examples: 'RDR2 Arthur ~57k · FF7R Cloud ~114k · DMC5 Dante ~190k',
  },
  npc: {
    id: 'npc',
    label: 'Standard NPC / Enemy',
    traditionalMinTris: 50_000,
    traditionalMaxTris: 100_000,
    virtualizedMinTris: 60_000,
    virtualizedMaxTris: 150_000,
    examples: 'Crowd & combat characters with distance LOD scaling',
  },
  vehicle: {
    id: 'vehicle',
    label: 'Hero Vehicle',
    traditionalMinTris: 80_000,
    traditionalMaxTris: 150_000,
    virtualizedMinTris: 120_000,
    virtualizedMaxTris: 350_000,
    examples: 'Racing and open-world vehicles with interior & chassis detail',
  },
  hero_weapon: {
    id: 'hero_weapon',
    label: 'Hero Weapon (Viewmodel)',
    traditionalMinTris: 10_000,
    traditionalMaxTris: 50_000,
    virtualizedMinTris: 25_000,
    virtualizedMaxTris: 100_000,
    examples: 'Close-camera first-person viewmodels',
  },
  env_prop: {
    id: 'env_prop',
    label: 'Environment Prop',
    traditionalMinTris: 1_000,
    traditionalMaxTris: 10_000,
    virtualizedMinTris: 30_000,
    virtualizedMaxTris: 600_000,
    examples: 'Modular furniture, lamps, trees, crates, architectural trim',
  },
  hero_structure: {
    id: 'hero_structure',
    label: 'Hero Structure / Landmark',
    traditionalMinTris: 100_000,
    traditionalMaxTris: 250_000,
    virtualizedMinTris: 400_000,
    virtualizedMaxTris: 1_500_000,
    examples: 'Lighthouses, stone viaduct bridges, domes, citadels',
  },
  terrain_cluster: {
    id: 'terrain_cluster',
    label: 'Terrain / Mountain Cluster',
    traditionalMinTris: 25_000,
    traditionalMaxTris: 200_000,
    virtualizedMinTris: 150_000,
    virtualizedMaxTris: 600_000,
    examples: 'Sculpted ridge peaks, cliffs, fjord shorelines',
  },
};

export interface GeometryPipelineProfile {
  id: GeometryPipelineMode;
  label: string;
  shortLabel: string;
  radialSegMultiplier: number;
  terrainSegments: number;
  enableInstancing: boolean;
  clusterSizeTris: number;
  description: string;
}

export const GEOMETRY_PIPELINE_PROFILES: Record<GeometryPipelineMode, GeometryPipelineProfile> = {
  traditional_lod: {
    id: 'traditional_lod',
    label: 'Traditional LOD (LOD0–LOD4)',
    shortLabel: 'LOD0–4',
    radialSegMultiplier: 1.0,
    terrainSegments: 28,
    enableInstancing: true,
    clusterSizeTris: 0,
    description:
      'Discrete LOD0–LOD4 distance meshes, frustum culling, and normal-mapped silhouettes targeting 1k–20k props and 80k–200k heroes.',
  },
  virtualized_clusters: {
    id: 'virtualized_clusters',
    label: 'Virtualized Geometry (Clusters)',
    shortLabel: 'VirtGeom',
    radialSegMultiplier: 1.45,
    terrainSegments: 44,
    enableInstancing: true,
    clusterSizeTris: 128,
    description:
      'Screen-space micro-polygon cluster streaming (Nanite-style) targeting 30k–600k+ static meshes and 1.5M+ hero landmarks without LOD pop-in.',
  },
};

export type LodLevel = 0 | 1 | 2 | 3 | 4;

export interface LodSelectionResult {
  lodLevel: LodLevel;
  triangleRatio: number;
  clusterCount: number;
  pixelCoverage: number;
}

/**
 * Selects discrete LOD0–LOD4 level for traditional pipelines or calculates active
 * screen-space micro-polygon clusters for virtualized geometry pipelines.
 */
export function selectLodLevel(
  distanceMeters: number,
  boundingRadiusMeters: number,
  pipelineMode: GeometryPipelineMode,
  baseTris: number,
  viewportHeightPx = 900,
  fovDeg = 50
): LodSelectionResult {
  const safeDist = Math.max(0.1, distanceMeters);
  const safeRadius = Math.max(0.1, boundingRadiusMeters);
  const safeTris = Math.max(1, Math.round(baseTris));
  const halfFovRad = (Math.max(15, Math.min(120, fovDeg)) * Math.PI) / 360;
  const projectedHeightPx =
    (safeRadius * 2 * viewportHeightPx) / (2 * safeDist * Math.tan(halfFovRad));
  const pixelCoverage = Math.max(0, Math.min(2, projectedHeightPx / Math.max(1, viewportHeightPx)));

  if (pipelineMode === 'virtualized_clusters') {
    const clusterTris = GEOMETRY_PIPELINE_PROFILES.virtualized_clusters.clusterSizeTris;
    // Scale streamed cluster ratio dynamically from projected screen coverage
    const ratio =
      pixelCoverage >= 0.45 ? 1.0 :
      pixelCoverage >= 0.22 ? 0.65 :
      pixelCoverage >= 0.1 ? 0.38 :
      pixelCoverage >= 0.04 ? 0.18 : 0.08;
    const totalClusters = Math.max(1, Math.ceil((safeTris * ratio) / clusterTris));
    const lodLevel: LodLevel =
      ratio >= 0.9 ? 0 : ratio >= 0.6 ? 1 : ratio >= 0.35 ? 2 : ratio >= 0.15 ? 3 : 4;
    return {
      lodLevel,
      triangleRatio: ratio,
      clusterCount: totalClusters,
      pixelCoverage: Math.round(pixelCoverage * 1000) / 1000,
    };
  }

  // Traditional discrete LOD0–LOD4 switching by screen coverage
  if (pixelCoverage >= 0.35) {
    return { lodLevel: 0, triangleRatio: 1.0, clusterCount: 1, pixelCoverage: Math.round(pixelCoverage * 1000) / 1000 };
  }
  if (pixelCoverage >= 0.18) {
    return { lodLevel: 1, triangleRatio: 0.55, clusterCount: 1, pixelCoverage: Math.round(pixelCoverage * 1000) / 1000 };
  }
  if (pixelCoverage >= 0.09) {
    return { lodLevel: 2, triangleRatio: 0.3, clusterCount: 1, pixelCoverage: Math.round(pixelCoverage * 1000) / 1000 };
  }
  if (pixelCoverage >= 0.04) {
    return { lodLevel: 3, triangleRatio: 0.15, clusterCount: 1, pixelCoverage: Math.round(pixelCoverage * 1000) / 1000 };
  }
  return { lodLevel: 4, triangleRatio: 0.06, clusterCount: 1, pixelCoverage: Math.round(pixelCoverage * 1000) / 1000 };
}

export interface SceneGeometryInputItem {
  name: string;
  tier?: AssetBudgetTier;
  baseTris: number;
  instanceCount?: number;
  distanceMeters?: number;
  boundingRadiusMeters?: number;
  inFrustum?: boolean;
  transparent?: boolean;
  skinned?: boolean;
}

export type FrameBottleneckKind =
  | 'balanced'
  | 'draw_calls'
  | 'overdraw'
  | 'shadow_lights'
  | 'skinned_deformation'
  | 'triangle_budget';

export interface SceneGeometryBudgetReport {
  pipelineMode: GeometryPipelineMode;
  totalLevelTris: number;
  visibleTris: number;
  instancedTris: number;
  culledObjects: number;
  drawCalls: number;
  shadowCastingLights: number;
  transparentDrawRatio: number;
  skinnedMeshCount: number;
  clusterCount: number;
  lodHistogram: [number, number, number, number, number];
  budgetUtilizationPct: number;
  frameTier: 'lightweight' | 'aaa_target_2m_4m' | 'aaa_dense_4m_8m' | 'over_8m_budget';
  bottleneck: FrameBottleneckKind;
  summary: string;
}

/**
 * Classifies a scene object name into its corresponding AAA asset budget tier.
 */
export function inferAssetBudgetTier(name: string): AssetBudgetTier {
  const lower = (name || '').toLowerCase();
  if (/(mountain|peak|cliff|ridge|terrain|canyon|glacier|fjord)/.test(lower)) return 'terrain_cluster';
  if (/(lighthouse|bridge|arch|dome|citadel|tower|cathedral|building|castle|temple|reactor)/.test(lower)) {
    return 'hero_structure';
  }
  if (/(hero|player|character|protagonist|dante|cloud|arthur|robot|armrig|docock)/.test(lower)) {
    return 'hero_character';
  }
  if (/(npc|enemy|crowd|guard|villager)/.test(lower)) return 'npc';
  if (/(vehicle|car|ship|boat|vessel|truck|bike|rover)/.test(lower)) return 'vehicle';
  if (/(weapon|sword|rifle|pistol|gun|blade|bow)/.test(lower)) return 'hero_weapon';
  return 'env_prop';
}

/**
 * Evaluates frame geometry budget and real GPU bottleneck drivers (draw calls,
 * overdraw, shadow-casting lights, skinning, and triangle count).
 */
export function evaluateSceneGeometryBudget(
  items: SceneGeometryInputItem[],
  pipelineMode: GeometryPipelineMode,
  shadowCastingLights = 1,
  isSoftwareGl = false
): SceneGeometryBudgetReport {
  let totalLevelTris = 0;
  let visibleTris = 0;
  let instancedTris = 0;
  let culledObjects = 0;
  let drawCalls = 0;
  let transparentCount = 0;
  let skinnedMeshCount = 0;
  let clusterCount = 0;
  const lodHistogram: [number, number, number, number, number] = [0, 0, 0, 0, 0];

  const enableInstancing = GEOMETRY_PIPELINE_PROFILES[pipelineMode].enableInstancing;

  for (const item of items) {
    const instances = Math.max(1, Math.round(item.instanceCount ?? 1));
    const itemTotal = Math.max(0, Math.round(item.baseTris)) * instances;
    totalLevelTris += itemTotal;

    if (item.inFrustum === false) {
      culledObjects += instances;
      continue;
    }

    const lod = selectLodLevel(
      item.distanceMeters ?? 14,
      item.boundingRadiusMeters ?? 2.2,
      pipelineMode,
      item.baseTris
    );
    const activeTris = Math.round(item.baseTris * lod.triangleRatio) * instances;
    visibleTris += activeTris;
    if (instances > 1) instancedTris += activeTris;
    lodHistogram[lod.lodLevel] += instances;
    clusterCount += lod.clusterCount * (enableInstancing ? 1 : instances);

    // Instanced meshes collapse repeated geometry into a single draw call
    drawCalls += enableInstancing && instances > 1 ? 1 : instances;
    if (item.transparent) transparentCount += instances;
    if (item.skinned) skinnedMeshCount += instances;
  }

  const totalVisibleInstances = Math.max(1, items.reduce((s, it) => s + (it.inFrustum === false ? 0 : Math.max(1, it.instanceCount ?? 1)), 0));
  const transparentDrawRatio = Math.round((transparentCount / totalVisibleInstances) * 1000) / 1000;
  const budgetCap = isSoftwareGl ? AAA_FRAME_BUDGET.typicalVisibleMinTris : AAA_FRAME_BUDGET.denseFpsVisibleTris;
  const budgetUtilizationPct = Math.round((visibleTris / budgetCap) * 1000) / 10;

  let frameTier: SceneGeometryBudgetReport['frameTier'] = 'lightweight';
  if (visibleTris > AAA_FRAME_BUDGET.denseFpsVisibleTris) frameTier = 'over_8m_budget';
  else if (visibleTris >= AAA_FRAME_BUDGET.typicalVisibleMaxTris) frameTier = 'aaa_dense_4m_8m';
  else if (visibleTris >= AAA_FRAME_BUDGET.typicalVisibleMinTris) frameTier = 'aaa_target_2m_4m';

  let bottleneck: FrameBottleneckKind = 'balanced';
  if (drawCalls > AAA_FRAME_BUDGET.maxDrawCallsWarning) bottleneck = 'draw_calls';
  else if (transparentDrawRatio > AAA_FRAME_BUDGET.maxTransparentOverdrawRatio && items.length >= 4) bottleneck = 'overdraw';
  else if (shadowCastingLights > AAA_FRAME_BUDGET.maxShadowCastingLightsOptimal) bottleneck = 'shadow_lights';
  else if (skinnedMeshCount > 12) bottleneck = 'skinned_deformation';
  else if (visibleTris > AAA_FRAME_BUDGET.denseFpsVisibleTris) bottleneck = 'triangle_budget';
  else if (drawCalls > AAA_FRAME_BUDGET.maxDrawCallsOptimal) bottleneck = 'draw_calls';

  const modeLabel = GEOMETRY_PIPELINE_PROFILES[pipelineMode].shortLabel;
  const summary =
    `${modeLabel}: ${formatCompactTriCount(visibleTris)} visible / ${formatCompactTriCount(totalLevelTris)} level tris · ` +
    `${drawCalls} draw calls · ${culledObjects} culled · ${shadowCastingLights} shadow lights · ` +
    `bottleneck: ${bottleneck.replace('_', ' ')}`;

  return {
    pipelineMode,
    totalLevelTris,
    visibleTris,
    instancedTris,
    culledObjects,
    drawCalls,
    shadowCastingLights,
    transparentDrawRatio,
    skinnedMeshCount,
    clusterCount,
    lodHistogram,
    budgetUtilizationPct,
    frameTier,
    bottleneck,
    summary,
  };
}

export function formatCompactTriCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(2)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`;
  return String(Math.round(count));
}

export function resolveGeometryPipelineMode(id?: string): GeometryPipelineMode {
  return id === 'virtualized_clusters' ? 'virtualized_clusters' : 'traditional_lod';
}
