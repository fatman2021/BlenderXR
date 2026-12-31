/**
 * Pure Systemic Physics & Chemistry Model for the WebXR Viewport Stage.
 * Zero DOM or Three.js dependencies so all physical field calculations,
 * thermal/conductivity estimates, particle intensities, and monitor readouts
 * are deterministic and unit-testable.
 */

import type { PhysicsWeatherMode } from './physicsPlaygroundEngine';

export interface XrStageChemCounts {
  burning: number;
  electrified: number;
  frozen: number;
  wet: number;
}

export interface XrStagePhysicsInput {
  weatherMode: PhysicsWeatherMode;
  chemistry: XrStageChemCounts;
  activeBodyCount: number;
  dynamicBodyCount: number;
  collisionCount: number;
  totalKineticEnergyJ: number;
  gravityY: number;
  timeOfDay?: number;
  realityMode: string;
  environmentName: string;
}

export interface XrStageParticlePlan {
  rainIntensity: number; // 0 .. 1
  emberIntensity: number; // 0 .. 1
  lightningIntensity: number; // 0 .. 1
  frostIntensity: number; // 0 .. 1
  pulseFreqHz: number;
  ringColorHex: string;
  accentColorHex: string;
  surfaceFrictionMult: number;
  conductivityRangeMult: number;
  estimatedTempC: number;
  estimatedFieldKv: number;
}

export interface XrStageMonitorSnapshot {
  leftTitle: string;
  leftLine1: string;
  leftLine2: string;
  leftLine3: string;
  leftAccentHex: string;
  rightTitle: string;
  rightLine1: string;
  rightLine2: string;
  rightLine3: string;
  rightAccentHex: string;
  chemSummaryText: string;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

export function computeXrStageParticlePlan(input: XrStagePhysicsInput): XrStageParticlePlan {
  const { weatherMode, chemistry, totalKineticEnergyJ } = input;
  const burning = Math.max(0, chemistry.burning | 0);
  const electrified = Math.max(0, chemistry.electrified | 0);
  const frozen = Math.max(0, chemistry.frozen | 0);
  const wet = Math.max(0, chemistry.wet | 0);

  const rainIntensity = weatherMode === 'rain' ? 1.0 : 0.0;
  const emberIntensity = burning > 0 ? clamp01(0.35 + burning * 0.12) : 0.0;
  const lightningIntensity =
    electrified > 0
      ? clamp01((weatherMode === 'rain' ? 0.58 : 0.35) + electrified * 0.11)
      : 0.0;
  const frostIntensity = frozen > 0 ? clamp01(0.38 + frozen * 0.1) : 0.0;

  const surfaceFrictionMult = frozen > 0 ? 0.08 : weatherMode === 'rain' ? 0.45 : 1.0;
  const conductivityRangeMult = weatherMode === 'rain' ? 1.65 : wet > 0 ? 1.25 : 1.0;

  // Systemic thermal estimate across active WebXR stage volume
  const ambientC = weatherMode === 'rain' ? 14 : 21;
  const estimatedTempC = Math.round((ambientC + burning * 42 - frozen * 9.5) * 10) / 10;
  const estimatedFieldKv =
    Math.round((electrified * (weatherMode === 'rain' ? 18.5 : 11.2)) * 10) / 10;

  const keBoost = clamp01(Math.max(0, totalKineticEnergyJ) / 120) * 1.6;
  const pulseFreqHz = Math.round((1.8 + keBoost + emberIntensity * 1.1 + lightningIntensity * 2.0) * 100) / 100;

  // Dominant stage field color prioritizes active elemental hazard -> weather -> nominal AR cyan
  let ringColorHex = '#38bdf8';
  let accentColorHex = '#34d399';
  if (lightningIntensity > 0) {
    ringColorHex = '#a78bfa';
    accentColorHex = '#38bdf8';
  } else if (emberIntensity > 0) {
    ringColorHex = '#f97316';
    accentColorHex = '#fbbf24';
  } else if (frostIntensity > 0) {
    ringColorHex = '#7dd3fc';
    accentColorHex = '#bae6fd';
  } else if (rainIntensity > 0) {
    ringColorHex = '#0ea5e9';
    accentColorHex = '#38bdf8';
  }

  return {
    rainIntensity,
    emberIntensity,
    lightningIntensity,
    frostIntensity,
    pulseFreqHz,
    ringColorHex,
    accentColorHex,
    surfaceFrictionMult,
    conductivityRangeMult,
    estimatedTempC,
    estimatedFieldKv,
  };
}

export function buildXrStageMonitorSnapshot(input: XrStagePhysicsInput): XrStageMonitorSnapshot {
  const plan = computeXrStageParticlePlan(input);
  const ke = Number.isFinite(input.totalKineticEnergyJ) ? Math.max(0, input.totalKineticEnergyJ) : 0;
  const g = Number.isFinite(input.gravityY) ? input.gravityY : -9.81;
  const weatherLabel = input.weatherMode === 'rain' ? 'RAIN (0.45x μ · 1.65x arc)' : 'CLEAR (nominal μ)';

  const chemSummaryText =
    `Weather: ${input.weatherMode.toUpperCase()} · Temp ${plan.estimatedTempC.toFixed(1)}°C` +
    (plan.estimatedFieldKv > 0 ? ` · ${plan.estimatedFieldKv.toFixed(1)} kV` : '') +
    ` | Burn:${input.chemistry.burning} Shock:${input.chemistry.electrified} Ice:${input.chemistry.frozen} Wet:${input.chemistry.wet}`;

  return {
    leftTitle: 'WEBXR PHYSICS STAGE',
    leftLine1: `Bodies: ${input.activeBodyCount} (${input.dynamicBodyCount} dyn) · Coll: ${input.collisionCount}`,
    leftLine2: `KE: ${ke.toFixed(1)} J · g: ${g.toFixed(2)} m/s²`,
    leftLine3: `Field: ${plan.surfaceFrictionMult.toFixed(2)}x μ · Arc ${plan.conductivityRangeMult.toFixed(2)}x`,
    leftAccentHex: plan.ringColorHex,
    rightTitle: 'XR STAGE & CHEMISTRY',
    rightLine1: `${input.realityMode.toUpperCase()} · ${(input.environmentName || 'Studio Stage').slice(0, 18)}`,
    rightLine2: `Sky: ${weatherLabel.slice(0, 26)}`,
    rightLine3: `B:${input.chemistry.burning} S:${input.chemistry.electrified} I:${input.chemistry.frozen} W:${input.chemistry.wet} · ${plan.estimatedTempC.toFixed(0)}°C`,
    rightAccentHex: plan.accentColorHex,
    chemSummaryText,
  };
}

export const XR_STAGE_CLI_HINT_TEXT =
  'WEBXR STAGE CLI: XR AR | XR VR | XR MIXED | XR USER | XR BLENDER | XR ENV <0-3> | XR RAIN | XR CLEAR | XR FIRE | XR LIGHTNING | XR WIND | XR FROST | XR RESET';

export type CliXrAction =
  | { kind: 'help' }
  | { kind: 'reality'; mode: 'ar' | 'vr' | 'xr' }
  | { kind: 'control_mode'; mode: 'Blender' | 'User' | 'Navigation' | 'Hands' | 'PointerLock' | 'Editor' }
  | { kind: 'switch_env'; index: number }
  | { kind: 'weather'; mode: 'clear' | 'rain' }
  | { kind: 'element'; element: 'fire' | 'lightning' | 'wind' | 'frost' }
  | { kind: 'reset_pose' };

export interface CliXrResolution {
  matched: boolean;
  action?: CliXrAction;
  label?: string;
}

export function resolveCliXrCommand(rawCmd: string): CliXrResolution {
  const upper = rawCmd.trim().toUpperCase().replace(/\s+/g, ' ');
  if (!upper.startsWith('XR')) return { matched: false };

  if (upper === 'XR' || upper === 'XR HELP' || upper === 'XR CLI') {
    return { matched: true, action: { kind: 'help' }, label: 'WebXR Stage CLI Help' };
  }
  if (upper === 'XR AR' || upper === 'XR PASSTHROUGH') {
    return { matched: true, action: { kind: 'reality', mode: 'ar' }, label: 'Reality → AR Passthrough' };
  }
  if (upper === 'XR VR' || upper === 'XR DOME') {
    return { matched: true, action: { kind: 'reality', mode: 'vr' }, label: 'Reality → VR Horizon Dome' };
  }
  if (upper === 'XR MIXED' || upper === 'XR XR' || upper === 'XR STUDIO') {
    return { matched: true, action: { kind: 'reality', mode: 'xr' }, label: 'Reality → Mixed XR Studio' };
  }
  if (upper === 'XR USER' || upper === 'XR WALK') {
    return { matched: true, action: { kind: 'control_mode', mode: 'User' }, label: 'Control Mode → XR User' };
  }
  if (upper === 'XR BLENDER' || upper === 'XR ORBIT') {
    return { matched: true, action: { kind: 'control_mode', mode: 'Blender' }, label: 'Control Mode → Blender Viewport' };
  }
  if (upper === 'XR HANDS') {
    return { matched: true, action: { kind: 'control_mode', mode: 'Hands' }, label: 'Control Mode → XR Hands' };
  }
  if (upper === 'XR RESET' || upper === 'XR POSE') {
    return { matched: true, action: { kind: 'reset_pose' }, label: 'Reset XR Camera Pose' };
  }
  if (upper === 'XR RAIN') {
    return { matched: true, action: { kind: 'weather', mode: 'rain' }, label: 'Weather → Rain (0.45x μ · 1.65x arc)' };
  }
  if (upper === 'XR CLEAR') {
    return { matched: true, action: { kind: 'weather', mode: 'clear' }, label: 'Weather → Clear' };
  }
  if (upper === 'XR FIRE') {
    return { matched: true, action: { kind: 'element', element: 'fire' }, label: 'Element → Fire Plume' };
  }
  if (upper === 'XR LIGHTNING' || upper === 'XR SHOCK') {
    return { matched: true, action: { kind: 'element', element: 'lightning' }, label: 'Element → Lightning Arc' };
  }
  if (upper === 'XR WIND' || upper === 'XR GUST') {
    return { matched: true, action: { kind: 'element', element: 'wind' }, label: 'Element → Wind Gust' };
  }
  if (upper === 'XR FROST' || upper === 'XR ICE') {
    return { matched: true, action: { kind: 'element', element: 'frost' }, label: 'Element → Cryo Frost' };
  }
  const envMatch = upper.match(/^XR ENV (\d+)$/);
  if (envMatch) {
    const idx = parseInt(envMatch[1], 10);
    return { matched: true, action: { kind: 'switch_env', index: idx }, label: `AR Environment #${idx}` };
  }
  return { matched: false };
}

export function buildXrStageScript(input: XrStagePhysicsInput): string {
  const plan = computeXrStageParticlePlan(input);
  const envName = input.environmentName || 'Studio Stage';
  const tod = Number.isFinite(input.timeOfDay) ? (input.timeOfDay as number).toFixed(2) : '0.00';
  return [
    `# Blender XR Studio — System-Wide WebXR Stage & Chemistry Script (Read-Only)`,
    `# Environment: ${envName} | Reality: ${input.realityMode.toUpperCase()} | Time of Day: ${tod}`,
    `# Weather: ${input.weatherMode.toUpperCase()} | Temp: ${plan.estimatedTempC.toFixed(1)}C | Friction: ${plan.surfaceFrictionMult.toFixed(2)}x | Arc Range: ${plan.conductivityRangeMult.toFixed(2)}x`,
    `# Chemistry Counts -> Burn:${input.chemistry.burning} Shock:${input.chemistry.electrified} Ice:${input.chemistry.frozen} Wet:${input.chemistry.wet}`,
    'import bpy',
    '',
    'scene = bpy.context.scene',
    `scene.render.engine = 'CYCLES'`,
    `scene.gravity = (0.0, 0.0, ${input.gravityY.toFixed(2)})`,
    '',
    `# WebXR stage telemetry metadata`,
    `scene["xr_reality_mode"] = "${input.realityMode}"`,
    `scene["xr_environment_name"] = "${envName.replace(/"/g, "'")}"`,
    `scene["xr_weather_mode"] = "${input.weatherMode}"`,
    `scene["xr_surface_friction_mult"] = ${plan.surfaceFrictionMult.toFixed(2)}`,
    `scene["xr_conductivity_range_mult"] = ${plan.conductivityRangeMult.toFixed(2)}`,
    `scene["xr_estimated_temp_c"] = ${plan.estimatedTempC.toFixed(1)}`,
    `scene["xr_field_kv"] = ${plan.estimatedFieldKv.toFixed(1)}`,
    `scene["xr_ring_color_hex"] = "${plan.ringColorHex}"`,
    '',
    `print("WebXR Stage Ready: ${envName} (${input.realityMode.toUpperCase()}, ${input.weatherMode.toUpperCase()}, ${plan.estimatedTempC.toFixed(1)}C)")`,
  ].join('\n');
}

// =============================================================================
// REAL PARTICLE & DIELECTRIC ARC SOLVERS FOR THE WEBXR 3D STAGE
// =============================================================================

export interface XrParticleBuffer {
  count: number;
  pos: Float32Array; // length count * 3
  vel: Float32Array; // length count * 3
  age: Float32Array; // length count
  life: Float32Array; // length count
}

function hash1(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function createXrRainBuffer(count = 220, radius = 1.32, height = 2.15): XrParticleBuffer {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const age = new Float32Array(count);
  const life = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = hash1(i * 3.1 + 1) * Math.PI * 2;
    const r = Math.sqrt(hash1(i * 5.7 + 2)) * radius;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = 0.05 + hash1(i * 7.3 + 3) * height;
    pos[i * 3 + 2] = Math.sin(a) * r;
    vel[i * 3] = (hash1(i * 2.9 + 4) - 0.5) * 0.15;
    vel[i * 3 + 1] = -2.2 - hash1(i * 4.1 + 5) * 1.4;
    vel[i * 3 + 2] = (hash1(i * 6.3 + 6) - 0.5) * 0.15;
    age[i] = 0;
    life[i] = 1.0 + hash1(i * 9.7 + 7) * 1.5;
  }
  return { count, pos, vel, age, life };
}

/** Symplectic Euler ballistic rain integration with gravity, quadratic-style drag, lateral wind & floor splash respawn. */
export function stepXrRainField(
  buf: XrParticleBuffer,
  dt: number,
  gravityY = -9.81,
  windX = 0.25,
  radius = 1.32,
  topY = 2.2,
  seedOffset = 0
): number {
  const h = Math.max(1e-4, Math.min(0.05, dt));
  const drag = 0.62;
  let splashes = 0;
  for (let i = 0; i < buf.count; i++) {
    const o = i * 3;
    const vx = buf.vel[o];
    const vy = buf.vel[o + 1];
    const vz = buf.vel[o + 2];
    const ax = (windX - vx) * drag;
    const ay = gravityY - vy * drag;
    const az = -vz * drag;
    const nvx = vx + ax * h;
    const nvy = Math.max(-9.0, Math.min(3.0, vy + ay * h));
    const nvz = vz + az * h;
    buf.vel[o] = nvx;
    buf.vel[o + 1] = nvy;
    buf.vel[o + 2] = nvz;
    buf.pos[o] += nvx * h;
    buf.pos[o + 1] += nvy * h;
    buf.pos[o + 2] += nvz * h;
    buf.age[i] += h;

    const rDist = Math.hypot(buf.pos[o], buf.pos[o + 2]);
    if (buf.pos[o + 1] <= 0.02 || rDist > radius * 1.25 || buf.pos[o + 1] > topY + 0.6) {
      splashes += buf.pos[o + 1] <= 0.02 ? 1 : 0;
      const seed = i * 19.31 + seedOffset * 13.7 + buf.age[i] * 7.1;
      const a = hash1(seed) * Math.PI * 2;
      const r = Math.sqrt(hash1(seed + 1.3)) * radius;
      buf.pos[o] = Math.cos(a) * r;
      buf.pos[o + 1] = topY - hash1(seed + 2.7) * 0.25;
      buf.pos[o + 2] = Math.sin(a) * r;
      buf.vel[o] = windX * 0.4;
      buf.vel[o + 1] = -0.6 - hash1(seed + 4.1) * 0.8;
      buf.vel[o + 2] = 0;
      buf.age[i] = 0;
    }
  }
  return splashes;
}

export function createXrEmberBuffer(count = 120, radius = 0.85): XrParticleBuffer {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const age = new Float32Array(count);
  const life = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = hash1(i * 4.3 + 9) * Math.PI * 2;
    const r = Math.sqrt(hash1(i * 6.1 + 10)) * radius;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = 0.06 + hash1(i * 2.3 + 11) * 1.75;
    pos[i * 3 + 2] = Math.sin(a) * r;
    vel[i * 3] = (hash1(i * 7.9 + 12) - 0.5) * 0.35;
    vel[i * 3 + 1] = 0.5 + hash1(i * 3.7 + 13) * 0.9;
    vel[i * 3 + 2] = (hash1(i * 8.5 + 14) - 0.5) * 0.35;
    life[i] = 1.1 + hash1(i * 11.3 + 15) * 1.4;
    age[i] = hash1(i * 13.7 + 16) * life[i];
  }
  return { count, pos, vel, age, life };
}

/** Buoyancy-driven thermal combustion plume integration with curl turbulence, drag & finite lifetime. */
export function stepXrThermalPlume(
  buf: XrParticleBuffer,
  dt: number,
  intensity: number,
  windX = 0.15,
  timeSec = 0,
  radius = 0.88
): void {
  const h = Math.max(1e-4, Math.min(0.05, dt));
  const buoy = 1.2 + Math.max(0, intensity) * 2.4;
  const drag = 1.15;
  for (let i = 0; i < buf.count; i++) {
    const o = i * 3;
    const x = buf.pos[o];
    const y = buf.pos[o + 1];
    const z = buf.pos[o + 2];
    const ageFrac = buf.age[i] / Math.max(0.2, buf.life[i]);
    // Divergence-free curl turbulence approximation
    const curlX = Math.sin(y * 3.1 + timeSec * 2.4) * Math.cos(z * 2.7 - timeSec * 1.7);
    const curlZ = Math.sin(x * 2.8 - timeSec * 2.1) * Math.cos(y * 3.3 + timeSec * 1.9);
    const thermalAccel = buoy * Math.max(0.15, 1.0 - ageFrac * 0.65);

    const ax = curlX * 1.1 + (windX - buf.vel[o]) * drag;
    const ay = thermalAccel - buf.vel[o + 1] * drag;
    const az = curlZ * 1.1 - buf.vel[o + 2] * drag;
    buf.vel[o] += ax * h;
    buf.vel[o + 1] += ay * h;
    buf.vel[o + 2] += az * h;
    buf.pos[o] += buf.vel[o] * h;
    buf.pos[o + 1] += buf.vel[o + 1] * h;
    buf.pos[o + 2] += buf.vel[o + 2] * h;
    buf.age[i] += h;

    if (buf.age[i] >= buf.life[i] || buf.pos[o + 1] > 2.35) {
      const seed = i * 17.13 + timeSec * 19.7;
      const a = hash1(seed) * Math.PI * 2;
      const r = Math.sqrt(hash1(seed + 1.1)) * radius;
      buf.pos[o] = Math.cos(a) * r;
      buf.pos[o + 1] = 0.05 + hash1(seed + 2.2) * 0.08;
      buf.pos[o + 2] = Math.sin(a) * r;
      buf.vel[o] = (hash1(seed + 3.3) - 0.5) * 0.25;
      buf.vel[o + 1] = 0.28 + hash1(seed + 4.4) * 0.45;
      buf.vel[o + 2] = (hash1(seed + 5.5) - 0.5) * 0.25;
      buf.age[i] = 0;
    }
  }
}

export function createXrFrostBuffer(count = 110, radius = 1.25): XrParticleBuffer {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const age = new Float32Array(count);
  const life = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = hash1(i * 5.9 + 21) * Math.PI * 2;
    const r = Math.sqrt(hash1(i * 8.3 + 22)) * radius;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = 0.08 + hash1(i * 3.1 + 23) * 1.45;
    pos[i * 3 + 2] = Math.sin(a) * r;
    vel[i * 3] = (hash1(i * 2.1 + 24) - 0.5) * 0.18;
    vel[i * 3 + 1] = -0.18 - hash1(i * 4.7 + 25) * 0.25;
    vel[i * 3 + 2] = (hash1(i * 6.5 + 26) - 0.5) * 0.18;
    life[i] = 2.6 + hash1(i * 7.1 + 27) * 2.0;
    age[i] = hash1(i * 9.3 + 28) * life[i];
  }
  return { count, pos, vel, age, life };
}

/** Cryo ice-crystal settling integration with low terminal velocity, gravity scaling & eddy drift. */
export function stepXrFrostField(
  buf: XrParticleBuffer,
  dt: number,
  gravityY = -9.81,
  timeSec = 0,
  radius = 1.25
): void {
  const h = Math.max(1e-4, Math.min(0.05, dt));
  const drag = 3.2;
  const gEff = gravityY * 0.14;
  for (let i = 0; i < buf.count; i++) {
    const o = i * 3;
    const eddyX = Math.sin(buf.pos[o + 1] * 2.5 + timeSec * 1.2 + i) * 0.32;
    const eddyZ = Math.cos(buf.pos[o] * 2.4 - timeSec * 1.1 + i * 0.7) * 0.32;
    buf.vel[o] += (eddyX - buf.vel[o] * drag) * h;
    buf.vel[o + 1] += (gEff - buf.vel[o + 1] * drag) * h;
    buf.vel[o + 2] += (eddyZ - buf.vel[o + 2] * drag) * h;
    buf.pos[o] += buf.vel[o] * h;
    buf.pos[o + 1] += buf.vel[o + 1] * h;
    buf.pos[o + 2] += buf.vel[o + 2] * h;
    buf.age[i] += h;
    if (buf.pos[o + 1] <= 0.03 || buf.age[i] >= buf.life[i]) {
      const seed = i * 23.7 + timeSec * 11.3;
      const a = hash1(seed) * Math.PI * 2;
      const r = Math.sqrt(hash1(seed + 1.9)) * radius;
      buf.pos[o] = Math.cos(a) * r;
      buf.pos[o + 1] = 1.2 + hash1(seed + 3.1) * 0.45;
      buf.pos[o + 2] = Math.sin(a) * r;
      buf.vel[o] = 0;
      buf.vel[o + 1] = -0.12;
      buf.vel[o + 2] = 0;
      buf.age[i] = 0;
    }
  }
}

/**
 * Generates a real midpoint-displacement dielectric breakdown arc bolt between two 3D points.
 * Returns a Float32Array of length ((2^depth) + 1) * 3 suitable for THREE.Line BufferGeometry.
 */
export function buildDielectricArcBolt(
  start: [number, number, number],
  end: [number, number, number],
  seed: number,
  depth = 4,
  jitterScale = 0.22
): Float32Array {
  const segs = 1 << Math.max(1, Math.min(5, depth));
  const out = new Float32Array((segs + 1) * 3);
  out[0] = start[0]; out[1] = start[1]; out[2] = start[2];
  out[segs * 3] = end[0]; out[segs * 3 + 1] = end[1]; out[segs * 3 + 2] = end[2];

  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const dz = end[2] - start[2];
  const boltLen = Math.hypot(dx, dy, dz) || 1;
  // Build two orthonormal axes perpendicular to the bolt
  const ux = dx / boltLen, uy = dy / boltLen, uz = dz / boltLen;
  const refX = Math.abs(uy) < 0.9 ? 0 : 1;
  const refY = Math.abs(uy) < 0.9 ? 1 : 0;
  let px = uy * 0 - uz * refY;
  let py = uz * refX - ux * 0;
  let pz = ux * refY - uy * refX;
  const plen = Math.hypot(px, py, pz) || 1;
  px /= plen; py /= plen; pz /= plen;
  const qx = uy * pz - uz * py;
  const qy = uz * px - ux * pz;
  const qz = ux * py - uy * px;

  let stride = segs;
  let amp = boltLen * jitterScale;
  let s = seed * 3.17;
  while (stride > 1) {
    const half = stride >> 1;
    for (let i = 0; i < segs; i += stride) {
      const a = i * 3;
      const b = (i + stride) * 3;
      const m = (i + half) * 3;
      const r1 = hash1(s + i * 7.31) * 2 - 1;
      const r2 = hash1(s + i * 11.17 + 4.9) * 2 - 1;
      out[m] = 0.5 * (out[a] + out[b]) + (px * r1 + qx * r2) * amp;
      out[m + 1] = 0.5 * (out[a + 1] + out[b + 1]) + (py * r1 + qy * r2) * amp;
      out[m + 2] = 0.5 * (out[a + 2] + out[b + 2]) + (pz * r1 + qz * r2) * amp;
    }
    stride = half;
    amp *= 0.54;
    s += 17.3;
  }
  return out;
}

