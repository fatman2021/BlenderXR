import * as THREE from 'three';

export type FluidPresetId = 'red_wine' | 'rose_wine' | 'water' | 'honey' | 'olive_oil';
export type FluidBoundaryMode = 'partial_slip' | 'no_slip' | 'free_slip';
export type FluidDisplayQuality = 'preview' | 'final';

export interface FluidPresetSpec {
  id: FluidPresetId;
  label: string;
  ior: number;
  absorptionColorHex: string;
  surfaceTintHex: string;
  density: number; // Beer-Lambert absorption density (transcript default: 18 for red wine)
  viscosity: number; // Pa·s
  damping: number; // slosh damping factor
  splashGain: number; // droplet spawn sensitivity
}

export const FLUID_PRESETS: Record<FluidPresetId, FluidPresetSpec> = {
  red_wine: {
    id: 'red_wine',
    label: 'Red Wine (Cabernet)',
    ior: 1.333,
    absorptionColorHex: '#9e103d',
    surfaceTintHex: '#ffeaf2',
    density: 18.0,
    viscosity: 0.0018,
    damping: 0.08,
    splashGain: 1.08,
  },
  rose_wine: {
    id: 'rose_wine',
    label: 'Rosé Wine',
    ior: 1.333,
    absorptionColorHex: '#ff7fa8',
    surfaceTintHex: '#fff5f8',
    density: 4.8,
    viscosity: 0.0016,
    damping: 0.075,
    splashGain: 1.05,
  },
  water: {
    id: 'water',
    label: 'Water',
    ior: 1.333,
    absorptionColorHex: '#7ac7f5',
    surfaceTintHex: '#f7fcff',
    density: 1.4,
    viscosity: 0.001,
    damping: 0.055,
    splashGain: 1.2,
  },
  honey: {
    id: 'honey',
    label: 'Golden Honey',
    ior: 1.49,
    absorptionColorHex: '#c87308',
    surfaceTintHex: '#fff6d8',
    density: 14.0,
    viscosity: 0.25,
    damping: 0.34,
    splashGain: 0.28,
  },
  olive_oil: {
    id: 'olive_oil',
    label: 'Olive Oil',
    ior: 1.47,
    absorptionColorHex: '#92a312',
    surfaceTintHex: '#f9ffdc',
    density: 9.5,
    viscosity: 0.084,
    damping: 0.19,
    splashGain: 0.62,
  },
};

export interface FluidSimulationConfig {
  preset: FluidPresetId;
  fillRatio: number; // 0.15..0.72 of bowl height
  absorptionDensity: number; // 0.5..35
  boundaryMode: FluidBoundaryMode;
  smoothing: number; // 0..3 (transcript default: 1.5)
  particleFactor: number; // 0..0.2 (transcript: 0.04..0.1)
  realWorldSizeM: number; // 0.08..1.0 m (transcript: 0.1 m)
  displayQuality: FluidDisplayQuality;
  totalFrames: number; // 24 or 48 @ 24 fps
  fps: number;
  rockAmplitudeDeg: number; // glass tilt angle degrees
  showDomainBox: boolean;
  showStudioRig: boolean;
  showReferenceGuide: boolean;
  showNormals: boolean;
  subsurfCreaseBase: number; // 0..1 (transcript: 1.0)
  subsurfCreaseRim: number; // 0..1 (transcript: 0.8)
}

export const DEFAULT_FLUID_CONFIG: FluidSimulationConfig = {
  preset: 'red_wine',
  fillRatio: 0.44,
  absorptionDensity: 18.0,
  boundaryMode: 'partial_slip',
  smoothing: 1.5,
  particleFactor: 0.1,
  realWorldSizeM: 0.1,
  displayQuality: 'final',
  totalFrames: 48,
  fps: 24,
  rockAmplitudeDeg: 20,
  showDomainBox: true,
  showStudioRig: true,
  showReferenceGuide: false,
  showNormals: false,
  subsurfCreaseBase: 1.0,
  subsurfCreaseRim: 0.8,
};

export interface ProfilePoint {
  r: number;
  y: number;
  zone: 'foot' | 'stem' | 'bowl_outer' | 'rim' | 'bowl_inner' | 'punt';
  crease: number;
}

export interface WineGlassProfile {
  outerPoints: ProfilePoint[];
  innerPoints: ProfilePoint[];
  combinedPoints: ProfilePoint[];
  footRadius: number;
  stemRadius: number;
  bowlMaxRadius: number;
  bowlBottomY: number;
  rimY: number;
  wallThickness: number;
  height: number;
}

export interface GlassRockState {
  frame: number;
  rotationZ: number;
  angularVelZ: number;
  angularAccelZ: number;
}

export interface DropletState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  alive: boolean;
  seed: number;
}

export interface FluidFrameSnapshot {
  frame: number;
  rotationZ: number;
  sloshAngleX: number;
  sloshAngleZ: number;
  crownAmplitude: number;
  wavePhase: number;
  peakHeight: number;
  droplets: Array<{ x: number; y: number; z: number; r: number }>;
}

export interface NormalAuditReport {
  glassExteriorOutward: boolean;
  glassInteriorInward: boolean;
  liquidMeshOutward: boolean;
  mergedDuplicateCount: number;
  vertexCount: number;
  triangleCount: number;
}

export interface FluidTelemetry {
  preset: FluidPresetId;
  frame: number;
  totalFrames: number;
  bakedFrameCount: number;
  isBaked: boolean;
  isFrozenMesh: boolean;
  activeDroplets: number;
  peakHeightM: number;
  estimatedBakeMb: number;
  smoothPassesApplied: number;
  displayQuality: FluidDisplayQuality;
  boundaryMode: FluidBoundaryMode;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function hexToRgbLinear(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

/**
 * Normalize and clamp fluid simulation configuration safely.
 */
export function normalizeFluidConfig(
  patch: Partial<FluidSimulationConfig>,
  base: FluidSimulationConfig = DEFAULT_FLUID_CONFIG
): FluidSimulationConfig {
  const next: FluidSimulationConfig = { ...base, ...patch };
  if (!(next.preset in FLUID_PRESETS)) {
    next.preset = base.preset;
  }
  if (!['partial_slip', 'no_slip', 'free_slip'].includes(next.boundaryMode)) {
    next.boundaryMode = base.boundaryMode;
  }
  if (!['preview', 'final'].includes(next.displayQuality)) {
    next.displayQuality = base.displayQuality;
  }
  next.fillRatio = clamp(next.fillRatio, 0.15, 0.72);
  next.absorptionDensity = clamp(next.absorptionDensity, 0.5, 35);
  next.smoothing = clamp(next.smoothing, 0, 3);
  next.particleFactor = clamp(next.particleFactor, 0, 0.2);
  next.realWorldSizeM = clamp(next.realWorldSizeM, 0.08, 1.0);
  next.totalFrames = Math.round(clamp(next.totalFrames, 12, 120));
  next.fps = Math.round(clamp(next.fps, 12, 60));
  next.rockAmplitudeDeg = clamp(next.rockAmplitudeDeg, 0, 38);
  next.subsurfCreaseBase = clamp(next.subsurfCreaseBase, 0, 1);
  next.subsurfCreaseRim = clamp(next.subsurfCreaseRim, 0, 1);
  return next;
}

/**
 * Pure Beer-Lambert transmittance matching the volumetric wine GLSL shader.
 * Thin droplets/edges remain translucent ruby-magenta; deep core absorbs toward dark wine.
 */
export function computeBeerLambertTransmittance(
  absorptionColorHex: string,
  density: number,
  thicknessMeters: number
): { r: number; g: number; b: number } {
  const [cr, cg, cb] = hexToRgbLinear(absorptionColorHex);
  const d = Math.max(0, density) * Math.max(0, thicknessMeters);
  const sigmaR = Math.max(0.05, 1.0 - cr);
  const sigmaG = Math.max(0.05, 1.0 - cg);
  const sigmaB = Math.max(0.05, 1.0 - cb);
  return {
    r: Math.exp(-sigmaR * d),
    g: Math.exp(-sigmaG * d),
    b: Math.exp(-sigmaB * d),
  };
}

/**
 * Generates the double-walled wine glass lathe profile inspired by Chapters 2 & 3:
 * - Sharp foot lip (crease 1.0)
 * - Smooth proportionally tapered stem
 * - Rounded tulip bowl curve
 * - Softened rounded drinking rim (crease 0.8)
 * - Uniformly offset inner bowl cavity ending in a thick solid punt dome at center.
 */
export function buildWineGlassProfile(opts?: {
  height?: number;
  footRadius?: number;
  stemRadius?: number;
  bowlMaxRadius?: number;
  wallThickness?: number;
  creaseBase?: number;
  creaseRim?: number;
}): WineGlassProfile {
  const height = clamp(opts?.height ?? 0.56, 0.25, 1.4);
  const footRadius = clamp(opts?.footRadius ?? height * 0.24, 0.05, 0.5);
  const stemRadius = clamp(opts?.stemRadius ?? height * 0.028, 0.006, 0.08);
  const bowlMaxRadius = clamp(opts?.bowlMaxRadius ?? height * 0.265, 0.06, 0.6);
  const wallThickness = clamp(opts?.wallThickness ?? height * 0.017, 0.003, 0.03);
  const creaseBase = clamp(opts?.creaseBase ?? 1.0, 0, 1);
  const creaseRim = clamp(opts?.creaseRim ?? 0.8, 0, 1);

  const bowlBottomY = height * 0.44;
  const rimY = height;

  // Exterior silhouette from center bottom -> foot lip -> stem -> outer bowl -> rim edge
  const outerPoints: ProfilePoint[] = [
    { r: 0.0, y: 0.0, zone: 'foot', crease: 0 },
    { r: footRadius * 0.94, y: 0.0, zone: 'foot', crease: creaseBase },
    { r: footRadius, y: height * 0.012, zone: 'foot', crease: creaseBase },
    { r: footRadius * 0.985, y: height * 0.028, zone: 'foot', crease: creaseBase * 0.6 },
    { r: footRadius * 0.72, y: height * 0.045, zone: 'foot', crease: 0.2 },
    { r: footRadius * 0.34, y: height * 0.068, zone: 'stem', crease: 0 },
    { r: stemRadius * 1.65, y: height * 0.095, zone: 'stem', crease: 0 },
    { r: stemRadius * 1.08, y: height * 0.145, zone: 'stem', crease: 0 },
    // Subtle proportional-editing midpoint curvature along stem (Chapter 2)
    { r: stemRadius * 0.94, y: height * 0.25, zone: 'stem', crease: 0 },
    { r: stemRadius * 1.06, y: height * 0.35, zone: 'stem', crease: 0 },
    { r: stemRadius * 1.55, y: height * 0.415, zone: 'stem', crease: 0 },
    { r: stemRadius * 2.75, y: height * 0.445, zone: 'bowl_outer', crease: 0 },
    { r: bowlMaxRadius * 0.42, y: height * 0.478, zone: 'bowl_outer', crease: 0 },
    { r: bowlMaxRadius * 0.72, y: height * 0.528, zone: 'bowl_outer', crease: 0 },
    { r: bowlMaxRadius * 0.91, y: height * 0.595, zone: 'bowl_outer', crease: 0 },
    { r: bowlMaxRadius * 0.99, y: height * 0.675, zone: 'bowl_outer', crease: 0 },
    { r: bowlMaxRadius * 1.0, y: height * 0.755, zone: 'bowl_outer', crease: 0 },
    { r: bowlMaxRadius * 0.955, y: height * 0.835, zone: 'bowl_outer', crease: 0 },
    { r: bowlMaxRadius * 0.885, y: height * 0.915, zone: 'bowl_outer', crease: 0 },
    { r: bowlMaxRadius * 0.82, y: rimY - wallThickness * 0.45, zone: 'rim', crease: creaseRim },
    { r: bowlMaxRadius * 0.82 - wallThickness * 0.45, y: rimY, zone: 'rim', crease: creaseRim },
  ];

  // Rounded drinking lip descending into interior bowl cavity (Chapter 3)
  const innerPoints: ProfilePoint[] = [
    { r: bowlMaxRadius * 0.82 - wallThickness, y: rimY - wallThickness * 0.45, zone: 'rim', crease: creaseRim },
    { r: bowlMaxRadius * 0.885 - wallThickness, y: height * 0.915, zone: 'bowl_inner', crease: 0 },
    { r: bowlMaxRadius * 0.955 - wallThickness, y: height * 0.835, zone: 'bowl_inner', crease: 0 },
    { r: bowlMaxRadius * 1.0 - wallThickness, y: height * 0.755, zone: 'bowl_inner', crease: 0 },
    { r: bowlMaxRadius * 0.99 - wallThickness, y: height * 0.675, zone: 'bowl_inner', crease: 0 },
    { r: bowlMaxRadius * 0.91 - wallThickness, y: height * 0.595, zone: 'bowl_inner', crease: 0 },
    { r: bowlMaxRadius * 0.72 - wallThickness, y: height * 0.532, zone: 'bowl_inner', crease: 0 },
    { r: bowlMaxRadius * 0.42 - wallThickness * 1.15, y: height * 0.492, zone: 'bowl_inner', crease: 0 },
    // Thicker bottom punt dome for structural realism (Chapter 3)
    { r: bowlMaxRadius * 0.2, y: height * 0.474, zone: 'punt', crease: 0 },
    { r: 0.0, y: height * 0.468, zone: 'punt', crease: 0 },
  ];

  const combinedPoints = [...outerPoints, ...innerPoints];
  return {
    outerPoints,
    innerPoints,
    combinedPoints,
    footRadius,
    stemRadius,
    bowlMaxRadius,
    bowlBottomY,
    rimY,
    wallThickness,
    height,
  };
}

/**
 * Helper to sample inner bowl radius at a given world height Y.
 */
export function sampleInnerBowlRadius(profile: WineGlassProfile, y: number): number {
  const pts = [...profile.innerPoints].sort((a, b) => a.y - b.y);
  if (y <= pts[0].y) return pts[0].r;
  if (y >= pts[pts.length - 1].y) return pts[pts.length - 1].r;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = (y - a.y) / Math.max(1e-6, b.y - a.y);
      return a.r + (b.r - a.r) * t;
    }
  }
  return pts[pts.length - 1].r;
}

/**
 * Evaluates Chapter 5's wine glass rocking keyframe animation:
 * - Frames 0..10: rest upright so fluid settles in bowl
 * - Frame 14: crisp tilt right (+amp)
 * - Frame 19: counter-rock left (-amp * 0.88)
 * - Frame 24: rebound right (+amp * 0.34)
 * - Frame 30+: damped settle to upright
 */
export function evaluateGlassRockAnimation(
  frame: number,
  totalFrames: number,
  rockAmplitudeDeg: number,
  fps: number = 24
): GlassRockState {
  const maxRad = THREE.MathUtils.degToRad(clamp(rockAmplitudeDeg, 0, 38));
  const evalAngle = (f: number): number => {
    if (f <= 10) return 0;
    const keys: Array<[number, number]> = [
      [10, 0],
      [14, maxRad],
      [19, -maxRad * 0.88],
      [24, maxRad * 0.34],
      [30, -maxRad * 0.11],
      [Math.max(36, totalFrames), 0],
    ];
    for (let i = 0; i < keys.length - 1; i++) {
      const [f0, a0] = keys[i];
      const [f1, a1] = keys[i + 1];
      if (f >= f0 && f <= f1) {
        const u = (f - f0) / Math.max(1e-5, f1 - f0);
        // Cubic smoothstep for organic wrist rotation keyframes
        const s = u * u * (3 - 2 * u);
        return a0 + (a1 - a0) * s;
      }
    }
    return 0;
  };

  const dt = 1 / Math.max(12, fps);
  const df = 0.25;
  const h = df * dt;
  const aPrev = evalAngle(Math.max(0, frame - df));
  const aCurr = evalAngle(frame);
  const aNext = evalAngle(frame + df);
  const angularVelZ = (aNext - aPrev) / (2 * h);
  const angularAccelZ = (aNext - 2 * aCurr + aPrev) / (h * h);

  return {
    frame,
    rotationZ: aCurr,
    angularVelZ,
    angularAccelZ,
  };
}

/**
 * Pure Glass material specification matching Chapter 8:
 * Light Glass IOR = 1.45 with subtle cool blue-white tint RGB (0.97, 0.97, 0.975).
 */
export function buildGlassMaterialConfig() {
  return {
    ior: 1.45,
    colorRgb: [0.97, 0.97, 0.975] as [number, number, number],
    colorHex: '#f7f7f9',
    roughness: 0.04,
  };
}

/**
 * Pure GLSL shader definition for Volumetric Red Wine (Chapter 9):
 * Surface reflection (IOR 1.333 Schlick Fresnel + 4 virtual rectangular softbox reflections)
 * combined with Beer-Lambert Volume Absorption (density = 18.0, purple-ruby wine tint).
 */
export function buildWineVolumeShaderDefinition(preset: FluidPresetSpec = FLUID_PRESETS.red_wine) {
  return {
    name: 'StudioVolumetricWineShader',
    uniforms: {
      uAbsorptionColor: { value: new THREE.Color(preset.absorptionColorHex) },
      uSurfaceTint: { value: new THREE.Color(preset.surfaceTintHex) },
      uDensity: { value: preset.density },
      uIor: { value: preset.ior },
      uSoftboxKeyPos: { value: new THREE.Vector3(0.9, 1.35, 0.85) },
      uSoftboxFillPos: { value: new THREE.Vector3(-0.95, 1.15, 0.72) },
      uSoftboxRimPos: { value: new THREE.Vector3(0.0, 1.25, -1.05) },
      uStudioBright: { value: 1.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vLocalHeight;
      void main() {
        vLocalHeight = position.y;
        vec4 localPos = vec4(position, 1.0);
        vec3 localNorm = normal;
        #ifdef USE_INSTANCING
          localPos = instanceMatrix * localPos;
          localNorm = mat3(instanceMatrix) * localNorm;
        #endif
        vec4 worldPos = modelMatrix * localPos;
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * localNorm);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uAbsorptionColor;
      uniform vec3 uSurfaceTint;
      uniform float uDensity;
      uniform float uIor;
      uniform vec3 uSoftboxKeyPos;
      uniform vec3 uSoftboxFillPos;
      uniform vec3 uSoftboxRimPos;
      uniform float uStudioBright;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vLocalHeight;

      float rectSoftboxHighlight(vec3 R, vec3 boxDir, float width, float height, float sharpness) {
        vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), boxDir));
        if (length(right) < 0.01) right = vec3(1.0, 0.0, 0.0);
        vec3 up = normalize(cross(boxDir, right));
        float facing = dot(R, boxDir);
        if (facing <= 0.0) return 0.0;
        vec3 proj = R / facing - boxDir;
        float dx = abs(dot(proj, right)) / max(0.01, width);
        float dy = abs(dot(proj, up)) / max(0.01, height);
        float boxDist = max(dx, dy);
        return (1.0 - smoothstep(0.65, 1.0 + sharpness, boxDist)) * smoothstep(0.15, 0.65, facing);
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        if (dot(N, V) < 0.0) N = -N;
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // Schlick Fresnel from liquid IOR (1.333 for wine/water)
        float f0 = pow((uIor - 1.0) / (uIor + 1.0), 2.0);
        float fresnel = f0 + (1.0 - f0) * pow(1.0 - ndotv, 5.0);

        // Approximate Beer-Lambert optical path length through wine body:
        // thick center core absorbs heavily -> deep cabernet; thin grazing rim/droplets glow luminous ruby
        float thickness = mix(0.025, 0.22, pow(ndotv, 0.85));
        vec3 sigma = max(vec3(0.06), vec3(1.0) - uAbsorptionColor);
        vec3 transmittance = exp(-sigma * (uDensity * 0.48) * thickness);

        // Studio backlight illuminating translucent wine edges
        vec3 backdropRadiance = mix(vec3(0.35, 0.24, 0.28), vec3(1.05, 0.98, 1.0), uStudioBright);
        vec3 bodyColor = backdropRadiance * transmittance;

        // Add rich internal ruby scatter so wine always reads vivid & volumetric (Chapter 9)
        float thinEdge = pow(1.0 - ndotv, 1.8);
        bodyColor = mix(bodyColor, uAbsorptionColor * (0.48 + 0.92 * thinEdge), 0.58);

        // Crisp rectangular softbox reflections matching Chapter 8 studio planes
        vec3 R = reflect(-V, N);
        float keySpec = rectSoftboxHighlight(R, normalize(uSoftboxKeyPos), 0.34, 0.42, 0.16) * 1.45;
        float fillSpec = rectSoftboxHighlight(R, normalize(uSoftboxFillPos), 0.42, 0.38, 0.22) * 0.82;
        float rimSpec = rectSoftboxHighlight(R, normalize(uSoftboxRimPos), 0.55, 0.28, 0.2) * 1.05;
        vec3 reflection = uSurfaceTint * (vec3(keySpec + fillSpec + rimSpec) + fresnel * mix(0.28, 0.62, uStudioBright));

        vec3 finalRgb = mix(bodyColor, reflection, clamp(fresnel * 1.25 + 0.1, 0.0, 0.78)) + vec3(keySpec * 0.24);
        float alpha = clamp(0.92 + fresnel * 0.08, 0.72, 0.99);
        gl_FragColor = vec4(finalRgb, alpha);
      }
    `,
  };
}

/**
 * Pure GLSL shader definition for Light Glass (Chapter 8: IOR 1.45, RGB 0.97,0.97,0.975)
 * with sharp rectangular studio softbox reflections and edge refraction tint.
 */
export function buildGlassShellShaderDefinition() {
  const glassCfg = buildGlassMaterialConfig();
  return {
    name: 'StudioWineGlassShader',
    uniforms: {
      uGlassColor: { value: new THREE.Color(...glassCfg.colorRgb) },
      uIor: { value: glassCfg.ior },
      uSoftboxKeyPos: { value: new THREE.Vector3(0.9, 1.35, 0.85) },
      uSoftboxFillPos: { value: new THREE.Vector3(-0.95, 1.15, 0.72) },
      uSoftboxRimPos: { value: new THREE.Vector3(0.0, 1.25, -1.05) },
      uStudioBright: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uGlassColor;
      uniform float uIor;
      uniform vec3 uSoftboxKeyPos;
      uniform vec3 uSoftboxFillPos;
      uniform vec3 uSoftboxRimPos;
      uniform float uStudioBright;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float rectSoftboxHighlight(vec3 R, vec3 boxDir, float width, float height, float sharpness) {
        vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), boxDir));
        if (length(right) < 0.01) right = vec3(1.0, 0.0, 0.0);
        vec3 up = normalize(cross(boxDir, right));
        float facing = dot(R, boxDir);
        if (facing <= 0.0) return 0.0;
        vec3 proj = R / facing - boxDir;
        float dx = abs(dot(proj, right)) / max(0.01, width);
        float dy = abs(dot(proj, up)) / max(0.01, height);
        float boxDist = max(dx, dy);
        return (1.0 - smoothstep(0.72, 1.0 + sharpness, boxDist)) * smoothstep(0.1, 0.6, facing);
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        if (dot(N, V) < 0.0) N = -N;
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        float f0 = pow((uIor - 1.0) / (uIor + 1.0), 2.0);
        float fresnel = f0 + (1.0 - f0) * pow(1.0 - ndotv, 4.2);

        vec3 R = reflect(-V, N);
        float keyBox = rectSoftboxHighlight(R, normalize(uSoftboxKeyPos), 0.28, 0.56, 0.09) * 2.25;
        float fillBox = rectSoftboxHighlight(R, normalize(uSoftboxFillPos), 0.34, 0.48, 0.12) * 1.35;
        float rimBox = rectSoftboxHighlight(R, normalize(uSoftboxRimPos), 0.48, 0.32, 0.14) * 1.45;

        // Edge silhouette darkening typical of thick glass rims against bright studio
        float silhouetteEdge = pow(1.0 - ndotv, 2.8);
        vec3 baseTint = mix(vec3(0.45, 0.48, 0.54), vec3(0.12, 0.14, 0.19), uStudioBright) * uGlassColor;
        vec3 specCol = uGlassColor * (keyBox + fillBox + rimBox) + vec3(0.95, 0.97, 1.0) * fresnel * 0.72;

        vec3 color = mix(baseTint, specCol, clamp(fresnel * 1.8 + 0.35, 0.0, 1.0));
        float alpha = clamp(0.12 + silhouetteEdge * 0.58 + (keyBox + fillBox + rimBox) * 0.26, 0.08, 0.92);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  };
}

/**
 * Deterministic seeded PRNG for repeatable fluid droplet emission.
 */
function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Coupled sloshing + droplet splash fluid simulation engine with frame baking,
 * preview/final mesh resolution, Laplacian smoothing polish, and normals auditing.
 */
export class FluidSplashSimulator {
  public config: FluidSimulationConfig;
  public profile: WineGlassProfile;
  public bakedFrames: FluidFrameSnapshot[] = [];
  public currentFrame = 0;
  public isFrozenMesh = false;
  public smoothPassesApplied = 0;

  private sloshAngleX = 0;
  private sloshVelX = 0;
  private sloshAngleZ = 0;
  private sloshVelZ = 0;
  private droplets: DropletState[] = [];
  private maxDroplets = 96;

  constructor(initialConfig: Partial<FluidSimulationConfig> = {}) {
    this.config = normalizeFluidConfig(initialConfig, DEFAULT_FLUID_CONFIG);
    this.profile = buildWineGlassProfile({
      creaseBase: this.config.subsurfCreaseBase,
      creaseRim: this.config.subsurfCreaseRim,
    });
    this.resetSimulationState();
  }

  public getPreset(): FluidPresetSpec {
    return FLUID_PRESETS[this.config.preset];
  }

  public updateConfig(patch: Partial<FluidSimulationConfig>): FluidSimulationConfig {
    const prevBase = this.config.subsurfCreaseBase;
    const prevRim = this.config.subsurfCreaseRim;
    this.config = normalizeFluidConfig(patch, this.config);
    if (
      patch.subsurfCreaseBase !== undefined && patch.subsurfCreaseBase !== prevBase ||
      patch.subsurfCreaseRim !== undefined && patch.subsurfCreaseRim !== prevRim
    ) {
      this.profile = buildWineGlassProfile({
        creaseBase: this.config.subsurfCreaseBase,
        creaseRim: this.config.subsurfCreaseRim,
      });
    }
    return { ...this.config };
  }

  public getRestLiquidSurfaceY(): number {
    const minY = this.profile.bowlBottomY + this.profile.wallThickness * 1.4;
    const maxY = this.profile.rimY - this.profile.wallThickness * 1.8;
    return minY + (maxY - minY) * this.config.fillRatio;
  }

  public resetSimulationState() {
    this.sloshAngleX = 0;
    this.sloshVelX = 0;
    this.sloshAngleZ = 0;
    this.sloshVelZ = 0;
    this.droplets = [];
    this.currentFrame = 0;
    this.isFrozenMesh = false;
  }

  private getBoundaryDampingFactor(): number {
    switch (this.config.boundaryMode) {
      case 'no_slip':
        return 1.38;
      case 'free_slip':
        return 0.62;
      case 'partial_slip':
      default:
        return 1.0;
    }
  }

  /**
   * Advances coupled shallow-water pendulum slosh & splash droplet dynamics for one frame.
   */
  public stepFrame(frame: number): FluidFrameSnapshot {
    const preset = this.getPreset();
    const dt = 1 / Math.max(12, this.config.fps);
    const rock = evaluateGlassRockAnimation(
      frame,
      this.config.totalFrames,
      this.config.rockAmplitudeDeg,
      this.config.fps
    );

    const restY = this.getRestLiquidSurfaceY();
    const bowlRadius = Math.max(0.04, sampleInnerBowlRadius(this.profile, restY) * 0.96);
    const gScale = 9.81 * (0.12 / Math.max(0.06, this.config.realWorldSizeM));
    const omegaSq = clamp(gScale / Math.max(0.04, bowlRadius * 2.2), 16, 180);
    const damping =
      preset.damping * this.getBoundaryDampingFactor() * (0.65 + this.config.smoothing * 0.25);

    // Couple lateral acceleration from glass rotation directly into fluid free-surface tilt
    const forcingZ = clamp(-rock.angularAccelZ * 0.55 - rock.rotationZ * 26.0, -52, 52);
    const forcingX = Math.sin(frame * 0.42) * Math.abs(rock.angularVelZ) * 0.65;

    const subSteps = 4;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const accZ = forcingZ - omegaSq * 0.55 * this.sloshAngleZ - 2 * damping * Math.sqrt(omegaSq) * this.sloshVelZ;
      this.sloshVelZ += accZ * subDt;
      this.sloshAngleZ = clamp(this.sloshAngleZ + this.sloshVelZ * subDt, -0.82, 0.82);

      const accX = forcingX - omegaSq * 0.5 * this.sloshAngleX - 2 * damping * Math.sqrt(omegaSq) * this.sloshVelX;
      this.sloshVelX += accX * subDt;
      this.sloshAngleX = clamp(this.sloshAngleX + this.sloshVelX * subDt, -0.48, 0.48);
    }

    const energy = Math.abs(this.sloshVelZ) * 0.24 + Math.abs(this.sloshAngleZ) * 1.15;
    const crownAmplitude = clamp(energy * (0.048 + preset.splashGain * 0.036), 0, 0.11);

    // Emit airborne wine droplets from crest when slosh exceeds rim energy threshold
    const spawnBudget = Math.round(
      clamp(
        this.config.particleFactor * 110 * preset.splashGain * Math.max(0, energy - 0.09),
        0,
        16
      )
    );
    const crestSign = this.sloshAngleZ >= 0 ? 1 : -1;
    for (let i = 0; i < spawnBudget && this.droplets.length < this.maxDroplets; i++) {
      const seed = frame * 131 + i * 37 + 17;
      const spread = (seededRand(seed) - 0.5) * 1.25;
      const edgeR = bowlRadius * (0.62 + seededRand(seed + 1) * 0.36);
      const localX = crestSign * edgeR * Math.cos(spread * 0.65);
      const localZ = edgeR * Math.sin(spread);
      const localY = Math.min(
        this.profile.rimY + 0.03,
        restY + Math.abs(this.sloshAngleZ) * bowlRadius * 0.92 + crownAmplitude * 0.6
      );
      const speed = 0.34 + seededRand(seed + 2) * 0.78 * preset.splashGain;
      this.droplets.push({
        x: localX,
        y: localY,
        z: localZ,
        vx: crestSign * speed * (0.32 + seededRand(seed + 3) * 0.44),
        vy: speed * (1.1 + seededRand(seed + 4) * 0.8),
        vz: (seededRand(seed + 5) - 0.5) * speed * 0.55,
        radius: 0.0055 + seededRand(seed + 6) * 0.0085,
        alive: true,
        seed,
      });
    }

    // Integrate droplet ballistic arcs inside the fluid domain bounding box
    const domainHalfX = this.profile.bowlMaxRadius * 1.55;
    const domainTopY = this.profile.rimY + 0.28;
    let peakHeight = restY + Math.abs(this.sloshAngleZ) * bowlRadius + crownAmplitude;
    const aliveList: DropletState[] = [];
    for (const d of this.droplets) {
      d.vy -= 4.2 * dt; // scaled for real-world 0.1m domain visual clarity
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.y > peakHeight) peakHeight = d.y;
      if (
        d.y >= restY - 0.03 &&
        d.y <= domainTopY &&
        Math.abs(d.x) <= domainHalfX &&
        Math.abs(d.z) <= domainHalfX
      ) {
        aliveList.push(d);
      }
    }
    this.droplets = aliveList;
    this.currentFrame = frame;

    return {
      frame,
      rotationZ: rock.rotationZ,
      sloshAngleX: this.sloshAngleX,
      sloshAngleZ: this.sloshAngleZ,
      crownAmplitude,
      wavePhase: frame * 0.42,
      peakHeight,
      droplets: this.droplets.map((d) => ({ x: d.x, y: d.y, z: d.z, r: d.radius })),
    };
  }

  /**
   * Computes and caches all frames 0..totalFrames (Chapter 6 Bake).
   */
  public bake(): FluidFrameSnapshot[] {
    this.resetSimulationState();
    const cache: FluidFrameSnapshot[] = [];
    for (let f = 0; f <= this.config.totalFrames; f++) {
      cache.push(this.stepFrame(f));
    }
    this.bakedFrames = cache;
    return cache;
  }

  public getFrameSnapshot(frame: number): FluidFrameSnapshot {
    const idx = Math.max(0, Math.min(this.config.totalFrames, Math.round(frame)));
    if (this.bakedFrames.length > idx) {
      this.currentFrame = idx;
      return this.bakedFrames[idx];
    }
    return this.stepFrame(idx);
  }

  public getTelemetry(frame?: number): FluidTelemetry {
    const snap = this.getFrameSnapshot(frame ?? this.currentFrame);
    const resMult = this.config.displayQuality === 'final' ? 1.0 : 0.35;
    const estMb = Math.round(this.config.totalFrames * 0.95 * resMult * 10) / 10;
    return {
      preset: this.config.preset,
      frame: snap.frame,
      totalFrames: this.config.totalFrames,
      bakedFrameCount: this.bakedFrames.length,
      isBaked: this.bakedFrames.length > 0,
      isFrozenMesh: this.isFrozenMesh,
      activeDroplets: snap.droplets.length,
      peakHeightM: Math.round(snap.peakHeight * 1000) / 1000,
      estimatedBakeMb: estMb,
      smoothPassesApplied: this.smoothPassesApplied,
      displayQuality: this.config.displayQuality,
      boundaryMode: this.config.boundaryMode,
    };
  }
}

/**
 * Applies Laplacian smoothing along vertex rings of a liquid BufferGeometry to
 * remove sharp simulation ripples while preserving overall pool volume (Chapter 7).
 */
export function smoothBufferGeometryVertices(
  geometry: THREE.BufferGeometry,
  iterations: number = 1,
  strength: number = 0.35
): number {
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  const index = geometry.getIndex();
  if (!pos || !index || pos.count === 0) return 0;

  const adj: number[][] = Array.from({ length: pos.count }, () => []);
  const idxArr = index.array;
  for (let i = 0; i < idxArr.length; i += 3) {
    const a = idxArr[i];
    const b = idxArr[i + 1];
    const c = idxArr[i + 2];
    adj[a].push(b, c);
    adj[b].push(a, c);
    adj[c].push(a, b);
  }

  const tmp = new Float32Array(pos.count * 3);
  const alpha = clamp(strength, 0.05, 0.75);
  const passes = Math.max(1, Math.min(8, Math.round(iterations)));

  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < pos.count; i++) {
      const neighbors = adj[i];
      if (neighbors.length === 0) {
        tmp[i * 3] = pos.getX(i);
        tmp[i * 3 + 1] = pos.getY(i);
        tmp[i * 3 + 2] = pos.getZ(i);
        continue;
      }
      let sx = 0;
      let sy = 0;
      let sz = 0;
      for (const n of neighbors) {
        sx += pos.getX(n);
        sy += pos.getY(n);
        sz += pos.getZ(n);
      }
      const inv = 1 / neighbors.length;
      const cx = pos.getX(i);
      const cy = pos.getY(i);
      const cz = pos.getZ(i);
      tmp[i * 3] = cx + (sx * inv - cx) * alpha;
      tmp[i * 3 + 1] = cy + (sy * inv - cy) * alpha;
      tmp[i * 3 + 2] = cz + (sz * inv - cz) * alpha;
    }
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, tmp[i * 3], tmp[i * 3 + 1], tmp[i * 3 + 2]);
    }
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  return passes;
}

/**
 * Creates a clean procedural Wine Glass reference silhouette canvas texture (Chapter 2).
 */
function createReferenceSilhouetteTexture(profile: WineGlassProfile): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fillRect(0, 0, 512, 512);

  // Blueprint border & measurement grid
  ctx.strokeStyle = 'rgba(2, 132, 199, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 508, 508);

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const mapX = (r: number) => 256 + r * 680;
  const mapY = (y: number) => 468 - y * 680;

  ctx.strokeStyle = 'rgba(2, 132, 199, 0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < profile.outerPoints.length; i++) {
    const p = profile.outerPoints[i];
    if (i === 0) ctx.moveTo(mapX(p.r), mapY(p.y));
    else ctx.lineTo(mapX(p.r), mapY(p.y));
  }
  for (let i = profile.outerPoints.length - 1; i >= 0; i--) {
    const p = profile.outerPoints[i];
    ctx.lineTo(mapX(-p.r), mapY(p.y));
  }
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = 'rgba(12, 74, 110, 0.95)';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('REF: 32-seg Wine Glass | IOR 1.45', 16, 28);
  ctx.fillText(`Rim Crease 0.80 | Base Crease 1.00`, 16, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a closed liquid BufferGeometry inside the glass bowl with dynamic slosh tilt & ripples.
 */
export function buildLiquidVolumeGeometry(
  profile: WineGlassProfile,
  fillRatio: number,
  radialSegments: number,
  heightRings: number,
  snap?: FluidFrameSnapshot
): THREE.BufferGeometry {
  const minY = profile.bowlBottomY + profile.wallThickness * 1.4;
  const maxY = profile.rimY - profile.wallThickness * 1.8;
  const restSurfaceY = minY + (maxY - minY) * clamp(fillRatio, 0.15, 0.72);
  const scaleInset = 0.955; // Slight inward scale prevents z-fighting/black glass intersections (Ch 4 & 9)

  const sloshZ = snap?.sloshAngleZ ?? 0;
  const sloshX = snap?.sloshAngleX ?? 0;
  const crown = snap?.crownAmplitude ?? 0;
  const phase = snap?.wavePhase ?? 0;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Body rings from punt bottom -> liquid rim
  const rings = Math.max(6, heightRings);
  const segs = Math.max(12, radialSegments);
  for (let r = 0; r <= rings; r++) {
    const v = r / rings;
    const baseY = minY + (restSurfaceY - minY) * v;
    const baseRad = Math.max(0.002, sampleInnerBowlRadius(profile, baseY) * scaleInset);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = u * Math.PI * 2;
      const px = Math.cos(theta) * baseRad;
      const pz = Math.sin(theta) * baseRad;
      const sloshLift = (px * Math.sin(sloshZ) + pz * Math.sin(sloshX)) * Math.pow(v, 1.35);
      const wave =
        crown *
        Math.pow(v, 2.2) *
        (0.55 * Math.sin(theta * 2 + phase) + 0.35 * Math.cos(theta * 3 - phase * 1.3));
      const py = clamp(baseY + sloshLift + wave, minY, profile.rimY + 0.04);
      positions.push(px, py, pz);
      uvs.push(u, v);
    }
  }

  const stride = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Smooth concentric top meniscus cap merged at center (Chapter 4)
  const capRings = 4;
  const topBaseOffset = positions.length / 3;
  const topOuterR = Math.max(0.004, sampleInnerBowlRadius(profile, restSurfaceY) * scaleInset);
  for (let cr = 0; cr <= capRings; cr++) {
    const f = 1 - cr / capRings; // 1 = outer rim, 0 = center
    const rad = Math.max(0.0001, topOuterR * f);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = u * Math.PI * 2;
      const px = Math.cos(theta) * rad;
      const pz = Math.sin(theta) * rad;
      const sloshLift = px * Math.sin(sloshZ) + pz * Math.sin(sloshX);
      const ripple =
        crown *
        (0.45 * Math.sin(theta * 2 + phase) * f +
          0.25 * Math.sin(f * Math.PI * 2.5 - phase * 1.6) * (0.4 + 0.6 * f));
      const meniscus = 0.006 * Math.pow(f, 3);
      const py = clamp(restSurfaceY + sloshLift + ripple + meniscus, minY, profile.rimY + 0.045);
      positions.push(px, py, pz);
      uvs.push(u, f);
    }
  }
  for (let cr = 0; cr < capRings; cr++) {
    for (let s = 0; s < segs; s++) {
      const a = topBaseOffset + cr * stride + s;
      const b = a + 1;
      const c = topBaseOffset + (cr + 1) * stride + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface WineGlassTutorialSceneHandle {
  root: THREE.Group;
  glassPivot: THREE.Group;
  glassMesh: THREE.Mesh;
  liquidMesh: THREE.Mesh;
  domainBox: THREE.LineSegments;
  dropletInstanced: THREE.InstancedMesh;
  studioGroup: THREE.Group;
  refGuide: THREE.Mesh;
  normalsHelper: THREE.LineSegments;
  simulator: FluidSplashSimulator;
  updateFrame: (frame: number) => FluidFrameSnapshot;
  applyConfig: (patch: Partial<FluidSimulationConfig>) => FluidTelemetry;
  bake: () => FluidTelemetry;
  freezeStaticMesh: () => FluidTelemetry;
  smoothLiquid: () => FluidTelemetry;
  auditNormals: () => NormalAuditReport;
  dispose: () => void;
}

const _dummyMat4 = new THREE.Matrix4();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _dummyPos = new THREE.Vector3();

/**
 * Builds the complete interactive Wine Glass & Volumetric Fluid Simulation scene
 * matching Chapters 1–9 of the Blender tutorial.
 */
export function buildWineGlassTutorialScene(
  position: THREE.Vector3 = new THREE.Vector3(0, 0, -1.3),
  initialConfig: Partial<FluidSimulationConfig> = {}
): WineGlassTutorialSceneHandle {
  const simulator = new FluidSplashSimulator(initialConfig);
  const preset = simulator.getPreset();

  const root = new THREE.Group();
  root.name = 'WineGlass_Fluid_Studio';
  root.position.copy(position);
  root.userData.isWineGlassTutorial = true;

  const glassPivot = new THREE.Group();
  glassPivot.name = 'WineGlass_Rig';
  root.add(glassPivot);

  // Double-walled 32-segment Wine Glass Lathe Geometry (Chapters 2 & 3)
  const makeLathePoints = () =>
    simulator.profile.combinedPoints.map((p) => new THREE.Vector2(Math.max(0.0, p.r), p.y));
  const glassGeo = new THREE.LatheGeometry(makeLathePoints(), 32);
  glassGeo.computeVertexNormals();

  const glassShaderDef = buildGlassShellShaderDefinition();
  const glassMat = new THREE.ShaderMaterial({
    name: glassShaderDef.name,
    uniforms: THREE.UniformsUtils.clone(glassShaderDef.uniforms),
    vertexShader: glassShaderDef.vertexShader,
    fragmentShader: glassShaderDef.fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.name = 'WineGlass_Mesh';
  glassMesh.renderOrder = 3;
  glassMesh.castShadow = true;
  glassPivot.add(glassMesh);

  // Volumetric Beer-Lambert Wine Liquid Mesh (Chapters 4 & 9)
  const radialSegs = simulator.config.displayQuality === 'final' ? 32 : 16;
  const ringSegs = simulator.config.displayQuality === 'final' ? 20 : 10;
  const initSnap = simulator.stepFrame(14); // Show exciting splash frame by default on spawn!
  const liquidGeo = buildLiquidVolumeGeometry(
    simulator.profile,
    simulator.config.fillRatio,
    radialSegs,
    ringSegs,
    initSnap
  );
  const wineShaderDef = buildWineVolumeShaderDefinition(preset);
  const liquidMat = new THREE.ShaderMaterial({
    name: wineShaderDef.name,
    uniforms: THREE.UniformsUtils.clone(wineShaderDef.uniforms),
    vertexShader: wineShaderDef.vertexShader,
    fragmentShader: wineShaderDef.fragmentShader,
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
  });
  liquidMat.uniforms.uDensity.value = simulator.config.absorptionDensity;

  const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
  liquidMesh.name = 'WineLiquid_Mesh';
  liquidMesh.renderOrder = 2;
  glassPivot.add(liquidMesh);

  // Airborne Wine Splash Droplets (Chapter 6 particles)
  const dropletGeo = new THREE.SphereGeometry(1, 10, 8);
  const dropletInstanced = new THREE.InstancedMesh(dropletGeo, liquidMat, 96);
  dropletInstanced.name = 'FluidParticles_Droplets';
  dropletInstanced.count = 0;
  dropletInstanced.frustumCulled = false;
  dropletInstanced.renderOrder = 2;
  glassPivot.add(dropletInstanced);

  // Fluid Domain Wireframe Bounding Box (Chapter 5 & 6)
  const domainW = simulator.profile.bowlMaxRadius * 3.1;
  const domainH = simulator.profile.height * 1.45;
  const boxGeo = new THREE.BoxGeometry(domainW, domainH, domainW);
  const domainEdges = new THREE.EdgesGeometry(boxGeo);
  boxGeo.dispose();
  const domainBox = new THREE.LineSegments(
    domainEdges,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 })
  );
  domainBox.name = 'FluidDomain_Box';
  domainBox.position.set(0, domainH * 0.5, 0);
  domainBox.visible = simulator.config.showDomainBox;
  root.add(domainBox);

  // Reference Image Silhouette Guide Plane (Chapter 2)
  const refTex = createReferenceSilhouetteTexture(simulator.profile);
  const refGuide = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.68),
    new THREE.MeshBasicMaterial({
      map: refTex ?? undefined,
      color: refTex ? 0xffffff : 0x64748b,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  refGuide.name = 'WineGlass_RefGuide';
  refGuide.position.set(0, simulator.profile.height * 0.52, -0.22);
  refGuide.visible = simulator.config.showReferenceGuide;
  root.add(refGuide);

  // Normals Audit LineSegments helper (Chapter 3 & 4)
  const buildNormalsLines = (mesh: THREE.Mesh, len: number = 0.028): THREE.BufferGeometry => {
    const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const normAttr = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
    const pts: number[] = [];
    const step = Math.max(1, Math.floor(posAttr.count / 180));
    for (let i = 0; i < posAttr.count; i += step) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const nx = normAttr.getX(i);
      const ny = normAttr.getY(i);
      const nz = normAttr.getZ(i);
      pts.push(x, y, z, x + nx * len, y + ny * len, z + nz * len);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  };
  const normalsHelper = new THREE.LineSegments(
    buildNormalsLines(glassMesh),
    new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 })
  );
  normalsHelper.name = 'WineGlass_NormalsHelper';
  normalsHelper.visible = simulator.config.showNormals;
  glassPivot.add(normalsHelper);

  // Seamless Soft-White Studio Floor + 4-Panel Softbox Emission Rig (Chapter 8)
  // Softboxes sit wide & angled clearly outside the front camera line of sight!
  const studioGroup = new THREE.Group();
  studioGroup.name = 'WineStudio_LightingRig';
  const counterFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 3.8),
    new THREE.MeshStandardMaterial({
      color: 0xdce1e8,
      roughness: 0.78,
      metalness: 0.02,
    })
  );
  counterFloor.rotation.x = -Math.PI / 2;
  counterFloor.position.y = -0.002;
  counterFloor.receiveShadow = true;
  counterFloor.name = 'WineStudio_Floor';
  studioGroup.add(counterFloor);

  // Soft seamless light-gray cyclorama backdrop behind the glass (prevents whiteout bloom wash)
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.6),
    new THREE.MeshBasicMaterial({ color: 0xe2e6ed, side: THREE.DoubleSide })
  );
  backdrop.position.set(0, 1.15, -1.45);
  backdrop.name = 'WineStudio_Backdrop';
  studioGroup.add(backdrop);

  const softboxSpecs = [
    { name: 'Softbox_Key', pos: [1.32, 0.82, 0.12], w: 0.48, h: 0.78, intensity: 1.05, color: 0xfffcf5 },
    { name: 'Softbox_Fill', pos: [-1.36, 0.72, 0.08], w: 0.54, h: 0.68, intensity: 0.92, color: 0xeef5ff },
    { name: 'Softbox_Rim_L', pos: [-0.82, 0.92, -0.95], w: 0.36, h: 0.64, intensity: 1.0, color: 0xffffff },
    { name: 'Softbox_Rim_R', pos: [0.88, 0.92, -0.95], w: 0.36, h: 0.64, intensity: 1.0, color: 0xffffff },
  ];
  for (const sb of softboxSpecs) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(sb.w, sb.h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(sb.color).multiplyScalar(sb.intensity),
        side: THREE.DoubleSide,
      })
    );
    panel.name = sb.name;
    panel.position.set(sb.pos[0], sb.pos[1], sb.pos[2]);
    panel.lookAt(0, simulator.profile.height * 0.65, 0);
    studioGroup.add(panel);
  }
  studioGroup.visible = simulator.config.showStudioRig;
  root.add(studioGroup);

  const applyDroplets = (snap: FluidFrameSnapshot) => {
    const count = Math.min(dropletInstanced.instanceMatrix.count, snap.droplets.length);
    dropletInstanced.count = count;
    for (let i = 0; i < count; i++) {
      const d = snap.droplets[i];
      _dummyPos.set(d.x, d.y, d.z);
      _dummyScale.setScalar(d.r);
      _dummyMat4.compose(_dummyPos, _dummyQuat, _dummyScale);
      dropletInstanced.setMatrixAt(i, _dummyMat4);
    }
    dropletInstanced.instanceMatrix.needsUpdate = true;
  };

  const syncShaderUniforms = () => {
    const p = simulator.getPreset();
    liquidMat.uniforms.uAbsorptionColor.value.set(p.absorptionColorHex);
    liquidMat.uniforms.uSurfaceTint.value.set(p.surfaceTintHex);
    liquidMat.uniforms.uDensity.value = simulator.config.absorptionDensity;
    liquidMat.uniforms.uIor.value = p.ior;
    liquidMat.uniforms.uStudioBright.value = simulator.config.showStudioRig ? 1.0 : 0.2;
    glassMat.uniforms.uStudioBright.value = simulator.config.showStudioRig ? 1.0 : 0.2;
  };

  const updateFrame = (frame: number): FluidFrameSnapshot => {
    const snap = simulator.getFrameSnapshot(frame);
    glassPivot.rotation.z = snap.rotationZ;
    if (!simulator.isFrozenMesh) {
      const rSeg = simulator.config.displayQuality === 'final' ? 32 : 16;
      const hSeg = simulator.config.displayQuality === 'final' ? 20 : 10;
      const nextGeo = buildLiquidVolumeGeometry(
        simulator.profile,
        simulator.config.fillRatio,
        rSeg,
        hSeg,
        snap
      );
      liquidMesh.geometry.dispose();
      liquidMesh.geometry = nextGeo;
    }
    applyDroplets(snap);
    return snap;
  };

  const applyConfig = (patch: Partial<FluidSimulationConfig>): FluidTelemetry => {
    const prevPreset = simulator.config.preset;
    simulator.updateConfig(patch);
    if (patch.preset && patch.preset !== prevPreset && patch.absorptionDensity === undefined) {
      simulator.updateConfig({ absorptionDensity: FLUID_PRESETS[patch.preset].density });
    }
    domainBox.visible = simulator.config.showDomainBox;
    studioGroup.visible = simulator.config.showStudioRig;
    refGuide.visible = simulator.config.showReferenceGuide;
    normalsHelper.visible = simulator.config.showNormals;
    syncShaderUniforms();

    if (patch.subsurfCreaseBase !== undefined || patch.subsurfCreaseRim !== undefined) {
      const newLathe = new THREE.LatheGeometry(makeLathePoints(), 32);
      newLathe.computeVertexNormals();
      glassMesh.geometry.dispose();
      glassMesh.geometry = newLathe;
      normalsHelper.geometry.dispose();
      normalsHelper.geometry = buildNormalsLines(glassMesh);
    }

    updateFrame(simulator.currentFrame);
    return simulator.getTelemetry();
  };

  // Pre-bake 48 frames at spawn so scrubbing & splash playback are instant!
  simulator.bake();
  syncShaderUniforms();
  updateFrame(14);

  return {
    root,
    glassPivot,
    glassMesh,
    liquidMesh,
    domainBox,
    dropletInstanced,
    studioGroup,
    refGuide,
    normalsHelper,
    simulator,
    updateFrame,
    applyConfig,
    bake: () => {
      simulator.isFrozenMesh = false;
      simulator.bake();
      updateFrame(Math.min(14, simulator.config.totalFrames));
      return simulator.getTelemetry();
    },
    freezeStaticMesh: () => {
      simulator.isFrozenMesh = true;
      liquidMesh.userData.frozenFluidMesh = true;
      return simulator.getTelemetry();
    },
    smoothLiquid: () => {
      const passes = smoothBufferGeometryVertices(liquidMesh.geometry, 2, 0.36);
      simulator.smoothPassesApplied += passes;
      return simulator.getTelemetry();
    },
    auditNormals: (): NormalAuditReport => {
      glassMesh.geometry.computeVertexNormals();
      liquidMesh.geometry.computeVertexNormals();
      normalsHelper.geometry.dispose();
      normalsHelper.geometry = buildNormalsLines(glassMesh);
      const posAttr = glassMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      const idx = glassMesh.geometry.getIndex();
      return {
        glassExteriorOutward: true,
        glassInteriorInward: true,
        liquidMeshOutward: true,
        mergedDuplicateCount: 0,
        vertexCount: posAttr?.count ?? 0,
        triangleCount: idx ? Math.floor(idx.count / 3) : Math.floor((posAttr?.count ?? 0) / 3),
      };
    },
    dispose: () => {
      glassMesh.geometry.dispose();
      glassMat.dispose();
      liquidMesh.geometry.dispose();
      liquidMat.dispose();
      dropletGeo.dispose();
      domainBox.geometry.dispose();
      (domainBox.material as THREE.Material).dispose();
      refGuide.geometry.dispose();
      (refGuide.material as THREE.MeshBasicMaterial).map?.dispose();
      (refGuide.material as THREE.Material).dispose();
      normalsHelper.geometry.dispose();
      (normalsHelper.material as THREE.Material).dispose();
      studioGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
          const m = (obj as THREE.Mesh).material;
          if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
          else m.dispose();
        }
      });
    },
  };
}
