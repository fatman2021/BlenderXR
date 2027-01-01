// ============================================================================
// Infinite Procedural Assets Engine (Pure TypeScript — zero DOM/Three.js deps)
// Supports an unbounded space of custom 3D meshes, hierarchical compound models,
// procedural PBR textures, and physically grounded materials for any user prompt.
// ============================================================================

export type ProceduralTexturePattern =
  | 'fbm'
  | 'worley'
  | 'ridged'
  | 'domain_warp'
  | 'striated'
  | 'cellular'
  | 'crystalline'
  | 'veined'
  | 'weave'
  | 'circuit'
  | 'strata'
  | 'spotted'
  | 'rings'
  | 'brushed'
  | 'scales'
  | 'cracked'
  | 'nebula'
  | 'terrazzo'
  | 'mosaic'
  | 'honeycomb'
  | (string & {});

export interface ParametricSurfaceMeshSpec {
  kind: 'parametric_surface';
  variant:
    | 'superellipsoid'
    | 'nautilus'
    | 'twisted_torus'
    | 'mobius_ribbon'
    | 'rippled_dome'
    | 'fluted_spire'
    | 'harmonic_vase';
  uSegs?: number;
  vSegs?: number;
  radius?: number;
  height?: number;
  e1?: number;
  e2?: number;
  twistTurns?: number;
  taper?: number;
  harmonicFreqU?: number;
  harmonicFreqV?: number;
  harmonicAmp?: number;
  turns?: number;
  tubeRadius?: number;
  seed?: number;
}

export interface LatheMeshSpec {
  kind: 'lathe';
  profile: Array<[number, number]>;
  segments?: number;
  flutes?: number;
  fluteAmp?: number;
  twistTurns?: number;
  waveFreq?: number;
  waveAmp?: number;
  closedCaps?: boolean;
}

export interface ExtrudeMeshSpec {
  kind: 'extrude';
  contour: Array<[number, number]>;
  depth: number;
  bevel?: number;
  steps?: number;
  twistTurns?: number;
  taper?: number;
}

export interface TubeMeshSpec {
  kind: 'tube';
  points: Array<[number, number, number]>;
  radiusStart: number;
  radiusEnd?: number;
  tubularSegments?: number;
  radialSegments?: number;
  rippleFreq?: number;
  rippleAmp?: number;
  closed?: boolean;
}

export interface DisplacedShellMeshSpec {
  kind: 'displaced_shell';
  base: 'sphere' | 'icosahedron' | 'cylinder' | 'box' | 'torus';
  radius?: number;
  height?: number;
  detail?: number;
  seed: number;
  noiseKind?: 'fbm' | 'ridged' | 'cellular' | 'harmonic';
  frequency?: number;
  octaves?: number;
  amplitude?: number;
  stretch?: [number, number, number];
}

export interface RawIndexedMeshSpec {
  kind: 'raw';
  positions: number[];
  indices: number[];
  uvs?: number[];
  normals?: number[];
}

export interface CompoundSubPartSpec {
  name?: string;
  mesh: ProceduralMeshSpec;
  offset?: [number, number, number];
  rotDeg?: [number, number, number];
  scale?: [number, number, number];
  material?: Partial<ProceduralMaterialSpec>;
  texture?: Partial<ProceduralTextureSpec>;
}

export interface CompoundMeshSpec {
  kind: 'compound';
  parts: CompoundSubPartSpec[];
}

export type ProceduralMeshSpec =
  | ParametricSurfaceMeshSpec
  | LatheMeshSpec
  | ExtrudeMeshSpec
  | TubeMeshSpec
  | DisplacedShellMeshSpec
  | RawIndexedMeshSpec
  | CompoundMeshSpec;

export interface ProceduralTextureSpec {
  seed: number;
  pattern: ProceduralTexturePattern;
  frequency: number;
  octaves: number;
  lacunarity: number;
  gain: number;
  warpStrength: number;
  angleDeg: number;
  palette: string[];
  repeat: [number, number];
  bumpScale: number;
  roughnessMin: number;
  roughnessMax: number;
  metalMaskThreshold?: number;
  emissiveVeins?: boolean;
  emissiveHex?: string;
  emissiveIntensity?: number;
  label?: string;
}

export interface ProceduralMaterialSpec {
  colorHex: string;
  secondaryHex?: string;
  tertiaryHex?: string;
  metalness: number;
  roughness: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  iridescence?: number;
  iridescenceIOR?: number;
  sheen?: number;
  sheenColorHex?: string;
  transmission?: number;
  ior?: number;
  thickness?: number;
  opacity?: number;
  emissiveHex?: string;
  emissiveIntensity?: number;
  anisotropy?: number;
  doubleSided?: boolean;
  wireframe?: boolean;
}

export interface ProceduralMeshBuffers {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

export interface ProceduralPbrPixels {
  size: number;
  albedo: Uint8ClampedArray;
  roughness: Uint8ClampedArray;
  normal: Uint8ClampedArray;
  metalness: Uint8ClampedArray;
  emissive: Uint8ClampedArray;
  hasEmissive: boolean;
  hasMetalVariation: boolean;
}

// ---------- Deterministic Math & Color Utilities ----------

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function hashLabelSeed(input: string, salt = 0): number {
  let h = (2166136261 ^ (salt >>> 0)) >>> 0;
  const s = (input || '').trim().toLowerCase();
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h % 2147483000) + 1;
}

function makeRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function safeHexColor(v: unknown, fallback: string): string {
  if (typeof v === 'string') {
    const trimmed = v.trim();
    if (HEX_COLOR_RE.test(trimmed)) return trimmed.toLowerCase();
    if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
      const r = trimmed[1];
      const g = trimmed[2];
      const b = trimmed[3];
      return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
    }
  }
  return fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const c = safeHexColor(hex, '#7c8aa0');
  return [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toH = (x: number) =>
    Math.max(0, Math.min(255, Math.round(x)))
      .toString(16)
      .padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

function hslToHex(hDeg: number, s: number, l: number): string {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  const sc = Math.max(0, Math.min(1, s));
  const lc = Math.max(0.02, Math.min(0.95, l));
  if (sc === 0) {
    const v = Math.round(lc * 255);
    return rgbToHex(v, v, v);
  }
  const q = lc < 0.5 ? lc * (1 + sc) : lc + sc - lc * sc;
  const p = 2 * lc - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return rgbToHex(hue2rgb(h + 1 / 3) * 255, hue2rgb(h) * 255, hue2rgb(h - 1 / 3) * 255);
}

function rgbToHsl(hex: string): [number, number, number] {
  const [ri, gi, bi] = hexToRgb(hex);
  const r = ri / 255;
  const g = gi / 255;
  const b = bi / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

function mixPaletteColor(palette: string[], tRaw: number): [number, number, number] {
  if (palette.length === 0) return [128, 128, 128];
  if (palette.length === 1) return hexToRgb(palette[0]);
  const t = Math.max(0, Math.min(1, tRaw));
  const scaled = t * (palette.length - 1);
  const idx = Math.min(palette.length - 2, Math.floor(scaled));
  const f = scaled - idx;
  const a = hexToRgb(palette[idx]);
  const b = hexToRgb(palette[idx + 1]);
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ];
}

function signedPow(v: number, exp: number): number {
  const s = v < 0 ? -1 : 1;
  return s * Math.pow(Math.max(0, Math.abs(v)), exp);
}

// ---------- Tileable Periodic 2D Noise Primitives ----------

function hashGrid2D(ix: number, iy: number, period: number, seed: number): number {
  const px = ((ix % period) + period) % period;
  const py = ((iy % period) + period) % period;
  let h = (Math.imul(px, 374761393) + Math.imul(py, 668265263) + Math.imul(seed, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function periodicValueNoise(u: number, v: number, period: number, seed: number): number {
  const p = Math.max(1, Math.round(period));
  const x = u * p;
  const y = v * p;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const a = hashGrid2D(ix, iy, p, seed);
  const b = hashGrid2D(ix + 1, iy, p, seed);
  const c = hashGrid2D(ix, iy + 1, p, seed);
  const d = hashGrid2D(ix + 1, iy + 1, p, seed);
  const ab = a + (b - a) * fx;
  const cd = c + (d - c) * fx;
  return ab + (cd - ab) * fy;
}

function periodicFbm(
  u: number,
  v: number,
  baseFreq: number,
  octaves: number,
  lacunarity: number,
  gain: number,
  seed: number,
  ridged = false
): number {
  let sum = 0;
  let norm = 0;
  let amp = 1;
  let freq = Math.max(1, Math.round(baseFreq));
  const oct = Math.max(1, Math.min(7, Math.round(octaves)));
  for (let i = 0; i < oct; i++) {
    let n = periodicValueNoise(u, v, freq, seed + i * 97);
    if (ridged) {
      n = 1 - Math.abs(n * 2 - 1);
      n = n * n;
    }
    sum += n * amp;
    norm += amp;
    amp *= gain;
    freq = Math.max(freq + 1, Math.round(freq * Math.max(1.5, Math.min(3, lacunarity))));
  }
  return norm > 0 ? sum / norm : 0;
}

function periodicWorley(
  u: number,
  v: number,
  period: number,
  seed: number
): { f1: number; f2: number; edge: number; cellId: number } {
  const p = Math.max(1, Math.round(period));
  const x = u * p;
  const y = v * p;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let f1 = 999;
  let f2 = 999;
  let bestId = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx;
      const cy = iy + dy;
      const jx = hashGrid2D(cx, cy, p, seed + 17);
      const jy = hashGrid2D(cx, cy, p, seed + 53);
      const ddx = cx + jx - x;
      const ddy = cy + jy - y;
      const dist = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dist < f1) {
        f2 = f1;
        f1 = dist;
        bestId = hashGrid2D(cx, cy, p, seed + 193);
      } else if (dist < f2) {
        f2 = dist;
      }
    }
  }
  return {
    f1: Math.min(1, f1),
    f2: Math.min(1, f2),
    edge: Math.max(0, Math.min(1, f2 - f1)),
    cellId: bestId,
  };
}

function hash3D(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x * 13.7 + 100);
  const iy = Math.floor(y * 17.3 + 100);
  const iz = Math.floor(z * 19.1 + 100);
  let h =
    (Math.imul(ix, 374761393) +
      Math.imul(iy, 668265263) +
      Math.imul(iz, 2147483647) +
      Math.imul(seed, 1274126177)) >>>
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise3D(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const fz = fade(z - iz);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const g = (dx: number, dy: number, dz: number) => {
    let h =
      (Math.imul(ix + dx, 374761393) +
        Math.imul(iy + dy, 668265263) +
        Math.imul(iz + dz, 1013904223) +
        Math.imul(seed, 1442695041)) >>>
      0;
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
  const c000 = g(0, 0, 0);
  const c100 = g(1, 0, 0);
  const c010 = g(0, 1, 0);
  const c110 = g(1, 1, 0);
  const c001 = g(0, 0, 1);
  const c101 = g(1, 0, 1);
  const c011 = g(0, 1, 1);
  const c111 = g(1, 1, 1);
  const x00 = lerp(c000, c100, fx);
  const x10 = lerp(c010, c110, fx);
  const x01 = lerp(c001, c101, fx);
  const x11 = lerp(c011, c111, fx);
  return lerp(lerp(x00, x10, fy), lerp(x01, x11, fy), fz);
}

function fbm3D(x: number, y: number, z: number, octaves: number, seed: number, ridged = false): number {
  let sum = 0;
  let norm = 0;
  let amp = 1;
  let freq = 1;
  const oct = Math.max(1, Math.min(6, Math.round(octaves)));
  for (let i = 0; i < oct; i++) {
    let n = valueNoise3D(x * freq, y * freq, z * freq, seed + i * 71);
    if (ridged) {
      n = 1 - Math.abs(n * 2 - 1);
      n *= n;
    }
    sum += n * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return norm > 0 ? sum / norm : 0.5;
}

// ---------- Spec Sanitization for Arbitrary Untrusted AI JSON ----------

export function sanitizeProceduralTextureSpec(raw: unknown, fallbackSeed = 42026): ProceduralTextureSpec | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const pattern =
    typeof o.pattern === 'string' && o.pattern.trim()
      ? o.pattern.trim().toLowerCase().slice(0, 96)
      : 'domain_warp';
  const rawPalette = Array.isArray(o.palette) ? o.palette : [];
  const palette = rawPalette
    .slice(0, 32)
    .map((c) => safeHexColor(c, ''))
    .filter((c) => c.length === 7);
  const seed = Math.floor(clampNum(o.seed, 1, 2147483000, fallbackSeed));
  const repRaw = Array.isArray(o.repeat) ? o.repeat : [1, 1];
  const roughMin = clampNum(o.roughnessMin, 0.04, 1, 0.25);
  const roughMax = clampNum(o.roughnessMax, roughMin, 1, Math.max(roughMin + 0.1, 0.78));
  return {
    seed,
    pattern,
    frequency: clampNum(o.frequency, 1, 32, 6),
    octaves: Math.round(clampNum(o.octaves, 1, 7, 4)),
    lacunarity: clampNum(o.lacunarity, 1.5, 3, 2),
    gain: clampNum(o.gain, 0.2, 0.8, 0.5),
    warpStrength: clampNum(o.warpStrength, 0, 1.2, 0.2),
    angleDeg: clampNum(o.angleDeg, -180, 180, 0),
    palette: palette.length >= 2 ? palette : ['#334155', '#64748b', '#cbd5e1'],
    repeat: [clampNum(repRaw[0], 0.25, 32, 1), clampNum(repRaw[1], 0.25, 32, 1)],
    bumpScale: clampNum(o.bumpScale, 0, 6, 2.2),
    roughnessMin: roughMin,
    roughnessMax: roughMax,
    ...(typeof o.metalMaskThreshold === 'number'
      ? { metalMaskThreshold: clampNum(o.metalMaskThreshold, 0, 1, 0.5) }
      : {}),
    ...(typeof o.emissiveVeins === 'boolean' ? { emissiveVeins: o.emissiveVeins } : {}),
    ...(typeof o.emissiveHex === 'string' ? { emissiveHex: safeHexColor(o.emissiveHex, '#38bdf8') } : {}),
    ...(typeof o.emissiveIntensity === 'number'
      ? { emissiveIntensity: clampNum(o.emissiveIntensity, 0, 10, 1.4) }
      : {}),
    ...(typeof o.label === 'string' ? { label: o.label.trim().slice(0, 160) } : {}),
  };
}

export function sanitizeProceduralMaterialSpec(raw: unknown): ProceduralMaterialSpec | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const colorHex = safeHexColor(o.colorHex, '#94a3b8');
  return {
    colorHex,
    ...(typeof o.secondaryHex === 'string' ? { secondaryHex: safeHexColor(o.secondaryHex, '#334155') } : {}),
    ...(typeof o.tertiaryHex === 'string' ? { tertiaryHex: safeHexColor(o.tertiaryHex, '#cbd5e1') } : {}),
    metalness: clampNum(o.metalness, 0, 1, 0.15),
    roughness: clampNum(o.roughness, 0.04, 1, 0.58),
    ...(typeof o.clearcoat === 'number' ? { clearcoat: clampNum(o.clearcoat, 0, 1, 0) } : {}),
    ...(typeof o.clearcoatRoughness === 'number'
      ? { clearcoatRoughness: clampNum(o.clearcoatRoughness, 0.02, 1, 0.12) }
      : {}),
    ...(typeof o.iridescence === 'number' ? { iridescence: clampNum(o.iridescence, 0, 1, 0) } : {}),
    ...(typeof o.iridescenceIOR === 'number'
      ? { iridescenceIOR: clampNum(o.iridescenceIOR, 1.0, 2.33, 1.35) }
      : {}),
    ...(typeof o.sheen === 'number' ? { sheen: clampNum(o.sheen, 0, 1, 0) } : {}),
    ...(typeof o.sheenColorHex === 'string' ? { sheenColorHex: safeHexColor(o.sheenColorHex, '#ffffff') } : {}),
    ...(typeof o.transmission === 'number' ? { transmission: clampNum(o.transmission, 0, 0.96, 0) } : {}),
    ...(typeof o.ior === 'number' ? { ior: clampNum(o.ior, 1.0, 2.6, 1.5) } : {}),
    ...(typeof o.thickness === 'number' ? { thickness: clampNum(o.thickness, 0.05, 10, 0.8) } : {}),
    ...(typeof o.opacity === 'number' ? { opacity: clampNum(o.opacity, 0.05, 1, 1) } : {}),
    ...(typeof o.emissiveHex === 'string' ? { emissiveHex: safeHexColor(o.emissiveHex, '#000000') } : {}),
    ...(typeof o.emissiveIntensity === 'number'
      ? { emissiveIntensity: clampNum(o.emissiveIntensity, 0, 12, 0) }
      : {}),
    ...(typeof o.anisotropy === 'number' ? { anisotropy: clampNum(o.anisotropy, 0, 1, 0) } : {}),
    ...(typeof o.doubleSided === 'boolean' ? { doubleSided: o.doubleSided } : {}),
    ...(typeof o.wireframe === 'boolean' ? { wireframe: o.wireframe } : {}),
  };
}

export function sanitizeProceduralMeshSpec(raw: unknown, depth = 0): ProceduralMeshSpec | undefined {
  if (!raw || typeof raw !== 'object' || depth > 3) return undefined;
  const o = raw as Record<string, unknown>;
  const kind = typeof o.kind === 'string' ? o.kind.trim().toLowerCase() : '';
  if (kind === 'parametric_surface') {
    const validVariants = new Set([
      'superellipsoid',
      'nautilus',
      'twisted_torus',
      'mobius_ribbon',
      'rippled_dome',
      'fluted_spire',
      'harmonic_vase',
    ]);
    const variant = validVariants.has(String(o.variant))
      ? (o.variant as ParametricSurfaceMeshSpec['variant'])
      : 'harmonic_vase';
    return {
      kind: 'parametric_surface',
      variant,
      uSegs: Math.round(clampNum(o.uSegs, 8, 96, 36)),
      vSegs: Math.round(clampNum(o.vSegs, 8, 64, 24)),
      radius: clampNum(o.radius, 0.1, 20, 0.9),
      height: clampNum(o.height, 0.1, 40, 2.2),
      e1: clampNum(o.e1, 0.2, 4, 1),
      e2: clampNum(o.e2, 0.2, 4, 1),
      twistTurns: clampNum(o.twistTurns, -6, 6, 0.5),
      taper: clampNum(o.taper, 0.05, 3, 0.5),
      harmonicFreqU: clampNum(o.harmonicFreqU, 0, 16, 4),
      harmonicFreqV: clampNum(o.harmonicFreqV, 0, 16, 3),
      harmonicAmp: clampNum(o.harmonicAmp, 0, 0.8, 0.12),
      turns: clampNum(o.turns, 0.5, 5, 2.2),
      tubeRadius: clampNum(o.tubeRadius, 0.04, 5, 0.26),
      seed: Math.floor(clampNum(o.seed, 1, 2147483000, 1337)),
    };
  }
  if (kind === 'lathe' && Array.isArray(o.profile) && o.profile.length >= 2) {
    const profile: Array<[number, number]> = o.profile
      .slice(0, 64)
      .map((pt) => {
        if (!Array.isArray(pt) || pt.length < 2) return [0.3, 0] as [number, number];
        return [clampNum(pt[0], 0.005, 20, 0.3), clampNum(pt[1], -20, 40, 0)] as [number, number];
      });
    return {
      kind: 'lathe',
      profile,
      segments: Math.round(clampNum(o.segments, 6, 96, 28)),
      flutes: Math.round(clampNum(o.flutes, 0, 32, 0)),
      fluteAmp: clampNum(o.fluteAmp, 0, 0.6, 0),
      twistTurns: clampNum(o.twistTurns, -4, 4, 0),
      waveFreq: clampNum(o.waveFreq, 0, 20, 0),
      waveAmp: clampNum(o.waveAmp, 0, 0.4, 0),
      closedCaps: o.closedCaps !== false,
    };
  }
  if (kind === 'extrude' && Array.isArray(o.contour) && o.contour.length >= 3) {
    const contour: Array<[number, number]> = o.contour
      .slice(0, 64)
      .map((pt) => {
        if (!Array.isArray(pt) || pt.length < 2) return [0, 0] as [number, number];
        return [clampNum(pt[0], -20, 20, 0), clampNum(pt[1], -20, 20, 0)] as [number, number];
      });
    return {
      kind: 'extrude',
      contour,
      depth: clampNum(o.depth, 0.05, 30, 0.8),
      bevel: clampNum(o.bevel, 0, 1, 0.04),
      steps: Math.round(clampNum(o.steps, 1, 24, 6)),
      twistTurns: clampNum(o.twistTurns, -4, 4, 0),
      taper: clampNum(o.taper, 0.1, 2.5, 1),
    };
  }
  if (kind === 'tube' && Array.isArray(o.points) && o.points.length >= 2) {
    const points: Array<[number, number, number]> = o.points
      .slice(0, 64)
      .map((pt) => {
        if (!Array.isArray(pt) || pt.length < 3) return [0, 0, 0] as [number, number, number];
        return [
          clampNum(pt[0], -40, 40, 0),
          clampNum(pt[1], -40, 40, 0),
          clampNum(pt[2], -40, 40, 0),
        ] as [number, number, number];
      });
    return {
      kind: 'tube',
      points,
      radiusStart: clampNum(o.radiusStart, 0.02, 8, 0.2),
      radiusEnd: clampNum(o.radiusEnd, 0.02, 8, 0.14),
      tubularSegments: Math.round(clampNum(o.tubularSegments, 6, 96, 28)),
      radialSegments: Math.round(clampNum(o.radialSegments, 4, 32, 12)),
      rippleFreq: clampNum(o.rippleFreq, 0, 24, 0),
      rippleAmp: clampNum(o.rippleAmp, 0, 0.5, 0),
      closed: Boolean(o.closed),
    };
  }
  if (kind === 'displaced_shell') {
    const validBases = new Set(['sphere', 'icosahedron', 'cylinder', 'box', 'torus']);
    const base = validBases.has(String(o.base))
      ? (o.base as DisplacedShellMeshSpec['base'])
      : 'sphere';
    const stretchRaw = Array.isArray(o.stretch) ? o.stretch : [1, 1, 1];
    return {
      kind: 'displaced_shell',
      base,
      radius: clampNum(o.radius, 0.1, 20, 0.9),
      height: clampNum(o.height, 0.1, 40, 2.0),
      detail: Math.round(clampNum(o.detail, 8, 48, 22)),
      seed: Math.floor(clampNum(o.seed, 1, 2147483000, 1337)),
      noiseKind:
        o.noiseKind === 'ridged' || o.noiseKind === 'cellular' || o.noiseKind === 'harmonic'
          ? o.noiseKind
          : 'fbm',
      frequency: clampNum(o.frequency, 0.4, 10, 2.2),
      octaves: Math.round(clampNum(o.octaves, 1, 6, 4)),
      amplitude: clampNum(o.amplitude, 0, 0.7, 0.22),
      stretch: [
        clampNum(stretchRaw[0], 0.2, 6, 1),
        clampNum(stretchRaw[1], 0.2, 6, 1),
        clampNum(stretchRaw[2], 0.2, 6, 1),
      ],
    };
  }
  if (kind === 'raw' && Array.isArray(o.positions) && Array.isArray(o.indices)) {
    const pos = o.positions.slice(0, 60000).map((n) => clampNum(n, -240, 240, 0));
    const maxVert = Math.floor(pos.length / 3);
    if (maxVert < 3) return undefined;
    const idx = o.indices
      .slice(0, 180000)
      .map((n) => Math.max(0, Math.min(maxVert - 1, Math.floor(Number(n) || 0))));
    if (idx.length < 3) return undefined;
    const trimmedIdx = idx.slice(0, idx.length - (idx.length % 3));
    return {
      kind: 'raw',
      positions: pos.slice(0, maxVert * 3),
      indices: trimmedIdx,
      ...(Array.isArray(o.uvs) ? { uvs: o.uvs.slice(0, maxVert * 2).map((n) => clampNum(n, -64, 64, 0)) } : {}),
      ...(Array.isArray(o.normals)
        ? { normals: o.normals.slice(0, maxVert * 3).map((n) => clampNum(n, -1, 1, 0)) }
        : {}),
    };
  }
  if (kind === 'compound' && Array.isArray(o.parts) && o.parts.length > 0) {
    const parts: CompoundSubPartSpec[] = [];
    for (const p of o.parts.slice(0, 96)) {
      if (!p || typeof p !== 'object') continue;
      const pr = p as Record<string, unknown>;
      const subMesh = sanitizeProceduralMeshSpec(pr.mesh, depth + 1);
      if (!subMesh) continue;
      const off = Array.isArray(pr.offset) ? pr.offset : [0, 0, 0];
      const rot = Array.isArray(pr.rotDeg) ? pr.rotDeg : [0, 0, 0];
      const scl = Array.isArray(pr.scale) ? pr.scale : [1, 1, 1];
      parts.push({
        ...(typeof pr.name === 'string' ? { name: pr.name.trim().slice(0, 160) } : {}),
        mesh: subMesh,
        offset: [clampNum(off[0], -30, 30, 0), clampNum(off[1], -30, 30, 0), clampNum(off[2], -30, 30, 0)],
        rotDeg: [clampNum(rot[0], -360, 360, 0), clampNum(rot[1], -360, 360, 0), clampNum(rot[2], -360, 360, 0)],
        scale: [clampNum(scl[0], 0.05, 10, 1), clampNum(scl[1], 0.05, 10, 1), clampNum(scl[2], 0.05, 10, 1)],
        ...(pr.material ? { material: sanitizeProceduralMaterialSpec(pr.material) } : {}),
        ...(pr.texture ? { texture: sanitizeProceduralTextureSpec(pr.texture) } : {}),
      });
    }
    if (parts.length > 0) return { kind: 'compound', parts };
  }
  return undefined;
}

// ---------- Semantic + Hash Synthesis for ANY Unknown Object / Surface ----------

const TEXTURE_PATTERN_KEYWORDS: Array<[RegExp, ProceduralTexturePattern]> = [
  [/circuit|pcb|microchip|cyber|motherboard|silicon|tech/, 'circuit'],
  [/honey|hex|comb|geo.?mesh/, 'honeycomb'],
  [/scale|dragon|reptil|fish|armor.?plate|shingle/, 'scales'],
  [/crack|magma|lava|fissure|basalt|obsidian|drought/, 'cracked'],
  [/weave|fabric|linen|silk|velvet|carbon|kevlar|cloth|tapestry/, 'weave'],
  [/vein|marble|jade|onyx|quartz|alabaster|organic/, 'veined'],
  [/crystal|prism|facet|gem|diamond|opal|ice|frost|glacier/, 'crystalline'],
  [/strata|sediment|sandstone|canyon|mesa|shale|layered/, 'strata'],
  [/brush|anodiz|titanium|steel|chrome|brass|copper|aluminum|metal/, 'brushed'],
  [/nebula|cosmic|aurora|plasma|void|galaxy|ether|astral/, 'nebula'],
  [/mosaic|tile|ceramic|porcelain|stained/, 'mosaic'],
  [/terrazzo|speckl|granite|concrete|pebble/, 'terrazzo'],
  [/ring|wood|bamboo|timber|trunk|cedar|mahogany/, 'rings'],
  [/spot|moss|coral|fung|spore|biolum|lichen|leopard/, 'spotted'],
  [/cell|foam|bubble|bone|ivory|sponge|chitin/, 'cellular'],
  [/ridge|mountain|rock|crag|slate|cliff/, 'ridged'],
  [/striat|rib|flut|dune|wave|ripple/, 'striated'],
];

const ALL_TEXTURE_PATTERNS: ProceduralTexturePattern[] = [
  'fbm',
  'worley',
  'ridged',
  'domain_warp',
  'striated',
  'cellular',
  'crystalline',
  'veined',
  'weave',
  'circuit',
  'strata',
  'spotted',
  'rings',
  'brushed',
  'scales',
  'cracked',
  'nebula',
  'terrazzo',
  'mosaic',
  'honeycomb',
];

export function synthesizeTextureSpecFromLabel(
  label: string,
  seed: number,
  baseColorHex?: string
): ProceduralTextureSpec {
  const effectiveSeed = hashLabelSeed(label, seed);
  const rand = makeRng(effectiveSeed);
  const lower = (label || 'surface').toLowerCase();

  let pattern: ProceduralTexturePattern | null = null;
  for (const [re, p] of TEXTURE_PATTERN_KEYWORDS) {
    if (re.test(lower)) {
      pattern = p;
      break;
    }
  }
  if (!pattern) {
    pattern = ALL_TEXTURE_PATTERNS[Math.floor(rand() * ALL_TEXTURE_PATTERNS.length)];
  }

  // Build harmonious multi-stop palette around base color or semantic hue
  let baseHue = rand() * 360;
  let baseSat = 0.25 + rand() * 0.45;
  let baseLight = 0.34 + rand() * 0.28;
  if (baseColorHex && HEX_COLOR_RE.test(baseColorHex)) {
    const [h, s, l] = rgbToHsl(baseColorHex);
    baseHue = h;
    baseSat = Math.max(0.08, s);
    baseLight = Math.max(0.14, Math.min(0.76, l));
  } else if (/obsidian|basalt|carbon|ebony|void/.test(lower)) {
    baseSat = 0.12 + rand() * 0.14;
    baseLight = 0.12 + rand() * 0.08;
  } else if (/lava|magma|ember|volcan|inferno/.test(lower)) {
    baseHue = 14 + rand() * 20;
    baseSat = 0.85;
    baseLight = 0.26;
  } else if (/gold|brass|bronze|amber/.test(lower)) {
    baseHue = 36 + rand() * 14;
    baseSat = 0.72;
    baseLight = 0.5;
  } else if (/jade|emerald|moss|bamboo|verdigris/.test(lower)) {
    baseHue = 128 + rand() * 38;
    baseSat = 0.48 + rand() * 0.22;
    baseLight = 0.36;
  } else if (/ice|frost|glacier|aqua|cobalt|ocean/.test(lower)) {
    baseHue = 192 + rand() * 28;
    baseSat = 0.62;
    baseLight = 0.58;
  } else if (/coral|rose|copper|terracotta/.test(lower)) {
    baseHue = 12 + rand() * 22;
    baseSat = 0.62;
    baseLight = 0.48;
  } else if (/titanium|steel|chrome|silver/.test(lower)) {
    baseHue = 212 + rand() * 20;
    baseSat = 0.1;
    baseLight = 0.58;
  }

  const palette: string[] = [
    hslToHex(baseHue - 18 + rand() * 12, Math.min(1, baseSat * 0.9), Math.max(0.06, baseLight * 0.52)),
    hslToHex(baseHue, baseSat, baseLight),
    hslToHex(baseHue + 16 + rand() * 18, Math.min(1, baseSat * 1.08), Math.min(0.86, baseLight * 1.28)),
    hslToHex(baseHue + 34 - rand() * 24, Math.min(1, baseSat * 0.92), Math.min(0.92, baseLight * 1.5)),
  ];

  const emissiveVeins = /biolum|lava|magma|neon|circuit|cyber|plasma|astral|nebula|glow|rune|energy|ember/.test(lower);
  const emissiveHex = /lava|magma|ember/.test(lower)
    ? hslToHex(22 + rand() * 18, 0.95, 0.58)
    : /biolum|plasma|cyber|neon|circuit|energy/.test(lower)
    ? hslToHex(175 + rand() * 130, 0.92, 0.58)
    : hslToHex((baseHue + 160) % 360, 0.85, 0.6);

  const isGlossy = /glass|obsidian|ceramic|porcelain|ice|opal|crystal|chrome|anodiz|titanium|wet|liquid|jade/.test(lower);
  const isRough = /stone|bark|sand|moss|concrete|bone|cloth|velvet|rust|basalt|coral/.test(lower);
  const roughMin = isGlossy ? 0.08 + rand() * 0.14 : isRough ? 0.58 + rand() * 0.14 : 0.28 + rand() * 0.22;
  const roughMax = Math.min(0.98, roughMin + 0.24 + rand() * 0.22);

  const hasMetalVariation = /metal|brass|copper|gold|titanium|steel|chrome|anodiz|circuit|armor|rust|patina/.test(lower);

  return {
    seed: effectiveSeed,
    pattern,
    frequency: 3 + Math.floor(rand() * 8),
    octaves: 3 + Math.floor(rand() * 3),
    lacunarity: 1.85 + rand() * 0.55,
    gain: 0.44 + rand() * 0.18,
    warpStrength: 0.12 + rand() * 0.36,
    angleDeg: Math.round((rand() - 0.5) * 180),
    palette,
    repeat: [1 + Math.floor(rand() * 2), 1 + Math.floor(rand() * 2)],
    bumpScale: isGlossy ? 1.0 + rand() * 0.8 : 1.8 + rand() * 2.2,
    roughnessMin: Number(roughMin.toFixed(2)),
    roughnessMax: Number(roughMax.toFixed(2)),
    ...(hasMetalVariation ? { metalMaskThreshold: 0.35 + rand() * 0.3 } : {}),
    ...(emissiveVeins ? { emissiveVeins: true, emissiveHex, emissiveIntensity: 1.3 + rand() * 1.4 } : {}),
    label: label.slice(0, 64),
  };
}

export function synthesizeMaterialSpecFromLabel(
  label: string,
  seed: number,
  baseColorHex?: string
): ProceduralMaterialSpec {
  const effectiveSeed = hashLabelSeed(label, seed + 577);
  const rand = makeRng(effectiveSeed);
  const lower = (label || 'material').toLowerCase();

  const isMetal = /metal|titanium|steel|brass|copper|bronze|gold|silver|chrome|iron|anodiz|alloy|turbine|armor/.test(lower);
  const isGlass = /glass|crystal|ice|quartz|opal|prism|amber|jelly|lens|water|liquid|translucent/.test(lower);
  const isIridescent = /iridescent|opal|anodiz|beetle|prism|oil|soap|pearl|cyber|hologram|nebula|chitin/.test(lower);
  const isFabric = /velvet|silk|cloth|fabric|moss|leaf|petal|feather|fur|linen/.test(lower);
  const isCeramic = /ceramic|porcelain|lacquer|obsidian|enamel|jade|carpaint|chitin/.test(lower);
  const isEmissive = /biolum|neon|glow|lava|magma|plasma|lantern|rune|energy|core|star|beacon/.test(lower);

  const colorHex =
    baseColorHex && HEX_COLOR_RE.test(baseColorHex)
      ? baseColorHex.toLowerCase()
      : hslToHex(rand() * 360, isMetal ? 0.25 + rand() * 0.3 : 0.45 + rand() * 0.35, 0.32 + rand() * 0.32);
  const [h, s, l] = rgbToHsl(colorHex);
  const secondaryHex = hslToHex(h + 28 + rand() * 40, Math.min(1, s * 1.05), Math.max(0.12, l * 0.72));
  const tertiaryHex = hslToHex(h - 32 - rand() * 25, Math.min(1, s * 0.9), Math.min(0.88, l * 1.28));

  return {
    colorHex,
    secondaryHex,
    tertiaryHex,
    metalness: isMetal ? 0.78 + rand() * 0.2 : isCeramic ? 0.12 + rand() * 0.1 : rand() * 0.15,
    roughness: isGlass
      ? 0.05 + rand() * 0.12
      : isMetal
      ? 0.18 + rand() * 0.28
      : isCeramic
      ? 0.14 + rand() * 0.2
      : isFabric
      ? 0.78 + rand() * 0.18
      : 0.42 + rand() * 0.38,
    clearcoat: isCeramic || isIridescent ? 0.65 + rand() * 0.32 : isGlass ? 0.85 : isMetal ? 0.25 : 0,
    clearcoatRoughness: isGlass || isCeramic ? 0.08 + rand() * 0.08 : 0.2,
    ...(isIridescent ? { iridescence: 0.65 + rand() * 0.35, iridescenceIOR: 1.3 + rand() * 0.6 } : {}),
    ...(isFabric ? { sheen: 0.55 + rand() * 0.4, sheenColorHex: tertiaryHex } : {}),
    ...(isGlass
      ? {
          transmission: 0.52 + rand() * 0.34,
          ior: /ice/.test(lower) ? 1.31 : /diamond|crystal|prism/.test(lower) ? 1.82 : 1.5,
          thickness: 0.7 + rand() * 1.4,
        }
      : {}),
    ...(isMetal ? { anisotropy: 0.45 + rand() * 0.4 } : {}),
    ...(isEmissive
      ? {
          emissiveHex: /lava|magma|ember/.test(lower)
            ? '#ff5a1f'
            : /biolum|lantern|amber/.test(lower)
            ? hslToHex((h + 15) % 360, 0.92, 0.6)
            : hslToHex((h + 170) % 360, 0.95, 0.58),
          emissiveIntensity: 1.1 + rand() * 1.5,
        }
      : {}),
    opacity: 1,
  };
}

/**
 * Generates an original, unique multi-part or parametric 3D mesh specification
 * for ANY arbitrary object/model label + seed — never falling back to a plain box.
 */
export function synthesizeMeshSpecFromLabel(
  label: string,
  seed: number,
  hintScale: [number, number, number] = [1, 1, 1]
): ProceduralMeshSpec {
  const effectiveSeed = hashLabelSeed(label, seed + 919);
  const rand = makeRng(effectiveSeed);
  const lower = (label || 'artifact').toLowerCase();
  const avgS = Math.max(0.4, (hintScale[0] + hintScale[1] + hintScale[2]) / 3);
  const baseR = 0.68 + rand() * 0.34;
  const baseH = 1.4 + rand() * 1.4;

  // 1. Spiral / Shell / Nautilus / Vortex / Horn
  if (/nautilus|shell|spiral|helix|conch|vortex|ammonite|scroll|coil/.test(lower)) {
    return {
      kind: 'parametric_surface',
      variant: 'nautilus',
      uSegs: 42,
      vSegs: 20,
      radius: baseR * 0.85,
      turns: 1.8 + rand() * 1.4,
      tubeRadius: 0.22 + rand() * 0.12,
      harmonicFreqU: 6 + Math.floor(rand() * 8),
      harmonicAmp: 0.04 + rand() * 0.06,
      seed: effectiveSeed,
    };
  }

  // 2. Turbine / Rotor / Gear / Origami / Wheel / Propeller / Fan
  if (/turbine|rotor|gear|cog|origami|propeller|fan|pinwheel|shuriken|star/.test(lower)) {
    const blades = 5 + Math.floor(rand() * 7);
    const contour: Array<[number, number]> = [];
    for (let i = 0; i < blades * 2; i++) {
      const a = (i / (blades * 2)) * Math.PI * 2;
      const rr = i % 2 === 0 ? baseR * (1.05 + rand() * 0.2) : baseR * (0.42 + rand() * 0.14);
      contour.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    return {
      kind: 'compound',
      parts: [
        {
          name: 'hub',
          mesh: {
            kind: 'lathe',
            profile: [
              [0.01, -0.35],
              [baseR * 0.36, -0.3],
              [baseR * 0.42, 0],
              [baseR * 0.34, 0.3],
              [0.01, 0.45],
            ],
            segments: 20,
            flutes: blades,
            fluteAmp: 0.06,
          },
          rotDeg: [90, 0, 0],
        },
        {
          name: 'blade_ring',
          mesh: {
            kind: 'extrude',
            contour,
            depth: 0.36 + rand() * 0.26,
            bevel: 0.04,
            steps: 5,
            twistTurns: 0.16 + rand() * 0.26,
            taper: 0.88,
          },
          offset: [0, 0, -0.18],
        },
        {
          name: 'shroud',
          mesh: {
            kind: 'parametric_surface',
            variant: 'twisted_torus',
            uSegs: 36,
            vSegs: 14,
            radius: baseR * 1.15,
            tubeRadius: 0.08 + rand() * 0.04,
            twistTurns: 1 + Math.floor(rand() * 3),
            harmonicFreqU: blades,
            harmonicAmp: 0.05,
          },
        },
      ],
    };
  }

  // 3. Spire / Pagoda / Obelisk / Tower / Monolith / Shrine / Lantern / Pillar
  if (/spire|pagoda|obelisk|tower|monolith|shrine|citadel|minaret|lantern|beacon|totem/.test(lower)) {
    const tiers = 3 + Math.floor(rand() * 3);
    const parts: CompoundSubPartSpec[] = [];
    const flutes = 4 + Math.floor(rand() * 5) * 2;
    const baseProfile: Array<[number, number]> = [[0.01, 0], [baseR * 1.12, 0], [baseR * 1.0, 0.28], [baseR * 0.72, 0.45]];
    let yCursor = 0.42;
    parts.push({
      name: 'plinth',
      mesh: { kind: 'lathe', profile: baseProfile, segments: flutes * 2, flutes, fluteAmp: 0.08 },
    });
    for (let t = 0; t < tiers; t++) {
      const f = t / tiers;
      const tierH = (0.55 + rand() * 0.35) * (1 - f * 0.25);
      const tierR = baseR * (0.76 - f * 0.36);
      parts.push({
        name: `tier_${t}`,
        mesh: {
          kind: 'parametric_surface',
          variant: 'fluted_spire',
          uSegs: flutes * 3,
          vSegs: 12,
          radius: tierR,
          height: tierH,
          taper: 0.62 - rand() * 0.14,
          harmonicFreqU: flutes,
          harmonicAmp: 0.12 + rand() * 0.08,
          twistTurns: (rand() - 0.5) * 0.35,
          seed: effectiveSeed + t * 37,
        },
        offset: [0, yCursor, 0],
      });
      if (/pagoda|lantern|shrine/.test(lower)) {
        parts.push({
          name: `eave_${t}`,
          mesh: {
            kind: 'lathe',
            profile: [
              [tierR * 0.65, 0],
              [tierR * 1.48, 0.06],
              [tierR * 1.32, 0.16],
              [tierR * 0.58, 0.22],
            ],
            segments: flutes * 2,
            flutes,
            fluteAmp: 0.1,
          },
          offset: [0, yCursor + tierH * 0.78, 0],
        });
      }
      yCursor += tierH * 0.92;
    }
    parts.push({
      name: 'finial',
      mesh: {
        kind: 'displaced_shell',
        base: 'icosahedron',
        radius: baseR * 0.26,
        detail: 16,
        noiseKind: 'ridged',
        frequency: 2.6,
        amplitude: 0.24,
        seed: effectiveSeed + 199,
      },
      offset: [0, yCursor + 0.26, 0],
    });
    return { kind: 'compound', parts };
  }

  // 4. Archway / Viaduct / Gate / Portal / Aqueduct / Halo / Ring
  if (/arch|viaduct|gate|portal|aqueduct|halo|torii|ring|sanctum|crown/.test(lower)) {
    const span = baseR * 2.2;
    const archH = baseH * 1.3;
    const archPts: Array<[number, number, number]> = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI;
      archPts.push([
        Math.cos(a) * span * 0.55,
        Math.sin(a) * archH * 0.68 + 0.55,
        Math.sin(a * 2) * (rand() - 0.5) * 0.18,
      ]);
    }
    return {
      kind: 'compound',
      parts: [
        {
          name: 'arch_span',
          mesh: {
            kind: 'tube',
            points: archPts,
            radiusStart: 0.24 + rand() * 0.14,
            radiusEnd: 0.24 + rand() * 0.14,
            tubularSegments: 32,
            radialSegments: 12,
            rippleFreq: 6,
            rippleAmp: 0.08,
          },
        },
        {
          name: 'left_pier',
          mesh: {
            kind: 'parametric_surface',
            variant: 'fluted_spire',
            radius: 0.34,
            height: 0.9,
            taper: 0.8,
            harmonicFreqU: 6,
            harmonicAmp: 0.12,
          },
          offset: [-span * 0.55, 0, 0],
        },
        {
          name: 'right_pier',
          mesh: {
            kind: 'parametric_surface',
            variant: 'fluted_spire',
            radius: 0.34,
            height: 0.9,
            taper: 0.8,
            harmonicFreqU: 6,
            harmonicAmp: 0.12,
          },
          offset: [span * 0.55, 0, 0],
        },
        {
          name: 'keystone',
          mesh: {
            kind: 'displaced_shell',
            base: 'icosahedron',
            radius: 0.32,
            detail: 14,
            noiseKind: 'ridged',
            frequency: 2.2,
            amplitude: 0.22,
            seed: effectiveSeed + 83,
          },
          offset: [0, archH * 0.68 + 0.55, 0],
        },
      ],
    };
  }

  // 5. Coral / Tendril / Vine / Bamboo / Tentacle / Pipe / Conduit / Branch
  if (/coral|tendril|vine|bamboo|tentacle|pipe|conduit|branch|root|antler|horn|kelp/.test(lower)) {
    const branches = 3 + Math.floor(rand() * 3);
    const parts: CompoundSubPartSpec[] = [];
    for (let b = 0; b < branches; b++) {
      const ang = (b / branches) * Math.PI * 2 + rand() * 0.4;
      const pts: Array<[number, number, number]> = [];
      const hMax = 1.6 + rand() * 1.4;
      for (let k = 0; k <= 6; k++) {
        const f = k / 6;
        const spread = Math.pow(f, 1.25) * (0.45 + rand() * 0.55);
        pts.push([
          Math.cos(ang + f * 0.7) * spread,
          f * hMax,
          Math.sin(ang + f * 0.7) * spread,
        ]);
      }
      parts.push({
        name: `stalk_${b}`,
        mesh: {
          kind: 'tube',
          points: pts,
          radiusStart: 0.16 + rand() * 0.08,
          radiusEnd: 0.045 + rand() * 0.03,
          tubularSegments: 24,
          radialSegments: 10,
          rippleFreq: 8 + Math.floor(rand() * 8),
          rippleAmp: 0.12,
        },
      });
    }
    return { kind: 'compound', parts };
  }

  // 6. Vase / Vessel / Amphora / Chalice / Fountain / Pod / Egg / Urn / Goblet
  if (/vase|vessel|amphora|chalice|fountain|pod|egg|urn|goblet|relic|capsule|bell|flask/.test(lower)) {
    const profile: Array<[number, number]> = [];
    const steps = 10;
    const h = 1.4 + rand() * 1.1;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const bulge =
        0.18 +
        Math.sin(t * Math.PI) * (0.42 + rand() * 0.35) +
        Math.sin(t * Math.PI * 2.5 + rand()) * 0.12;
      profile.push([Math.max(0.05, i === 0 || i === steps ? 0.18 : bulge), t * h]);
    }
    return {
      kind: 'lathe',
      profile,
      segments: 28,
      flutes: 4 + Math.floor(rand() * 10),
      fluteAmp: 0.04 + rand() * 0.09,
      twistTurns: (rand() - 0.5) * 0.8,
      waveFreq: 3 + Math.floor(rand() * 4),
      waveAmp: 0.02 + rand() * 0.04,
      closedCaps: true,
    };
  }

  // 7. Ribbon / Mobius / Sculpture / Monument / Relic / Loop
  if (/mobius|ribbon|infinity|loop|sculpt|abstract|monument|knot|helix|artifact/.test(lower)) {
    return {
      kind: 'parametric_surface',
      variant: rand() > 0.45 ? 'mobius_ribbon' : 'twisted_torus',
      uSegs: 48,
      vSegs: 16,
      radius: 0.72 + rand() * 0.36,
      tubeRadius: 0.18 + rand() * 0.14,
      twistTurns: 0.5 + Math.floor(rand() * 4) * 0.5,
      harmonicFreqU: 3 + Math.floor(rand() * 5),
      harmonicAmp: 0.08 + rand() * 0.12,
      seed: effectiveSeed,
    };
  }

  // 8. General organic / architectural / sci-fi fallback: ALWAYS unique multi-part or parametric sculpture
  const mode = Math.floor(rand() * 4);
  if (mode === 0) {
    return {
      kind: 'parametric_surface',
      variant: rand() > 0.5 ? 'harmonic_vase' : 'superellipsoid',
      uSegs: 36,
      vSegs: 24,
      radius: baseR,
      height: baseH * (0.7 + Math.min(1.5, avgS * 0.4)),
      e1: 0.45 + rand() * 1.4,
      e2: 0.45 + rand() * 1.4,
      twistTurns: (rand() - 0.5) * 1.2,
      harmonicFreqU: 3 + Math.floor(rand() * 7),
      harmonicFreqV: 2 + Math.floor(rand() * 5),
      harmonicAmp: 0.1 + rand() * 0.18,
      seed: effectiveSeed,
    };
  }
  if (mode === 1) {
    return {
      kind: 'displaced_shell',
      base: rand() > 0.5 ? 'icosahedron' : 'sphere',
      radius: baseR,
      detail: 22,
      noiseKind: rand() > 0.5 ? 'ridged' : 'cellular',
      frequency: 1.6 + rand() * 2.4,
      octaves: 3 + Math.floor(rand() * 2),
      amplitude: 0.18 + rand() * 0.24,
      stretch: [0.85 + rand() * 0.45, 0.8 + rand() * 0.8, 0.85 + rand() * 0.45],
      seed: effectiveSeed,
    };
  }
  if (mode === 2) {
    const sides = 5 + Math.floor(rand() * 7);
    const contour: Array<[number, number]> = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const rr = baseR * (0.55 + rand() * 0.55);
      contour.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    return {
      kind: 'extrude',
      contour,
      depth: 0.9 + rand() * 1.2,
      bevel: 0.05 + rand() * 0.06,
      steps: 6,
      twistTurns: (rand() - 0.5) * 0.6,
      taper: 0.65 + rand() * 0.55,
    };
  }
  return {
    kind: 'compound',
    parts: [
      {
        name: 'core',
        mesh: {
          kind: 'parametric_surface',
          variant: 'rippled_dome',
          uSegs: 32,
          vSegs: 16,
          radius: baseR * 0.92,
          height: baseH * 0.72,
          harmonicFreqU: 4 + Math.floor(rand() * 6),
          harmonicAmp: 0.12,
          seed: effectiveSeed,
        },
      },
      {
        name: 'halo_ring',
        mesh: {
          kind: 'parametric_surface',
          variant: 'twisted_torus',
          uSegs: 32,
          vSegs: 12,
          radius: baseR * 1.18,
          tubeRadius: 0.075,
          twistTurns: 1.5,
          harmonicFreqU: 5,
          harmonicAmp: 0.06,
        },
        offset: [0, baseH * 0.36, 0],
        rotDeg: [24, rand() * 90, 12],
      },
    ],
  };
}

// ---------- Pure Geometry Buffer Builders ----------

function computeVertexNormals(
  positions: Float32Array,
  indices: Uint32Array
): Float32Array {
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3;
    const b = indices[i + 1] * 3;
    const c = indices[i + 2] * 3;
    const abx = positions[b] - positions[a];
    const aby = positions[b + 1] - positions[a + 1];
    const abz = positions[b + 2] - positions[a + 2];
    const acx = positions[c] - positions[a];
    const acy = positions[c + 1] - positions[a + 1];
    const acz = positions[c + 2] - positions[a + 2];
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    normals[a] += nx;
    normals[a + 1] += ny;
    normals[a + 2] += nz;
    normals[b] += nx;
    normals[b + 1] += ny;
    normals[b + 2] += nz;
    normals[c] += nx;
    normals[c + 1] += ny;
    normals[c + 2] += nz;
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
    if (len > 1e-6) {
      normals[i] /= len;
      normals[i + 1] /= len;
      normals[i + 2] /= len;
    } else {
      normals[i] = 0;
      normals[i + 1] = 1;
      normals[i + 2] = 0;
    }
  }
  return normals;
}

function buildGridSurface(
  uSegs: number,
  vSegs: number,
  evalPoint: (u: number, v: number) => [number, number, number]
): ProceduralMeshBuffers {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const vertCount = cols * rows;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = new Uint32Array(uSegs * vSegs * 6);

  let p = 0;
  let uv = 0;
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const [x, y, z] = evalPoint(u, v);
      positions[p++] = Number.isFinite(x) ? x : 0;
      positions[p++] = Number.isFinite(y) ? y : 0;
      positions[p++] = Number.isFinite(z) ? z : 0;
      uvs[uv++] = u;
      uvs[uv++] = v;
    }
  }

  let ii = 0;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices[ii++] = a;
      indices[ii++] = c;
      indices[ii++] = b;
      indices[ii++] = b;
      indices[ii++] = c;
      indices[ii++] = d;
    }
  }
  return { positions, normals: computeVertexNormals(positions, indices), uvs, indices };
}

function evalCatmullRom(
  pts: Array<[number, number, number]>,
  tRaw: number,
  closed: boolean
): [number, number, number] {
  const n = pts.length;
  if (n === 0) return [0, 0, 0];
  if (n === 1) return pts[0];
  const t = Math.max(0, Math.min(1, tRaw));
  const segCount = closed ? n : n - 1;
  const f = t * segCount;
  const i = Math.min(segCount - 1, Math.floor(f));
  const u = f - i;
  const get = (idx: number): [number, number, number] => {
    if (closed) return pts[((idx % n) + n) % n];
    return pts[Math.max(0, Math.min(n - 1, idx))];
  };
  const p0 = get(i - 1);
  const p1 = get(i);
  const p2 = get(i + 1);
  const p3 = get(i + 2);
  const u2 = u * u;
  const u3 = u2 * u;
  const interp = (a: number, b: number, c: number, d: number) =>
    0.5 *
    (2 * b +
      (-a + c) * u +
      (2 * a - 5 * b + 4 * c - d) * u2 +
      (-a + 3 * b - 3 * c + d) * u3);
  return [
    interp(p0[0], p1[0], p2[0], p3[0]),
    interp(p0[1], p1[1], p2[1], p3[1]),
    interp(p0[2], p1[2], p2[2], p3[2]),
  ];
}

export function buildProceduralMeshBuffers(spec: ProceduralMeshSpec): ProceduralMeshBuffers {
  if (spec.kind === 'raw') {
    const vertCount = Math.floor(spec.positions.length / 3);
    const positions = new Float32Array(vertCount * 3);
    for (let i = 0; i < vertCount * 3; i++) {
      positions[i] = Number.isFinite(spec.positions[i]) ? spec.positions[i] : 0;
    }
    const triCount = Math.floor(spec.indices.length / 3);
    const indices = new Uint32Array(triCount * 3);
    for (let i = 0; i < triCount * 3; i++) {
      indices[i] = Math.max(0, Math.min(vertCount - 1, Math.floor(spec.indices[i] || 0)));
    }
    const uvs = new Float32Array(vertCount * 2);
    if (spec.uvs && spec.uvs.length >= vertCount * 2) {
      for (let i = 0; i < vertCount * 2; i++) uvs[i] = Number.isFinite(spec.uvs[i]) ? spec.uvs[i] : 0;
    } else {
      for (let i = 0; i < vertCount; i++) {
        uvs[i * 2] = positions[i * 3] * 0.5 + 0.5;
        uvs[i * 2 + 1] = positions[i * 3 + 1] * 0.5 + 0.5;
      }
    }
    const normals =
      spec.normals && spec.normals.length >= vertCount * 3
        ? new Float32Array(spec.normals.slice(0, vertCount * 3))
        : computeVertexNormals(positions, indices);
    return { positions, normals, uvs, indices };
  }

  if (spec.kind === 'compound') {
    // Merge sub-parts into one combined buffer when callers ask for flat buffers
    const posArr: number[] = [];
    const uvArr: number[] = [];
    const idxArr: number[] = [];
    for (const part of spec.parts) {
      const sub = buildProceduralMeshBuffers(part.mesh);
      const baseVert = posArr.length / 3;
      const [ox, oy, oz] = part.offset ?? [0, 0, 0];
      const [sx, sy, sz] = part.scale ?? [1, 1, 1];
      const [rxDeg, ryDeg, rzDeg] = part.rotDeg ?? [0, 0, 0];
      const rx = (rxDeg * Math.PI) / 180;
      const ry = (ryDeg * Math.PI) / 180;
      const rz = (rzDeg * Math.PI) / 180;
      const cx = Math.cos(rx), snx = Math.sin(rx);
      const cy = Math.cos(ry), sny = Math.sin(ry);
      const cz = Math.cos(rz), snz = Math.sin(rz);
      for (let i = 0; i < sub.positions.length; i += 3) {
        let x = sub.positions[i] * sx;
        let y = sub.positions[i + 1] * sy;
        let z = sub.positions[i + 2] * sz;
        // XYZ Euler
        const y1 = y * cx - z * snx;
        const z1 = y * snx + z * cx;
        const x2 = x * cy + z1 * sny;
        const z2 = -x * sny + z1 * cy;
        const x3 = x2 * cz - y1 * snz;
        const y3 = x2 * snz + y1 * cz;
        posArr.push(x3 + ox, y3 + oy, z2 + oz);
      }
      for (let i = 0; i < sub.uvs.length; i++) uvArr.push(sub.uvs[i]);
      for (let i = 0; i < sub.indices.length; i++) idxArr.push(sub.indices[i] + baseVert);
    }
    const positions = new Float32Array(posArr);
    const uvs = new Float32Array(uvArr);
    const indices = new Uint32Array(idxArr);
    return { positions, normals: computeVertexNormals(positions, indices), uvs, indices };
  }

  if (spec.kind === 'lathe') {
    const segs = Math.max(6, Math.min(96, spec.segments ?? 28));
    const prof = spec.profile.length >= 2 ? spec.profile : [[0.4, 0], [0.4, 1]];
    const flutes = spec.flutes ?? 0;
    const fluteAmp = spec.fluteAmp ?? 0;
    const twist = (spec.twistTurns ?? 0) * Math.PI * 2;
    const waveFreq = spec.waveFreq ?? 0;
    const waveAmp = spec.waveAmp ?? 0;
    return buildGridSurface(segs, prof.length - 1, (u, v) => {
      const fIdx = v * (prof.length - 1);
      const i0 = Math.min(prof.length - 2, Math.floor(fIdx));
      const frac = fIdx - i0;
      const r0 = prof[i0][0] + (prof[i0 + 1][0] - prof[i0][0]) * frac;
      const y = prof[i0][1] + (prof[i0 + 1][1] - prof[i0][1]) * frac;
      const theta = u * Math.PI * 2 + twist * v;
      const fluteMod = flutes > 0 ? 1 + Math.cos(theta * flutes) * fluteAmp : 1;
      const waveMod = waveFreq > 0 ? 1 + Math.sin(v * Math.PI * waveFreq) * waveAmp : 1;
      const r = Math.max(0.002, r0 * fluteMod * waveMod);
      return [Math.cos(theta) * r, y, Math.sin(theta) * r];
    });
  }

  if (spec.kind === 'extrude') {
    const contour = spec.contour.length >= 3 ? spec.contour : [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    const n = contour.length;
    const steps = Math.max(1, Math.min(24, spec.steps ?? 6));
    const depth = Math.max(0.05, spec.depth);
    const twist = (spec.twistTurns ?? 0) * Math.PI * 2;
    const taper = spec.taper ?? 1;
    const bevel = Math.max(0, Math.min(0.4, spec.bevel ?? 0.04));

    const posArr: number[] = [];
    const uvArr: number[] = [];
    const idxArr: number[] = [];

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const z = t * depth;
      const ang = twist * t;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const edgeBevel =
        bevel > 0 && (s === 0 || s === steps) ? Math.max(0.75, 1 - bevel) : 1;
      const scale = (1 + (taper - 1) * t) * edgeBevel;
      for (let i = 0; i <= n; i++) {
        const pt = contour[i % n];
        const px = pt[0] * scale;
        const py = pt[1] * scale;
        posArr.push(px * ca - py * sa, px * sa + py * ca, z);
        uvArr.push(i / n, t);
      }
    }
    const stride = n + 1;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < n; i++) {
        const a = s * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idxArr.push(a, b, c, b, d, c);
      }
    }
    // Front & back triangle fan caps
    const cFront = posArr.length / 3;
    posArr.push(0, 0, 0);
    uvArr.push(0.5, 0.5);
    const cBack = posArr.length / 3;
    posArr.push(0, 0, depth);
    uvArr.push(0.5, 0.5);
    const backOffset = steps * stride;
    for (let i = 0; i < n; i++) {
      idxArr.push(cFront, i + 1, i);
      idxArr.push(cBack, backOffset + i, backOffset + i + 1);
    }
    const positions = new Float32Array(posArr);
    const uvs = new Float32Array(uvArr);
    const indices = new Uint32Array(idxArr);
    return { positions, normals: computeVertexNormals(positions, indices), uvs, indices };
  }

  if (spec.kind === 'tube') {
    const tSegs = Math.max(6, Math.min(96, spec.tubularSegments ?? 28));
    const rSegs = Math.max(4, Math.min(32, spec.radialSegments ?? 12));
    const closed = Boolean(spec.closed);
    const rStart = Math.max(0.01, spec.radiusStart);
    const rEnd = Math.max(0.01, spec.radiusEnd ?? rStart);
    const ripF = spec.rippleFreq ?? 0;
    const ripA = spec.rippleAmp ?? 0;
    return buildGridSurface(rSegs, tSegs, (u, v) => {
      const p = evalCatmullRom(spec.points, v, closed);
      const pPrev = evalCatmullRom(spec.points, Math.max(0, v - 0.01), closed);
      const pNext = evalCatmullRom(spec.points, Math.min(1, v + 0.01), closed);
      let tx = pNext[0] - pPrev[0];
      let ty = pNext[1] - pPrev[1];
      let tz = pNext[2] - pPrev[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      // Stable normal/binormal frame
      let upx = 0, upy = 1, upz = 0;
      if (Math.abs(ty) > 0.92) { upx = 1; upy = 0; upz = 0; }
      let nx = ty * upz - tz * upy;
      let ny = tz * upx - tx * upz;
      let nz = tx * upy - ty * upx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny;
      const by = tz * nx - tx * nz;
      const bz = tx * ny - ty * nx;
      const a = u * Math.PI * 2;
      const baseR = rStart + (rEnd - rStart) * v;
      const r = baseR * (1 + (ripF > 0 ? Math.sin(v * Math.PI * 2 * ripF) * ripA : 0));
      const ca = Math.cos(a) * r;
      const sa = Math.sin(a) * r;
      return [
        p[0] + nx * ca + bx * sa,
        p[1] + ny * ca + by * sa,
        p[2] + nz * ca + bz * sa,
      ];
    });
  }

  if (spec.kind === 'displaced_shell') {
    const detail = Math.max(8, Math.min(48, spec.detail ?? 22));
    const r0 = spec.radius ?? 0.9;
    const h0 = spec.height ?? 2.0;
    const freq = spec.frequency ?? 2.2;
    const oct = spec.octaves ?? 4;
    const amp = spec.amplitude ?? 0.22;
    const [sx, sy, sz] = spec.stretch ?? [1, 1, 1];
    const seed = spec.seed || 1337;
    return buildGridSurface(detail, detail, (u, v) => {
      let x = 0, y = 0, z = 0;
      if (spec.base === 'cylinder') {
        const theta = u * Math.PI * 2;
        x = Math.cos(theta) * r0;
        z = Math.sin(theta) * r0;
        y = (v - 0.5) * h0;
      } else if (spec.base === 'torus') {
        const th = u * Math.PI * 2;
        const ph = v * Math.PI * 2;
        const rr = r0 + Math.cos(ph) * r0 * 0.34;
        x = Math.cos(th) * rr;
        z = Math.sin(th) * rr;
        y = Math.sin(ph) * r0 * 0.34;
      } else {
        // Sphere / icosahedron / box-projected sphere
        const theta = u * Math.PI * 2;
        const phi = v * Math.PI;
        x = Math.sin(phi) * Math.cos(theta);
        y = Math.cos(phi);
        z = Math.sin(phi) * Math.sin(theta);
        if (spec.base === 'box') {
          const m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z), 1e-4);
          x = (x / m) * r0 * 0.85;
          y = (y / m) * r0 * 0.85;
          z = (z / m) * r0 * 0.85;
        } else {
          x *= r0;
          y *= r0;
          z *= r0;
        }
      }
      let n = 0;
      if (spec.noiseKind === 'ridged') {
        n = fbm3D(x * freq, y * freq, z * freq, oct, seed, true) - 0.5;
      } else if (spec.noiseKind === 'cellular') {
        n = Math.abs(Math.sin(x * freq * 2.1 + hash3D(x, y, z, seed)) * Math.cos(y * freq * 2.1) * Math.sin(z * freq * 2.1)) - 0.35;
      } else if (spec.noiseKind === 'harmonic') {
        n = Math.sin(x * freq * 2.4) * Math.cos(y * freq * 2.4) * Math.sin(z * freq * 2.4);
      } else {
        n = fbm3D(x * freq, y * freq, z * freq, oct, seed, false) - 0.5;
      }
      const disp = 1 + n * amp * 2;
      return [x * disp * sx, y * disp * sy, z * disp * sz];
    });
  }

  // Parametric surface variants
  const uSegs = Math.max(8, Math.min(96, spec.uSegs ?? 36));
  const vSegs = Math.max(8, Math.min(64, spec.vSegs ?? 24));
  const rBase = spec.radius ?? 0.9;
  const hBase = spec.height ?? 2.0;
  const e1 = spec.e1 ?? 1;
  const e2 = spec.e2 ?? 1;
  const twist = (spec.twistTurns ?? 0.5) * Math.PI * 2;
  const taper = spec.taper ?? 0.55;
  const fU = spec.harmonicFreqU ?? 4;
  const fV = spec.harmonicFreqV ?? 3;
  const hAmp = spec.harmonicAmp ?? 0.12;
  const turns = spec.turns ?? 2.2;
  const tubeR = spec.tubeRadius ?? 0.24;

  return buildGridSurface(uSegs, vSegs, (u, v) => {
    switch (spec.variant) {
      case 'nautilus': {
        const theta = u * Math.PI * 2 * turns;
        const growth = Math.exp(u * 1.15) * 0.28;
        const majorR = rBase * growth;
        const minorR = tubeR * growth * (1 + Math.sin(theta * fU) * hAmp);
        const phi = v * Math.PI * 2;
        const cr = majorR + Math.cos(phi) * minorR;
        return [
          Math.cos(theta) * cr,
          Math.sin(phi) * minorR + u * rBase * 0.18,
          Math.sin(theta) * cr,
        ];
      }
      case 'twisted_torus': {
        const theta = u * Math.PI * 2;
        const phi = v * Math.PI * 2 + theta * (spec.twistTurns ?? 2);
        const mod = 1 + Math.sin(theta * fU) * Math.cos(phi * fV) * hAmp;
        const cr = rBase + Math.cos(phi) * tubeR * mod;
        return [
          Math.cos(theta) * cr,
          Math.sin(phi) * tubeR * mod,
          Math.sin(theta) * cr,
        ];
      }
      case 'mobius_ribbon': {
        const theta = u * Math.PI * 2;
        const s = (v - 0.5) * 2 * tubeR * 2.1;
        const half = theta * 0.5 * Math.max(1, Math.round(spec.twistTurns ?? 1));
        const mod = 1 + Math.sin(theta * fU) * hAmp * 0.6;
        const rr = (rBase + s * Math.cos(half)) * mod;
        return [
          Math.cos(theta) * rr,
          s * Math.sin(half),
          Math.sin(theta) * rr,
        ];
      }
      case 'rippled_dome': {
        const theta = u * Math.PI * 2;
        const phi = v * Math.PI * 0.5;
        const mod = 1 + Math.sin(theta * fU) * Math.sin(phi * fV * 2) * hAmp;
        const rr = Math.sin(phi) * rBase * mod;
        return [
          Math.cos(theta) * rr,
          Math.cos(phi) * hBase * 0.65 * mod,
          Math.sin(theta) * rr,
        ];
      }
      case 'fluted_spire': {
        const theta = u * Math.PI * 2 + twist * v;
        const profile = (1 - Math.pow(v, 1.35) * (1 - taper)) * (1 + Math.cos(theta * fU) * hAmp);
        const rr = Math.max(0.02, rBase * profile);
        return [Math.cos(theta) * rr, v * hBase, Math.sin(theta) * rr];
      }
      case 'harmonic_vase': {
        const theta = u * Math.PI * 2 + twist * v;
        const body = 0.35 + Math.sin(v * Math.PI) * 0.65;
        const mod = 1 + Math.cos(theta * fU) * hAmp + Math.sin(v * Math.PI * fV) * hAmp * 0.6;
        const rr = Math.max(0.03, rBase * body * mod);
        return [Math.cos(theta) * rr, v * hBase, Math.sin(theta) * rr];
      }
      case 'superellipsoid':
      default: {
        const eta = (v - 0.5) * Math.PI;
        const omega = (u - 0.5) * Math.PI * 2;
        const cosE = signedPow(Math.cos(eta), e1);
        const sinE = signedPow(Math.sin(eta), e1);
        const cosO = signedPow(Math.cos(omega), e2);
        const sinO = signedPow(Math.sin(omega), e2);
        const mod = 1 + Math.sin(omega * fU) * Math.cos(eta * fV) * hAmp * 0.5;
        return [
          cosE * cosO * rBase * mod,
          sinE * hBase * 0.5 * mod + hBase * 0.5,
          cosE * sinO * rBase * mod,
        ];
      }
    }
  });
}

// ---------- Pure PBR Texture Pixel Synthesizer (Seamless Tileable) ----------

export function synthesizePbrTexturePixels(
  spec: ProceduralTextureSpec,
  requestedSize = 128
): ProceduralPbrPixels {
  const size = Math.max(32, Math.min(512, Math.round(requestedSize)));
  const count = size * size;
  const heightField = new Float32Array(count);
  const patternVal = new Float32Array(count);
  const veinMask = new Float32Array(count);

  const seed = spec.seed || 1337;
  const freq = Math.max(1, Math.round(spec.frequency || 5));
  const oct = Math.max(1, Math.min(6, Math.round(spec.octaves || 4)));
  const lac = spec.lacunarity || 2;
  const gain = spec.gain || 0.5;
  const warp = spec.warpStrength ?? 0.2;
  const angleRad = ((spec.angleDeg || 0) * Math.PI) / 180;
  const ca = Math.cos(angleRad);
  const sa = Math.sin(angleRad);
  const pattern = (spec.pattern || 'fbm').toLowerCase();

  for (let y = 0; y < size; y++) {
    const v0 = y / size;
    for (let x = 0; x < size; x++) {
      const u0 = x / size;
      // Periodic rotated UV via integer-safe winding approximation
      const u = ((u0 * ca - v0 * sa) % 1 + 1) % 1;
      const v = ((u0 * sa + v0 * ca) % 1 + 1) % 1;
      const idx = y * size + x;
      let h = 0.5;
      let val = 0.5;
      let vein = 0;

      if (pattern === 'worley' || pattern === 'cellular') {
        const w = periodicWorley(u, v, freq, seed);
        h = pattern === 'cellular' ? 1 - w.f1 : w.f1;
        val = 0.65 * h + 0.35 * w.cellId;
        vein = w.edge < 0.08 ? 1 - w.edge / 0.08 : 0;
      } else if (pattern === 'cracked' || pattern === 'crystalline') {
        const w = periodicWorley(u, v, freq, seed);
        const micro = periodicFbm(u, v, freq * 2, 3, lac, gain, seed + 11);
        const crack = Math.max(0, Math.min(1, 1 - w.edge * 8.5));
        h = pattern === 'crystalline' ? Math.abs(w.cellId - 0.5) * 1.4 + (1 - w.f1) * 0.45 : (1 - crack) * 0.72 + micro * 0.28;
        val = pattern === 'crystalline' ? 0.45 * w.cellId + 0.55 * h : 0.6 * micro + 0.4 * w.cellId;
        vein = crack;
      } else if (pattern === 'ridged') {
        const r = periodicFbm(u, v, freq, oct, lac, gain, seed, true);
        h = r;
        val = r;
        vein = r > 0.72 ? (r - 0.72) / 0.28 : 0;
      } else if (pattern === 'veined' || pattern === 'domain_warp' || pattern === 'nebula') {
        const wu = ((u + (periodicFbm(u, v, freq, 3, lac, gain, seed + 31) - 0.5) * warp) % 1 + 1) % 1;
        const wv = ((v + (periodicFbm(u, v, freq, 3, lac, gain, seed + 79) - 0.5) * warp) % 1 + 1) % 1;
        const n = periodicFbm(wu, wv, freq, oct, lac, gain, seed + 113);
        const sineVein = Math.pow(1 - Math.abs(Math.sin((wu * freq * 0.5 + n * 2.4) * Math.PI)), 5);
        h = pattern === 'veined' ? n * 0.65 + (1 - sineVein) * 0.35 : n;
        val = pattern === 'nebula' ? Math.min(1, n * 0.7 + sineVein * 0.65) : n * 0.72 + sineVein * 0.28;
        vein = sineVein;
      } else if (pattern === 'striated' || pattern === 'strata') {
        const n = periodicFbm(u, v, freq, 3, lac, gain, seed);
        const bands = Math.sin((v * freq * 2 + n * (pattern === 'strata' ? 2.2 : 0.85)) * Math.PI) * 0.5 + 0.5;
        h = bands * 0.7 + n * 0.3;
        val = bands * 0.65 + n * 0.35;
        vein = bands > 0.86 ? (bands - 0.86) / 0.14 : 0;
      } else if (pattern === 'rings') {
        const dx = u0 - 0.5;
        const dy = v0 - 0.5;
        const d = Math.hypot(dx, dy);
        const n = periodicFbm(u0, v0, Math.max(2, Math.floor(freq * 0.5)), 3, lac, gain, seed);
        const rings = Math.sin((d * freq * 4 + n * 1.4) * Math.PI * 2) * 0.5 + 0.5;
        h = rings * 0.65 + n * 0.35;
        val = h;
      } else if (pattern === 'weave') {
        const cells = Math.max(2, freq * 2);
        const tx = Math.floor(u * cells);
        const ty = Math.floor(v * cells);
        const fx = (u * cells) % 1;
        const fy = (v * cells) % 1;
        const over = (tx + ty) % 2 === 0;
        const thread = over ? Math.sin(fy * Math.PI) : Math.sin(fx * Math.PI);
        const edge = over ? Math.sin(fx * Math.PI) : Math.sin(fy * Math.PI);
        h = 0.25 + thread * 0.55 * (0.65 + 0.35 * edge);
        val = over ? 0.35 + h * 0.55 : 0.18 + h * 0.48;
      } else if (pattern === 'circuit') {
        const cells = Math.max(3, freq);
        const gx = u * cells;
        const gy = v * cells;
        const ix = Math.floor(gx);
        const iy = Math.floor(gy);
        const fx = gx - ix;
        const fy = gy - iy;
        const cellH = hashGrid2D(ix, iy, cells, seed);
        const traceH = Math.abs(fx - 0.5) < 0.08 || (cellH > 0.45 && Math.abs(fy - 0.5) < 0.08);
        const via = Math.hypot(fx - 0.5, fy - 0.5) < 0.17 && cellH > 0.55;
        const base = periodicValueNoise(u, v, cells * 2, seed + 5) * 0.2;
        h = via ? 0.96 : traceH ? 0.72 : 0.18 + base;
        val = via ? 1.0 : traceH ? 0.8 : 0.16 + base;
        vein = via || traceH ? 1 : 0;
      } else if (pattern === 'honeycomb') {
        const cells = Math.max(2, freq);
        const hx = u * cells * 1.1547;
        const hy = v * cells;
        const row = Math.floor(hy);
        const gx = hx + (row % 2) * 0.5;
        const fx = (gx % 1) - 0.5;
        const fy = (hy % 1) - 0.5;
        const d = Math.max(Math.abs(fx), Math.abs(fy) * 0.866 + Math.abs(fx) * 0.5);
        const wall = d > 0.4 ? 1 : 0;
        const cellId = hashGrid2D(Math.floor(gx), row, cells + 2, seed);
        h = wall ? 0.86 : 0.25 + (1 - d * 1.8) * 0.35;
        val = wall ? 0.9 : 0.25 + cellId * 0.5;
        vein = wall;
      } else if (pattern === 'scales') {
        const cells = Math.max(3, freq * 1.5);
        const sy = v * cells;
        const row = Math.floor(sy);
        const sx = u * cells + (row % 2) * 0.5;
        const fx = (sx % 1) - 0.5;
        const fy = sy % 1;
        const dist = Math.hypot(fx, fy * 1.1);
        const scaleH = Math.max(0, 1 - dist * 1.6);
        const id = hashGrid2D(Math.floor(sx), row, Math.round(cells) + 2, seed);
        h = 0.2 + scaleH * 0.8;
        val = scaleH * 0.65 + id * 0.35;
      } else if (pattern === 'brushed') {
        const streak = periodicFbm(u0 * 0.25, v0 * 4.5, freq * 2, 2, lac, gain, seed);
        const fine = periodicValueNoise(u0, v0 * 8, freq * 4, seed + 19);
        h = streak * 0.72 + fine * 0.28;
        val = h;
      } else if (pattern === 'spotted') {
        const w = periodicWorley(u, v, freq, seed);
        const spot = Math.max(0, Math.min(1, (0.34 - w.f1) * 4.2));
        const bg = periodicFbm(u, v, freq, 3, lac, gain, seed + 41);
        h = bg * 0.45 + spot * 0.55;
        val = bg * 0.4 + spot * 0.6;
        vein = spot;
      } else if (pattern === 'terrazzo' || pattern === 'mosaic') {
        const w = periodicWorley(u, v, freq * 1.5, seed);
        h = pattern === 'mosaic' ? (w.edge < 0.06 ? 0.15 : 0.75 + w.cellId * 0.2) : 0.5 + w.cellId * 0.35;
        val = pattern === 'mosaic' ? (w.edge < 0.06 ? 0.05 : w.cellId) : w.f1 < 0.36 ? w.cellId : 0.12 + w.f1 * 0.25;
      } else {
        // Default rich fBm + arbitrary pattern hash blend
        const pSeed = hashLabelSeed(pattern, seed);
        const n1 = periodicFbm(u, v, freq, oct, lac, gain, pSeed);
        const w = periodicWorley(u, v, Math.max(2, Math.floor(freq * 0.75)), pSeed + 29);
        h = n1 * 0.72 + (1 - w.f1) * 0.28;
        val = n1 * 0.62 + w.cellId * 0.38;
        vein = w.edge < 0.07 ? 1 - w.edge / 0.07 : 0;
      }

      heightField[idx] = Math.max(0, Math.min(1, h));
      patternVal[idx] = Math.max(0, Math.min(1, val));
      veinMask[idx] = Math.max(0, Math.min(1, vein));
    }
  }

  const albedo = new Uint8ClampedArray(count * 4);
  const roughness = new Uint8ClampedArray(count * 4);
  const normal = new Uint8ClampedArray(count * 4);
  const metalness = new Uint8ClampedArray(count * 4);
  const emissive = new Uint8ClampedArray(count * 4);

  const pal = spec.palette && spec.palette.length >= 2 ? spec.palette : ['#334155', '#64748b', '#cbd5e1'];
  const rMin = Math.max(0.04, Math.min(1, spec.roughnessMin ?? 0.25));
  const rMax = Math.max(rMin, Math.min(1, spec.roughnessMax ?? 0.8));
  const hasMetalVariation = typeof spec.metalMaskThreshold === 'number';
  const mThresh = spec.metalMaskThreshold ?? 0.5;
  const hasEmissive = Boolean(spec.emissiveVeins);
  const [er, eg, eb] = hexToRgb(spec.emissiveHex || '#38bdf8');
  const strength = Math.max(0.4, Math.min(6, spec.bumpScale ?? 2.2));

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const idx = y * size + x;
      const o = idx * 4;

      // Albedo from palette interpolation
      const [cr, cg, cb] = mixPaletteColor(pal, patternVal[idx]);
      albedo[o] = cr;
      albedo[o + 1] = cg;
      albedo[o + 2] = cb;
      albedo[o + 3] = 255;

      // Roughness inversely modulated by height ridges (peaks slightly smoother)
      const rv = Math.round((rMax - (rMax - rMin) * heightField[idx]) * 255);
      roughness[o] = rv;
      roughness[o + 1] = rv;
      roughness[o + 2] = rv;
      roughness[o + 3] = 255;

      // Metalness mask
      const mv = hasMetalVariation ? (heightField[idx] >= mThresh ? 235 : 35) : 0;
      metalness[o] = mv;
      metalness[o + 1] = mv;
      metalness[o + 2] = mv;
      metalness[o + 3] = 255;

      // Emissive veins/traces
      if (hasEmissive) {
        const vm = veinMask[idx];
        emissive[o] = Math.round(er * vm);
        emissive[o + 1] = Math.round(eg * vm);
        emissive[o + 2] = Math.round(eb * vm);
        emissive[o + 3] = 255;
      } else {
        emissive[o + 3] = 255;
      }

      // Tileable Sobel tangent-space normal map
      const tl = heightField[ym * size + xm];
      const tc = heightField[ym * size + x];
      const tr = heightField[ym * size + xp];
      const ml = heightField[y * size + xm];
      const mr = heightField[y * size + xp];
      const bl = heightField[yp * size + xm];
      const bc = heightField[yp * size + x];
      const br = heightField[yp * size + xp];
      const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
      const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz) || 1;
      normal[o] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      normal[o + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      normal[o + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      normal[o + 3] = 255;
    }
  }

  return {
    size,
    albedo,
    roughness,
    normal,
    metalness,
    emissive,
    hasEmissive,
    hasMetalVariation,
  };
}
