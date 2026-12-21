import type { PickaxeTier } from './redstoneGuide';
import type { BlockAudioMaterial } from './minecraftBlockCraft';
import type { MobBehaviorPolicy, MobKind, WorldEntity } from './minecraftSurvivalGuide';

export type EndlessBiomeId =
  | 'valley'
  | 'forest'
  | 'mountains'
  | 'snow_peaks'
  | 'river'
  | 'lake'
  | 'deep_ocean'
  | 'beach';

export type WorldVoxelKind =
  | 'air'
  | 'water'
  | 'ice'
  | 'grass'
  | 'dirt'
  | 'sand'
  | 'sandstone'
  | 'gravel'
  | 'clay'
  | 'stone'
  | 'cobblestone'
  | 'snow_block'
  | 'oak_log'
  | 'spruce_log'
  | 'oak_leaves'
  | 'spruce_leaves'
  | 'coal_ore'
  | 'iron_ore'
  | 'copper_ore'
  | 'redstone_ore'
  | 'emerald_ore'
  | 'diamond_ore'
  | 'lapis_ore'
  | 'oak_planks'
  | 'short_grass'
  | 'red_flowers'
  | 'sweet_berries'
  | 'redstone_block'
  | 'glass'
  | 'torch'
  | 'lantern'
  | 'bedrock';

export const CORE_MIN_WX = -5;
export const CORE_MAX_WX = 4;
export const CORE_MIN_WZ = -3;
export const CORE_MAX_WZ = 2;

export const WATER_LEVEL = 0;
export const CHUNK_SIZE = 8;
export const WORLD_MIN_Y = -14;
export const WORLD_MAX_Y = 24;
export const UNDERWORLD_FLOOR_Y = -12;
export const RABBIT_HOLE_CENTER = { x: 7.0, z: -2.0 };
export const BED_HOLE_CENTER = { x: -7.0, z: -4.0 };

export function isRabbitHoleShaftXZ(wx: number, wz: number): boolean {
  return wx >= 6 && wx <= 7 && wz >= -3 && wz <= -2;
}

export function isBedHoleShaftXZ(wx: number, wz: number): boolean {
  return wx >= -8 && wx <= -7 && wz >= -5 && wz <= -4;
}

export function isBedroomHouseXZ(wx: number, wz: number): boolean {
  return wx >= -13 && wx <= -6 && wz >= -8 && wz <= -2;
}

export interface EndlessColumnSample {
  wx: number;
  wz: number;
  topY: number;
  biome: EndlessBiomeId;
  hasWater: boolean;
  temperature: number;
  moisture: number;
}

export interface WorldBiomeLandmark {
  id: 'spawn' | 'river_valley' | 'lake' | 'mountain' | 'ocean';
  label: string;
  x: number;
  z: number;
  description: string;
}

export const WORLD_BIOME_LANDMARKS: WorldBiomeLandmark[] = [
  {
    id: 'spawn',
    label: 'Base Yard',
    x: -3.5,
    z: 0.5,
    description: 'Central Redstone & Survival starter hub blended into the surrounding valley.',
  },
  {
    id: 'river_valley',
    label: 'River Valley',
    x: -4.5,
    z: -12.5,
    description: 'Winding crystal river channel cutting through fertile oak & meadow banks.',
  },
  {
    id: 'lake',
    label: 'Crystal Lake',
    x: -16.5,
    z: -15.5,
    description: 'Clear inland lake with clay/sand seabed, swimming fish, and berry shores.',
  },
  {
    id: 'mountain',
    label: 'Mountain Peak',
    x: -20.5,
    z: -20.5,
    description: 'Scenic alpine overlook facing stepped stone & snow cliffs rich in Coal, Iron, Emerald & Diamond ore seams.',
  },
  {
    id: 'ocean',
    label: 'Ocean Coast',
    x: 20.5,
    z: 2.5,
    description: 'Golden sandy shoreline dropping into a vast deep ocean filled with fish.',
  },
];

export interface EndlessWorldStateLike {
  endlessSeed: number;
  endlessDeltas: Record<string, WorldVoxelKind>;
  endlessDeltaRevision: number;
  circuit: { skyLight: number; rows: number; cols: number };
  player: {
    mode: 'survival' | 'creative';
    pickaxe: PickaxeTier;
    hotbar: string[];
    selectedSlot: number;
    inventory: Record<string, number>;
    crouching: boolean;
  };
  survival: {
    health: number;
    armorPoints: number;
    shieldEquipped: boolean;
    shieldRaised: boolean;
    xp: number;
    xpLevel: number;
    swordTier: string;
    axeTier: string;
    enchantments: { pickaxe: string | null; sword: string | null; armor: string | null };
    entities: WorldEntity[];
    spawnMarker?: {
      row: number;
      col: number;
      x: number;
      z: number;
      commemoratedBlock: string | null;
    };
  };
  lastLog: string;
  lastSound: { material: BlockAudioMaterial; event: 'step' | 'place' | 'mine'; label: string };
}

export function isCoreArenaXZ(wx: number, wz: number): boolean {
  return wx >= CORE_MIN_WX && wx <= CORE_MAX_WX && wz >= CORE_MIN_WZ && wz <= CORE_MAX_WZ;
}

export function voxelKey(wx: number, wy: number, wz: number): string {
  return `${wx},${wy},${wz}`;
}

function hash2Int(x: number, z: number, seed: number): number {
  let h = (x * 374761393 + z * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  h = h ^ (h >> 16);
  return (h >>> 0) / 4294967296;
}

function hash3Int(x: number, y: number, z: number, seed: number): number {
  let h = (x * 374761393 + y * 2147483647 + z * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  h = h ^ (h >> 16);
  return (h >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function valueNoise2(x: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = smoothstep(x - xi);
  const zf = smoothstep(z - zi);
  const n00 = hash2Int(xi, zi, seed);
  const n10 = hash2Int(xi + 1, zi, seed);
  const n01 = hash2Int(xi, zi + 1, seed);
  const n11 = hash2Int(xi + 1, zi + 1, seed);
  return lerp(lerp(n00, n10, xf), lerp(n01, n11, xf), zf);
}

function fbm2(x: number, z: number, seed: number, octaves = 3): number {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2(x * freq, z * freq, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

function valueNoise3(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = smoothstep(x - xi);
  const yf = smoothstep(y - yi);
  const zf = smoothstep(z - zi);

  const c000 = hash3Int(xi, yi, zi, seed);
  const c100 = hash3Int(xi + 1, yi, zi, seed);
  const c010 = hash3Int(xi, yi + 1, zi, seed);
  const c110 = hash3Int(xi + 1, yi + 1, zi, seed);
  const c001 = hash3Int(xi, yi, zi + 1, seed);
  const c101 = hash3Int(xi + 1, yi, zi + 1, seed);
  const c011 = hash3Int(xi, yi + 1, zi + 1, seed);
  const c111 = hash3Int(xi + 1, yi + 1, zi + 1, seed);

  const x00 = lerp(c000, c100, xf);
  const x10 = lerp(c010, c110, xf);
  const x01 = lerp(c001, c101, xf);
  const x11 = lerp(c011, c111, xf);
  return lerp(lerp(x00, x10, yf), lerp(x01, x11, yf), zf);
}

export function sampleEndlessColumn(seed: number, wx: number, wz: number): EndlessColumnSample {
  // Distance outside the central 10x6 Redstone arena
  const dxCore = wx < CORE_MIN_WX ? CORE_MIN_WX - wx : wx > CORE_MAX_WX ? wx - CORE_MAX_WX : 0;
  const dzCore = wz < CORE_MIN_WZ ? CORE_MIN_WZ - wz : wz > CORE_MAX_WZ ? wz - CORE_MAX_WZ : 0;
  const distCore = Math.hypot(dxCore, dzCore);

  if (
    distCore === 0 ||
    (wx >= -14 && wx <= -5 && wz >= -9 && wz <= -1) ||
    (wx >= 4 && wx <= 9 && wz >= -4 && wz <= 0)
  ) {
    return {
      wx,
      wz,
      topY: 0,
      biome: 'valley',
      hasWater: false,
      temperature: 0.55,
      moisture: 0.55,
    };
  }

  // Multi-octave endless terrain fields
  const cont = fbm2(wx * 0.017, wz * 0.017, seed + 13, 3); // 0..1 continent vs ocean
  const ridgeRaw = fbm2(wx * 0.024 + 5.2, wz * 0.024 - 2.9, seed + 41, 3);
  const ridge = Math.pow(Math.max(0, 1 - Math.abs(ridgeRaw - 0.5) * 2.8), 1.65);
  const hill = fbm2(wx * 0.055, wz * 0.055, seed + 89, 2);
  const temp = fbm2(wx * 0.015 + 9.4, wz * 0.015 + 3.1, seed + 131, 2);
  const moist = fbm2(wx * 0.021 - 4.7, wz * 0.021 + 8.3, seed + 173, 2);

  // Endless winding rivers
  const warpX = (fbm2(wx * 0.02, wz * 0.02, seed + 211, 2) - 0.5) * 14;
  const warpZ = (fbm2(wx * 0.02, wz * 0.02, seed + 251, 2) - 0.5) * 14;
  const riverVal = fbm2((wx + warpX) * 0.019, (wz + warpZ) * 0.019, seed + 307, 2);
  const riverProximity = Math.max(0, 1 - Math.abs(riverVal - 0.5) / 0.085);

  // Endless procedural height
  let procHeight = 0.75 + (hill - 0.38) * 4.8 + ridge * 17.5;
  if (cont < 0.39) {
    const oceanDepth = smoothstep((0.39 - cont) / 0.2);
    procHeight = lerp(procHeight * 0.3, -4.8, oceanDepth);
  } else if (cont < 0.45) {
    const coastT = smoothstep((cont - 0.39) / 0.06);
    procHeight = lerp(-0.5, Math.max(0.2, procHeight), coastT);
  }

  // Carve endless rivers & local lakes into land above sea level
  const lakeNoise = fbm2(wx * 0.044 - 7.1, wz * 0.044 + 4.3, seed + 409, 2);
  const isProcLake = cont >= 0.43 && ridge < 0.42 && lakeNoise < 0.39;
  if (riverProximity > 0.12 && procHeight > -1.5 && procHeight < 10) {
    procHeight = Math.min(procHeight, lerp(0.8, -1.8, riverProximity));
  }
  if (isProcLake) {
    procHeight = Math.min(procHeight, -2.2);
  }

  // Sculpted recognizable near-world landmarks within ~42m of spawn, seamlessly decaying into infinite terrain
  const rSpawn = Math.hypot(wx, wz);
  const nearBlend = 1 - smoothstep((rSpawn - 40) / 30);

  // Mountain massif NW (-26, -26) rising high to ~wy=19
  const dMtn = Math.hypot(wx + 26, wz + 26);
  const mtnProfile = Math.max(0, 1 - dMtn / 14.5);
  const sculptedMtn = Math.pow(mtnProfile, 1.3) * (18.0 + (hill - 0.5) * 3.5);

  // Crystal Lake (-16.5, -15.5) & River Valley (-4.5, -12.5)
  const dLake = Math.hypot(wx + 16.5, wz + 15.5);
  const lakeFactor = Math.max(0, 1 - dLake / 6.2);
  const riverCurveX = -4.5 + Math.sin((wz + 12.5) * 0.19) * 3.5;
  const inNearRiverBand = wz <= -7 && wz >= -34 && Math.abs(wx - riverCurveX) < 2.6;
  const riverBankNear = wz <= -7 && wz >= -34 && Math.abs(wx - riverCurveX) < 4.8;

  // East Ocean Shore (wx >= 14, broad ocean coast extending east & SE)
  const oceanFactor = wx >= 14 ? smoothstep((wx - 14) / 10) : 0;

  // Combine near-origin landforms smoothly with infinite procedural field
  let heightF = procHeight;
  let finalTemp = temp;
  if (nearBlend > 0.01) {
    let nearH = 1.15 + (hill - 0.42) * 3.4;
    if (sculptedMtn > nearH) nearH = sculptedMtn;
    if (lakeFactor > 0.25) nearH = Math.min(nearH, lerp(1.1, -2.8, smoothstep(lakeFactor)));
    if (inNearRiverBand) nearH = Math.min(nearH, -1.8);
    else if (riverBankNear) nearH = Math.min(nearH, 1.05);
    if (oceanFactor > 0) nearH = lerp(nearH, -4.6, oceanFactor);
    heightF = lerp(procHeight, nearH, nearBlend);
    finalTemp = lerp(temp, 0.58, nearBlend);
  }

  // Smooth transition apron around core arena [distCore 1..7] so player walks straight out at y=1.0
  const apron = smoothstep((distCore - 1.2) / 5.5);
  const finalHeight = lerp(0.0, heightF, apron);
  const topY = Math.max(WORLD_MIN_Y + 1, Math.min(WORLD_MAX_Y - 6, Math.round(finalHeight)));

  const hasWater = topY < WATER_LEVEL;
  let biome: EndlessBiomeId = 'valley';
  if (hasWater && ((inNearRiverBand && nearBlend > 0.3) || (riverProximity > 0.22 && cont >= 0.36))) {
    biome = 'river';
  } else if (hasWater && lakeFactor > 0.25 && nearBlend > 0.3) {
    biome = 'lake';
  } else if (topY <= -3 || (hasWater && ((oceanFactor > 0.35 && nearBlend > 0.3) || cont < 0.39))) {
    biome = 'deep_ocean';
  } else if (hasWater) {
    biome = 'lake';
  } else if (topY >= 13) {
    biome = 'snow_peaks';
  } else if (topY >= 6) {
    biome = 'mountains';
  } else if (topY === 0 && (oceanFactor > 0.08 || (nearBlend < 0.4 && cont < 0.44))) {
    biome = 'beach';
  } else if (moist > 0.48 || (wz > 6 && rSpawn < 42) || dLake < 12) {
    biome = 'forest';
  }

  return {
    wx,
    wz,
    topY,
    biome,
    hasWater,
    temperature: finalTemp,
    moisture: moist,
  };
}

function getTreeSeedAt(
  seed: number,
  wx: number,
  wz: number
): { kind: 'oak' | 'spruce'; topY: number; height: number } | null {
  if (isCoreArenaXZ(wx, wz)) return null;
  if (wx >= -16 && wx <= -4 && wz >= -11 && wz <= 1) return null;
  if (wx >= -4 && wx <= 10 && wz >= -5 && wz <= 2) return null;
  const dxCore = wx < CORE_MIN_WX ? CORE_MIN_WX - wx : wx > CORE_MAX_WX ? wx - CORE_MAX_WX : 0;
  const dzCore = wz < CORE_MIN_WZ ? CORE_MIN_WZ - wz : wz > CORE_MAX_WZ ? wz - CORE_MAX_WZ : 0;
  if (Math.hypot(dxCore, dzCore) < 3.5) return null;

  // Deterministic spacing grid (~4 blocks minimum between trunks)
  const h = hash2Int(wx, wz, seed + 907);
  const col = sampleEndlessColumn(seed, wx, wz);
  if (col.hasWater || col.topY < 0 || col.topY > 11) return null;
  if (col.biome === 'beach') return null;

  const density =
    col.biome === 'forest'
      ? 0.055
      : col.biome === 'valley'
        ? 0.032
        : col.biome === 'mountains'
          ? 0.014
          : 0.008;
  if (h >= density) return null;

  // Avoid two adjacent trunks spawning next to each other
  if (((wx * 73856093) ^ (wz * 19349663)) % 2 !== 0 && h > density * 0.55) {
    return null;
  }

  const kind: 'oak' | 'spruce' = col.topY >= 6 || col.temperature < 0.42 ? 'spruce' : 'oak';
  const height = kind === 'spruce' ? 5 : 4;
  return { kind, topY: col.topY, height };
}

export function getBaseVoxelAt(seed: number, wx: number, wy: number, wz: number): WorldVoxelKind {
  if (wy <= WORLD_MIN_Y) return 'bedrock';
  if (wy > WORLD_MAX_Y) return 'air';

  // Physical White Rabbit Hole shaft dropping straight down to Y = -12 Underworld
  if (isRabbitHoleShaftXZ(wx, wz)) {
    if (wy > UNDERWORLD_FLOOR_Y) return 'air';
    return wy === UNDERWORLD_FLOOR_Y ? 'stone' : 'bedrock';
  }

  // Physical Robot Odyssey Bedroom Bedside Chute dropping straight down to Y = -12 Underworld
  if (isBedHoleShaftXZ(wx, wz)) {
    if (wy > UNDERWORLD_FLOOR_Y) return 'air';
    return wy === UNDERWORLD_FLOOR_Y ? 'stone' : 'bedrock';
  }

  // Robot Odyssey Player's House & Bedroom next to Spawn (-13..-6, -8..-2)
  if (isBedroomHouseXZ(wx, wz)) {
    const isWallX = wx === -13 || wx === -6;
    const isWallZ = wz === -8 || wz === -2;
    const isPerimeter = isWallX || isWallZ;
    const isCorner = isWallX && isWallZ;
    const isEastDoor = wx === -6 && (wz === -4 || wz === -3) && wy >= 1 && wy <= 2;
    const isSouthDoor = (wx === -9 || wx === -8) && wz === -2 && wy >= 1 && wy <= 2;
    const isWindow =
      wy === 2 &&
      ((wx === -6 && wz === -6) ||
        (wx === -11 && wz === -2) ||
        (wx === -13 && wz === -5) ||
        (wx === -10 && wz === -8));

    if (wy === 0) return 'oak_planks';
    if (wy >= 1 && wy <= 3) {
      if (isEastDoor || isSouthDoor) return 'air';
      if (isWindow) return 'glass';
      if (isCorner) return 'oak_log';
      if (isPerimeter) return 'oak_planks';
      if (wy === 2 && wx === -12 && wz === -7) return 'torch';
      return 'air';
    }
    if (wy === 4) {
      if (wx >= -9 && wx <= -8 && wz >= -5 && wz <= -4) return 'glass';
      return isPerimeter ? 'cobblestone' : 'oak_planks';
    }
    if (wy === 5 && !isPerimeter) {
      return wx >= -9 && wx <= -8 && wz >= -5 && wz <= -4 ? 'glass' : 'oak_planks';
    }
    if (wy > 5) return 'air';
  }

  // Subterranean Y = -12 Robot Odyssey Underworld cavern stratum beneath starter zone
  if (
    wy > UNDERWORLD_FLOOR_Y &&
    wy <= -8 &&
    wx >= -18 &&
    wx <= 18 &&
    wz >= -14 &&
    wz <= 14
  ) {
    return 'air';
  }
  if (wy === UNDERWORLD_FLOOR_Y && wx >= -18 && wx <= 18 && wz >= -14 && wz <= 14) {
    return (Math.abs(wx) + Math.abs(wz)) % 7 === 0 ? 'redstone_ore' : 'stone';
  }

  // Core [0..5]x[0..9] arena owns wy >= 0; endless world provides underground stone/bedrock below it
  if (isCoreArenaXZ(wx, wz)) {
    if (wy >= 0) return 'air';
    return 'stone';
  }

  const col = sampleEndlessColumn(seed, wx, wz);

  if (wy < col.topY) {
    // Subsurface rock & stratified ores
    if (wy >= col.topY - 2 && col.topY <= 4 && col.biome !== 'mountains' && col.biome !== 'snow_peaks') {
      return col.biome === 'beach' ? 'sandstone' : 'dirt';
    }
    const oreH = hash3Int(wx, wy, wz, seed + 521);
    const vein = valueNoise3(wx * 0.32, wy * 0.32, wz * 0.32, seed + 613);
    if (wy <= -2 && vein > 0.78 && oreH < 0.35) return 'diamond_ore';
    if (wy <= 2 && vein > 0.74 && oreH < 0.25) return 'lapis_ore';
    if (wy <= 4 && vein > 0.72 && oreH < 0.32) return 'redstone_ore';
    if (col.topY >= 8 && vein > 0.71 && oreH < 0.3) return 'emerald_ore';
    if (vein > 0.67 && oreH < 0.45) return 'iron_ore';
    if (vein > 0.65 && oreH >= 0.45 && oreH < 0.75) return 'coal_ore';
    if (vein > 0.68 && oreH >= 0.75) return 'copper_ore';
    return 'stone';
  }

  if (wy === col.topY) {
    if (col.hasWater) {
      const bedH = hash2Int(wx, wz, seed + 77);
      if (col.biome === 'lake' && bedH > 0.55) return 'clay';
      if (col.biome === 'river' && bedH > 0.48) return 'gravel';
      return bedH > 0.78 ? 'clay' : 'sand';
    }
    if (col.biome === 'snow_peaks' || wy >= 14) return 'snow_block';
    if (col.biome === 'mountains') {
      const cliffOre = hash3Int(wx, wy, wz, seed + 521);
      if (wy >= 8 && cliffOre > 0.945) return 'emerald_ore';
      if (cliffOre > 0.915) return 'iron_ore';
      if (cliffOre > 0.885) return 'coal_ore';
      return wy >= 11 ? 'snow_block' : 'stone';
    }
    if (col.biome === 'beach') return 'sand';
    return 'grass';
  }

  // Water fill up to WATER_LEVEL
  if (wy > col.topY && wy <= WATER_LEVEL && col.hasWater) {
    if (wy === WATER_LEVEL && col.temperature < 0.22) return 'ice';
    return 'water';
  }

  // Trees & canopy (checked across nearby 5x5 root columns so canopies never clip across chunk boundaries)
  if (wy > col.topY && wy <= col.topY + 8) {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        const root = getTreeSeedAt(seed, wx + dx, wz + dz);
        if (!root) continue;
        const relY = wy - root.topY;
        if (relY < 1 || relY > root.height + 2) continue;
        if (dx === 0 && dz === 0 && relY <= root.height) {
          return root.kind === 'spruce' ? 'spruce_log' : 'oak_log';
        }
        const adx = Math.abs(dx);
        const adz = Math.abs(dz);
        if (root.kind === 'oak') {
          if (relY >= root.height - 1 && relY <= root.height + 1) {
            const rad = relY === root.height + 1 ? 1 : 2;
            if (adx <= rad && adz <= rad && !(adx === 2 && adz === 2 && relY === root.height)) {
              return 'oak_leaves';
            }
          }
        } else {
          // Tapered spruce pine cone
          if (relY === root.height + 1 && adx === 0 && adz === 0) return 'spruce_leaves';
          if (relY === root.height && adx <= 1 && adz <= 1) return 'spruce_leaves';
          if ((relY === root.height - 1 || relY === root.height - 2) && adx <= 2 && adz <= 2 && adx + adz <= 3) {
            return 'spruce_leaves';
          }
        }
      }
    }

    // Ground flora (tall grass, poppies, sweet berries) right on grass blocks
    if (wy === col.topY + 1 && !col.hasWater && (col.biome === 'valley' || col.biome === 'forest')) {
      const f = hash2Int(wx, wz, seed + 1093);
      if (f < 0.025) return 'red_flowers';
      if (f >= 0.025 && f < 0.042) return 'sweet_berries';
      if (f >= 0.042 && f < 0.1) return 'short_grass';
    }
  }

  return 'air';
}

export function getVoxelAt(
  seed: number,
  deltas: Record<string, WorldVoxelKind> | undefined,
  wx: number,
  wy: number,
  wz: number
): WorldVoxelKind {
  if (deltas) {
    const k = voxelKey(wx, wy, wz);
    const over = deltas[k];
    if (over !== undefined) return over;
  }
  return getBaseVoxelAt(seed, wx, wy, wz);
}

export function isVoxelSolid(v: WorldVoxelKind): boolean {
  return (
    v !== 'air' &&
    v !== 'water' &&
    v !== 'short_grass' &&
    v !== 'red_flowers' &&
    v !== 'sweet_berries' &&
    v !== 'torch'
  );
}

export function isVoxelTargetable(v: WorldVoxelKind): boolean {
  return v !== 'air' && v !== 'water';
}

export interface EndlessSurfaceQuery {
  groundY: number;
  inWater: boolean;
  waterSurfaceY: number | null;
  topSolidY: number;
  biome: EndlessBiomeId;
}

export function getEndlessSurfaceHeightAt(
  seed: number,
  deltas: Record<string, WorldVoxelKind> | undefined,
  x: number,
  z: number,
  refY?: number
): EndlessSurfaceQuery {
  const wx = Math.floor(x);
  const wz = Math.floor(z);
  const col = sampleEndlessColumn(seed, wx, wz);

  if (isRabbitHoleShaftXZ(wx, wz) || isBedHoleShaftXZ(wx, wz)) {
    return {
      groundY: UNDERWORLD_FLOOR_Y + 1.0,
      inWater: false,
      waterSurfaceY: null,
      topSolidY: UNDERWORLD_FLOOR_Y,
      biome: col.biome,
    };
  }

  if (isCoreArenaXZ(wx, wz)) {
    return {
      groundY: 1.0,
      inWater: false,
      waterSurfaceY: null,
      topSolidY: 0,
      biome: 'valley',
    };
  }

  const maxScan = refY !== undefined ? Math.min(WORLD_MAX_Y, Math.floor(refY + 1.6)) : WORLD_MAX_Y;
  let topSolidY = WORLD_MIN_Y;
  let inWater = false;
  let waterSurfaceY: number | null = null;

  for (let wy = maxScan; wy >= WORLD_MIN_Y; wy--) {
    const v = getVoxelAt(seed, deltas, wx, wy, wz);
    if (v === 'water') {
      inWater = true;
      if (waterSurfaceY === null) waterSurfaceY = wy + 0.85;
      continue;
    }
    if (isVoxelSolid(v)) {
      if (
        (v === 'oak_leaves' || v === 'spruce_leaves') &&
        (refY === undefined || wy + 1 > refY + 0.35)
      ) {
        continue;
      }
      topSolidY = wy;
      break;
    }
  }

  const solidTopSurface = topSolidY + 1.0;
  if (inWater && waterSurfaceY !== null && solidTopSurface <= waterSurfaceY) {
    return {
      groundY: Math.max(solidTopSurface, waterSurfaceY - 0.55),
      inWater: true,
      waterSurfaceY,
      topSolidY,
      biome: col.biome,
    };
  }

  return {
    groundY: solidTopSurface,
    inWater: false,
    waterSurfaceY: null,
    topSolidY,
    biome: col.biome,
  };
}

export interface VoxelRaycastHit {
  wx: number;
  wy: number;
  wz: number;
  voxel: WorldVoxelKind;
  normal: [number, number, number];
  distance: number;
}

export function raycastEndlessVoxels(
  seed: number,
  deltas: Record<string, WorldVoxelKind> | undefined,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDistance = 14
): VoxelRaycastHit | null {
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-6) return null;
  const rdx = dx / len;
  const rdy = dy / len;
  const rdz = dz / len;

  let wx = Math.floor(ox);
  let wy = Math.floor(oy);
  let wz = Math.floor(oz);

  const stepX = rdx >= 0 ? 1 : -1;
  const stepY = rdy >= 0 ? 1 : -1;
  const stepZ = rdz >= 0 ? 1 : -1;

  const tDeltaX = Math.abs(rdx) < 1e-8 ? 1e9 : Math.abs(1 / rdx);
  const tDeltaY = Math.abs(rdy) < 1e-8 ? 1e9 : Math.abs(1 / rdy);
  const tDeltaZ = Math.abs(rdz) < 1e-8 ? 1e9 : Math.abs(1 / rdz);

  let tMaxX =
    Math.abs(rdx) < 1e-8 ? 1e9 : (rdx >= 0 ? wx + 1 - ox : ox - wx) * tDeltaX;
  let tMaxY =
    Math.abs(rdy) < 1e-8 ? 1e9 : (rdy >= 0 ? wy + 1 - oy : oy - wy) * tDeltaY;
  let tMaxZ =
    Math.abs(rdz) < 1e-8 ? 1e9 : (rdz >= 0 ? wz + 1 - oz : oz - wz) * tDeltaZ;

  let lastNormal: [number, number, number] = [0, 1, 0];
  let dist = 0;

  for (let i = 0; i < 64; i++) {
    if (wy >= WORLD_MIN_Y && wy <= WORLD_MAX_Y) {
      // Skip wy >= 0 inside core arena so interactive Three.js Redstone meshes handle it
      if (!(isCoreArenaXZ(wx, wz) && wy >= 0)) {
        const v = getVoxelAt(seed, deltas, wx, wy, wz);
        if (isVoxelTargetable(v) && dist > 0.15) {
          return { wx, wy, wz, voxel: v, normal: lastNormal, distance: dist };
        }
      }
    }

    if (tMaxX < tMaxY && tMaxX < tMaxZ) {
      dist = tMaxX;
      tMaxX += tDeltaX;
      wx += stepX;
      lastNormal = [-stepX, 0, 0];
    } else if (tMaxY < tMaxZ) {
      dist = tMaxY;
      tMaxY += tDeltaY;
      wy += stepY;
      lastNormal = [0, -stepY, 0];
    } else {
      dist = tMaxZ;
      tMaxZ += tDeltaZ;
      wz += stepZ;
      lastNormal = [0, 0, -stepZ];
    }

    if (dist > maxDistance) break;
  }

  return null;
}

const VOXEL_DROP_TABLE: Record<
  Exclude<WorldVoxelKind, 'air'>,
  { item: string; qty: number; xp: number; audio: BlockAudioMaterial; particleHex: string; label: string }
> = {
  water: { item: 'water_bucket', qty: 1, xp: 0, audio: 'grass', particleHex: '#3b82f6', label: 'Water' },
  ice: { item: 'ice_block', qty: 1, xp: 1, audio: 'quartz', particleHex: '#bae6fd', label: 'Ice Block' },
  grass: { item: 'dirt', qty: 1, xp: 0, audio: 'grass', particleHex: '#4ade80', label: 'Grass Block' },
  dirt: { item: 'dirt', qty: 1, xp: 0, audio: 'grass', particleHex: '#784c2a', label: 'Dirt' },
  sand: { item: 'sand', qty: 1, xp: 0, audio: 'grass', particleHex: '#ebd494', label: 'Sand' },
  sandstone: { item: 'sandstone', qty: 1, xp: 0, audio: 'stone', particleHex: '#e2c985', label: 'Sandstone' },
  gravel: { item: 'gravel', qty: 1, xp: 1, audio: 'stone', particleHex: '#94a3b8', label: 'Gravel' },
  clay: { item: 'clay', qty: 2, xp: 1, audio: 'grass', particleHex: '#94a3b8', label: 'Clay' },
  stone: { item: 'cobblestone', qty: 1, xp: 0, audio: 'stone', particleHex: '#71717a', label: 'Stone' },
  cobblestone: { item: 'cobblestone', qty: 1, xp: 0, audio: 'stone', particleHex: '#64748b', label: 'Cobblestone' },
  snow_block: { item: 'snowball', qty: 2, xp: 0, audio: 'grass', particleHex: '#f8fafc', label: 'Snow' },
  oak_log: { item: 'oak_log', qty: 1, xp: 1, audio: 'wood', particleHex: '#785531', label: 'Oak Log' },
  spruce_log: { item: 'oak_log', qty: 1, xp: 1, audio: 'wood', particleHex: '#4a321b', label: 'Spruce Log' },
  oak_leaves: { item: 'oak_sapling', qty: 1, xp: 0, audio: 'grass', particleHex: '#22c55e', label: 'Oak Leaves' },
  spruce_leaves: { item: 'oak_sapling', qty: 1, xp: 0, audio: 'grass', particleHex: '#15803d', label: 'Spruce Leaves' },
  coal_ore: { item: 'coal', qty: 2, xp: 2, audio: 'stone', particleHex: '#1f2937', label: 'Coal Ore' },
  iron_ore: { item: 'raw_iron', qty: 1, xp: 2, audio: 'stone', particleHex: '#fed7aa', label: 'Iron Ore' },
  copper_ore: { item: 'raw_copper', qty: 2, xp: 1, audio: 'copper', particleHex: '#ea580c', label: 'Copper Ore' },
  redstone_ore: { item: 'redstone_dust', qty: 4, xp: 3, audio: 'stone', particleHex: '#ef4444', label: 'Redstone Ore' },
  emerald_ore: { item: 'emerald', qty: 1, xp: 4, audio: 'amethyst', particleHex: '#22c55e', label: 'Emerald Ore' },
  diamond_ore: { item: 'diamond', qty: 1, xp: 5, audio: 'quartz', particleHex: '#22d3ee', label: 'Diamond Ore' },
  lapis_ore: { item: 'lapis', qty: 3, xp: 3, audio: 'stone', particleHex: '#2563eb', label: 'Lapis Ore' },
  oak_planks: { item: 'planks', qty: 1, xp: 0, audio: 'wood', particleHex: '#a8814a', label: 'Oak Planks' },
  short_grass: { item: 'wheat_crop', qty: 1, xp: 0, audio: 'grass', particleHex: '#22c55e', label: 'Tall Grass' },
  red_flowers: { item: 'red_flowers', qty: 1, xp: 0, audio: 'grass', particleHex: '#ef4444', label: 'Poppy Flower' },
  sweet_berries: { item: 'sweet_berries', qty: 2, xp: 1, audio: 'grass', particleHex: '#dc2626', label: 'Sweet Berries' },
  redstone_block: { item: 'redstone_block', qty: 1, xp: 1, audio: 'stone', particleHex: '#dc2626', label: 'Redstone Block' },
  glass: { item: 'base_glass', qty: 1, xp: 0, audio: 'quartz', particleHex: '#bae6fd', label: 'Glass' },
  torch: { item: 'torch', qty: 1, xp: 0, audio: 'wood', particleHex: '#fbbf24', label: 'Torch' },
  lantern: { item: 'lantern', qty: 1, xp: 0, audio: 'copper', particleHex: '#f59e0b', label: 'Lantern' },
  bedrock: { item: 'cobblestone', qty: 1, xp: 0, audio: 'stone', particleHex: '#3f3f46', label: 'Bedrock' },
};

export function getEndlessVoxelParticleColor(v: WorldVoxelKind): string {
  if (v === 'air') return '#94a3b8';
  return VOXEL_DROP_TABLE[v]?.particleHex || '#94a3b8';
}

export function mineEndlessVoxel(
  world: EndlessWorldStateLike,
  wx: number,
  wy: number,
  wz: number
): { mined: boolean; voxel: WorldVoxelKind; droppedItem: string | null; qty: number; particleHex: string } {
  if (wy <= WORLD_MIN_Y) {
    world.lastLog = 'Deep abyss Bedrock cannot be broken.';
    return { mined: false, voxel: 'bedrock', droppedItem: null, qty: 0, particleHex: '#27272a' };
  }
  const current = getVoxelAt(world.endlessSeed, world.endlessDeltas, wx, wy, wz);
  if (current === 'air') {
    return { mined: false, voxel: 'air', droppedItem: null, qty: 0, particleHex: '#94a3b8' };
  }

  const drop = VOXEL_DROP_TABLE[current];
  let actualDrop = drop.item;
  let actualQty = drop.qty;
  let actualXp = drop.xp;

  // High-tier ores reward Iron+ pickaxe with full gems/dust; lower pickaxes yield Cobblestone pebbles
  const needsIron = current === 'redstone_ore' || current === 'diamond_ore' || current === 'emerald_ore';
  const hasIronPlus =
    world.player.mode === 'creative' ||
    world.player.pickaxe === 'iron' ||
    world.player.pickaxe === 'diamond' ||
    world.player.pickaxe === 'netherite';

  if (needsIron && !hasIronPlus) {
    actualDrop = 'cobblestone';
    actualQty = 1;
    actualXp = 0;
  }

  // Breaking ice over a lake/river reveals water & catches a fish!
  if (current === 'ice' && wy <= WATER_LEVEL) {
    world.endlessDeltas[voxelKey(wx, wy, wz)] = 'water';
    actualDrop = 'raw_cod';
    actualQty = 1;
  } else {
    world.endlessDeltas[voxelKey(wx, wy, wz)] = 'air';
  }
  world.endlessDeltaRevision += 1;

  if (world.player.mode === 'survival') {
    world.player.inventory[actualDrop] = (world.player.inventory[actualDrop] || 0) + actualQty;
    if (current === 'gravel' && Math.abs(wx + wz) % 4 === 0) {
      world.player.inventory.flint = (world.player.inventory.flint || 0) + 1;
    }
    if (actualXp > 0) {
      world.survival.xp += actualXp;
      world.survival.xpLevel = Math.floor(world.survival.xp / 10);
    }
  }

  if (world.survival.spawnMarker && !world.survival.spawnMarker.commemoratedBlock) {
    world.survival.spawnMarker.commemoratedBlock = drop.label;
  }

  world.lastSound = {
    material: drop.audio,
    event: 'mine',
    label: `Mined ${drop.label}`,
  };
  world.lastLog =
    needsIron && !hasIronPlus
      ? `Mined ${drop.label} at [${wx},${wy},${wz}] (need Iron Pickaxe for pure gem) -> +1 Cobblestone.`
      : `Mined ${drop.label} at [${wx},${wy},${wz}] -> +${actualQty} ${actualDrop.replace(/_/g, ' ')}!`;

  return {
    mined: true,
    voxel: current,
    droppedItem: actualDrop,
    qty: actualQty,
    particleHex: drop.particleHex,
  };
}

const ITEM_TO_ENDLESS_VOXEL: Record<string, WorldVoxelKind> = {
  base_stone: 'stone',
  base_wood: 'oak_planks',
  base_glass: 'glass',
  cobblestone: 'cobblestone',
  oak_log: 'oak_log',
  redstone_block: 'redstone_block',
  redstone_ore: 'redstone_ore',
  emerald_ore: 'emerald_ore',
  torch: 'torch',
  lantern: 'lantern',
  water: 'water',
  red_flowers: 'red_flowers',
  oak_sapling: 'oak_leaves',
  sand: 'sand',
  dirt: 'dirt',
};

export function placeEndlessVoxel(
  world: EndlessWorldStateLike,
  wx: number,
  wy: number,
  wz: number,
  explicitItemId?: string
): { placed: boolean; voxel: WorldVoxelKind } {
  if (wy <= WORLD_MIN_Y || wy > WORLD_MAX_Y) {
    return { placed: false, voxel: 'air' };
  }
  const existing = getVoxelAt(world.endlessSeed, world.endlessDeltas, wx, wy, wz);
  if (existing !== 'air' && existing !== 'water' && existing !== 'short_grass') {
    return { placed: false, voxel: existing };
  }

  const itemId = explicitItemId || world.player.hotbar[world.player.selectedSlot] || 'base_stone';
  const targetVoxel: WorldVoxelKind = ITEM_TO_ENDLESS_VOXEL[itemId] || 'cobblestone';
  const invKey = itemId === 'wire' ? 'redstone_dust' : itemId === 'base_stone' ? 'cobblestone' : itemId;

  if (world.player.mode === 'survival') {
    const qty = world.player.inventory[invKey] ?? world.player.inventory[itemId] ?? 0;
    if (qty <= 0) {
      world.lastLog = `Out of ${itemId.replace(/_/g, ' ')} to place in world!`;
      return { placed: false, voxel: 'air' };
    }
    if ((world.player.inventory[invKey] ?? 0) > 0) world.player.inventory[invKey] -= 1;
    else world.player.inventory[itemId] -= 1;
  }

  world.endlessDeltas[voxelKey(wx, wy, wz)] = targetVoxel;
  world.endlessDeltaRevision += 1;
  world.lastLog = `Placed ${targetVoxel.replace(/_/g, ' ')} at [${wx},${wy},${wz}].`;
  return { placed: true, voxel: targetVoxel };
}

// ---------- Autonomous Endless Wildlife, Enemies & Combat AI ----------

function defaultBehaviorForKind(kind: MobKind): MobBehaviorPolicy {
  if (kind === 'rabbit') return 'timid_flee';
  if (kind === 'fish') return 'aquatic_dart';
  if (kind === 'iron_golem') return 'protector';
  if (kind === 'zombie' || kind === 'skeleton' || kind === 'spider') return 'hostile_chase';
  return 'passive_flee_on_hit';
}

function defaultStatsForKind(kind: MobKind): { hp: number; hostile: boolean } {
  switch (kind) {
    case 'iron_golem':
      return { hp: 40, hostile: false };
    case 'villager':
      return { hp: 20, hostile: false };
    case 'zombie':
      return { hp: 16, hostile: true };
    case 'skeleton':
      return { hp: 14, hostile: true };
    case 'spider':
      return { hp: 12, hostile: true };
    case 'wolf':
      return { hp: 12, hostile: false };
    case 'cow':
      return { hp: 10, hostile: false };
    case 'sheep':
    case 'pig':
      return { hp: 8, hostile: false };
    case 'rabbit':
      return { hp: 4, hostile: false };
    case 'fish':
    default:
      return { hp: 3, hostile: false };
  }
}

export function hydrateEntityContinuousState(
  world: EndlessWorldStateLike,
  ent: WorldEntity
): WorldEntity {
  if (ent.x === undefined || ent.z === undefined) {
    ent.x = ent.col - 4.5;
    ent.z = ent.row - 2.5;
  }
  if (ent.y === undefined) {
    const surf = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, ent.x, ent.z);
    ent.y = ent.kind === 'fish' && surf.waterSurfaceY !== null ? surf.waterSurfaceY - 0.45 : surf.groundY;
  }
  ent.vx ??= 0;
  ent.vz ??= 0;
  ent.yaw ??= hash2Int(Math.round(ent.x), Math.round(ent.z), world.endlessSeed + 71) * Math.PI * 2;
  ent.animPhase ??= hash2Int(Math.round(ent.z), Math.round(ent.x), world.endlessSeed + 99) * 6.28;
  ent.behavior ??= defaultBehaviorForKind(ent.kind);
  ent.aiState ??= ent.kind === 'fish' ? 'swim' : 'wander';
  ent.homeX ??= ent.x;
  ent.homeZ ??= ent.z;
  ent.homeRadius ??= ent.fenced ? 1.6 : 16;
  ent.hurtTimer ??= 0;
  ent.fleeTimer ??= 0;
  ent.windupTimer ??= 0;
  ent.attackCooldown ??= 0;
  ent.koTimer ??= 0;
  ent.repathTimer ??= 0;
  return ent;
}

export function ensureEndlessEntitiesInRadius(
  world: EndlessWorldStateLike,
  playerX: number,
  playerZ: number
): void {
  const entities = world.survival.entities;
  for (const e of entities) hydrateEntityContinuousState(world, e);

  // Despawn non-persistent distant wild mobs beyond 54m to keep active simulation snappy
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i];
    if (e.fenced || e.kind === 'iron_golem' || e.id === 'npc_white_rabbit') continue;
    const dist = Math.hypot((e.x ?? 0) - playerX, (e.z ?? 0) - playerZ);
    if (dist > 54 && e.id.startsWith('wild_')) {
      entities.splice(i, 1);
    }
  }

  // Ensure persistent White Rabbit guide spawns visibly on dry open ground ahead of Spawn (-3.5, 0.5) to lead player to the Rabbit Hole
  if (!entities.some((e) => e.id === 'npc_white_rabbit')) {
    const startX = -0.45;
    const startZ = -1.55;
    const surf = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, startX, startZ);
    entities.push({
      id: 'npc_white_rabbit',
      kind: 'rabbit',
      row: -1,
      col: -1,
      hp: 20,
      maxHp: 20,
      hostile: false,
      fenced: true,
      x: startX,
      y: surf.groundY,
      z: startZ,
      vx: 0,
      vz: 0,
      yaw: -Math.PI * 0.42,
      animPhase: 0,
      behavior: 'passive_flee_on_hit',
      aiState: 'wander',
      homeX: startX,
      homeZ: startZ,
      homeRadius: 10.5,
      biomeSpawned: 'valley',
    });
  }

  if (entities.length >= 24) return;

  // Deterministic sector grid (14x14m sectors) around player spawns biome wildlife & mountain/night enemies
  const secSize = 14;
  const pSecX = Math.floor(playerX / secSize);
  const pSecZ = Math.floor(playerZ / secSize);

  for (let dz = -2; dz <= 2; dz++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (entities.length >= 24) return;
      const sx = pSecX + dx;
      const sz = pSecZ + dz;
      const secId = `wild_${sx}_${sz}`;
      if (entities.some((e) => e.id.startsWith(secId))) continue;

      const rx = sx * secSize + Math.floor(hash2Int(sx, sz, world.endlessSeed + 3) * (secSize - 4)) + 2.5;
      const rz = sz * secSize + Math.floor(hash2Int(sx, sz, world.endlessSeed + 17) * (secSize - 4)) + 2.5;
      const wx = Math.floor(rx);
      const wz = Math.floor(rz);
      if (isCoreArenaXZ(wx, wz)) continue;

      const col = sampleEndlessColumn(world.endlessSeed, wx, wz);
      const roll = hash2Int(sx, sz, world.endlessSeed + 53);

      let kind: MobKind = 'cow';
      if (col.hasWater) {
        kind = 'fish';
      } else if (col.biome === 'snow_peaks' || col.biome === 'mountains') {
        kind = roll < 0.4 ? 'spider' : roll < 0.72 ? 'skeleton' : 'sheep';
      } else if (col.biome === 'beach') {
        kind = 'rabbit';
      } else if (col.biome === 'forest') {
        kind =
          world.circuit.skyLight <= 7 || roll < 0.25
            ? roll < 0.14
              ? 'zombie'
              : 'spider'
            : roll < 0.45
              ? 'wolf'
              : roll < 0.72
                ? 'rabbit'
                : 'pig';
      } else {
        kind =
          world.circuit.skyLight <= 6 && roll < 0.35
            ? 'zombie'
            : roll < 0.3
              ? 'cow'
              : roll < 0.58
                ? 'sheep'
                : roll < 0.8
                  ? 'rabbit'
                  : 'pig';
      }

      // Skip spawning land mobs too far if it's an empty ocean sector beyond water
      if (!col.hasWater && kind === 'fish') continue;

      const stats = defaultStatsForKind(kind);
      const surf = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, rx, rz);
      const spawnY = kind === 'fish' && surf.waterSurfaceY !== null ? surf.waterSurfaceY - 0.42 : surf.groundY;

      entities.push({
        id: `${secId}_${kind}`,
        kind,
        row: Math.max(0, Math.min(world.circuit.rows - 1, Math.floor(rz + 3))),
        col: Math.max(0, Math.min(world.circuit.cols - 1, Math.floor(rx + 5))),
        hp: stats.hp,
        maxHp: stats.hp,
        hostile: stats.hostile,
        x: rx,
        y: spawnY,
        z: rz,
        vx: 0,
        vz: 0,
        yaw: roll * Math.PI * 2,
        animPhase: roll * 6.28,
        behavior: defaultBehaviorForKind(kind),
        aiState: kind === 'fish' ? 'swim' : 'wander',
        homeX: rx,
        homeZ: rz,
        homeRadius: 15,
        biomeSpawned: col.biome,
      });
    }
  }
}

export interface MobCombatFeedback {
  playerDamaged: boolean;
  blockedByShield: boolean;
  damageTaken: number;
  attackerKind?: MobKind;
  koMobIds: string[];
}

function awardMobLoot(world: EndlessWorldStateLike, ent: WorldEntity) {
  if (ent.droppedLoot) return;
  ent.droppedLoot = true;
  if (world.player.mode !== 'survival') return;

  const inv = world.player.inventory;
  if (ent.kind === 'cow') {
    inv.raw_beef = (inv.raw_beef || 0) + 2;
    inv.leather = (inv.leather || 0) + 1;
  } else if (ent.kind === 'sheep') {
    inv.wool = (inv.wool || 0) + 1;
    inv.raw_beef = (inv.raw_beef || 0) + 1;
  } else if (ent.kind === 'pig') {
    inv.raw_beef = (inv.raw_beef || 0) + 2;
  } else if (ent.kind === 'rabbit') {
    inv.raw_rabbit = (inv.raw_rabbit || 0) + 1;
    inv.leather = (inv.leather || 0) + 1;
  } else if (ent.kind === 'fish') {
    inv.raw_cod = (inv.raw_cod || 0) + 1;
  } else if (ent.kind === 'iron_golem') {
    inv.iron_ingot = (inv.iron_ingot || 0) + 3;
  } else if (ent.kind === 'wolf') {
    inv.bone = (inv.bone || 0) + 1;
  } else if (ent.kind === 'villager') {
    inv.emerald = (inv.emerald || 0) + 1;
  } else if (ent.kind === 'skeleton') {
    inv.bone = (inv.bone || 0) + 2;
  } else if (ent.kind === 'spider') {
    inv.string = (inv.string || 0) + 2;
  } else {
    inv.rotten_flesh = (inv.rotten_flesh || 0) + 1;
  }
  world.survival.xp += ent.hostile ? 5 : 2;
  world.survival.xpLevel = Math.floor(world.survival.xp / 10);
}

export function attackEndlessMob(
  world: EndlessWorldStateLike,
  mobId: string,
  attackerX: number,
  attackerZ: number
): { hit: boolean; defeated: boolean; kind?: MobKind } {
  const ent = world.survival.entities.find((e) => e.id === mobId);
  if (!ent || ent.aiState === 'ko') return { hit: false, defeated: false };
  hydrateEntityContinuousState(world, ent);

  let dmg = 3;
  if (world.survival.swordTier === 'diamond') dmg = 8;
  else if (world.survival.swordTier === 'iron') dmg = 6;
  else if (world.survival.swordTier === 'stone' || world.survival.axeTier === 'stone') dmg = 5;
  if (world.survival.enchantments.sword) dmg += 2;

  ent.hp = Math.max(0, ent.hp - dmg);
  ent.hurtTimer = 0.25;

  // Apply knockback away from attacker
  const kx = (ent.x ?? 0) - attackerX;
  const kz = (ent.z ?? 0) - attackerZ;
  const kLen = Math.max(0.05, Math.hypot(kx, kz));
  ent.vx = (kx / kLen) * 5.2;
  ent.vz = (kz / kLen) * 5.2;

  if (!ent.hostile) {
    ent.fleeTimer = 5.5;
    ent.aiState = 'flee';
  } else {
    ent.aiState = 'chase';
  }

  world.lastSound = {
    material: ent.kind === 'skeleton' ? 'stone' : ent.kind === 'iron_golem' ? 'copper' : 'grass',
    event: 'mine',
    label: `Hit ${ent.kind}`,
  };

  if (ent.hp <= 0) {
    ent.aiState = 'ko';
    ent.koTimer = 0.01;
    awardMobLoot(world, ent);
    world.lastLog = `Defeated ${ent.kind.replace(/_/g, ' ')}! Collected loot & XP.`;
    return { hit: true, defeated: true, kind: ent.kind };
  }

  world.lastLog = `${ent.kind.replace(/_/g, ' ')} hit (-${dmg} HP · ${ent.hp}/${ent.maxHp})${!ent.hostile ? ' — fleeing!' : ''}`;
  return { hit: true, defeated: false, kind: ent.kind };
}

export function stepEndlessEntities(
  world: EndlessWorldStateLike,
  dt: number,
  playerX: number,
  playerY: number,
  playerZ: number
): MobCombatFeedback {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  const feedback: MobCombatFeedback = {
    playerDamaged: false,
    blockedByShield: false,
    damageTaken: 0,
    koMobIds: [],
  };

  const entities = world.survival.entities;
  const isNightOrDusk = world.circuit.skyLight <= 8;

  for (let i = entities.length - 1; i >= 0; i--) {
    const ent = hydrateEntityContinuousState(world, entities[i]);

    if (ent.hurtTimer && ent.hurtTimer > 0) ent.hurtTimer = Math.max(0, ent.hurtTimer - clampedDt);
    if (ent.fleeTimer && ent.fleeTimer > 0) ent.fleeTimer = Math.max(0, ent.fleeTimer - clampedDt);
    if (ent.attackCooldown && ent.attackCooldown > 0) {
      ent.attackCooldown = Math.max(0, ent.attackCooldown - clampedDt);
    }

    if (ent.aiState === 'ko' || ent.hp <= 0) {
      ent.aiState = 'ko';
      ent.koTimer = (ent.koTimer ?? 0) + clampedDt;
      if (ent.koTimer >= 0.42) {
        feedback.koMobIds.push(ent.id);
        entities.splice(i, 1);
      }
      continue;
    }

    const ex = ent.x!;
    const ez = ent.z!;
    const dxToP = playerX - ex;
    const dzToP = playerZ - ez;
    const distToP = Math.hypot(dxToP, dzToP);
    const dyToP = Math.abs(playerY - (ent.y ?? 1));

    const behavior =
      ent.kind === 'wolf' && ent.tamed
        ? 'protector'
        : ent.behavior ?? defaultBehaviorForKind(ent.kind);
    let desiredVx = 0;
    let desiredVz = 0;

    if (ent.id === 'npc_white_rabbit') {
      // Lead-and-wait Alice White Rabbit guide: starts visibly right in front of Spawn (-1.6, -0.1)
      // and hops ahead along waypoints to the open Rabbit Hole rim (5.3, -2.0), pausing to beckon if player lags
      const playerDistToHole = Math.hypot(playerX - RABBIT_HOLE_CENTER.x, playerZ - RABBIT_HOLE_CENTER.z);
      const rabbitDistToHole = Math.hypot(ex - RABBIT_HOLE_CENTER.x, ez - RABBIT_HOLE_CENTER.z);
      const waypoints: Array<[number, number]> = [
        [-1.6, -0.1],
        [1.4, -0.8],
        [4.1, -1.6],
        [5.35, -2.0],
      ];
      let targetX = waypoints[0][0];
      let targetZ = waypoints[0][1];
      if (playerDistToHole <= 4.8) {
        [targetX, targetZ] = waypoints[3];
      } else if (playerDistToHole <= 7.2) {
        [targetX, targetZ] = waypoints[2];
      } else if (playerDistToHole <= 9.6) {
        [targetX, targetZ] = waypoints[1];
      } else {
        // Already at Spawn -> hop just ahead to wp1 so player sees the Rabbit moving toward the hole!
        [targetX, targetZ] = waypoints[1];
      }

      const waitingForPlayer = distToP > 4.4 && rabbitDistToHole < playerDistToHole - 1.2;
      if (waitingForPlayer) {
        // Pause and turn back to look at player, tapping pocket watch
        desiredVx = 0;
        desiredVz = 0;
        ent.yaw = Math.atan2(-dxToP, -dzToP);
        ent.aiState = 'wander';
      } else {
        const dxH = targetX - ex;
        const dzH = targetZ - ez;
        const dH = Math.hypot(dxH, dzH);
        ent.aiState = 'wander';
        if (dH > 0.25) {
          desiredVx = (dxH / dH) * 2.35;
          desiredVz = (dzH / dH) * 2.35;
        } else {
          // Arrived at rim waypoint: face toward the Rabbit Hole!
          const holeDx = RABBIT_HOLE_CENTER.x - ex;
          const holeDz = RABBIT_HOLE_CENTER.z - ez;
          ent.yaw = Math.atan2(-holeDx, -holeDz);
        }
      }
    } else if (behavior === 'timid_flee' || (behavior === 'passive_flee_on_hit' && (ent.fleeTimer ?? 0) > 0)) {
      const fleeRadius = behavior === 'timid_flee' ? (world.player.crouching ? 4.5 : 9.5) : 14;
      if (distToP < fleeRadius || (ent.fleeTimer ?? 0) > 0) {
        ent.aiState = 'flee';
        const len = Math.max(0.05, distToP);
        const speed = ent.kind === 'rabbit' ? 4.2 : 3.35;
        desiredVx = (-dxToP / len) * speed;
        desiredVz = (-dzToP / len) * speed;
      } else {
        ent.aiState = 'wander';
      }
    } else if (behavior === 'aquatic_dart') {
      if (distToP < 6.0 && dyToP < 3.5) {
        ent.aiState = 'flee';
        const len = Math.max(0.05, distToP);
        desiredVx = (-dxToP / len) * 3.4;
        desiredVz = (-dzToP / len) * 3.4;
      } else {
        ent.aiState = 'swim';
      }
    } else if (behavior === 'hostile_chase') {
      const aggroRange =
        isNightOrDusk || ent.biomeSpawned === 'mountains' || ent.biomeSpawned === 'snow_peaks' || (ent.hurtTimer ?? 0) > 0
          ? 20
          : 13;
      const meleeRange = ent.kind === 'spider' ? 2.05 : 1.75;

      if (distToP <= meleeRange && dyToP <= 2.4 && world.player.mode === 'survival') {
        if ((ent.attackCooldown ?? 0) <= 0) {
          if ((ent.windupTimer ?? 0) <= 0) {
            ent.aiState = 'windup';
            ent.windupTimer = 0.42;
          } else {
            ent.windupTimer = Math.max(0, ent.windupTimer! - clampedDt);
            ent.aiState = 'windup';
            if (ent.windupTimer <= 0.001) {
              ent.aiState = 'attack';
              ent.attackCooldown = 1.2;
              if (world.survival.shieldRaised && world.survival.shieldEquipped) {
                feedback.blockedByShield = true;
                feedback.attackerKind = ent.kind;
                world.lastLog = `Blocked ${ent.kind} strike with Shield (0 dmg)!`;
              } else {
                const rawDmg = ent.kind === 'spider' ? 2 : 3;
                const reduced = Math.max(1, rawDmg - Math.floor(world.survival.armorPoints / 5));
                world.survival.health = Math.max(1, world.survival.health - reduced);
                feedback.playerDamaged = true;
                feedback.damageTaken += reduced;
                feedback.attackerKind = ent.kind;
                world.lastLog = `${ent.kind[0].toUpperCase() + ent.kind.slice(1)} attacked (-${reduced} HP)! Press [Q] for Shield!`;
              }
            }
          }
        } else {
          ent.aiState = 'chase';
        }
        // Face player during windup/melee
        ent.yaw = Math.atan2(-dxToP, -dzToP);
      } else if (distToP <= aggroRange) {
        ent.aiState = 'chase';
        ent.windupTimer = 0;
        const len = Math.max(0.05, distToP);
        const speed = ent.kind === 'spider' ? 3.5 : ent.kind === 'skeleton' ? 2.6 : 2.55;
        desiredVx = (dxToP / len) * speed;
        desiredVz = (dzToP / len) * speed;
      } else {
        ent.aiState = 'wander';
        ent.windupTimer = 0;
      }
    } else if (behavior === 'protector') {
      // Iron Golem or Tamed Wolf hunts nearest hostile mob within 15m
      let nearestHostile: WorldEntity | null = null;
      let bestDist = 15;
      for (const other of entities) {
        if (!other.hostile || other.aiState === 'ko' || other.hp <= 0) continue;
        const hd = Math.hypot((other.x ?? 0) - ex, (other.z ?? 0) - ez);
        if (hd < bestDist) {
          bestDist = hd;
          nearestHostile = other;
        }
      }
      if (nearestHostile) {
        const hdx = (nearestHostile.x ?? 0) - ex;
        const hdz = (nearestHostile.z ?? 0) - ez;
        if (bestDist <= 1.85 && (ent.attackCooldown ?? 0) <= 0) {
          ent.aiState = 'attack';
          ent.attackCooldown = 1.0;
          const slamDmg = ent.kind === 'wolf' ? 5 : 7;
          nearestHostile.hp = Math.max(0, nearestHostile.hp - slamDmg);
          nearestHostile.hurtTimer = 0.25;
          if (nearestHostile.hp <= 0) {
            nearestHostile.aiState = 'ko';
            nearestHostile.koTimer = 0.01;
            awardMobLoot(world, nearestHostile);
          }
          world.lastLog =
            ent.kind === 'wolf'
              ? `Tamed Wolf bit ${nearestHostile.kind} (-${slamDmg} HP)!`
              : `Iron Golem slammed ${nearestHostile.kind}!`;
        } else {
          ent.aiState = 'chase';
          const hLen = Math.max(0.05, bestDist);
          const chaseSpd = ent.kind === 'wolf' ? 3.2 : 2.4;
          desiredVx = (hdx / hLen) * chaseSpd;
          desiredVz = (hdz / hLen) * chaseSpd;
        }
      } else if (ent.kind === 'wolf' && ent.tamed && distToP > 3.2) {
        ent.aiState = 'chase';
        const pLen = Math.max(0.05, distToP);
        desiredVx = (dxToP / pLen) * 2.6;
        desiredVz = (dzToP / pLen) * 2.6;
      } else {
        ent.aiState = 'wander';
      }
    } else {
      ent.aiState = 'wander';
    }

    // Wander / Swim steering when not actively fleeing, chasing, or escorting as White Rabbit
    if (ent.id !== 'npc_white_rabbit' && (ent.aiState === 'wander' || ent.aiState === 'swim')) {
      ent.repathTimer = (ent.repathTimer ?? 0) - clampedDt;
      if (
        ent.repathTimer <= 0 ||
        ent.targetX === undefined ||
        ent.targetZ === undefined ||
        Math.hypot(ent.targetX - ex, ent.targetZ - ez) < 0.65
      ) {
        const seedMix = Math.floor((ent.animPhase ?? 1) * 100 + ex * 13 + ez * 31);
        const angle = hash2Int(seedMix, i + 7, world.endlessSeed + 433) * Math.PI * 2;
        const rad = ent.fenced ? 1.1 : ent.kind === 'fish' ? 4.5 : 5.5;
        ent.targetX = (ent.homeX ?? ex) + Math.cos(angle) * rad;
        ent.targetZ = (ent.homeZ ?? ez) + Math.sin(angle) * rad;
        ent.repathTimer = 1.6 + hash2Int(i, seedMix, world.endlessSeed + 19) * 2.2;
      }
      const tdx = ent.targetX - ex;
      const tdz = ent.targetZ - ez;
      const tDist = Math.hypot(tdx, tdz);
      if (tDist > 0.35) {
        const wSpeed = ent.kind === 'rabbit' ? 1.55 : ent.kind === 'fish' ? 1.35 : 1.05;
        desiredVx = (tdx / tDist) * wSpeed;
        desiredVz = (tdz / tDist) * wSpeed;
      }
    }

    // Blend knockback impulse decay smoothly toward desired AI velocity
    const blend = Math.min(1, clampedDt * 8.5);
    ent.vx = lerp(ent.vx ?? 0, desiredVx, blend);
    ent.vz = lerp(ent.vz ?? 0, desiredVz, blend);

    const candX = ex + ent.vx * clampedDt;
    const candZ = ez + ent.vz * clampedDt;

    // Pen tether check for fenced livestock (White Rabbit uses wide homeRadius 10.5m along Spawn->Hole trail)
    let finalX = ex;
    let finalZ = ez;
    const curSurf = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, ex, ez, ent.y);
    const surfX = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, candX, ez, ent.y);
    const surfZ = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, ex, candZ, ent.y);

    const canEnter = (surf: EndlessSurfaceQuery, tx: number, tz: number) => {
      const tetherLimit = ent.id === 'npc_white_rabbit' ? (ent.homeRadius ?? 10.5) : 1.85;
      if (ent.fenced && Math.hypot(tx - (ent.homeX ?? ex), tz - (ent.homeZ ?? ez)) > tetherLimit) return false;
      if (ent.id === 'npc_white_rabbit') {
        const wx = Math.floor(tx);
        const wz = Math.floor(tz);
        if (isRabbitHoleShaftXZ(wx, wz) || isBedHoleShaftXZ(wx, wz)) return false;
      }
      if (ent.kind === 'fish') return surf.inWater;
      if (surf.groundY - curSurf.groundY > 1.15) return false;
      return true;
    };

    if (canEnter(surfX, candX, ez)) finalX = candX;
    else ent.vx = -ent.vx * 0.4;

    if (canEnter(surfZ, finalX, candZ)) finalZ = candZ;
    else ent.vz = -ent.vz * 0.4;

    ent.x = finalX;
    ent.z = finalZ;

    const finalSurf = getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, finalX, finalZ, ent.y);
    const targetY =
      ent.kind === 'fish' && finalSurf.waterSurfaceY !== null
        ? finalSurf.waterSurfaceY - 0.42
        : finalSurf.groundY;
    ent.y = lerp(ent.y ?? targetY, targetY, Math.min(1, clampedDt * 12));

    const speed = Math.hypot(ent.vx, ent.vz);
    if (speed > 0.14) {
      const targetYaw = Math.atan2(-ent.vx, -ent.vz);
      let dYaw = targetYaw - (ent.yaw ?? 0);
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      ent.yaw = (ent.yaw ?? 0) + dYaw * Math.min(1, clampedDt * 10);
    }

    ent.animPhase = (ent.animPhase ?? 0) + clampedDt * (speed > 0.2 ? 3.2 + speed * 2.5 : 1.8);
    if (ent.id !== 'npc_white_rabbit') {
      ent.row = Math.max(0, Math.min(world.circuit.rows - 1, Math.floor(finalZ + 3)));
      ent.col = Math.max(0, Math.min(world.circuit.cols - 1, Math.floor(finalX + 5)));
    }
  }

  return feedback;
}
