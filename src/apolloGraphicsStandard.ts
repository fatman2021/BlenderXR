/**
 * Apollo/Domain 1985 Minimum Graphics Standard & Modern AAA Production Target Spec.
 * Pure, DOM-free domain module used by the Three.js PBR scene builder,
 * progressive path tracer, diagnostics, and Multimedia / Raytracer controls.
 */

export type GraphicsQualityStandardId =
  | 'aaa_production'
  | 'apollo_dn660a'
  | 'apollo_dn560'
  | 'apollo_dn550'
  | 'apollo_dn330';

export interface ApolloWorkstationSpec {
  model: 'DN330' | 'DN550' | 'DN560' | 'DN660A';
  cpu: string;
  clockMhz: number;
  graphicsSubsystem: string;
  maxRamMb: number;
  colorMode: 'monochrome' | 'color';
  fillRateMpxPerSec: number;
  resolutionPx: [number, number];
  role1985: string;
  tokenRingMbps: number;
  osName: string;
}

export const APOLLO_1985_WORKSTATIONS: readonly ApolloWorkstationSpec[] = [
  {
    model: 'DN550',
    cpu: 'Motorola 68010',
    clockMhz: 10,
    graphicsSubsystem: 'VME 600 Graphics',
    maxRamMb: 3,
    colorMode: 'color',
    fillRateMpxPerSec: 25,
    resolutionPx: [1024, 800],
    role1985: 'Mid-range color workstation for 2D/3D engineering graphics',
    tokenRingMbps: 12,
    osName: 'Aegis OS',
  },
  {
    model: 'DN560',
    cpu: 'Motorola 68020',
    clockMhz: 12,
    graphicsSubsystem: 'VME 600 Graphics',
    maxRamMb: 3,
    colorMode: 'color',
    fillRateMpxPerSec: 25,
    resolutionPx: [1024, 800],
    role1985: 'Upgraded 32-bit color workstation with faster FP math for 3D modeling',
    tokenRingMbps: 12,
    osName: 'Aegis OS',
  },
  {
    model: 'DN660A',
    cpu: 'Bit-slice / 32-bit proprietary',
    clockMhz: 16,
    graphicsSubsystem: 'High-resolution color bit-mapped',
    maxRamMb: 16,
    colorMode: 'color',
    fillRateMpxPerSec: 25,
    resolutionPx: [1024, 1024],
    role1985: 'Flagship graphics node for complex VLSI and 3D rendering',
    tokenRingMbps: 12,
    osName: 'Aegis OS',
  },
  {
    model: 'DN330',
    cpu: 'Motorola 68010',
    clockMhz: 10,
    graphicsSubsystem: 'Monochrome bit-mapped',
    maxRamMb: 3,
    colorMode: 'monochrome',
    fillRateMpxPerSec: 4,
    resolutionPx: [1024, 800],
    role1985: 'Entry-level networked node pooled into background render clusters',
    tokenRingMbps: 12,
    osName: 'Aegis OS',
  },
] as const;

export const QUEST_1985_DEMO_META = {
  title: "Quest: A Long Ray's Journey Into Light",
  year: '1985/1986',
  siggraphIssue: 'SIGGRAPH Video Review #21',
  creators: ['James Arvo', 'Michael Sciulli', 'David White'],
  nodeCountMin: 100,
  nodeCountMax: 108,
  renderWeeks: 7,
  cpuHours: 52000,
  cadDemo: 'Romulus-D (Shape Data / Evans & Sutherland, 1985)',
  network: '12 Mbit/s Apollo DOMAIN Token Ring · Aegis OS',
} as const;

export interface GraphicsQualityProfile {
  id: GraphicsQualityStandardId;
  label: string;
  tier: 'target_aaa' | 'minimum_apollo_1985';
  textureSize: number;
  skyWidth: number;
  skyHeight: number;
  enableNormalMaps: boolean;
  enableRoughnessMaps: boolean;
  enablePhysicalMaterials: boolean;
  enableSoftboxLights: boolean;
  enableContactShadows: boolean;
  enableRimLight: boolean;
  enableBloomComposer: boolean;
  shadowMapSize: number;
  waterSegments: number;
  geometryDetailScale: number;
  monochrome: boolean;
  exposureBoost: number;
  description: string;
}

export const GRAPHICS_QUALITY_PROFILES: Record<GraphicsQualityStandardId, GraphicsQualityProfile> = {
  aaa_production: {
    id: 'aaa_production',
    label: 'Target: Modern AAA / Production PBR',
    tier: 'target_aaa',
    textureSize: 512,
    skyWidth: 1024,
    skyHeight: 512,
    enableNormalMaps: true,
    enableRoughnessMaps: true,
    enablePhysicalMaterials: true,
    enableSoftboxLights: true,
    enableContactShadows: true,
    enableRimLight: true,
    enableBloomComposer: true,
    shadowMapSize: 2048,
    waterSegments: 96,
    geometryDetailScale: 1.5,
    monochrome: false,
    exposureBoost: 1.0,
    description:
      'High-res 512px PBR maps (albedo, tangent normal, roughness), optical water/glass Fresnel & refraction, 1024px atmospheric scattering sky, 3-point + softbox lighting, contact shadows, and HDR bloom.',
  },
  apollo_dn660a: {
    id: 'apollo_dn660a',
    label: 'Min: Apollo DN660A (16 MB High-Res Color)',
    tier: 'minimum_apollo_1985',
    textureSize: 256,
    skyWidth: 512,
    skyHeight: 256,
    enableNormalMaps: true,
    enableRoughnessMaps: false,
    enablePhysicalMaterials: true,
    enableSoftboxLights: false,
    enableContactShadows: true,
    enableRimLight: true,
    enableBloomComposer: false,
    shadowMapSize: 1024,
    waterSegments: 48,
    geometryDetailScale: 1.0,
    monochrome: false,
    exposureBoost: 1.0,
    description:
      '1985 flagship bit-slice color node (1024×1024, 25 Mpx/s fill) baseline supporting Quest ray-traced water reflections and glass refraction.',
  },
  apollo_dn560: {
    id: 'apollo_dn560',
    label: 'Min: Apollo DN560 (68020 · VME 600)',
    tier: 'minimum_apollo_1985',
    textureSize: 256,
    skyWidth: 512,
    skyHeight: 256,
    enableNormalMaps: false,
    enableRoughnessMaps: false,
    enablePhysicalMaterials: false,
    enableSoftboxLights: false,
    enableContactShadows: true,
    enableRimLight: false,
    enableBloomComposer: false,
    shadowMapSize: 1024,
    waterSegments: 32,
    geometryDetailScale: 0.85,
    monochrome: false,
    exposureBoost: 0.98,
    description:
      '1985 32-bit 12 MHz color workstation baseline with software depth buffering and Gouraud/Phong shaded 3D CAD geometry.',
  },
  apollo_dn550: {
    id: 'apollo_dn550',
    label: 'Min: Apollo DN550 (68010 · VME 600)',
    tier: 'minimum_apollo_1985',
    textureSize: 128,
    skyWidth: 256,
    skyHeight: 128,
    enableNormalMaps: false,
    enableRoughnessMaps: false,
    enablePhysicalMaterials: false,
    enableSoftboxLights: false,
    enableContactShadows: false,
    enableRimLight: false,
    enableBloomComposer: false,
    shadowMapSize: 512,
    waterSegments: 24,
    geometryDetailScale: 0.75,
    monochrome: false,
    exposureBoost: 0.95,
    description:
      '1985 mid-range 10 MHz color engineering baseline (3 MB RAM, VME 600).',
  },
  apollo_dn330: {
    id: 'apollo_dn330',
    label: 'Min: Apollo DN330 (Monochrome Node)',
    tier: 'minimum_apollo_1985',
    textureSize: 128,
    skyWidth: 256,
    skyHeight: 128,
    enableNormalMaps: false,
    enableRoughnessMaps: false,
    enablePhysicalMaterials: false,
    enableSoftboxLights: false,
    enableContactShadows: false,
    enableRimLight: false,
    enableBloomComposer: false,
    shadowMapSize: 512,
    waterSegments: 20,
    geometryDetailScale: 0.75,
    monochrome: true,
    exposureBoost: 1.02,
    description:
      '1985 monochrome bit-mapped cluster node pooled across 12 Mbit/s Token Ring for background ray tracing.',
  },
};

export interface DistributedTileAssignment {
  tileIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  nodeModel: ApolloWorkstationSpec['model'];
  nodeId: string;
}

/**
 * Computes deterministic Apollo DOMAIN Token Ring tile distribution across a render farm
 * of DN660A / DN560 / DN550 / DN330 nodes (modeled on the 100–108 node Quest render farm).
 */
export function distributeRenderTilesAcrossApolloFarm(
  frameWidth: number,
  frameHeight: number,
  tileSize = 64,
  nodeCount = 104
): DistributedTileAssignment[] {
  const safeW = Math.max(1, Math.round(frameWidth));
  const safeH = Math.max(1, Math.round(frameHeight));
  const safeTile = Math.max(16, Math.round(tileSize));
  const clampedNodes = Math.max(1, Math.min(256, Math.round(nodeCount)));

  const tiles: DistributedTileAssignment[] = [];
  let tileIndex = 0;
  for (let y = 0; y < safeH; y += safeTile) {
    for (let x = 0; x < safeW; x += safeTile) {
      const nodeIdx = tileIndex % clampedNodes;
      const spec = APOLLO_1985_WORKSTATIONS[nodeIdx % APOLLO_1985_WORKSTATIONS.length];
      tiles.push({
        tileIndex,
        x,
        y,
        width: Math.min(safeTile, safeW - x),
        height: Math.min(safeTile, safeH - y),
        nodeModel: spec.model,
        nodeId: `domain-${spec.model.toLowerCase()}-${String(nodeIdx + 1).padStart(3, '0')}`,
      });
      tileIndex++;
    }
  }
  return tiles;
}

/**
 * Pure dielectric physics: Schlick Fresnel reflectance for air-to-dielectric interface.
 */
export function schlickFresnel(cosTheta: number, ior = 1.5): number {
  const c = Math.max(0, Math.min(1, cosTheta));
  const r0Raw = (1 - ior) / (1 + ior);
  const r0 = r0Raw * r0Raw;
  return r0 + (1 - r0) * Math.pow(1 - c, 5);
}

/**
 * Pure Snell's law refraction vector helper; returns null on total internal reflection.
 */
export function refractRay(
  incident: [number, number, number],
  normal: [number, number, number],
  eta: number
): [number, number, number] | null {
  const dotIN = incident[0] * normal[0] + incident[1] * normal[1] + incident[2] * normal[2];
  const k = 1.0 - eta * eta * (1.0 - dotIN * dotIN);
  if (k < 0.0) return null; // Total internal reflection
  const sqrtK = Math.sqrt(k);
  const factor = eta * dotIN + sqrtK;
  const rx = eta * incident[0] - factor * normal[0];
  const ry = eta * incident[1] - factor * normal[1];
  const rz = eta * incident[2] - factor * normal[2];
  const len = Math.hypot(rx, ry, rz) || 1;
  return [rx / len, ry / len, rz / len];
}

/**
 * Pure height-field to tangent-space normal map builder (Sobel filter).
 * Produces an RGBA Uint8Array encoded in standard linear OpenGL normal space.
 */
export function buildTangentNormalFromHeight(
  heightField: Float32Array,
  width: number,
  height: number,
  strength = 2.0
): Uint8Array {
  const out = new Uint8Array(width * height * 4);
  const sample = (x: number, y: number): number => {
    const wx = ((x % width) + width) % width;
    const wy = ((y % height) + height) % height;
    return heightField[wy * width + wx] ?? 0;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      const idx = (y * width + x) * 4;
      out[idx] = Math.max(0, Math.min(255, Math.round((-dx * invLen * 0.5 + 0.5) * 255)));
      out[idx + 1] = Math.max(0, Math.min(255, Math.round((-dy * invLen * 0.5 + 0.5) * 255)));
      out[idx + 2] = Math.max(0, Math.min(255, Math.round((dz * invLen * 0.5 + 0.5) * 255)));
      out[idx + 3] = 255;
    }
  }
  return out;
}

/**
 * Pure benchmark summary comparing the 1985 Apollo minimum against the Modern AAA target.
 */
export function resolveGraphicsProfile(id?: GraphicsQualityStandardId | string): GraphicsQualityProfile {
  if (id && id in GRAPHICS_QUALITY_PROFILES) {
    return GRAPHICS_QUALITY_PROFILES[id as GraphicsQualityStandardId];
  }
  return GRAPHICS_QUALITY_PROFILES.aaa_production;
}
