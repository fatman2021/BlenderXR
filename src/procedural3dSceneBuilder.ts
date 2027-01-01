import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  buildTangentNormalFromHeight,
  resolveGraphicsProfile,
  type GraphicsQualityProfile,
  type GraphicsQualityStandardId,
} from './apolloGraphicsStandard';
import {
  GEOMETRY_PIPELINE_PROFILES,
  resolveGeometryPipelineMode,
  type GeometryPipelineMode,
} from './aaaGeometryPipeline';
import {
  analyzePromptIntelligence,
  type CorpusArchetypeId,
  type PromptAspectRatio,
} from './promptIntelligenceEngine';
import {
  attachOpticsEffects,
  buildCorpusArchetypeScene,
  buildExtendedCompositeObject,
  type ExtendedSceneObjectType,
  type SceneOptics3D,
} from './corpusSceneArchetypes';
import {
  computeBalancedPbrLighting,
  ensureUniqueSceneProvenance,
  mintUniqueGenerationSeed,
} from './sceneUniquenessEngine';
import {
  animateLivingEntityRig,
  buildLivingEntityGroup,
  detectLivingEntitiesFromPrompt,
  isLivingEntityType,
  LIVING_ENTITY_TYPES,
  type LivingEntityRig,
  type LivingEntityType,
} from './livingEntities3D';
import {
  enhanceSceneComposition,
  type SceneQualityAudit,
} from './sceneCompositionEngine';
import {
  buildFullAtmosphereRig,
  type AtmosphereBiome,
} from './sceneAtmosphere3D';
import {
  AI_MAX_SCENE_OBJECTS,
  analyzeSceneComplexity,
  repairTruncatedJsonText,
  rescueTruncatedObjectsArray,
} from './aiContentEngine';
import {
  sanitizeProceduralMaterialSpec,
  sanitizeProceduralMeshSpec,
  sanitizeProceduralTextureSpec,
  synthesizeMaterialSpecFromLabel,
  synthesizeMeshSpecFromLabel,
  synthesizeTextureSpecFromLabel,
  type ProceduralMaterialSpec,
  type ProceduralMeshSpec,
  type ProceduralTextureSpec,
} from './infiniteProceduralAssets';
import {
  buildSynthesizedUniqueObject,
  buildThreeGeometryFromSpec,
  buildThreeMaterialFromInfiniteSpec,
  buildThreeObjectFromMeshSpec,
  createUnboundedTexturesForName,
} from './infiniteProceduralAssets3D';
import {
  buildProceduralPrimitiveVariantSpec,
  buildUniqueProceduralMaterial,
  fitGeometryToBounds,
} from './proceduralVarietyEngine';

export type {
  SceneQualityAudit,
  AtmosphereBiome,
  ProceduralMeshSpec,
  ProceduralTextureSpec,
  ProceduralMaterialSpec,
};

export type {
  GraphicsQualityStandardId,
  GraphicsQualityProfile,
  GeometryPipelineMode,
  SceneOptics3D,
  CorpusArchetypeId,
  PromptAspectRatio,
  LivingEntityType,
  LivingEntityRig,
};
export { LIVING_ENTITY_TYPES, isLivingEntityType, detectLivingEntitiesFromPrompt };

let rectAreaLibInitialized = false;

// ============================================================================
// Procedural 3D Scene Builder & Gemini Scene-Description Schema
// Target standard: Modern AAA / Production PBR (512px albedo/normal/roughness
// maps, atmospheric scattering sky + sun corona, optical water Fresnel,
// refractive glass/crystal, 3-point + softbox lighting, contact shadows, and
// HDR bloom). Minimum baseline: Apollo/Domain 1985 (DN330/550/560/660A).
// Zero external asset dependencies.
// ============================================================================

export type SceneEnvironmentType =
  | 'outdoor_day'
  | 'sunset'
  | 'night'
  | 'storm'
  | 'studio'
  | 'interior'
  | 'underwater'
  | 'space';

export type SceneGroundType =
  | 'grass'
  | 'sand'
  | 'water'
  | 'asphalt'
  | 'concrete'
  | 'wood'
  | 'marble'
  | 'rock'
  | 'snow'
  | 'grid'
  | 'none';

export type SceneTextureKind =
  | 'none'
  | 'stone'
  | 'brick'
  | 'wood'
  | 'metal'
  | 'concrete'
  | 'grass'
  | 'sand'
  | 'water'
  | 'marble'
  | 'bark'
  | 'glass'
  | 'grid'
  | 'fabric'
  | (string & {});

export type SceneObjectType =
  | 'box'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'torus_knot'
  | 'capsule'
  | 'plane'
  | 'icosahedron'
  | 'ring'
  | 'dodecahedron'
  | 'tree'
  | 'pine_tree'
  | 'building'
  | 'house'
  | 'column'
  | 'arch'
  | 'bridge'
  | 'mountain'
  | 'rock'
  | 'lighthouse'
  | 'vehicle'
  | 'reactor'
  | 'lamp_post'
  | 'crystal'
  | 'planet'
  | 'cloud'
  | 'water_tower'
  | 'robot'
  | 'table'
  | 'chair'
  | 'wheel'
  | 'dome'
  | ExtendedSceneObjectType
  | LivingEntityType
  | (string & {});

export type SceneObjectAnimation =
  | 'none'
  | 'spin_y'
  | 'spin_x'
  | 'float'
  | 'pulse'
  | 'sway'
  | 'orbit_origin';

export type SceneCameraMotion = 'orbit' | 'dolly' | 'pan' | 'crane' | 'static';

export interface SceneMaterial3D {
  colorHex: string;
  metalness: number;
  roughness: number;
  emissiveHex?: string;
  emissiveIntensity?: number;
  clearcoat?: number;
  transmission?: number;
  opacity?: number;
  texture: SceneTextureKind;
  proceduralTexture?: ProceduralTextureSpec;
  customMaterial?: ProceduralMaterialSpec;
}

export interface SceneObjectPhysics3D {
  bodyType?: 'dynamic' | 'fixed';
  mass?: number;
  friction?: number;
  restitution?: number;
}

export interface SceneObjectLodProfile {
  tiers: Array<{
    lod: number;
    distanceM: number;
    triangleRatio: number;
    cullShadow: boolean;
  }>;
  boundingRadiusM: number;
  castShadow: boolean;
  receiveShadow: boolean;
  instancedRepeatCount: number;
}

export interface SceneObjectUvChannel {
  channel: number;
  semantic: string;
  tiling: [number, number];
  offset: [number, number];
  rotationDeg: number;
  projection: 'uv' | 'triplanar' | 'box' | 'cylindrical' | 'spherical';
}

export interface SceneObjectSolverBinding {
  role:
    | 'hero_active'
    | 'rigid_body'
    | 'collider_static'
    | 'sensor'
    | 'particle_emitter'
    | 'field_source'
    | 'fluid_boundary'
    | 'deformable_anchor'
    | 'living_agent'
    | 'stage_prop';
  domain: string;
  couplingMode: 'two_way' | 'one_way' | 'kinematic' | 'visual';
  dampingLinear: number;
  dampingAngular: number;
  collisionLayer: string;
  substepsHint: number;
}

export interface SimulationJsonManifest {
  schemaVersion: 'ultra-sim-json-v1';
  domain: 'blender' | 'classical' | 'quantum' | 'procedural_scene' | 'hybrid';
  solverFamily: string;
  governingEquations: string[];
  integrationScheme: string;
  stabilityNotes: string;
  timestepSec: number;
  substeps: number;
  discretization: {
    elementCount: number;
    instanceCount: number;
    estimatedVertices: number;
    estimatedTriangles: number;
    meshTopologyKinds: string[];
  };
  boundaryConditions: string[];
  physicalConstants: Record<string, number | string>;
  materialPbrChannels: string[];
  stageProfile: {
    environment: SceneEnvironmentType;
    groundType: SceneGroundType;
    groundSizeM: number;
    lightingRig: string;
  };
  telemetrySummary: string;
  keywords: string[];
}

export interface SceneDetailManifest {
  schemaVersion: 'ultra-scene-json-v1';
  precisionDecimals: number;
  objectCount: number;
  totalInstanceCount: number;
  uniqueMeshCount: number;
  uniqueMaterialCount: number;
  uniqueTextureCount: number;
  estimatedVertices: number;
  estimatedTriangles: number;
  estimatedDrawCalls: number;
  worldBounds: {
    min: [number, number, number];
    max: [number, number, number];
    center: [number, number, number];
    dimensions: [number, number, number];
    radiusM: number;
  };
  physicsSummary: {
    dynamicCount: number;
    fixedCount: number;
    totalMassKg: number;
    avgFriction: number;
    avgRestitution: number;
  };
  lightingSummary: {
    pointLightCount: number;
    sunColorHex: string;
    sunElevationDeg: number;
    sunAzimuthDeg: number;
    exposure: number;
    hasVolumetricFog: boolean;
  };
  pbrChannelInventory: string[];
  animationSummary: Record<string, number>;
  cameraChoreography: Array<{
    act: number;
    label: string;
    timeRatio: number;
    position: [number, number, number];
    target: [number, number, number];
    fov: number;
  }>;
  lodTiers: number[];
  negativeConstraintCount: number;
  materialNoteCount: number;
  keywordCount: number;
}

export interface SceneObject3D {
  name: string;
  type: SceneObjectType;
  pos: [number, number, number];
  rot: [number, number, number];
  scale: [number, number, number];
  material: SceneMaterial3D;
  secondaryColorHex?: string;
  animation: SceneObjectAnimation;
  grounded: boolean;
  repeatCount?: number;
  repeatSpread?: number;
  physics?: SceneObjectPhysics3D;
  customMesh?: ProceduralMeshSpec;
  lodProfile?: SceneObjectLodProfile;
  uvChannels?: SceneObjectUvChannel[];
  solverBinding?: SceneObjectSolverBinding;
  surfaceDetailNotes?: string[];
}

export interface ScenePointLight3D {
  colorHex: string;
  intensity: number;
  pos: [number, number, number];
  distance: number;
}

export interface SceneDescription3D {
  title: string;
  summary: string;
  environment: SceneEnvironmentType;
  sky: {
    zenithHex: string;
    horizonHex: string;
    groundHex: string;
    cloudDensity: number;
    stars: boolean;
  };
  fog: {
    colorHex: string;
    density: number;
  };
  ground: {
    type: SceneGroundType;
    colorHex: string;
    roughness: number;
    waveHeight: number;
    size: number;
  };
  lighting: {
    sunColorHex: string;
    sunIntensity: number;
    sunElevationDeg: number;
    sunAzimuthDeg: number;
    hemiSkyHex: string;
    hemiGroundHex: string;
    hemiIntensity: number;
    ambientIntensity: number;
    exposure: number;
    pointLights: ScenePointLight3D[];
  };
  camera: {
    position: [number, number, number];
    target: [number, number, number];
    fov: number;
    motion: SceneCameraMotion;
    orbitSpeed: number;
  };
  objects: SceneObject3D[];
  aspectRatio?: PromptAspectRatio;
  optics?: SceneOptics3D;
  negativeConstraints?: string[];
  materialNotes?: string[];
  sourceKeywords?: string[];
  archetype?: CorpusArchetypeId;
  generationId?: string;
  generationSeed?: number;
  uniquenessHash?: string;
  generatedAtIso?: string;
  synthesisMode?: 'procedural_scratch' | 'gemini_unique';
  qualityAudit?: SceneQualityAudit;
  liveSim?: {
    domain: 'blender' | 'classical' | 'quantum';
    labId: string;
  };
  pacingProfile?: 'open_world_action' | 'looter_arpg' | 'curated_soulslike' | 'mmorpg_sandbox';
  narrativePacing?: {
    architecture: 'linear_action' | 'open_world_aaa';
    beatKind:
      | 'poi_weenie'
      | 'walk_and_talk'
      | 'combat_arena'
      | 'puzzle_room'
      | 'cutscene'
      | 'act_cinematic'
      | 'hub_vista'
      | 'set_piece_boss';
    targetDurationSec: number;
    nextLandmarkDistM: number;
  };
  simulationManifest?: SimulationJsonManifest;
  sceneDetailManifest?: SceneDetailManifest;
}

// ---------- Validation / sanitization helpers ----------

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_ENVS: ReadonlySet<SceneEnvironmentType> = new Set([
  'outdoor_day',
  'sunset',
  'night',
  'storm',
  'studio',
  'interior',
  'underwater',
  'space',
]);
const VALID_GROUNDS: ReadonlySet<SceneGroundType> = new Set([
  'grass',
  'sand',
  'water',
  'asphalt',
  'concrete',
  'wood',
  'marble',
  'rock',
  'snow',
  'grid',
  'none',
]);
const VALID_TEXTURES: ReadonlySet<SceneTextureKind> = new Set([
  'none',
  'stone',
  'brick',
  'wood',
  'metal',
  'concrete',
  'grass',
  'sand',
  'water',
  'marble',
  'bark',
  'glass',
  'grid',
  'fabric',
]);
const VALID_TYPES: ReadonlySet<SceneObjectType> = new Set([
  'box',
  'sphere',
  'cylinder',
  'cone',
  'torus',
  'torus_knot',
  'capsule',
  'plane',
  'icosahedron',
  'ring',
  'dodecahedron',
  'tree',
  'pine_tree',
  'building',
  'house',
  'column',
  'arch',
  'bridge',
  'mountain',
  'rock',
  'lighthouse',
  'vehicle',
  'reactor',
  'lamp_post',
  'crystal',
  'planet',
  'cloud',
  'water_tower',
  'robot',
  'table',
  'chair',
  'wheel',
  'dome',
  'coral_reef',
  'fish_school',
  'jellyfish',
  'cherry_tree',
  'palm_tree',
  'glowing_mushroom',
  'airship',
  'black_hole',
  'wormhole',
  'flying_car',
  'altar',
  'ancient_tree',
  'wildflower_patch',
  'butterfly_swarm',
  'clockwork_gear',
  'portal_ring',
  'dna_helix',
  'gothic_lantern',
  'biotech_pod',
  'prism_crystal',
  'mystic_statue',
  'citrus_sculpture',
  'player_character',
  'enemy_character',
  'npc_character',
  'animated_plant',
  'anthro_plant',
  'animated_animal',
  'anthro_animal',
  'animated_mineral',
  'anthro_mineral',
  'mythical_creature',
  'anthro_mythical',
]);
const VALID_ANIMS: ReadonlySet<SceneObjectAnimation> = new Set([
  'none',
  'spin_y',
  'spin_x',
  'float',
  'pulse',
  'sway',
  'orbit_origin',
]);
const VALID_MOTIONS: ReadonlySet<SceneCameraMotion> = new Set([
  'orbit',
  'dolly',
  'pan',
  'crane',
  'static',
]);

function safeHex(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const t = val.trim();
  if (HEX_RE.test(t)) return t;
  if (/^#[0-9a-fA-F]{3}$/.test(t)) {
    return `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`;
  }
  return fallback;
}

function clamp(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function safeVec3(
  val: unknown,
  fallback: [number, number, number],
  min = -80,
  max = 80
): [number, number, number] {
  if (!Array.isArray(val) || val.length < 3) return fallback;
  return [
    clamp(val[0], min, max, fallback[0]),
    clamp(val[1], min, max, fallback[1]),
    clamp(val[2], min, max, fallback[2]),
  ];
}

function extractJson(raw: string): Record<string, unknown> | null {
  const trimmed = (raw || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const arrStart = candidate.indexOf('[');
  if (start === -1 && arrStart >= 0) {
    const rescuedArr = rescueTruncatedObjectsArray(candidate.slice(arrStart));
    if (rescuedArr.length > 0) return { objects: rescuedArr };
    return null;
  }
  if (start === -1) return null;
  const end = candidate.lastIndexOf('}');
  const slice = end > start ? candidate.slice(start, end + 1) : candidate.slice(start);
  try {
    const parsed = JSON.parse(slice);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    const tail = candidate.slice(start);
    const rescued = rescueTruncatedObjectsArray(tail);
    if (rescued.length > 0) {
      // Preserve top-level metadata (title, summary, environment, etc.) when rescuing truncated objects
      const objArrIdx = tail.search(/"objects"\s*:\s*\[/);
      let meta: Record<string, unknown> = {};
      if (objArrIdx > 0) {
        try {
          const headJson = `${tail.slice(0, objArrIdx)}"objects":[]}`;
          const parsedMeta = JSON.parse(repairTruncatedJsonText(headJson));
          if (parsedMeta && typeof parsedMeta === 'object') meta = parsedMeta as Record<string, unknown>;
        } catch {
          // ignore metadata parse error
        }
      }
      return { ...meta, objects: rescued };
    }
    try {
      const repaired = repairTruncatedJsonText(tail);
      const parsed = JSON.parse(repaired);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
    } catch {
      return null;
    }
    return null;
  }
}

function seededRand(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export const MIN_PROCEDURAL_VIDEO_SECONDS = 15;

export interface CinematicFrameState {
  actIndex: 1 | 2 | 3;
  actLabel: string;
  progress: number;
  position: [number, number, number];
  target: [number, number, number];
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  sunWarmth: number;
}

/**
 * Pure, strictly non-repeating multi-act cinematic timeline over durationSec (>= 15s).
 * Act I (0-33%): Wide establishing approach arc.
 * Act II (33-67%): Hero low-angle lateral glide & push-in.
 * Act III (67-100%): Rising crane pull-back revealing horizon as lighting evolves.
 */
export function evaluateCinematicTimeline(
  timeSec: number,
  durationSec: number,
  camera: SceneDescription3D['camera'],
  lighting?: Pick<SceneDescription3D['lighting'], 'sunElevationDeg' | 'sunAzimuthDeg'>
): CinematicFrameState {
  const safeDur = Math.max(MIN_PROCEDURAL_VIDEO_SECONDS, Number.isFinite(durationSec) ? durationSec : MIN_PROCEDURAL_VIDEO_SECONDS);
  const clampedT = Math.max(0, Number.isFinite(timeSec) ? timeSec : 0);
  const u = Math.min(1, clampedT / safeDur);
  const extraT = Math.max(0, clampedT - safeDur);

  const bx = camera.position[0];
  const by = camera.position[1];
  const bz = camera.position[2];
  const tx = camera.target[0];
  const ty = camera.target[1];
  const tz = camera.target[2];

  const dx = bx - tx;
  const dz = bz - tz;
  const baseRadius = Math.max(4.0, Math.hypot(dx, dz));
  const baseAngle = Math.atan2(dx, dz);

  // Smoothstep easing per act
  const smooth = (x: number) => {
    const c = Math.max(0, Math.min(1, x));
    return c * c * (3 - 2 * c);
  };

  let actIndex: 1 | 2 | 3 = 1;
  let actLabel = 'Act I: Establishing Sweep';
  let angleOffset = 0;
  let radiusScale = 1;
  let heightOffset = 0;
  let targetYOffset = 0;
  let targetLateral = 0;

  if (camera.motion === 'static') {
    // Even if Gemini returns 'static' for a video, perform a subtle non-repeating documentary drift
    angleOffset = u * 0.55 + extraT * 0.03;
    radiusScale = 1.06 - u * 0.14;
    heightOffset = Math.sin(u * Math.PI) * 1.1;
  } else if (u < 1 / 3) {
    actIndex = 1;
    actLabel = 'Act I: Establishing Sweep';
    const p = smooth(u * 3);
    if (camera.motion === 'dolly') {
      angleOffset = -0.35 + p * 0.45;
      radiusScale = 1.38 - p * 0.3;
      heightOffset = 2.6 - p * 1.4;
    } else if (camera.motion === 'pan') {
      angleOffset = -0.45 + p * 0.55;
      radiusScale = 1.18 - p * 0.08;
      heightOffset = 1.4 - p * 0.4;
      targetLateral = -1.2 + p * 1.2;
    } else if (camera.motion === 'crane') {
      angleOffset = -0.3 + p * 0.35;
      radiusScale = 1.28 - p * 0.2;
      heightOffset = 3.8 - p * 2.2;
    } else {
      angleOffset = -0.55 + p * 0.9;
      radiusScale = 1.32 - p * 0.24;
      heightOffset = 2.4 - p * 1.3;
    }
  } else if (u < 2 / 3) {
    actIndex = 2;
    actLabel = 'Act II: Hero Glide';
    const p = smooth((u - 1 / 3) * 3);
    if (camera.motion === 'dolly') {
      angleOffset = 0.1 + p * 0.72;
      radiusScale = 1.08 - p * 0.26;
      heightOffset = 1.2 - p * 1.0;
      targetYOffset = p * 0.45;
    } else if (camera.motion === 'pan') {
      angleOffset = 0.1 + p * 0.65;
      radiusScale = 1.1 - p * 0.16;
      heightOffset = 1.0 - p * 0.6;
      targetLateral = p * 1.4;
    } else if (camera.motion === 'crane') {
      angleOffset = 0.05 + p * 0.68;
      radiusScale = 1.08 - p * 0.18;
      heightOffset = 1.6 - p * 1.8;
      targetYOffset = p * 0.6;
    } else {
      angleOffset = 0.35 + p * 1.05;
      radiusScale = 1.08 - p * 0.26;
      heightOffset = 1.1 - p * 1.25;
      targetYOffset = p * 0.35;
    }
  } else {
    actIndex = 3;
    actLabel = 'Act III: Crane Reveal';
    const p = smooth((u - 2 / 3) * 3);
    if (camera.motion === 'dolly') {
      angleOffset = 0.82 + p * 0.78 + extraT * 0.04;
      radiusScale = 0.82 + p * 0.62;
      heightOffset = 0.2 + p * 3.6;
      targetYOffset = 0.45 - p * 0.1;
    } else if (camera.motion === 'pan') {
      angleOffset = 0.75 + p * 0.7 + extraT * 0.04;
      radiusScale = 0.94 + p * 0.48;
      heightOffset = 0.4 + p * 3.1;
      targetLateral = 1.4 - p * 1.1;
    } else if (camera.motion === 'crane') {
      angleOffset = 0.73 + p * 0.82 + extraT * 0.04;
      radiusScale = 0.9 + p * 0.65;
      heightOffset = -0.2 + p * 4.8;
      targetYOffset = 0.6 + p * 0.25;
    } else {
      angleOffset = 1.4 + p * 1.05 + extraT * 0.05;
      radiusScale = 0.82 + p * 0.58;
      heightOffset = -0.15 + p * 3.8;
      targetYOffset = 0.35 + p * 0.2;
    }
  }

  const finalAngle = baseAngle + angleOffset;
  const finalRadius = Math.max(2.6, baseRadius * radiusScale);
  const px = tx + Math.sin(finalAngle) * finalRadius;
  const py = Math.max(0.85, by + heightOffset);
  const pz = tz + Math.cos(finalAngle) * finalRadius;

  // Monotonic sun progression across the full 15s+ sequence so lighting shifts naturally
  const baseElev = lighting?.sunElevationDeg ?? 28;
  const baseAzim = lighting?.sunAzimuthDeg ?? 45;
  const sunElevationDeg = Math.max(6, Math.min(78, baseElev + Math.sin(u * Math.PI) * 5 - u * 7.5));
  const sunAzimuthDeg = baseAzim + u * 42 + extraT * 1.2;
  const sunWarmth = Math.min(1, u * 0.65);

  return {
    actIndex,
    actLabel,
    progress: u,
    position: [px, py, pz],
    target: [tx + targetLateral, ty + targetYOffset, tz],
    sunElevationDeg,
    sunAzimuthDeg,
    sunWarmth,
  };
}

// ---------- Gemini Prompt Builder ----------

export function buildGemini3DScenePrompt(
  userPrompt: string,
  mediaKind: 'image' | 'video',
  seed?: number
): string {
  const cleanPrompt = userPrompt.trim() || 'Photorealistic architectural courtyard at golden hour';
  const intel = analyzePromptIntelligence(cleanPrompt);
  const detectedLiving = seed ? detectLivingEntitiesFromPrompt(cleanPrompt, seed) : detectLivingEntitiesFromPrompt(cleanPrompt, 42026);
  const cameraHint =
    mediaKind === 'video'
      ? `Design for a continuous, non-repeating ${MIN_PROCEDURAL_VIDEO_SECONDS}+ second 3-act cinematic sequence (Act I establishing sweep, Act II close hero glide, Act III rising crane reveal). Choose a dynamic camera motion ("orbit", "dolly", "pan", or "crane") and animate relevant objects (sway trees, spin turbines/gears/wheels, float airships/clouds/jellyfish/butterflies, pulse crystals/mushrooms/portals).`
      : 'Frame a dramatic hero composition with strong foreground, midground, and background depth and rule-of-thirds lighting.';

  const intelLines: string[] = [
    `Detected optics: ${intel.optics.focalMm}mm lens (FOV ${intel.optics.fovDeg}°), aspect ${intel.resolution.aspectRatio}, lighting mood "${intel.lightingMood}", composition "${intel.composition}", imagingMode "${intel.imagingMode}", colorPipeline "${intel.colorPipeline}"${intel.renderEngineHint ? `, engineHint "${intel.renderEngineHint}"` : ''}.`,
  ];
  if (seed) {
    intelLines.push(`Unique generation seed: ${seed}. Vary object arrangement, silhouettes, palette accents, sun angle, and camera vantage uniquely for this seed.`);
  }
  if (detectedLiving.length > 0) {
    intelLines.push(`Detected living entities to include with staggered non-overlapping placement (${detectedLiving.length}): ${detectedLiving.map((e) => `${e.name} (${e.type}, ${e.form})`).join(', ')}.`);
  }
  if (intel.blocks.length > 0) {
    intelLines.push(`Multi-prompt KEYWORDS blocks detected (${intel.blocks.length}): ${intel.blocks.map((b) => b.title).slice(0, 32).join(', ')}. Seamlessly unify ALL of them into one coherent 3D world.`);
  }
  if (intel.storyboard.length > 1) {
    intelLines.push(`Storyboard angles (${intel.storyboard.length} shots): ${intel.storyboard.map((s) => s.title).slice(0, 24).join(' | ')}.`);
  }
  if (intel.materialModifiers.length > 0) {
    intelLines.push(`Explicit material directives ("made of"): ${intel.materialModifiers.slice(0, 32).join(', ')}.`);
  }
  if (intel.renderTechniques.length > 0) {
    intelLines.push(`Requested optical/render techniques: ${intel.renderTechniques.join(', ')}.`);
  }
  if (intel.negativeReconciliation.active.length > 0) {
    intelLines.push(`RECONCILED NEGATIVE CONSTRAINTS (exclude strictly; maintain clean grounded topology, anatomical symmetry, zero deformation, zero washout): ${intel.negativeReconciliation.active.slice(0, 64).join(', ')}.`);
  }

  return [
    `Convert this user prompt into an ORIGINAL, built-from-scratch, physically grounded, photorealistic, MAXIMALLY LONG AND EXHAUSTIVELY DETAILED 3D scene & simulation JSON for a Three.js PBR renderer: "${intel.cleanedText || cleanPrompt}".`,
    'MAXIMAL JSON LENGTH & DETAIL MANDATE: Never abbreviate, summarize into one sentence, or omit optional nested fields. Emit as much physically grounded structural, geometric, material, optical, lighting, physics, LOD, UV, narrative pacing, and simulation detail as possible (up to 512 scene objects and 96 point lights where appropriate for ultra-complex worlds). Every significant object should include full nested `customMesh`, `material.proceduralTexture`, `material.customMaterial`, `physics`, `lodProfile`, `uvChannels`, `solverBinding`, and `surfaceDetailNotes`.',
    'Originality requirement: invent a fresh, unique layout, camera vantage, object arrangement, sun angle, and harmonious rich color palette on every generation — never repeat a canned or identical template composition.',
    'Lighting & color requirement: preserve deep rich shadows, crisp midtone contrast, and saturated natural hues (avoid washed-out whites, blown-out highlights, or dense white fog).',
    cameraHint,
    ...intelLines,
    'Use concrete multi-part composite object types whenever they match the prompt so the scene looks like a real AAA 3D environment instead of abstract floating shapes.',
    'For multi-subject environments, craft lived-in vertical/multi-tier vignettes with weather- or era-aware lighting and accurate material physics hints (wood/grass 0.55–0.7 friction, metal conductive 0.35–0.45, ice 0.08, stone fixed anchors 0.75–0.9). For single-object prompts, emit only that exact object with maximal geometric/material/shader detail and zero extra filler.',
    'Keep ground y=0. Place large landmarks near the origin or midground and background elements (mountains, buildings, trees, clouds) further out. Set grounded=true for anything resting on the ground.',
    'Return ONLY a single valid JSON object matching this exhaustive schema (no markdown explanation):',
    JSON.stringify({
      title: 'descriptive full scene title',
      summary: 'Detailed multi-paragraph engineering and visual breakdown covering silhouette hierarchy, foreground/midground/background layering, spectral lighting balance, PBR surface micro-detail, atmosphere, optical phenomena, physics/simulation behavior, and camera choreography.',
      environment: 'outdoor_day | sunset | night | storm | studio | interior | underwater | space',
      aspectRatio: intel.resolution.aspectRatio,
      sky: { zenithHex: '#hex', horizonHex: '#hex', groundHex: '#hex', cloudDensity: 0.35, stars: false },
      fog: { colorHex: '#hex', density: 0.012 },
      ground: { type: 'grass|sand|water|asphalt|concrete|wood|marble|rock|snow|grid|none', colorHex: '#hex', roughness: 0.85, waveHeight: 0.0, size: 120 },
      lighting: {
        sunColorHex: '#hex',
        sunIntensity: 2.8,
        sunElevationDeg: 28,
        sunAzimuthDeg: 45,
        hemiSkyHex: '#hex',
        hemiGroundHex: '#hex',
        hemiIntensity: 0.75,
        ambientIntensity: 0.25,
        exposure: 1.05,
        pointLights: [{ colorHex: '#hex', intensity: 14, pos: [0, 3, 2], distance: 20 }],
      },
      camera: {
        position: [9, 5, 13],
        target: [0, 1.8, 0],
        fov: intel.optics.fovDeg,
        motion: mediaKind === 'video' ? 'orbit' : 'static',
        orbitSpeed: 0.22,
      },
      optics: {
        focalMm: intel.optics.focalMm,
        apertureFStop: 4.0,
        anamorphicFlare: intel.optics.anamorphicFlare,
        godRays: intel.optics.godRays,
        caustics: intel.optics.caustics,
        bokeh: intel.optics.bokeh,
        sss: intel.optics.sss,
        chromaticAberration: false,
        bioluminescence: intel.optics.bioluminescence,
        eclipseHalo: intel.lightingMood === 'eclipse',
        panorama360: false,
      },
      materialNotes: ['Exhaustive PBR material, weathering, anisotropy, subsurface, and specular separation notes'],
      negativeConstraints: ['Strict quality and topology constraints'],
      sourceKeywords: ['key', 'world', 'material', 'and', 'simulation', 'terms'],
      narrativePacing: {
        architecture: 'open_world_aaa',
        beatKind: 'hub_vista',
        targetDurationSec: 45,
        nextLandmarkDistM: 220,
      },
      simulationManifest: {
        schemaVersion: 'ultra-sim-json-v1',
        domain: 'procedural_scene',
        solverFamily: 'Descriptive solver or hybrid scene physics family',
        governingEquations: ['Explicit PDE/ODE/constraint descriptions'],
        integrationScheme: 'Symplectic / RK4 / XPBD / Semi-implicit Euler',
        stabilityNotes: 'Substep, CFL, and damping configuration notes',
        timestepSec: 0.0166,
        substeps: 4,
        boundaryConditions: ['Ground plane collision at y=0 with restitution & friction'],
        physicalConstants: { gravityMps2: 9.81, airDensityKgM3: 1.225 },
        telemetrySummary: 'Expected equilibrium, energy balance, or visual dynamics summary',
      },
      objects: [
        {
          name: 'Hero Subject',
          type: 'box|sphere|cylinder|cone|torus|torus_knot|capsule|plane|icosahedron|ring|dodecahedron|tree|pine_tree|building|house|column|arch|bridge|mountain|rock|lighthouse|vehicle|reactor|lamp_post|crystal|planet|cloud|water_tower|robot|table|chair|wheel|dome|coral_reef|fish_school|jellyfish|cherry_tree|palm_tree|glowing_mushroom|airship|black_hole|wormhole|flying_car|altar|ancient_tree|wildflower_patch|butterfly_swarm|clockwork_gear|portal_ring|dna_helix|gothic_lantern|biotech_pod|prism_crystal|mystic_statue|citrus_sculpture|player_character|enemy_character|npc_character|animated_plant|anthro_plant|animated_animal|anthro_animal|animated_mineral|anthro_mineral|mythical_creature|anthro_mythical|<any_custom_type>',
          pos: [0, 0, 0],
          rot: [0, 0, 0],
          scale: [1, 1, 1],
          material: {
            colorHex: '#hex',
            metalness: 0.1,
            roughness: 0.7,
            emissiveHex: '#000000',
            emissiveIntensity: 0,
            clearcoat: 0,
            transmission: 0,
            opacity: 1,
            texture: 'none|stone|brick|wood|metal|concrete|grass|sand|water|marble|bark|glass|grid|fabric|<any_custom_texture>',
            proceduralTexture: {
              seed: 1001,
              pattern: 'fbm|worley|ridged|domain_warp|striated|cellular|crystalline|veined|weave|circuit|strata|spotted|rings|brushed|scales|cracked|nebula|terrazzo|mosaic|honeycomb',
              frequency: 6,
              octaves: 5,
              palette: ['#hex1', '#hex2', '#hex3', '#hex4'],
              bumpScale: 0.35,
              roughnessMin: 0.2,
              roughnessMax: 0.85,
              emissiveVeins: false,
              emissiveHex: '#000000',
            },
            customMaterial: {
              colorHex: '#hex',
              metalness: 0.1,
              roughness: 0.65,
              clearcoat: 0,
              iridescence: 0,
              sheen: 0,
              transmission: 0,
              ior: 1.5,
              thickness: 0.2,
              anisotropy: 0,
              emissiveHex: '#000000',
              emissiveIntensity: 0,
            },
          },
          secondaryColorHex: '#hex',
          animation: 'none|spin_y|spin_x|float|pulse|sway|orbit_origin',
          grounded: true,
          repeatCount: 1,
          repeatSpread: 0,
          physics: { bodyType: 'dynamic', mass: 1, friction: 0.55, restitution: 0.25 },
          customMesh: { kind: 'compound', label: 'Bespoke multi-part silhouette description', parts: [] },
          lodProfile: {
            tiers: [
              { lod: 0, distanceM: 0, triangleRatio: 1, cullShadow: false },
              { lod: 1, distanceM: 28, triangleRatio: 0.55, cullShadow: false },
              { lod: 2, distanceM: 75, triangleRatio: 0.25, cullShadow: true },
            ],
            boundingRadiusM: 1.5,
            castShadow: true,
            receiveShadow: true,
            instancedRepeatCount: 1,
          },
          uvChannels: [
            { channel: 0, semantic: 'albedo_normal_roughness', tiling: [1, 1], offset: [0, 0], rotationDeg: 0, projection: 'triplanar' },
          ],
          solverBinding: {
            role: 'hero_active',
            domain: 'rigid_body',
            couplingMode: 'two_way',
            dampingLinear: 0.04,
            dampingAngular: 0.06,
            collisionLayer: 'default',
            substepsHint: 4,
          },
          surfaceDetailNotes: ['Micro-bevels, crevice occlusion, edge wear, and weathering notes'],
        },
      ],
    }),
    analyzeSceneComplexity(intel.cleanedText || cleanPrompt).targetHint,
    'Whenever the prompt mentions player/hero characters, enemies/villains, NPCs, animated plants, animals, minerals, or mythical creatures (in either NATURAL or ANTHROPOMORPHIC form), emit the corresponding articulated living types: player_character, enemy_character, npc_character, animated_plant, anthro_plant, animated_animal, anthro_animal, animated_mineral, anthro_mineral, mythical_creature, anthro_mythical. Put the exact subtype/species/role in `name` (e.g. "Vanguard Knight", "Shadow Knight", "Ancient Treant", "Blooming Lotus", "Articulated Wolf", "Wolf Warrior", "Resonant Quartz Cluster", "Crystal Golem", "Winged Dragon", "Dragonborn Knight", "Radiant Seraph"). Ground non-flying living entities at y = 0 with realistic proportions and clear spacing.',
    'UNBOUNDED ASSETS & MATERIALS: You are NOT restricted to the example type/texture names above! For any unique object, architecture, vehicle, flora, artifact, or material in the prompt, freely invent descriptive custom `type` and `texture` names AND/OR attach exact bespoke specs on any object: `customMesh` ({ kind: "parametric_surface"|"lathe"|"extrude"|"tube"|"displaced_shell"|"compound"|"raw", ... }), `material.proceduralTexture` ({ seed, pattern: "fbm"|"worley"|"ridged"|"domain_warp"|"striated"|"cellular"|"crystalline"|"veined"|"weave"|"circuit"|"strata"|"spotted"|"rings"|"brushed"|"scales"|"cracked"|"nebula"|"terrazzo"|"mosaic"|"honeycomb"|<any_name>, frequency, octaves, palette: ["#hex",...], bumpScale, roughnessMin, roughnessMax, emissiveVeins, emissiveHex }), and `material.customMaterial` ({ colorHex, metalness, roughness, clearcoat, iridescence, sheen, transmission, ior, thickness, anisotropy, emissiveHex, emissiveIntensity }). Never flatten unique user subjects into generic cubes or plain reused textures.',
  ].join('\n');
}

// ---------- Deterministic Offline Keyword Fallback 3D Scene ----------

export function defaultSceneDescription3D(prompt = '', seed?: number): SceneDescription3D {
  const effectiveSeed =
    typeof seed === 'number' && Number.isFinite(seed) && seed > 0
      ? Math.floor(seed)
      : mintUniqueGenerationSeed(prompt);
  const rawDesc = buildBaseSceneDescription3D(prompt, effectiveSeed);
  const enriched = enrichSceneWithLivingEntities(rawDesc, prompt, effectiveSeed);
  const composed = enhanceSceneComposition(enriched, effectiveSeed);
  const unique = ensureUniqueSceneProvenance(composed.scene, effectiveSeed, 'procedural_scratch');
  return { ...unique, qualityAudit: { ...composed.audit, uniquenessScore: 100 } };
}

function enrichSceneWithLivingEntities(
  desc: SceneDescription3D,
  prompt: string,
  seed: number
): SceneDescription3D {
  const detected = detectLivingEntitiesFromPrompt(prompt, seed);
  if (detected.length === 0) return desc;

  const existingTypes = new Set<string>(desc.objects.map((o) => String(o.type)));
  const existingNames = new Set<string>(desc.objects.map((o) => o.name.toLowerCase()));
  const toAdd = detected.filter(
    (d) => !existingNames.has(d.name.toLowerCase()) && !(existingTypes.has(d.type) && desc.objects.some((o) => o.type === d.type && o.name.toLowerCase().includes(d.subtype.replace(/_/g, ' '))))
  );
  if (toAdd.length === 0) return desc;

  const newObjs: SceneObject3D[] = toAdd.map((e) => ({
    name: e.name,
    type: e.type,
    pos: e.pos,
    rot: [0, Number(((e.rotY * 180) / Math.PI).toFixed(1)), 0],
    scale: [e.scale, e.scale, e.scale],
    material: {
      colorHex: e.primaryHex,
      metalness: e.metalness,
      roughness: e.roughness,
      emissiveHex: e.emissiveHex,
      emissiveIntensity: e.emissiveIntensity,
      clearcoat: e.clearcoat ?? 0,
      transmission: e.transmission ?? 0,
      opacity: 1,
      texture: e.role === 'mineral' ? 'none' : e.role === 'plant' ? 'bark' : 'none',
    },
    secondaryColorHex: e.secondaryHex,
    animation: e.motionMode === 'fly' ? 'float' : 'none',
    grounded: e.motionMode !== 'fly' && !(e.motionMode === 'hover' && e.type === 'anthro_mythical'),
    repeatCount: 1,
    repeatSpread: 0,
  }));

  // Frame camera to showcase the full living cast comfortably in front of the backdrop
  const camSpanX = toAdd.reduce((acc, e) => Math.max(acc, Math.abs(e.pos[0])), 2.4);
  const wantCamDist = Math.max(9.5, camSpanX * 2.1 + 5.8);
  const cam = { ...desc.camera };
  const curDist = Math.hypot(cam.position[0] - cam.target[0], cam.position[2] - cam.target[2]);
  if (curDist < wantCamDist * 0.85 || cam.position[2] < 4.5) {
    cam.position = [Math.min(7.5, camSpanX * 0.48 + 2.2), Math.max(3.6, Math.min(6.2, cam.position[1])), wantCamDist];
    cam.target = [0, 1.55, 0.8];
  }

  // Add subtle practical rim accents for emissive living entities (max 12 lights total)
  const extraLights: ScenePointLight3D[] = [];
  for (const e of toAdd) {
    if (desc.lighting.pointLights.length + extraLights.length >= 12) break;
    if (e.emissiveIntensity >= 0.9) {
      extraLights.push({
        colorHex: e.emissiveHex,
        intensity: Math.min(10, 4.5 + e.emissiveIntensity * 2.5),
        pos: [e.pos[0], Math.max(1.8, e.pos[1] + 2.0), e.pos[2] + 1.4],
        distance: 14,
      });
    }
  }

  return {
    ...desc,
    objects: [...desc.objects, ...newObjs],
    camera: cam,
    lighting: {
      ...desc.lighting,
      pointLights: [...desc.lighting.pointLights, ...extraLights],
    },
  };
}

function buildLivingEntityStageScene(prompt: string, seed: number, lower: string): SceneDescription3D | null {
  const detected = detectLivingEntitiesFromPrompt(prompt, seed);
  if (detected.length === 0) return null;
  const rand = seededRand(seed + 773);

  const isNight = /\b(night|midnight|moonlight|neon|cyberpunk|starlight|dark|cave|cavern|dungeon|underworld)\b/.test(lower);
  const isSunset = /\b(sunset|golden|dusk|twilight|sunrise|dawn|amber|crimson|volcan|lava|magma|infernal)\b/.test(lower);
  const isForest = /\b(forest|jungle|grove|meadow|woods|glade|garden|sanctuary|treant|dryad|fern|lotus|stag|wolf|owl)\b/.test(lower);
  const isOcean = /\b(ocean|sea|underwater|reef|abyss|lagoon|kraken|whale|dolphin|shark|mermaid|kelp|leviathan)\b/.test(lower);
  const isSnow = /\b(snow|ice|frost|glacier|tundra|winter|arctic)\b/.test(lower);
  const isDesert = /\b(desert|dune|sand|canyon|oasis|sphinx)\b/.test(lower);

  const env: SceneEnvironmentType = isNight
    ? 'night'
    : isSunset
    ? 'sunset'
    : isOcean
    ? 'outdoor_day'
    : 'outdoor_day';

  const groundType: SceneGroundType = isOcean
    ? 'sand'
    : isSnow
    ? 'snow'
    : isDesert
    ? 'sand'
    : isNight && /\b(cyber|neon|city|street|arena)\b/.test(lower)
    ? 'concrete'
    : isForest || /\b(field|meadow|grass|plains|valley)\b/.test(lower)
    ? 'grass'
    : 'concrete';

  const objs: SceneObject3D[] = [];

  // Distant atmospheric mountain ring curving wide across the horizon (eliminates flat ground corner)
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI * 0.96 + (i / 9) * Math.PI * 0.92;
    const dist = 44 + rand() * 14;
    const h = 4.6 + rand() * 4.4;
    objs.push({
      name: `Stage Peak ${i + 1}`,
      type: 'mountain',
      pos: [Math.cos(ang) * dist, 0, Math.sin(ang) * dist - 8],
      rot: [0, rand() * Math.PI, 0],
      scale: [3.4 + rand() * 1.6, h * 0.65, 3.4 + rand() * 1.6],
      material: {
        colorHex: isNight ? '#1e293b' : isSunset ? '#4c2c3f' : isSnow ? '#cbd5e1' : isDesert ? '#9a6b43' : '#3b4a5e',
        metalness: 0.04,
        roughness: 0.92,
        texture: 'stone',
      },
      animation: 'none',
      grounded: true,
    });
  }

  // Grounded flanking props framing the stage cleanly outside the entity semicircle
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const ring = Math.floor(i / 2);
    const px = side * (9.5 + ring * 3.8 + rand() * 2.0);
    const pz = -5.5 - ring * 4.5 + (rand() - 0.5) * 2.0;
    if (isForest || /\b(plant|nature|tree|flora)\b/.test(lower)) {
      objs.push({
        name: `Stage Tree ${i + 1}`,
        type: i % 3 === 0 ? 'ancient_tree' : 'pine_tree',
        pos: [px, 0, pz],
        rot: [0, rand() * Math.PI * 2, 0],
        scale: [1.1 + rand() * 0.45, 1.2 + rand() * 0.6, 1.1 + rand() * 0.45],
        material: {
          colorHex: isNight ? '#1e3a5f' : '#1d4d32',
          metalness: 0.04,
          roughness: 0.84,
          texture: 'bark',
        },
        animation: 'sway',
        grounded: true,
      });
    } else {
      objs.push({
        name: `Stage Pillar ${i + 1}`,
        type: i % 2 === 0 ? 'column' : 'rock',
        pos: [px, 0, pz],
        rot: [0, rand() * Math.PI, 0],
        scale: [0.95 + rand() * 0.4, 1.1 + rand() * 0.7, 0.95 + rand() * 0.4],
        material: {
          colorHex: isNight ? '#334155' : isDesert ? '#b08968' : '#64748b',
          metalness: 0.08,
          roughness: 0.82,
          texture: 'stone',
        },
        animation: 'none',
        grounded: true,
      });
    }
  }

  // Soft flanking lanterns for warm/cool key separation
  const lanternHex = isNight ? '#38bdf8' : isSunset ? '#fb923c' : '#fde68a';
  for (const s of [-1, 1]) {
    objs.push({
      name: s < 0 ? 'Stage Lantern Left' : 'Stage Lantern Right',
      type: isNight ? 'gothic_lantern' : 'lamp_post',
      pos: [s * 7.8, 0, -2.2],
      rot: [0, 0, 0],
      scale: [1.05, 1.15, 1.05],
      material: {
        colorHex: lanternHex,
        metalness: 0.72,
        roughness: 0.28,
        emissiveHex: lanternHex,
        emissiveIntensity: 1.65,
        texture: 'metal',
      },
      animation: 'none',
      grounded: true,
    });
  }

  const camSpanX = detected.reduce((acc, e) => Math.max(acc, Math.abs(e.pos[0])), 2.4);
  const camDist = Math.max(10.0, camSpanX * 2.15 + 5.8);

  return {
    title: prompt.trim().slice(0, 120) || 'Animated Living Entities Stage',
    summary: `Custom AAA stage featuring ${detected.length} fully animated living entity rigs built uniquely from scratch.`,
    environment: env,
    sky: {
      zenithHex: isNight ? '#070c1e' : isSunset ? '#27173a' : isOcean ? '#0c4a6e' : '#1e4fa3',
      horizonHex: isNight ? '#1e293b' : isSunset ? '#ea580c' : isOcean ? '#0e7490' : '#b7d7f2',
      groundHex: isNight ? '#0f172a' : isSunset ? '#3b1d2a' : '#26342a',
      cloudDensity: isNight ? 0.28 : 0.42,
      stars: isNight,
    },
    fog: {
      colorHex: isNight ? '#1e293b' : isSunset ? '#c2542b' : isOcean ? '#0e7490' : '#b7d7f2',
      density: isNight ? 0.015 : 0.0115,
    },
    ground: {
      type: groundType,
      colorHex:
        groundType === 'snow'
          ? '#cbd5e1'
          : groundType === 'sand'
          ? isOcean ? '#164e63' : '#b89464'
          : groundType === 'concrete'
          ? '#27313f'
          : groundType === 'grass'
          ? '#2b4d33'
          : '#3d4552',
      roughness: groundType === 'snow' ? 0.62 : groundType === 'concrete' ? 0.82 : 0.88,
      waveHeight: 0,
      size: 260,
    },
    lighting: {
      sunColorHex: isSunset ? '#ffad66' : isNight ? '#93c5fd' : '#fff5df',
      sunIntensity: isNight ? 1.2 : 2.9,
      sunElevationDeg: isSunset ? 16 : isNight ? 36 : 32,
      sunAzimuthDeg: 38,
      hemiSkyHex: isNight ? '#334155' : isSunset ? '#fb923c' : '#93c5fd',
      hemiGroundHex: isNight ? '#0f172a' : '#334155',
      hemiIntensity: isNight ? 0.45 : 0.62,
      ambientIntensity: isNight ? 0.16 : 0.22,
      exposure: 1.0,
      pointLights: [
        { colorHex: lanternHex, intensity: 12, pos: [-7.8, 3.2, -1.6], distance: 20 },
        { colorHex: lanternHex, intensity: 12, pos: [7.8, 3.2, -1.6], distance: 20 },
      ],
    },
    camera: {
      position: [Math.min(6.2, camSpanX * 0.42 + 1.8), 3.6, camDist],
      target: [0, 1.55, 0.8],
      fov: 46,
      motion: 'orbit',
      orbitSpeed: 0.18,
    },
    objects: objs,
  };
}

function buildBaseSceneDescription3D(prompt = '', seed = 42026): SceneDescription3D {
  const intel = analyzePromptIntelligence(prompt || '');
  const lower = (intel.cleanedText || prompt || '').toLowerCase();
  const rand = seededRand(seed);

  // Use rich corpus archetype composer directly when the prompt strongly matches one of
  // the 12 recurring themes extracted from all 14 attached prompt files (unless it also
  // explicitly mixes many unrelated architectural landmarks like lighthouse + bridge + reactor).
  const hasExplicitLandmarkCombo =
    [
      /\b(lighthouse|beacon)\b/.test(lower),
      /\b(reactor|reactors|fusion)\b/.test(lower),
      /\b(geodesic|observatory|dome)\b/.test(lower),
      /\b(viaduct|bridge)\b/.test(lower),
    ].filter(Boolean).length >= 3;
  if (!hasExplicitLandmarkCombo && intel.primaryArchetype) {
    const archetypeScene = buildCorpusArchetypeScene(intel, seed);
    if (archetypeScene) return archetypeScene;
  }

  // Dedicated AAA stage for prompts centered around living animated entities
  // (players, enemies, NPCs, natural/anthro plants, animals, minerals, mythical creatures)
  const detectedLiving = detectLivingEntitiesFromPrompt(prompt, seed);
  if (detectedLiving.length > 0 && !hasExplicitLandmarkCombo) {
    const hasHeavyArch = [
      /\b(lighthouse|beacon)\b/.test(lower),
      /\b(bridge|viaduct|aqueduct)\b/.test(lower),
      /\b(reactor|fusion|data center)\b/.test(lower),
      /\b(skyscraper|metropolis|citadel)\b/.test(lower),
    ].filter(Boolean).length >= 2;
    if (!hasHeavyArch) {
      const stage = buildLivingEntityStageScene(prompt, seed, lower);
      if (stage) return stage;
    }
  }

  // Clean minimal fast-path for simple explicit primitive prompts (e.g. "a single red cube", "5 dominoes")
  const simpleComplexity = analyzeSceneComplexity(prompt);
  if (simpleComplexity.tier === 'simple' && detectedLiving.length === 0) {
    const colorMap: Record<string, string> = {
      red: '#ef4444', crimson: '#dc2626', blue: '#3b82f6', cyan: '#06b6d4', green: '#22c55e',
      emerald: '#10b981', yellow: '#eab308', gold: '#f59e0b', amber: '#f59e0b', orange: '#f97316',
      purple: '#a855f7', violet: '#8b5cf6', pink: '#ec4899', white: '#e2e8f0', black: '#1e293b',
      silver: '#cbd5e1', gray: '#64748b', grey: '#64748b', bronze: '#b45309', copper: '#c2410c',
    };
    const foundColorKey = Object.keys(colorMap).find((k) => new RegExp(`\\b${k}\\b`).test(lower));
    const primColor = foundColorKey ? colorMap[foundColorKey] : '#38bdf8';
    const isDomino = /\bdomino(?:es)?\b/.test(lower);
    const primTypeMatch = lower.match(/\b(cube|box|block|sphere|ball|cylinder|pillar|column|cone|pyramid|torus|ring)\b/);
    const matchedShape = isDomino
      ? 'box'
      : primTypeMatch
        ? (primTypeMatch[1] === 'cube' || primTypeMatch[1] === 'block'
            ? 'box'
            : primTypeMatch[1] === 'ball'
              ? 'sphere'
              : primTypeMatch[1] === 'pillar'
                ? 'column'
                : primTypeMatch[1] === 'pyramid'
                  ? 'cone'
                  : primTypeMatch[1] === 'ring'
                    ? 'torus'
                    : (primTypeMatch[1] as SceneObjectType))
        : null;
    const hasSceneLandmark =
      /\b(lighthouse|beacon|bridge|viaduct|aqueduct|dome|observatory|planetarium|biosphere|geodesic|house|houses|cottage|cabin|village|citadel|castle|city|skyline|cathedral|fortress|skyscraper|metropolis|building|temple|palace|forest|pine|tree|trees|woods|jungle|reactor|fusion|mountain|mountains|peak|peaks|cliff|canyon|volcano)\b/.test(
        lower
      );
    if (matchedShape && !hasSceneLandmark) {
      const count = Math.min(12, Math.max(1, simpleComplexity.requestedCount ?? 1));
      const objs: SceneObject3D[] = [];
      const isGlass = /\b(glass|crystal|transparent|clear)\b/.test(lower);
      const isMetal = /\b(metal|metallic|chrome|steel|gold|silver|copper|bronze)\b/.test(lower);
      for (let i = 0; i < count; i++) {
        const spacing = isDomino ? 1.15 : 2.3;
        const offsetX = (i - (count - 1) * 0.5) * spacing;
        const scale: [number, number, number] = isDomino ? [0.32, 2.0, 1.0] : [1.2, 1.2, 1.2];
        objs.push({
          name: `${foundColorKey ? foundColorKey.charAt(0).toUpperCase() + foundColorKey.slice(1) + '_' : ''}${isDomino ? 'Domino' : matchedShape}_${i + 1}`,
          type: matchedShape,
          pos: [Number(offsetX.toFixed(2)), isDomino ? 1.0 : 0.6, 0],
          rot: [0, 0, 0],
          scale,
          material: {
            colorHex: primColor,
            metalness: isMetal ? 0.88 : isGlass ? 0.05 : 0.12,
            roughness: isGlass ? 0.08 : isMetal ? 0.22 : 0.45,
            transmission: isGlass ? 0.82 : 0,
            opacity: isGlass ? 0.88 : 1,
            clearcoat: isGlass || isMetal ? 0.5 : 0.15,
            texture: isMetal ? 'metal' : isGlass ? 'glass' : 'none',
          },
          animation: 'none',
          grounded: true,
          physics: { bodyType: 'dynamic', mass: isDomino ? 0.8 : 1.0, friction: 0.55, restitution: matchedShape === 'sphere' ? 0.72 : 0.25 },
        });
      }
      if (/\b(launch|rolling)\s+(sphere|ball)\b/.test(lower) && isDomino) {
        objs.push({
          name: 'Launch_Sphere',
          type: 'sphere',
          pos: [Number((-(count * 0.65 + 1.8)).toFixed(2)), 0.75, 0],
          rot: [0, 0, 0],
          scale: [1.1, 1.1, 1.1],
          material: { colorHex: '#f59e0b', metalness: 0.82, roughness: 0.22, texture: 'metal' },
          animation: 'none',
          grounded: false,
          physics: { bodyType: 'dynamic', mass: 3.5, friction: 0.4, restitution: 0.45 },
        });
      }
      return {
        title: (prompt.trim() || 'Minimal 3D Studio Scene').slice(0, 72),
        summary: `Clean studio setup with ${objs.length} ${isDomino ? 'domino' : matchedShape} object(s).`,
        environment: 'studio',
        sky: { zenithHex: '#0f172a', horizonHex: '#1e293b', groundHex: '#0b1120', cloudDensity: 0, stars: false },
        fog: { colorHex: '#1e293b', density: 0.004 },
        ground: { type: 'grid', colorHex: '#1e293b', roughness: 0.62, waveHeight: 0, size: 80 },
        lighting: {
          sunColorHex: '#fff5e4',
          sunIntensity: 2.6,
          sunElevationDeg: 42,
          sunAzimuthDeg: 38,
          hemiSkyHex: '#cbd5e1',
          hemiGroundHex: '#334155',
          hemiIntensity: 0.75,
          ambientIntensity: 0.28,
          exposure: 1.05,
          pointLights: [{ colorHex: '#93c5fd', intensity: 14, pos: [-5, 5, 4], distance: 26 }],
        },
        camera: {
          position: [Math.max(5.5, count * 0.9), Math.max(3.6, 2.8 + count * 0.15), Math.max(7.2, count * 1.1)],
          target: [0, 0.85, 0],
          fov: 40,
          motion: 'static',
          orbitSpeed: 0.18,
        },
        objects: objs,
      };
    }
  }

  // Additive multi-subject AAA scene composer for long or complex prompts
  // so no mentioned landmark/feature is discarded by a single-keyword early return.
  const hasLighthouse = /\b(lighthouse|beacon)\b/.test(lower);
  const hasBridge = /\b(bridge|viaduct|arch|aqueduct)\b/.test(lower);
  const hasWater = /\b(water|ocean|sea|fjord|harbor|harbour|lake|river|bay|pond|coastal|shore|reflect)\b/.test(lower);
  const hasDome = /\b(dome|observatory|planetarium|biosphere|geodesic)\b/.test(lower);
  const hasHouses = /\b(house|houses|cottage|cabin|village|timber|town|terraced|hut|lodge)\b/.test(lower);
  const hasCitadel = /\b(citadel|castle|city|skyline|tower|cathedral|fortress|skyscraper|metropolis|building|temple|palace|hall)\b/.test(lower);
  const hasForest = /\b(forest|pine|pines|tree|trees|woods|grove|jungle|garden|ridge)\b/.test(lower);
  const hasReactor = /\b(reactor|reactors|fusion|turbine|core|generator|quantum|engine|machinery|data center)\b/.test(lower);
  const hasMountains = /\b(mountain|mountains|peak|peaks|alpine|cliff|canyon|volcano|snow-capped|glacier)\b/.test(lower);
  const hasLamps = /\b(lamp|lamps|lantern|lanterns|street light|streetlight|beacon light|torch|brazier)\b/.test(lower);
  const hasClouds = /\b(cloud|clouds|volumetric|mist|fog|overcast)\b/.test(lower);
  const hasCrystal = /\b(crystal|crystals|prism|glass|refract|gem|diamond|obsidian|ice)\b/.test(lower);
  const hasRobot = /\b(robot|mech|android|drone|golem|arm)\b/.test(lower);
  const hasVehicle = /\b(vehicle|ship|boat|car|airship|rover|spaceship|train|yacht|vessel)\b/.test(lower);
  const matchedFamilies = [
    hasLighthouse,
    hasBridge,
    hasWater,
    hasDome,
    hasHouses,
    hasCitadel,
    hasForest,
    hasReactor,
    hasMountains,
    hasLamps,
    hasClouds,
    hasCrystal,
    hasRobot,
    hasVehicle,
  ].filter(Boolean).length;

  const isExplicitQuestOnly =
    /\b(quest|long ray|romulus|apollo)\b/.test(lower) && matchedFamilies <= 2;

  if (!isExplicitQuestOnly && (matchedFamilies >= 3 || prompt.trim().length >= 160)) {
    const isNight = /\b(night|midnight|moonlight|neon|cyberpunk|starlight|dark)\b/.test(lower);
    const isSunset = /\b(sunset|golden hour|dusk|twilight|sunrise|dawn|amber|crimson)\b/.test(lower);
    const isStorm = /\b(storm|thunder|rain|tempest|lightning)\b/.test(lower);
    const isSpace = /\b(space|orbital|nebula|galaxy|asteroid|lunar|mars)\b/.test(lower);
    const env: SceneEnvironmentType = isSpace
      ? 'space'
      : isNight
      ? 'night'
      : isStorm
      ? 'storm'
      : isSunset
      ? 'sunset'
      : 'outdoor_day';

    const groundType: SceneGroundType = hasWater
      ? 'water'
      : /\b(snow|alpine|glacier|ice)\b/.test(lower)
      ? 'snow'
      : /\b(marble|promenade|plaza|courtyard)\b/.test(lower)
      ? 'marble'
      : /\b(sand|desert|dune|beach)\b/.test(lower)
      ? 'sand'
      : /\b(concrete|asphalt|road|industrial)\b/.test(lower)
      ? 'concrete'
      : 'grass';

    const objs: SceneObject3D[] = [];
    const lights: ScenePointLight3D[] = [];
    const pushObj = (o: SceneObject3D) => {
      if (objs.length < 120) objs.push(o);
    };
    const pushLight = (l: ScenePointLight3D) => {
      if (lights.length < 16) lights.push(l);
    };

    // Promenade / quay foundation when combining water + architecture
    if (hasWater && (hasHouses || hasCitadel || hasLamps || hasDome || hasReactor)) {
      pushObj({
        name: 'Harbor Marble Promenade',
        type: 'box',
        pos: [0, 0.25, 4],
        rot: [0, 0, 0],
        scale: [22, 0.5, 9],
        material: {
          colorHex: '#c8cdd6',
          metalness: 0.08,
          roughness: 0.32,
          clearcoat: 0.25,
          texture: 'marble',
        },
        animation: 'none',
        grounded: true,
      });
    }

    if (hasMountains) {
      const snow = /\b(snow|alpine|glacier|winter|ice)\b/.test(lower);
      for (let i = 0; i < 6; i++) {
        const ang = -Math.PI * 0.9 + (i / 5) * Math.PI * 0.8;
        const dist = 34 + rand() * 14;
        const h = 4.2 + rand() * 3.8;
        pushObj({
          name: `${snow ? 'Snow Peak' : 'Mountain Ridge'} ${i + 1}`,
          type: 'mountain',
          pos: [Math.round(Math.cos(ang) * dist * 10) / 10, 0, Math.round(Math.sin(ang) * dist * 10) / 10],
          rot: [0, Math.round(rand() * 180), 0],
          scale: [3.2 + rand() * 2.2, h, 3.0 + rand() * 2.0],
          material: {
            colorHex: snow ? (i % 2 === 0 ? '#cbd5e1' : '#94a3b8') : '#475569',
            metalness: 0.05,
            roughness: 0.9,
            texture: 'stone',
          },
          secondaryColorHex: snow ? '#f8fafc' : '#334155',
          animation: 'none',
          grounded: true,
        });
      }
    }

    if (hasLighthouse) {
      pushObj({
        name: 'Headland Cliff Rock',
        type: 'rock',
        pos: [-12, 0, -9],
        rot: [0, 22, 0],
        scale: [4.2, 2.2, 3.8],
        material: { colorHex: '#4b5563', metalness: 0.05, roughness: 0.92, texture: 'stone' },
        animation: 'none',
        grounded: true,
      });
      pushObj({
        name: 'Coastal Stone Lighthouse',
        type: 'lighthouse',
        pos: [-12, 1.4, -9],
        rot: [0, 0, 0],
        scale: [1.55, 2.0, 1.55],
        material: {
          colorHex: '#e2e8f0',
          metalness: 0.06,
          roughness: 0.65,
          emissiveHex: '#fde68a',
          emissiveIntensity: 0.25,
          texture: 'stone',
        },
        secondaryColorHex: '#991b1b',
        animation: 'none',
        grounded: false,
      });
      pushLight({ colorHex: '#fef08a', intensity: 48, pos: [-12, 11.5, -9], distance: 45 });
    }

    if (hasBridge) {
      pushObj({
        name: 'Arched Suspension Bridge',
        type: 'bridge',
        pos: [2, 0.2, -5.5],
        rot: [0, 0, 0],
        scale: [2.8, 1.5, 1.4],
        material: { colorHex: '#64748b', metalness: 0.55, roughness: 0.38, texture: 'metal' },
        secondaryColorHex: '#94a3b8',
        animation: 'none',
        grounded: true,
      });
      pushObj({
        name: 'Bridge Triumphal Arch',
        type: 'arch',
        pos: [0, 0.2, -5.5],
        rot: [0, 0, 0],
        scale: [1.5, 1.7, 1.3],
        material: { colorHex: '#cbd5e1', metalness: 0.1, roughness: 0.58, texture: 'stone' },
        secondaryColorHex: '#475569',
        animation: 'none',
        grounded: true,
      });
    }

    if (hasDome || hasCrystal) {
      pushObj({
        name: 'Observatory Base Plinth',
        type: 'cylinder',
        pos: [0, 0.5, -13],
        rot: [0, 0, 0],
        scale: [3.6, 1.6, 3.6],
        material: { colorHex: '#334155', metalness: 0.35, roughness: 0.45, texture: 'concrete' },
        animation: 'none',
        grounded: true,
      });
      pushObj({
        name: 'Crystal Observatory Dome',
        type: 'dome',
        pos: [0, 2.2, -13],
        rot: [0, 0, 0],
        scale: [3.1, 2.7, 3.1],
        material: {
          colorHex: '#bae6fd',
          metalness: 0.12,
          roughness: 0.06,
          transmission: 0.86,
          clearcoat: 1.0,
          opacity: 0.58,
          emissiveHex: '#0ea5e9',
          emissiveIntensity: 0.28,
          texture: 'glass',
        },
        animation: 'none',
        grounded: false,
      });
      if (hasCrystal) {
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + 0.4;
          pushObj({
            name: `Refractive Crystal Spire ${i + 1}`,
            type: 'crystal',
            pos: [Math.round(Math.cos(ang) * 5.2 * 10) / 10, 0.5, -13 + Math.round(Math.sin(ang) * 5.2 * 10) / 10],
            rot: [0, Math.round(ang * 57), 0],
            scale: [0.65, 1.6 + (i % 2) * 0.6, 0.65],
            material: {
              colorHex: i % 2 === 0 ? '#67e8f9' : '#c084fc',
              metalness: 0.1,
              roughness: 0.05,
              transmission: 0.88,
              opacity: 0.72,
              emissiveHex: i % 2 === 0 ? '#22d3ee' : '#a855f7',
              emissiveIntensity: 0.6,
              texture: 'glass',
            },
            animation: 'pulse',
            grounded: true,
          });
        }
      }
      pushLight({ colorHex: '#38bdf8', intensity: 36, pos: [0, 4.2, -13], distance: 30 });
    }

    if (hasHouses) {
      const requestedTwelve = /\b(twelve|12)\b/.test(lower);
      const count = requestedTwelve ? 12 : 6;
      for (let i = 0; i < count; i++) {
        const tier = i < Math.ceil(count / 2) ? 0 : 1;
        const idxInTier = tier === 0 ? i : i - Math.ceil(count / 2);
        const perTier = tier === 0 ? Math.ceil(count / 2) : Math.floor(count / 2);
        const hx = -14 + (idxInTier / Math.max(1, perTier - 1)) * 28;
        const hz = tier === 0 ? 1.5 + (idxInTier % 2) * 1.4 : -1.8 - (idxInTier % 2) * 1.2;
        const hy = tier === 0 ? 0.5 : 1.4;
        pushObj({
          name: `Terraced Timber House ${i + 1}`,
          type: 'house',
          pos: [Math.round(hx * 10) / 10, hy, Math.round(hz * 10) / 10],
          rot: [0, Math.round((rand() - 0.5) * 18), 0],
          scale: [0.85 + rand() * 0.25, 0.8 + rand() * 0.35, 0.85 + rand() * 0.25],
          material: {
            colorHex: i % 3 === 0 ? '#92623a' : i % 3 === 1 ? '#7c4d2e' : '#b48252',
            metalness: 0.04,
            roughness: 0.78,
            emissiveHex: '#f59e0b',
            emissiveIntensity: isNight || isSunset ? 0.35 : 0.1,
            texture: 'wood',
          },
          secondaryColorHex: i % 2 === 0 ? '#7f1d1d' : '#334155',
          animation: 'none',
          grounded: true,
        });
      }
      pushLight({ colorHex: '#fbbf24', intensity: 22, pos: [-8, 3.2, 2.5], distance: 26 });
      pushLight({ colorHex: '#fb923c', intensity: 22, pos: [8, 3.2, 2.5], distance: 26 });
    }

    if (hasCitadel && !hasHouses) {
      for (let i = 0; i < 6; i++) {
        const bx = -12 + i * 4.8;
        pushObj({
          name: `Citadel Tower ${i + 1}`,
          type: 'building',
          pos: [bx, 0.3, -10 - (i % 2) * 3.5],
          rot: [0, 0, 0],
          scale: [1.2 + rand() * 0.5, 1.4 + rand() * 1.4, 1.2 + rand() * 0.5],
          material: { colorHex: '#64748b', metalness: 0.35, roughness: 0.45, texture: 'stone' },
          animation: 'none',
          grounded: true,
        });
      }
    }

    if (hasReactor) {
      const twin = /\b(twin|two|dual|pair)\b/.test(lower);
      const count = twin ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const rx = count === 2 ? (i === 0 ? 11.5 : 16.5) : 11;
        const rz = -7.5;
        pushObj({
          name: `Copper Fusion Reactor ${i + 1}`,
          type: 'reactor',
          pos: [rx, 0.4, rz],
          rot: [0, 0, 0],
          scale: [1.35, 1.65, 1.35],
          material: {
            colorHex: '#b87333',
            metalness: 0.92,
            roughness: 0.22,
            emissiveHex: '#22d3ee',
            emissiveIntensity: 1.45,
            clearcoat: 0.4,
            texture: 'metal',
          },
          secondaryColorHex: '#06b6d4',
          animation: 'pulse',
          grounded: true,
        });
        pushLight({ colorHex: '#22d3ee', intensity: 40, pos: [rx, 4.5, rz + 2], distance: 26 });
      }
    }

    if (hasForest) {
      const pine = /\b(pine|alpine|evergreen|spruce|fir)\b/.test(lower);
      for (let i = 0; i < 14; i++) {
        const tx = -24 + (i / 13) * 48 + (rand() - 0.5) * 2.4;
        const tz = -18 - rand() * 11;
        pushObj({
          name: `${pine ? 'Alpine Pine' : 'Forest Tree'} ${i + 1}`,
          type: pine ? 'pine_tree' : 'tree',
          pos: [Math.round(tx * 10) / 10, 0, Math.round(tz * 10) / 10],
          rot: [0, Math.round(rand() * 360), 0],
          scale: [0.9 + rand() * 0.5, 1.0 + rand() * 0.7, 0.9 + rand() * 0.5],
          material: {
            colorHex: pine ? '#14532d' : '#166534',
            metalness: 0.02,
            roughness: 0.88,
            texture: 'grass',
          },
          animation: 'sway',
          grounded: true,
        });
      }
    }

    if (hasLamps) {
      for (let i = 0; i < 6; i++) {
        const lx = -10 + i * 4;
        pushObj({
          name: `Brass Street Lamp ${i + 1}`,
          type: 'lamp_post',
          pos: [lx, 0.5, 7.2],
          rot: [0, 0, 0],
          scale: [0.42, 1.35, 0.42],
          material: {
            colorHex: '#b48a3e',
            metalness: 0.88,
            roughness: 0.25,
            emissiveHex: '#fde68a',
            emissiveIntensity: 1.1,
            texture: 'metal',
          },
          animation: 'none',
          grounded: true,
        });
      }
      pushLight({ colorHex: '#fde68a', intensity: 24, pos: [0, 3.8, 7.2], distance: 26 });
    }

    if (hasRobot) {
      pushObj({
        name: 'Articulated Studio Mech',
        type: 'robot',
        pos: [-3.5, 0.5, 5.5],
        rot: [0, 28, 0],
        scale: [1.1, 1.2, 1.1],
        material: { colorHex: '#cbd5e1', metalness: 0.82, roughness: 0.26, clearcoat: 0.3, texture: 'metal' },
        animation: 'none',
        grounded: true,
      });
    }

    if (hasVehicle) {
      pushObj({
        name: hasWater ? 'Harbor Vessel' : 'Patrol Vehicle',
        type: 'vehicle',
        pos: [5.5, hasWater ? 0.35 : 0.5, 11.5],
        rot: [0, -25, 0],
        scale: [1.4, 0.9, 1.8],
        material: { colorHex: '#1e3a5f', metalness: 0.65, roughness: 0.28, clearcoat: 0.6, texture: 'metal' },
        animation: 'float',
        grounded: false,
      });
    }

    if (hasClouds) {
      for (let i = 0; i < 4; i++) {
        pushObj({
          name: `Volumetric Cloud ${i + 1}`,
          type: 'cloud',
          pos: [-18 + i * 12, 15 + (i % 2) * 3.5, -24 - (i % 2) * 8],
          rot: [0, 0, 0],
          scale: [4.2 + rand() * 1.8, 1.4, 2.8 + rand()],
          material: {
            colorHex: isSunset ? '#fed7aa' : isNight ? '#334155' : '#f1f5f9',
            metalness: 0.0,
            roughness: 0.98,
            opacity: 0.82,
            texture: 'none',
          },
          animation: 'float',
          grounded: false,
        });
      }
    }

    return {
      title: prompt.trim().slice(0, 140) || 'Complex Multi-Subject AAA Scene',
      summary: `Multi-layer AAA composition combining ${matchedFamilies} distinct subject systems (${objs.length} objects, ${lights.length} practical lights) in ${env} lighting.`,
      environment: env,
      sky: {
        zenithHex: isNight || isSpace ? '#060a1a' : isSunset ? '#1e1b4b' : isStorm ? '#1e293b' : '#1d4ed8',
        horizonHex: isNight || isSpace ? '#1e293b' : isSunset ? '#f97316' : isStorm ? '#475569' : '#bae6fd',
        groundHex: isNight ? '#0f172a' : isSunset ? '#3b1d2a' : '#1e293b',
        cloudDensity: hasClouds ? 0.65 : 0.3,
        stars: isNight || isSpace,
      },
      fog: {
        colorHex: isNight || isSpace ? '#0f172a' : isSunset ? '#7c3a32' : isStorm ? '#334155' : '#cbd5e1',
        density: isStorm ? 0.016 : 0.006,
      },
      ground: {
        type: groundType,
        colorHex: hasWater
          ? '#0c4a6e'
          : groundType === 'snow'
          ? '#e2e8f0'
          : groundType === 'marble'
          ? '#cbd5e1'
          : groundType === 'sand'
          ? '#d6b481'
          : '#2f4f38',
        roughness: hasWater ? 0.08 : 0.72,
        waveHeight: hasWater ? 0.22 : 0,
        size: 160,
      },
      lighting: {
        sunColorHex: isSunset ? '#ffad66' : isNight ? '#93c5fd' : '#fff8e7',
        sunIntensity: isNight ? 1.1 : isSunset ? 3.2 : 3.4,
        sunElevationDeg: isSunset ? 14 : isNight ? 38 : 34,
        sunAzimuthDeg: 42,
        hemiSkyHex: isSunset ? '#fb923c' : '#93c5fd',
        hemiGroundHex: '#1f2937',
        hemiIntensity: isNight ? 0.55 : 0.9,
        ambientIntensity: isNight ? 0.24 : 0.34,
        exposure: 1.08,
        pointLights: lights,
      },
      camera: {
        position: [18, 9.5, 22],
        target: [0, 3.0, -5],
        fov: 44,
        motion: 'orbit',
        orbitSpeed: 0.16,
      },
      objects: objs,
    };
  }

  if (/\b(quest|long ray|refraction|prism|romulus|apollo|caustic|caustics|crystal glass|water reflection)\b/.test(lower)) {
    return {
      title: prompt.trim() || "Quest: Long Ray's Journey (AAA PBR)",
      summary:
        'Optical ray-tracing showcase honoring the 1985 Apollo/Domain Quest demo with reflective rippled water, refractive glass spheres & prisms, classical marble colonnade, and a machined Romulus-D torus assembly.',
      environment: 'sunset',
      sky: {
        zenithHex: '#0b1d3d',
        horizonHex: '#e88b55',
        groundHex: '#071728',
        cloudDensity: 0.36,
        stars: false,
      },
      fog: { colorHex: '#695264', density: 0.011 },
      ground: { type: 'water', colorHex: '#062038', roughness: 0.09, waveHeight: 0.1, size: 160 },
      lighting: {
        sunColorHex: '#ffbe78',
        sunIntensity: 2.35,
        sunElevationDeg: 14,
        sunAzimuthDeg: -28,
        hemiSkyHex: '#5b8fd4',
        hemiGroundHex: '#0e2233',
        hemiIntensity: 0.55,
        ambientIntensity: 0.1,
        exposure: 0.92,
        pointLights: [
          { colorHex: '#38bdf8', intensity: 14, pos: [-3.4, 2.6, 3.2], distance: 20 },
          { colorHex: '#f59e0b', intensity: 12, pos: [3.8, 2.8, 2.6], distance: 20 },
        ],
      },
      camera: { position: [0.6, 3.1, 11.4], target: [0, 1.8, -1.2], fov: 40, motion: 'orbit', orbitSpeed: 0.2 },
      objects: [
        {
          name: 'Reflective Marble Plinth',
          type: 'box',
          pos: [0, -0.05, 0.2],
          rot: [0, 0, 0],
          scale: [5.6, 0.48, 4.2],
          material: { colorHex: '#334155', metalness: 0.28, roughness: 0.22, clearcoat: 0.72, texture: 'marble' },
          animation: 'none',
          grounded: false,
        },
        {
          name: 'Refractive Optical Sphere',
          type: 'sphere',
          pos: [-2.35, 1.5, 1.05],
          rot: [0, 0, 0],
          scale: [1.32, 1.32, 1.32],
          material: {
            colorHex: '#0ea5e9',
            metalness: 0.08,
            roughness: 0.05,
            emissiveHex: '#0284c7',
            emissiveIntensity: 0.18,
            clearcoat: 1.0,
            transmission: 0.9,
            opacity: 0.58,
            texture: 'none',
          },
          animation: 'float',
          grounded: false,
        },
        {
          name: 'Romulus-D Chrome Torus',
          type: 'torus_knot',
          pos: [2.35, 1.6, 0.9],
          rot: [18, 24, 0],
          scale: [0.95, 0.95, 0.95],
          material: {
            colorHex: '#cbd5e1',
            metalness: 0.96,
            roughness: 0.12,
            clearcoat: 0.85,
            texture: 'metal',
          },
          animation: 'spin_y',
          grounded: false,
        },
        {
          name: 'Refracting Prism Crystal',
          type: 'crystal',
          pos: [0, 0.45, 0.5],
          rot: [0, 28, 0],
          scale: [1.15, 1.38, 1.15],
          material: {
            colorHex: '#f59e0b',
            metalness: 0.18,
            roughness: 0.06,
            emissiveHex: '#d97706',
            emissiveIntensity: 0.34,
            clearcoat: 1.0,
            transmission: 0.85,
            opacity: 0.68,
            texture: 'none',
          },
          animation: 'spin_y',
          grounded: false,
        },
        {
          name: 'Triumphal Reflection Arch',
          type: 'arch',
          pos: [0, 0.0, -6.4],
          rot: [0, 0, 0],
          scale: [1.75, 1.65, 1.35],
          material: { colorHex: '#8d7b68', metalness: 0.06, roughness: 0.62, texture: 'stone' },
          secondaryColorHex: '#475569',
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Colonnade West',
          type: 'column',
          pos: [-5.8, 0, -4.8],
          rot: [0, 0, 0],
          scale: [1.0, 1.32, 1.0],
          material: { colorHex: '#78716c', metalness: 0.08, roughness: 0.56, texture: 'marble' },
          secondaryColorHex: '#92400e',
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Colonnade East',
          type: 'column',
          pos: [5.8, 0, -4.8],
          rot: [0, 0, 0],
          scale: [1.0, 1.32, 1.0],
          material: { colorHex: '#78716c', metalness: 0.08, roughness: 0.56, texture: 'marble' },
          secondaryColorHex: '#92400e',
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Mirror Brass Beacon',
          type: 'lamp_post',
          pos: [-4.15, 0.05, 1.8],
          rot: [0, -35, 0],
          scale: [0.95, 0.95, 0.95],
          material: { colorHex: '#b45309', metalness: 0.88, roughness: 0.22, emissiveHex: '#fbbf24', emissiveIntensity: 1.35, texture: 'metal' },
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Distant Sea Peaks',
          type: 'mountain',
          pos: [-18, 0, -38],
          rot: [0, 18, 0],
          scale: [16, 7.5, 12],
          material: { colorHex: '#253142', metalness: 0.02, roughness: 0.94, texture: 'stone' },
          secondaryColorHex: '#64748b',
          animation: 'none',
          grounded: true,
          repeatCount: 4,
          repeatSpread: 34,
        },
        {
          name: 'Sunset Horizon Clouds',
          type: 'cloud',
          pos: [-12, 13.5, -26],
          rot: [0, 0, 0],
          scale: [2.8, 0.95, 1.8],
          material: { colorHex: '#d99a6c', metalness: 0, roughness: 0.98, texture: 'none' },
          animation: 'float',
          grounded: false,
          repeatCount: 4,
          repeatSpread: 32,
        },
      ],
    };
  }

  if (/\b(lighthouse|ocean|sea|coast|harbor|storm|ship)\b/.test(lower)) {
    const storm = /storm|rain|dark|night/.test(lower);
    return {
      title: prompt.trim() || 'Coastal Lighthouse',
      summary: 'A beacon lighthouse perched on rocky shoreline overlooking reflective ocean swells.',
      environment: storm ? 'storm' : 'sunset',
      sky: {
        zenithHex: storm ? '#0c1626' : '#1e325c',
        horizonHex: storm ? '#334155' : '#e07a5f',
        groundHex: '#0e2233',
        cloudDensity: storm ? 0.85 : 0.45,
        stars: false,
      },
      fog: { colorHex: storm ? '#243447' : '#8b6f75', density: storm ? 0.022 : 0.011 },
      ground: { type: 'water', colorHex: '#103b54', roughness: 0.16, waveHeight: storm ? 0.45 : 0.18, size: 140 },
      lighting: {
        sunColorHex: storm ? '#a5b4fc' : '#ffd199',
        sunIntensity: storm ? 1.4 : 3.0,
        sunElevationDeg: storm ? 34 : 14,
        sunAzimuthDeg: -50,
        hemiSkyHex: storm ? '#475569' : '#fb923c',
        hemiGroundHex: '#0f293a',
        hemiIntensity: 0.85,
        ambientIntensity: 0.25,
        exposure: 1.08,
        pointLights: [{ colorHex: '#fef08a', intensity: 45, pos: [0, 8.2, 0], distance: 35 }],
      },
      camera: { position: [12, 4.8, 16], target: [0, 4.2, 0], fov: 44, motion: 'orbit', orbitSpeed: 0.2 },
      objects: [
        {
          name: 'Headland Rock',
          type: 'rock',
          pos: [0, -0.4, 0],
          rot: [0, 15, 0],
          scale: [4.2, 1.8, 3.8],
          material: { colorHex: '#4b5563', metalness: 0.02, roughness: 0.92, texture: 'stone' },
          animation: 'none',
          grounded: false,
        },
        {
          name: 'Beacon Lighthouse',
          type: 'lighthouse',
          pos: [0, 1.4, 0],
          rot: [0, 0, 0],
          scale: [1.1, 1.15, 1.1],
          material: { colorHex: '#f1f5f9', metalness: 0.05, roughness: 0.55, texture: 'concrete' },
          secondaryColorHex: '#b91c1c',
          animation: 'none',
          grounded: false,
        },
        {
          name: 'Keeper Cottage',
          type: 'house',
          pos: [-3.2, 0.9, 1.2],
          rot: [0, 22, 0],
          scale: [0.8, 0.78, 0.8],
          material: { colorHex: '#e2e8f0', metalness: 0.02, roughness: 0.82, texture: 'brick' },
          secondaryColorHex: '#334155',
          animation: 'none',
          grounded: false,
        },
        {
          name: 'Sea Stacks',
          type: 'rock',
          pos: [9, -0.2, -8],
          rot: [0, 45, 0],
          scale: [2.2, 2.0, 2.0],
          material: { colorHex: '#334155', metalness: 0.04, roughness: 0.94, texture: 'stone' },
          animation: 'none',
          grounded: false,
          repeatCount: 5,
          repeatSpread: 18,
        },
        {
          name: 'Distant Cliffs',
          type: 'mountain',
          pos: [-22, 0, -28],
          rot: [0, 25, 0],
          scale: [12, 7.5, 10],
          material: { colorHex: '#3b4856', metalness: 0.02, roughness: 0.95, texture: 'stone' },
          animation: 'none',
          grounded: true,
          repeatCount: 3,
          repeatSpread: 26,
        },
        {
          name: 'Coastal Clouds',
          type: 'cloud',
          pos: [-10, 14, -18],
          rot: [0, 0, 0],
          scale: [2.6, 1.1, 1.8],
          material: { colorHex: storm ? '#64748b' : '#fed7aa', metalness: 0, roughness: 0.95, texture: 'none' },
          animation: 'float',
          grounded: false,
          repeatCount: 4,
          repeatSpread: 28,
        },
      ],
    };
  }

  if (/\b(forest|mountain|temple|ruin|ruins|nature|valley|tree|trees|woods|lake|garden)\b/.test(lower)) {
    const sunset = /sunset|gold|dawn|dusk|autumn/.test(lower);
    return {
      title: prompt.trim() || 'Alpine Sanctuary',
      summary: 'A sunlit mountain sanctuary surrounded by evergreens, weathered stone arches, and boulders.',
      environment: sunset ? 'sunset' : 'outdoor_day',
      sky: {
        zenithHex: sunset ? '#232946' : '#2f6ea8',
        horizonHex: sunset ? '#f4a261' : '#b7d7f0',
        groundHex: '#2f3f2c',
        cloudDensity: 0.4,
        stars: false,
      },
      fog: { colorHex: sunset ? '#c99374' : '#a8c6dc', density: 0.011 },
      ground: { type: 'grass', colorHex: '#3f5a36', roughness: 0.94, waveHeight: 0, size: 140 },
      lighting: {
        sunColorHex: sunset ? '#ffb770' : '#fff6e5',
        sunIntensity: 3.1,
        sunElevationDeg: sunset ? 18 : 42,
        sunAzimuthDeg: 38,
        hemiSkyHex: sunset ? '#f7b267' : '#a5d8ff',
        hemiGroundHex: '#35452e',
        hemiIntensity: 0.8,
        ambientIntensity: 0.2,
        exposure: 1.05,
        pointLights: [{ colorHex: '#fbbf24', intensity: 12, pos: [0, 2.8, 0.5], distance: 16 }],
      },
      camera: { position: [10, 4.2, 13.5], target: [0, 2.2, -1], fov: 42, motion: 'orbit', orbitSpeed: 0.18 },
      objects: [
        {
          name: 'Sanctuary Arch',
          type: 'arch',
          pos: [0, 0, -1],
          rot: [0, 0, 0],
          scale: [1.5, 1.5, 1.5],
          material: { colorHex: '#948b7c', metalness: 0.02, roughness: 0.9, texture: 'stone' },
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Flanking Columns',
          type: 'column',
          pos: [-4.5, 0, -2.5],
          rot: [0, 0, 0],
          scale: [1.0, 1.2, 1.0],
          material: { colorHex: '#a89f91', metalness: 0.02, roughness: 0.88, texture: 'marble' },
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Flanking Column East',
          type: 'column',
          pos: [4.5, 0, -2.5],
          rot: [0, 0, 0],
          scale: [1.0, 1.15, 1.0],
          material: { colorHex: '#a89f91', metalness: 0.02, roughness: 0.88, texture: 'marble' },
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Pine Grove',
          type: 'pine_tree',
          pos: [-9, 0, -6],
          rot: [0, 0, 0],
          scale: [1.2, 1.35, 1.2],
          material: { colorHex: '#2d5a3b', metalness: 0, roughness: 0.92, texture: 'bark' },
          animation: 'sway',
          grounded: true,
          repeatCount: 10,
          repeatSpread: 22,
        },
        {
          name: 'Mossy Boulders',
          type: 'rock',
          pos: [5.5, 0, 3.2],
          rot: [0, Math.round(rand() * 180), 0],
          scale: [1.2, 0.8, 1.1],
          material: { colorHex: '#647067', metalness: 0.02, roughness: 0.94, texture: 'stone' },
          animation: 'none',
          grounded: true,
          repeatCount: 6,
          repeatSpread: 14,
        },
        {
          name: 'Distant Peaks',
          type: 'mountain',
          pos: [0, 0, -34],
          rot: [0, 10, 0],
          scale: [16, 11, 12],
          material: { colorHex: '#59636e', metalness: 0.02, roughness: 0.95, texture: 'stone' },
          secondaryColorHex: '#e2e8f0',
          animation: 'none',
          grounded: true,
          repeatCount: 4,
          repeatSpread: 34,
        },
      ],
    };
  }

  if (/\b(city|street|cyberpunk|neon|building|buildings|tower|urban|skyline|night)\b/.test(lower)) {
    const night = /cyber|neon|night|rain/.test(lower);
    return {
      title: prompt.trim() || 'Metropolitan Street',
      summary: 'A multi-block urban corridor framed by glazed towers, street lamps, and a passing vehicle.',
      environment: night ? 'night' : 'outdoor_day',
      sky: {
        zenithHex: night ? '#060a18' : '#2563a8',
        horizonHex: night ? '#1b2845' : '#cbd5e1',
        groundHex: '#0f172a',
        cloudDensity: 0.35,
        stars: night,
      },
      fog: { colorHex: night ? '#10182b' : '#b8c4d0', density: night ? 0.02 : 0.01 },
      ground: { type: 'asphalt', colorHex: '#1f242d', roughness: night ? 0.32 : 0.82, waveHeight: 0, size: 120 },
      lighting: {
        sunColorHex: night ? '#93c5fd' : '#fff7ed',
        sunIntensity: night ? 0.9 : 2.8,
        sunElevationDeg: night ? 38 : 34,
        sunAzimuthDeg: 40,
        hemiSkyHex: night ? '#38bdf8' : '#bae6fd',
        hemiGroundHex: '#1e293b',
        hemiIntensity: night ? 0.6 : 0.75,
        ambientIntensity: night ? 0.2 : 0.25,
        exposure: night ? 1.15 : 1.05,
        pointLights: [
          { colorHex: night ? '#22d3ee' : '#fde68a', intensity: night ? 28 : 14, pos: [-4, 4.5, 4], distance: 22 },
          { colorHex: night ? '#f43f5e' : '#fef3c7', intensity: night ? 28 : 12, pos: [4, 4.5, -4], distance: 22 },
        ],
      },
      camera: { position: [9.5, 3.8, 15], target: [0, 3.2, -3], fov: 45, motion: 'dolly', orbitSpeed: 0.18 },
      objects: [
        {
          name: 'Main Tower West',
          type: 'building',
          pos: [-6.5, 0, -4],
          rot: [0, 0, 0],
          scale: [1.5, 2.2, 1.5],
          material: { colorHex: '#334155', metalness: 0.6, roughness: 0.25, texture: 'glass' },
          secondaryColorHex: night ? '#38bdf8' : '#e2e8f0',
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Central Skyscraper',
          type: 'building',
          pos: [0.5, 0, -14],
          rot: [0, 0, 0],
          scale: [2.2, 3.2, 1.8],
          material: { colorHex: '#475569', metalness: 0.55, roughness: 0.28, texture: 'glass' },
          secondaryColorHex: night ? '#fb7185' : '#f8fafc',
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Tower East',
          type: 'building',
          pos: [6.8, 0, -2],
          rot: [0, 0, 0],
          scale: [1.4, 1.9, 1.4],
          material: { colorHex: '#3b4252', metalness: 0.45, roughness: 0.38, texture: 'concrete' },
          secondaryColorHex: night ? '#f59e0b' : '#cbd5e1',
          animation: 'none',
          grounded: true,
        },
        {
          name: 'Street Lamps',
          type: 'lamp_post',
          pos: [-3.5, 0, 4],
          rot: [0, 0, 0],
          scale: [1, 1, 1],
          material: { colorHex: '#1e293b', metalness: 0.85, roughness: 0.3, emissiveHex: '#fde68a', emissiveIntensity: night ? 2.4 : 0.4, texture: 'metal' },
          animation: 'none',
          grounded: true,
          repeatCount: 4,
          repeatSpread: 12,
        },
        {
          name: 'Street Sedan',
          type: 'vehicle',
          pos: [0.2, 0, 3.5],
          rot: [0, -18, 0],
          scale: [1.15, 1.15, 1.15],
          material: { colorHex: night ? '#0ea5e9' : '#b91c1c', metalness: 0.82, roughness: 0.22, clearcoat: 0.9, texture: 'metal' },
          animation: 'none',
          grounded: true,
        },
      ],
    };
  }

  if (/\b(space|planet|orbit|orbital|galaxy|nebula|moon|mars|alien)\b/.test(lower)) {
    const isMars = /mars|red|desert/.test(lower);
    return {
      title: prompt.trim() || 'Orbital Horizon',
      summary: 'A ringed planet suspended in starlight beside a glowing orbital reactor station.',
      environment: 'space',
      sky: { zenithHex: '#02040a', horizonHex: isMars ? '#2d1410' : '#0b1830', groundHex: '#03050a', cloudDensity: 0.08, stars: true },
      fog: { colorHex: '#050812', density: 0.004 },
      ground: { type: 'none', colorHex: '#050812', roughness: 1, waveHeight: 0, size: 0 },
      lighting: {
        sunColorHex: '#fff5e0',
        sunIntensity: 3.6,
        sunElevationDeg: 22,
        sunAzimuthDeg: 55,
        hemiSkyHex: '#38bdf8',
        hemiGroundHex: '#0f172a',
        hemiIntensity: 0.35,
        ambientIntensity: 0.14,
        exposure: 1.05,
        pointLights: [{ colorHex: isMars ? '#fb923c' : '#38bdf8', intensity: 28, pos: [2, 1.5, 4], distance: 26 }],
      },
      camera: { position: [9, 3.2, 12], target: [0, 0.5, 0], fov: 44, motion: 'orbit', orbitSpeed: 0.22 },
      objects: [
        {
          name: 'Primary Planet',
          type: 'planet',
          pos: [-5.5, 1.2, -10],
          rot: [16, 20, -10],
          scale: [3.2, 3.2, 3.2],
          material: { colorHex: isMars ? '#c2410c' : '#2563eb', metalness: 0.05, roughness: 0.72, texture: 'stone' },
          secondaryColorHex: isMars ? '#fdba74' : '#93c5fd',
          animation: 'spin_y',
          grounded: false,
        },
        {
          name: 'Orbital Reactor',
          type: 'reactor',
          pos: [1.5, -0.5, 0],
          rot: [0, 0, 0],
          scale: [1.1, 1.1, 1.1],
          material: { colorHex: '#94a3b8', metalness: 0.9, roughness: 0.22, emissiveHex: '#38bdf8', emissiveIntensity: 1.4, texture: 'metal' },
          secondaryColorHex: '#f59e0b',
          animation: 'spin_y',
          grounded: false,
        },
        {
          name: 'Asteroid Cluster',
          type: 'rock',
          pos: [6, 2, -4],
          rot: [12, 42, 0],
          scale: [0.65, 0.55, 0.7],
          material: { colorHex: '#64748b', metalness: 0.1, roughness: 0.9, texture: 'stone' },
          animation: 'orbit_origin',
          grounded: false,
          repeatCount: 8,
          repeatSpread: 11,
        },
      ],
    };
  }

  // Default studio / industrial PBR hero scene (reactor, turbine, copper/steel machine, etc.)
  const isWarm = /copper|gold|brass|solar|amber|fire|lava|warm|desert|mars|wood|coffee/.test(lower);
  const accent = isWarm ? '#f59e0b' : '#38bdf8';
  const heroColor = /copper|bronze/.test(lower) ? '#b87333' : /gold/.test(lower) ? '#d4af37' : '#64748b';
  return {
    title: prompt.trim() || 'Industrial PBR Reactor',
    summary: 'A multi-part metallic reactor assembly framed inside an architectural studio hall with reflective concrete.',
    environment: isWarm ? 'sunset' : 'studio',
    sky: {
      zenithHex: isWarm ? '#1f1215' : '#0b1426',
      horizonHex: isWarm ? '#5c2d1e' : '#1e334f',
      groundHex: '#0b101b',
      cloudDensity: 0.2,
      stars: false,
    },
    fog: { colorHex: isWarm ? '#2d1a16' : '#101d30', density: 0.018 },
    ground: { type: 'concrete', colorHex: '#252b36', roughness: 0.42, waveHeight: 0, size: 80 },
    lighting: {
      sunColorHex: isWarm ? '#ffcf96' : '#eef6ff',
      sunIntensity: 3.0,
      sunElevationDeg: 36,
      sunAzimuthDeg: 48,
      hemiSkyHex: accent,
      hemiGroundHex: '#181c24',
      hemiIntensity: 0.65,
      ambientIntensity: 0.22,
      exposure: 1.08,
      pointLights: [
        { colorHex: accent, intensity: 30, pos: [0, 3.2, 2.2], distance: 18 },
        { colorHex: isWarm ? '#fb7185' : '#f59e0b', intensity: 16, pos: [-4, 2.6, -2], distance: 16 },
      ],
    },
    camera: { position: [6.8, 3.6, 9.2], target: [0, 1.9, 0], fov: 40, motion: 'orbit', orbitSpeed: 0.26 },
    objects: [
      {
        name: 'Primary Reactor Core',
        type: 'reactor',
        pos: [0, 0, 0],
        rot: [0, 0, 0],
        scale: [1.35, 1.35, 1.35],
        material: {
          colorHex: heroColor,
          metalness: 0.9,
          roughness: 0.24,
          emissiveHex: accent,
          emissiveIntensity: 1.2,
          clearcoat: 0.35,
          texture: 'metal',
        },
        secondaryColorHex: '#334155',
        animation: 'pulse',
        grounded: true,
      },
      {
        name: 'Support Pylons',
        type: 'column',
        pos: [-5.2, 0, -4.5],
        rot: [0, 0, 0],
        scale: [0.9, 1.45, 0.9],
        material: { colorHex: '#475569', metalness: 0.35, roughness: 0.65, texture: 'concrete' },
        animation: 'none',
        grounded: true,
        repeatCount: 4,
        repeatSpread: 11,
      },
      {
        name: 'Work Lights',
        type: 'lamp_post',
        pos: [4.2, 0, 3.5],
        rot: [0, -35, 0],
        scale: [0.85, 0.85, 0.85],
        material: { colorHex: '#1e293b', metalness: 0.85, roughness: 0.28, emissiveHex: accent, emissiveIntensity: 1.8, texture: 'metal' },
        animation: 'none',
        grounded: true,
      },
      {
        name: 'Containment Dome',
        type: 'arch',
        pos: [0, 0, -5.2],
        rot: [0, 0, 0],
        scale: [1.6, 1.5, 1.2],
        material: { colorHex: '#374151', metalness: 0.6, roughness: 0.45, texture: 'metal' },
        animation: 'none',
        grounded: true,
      },
    ],
  };
}

// ---------- Parser from Gemini Raw Output ----------

export function parseSceneDescription3D(raw: string, prompt = '', seed?: number): SceneDescription3D {
  const effectiveSeed =
    typeof seed === 'number' && Number.isFinite(seed) && seed > 0
      ? Math.floor(seed)
      : mintUniqueGenerationSeed(prompt);
  const base = buildBaseSceneDescription3D(prompt, effectiveSeed);
  const obj = extractJson(raw);
  if (!obj) {
    return ensureUniqueSceneProvenance(
      enrichSceneWithLivingEntities(base, prompt, effectiveSeed),
      effectiveSeed,
      'procedural_scratch'
    );
  }

  const envRaw = typeof obj.environment === 'string' ? obj.environment.toLowerCase().trim() : base.environment;
  const environment: SceneEnvironmentType = VALID_ENVS.has(envRaw as SceneEnvironmentType)
    ? (envRaw as SceneEnvironmentType)
    : base.environment;

  const skyObj = (obj.sky && typeof obj.sky === 'object' ? obj.sky : {}) as Record<string, unknown>;
  const fogObj = (obj.fog && typeof obj.fog === 'object' ? obj.fog : {}) as Record<string, unknown>;
  const groundObj = (obj.ground && typeof obj.ground === 'object' ? obj.ground : {}) as Record<string, unknown>;
  const lightObj = (obj.lighting && typeof obj.lighting === 'object' ? obj.lighting : {}) as Record<string, unknown>;
  const camObj = (obj.camera && typeof obj.camera === 'object' ? obj.camera : {}) as Record<string, unknown>;

  const gTypeRaw = typeof groundObj.type === 'string' ? groundObj.type.toLowerCase().trim() : base.ground.type;
  const groundType: SceneGroundType = VALID_GROUNDS.has(gTypeRaw as SceneGroundType)
    ? (gTypeRaw as SceneGroundType)
    : base.ground.type;

  const motionRaw = typeof camObj.motion === 'string' ? camObj.motion.toLowerCase().trim() : base.camera.motion;
  const motion: SceneCameraMotion = VALID_MOTIONS.has(motionRaw as SceneCameraMotion)
    ? (motionRaw as SceneCameraMotion)
    : base.camera.motion;

  const rawLights = Array.isArray(lightObj.pointLights) ? lightObj.pointLights : [];
  const pointLights: ScenePointLight3D[] = rawLights.slice(0, 96).map((pl) => {
    const p = (pl && typeof pl === 'object' ? pl : {}) as Record<string, unknown>;
    return {
      colorHex: safeHex(p.colorHex, '#ffffff'),
      intensity: clamp(p.intensity, 0, 200, 18),
      pos: safeVec3(p.pos, [0, 4, 2], -150, 150),
      distance: clamp(p.distance, 2, 240, 28),
    };
  });

  const rawObjs = Array.isArray(obj.objects) ? obj.objects : [];
  const parsedObjs: SceneObject3D[] = rawObjs
    .slice(0, AI_MAX_SCENE_OBJECTS)
    .map((entry, idx) => {
      const o = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
      const m = (o.material && typeof o.material === 'object' ? o.material : {}) as Record<string, unknown>;
      const ph = (o.physics && typeof o.physics === 'object' ? o.physics : {}) as Record<string, unknown>;
      const rawTypeIn = typeof o.type === 'string' && o.type.trim() ? o.type.toLowerCase().trim().slice(0, 128) : 'box';
      const typeRaw = rawTypeIn === 'cube' ? 'box' : rawTypeIn === 'ball' ? 'sphere' : rawTypeIn;
      const type: SceneObjectType = VALID_TYPES.has(typeRaw as SceneObjectType)
        ? (typeRaw as SceneObjectType)
        : typeRaw;
      const texRaw = typeof m.texture === 'string' && m.texture.trim() ? m.texture.toLowerCase().trim().slice(0, 128) : 'none';
      const texture: SceneTextureKind = VALID_TEXTURES.has(texRaw as SceneTextureKind)
        ? (texRaw as SceneTextureKind)
        : texRaw;
      const animRaw = typeof o.animation === 'string' ? o.animation.toLowerCase().trim() : 'none';
      const animation: SceneObjectAnimation = VALID_ANIMS.has(animRaw as SceneObjectAnimation)
        ? (animRaw as SceneObjectAnimation)
        : 'none';
      const rawScale = safeVec3(o.scale, [1, 1, 1], 0.05, 80);
      const scale: [number, number, number] =
        type === 'plane'
          ? [Math.min(8, rawScale[0]), Math.min(8, rawScale[1]), Math.min(8, rawScale[2])]
          : rawScale;
      const rawPos = o.pos !== undefined ? o.pos : o.position;
      const hasDegRot = Array.isArray(o.rot);
      const rawRotVec = hasDegRot
        ? safeVec3(o.rot, [0, 0, 0], -360, 360)
        : (() => {
            const rv = safeVec3(o.rotation, [0, 0, 0], -360, 360);
            const maxAbs = Math.max(Math.abs(rv[0]), Math.abs(rv[1]), Math.abs(rv[2]));
            // Convert unambiguous radians (explicit rotationUnit==='rad' or fractional values <= 2π) to degrees
            const hasFraction = rv.some((v) => Math.abs(v - Math.round(v)) > 0.001);
            const looksRad =
              o.rotationUnit === 'rad' ||
              (o.rotationUnit !== 'deg' && maxAbs > 0 && maxAbs <= Math.PI * 2 + 0.01 && hasFraction);
            if (!looksRad) return rv;
            const r2d = 180 / Math.PI;
            return [r2(rv[0] * r2d), r2(rv[1] * r2d), r2(rv[2] * r2d)] as [number, number, number];
          })();
      const rawColorHex = m.colorHex !== undefined ? m.colorHex : o.color;
      const bt = ph.bodyType ?? o.bodyType;
      const massVal = ph.mass ?? o.mass;
      const fricVal = ph.friction ?? o.friction;
      const restVal = ph.restitution ?? o.restitution;
      const physics: SceneObjectPhysics3D | undefined =
        bt === 'fixed' || bt === 'dynamic' || typeof massVal === 'number' || typeof fricVal === 'number' || typeof restVal === 'number'
          ? {
              ...(bt === 'fixed' || bt === 'dynamic' ? { bodyType: bt } : {}),
              ...(typeof massVal === 'number' && Number.isFinite(massVal) && massVal > 0 ? { mass: clamp(massVal, 0.05, 5000, 1) } : {}),
              ...(typeof fricVal === 'number' && Number.isFinite(fricVal) ? { friction: clamp(fricVal, 0, 2, 0.55) } : {}),
              ...(typeof restVal === 'number' && Number.isFinite(restVal) ? { restitution: clamp(restVal, 0, 1.5, 0.25) } : {}),
            }
          : undefined;
      const objSeed = effectiveSeed + idx * 137 + 19;
      const objName = typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 240) : `Object_${idx + 1}`;
      const baseColor = safeHex(rawColorHex, '#94a3b8');
      const customMesh =
        sanitizeProceduralMeshSpec(o.customMesh) ??
        (!VALID_TYPES.has(type) ? synthesizeMeshSpecFromLabel(`${objName} ${type}`, objSeed, scale) : undefined);
      const proceduralTexture =
        sanitizeProceduralTextureSpec(m.proceduralTexture ?? o.proceduralTexture, objSeed) ??
        (texture !== 'none'
          ? synthesizeTextureSpecFromLabel(`${texture} ${objName} ${type}`, objSeed, baseColor)
          : undefined);
      const customMaterial =
        sanitizeProceduralMaterialSpec(m.customMaterial ?? o.customMaterial) ??
        (!VALID_TYPES.has(type) || texture !== 'none'
          ? { ...synthesizeMaterialSpecFromLabel(`${texture} ${objName} ${type}`, objSeed, baseColor), colorHex: baseColor }
          : undefined);
      const lodProfile =
        o.lodProfile && typeof o.lodProfile === 'object' ? (o.lodProfile as SceneObjectLodProfile) : undefined;
      const uvChannels = Array.isArray(o.uvChannels)
        ? (o.uvChannels.filter((u) => u && typeof u === 'object') as SceneObjectUvChannel[])
        : undefined;
      const solverBinding =
        o.solverBinding && typeof o.solverBinding === 'object'
          ? (o.solverBinding as SceneObjectSolverBinding)
          : undefined;
      const surfaceDetailNotes = Array.isArray(o.surfaceDetailNotes)
        ? o.surfaceDetailNotes.filter((n): n is string => typeof n === 'string' && n.trim().length > 0).slice(0, 32)
        : undefined;
      return {
        name: objName,
        type,
        pos: safeVec3(rawPos, [0, 0, 0], -200, 200),
        rot: rawRotVec,
        scale,
        material: {
          colorHex: baseColor,
          metalness: clamp(m.metalness ?? o.metalness, 0, 1, customMaterial?.metalness ?? 0.15),
          roughness: clamp(m.roughness ?? o.roughness, 0.04, 1, customMaterial?.roughness ?? 0.65),
          emissiveHex:
            typeof (m.emissiveHex ?? o.emissiveHex) === 'string'
              ? safeHex(m.emissiveHex ?? o.emissiveHex, '#000000')
              : customMaterial?.emissiveHex ?? '#000000',
          emissiveIntensity: clamp(m.emissiveIntensity ?? o.emissiveIntensity, 0, 12, customMaterial?.emissiveIntensity ?? 0),
          clearcoat: clamp(m.clearcoat ?? o.clearcoat, 0, 1, customMaterial?.clearcoat ?? 0),
          transmission: clamp(m.transmission ?? o.transmission, 0, 0.95, customMaterial?.transmission ?? 0),
          opacity: clamp(m.opacity ?? o.opacity, 0.05, 1, customMaterial?.opacity ?? 1),
          texture,
          ...(proceduralTexture ? { proceduralTexture } : {}),
          ...(customMaterial ? { customMaterial } : {}),
        },
        secondaryColorHex: typeof o.secondaryColorHex === 'string' ? safeHex(o.secondaryColorHex, '#334155') : customMaterial?.secondaryHex,
        animation,
        grounded: typeof o.grounded === 'boolean' ? o.grounded : true,
        repeatCount: Math.round(clamp(o.repeatCount, 1, 96, 1)),
        repeatSpread: clamp(o.repeatSpread, 0, 240, 0),
        ...(physics ? { physics } : {}),
        ...(customMesh ? { customMesh } : {}),
        ...(lodProfile ? { lodProfile } : {}),
        ...(uvChannels && uvChannels.length > 0 ? { uvChannels } : {}),
        ...(solverBinding ? { solverBinding } : {}),
        ...(surfaceDetailNotes && surfaceDetailNotes.length > 0 ? { surfaceDetailNotes } : {}),
      };
    });
  const filteredObjs = parsedObjs.filter((o) => !(o.type === 'plane' && Math.max(o.scale[0], o.scale[1], o.scale[2]) > 8));

  const rawLiveSim = obj.liveSim && typeof obj.liveSim === 'object' ? (obj.liveSim as Record<string, unknown>) : null;
  const liveSim: SceneDescription3D['liveSim'] =
    rawLiveSim &&
    (rawLiveSim.domain === 'blender' || rawLiveSim.domain === 'classical' || rawLiveSim.domain === 'quantum') &&
    typeof rawLiveSim.labId === 'string' &&
    rawLiveSim.labId.trim()
      ? { domain: rawLiveSim.domain, labId: rawLiveSim.labId.trim().slice(0, 128) }
      : undefined;

  const rawPacing = typeof obj.pacingProfile === 'string' ? obj.pacingProfile.trim() : '';
  const pacingProfile: SceneDescription3D['pacingProfile'] =
    rawPacing === 'open_world_action' ||
    rawPacing === 'looter_arpg' ||
    rawPacing === 'curated_soulslike' ||
    rawPacing === 'mmorpg_sandbox'
      ? rawPacing
      : undefined;

  const rawNarr =
    obj.narrativePacing && typeof obj.narrativePacing === 'object'
      ? (obj.narrativePacing as Record<string, unknown>)
      : null;
  const rawNarrArch = typeof rawNarr?.architecture === 'string' ? rawNarr.architecture.trim() : '';
  const rawNarrBeat = typeof rawNarr?.beatKind === 'string' ? rawNarr.beatKind.trim() : '';
  const validBeats = new Set([
    'poi_weenie',
    'walk_and_talk',
    'combat_arena',
    'puzzle_room',
    'cutscene',
    'act_cinematic',
    'hub_vista',
    'set_piece_boss',
  ]);
  const narrativePacing: SceneDescription3D['narrativePacing'] =
    rawNarr &&
    (rawNarrArch === 'linear_action' || rawNarrArch === 'open_world_aaa') &&
    validBeats.has(rawNarrBeat)
      ? {
          architecture: rawNarrArch,
          beatKind: rawNarrBeat as NonNullable<SceneDescription3D['narrativePacing']>['beatKind'],
          targetDurationSec: clamp(rawNarr.targetDurationSec, 10, 900, rawNarrArch === 'open_world_aaa' ? 40 : 120),
          nextLandmarkDistM: clamp(rawNarr.nextLandmarkDistM, 50, 800, rawNarrArch === 'open_world_aaa' ? 240 : 180),
        }
      : undefined;

  const rawSimManifest =
    obj.simulationManifest && typeof obj.simulationManifest === 'object'
      ? (obj.simulationManifest as SimulationJsonManifest)
      : undefined;
  const rawDetailManifest =
    obj.sceneDetailManifest && typeof obj.sceneDetailManifest === 'object'
      ? (obj.sceneDetailManifest as SceneDetailManifest)
      : undefined;

  const parsedDesc: SceneDescription3D = {
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim().slice(0, 320) : base.title,
    summary: typeof obj.summary === 'string' && obj.summary.trim() ? obj.summary.trim().slice(0, 8000) : base.summary,
    environment,
    ...(liveSim ? { liveSim } : {}),
    ...(pacingProfile ? { pacingProfile } : {}),
    ...(narrativePacing ? { narrativePacing } : {}),
    ...(rawSimManifest ? { simulationManifest: rawSimManifest } : {}),
    ...(rawDetailManifest ? { sceneDetailManifest: rawDetailManifest } : {}),
    sky: {
      zenithHex: safeHex(skyObj.zenithHex, base.sky.zenithHex),
      horizonHex: safeHex(skyObj.horizonHex, base.sky.horizonHex),
      groundHex: safeHex(skyObj.groundHex, base.sky.groundHex),
      cloudDensity: clamp(skyObj.cloudDensity, 0, 1, base.sky.cloudDensity),
      stars: typeof skyObj.stars === 'boolean' ? skyObj.stars : base.sky.stars,
    },
    fog: {
      colorHex: safeHex(fogObj.colorHex, base.fog.colorHex),
      density: clamp(fogObj.density, 0, 0.06, base.fog.density),
    },
    ground: {
      type: groundType,
      colorHex: safeHex(groundObj.colorHex, base.ground.colorHex),
      roughness: clamp(groundObj.roughness, 0.05, 1, base.ground.roughness),
      waveHeight: clamp(groundObj.waveHeight, 0, 2.5, base.ground.waveHeight),
      size: clamp(groundObj.size, 0, 600, base.ground.size),
    },
    lighting: {
      sunColorHex: safeHex(lightObj.sunColorHex, base.lighting.sunColorHex),
      sunIntensity: clamp(lightObj.sunIntensity, 0, 8, base.lighting.sunIntensity),
      sunElevationDeg: clamp(lightObj.sunElevationDeg, 3, 88, base.lighting.sunElevationDeg),
      sunAzimuthDeg: clamp(lightObj.sunAzimuthDeg, -180, 180, base.lighting.sunAzimuthDeg),
      hemiSkyHex: safeHex(lightObj.hemiSkyHex, base.lighting.hemiSkyHex),
      hemiGroundHex: safeHex(lightObj.hemiGroundHex, base.lighting.hemiGroundHex),
      hemiIntensity: clamp(lightObj.hemiIntensity, 0, 3, base.lighting.hemiIntensity),
      ambientIntensity: clamp(lightObj.ambientIntensity, 0, 1.5, base.lighting.ambientIntensity),
      exposure: clamp(lightObj.exposure, 0.5, 2.0, base.lighting.exposure),
      pointLights: pointLights.length > 0 ? pointLights : base.lighting.pointLights,
    },
    camera: {
      position: safeVec3(camObj.position, base.camera.position, -60, 60),
      target: safeVec3(camObj.target, base.camera.target, -40, 40),
      fov: clamp(camObj.fov, 22, 85, base.camera.fov),
      motion,
      orbitSpeed: clamp(camObj.orbitSpeed, 0.05, 1.2, base.camera.orbitSpeed),
    },
    objects: filteredObjs.length > 0 ? filteredObjs : parsedObjs.length > 0 ? parsedObjs : base.objects,
    aspectRatio:
      obj.aspectRatio === '9:16' || obj.aspectRatio === '1:1' || obj.aspectRatio === '2:1' || obj.aspectRatio === '16:9'
        ? obj.aspectRatio
        : base.aspectRatio,
    optics:
      obj.optics && typeof obj.optics === 'object'
        ? {
            focalMm: clamp((obj.optics as Record<string, unknown>).focalMm, 14, 240, base.optics?.focalMm ?? 42),
            apertureFStop:
              typeof (obj.optics as Record<string, unknown>).apertureFStop === 'number'
                ? clamp((obj.optics as Record<string, unknown>).apertureFStop, 1.2, 22, 8)
                : base.optics?.apertureFStop,
            anamorphicFlare: Boolean((obj.optics as Record<string, unknown>).anamorphicFlare ?? base.optics?.anamorphicFlare),
            godRays: Boolean((obj.optics as Record<string, unknown>).godRays ?? base.optics?.godRays),
            caustics: Boolean((obj.optics as Record<string, unknown>).caustics ?? base.optics?.caustics),
            bokeh: Boolean((obj.optics as Record<string, unknown>).bokeh ?? base.optics?.bokeh),
            sss: Boolean((obj.optics as Record<string, unknown>).sss ?? base.optics?.sss),
            chromaticAberration: Boolean((obj.optics as Record<string, unknown>).chromaticAberration ?? base.optics?.chromaticAberration),
            bioluminescence: Boolean((obj.optics as Record<string, unknown>).bioluminescence ?? base.optics?.bioluminescence),
            eclipseHalo: Boolean((obj.optics as Record<string, unknown>).eclipseHalo ?? base.optics?.eclipseHalo),
            panorama360: Boolean((obj.optics as Record<string, unknown>).panorama360 ?? base.optics?.panorama360),
          }
        : base.optics,
    negativeConstraints: Array.isArray(obj.negativeConstraints)
      ? obj.negativeConstraints.filter((x): x is string => typeof x === 'string').slice(0, 128)
      : base.negativeConstraints,
    materialNotes: Array.isArray(obj.materialNotes)
      ? obj.materialNotes.filter((x): x is string => typeof x === 'string').slice(0, 96)
      : base.materialNotes,
    sourceKeywords: Array.isArray(obj.sourceKeywords)
      ? obj.sourceKeywords.filter((x): x is string => typeof x === 'string').slice(0, 64)
      : base.sourceKeywords,
    archetype: typeof obj.archetype === 'string' ? (obj.archetype as CorpusArchetypeId) : base.archetype,
    generationId: typeof obj.generationId === 'string' ? obj.generationId : undefined,
    generationSeed: typeof obj.generationSeed === 'number' && obj.generationSeed > 0 ? Math.floor(obj.generationSeed) : undefined,
    uniquenessHash: typeof obj.uniquenessHash === 'string' ? obj.uniquenessHash : undefined,
    generatedAtIso: typeof obj.generatedAtIso === 'string' ? obj.generatedAtIso : undefined,
    synthesisMode:
      obj.synthesisMode === 'procedural_scratch' || obj.synthesisMode === 'gemini_unique'
        ? obj.synthesisMode
        : undefined,
  };
  const enriched = enrichSceneWithLivingEntities(parsedDesc, prompt, effectiveSeed);
  const composed = enhanceSceneComposition(enriched, effectiveSeed);
  return { ...composed.scene, qualityAudit: composed.audit };
}

// ---------- Software WebGL Detection (threejs/SKILL.md) ----------

let cachedSoftwareGl: boolean | null = null;
export function detectSoftwareWebGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return true;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

// ---------- Procedural High-Res PBR Texture Suite (Zero 404s) ----------

interface PbrTextureBundle {
  map: THREE.Texture | null;
  bumpMap: THREE.Texture | null;
  normalMap: THREE.DataTexture | null;
  roughnessMap: THREE.Texture | null;
}

function desaturateCanvas(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  try {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = Math.min(255, Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]));
      d[i] = lum;
      d[i + 1] = Math.min(255, Math.round(lum * 1.02));
      d[i + 2] = Math.min(255, Math.round(lum * 0.96));
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    // Ignore if canvas pixel readback is restricted
  }
}

function createProceduralTextures(
  kind: SceneTextureKind,
  baseHex: string,
  seed: number,
  repeat = 1,
  size = 512,
  maxAnisotropy = 4,
  wantNormal = true,
  wantRoughness = true,
  monochrome = false
): PbrTextureBundle {
  if (kind === 'none' || typeof document === 'undefined') {
    return { map: null, bumpMap: null, normalMap: null, roughnessMap: null };
  }
  // Route any non-preset texture name straight to the unbounded procedural PBR synthesizer
  if (!VALID_TEXTURES.has(kind)) {
    const inf = createUnboundedTexturesForName(
      kind,
      baseHex,
      seed,
      repeat,
      Math.min(256, size),
      maxAnisotropy,
      wantNormal,
      wantRoughness,
      monochrome
    );
    return {
      map: inf.map,
      bumpMap: null,
      normalMap: inf.normalMap,
      roughnessMap: inf.roughnessMap,
    };
  }
  const texSize = Math.max(128, Math.min(512, size));
  const albedo = document.createElement('canvas');
  albedo.width = texSize;
  albedo.height = texSize;
  const actx = albedo.getContext('2d');

  const bump = document.createElement('canvas');
  bump.width = texSize;
  bump.height = texSize;
  const bctx = bump.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = texSize;
  roughCanvas.height = texSize;
  const rctx = roughCanvas.getContext('2d');

  if (!actx || !bctx || !rctx) {
    return { map: null, bumpMap: null, normalMap: null, roughnessMap: null };
  }

  const rand = seededRand(seed + kind.charCodeAt(0) * 131);
  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, texSize, texSize);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, texSize, texSize);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, texSize, texSize);

  const scale = texSize / 256;

  if (kind === 'brick') {
    const rows = 8;
    const cols = 4;
    const bh = texSize / rows;
    const bw = texSize / cols;
    actx.fillStyle = 'rgba(20,18,16,0.58)';
    actx.fillRect(0, 0, texSize, texSize);
    bctx.fillStyle = '#2c2c2c';
    bctx.fillRect(0, 0, texSize, texSize);
    rctx.fillStyle = '#f2f2f2'; // rough mortar
    rctx.fillRect(0, 0, texSize, texSize);
    for (let r = 0; r < rows; r++) {
      const ox = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = (rand() - 0.5) * 34;
        const pad = 3 * scale;
        actx.fillStyle = baseHex;
        actx.fillRect(c * bw + ox + pad, r * bh + pad, bw - pad * 2, bh - pad * 2);
        actx.fillStyle = shade > 0 ? `rgba(255,245,230,${shade / 255})` : `rgba(0,0,0,${-shade / 255})`;
        actx.fillRect(c * bw + ox + pad, r * bh + pad, bw - pad * 2, bh - pad * 2);
        const hVal = Math.round(182 + (rand() - 0.5) * 36);
        bctx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
        bctx.fillRect(c * bw + ox + pad, r * bh + pad, bw - pad * 2, bh - pad * 2);
        const rVal = Math.round(165 + (rand() - 0.5) * 40);
        rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        rctx.fillRect(c * bw + ox + pad, r * bh + pad, bw - pad * 2, bh - pad * 2);
      }
    }
  } else if (kind === 'wood' || kind === 'bark') {
    const lines = kind === 'bark' ? 68 : 48;
    rctx.fillStyle = kind === 'bark' ? '#e8e8e8' : '#b2b2b2';
    rctx.fillRect(0, 0, texSize, texSize);
    for (let i = 0; i < lines; i++) {
      const y = (i / lines) * texSize;
      const alpha = 0.08 + rand() * 0.16;
      actx.strokeStyle = rand() > 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,235,205,${alpha * 0.65})`;
      actx.lineWidth = (kind === 'bark' ? 3 + rand() * 5 : 2 + rand() * 3) * scale;
      actx.beginPath();
      for (let x = 0; x <= texSize; x += 16 * scale) {
        const wy = y + Math.sin(x * (0.04 / scale) + i) * (kind === 'bark' ? 5 : 2.5) * scale;
        if (x === 0) actx.moveTo(x, wy);
        else actx.lineTo(x, wy);
      }
      actx.stroke();
      bctx.strokeStyle = rand() > 0.5 ? '#b4b4b4' : '#4a4a4a';
      bctx.lineWidth = 2.2 * scale;
      bctx.stroke();
      rctx.strokeStyle = rand() > 0.5 ? '#dcdcdc' : '#8e8e8e';
      rctx.lineWidth = 2 * scale;
      rctx.stroke();
    }
  } else if (kind === 'glass') {
    actx.fillStyle = baseHex;
    actx.fillRect(0, 0, texSize, texSize);
    rctx.fillStyle = '#202020'; // glossy panes
    rctx.fillRect(0, 0, texSize, texSize);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        const lit = rand() > 0.42;
        actx.fillStyle = lit ? 'rgba(255,232,175,0.48)' : 'rgba(15,28,48,0.68)';
        actx.fillRect(c * 64 * scale + 6 * scale, r * 42 * scale + 6 * scale, 52 * scale, 30 * scale);
      }
    }
    actx.strokeStyle = 'rgba(15,23,42,0.88)';
    actx.lineWidth = 4 * scale;
    bctx.strokeStyle = '#ececec';
    bctx.lineWidth = 4 * scale;
    rctx.strokeStyle = '#aaaaaa'; // metallic mullions
    rctx.lineWidth = 4 * scale;
    for (let x = 0; x <= texSize; x += 64 * scale) {
      actx.beginPath(); actx.moveTo(x, 0); actx.lineTo(x, texSize); actx.stroke();
      bctx.beginPath(); bctx.moveTo(x, 0); bctx.lineTo(x, texSize); bctx.stroke();
      rctx.beginPath(); rctx.moveTo(x, 0); rctx.lineTo(x, texSize); rctx.stroke();
    }
    for (let y = 0; y <= texSize; y += 42 * scale) {
      actx.beginPath(); actx.moveTo(0, y); actx.lineTo(texSize, y); actx.stroke();
      bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(texSize, y); bctx.stroke();
      rctx.beginPath(); rctx.moveTo(0, y); rctx.lineTo(texSize, y); rctx.stroke();
    }
  } else if (kind === 'grid') {
    rctx.fillStyle = '#969696';
    rctx.fillRect(0, 0, texSize, texSize);
    actx.strokeStyle = 'rgba(255,255,255,0.22)';
    actx.lineWidth = 2 * scale;
    bctx.strokeStyle = '#d0d0d0';
    bctx.lineWidth = 2 * scale;
    for (let i = 0; i <= texSize; i += 32 * scale) {
      actx.beginPath(); actx.moveTo(i, 0); actx.lineTo(i, texSize); actx.stroke();
      actx.beginPath(); actx.moveTo(0, i); actx.lineTo(texSize, i); actx.stroke();
      bctx.beginPath(); bctx.moveTo(i, 0); bctx.lineTo(i, texSize); bctx.stroke();
      bctx.beginPath(); bctx.moveTo(0, i); bctx.lineTo(texSize, i); bctx.stroke();
    }
  } else if (kind === 'marble') {
    rctx.fillStyle = '#404040'; // polished marble base
    rctx.fillRect(0, 0, texSize, texSize);
    for (let v = 0; v < 24; v++) {
      actx.strokeStyle = v % 3 === 0 ? `rgba(180,170,155,${0.16 + rand() * 0.16})` : `rgba(255,255,255,${0.14 + rand() * 0.22})`;
      actx.lineWidth = (0.8 + rand() * 3.0) * scale;
      bctx.strokeStyle = `rgba(105,105,105,0.35)`;
      bctx.lineWidth = (1 + rand() * 2) * scale;
      rctx.strokeStyle = `rgba(115,115,115,0.5)`;
      rctx.lineWidth = (1 + rand() * 2) * scale;
      actx.beginPath();
      bctx.beginPath();
      rctx.beginPath();
      let px = rand() * texSize;
      let py = 0;
      actx.moveTo(px, py);
      bctx.moveTo(px, py);
      rctx.moveTo(px, py);
      while (py < texSize) {
        px += (rand() - 0.5) * 28 * scale;
        py += 16 * scale;
        actx.lineTo(px, py);
        bctx.lineTo(px, py);
        rctx.lineTo(px, py);
      }
      actx.stroke();
      bctx.stroke();
      rctx.stroke();
    }
  } else if (kind === 'water') {
    rctx.fillStyle = '#1c1c1c'; // glossy optical water
    rctx.fillRect(0, 0, texSize, texSize);
    // Smooth broad sinusoidal swell field so reflections stay silky, not gravelly
    const img = bctx.getImageData(0, 0, texSize, texSize);
    const data = img.data;
    const aImg = actx.getImageData(0, 0, texSize, texSize);
    const ad = aImg.data;
    const inv = (Math.PI * 2) / texSize;
    for (let y = 0; y < texSize; y++) {
      for (let x = 0; x < texSize; x++) {
        const w1 = Math.sin(x * inv * 2 + y * inv * 3 + seed * 0.13);
        const w2 = Math.sin(x * inv * 4 - y * inv * 2 + seed * 0.37) * 0.5;
        const w3 = Math.cos(x * inv * 1 + y * inv * 5 + seed * 0.71) * 0.35;
        const hNorm = (w1 + w2 + w3) / 1.85; // [-1, 1]
        const byte = Math.max(0, Math.min(255, Math.round(128 + hNorm * 58)));
        const idx = (y * texSize + x) * 4;
        data[idx] = byte;
        data[idx + 1] = byte;
        data[idx + 2] = byte;
        data[idx + 3] = 255;
        // Subtle depth tint variation instead of harsh white lines
        const tint = 1 + hNorm * 0.08;
        ad[idx] = Math.max(0, Math.min(255, Math.round(ad[idx] * tint)));
        ad[idx + 1] = Math.max(0, Math.min(255, Math.round(ad[idx + 1] * tint)));
        ad[idx + 2] = Math.max(0, Math.min(255, Math.round(ad[idx + 2] * (tint + 0.02))));
      }
    }
    bctx.putImageData(img, 0, 0);
    actx.putImageData(aImg, 0, 0);
  } else {
    // Rich organic micro-detail for stone, concrete, grass, sand, metal, fabric
    rctx.fillStyle = kind === 'metal' ? '#4a4a4a' : kind === 'concrete' ? '#b8b8b8' : '#e0e0e0';
    rctx.fillRect(0, 0, texSize, texSize);
    const speckles = kind === 'metal' ? 420 : 1200;
    for (let i = 0; i < speckles; i++) {
      const x = rand() * texSize;
      const y = rand() * texSize;
      const r = (kind === 'metal' ? 14 + rand() * 54 : 1.2 + rand() * (kind === 'stone' ? 7 : 3.5)) * scale;
      const bright = rand() > 0.5;
      if (kind === 'metal') {
        actx.fillStyle = bright ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
        actx.fillRect(x, y, r, 1.5 * scale);
        bctx.fillStyle = bright ? 'rgba(180,180,180,0.22)' : 'rgba(85,85,85,0.22)';
        bctx.fillRect(x, y, r, 1.5 * scale);
        rctx.fillStyle = bright ? 'rgba(110,110,110,0.22)' : 'rgba(42,42,42,0.22)';
        rctx.fillRect(x, y, r, 1.5 * scale);
      } else {
        actx.fillStyle = bright ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.12)';
        actx.fillRect(x, y, r, r);
        bctx.fillStyle = bright ? 'rgba(225,225,225,0.26)' : 'rgba(35,35,35,0.26)';
        bctx.fillRect(x, y, r, r);
        rctx.fillStyle = bright ? 'rgba(245,245,245,0.22)' : 'rgba(145,145,145,0.22)';
        rctx.fillRect(x, y, r, r);
      }
    }
  }

  const configureTex = <T extends THREE.Texture>(tex: T, isColor: boolean): T => {
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = Math.max(1, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  };

  if (monochrome) {
    desaturateCanvas(actx, texSize, texSize);
  }
  const map = configureTex(new THREE.CanvasTexture(albedo), true);
  const bumpMap = configureTex(new THREE.CanvasTexture(bump), false);

  // Tangent-space Sobel normal map generated directly from height canvas
  let normalMap: THREE.DataTexture | null = null;
  if (wantNormal) {
    try {
      const nSize = Math.min(256, texSize);
      const nCanvas = document.createElement('canvas');
      nCanvas.width = nSize;
      nCanvas.height = nSize;
      const nCtx = nCanvas.getContext('2d');
      if (nCtx) {
        nCtx.drawImage(bump, 0, 0, nSize, nSize);
        const raw = nCtx.getImageData(0, 0, nSize, nSize).data;
        const heightField = new Float32Array(nSize * nSize);
        for (let i = 0; i < heightField.length; i++) {
          heightField[i] = raw[i * 4] / 255;
        }
        const strength = kind === 'water' ? 1.35 : kind === 'brick' || kind === 'stone' ? 3.2 : kind === 'metal' ? 1.3 : 2.0;
        const rgba = buildTangentNormalFromHeight(heightField, nSize, nSize, strength);
        normalMap = configureTex(new THREE.DataTexture(rgba, nSize, nSize, THREE.RGBAFormat), false);
      }
    } catch {
      normalMap = null;
    }
  }

  const roughnessMap = wantRoughness ? configureTex(new THREE.CanvasTexture(roughCanvas), false) : null;
  return { map, bumpMap, normalMap, roughnessMap };
}

function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.08, s / 2, s / 2, s * 0.5);
  g.addColorStop(0.0, 'rgba(0,0,0,0.52)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSkyDomeTexture(
  sky: SceneDescription3D['sky'],
  seed: number,
  lighting?: Pick<SceneDescription3D['lighting'], 'sunAzimuthDeg' | 'sunElevationDeg' | 'sunColorHex'>,
  w = 1024,
  h = 512,
  monochrome = false
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Multi-stop atmospheric scattering gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, sky.zenithHex);
  grad.addColorStop(0.36, sky.zenithHex);
  grad.addColorStop(0.5, sky.horizonHex);
  grad.addColorStop(0.57, sky.horizonHex);
  grad.addColorStop(0.75, sky.groundHex);
  grad.addColorStop(1.0, sky.groundHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Tightened Mie scattering glow + solar disk aligned to directional sun light (preserves saturated sky contrast)
  if (!sky.stars && lighting) {
    const az = ((lighting.sunAzimuthDeg + 180) % 360) / 360;
    const el = Math.max(0.05, Math.min(0.45, (lighting.sunElevationDeg / 90) * 0.48));
    const sx = az * w;
    const sy = (0.5 - el) * h;
    const corona = ctx.createRadialGradient(sx, sy, h * 0.008, sx, sy, h * 0.24);
    corona.addColorStop(0.0, '#fff3d6');
    corona.addColorStop(0.045, `${lighting.sunColorHex}cc`);
    corona.addColorStop(0.22, `${lighting.sunColorHex}36`);
    corona.addColorStop(0.55, `${sky.horizonHex}14`);
    corona.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = corona;
    ctx.fillRect(0, 0, w, h);
  }

  const rand = seededRand(seed + 77);
  if (sky.stars) {
    for (let i = 0; i < 900; i++) {
      const sx = rand() * w;
      const sy = rand() * h * 0.56;
      const sr = rand() < 0.84 ? 0.9 : 1.9;
      ctx.fillStyle = `rgba(255,255,255,${0.32 + rand() * 0.68})`;
      ctx.fillRect(sx, sy, sr, sr);
    }
  }

  if (sky.cloudDensity > 0.04) {
    // High-altitude wispy cirrus streaks
    const cirrusCount = Math.round(sky.cloudDensity * 28);
    for (let i = 0; i < cirrusCount; i++) {
      const cx = rand() * w;
      const cy = h * (0.08 + rand() * 0.24);
      const cw = (48 + rand() * 140) * (w / 512);
      const ch = (3 + rand() * 8) * (h / 256);
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, cw * 0.55);
      g.addColorStop(0, `rgba(248,238,224,${0.06 + sky.cloudDensity * 0.08})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.72, ch * 0.7, (rand() - 0.5) * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    // Warm-lit cumulus puffs near horizon (restrained opacity to avoid white-wash)
    const cloudCount = Math.round(sky.cloudDensity * 52);
    for (let i = 0; i < cloudCount; i++) {
      const cx = rand() * w;
      const cy = h * (0.2 + rand() * 0.26);
      const cw = (30 + rand() * 80) * (w / 512);
      const ch = (6 + rand() * 16) * (h / 256);
      const g = ctx.createRadialGradient(cx, cy - ch * 0.25, 2, cx, cy, cw * 0.58);
      g.addColorStop(0, `rgba(242,226,210,${0.12 + sky.cloudDensity * 0.14})`);
      g.addColorStop(0.65, `rgba(182,162,158,${0.07 + sky.cloudDensity * 0.08})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.62, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (monochrome) {
    desaturateCanvas(ctx, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

// ---------- Material Factory ----------

function createMaterial3D(
  matSpec: SceneMaterial3D,
  seed: number,
  isSoftwareGl: boolean,
  texturesToDispose: THREE.Texture[],
  profile: GraphicsQualityProfile,
  maxAnisotropy: number
): THREE.Material {
  // Route every textured or bespoke material through the unbounded seed-unique PBR engine
  // (never repeat identical fixed preset canvas textures across scenes or objects)
  if (
    matSpec.proceduralTexture ||
    matSpec.customMaterial ||
    (matSpec.texture && matSpec.texture !== 'none')
  ) {
    const labelHint = `${matSpec.texture || 'surface'} ${matSpec.colorHex}`;
    const resolvedMat: ProceduralMaterialSpec = {
      ...synthesizeMaterialSpecFromLabel(labelHint, seed, matSpec.colorHex),
      ...(matSpec.customMaterial ?? {}),
      colorHex: matSpec.customMaterial?.colorHex ?? matSpec.colorHex,
      metalness: matSpec.metalness,
      roughness: matSpec.roughness,
      opacity: matSpec.opacity ?? matSpec.customMaterial?.opacity ?? 1,
      ...(matSpec.emissiveIntensity ? { emissiveHex: matSpec.emissiveHex, emissiveIntensity: matSpec.emissiveIntensity } : {}),
    };
    const resolvedTex: ProceduralTextureSpec =
      matSpec.proceduralTexture ??
      synthesizeTextureSpecFromLabel(labelHint, seed, matSpec.colorHex);
    return buildThreeMaterialFromInfiniteSpec(
      resolvedMat,
      resolvedTex,
      seed,
      isSoftwareGl,
      texturesToDispose,
      profile.textureSize,
      maxAnisotropy,
      profile.enableNormalMaps,
      profile.enableRoughnessMaps,
      profile.monochrome
    );
  }
  const bundle = createProceduralTextures(
    matSpec.texture,
    matSpec.colorHex,
    seed,
    2,
    profile.textureSize,
    maxAnisotropy,
    profile.enableNormalMaps,
    profile.enableRoughnessMaps,
    profile.monochrome
  );
  if (bundle.map) texturesToDispose.push(bundle.map);
  if (bundle.bumpMap) texturesToDispose.push(bundle.bumpMap);
  if (bundle.normalMap) texturesToDispose.push(bundle.normalMap);
  if (bundle.roughnessMap) texturesToDispose.push(bundle.roughnessMap);

  const baseColor = new THREE.Color(matSpec.colorHex);
  if (profile.monochrome) {
    const lum = 0.2126 * baseColor.r + 0.7152 * baseColor.g + 0.0722 * baseColor.b;
    baseColor.setRGB(lum, lum * 1.02, lum * 0.96);
  }
  const hasTransmission = (matSpec.transmission ?? 0) > 0.05;
  const hasAdvanced = (matSpec.clearcoat ?? 0) > 0.05 || hasTransmission || matSpec.metalness > 0.65;
  const emissive =
    matSpec.emissiveHex && matSpec.emissiveIntensity
      ? new THREE.Color(matSpec.emissiveHex)
      : new THREE.Color(0x000000);
  if (profile.monochrome && (matSpec.emissiveIntensity ?? 0) > 0) {
    const eLum = 0.2126 * emissive.r + 0.7152 * emissive.g + 0.0722 * emissive.b;
    emissive.setRGB(eLum, eLum * 1.02, eLum * 0.96);
  }
  // Restrained IBL intensity so RoomEnvironment provides crisp highlights without white-washing matte albedos
  const envMapIntensity = matSpec.metalness > 0.5 || hasTransmission ? 0.52 : 0.24;

  if (hasAdvanced && profile.enablePhysicalMaterials) {
    const allowRealTransmission = hasTransmission && !isSoftwareGl;
    const isSoftGlass = hasTransmission && isSoftwareGl;
    return new THREE.MeshPhysicalMaterial({
      color: bundle.map ? new THREE.Color(0xffffff) : baseColor,
      metalness: matSpec.metalness,
      roughness: matSpec.roughness,
      roughnessMap: bundle.roughnessMap,
      clearcoat: matSpec.clearcoat ?? (matSpec.metalness > 0.7 ? 0.55 : 0),
      clearcoatRoughness: 0.09,
      anisotropy: matSpec.texture === 'metal' && !isSoftwareGl ? 0.75 : 0,
      transmission: allowRealTransmission ? matSpec.transmission ?? 0 : 0,
      thickness: allowRealTransmission ? 1.15 : 0,
      ior: hasTransmission ? 1.52 : 1.45,
      attenuationColor: hasTransmission ? baseColor : new THREE.Color(0xffffff),
      attenuationDistance: hasTransmission ? 2.8 : Infinity,
      opacity: isSoftGlass ? Math.min(0.48, matSpec.opacity ?? 0.45) : matSpec.opacity ?? 1,
      transparent: isSoftGlass || (matSpec.opacity ?? 1) < 0.99,
      depthWrite: !isSoftGlass && (matSpec.opacity ?? 1) >= 0.99,
      envMapIntensity,
      emissive,
      emissiveIntensity: matSpec.emissiveIntensity ?? 0,
      map: bundle.map,
      normalMap: bundle.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      bumpMap: bundle.normalMap ? null : bundle.bumpMap,
      bumpScale: matSpec.texture === 'none' ? 0 : 0.045,
    });
  }

  return new THREE.MeshStandardMaterial({
    color: bundle.map ? new THREE.Color(0xffffff) : baseColor,
    metalness: matSpec.metalness,
    roughness: matSpec.roughness,
    roughnessMap: bundle.roughnessMap,
    envMapIntensity,
    opacity: matSpec.opacity ?? 1,
    transparent: (matSpec.opacity ?? 1) < 0.99 || hasTransmission,
    emissive,
    emissiveIntensity: matSpec.emissiveIntensity ?? 0,
    map: bundle.map,
    normalMap: bundle.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    bumpMap: bundle.normalMap ? null : bundle.bumpMap,
    bumpScale: matSpec.texture === 'none' ? 0 : 0.04,
  });
}

// ---------- Composite Multi-Part Procedural 3D Builders ----------

function buildSculptedAlpinePeakGeometry(
  radialSegs: number,
  heightSegs: number,
  rand: () => number,
  baseHex: string,
  snowHex: string,
  monochrome: boolean
): THREE.BufferGeometry {
  const geom = new THREE.ConeGeometry(1.12, 1.52, radialSegs, heightSegs, false);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;
  const p3 = rand() * Math.PI * 2;

  const baseColor = new THREE.Color(baseHex || '#475569');
  const rockColor = baseColor.clone().multiplyScalar(0.88);
  const screeColor = baseColor.clone().lerp(new THREE.Color('#3b4a3e'), 0.25);
  const snowColor = new THREE.Color(snowHex || '#eef2f7');
  if (monochrome) {
    for (const col of [rockColor, screeColor, snowColor]) {
      const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
      col.setRGB(lum, lum * 1.02, lum * 0.96);
    }
  }
  const tmpColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const h01 = Math.max(0, Math.min(1, (y + 0.76) / 1.52));
    const ang = Math.atan2(z, x);
    const r = Math.hypot(x, z);

    // Multi-octave angular ridge carving + elevation erosion
    const ridge =
      Math.abs(Math.sin(ang * 3 + p1)) * 0.28 +
      Math.abs(Math.sin(ang * 6 + p2 + h01 * 2.2)) * 0.14 +
      Math.cos(ang * 9 + p3 - h01 * 3.1) * 0.07;
    const shoulder = Math.sin(h01 * Math.PI) * (0.14 + ridge * 0.42);
    if (r > 0.001 && h01 > 0.02) {
      const scaleR = 1.0 + (shoulder - 0.1) * (1 - h01 * 0.35);
      x *= scaleR;
      z *= scaleR;
      y += Math.sin(ang * 4 + p1) * 0.06 * h01 * (1 - h01 * 0.4);
    }
    if (h01 > 0.92) {
      x += Math.cos(p1) * 0.06;
      z += Math.sin(p2) * 0.06;
    }
    pos.setXYZ(i, x, y, z);

    // Natural elevation + ridge snow-line blending
    const snowLine = 0.56 + Math.sin(ang * 5 + p2) * 0.09 - ridge * 0.12;
    if (h01 >= snowLine) {
      const t = Math.min(1, (h01 - snowLine) / 0.14);
      tmpColor.copy(rockColor).lerp(snowColor, t * 0.95);
    } else if (h01 < 0.22) {
      tmpColor.copy(screeColor).lerp(rockColor, h01 / 0.22);
    } else {
      const rockVar = 0.85 + Math.abs(Math.sin(ang * 7 + h01 * 8 + p3)) * 0.25;
      tmpColor.copy(rockColor).multiplyScalar(rockVar);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}

function buildCompositeObject(
  spec: SceneObject3D,
  mainMat: THREE.Material,
  secondaryMat: THREE.Material,
  seed: number,
  isSoftwareGl: boolean,
  pipelineMode: GeometryPipelineMode = 'virtualized_clusters',
  monochrome = false,
  texturesToDispose: THREE.Texture[] = []
): THREE.Group {
  const g = new THREE.Group();
  g.name = spec.name;
  const rand = seededRand(seed);
  const pipe = GEOMETRY_PIPELINE_PROFILES[resolveGeometryPipelineMode(pipelineMode)];
  const segMul = isSoftwareGl ? Math.min(1.0, pipe.radialSegMultiplier * 0.85) : pipe.radialSegMultiplier;
  const seg = (base: number, min = 8) => Math.max(min, Math.round(base * segMul));
  const darkTrim = buildUniqueProceduralMaterial(
    `anodized brushed dark metal trim ${spec.name}`,
    monochrome ? '#333333' : '#1e293b',
    seed + 301,
    texturesToDispose,
    { metalness: 0.62, roughness: 0.36, clearcoat: 0.24, isSoftwareGl, size: isSoftwareGl ? 64 : 128 }
  );
  const warmStone = buildUniqueProceduralMaterial(
    `weathered mineral stone strata ${spec.name}`,
    monochrome ? '#7a7a7a' : '#64748b',
    seed + 607,
    texturesToDispose,
    { metalness: 0.08, roughness: 0.84, isSoftwareGl, size: isSoftwareGl ? 64 : 128 }
  );
  const woodMat = buildUniqueProceduralMaterial(
    `natural striated timber grain ${spec.name}`,
    monochrome ? '#555555' : '#5c3a21',
    seed + 911,
    texturesToDispose,
    { metalness: 0.04, roughness: 0.86, isSoftwareGl, size: isSoftwareGl ? 64 : 128 }
  );

  const addShadow = (m: THREE.Mesh, cast = true, receive = true) => {
    if (!isSoftwareGl) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
    return m;
  };

  // Explicit unbounded procedural/compound/raw mesh spec takes priority
  if (spec.customMesh) {
    const customGrp = buildThreeObjectFromMeshSpec(
      spec.customMesh,
      mainMat,
      secondaryMat,
      seed,
      isSoftwareGl,
      texturesToDispose,
      (m) => addShadow(m),
      monochrome
    );
    customGrp.name = spec.name;
    return customGrp;
  }

  // Delegate the 16 corpus-derived sculpted multi-part asset types
  const extendedGroup = buildExtendedCompositeObject(
    spec,
    mainMat,
    secondaryMat,
    seed,
    isSoftwareGl,
    monochrome,
    (m) => addShadow(m),
  );
  if (extendedGroup) {
    extendedGroup.name = spec.name;
    return extendedGroup;
  }

  // Delegate the 11 articulated living animated entity types (natural & anthropomorphic)
  if (isLivingEntityType(spec.type)) {
    const livingGroup = buildLivingEntityGroup(
      {
        name: spec.name,
        type: spec.type,
        secondaryColorHex: spec.secondaryColorHex,
        material: spec.material,
      },
      seed,
      isSoftwareGl,
      monochrome,
      (m) => addShadow(m)
    );
    if (livingGroup) {
      livingGroup.name = spec.name;
      return livingGroup;
    }
  }

  switch (spec.type) {
    case 'tree': {
      const trunk = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.28, 2.25, seg(12)), secondaryMat));
      trunk.position.y = 1.12;
      g.add(trunk);
      const canopyOffsets: Array<[number, number, number, number]> = [
        [0, 2.85, 0, 1.18],
        [-0.6, 2.45, 0.38, 0.82],
        [0.62, 2.52, -0.28, 0.85],
        [0.18, 3.55, 0.18, 0.76],
        [-0.25, 3.2, -0.45, 0.68],
        [0.35, 2.2, 0.52, 0.62],
      ];
      for (const [ox, oy, oz, r] of canopyOffsets) {
        const crown = addShadow(new THREE.Mesh(new THREE.IcosahedronGeometry(r, isSoftwareGl ? 1 : 2), mainMat));
        crown.position.set(ox, oy, oz);
        g.add(crown);
      }
      break;
    }
    case 'pine_tree': {
      // Flared bark trunk
      const rootFlare = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.34, 0.45, seg(10)), woodMat));
      rootFlare.position.y = 0.22;
      g.add(rootFlare);
      const trunk = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.2, 2.1, seg(10)), woodMat));
      trunk.position.y = 1.1;
      g.add(trunk);
      // 5 scalloped drooping evergreen bough tiers
      const tiers: Array<[number, number, number]> = [
        [1.15, 1.62, 1.25],
        [1.92, 1.38, 1.2],
        [2.64, 1.12, 1.12],
        [3.32, 0.84, 1.02],
        [3.95, 0.54, 0.92],
      ];
      const boughSeg = seg(14, 10);
      for (let ti = 0; ti < tiers.length; ti++) {
        const [ty, r, h] = tiers[ti];
        const boughGeom = new THREE.ConeGeometry(r, h, boughSeg, 2);
        const bp = boughGeom.attributes.position as THREE.BufferAttribute;
        for (let vi = 0; vi < bp.count; vi++) {
          const bx = bp.getX(vi);
          const by = bp.getY(vi);
          const bz = bp.getZ(vi);
          if (by < -h * 0.2) {
            const ang = Math.atan2(bz, bx);
            const scallop = 0.86 + Math.abs(Math.sin(ang * 5 + ti * 1.1)) * 0.28;
            bp.setXYZ(vi, bx * scallop, by - Math.abs(Math.cos(ang * 5 + ti)) * 0.14, bz * scallop);
          }
        }
        boughGeom.computeVertexNormals();
        const cone = addShadow(new THREE.Mesh(boughGeom, mainMat));
        cone.position.y = ty;
        cone.rotation.y = ti * 0.65 + rand() * 0.4;
        g.add(cone);
      }
      break;
    }
    case 'building': {
      const base = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.45, 2.9), warmStone));
      base.position.y = 0.225;
      g.add(base);
      const body = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.2, 2.6), mainMat));
      body.position.y = 2.8;
      g.add(body);
      // Recessed window strips
      const winBandMat = new THREE.MeshStandardMaterial({
        color: monochrome ? 0xd4d4d4 : 0xbae6fd,
        emissive: monochrome ? 0x666666 : 0x38bdf8,
        emissiveIntensity: 0.45,
        roughness: 0.15,
        metalness: 0.75,
      });
      for (let wy = 1.2; wy <= 4.6; wy += 0.95) {
        for (const [fx, fz, ry] of [[0, 1.31, 0], [0, -1.31, 0], [1.31, 0, Math.PI / 2], [-1.31, 0, Math.PI / 2]]) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.05), winBandMat);
          band.position.set(fx, wy, fz);
          band.rotation.y = ry;
          g.add(band);
        }
      }
      const crown = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.34, 2.85), secondaryMat));
      crown.position.y = 5.56;
      g.add(crown);
      const mech = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 1.15), darkTrim));
      mech.position.y = 6.08;
      g.add(mech);
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.5, 8), darkTrim);
      antenna.position.y = 7.15;
      g.add(antenna);
      break;
    }
    case 'house': {
      // Stone foundation plinth
      const plinth = addShadow(new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.28, 2.5), warmStone));
      plinth.position.y = 0.14;
      g.add(plinth);
      // Main plaster/timber walls
      const walls = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.85, 2.25), mainMat));
      walls.position.y = 1.2;
      g.add(walls);
      // Timber-frame corner posts & mid-rail beams
      for (const [px, pz] of [[-1.41, 1.11], [1.41, 1.11], [-1.41, -1.11], [1.41, -1.11]]) {
        const post = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), woodMat));
        post.position.set(px, 1.2, pz);
        g.add(post);
      }
      const midBeamFront = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.1, 2.34), woodMat));
      midBeamFront.position.y = 2.08;
      g.add(midBeamFront);
      // Overhanging pitched gabled roof (2 sloped planes + gables + ridge beam)
      const slopeLen = 1.8;
      for (const side of [-1, 1]) {
        const slope = addShadow(new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.14, slopeLen), secondaryMat));
        slope.position.set(0, 2.66, side * 0.66);
        slope.rotation.x = side * 0.68;
        g.add(slope);
      }
      const ridge = addShadow(new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.16, 0.18), woodMat));
      ridge.position.y = 3.24;
      g.add(ridge);
      // Brick/stone chimney + cap
      const chimney = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.45, 0.46), warmStone));
      chimney.position.set(0.85, 3.05, -0.45);
      g.add(chimney);
      const flueCap = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.58), darkTrim));
      flueCap.position.set(0.85, 3.82, -0.45);
      g.add(flueCap);
      // Recessed wood door & stone step
      const step = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.42), warmStone));
      step.position.set(0, 0.22, 1.26);
      g.add(step);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.02, 0.1), woodMat);
      door.position.set(0, 0.78, 1.12);
      g.add(door);
      // Framed glowing leaded windows on front, back, and sides
      const winMat = new THREE.MeshStandardMaterial({
        color: monochrome ? 0xf2f2f2 : 0xfef3c7,
        emissive: monochrome ? 0xb5b5b5 : 0xf59e0b,
        emissiveIntensity: 0.78,
        roughness: 0.18,
      });
      const winSpots: Array<[number, number, number, number]> = [
        [-0.86, 1.32, 1.14, 0],
        [0.86, 1.32, 1.14, 0],
        [-0.86, 1.32, -1.14, 0],
        [0.86, 1.32, -1.14, 0],
        [1.44, 1.32, 0, Math.PI / 2],
        [-1.44, 1.32, 0, Math.PI / 2],
      ];
      for (const [wx, wy, wz, ry] of winSpots) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.54, 0.08), woodMat);
        frame.position.set(wx, wy, wz);
        frame.rotation.y = ry;
        g.add(frame);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.1), winMat);
        pane.position.set(wx, wy, wz);
        pane.rotation.y = ry;
        g.add(pane);
      }
      break;
    }
    case 'column': {
      const base = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.3, 1.12), warmStone));
      base.position.y = 0.15;
      g.add(base);
      const torusBase = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.07, 10, seg(20)), mainMat));
      torusBase.rotation.x = Math.PI / 2;
      torusBase.position.y = 0.34;
      g.add(torusBase);
      const shaft = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 3.1, seg(20)), mainMat));
      shaft.position.y = 1.88;
      g.add(shaft);
      const neck = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 10, seg(20)), secondaryMat));
      neck.rotation.x = Math.PI / 2;
      neck.position.y = 3.44;
      g.add(neck);
      const cap = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.32, 1.14), secondaryMat));
      cap.position.y = 3.64;
      g.add(cap);
      break;
    }
    case 'arch': {
      for (const sx of [-1.85, 1.85]) {
        const footing = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.42, 1.28), warmStone));
        footing.position.set(sx, 0.21, 0);
        g.add(footing);
        const pillar = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.88, 3.05, 0.98), mainMat));
        pillar.position.set(sx, 1.75, 0);
        g.add(pillar);
        const cap = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 1.18), secondaryMat));
        cap.position.set(sx, 3.3, 0);
        g.add(cap);
      }
      const span = addShadow(new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.42, seg(16, 10), seg(36, 20), Math.PI), mainMat));
      span.position.y = 3.25;
      g.add(span);
      const keystone = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 0.98), secondaryMat));
      keystone.position.set(0, 5.1, 0);
      g.add(keystone);
      break;
    }
    case 'bridge': {
      // Grand multi-span arched stone viaduct
      const deck = addShadow(new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.38, 2.5), mainMat));
      deck.position.y = 2.42;
      g.add(deck);
      const coping = addShadow(new THREE.Mesh(new THREE.BoxGeometry(9.75, 0.14, 2.7), warmStone));
      coping.position.y = 2.66;
      g.add(coping);
      // 3 stone arches spanning between cutwater piers
      for (const ax of [-2.85, 0, 2.85]) {
        const archVault = addShadow(
          new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.24, seg(12, 8), seg(28, 16), Math.PI), warmStone)
        );
        archVault.position.set(ax, 0.95, 0);
        archVault.scale.set(1.0, 1.0, 3.8);
        g.add(archVault);
      }
      for (const sx of [-4.25, -1.42, 1.42, 4.25]) {
        const pier = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.4, 2.25), secondaryMat));
        pier.position.set(sx, 1.2, 0);
        g.add(pier);
        const cutwater = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 1.8, 6), warmStone));
        cutwater.position.set(sx, 0.9, 1.15);
        g.add(cutwater);
      }
      for (const sz of [-1.18, 1.18]) {
        const rail = addShadow(new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.48, 0.18), secondaryMat));
        rail.position.set(0, 2.94, sz);
        g.add(rail);
        for (const bx of [-4.6, -2.3, 0, 2.3, 4.6]) {
          const bollard = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.28), warmStone));
          bollard.position.set(bx, 3.04, sz);
          g.add(bollard);
        }
      }
      break;
    }
    case 'lighthouse': {
      // Rocky basalt headland base
      const rockBase = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), warmStone));
      rockBase.scale.set(1.25, 0.48, 1.18);
      rockBase.position.y = 0.35;
      g.add(rockBase);
      const tSeg = seg(28, 16);
      const lower = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.32, 2.7, tSeg), mainMat));
      lower.position.y = 1.9;
      g.add(lower);
      const stripe = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, 1.95, tSeg), secondaryMat));
      stripe.position.y = 4.22;
      g.add(stripe);
      const upper = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.76, 1.65, tSeg), mainMat));
      upper.position.y = 6.02;
      g.add(upper);
      // Corbelled stone cornice + gallery deck + iron railing
      const cornice = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.66, 0.34, tSeg), warmStone));
      cornice.position.y = 6.98;
      g.add(cornice);
      const railRing = addShadow(new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.035, 8, tSeg), darkTrim));
      railRing.rotation.x = Math.PI / 2;
      railRing.position.y = 7.46;
      g.add(railRing);
      for (let ri = 0; ri < 12; ri++) {
        const ang = (ri / 12) * Math.PI * 2;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.38, 6), darkTrim);
        post.position.set(Math.cos(ang) * 1.0, 7.28, Math.sin(ang) * 1.0);
        g.add(post);
      }
      // Glazed lantern room + 8 mullions + Fresnel beacon core
      const lanternGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.56, 0.88, tSeg),
        new THREE.MeshStandardMaterial({
          color: monochrome ? 0xfafafa : 0xfef08a,
          emissive: monochrome ? 0xc0c0c0 : 0xfde047,
          emissiveIntensity: 2.35,
          roughness: 0.1,
        })
      );
      lanternGlass.position.y = 7.56;
      g.add(lanternGlass);
      for (let mi = 0; mi < 8; mi++) {
        const ang = (mi / 8) * Math.PI * 2;
        const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.94, 6), darkTrim);
        mullion.position.set(Math.cos(ang) * 0.58, 7.56, Math.sin(ang) * 0.58);
        g.add(mullion);
      }
      // Domed cupola roof + finial
      const cupola = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.66, tSeg, 12, 0, Math.PI * 2, 0, Math.PI / 2), secondaryMat));
      cupola.position.y = 8.0;
      g.add(cupola);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 8), darkTrim);
      finial.position.y = 8.85;
      g.add(finial);
      break;
    }
    case 'vehicle': {
      const chassis = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.52, 3.75), mainMat));
      chassis.position.y = 0.52;
      g.add(chassis);
      const cabin = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.5, 2.0), mainMat));
      cabin.position.set(0, 1.02, -0.2);
      g.add(cabin);
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.08 });
      const wind = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.36, 1.82), glassMat);
      wind.position.set(0, 1.02, -0.2);
      g.add(wind);
      const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9, metalness: 0.1 });
      const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.92 });
      for (const [wx, wz] of [[-0.9, 1.15], [0.9, 1.15], [-0.9, -1.15], [0.9, -1.15]]) {
        const wheel = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, seg(20)), tireMat));
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.34, wz);
        g.add(wheel);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, seg(12)), rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(wx, 0.34, wz);
        g.add(rim);
      }
      const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde68a, emissiveIntensity: 1.8 });
      for (const hx of [-0.56, 0.56]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.08), headMat);
        hl.position.set(hx, 0.56, 1.88);
        g.add(hl);
      }
      break;
    }
    case 'reactor': {
      const rSeg = seg(28, 16);
      const base = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.88, 0.48, 8), darkTrim));
      base.position.y = 0.24;
      g.add(base);
      // 12 radial cooling fins around core chassis
      for (let fi = 0; fi < 12; fi++) {
        const ang = (fi / 12) * Math.PI * 2;
        const fin = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.25, 0.44), secondaryMat));
        fin.position.set(Math.cos(ang) * 1.15, 1.65, Math.sin(ang) * 1.15);
        fin.rotation.y = -ang + Math.PI / 2;
        g.add(fin);
      }
      const core = addShadow(new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, isSoftwareGl ? 2 : 3), mainMat));
      core.position.y = 1.65;
      g.add(core);
      for (let i = 0; i < 3; i++) {
        const ring = addShadow(new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.11, seg(16, 10), seg(40, 24)), i === 1 ? mainMat : secondaryMat));
        ring.position.y = 1.65;
        ring.rotation.x = i * 0.95;
        ring.rotation.y = i * 0.65;
        g.add(ring);
      }
      const cap = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.45, 0.34, rSeg), darkTrim));
      cap.position.y = 3.04;
      g.add(cap);
      // Twin manifold exhaust conduits
      for (const sx of [-0.62, 0.62]) {
        const pipeMesh = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.95, 12), secondaryMat));
        pipeMesh.position.set(sx, 3.6, 0);
        g.add(pipeMesh);
      }
      break;
    }
    case 'lamp_post': {
      const base = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.48, 8), darkTrim));
      base.position.y = 0.24;
      g.add(base);
      const pole = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.6, seg(12)), darkTrim));
      pole.position.y = 2.04;
      g.add(pole);
      const arm = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.08), darkTrim));
      arm.position.set(0.34, 3.74, 0);
      g.add(arm);
      const cap = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 6), darkTrim));
      cap.position.set(0.64, 3.78, 0);
      g.add(cap);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.19, seg(14), seg(12)), mainMat);
      bulb.position.set(0.64, 3.55, 0);
      g.add(bulb);
      break;
    }
    case 'planet': {
      const globe = addShadow(new THREE.Mesh(new THREE.SphereGeometry(1.0, seg(40, 24), seg(28, 18)), mainMat), false, false);
      g.add(globe);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.38, 2.08, seg(64, 36)),
        new THREE.MeshStandardMaterial({
          color: spec.secondaryColorHex || '#cbd5e1',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.68,
          roughness: 0.8,
        })
      );
      ring.rotation.x = Math.PI / 2.2;
      g.add(ring);
      break;
    }
    case 'mountain': {
      // Sculpted fBM-displaced ridge peak with natural vertex-color snow/granite/scree blending
      const mRadSeg = isSoftwareGl ? Math.min(28, pipe.terrainSegments) : pipe.terrainSegments;
      const mHSeg = isSoftwareGl ? 12 : 20;
      const peakGeom = buildSculptedAlpinePeakGeometry(
        mRadSeg,
        mHSeg,
        rand,
        spec.material.colorHex || '#475569',
        spec.secondaryColorHex || '#f1f5f9',
        monochrome
      );
      const peakMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.04,
      });
      const peak = addShadow(new THREE.Mesh(peakGeom, peakMat));
      peak.position.y = 0.76;
      g.add(peak);
      // Flanking sculpted shoulder buttress crags for authentic alpine silhouettes
      for (const [bx, bz, sc, rotY] of [[-0.56, 0.25, 0.66, 1.4], [0.58, -0.22, 0.58, 3.8]]) {
        const subGeom = buildSculptedAlpinePeakGeometry(
          Math.max(16, Math.round(mRadSeg * 0.7)),
          Math.max(8, Math.round(mHSeg * 0.7)),
          rand,
          spec.material.colorHex || '#475569',
          spec.secondaryColorHex || '#e2e8f0',
          monochrome
        );
        const sub = addShadow(new THREE.Mesh(subGeom, peakMat));
        sub.scale.set(sc, sc * 0.82, sc);
        sub.position.set(bx, 0.76 * sc * 0.82, bz);
        sub.rotation.y = rotY;
        g.add(sub);
      }
      break;
    }
    case 'rock': {
      const main = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, isSoftwareGl ? 1 : 2), mainMat));
      main.scale.set(1.22, 0.72, 0.96);
      main.position.y = 0.44;
      g.add(main);
      const chip = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), mainMat));
      chip.position.set(0.62 + rand() * 0.2, 0.24, 0.28);
      g.add(chip);
      break;
    }
    case 'cloud': {
      // Volumetric layered 9-puff cumulus cloud bank
      const puffOffsets: Array<[number, number, number, number, number]> = [
        [0, 0.08, 0, 0.92, 0.68],
        [-0.86, -0.06, 0.14, 0.72, 0.58],
        [0.88, -0.04, -0.1, 0.76, 0.58],
        [0.24, 0.36, 0.06, 0.66, 0.56],
        [-0.36, 0.28, -0.18, 0.58, 0.52],
        [-1.38, -0.12, -0.05, 0.5, 0.45],
        [1.42, -0.1, 0.12, 0.52, 0.46],
        [0.52, 0.12, 0.44, 0.5, 0.46],
        [-0.5, 0.08, -0.42, 0.48, 0.44],
      ];
      for (const [cx, cy, cz, rx, ry] of puffOffsets) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(rx, seg(14, 10), seg(10, 8)), mainMat);
        puff.scale.set(1.0, ry / rx, 0.9);
        puff.position.set(cx, cy, cz);
        g.add(puff);
      }
      break;
    }
    case 'crystal': {
      const main = addShadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), mainMat));
      main.scale.set(0.65, 1.85, 0.65);
      main.position.y = 1.1;
      g.add(main);
      for (const [sx, sz, tilt] of [[-0.4, 0.25, 0.35], [0.42, -0.2, -0.32]]) {
        const sub = addShadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), mainMat));
        sub.scale.set(0.6, 1.5, 0.6);
        sub.position.set(sx, 0.65, sz);
        sub.rotation.z = tilt;
        g.add(sub);
      }
      break;
    }
    case 'water_tower': {
      for (const [lx, lz] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]]) {
        const leg = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 8), darkTrim));
        leg.position.set(lx, 1.6, lz);
        g.add(leg);
      }
      const tank = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.8, 20), mainMat));
      tank.position.y = 4.1;
      g.add(tank);
      const roof = addShadow(new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.9, 20), secondaryMat));
      roof.position.y = 5.45;
      g.add(roof);
      break;
    }
    case 'robot': {
      const torso = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.25, 0.55), mainMat));
      torso.position.y = 1.75;
      g.add(torso);
      const head = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.52), mainMat));
      head.position.y = 2.75;
      g.add(head);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), secondaryMat);
      visor.position.set(0, 2.78, 0.27);
      g.add(visor);
      for (const sx of [-0.62, 0.62]) {
        const arm = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.8, 8, 12), darkTrim));
        arm.position.set(sx, 1.75, 0);
        g.add(arm);
      }
      for (const sx of [-0.26, 0.26]) {
        const leg = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.1, 0.34), darkTrim));
        leg.position.set(sx, 0.55, 0);
        g.add(leg);
      }
      break;
    }
    case 'table': {
      const top = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.3), mainMat));
      top.position.y = 1.0;
      g.add(top);
      for (const [lx, lz] of [[-1.05, -0.5], [1.05, -0.5], [-1.05, 0.5], [1.05, 0.5]]) {
        const leg = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.1), secondaryMat));
        leg.position.set(lx, 0.475, lz);
        g.add(leg);
      }
      break;
    }
    case 'chair': {
      const seat = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.68), mainMat));
      seat.position.y = 0.58;
      g.add(seat);
      const back = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.08), mainMat));
      back.position.set(0, 0.96, -0.3);
      g.add(back);
      for (const [lx, lz] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]]) {
        const leg = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.06), secondaryMat));
        leg.position.set(lx, 0.28, lz);
        g.add(leg);
      }
      break;
    }
    case 'wheel': {
      const rim = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.18, 16, 32), mainMat));
      g.add(rim);
      for (let i = 0; i < 6; i++) {
        const spoke = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.85, 0.1), secondaryMat));
        spoke.rotation.z = (i / 6) * Math.PI;
        g.add(spoke);
      }
      break;
    }
    case 'dome': {
      // Geodesic glass observatory dome with stone drum base & structural steel meridian ribs
      const drum = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.66, 0.58, seg(24, 12)), warmStone));
      drum.position.y = 0.29;
      g.add(drum);
      const dome = addShadow(new THREE.Mesh(new THREE.SphereGeometry(1.5, seg(32, 18), seg(20, 12), 0, Math.PI * 2, 0, Math.PI / 2), mainMat));
      dome.position.y = 0.58;
      g.add(dome);
      const trim = addShadow(new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.09, seg(12, 8), seg(36, 20)), secondaryMat));
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.58;
      g.add(trim);
      // Structural geodesic meridian ribs
      for (let ri = 0; ri < 6; ri++) {
        const rib = addShadow(new THREE.Mesh(new THREE.TorusGeometry(1.515, 0.045, 8, seg(28, 16), Math.PI), darkTrim));
        rib.position.y = 0.58;
        rib.rotation.y = (ri / 6) * Math.PI;
        g.add(rib);
      }
      const crownRing = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 8, seg(20, 12)), secondaryMat));
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.y = 2.02;
      g.add(crownRing);
      break;
    }
    default: {
      if (spec.type === 'plane') {
        const geom = new THREE.PlaneGeometry(2.5, 2.5, isSoftwareGl ? 4 : 8, isSoftwareGl ? 4 : 8);
        if (spec.grounded) geom.rotateX(-Math.PI / 2);
        const mesh = addShadow(new THREE.Mesh(geom, mainMat));
        g.add(mesh);
        break;
      }
      const primKinds = new Set([
        'sphere', 'cylinder', 'cone', 'torus', 'torus_knot',
        'capsule', 'icosahedron', 'ring', 'dodecahedron', 'box',
      ]);
      if (primKinds.has(spec.type)) {
        // Synthesize a seed-unique beveled/organic/fluted procedural variant matching exact bounds
        // (never emit identical bare unperturbed default primitives)
        const refSize =
          spec.type === 'box' ? new THREE.Vector3(1.3, 1.3, 1.3)
          : spec.type === 'sphere' ? new THREE.Vector3(1.7, 1.7, 1.7)
          : spec.type === 'cylinder' ? new THREE.Vector3(1.2, 1.6, 1.2)
          : spec.type === 'cone' ? new THREE.Vector3(1.5, 1.6, 1.5)
          : spec.type === 'capsule' ? new THREE.Vector3(1.0, 1.9, 1.0)
          : spec.type === 'ring' ? new THREE.Vector3(2.2, 0.25, 2.2)
          : spec.type === 'torus' || spec.type === 'torus_knot' ? new THREE.Vector3(1.9, 0.56, 1.9)
          : new THREE.Vector3(1.75, 1.75, 1.75);
        const targetBox = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(0, 0, 0), refSize);
        const variantSpec = buildProceduralPrimitiveVariantSpec(
          spec.type as Parameters<typeof buildProceduralPrimitiveVariantSpec>[0],
          seed + spec.name.length * 97,
          [refSize.x, refSize.y, refSize.z],
          false
        );
        const geom = fitGeometryToBounds(buildThreeGeometryFromSpec(variantSpec), targetBox);
        const mesh = addShadow(new THREE.Mesh(geom, mainMat));
        g.add(mesh);
        break;
      }
      // Unbounded synthesis: ANY unseen object/model type builds a bespoke multi-part/parametric mesh & PBR material
      return buildSynthesizedUniqueObject(
        `${spec.name} ${spec.type}`,
        spec.material.colorHex,
        mainMat,
        secondaryMat,
        seed,
        spec.scale,
        isSoftwareGl,
        texturesToDispose,
        (m) => addShadow(m),
        monochrome
      );
    }
  }

  return g;
}

// ---------- Full Three.js Scene Factory ----------

export interface BuiltProceduralScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  animateFrame: (timeSec: number) => void;
  dispose: () => void;
}

/**
 * Builds rich multi-part AAA procedural Three.js Groups (sculpted vertex-colored mountains,
 * 5-tier pines, timber-framed houses with glowing windows, masonry lighthouses, stone viaduct
 * bridges, geodesic ribbed glass domes, finned reactors, and volumetric cloud banks) for direct
 * spawning into the main Blender XR 3D viewport.
 */
export interface ViewportAnimationOptions {
  sun?: THREE.DirectionalLight;
  rim?: THREE.DirectionalLight;
  animateWaterVerts?: boolean;
  onCamera?: (position: [number, number, number], target: [number, number, number], fov: number) => void;
}

export interface DetailedViewportSceneBundle {
  groups: THREE.Group[];
  ground: THREE.Mesh | null;
  opticsGroup: THREE.Group;
  skyTexture: THREE.CanvasTexture | null;
  fogColor: THREE.Color | null;
  fogDensity: number;
  balanced: ReturnType<typeof computeBalancedPbrLighting>;
  texturesToDispose: THREE.Texture[];
  durationSec: number;
  updateAnimation: (timeSec: number, opts?: ViewportAnimationOptions) => CinematicFrameState;
}

export function buildDetailedSceneObjectsForViewport(
  desc: SceneDescription3D,
  seed: number = 42026,
  qualityStandard: GraphicsQualityStandardId = 'aaa_production',
  pipelineMode: GeometryPipelineMode = 'virtualized_clusters',
  isSoftwareGl: boolean = false
): DetailedViewportSceneBundle {
  const effectiveSeed = desc.generationSeed && desc.generationSeed > 0 ? desc.generationSeed : seed;
  const profile = resolveGraphicsProfile(qualityStandard);
  const texturesToDispose: THREE.Texture[] = [];
  const groups: THREE.Group[] = [];
  const rand = seededRand(effectiveSeed + 413);
  const maxAnisotropy = isSoftwareGl ? 1 : 4;

  const balanced = computeBalancedPbrLighting(
    desc.environment,
    {
      exposure: desc.lighting.exposure,
      sunIntensity: desc.lighting.sunIntensity,
      hemiIntensity: desc.lighting.hemiIntensity,
      ambientIntensity: desc.lighting.ambientIntensity,
      fogDensity: desc.fog.density,
    },
    profile.exposureBoost
  );

  const skyTexture = createSkyDomeTexture(
    desc.sky,
    effectiveSeed,
    desc.lighting,
    profile.skyWidth,
    profile.skyHeight,
    profile.monochrome
  );
  if (skyTexture) texturesToDispose.push(skyTexture);

  let fogColor: THREE.Color | null = null;
  if (balanced.fogDensity > 0.0005) {
    fogColor = new THREE.Color(desc.fog.colorHex);
    if (profile.monochrome) {
      const lum = 0.2126 * fogColor.r + 0.7152 * fogColor.g + 0.0722 * fogColor.b;
      fogColor.setRGB(lum, lum * 1.02, lum * 0.96);
    }
  }

  let ground: THREE.Mesh | null = null;
  let waterMesh: THREE.Mesh | null = null;
  let waterBaseY: Float32Array | null = null;
  let waterNormalMap: THREE.DataTexture | null = null;
  if (desc.ground.type !== 'none' && desc.ground.size > 0) {
    const segs =
      desc.ground.type === 'water' && desc.ground.waveHeight > 0.02
        ? Math.min(isSoftwareGl ? 36 : profile.waterSegments, profile.waterSegments)
        : 2;
    const gGeom = new THREE.PlaneGeometry(desc.ground.size, desc.ground.size, segs, segs);
    gGeom.rotateX(-Math.PI / 2);
    const texKind: SceneTextureKind =
      desc.ground.type === 'asphalt'
        ? 'concrete'
        : desc.ground.type === 'snow'
        ? 'sand'
        : desc.ground.type === 'rock'
        ? 'stone'
        : desc.ground.type;
    const groundBundle = createProceduralTextures(
      texKind,
      desc.ground.colorHex,
      effectiveSeed + 17,
      desc.ground.type === 'water' ? 8 : 16,
      profile.textureSize,
      maxAnisotropy,
      profile.enableNormalMaps,
      profile.enableRoughnessMaps,
      profile.monochrome
    );
    if (groundBundle.map) texturesToDispose.push(groundBundle.map);
    if (groundBundle.bumpMap) texturesToDispose.push(groundBundle.bumpMap);
    if (groundBundle.normalMap) texturesToDispose.push(groundBundle.normalMap);
    if (groundBundle.roughnessMap) texturesToDispose.push(groundBundle.roughnessMap);

    const gColor = new THREE.Color(desc.ground.colorHex);
    if (profile.monochrome) {
      const lum = 0.2126 * gColor.r + 0.7152 * gColor.g + 0.0722 * gColor.b;
      gColor.setRGB(lum, lum * 1.02, lum * 0.96);
    }

    const isWater = desc.ground.type === 'water';
    const deepWaterTint = new THREE.Color(profile.monochrome ? 0xb8b8b8 : 0xa8c4dd);
    const gMat =
      isWater && profile.enablePhysicalMaterials
        ? new THREE.MeshPhysicalMaterial({
            color: groundBundle.map ? deepWaterTint : gColor,
            roughness: Math.max(0.11, Math.min(0.24, desc.ground.roughness + 0.03)),
            metalness: 0.38,
            clearcoat: 0.42,
            clearcoatRoughness: 0.14,
            reflectivity: 0.65,
            ior: 1.333,
            envMapIntensity: 0.46,
            map: groundBundle.map,
            normalMap: groundBundle.normalMap,
            normalScale: new THREE.Vector2(0.32, 0.32),
            bumpMap: groundBundle.normalMap ? null : groundBundle.bumpMap,
            bumpScale: 0.045,
          })
        : new THREE.MeshStandardMaterial({
            color: groundBundle.map ? new THREE.Color(isWater ? 0xbfd8f0 : 0xffffff) : gColor,
            roughness: isWater ? Math.max(0.14, desc.ground.roughness) : desc.ground.roughness,
            metalness: isWater ? 0.35 : desc.ground.type === 'marble' ? 0.16 : 0.04,
            envMapIntensity: isWater ? 0.4 : 0.24,
            map: groundBundle.map,
            normalMap: groundBundle.normalMap,
            normalScale: new THREE.Vector2(isWater ? 0.32 : 0.75, isWater ? 0.32 : 0.75),
            bumpMap: groundBundle.normalMap ? null : groundBundle.bumpMap,
            bumpScale: isWater ? 0.04 : 0.06,
            roughnessMap: groundBundle.roughnessMap,
          });
    ground = new THREE.Mesh(gGeom, gMat);
    ground.name = `${desc.title.slice(0, 28)}_Ground`;
    ground.userData.aiStaticEnv = true;
    ground.userData.aiType = desc.ground.type;
    if (!isSoftwareGl) ground.receiveShadow = true;
    if (isWater) {
      waterMesh = ground;
      waterNormalMap = groundBundle.normalMap;
      if (desc.ground.waveHeight > 0.02) {
        const posAttr = gGeom.attributes.position as THREE.BufferAttribute;
        waterBaseY = new Float32Array(posAttr.count);
        for (let vi = 0; vi < posAttr.count; vi++) {
          waterBaseY[vi] = posAttr.getY(vi);
        }
      }
    }
  }

  const animated: Array<{
    obj: THREE.Object3D;
    anim: SceneObjectAnimation;
    basePos: THREE.Vector3;
    baseRot: THREE.Euler;
    baseScale: THREE.Vector3;
    phase: number;
  }> = [];
  const driftingClouds: Array<{
    obj: THREE.Object3D;
    baseX: number;
    baseZ: number;
    speedX: number;
    speedZ: number;
  }> = [];
  const livingRigGroups: THREE.Object3D[] = [];

  const contactShadowTex = profile.enableContactShadows ? createContactShadowTexture() : null;
  if (contactShadowTex) texturesToDispose.push(contactShadowTex);
  const contactShadowsGroup = new THREE.Group();
  contactShadowsGroup.name = `${desc.title.slice(0, 20)}_ContactShadows`;
  contactShadowsGroup.userData.isOpticsEffect = true;
  contactShadowsGroup.userData.isContactShadow = true;
  const NO_CONTACT_SHADOW_TYPES = new Set<string>([
    'cloud', 'planet', 'mountain', 'island', 'black_hole', 'wormhole', 'portal_ring', 'plane', 'ring',
  ]);

  for (let i = 0; i < desc.objects.length; i++) {
    const spec = desc.objects[i];
    const mainMat = createMaterial3D(
      spec.material,
      effectiveSeed + i * 31,
      isSoftwareGl,
      texturesToDispose,
      profile,
      maxAnisotropy
    );
    const secColor = new THREE.Color(spec.secondaryColorHex || '#334155');
    if (profile.monochrome) {
      const lum = 0.2126 * secColor.r + 0.7152 * secColor.g + 0.0722 * secColor.b;
      secColor.setRGB(lum, lum * 1.02, lum * 0.96);
    }
    const secMat = new THREE.MeshStandardMaterial({
      color: secColor,
      metalness: Math.max(0, Math.min(1, spec.material.metalness * 0.65)),
      roughness: Math.max(0.14, Math.min(0.95, 1 - spec.material.roughness * 0.35)),
      envMapIntensity: 0.34,
    });

    const count = Math.max(1, spec.repeatCount ?? 1);
    const spread = spec.repeatSpread ?? 0;

    for (let r = 0; r < count; r++) {
      const grp = buildCompositeObject(
        spec,
        mainMat,
        secMat,
        effectiveSeed + i * 97 + r * 17,
        isSoftwareGl,
        pipelineMode,
        profile.monochrome,
        texturesToDispose
      );
      if (r > 0) grp.name = `${spec.name}_${r + 1}`;
      const jitter = r === 0 ? 1 : 0.85 + rand() * 0.3;
      grp.scale.set(spec.scale[0] * jitter, spec.scale[1] * jitter, spec.scale[2] * jitter);
      grp.rotation.set(
        (spec.rot[0] * Math.PI) / 180,
        (spec.rot[1] * Math.PI) / 180 + (r > 0 ? rand() * Math.PI * 2 : 0),
        (spec.rot[2] * Math.PI) / 180
      );

      let ox = spec.pos[0];
      let oy = spec.pos[1];
      let oz = spec.pos[2];
      if (r > 0 && spread > 0) {
        const ang = (r / count) * Math.PI * 2 + rand() * 0.8;
        const dist = (0.3 + rand() * 0.7) * spread;
        ox += Math.cos(ang) * dist;
        oz += Math.sin(ang) * dist;
      }
      grp.position.set(ox, oy, oz);
      if (spec.grounded) {
        grp.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(grp);
        if (Number.isFinite(box.min.y)) {
          grp.position.y -= box.min.y;
          grp.updateMatrixWorld(true);
        }
        const sx = Math.max(0.8, box.max.x - box.min.x);
        const sz = Math.max(0.8, box.max.z - box.min.z);
        // Place contact shadows in unscaled world space so they never double-scale, tilt, or inflate colliders
        if (
          contactShadowTex &&
          desc.ground.type !== 'none' &&
          !NO_CONTACT_SHADOW_TYPES.has(String(spec.type)) &&
          Math.max(sx, sz) <= 14
        ) {
          const center = new THREE.Vector3();
          box.getCenter(center);
          const radius = Math.min(4.8, Math.max(sx, sz) * 0.46);
          const shadowDisc = new THREE.Mesh(
            new THREE.CircleGeometry(radius, 20),
            new THREE.MeshBasicMaterial({
              map: contactShadowTex,
              transparent: true,
              depthWrite: false,
              opacity: desc.ground.type === 'water' ? 0.2 : 0.34,
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1,
            })
          );
          shadowDisc.rotation.x = -Math.PI / 2;
          shadowDisc.position.set(center.x, 0.015, center.z);
          shadowDisc.castShadow = false;
          shadowDisc.receiveShadow = false;
          shadowDisc.renderOrder = 1;
          shadowDisc.raycast = () => {};
          shadowDisc.userData.isContactShadow = true;
          shadowDisc.userData.isOpticsEffect = true;
          contactShadowsGroup.add(shadowDisc);
        }
      }
      const STATIC_ENV_TYPES = new Set<string>([
        'mountain', 'tree', 'pine_tree', 'cloud', 'house', 'tower', 'water_tower',
        'lighthouse', 'bridge', 'arch', 'dome', 'planet', 'building', 'rock',
        'flower_cluster', 'coral', 'crystal', 'island', 'ring', 'temple',
        'gothic_lantern', 'prism_crystal', 'mystic_statue', 'citrus_sculpture',
      ]);
      const isStaticEnvType = STATIC_ENV_TYPES.has(String(spec.type));
      const isLivingEntity = grp.userData?.isLivingEntity === true;
      grp.userData.aiType = spec.type;
      grp.userData.aiAnim = spec.animation;
      const explicitBodyType = spec.physics?.bodyType;
      if (spec.physics) {
        grp.userData.physicsBodyType = spec.physics.bodyType;
        if (typeof spec.physics.mass === 'number') grp.userData.physicsMass = spec.physics.mass;
        if (typeof spec.physics.friction === 'number') grp.userData.physicsFriction = spec.physics.friction;
        if (typeof spec.physics.restitution === 'number') grp.userData.physicsRestitution = spec.physics.restitution;
      }
      grp.userData.aiStaticEnv =
        explicitBodyType === 'dynamic'
          ? false
          : explicitBodyType === 'fixed'
            ? true
            : isLivingEntity || isStaticEnvType || spec.animation === 'sway';

      if (grp.userData?.livingRig) {
        livingRigGroups.push(grp);
      }

      if (spec.type === 'cloud') {
        driftingClouds.push({
          obj: grp,
          baseX: grp.position.x,
          baseZ: grp.position.z,
          speedX: 0.42 + rand() * 0.35,
          speedZ: (rand() - 0.5) * 0.14,
        });
      }
      if (spec.animation && spec.animation !== 'none') {
        animated.push({
          obj: grp,
          anim: spec.animation,
          basePos: grp.position.clone(),
          baseRot: grp.rotation.clone(),
          baseScale: grp.scale.clone(),
          phase: rand() * Math.PI * 2,
        });
      }
      groups.push(grp);
    }
  }

  const tempOpticsScene = new THREE.Scene();
  const opticsRig = attachOpticsEffects(tempOpticsScene, desc, texturesToDispose, profile.monochrome, isSoftwareGl);
  const t0Timeline = evaluateCinematicTimeline(0, MIN_PROCEDURAL_VIDEO_SECONDS, desc.camera, desc.lighting);
  const sunElevRad = (t0Timeline.sunElevationDeg * Math.PI) / 180;
  const sunAzimRad = (t0Timeline.sunAzimuthDeg * Math.PI) / 180;
  const sunDist = 34;
  const initialSunPos = new THREE.Vector3(
    Math.cos(sunElevRad) * Math.sin(sunAzimRad) * sunDist,
    Math.sin(sunElevRad) * sunDist,
    Math.cos(sunElevRad) * Math.cos(sunAzimRad) * sunDist
  );
  opticsRig.update(0, initialSunPos);
  const atmosphereRig = buildFullAtmosphereRig(desc, effectiveSeed, {
    includeSkyDome: true,
    skyRadius: 105,
    monochrome: profile.monochrome,
    isSoftwareGl,
  });
  atmosphereRig.update(0, initialSunPos);

  const opticsGroup = new THREE.Group();
  opticsGroup.name = `${desc.title.slice(0, 24)}_Optics`;
  opticsGroup.userData.isOpticsEffect = true;
  opticsGroup.add(atmosphereRig.group);
  if (contactShadowsGroup.children.length > 0) {
    opticsGroup.add(contactShadowsGroup);
  }
  while (tempOpticsScene.children.length > 0) {
    const ch = tempOpticsScene.children[0];
    tempOpticsScene.remove(ch);
    opticsGroup.add(ch);
  }

  const safeDuration = MIN_PROCEDURAL_VIDEO_SECONDS;
  const baseSunColor = new THREE.Color(desc.lighting.sunColorHex);
  const warmSunsetTint = new THREE.Color('#ffaa66');
  const tmpSunColor = new THREE.Color();
  const liveSunPos = initialSunPos.clone();

  const updateAnimation = (
    timeSec: number,
    opts?: ViewportAnimationOptions
  ): CinematicFrameState => {
    const timeline = evaluateCinematicTimeline(timeSec, safeDuration, desc.camera, desc.lighting);

    const curElevRad = (timeline.sunElevationDeg * Math.PI) / 180;
    const curAzimRad = (timeline.sunAzimuthDeg * Math.PI) / 180;
    liveSunPos.set(
      Math.cos(curElevRad) * Math.sin(curAzimRad) * sunDist,
      Math.sin(curElevRad) * sunDist,
      Math.cos(curElevRad) * Math.cos(curAzimRad) * sunDist
    );

    if (opts?.sun) {
      opts.sun.position.copy(liveSunPos);
      tmpSunColor.copy(baseSunColor).lerp(warmSunsetTint, timeline.sunWarmth * 0.38);
      opts.sun.color.copy(tmpSunColor);
    }
    if (opts?.rim) {
      opts.rim.position.set(
        -Math.cos(curElevRad) * Math.sin(curAzimRad) * 28,
        Math.max(8, Math.sin(curElevRad) * 22 + 6),
        -Math.cos(curElevRad) * Math.cos(curAzimRad) * 28
      );
    }

    if (waterNormalMap) {
      waterNormalMap.offset.set(timeSec * 0.035, timeSec * 0.022);
    }

    for (const c of driftingClouds) {
      const wrapSpan = 48;
      const dx = (timeSec * c.speedX) % (wrapSpan * 2);
      const dz = (timeSec * c.speedZ) % (wrapSpan * 2);
      c.obj.position.x = c.baseX + (dx > wrapSpan ? dx - wrapSpan * 2 : dx);
      c.obj.position.z = c.baseZ + (dz > wrapSpan ? dz - wrapSpan * 2 : dz);
    }

    for (const a of animated) {
      if (a.anim === 'spin_y') {
        a.obj.rotation.y = a.baseRot.y + timeSec * 0.53 + Math.sin(timeSec * 0.19 + a.phase) * 0.25;
      } else if (a.anim === 'spin_x') {
        a.obj.rotation.x = a.baseRot.x + timeSec * 0.47 + Math.cos(timeSec * 0.17 + a.phase) * 0.22;
      } else if (a.anim === 'float') {
        a.obj.position.y =
          a.basePos.y +
          Math.sin(timeSec * 0.61 + a.phase) * 0.36 +
          Math.cos(timeSec * 0.27 + a.phase * 1.7) * 0.2;
        a.obj.position.x = a.basePos.x + Math.sin(timeSec * 0.19 + a.phase) * 0.28;
      } else if (a.anim === 'sway') {
        a.obj.rotation.z =
          a.baseRot.z +
          Math.sin(timeSec * 0.89 + a.phase) * 0.045 +
          Math.sin(timeSec * 0.31 + a.phase * 0.7) * 0.025;
      } else if (a.anim === 'pulse') {
        const s = 1 + Math.sin(timeSec * 1.37 + a.phase) * 0.045 + Math.cos(timeSec * 0.43 + a.phase) * 0.02;
        a.obj.scale.set(a.baseScale.x * s, a.baseScale.y * s, a.baseScale.z * s);
      } else if (a.anim === 'orbit_origin') {
        const rad = Math.max(1, Math.hypot(a.basePos.x, a.basePos.z));
        const ang0 = Math.atan2(a.basePos.z, a.basePos.x);
        const ang = ang0 + timeSec * 0.29;
        a.obj.position.x = Math.cos(ang) * rad;
        a.obj.position.z = Math.sin(ang) * rad;
        a.obj.position.y = a.basePos.y + Math.sin(timeSec * 0.37 + a.phase) * 0.3;
      }
    }

    for (const lg of livingRigGroups) {
      animateLivingEntityRig(lg, timeSec);
    }

    if (opts?.animateWaterVerts !== false && waterMesh && waterBaseY && desc.ground.waveHeight > 0.02) {
      const posAttr = waterMesh.geometry.attributes.position as THREE.BufferAttribute;
      const wh = desc.ground.waveHeight;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const w =
          Math.sin(x * 0.16 + timeSec * 1.13) * wh * 0.48 +
          Math.cos(z * 0.14 - timeSec * 0.83) * wh * 0.34 +
          Math.sin(x * 0.09 + z * 0.11 + timeSec * 0.59) * wh * 0.24;
        posAttr.setY(i, waterBaseY[i] + w);
      }
      posAttr.needsUpdate = true;
      waterMesh.geometry.computeVertexNormals();
    }

    atmosphereRig.update(timeSec, liveSunPos);
    opticsRig.update(timeSec, liveSunPos);
    if (opts?.onCamera) {
      opts.onCamera(timeline.position, timeline.target, desc.camera.fov);
    }
    return timeline;
  };

  return {
    groups,
    ground,
    opticsGroup,
    skyTexture,
    fogColor,
    fogDensity: balanced.fogDensity,
    balanced,
    texturesToDispose,
    durationSec: safeDuration,
    updateAnimation,
  };
}

export function buildThreeSceneFromDescription(
  desc: SceneDescription3D,
  renderer: THREE.WebGLRenderer,
  width: number,
  height: number,
  seed: number,
  durationSec: number = MIN_PROCEDURAL_VIDEO_SECONDS,
  qualityStandard: GraphicsQualityStandardId = 'aaa_production',
  pipelineMode: GeometryPipelineMode = 'virtualized_clusters'
): BuiltProceduralScene {
  const isSoftwareGl = detectSoftwareWebGl();
  const profile = resolveGraphicsProfile(qualityStandard);
  const maxAnisotropy = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 1);

  const balanced = computeBalancedPbrLighting(
    desc.environment,
    {
      exposure: desc.lighting.exposure,
      sunIntensity: desc.lighting.sunIntensity,
      hemiIntensity: desc.lighting.hemiIntensity,
      ambientIntensity: desc.lighting.ambientIntensity,
      fogDensity: desc.fog.density,
    },
    profile.exposureBoost
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = balanced.exposure;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  if (!isSoftwareGl) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const scene = new THREE.Scene();
  const texturesToDispose: THREE.Texture[] = [];

  // Mandatory procedural RoomEnvironment for PBR metals/clearcoat/glass (clamped to prevent white-wash)
  let envRT: THREE.WebGLRenderTarget | null = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    if ('environmentIntensity' in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = balanced.environmentIntensity;
    }
    pmrem.dispose();
  } catch {
    // Continue safely without env map if WebGL context restricts PMREM
  }

  // Atmospheric scattering Sky Dome with sun corona & dual cloud layers
  const skyTex = createSkyDomeTexture(
    desc.sky,
    seed,
    desc.lighting,
    profile.skyWidth,
    profile.skyHeight,
    profile.monochrome
  );
  if (skyTex) {
    scene.background = skyTex;
    texturesToDispose.push(skyTex);
  } else {
    const bgColor = new THREE.Color(desc.sky.horizonHex);
    if (profile.monochrome) {
      const lum = 0.2126 * bgColor.r + 0.7152 * bgColor.g + 0.0722 * bgColor.b;
      bgColor.setRGB(lum, lum * 1.02, lum * 0.96);
    }
    scene.background = bgColor;
  }

  if (balanced.fogDensity > 0.0005) {
    const fogColor = new THREE.Color(desc.fog.colorHex);
    if (profile.monochrome) {
      const lum = 0.2126 * fogColor.r + 0.7152 * fogColor.g + 0.0722 * fogColor.b;
      fogColor.setRGB(lum, lum * 1.02, lum * 0.96);
    }
    scene.fog = new THREE.FogExp2(fogColor, balanced.fogDensity);
  }

  // Ground plane (optical reflective water with normal/roughness maps when type === 'water')
  let waterMesh: THREE.Mesh | null = null;
  let waterBaseY: Float32Array | null = null;
  let waterNormalMap: THREE.DataTexture | null = null;
  if (desc.ground.type !== 'none' && desc.ground.size > 0) {
    const segs =
      desc.ground.type === 'water' && desc.ground.waveHeight > 0.02
        ? Math.min(isSoftwareGl ? 42 : profile.waterSegments, profile.waterSegments)
        : 2;
    const gGeom = new THREE.PlaneGeometry(desc.ground.size, desc.ground.size, segs, segs);
    gGeom.rotateX(-Math.PI / 2);
    const texKind: SceneTextureKind =
      desc.ground.type === 'asphalt'
        ? 'concrete'
        : desc.ground.type === 'snow'
        ? 'sand'
        : desc.ground.type === 'rock'
        ? 'stone'
        : desc.ground.type;
    const groundBundle = createProceduralTextures(
      texKind,
      desc.ground.colorHex,
      seed + 17,
      desc.ground.type === 'water' ? 8 : 16,
      profile.textureSize,
      maxAnisotropy,
      profile.enableNormalMaps,
      profile.enableRoughnessMaps,
      profile.monochrome
    );
    if (groundBundle.map) texturesToDispose.push(groundBundle.map);
    if (groundBundle.bumpMap) texturesToDispose.push(groundBundle.bumpMap);
    if (groundBundle.normalMap) texturesToDispose.push(groundBundle.normalMap);
    if (groundBundle.roughnessMap) texturesToDispose.push(groundBundle.roughnessMap);

    const gColor = new THREE.Color(desc.ground.colorHex);
    if (profile.monochrome) {
      const lum = 0.2126 * gColor.r + 0.7152 * gColor.g + 0.0722 * gColor.b;
      gColor.setRGB(lum, lum * 1.02, lum * 0.96);
    }

    const isWater = desc.ground.type === 'water';
    const deepWaterTint = new THREE.Color(profile.monochrome ? 0xb8b8b8 : 0xa8c4dd);
    const gMat =
      isWater && profile.enablePhysicalMaterials
        ? new THREE.MeshPhysicalMaterial({
            color: groundBundle.map ? deepWaterTint : gColor,
            roughness: Math.max(0.11, Math.min(0.24, desc.ground.roughness + 0.03)),
            metalness: 0.38,
            clearcoat: 0.42,
            clearcoatRoughness: 0.14,
            reflectivity: 0.65,
            ior: 1.333,
            envMapIntensity: 0.46,
            map: groundBundle.map,
            normalMap: groundBundle.normalMap,
            normalScale: new THREE.Vector2(0.32, 0.32),
            bumpMap: groundBundle.normalMap ? null : groundBundle.bumpMap,
            bumpScale: 0.045,
          })
        : new THREE.MeshStandardMaterial({
            color: groundBundle.map ? new THREE.Color(isWater ? 0xbfd8f0 : 0xffffff) : gColor,
            roughness: isWater ? Math.max(0.14, desc.ground.roughness) : desc.ground.roughness,
            metalness: isWater ? 0.35 : desc.ground.type === 'marble' ? 0.16 : 0.04,
            envMapIntensity: isWater ? 0.4 : 0.24,
            map: groundBundle.map,
            normalMap: groundBundle.normalMap,
            normalScale: new THREE.Vector2(isWater ? 0.32 : 0.75, isWater ? 0.32 : 0.75),
            bumpMap: groundBundle.normalMap ? null : groundBundle.bumpMap,
            bumpScale: isWater ? 0.04 : 0.06,
            roughnessMap: groundBundle.roughnessMap,
          });
    const groundMesh = new THREE.Mesh(gGeom, gMat);
    if (!isSoftwareGl) groundMesh.receiveShadow = true;
    scene.add(groundMesh);
    if (isWater && desc.ground.waveHeight > 0.02) {
      waterMesh = groundMesh;
      waterNormalMap = groundBundle.normalMap;
      const posAttr = gGeom.attributes.position as THREE.BufferAttribute;
      waterBaseY = new Float32Array(posAttr.count);
      for (let i = 0; i < posAttr.count; i++) waterBaseY[i] = posAttr.getY(i);
    }
  }

  const monoLightColor = (hex: string): THREE.Color => {
    const c = new THREE.Color(hex);
    if (profile.monochrome) {
      const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
      c.setRGB(lum, lum * 1.01, lum * 0.97);
    }
    return c;
  };

  // 3-Point + Softbox Lighting Rig (governed by computeBalancedPbrLighting)
  const elevRad = (desc.lighting.sunElevationDeg * Math.PI) / 180;
  const azimRad = (desc.lighting.sunAzimuthDeg * Math.PI) / 180;
  const sunDist = 34;
  const sun = new THREE.DirectionalLight(monoLightColor(desc.lighting.sunColorHex), balanced.sunIntensity);
  sun.position.set(
    Math.cos(elevRad) * Math.sin(azimRad) * sunDist,
    Math.sin(elevRad) * sunDist,
    Math.cos(elevRad) * Math.cos(azimRad) * sunDist
  );
  if (!isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    sun.shadow.camera.left = -26;
    sun.shadow.camera.right = 26;
    sun.shadow.camera.top = 26;
    sun.shadow.camera.bottom = -26;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
  }
  scene.add(sun);

  // Cool rim/backlight for AAA silhouette separation
  if (profile.enableRimLight) {
    const rim = new THREE.DirectionalLight(monoLightColor(desc.lighting.hemiSkyHex || '#93c5fd'), balanced.rimIntensity);
    rim.position.set(
      -Math.cos(elevRad) * Math.sin(azimRad) * 28,
      Math.max(8, Math.sin(elevRad) * 22 + 6),
      -Math.cos(elevRad) * Math.cos(azimRad) * 28
    );
    scene.add(rim);
  }

  // Elongated studio softbox specular panels on GPU (clamped so shadows stay deep)
  if (profile.enableSoftboxLights && !isSoftwareGl) {
    try {
      if (!rectAreaLibInitialized) {
        RectAreaLightUniformsLib.init();
        rectAreaLibInitialized = true;
      }
      const softKey = new THREE.RectAreaLight(monoLightColor(desc.lighting.sunColorHex), balanced.softKeyIntensity, 12, 5);
      softKey.position.set(10, 11, 10);
      softKey.lookAt(0, 2, 0);
      scene.add(softKey);
      const softFill = new THREE.RectAreaLight(monoLightColor(desc.lighting.hemiSkyHex), balanced.softFillIntensity, 10, 4);
      softFill.position.set(-12, 7, 6);
      softFill.lookAt(0, 1.5, 0);
      scene.add(softFill);
    } catch {
      // Safe fallback if RectAreaLight uniforms unavailable
    }
  }

  const hemi = new THREE.HemisphereLight(
    monoLightColor(desc.lighting.hemiSkyHex),
    monoLightColor(desc.lighting.hemiGroundHex),
    balanced.hemiIntensity
  );
  scene.add(hemi);
  scene.add(new THREE.AmbientLight(0xffffff, balanced.ambientIntensity));

  for (const pl of desc.lighting.pointLights) {
    const pt = new THREE.PointLight(monoLightColor(pl.colorHex), pl.intensity, pl.distance, 2);
    pt.position.set(pl.pos[0], pl.pos[1], pl.pos[2]);
    scene.add(pt);
  }

  const contactShadowTex = profile.enableContactShadows ? createContactShadowTexture() : null;
  if (contactShadowTex) texturesToDispose.push(contactShadowTex);

  // Populate composite objects (grounded flush to y=0 with soft contact shadow discs)
  interface AnimatedEntry {
    obj: THREE.Object3D;
    anim: SceneObjectAnimation;
    basePos: THREE.Vector3;
    baseRot: THREE.Euler;
    baseScale: THREE.Vector3;
    phase: number;
  }
  const animated: AnimatedEntry[] = [];
  const livingRigGroups: THREE.Object3D[] = [];
  const rand = seededRand(seed + 413);

  for (let i = 0; i < desc.objects.length; i++) {
    const spec = desc.objects[i];
    const mainMat = createMaterial3D(
      spec.material,
      seed + i * 31,
      isSoftwareGl,
      texturesToDispose,
      profile,
      maxAnisotropy
    );
    const secColor = new THREE.Color(spec.secondaryColorHex || '#334155');
    if (profile.monochrome) {
      const lum = 0.2126 * secColor.r + 0.7152 * secColor.g + 0.0722 * secColor.b;
      secColor.setRGB(lum, lum * 1.02, lum * 0.96);
    }
    const secMat = new THREE.MeshStandardMaterial({
      color: secColor,
      metalness: Math.max(0, Math.min(1, spec.material.metalness * 0.65)),
      roughness: Math.max(0.14, Math.min(0.95, 1 - spec.material.roughness * 0.35)),
      envMapIntensity: 0.34,
    });

    const count = Math.max(1, spec.repeatCount ?? 1);
    const spread = spec.repeatSpread ?? 0;

    for (let r = 0; r < count; r++) {
      const grp = buildCompositeObject(
        spec,
        mainMat,
        secMat,
        seed + i * 97 + r * 17,
        isSoftwareGl,
        pipelineMode,
        profile.monochrome,
        texturesToDispose
      );
      const jitter = r === 0 ? 1 : 0.85 + rand() * 0.3;
      grp.scale.set(spec.scale[0] * jitter, spec.scale[1] * jitter, spec.scale[2] * jitter);
      grp.rotation.set(
        (spec.rot[0] * Math.PI) / 180,
        (spec.rot[1] * Math.PI) / 180 + (r > 0 ? rand() * Math.PI * 2 : 0),
        (spec.rot[2] * Math.PI) / 180
      );

      let ox = spec.pos[0];
      let oy = spec.pos[1];
      let oz = spec.pos[2];
      if (r > 0 && spread > 0) {
        const ang = (r / count) * Math.PI * 2 + rand() * 0.8;
        const dist = (0.3 + rand() * 0.7) * spread;
        ox += Math.cos(ang) * dist;
        oz += Math.sin(ang) * dist;
      }
      grp.position.set(ox, oy, oz);

      if (spec.grounded) {
        grp.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(grp);
        if (Number.isFinite(box.min.y)) {
          grp.position.y -= box.min.y;
        }
        // Soft contact shadow disc grounding props only (skip giant terrain/backdrop/portal elements)
        const sx = Math.max(0.8, box.max.x - box.min.x);
        const sz = Math.max(0.8, box.max.z - box.min.z);
        const skipShadowTypes = new Set<string>([
          'cloud', 'planet', 'mountain', 'island', 'black_hole', 'wormhole', 'portal_ring', 'plane', 'ring',
        ]);
        const skipShadow = skipShadowTypes.has(String(spec.type)) || Math.max(sx, sz) > 14;
        if (contactShadowTex && desc.ground.type !== 'none' && !skipShadow) {
          const center = new THREE.Vector3();
          box.getCenter(center);
          const radius = Math.min(4.8, Math.max(sx, sz) * 0.46);
          const shadowDisc = new THREE.Mesh(
            new THREE.CircleGeometry(radius, 20),
            new THREE.MeshBasicMaterial({
              map: contactShadowTex,
              transparent: true,
              depthWrite: false,
              opacity: desc.ground.type === 'water' ? 0.2 : 0.34,
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1,
            })
          );
          shadowDisc.rotation.x = -Math.PI / 2;
          shadowDisc.position.set(center.x, 0.015, center.z);
          shadowDisc.castShadow = false;
          shadowDisc.receiveShadow = false;
          shadowDisc.renderOrder = 1;
          scene.add(shadowDisc);
        }
      }

      scene.add(grp);
      if (grp.userData?.livingRig) {
        livingRigGroups.push(grp);
      }
      if (spec.animation !== 'none') {
        animated.push({
          obj: grp,
          anim: spec.animation,
          basePos: grp.position.clone(),
          baseRot: grp.rotation.clone(),
          baseScale: grp.scale.clone(),
          phase: i * 0.7 + r * 1.1,
        });
      }
    }
  }

  interface CloudDriftEntry {
    obj: THREE.Object3D;
    baseX: number;
    baseZ: number;
    speedX: number;
    speedZ: number;
  }
  const driftingClouds: CloudDriftEntry[] = [];
  for (const ch of scene.children) {
    if (ch.name === 'cloud_group') {
      driftingClouds.push({
        obj: ch,
        baseX: ch.position.x,
        baseZ: ch.position.z,
        speedX: 0.42 + rand() * 0.35,
        speedZ: (rand() - 0.5) * 0.14,
      });
    }
  }

  const atmosphereRig = buildFullAtmosphereRig(desc, seed, {
    includeSkyDome: true,
    skyRadius: 185,
    monochrome: profile.monochrome,
    isSoftwareGl,
  });
  scene.add(atmosphereRig.group);

  const opticsRig = attachOpticsEffects(scene, desc, texturesToDispose, profile.monochrome, isSoftwareGl);

  const baseSunColor = new THREE.Color(desc.lighting.sunColorHex);
  const warmSunsetTint = new THREE.Color('#ffaa66');
  const tmpSunColor = new THREE.Color();
  const safeDuration = Math.max(MIN_PROCEDURAL_VIDEO_SECONDS, durationSec || MIN_PROCEDURAL_VIDEO_SECONDS);

  // Camera
  const camera = new THREE.PerspectiveCamera(desc.camera.fov, width / Math.max(1, height), 0.1, 320);
  const camBasePos = new THREE.Vector3(...desc.camera.position);
  const camTarget = new THREE.Vector3(...desc.camera.target);
  camera.position.copy(camBasePos);
  camera.lookAt(camTarget);

  // GPU HDR Bloom Composer for Modern AAA Target (skipped on software WebGL for speed & parity)
  let composer: EffectComposer | null = null;
  if (profile.enableBloomComposer && !isSoftwareGl) {
    try {
      composer = new EffectComposer(renderer);
      composer.setSize(width, height);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(Math.max(2, width / 2), Math.max(2, height / 2)), 0.16, 0.32, 0.92));
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
    }
  }

  const animateFrame = (timeSec: number) => {
    const timeline = evaluateCinematicTimeline(timeSec, safeDuration, desc.camera, desc.lighting);

    // Progressive sun sweep & golden warmth across the full 15s+ sequence
    const curElevRad = (timeline.sunElevationDeg * Math.PI) / 180;
    const curAzimRad = (timeline.sunAzimuthDeg * Math.PI) / 180;
    sun.position.set(
      Math.cos(curElevRad) * Math.sin(curAzimRad) * sunDist,
      Math.sin(curElevRad) * sunDist,
      Math.cos(curElevRad) * Math.cos(curAzimRad) * sunDist
    );
    tmpSunColor.copy(baseSunColor).lerp(warmSunsetTint, timeline.sunWarmth * 0.38);
    sun.color.copy(tmpSunColor);

    // Scroll optical water normal map slowly for shimmering live ripples
    if (waterNormalMap) {
      waterNormalMap.offset.set(timeSec * 0.035, timeSec * 0.022);
    }

    // Continuous non-repeating cloud drift across the sky
    for (const c of driftingClouds) {
      c.obj.position.x = c.baseX + timeSec * c.speedX;
      c.obj.position.z = c.baseZ + timeSec * c.speedZ;
    }

    // Animate dynamic objects with non-commensurate rates so motion never loops on a 4s beat
    for (const a of animated) {
      if (a.anim === 'spin_y') {
        a.obj.rotation.y = a.baseRot.y + timeSec * 0.53 + Math.sin(timeSec * 0.19 + a.phase) * 0.25;
      } else if (a.anim === 'spin_x') {
        a.obj.rotation.x = a.baseRot.x + timeSec * 0.47 + Math.cos(timeSec * 0.17 + a.phase) * 0.22;
      } else if (a.anim === 'float') {
        a.obj.position.y =
          a.basePos.y +
          Math.sin(timeSec * 0.61 + a.phase) * 0.36 +
          Math.cos(timeSec * 0.27 + a.phase * 1.7) * 0.2;
        a.obj.position.x = a.basePos.x + Math.sin(timeSec * 0.19 + a.phase) * 0.28;
      } else if (a.anim === 'sway') {
        a.obj.rotation.z =
          a.baseRot.z +
          Math.sin(timeSec * 0.89 + a.phase) * 0.045 +
          Math.sin(timeSec * 0.31 + a.phase * 0.7) * 0.025;
      } else if (a.anim === 'pulse') {
        const s = 1 + Math.sin(timeSec * 1.37 + a.phase) * 0.045 + Math.cos(timeSec * 0.43 + a.phase) * 0.02;
        a.obj.scale.set(a.baseScale.x * s, a.baseScale.y * s, a.baseScale.z * s);
      } else if (a.anim === 'orbit_origin') {
        const rad = Math.max(1, Math.hypot(a.basePos.x, a.basePos.z));
        const ang0 = Math.atan2(a.basePos.z, a.basePos.x);
        const ang = ang0 + timeSec * 0.29;
        a.obj.position.x = Math.cos(ang) * rad;
        a.obj.position.z = Math.sin(ang) * rad;
        a.obj.position.y = a.basePos.y + Math.sin(timeSec * 0.37 + a.phase) * 0.3;
      }
    }

    for (const lg of livingRigGroups) {
      animateLivingEntityRig(lg, timeSec);
    }

    // Evolving 3-wave non-harmonic ocean surface
    if (waterMesh && waterBaseY && desc.ground.waveHeight > 0.02) {
      const posAttr = waterMesh.geometry.attributes.position as THREE.BufferAttribute;
      const wh = desc.ground.waveHeight;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const w =
          Math.sin(x * 0.16 + timeSec * 1.13) * wh * 0.48 +
          Math.cos(z * 0.14 - timeSec * 0.83) * wh * 0.34 +
          Math.sin(x * 0.09 + z * 0.11 + timeSec * 0.59) * wh * 0.24;
        posAttr.setY(i, waterBaseY[i] + w);
      }
      posAttr.needsUpdate = true;
      waterMesh.geometry.computeVertexNormals();
    }

    // Update GLSL sky dome, biome particles & optical FX rig
    atmosphereRig.update(timeSec, sun.position);
    opticsRig.update(timeSec, sun.position);

    // Continuous multi-act camera choreography (zero 4-second looping)
    camera.position.set(timeline.position[0], timeline.position[1], timeline.position[2]);
    camera.lookAt(timeline.target[0], timeline.target[1], timeline.target[2]);
    if (composer) composer.render();
    else renderer.render(scene, camera);
  };

  // Render initial frame immediately
  animateFrame(0);

  const dispose = () => {
    composer?.dispose();
    atmosphereRig.dispose();
    for (const tex of texturesToDispose) tex.dispose();
    if (envRT) envRT.dispose();
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m?.dispose();
      }
    });
  };

  return { scene, camera, animateFrame, dispose };
}

export function renderThreeSceneSnapshotToCanvas(
  desc: SceneDescription3D,
  width: number,
  height: number,
  seed: number,
  qualityStandard: GraphicsQualityStandardId = 'aaa_production',
  pipelineMode: GeometryPipelineMode = 'virtualized_clusters'
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  let renderer: THREE.WebGLRenderer | null = null;
  let built: BuiltProceduralScene | null = null;
  try {
    const outCanvas = document.createElement('canvas');
    outCanvas.width = width;
    outCanvas.height = height;
    renderer = new THREE.WebGLRenderer({
      canvas: outCanvas,
      antialias: !detectSoftwareWebGl(),
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height, false);
    built = buildThreeSceneFromDescription(
      desc,
      renderer,
      width,
      height,
      seed,
      MIN_PROCEDURAL_VIDEO_SECONDS,
      qualityStandard,
      pipelineMode
    );
    built.animateFrame(0);
    return outCanvas;
  } catch {
    return null;
  } finally {
    built?.dispose();
    renderer?.dispose();
  }
}

// ============================================================================
// Cross-Workspace Scene Import Converters
// Exports any generated SceneDescription3D into native formats for Blender XR,
// ComfyUI Graph, Raytracer & Scripts, Scripting, Worcester Exascale,
// Redstone Lab (voxel blueprint), and Physics Playground (rigid bodies).
// ============================================================================

export type SceneImportTarget =
  | 'all'
  | 'blender'
  | 'mainframe'
  | 'comfy'
  | 'raytracer'
  | 'scripting'
  | 'worcester'
  | 'redstone'
  | 'physics';

export interface ImportedScenePrimitive {
  type: 'cube' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'plane';
  name: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale: [number, number, number];
  color: string;
  metalness?: number;
  roughness?: number;
  emissiveHex?: string;
  emissiveIntensity?: number;
  opacity?: number;
  transmission?: number;
  clearcoat?: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const r4 = (n: number) => Math.round(n * 10000) / 10000;

/**
 * Converts a generated 3D scene description into concrete Studio primitives
 * (expanding composite landmarks like lighthouse/arch/tree/house into recognizable
 * multi-part geometry) for importing into the main Blender XR viewport.
 */
export function scene3DToAiPrimitives(
  desc: SceneDescription3D,
  maxObjects = AI_MAX_SCENE_OBJECTS
): ImportedScenePrimitive[] {
  const out: ImportedScenePrimitive[] = [];
  const push = (
    type: ImportedScenePrimitive['type'],
    name: string,
    pos: [number, number, number],
    scale: [number, number, number],
    color: string,
    pbr?: Partial<ImportedScenePrimitive>
  ) => {
    if (out.length >= maxObjects) return;
    out.push({
      type,
      name,
      position: [r2(pos[0]), r2(pos[1]), r2(pos[2])],
      scale: [r2(Math.max(0.15, scale[0])), r2(Math.max(0.15, scale[1])), r2(Math.max(0.15, scale[2]))],
      color: color || '#cbd5e1',
      ...(pbr || {}),
    });
  };

  if (desc.ground.type !== 'none') {
    push(
      'plane',
      `${desc.title.slice(0, 28)}_Ground`,
      [0, 0, 0],
      [Math.min(64, Math.max(20, desc.ground.size * 0.35)), 1, Math.min(64, Math.max(20, desc.ground.size * 0.35))],
      desc.ground.colorHex,
      { roughness: desc.ground.roughness, metalness: desc.ground.type === 'water' ? 0.35 : 0.05 }
    );
  }

  for (let i = 0; i < desc.objects.length && out.length < maxObjects; i++) {
    const obj = desc.objects[i];
    const [x, y, z] = obj.pos;
    const [sx, sy, sz] = obj.scale;
    const c = obj.material.colorHex;
    const sec = obj.secondaryColorHex || '#334155';
    const label = obj.name || `${obj.type}_${i + 1}`;
    const repeats = Math.min(3, Math.max(1, obj.repeatCount ?? 1));
    const spread = obj.repeatSpread ?? 0;

    const m = obj.material;
    const d2r = Math.PI / 180;
    const rotRad: [number, number, number] = [
      r2((obj.rot?.[0] ?? 0) * d2r),
      r2((obj.rot?.[1] ?? 0) * d2r),
      r2((obj.rot?.[2] ?? 0) * d2r),
    ];
    const hasRot = Math.abs(rotRad[0]) > 0.001 || Math.abs(rotRad[1]) > 0.001 || Math.abs(rotRad[2]) > 0.001;
    const basePbr: Partial<ImportedScenePrimitive> = {
      ...(hasRot ? { rotation: rotRad } : {}),
      metalness: r2(m.metalness),
      roughness: r2(m.roughness),
      ...(m.emissiveHex ? { emissiveHex: m.emissiveHex } : {}),
      ...(m.emissiveIntensity !== undefined && m.emissiveIntensity > 0
        ? { emissiveIntensity: r2(m.emissiveIntensity) }
        : {}),
      ...(m.opacity !== undefined && m.opacity < 0.999 ? { opacity: r2(m.opacity) } : {}),
      ...(m.transmission !== undefined && m.transmission > 0
        ? { transmission: r2(m.transmission) }
        : {}),
      ...(m.clearcoat !== undefined && m.clearcoat > 0 ? { clearcoat: r2(m.clearcoat) } : {}),
    };
    const secPbr: Partial<ImportedScenePrimitive> = {
      ...(hasRot ? { rotation: rotRad } : {}),
      metalness: r2(Math.min(0.6, m.metalness * 0.6)),
      roughness: r2(Math.max(0.25, m.roughness)),
    };

    for (let r = 0; r < repeats && out.length < maxObjects; r++) {
      const ang = r === 0 ? 0 : (r / repeats) * Math.PI * 2;
      const dist = r === 0 ? 0 : Math.max(1.2, spread * 0.45);
      const px = x + Math.cos(ang) * dist;
      const pz = z + Math.sin(ang) * dist;
      const suffix = r === 0 ? '' : `_${r + 1}`;
      const nm = `${label}${suffix}`;

      switch (obj.type) {
        case 'lighthouse':
          push('cylinder', `${nm}_Tower`, [px, y + sy * 2.2, pz], [sx * 1.1, sy * 4.4, sz * 1.1], c, basePbr);
          push('cylinder', `${nm}_Lantern`, [px, y + sy * 4.7, pz], [sx * 0.9, sy * 0.9, sz * 0.9], '#fde68a', {
            emissiveHex: '#fde047',
            emissiveIntensity: 2.2,
            roughness: 0.12,
            metalness: 0.1,
            opacity: 0.92,
            transmission: 0.35,
          });
          push('cone', `${nm}_Roof`, [px, y + sy * 5.4, pz], [sx * 1.2, sy * 1.1, sz * 1.2], '#991b1b', {
            metalness: 0.25,
            roughness: 0.55,
          });
          break;
        case 'tree':
          push('cylinder', `${nm}_Trunk`, [px, y + sy * 1.0, pz], [sx * 0.35, sy * 2.0, sz * 0.35], '#6b4423', {
            metalness: 0.02,
            roughness: 0.9,
          });
          push('sphere', `${nm}_Canopy`, [px, y + sy * 2.6, pz], [sx * 1.6, sy * 1.4, sz * 1.6], c, {
            metalness: 0.02,
            roughness: 0.85,
          });
          break;
        case 'pine_tree':
          push('cylinder', `${nm}_Trunk`, [px, y + sy * 0.9, pz], [sx * 0.28, sy * 1.8, sz * 0.28], '#5b3a29', {
            metalness: 0.02,
            roughness: 0.9,
          });
          push('cone', `${nm}_Foliage`, [px, y + sy * 2.5, pz], [sx * 1.5, sy * 3.2, sz * 1.5], c, {
            metalness: 0.02,
            roughness: 0.86,
          });
          break;
        case 'house':
          push('cube', `${nm}_Body`, [px, y + sy * 1.0, pz], [sx * 2.4, sy * 2.0, sz * 2.0], c, basePbr);
          push('cone', `${nm}_Roof`, [px, y + sy * 2.6, pz], [sx * 2.2, sy * 1.3, sz * 2.2], sec, secPbr);
          break;
        case 'building':
        case 'water_tower':
          push('cube', nm, [px, y + sy * 2.4, pz], [sx * 2.0, sy * 4.8, sz * 2.0], c, basePbr);
          break;
        case 'bridge':
        case 'arch':
          push('cube', `${nm}_Left`, [px - sx * 1.3, y + sy * 1.5, pz], [sx * 0.7, sy * 3.0, sz * 0.8], c, basePbr);
          push('cube', `${nm}_Right`, [px + sx * 1.3, y + sy * 1.5, pz], [sx * 0.7, sy * 3.0, sz * 0.8], c, basePbr);
          push('cube', `${nm}_Lintel`, [px, y + sy * 3.1, pz], [sx * 3.4, sy * 0.7, sz * 0.9], sec, secPbr);
          break;
        case 'reactor':
          push('cylinder', `${nm}_Core`, [px, y + sy * 1.4, pz], [sx * 1.6, sy * 2.8, sz * 1.6], c, basePbr);
          push('torus', `${nm}_Ring`, [px, y + sy * 1.5, pz], [sx * 2.1, sy * 0.45, sz * 2.1], sec, {
            ...secPbr,
            emissiveHex: m.emissiveHex || '#38bdf8',
            emissiveIntensity: Math.max(0.8, m.emissiveIntensity ?? 1.2),
            metalness: 0.85,
            roughness: 0.22,
          });
          break;
        case 'mountain':
          push('cone', nm, [px, y + sy * 2.5, pz], [sx * 4.2, sy * 5.0, sz * 4.2], c, basePbr);
          break;
        case 'lamp_post':
          push('cylinder', nm, [px, y + sy * 1.4, pz], [sx * 0.45, sy * 2.8, sz * 0.45], c, {
            metalness: 0.85,
            roughness: 0.3,
          });
          push('sphere', `${nm}_Bulb`, [px, y + sy * 2.9, pz], [sx * 0.55, sy * 0.55, sz * 0.55], '#fde68a', {
            emissiveHex: m.emissiveHex || '#fbbf24',
            emissiveIntensity: Math.max(1.8, m.emissiveIntensity ?? 2.2),
            roughness: 0.15,
            metalness: 0.05,
          });
          break;
        case 'column':
        case 'cylinder':
          push('cylinder', nm, [px, y + sy * 1.4, pz], [sx * 0.8, sy * 2.8, sz * 0.8], c, basePbr);
          break;
        case 'cone':
          push('cone', nm, [px, y + sy * 1.2, pz], [sx * 0.9, sy * 2.4, sz * 0.9], c, basePbr);
          break;
        case 'crystal':
          push('cone', nm, [px, y + sy * 1.2, pz], [sx * 0.9, sy * 2.4, sz * 0.9], c, {
            ...basePbr,
            transmission: Math.max(0.45, m.transmission ?? 0.65),
            opacity: Math.min(0.88, m.opacity ?? 0.84),
            roughness: Math.min(0.18, m.roughness),
          });
          break;
        case 'torus':
        case 'torus_knot':
        case 'ring':
        case 'wheel':
          push('torus', nm, [px, y + sy * 1.0, pz], [sx * 1.2, sy * 1.2, sz * 1.2], c, basePbr);
          break;
        case 'dome':
          push('sphere', nm, [px, y + Math.max(0.6, sy * 0.9), pz], [sx * 1.3, sy * 1.1, sz * 1.3], c, {
            ...basePbr,
            transmission: Math.max(0.35, m.transmission ?? 0.55),
            opacity: Math.min(0.9, m.opacity ?? 0.82),
            clearcoat: Math.max(0.6, m.clearcoat ?? 0.8),
          });
          break;
        case 'sphere':
        case 'planet':
        case 'cloud':
        case 'rock':
        case 'icosahedron':
        case 'dodecahedron':
          push('sphere', nm, [px, y + Math.max(0.6, sy * 0.9), pz], [sx * 1.3, sy * 1.1, sz * 1.3], c, basePbr);
          break;
        case 'plane':
          push('plane', nm, [px, Math.max(0.1, y), pz], [sx * 2.0, 1, sz * 2.0], c, basePbr);
          break;
        case 'cherry_tree':
        case 'palm_tree':
        case 'ancient_tree':
          push('cylinder', `${nm}_Trunk`, [px, y + sy * 1.1, pz], [sx * 0.42, sy * 2.2, sz * 0.42], '#5c3a21', basePbr);
          push('sphere', `${nm}_Canopy`, [px, y + sy * 2.6, pz], [sx * 1.6, sy * 1.1, sz * 1.6], c, basePbr);
          break;
        case 'glowing_mushroom':
          push('cylinder', `${nm}_Stem`, [px, y + sy * 0.65, pz], [sx * 0.25, sy * 1.3, sz * 0.25], '#cbd5e1', basePbr);
          push('sphere', `${nm}_Cap`, [px, y + sy * 1.4, pz], [sx * 1.2, sy * 0.55, sz * 1.2], c, basePbr);
          break;
        case 'airship':
          push('sphere', `${nm}_Hull`, [px, y + sy * 1.8, pz], [sx * 2.4, sy * 0.95, sz * 0.95], c, basePbr);
          push('cube', `${nm}_Gondola`, [px, y + sy * 0.6, pz], [sx * 1.2, sy * 0.45, sz * 0.45], '#5c3a21', basePbr);
          break;
        case 'black_hole':
          push('sphere', `${nm}_Horizon`, [px, y + sy * 1.6, pz], [sx * 1.3, sy * 1.3, sz * 1.3], '#05070d', basePbr);
          push('torus', `${nm}_Disk`, [px, y + sy * 1.6, pz], [sx * 2.6, sy * 2.6, sz * 0.5], '#f97316', basePbr);
          break;
        case 'wormhole':
        case 'portal_ring':
        case 'clockwork_gear':
          push('torus', nm, [px, y + sy * 1.6, pz], [sx * 1.6, sy * 1.6, sz * 1.6], c, basePbr);
          break;
        case 'coral_reef':
        case 'wildflower_patch':
        case 'butterfly_swarm':
        case 'fish_school':
          push('sphere', nm, [px, y + Math.max(0.5, sy * 0.8), pz], [sx * 1.2, sy * 0.9, sz * 1.2], c, basePbr);
          break;
        case 'jellyfish':
          push('sphere', nm, [px, y + Math.max(1.2, sy * 1.4), pz], [sx * 0.9, sy * 0.7, sz * 0.9], c, { ...basePbr, opacity: 0.75, transmission: 0.5 });
          break;
        case 'flying_car':
          push('cube', nm, [px, y + sy * 0.5, pz], [sx * 1.9, sy * 0.48, sz * 0.92], c, basePbr);
          break;
        case 'altar':
          push('cube', nm, [px, y + sy * 0.65, pz], [sx * 2.2, sy * 1.0, sz * 1.2], c, basePbr);
          break;
        case 'dna_helix':
          push('cylinder', `${nm}_Column`, [px, y + sy * 1.8, pz], [sx * 0.7, sy * 3.6, sz * 0.7], c, basePbr);
          push('torus', `${nm}_Ring`, [px, y + sy * 2.0, pz], [sx * 1.2, sy * 1.2, sz * 0.2], '#38bdf8', basePbr);
          break;
        case 'gothic_lantern':
          push('cylinder', `${nm}_Post`, [px, y + sy * 1.1, pz], [sx * 0.18, sy * 2.2, sz * 0.18], '#1f2937', basePbr);
          push('sphere', `${nm}_Glow`, [px, y + sy * 2.5, pz], [sx * 0.42, sy * 0.42, sz * 0.42], c, basePbr);
          break;
        case 'biotech_pod':
          push('cylinder', nm, [px, y + sy * 1.5, pz], [sx * 1.1, sy * 3.0, sz * 1.1], c, { ...basePbr, opacity: 0.55, transmission: 0.5 });
          break;
        case 'prism_crystal':
          push('cone', nm, [px, y + sy * 1.2, pz], [sx * 0.9, sy * 2.4, sz * 0.9], c, { ...basePbr, transmission: 0.45 });
          break;
        case 'mystic_statue':
          push('cube', `${nm}_Plinth`, [px, y + sy * 0.4, pz], [sx * 1.5, sy * 0.8, sz * 1.5], c, basePbr);
          push('cylinder', `${nm}_Body`, [px, y + sy * 1.8, pz], [sx * 0.7, sy * 2.1, sz * 0.7], c, basePbr);
          break;
        case 'citrus_sculpture':
          push('sphere', `${nm}_Orange`, [px, y + sy * 1.5, pz], [sx * 1.1, sy * 1.1, sz * 1.1], '#f97316', basePbr);
          push('sphere', `${nm}_Lemon`, [px, y + sy * 2.3, pz], [sx * 0.75, sy * 0.95, sz * 0.75], '#facc15', basePbr);
          break;
        case 'player_character':
        case 'enemy_character':
        case 'npc_character':
        case 'anthro_plant':
        case 'anthro_animal':
        case 'anthro_mythical': {
          const isWingedAnthro =
            obj.type === 'anthro_mythical' &&
            /angel|seraph|phoenix|demon|dragon|griffin|gargoyle|fae|valkyrie/i.test(nm);
          const isTreantLike = obj.type === 'anthro_plant' && /treant|tree|oak|willow|elder/i.test(nm);
          push('cylinder', `${nm}_Legs`, [px, y + sy * 0.45, pz], [sx * 0.42, sy * 0.9, sz * 0.32], sec, secPbr);
          push('cylinder', `${nm}_Torso`, [px, y + sy * 1.25, pz], [sx * 0.56, sy * 0.85, sz * 0.38], c, basePbr);
          push('cylinder', `${nm}_ArmL`, [px - sx * 0.46, y + sy * 1.22, pz], [sx * 0.18, sy * 0.72, sz * 0.18], c, basePbr);
          push('cylinder', `${nm}_ArmR`, [px + sx * 0.46, y + sy * 1.22, pz], [sx * 0.18, sy * 0.72, sz * 0.18], c, basePbr);
          push('sphere', `${nm}_Head`, [px, y + sy * 1.92, pz], [sx * 0.4, sy * 0.4, sz * 0.4], sec, basePbr);
          if (isWingedAnthro) {
            push('cube', `${nm}_WingL`, [px - sx * 0.95, y + sy * 1.55, pz - sz * 0.25], [sx * 1.35, sy * 0.75, sz * 0.12], sec, secPbr);
            push('cube', `${nm}_WingR`, [px + sx * 0.95, y + sy * 1.55, pz - sz * 0.25], [sx * 1.35, sy * 0.75, sz * 0.12], sec, secPbr);
          }
          if (isTreantLike) {
            push('sphere', `${nm}_Canopy`, [px, y + sy * 2.35, pz], [sx * 1.25, sy * 0.85, sz * 1.15], sec, secPbr);
          }
          break;
        }
        case 'anthro_mineral':
          push('cube', `${nm}_Legs`, [px, y + sy * 0.52, pz], [sx * 0.65, sy * 1.05, sz * 0.45], c, basePbr);
          push('cube', `${nm}_Torso`, [px, y + sy * 1.52, pz], [sx * 1.1, sy * 1.05, sz * 0.78], c, basePbr);
          push('cube', `${nm}_ArmL`, [px - sx * 0.84, y + sy * 1.48, pz], [sx * 0.36, sy * 0.92, sz * 0.36], c, basePbr);
          push('cube', `${nm}_ArmR`, [px + sx * 0.84, y + sy * 1.48, pz], [sx * 0.36, sy * 0.92, sz * 0.36], c, basePbr);
          push('sphere', `${nm}_Core`, [px, y + sy * 1.55, pz + sz * 0.32], [sx * 0.32, sy * 0.32, sz * 0.32], sec, {
            ...secPbr,
            emissiveHex: m.emissiveHex || sec,
            emissiveIntensity: Math.max(1.2, m.emissiveIntensity ?? 1.4),
          });
          push('cube', `${nm}_Head`, [px, y + sy * 2.28, pz], [sx * 0.45, sy * 0.45, sz * 0.45], c, basePbr);
          break;
        case 'animated_plant':
          push('cylinder', `${nm}_Stem`, [px, y + sy * 0.55, pz], [sx * 0.16, sy * 1.1, sz * 0.16], '#15803d', basePbr);
          push('sphere', `${nm}_Blossom`, [px, y + sy * 1.15, pz], [sx * 0.95, sy * 0.42, sz * 0.95], c, basePbr);
          push('sphere', `${nm}_Core`, [px, y + sy * 1.28, pz], [sx * 0.36, sy * 0.28, sz * 0.36], sec, secPbr);
          break;
        case 'animated_animal':
        case 'mythical_creature':
          push('cube', `${nm}_Body`, [px, y + sy * 0.85, pz], [sx * 0.78, sy * 0.65, sz * 1.45], c, basePbr);
          push('cylinder', `${nm}_LegsF`, [px, y + sy * 0.42, pz + sz * 0.45], [sx * 0.56, sy * 0.72, sz * 0.28], c, basePbr);
          push('cylinder', `${nm}_LegsB`, [px, y + sy * 0.42, pz - sz * 0.45], [sx * 0.56, sy * 0.72, sz * 0.28], c, basePbr);
          push('sphere', `${nm}_Head`, [px, y + sy * 1.25, pz + sz * 0.85], [sx * 0.46, sy * 0.42, sz * 0.55], c, basePbr);
          if (obj.type === 'mythical_creature') {
            push('cube', `${nm}_Wings`, [px, y + sy * 1.35, pz], [sx * 2.8, sy * 0.14, sz * 0.85], sec, secPbr);
          }
          break;
        case 'animated_mineral':
          push('sphere', `${nm}_Base`, [px, y + sy * 0.32, pz], [sx * 1.35, sy * 0.58, sz * 1.25], sec, secPbr);
          push('cone', `${nm}_Spire`, [px, y + sy * 1.25, pz], [sx * 0.75, sy * 2.2, sz * 0.75], c, {
            ...basePbr,
            transmission: Math.max(0.42, m.transmission ?? 0.5),
            roughness: Math.min(0.2, m.roughness),
          });
          push('cone', `${nm}_ShardL`, [px - sx * 0.52, y + sy * 0.88, pz + sz * 0.2], [sx * 0.38, sy * 1.35, sz * 0.38], c, {
            ...basePbr,
            transmission: Math.max(0.42, m.transmission ?? 0.5),
            roughness: Math.min(0.2, m.roughness),
          });
          push('cone', `${nm}_ShardR`, [px + sx * 0.52, y + sy * 0.88, pz - sz * 0.18], [sx * 0.38, sy * 1.45, sz * 0.38], c, {
            ...basePbr,
            transmission: Math.max(0.42, m.transmission ?? 0.5),
            roughness: Math.min(0.2, m.roughness),
          });
          break;
        default:
          push('cube', nm, [px, y + sy * 0.9, pz], [sx * 1.4, sy * 1.4, sz * 1.4], c, basePbr);
          break;
      }
    }
  }
  return out;
}

function estimateMeshComplexityForObject(o: SceneObject3D): { verts: number; tris: number } {
  const cm = o.customMesh;
  if (cm) {
    if (cm.kind === 'raw') {
      const verts = Math.max(3, Math.floor(cm.positions.length / 3));
      const tris = cm.indices && cm.indices.length >= 3 ? Math.floor(cm.indices.length / 3) : Math.floor(verts / 3);
      return { verts, tris };
    }
    if (cm.kind === 'compound') {
      const count = Math.max(1, cm.parts.length);
      return { verts: count * 192, tris: count * 320 };
    }
    if (cm.kind === 'parametric_surface') {
      const u = Math.max(8, cm.uSegs ?? 24);
      const v = Math.max(8, cm.vSegs ?? 24);
      return { verts: (u + 1) * (v + 1), tris: u * v * 2 };
    }
    if (cm.kind === 'lathe') {
      const segs = Math.max(8, cm.segments ?? 24);
      const pts = Math.max(2, cm.profile.length);
      return { verts: pts * (segs + 1), tris: (pts - 1) * segs * 2 };
    }
    if (cm.kind === 'tube') {
      const ts = Math.max(8, cm.tubularSegments ?? 24);
      const rs = Math.max(6, cm.radialSegments ?? 10);
      return { verts: (ts + 1) * (rs + 1), tris: ts * rs * 2 };
    }
    if (cm.kind === 'extrude') {
      const pts = Math.max(3, cm.contour.length);
      return { verts: pts * 6, tris: pts * 8 };
    }
    if (cm.kind === 'displaced_shell') {
      const d = Math.max(1, cm.detail ?? 3);
      const tris = 20 * Math.pow(4, Math.min(4, d));
      return { verts: Math.round(tris * 0.55), tris };
    }
  }
  const baseMap: Record<string, { verts: number; tris: number }> = {
    box: { verts: 24, tris: 12 },
    plane: { verts: 4, tris: 2 },
    sphere: { verts: 561, tris: 1024 },
    cylinder: { verts: 128, tris: 192 },
    cone: { verts: 65, tris: 64 },
    torus: { verts: 576, tris: 1088 },
    torus_knot: { verts: 1089, tris: 2048 },
    capsule: { verts: 384, tris: 720 },
  };
  return baseMap[o.type] ?? { verts: 420, tris: 760 };
}

function defaultSolverRoleForObject(o: SceneObject3D, isDynamic: boolean): SceneObjectSolverBinding['role'] {
  if (isLivingEntityType(o.type)) return 'living_agent';
  if (/^(plane|ground|floor|basin|rim|stage|platform)/i.test(o.name) || o.type === 'plane') return 'fluid_boundary';
  if (/^(atom|drop|grain|particle|ion|electron|photon)/i.test(o.name)) return 'particle_emitter';
  if (/^(coil|magnet|reactor|black_hole|wormhole|field|source|lamp_post|sun|star)/i.test(o.name) || /reactor|black_hole|wormhole/.test(o.type)) return 'field_source';
  if (/^(sensor|probe|detector|camera|screen)/i.test(o.name)) return 'sensor';
  if (/anchor|base|plinth|pillar|column|arch|bridge|building|house|mountain|wall/i.test(`${o.name} ${o.type}`)) {
    return isDynamic ? 'deformable_anchor' : 'collider_static';
  }
  return isDynamic ? 'rigid_body' : 'stage_prop';
}

export function computeSceneDetailManifest(desc: SceneDescription3D): SceneDetailManifest {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let totalInstances = 0;
  let estVerts = 0;
  let estTris = 0;
  let dynamicCount = 0;
  let fixedCount = 0;
  let totalMassKg = 0;
  let frictionSum = 0;
  let restitutionSum = 0;
  const uniqueMeshes = new Set<string>();
  const uniqueMaterials = new Set<string>();
  const uniqueTextures = new Set<string>();
  const pbrChannels = new Set<string>(['baseColor', 'metalness', 'roughness']);
  const animCounts: Record<string, number> = {};

  for (const o of desc.objects) {
    const repeats = Math.max(1, o.repeatCount ?? 1);
    totalInstances += repeats;
    const halfX = Math.abs(o.scale[0]) * 0.5;
    const halfY = Math.abs(o.scale[1]) * 0.5;
    const halfZ = Math.abs(o.scale[2]) * 0.5;
    minX = Math.min(minX, o.pos[0] - halfX);
    minY = Math.min(minY, o.pos[1] - halfY);
    minZ = Math.min(minZ, o.pos[2] - halfZ);
    maxX = Math.max(maxX, o.pos[0] + halfX);
    maxY = Math.max(maxY, o.pos[1] + halfY);
    maxZ = Math.max(maxZ, o.pos[2] + halfZ);

    const meshKey = o.customMesh
      ? `${o.customMesh.kind}:${
          o.customMesh.kind === 'parametric_surface'
            ? o.customMesh.variant
            : o.customMesh.kind === 'displaced_shell'
            ? `${o.customMesh.base}:${o.customMesh.seed}`
            : o.customMesh.kind === 'compound'
            ? o.customMesh.parts.length
            : o.type
        }`
      : `type:${o.type}`;
    uniqueMeshes.add(meshKey);
    const matKey = `${o.material.colorHex}:${o.material.metalness.toFixed(2)}:${o.material.roughness.toFixed(2)}:${o.material.texture}`;
    uniqueMaterials.add(matKey);
    const texKey = o.material.proceduralTexture
      ? `${o.material.proceduralTexture.pattern}:${o.material.proceduralTexture.seed}`
      : o.material.texture;
    uniqueTextures.add(texKey);

    if (o.material.emissiveIntensity && o.material.emissiveIntensity > 0) pbrChannels.add('emissive');
    if (o.material.clearcoat && o.material.clearcoat > 0) pbrChannels.add('clearcoat');
    if (o.material.transmission && o.material.transmission > 0) pbrChannels.add('transmission');
    if (o.material.opacity !== undefined && o.material.opacity < 0.999) pbrChannels.add('opacity');
    if (o.material.proceduralTexture) {
      pbrChannels.add('proceduralAlbedo');
      pbrChannels.add('proceduralNormal');
      pbrChannels.add('proceduralRoughness');
    }
    if (o.material.customMaterial) {
      if ((o.material.customMaterial.iridescence ?? 0) > 0) pbrChannels.add('iridescence');
      if ((o.material.customMaterial.sheen ?? 0) > 0) pbrChannels.add('sheen');
      if ((o.material.customMaterial.anisotropy ?? 0) > 0) pbrChannels.add('anisotropy');
      if ((o.material.customMaterial.ior ?? 1.5) !== 1.5) pbrChannels.add('ior');
      if ((o.material.customMaterial.thickness ?? 0) > 0) pbrChannels.add('thickness');
    }

    const mc = estimateMeshComplexityForObject(o);
    estVerts += mc.verts * repeats;
    estTris += mc.tris * repeats;

    const isDyn =
      o.physics?.bodyType
        ? o.physics.bodyType === 'dynamic'
        : !isLivingEntityType(o.type) &&
          !/^(mountain|building|house|lighthouse|bridge|arch|dome|tree|pine_tree|cherry_tree|palm_tree|ancient_tree|column|water_tower|cloud|planet|black_hole|wormhole|plane)$/.test(
            o.type
          );
    if (isDyn) dynamicCount += 1;
    else fixedCount += 1;
    totalMassKg += o.physics?.mass ?? 1.0;
    frictionSum += o.physics?.friction ?? 0.55;
    restitutionSum += o.physics?.restitution ?? 0.25;
    animCounts[o.animation] = (animCounts[o.animation] ?? 0) + 1;
  }

  if (!Number.isFinite(minX)) {
    minX = minY = minZ = -1;
    maxX = maxY = maxZ = 1;
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const dx = Math.max(0.01, maxX - minX);
  const dy = Math.max(0.01, maxY - minY);
  const dz = Math.max(0.01, maxZ - minZ);
  const radiusM = r4(Math.hypot(dx, dy, dz) * 0.5);
  const objCount = desc.objects.length;
  const cp = desc.camera.position;
  const ct = desc.camera.target;

  return {
    schemaVersion: 'ultra-scene-json-v1',
    precisionDecimals: 4,
    objectCount: objCount,
    totalInstanceCount: totalInstances,
    uniqueMeshCount: uniqueMeshes.size,
    uniqueMaterialCount: uniqueMaterials.size,
    uniqueTextureCount: uniqueTextures.size,
    estimatedVertices: Math.round(estVerts),
    estimatedTriangles: Math.round(estTris),
    estimatedDrawCalls: Math.max(1, uniqueMeshes.size + (desc.ground.type !== 'none' ? 1 : 0)),
    worldBounds: {
      min: [r4(minX), r4(minY), r4(minZ)],
      max: [r4(maxX), r4(maxY), r4(maxZ)],
      center: [r4(cx), r4(cy), r4(cz)],
      dimensions: [r4(dx), r4(dy), r4(dz)],
      radiusM,
    },
    physicsSummary: {
      dynamicCount,
      fixedCount,
      totalMassKg: r4(totalMassKg),
      avgFriction: r4(objCount > 0 ? frictionSum / objCount : 0.55),
      avgRestitution: r4(objCount > 0 ? restitutionSum / objCount : 0.25),
    },
    lightingSummary: {
      pointLightCount: desc.lighting.pointLights.length,
      sunColorHex: desc.lighting.sunColorHex,
      sunElevationDeg: r4(desc.lighting.sunElevationDeg),
      sunAzimuthDeg: r4(desc.lighting.sunAzimuthDeg),
      exposure: r4(desc.lighting.exposure),
      hasVolumetricFog: desc.fog.density > 0.001,
    },
    pbrChannelInventory: Array.from(pbrChannels),
    animationSummary: animCounts,
    cameraChoreography: [
      {
        act: 1,
        label: 'Establishing Sweep',
        timeRatio: 0,
        position: [r4(cp[0] * 1.18), r4(cp[1] * 1.12), r4(cp[2] * 1.18)],
        target: [r4(ct[0]), r4(ct[1]), r4(ct[2])],
        fov: r4(Math.min(82, desc.camera.fov + 4)),
      },
      {
        act: 2,
        label: 'Hero Glide',
        timeRatio: 0.5,
        position: [r4(cp[0] * 0.72 + Math.sin(0.8) * 1.8), r4(Math.max(1.2, cp[1] * 0.85)), r4(cp[2] * 0.72)],
        target: [r4(ct[0]), r4(ct[1] + 0.15), r4(ct[2])],
        fov: r4(Math.max(24, desc.camera.fov - 3)),
      },
      {
        act: 3,
        label: 'Rising Crane Reveal',
        timeRatio: 1,
        position: [r4(-cp[0] * 0.65), r4(cp[1] * 1.55 + 2.0), r4(cp[2] * 1.05)],
        target: [r4(cx), r4(cy * 0.8), r4(cz)],
        fov: r4(desc.camera.fov),
      },
    ],
    lodTiers: [0, 1, 2],
    negativeConstraintCount: desc.negativeConstraints?.length ?? 0,
    materialNoteCount: desc.materialNotes?.length ?? 0,
    keywordCount: desc.sourceKeywords?.length ?? 0,
  };
}

export function computeDefaultSimulationManifest(desc: SceneDescription3D): SimulationJsonManifest {
  const detail = desc.sceneDetailManifest ?? computeSceneDetailManifest(desc);
  const kws = (desc.sourceKeywords ?? []).map((k) => k.toLowerCase());
  const hay = `${desc.title} ${desc.summary} ${kws.join(' ')}`.toLowerCase();
  const isQuantum = desc.liveSim?.domain === 'quantum' || /quantum|schrodinger|orbital|qubit|bell|stern|bloch|dft|cavity|floquet|spin/.test(hay);
  const isBlender = desc.liveSim?.domain === 'blender' || /cloth|fluid|liquid|gas|smoke|fire|granular|mpm|fracture|hair|ocean|boids|soft|deform|robotics/.test(hay);
  const isClassical = desc.liveSim?.domain === 'classical' || /gravity|n-body|lorentz|pendulum|harmonic|wave|projectile|relativity|optics|electromagnet|joule|darcy|fem|cfd|molecular/.test(hay);
  const domain: SimulationJsonManifest['domain'] = isQuantum
    ? 'quantum'
    : isBlender
    ? 'blender'
    : isClassical
    ? 'classical'
    : 'procedural_scene';
  const meshTopologyKinds = Array.from(
    new Set(desc.objects.map((o) => (o.customMesh ? o.customMesh.kind : o.type)))
  );
  const equations = isQuantum
    ? ['iħ ∂ψ/∂t = Ĥψ (Time-dependent Schrödinger / master equation evolution)', 'ρ(t+dt) = ρ(t) + L[ρ]dt (Unitary + dissipative Lindblad channels where active)']
    : isBlender
    ? ['XPBD / MPM / SPH discrete continuum update with positional constraint projection', 'v* = v + Δt·M⁻¹·F_ext, Δx = -C(x)/(∇C·M⁻¹·∇Cᵀ + α/Δt²)']
    : isClassical
    ? ['Symplectic Velocity-Verlet / RK4 integration of coupled equations of motion', 'dp/dt = F(x, v, t), dx/dt = p/m']
    : ['Rigid-body contact & impulse resolution with Coulomb friction and restitution', 'Layered PBR microfacet BRDF shading with atmospheric attenuation'];

  return {
    schemaVersion: 'ultra-sim-json-v1',
    domain,
    solverFamily: desc.liveSim?.labId ?? (isQuantum ? 'quantum_wave_operator' : isBlender ? 'blender_multiphysics_dcc' : isClassical ? 'classical_ode_pde' : 'scene_rigid_pbr_hybrid'),
    governingEquations: equations,
    integrationScheme: isQuantum ? 'Split-operator FFT / Crank-Nicolson' : isBlender ? 'XPBD / Semi-implicit Euler with substeps' : 'Symplectic Verlet / RK4',
    stabilityNotes: 'Uncompressed high-precision state export (4-decimal rounding); substepped constraint projection prevents tunneling and energy blow-up.',
    timestepSec: isQuantum ? 0.0025 : isBlender ? 0.0083 : 0.0166,
    substeps: isBlender ? 6 : 4,
    discretization: {
      elementCount: detail.objectCount,
      instanceCount: detail.totalInstanceCount,
      estimatedVertices: detail.estimatedVertices,
      estimatedTriangles: detail.estimatedTriangles,
      meshTopologyKinds,
    },
    boundaryConditions: [
      desc.ground.type !== 'none'
        ? `Grounded half-space plane at y=0 (${desc.ground.type}, size=${r4(desc.ground.size)}m, roughness=${r4(desc.ground.roughness)})`
        : 'Open free-space boundary conditions',
      `Fog medium density=${r4(desc.fog.density)} (${desc.fog.colorHex})`,
    ],
    physicalConstants: {
      gravityMps2: 9.80665,
      planckReducedJs: isQuantum ? '1.054571817e-34' : 'n/a',
      speedOfLightMps: isQuantum || isClassical ? 299792458 : 'n/a',
      exposureStops: r4(desc.lighting.exposure),
    },
    materialPbrChannels: detail.pbrChannelInventory,
    stageProfile: {
      environment: desc.environment,
      groundType: desc.ground.type,
      groundSizeM: r4(desc.ground.size),
      lightingRig: `Sun(${r4(desc.lighting.sunIntensity)}) + Hemi(${r4(desc.lighting.hemiIntensity)}) + Ambient(${r4(desc.lighting.ambientIntensity)}) + ${desc.lighting.pointLights.length} PointLights`,
    },
    telemetrySummary: desc.summary,
    keywords: desc.sourceKeywords ?? [],
  };
}

/**
 * Generates a unified, maximally detailed, lossless Physics Playground / SceneDescription3D JSON blueprint
 * preserving all objects (up to AI_MAX_SCENE_OBJECTS = 512, including planes), living entities,
 * high-precision transforms, auto-synthesized procedural meshes/textures/materials, LOD profiles,
 * UV channels, solver bindings, provenance metadata, simulationManifest, and sceneDetailManifest.
 */
export function scene3DToPhysicsScenarioJson(desc: SceneDescription3D): string {
  const effectiveSeed = desc.generationSeed ?? 42026;
  const objects = desc.objects
    .slice(0, AI_MAX_SCENE_OBJECTS)
    .map((o, idx) => {
      const objSeed = effectiveSeed + idx * 137 + 19;
      const isDynamic =
        o.physics?.bodyType
          ? o.physics.bodyType === 'dynamic'
          : !isLivingEntityType(o.type) &&
            !/^(mountain|building|house|lighthouse|bridge|arch|dome|tree|pine_tree|cherry_tree|palm_tree|ancient_tree|column|water_tower|cloud|planet|black_hole|wormhole|plane)$/.test(
              o.type
            );
      const exactY = r4(isDynamic && o.pos[1] < 0.05 ? 0.6 : o.pos[1]);
      const safePhysicsY = r4(Math.max(0.7, o.pos[1]));
      const proceduralTexture =
        o.material.proceduralTexture ??
        synthesizeTextureSpecFromLabel(`${o.material.texture} ${o.name} ${o.type}`, objSeed, o.material.colorHex);
      const customMaterial =
        o.material.customMaterial ?? {
          ...synthesizeMaterialSpecFromLabel(`${o.material.texture} ${o.name} ${o.type}`, objSeed, o.material.colorHex),
          colorHex: o.material.colorHex,
        };
      const customMesh =
        o.customMesh ?? synthesizeMeshSpecFromLabel(`${o.name} ${o.type}`, objSeed, o.scale);
      const boundingRadiusM = r4(Math.max(0.15, Math.hypot(o.scale[0], o.scale[1], o.scale[2]) * 0.5));
      const repeats = Math.max(1, o.repeatCount ?? 1);
      const lodProfile: SceneObjectLodProfile = o.lodProfile ?? {
        tiers: [
          { lod: 0, distanceM: 0, triangleRatio: 1, cullShadow: false },
          { lod: 1, distanceM: r4(Math.max(14, boundingRadiusM * 12)), triangleRatio: 0.55, cullShadow: false },
          { lod: 2, distanceM: r4(Math.max(36, boundingRadiusM * 30)), triangleRatio: 0.25, cullShadow: true },
        ],
        boundingRadiusM,
        castShadow: o.type !== 'plane',
        receiveShadow: true,
        instancedRepeatCount: repeats,
      };
      const uvChannels: SceneObjectUvChannel[] = o.uvChannels ?? [
        {
          channel: 0,
          semantic: 'albedo_normal_roughness_metalness',
          tiling: [r4(Math.max(1, Math.min(8, Math.max(o.scale[0], o.scale[2]) * 0.5))), r4(Math.max(1, Math.min(8, o.scale[1] * 0.5)))],
          offset: [0, 0],
          rotationDeg: 0,
          projection: o.type === 'sphere' || o.type === 'planet' ? 'spherical' : o.type === 'cylinder' || o.type === 'capsule' ? 'cylindrical' : 'triplanar',
        },
        {
          channel: 1,
          semantic: 'lightmap_ambient_occlusion',
          tiling: [1, 1],
          offset: [0, 0],
          rotationDeg: 0,
          projection: 'uv',
        },
      ];
      const solverBinding: SceneObjectSolverBinding = o.solverBinding ?? {
        role: defaultSolverRoleForObject(o, isDynamic),
        domain: desc.liveSim?.domain ?? 'procedural_scene',
        couplingMode: isDynamic ? 'two_way' : 'one_way',
        dampingLinear: isDynamic ? 0.04 : 0,
        dampingAngular: isDynamic ? 0.06 : 0,
        collisionLayer: isDynamic ? 'dynamic_body' : o.type === 'plane' ? 'boundary_surface' : 'static_world',
        substepsHint: isDynamic ? 4 : 1,
      };
      const surfaceDetailNotes = o.surfaceDetailNotes ?? [
        `Procedural ${proceduralTexture.pattern} surface synthesis (seed ${proceduralTexture.seed}, octaves ${proceduralTexture.octaves ?? 4})`,
        `Physical shading: metalness=${r4(o.material.metalness)}, roughness=${r4(o.material.roughness)}, ior=${r4(customMaterial.ior ?? 1.5)}`,
        `Geometry topology: ${customMesh.kind} with bounding radius ${boundingRadiusM}m`,
      ];
      return {
        name: o.name,
        type: o.type,
        pos: [r4(o.pos[0]), exactY, r4(o.pos[2])],
        position: [r4(o.pos[0]), safePhysicsY, r4(o.pos[2])],
        rot: [r4(o.rot[0]), r4(o.rot[1]), r4(o.rot[2])],
        scale: [r4(o.scale[0]), r4(o.scale[1]), r4(o.scale[2])],
        material: {
          ...o.material,
          metalness: r4(o.material.metalness),
          roughness: r4(o.material.roughness),
          ...(o.material.emissiveIntensity !== undefined ? { emissiveIntensity: r4(o.material.emissiveIntensity) } : {}),
          ...(o.material.clearcoat !== undefined ? { clearcoat: r4(o.material.clearcoat) } : {}),
          ...(o.material.transmission !== undefined ? { transmission: r4(o.material.transmission) } : {}),
          ...(o.material.opacity !== undefined ? { opacity: r4(o.material.opacity) } : {}),
          proceduralTexture,
          customMaterial,
        },
        secondaryColorHex: o.secondaryColorHex ?? customMaterial.secondaryHex ?? '#334155',
        animation: o.animation,
        grounded: o.grounded,
        repeatCount: repeats,
        repeatSpread: r4(o.repeatSpread ?? 0),
        customMesh,
        lodProfile,
        uvChannels,
        solverBinding,
        surfaceDetailNotes,
        physics: {
          bodyType: o.physics?.bodyType ?? (isDynamic ? 'dynamic' : 'fixed'),
          mass: r4(o.physics?.mass ?? 1.0),
          friction: r4(o.physics?.friction ?? 0.55),
          restitution: r4(o.physics?.restitution ?? 0.25),
        },
      };
    });

  const enrichedForManifest: SceneDescription3D = {
    ...desc,
    objects: objects.map((o) => ({
      ...o,
      pos: o.pos as [number, number, number],
      rot: o.rot as [number, number, number],
      scale: o.scale as [number, number, number],
    })),
  };
  const sceneDetailManifest = desc.sceneDetailManifest ?? computeSceneDetailManifest(enrichedForManifest);
  const simulationManifest = desc.simulationManifest ?? computeDefaultSimulationManifest({ ...enrichedForManifest, sceneDetailManifest });

  return JSON.stringify(
    {
      schemaVersion: 'ultra-scene-json-v1',
      title: desc.title,
      summary: desc.summary,
      environment: desc.environment,
      ...(desc.aspectRatio ? { aspectRatio: desc.aspectRatio } : {}),
      sky: desc.sky,
      fog: desc.fog,
      ground: desc.ground,
      lighting: desc.lighting,
      camera: desc.camera,
      ...(desc.optics ? { optics: desc.optics } : {}),
      ...(desc.liveSim ? { liveSim: { ...desc.liveSim } } : {}),
      ...(desc.pacingProfile ? { pacingProfile: desc.pacingProfile } : {}),
      ...(desc.narrativePacing ? { narrativePacing: { ...desc.narrativePacing } } : {}),
      ...(desc.archetype ? { archetype: desc.archetype } : {}),
      ...(desc.generationId ? { generationId: desc.generationId } : {}),
      ...(desc.generationSeed !== undefined ? { generationSeed: desc.generationSeed } : {}),
      ...(desc.uniquenessHash ? { uniquenessHash: desc.uniquenessHash } : {}),
      ...(desc.generatedAtIso ? { generatedAtIso: desc.generatedAtIso } : {}),
      ...(desc.synthesisMode ? { synthesisMode: desc.synthesisMode } : {}),
      ...(desc.qualityAudit ? { qualityAudit: desc.qualityAudit } : {}),
      negativeConstraints: desc.negativeConstraints ?? [],
      materialNotes: desc.materialNotes ?? [],
      sourceKeywords: desc.sourceKeywords ?? [],
      sceneDetailManifest,
      simulationManifest,
      objects,
    },
    null,
    2
  );
}

/**
 * Generates runnable scene code for Raytracer & Scripts or the Scripting Editor.
 */
export function scene3DToRaytracerScript(
  desc: SceneDescription3D,
  format: 'python' | 'javascript' | 'povray' | 'lux' | 'json' = 'python'
): string {
  const primitives = scene3DToAiPrimitives(desc, AI_MAX_SCENE_OBJECTS);
  if (format === 'json') {
    return scene3DToPhysicsScenarioJson(desc);
  }
  if (format === 'povray') {
    const objs = primitives.map((p) => {
      const hex = p.color.replace('#', '');
      const r = (parseInt(hex.slice(0, 2) || 'cc', 16) / 255).toFixed(3);
      const g = (parseInt(hex.slice(2, 4) || 'cc', 16) / 255).toFixed(3);
      const b = (parseInt(hex.slice(4, 6) || 'cc', 16) / 255).toFixed(3);
      const shape =
        p.type === 'sphere'
          ? `sphere { <${p.position.join(', ')}>, ${(p.scale[0] * 0.5).toFixed(2)}`
          : p.type === 'cylinder'
          ? `cylinder { <${p.position[0]}, ${(p.position[1] - p.scale[1] * 0.5).toFixed(2)}, ${p.position[2]}>, <${p.position[0]}, ${(p.position[1] + p.scale[1] * 0.5).toFixed(2)}, ${p.position[2]}>, ${(p.scale[0] * 0.5).toFixed(2)}`
          : `box { <-0.5,-0.5,-0.5>, <0.5,0.5,0.5> scale <${p.scale.join(', ')}> translate <${p.position.join(', ')}>`;
      return `// ${p.name}\n${shape}\n  pigment { color rgb <${r}, ${g}, ${b}> }\n  finish { phong 0.4 }\n}`;
    });
    return [
      `// Imported 3D Scene: ${desc.title} (${desc.environment})`,
      `// ${desc.summary}`,
      `camera { location <${desc.camera.position.join(', ')}> look_at <${desc.camera.target.join(', ')}> angle ${desc.camera.fov} }`,
      `light_source { <18, 22, 16> color rgb <1, 0.94, 0.85> }`,
      `background { color rgb <0.08, 0.12, 0.2> }`,
      ...objs,
    ].join('\n\n');
  }
  if (format === 'javascript') {
    return [
      `// Imported 3D Scene: ${desc.title} (${desc.environment})`,
      `// ${desc.summary}`,
      ...primitives.map((p) => {
        const mat: Record<string, unknown> = { color: p.color };
        if (p.metalness !== undefined) mat.metalness = p.metalness;
        if (p.roughness !== undefined) mat.roughness = p.roughness;
        if (p.emissiveHex && (p.emissiveIntensity ?? 0) > 0.01) {
          mat.emissive = p.emissiveHex;
          mat.emissiveIntensity = p.emissiveIntensity;
        }
        return `app.objects.add(${JSON.stringify(p.type)}, { name: ${JSON.stringify(p.name)}, position: [${p.position.join(', ')}], scale: [${p.scale.join(', ')}], material: ${JSON.stringify(mat)} });`;
      }),
    ].join('\n');
  }
  // Default Blender Python (bpy) script
  const lines = [
    `# Imported 3D Scene: ${desc.title} (${desc.environment})`,
    `# ${desc.summary}`,
    `import bpy`,
    ``,
    `def spawn_imported(kind, name, loc, scale, hex_color):`,
    `    ops = {`,
    `        'cube': bpy.ops.mesh.primitive_cube_add,`,
    `        'sphere': bpy.ops.mesh.primitive_uv_sphere_add,`,
    `        'cylinder': bpy.ops.mesh.primitive_cylinder_add,`,
    `        'cone': bpy.ops.mesh.primitive_cone_add,`,
    `        'torus': bpy.ops.mesh.primitive_torus_add,`,
    `        'plane': bpy.ops.mesh.primitive_plane_add,`,
    `    }`,
    `    ops.get(kind, bpy.ops.mesh.primitive_cube_add)(location=loc)`,
    `    obj = bpy.context.active_object`,
    `    obj.name = name`,
    `    obj.scale = scale`,
    `    return obj`,
    ``,
    ...primitives.map(
      (p) =>
        `spawn_imported(${JSON.stringify(p.type)}, ${JSON.stringify(p.name)}, (${p.position.join(', ')}), (${p.scale.join(', ')}), ${JSON.stringify(p.color)})`
    ),
  ];
  return lines.join('\n');
}

/**
 * Converts a generated 3D scene into a valid Redstone Lab voxel blueprint JSON (`redstone-voxel-3d-v1`).
 * Uses guaranteed valid VoxelBlockType IDs within the 24x16x24 grid.
 */
export function scene3DToRedstoneBlueprint(desc: SceneDescription3D): string {
  const W = 24;
  const H = 16;
  const D = 24;
  const blockMap = new Map<string, { x: number; y: number; z: number; b: { type: string; powered?: boolean; powerLevel?: number } }>();
  const set = (x: number, y: number, z: number, type: string, powered = false) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (ix < 0 || ix >= W || iy < 0 || iy >= H || iz < 0 || iz >= D) return;
    blockMap.set(`${ix},${iy},${iz}`, { x: ix, y: iy, z: iz, b: { type, powered, powerLevel: powered ? 15 : 0 } });
  };

  // Foundation floor matching ground type
  const floorType =
    desc.ground.type === 'water'
      ? 'water'
      : desc.ground.type === 'wood'
      ? 'oak_planks'
      : desc.ground.type === 'marble' || desc.ground.type === 'concrete'
      ? 'tuff_bricks'
      : 'stone';
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      set(x, 0, z, floorType);
    }
  }

  // Place hero landmarks scaled into the 24x16x24 voxel arena
  for (const obj of desc.objects.slice(0, AI_MAX_SCENE_OBJECTS)) {
    const vx = Math.max(2, Math.min(W - 3, Math.round(W / 2 + obj.pos[0] * 0.7)));
    const vz = Math.max(2, Math.min(D - 3, Math.round(D / 2 + obj.pos[2] * 0.7)));
    const vh = Math.max(1, Math.min(11, Math.round(obj.scale[1] * 2.4)));
    let blockType = 'cobblestone';
    if (obj.type === 'lighthouse') blockType = 'tuff_bricks';
    else if (obj.type === 'tree' || obj.type === 'pine_tree') blockType = 'oak_planks';
    else if (obj.type === 'crystal' || obj.type === 'lamp_post') blockType = 'glowstone';
    else if (obj.type === 'reactor') blockType = 'copper_block';
    else if (obj.type === 'building' || obj.type === 'house') blockType = 'oak_planks';
    else if (obj.type === 'planet' || obj.type === 'dome') blockType = 'glass';
    else if (obj.type === 'mountain' || obj.type === 'rock') blockType = 'stone';

    for (let y = 1; y <= vh; y++) {
      set(vx, y, vz, y === vh && (obj.type === 'lighthouse' || obj.type === 'lamp_post' || obj.type === 'reactor') ? 'glowstone' : blockType);
    }
    if (obj.type === 'arch') {
      for (let y = 1; y <= Math.min(6, vh + 1); y++) {
        set(vx - 2, y, vz, 'tuff_bricks');
        set(vx + 2, y, vz, 'tuff_bricks');
      }
      for (let dx = -2; dx <= 2; dx++) set(vx + dx, Math.min(6, vh + 1), vz, 'tuff_bricks');
    }
  }

  // Interactive Redstone power strip at front edge so the imported scene is immediately alive
  set(10, 1, 18, 'redstone_block', true);
  set(11, 1, 18, 'wire', true);
  set(12, 1, 18, 'copper_bulb', true);
  set(13, 1, 18, 'wire', true);
  set(14, 1, 18, 'redstone_torch', true);

  return JSON.stringify(
    {
      format: 'redstone-voxel-3d-v1',
      width: W,
      height: H,
      depth: D,
      daylightLevel: desc.environment === 'night' || desc.environment === 'space' ? 4 : desc.environment === 'sunset' ? 10 : 15,
      presetId: 'imported_ai_scene',
      presetName: `AI Scene: ${desc.title}`.slice(0, 48),
      blocks: Array.from(blockMap.values()),
      entities: [],
    },
    null,
    2
  );
}

/**
 * Formats a ComfyUI Graph node payload representing an imported 3D scene.
 */
export function scene3DToComfyNodePayload(desc: SceneDescription3D): Record<string, unknown> {
  return {
    mode: 'media_synth',
    status: 'IMPORTED',
    sceneTitle: desc.title,
    prompt: `${desc.title}: ${desc.summary}`,
    environment: desc.environment,
    aspectRatio: desc.aspectRatio || '16:9',
    focalMm: desc.optics?.focalMm ?? 42,
    optics: desc.optics || {},
    archetype: desc.archetype || null,
    negativeConstraints: desc.negativeConstraints || [],
    groundType: desc.ground.type,
    objectCount: desc.objects.length,
    cameraMotion: desc.camera.motion,
    durationSec: MIN_PROCEDURAL_VIDEO_SECONDS,
  };
}

/**
 * Formats a Worcester Exascale autonomous agent briefing note referencing an imported 3D scene.
 */
export function scene3DToWorcesterBrief(desc: SceneDescription3D): {
  title: string;
  summary: string;
  subsystem: 'INFRASTRUCTURE';
  metricImpact: string;
} {
  return {
    title: `Imported Scene: ${desc.title}`,
    summary: `Imported 3D scene "${desc.title}" (${desc.environment}, ${desc.objects.length} objs, ground=${desc.ground.type}, camera=${desc.camera.motion}): ${desc.summary}`,
    subsystem: 'INFRASTRUCTURE',
    metricImpact: `${desc.objects.length} 3D objs · ${desc.environment}`,
  };
}
