/**
 * Werkkzeug-Inspired Procedural Operator Stack, Mesh Deformation, Reactive Kinematics,
 * Portal Visibility Culling, Macro Audio Sequencer, and Safe Ballast Auditor.
 *
 * Pure TypeScript (zero DOM / Three.js / Node dependencies) so browser previews,
 * real-time viewport systems, and node:test suites share identical deterministic math.
 */

export type TextureOpType =
  | 'pattern_noise'
  | 'pattern_cells'
  | 'pattern_wave'
  | 'pattern_glyph'
  | 'blur'
  | 'sharpen_subtract'
  | 'twist'
  | 'distort'
  | 'tint_hsv'
  | 'multiply_blend'
  | 'alpha_mask'
  | 'contrast_calibrate';

export interface TextureOperator {
  id: string;
  type: TextureOpType;
  enabled: boolean;
  label: string;
  params: Record<string, number | string>;
}

export interface ProceduralTextureRecipe {
  id: string;
  name: string;
  description: string;
  seed: number;
  operators: TextureOperator[];
}

export interface EvaluatedTexture {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  normalRgba: Uint8ClampedArray;
  heightField: Float32Array;
  recipeBytes: number;
  packedBytes: number;
  ramBytes: number;
  expansionRatio: number;
  averageContrast: number;
}

export interface ProceduralMesh {
  name: string;
  vertices: Float32Array; // [x,y,z,...]
  indices: Uint32Array;
}

export interface MacroNoteEvent {
  step: number; // 16th-note step index
  midi: number; // MIDI note number (e.g. 36..84)
  durSteps: number;
  vel: number; // 0..1
  wave: 'sawtooth' | 'triangle' | 'square' | 'sine';
}

export interface MacroSoundtrackScore {
  id: string;
  title: string;
  bpm: number;
  loopSteps: number;
  events: MacroNoteEvent[];
}

export interface ReactiveKinematicsInput {
  phaseRad: number;
  speedNorm: number; // 0 (idle) .. 1 (full walk/run)
  climbDir?: -1 | 0 | 1;
  isClimbing?: boolean;
  heavyLimbFactor?: number; // 1.0 = human, 1.35 = heavy boss/golem
}

export interface ReactiveKinematicsPose {
  leftLegRx: number;
  rightLegRx: number;
  leftArmRx: number;
  rightArmRx: number;
  torsoTwistY: number;
  torsoLeanX: number;
  bobY: number;
  headPitchX: number;
  headCounterY: number;
  armTriggerSignal: number; // secondary trigger value derived from leg stride
}

export interface PortalRoom {
  id: string;
  centerX: number;
  centerY: number;
  centerZ: number;
  radius: number;
  portalsTo: string[]; // connected room IDs visible through open doorways
  doorOpen?: boolean;
}

export interface PortalCullResult {
  visibleIds: string[];
  culledIds: string[];
  drawOrder: string[]; // sorted front-to-back by distance to viewer
  savedRatio: number;
}

export interface CodePathEntry {
  id: string;
  category: 'input' | 'menu' | 'collision' | 'climbing' | 'audio' | 'render' | 'debug' | 'unused_experiment';
  hitCount: number;
  bytesEstimate: number;
}

export interface BallastAuditReport {
  totalPaths: number;
  keptPaths: string[];
  protectedUntestedPaths: string[]; // saved from lekktor-style accidental deletion!
  safeToTrimPaths: string[];
  estimatedSavingsBytes: number;
  warnings: string[];
}

export interface ResourceBudgetEntry {
  id: string;
  kind: 'texture' | 'geometry' | 'audio' | 'buffer';
  bytes: number;
  disposed: boolean;
}

export interface ResourceBudgetReport {
  liveBytes: number;
  disposedBytes: number;
  leakedCount: number;
  budgetBytes: number;
  utilizationPct: number;
  entriesByKind: Record<'texture' | 'geometry' | 'audio' | 'buffer', number>;
}

// ---------------------------------------------------------------------------
// Deterministic hash / tileable value noise primitives
// ---------------------------------------------------------------------------
function hash2(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function wrapInt(v: number, period: number): number {
  const m = v % period;
  return m < 0 ? m + period : m;
}

function tileableValueNoise(u: number, v: number, freq: number, seed: number): number {
  const period = Math.max(1, Math.round(freq));
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smoothstep(x - x0);
  const fy = smoothstep(y - y0);

  const wx0 = wrapInt(x0, period);
  const wx1 = wrapInt(x0 + 1, period);
  const wy0 = wrapInt(y0, period);
  const wy1 = wrapInt(y0 + 1, period);

  const n00 = hash2(wx0, wy0, seed);
  const n10 = hash2(wx1, wy0, seed);
  const n01 = hash2(wx0, wy1, seed);
  const n11 = hash2(wx1, wy1, seed);

  const nx0 = n00 + (n10 - n00) * fx;
  const nx1 = n01 + (n11 - n01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

function fbmTileable(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = Math.max(1, baseFreq);
  for (let o = 0; o < Math.max(1, octaves); o += 1) {
    sum += tileableValueNoise(u, v, freq, seed + o * 31) * amp;
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return norm > 0 ? sum / norm : 0;
}

function cellularTileable(u: number, v: number, cells: number, seed: number): number {
  const n = Math.max(2, Math.round(cells));
  const x = u * n;
  const y = v * n;
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  let minD = 10;
  for (let oy = -1; oy <= 1; oy += 1) {
    for (let ox = -1; ox <= 1; ox += 1) {
      const gx = wrapInt(cx + ox, n);
      const gy = wrapInt(cy + oy, n);
      const px = cx + ox + 0.15 + hash2(gx, gy, seed) * 0.7;
      const py = cy + oy + 0.15 + hash2(gx, gy, seed + 17) * 0.7;
      const d = Math.hypot(x - px, y - py);
      if (d < minD) minD = d;
    }
  }
  return clamp01(minD);
}

// ---------------------------------------------------------------------------
// Headless mathematical glyph stroke rasterizer (e.g. letter 'G' -> texture!)
// ---------------------------------------------------------------------------
function evalGlyphMask(u: number, v: number, ch: string): number {
  const c = (ch || 'G').toUpperCase()[0];
  const dx = (u - 0.5) * 2;
  const dy = (v - 0.5) * 2;
  const r = Math.hypot(dx, dy);

  if (c === 'G') {
    // Classic bold geometric 'G' ring + horizontal crossbar + vertical spur (like .kkrieger sewer grate!)
    const ring = r >= 0.42 && r <= 0.72 && !(dx > 0.18 && dy > -0.32 && dy < 0.02);
    const bar = dx >= 0.02 && dx <= 0.70 && dy >= -0.04 && dy <= 0.20;
    const spur = dx >= 0.44 && dx <= 0.70 && dy >= -0.04 && dy <= 0.46;
    return ring || bar || spur ? 1 : 0;
  }
  if (c === 'X') {
    const d1 = Math.abs(dx - dy) < 0.24;
    const d2 = Math.abs(dx + dy) < 0.24;
    return (d1 || d2) && Math.abs(dx) < 0.76 && Math.abs(dy) < 0.76 ? 1 : 0;
  }
  if (c === 'O') {
    return r >= 0.40 && r <= 0.74 ? 1 : 0;
  }
  // Fallback grid emblem
  return Math.abs(Math.sin(u * Math.PI * 3)) > 0.72 || Math.abs(Math.sin(v * Math.PI * 3)) > 0.72 ? 1 : 0;
}

// ---------------------------------------------------------------------------
// Curated Werkkzeug 3 Presets directly inspired by the transcript
// ---------------------------------------------------------------------------
export const WERKKZEUG_PRESETS: ReadonlyArray<ProceduralTextureRecipe> = [
  {
    id: 'wood_grain',
    name: 'Wood Grain',
    description: 'Noise + twirl + turbulence distort + blur-subtract grain + warm tint (Chapter 3).',
    seed: 101,
    operators: [
      { id: 'w1', type: 'pattern_noise', enabled: true, label: 'Base fBm Noise', params: { freq: 6, octaves: 4 } },
      { id: 'w2', type: 'twist', enabled: true, label: 'Radial Twirl', params: { strength: 1.45 } },
      { id: 'w3', type: 'distort', enabled: true, label: 'Wood Ring Warp', params: { freq: 4, amount: 0.11 } },
      { id: 'w4', type: 'sharpen_subtract', enabled: true, label: 'Blur-Subtract Outlines', params: { radius: 2, gain: 1.8 } },
      { id: 'w5', type: 'tint_hsv', enabled: true, label: 'Oak Bark Tint', params: { r: 0.68, g: 0.44, b: 0.24, brightness: 1.05 } },
      { id: 'w6', type: 'contrast_calibrate', enabled: true, label: 'TFT Contrast Calibrate', params: { amount: 0.82 } },
    ],
  },
  {
    id: 'concrete_wall',
    name: 'Concrete Wall',
    description: 'Cellular aggregate + distort + blur-subtract cracks + calibrated slate contrast.',
    seed: 204,
    operators: [
      { id: 'c1', type: 'pattern_cells', enabled: true, label: 'Cellular Aggregate', params: { cells: 8 } },
      { id: 'c2', type: 'distort', enabled: true, label: 'Surface Grit Warp', params: { freq: 8, amount: 0.06 } },
      { id: 'c3', type: 'blur', enabled: true, label: 'Smoothing Blur', params: { radius: 1 } },
      { id: 'c4', type: 'sharpen_subtract', enabled: true, label: 'Edge Crack Outline', params: { radius: 2, gain: 1.65 } },
      { id: 'c5', type: 'tint_hsv', enabled: true, label: 'Industrial Concrete', params: { r: 0.72, g: 0.74, b: 0.76, brightness: 0.96 } },
      { id: 'c6', type: 'contrast_calibrate', enabled: true, label: 'TFT Contrast Calibrate', params: { amount: 0.76 } },
    ],
  },
  {
    id: 'glyph_sewer_grate',
    name: "Letter 'G' Sewer Grate",
    description: "Font glyph 'G' + twirl + noise + alpha cutout metal grate (Chapter 5).",
    seed: 309,
    operators: [
      { id: 'g1', type: 'pattern_glyph', enabled: true, label: "Glyph Mask ('G')", params: { glyph: 'G' } },
      { id: 'g2', type: 'twist', enabled: true, label: 'Vortex Twirl', params: { strength: 0.95 } },
      { id: 'g3', type: 'distort', enabled: true, label: 'Forged Metal Warp', params: { freq: 6, amount: 0.05 } },
      { id: 'g4', type: 'alpha_mask', enabled: true, label: 'Alpha Grate Cutout', params: { threshold: 0.36 } },
      { id: 'g5', type: 'tint_hsv', enabled: true, label: 'Oxidized Steel', params: { r: 0.54, g: 0.68, b: 0.64, brightness: 1.08 } },
      { id: 'g6', type: 'contrast_calibrate', enabled: true, label: 'TFT Contrast Calibrate', params: { amount: 0.85 } },
    ],
  },
  {
    id: 'stone_ashlar',
    name: 'Stone Ashlar',
    description: 'Voronoi masonry + multiply harmonic seam + Sobel bump relief.',
    seed: 412,
    operators: [
      { id: 's1', type: 'pattern_cells', enabled: true, label: 'Ashlar Block Cells', params: { cells: 6 } },
      { id: 's2', type: 'multiply_blend', enabled: true, label: 'Multiply Wave Grid', params: { freq: 4, mix: 0.55 } },
      { id: 's3', type: 'sharpen_subtract', enabled: true, label: 'Mortar Relief', params: { radius: 2, gain: 2.0 } },
      { id: 's4', type: 'tint_hsv', enabled: true, label: 'Carved Limestone', params: { r: 0.78, g: 0.75, b: 0.69, brightness: 1.0 } },
      { id: 's5', type: 'contrast_calibrate', enabled: true, label: 'TFT Contrast Calibrate', params: { amount: 0.8 } },
    ],
  },
  {
    id: 'cyber_circuit_panel',
    name: 'Cyber Circuit Panel',
    description: 'Harmonic wave traces + blur-subtract outlines + emerald copper phosphor tint.',
    seed: 518,
    operators: [
      { id: 'p1', type: 'pattern_wave', enabled: true, label: 'Harmonic Trace Grid', params: { freq: 6, mode: 1 } },
      { id: 'p2', type: 'multiply_blend', enabled: true, label: 'Cell Node Multiply', params: { freq: 5, mix: 0.5 } },
      { id: 'p3', type: 'sharpen_subtract', enabled: true, label: 'PCB Trace Outline', params: { radius: 1, gain: 2.2 } },
      { id: 'p4', type: 'tint_hsv', enabled: true, label: 'Emerald Phosphor', params: { r: 0.24, g: 0.86, b: 0.68, brightness: 1.06 } },
      { id: 'p5', type: 'contrast_calibrate', enabled: true, label: 'TFT Contrast Calibrate', params: { amount: 0.88 } },
    ],
  },
];

// ---------------------------------------------------------------------------
// Compact RLE/Dictionary Macro Packer (kkrunchy-inspired recipe compression)
// ---------------------------------------------------------------------------
const MACRO_DICT: ReadonlyArray<[string, string]> = [
  ['"enabled":true', '~E1'],
  ['"enabled":false', '~E0'],
  ['"type":"sharpen_subtract"', '~TS'],
  ['"type":"contrast_calibrate"', '~TC'],
  ['"type":"pattern_noise"', '~PN'],
  ['"type":"pattern_cells"', '~PC'],
  ['"type":"pattern_wave"', '~PW'],
  ['"type":"pattern_glyph"', '~PG'],
  ['"type":"multiply_blend"', '~MB'],
  ['"type":"alpha_mask"', '~AM'],
  ['"type":"tint_hsv"', '~TH'],
  ['"type":"distort"', '~DI'],
  ['"type":"twist"', '~TW'],
  ['"type":"blur"', '~BL'],
  ['"params":', '~P:'],
  ['"label":', '~L:'],
  ['"operators":', '~O:'],
];

export function packMacroRecipe(recipe: ProceduralTextureRecipe): string {
  let s = JSON.stringify(recipe);
  for (const [full, tok] of MACRO_DICT) {
    s = s.split(full).join(tok);
  }
  return `WKZ3:${s}`;
}

export function unpackMacroRecipe(packed: string): ProceduralTextureRecipe {
  if (!packed.startsWith('WKZ3:')) {
    throw new Error('Invalid WKZ3 macro header');
  }
  let s = packed.slice(5);
  for (let i = MACRO_DICT.length - 1; i >= 0; i -= 1) {
    const [full, tok] = MACRO_DICT[i];
    s = s.split(tok).join(full);
  }
  return JSON.parse(s) as ProceduralTextureRecipe;
}

// ---------------------------------------------------------------------------
// Real-time Texture Operator Stack Evaluator + Sobel Normal Map Derivation
// ---------------------------------------------------------------------------
function blurHeightTileable(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  const r = Math.max(1, Math.min(4, Math.round(radius)));
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const diam = r * 2 + 1;

  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      let acc = 0;
      for (let k = -r; k <= r; k += 1) {
        acc += src[row + wrapInt(x + k, w)];
      }
      tmp[row + x] = acc / diam;
    }
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let acc = 0;
      for (let k = -r; k <= r; k += 1) {
        acc += tmp[wrapInt(y + k, h) * w + x];
      }
      dst[y * w + x] = acc / diam;
    }
  }
  return dst;
}

export function deriveNormalMapFromHeight(
  heightField: Float32Array,
  w: number,
  h: number,
  strength = 2.6
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const ym = wrapInt(y - 1, h);
    const yp = wrapInt(y + 1, h);
    for (let x = 0; x < w; x += 1) {
      const xm = wrapInt(x - 1, w);
      const xp = wrapInt(x + 1, w);

      const tl = heightField[ym * w + xm];
      const tc = heightField[ym * w + x];
      const tr = heightField[ym * w + xp];
      const ml = heightField[y * w + xm];
      const mr = heightField[y * w + xp];
      const bl = heightField[yp * w + xm];
      const bc = heightField[yp * w + x];
      const br = heightField[yp * w + xp];

      const gx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
      const gy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
      const gz = 1.0;
      const invLen = 1 / Math.hypot(gx, gy, gz);

      const idx = (y * w + x) * 4;
      out[idx] = Math.round((-gx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((-gy * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((gz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

export function evaluateProceduralRecipe(
  recipe: ProceduralTextureRecipe,
  resolution = 128
): EvaluatedTexture {
  const w = Math.max(16, Math.min(512, Math.round(resolution)));
  const h = w;
  const count = w * h;

  let scalar: Float32Array = new Float32Array(count);
  const rgba = new Uint8ClampedArray(count * 4);
  let alpha: Float32Array = new Float32Array(count);
  alpha.fill(1);
  let tintR = 1;
  let tintG = 1;
  let tintB = 1;
  let brightness = 1;

  for (const op of recipe.operators) {
    if (!op.enabled) continue;
    const p = op.params;

    switch (op.type) {
      case 'pattern_noise': {
        const freq = Number(p.freq ?? 6);
        const octaves = Number(p.octaves ?? 4);
        for (let y = 0; y < h; y += 1) {
          const v = y / h;
          for (let x = 0; x < w; x += 1) {
            scalar[y * w + x] = fbmTileable(x / w, v, freq, octaves, recipe.seed);
          }
        }
        break;
      }
      case 'pattern_cells': {
        const cells = Number(p.cells ?? 6);
        for (let y = 0; y < h; y += 1) {
          const v = y / h;
          for (let x = 0; x < w; x += 1) {
            scalar[y * w + x] = cellularTileable(x / w, v, cells, recipe.seed + 7);
          }
        }
        break;
      }
      case 'pattern_wave': {
        const freq = Number(p.freq ?? 6);
        const mode = Number(p.mode ?? 0);
        for (let y = 0; y < h; y += 1) {
          const v = y / h;
          for (let x = 0; x < w; x += 1) {
            const u = x / w;
            if (mode === 1) {
              const s1 = Math.sin(u * Math.PI * 2 * freq) * 0.5 + 0.5;
              const s2 = Math.sin(v * Math.PI * 2 * freq) * 0.5 + 0.5;
              scalar[y * w + x] = clamp01((s1 + s2) * 0.5);
            } else {
              const r = Math.hypot(u - 0.5, v - 0.5);
              scalar[y * w + x] = Math.sin(r * Math.PI * 2 * freq) * 0.5 + 0.5;
            }
          }
        }
        break;
      }
      case 'pattern_glyph': {
        const glyph = String(p.glyph ?? 'G');
        for (let y = 0; y < h; y += 1) {
          const v = y / h;
          for (let x = 0; x < w; x += 1) {
            scalar[y * w + x] = evalGlyphMask(x / w, v, glyph);
          }
        }
        break;
      }
      case 'blur': {
        scalar = blurHeightTileable(scalar, w, h, Number(p.radius ?? 1));
        break;
      }
      case 'sharpen_subtract': {
        // Explicit transcript technique: blur -> subtract original -> amplify outline!
        const blurred = blurHeightTileable(scalar, w, h, Number(p.radius ?? 2));
        const gain = Number(p.gain ?? 1.8);
        const next = new Float32Array(count);
        for (let i = 0; i < count; i += 1) {
          const outline = Math.abs(blurred[i] - scalar[i]) * gain;
          next[i] = clamp01(scalar[i] * 0.72 + outline * 0.95);
        }
        scalar = next;
        break;
      }
      case 'twist': {
        const strength = Number(p.strength ?? 1.2);
        const next = new Float32Array(count);
        for (let y = 0; y < h; y += 1) {
          const dy = y / h - 0.5;
          for (let x = 0; x < w; x += 1) {
            const dx = x / w - 0.5;
            const dist = Math.hypot(dx, dy);
            const ang = Math.atan2(dy, dx) + (0.5 - Math.min(0.5, dist)) * strength * 2.4;
            const su = wrapInt(Math.round((0.5 + Math.cos(ang) * dist) * w), w);
            const sv = wrapInt(Math.round((0.5 + Math.sin(ang) * dist) * h), h);
            next[y * w + x] = scalar[sv * w + su];
          }
        }
        scalar = next;
        break;
      }
      case 'distort': {
        const freq = Number(p.freq ?? 5);
        const amount = Number(p.amount ?? 0.08);
        const next = new Float32Array(count);
        for (let y = 0; y < h; y += 1) {
          const v = y / h;
          for (let x = 0; x < w; x += 1) {
            const u = x / w;
            const ox = (fbmTileable(u, v, freq, 2, recipe.seed + 53) - 0.5) * amount * 2;
            const oy = (fbmTileable(u, v, freq, 2, recipe.seed + 97) - 0.5) * amount * 2;
            const su = wrapInt(Math.round((u + ox) * w), w);
            const sv = wrapInt(Math.round((v + oy) * h), h);
            next[y * w + x] = scalar[sv * w + su];
          }
        }
        scalar = next;
        break;
      }
      case 'multiply_blend': {
        const freq = Number(p.freq ?? 4);
        const mix = clamp01(Number(p.mix ?? 0.5));
        for (let y = 0; y < h; y += 1) {
          const v = y / h;
          for (let x = 0; x < w; x += 1) {
            const u = x / w;
            const mod = 0.35 + 0.65 * Math.abs(Math.sin(u * Math.PI * freq) * Math.sin(v * Math.PI * freq));
            const i = y * w + x;
            scalar[i] = clamp01(scalar[i] * (1 - mix) + scalar[i] * mod * mix);
          }
        }
        break;
      }
      case 'alpha_mask': {
        const threshold = clamp01(Number(p.threshold ?? 0.35));
        const nextA = new Float32Array(count);
        for (let i = 0; i < count; i += 1) {
          nextA[i] = scalar[i] >= threshold ? 1.0 : 0.14;
        }
        alpha = nextA;
        break;
      }
      case 'tint_hsv': {
        tintR = clamp01(Number(p.r ?? 1));
        tintG = clamp01(Number(p.g ?? 1));
        tintB = clamp01(Number(p.b ?? 1));
        brightness = Math.max(0.2, Math.min(2.0, Number(p.brightness ?? 1)));
        break;
      }
      case 'contrast_calibrate': {
        // Chapter 12 fiver2/giZMo Assembly 2004 lesson: temper excessive texture contrast for legibility
        const amount = Math.max(0.35, Math.min(1.25, Number(p.amount ?? 0.82)));
        for (let i = 0; i < count; i += 1) {
          scalar[i] = clamp01(0.5 + (scalar[i] - 0.5) * amount);
        }
        break;
      }
    }
  }

  // Compute RGBA albedo + luminance contrast statistic
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < count; i += 1) {
    const val = clamp01(scalar[i] * brightness);
    sum += val;
    sumSq += val * val;
    const o = i * 4;
    rgba[o] = Math.round(clamp01(val * tintR * 1.15) * 255);
    rgba[o + 1] = Math.round(clamp01(val * tintG * 1.15) * 255);
    rgba[o + 2] = Math.round(clamp01(val * tintB * 1.15) * 255);
    rgba[o + 3] = Math.round(alpha[i] * 255);
  }
  const mean = sum / Math.max(1, count);
  const variance = Math.max(0, sumSq / Math.max(1, count) - mean * mean);
  const averageContrast = Math.round(Math.sqrt(variance) * 1000) / 1000;

  const normalRgba = deriveNormalMapFromHeight(scalar, w, h, 2.8);
  const rawRecipeStr = JSON.stringify(recipe);
  const packedStr = packMacroRecipe(recipe);
  const recipeBytes = rawRecipeStr.length;
  const packedBytes = packedStr.length;
  const ramBytes = rgba.byteLength + normalRgba.byteLength;
  const expansionRatio = Math.round((ramBytes / Math.max(1, packedBytes)) * 10) / 10;

  return {
    width: w,
    height: h,
    rgba,
    normalRgba,
    heightField: scalar,
    recipeBytes,
    packedBytes,
    ramBytes,
    expansionRatio,
    averageContrast,
  };
}

// ---------------------------------------------------------------------------
// Chapter 6: Procedural Mesh Primitives + Bend & Twist Deformations
// ---------------------------------------------------------------------------
export function createProceduralCorridor(
  length = 12,
  width = 3.2,
  height = 3.4,
  segments = 16
): ProceduralMesh {
  const segs = Math.max(2, Math.round(segments));
  const verts: number[] = [];
  const idx: number[] = [];
  const hw = width * 0.5;
  const hh = height * 0.5;

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const z = (t - 0.5) * length;
    // 4-corner ring (floor-left, floor-right, ceil-right, ceil-left)
    verts.push(-hw, -hh, z, hw, -hh, z, hw, hh, z, -hw, hh, z);
  }
  for (let i = 0; i < segs; i += 1) {
    const a = i * 4;
    const b = (i + 1) * 4;
    for (let s = 0; s < 4; s += 1) {
      const sn = (s + 1) % 4;
      idx.push(a + s, b + s, b + sn, a + s, b + sn, a + sn);
    }
  }
  return {
    name: 'Linear Corridor',
    vertices: new Float32Array(verts),
    indices: new Uint32Array(idx),
  };
}

/**
 * Turns a compact linear corridor/pillar into a winding curved architectural space (Chapter 6).
 */
export function applyMeshBend(mesh: ProceduralMesh, bendAngleRad: number): ProceduralMesh {
  const out = new Float32Array(mesh.vertices);
  if (Math.abs(bendAngleRad) < 0.001) {
    return { name: mesh.name, vertices: out, indices: new Uint32Array(mesh.indices) };
  }
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 2; i < out.length; i += 3) {
    if (out[i] < minZ) minZ = out[i];
    if (out[i] > maxZ) maxZ = out[i];
  }
  const span = Math.max(0.001, maxZ - minZ);
  const radius = span / bendAngleRad;

  for (let i = 0; i < out.length; i += 3) {
    const x = out[i];
    const y = out[i + 1];
    const z = out[i + 2];
    const theta = ((z - minZ) / span) * bendAngleRad;
    const r = radius - x;
    out[i] = radius - r * Math.cos(theta);
    out[i + 1] = y;
    out[i + 2] = minZ + r * Math.sin(theta);
  }
  return { name: `${mesh.name} (Bent)`, vertices: out, indices: new Uint32Array(mesh.indices) };
}

export function applyMeshTwist(mesh: ProceduralMesh, twistAngleRad: number): ProceduralMesh {
  const out = new Float32Array(mesh.vertices);
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 2; i < out.length; i += 3) {
    if (out[i] < minZ) minZ = out[i];
    if (out[i] > maxZ) maxZ = out[i];
  }
  const span = Math.max(0.001, maxZ - minZ);
  for (let i = 0; i < out.length; i += 3) {
    const x = out[i];
    const y = out[i + 1];
    const z = out[i + 2];
    const a = ((z - minZ) / span - 0.5) * twistAngleRad;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    out[i] = x * ca - y * sa;
    out[i + 1] = x * sa + y * ca;
  }
  return { name: `${mesh.name} (Twisted)`, vertices: out, indices: new Uint32Array(mesh.indices) };
}

// ---------------------------------------------------------------------------
// Chapter 8: Reactive Trigger-Based Character Kinematics (fr-030: candytron)
// ---------------------------------------------------------------------------
/**
 * Replaces rigid linear N64-style limb ramps with phase-lagged trigger operators:
 * leg stride triggers counter-swinging reactive arms, torso counter-twist, vertical
 * anticipation bob, and head stabilization/follow-through.
 */
export function evaluateReactiveKinematics(input: ReactiveKinematicsInput): ReactiveKinematicsPose {
  const heavy = Math.max(0.7, Math.min(1.6, input.heavyLimbFactor ?? 1.0));
  const phase = input.phaseRad;

  if (input.isClimbing) {
    const reach = Math.sin(phase);
    const lagReach = Math.sin(phase - 0.28 * heavy); // trigger lag on secondary limb pull
    const dir = input.climbDir ?? 1;
    return {
      leftLegRx: 0.52 - reach * 0.45,
      rightLegRx: 0.52 + reach * 0.45,
      leftArmRx: 2.08 + lagReach * 0.56,
      rightArmRx: 2.08 - lagReach * 0.56,
      torsoTwistY: lagReach * 0.16,
      torsoLeanX: -0.09,
      bobY: Math.abs(reach) * 0.065,
      headPitchX: dir < 0 ? -0.35 : 0.38,
      headCounterY: -lagReach * 0.12,
      armTriggerSignal: lagReach,
    };
  }

  const sp = clamp01(input.speedNorm);
  if (sp <= 0.001) {
    // Subtle breathing idle settle instead of frozen pose
    const breath = Math.sin(phase * 0.35) * 0.025;
    return {
      leftLegRx: 0,
      rightLegRx: 0,
      leftArmRx: breath,
      rightArmRx: -breath,
      torsoTwistY: 0,
      torsoLeanX: breath * 0.6,
      bobY: breath * 0.4,
      headPitchX: 0,
      headCounterY: 0,
      armTriggerSignal: 0,
    };
  }

  const legRaw = Math.sin(phase);
  // Reactive arm trigger fires slightly behind leg stride with damped overshoot
  const armTrigger = Math.sin(phase - 0.32 * heavy) + 0.12 * Math.sin(phase * 2 - 0.4);
  const bob = Math.abs(Math.cos(phase)) * 0.055 * sp;

  return {
    leftLegRx: legRaw * 0.68 * sp,
    rightLegRx: -legRaw * 0.68 * sp,
    leftArmRx: -armTrigger * 0.58 * heavy * sp,
    rightArmRx: armTrigger * 0.58 * heavy * sp,
    torsoTwistY: armTrigger * 0.14 * sp,
    torsoLeanX: -0.055 * sp,
    bobY: bob,
    headPitchX: Math.sin(phase * 2) * 0.035 * sp,
    headCounterY: -armTrigger * 0.08 * sp,
    armTriggerSignal: armTrigger,
  };
}

// ---------------------------------------------------------------------------
// Chapter 9: Room-and-Portal Visibility Culling + Draw-Call Sorting
// ---------------------------------------------------------------------------
export function cullRoomsByPortals(
  rooms: ReadonlyArray<PortalRoom>,
  viewerX: number,
  viewerY: number,
  viewerZ: number,
  maxPortalDepth = 2
): PortalCullResult {
  if (rooms.length === 0) {
    return { visibleIds: [], culledIds: [], drawOrder: [], savedRatio: 0 };
  }
  const byId = new Map(rooms.map((r) => [r.id, r]));
  // Locate the viewer's containing or nearest room
  let root = rooms[0];
  let bestDist = Infinity;
  for (const r of rooms) {
    const d = Math.hypot(viewerX - r.centerX, viewerY - r.centerY, viewerZ - r.centerZ);
    if (d < bestDist) {
      bestDist = d;
      root = r;
    }
  }

  const visibleSet = new Set<string>([root.id]);
  const queue: Array<{ id: string; depth: number }> = [{ id: root.id, depth: 0 }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.depth >= maxPortalDepth) continue;
    const room = byId.get(cur.id);
    if (!room) continue;
    for (const nextId of room.portalsTo) {
      const next = byId.get(nextId);
      if (!next || visibleSet.has(next.id)) continue;
      if (next.doorOpen === false) continue;
      visibleSet.add(next.id);
      queue.push({ id: next.id, depth: cur.depth + 1 });
    }
  }

  const visibleIds = rooms.filter((r) => visibleSet.has(r.id)).map((r) => r.id);
  const culledIds = rooms.filter((r) => !visibleSet.has(r.id)).map((r) => r.id);
  const drawOrder = [...visibleIds].sort((a, b) => {
    const ra = byId.get(a)!;
    const rb = byId.get(b)!;
    const da = Math.hypot(viewerX - ra.centerX, viewerY - ra.centerY, viewerZ - ra.centerZ);
    const db = Math.hypot(viewerX - rb.centerX, viewerY - rb.centerY, viewerZ - rb.centerZ);
    return da - db; // front-to-back draw sorting
  });

  return {
    visibleIds,
    culledIds,
    drawOrder,
    savedRatio: Math.round((culledIds.length / rooms.length) * 1000) / 1000,
  };
}

// ---------------------------------------------------------------------------
// Chapter 10: Safe Ballast Auditor (lekktor lesson: NEVER strip untested input/collision!)
// ---------------------------------------------------------------------------
const PROTECTED_CATEGORIES = new Set<CodePathEntry['category']>([
  'input',
  'menu',
  'collision',
  'climbing',
  'audio',
]);

export function auditProtectedPaths(paths: ReadonlyArray<CodePathEntry>): BallastAuditReport {
  const keptPaths: string[] = [];
  const protectedUntestedPaths: string[] = [];
  const safeToTrimPaths: string[] = [];
  const warnings: string[] = [];
  let estimatedSavingsBytes = 0;

  for (const p of paths) {
    if (p.hitCount > 0) {
      keptPaths.push(p.id);
    } else if (PROTECTED_CATEGORIES.has(p.category)) {
      keptPaths.push(p.id);
      protectedUntestedPaths.push(p.id);
      warnings.push(
        `Protected untested ${p.category} path "${p.id}" from stripping (avoiding lekktor-style regressions).`
      );
    } else if (p.category === 'debug' || p.category === 'unused_experiment') {
      safeToTrimPaths.push(p.id);
      estimatedSavingsBytes += p.bytesEstimate;
    } else {
      keptPaths.push(p.id);
    }
  }

  return {
    totalPaths: paths.length,
    keptPaths,
    protectedUntestedPaths,
    safeToTrimPaths,
    estimatedSavingsBytes,
    warnings,
  };
}

export function analyzeResourceLifetime(
  entries: ReadonlyArray<ResourceBudgetEntry>,
  budgetBytes = 300 * 1024 * 1024
): ResourceBudgetReport {
  let liveBytes = 0;
  let disposedBytes = 0;
  let leakedCount = 0;
  const entriesByKind: Record<'texture' | 'geometry' | 'audio' | 'buffer', number> = {
    texture: 0,
    geometry: 0,
    audio: 0,
    buffer: 0,
  };

  for (const e of entries) {
    if (e.disposed) {
      disposedBytes += e.bytes;
    } else {
      liveBytes += e.bytes;
      entriesByKind[e.kind] += e.bytes;
      if (e.bytes > 0 && liveBytes > budgetBytes) leakedCount += 1;
    }
  }
  const utilizationPct = Math.round((liveBytes / Math.max(1, budgetBytes)) * 1000) / 10;
  return {
    liveBytes,
    disposedBytes,
    leakedCount,
    budgetBytes,
    utilizationPct,
    entriesByKind,
  };
}

// ---------------------------------------------------------------------------
// Chapter 2: Compact Macro Audio Scores (fr-08 / kb-style procedural synth music)
// ---------------------------------------------------------------------------
export const DEMO_MACRO_SCORES: ReadonlyArray<MacroSoundtrackScore> = [
  {
    id: 'product_pulse',
    title: 'fr-08 Product Pulse',
    bpm: 126,
    loopSteps: 16,
    events: [
      { step: 0, midi: 36, durSteps: 2, vel: 0.72, wave: 'sawtooth' },
      { step: 4, midi: 36, durSteps: 2, vel: 0.65, wave: 'sawtooth' },
      { step: 8, midi: 39, durSteps: 2, vel: 0.70, wave: 'sawtooth' },
      { step: 12, midi: 43, durSteps: 2, vel: 0.75, wave: 'sawtooth' },
      { step: 2, midi: 60, durSteps: 1, vel: 0.36, wave: 'triangle' },
      { step: 6, midi: 63, durSteps: 1, vel: 0.40, wave: 'triangle' },
      { step: 10, midi: 67, durSteps: 1, vel: 0.42, wave: 'triangle' },
      { step: 14, midi: 72, durSteps: 2, vel: 0.38, wave: 'sine' },
    ],
  },
  {
    id: 'kkrieger_corridor',
    title: 'kkrieger Corridor',
    bpm: 112,
    loopSteps: 16,
    events: [
      { step: 0, midi: 33, durSteps: 4, vel: 0.64, wave: 'sawtooth' },
      { step: 4, midi: 34, durSteps: 4, vel: 0.60, wave: 'sawtooth' },
      { step: 8, midi: 33, durSteps: 4, vel: 0.64, wave: 'sawtooth' },
      { step: 12, midi: 31, durSteps: 4, vel: 0.68, wave: 'sawtooth' },
      { step: 3, midi: 57, durSteps: 2, vel: 0.28, wave: 'square' },
      { step: 11, midi: 60, durSteps: 2, vel: 0.28, wave: 'square' },
    ],
  },
  {
    id: 'wonderland_clockwork',
    title: 'Wonderland Clockwork',
    bpm: 132,
    loopSteps: 16,
    events: [
      { step: 0, midi: 64, durSteps: 1, vel: 0.42, wave: 'triangle' },
      { step: 2, midi: 67, durSteps: 1, vel: 0.38, wave: 'triangle' },
      { step: 4, midi: 71, durSteps: 1, vel: 0.44, wave: 'triangle' },
      { step: 6, midi: 67, durSteps: 1, vel: 0.36, wave: 'triangle' },
      { step: 8, midi: 62, durSteps: 1, vel: 0.42, wave: 'triangle' },
      { step: 10, midi: 66, durSteps: 1, vel: 0.38, wave: 'triangle' },
      { step: 12, midi: 69, durSteps: 2, vel: 0.45, wave: 'sine' },
      { step: 0, midi: 40, durSteps: 4, vel: 0.45, wave: 'sine' },
      { step: 8, midi: 38, durSteps: 4, vel: 0.45, wave: 'sine' },
    ],
  },
];

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Default Wonderland/Overworld room portal graph for live culling visualization
export const DEFAULT_STUDIO_PORTAL_ROOMS: ReadonlyArray<PortalRoom> = [
  { id: 'overworld_hub', centerX: 0, centerY: 1, centerZ: 0, radius: 14, portalsTo: ['watchtower', 'rabbit_hole_shaft', 'crag_wall'], doorOpen: true },
  { id: 'watchtower', centerX: 11, centerY: 6, centerZ: 5, radius: 5, portalsTo: ['overworld_hub', 'crag_wall'], doorOpen: true },
  { id: 'crag_wall', centerX: 14.6, centerY: 4, centerZ: -1.1, radius: 5, portalsTo: ['overworld_hub', 'watchtower'], doorOpen: true },
  { id: 'rabbit_hole_shaft', centerX: 7, centerY: -5, centerZ: -2, radius: 3.5, portalsTo: ['overworld_hub', 'uw_hub'], doorOpen: true },
  { id: 'uw_hub', centerX: 0, centerY: -11, centerZ: 0, radius: 10, portalsTo: ['rabbit_hole_shaft', 'uw_tea_room', 'uw_court_room'], doorOpen: true },
  { id: 'uw_tea_room', centerX: -12, centerY: -11, centerZ: 0, radius: 8, portalsTo: ['uw_hub'], doorOpen: true },
  { id: 'uw_court_room', centerX: 12, centerY: -11, centerZ: 0, radius: 8, portalsTo: ['uw_hub'], doorOpen: false },
];
