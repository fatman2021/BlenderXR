/**
 * Limitless 3D-2D Hybrid World & Tri-Realm Endless Game Engine.
 * Unifies:
 *   1. Latest Minecraft (1.21+ Trial/Copper/Crafter/Sculk/Biomes/Ores/Crafting)
 *   2. 1984 Apple II Robot Odyssey (Autonomous Bots, 6-Color Logic PCB traces, Sentries)
 *   3. Roblox Studio & Player (Stud Bridges, JumpPads, Conveyors, Checkpoints, Luau Events)
 * into both:
 *   - `HybridEndlessWorldState`: Infinite procedural 3D voxel + Roblox + Robot world with 2D Slice Map
 *   - `HybridGameState`: Progressive endless-wave playable 3D-2D arcade/survival/engineering game
 */

import {
  EndlessBiomeId,
  WorldVoxelKind,
  getVoxelAt,
  isVoxelSolid,
  sampleEndlessColumn,
  voxelKey,
} from './minecraftEndlessWorld';
import { APPLE2_PALETTE, RobotId, type RobotOdysseyWorld } from './robotOdysseyEngine';
import type { MinecraftWorldState } from './minecraftSimulator';
import { addXpToSurvival } from './minecraftSurvivalGuide';
import type { RobloxPlaceState } from './robloxEngine';
import { getWonderlandCharactersInRoom } from './wonderlandCharacters';
import { UNDERWORLD_CHARACTER_PHYSICS, UNDERWORLD_SENTRY_PROFILE, estimateSpeechDurationSec } from './underworldInteraction';
import {
  type BiologicalSex,
  assignBiologicalSexForId,
  getDialogueBankForMobOrEnemy,
} from './livingActorsEngine';

// ---------------------------------------------------------------------------
// 1. LIMITLESS 3D-2D HYBRID ENDLESS WORLD
// ---------------------------------------------------------------------------

export interface HybridWorldPart {
  id: string;
  kind: 'roblox_bridge' | 'roblox_jumppad' | 'roblox_checkpoint' | 'mc_trial_vault' | 'odyssey_bunker' | 'redstone_beacon';
  label: string;
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  colorHex: string;
  emissive: boolean;
  activated: boolean;
}

export interface HybridWorldBot {
  id: string;
  robotKind: RobotId | 'zombie' | 'breeze' | 'fish';
  label: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  hostile: boolean;
  colorHex: string;
  signalBit: boolean;
}

export interface HybridEndlessPlayer {
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  pitch: number;
  grounded: boolean;
  hp: number;
  maxHp: number;
  battery: number;
  bloxCoins: number;
  emeralds: number;
  crystals: number;
  hotbarIndex: number;
  hotbarItems: Array<{ id: string; label: string; colorHex: string; architecture: 'minecraft' | 'roblox' | 'robot_odyssey' }>;
  sliceOffsetY: number;
  sliceViewMode?: 'top_down' | 'cross_section' | 'underworld';
  lastCheckpoint: [number, number, number];
}

export interface HybridUnderworldState {
  rx: number;
  rz: number;
  px: number;
  py: number;
  crystalsCollected: number;
  discoveredRooms: string[];
  collectedKeys: string[];
  sentries: Array<{ x: number; y: number; dx: number; dy: number }>;
  aliceMode?: boolean;
  aliceEntryPath?: 'bed_fall' | 'rabbit_hole';
  aliceSize?: 'normal' | 'small' | 'large';
  drinkMeCount?: number;
  eatMeCount?: number;
  riddleGatesSolved?: number;
  croquetCleared?: number;
  activeSpeech?: {
    speaker: string;
    line: string;
    x: number;
    y: number;
    charId?: string;
    isSentry?: boolean;
    expiresAtTick: number;
  };
}

export interface HybridEndlessWorldState {
  seed: number;
  tick: number;
  daylightLevel: number;
  deltas: Record<string, WorldVoxelKind>;
  deltaRevision: number;
  placedParts: HybridWorldPart[];
  bots: HybridWorldBot[];
  loadedChunkKeys: string[];
  player: HybridEndlessPlayer;
  activeBiome: EndlessBiomeId;
  activeChunk: [number, number];
  redstoneBusPower: number;
  rfBusActive: boolean;
  luauPulseCount: number;
  underworld?: HybridUnderworldState;
  eventLog: string[];
}

export interface EndlessVoxelSample {
  wx: number;
  wy: number;
  wz: number;
  voxel: WorldVoxelKind | 'copper_bulb' | 'crafter' | 'honey_block' | 'sculk_sensor';
  colorHex: string;
  emissive: boolean;
  translucent: boolean;
}

export interface Slice2DCell {
  wx: number;
  wz: number;
  wy?: number;
  colorHex: string;
  kind: string;
  solid: boolean;
  signal: boolean;
}

export interface Hybrid2DSliceSnapshot {
  centerX: number;
  centerZ: number;
  sliceY: number;
  radius: number;
  cells: Slice2DCell[][];
  overlayParts: Array<{ id: string; wx: number; wz: number; colorHex: string; label: string; kind: string }>;
  overlayBots: Array<{ id: string; wx: number; wz: number; colorHex: string; label: string; hostile: boolean }>;
}

export interface Hybrid2DCrossSectionSnapshot {
  centerX: number;
  sliceZ: number;
  minY: number;
  maxY: number;
  radius: number;
  columns: Slice2DCell[][]; // indexed [colIdx][rowIdx from maxY down to minY]
  playerRelX: number;
  playerY: number;
}

const VOXEL_HEX: Record<string, string> = {
  air: '#0b101b',
  water: '#2563eb',
  ice: '#bae6fd',
  grass: '#3f9b42',
  dirt: '#7c5334',
  sand: '#e8d08c',
  sandstone: '#d8bc74',
  gravel: '#7e838c',
  clay: '#94a3b8',
  stone: '#737982',
  cobblestone: '#646972',
  snow_block: '#f1f5f9',
  oak_log: '#78502c',
  spruce_log: '#4a3019',
  oak_leaves: '#2f7e32',
  spruce_leaves: '#1e5b2c',
  coal_ore: '#2b303a',
  iron_ore: '#d8b498',
  copper_ore: '#d96b30',
  redstone_ore: '#dc2626',
  emerald_ore: '#16a34a',
  diamond_ore: '#22d3ee',
  lapis_ore: '#1d4ed8',
  oak_planks: '#a87d48',
  short_grass: '#4ade80',
  red_flowers: '#ef4444',
  sweet_berries: '#b91c1c',
  redstone_block: '#ef4444',
  glass: '#93c5fd',
  torch: '#fbbf24',
  lantern: '#f59e0b',
  bedrock: '#18181b',
  copper_bulb: '#f59e0b',
  crafter: '#78350f',
  honey_block: '#f59e0b',
  sculk_sensor: '#0f766e',
};

export function hashSector(sx: number, sz: number, seed: number): number {
  let h = (sx * 374761393 + sz * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  h = h ^ (h >> 16);
  return (h >>> 0) / 4294967296;
}

export function createHybridEndlessWorld(seed = 19842026): HybridEndlessWorldState {
  const world: HybridEndlessWorldState = {
    seed,
    tick: 0,
    daylightLevel: 14,
    deltas: {},
    deltaRevision: 0,
    placedParts: [],
    bots: [],
    loadedChunkKeys: [],
    player: {
      x: 0.5,
      y: 2.0,
      z: 0.5,
      vy: 0,
      yaw: 0,
      pitch: -0.18,
      grounded: true,
      hp: 20,
      maxHp: 20,
      battery: 1000,
      bloxCoins: 25,
      emeralds: 4,
      crystals: 1,
      hotbarIndex: 0,
      hotbarItems: [
        { id: 'redstone_block', label: 'RS Block', colorHex: '#ef4444', architecture: 'minecraft' },
        { id: 'oak_planks', label: 'Planks', colorHex: '#a87d48', architecture: 'minecraft' },
        { id: 'stone', label: 'Stone', colorHex: '#737982', architecture: 'minecraft' },
        { id: 'glass', label: 'Glass', colorHex: '#93c5fd', architecture: 'minecraft' },
        { id: 'lantern', label: 'Lantern', colorHex: '#f59e0b', architecture: 'minecraft' },
        { id: 'roblox_jumppad', label: 'JumpPad', colorHex: '#14f53c', architecture: 'roblox' },
        { id: 'roblox_bridge', label: 'StudPart', colorHex: '#0d69ac', architecture: 'roblox' },
        { id: 'odyssey_bot', label: 'Deploy Bot', colorHex: APPLE2_PALETTE.orange, architecture: 'robot_odyssey' },
      ],
      sliceOffsetY: 0,
      sliceViewMode: 'top_down',
      lastCheckpoint: [0.5, 2.0, 0.5],
    },
    activeBiome: 'valley',
    activeChunk: [0, 0],
    redstoneBusPower: 12,
    rfBusActive: false,
    luauPulseCount: 0,
    underworld: {
      rx: 0,
      rz: 0,
      px: 10,
      py: 6,
      crystalsCollected: 0,
      discoveredRooms: ['0,0'],
      collectedKeys: [],
      sentries: [
        { x: 14, y: 3, dx: 0, dy: 1 },
        { x: 6, y: 8, dx: 1, dy: 0 },
      ],
    },
    eventLog: ['Streamed Limitless 3D-2D Tri-Realm World (Minecraft 1.21+ · Robot Odyssey · Roblox).'],
  };

  streamHybridChunksAroundPlayer(world, 2);
  return world;
}

export function streamHybridChunksAroundPlayer(world: HybridEndlessWorldState, sectorRadius = 2): void {
  const secSize = 12;
  const cx = Math.floor(world.player.x / secSize);
  const cz = Math.floor(world.player.z / secSize);
  world.activeChunk = [cx, cz];
  const col = sampleEndlessColumn(world.seed, Math.floor(world.player.x), Math.floor(world.player.z));
  world.activeBiome = col.biome;

  const loadedSet = new Set(world.loadedChunkKeys);

  for (let dz = -sectorRadius; dz <= sectorRadius; dz++) {
    for (let dx = -sectorRadius; dx <= sectorRadius; dx++) {
      const sx = cx + dx;
      const sz = cz + dz;
      const key = `${sx},${sz}`;
      if (loadedSet.has(key)) continue;
      loadedSet.add(key);
      world.loadedChunkKeys.push(key);

      const wx = sx * secSize + Math.floor(hashSector(sx, sz, world.seed + 11) * (secSize - 4)) + 2;
      const wz = sz * secSize + Math.floor(hashSector(sx, sz, world.seed + 29) * (secSize - 4)) + 2;
      const secCol = sampleEndlessColumn(world.seed, wx, wz);
      const baseTop = Math.max(0, secCol.topY) + 1;
      const roll = hashSector(sx, sz, world.seed + 71);

      if (sx === 0 && sz === 0) {
        // Starter Tri-Realm Hub Monument right near origin
        world.placedParts.push(
          {
            id: `part_hub_pad_${key}`,
            kind: 'roblox_jumppad',
            label: 'Blox Neon JumpPad',
            x: 3.5,
            y: baseTop + 0.2,
            z: -2.5,
            sx: 2.2,
            sy: 0.35,
            sz: 2.2,
            colorHex: '#14f53c',
            emissive: true,
            activated: false,
          },
          {
            id: `part_hub_trial_${key}`,
            kind: 'mc_trial_vault',
            label: '1.21 Trial Copper Bulb Shrine',
            x: -3.5,
            y: baseTop + 0.65,
            z: -3.5,
            sx: 1.5,
            sy: 1.3,
            sz: 1.5,
            colorHex: '#d97706',
            emissive: true,
            activated: true,
          },
          {
            id: `part_hub_odyssey_${key}`,
            kind: 'odyssey_bunker',
            label: 'Apple //e RF Relay Tower',
            x: 0.5,
            y: baseTop + 0.9,
            z: -6.5,
            sx: 1.4,
            sy: 1.8,
            sz: 1.4,
            colorHex: APPLE2_PALETTE.blue,
            emissive: true,
            activated: true,
          }
        );
        world.bots.push(
          {
            id: `bot_scanner_${key}`,
            robotKind: 'scanner',
            label: 'SCANNER-II',
            x: -2.0,
            y: baseTop + 0.5,
            z: 2.5,
            vx: 0,
            vz: 0,
            yaw: 0,
            hp: 20,
            maxHp: 20,
            hostile: false,
            colorHex: APPLE2_PALETTE.orange,
            signalBit: true,
          },
          {
            id: `bot_sparky_${key}`,
            robotKind: 'sparky',
            label: 'SPARKY',
            x: 3.0,
            y: baseTop + 0.5,
            z: 3.0,
            vx: 0,
            vz: 0,
            yaw: 1.2,
            hp: 20,
            maxHp: 20,
            hostile: false,
            colorHex: APPLE2_PALETTE.green,
            signalBit: false,
          }
        );
        continue;
      }

      // Stream cross-architecture features deterministically into every chunk infinitely!
      if (roll < 0.28) {
        world.placedParts.push({
          id: `part_rbx_${key}`,
          kind: secCol.hasWater ? 'roblox_bridge' : 'roblox_checkpoint',
          label: secCol.hasWater ? `Studs Pontoon [${sx},${sz}]` : `Roblox Stage Checkpoint [${sx},${sz}]`,
          x: wx + 0.5,
          y: Math.max(1.2, baseTop + (secCol.hasWater ? 0.6 : 0.25)),
          z: wz + 0.5,
          sx: secCol.hasWater ? 3.4 : 2.0,
          sy: 0.4,
          sz: secCol.hasWater ? 3.4 : 2.0,
          colorHex: secCol.hasWater ? '#0d69ac' : '#f5cd30',
          emissive: !secCol.hasWater,
          activated: false,
        });
      } else if (roll < 0.55) {
        world.placedParts.push({
          id: `part_mc_${key}`,
          kind: 'mc_trial_vault',
          label: `Trial Crafter Outpost [${sx},${sz}]`,
          x: wx + 0.5,
          y: baseTop + 0.6,
          z: wz + 0.5,
          sx: 1.6,
          sy: 1.2,
          sz: 1.6,
          colorHex: '#f59e0b',
          emissive: true,
          activated: false,
        });
      } else if (roll < 0.80) {
        world.placedParts.push({
          id: `part_ody_${key}`,
          kind: 'odyssey_bunker',
          label: `Robot Odyssey Substation [${sx},${sz}]`,
          x: wx + 0.5,
          y: baseTop + 0.75,
          z: wz + 0.5,
          sx: 1.4,
          sy: 1.5,
          sz: 1.4,
          colorHex: APPLE2_PALETTE.purple,
          emissive: true,
          activated: false,
        });
      } else {
        world.placedParts.push({
          id: `part_jp_${key}`,
          kind: 'roblox_jumppad',
          label: `Sky Obby JumpPad [${sx},${sz}]`,
          x: wx + 0.5,
          y: baseTop + 0.2,
          z: wz + 0.5,
          sx: 2.0,
          sy: 0.35,
          sz: 2.0,
          colorHex: '#14f53c',
          emissive: true,
          activated: false,
        });
      }

      // Stream biome mobs / roaming robots in bounded local neighborhood
      if (world.bots.length < 36) {
        const isHostile = roll > 0.62 || secCol.biome === 'mountains' || secCol.biome === 'snow_peaks';
        const mobKind: HybridWorldBot['robotKind'] = secCol.hasWater
          ? 'fish'
          : isHostile
            ? roll > 0.82
              ? 'breeze'
              : 'zombie'
            : roll > 0.4
              ? 'checkers'
              : 'scanner';
        world.bots.push({
          id: `bot_${key}`,
          robotKind: mobKind,
          label: mobKind.toUpperCase(),
          x: wx + 1.5,
          y: secCol.hasWater ? 0.5 : baseTop + 0.5,
          z: wz + 1.5,
          vx: 0,
          vz: 0,
          yaw: roll * Math.PI * 2,
          hp: isHostile ? 14 : 20,
          maxHp: isHostile ? 14 : 20,
          hostile: isHostile,
          colorHex:
            mobKind === 'breeze'
              ? '#67e8f9'
              : mobKind === 'zombie'
                ? '#4d7c0f'
                : mobKind === 'checkers'
                  ? APPLE2_PALETTE.purple
                  : mobKind === 'fish'
                    ? '#fb923c'
                    : APPLE2_PALETTE.orange,
          signalBit: !isHostile,
        });
      }
    }
  }
}

export function getEndlessGroundY(world: HybridEndlessWorldState, x: number, z: number): number {
  const wx = Math.floor(x);
  const wz = Math.floor(z);
  for (let wy = 22; wy >= -6; wy--) {
    const v = getVoxelAt(world.seed, world.deltas, wx, wy, wz);
    if (isVoxelSolid(v) && v !== 'oak_leaves' && v !== 'spruce_leaves') {
      return wy + 1;
    }
  }
  return 1;
}

export function gatherVisibleEndlessVoxels(
  world: HybridEndlessWorldState,
  radius = 12
): EndlessVoxelSample[] {
  const out: EndlessVoxelSample[] = [];
  const cx = Math.floor(world.player.x);
  const cz = Math.floor(world.player.z);

  for (let dz = -radius; dz <= radius; dz++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const wx = cx + dx;
      const wz = cz + dz;
      const col = sampleEndlessColumn(world.seed, wx, wz);
      const minY = Math.max(-4, col.topY - 2);
      const maxY = Math.min(20, Math.max(2, col.topY + 6));
      for (let wy = minY; wy <= maxY; wy++) {
        const v = getVoxelAt(world.seed, world.deltas, wx, wy, wz);
        if (v === 'air') continue;
        // Skip interior buried blocks for smooth FPS & zero clutter unless surface-adjacent
        const above = getVoxelAt(world.seed, world.deltas, wx, wy + 1, wz);
        if (
          wy < col.topY &&
          above !== 'air' &&
          above !== 'water' &&
          Math.abs(dx) < radius &&
          Math.abs(dz) < radius
        ) {
          const n1 = getVoxelAt(world.seed, world.deltas, wx + 1, wy, wz);
          const n2 = getVoxelAt(world.seed, world.deltas, wx - 1, wy, wz);
          const n3 = getVoxelAt(world.seed, world.deltas, wx, wy, wz + 1);
          const n4 = getVoxelAt(world.seed, world.deltas, wx, wy, wz - 1);
          if (n1 !== 'air' && n2 !== 'air' && n3 !== 'air' && n4 !== 'air') continue;
        }
        out.push({
          wx,
          wy,
          wz,
          voxel: v,
          colorHex: VOXEL_HEX[v] || '#94a3b8',
          emissive: v === 'torch' || v === 'lantern' || v === 'redstone_block' || v === 'redstone_ore',
          translucent: v === 'water' || v === 'glass' || v === 'ice',
        });
      }
    }
  }
  return out;
}

export function extractHybrid2DSlice(
  world: HybridEndlessWorldState,
  radius = 12
): Hybrid2DSliceSnapshot {
  const cx = Math.floor(world.player.x);
  const cz = Math.floor(world.player.z);
  const sliceY = Math.max(-5, Math.min(20, Math.floor(world.player.y) + world.player.sliceOffsetY));
  const cells: Slice2DCell[][] = [];

  for (let dz = -radius; dz <= radius; dz++) {
    const row: Slice2DCell[] = [];
    for (let dx = -radius; dx <= radius; dx++) {
      const wx = cx + dx;
      const wz = cz + dz;
      const atSlice = getVoxelAt(world.seed, world.deltas, wx, sliceY, wz);
      let displayKind: string = atSlice;
      if (atSlice === 'air') {
        const below = getVoxelAt(world.seed, world.deltas, wx, sliceY - 1, wz);
        if (below !== 'air') displayKind = below;
        else {
          const gY = getEndlessGroundY(world, wx, wz) - 1;
          displayKind = getVoxelAt(world.seed, world.deltas, wx, gY, wz);
        }
      }
      row.push({
        wx,
        wz,
        colorHex: VOXEL_HEX[displayKind] || '#1e293b',
        kind: displayKind,
        solid: atSlice !== 'air' && atSlice !== 'water',
        signal: displayKind === 'redstone_block' || displayKind === 'redstone_ore' || displayKind === 'lantern',
      });
    }
    cells.push(row);
  }

  const overlayParts = world.placedParts
    .filter((p) => Math.abs(p.x - cx) <= radius + 1 && Math.abs(p.z - cz) <= radius + 1)
    .map((p) => ({ id: p.id, wx: p.x, wz: p.z, colorHex: p.colorHex, label: p.label, kind: p.kind }));

  const overlayBots = world.bots
    .filter((b) => Math.abs(b.x - cx) <= radius + 1 && Math.abs(b.z - cz) <= radius + 1)
    .map((b) => ({ id: b.id, wx: b.x, wz: b.z, colorHex: b.colorHex, label: b.label, hostile: b.hostile }));

  return { centerX: cx, centerZ: cz, sliceY, radius, cells, overlayParts, overlayBots };
}

export function extractHybrid2DCrossSection(
  world: HybridEndlessWorldState,
  radius = 10
): Hybrid2DCrossSectionSnapshot {
  const cx = Math.floor(world.player.x);
  const sliceZ = Math.floor(world.player.z) + world.player.sliceOffsetY;
  const maxY = 16;
  const minY = -6;
  const columns: Slice2DCell[][] = [];

  for (let dx = -radius; dx <= radius; dx++) {
    const wx = cx + dx;
    const colCells: Slice2DCell[] = [];
    for (let wy = maxY; wy >= minY; wy--) {
      const v = getVoxelAt(world.seed, world.deltas, wx, wy, sliceZ);
      colCells.push({
        wx,
        wz: sliceZ,
        wy,
        colorHex: v === 'air' ? (wy > 1 ? '#0c162b' : '#101829') : (VOXEL_HEX[v] || '#64748b'),
        kind: v,
        solid: v !== 'air' && v !== 'water',
        signal: v === 'redstone_block' || v === 'redstone_ore' || v === 'lantern' || v === 'torch',
      });
    }
    columns.push(colCells);
  }

  return {
    centerX: cx,
    sliceZ,
    minY,
    maxY,
    radius,
    columns,
    playerRelX: world.player.x - (cx - radius),
    playerY: world.player.y,
  };
}

export function stepHybridEndlessWorld(
  world: HybridEndlessWorldState,
  moveFwd = 0,
  moveStrafe = 0,
  jump = false
): string {
  world.tick += 1;
  const p = world.player;
  const stepLen = 0.72;
  const sinY = Math.sin(p.yaw);
  const cosY = Math.cos(p.yaw);
  const dx = (-sinY * moveFwd + cosY * moveStrafe) * stepLen;
  const dz = (-cosY * moveFwd - sinY * moveStrafe) * stepLen;

  p.x += dx;
  p.z += dz;

  const groundY = getEndlessGroundY(world, p.x, p.z);
  if (jump && p.grounded) {
    p.vy = 0.75;
    p.grounded = false;
  }
  p.vy = Math.max(-0.9, p.vy - 0.16);
  p.y += p.vy;
  if (p.y <= groundY) {
    p.y = groundY;
    p.vy = 0;
    p.grounded = true;
  }

  streamHybridChunksAroundPlayer(world, 2);

  // Trigger nearby cross-architecture parts
  for (const part of world.placedParts) {
    const dist = Math.hypot(part.x - p.x, part.z - p.z);
    if (dist < 1.65) {
      if (part.kind === 'roblox_jumppad') {
        p.vy = 1.15;
        p.grounded = false;
        part.activated = true;
        world.luauPulseCount += 1;
        world.eventLog.unshift(`[t=${world.tick}] Roblox JumpPad launched Avatar!`);
      } else if (!part.activated) {
        part.activated = true;
        if (part.kind === 'mc_trial_vault') {
          p.emeralds += 1;
          world.redstoneBusPower = 15;
          world.eventLog.unshift(`[t=${world.tick}] Unlocked Trial Vault (+1 Emerald, RS=15)`);
        } else if (part.kind === 'odyssey_bunker') {
          p.crystals += 1;
          p.battery = Math.min(1000, p.battery + 150);
          world.rfBusActive = true;
          world.eventLog.unshift(`[t=${world.tick}] Linked Apple //e Relay (+1 Crystal, RF TX ON)`);
        } else if (part.kind === 'roblox_checkpoint') {
          p.bloxCoins += 10;
          p.lastCheckpoint = [part.x, part.y + 0.5, part.z];
          world.eventLog.unshift(`[t=${world.tick}] Roblox Checkpoint reached (+10 BloxCoins)`);
        }
      }
    }
  }

  // Autonomous bot patrol & hostile chase
  for (let i = world.bots.length - 1; i >= 0; i--) {
    const b = world.bots[i];
    const dToP = Math.hypot(b.x - p.x, b.z - p.z);
    if (dToP > 52) continue;

    if (b.hostile && dToP < 12) {
      const ang = Math.atan2(p.z - b.z, p.x - b.x);
      b.x += Math.cos(ang) * 0.24;
      b.z += Math.sin(ang) * 0.24;
      b.yaw = ang;
    } else {
      const phase = (world.tick * 0.14 + i * 1.1);
      b.x += Math.cos(phase) * 0.14;
      b.z += Math.sin(phase) * 0.14;
      b.yaw = phase;
    }
    b.y = getEndlessGroundY(world, b.x, b.z) + 0.45;
  }

  if (world.eventLog.length > 8) world.eventLog.length = 8;
  return `Chunk [${world.activeChunk[0]},${world.activeChunk[1]}] · ${world.activeBiome.toUpperCase()} · (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`;
}

export function endlessInteractOrBuild(
  world: HybridEndlessWorldState,
  action: 'mine' | 'place' | 'pulse_bot',
  targetWx?: number,
  targetWz?: number,
  targetWy?: number
): string {
  const p = world.player;
  const wx = targetWx ?? Math.floor(p.x - Math.sin(p.yaw) * 2.2);
  const wz = targetWz ?? Math.floor(p.z - Math.cos(p.yaw) * 2.2);
  const groundY = getEndlessGroundY(world, wx + 0.5, wz + 0.5);

  if (action === 'mine') {
    const wy = targetWy !== undefined ? Math.max(-5, Math.min(20, targetWy)) : Math.max(-5, groundY - 1);
    const cur = getVoxelAt(world.seed, world.deltas, wx, wy, wz);
    if (cur !== 'air' && cur !== 'bedrock') {
      world.deltas[voxelKey(wx, wy, wz)] = 'air';
      world.deltaRevision += 1;
      if (cur.includes('ore')) p.emeralds += 1;
      const msg = `Mined ${cur} at [${wx},${wy},${wz}]`;
      world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
      if (world.eventLog.length > 8) world.eventLog.length = 8;
      return msg;
    }
    return `Nothing minable at [${wx},${wz}]`;
  }

  if (action === 'pulse_bot') {
    world.rfBusActive = !world.rfBusActive;
    world.redstoneBusPower = world.rfBusActive ? 15 : 8;
    for (const b of world.bots) {
      if (!b.hostile) b.signalBit = world.rfBusActive;
    }
    const msg = `Apple //e RF Broadcast ${world.rfBusActive ? 'HIGH' : 'LOW'} -> Bots & Redstone synced`;
    world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
    if (world.eventLog.length > 8) world.eventLog.length = 8;
    return msg;
  }

  const slot = p.hotbarItems[p.hotbarIndex] || p.hotbarItems[0];
  if (slot.architecture === 'roblox') {
    world.placedParts.push({
      id: `user_part_${world.tick}_${wx}_${wz}`,
      kind: slot.id === 'roblox_jumppad' ? 'roblox_jumppad' : 'roblox_bridge',
      label: slot.label,
      x: wx + 0.5,
      y: (targetWy ?? groundY) + 0.25,
      z: wz + 0.5,
      sx: 2.0,
      sy: 0.4,
      sz: 2.0,
      colorHex: slot.colorHex,
      emissive: slot.id === 'roblox_jumppad',
      activated: false,
    });
    const msg = `Spawned Roblox ${slot.label} at [${wx},${wz}]`;
    world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
    if (world.eventLog.length > 8) world.eventLog.length = 8;
    return msg;
  }

  if (slot.architecture === 'robot_odyssey') {
    world.bots.push({
      id: `user_bot_${world.tick}`,
      robotKind: 'scanner',
      label: 'PCB-BOT',
      x: wx + 0.5,
      y: (targetWy ?? groundY) + 0.5,
      z: wz + 0.5,
      vx: 0,
      vz: 0,
      yaw: p.yaw,
      hp: 20,
      maxHp: 20,
      hostile: false,
      colorHex: APPLE2_PALETTE.orange,
      signalBit: true,
    });
    const msg = `Deployed PCB Robot at [${wx},${wz}]`;
    world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
    if (world.eventLog.length > 8) world.eventLog.length = 8;
    return msg;
  }

  const voxelKind: WorldVoxelKind =
    slot.id === 'redstone_block' || slot.id === 'oak_planks' || slot.id === 'stone' || slot.id === 'glass' || slot.id === 'lantern'
      ? (slot.id as WorldVoxelKind)
      : 'stone';
  const buildY = targetWy !== undefined ? Math.max(-5, Math.min(20, targetWy)) : groundY;
  world.deltas[voxelKey(wx, buildY, wz)] = voxelKind;
  world.deltaRevision += 1;
  const msg = `Placed ${voxelKind} at [${wx},${buildY},${wz}]`;
  world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
  if (world.eventLog.length > 8) world.eventLog.length = 8;
  return msg;
}

export type UnderworldTileKind =
  | 'floor'
  | 'wall'
  | 'door'
  | 'crystal'
  | 'pad'
  | 'fence'
  | 'transporter'
  | 'drink_me'
  | 'eat_me'
  | 'keyhole_door'
  | 'cheshire_gate'
  | 'crown_plate';

export interface EndlessUnderworldRoom {
  rx: number;
  rz: number;
  sectorName: string;
  wallHex: string;
  tiles: UnderworldTileKind[][]; // 12 rows x 20 cols
  doors: { n: boolean; e: boolean; s: boolean; w: boolean };
  crystalPos: { x: number; y: number } | null;
  padPos: { x: number; y: number } | null;
  transporterPos: { x: number; y: number };
}

function hasHorizontalDoor(rx: number, rz: number, seed: number): boolean {
  // Deterministic shared doorway between (rx, rz) and (rx + 1, rz)
  return hashSector(rx * 13 + 5, rz * 19 + 7, seed + 401) > 0.18 || (rx === 0 && rz === 0) || (rx === -1 && rz === 0);
}

function hasVerticalDoor(rx: number, rz: number, seed: number): boolean {
  // Deterministic shared doorway between (rx, rz) and (rx, rz + 1)
  return (
    hashSector(rx * 23 + 3, rz * 29 + 11, seed + 709) > 0.18 ||
    (rx === 0 && rz === 0) ||
    (rx === 0 && rz === -1)
  );
}

export function getEndlessUnderworldRoom(
  rx: number,
  rz: number,
  seed: number,
  collectedKeys: string[] = [],
  aliceMode = false
): EndlessUnderworldRoom {
  const W = 20;
  const H = 12;
  const depth = Math.abs(rx) + Math.abs(rz);
  const sectorPalette = [
    { name: 'SEWER SUB-GRID', hex: APPLE2_PALETTE.blue },
    { name: 'SUBWAY CONDUIT', hex: APPLE2_PALETTE.purple },
    { name: 'CORE LABYRINTH', hex: APPLE2_PALETTE.orange },
    { name: 'DEEP MAINFRAME', hex: APPLE2_PALETTE.green },
  ];
  const theme = sectorPalette[depth % sectorPalette.length];

  const tiles: UnderworldTileKind[][] = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x) => (x === 0 || x === W - 1 || y === 0 || y === H - 1 ? 'wall' : 'floor'))
  );

  // Align adjacent doorways deterministically so infinite N/S/E/W traversal never hits dead borders
  const doors = {
    n: hasVerticalDoor(rx, rz - 1, seed),
    s: hasVerticalDoor(rx, rz, seed),
    w: hasHorizontalDoor(rx - 1, rz, seed),
    e: hasHorizontalDoor(rx, rz, seed),
  };

  if (doors.n) {
    tiles[0][9] = 'door';
    tiles[0][10] = 'door';
  }
  if (doors.s) {
    tiles[H - 1][9] = 'door';
    tiles[H - 1][10] = 'door';
  }
  if (doors.w) {
    tiles[5][0] = 'door';
    tiles[6][0] = 'door';
  }
  if (doors.e) {
    tiles[5][W - 1] = 'door';
    tiles[6][W - 1] = 'door';
  }

  // Carve thick classic Robot Odyssey interior wall baffles while preserving central corridors
  const isAliceHubWing = aliceMode && Math.abs(rx) <= 1 && Math.abs(rz) <= 1;
  const baffleRoll = hashSector(rx, rz, seed + 911);
  if (!isAliceHubWing) {
    if (baffleRoll < 0.34) {
      for (let x = 3; x <= 7; x++) tiles[3][x] = 'wall';
      for (let x = 12; x <= 16; x++) tiles[8][x] = 'wall';
      for (let y = 3; y <= 5; y++) tiles[y][14] = 'wall';
    } else if (baffleRoll < 0.68) {
      for (let y = 2; y <= 4; y++) {
        tiles[y][5] = 'wall';
        tiles[y][6] = 'wall';
      }
      for (let y = 7; y <= 9; y++) {
        tiles[y][13] = 'wall';
        tiles[y][14] = 'wall';
      }
      tiles[4][12] = 'wall';
      tiles[7][7] = 'wall';
    } else {
      for (let x = 4; x <= 6; x++) tiles[8][x] = 'wall';
      for (let x = 13; x <= 15; x++) tiles[3][x] = 'wall';
      tiles[4][4] = 'wall';
      tiles[7][15] = 'wall';
    }
  } else {
    // Preserve corner masonry pillars in Wonderland & Looking-Glass showcase rooms so characters stand in clear sightlines
    tiles[2][2] = 'wall';
    tiles[2][17] = 'wall';
    tiles[9][2] = 'wall';
    tiles[9][17] = 'wall';
  }

  // Keep cardinal cross-corridors open so doors & transporter are always reachable
  for (let x = 1; x < W - 1; x++) {
    if (x === 9 || x === 10) continue;
    tiles[5][x] = 'floor';
    tiles[6][x] = 'floor';
  }
  for (let y = 1; y < H - 1; y++) {
    tiles[y][9] = 'floor';
    tiles[y][10] = 'floor';
  }
  if (rx === -1 && rz === 0) {
    for (let y = 2; y <= 6; y++) {
      for (let x = 15; x <= 18; x++) {
        tiles[y][x] = 'floor';
      }
    }
  }

  // Vertical Transporter Shaft linking Underworld Room (rx, rz) <-> Overworld Chunk [rx, rz]
  const transporterPos = { x: 10, y: 6 };
  tiles[transporterPos.y][transporterPos.x] = 'transporter';

  // Electric Fence hazard in deeper sectors
  if (!isAliceHubWing && depth > 0 && hashSector(rx, rz, seed + 333) > 0.45) {
    tiles[2][16] = 'fence';
    tiles[9][3] = 'fence';
  }

  // Crystal & Recharge Pad
  const crystalKey = `${rx},${rz}`;
  let crystalPos: { x: number; y: number } | null = null;
  if (!collectedKeys.includes(crystalKey) && (isAliceHubWing || hashSector(rx, rz, seed + 505) > 0.22)) {
    crystalPos = { x: 16, y: 9 };
    tiles[crystalPos.y][crystalPos.x] = 'crystal';
  }

  let padPos: { x: number; y: number } | null = null;
  if (hashSector(rx, rz, seed + 606) > 0.35 || (rx === 0 && rz === 0)) {
    padPos = { x: 3, y: 2 };
    tiles[padPos.y][padPos.x] = 'pad';
  }

  // Alice in Wonderland Underworld Extension landmarks (Drink Me, Eat Me, Keyhole Door, Cheshire Gate, Crown Plate)
  if (aliceMode) {
    tiles[4][2] = 'floor';
    tiles[4][3] = 'drink_me';
    tiles[4][4] = 'floor';
    tiles[7][3] = 'floor';
    tiles[7][4] = 'eat_me';
    tiles[2][13] = 'keyhole_door';
    tiles[2][15] = 'cheshire_gate';
    tiles[8][15] = 'crown_plate';
  }

  const aliceRoomTitles: Record<string, string> = {
    '0,0': 'WONDERLAND HALL & MUSHROOM GROVE',
    '0,-1': 'LOOKING-GLASS CHESSBOARD & HUMPTY WALL',
    '1,0': 'MAD TEA-PARTY & QUEEN CROQUET COURT',
    '0,1': 'LOOKING-GLASS WOOD & WHITE KNIGHT GATE',
    '-1,0': 'MOCK TURTLE SHORE & TULGEY WOOD',
  };
  const customAliceName = aliceMode ? aliceRoomTitles[`${rx},${rz}`] : undefined;

  return {
    rx,
    rz,
    sectorName: customAliceName ? `${customAliceName} (${rx},${rz})` : `${theme.name} (${rx},${rz})`,
    wallHex: aliceMode ? '#c084fc' : theme.hex,
    tiles,
    doors,
    crystalPos,
    padPos,
    transporterPos,
  };
}

function ensureUnderworldState(world: HybridEndlessWorldState): HybridUnderworldState {
  if (!world.underworld) {
    world.underworld = {
      rx: Math.floor(world.player.x / 12),
      rz: Math.floor(world.player.z / 12),
      px: 10,
      py: 6,
      crystalsCollected: 0,
      discoveredRooms: [],
      collectedKeys: [],
      sentries: [
        { x: 14, y: 3, dx: 0, dy: 1 },
        { x: 6, y: 8, dx: 1, dy: 0 },
      ],
      aliceMode: false,
      aliceSize: 'normal',
    };
  }
  return world.underworld;
}

export function stepEndlessUnderworld(world: HybridEndlessWorldState, dx: number, dy: number): string {
  const uw = ensureUnderworldState(world);
  world.tick += 1;
  world.player.sliceViewMode = 'underworld';

  const room = getEndlessUnderworldRoom(uw.rx, uw.rz, world.seed, uw.collectedKeys, Boolean(uw.aliceMode));
  let nx = uw.px + dx;
  let ny = uw.py + dy;

  // Room edge transitions across infinite 2D Robot Odyssey labyrinth
  let transitioned = false;
  if (ny < 0 && room.doors.n) {
    uw.rz -= 1;
    uw.py = 10;
    uw.px = Math.max(9, Math.min(10, nx));
    transitioned = true;
  } else if (ny >= 12 && room.doors.s) {
    uw.rz += 1;
    uw.py = 1;
    uw.px = Math.max(9, Math.min(10, nx));
    transitioned = true;
  } else if (nx < 0 && room.doors.w) {
    uw.rx -= 1;
    uw.px = 18;
    uw.py = Math.max(5, Math.min(6, ny));
    transitioned = true;
  } else if (nx >= 20 && room.doors.e) {
    uw.rx += 1;
    uw.px = 1;
    uw.py = Math.max(5, Math.min(6, ny));
    transitioned = true;
  }

  if (transitioned) {
    const rKey = `${uw.rx},${uw.rz}`;
    if (!uw.discoveredRooms.includes(rKey)) uw.discoveredRooms.push(rKey);
    // Sync Overworld coordinates lazily to mirror underworld room sector
    world.player.x = uw.rx * 12 + 6;
    world.player.z = uw.rz * 12 + 6;
    streamHybridChunksAroundPlayer(world, 2);
    // Respawn deterministic room sentries on entry
    uw.sentries = [
      { x: 15, y: 2, dx: 0, dy: 1 },
      { x: 4, y: 9, dx: 1, dy: 0 },
    ];
    const nextRoom = getEndlessUnderworldRoom(uw.rx, uw.rz, world.seed, uw.collectedKeys, Boolean(uw.aliceMode));
    const msg = `Entered Underworld ${nextRoom.sectorName} (Discovered ${uw.discoveredRooms.length} rooms)`;
    world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
    if (world.eventLog.length > 8) world.eventLog.length = 8;
    return msg;
  }

  nx = Math.max(0, Math.min(19, nx));
  ny = Math.max(0, Math.min(11, ny));
  const targetTile = room.tiles[ny]?.[nx] ?? 'wall';

  if (targetTile === 'wall') {
    return `Blocked by thick solid maze wall in ${room.sectorName}`;
  }
  if (targetTile === 'keyhole_door' && uw.aliceSize !== 'small') {
    return 'Keyhole Door too narrow! Drink a DRINK ME flask first to shrink!';
  }

  // Physical bump collision against Wonderland / Looking-Glass characters in this room
  const roomChars = getWonderlandCharactersInRoom(uw.rx, uw.rz);
  for (const ch of roomChars) {
    const cx = Math.round(ch.localPos[0]);
    const cy = Math.round(ch.localPos[1]);
    if (nx === cx && ny === cy) {
      const prof = UNDERWORLD_CHARACTER_PHYSICS[ch.id];
      const msg = `${ch.name}: ${prof.bumpReactionLine}`;
      uw.activeSpeech = {
        speaker: ch.name,
        line: prof.bumpReactionLine,
        x: ch.localPos[0],
        y: ch.localPos[1],
        charId: ch.id,
        expiresAtTick: world.tick + Math.max(12, Math.ceil(estimateSpeechDurationSec(prof.bumpReactionLine, prof.voice.rate) * 4)),
      };
      world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
      if (world.eventLog.length > 8) world.eventLog.length = 8;
      return msg;
    }
  }

  uw.px = nx;
  uw.py = ny;
  world.player.battery = Math.max(0, world.player.battery - 2);

  // Proximity auto-greeting when walking adjacent to a Wonderland character
  let nearbyTalkMsg: string | null = null;
  for (const ch of roomChars) {
    const d = Math.hypot(ch.localPos[0] - uw.px, ch.localPos[1] - uw.py);
    if (d <= 2.3) {
      const greetLine = ch.openingGreeting;
      uw.activeSpeech = {
        speaker: ch.name,
        line: greetLine,
        x: ch.localPos[0],
        y: ch.localPos[1],
        charId: ch.id,
        expiresAtTick: world.tick + Math.max(10, Math.ceil(estimateSpeechDurationSec(greetLine, UNDERWORLD_CHARACTER_PHYSICS[ch.id].voice.rate) * 4)),
      };
      nearbyTalkMsg = `${ch.name}: ${greetLine}`;
      break;
    }
  }

  // Move sentries deterministically & speak aloud on contact/proximity
  for (let si = 0; si < uw.sentries.length; si++) {
    const s = uw.sentries[si];
    const sx = s.x + s.dx;
    const sy = s.y + s.dy;
    const st = room.tiles[sy]?.[sx] ?? 'wall';
    if (st === 'wall' || sx <= 1 || sx >= 18 || sy <= 1 || sy >= 10) {
      s.dx = -s.dx;
      s.dy = -s.dy;
    } else {
      s.x = sx;
      s.y = sy;
    }
    if (s.x === uw.px && s.y === uw.py) {
      s.dx = -s.dx;
      s.dy = -s.dy;
      const line = UNDERWORLD_SENTRY_PROFILE.bumpLines[world.tick % UNDERWORLD_SENTRY_PROFILE.bumpLines.length];
      world.player.battery = Math.max(0, world.player.battery - 40);
      world.player.hp = Math.max(1, world.player.hp - 2);
      uw.activeSpeech = {
        speaker: `SENTRY-${si + 1}`,
        line,
        x: s.x + 0.5,
        y: s.y + 0.5,
        isSentry: true,
        expiresAtTick: world.tick + Math.max(10, Math.ceil(estimateSpeechDurationSec(line, UNDERWORLD_SENTRY_PROFILE.voice.rate) * 4)),
      };
      world.eventLog.unshift(`[t=${world.tick}] SENTRY-${si + 1}: ${line} (-40 battery)`);
      nearbyTalkMsg = `SENTRY-${si + 1}: ${line}`;
    } else if (!nearbyTalkMsg && Math.hypot(s.x - uw.px, s.y - uw.py) <= 2.4) {
      const line = UNDERWORLD_SENTRY_PROFILE.alertLines[world.tick % UNDERWORLD_SENTRY_PROFILE.alertLines.length];
      uw.activeSpeech = {
        speaker: `SENTRY-${si + 1}`,
        line,
        x: s.x + 0.5,
        y: s.y + 0.5,
        isSentry: true,
        expiresAtTick: world.tick + Math.max(6, Math.ceil(estimateSpeechDurationSec(line, UNDERWORLD_SENTRY_PROFILE.voice.rate) * 4)),
      };
    }
  }

  if (targetTile === 'crystal') {
    const cKey = `${uw.rx},${uw.rz}`;
    if (!uw.collectedKeys.includes(cKey)) {
      uw.collectedKeys.push(cKey);
      uw.crystalsCollected += 1;
      world.player.crystals += 1;
      world.player.emeralds += 1;
      world.player.battery = Math.min(1000, world.player.battery + 200);
      const msg = `Harvested Underworld Crystal in (${uw.rx},${uw.rz})! (+1 Crystal, +1 Emerald)`;
      world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
      if (world.eventLog.length > 8) world.eventLog.length = 8;
      return msg;
    }
  } else if (targetTile === 'pad') {
    world.player.battery = 1000;
    world.player.hp = Math.min(world.player.maxHp, world.player.hp + 4);
    return `Apple //e Recharge Pad: Battery 1000 & HP restored!`;
  } else if (targetTile === 'fence') {
    world.player.hp = Math.max(1, world.player.hp - 3);
    return `Electric Fence shock in ${room.sectorName}! (-3 HP)`;
  } else if (targetTile === 'drink_me') {
    uw.aliceSize = 'small';
    uw.drinkMeCount = (uw.drinkMeCount ?? 0) + 1;
    return `DRINK ME! Shrunk to micro-size — Keyhole Doors passable!`;
  } else if (targetTile === 'eat_me') {
    uw.aliceSize = 'large';
    uw.eatMeCount = (uw.eatMeCount ?? 0) + 1;
    return `EAT ME! Grown to giant size — Crown Pressure Plates activated!`;
  } else if (targetTile === 'cheshire_gate') {
    uw.riddleGatesSolved = (uw.riddleGatesSolved ?? 0) + 1;
    return `Cheshire Gate Riddle unlocked (${uw.riddleGatesSolved})!`;
  } else if (targetTile === 'crown_plate') {
    if (uw.aliceSize !== 'large') {
      return `Crown Plate needs EAT ME giant weight!`;
    }
    uw.croquetCleared = (uw.croquetCleared ?? 0) + 1;
    return `Heavy Crown Plate depressed! Queen's Croquet Gate open (${uw.croquetCleared}).`;
  }

  if (world.eventLog.length > 8) world.eventLog.length = 8;
  return nearbyTalkMsg ?? `Underworld ${room.sectorName} @ (${uw.px},${uw.py})`;
}

export function enterHybridUnderworldViaBedFall(world: HybridEndlessWorldState): string {
  const uw = ensureUnderworldState(world);
  uw.rx = Math.floor(world.player.x / 12);
  uw.rz = Math.floor(world.player.z / 12);
  uw.px = 10;
  uw.py = 6;
  uw.aliceEntryPath = 'bed_fall';
  const rKey = `${uw.rx},${uw.rz}`;
  if (!uw.discoveredRooms.includes(rKey)) uw.discoveredRooms.push(rKey);
  world.player.sliceViewMode = 'underworld';
  world.player.y = -12;
  const msg = `Fell out of Bed -> Physical Y=-12 Robot Odyssey Underworld Room (${uw.rx},${uw.rz})!`;
  world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
  return msg;
}

export function enterHybridUnderworldViaRabbitHole(world: HybridEndlessWorldState): string {
  const uw = ensureUnderworldState(world);
  uw.rx = Math.floor(world.player.x / 12);
  uw.rz = Math.floor(world.player.z / 12);
  uw.px = 10;
  uw.py = 6;
  uw.aliceMode = true;
  uw.aliceEntryPath = 'rabbit_hole';
  uw.aliceSize = 'normal';
  const rKey = `${uw.rx},${uw.rz}`;
  if (!uw.discoveredRooms.includes(rKey)) uw.discoveredRooms.push(rKey);
  world.player.sliceViewMode = 'underworld';
  world.player.y = -12;
  const msg = `Followed White Rabbit into Rabbit Hole -> Physical Y=-12 Underworld + Alice in Wonderland Mode ACTIVE!`;
  world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
  return msg;
}

export function transportEndlessUnderworld(world: HybridEndlessWorldState): string {
  const uw = ensureUnderworldState(world);
  if (world.player.sliceViewMode === 'underworld') {
    world.player.sliceViewMode = 'top_down';
    world.player.x = uw.rx * 12 + 6;
    world.player.z = uw.rz * 12 + 6;
    world.player.y = getEndlessGroundY(world, world.player.x, world.player.z);
    streamHybridChunksAroundPlayer(world, 2);
    const msg = `Transporter Beam UP -> 3D Overworld Chunk [${world.activeChunk[0]},${world.activeChunk[1]}]`;
    world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
    if (world.eventLog.length > 8) world.eventLog.length = 8;
    return msg;
  }

  uw.rx = Math.floor(world.player.x / 12);
  uw.rz = Math.floor(world.player.z / 12);
  uw.px = 10;
  uw.py = 6;
  const rKey = `${uw.rx},${uw.rz}`;
  if (!uw.discoveredRooms.includes(rKey)) uw.discoveredRooms.push(rKey);
  world.player.sliceViewMode = 'underworld';
  const msg = `Transporter Shaft DOWN -> 2D Robot Odyssey Underworld Room (${uw.rx},${uw.rz})`;
  world.eventLog.unshift(`[t=${world.tick}] ${msg}`);
  if (world.eventLog.length > 8) world.eventLog.length = 8;
  return msg;
}

// ---------------------------------------------------------------------------
// 2. LIMITLESS 3D-2D HYBRID GAME ("TRI-REALM ODYSSEY")
// ---------------------------------------------------------------------------

export type HybridGamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';
export type HybridEnemyPolicy = 'zombie_chaser' | 'breeze_kiter' | 'odyssey_sentry' | 'trial_warden_boss' | 'redstone_mech_boss';

export interface HybridGameEnemy {
  id: string;
  policy: HybridEnemyPolicy;
  label: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  windup: number;
  hurtFlash: number;
  stunTicks?: number;
  allied?: boolean;
  isBoss?: boolean;
  bossAoeTimer?: number;
  bossAoeX?: number;
  bossAoeZ?: number;
  bossAoeRadius?: number;
  colorHex: string;
  orbitAngle: number;
  biologicalSex?: BiologicalSex;
  lastSpokenLine?: string;
}

export interface HybridGameProjectile {
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  damage: number;
  colorHex: string;
}

export interface HybridGameParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  colorHex: string;
}

export interface HybridGamePickup {
  id: string;
  kind: 'crystal' | 'blox_coin' | 'copper_core';
  x: number;
  z: number;
  colorHex: string;
  collected: boolean;
}

export interface HybridGameTurret {
  id: string;
  x: number;
  z: number;
  cooldown: number;
  power15: number;
  lastTargetX?: number;
  lastTargetZ?: number;
}

export interface HybridGameState {
  phase: HybridGamePhase;
  tick: number;
  wave: number;
  score: number;
  bestScore: number;
  combo: number;
  waveQuota: number;
  waveDefeated: number;
  arenaRadius: number;
  hitstopTimer: number;
  shakeTrauma: number;
  player: {
    x: number;
    y: number;
    z: number;
    vy: number;
    yaw: number;
    hp: number;
    maxHp: number;
    shieldRaised: boolean;
    attackCooldown: number;
    crossbowCooldown: number;
    dashCooldown: number;
    dashIFrames: number;
    pulseCooldown: number;
    coyoteTimer: number;
    jumpBuffer: number;
    hurtFlash: number;
  };
  companionBot: {
    x: number;
    z: number;
    battery: number;
    rfPulseActive: boolean;
    label?: string;
    colorHex?: string;
  };
  turrets: HybridGameTurret[];
  enemies: HybridGameEnemy[];
  projectiles: HybridGameProjectile[];
  particles: HybridGameParticle[];
  pickups: HybridGamePickup[];
  upgrades?: {
    swordLvl: number;
    turretLvl: number;
    rfRangeLvl: number;
  };
  eventLog: string[];
}

export function createHybridGameState(autostart = false): HybridGameState {
  const state: HybridGameState = {
    phase: autostart ? 'playing' : 'title',
    tick: 0,
    wave: 1,
    score: 0,
    bestScore: 0,
    combo: 1,
    waveQuota: 5,
    waveDefeated: 0,
    arenaRadius: 15,
    hitstopTimer: 0,
    shakeTrauma: 0,
    player: {
      x: 0,
      y: 0,
      z: 3,
      vy: 0,
      yaw: 0,
      hp: 20,
      maxHp: 20,
      shieldRaised: false,
      attackCooldown: 0,
      crossbowCooldown: 0,
      dashCooldown: 0,
      dashIFrames: 0,
      pulseCooldown: 0,
      coyoteTimer: 0.1,
      jumpBuffer: 0,
      hurtFlash: 0,
    },
    companionBot: {
      x: -2.2,
      z: 3.5,
      battery: 100,
      rfPulseActive: false,
    },
    turrets: [
      { id: 'turret_nw', x: -5, z: -5, cooldown: 0, power15: 15 },
      { id: 'turret_ne', x: 5, z: -5, cooldown: 0, power15: 15 },
    ],
    enemies: [],
    projectiles: [],
    particles: [],
    pickups: [],
    upgrades: { swordLvl: 1, turretLvl: 1, rfRangeLvl: 1 },
    eventLog: ['Tri-Realm Odyssey ready: Defend the Hybrid Arena across 8 escalating waves & Bosses!'],
  };
  spawnHybridWave(state, 1);
  return state;
}

export function spawnHybridWave(game: HybridGameState, wave: number): void {
  game.wave = wave;
  game.waveQuota = 4 + wave * 2;
  game.waveDefeated = 0;
  // Preserve allied reprogrammed bots across waves!
  game.enemies = game.enemies.filter((e) => e.allied && e.hp > 0);
  const policies: HybridEnemyPolicy[] = ['zombie_chaser', 'breeze_kiter', 'odyssey_sentry'];
  const count = Math.min(12, 3 + wave);

  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const rad = 10.5;
    const policy = policies[i % policies.length];
    const maxHp = (policy === 'odyssey_sentry' ? 8 : policy === 'breeze_kiter' ? 6 : 7) + Math.floor(wave * 1.2);
    const eId = `w${wave}_e${i}`;
    const eSex: BiologicalSex = i % 2 === 0 ? 'female' : 'male';
    const eLabel =
      policy === 'zombie_chaser'
        ? eSex === 'female' ? 'Matron Zombie Chaser' : 'Raider Zombie Chaser'
        : policy === 'breeze_kiter'
          ? eSex === 'female' ? 'Gale 1.21 Breeze' : 'Tempest 1.21 Breeze'
          : eSex === 'female' ? 'Valkyrie II Sentry' : 'Titan II Sentry';
    const eLine = getDialogueBankForMobOrEnemy(policy, eSex, eLabel).greetings[0];
    game.enemies.push({
      id: eId,
      policy,
      label: eLabel,
      biologicalSex: eSex,
      lastSpokenLine: eLine,
      x: Math.cos(ang) * rad,
      z: Math.sin(ang) * rad,
      vx: 0,
      vz: 0,
      hp: maxHp,
      maxHp,
      windup: 0,
      hurtFlash: 0,
      stunTicks: 0,
      colorHex:
        policy === 'zombie_chaser'
          ? '#65a30d'
          : policy === 'breeze_kiter'
            ? '#38bdf8'
            : APPLE2_PALETTE.purple,
      orbitAngle: ang,
    });
  }

  // Wave 4 & Wave 8 Boss Encounters
  if (wave === 4 || wave === 8) {
    const isFinalBoss = wave === 8;
    const bossHp = isFinalBoss ? 64 : 38;
    const bossId = `boss_w${wave}`;
    const bossSex: BiologicalSex = isFinalBoss ? 'male' : 'female';
    const bossLabel = isFinalBoss ? 'REDSTONE MECH MK-VIII' : 'TRIAL WARDEN PRIME';
    const bossPolicy = isFinalBoss ? 'redstone_mech_boss' : 'trial_warden_boss';
    const bossLine = getDialogueBankForMobOrEnemy(bossPolicy, bossSex, bossLabel).greetings[0];
    game.enemies.push({
      id: bossId,
      policy: bossPolicy,
      label: bossLabel,
      biologicalSex: bossSex,
      lastSpokenLine: bossLine,
      x: 0,
      z: -10.5,
      vx: 0,
      vz: 0,
      hp: bossHp,
      maxHp: bossHp,
      windup: 0,
      hurtFlash: 0,
      stunTicks: 0,
      isBoss: true,
      bossAoeTimer: 22,
      bossAoeX: game.player.x,
      bossAoeZ: game.player.z,
      bossAoeRadius: isFinalBoss ? 4.4 : 3.6,
      colorHex: isFinalBoss ? '#ef4444' : '#0ea5e9',
      orbitAngle: 0,
    });
    game.eventLog.unshift(`BOSS ALERT (${bossSex === 'female' ? '♀' : '♂'}): ${bossLabel} — "${bossLine}"`);
  }
  void assignBiologicalSexForId;

  game.pickups = [
    { id: `pk_c_${wave}`, kind: 'crystal', x: -4.5, z: 0, colorHex: APPLE2_PALETTE.purple, collected: false },
    { id: `pk_b_${wave}`, kind: 'blox_coin', x: 4.5, z: 0, colorHex: '#facc15', collected: false },
    { id: `pk_r_${wave}`, kind: 'copper_core', x: 0, z: -4.5, colorHex: '#f97316', collected: false },
  ];
}

export function startHybridGame(game: HybridGameState): void {
  const best = Math.max(game.bestScore, game.score);
  const fresh = createHybridGameState(true);
  fresh.bestScore = best;
  Object.assign(game, fresh);
}

export function toggleHybridGamePause(game: HybridGameState): void {
  if (game.phase === 'playing') game.phase = 'paused';
  else if (game.phase === 'paused') game.phase = 'playing';
}

function emitParticles(game: HybridGameState, x: number, z: number, colorHex: string, count = 6): void {
  for (let i = 0; i < count; i++) {
    if (game.particles.length >= 48) game.particles.shift();
    const ang = (i / count) * Math.PI * 2 + game.tick * 0.2;
    game.particles.push({
      x,
      y: 0.65,
      z,
      vx: Math.cos(ang) * 0.22,
      vy: 0.22 + (i % 3) * 0.06,
      vz: Math.sin(ang) * 0.22,
      life: 14,
      maxLife: 14,
      colorHex,
    });
  }
}

export function triggerHybridPlayerAction(
  game: HybridGameState,
  action: 'attack' | 'crossbow' | 'dash' | 'rf_pulse' | 'build_turret' | 'shield_toggle'
): string {
  if (game.phase !== 'playing') return 'Game paused';
  const p = game.player;

  if (action === 'shield_toggle') {
    p.shieldRaised = !p.shieldRaised;
    return `Minecraft Shield ${p.shieldRaised ? 'RAISED' : 'LOWERED'}`;
  }

  if (action === 'dash') {
    if (p.dashCooldown > 0) return 'Dash recharging...';
    p.dashCooldown = 16;
    p.dashIFrames = 8;
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    p.x = Math.max(-game.arenaRadius + 1, Math.min(game.arenaRadius - 1, p.x + fx * 3.8));
    p.z = Math.max(-game.arenaRadius + 1, Math.min(game.arenaRadius - 1, p.z + fz * 3.8));
    emitParticles(game, p.x, p.z, '#38bdf8', 6);
    return 'Dash evade! (i-frames active)';
  }

  if (action === 'crossbow') {
    if (p.crossbowCooldown > 0) return 'Crossbow reloading...';
    p.crossbowCooldown = 7;
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    const boltDmg = 4 + ((game.upgrades?.swordLvl ?? 1) - 1) * 2;
    game.projectiles.push({
      id: `bolt_${game.tick}_${game.projectiles.length}`,
      x: p.x + fx * 0.8,
      z: p.z + fz * 0.8,
      vx: fx * 1.15,
      vz: fz * 1.15,
      life: 24,
      damage: boltDmg,
      colorHex: '#22d3ee',
    });
    return `Fired Charged Crossbow Bolt (${boltDmg} dmg)!`;
  }

  if (action === 'build_turret') {
    if (game.score < 50 && game.turrets.length >= 2) {
      return 'Need 50 pts to deploy another Redstone Dispenser Turret!';
    }
    if (game.turrets.length >= 6) return 'Max 6 Dispenser Turrets active.';
    game.score = Math.max(0, game.score - 50);
    game.turrets.push({
      id: `turret_${game.tick}`,
      x: p.x,
      z: p.z,
      cooldown: 0,
      power15: 15,
    });
    game.eventLog.unshift(`Built Redstone Dispenser Turret at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
    if (game.eventLog.length > 6) game.eventLog.length = 6;
    return 'Deployed Redstone Turret!';
  }

  if (action === 'rf_pulse') {
    if (p.pulseCooldown > 0 || game.companionBot.battery < 20) {
      return 'Companion PCB RF capacitor recharging...';
    }
    game.companionBot.battery -= 20;
    game.companionBot.rfPulseActive = true;
    p.pulseCooldown = 14;
    const rfLvl = game.upgrades?.rfRangeLvl ?? 1;
    const rfRadius = 7.5 + (rfLvl - 1) * 2.5;
    const rfDmg = 4 + (rfLvl - 1) * 2;
    let hits = 0;
    let converted = 0;
    for (const e of game.enemies) {
      if (e.allied) continue;
      const d = Math.hypot(e.x - game.companionBot.x, e.z - game.companionBot.z);
      if (d <= rfRadius) {
        e.hp -= rfDmg;
        e.hurtFlash = 0.25;
        e.stunTicks = 30;
        hits++;
        if (!e.isBoss && e.hp > 0 && (e.policy === 'odyssey_sentry' || e.hp <= e.maxHp * 0.5)) {
          e.allied = true;
          e.colorHex = '#10b981';
          e.label = `ALLY ${e.label}`;
          converted++;
        }
      }
    }
    emitParticles(game, game.companionBot.x, game.companionBot.z, '#a855f7', 8);
    game.hitstopTimer = 0.05;
    game.shakeTrauma = 0.45;
    game.eventLog.unshift(`SCANNER RF Shockwave stunned ${hits} (${converted} reprogrammed)!`);
    if (game.eventLog.length > 6) game.eventLog.length = 6;
    return `RF Pulse hit ${hits} targets (${converted} reprogrammed)!`;
  }

  // Melee Diamond Sword + Roblox Blox-Strike
  if (p.attackCooldown > 0) return 'Sword recovering...';
  p.attackCooldown = 4;
  const swordDmg = 5 + ((game.upgrades?.swordLvl ?? 1) - 1) * 2;
  let hits = 0;
  for (const e of game.enemies) {
    if (e.allied) continue;
    const d = Math.hypot(e.x - p.x, e.z - p.z);
    if (d <= 3.6) {
      e.hp -= swordDmg;
      e.hurtFlash = 0.25;
      const len = Math.max(0.1, d);
      e.vx += ((e.x - p.x) / len) * 1.4;
      e.vz += ((e.z - p.z) / len) * 1.4;
      emitParticles(game, e.x, e.z, '#facc15', 5);
      hits++;
    }
  }
  if (hits > 0) {
    game.hitstopTimer = 0.04;
    game.shakeTrauma = Math.min(1, game.shakeTrauma + 0.35);
    game.combo = Math.min(8, game.combo + 1);
  }
  return hits > 0 ? `Sword Strike (${swordDmg} dmg) hit ${hits} hostiles!` : 'Sword slash!';
}

export function buyHybridGameUpgrade(
  game: HybridGameState,
  kind: 'sword' | 'turret' | 'rf' | 'repair'
): string {
  if (!game.upgrades) game.upgrades = { swordLvl: 1, turretLvl: 1, rfRangeLvl: 1 };
  const costs: Record<typeof kind, number> = {
    sword: 80 * game.upgrades.swordLvl,
    turret: 90 * game.upgrades.turretLvl,
    rf: 85 * game.upgrades.rfRangeLvl,
    repair: 60,
  };
  const cost = costs[kind];
  if (game.score < cost) {
    return `Need ${cost} Score pts for ${kind.toUpperCase()} upgrade (have ${game.score}).`;
  }
  if (kind === 'repair') {
    if (game.player.hp >= game.player.maxHp) return 'Avatar HP already full!';
    game.score -= cost;
    game.player.hp = Math.min(game.player.maxHp, game.player.hp + 8);
    game.eventLog.unshift(`Arena Repair: +8 HP (-${cost} pts)`);
    return `Arena Repair restored +8 HP!`;
  }
  game.score -= cost;
  if (kind === 'sword') {
    game.upgrades.swordLvl += 1;
    const msg = `Forged Diamond Blade T${game.upgrades.swordLvl} (+2 Melee & Bolt Dmg)`;
    game.eventLog.unshift(msg);
    return msg;
  }
  if (kind === 'turret') {
    game.upgrades.turretLvl += 1;
    const msg = `Overclocked Redstone Turrets T${game.upgrades.turretLvl}`;
    game.eventLog.unshift(msg);
    return msg;
  }
  game.upgrades.rfRangeLvl += 1;
  const msg = `Amplified SCANNER RF Array T${game.upgrades.rfRangeLvl}`;
  game.eventLog.unshift(msg);
  return msg;
}

export function stepHybridGame(
  game: HybridGameState,
  input: { moveFwd?: number; moveStrafe?: number; jump?: boolean; dt?: number } = {}
): void {
  if (game.phase !== 'playing') return;

  const dt = Math.min(0.05, input.dt ?? 0.05);
  game.tick += 1;
  game.shakeTrauma = Math.max(0, game.shakeTrauma - dt * 1.8);
  game.companionBot.rfPulseActive = false;

  if (game.hitstopTimer > 0) {
    game.hitstopTimer = Math.max(0, game.hitstopTimer - dt);
    if (game.enemies.some((e) => !e.allied)) return;
  }

  const p = game.player;
  if (p.attackCooldown > 0) p.attackCooldown -= 1;
  if (p.crossbowCooldown > 0) p.crossbowCooldown -= 1;
  if (p.dashCooldown > 0) p.dashCooldown -= 1;
  if (p.dashIFrames > 0) p.dashIFrames -= 1;
  if (p.pulseCooldown > 0) p.pulseCooldown -= 1;
  if (p.hurtFlash > 0) p.hurtFlash = Math.max(0, p.hurtFlash - dt);

  const mf = input.moveFwd ?? 0;
  const ms = input.moveStrafe ?? 0;
  if (Math.abs(mf) > 0.01 || Math.abs(ms) > 0.01) {
    p.yaw = Math.atan2(-ms, mf);
  }
  const moveSpeed = 0.55;
  p.x = Math.max(-game.arenaRadius + 1, Math.min(game.arenaRadius - 1, p.x + ms * moveSpeed));
  p.z = Math.max(-game.arenaRadius + 1, Math.min(game.arenaRadius - 1, p.z - mf * moveSpeed));

  if (input.jump) p.jumpBuffer = 0.12;
  else p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

  if (p.y <= 0.01) p.coyoteTimer = 0.1;
  else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

  if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
    p.vy = 0.65;
    p.jumpBuffer = 0;
    p.coyoteTimer = 0;
  }
  p.vy -= 0.12;
  p.y += p.vy;
  if (p.y < 0) {
    p.y = 0;
    p.vy = 0;
  }

  // Particles
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const pt = game.particles[i];
    pt.x += pt.vx;
    pt.y = Math.max(0, pt.y + pt.vy);
    pt.z += pt.vz;
    pt.vy -= 0.03;
    pt.life -= 1;
    if (pt.life <= 0) game.particles.splice(i, 1);
  }

  // Crossbow Projectiles
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const pr = game.projectiles[i];
    pr.x += pr.vx;
    pr.z += pr.vz;
    pr.life -= 1;
    let hit = false;
    for (const e of game.enemies) {
      if (e.allied) continue;
      if (Math.hypot(e.x - pr.x, e.z - pr.z) <= (e.isBoss ? 1.8 : 1.25)) {
        e.hp -= pr.damage;
        e.hurtFlash = 0.2;
        emitParticles(game, pr.x, pr.z, pr.colorHex, 4);
        hit = true;
        break;
      }
    }
    if (hit || pr.life <= 0 || Math.abs(pr.x) > game.arenaRadius || Math.abs(pr.z) > game.arenaRadius) {
      game.projectiles.splice(i, 1);
    }
  }

  // Companion Robot orbits player smoothly & recharges battery
  game.companionBot.x += (p.x - 1.8 - game.companionBot.x) * 0.18;
  game.companionBot.z += (p.z + 1.6 - game.companionBot.z) * 0.18;
  game.companionBot.battery = Math.min(100, game.companionBot.battery + 0.6);

  // Redstone Turrets auto-fire on nearest non-allied hostile
  const turretLvl = game.upgrades?.turretLvl ?? 1;
  const turretDmg = 2 + (turretLvl - 1);
  const turretCd = Math.max(4, 10 - (turretLvl - 1) * 2);
  const hostiles = game.enemies.filter((e) => !e.allied);
  for (const t of game.turrets) {
    if (t.cooldown > 0) t.cooldown -= 1;
    t.lastTargetX = undefined;
    t.lastTargetZ = undefined;
    if (t.cooldown <= 0 && hostiles.length > 0) {
      let best = hostiles[0];
      let bestD = Math.hypot(best.x - t.x, best.z - t.z);
      for (const e of hostiles) {
        const d = Math.hypot(e.x - t.x, e.z - t.z);
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      if (bestD <= 9.5 + (turretLvl - 1) * 1.5) {
        best.hp -= turretDmg;
        best.hurtFlash = 0.15;
        t.cooldown = turretCd;
        t.lastTargetX = best.x;
        t.lastTargetZ = best.z;
      }
    }
  }

  // Pickups
  for (const pk of game.pickups) {
    if (pk.collected) continue;
    if (Math.hypot(pk.x - p.x, pk.z - p.z) <= 1.6) {
      pk.collected = true;
      game.score += 40 * game.combo;
      if (pk.kind === 'copper_core') p.hp = Math.min(p.maxHp, p.hp + 4);
      if (pk.kind === 'crystal') game.companionBot.battery = Math.min(100, game.companionBot.battery + 35);
    }
  }

  // Enemy 3-policy + Allied + Boss AI & KO resolution
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i];
    if (e.hurtFlash > 0) e.hurtFlash = Math.max(0, e.hurtFlash - dt);
    if ((e.stunTicks ?? 0) > 0) {
      e.stunTicks = (e.stunTicks ?? 0) - 1;
      continue;
    }
    if (e.hp <= 0) {
      emitParticles(game, e.x, e.z, e.colorHex, e.isBoss ? 14 : 6);
      game.enemies.splice(i, 1);
      if (!e.allied) {
        game.waveDefeated += 1;
        game.score += (e.isBoss ? 250 : 25) * game.combo;
        game.bestScore = Math.max(game.bestScore, game.score);
      }
      continue;
    }

    if (e.allied) {
      const target = game.enemies.find((other) => !other.allied);
      if (target) {
        const dx = target.x - e.x;
        const dz = target.z - e.z;
        const dist = Math.max(0.05, Math.hypot(dx, dz));
        e.x += (dx / dist) * 0.25;
        e.z += (dz / dist) * 0.25;
        if (dist <= 1.6 && game.tick % 6 === 0) {
          target.hp -= 2;
          target.hurtFlash = 0.2;
        }
      }
      continue;
    }

    const dx = p.x - e.x;
    const dz = p.z - e.z;
    const dist = Math.max(0.05, Math.hypot(dx, dz));

    if (e.isBoss) {
      e.vx = e.vx * 0.72 + (dx / dist) * 0.14;
      e.vz = e.vz * 0.72 + (dz / dist) * 0.14;
      e.bossAoeTimer = (e.bossAoeTimer ?? 24) - 1;
      if (e.bossAoeTimer <= 0) {
        const rx = e.bossAoeX ?? p.x;
        const rz = e.bossAoeZ ?? p.z;
        const rad = e.bossAoeRadius ?? 3.8;
        emitParticles(game, rx, rz, '#ef4444', 10);
        if (Math.hypot(p.x - rx, p.z - rz) <= rad && p.dashIFrames <= 0 && !p.shieldRaised) {
          p.hp = Math.max(0, p.hp - 4);
          p.hurtFlash = 0.35;
          game.shakeTrauma = 0.7;
          if (p.hp <= 0) {
            game.phase = 'gameover';
            game.bestScore = Math.max(game.bestScore, game.score);
            return;
          }
        }
        e.bossAoeTimer = 28;
        e.bossAoeX = p.x;
        e.bossAoeZ = p.z;
      }
    } else if (e.policy === 'zombie_chaser') {
      e.vx = e.vx * 0.7 + (dx / dist) * 0.19;
      e.vz = e.vz * 0.7 + (dz / dist) * 0.19;
    } else if (e.policy === 'breeze_kiter') {
      const radial = dist > 6.2 ? 0.16 : dist < 4.5 ? -0.15 : 0;
      const tang = 0.18;
      e.vx = e.vx * 0.7 + (dx / dist) * radial + (-dz / dist) * tang;
      e.vz = e.vz * 0.7 + (dz / dist) * radial + (dx / dist) * tang;
    } else {
      e.orbitAngle += 0.05;
      const targetR = 4 + Math.sin(game.tick * 0.08 + i) * 3.5;
      const tx = Math.cos(e.orbitAngle) * targetR;
      const tz = Math.sin(e.orbitAngle) * targetR;
      e.vx = (tx - e.x) * 0.15;
      e.vz = (tz - e.z) * 0.15;
    }

    e.x = Math.max(-game.arenaRadius + 1, Math.min(game.arenaRadius - 1, e.x + e.vx));
    e.z = Math.max(-game.arenaRadius + 1, Math.min(game.arenaRadius - 1, e.z + e.vz));

    if (dist <= (e.isBoss ? 2.4 : 1.85)) {
      e.windup += 1;
      if (e.windup >= 6) {
        e.windup = 0;
        if (!p.shieldRaised && p.dashIFrames <= 0) {
          p.hp = Math.max(0, p.hp - (e.isBoss ? 3 : 2));
          p.hurtFlash = 0.25;
          game.combo = 1;
          game.shakeTrauma = 0.55;
          if (p.hp <= 0) {
            game.phase = 'gameover';
            game.bestScore = Math.max(game.bestScore, game.score);
            game.eventLog.unshift(`Defeated on Wave ${game.wave}! Final Score ${game.score}.`);
            return;
          }
        }
      }
    } else {
      e.windup = Math.max(0, e.windup - 1);
    }
  }

  // Wave progression & Wave 8 Victory
  const activeHostiles = game.enemies.filter((e) => !e.allied);
  if (activeHostiles.length === 0) {
    if (game.waveDefeated < game.waveQuota) {
      const spawnMore = Math.min(3, game.waveQuota - game.waveDefeated);
      for (let k = 0; k < spawnMore; k++) {
        const ang = (game.tick + k * 2.1);
        game.enemies.push({
          id: `w${game.wave}_r${game.tick}_${k}`,
          policy: k % 2 === 0 ? 'zombie_chaser' : 'breeze_kiter',
          label: k % 2 === 0 ? 'Zombie Chaser' : '1.21 Breeze',
          x: Math.cos(ang) * 11,
          z: Math.sin(ang) * 11,
          vx: 0,
          vz: 0,
          hp: 6 + game.wave,
          maxHp: 6 + game.wave,
          windup: 0,
          hurtFlash: 0,
          colorHex: k % 2 === 0 ? '#65a30d' : '#38bdf8',
          orbitAngle: ang,
        });
      }
    } else if (game.wave >= 8) {
      game.score += 500;
      game.bestScore = Math.max(game.bestScore, game.score);
      game.phase = 'victory';
      game.eventLog.unshift(`VICTORY! Cleared Wave 8 & Redstone Mech Boss! Final Score ${game.score}`);
    } else {
      game.score += 100 * game.wave;
      game.bestScore = Math.max(game.bestScore, game.score);
      spawnHybridWave(game, game.wave + 1);
      game.eventLog.unshift(`Wave ${game.wave} started! Bonus +${100 * (game.wave - 1)} pts`);
      if (game.eventLog.length > 6) game.eventLog.length = 6;
    }
  }
}

export function bindHybridEndlessToMinecraft(
  endless: HybridEndlessWorldState,
  mcWorld: MinecraftWorldState
): void {
  endless.seed = mcWorld.endlessSeed;
  endless.deltas = mcWorld.endlessDeltas;
  mcWorld.endlessDeltaRevision = Math.max(mcWorld.endlessDeltaRevision || 0, endless.deltaRevision);
  endless.deltaRevision = mcWorld.endlessDeltaRevision;
  if (mcWorld.player?.inventory) {
    mcWorld.player.inventory.emerald = Math.max(
      mcWorld.player.inventory.emerald ?? 0,
      endless.player.emeralds
    );
    endless.player.emeralds = mcWorld.player.inventory.emerald ?? endless.player.emeralds;
  }
  streamHybridChunksAroundPlayer(endless, 2);
}

export function syncHybridGameWithRealEngines(
  game: HybridGameState,
  mcWorld: MinecraftWorldState,
  odysseyWorld: RobotOdysseyWorld,
  robloxPlace: RobloxPlaceState
): void {
  const activeBot = odysseyWorld.robots[odysseyWorld.selectedRobotId];
  if (activeBot) {
    game.companionBot.label = activeBot.name;
    game.companionBot.colorHex = activeBot.colorHex;
  }
  if (mcWorld.survival) {
    mcWorld.survival.shieldRaised = game.player.shieldRaised;
  }
  odysseyWorld.redstoneInputBit = game.companionBot.rfPulseActive || game.turrets.length > 0;
  robloxPlace.redstoneInSignal = game.companionBot.rfPulseActive || game.player.shieldRaised;
  const targetXp = Math.floor(game.score / 25);
  if (mcWorld.survival && targetXp > mcWorld.survival.xp) {
    addXpToSurvival(mcWorld.survival, targetXp - mcWorld.survival.xp);
  }
}
