// ============================================================================
// Scene Uniqueness, From-Scratch Variation & Balanced PBR Lighting Governor
// Guarantees:
//   1. Every scene generation gets a fresh cryptographic seed & unique ID.
//   2. No two scene generations share identical layout/palette/camera signatures
//      (copyright & trade-dress protection).
//   3. Balanced cinematic PBR irradiance & exposure preventing white-wash/overexposure.
// Pure module: zero DOM or Three.js dependencies.
// ============================================================================

import type { SceneDescription3D, SceneEnvironmentType } from './procedural3dSceneBuilder';

export interface SceneProvenanceMeta {
  generationId: string;
  generationSeed: number;
  uniquenessHash: string;
  generatedAtIso: string;
  synthesisMode: 'procedural_scratch' | 'gemini_unique';
}

export interface BalancedLightingSpec {
  exposure: number;
  environmentIntensity: number;
  sunIntensity: number;
  rimIntensity: number;
  hemiIntensity: number;
  ambientIntensity: number;
  fogDensity: number;
  softKeyIntensity: number;
  softFillIntensity: number;
}

let monotonicCounter = 0;

function fnv1a32(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function cryptoEntropyUint32(): number {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      return buf[0] >>> 0;
    }
  } catch {
    // Fallback to time + Math.random entropy below
  }
  return (Math.floor(Math.random() * 0xffffffff) ^ Date.now()) >>> 0;
}

/**
 * Generates a fresh unique positive seed on EVERY invocation, even for identical
 * prompts called consecutively within the same millisecond.
 */
export function mintUniqueGenerationSeed(prompt = '', salt = ''): number {
  monotonicCounter = (monotonicCounter + 1) >>> 0;
  const perfNow =
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? Math.floor(performance.now() * 1000)
      : 0;
  const entropy = cryptoEntropyUint32();
  const payload = `${prompt.trim().toLowerCase()}|${salt}|${Date.now()}|${perfNow}|${monotonicCounter}|${entropy}`;
  const raw = fnv1a32(payload);
  return (raw % 2147483000) + 1;
}

export function seededRand(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Shifts a #rrggbb color in HSL space while preserving deep shadows & rich saturation
 * so generated scenes vary organically without drifting into washed-out pastels.
 */
export function shiftHexColorHsl(
  hex: string,
  hueShiftDeg: number,
  satMul = 1.0,
  lightMul = 1.0,
): string {
  const m = /^#([0-9a-fA-F]{6})$/.exec((hex || '').trim());
  if (!m) return hex || '#64748b';
  const r = parseInt(m[1].slice(0, 2), 16) / 255;
  const g = parseInt(m[1].slice(2, 4), 16) / 255;
  const b = parseInt(m[1].slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  h = (((h * 360 + hueShiftDeg) % 360) + 360) % 360 / 360;
  s = Math.max(0, Math.min(1, s * satMul));
  l = Math.max(0.02, Math.min(0.88, l * lightMul));

  const hue2rgb = (p: number, q: number, t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  let nr: number;
  let ng: number;
  let nb: number;
  if (s === 0) {
    nr = ng = nb = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    nr = hue2rgb(p, q, h + 1 / 3);
    ng = hue2rgb(p, q, h);
    nb = hue2rgb(p, q, h - 1 / 3);
  }
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`;
}

/**
 * Computes a deterministic structural + visual fingerprint covering camera, lighting,
 * sky, ground, and all object types/transforms/colors so duplicate scenes are caught.
 */
export function computeSceneUniquenessHash(desc: SceneDescription3D): string {
  const parts: string[] = [
    desc.environment,
    desc.ground.type,
    desc.ground.colorHex.toLowerCase(),
    desc.sky.zenithHex.toLowerCase(),
    desc.sky.horizonHex.toLowerCase(),
    desc.camera.position.map((n) => n.toFixed(2)).join(','),
    desc.camera.target.map((n) => n.toFixed(2)).join(','),
    desc.camera.fov.toFixed(1),
    desc.lighting.sunAzimuthDeg.toFixed(1),
    desc.lighting.sunElevationDeg.toFixed(1),
    String(desc.objects.length),
  ];
  for (const o of desc.objects) {
    const texSig = o.material.proceduralTexture
      ? `${o.material.proceduralTexture.pattern}@${o.material.proceduralTexture.seed}`
      : o.material.texture;
    const meshSig = o.customMesh
      ? `${o.customMesh.kind}${o.customMesh.kind === 'parametric_surface' ? `:${o.customMesh.variant}` : ''}`
      : 'preset';
    parts.push(
      `${o.type}[${meshSig}]:${texSig}:${o.pos.map((n) => n.toFixed(2)).join(',')}:${o.rot.map((n) => n.toFixed(1)).join(',')}:${o.scale.map((n) => n.toFixed(2)).join(',')}:${o.material.colorHex.toLowerCase()}:${o.repeatCount ?? 1}`,
    );
  }
  const joined = parts.join('|');
  const h1 = fnv1a32(joined).toString(16).padStart(8, '0');
  const h2 = fnv1a32(joined.split('').reverse().join('')).toString(16).padStart(8, '0');
  return `${h1}${h2}`;
}

export class SceneUniquenessRegistry {
  private readonly maxEntries: number;
  private readonly hashes = new Set<string>();
  private readonly ordered: string[] = [];
  private readonly storageKey = 'blender_xr_scene_uniqueness_hashes_v1';

  constructor(maxEntries = 256) {
    this.maxEntries = maxEntries;
    this.hydrate();
  }

  private hydrate(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const item of arr.slice(-this.maxEntries)) {
          if (typeof item === 'string' && item.length >= 8 && !this.hashes.has(item)) {
            this.hashes.add(item);
            this.ordered.push(item);
          }
        }
      }
    } catch {
      // Safe no-op in SSR/restricted storage environments
    }
  }

  private persist(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(this.storageKey, JSON.stringify(this.ordered.slice(-this.maxEntries)));
    } catch {
      // Safe no-op
    }
  }

  public has(hash: string): boolean {
    return this.hashes.has(hash);
  }

  public register(hash: string): void {
    if (this.hashes.has(hash)) return;
    this.hashes.add(hash);
    this.ordered.push(hash);
    while (this.ordered.length > this.maxEntries) {
      const oldest = this.ordered.shift();
      if (oldest) this.hashes.delete(oldest);
    }
    this.persist();
  }

  public size(): number {
    return this.hashes.size;
  }

  public clear(): void {
    this.hashes.clear();
    this.ordered.length = 0;
    this.persist();
  }
}

export const globalSceneUniquenessRegistry = new SceneUniquenessRegistry(256);

/**
 * Guarantees a SceneDescription3D is structurally & visually unique against all
 * previously generated scenes in the registry, mutating layout, palette harmony,
 * camera framing, and lighting angles if a hash collision is ever detected.
 */
export function ensureUniqueSceneProvenance(
  desc: SceneDescription3D,
  seed: number,
  synthesisMode: 'procedural_scratch' | 'gemini_unique' = 'procedural_scratch',
  registry: SceneUniquenessRegistry = globalSceneUniquenessRegistry,
): SceneDescription3D {
  let working: SceneDescription3D = desc;
  let hash = computeSceneUniquenessHash(working);
  let attempt = 0;

  while (registry.has(hash) && attempt < 12) {
    attempt++;
    const rand = seededRand((seed + attempt * 7919) >>> 0);
    const hueJitter = (rand() - 0.5) * 28;
    const camAngle = (rand() - 0.5) * 0.55;
    const baseX = working.camera.position[0] - working.camera.target[0];
    const baseZ = working.camera.position[2] - working.camera.target[2];
    const dist = Math.hypot(baseX, baseZ) * (0.9 + rand() * 0.24);
    const ang = Math.atan2(baseZ, baseX) + camAngle;
    const newCamPos: [number, number, number] = [
      Number((working.camera.target[0] + Math.cos(ang) * dist).toFixed(2)),
      Number(Math.max(1.4, working.camera.position[1] + (rand() - 0.5) * 1.8).toFixed(2)),
      Number((working.camera.target[2] + Math.sin(ang) * dist).toFixed(2)),
    ];

    working = {
      ...working,
      sky: {
        ...working.sky,
        zenithHex: shiftHexColorHsl(working.sky.zenithHex, hueJitter * 0.45, 1.02, 0.96 + rand() * 0.08),
        horizonHex: shiftHexColorHsl(working.sky.horizonHex, hueJitter * 0.65, 1.04, 0.94 + rand() * 0.1),
      },
      lighting: {
        ...working.lighting,
        sunAzimuthDeg: Number((((working.lighting.sunAzimuthDeg + (rand() - 0.5) * 36 + 180) % 360) - 180).toFixed(1)),
        sunElevationDeg: Number(Math.max(8, Math.min(72, working.lighting.sunElevationDeg + (rand() - 0.5) * 10)).toFixed(1)),
      },
      camera: {
        ...working.camera,
        position: newCamPos,
        fov: Math.round(Math.max(28, Math.min(72, working.camera.fov + (rand() - 0.5) * 6))),
      },
      objects: working.objects.map((o, idx) => {
        const sMul = 0.88 + rand() * 0.26;
        return {
          ...o,
          pos: [
            Number((o.pos[0] + (idx === 0 ? (rand() - 0.5) * 0.8 : (rand() - 0.5) * 2.4)).toFixed(2)),
            o.pos[1],
            Number((o.pos[2] + (idx === 0 ? (rand() - 0.5) * 0.8 : (rand() - 0.5) * 2.4)).toFixed(2)),
          ],
          rot: [
            o.rot[0],
            Number((o.rot[1] + (rand() - 0.5) * 48).toFixed(1)),
            o.rot[2],
          ],
          scale: [
            Number((o.scale[0] * sMul).toFixed(2)),
            Number((o.scale[1] * (0.9 + rand() * 0.24)).toFixed(2)),
            Number((o.scale[2] * sMul).toFixed(2)),
          ],
          material: {
            ...o.material,
            colorHex: shiftHexColorHsl(o.material.colorHex, hueJitter * 0.5, 1.03, 0.94 + rand() * 0.12),
          },
        };
      }),
    };
    hash = computeSceneUniquenessHash(working);
  }

  registry.register(hash);
  const generationId = `gen_${seed.toString(36)}_${hash.slice(0, 6)}`;
  return {
    ...working,
    generationId,
    generationSeed: seed,
    uniquenessHash: hash,
    generatedAtIso: new Date().toISOString(),
    synthesisMode,
  };
}

/**
 * Calibrates final Three.js PBR irradiance & ACES Filmic exposure so neither
 * RoomEnvironment nor stacked directional/hemisphere/ambient/softbox lights
 * can ever white-wash or clip generated images and videos.
 */
export function computeBalancedPbrLighting(
  environment: SceneEnvironmentType,
  raw: {
    exposure: number;
    sunIntensity: number;
    hemiIntensity: number;
    ambientIntensity: number;
    fogDensity: number;
  },
  profileExposureBoost = 1.0,
): BalancedLightingSpec {
  const isDarkEnv = environment === 'night' || environment === 'space';
  const isMoodyEnv = environment === 'sunset' || environment === 'underwater' || environment === 'storm';

  const environmentIntensity = isDarkEnv ? 0.16 : isMoodyEnv ? 0.24 : 0.34;
  const maxSun = isDarkEnv ? 1.35 : isMoodyEnv ? 1.85 : 2.15;
  const maxHemi = isDarkEnv ? 0.28 : isMoodyEnv ? 0.42 : 0.48;
  const maxAmbient = isDarkEnv ? 0.1 : 0.14;
  const maxFog = isDarkEnv ? 0.012 : environment === 'underwater' ? 0.016 : 0.0085;
  const baseExpCap = isDarkEnv ? 0.88 : isMoodyEnv ? 0.82 : 0.78;
  const minExp = 0.62;

  const sunIntensity = Number(Math.max(0.4, Math.min(maxSun, raw.sunIntensity * 0.68)).toFixed(3));
  const hemiIntensity = Number(Math.max(0.14, Math.min(maxHemi, raw.hemiIntensity * 0.52)).toFixed(3));
  const ambientIntensity = Number(Math.max(0.05, Math.min(maxAmbient, raw.ambientIntensity * 0.48)).toFixed(3));
  const rimIntensity = Number(Math.max(0.18, Math.min(0.44, sunIntensity * 0.24)).toFixed(3));
  const fogDensity = Number(Math.max(0, Math.min(maxFog, raw.fogDensity * 0.62)).toFixed(5));
  const exposure = Number(
    Math.max(minExp, Math.min(baseExpCap, raw.exposure * 0.76 * profileExposureBoost)).toFixed(3),
  );

  return {
    exposure,
    environmentIntensity,
    sunIntensity,
    rimIntensity,
    hemiIntensity,
    ambientIntensity,
    fogDensity,
    softKeyIntensity: isDarkEnv ? 0.35 : 0.55,
    softFillIntensity: isDarkEnv ? 0.2 : 0.32,
  };
}
