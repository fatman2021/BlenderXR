// ============================================================================
// Procedural Variety Engine
// Eliminates dependence on fixed primitives, fixed meshes, fixed materials,
// and fixed textures across BOTH 3D scene generation and live 3D simulations.
// Backed by infiniteProceduralAssets + infiniteProceduralAssets3D.
// ============================================================================

import * as THREE from 'three';
import {
  synthesizeMaterialSpecFromLabel,
  synthesizePbrTexturePixels,
  synthesizeTextureSpecFromLabel,
  type ProceduralMaterialSpec,
  type ProceduralMeshSpec,
  type ProceduralTextureSpec,
} from './infiniteProceduralAssets';
import {
  buildThreeGeometryFromSpec,
  buildThreeMaterialFromInfiniteSpec,
} from './infiniteProceduralAssets3D';

export type VarietyDomain = 'blender' | 'classical' | 'quantum' | 'scene';

export interface SimStageMaterialProfile {
  key: string;
  label: string;
  pattern: string;
  palette: string[];
  metalness: number;
  roughnessMin: number;
  roughnessMax: number;
  clearcoat: number;
  iridescence: number;
  sheen: number;
  frequency: number;
  bumpScale: number;
  emissiveVeins: boolean;
  emissiveHex: string;
  emissiveIntensity: number;
  repeat: [number, number];
}

export interface ProceduralVarietyStats {
  materialsUpgraded: number;
  geometriesUpgraded: number;
  texturesCreated: number;
  seed: number;
  stageSignature: string;
}

export function hashVarietySeed(...parts: Array<string | number>): number {
  let h = 2166136261 >>> 0;
  for (const part of parts) {
    const s = String(part);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= 0x9e3779b9;
    h = Math.imul(h, 0x85ebca6b) >>> 0;
  }
  return Math.max(1, h & 0x7fffffff);
}

function seededUnit(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function hslToHex(hDeg: number, s01: number, l01: number): string {
  const h = ((hDeg % 360) + 360) % 360;
  const s = clamp01(s01);
  const l = clamp01(l01);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

const STAGE_PATTERNS = [
  'brushed',
  'circuit',
  'terrazzo',
  'mosaic',
  'honeycomb',
  'strata',
  'veined',
  'crystalline',
  'weave',
  'ridged',
  'domain_warp',
  'cracked',
  'worley',
  'fbm',
];

/**
 * Pure deterministic profile builder (zero DOM / Three.js required) producing a
 * unique, physically plausible laboratory / world stage material per (domain, labId, seed).
 */
export function resolveLabStageMaterialProfile(
  labId: string,
  domain: VarietyDomain,
  seed: number
): SimStageMaterialProfile {
  const combinedSeed = hashVarietySeed(domain, labId, seed);
  const rand = seededUnit(combinedSeed);
  const lower = labId.toLowerCase();

  let baseHue = Math.floor(rand() * 360);
  let pattern = STAGE_PATTERNS[Math.floor(rand() * STAGE_PATTERNS.length)];
  let metalness = 0.25 + rand() * 0.45;
  let rMin = 0.25 + rand() * 0.2;
  let rMax = Math.min(0.95, rMin + 0.22 + rand() * 0.22);
  let clearcoat = 0.08 + rand() * 0.35;
  let iridescence = 0;
  let sheen = 0;
  let emissiveVeins = false;
  let emissiveHex = '#38bdf8';
  let emissiveIntensity = 0;
  let label = `${domain} ${labId} lab bench`;

  if (/quantum|schrodinger|hydrogen|circuit|qubit|bloch|lindblad|chsh|stern|spin|ising|tebd|clifford|floquet|pulse|cavity|dft|aimd|post_hf|mcwf/.test(lower) || domain === 'quantum') {
    baseHue = 210 + Math.floor((rand() - 0.5) * 70);
    pattern = ['circuit', 'honeycomb', 'crystalline', 'mosaic', 'brushed'][Math.floor(rand() * 5)];
    metalness = 0.48 + rand() * 0.32;
    rMin = 0.16 + rand() * 0.12;
    rMax = 0.42 + rand() * 0.2;
    clearcoat = 0.35 + rand() * 0.4;
    iridescence = 0.25 + rand() * 0.45;
    emissiveVeins = rand() > 0.3;
    emissiveHex = hslToHex(185 + rand() * 110, 0.85, 0.58);
    emissiveIntensity = emissiveVeins ? 0.35 + rand() * 0.35 : 0;
    label = `cryogenic ${labId} silicon wafer deck`;
  } else if (/heat|fire|smoke|thermal|joule|gas|shock|cfd|fluid|liquid|ocean|darcy|porous|fsi/.test(lower)) {
    baseHue = /heat|fire|thermal|joule/.test(lower)
      ? 16 + Math.floor(rand() * 30)
      : 192 + Math.floor(rand() * 44);
    pattern = /heat|fire|thermal|joule/.test(lower)
      ? ['cracked', 'strata', 'ridged', 'brushed'][Math.floor(rand() * 4)]
      : ['domain_warp', 'veined', 'terrazzo', 'strata', 'brushed'][Math.floor(rand() * 5)];
    metalness = /ocean|darcy|porous/.test(lower) ? 0.08 + rand() * 0.16 : 0.35 + rand() * 0.38;
    rMin = 0.24 + rand() * 0.2;
    rMax = 0.62 + rand() * 0.25;
    emissiveVeins = /heat|fire|joule/.test(lower) && rand() > 0.45;
    emissiveHex = '#f97316';
    emissiveIntensity = emissiveVeins ? 0.32 : 0;
    label = `thermal-fluid ${labId} containment floor`;
  } else if (/cloth|hair|soft|boids|organic|granular|mpm|fracture/.test(lower)) {
    baseHue = 28 + Math.floor(rand() * 160);
    pattern = ['terrazzo', 'weave', 'worley', 'strata', 'fbm'][Math.floor(rand() * 5)];
    metalness = 0.04 + rand() * 0.14;
    rMin = 0.62 + rand() * 0.14;
    rMax = 0.88 + rand() * 0.1;
    sheen = 0.18 + rand() * 0.32;
    clearcoat = 0;
    label = `tactile ${labId} studio plinth`;
  } else if (/robot|fem|beam|rigid|oscillator|optics|lorentz|maxwell|electro|ballistic|relativ/.test(lower)) {
    baseHue = 205 + Math.floor((rand() - 0.5) * 40);
    pattern = ['brushed', 'mosaic', 'honeycomb', 'veined'][Math.floor(rand() * 4)];
    metalness = 0.52 + rand() * 0.28;
    rMin = 0.22 + rand() * 0.16;
    rMax = 0.52 + rand() * 0.2;
    clearcoat = 0.22 + rand() * 0.28;
    label = `machined ${labId} metrology table`;
  }

  const lumBase = 0.11 + rand() * 0.07;
  const satBase = 0.16 + rand() * 0.24;
  const palette = [
    hslToHex(baseHue, satBase, lumBase * 0.72),
    hslToHex(baseHue + (rand() - 0.5) * 24, satBase * 1.1, lumBase * 1.18),
    hslToHex(baseHue + (rand() - 0.5) * 38, satBase * 1.35, lumBase * 1.75),
    hslToHex(baseHue + 180 * (rand() > 0.65 ? 1 : 0.08), 0.38, lumBase * 2.1),
  ];

  const rep = 4 + Math.floor(rand() * 5);
  return {
    key: `${domain}:${labId}:${combinedSeed.toString(36)}`,
    label,
    pattern,
    palette,
    metalness,
    roughnessMin: rMin,
    roughnessMax: rMax,
    clearcoat,
    iridescence,
    sheen,
    frequency: 3.5 + rand() * 5.5,
    bumpScale: 0.35 + rand() * 0.55,
    emissiveVeins,
    emissiveHex,
    emissiveIntensity,
    repeat: [rep, rep],
  };
}

/**
 * Pure deterministic descriptor for upgrading a fixed primitive geometry into a
 * rich, seed-unique procedural mesh spec that preserves real-world variety.
 */
export function buildProceduralPrimitiveVariantSpec(
  primitiveKind:
    | 'box'
    | 'sphere'
    | 'cylinder'
    | 'cone'
    | 'torus'
    | 'capsule'
    | 'icosahedron'
    | 'dodecahedron'
    | 'ring'
    | 'torus_knot',
  seed: number,
  dims: [number, number, number] = [1, 1, 1],
  subtle = false
): ProceduralMeshSpec {
  const rand = seededUnit(seed);
  const [dx, dy, dz] = dims;
  const rx = Math.max(0.02, dx * 0.5);
  const ry = Math.max(0.02, dy * 0.5);
  const rz = Math.max(0.02, dz * 0.5);
  const h = Math.max(0.04, dy);
  const rAvg = Math.max(0.02, (rx + rz) * 0.5);

  if (primitiveKind === 'box') {
    const modeRoll = rand();
    if (subtle || modeRoll < 0.55) {
      // Chamfered/beveled superellipsoid block — machined or weathered, never razor-sharp default cube
      return {
        kind: 'parametric_surface',
        variant: 'superellipsoid',
        uSegs: subtle ? 14 : 18,
        vSegs: subtle ? 10 : 14,
        radius: 1,
        height: 2,
        e1: 0.22 + rand() * 0.24,
        e2: 0.22 + rand() * 0.24,
        harmonicFreqU: subtle ? 0 : Math.floor(rand() * 3) * 2,
        harmonicAmp: subtle ? 0 : 0.018 + rand() * 0.032,
        seed,
      };
    }
    // Extruded chamfered / slightly organic polygon block
    const chamfer = 0.08 + rand() * 0.14;
    const c = 1 - chamfer;
    return {
      kind: 'extrude',
      contour: [
        [-c, -1], [c, -1], [1, -c], [1, c],
        [c, 1], [-c, 1], [-1, c], [-1, -c],
      ],
      depth: 2,
      bevel: 0.05 + rand() * 0.06,
      steps: subtle ? 2 : 3,
      twistTurns: subtle ? 0 : (rand() - 0.5) * 0.08,
      taper: subtle ? 1 : 0.94 + rand() * 0.1,
    };
  }

  if (primitiveKind === 'sphere' || primitiveKind === 'icosahedron' || primitiveKind === 'dodecahedron') {
    const noiseKinds: Array<'fbm' | 'ridged' | 'cellular' | 'harmonic'> = [
      'fbm',
      'ridged',
      'cellular',
      'harmonic',
    ];
    return {
      kind: 'displaced_shell',
      base: primitiveKind === 'dodecahedron' ? 'icosahedron' : 'icosahedron',
      radius: 1,
      detail: subtle ? 2 : 3,
      seed,
      noiseKind: noiseKinds[Math.floor(rand() * noiseKinds.length)],
      frequency: 1.6 + rand() * 2.4,
      octaves: 2 + Math.floor(rand() * 2),
      amplitude: subtle
        ? 0.02 + rand() * 0.03
        : primitiveKind === 'sphere'
        ? 0.04 + rand() * 0.09
        : 0.12 + rand() * 0.16,
      stretch: subtle ? [1, 1, 1] : [0.92 + rand() * 0.18, 0.9 + rand() * 0.22, 0.92 + rand() * 0.18],
    };
  }

  if (primitiveKind === 'cylinder' || primitiveKind === 'capsule') {
    const flutes = subtle ? 0 : rand() > 0.35 ? 6 + Math.floor(rand() * 10) : 0;
    const midBulge = subtle ? 1.0 : 0.92 + rand() * 0.2;
    const capTaper = primitiveKind === 'capsule' ? 0.55 : 0.92;
    const profile: Array<[number, number]> = primitiveKind === 'capsule'
      ? [
          [0.08, 0], [capTaper, 0.08], [0.96, 0.22], [midBulge, 0.5],
          [0.96, 0.78], [capTaper, 0.92], [0.08, 1],
        ]
      : [
          [0.98, 0], [1.0, 0.08], [0.88, 0.16], [midBulge, 0.5],
          [0.88, 0.84], [1.0, 0.92], [0.98, 1],
        ];
    return {
      kind: 'lathe',
      profile,
      segments: subtle ? 14 : 20,
      flutes,
      fluteAmp: flutes > 0 ? 0.028 + rand() * 0.04 : 0,
      twistTurns: subtle ? 0 : rand() > 0.65 ? (rand() - 0.5) * 0.35 : 0,
      waveFreq: subtle ? 0 : rand() > 0.5 ? 2 + Math.floor(rand() * 3) : 0,
      waveAmp: subtle ? 0 : 0.025 + rand() * 0.03,
      closedCaps: true,
    };
  }

  if (primitiveKind === 'cone') {
    const flutes = subtle ? 0 : 5 + Math.floor(rand() * 7);
    return {
      kind: 'lathe',
      profile: [
        [1.0, 0], [0.86, 0.22], [0.64, 0.52], [0.34, 0.8], [0.05, 1.0],
      ],
      segments: subtle ? 14 : 20,
      flutes,
      fluteAmp: flutes > 0 ? 0.035 + rand() * 0.05 : 0,
      twistTurns: subtle ? 0 : (rand() - 0.5) * 0.45,
      closedCaps: true,
    };
  }

  if (primitiveKind === 'torus' || primitiveKind === 'torus_knot' || primitiveKind === 'ring') {
    return {
      kind: 'parametric_surface',
      variant: 'twisted_torus',
      uSegs: subtle ? 20 : 28,
      vSegs: subtle ? 10 : 14,
      radius: Math.max(0.25, rAvg),
      tubeRadius: Math.max(0.06, (primitiveKind === 'ring' ? 0.14 : 0.26) * Math.min(1.5, h / Math.max(0.1, rAvg) + 0.5)),
      twistTurns: primitiveKind === 'torus_knot' ? 3 : subtle ? 1 : 1 + Math.floor(rand() * 3),
      harmonicFreqU: subtle ? 0 : 3 + Math.floor(rand() * 5),
      harmonicAmp: subtle ? 0 : 0.04 + rand() * 0.08,
      seed,
    };
  }

  return {
    kind: 'displaced_shell',
    base: 'icosahedron',
    radius: Math.max(0.2, (rx + ry + rz) / 3),
    detail: 2,
    seed,
    noiseKind: 'harmonic',
    frequency: 2.0,
    amplitude: 0.08,
  };
}

/**
 * Scales and centers a generated procedural BufferGeometry so its bounding box
 * matches the exact target bounding box of an existing rigid mesh (keeping
 * physics colliders, joints, hinges, and `alignCylinderBetween` 100% aligned).
 */
export function fitGeometryToBounds(
  geom: THREE.BufferGeometry,
  targetBox: THREE.Box3
): THREE.BufferGeometry {
  geom.computeBoundingBox();
  const srcBox = geom.boundingBox;
  if (!srcBox || srcBox.isEmpty() || targetBox.isEmpty()) return geom;

  const srcSize = new THREE.Vector3();
  const dstSize = new THREE.Vector3();
  const srcCenter = new THREE.Vector3();
  const dstCenter = new THREE.Vector3();
  srcBox.getSize(srcSize);
  targetBox.getSize(dstSize);
  srcBox.getCenter(srcCenter);
  targetBox.getCenter(dstCenter);

  const sx = srcSize.x > 1e-4 ? dstSize.x / srcSize.x : 1;
  const sy = srcSize.y > 1e-4 ? dstSize.y / srcSize.y : 1;
  const sz = srcSize.z > 1e-4 ? dstSize.z / srcSize.z : 1;

  geom.translate(-srcCenter.x, -srcCenter.y, -srcCenter.z);
  geom.scale(sx, sy, sz);
  geom.translate(dstCenter.x, dstCenter.y, dstCenter.z);
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
  geom.computeBoundingBox();
  return geom;
}

/**
 * Builds a unique seamless PBR texture bundle for a lab bench/stage surface.
 */
export function createProceduralStageTextureSet(
  labId: string,
  domain: VarietyDomain,
  seed: number,
  maxAniso: number,
  isSoftwareGl: boolean
): {
  profile: SimStageMaterialProfile;
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture | null;
  roughnessMap: THREE.DataTexture | null;
  metalnessMap: THREE.DataTexture | null;
  emissiveMap: THREE.DataTexture | null;
} {
  const profile = resolveLabStageMaterialProfile(labId, domain, seed);
  const stageRand = seededUnit(hashVarietySeed(profile.key, 'tex_params'));
  const texSpec: ProceduralTextureSpec = {
    seed: hashVarietySeed(profile.key, 'stage'),
    pattern: profile.pattern,
    frequency: profile.frequency,
    octaves: 3,
    lacunarity: 2.05,
    gain: 0.5,
    warpStrength: 0.25 + stageRand() * 0.45,
    angleDeg: Math.floor(stageRand() * 180),
    palette: profile.palette,
    bumpScale: profile.bumpScale,
    roughnessMin: profile.roughnessMin,
    roughnessMax: profile.roughnessMax,
    metalMaskThreshold: profile.metalness > 0.45 ? 0.52 : undefined,
    emissiveVeins: profile.emissiveVeins,
    emissiveHex: profile.emissiveHex,
    emissiveIntensity: profile.emissiveIntensity,
    repeat: profile.repeat,
    label: profile.label,
  };
  const size = isSoftwareGl ? 128 : 256;
  const px = synthesizePbrTexturePixels(texSpec, size);

  const makeTex = (rgba: Uint8ClampedArray, isColor: boolean): THREE.DataTexture => {
    const tex = new THREE.DataTexture(new Uint8Array(rgba), px.size, px.size, THREE.RGBAFormat);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(profile.repeat[0], profile.repeat[1]);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = Math.max(1, maxAniso);
    tex.needsUpdate = true;
    return tex;
  };

  return {
    profile,
    map: makeTex(px.albedo, true),
    normalMap: makeTex(px.normal, false),
    roughnessMap: makeTex(px.roughness, false),
    metalnessMap: px.hasMetalVariation ? makeTex(px.metalness, false) : null,
    emissiveMap: px.hasEmissive ? makeTex(px.emissive, true) : null,
  };
}

/**
 * Generates a bespoke, seed-unique MeshPhysicalMaterial for any simulation part
 * or scene object without relying on fixed preset textures.
 */
export function buildUniqueProceduralMaterial(
  label: string,
  baseHex: string,
  seed: number,
  texturesToDispose: THREE.Texture[],
  opts?: {
    metalness?: number;
    roughness?: number;
    emissiveHex?: string;
    emissiveIntensity?: number;
    opacity?: number;
    transmission?: number;
    clearcoat?: number;
    iridescence?: number;
    doubleSided?: boolean;
    isSoftwareGl?: boolean;
    size?: number;
    repeat?: [number, number];
  }
): THREE.MeshPhysicalMaterial {
  const isSw = Boolean(opts?.isSoftwareGl);
  const autoMat = synthesizeMaterialSpecFromLabel(label, seed, baseHex);
  const autoTex = synthesizeTextureSpecFromLabel(label, seed, baseHex);
  const matSpec: ProceduralMaterialSpec = {
    ...autoMat,
    colorHex: baseHex,
    metalness: opts?.metalness ?? autoMat.metalness,
    roughness: opts?.roughness ?? autoMat.roughness,
    opacity: opts?.opacity ?? autoMat.opacity ?? 1,
    transmission: opts?.transmission ?? autoMat.transmission ?? 0,
    clearcoat: opts?.clearcoat ?? autoMat.clearcoat ?? 0.14,
    iridescence: opts?.iridescence ?? autoMat.iridescence ?? 0,
    doubleSided: opts?.doubleSided ?? autoMat.doubleSided ?? false,
    ...(opts?.emissiveIntensity && opts.emissiveIntensity > 0
      ? { emissiveHex: opts.emissiveHex ?? '#38bdf8', emissiveIntensity: opts.emissiveIntensity }
      : {}),
  };
  const texSpec: ProceduralTextureSpec = {
    ...autoTex,
    repeat: opts?.repeat ?? autoTex.repeat ?? [1, 1],
    // Preserve clean readability on bright tinted/metallic parts
    emissiveVeins: opts?.emissiveIntensity && opts.emissiveIntensity > 0 ? autoTex.emissiveVeins : false,
  };
  return buildThreeMaterialFromInfiniteSpec(
    matSpec,
    texSpec,
    seed,
    isSw,
    texturesToDispose,
    opts?.size ?? (isSw ? 96 : 128),
    isSw ? 1 : 2,
    true,
    true,
    false
  );
}

function classifyGeometryKind(
  geom: THREE.BufferGeometry
): 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'capsule' | null {
  const t = geom.type;
  if (t === 'BoxGeometry') return 'box';
  if (t === 'SphereGeometry' || t === 'IcosahedronGeometry' || t === 'DodecahedronGeometry') return 'sphere';
  if (t === 'CylinderGeometry') return 'cylinder';
  if (t === 'ConeGeometry') return 'cone';
  if (t === 'TorusGeometry') return 'torus';
  if (t === 'CapsuleGeometry') return 'capsule';
  return null;
}

/**
 * Walks any live 3D simulation or apparatus Group and replaces:
 *   1. Fixed untextured MeshStandardMaterials -> unique seeded PBR MeshPhysicalMaterials
 *      (albedo + normal + roughness + metalness/emissive maps)
 *   2. Fixed static primitive geometries (Box/Sphere/Cylinder/Cone/Torus/Capsule)
 *      -> exact-bounding-box bespoke procedural geometries (superellipsoid, displaced shell,
 *         fluted lathe vessel/strut, twisted torus coil)
 *
 * Strictly preserves:
 *   - All live-mutated vertex buffers (`userData.dynamicGeometry`, `vertexColors: true`)
 *   - `InstancedMesh` geometries (upgrades material only so instance matrices stay exact)
 *   - `ShaderMaterial`, `Line`, `LineSegments`, `Points`, and `MeshBasicMaterial` indicators
 *   - Shared materials listed in `skipDisposeMaterials` (never disposes caller-owned refs)
 */
export function upgradeGroupToProceduralVariety(
  group: THREE.Group,
  domain: VarietyDomain,
  labId: string,
  seed: number,
  texturesToDispose: THREE.Texture[],
  opts?: {
    isSoftwareGl?: boolean;
    maxUpgradedMeshes?: number;
    skipDisposeMaterials?: Set<THREE.Material>;
    upgradeGeometries?: boolean;
  }
): ProceduralVarietyStats {
  const isSw = Boolean(opts?.isSoftwareGl);
  const maxMeshes = opts?.maxUpgradedMeshes ?? 64;
  const upgradeGeos = opts?.upgradeGeometries ?? true;
  const skipMats = opts?.skipDisposeMaterials;
  const matCache = new Map<string, THREE.MeshPhysicalMaterial>();
  const oldMatsToDispose = new Set<THREE.Material>();
  let materialsUpgraded = 0;
  let geometriesUpgraded = 0;
  const texCountBefore = texturesToDispose.length;
  let meshIdx = 0;

  group.traverse((obj) => {
    if (meshIdx >= maxMeshes) return;
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData?.proceduralVarietyApplied) return;
    meshIdx++;

    const isInstanced = obj instanceof THREE.InstancedMesh;
    const mat = obj.material;

    // 1. Upgrade plain untextured MeshStandardMaterial (not vertex-colored, not ShaderMaterial)
    if (
      !Array.isArray(mat) &&
      mat instanceof THREE.MeshStandardMaterial &&
      !mat.map &&
      !mat.normalMap &&
      !mat.vertexColors
    ) {
      const hex = `#${mat.color.getHexString()}`;
      const emHex = mat.emissive ? `#${mat.emissive.getHexString()}` : '#000000';
      const isNeutralWhite = hex.toLowerCase() === '#ffffff';
      const cacheKey = `${hex}|${emHex}|${mat.metalness.toFixed(2)}|${mat.roughness.toFixed(2)}|${mat.opacity.toFixed(2)}|${mat.emissiveIntensity.toFixed(2)}|${mat.side}|${isInstanced ? 'inst' : 'std'}`;

      let nextMat = matCache.get(cacheKey);
      if (!nextMat) {
        const partSeed = hashVarietySeed(domain, labId, seed, cacheKey, materialsUpgraded);
        const hint =
          mat.metalness > 0.65
            ? `${labId} brushed alloy metal`
            : mat.opacity < 0.85
            ? `${labId} optical crystal glass`
            : mat.roughness > 0.78
            ? `${labId} weathered stone mineral ceramic`
            : `${labId} anodized composite polymer`;
        // Keep instanced-color white bases subtle so per-instance tinting stays faithful
        const baseHex = isInstanced && isNeutralWhite ? '#e2e8f0' : hex;
        nextMat = buildUniqueProceduralMaterial(hint, baseHex, partSeed, texturesToDispose, {
          metalness: mat.metalness,
          roughness: mat.roughness,
          emissiveHex: emHex,
          emissiveIntensity: mat.emissiveIntensity,
          opacity: mat.opacity,
          clearcoat: mat.metalness > 0.55 || mat.roughness < 0.35 ? 0.28 : 0.08,
          iridescence: domain === 'quantum' && mat.metalness > 0.35 ? 0.26 : 0,
          doubleSided: mat.side === THREE.DoubleSide,
          isSoftwareGl: isSw,
          size: isSw ? 64 : 96,
        });
        matCache.set(cacheKey, nextMat);
      }

      const oldMat = mat;
      obj.material = nextMat;
      if ((skipMats ? !skipMats.has(oldMat) : true) && !oldMat.userData?.sharedKeepAlive) {
        oldMatsToDispose.add(oldMat);
      }
      materialsUpgraded++;
    }

    // 2. Upgrade static rigid primitive geometries to exact-bounds bespoke procedural meshes
    if (
      upgradeGeos &&
      !isInstanced &&
      !obj.userData?.dynamicGeometry &&
      !obj.geometry?.attributes?.color
    ) {
      const primKind = classifyGeometryKind(obj.geometry);
      if (primKind) {
        const oldGeo = obj.geometry;
        oldGeo.computeBoundingBox();
        const targetBox = oldGeo.boundingBox?.clone();
        if (targetBox && !targetBox.isEmpty()) {
          const size = new THREE.Vector3();
          targetBox.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z);
          const minDim = Math.min(size.x, size.y, size.z);
          // Skip paper-thin sheets/lines/planes (aspect ratio > 18:1)
          if (maxDim > 0.03 && minDim > 0.008 && maxDim / minDim < 18) {
            const gSeed = hashVarietySeed(domain, labId, seed, obj.name || primKind, meshIdx);
            const isSmall = maxDim < 0.22;
            const spec = buildProceduralPrimitiveVariantSpec(
              primKind,
              gSeed,
              [size.x, size.y, size.z],
              isSmall || primKind === 'cylinder'
            );
            const newGeo = buildThreeGeometryFromSpec(spec);
            fitGeometryToBounds(newGeo, targetBox);
            obj.geometry = newGeo;
            oldGeo.dispose();
            geometriesUpgraded++;
          }
        }
      }
    }

    obj.userData.proceduralVarietyApplied = true;
  });

  oldMatsToDispose.forEach((m) => m.dispose());

  const stageProfile = resolveLabStageMaterialProfile(labId, domain, seed);
  return {
    materialsUpgraded,
    geometriesUpgraded,
    texturesCreated: texturesToDispose.length - texCountBefore,
    seed,
    stageSignature: `${stageProfile.pattern}@${stageProfile.palette[0]}`,
  };
}
