import * as THREE from 'three';
import {
  buildWineVolumeShaderDefinition,
  FLUID_PRESETS,
  type FluidBoundaryMode,
  type FluidDisplayQuality,
  type FluidPresetId,
} from './fluidSimulationEngine';

export type ObjectFluidRole = 'none' | 'domain' | 'fluid' | 'obstacle';

export interface ObjectFluidDomainConfig {
  preset: FluidPresetId;
  realWorldSizeM: number; // 0.05..2.0 m (default 0.1 m)
  startFrame: number; // usually 0 or 1
  endFrame: number; // 24..120 (e.g. 2s at 24fps = 48f)
  fps: number; // 12..60 (default 24)
  boundaryMode: FluidBoundaryMode;
  smoothing: number; // 0..3 (default 1.5)
  particleFactor: number; // 0..0.2 (default 0.04)
  displayQuality: FluidDisplayQuality; // 'preview' | 'final'
  absorptionDensity: number; // 0.5..32 (default 18.0 for wine)
  autoPlayLoop: boolean;
}

export const DEFAULT_DOMAIN_CONFIG: ObjectFluidDomainConfig = {
  preset: 'water',
  realWorldSizeM: 0.1,
  startFrame: 0,
  endFrame: 48,
  fps: 24,
  boundaryMode: 'partial_slip',
  smoothing: 1.5,
  particleFactor: 0.04,
  displayQuality: 'preview',
  absorptionDensity: 1.4,
  autoPlayLoop: false,
};

export interface GenericFluidParticle {
  x: number;
  y: number;
  z: number;
  r: number;
}

export interface GenericFluidBakedFrame {
  frame: number;
  vertexOffsets: Float32Array; // dx, dy, dz per vertex of the user's fluid mesh (local space)
  particles: GenericFluidParticle[]; // world-space splash droplets inside domain box
  sloshAngleZ: number;
  peakLocalY: number;
}

export interface GenericFluidBakeSummary {
  frameCount: number;
  vertexCount: number;
  maxParticles: number;
  estimatedMb: number;
  domainObjectName: string;
  fluidObjectName: string;
  obstacleObjectName: string;
}

export function normalizeDomainConfig(
  patch: Partial<ObjectFluidDomainConfig>,
  base: ObjectFluidDomainConfig = DEFAULT_DOMAIN_CONFIG
): ObjectFluidDomainConfig {
  const next: ObjectFluidDomainConfig = { ...base, ...patch };
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  next.realWorldSizeM = clamp(Number.isFinite(next.realWorldSizeM) ? next.realWorldSizeM : 0.1, 0.05, 5.0);
  next.fps = Math.round(clamp(Number.isFinite(next.fps) ? next.fps : 24, 12, 60));
  next.startFrame = Math.round(clamp(Number.isFinite(next.startFrame) ? next.startFrame : 0, 0, 240));
  next.endFrame = Math.round(
    clamp(Number.isFinite(next.endFrame) ? next.endFrame : 48, next.startFrame + 6, 240)
  );
  next.smoothing = clamp(Number.isFinite(next.smoothing) ? next.smoothing : 1.5, 0, 3);
  next.particleFactor = clamp(Number.isFinite(next.particleFactor) ? next.particleFactor : 0.04, 0, 0.25);
  next.absorptionDensity = clamp(Number.isFinite(next.absorptionDensity) ? next.absorptionDensity : 1.4, 0.2, 35);
  return next;
}

export function getBoundaryDamping(mode: FluidBoundaryMode): number {
  switch (mode) {
    case 'no_slip':
      return 1.38;
    case 'free_slip':
      return 0.62;
    case 'partial_slip':
    default:
      return 1.0;
  }
}

export function estimateFluidBakeMb(cfg: ObjectFluidDomainConfig, vertexCount: number): number {
  const frames = Math.max(1, cfg.endFrame - cfg.startFrame + 1);
  const qualityMult = cfg.displayQuality === 'final' ? 1.0 : 0.35;
  const mb = frames * (0.45 + vertexCount * 0.0004) * qualityMult;
  return Math.round(mb * 10) / 10;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Pure simulation solver operating directly on ANY user-created fluid mesh's rest vertex positions
 * inside ANY user-defined Domain Box, driven by an Obstacle object's sampled rotation trajectory.
 */
export function bakeGenericFluidSimulation(opts: {
  restPositions: Float32Array;
  domainCenter: THREE.Vector3;
  domainHalfExtents: THREE.Vector3;
  fluidWorldOrigin: THREE.Vector3;
  obstacleRotZByFrame: (frame: number) => number;
  config: ObjectFluidDomainConfig;
}): { frames: GenericFluidBakedFrame[]; maxParticles: number } {
  const cfg = normalizeDomainConfig(opts.config);
  const preset = FLUID_PRESETS[cfg.preset] ?? FLUID_PRESETS.water;
  const vertCount = Math.floor(opts.restPositions.length / 3);

  // Measure rest height bounds of the user's fluid geometry in local space
  let minY = Infinity;
  let maxY = -Infinity;
  let maxR = 0.01;
  for (let i = 0; i < vertCount; i++) {
    const x = opts.restPositions[i * 3];
    const y = opts.restPositions[i * 3 + 1];
    const z = opts.restPositions[i * 3 + 2];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    const r = Math.hypot(x, z);
    if (r > maxR) maxR = r;
  }
  const heightSpan = Math.max(0.02, maxY - minY);

  const dt = 1 / cfg.fps;
  const boundaryDamp = getBoundaryDamping(cfg.boundaryMode);
  const gScale = 9.81 * (0.12 / Math.max(0.05, cfg.realWorldSizeM));
  const omegaSq = Math.max(12, Math.min(160, gScale / Math.max(0.04, maxR * 2.1)));
  const damping = preset.damping * boundaryDamp * (0.6 + cfg.smoothing * 0.25);

  let sloshAngle = 0;
  let sloshVel = 0;
  let activeParticles: Array<{
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    r: number;
  }> = [];

  const frames: GenericFluidBakedFrame[] = [];
  let maxParticles = 0;
  const smoothScale = cfg.displayQuality === 'final' ? 1.0 : 0.72;
  const maxAllowedParticles = cfg.displayQuality === 'final' ? 84 : 36;

  for (let f = cfg.startFrame; f <= cfg.endFrame; f++) {
    const rotPrev = opts.obstacleRotZByFrame(Math.max(cfg.startFrame, f - 1));
    const rotCurr = opts.obstacleRotZByFrame(f);
    const rotNext = opts.obstacleRotZByFrame(Math.min(cfg.endFrame, f + 1));
    const angVel = (rotNext - rotPrev) / (2 * dt);
    const angAcc = (rotNext - 2 * rotCurr + rotPrev) / (dt * dt);

    // Couple obstacle acceleration into fluid slosh angle
    const forcing = Math.max(-45, Math.min(45, -angAcc * 0.45 - rotCurr * 22.0));
    const subSteps = 3;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const acc = forcing - omegaSq * 0.55 * sloshAngle - 2 * damping * Math.sqrt(omegaSq) * sloshVel;
      sloshVel += acc * subDt;
      sloshAngle = Math.max(-0.78, Math.min(0.78, sloshAngle + sloshVel * subDt));
    }

    const energy = Math.abs(sloshVel) * 0.22 + Math.abs(sloshAngle) * 1.1;
    const crownAmp = Math.min(heightSpan * 0.28, energy * 0.04 * (0.6 + preset.splashGain * 0.4)) * smoothScale;
    const wavePhase = f * 0.42;

    // Displace user's fluid mesh vertices according to height ratio & slosh tilt
    const offsets = new Float32Array(vertCount * 3);
    let peakLocalY = maxY;
    for (let i = 0; i < vertCount; i++) {
      const vx = opts.restPositions[i * 3];
      const vy = opts.restPositions[i * 3 + 1];
      const vz = opts.restPositions[i * 3 + 2];
      const hNorm = Math.max(0, Math.min(1, (vy - minY) / heightSpan));
      const theta = Math.atan2(vz, vx);
      const lift = vx * Math.sin(sloshAngle) * Math.pow(hNorm, 1.3);
      const ripple =
        crownAmp *
        Math.pow(hNorm, 1.8) *
        (0.55 * Math.sin(theta * 2 + wavePhase) + 0.35 * Math.cos(theta * 3 - wavePhase * 1.25));
      const dy = lift + ripple;
      const radialPush = hNorm * Math.sin(sloshAngle) * 0.04 * maxR;
      offsets[i * 3] = radialPush;
      offsets[i * 3 + 1] = dy;
      offsets[i * 3 + 2] = 0;
      if (vy + dy > peakLocalY) peakLocalY = vy + dy;
    }

    // Spawn airborne splash particles inside user's Domain bounding box
    const spawnCount = Math.round(
      Math.max(0, Math.min(12, cfg.particleFactor * 110 * preset.splashGain * Math.max(0, energy - 0.1)))
    );
    const crestSign = sloshAngle >= 0 ? 1 : -1;
    for (let p = 0; p < spawnCount && activeParticles.length < maxAllowedParticles; p++) {
      const seed = f * 97 + p * 31 + 11;
      const angle = (seededRand(seed) - 0.5) * 1.3;
      const rEdge = maxR * (0.65 + seededRand(seed + 1) * 0.35);
      const px = opts.fluidWorldOrigin.x + crestSign * rEdge * Math.cos(angle * 0.6);
      const py = opts.fluidWorldOrigin.y + maxY + Math.max(0, Math.abs(sloshAngle) * maxR * 0.55);
      const pz = opts.fluidWorldOrigin.z + rEdge * Math.sin(angle);
      const spd = 0.28 + seededRand(seed + 2) * 0.65 * preset.splashGain + Math.abs(angVel) * 0.05;
      activeParticles.push({
        x: px,
        y: py,
        z: pz,
        vx: crestSign * spd * (0.28 + seededRand(seed + 3) * 0.38),
        vy: spd * (0.95 + seededRand(seed + 4) * 0.65),
        vz: (seededRand(seed + 5) - 0.5) * spd * 0.48,
        r: Math.max(0.004, maxR * (0.045 + seededRand(seed + 6) * 0.05)),
      });
    }

    // Integrate particles clamped inside user's Domain Box
    const nextParticles: typeof activeParticles = [];
    const domMinX = opts.domainCenter.x - opts.domainHalfExtents.x;
    const domMaxX = opts.domainCenter.x + opts.domainHalfExtents.x;
    const domMinY = opts.domainCenter.y - opts.domainHalfExtents.y;
    const domMaxY = opts.domainCenter.y + opts.domainHalfExtents.y;
    const domMinZ = opts.domainCenter.z - opts.domainHalfExtents.z;
    const domMaxZ = opts.domainCenter.z + opts.domainHalfExtents.z;
    for (const pt of activeParticles) {
      pt.vy -= 4.2 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      if (
        pt.x >= domMinX && pt.x <= domMaxX &&
        pt.y >= domMinY && pt.y <= domMaxY &&
        pt.z >= domMinZ && pt.z <= domMaxZ
      ) {
        nextParticles.push(pt);
      }
    }
    activeParticles = nextParticles;
    if (activeParticles.length > maxParticles) maxParticles = activeParticles.length;

    frames.push({
      frame: f,
      vertexOffsets: offsets,
      particles: activeParticles.map((pt) => ({ x: pt.x, y: pt.y, z: pt.z, r: pt.r })),
      sloshAngleZ: sloshAngle,
      peakLocalY,
    });
  }

  return { frames, maxParticles };
}

/**
 * Helper to create a physical/volumetric shader material matching Blender Chapter 8 & 9 shaders
 * directly on ANY user-selected object.
 */
export type EditorShaderType = 'principled' | 'glass' | 'emission' | 'volume_liquid';

export function buildEditorMaterialFromShader(
  shaderType: EditorShaderType,
  opts: {
    baseColorHex?: string;
    roughness?: number;
    metallic?: number;
    ior?: number;
    alpha?: number;
    emissionColorHex?: string;
    emissionStrength?: number;
    volumeColorHex?: string;
    volumeDensity?: number;
  }
): THREE.Material {
  const baseHex = opts.baseColorHex ?? '#f7f7f9';
  const ior = Math.max(1.0, Math.min(2.5, opts.ior ?? 1.45));
  const rough = Math.max(0, Math.min(1, opts.roughness ?? 0.04));

  if (shaderType === 'glass') {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(baseHex),
      metalness: 0.0,
      roughness: rough,
      transmission: 0.94,
      transparent: true,
      opacity: Math.max(0.2, opts.alpha ?? 0.96),
      ior,
      thickness: 0.08,
      envMapIntensity: 0.58,
      side: THREE.DoubleSide,
    });
  }

  if (shaderType === 'emission') {
    const emitCol = new THREE.Color(opts.emissionColorHex ?? '#ffffff');
    const strength = Math.max(0, opts.emissionStrength ?? 6.0);
    return new THREE.MeshStandardMaterial({
      color: emitCol,
      emissive: emitCol,
      emissiveIntensity: strength,
      roughness: 0.25,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
  }

  if (shaderType === 'volume_liquid') {
    const volColor = opts.volumeColorHex ?? '#9e103d';
    const density = Math.max(0.2, opts.volumeDensity ?? 18.0);
    const def = buildWineVolumeShaderDefinition({
      id: 'red_wine',
      label: 'Custom Volume Liquid',
      ior,
      absorptionColorHex: volColor,
      surfaceTintHex: '#fff5f8',
      density,
      viscosity: 0.002,
      damping: 0.08,
      splashGain: 1.0,
    });
    const mat = new THREE.ShaderMaterial({
      name: 'EditorVolumeAbsorptionMaterial',
      uniforms: THREE.UniformsUtils.clone(def.uniforms),
      vertexShader: def.vertexShader,
      fragmentShader: def.fragmentShader,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    mat.userData.editorShaderType = 'volume_liquid';
    mat.userData.volumeColorHex = volColor;
    mat.userData.volumeDensity = density;
    mat.userData.ior = ior;
    return mat;
  }

  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(baseHex),
    roughness: Math.max(0, Math.min(1, opts.roughness ?? 0.35)),
    metalness: Math.max(0, Math.min(1, opts.metallic ?? 0.1)),
    emissive: new THREE.Color(opts.emissionColorHex ?? '#000000'),
    emissiveIntensity: Math.max(0, opts.emissionStrength ?? 0),
    ior,
    transparent: (opts.alpha ?? 1) < 0.99,
    opacity: opts.alpha ?? 1,
  });
}
